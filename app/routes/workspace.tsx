import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, KeyboardEvent } from "react";
import {
  createWorkspaceDocument,
  createWorkspaceLibrary,
  createWorkspaceLibraryBackup,
  MAX_WORKSPACE_DOCUMENT_CONTENT_LENGTH,
  MAX_WORKSPACE_DOCUMENTS,
  MAX_WORKSPACE_LIBRARY_CONTENT_LENGTH,
  MAX_WORKSPACE_LIBRARY_FILE_LENGTH,
  parseWorkspaceLibraryBackup,
  parseWorkspaceLibraryState,
} from "../lib/workspace-library";
import {
  canAutosaveWorkspaceLibrary,
  createWorkspaceAutosaver,
  LEGACY_WORKSPACE_STORAGE_KEY,
  WORKSPACE_STORAGE_KEY,
} from "../lib/workspace-autosave";
import type { WorkspaceLibrary } from "../lib/workspace-library";
import type { Route } from "./+types/workspace";
import { createSocialMetadata } from "../lib/seo";

const pageTitle = "فضای کار | فراسو";
const pageDescription = "دفتر یادداشت محلی فراسو برای نوشتن، جست‌وجو و پشتیبان‌گیری در همین مرورگر؛ بدون حساب ابری یا اتصال فعال هوش مصنوعی.";
export const meta: Route.MetaFunction = ({ location }) => [
  { title: pageTitle },
  { name: "description", content: pageDescription },
  { name: "robots", content: "noindex,follow" },
  ...createSocialMetadata(pageTitle, pageDescription, location.pathname),
];

const starters = [
  "ایده‌ام را به مسئله و راه‌حل تبدیل کن",
  "برای یک پروژه، محدوده و مراحل اجرا را مشخص کن",
  "یک موضوع را با مثال‌های ساده توضیح بده",
];

type SaveState = "loading" | "pending" | "saved" | "unavailable";

