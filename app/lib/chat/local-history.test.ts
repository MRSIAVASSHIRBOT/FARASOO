import { describe, expect, it } from "vitest";
import {
  addLocalChatConversation,
  appendLocalChatMessage,
  CHAT_LOCAL_LIBRARY_FORMAT,
  CHAT_LOCAL_STORAGE_KEY,
  clearLocalChatLibrary,
  createEmptyChatLibrary,
  createLocalChatBackup,
  createLocalChatConversation,
  deleteLocalChatConversation,
  loadLocalChatLibrary,
  MAX_CHAT_CONVERSATIONS,
  MAX_CHAT_MESSAGE_LENGTH,
  MAX_CHAT_MESSAGES_PER_CONVERSATION,
  MAX_CHAT_TOTAL_CONTENT_LENGTH,
  parseLocalChatBackup,
  parseLocalChatLibrary,
  renameLocalChatConversation,
  saveLocalChatLibrary,
  serializeLocalChatLibrary,
} from "./local-history";

const stamp = "2026-12-24T00:00:00.000Z";
const firstMessage = {
  id: "m1",
  role: "user" as const,
  content: "سلام، وضعیت پروژه چیست؟ ✨",
  createdAt: stamp,
};

function makeLibrary() {
  const conversation = createLocalChatConversation("c1", stamp);
  return addLocalChatConversation(createEmptyChatLibrary(), conversation);
}
function makeStorage() {
  const values = new Map<string, string>();
  return {
    values,
    getItem(key: string) { return values.get(key) ?? null; },
    setItem(key: string, value: string) { values.set(key, value); },
    removeItem(key: string) { values.delete(key); },
  };
}

