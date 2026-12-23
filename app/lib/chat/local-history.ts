export const CHAT_LOCAL_LIBRARY_FORMAT = "farasoo-chat-library" as const;
export const CHAT_LOCAL_LIBRARY_VERSION = 1 as const;
export const CHAT_LOCAL_STORAGE_KEY = "farasoo-chat-library-v1";
export const MAX_CHAT_CONVERSATIONS = 50;
export const MAX_CHAT_MESSAGES_PER_CONVERSATION = 100;
export const MAX_CHAT_MESSAGE_LENGTH = 8_000;
export const MAX_CHAT_TITLE_LENGTH = 120;
export const MAX_CHAT_TOTAL_CONTENT_LENGTH = 500_000;
export const MAX_CHAT_LIBRARY_FILE_LENGTH = 2_500_000;

export type ChatMessageRole = "user" | "assistant";
export type LocalChatMessage = { id: string; role: ChatMessageRole; content: string; createdAt: string };
export type LocalChatConversation = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: LocalChatMessage[];
};
export type LocalChatLibrary = {
  activeConversationId: string | null;
  conversations: LocalChatConversation[];
};
type LocalChatBackup = LocalChatLibrary & {
  format: typeof CHAT_LOCAL_LIBRARY_FORMAT;
  version: typeof CHAT_LOCAL_LIBRARY_VERSION;
  exportedAt: string;
};

