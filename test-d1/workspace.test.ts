import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it } from "vitest";
import {
  createWorkspaceDocument,
  deleteWorkspaceDocument,
  getWorkspaceDocument,
  listWorkspaceDocuments,
  updateWorkspaceDocument,
  type WorkspaceD1,
  type WorkspaceStatement,
} from "../app/lib/workspace-repository";

type TestStatement = WorkspaceStatement;
type TestDatabase = {
  prepare(query: string): TestStatement;
};

const db = (env as unknown as { DB: TestDatabase }).DB as unknown as WorkspaceD1;
const ownerA = "workspace-test-user-a";
const ownerB = "workspace-test-user-b";

afterEach(async () => {
  await db
    .prepare("DELETE FROM workspace_documents WHERE owner_user_id IN (?, ?)")
    .bind(ownerA, ownerB)
    .run();
});

describe("private Workspace repository on the Workers D1 runtime", () => {
  it("scopes list and detail reads to the authenticated owner ID", async () => {
    const document = await createWorkspaceDocument(db, ownerA, "یادداشت خصوصی");
    await updateWorkspaceDocument(db, ownerA, document.id, {
      content: "محتوای اختصاصی کاربر اول",
    });

    expect(await getWorkspaceDocument(db, ownerB, document.id)).toBeUndefined();
    expect(await listWorkspaceDocuments(db, ownerB)).toEqual([]);
    expect(await getWorkspaceDocument(db, ownerA, document.id)).toMatchObject({
      id: document.id,
      title: "یادداشت خصوصی",
      content: "محتوای اختصاصی کاربر اول",
    });
  });

  it("prevents a different owner from changing or deleting a document", async () => {
    const document = await createWorkspaceDocument(db, ownerA, "سند مالک اول");

    const updateAttempt = await updateWorkspaceDocument(db, ownerB, document.id, {
      title: "تغییر غیرمجاز",
      content: "نباید ذخیره شود",
    });
    const deleteAttempt = await deleteWorkspaceDocument(db, ownerB, document.id);

    expect(updateAttempt).toBeUndefined();
    expect(deleteAttempt).toBe(false);
    expect(await getWorkspaceDocument(db, ownerA, document.id)).toMatchObject({
      title: "سند مالک اول",
      content: "",
    });
  });

  it("allows the owner to update and delete only their own document", async () => {
    const document = await createWorkspaceDocument(db, ownerA);

    const updated = await updateWorkspaceDocument(db, ownerA, document.id, {
      title: "طرح پروژه",
      content: "گام اول\nگام دوم",
    });
    expect(updated).toMatchObject({
      id: document.id,
      title: "طرح پروژه",
      content: "گام اول\nگام دوم",
    });

    expect(await deleteWorkspaceDocument(db, ownerA, document.id)).toBe(true);
    expect(await getWorkspaceDocument(db, ownerA, document.id)).toBeUndefined();
  });

  it("validates owner, content size, title and pagination before issuing unsafe writes", async () => {
    await expect(listWorkspaceDocuments(db, "")).rejects.toThrow(RangeError);
    await expect(listWorkspaceDocuments(db, ownerA, 0)).rejects.toThrow(RangeError);
    await expect(createWorkspaceDocument(db, ownerA, "   ")).rejects.toThrow(RangeError);

    const document = await createWorkspaceDocument(db, ownerA);
    await expect(
      updateWorkspaceDocument(db, ownerA, document.id, {
        content: "x".repeat(80_001),
      }),
    ).rejects.toThrow(RangeError);
  });
});