function createDocumentId(): string {
  try {
    return `note-${crypto.randomUUID()}`;
  } catch {
    return `note-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function createBlankLibrary(): WorkspaceLibrary {
  const document = createWorkspaceDocument(createDocumentId());
  return createWorkspaceLibrary(document);
}

export default function Workspace() {
  const [library, setLibrary] = useState<WorkspaceLibrary | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("loading");
  const [storageNeedsRecovery, setStorageNeedsRecovery] = useState(false);
  const [backupMessage, setBackupMessage] = useState("");
  const [search, setSearch] = useState("");
  const [titleDraft, setTitleDraft] = useState("");
  const backupInputRef = useRef<HTMLInputElement>(null);
  const autosaverRef = useRef<ReturnType<typeof createWorkspaceAutosaver> | null>(null);
  const lastScheduledLibraryRef = useRef<WorkspaceLibrary | null>(null);
  const hydratedRef = useRef(hydrated);
  hydratedRef.current = hydrated;
  const storageNeedsRecoveryRef = useRef(storageNeedsRecovery);
  storageNeedsRecoveryRef.current = storageNeedsRecovery;

  function saveLibrary(nextLibrary: WorkspaceLibrary) {
    setLibrary(nextLibrary);
    if (!canAutosaveWorkspaceLibrary(hydratedRef.current, nextLibrary, storageNeedsRecoveryRef.current)) {
      return;
    }
    const autosaver = autosaverRef.current;
    if (!autosaver) return;
    autosaver.schedule(nextLibrary);
    lastScheduledLibraryRef.current = nextLibrary;
  }

  const activeDocument = library?.documents.find(
    (document) => document.id === library.activeDocumentId,
  );

  const visibleDocuments = useMemo(() => {
    if (!library) return [];
    const query = search.trim().toLocaleLowerCase("fa-IR");
    if (!query) return library.documents;
    return library.documents.filter((document) =>
      `${document.title}\n${document.content}`.toLocaleLowerCase("fa-IR").includes(query),
    );
  }, [library, search]);

  useEffect(() => {
    try {
      const serialized = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
      if (serialized !== null) {
        try {
          setLibrary(parseWorkspaceLibraryState(serialized));
        } catch {
          // Never overwrite unreadable data automatically. The user can restore
          // a valid backup or explicitly start a new local workspace.
          setLibrary(createBlankLibrary());
          setStorageNeedsRecovery(true);
          setSaveState("unavailable");
        }
      } else {
        const legacyDraft = window.localStorage.getItem(LEGACY_WORKSPACE_STORAGE_KEY);
        const initialDocument = createWorkspaceDocument(
          createDocumentId(),
          new Date().toISOString(),
          legacyDraft?.trim() ? "یادداشت قبلی" : "یادداشت تازه",
          legacyDraft ?? "",
        );
        setLibrary(createWorkspaceLibrary(initialDocument));
      }
    } catch {
      setLibrary(createBlankLibrary());
      setStorageNeedsRecovery(true);
      setSaveState("unavailable");
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    let autosaver: ReturnType<typeof createWorkspaceAutosaver> | null = null;
    try {
      autosaver = createWorkspaceAutosaver(window.localStorage, setSaveState);
      autosaverRef.current = autosaver;
    } catch {
      setSaveState("unavailable");
    }

    const flush = () => autosaver?.flush();
    const flushWhenHidden = () => {
      if (document.visibilityState === "hidden") autosaver?.flush();
    };

    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", flushWhenHidden);

    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", flushWhenHidden);
      autosaver?.dispose();
      if (autosaverRef.current === autosaver) autosaverRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!canAutosaveWorkspaceLibrary(hydrated, library, storageNeedsRecovery)) return;
    if (lastScheduledLibraryRef.current === library) return;
    const autosaver = autosaverRef.current;
    if (!autosaver) return;
    autosaver.schedule(library);
    lastScheduledLibraryRef.current = library;
  }, [library, hydrated, storageNeedsRecovery]);

  useEffect(() => {
    setTitleDraft(activeDocument?.title ?? "");
  }, [activeDocument?.id, activeDocument?.title]);

  useEffect(() => {
    function handleSaveShortcut(event: globalThis.KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "s") return;
      event.preventDefault();
      if (storageNeedsRecovery) {
        setBackupMessage("ابتدا دفتر را بازیابی کن؛ ذخیرهٔ خودکار برای جلوگیری از بازنویسی دادهٔ قبلی متوقف است.");
        return;
      }
      const saved = autosaverRef.current?.flush() ?? false;
      setBackupMessage(saved
        ? "آخرین تغییرات دفتر ذخیره شد."
        : "ذخیرهٔ فوری انجام نشد؛ وضعیت فضای ذخیره‌سازی را بررسی کن.");
    }

    window.addEventListener("keydown", handleSaveShortcut);
    return () => window.removeEventListener("keydown", handleSaveShortcut);
  }, [storageNeedsRecovery]);

  function updateActiveDocument(update: (content: string) => string) {
    if (!library || !activeDocument) return;
    const nextContent = update(activeDocument.content);
    const otherContentLength = library.documents
      .filter((document) => document.id !== activeDocument.id)
      .reduce((total, document) => total + document.content.length, 0);
    if (
      nextContent.length > MAX_WORKSPACE_DOCUMENT_CONTENT_LENGTH ||
      otherContentLength + nextContent.length > MAX_WORKSPACE_LIBRARY_CONTENT_LENGTH
    ) {
      setBackupMessage("محدودیت اندازهٔ دفتر رسید؛ بخشی از متن را کوتاه کن یا از آن نسخهٔ پشتیبان بگیر.");
      return;
    }
    saveLibrary({
      ...library,
      documents: library.documents.map((document) =>
        document.id === activeDocument.id
          ? { ...document, content: nextContent, updatedAt: new Date().toISOString() }
          : document,
      ),
    });
    setBackupMessage("");
  }

  function handleCreateDocument() {
    if (!library) return;
    if (library.documents.length >= MAX_WORKSPACE_DOCUMENTS) {
      setBackupMessage("حداکثر ۱۰۰ یادداشت در این نسخه پشتیبانی می‌شود.");
      return;
    }
    const document = createWorkspaceDocument(createDocumentId());
    saveLibrary({
      activeDocumentId: document.id,
      documents: [document, ...library.documents],
    });
    setSearch("");
    setBackupMessage("یادداشت تازه ساخته شد.");
  }

  function handleDeleteDocument() {
    if (!library || !activeDocument || library.documents.length <= 1) return;
    if (!window.confirm(`یادداشت «${activeDocument.title}» حذف شود؟ این کار از دفتر محلی همین مرورگر حذفش می‌کند.`)) {
      return;
    }
    const documents = library.documents.filter((document) => document.id !== activeDocument.id);
    saveLibrary({ activeDocumentId: documents[0].id, documents });
    setBackupMessage("یادداشت حذف شد.");
  }

  function commitDocumentTitle() {
    if (!library || !activeDocument) return;
    const title = titleDraft.trim().slice(0, 120) || "یادداشت تازه";
    setTitleDraft(title);
    saveLibrary({
      ...library,
      documents: library.documents.map((document) =>
        document.id === activeDocument.id
          ? { ...document, title, updatedAt: new Date().toISOString() }
          : document,
      ),
    });
  }

  function handleBackupExport() {
    if (!library) return;
    try {
      const serialized = createWorkspaceLibraryBackup(library);
      const blob = new Blob([serialized], { type: "application/json;charset=utf-8" });
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `fraso-workspace-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setBackupMessage("نسخهٔ پشتیبان کامل دفتر دانلود شد؛ متن‌ها رمزنگاری نشده‌اند.");
    } catch {
      setBackupMessage("ساخت نسخهٔ پشتیبان انجام نشد. اندازهٔ دفتر یا فضای ذخیره‌سازی را بررسی کن.");
    }
  }

  async function handleBackupImport(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    try {
      if (file.size > MAX_WORKSPACE_LIBRARY_FILE_LENGTH) {
        throw new RangeError("Backup file is too large");
      }
      const importedLibrary = parseWorkspaceLibraryBackup(await file.text());
      const currentHasContent = Boolean(library?.documents.some((document) => document.content.trim()));
      if (
        !storageNeedsRecovery &&
        currentHasContent &&
        !window.confirm("کل دفتر فعلی با محتوای فایل پشتیبان جایگزین می‌شود. ادامه می‌دهی؟")
      ) {
        setBackupMessage("بازیابی لغو شد؛ دفتر فعلی تغییر نکرد.");
        return;
      }
      saveLibrary(importedLibrary);
      setStorageNeedsRecovery(false);
      setSearch("");
      setBackupMessage("دفتر از فایل پشتیبان بازیابی شد.");
    } catch {
      setBackupMessage("فایل پشتیبان معتبر فراسو نیست یا اندازه/ساختار آن از حد مجاز بیشتر است.");
    } finally {
      input.value = "";
    }
  }

  function handleStartFresh() {
    if (!window.confirm("فضای ذخیره‌شدهٔ خراب/خوانده‌نشده جایگزین یک دفتر خالی می‌شود. قبل از ادامه مطمئن شو نسخهٔ پشتیبان دیگری داری.")) {
      return;
    }
    const fresh = createBlankLibrary();
    saveLibrary(fresh);
    setStorageNeedsRecovery(false);
    setBackupMessage("دفتر تازه ساخته شد. یادداشت قبلی قابل‌بازیابی نیست مگر از نسخهٔ پشتیبان.");
  }

  function handleStarter(prompt: string) {
    updateActiveDocument((current) => current ? `${current}\n\n${prompt}:\n` : `${prompt}:\n`);
  }

  function handleTitleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.blur();
    }
  }

  const saveLabel = storageNeedsRecovery
    ? "نیازمند بازیابی"
    : saveState === "saved"
      ? "ذخیره شد"
      : saveState === "pending"
        ? "در انتظار ذخیره"
        : saveState === "unavailable"
          ? "ذخیره‌سازی در دسترس نیست"
          : "در حال بازیابی";

  return <div className="page-wrap workspace-wrap">
    <section className="page-hero workspace-hero">
      <span className="eyebrow">PERSONAL STUDIO / WORKSPACE</span>
      <h1>جایی برای<br /><em>فکرهایی که می‌سازند.</em></h1>
      <p className="page-lead">یادداشت‌ها را در دفترهای جدا نگه دار، جست‌وجو کن و از کل دفتر نسخهٔ پشتیبان بگیر. در این نسخه اطلاعات فقط در فضای ذخیره‌سازی همین مرورگر و همین دستگاه است؛ حساب کاربری و همگام‌سازی ابری هنوز فعال نیست.</p>
    </section>

    <section className="workspace-grid">
      <div className="workspace-editor">
        <div className="workspace-toolbar">
          <div>
            <span className="eyebrow">PERSONAL LIBRARY / LOCAL</span>
            <h2>دفتر ایده‌ها</h2>
          </div>
          <span className={`save-indicator ${saveState === "saved" ? "is-saving" : saveState === "pending" ? "is-pending" : saveState === "unavailable" ? "is-unavailable" : ""}`} role="status" aria-live="polite"><i />{saveLabel}</span>
        </div>

        {storageNeedsRecovery && <div className="workspace-recovery" role="alert">
          <strong>دفتر قبلی خوانده نشد.</strong>
          <p>برای جلوگیری از پاک‌شدن اطلاعات، فراسو آن را خودکار جایگزین نکرده است. یک نسخهٔ پشتیبان معتبر بازیابی کن یا پس از بررسی، دفتر تازه بساز.</p>
          <button type="button" className="copy-link-button" onClick={handleStartFresh}>شروع با دفتر خالی</button>
        </div>}

        <div className="workspace-library-bar">
          <label className="sr-only" htmlFor="workspace-search">جست‌وجو در یادداشت‌ها</label>
          <input id="workspace-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="جست‌وجو در عنوان و متن یادداشت‌ها..." />
          <button type="button" className="workspace-create-button" onClick={handleCreateDocument} disabled={storageNeedsRecovery || !hydrated}>یادداشت تازه +</button>
        </div>
        <p className="workspace-search-summary" role="status" aria-live="polite">
          {search.trim()
            ? `${visibleDocuments.length.toLocaleString("fa-IR")} نتیجه از ${(library?.documents.length ?? 0).toLocaleString("fa-IR")} یادداشت`
            : `${(library?.documents.length ?? 0).toLocaleString("fa-IR")} یادداشت در دفتر`}
          {" · "}ذخیرهٔ فوری: Ctrl/⌘ + S
        </p>

        <div className="workspace-document-list" aria-label="فهرست یادداشت‌ها">
          {visibleDocuments.map((document) => <button
            type="button"
            key={document.id}
            className={`workspace-document-tab ${document.id === library?.activeDocumentId ? "is-active" : ""}`}
            onClick={() => {
              if (!library) return;
              saveLibrary({ ...library, activeDocumentId: document.id });
            }}
            aria-pressed={document.id === library?.activeDocumentId}
          >
            <strong>{document.title}</strong>
            <small>{new Date(document.updatedAt).toLocaleDateString("fa-IR")}</small>
          </button>)}
          {visibleDocuments.length === 0 && <p className="workspace-empty-search">یادداشتی با این عبارت پیدا نشد.</p>}
        </div>

        {activeDocument ? <>
          <div className="workspace-document-heading">
            <label className="sr-only" htmlFor="workspace-document-title">عنوان یادداشت فعال</label>
            <input
              id="workspace-document-title"
              value={titleDraft}
              maxLength={120}
              onChange={(event) => {
                const title = event.target.value;
                setTitleDraft(title);
                // Persist non-empty title edits as they happen so pagehide/unmount
                // can flush the latest title even if the field never blurs.
                if (!library || !activeDocument || !title.trim()) return;
                saveLibrary({
                  ...library,
                  documents: library.documents.map((document) =>
                    document.id === activeDocument.id
                      ? { ...document, title, updatedAt: new Date().toISOString() }
                      : document,
                  ),
                });
              }}
              onBlur={commitDocumentTitle}
              onKeyDown={handleTitleKeyDown}
              aria-label="عنوان یادداشت فعال"
            />
            <span className="workspace-document-count">{library?.documents.length ?? 0} / {MAX_WORKSPACE_DOCUMENTS}</span>
            <button type="button" className="copy-link-button workspace-delete-button" onClick={handleDeleteDocument} disabled={(library?.documents.length ?? 0) <= 1 || storageNeedsRecovery}>حذف یادداشت</button>
          </div>
          <label className="sr-only" htmlFor="workspace-draft">متن یادداشت شخصی</label>
          <textarea
            id="workspace-draft"
            value={activeDocument.content}
            onChange={(event) => updateActiveDocument(() => event.target.value)}
            placeholder="ایده، مسئله یا طرح اولیه‌ات را اینجا بنویس..."
            rows={16}
            disabled={storageNeedsRecovery}
          />
          <div className="workspace-editor-footer">
            <span>{activeDocument.content.length.toLocaleString("fa-IR")} نویسه</span>
            <button type="button" className="copy-link-button" onClick={() => {
              if (window.confirm("متن این یادداشت پاک شود؟")) updateActiveDocument(() => "");
            }}>پاک‌کردن متن</button>
          </div>
        </> : <p className="workspace-empty-search">ابتدا یک یادداشت انتخاب کن یا یادداشت تازه بساز.</p>}

        <div className="workspace-backup-tools">
          <button type="button" className="copy-link-button" onClick={handleBackupExport} disabled={!library || storageNeedsRecovery}>دانلود پشتیبان کامل</button>
          <input
            id="workspace-backup-file"
            ref={backupInputRef}
            className="sr-only"
            type="file"
            accept=".json,application/json"
            onChange={handleBackupImport}
          />
          <label className="copy-link-button workspace-backup-import" htmlFor="workspace-backup-file">بازیابی دفتر از فایل</label>
        </div>
        <p className="workspace-backup-status" role="status" aria-live="polite">
          {backupMessage || "نسخهٔ پشتیبان شامل همهٔ یادداشت‌ها و انتخاب فعلی است. فایل پشتیبان رمزنگاری نشده است."}
        </p>
      </div>

      <aside className="workspace-side">
        <div className="ai-status-card">
          <div className="ai-status-top"><span className="ai-orb">✳</span><span className="connection-badge"><i /> اتصال در انتظار تنظیم</span></div>
          <span className="eyebrow">AI ENGINE</span>
          <h3>همکاری هوشمند، با اتصال واقعی.</h3>
          <p>موتور AI هنوز به سرویس امن متصل نشده است. پس از اتصال سمت سرور به KHERADVAR یا ارائه‌دهندهٔ منتخب، این بخش فعال می‌شود.</p>
          <button className="button button-disabled" type="button" disabled>گفت‌وگو با AI — غیرفعال</button>
        </div>
        <div className="quick-prompts">
          <span className="eyebrow">IDEA STARTERS</span>
          <h3>از کجا شروع کنیم؟</h3>
          {starters.map((prompt, index) => <button type="button" key={prompt} onClick={() => handleStarter(prompt)} disabled={!activeDocument || storageNeedsRecovery}><span>0{index + 1}</span>{prompt}<b>↙</b></button>)}
        </div>
        <div className="privacy-note"><span>◇</span><p>یادداشت‌ها در همین مرورگر ذخیره می‌شوند و رمزنگاری اختصاصی ندارند. رمز عبور، کلید API یا اطلاعات حساس را اینجا ننویس. برای انتقال بین دستگاه‌ها از پشتیبان امن استفاده کن.</p></div>
      </aside>
    </section>
  </div>;
}