export interface ChatLocalStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function isTimestamp(value: unknown): value is string {
  return typeof value === "string" && value.length <= 64 && !Number.isNaN(Date.parse(value));
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function hasOnlyKeys(record: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(record).every((key) => allowed.includes(key));
}
function truncateByCodeUnits(value: string, maxLength: number): string {
  let result = "";
  for (const character of value) {
    if (result.length + character.length > maxLength) break;
    result += character;
  }
  return result;
}

function validateMessage(value: unknown): asserts value is LocalChatMessage {
  if (!isRecord(value) || !hasOnlyKeys(value, ["id", "role", "content", "createdAt"])) {
    throw new TypeError("Chat message structure is invalid");
  }
  if (typeof value.id !== "string" || !/^[A-Za-z0-9_-]{1,80}$/.test(value.id)) {
    throw new TypeError("Chat message ID is invalid");
  }
  if (value.role !== "user" && value.role !== "assistant") {
    throw new TypeError("Chat message role is invalid");
  }
  if (
    typeof value.content !== "string" ||
    value.content.trim().length === 0 ||
    value.content.length > MAX_CHAT_MESSAGE_LENGTH
  ) {
    throw new RangeError("Chat message content is empty or exceeds the 8000 character limit");
  }
  if (!isTimestamp(value.createdAt)) throw new TypeError("Chat message timestamp is invalid");
}

function validateConversation(value: unknown): asserts value is LocalChatConversation {
  if (!isRecord(value) || !hasOnlyKeys(value, ["id", "title", "createdAt", "updatedAt", "messages"])) {
    throw new TypeError("Chat conversation structure is invalid");
  }
  if (typeof value.id !== "string" || !/^[A-Za-z0-9_-]{1,80}$/.test(value.id)) {
    throw new TypeError("Chat conversation ID is invalid");
  }
  if (
    typeof value.title !== "string" ||
    value.title.trim().length === 0 ||
    value.title.length > MAX_CHAT_TITLE_LENGTH
  ) {
    throw new TypeError("Chat conversation title is invalid");
  }
  if (!isTimestamp(value.createdAt) || !isTimestamp(value.updatedAt)) {
    throw new TypeError("Chat conversation timestamps are invalid");
  }
  if (!Array.isArray(value.messages) || value.messages.length > MAX_CHAT_MESSAGES_PER_CONVERSATION) {
    throw new RangeError("Chat conversation message count is invalid");
  }
  const seenMessageIds = new Set<string>();
  for (const message of value.messages) {
    validateMessage(message);
    if (seenMessageIds.has(message.id)) throw new TypeError("Chat message ID is duplicated");
    seenMessageIds.add(message.id);
  }
}

function validateLibrary(value: unknown): asserts value is LocalChatLibrary {
  if (!isRecord(value) || !hasOnlyKeys(value, ["activeConversationId", "conversations"])) {
    throw new TypeError("Chat library structure is invalid");
  }
  if (!Array.isArray(value.conversations) || value.conversations.length > MAX_CHAT_CONVERSATIONS) {
    throw new RangeError("Chat library conversation count is invalid");
  }
  if (
    value.activeConversationId !== null &&
    (typeof value.activeConversationId !== "string" || value.activeConversationId.length > 80)
  ) {
    throw new TypeError("Active chat conversation ID is invalid");
  }
  const seenConversationIds = new Set<string>();
  let totalContentLength = 0;
  for (const conversation of value.conversations) {
    validateConversation(conversation);
    if (seenConversationIds.has(conversation.id)) throw new TypeError("Chat conversation ID is duplicated");
    seenConversationIds.add(conversation.id);
    for (const message of conversation.messages) totalContentLength += message.content.length;
  }
  if (totalContentLength > MAX_CHAT_TOTAL_CONTENT_LENGTH) {
    throw new RangeError("Chat library exceeds the 500000 character limit");
  }
  if (value.activeConversationId !== null && !seenConversationIds.has(value.activeConversationId)) {
    throw new TypeError("Active chat conversation does not exist");
  }
}

export function createEmptyChatLibrary(): LocalChatLibrary {
  return { activeConversationId: null, conversations: [] };
}

export function createLocalChatConversation(
  id: string,
  now = new Date().toISOString(),
  title = "گفت‌وگوی تازه",
): LocalChatConversation {
  const conversation = { id, title, createdAt: now, updatedAt: now, messages: [] };
  validateConversation(conversation);
  return conversation;
}

export function addLocalChatConversation(
  library: LocalChatLibrary,
  conversation: LocalChatConversation,
): LocalChatLibrary {
  validateLibrary(library);
  validateConversation(conversation);
  if (library.conversations.length >= MAX_CHAT_CONVERSATIONS) {
    throw new RangeError("Chat library has reached the 50 conversation limit");
  }
  if (library.conversations.some((item) => item.id === conversation.id)) {
    throw new TypeError("Chat conversation ID is duplicated");
  }
  const next = {
    activeConversationId: conversation.id,
    conversations: [conversation, ...library.conversations],
  };
  validateLibrary(next);
  return next;
}

export function appendLocalChatMessage(
  library: LocalChatLibrary,
  conversationId: string,
  message: LocalChatMessage,
  updatedAt = new Date().toISOString(),
): LocalChatLibrary {
  validateLibrary(library);
  validateMessage(message);
  if (!isTimestamp(updatedAt)) throw new TypeError("Chat update timestamp is invalid");
  const conversation = library.conversations.find((item) => item.id === conversationId);
  if (!conversation) throw new TypeError("Chat conversation does not exist");
  if (conversation.messages.length >= MAX_CHAT_MESSAGES_PER_CONVERSATION) {
    throw new RangeError("Chat conversation has reached the 100 message limit");
  }
  if (conversation.messages.some((item) => item.id === message.id)) {
    throw new TypeError("Chat message ID is duplicated");
  }
  let title = conversation.title;
  if (conversation.messages.length === 0 && message.role === "user" && title === "گفت‌وگوی تازه") {
    title = truncateByCodeUnits(message.content.trim(), MAX_CHAT_TITLE_LENGTH);
  }
  const next = {
    ...library,
    activeConversationId: conversationId,
    conversations: library.conversations.map((item) =>
      item.id === conversationId
        ? { ...item, title, updatedAt, messages: [...item.messages, message] }
        : item,
    ),
  };
  validateLibrary(next);
  return next;
}

export function renameLocalChatConversation(
  library: LocalChatLibrary,
  conversationId: string,
  title: string,
  updatedAt = new Date().toISOString(),
): LocalChatLibrary {
  validateLibrary(library);
  if (!isTimestamp(updatedAt)) throw new TypeError("Chat update timestamp is invalid");
  if (typeof title !== "string" || title.trim().length === 0 || title.length > MAX_CHAT_TITLE_LENGTH) {
    throw new TypeError("Chat conversation title is invalid");
  }
  if (!library.conversations.some((item) => item.id === conversationId)) {
    throw new TypeError("Chat conversation does not exist");
  }
  const next = {
    ...library,
    conversations: library.conversations.map((item) =>
      item.id === conversationId ? { ...item, title: title.trim(), updatedAt } : item,
    ),
  };
  validateLibrary(next);
  return next;
}

export function deleteLocalChatConversation(
  library: LocalChatLibrary,
  conversationId: string,
): LocalChatLibrary {
  validateLibrary(library);
  if (!library.conversations.some((item) => item.id === conversationId)) {
    throw new TypeError("Chat conversation does not exist");
  }
  const conversations = library.conversations.filter((item) => item.id !== conversationId);
  return {
    activeConversationId:
      library.activeConversationId === conversationId ? (conversations[0]?.id ?? null) : library.activeConversationId,
    conversations,
  };
}

export function serializeLocalChatLibrary(library: LocalChatLibrary): string {
  validateLibrary(library);
  const serialized = JSON.stringify(library);
  if (serialized.length > MAX_CHAT_LIBRARY_FILE_LENGTH) throw new RangeError("Chat library state is too large");
  return serialized;
}
export function parseLocalChatLibrary(serialized: string): LocalChatLibrary {
  if (typeof serialized !== "string") throw new TypeError("Chat library state must contain text");
  if (serialized.length > MAX_CHAT_LIBRARY_FILE_LENGTH) throw new RangeError("Chat library state is too large");
  const parsed: unknown = JSON.parse(serialized);
  validateLibrary(parsed);
  return parsed;
}

export function createLocalChatBackup(
  library: LocalChatLibrary,
  exportedAt = new Date().toISOString(),
): string {
  validateLibrary(library);
  if (!isTimestamp(exportedAt)) throw new TypeError("A valid chat backup timestamp is required");
  const backup: LocalChatBackup = {
    format: CHAT_LOCAL_LIBRARY_FORMAT,
    version: CHAT_LOCAL_LIBRARY_VERSION,
    exportedAt,
    activeConversationId: library.activeConversationId,
    conversations: library.conversations,
  };
  const serialized = JSON.stringify(backup, null, 2);
  if (serialized.length > MAX_CHAT_LIBRARY_FILE_LENGTH) throw new RangeError("Chat backup file is too large");
  return serialized;
}

export function parseLocalChatBackup(serialized: string): LocalChatLibrary {
  if (typeof serialized !== "string") throw new TypeError("Chat backup must contain text");
  if (serialized.length > MAX_CHAT_LIBRARY_FILE_LENGTH) throw new RangeError("Chat backup file is too large");
  const parsed: unknown = JSON.parse(serialized);
  if (
    !isRecord(parsed) ||
    parsed.format !== CHAT_LOCAL_LIBRARY_FORMAT ||
    parsed.version !== CHAT_LOCAL_LIBRARY_VERSION ||
    !isTimestamp(parsed.exportedAt) ||
    !hasOnlyKeys(parsed, ["format", "version", "exportedAt", "activeConversationId", "conversations"])
  ) {
    throw new TypeError("Unsupported or invalid FARASOO chat backup");
  }
  const library = { activeConversationId: parsed.activeConversationId, conversations: parsed.conversations };
  validateLibrary(library);
  return library;
}

/** Load only when called by the UI; malformed data is never overwritten automatically. */
export function loadLocalChatLibrary(storage: ChatLocalStorage): LocalChatLibrary {
  const serialized = storage.getItem(CHAT_LOCAL_STORAGE_KEY);
  return serialized === null ? createEmptyChatLibrary() : parseLocalChatLibrary(serialized);
}
/** Persist only when explicitly called after the user chooses to save. */
export function saveLocalChatLibrary(storage: ChatLocalStorage, library: LocalChatLibrary): void {
  storage.setItem(CHAT_LOCAL_STORAGE_KEY, serializeLocalChatLibrary(library));
}
export function clearLocalChatLibrary(storage: ChatLocalStorage): void {
  storage.removeItem(CHAT_LOCAL_STORAGE_KEY);
}