describe("FARASOO local chat history", () => {
  it("creates an empty guest-first library without writing to storage", () => {
    const storage = makeStorage();
    expect(createEmptyChatLibrary()).toEqual({ activeConversationId: null, conversations: [] });
    expect(storage.values.size).toBe(0);
  });

  it("creates, selects and appends to a local conversation", () => {
    const next = appendLocalChatMessage(makeLibrary(), "c1", firstMessage, stamp);
    expect(next.activeConversationId).toBe("c1");
    expect(next.conversations[0].messages).toEqual([firstMessage]);
    expect(next.conversations[0].title).toBe(firstMessage.content);
  });

  it("adds a conversation at the top and selects it", () => {
    const first = makeLibrary();
    const next = addLocalChatConversation(first, createLocalChatConversation("c2", stamp, "پرسش دوم"));
    expect(next.activeConversationId).toBe("c2");
    expect(next.conversations.map((item) => item.id)).toEqual(["c2", "c1"]);
  });

  it("renames a conversation without mutating the original", () => {
    const library = makeLibrary();
    const renamed = renameLocalChatConversation(library, "c1", "پروژهٔ هوش مصنوعی", stamp);
    expect(renamed.conversations[0].title).toBe("پروژهٔ هوش مصنوعی");
    expect(library.conversations[0].title).toBe("گفت‌وگوی تازه");
  });

  it("deletes the active conversation and safely selects the next one", () => {
    const first = makeLibrary();
    const second = addLocalChatConversation(first, createLocalChatConversation("c2", stamp, "دوم"));
    const deleted = deleteLocalChatConversation(second, "c2");
    expect(deleted.activeConversationId).toBe("c1");
    expect(deleted.conversations.map((item) => item.id)).toEqual(["c1"]);
    expect(deleteLocalChatConversation(deleted, "c1")).toEqual({
      activeConversationId: null,
      conversations: [],
    });
  });

  it("round-trips local state and a portable backup", () => {
    const withMessage = appendLocalChatMessage(makeLibrary(), "c1", firstMessage, stamp);
    expect(parseLocalChatLibrary(serializeLocalChatLibrary(withMessage))).toEqual(withMessage);
    const backup = createLocalChatBackup(withMessage, stamp);
    expect(JSON.parse(backup)).toMatchObject({
      format: CHAT_LOCAL_LIBRARY_FORMAT, version: 1, exportedAt: stamp,
    });
    expect(parseLocalChatBackup(backup)).toEqual(withMessage);
  });

  it("loads empty state without saving and persists only on explicit save", () => {
    const storage = makeStorage();
    expect(loadLocalChatLibrary(storage)).toEqual(createEmptyChatLibrary());
    expect(storage.getItem(CHAT_LOCAL_STORAGE_KEY)).toBeNull();
    const library = makeLibrary();
    saveLocalChatLibrary(storage, library);
    expect(loadLocalChatLibrary(storage)).toEqual(library);
    clearLocalChatLibrary(storage);
    expect(storage.getItem(CHAT_LOCAL_STORAGE_KEY)).toBeNull();
  });

  it("rejects malformed, oversized and unsupported backup input", () => {
    expect(() => parseLocalChatLibrary("{")).toThrow();
    expect(() => parseLocalChatBackup("{")).toThrow();
    expect(() => parseLocalChatBackup(JSON.stringify({
      format: CHAT_LOCAL_LIBRARY_FORMAT, version: 2, exportedAt: stamp,
      activeConversationId: null, conversations: [],
    }))).toThrow(/Unsupported/);
  });

  it("rejects invalid roles, duplicate IDs and extra untrusted properties", () => {
    const library = makeLibrary();
    expect(() => appendLocalChatMessage(library, "c1", {
      ...firstMessage, id: "bad-role", role: "system" as never,
    }, stamp)).toThrow(/role/);
    expect(() => appendLocalChatMessage(library, "c1", {
      ...firstMessage, id: "bad-extra", apiKey: "not-allowed",
    } as never, stamp)).toThrow(/structure/);
    const duplicate = appendLocalChatMessage(library, "c1", firstMessage, stamp);
    expect(() => appendLocalChatMessage(duplicate, "c1", firstMessage, stamp)).toThrow(/duplicated/);
  });

  it("enforces message text length and conversation message count", () => {
    const library = makeLibrary();
    expect(() => appendLocalChatMessage(library, "c1", {
      ...firstMessage, id: "too-long", content: "x".repeat(MAX_CHAT_MESSAGE_LENGTH + 1),
    }, stamp)).toThrow(/8000/);
    let next = library;
    for (let index = 0; index < MAX_CHAT_MESSAGES_PER_CONVERSATION; index += 1) {
      next = appendLocalChatMessage(next, "c1", {
        ...firstMessage, id: "m" + index, content: "متن",
      }, stamp);
    }
    expect(() => appendLocalChatMessage(next, "c1", {
      ...firstMessage, id: "overflow", content: "بیشتر",
    }, stamp)).toThrow(/100 message/);
  });

  it("enforces conversation count and total stored text limits", () => {
    let library = createEmptyChatLibrary();
    for (let index = 0; index < MAX_CHAT_CONVERSATIONS; index += 1) {
      library = addLocalChatConversation(
        library, createLocalChatConversation("c" + index, stamp),
      );
    }
    expect(() => addLocalChatConversation(
      library, createLocalChatConversation("overflow", stamp),
    )).toThrow(/50 conversation/);

    let contentLibrary = addLocalChatConversation(
      createEmptyChatLibrary(), createLocalChatConversation("large", stamp),
    );
    for (let index = 0; index < 62; index += 1) {
      contentLibrary = appendLocalChatMessage(contentLibrary, "large", {
        ...firstMessage, id: "large-" + index, content: "x".repeat(MAX_CHAT_MESSAGE_LENGTH),
      }, stamp);
    }
    contentLibrary = appendLocalChatMessage(contentLibrary, "large", {
      ...firstMessage, id: "large-final", content: "x".repeat(4_000),
    }, stamp);
    expect(() => appendLocalChatMessage(contentLibrary, "large", {
      ...firstMessage, id: "large-overflow", content: "x",
    }, stamp)).toThrow(/500000/);
  });

  it("does not accept deleting or renaming a missing conversation", () => {
    const library = makeLibrary();
    expect(() => deleteLocalChatConversation(library, "missing")).toThrow(/does not exist/);
    expect(() => renameLocalChatConversation(library, "missing", "نام", stamp)).toThrow(/does not exist/);
  });

  it("keeps Unicode titles bounded without splitting code points", () => {
    const next = appendLocalChatMessage(makeLibrary(), "c1", {
      ...firstMessage, content: "🧠".repeat(150),
    }, stamp);
    expect(next.conversations[0].title.length).toBeLessThanOrEqual(120);
    expect(next.conversations[0].title).toBe("🧠".repeat(60));
  });
});
