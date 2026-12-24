# FARASOO site consolidation roadmap

## Goal

Move the public experience currently served from `/mr-siavash-ai/` into the native FARASOO application shell. Visitors should use one design system, one primary navigation, and route-aware internal navigation. The current static pages and their working capabilities are source material to migrate, not disposable prototypes.

## Decisions and guardrails

- Public pages migrate to native application routes under the main origin.
- Preserve existing content, interactions, local data, course progress, media assets, and accessible behavior while each page is migrated.
- Keep old URLs as compatibility redirects only after the replacement route has parity and tests.
- Keep authoring, support, administration, legacy, and private workspace surfaces out of public navigation and search indexes. Their access controls must be evaluated before exposing any replacement route.
- Do not iframe the old site as a substitute for integration.
- Do not delete the legacy assets or service worker until all dependent features have a verified replacement.
- Update canonical URLs, sitemap entries, service-worker caches, internal links, and tests with each migration batch.
- Production deployment remains a separate approval step.

## Source inventory

The legacy subtree currently contains 31 HTML documents:

| Area | Source pages | Migration direction |
|---|---|---|
| Entry and identity | `index.html` | Native home/about/navigation; identity and site map now have dedicated native routes |
| Projects | `projects.html`, `project-catalog.json` | Native `/projects` route; first migration slice |
| Learning | `academy.html`, `python.html`, `kali-linux.html`, `ai-academy/index.html` | Native `/learn` checklist route now preserves the legacy `mrsiavash-progress-*` keys; reconcile remaining course content with Academy |
| Knowledge and editorial | `news/index.html`, `news/gpt-live-1-2-full-duplex-video.html` | Native news/editorial routes; knowledge and research now have native routes |
| Engineering and lab | — | Native `/ai-engineering`, `/software-engineering`, `/cybersecurity`, and `/lab` routes added in this batch |
| Tools and studios | `content.html`, `studio.html`, `subtitle-studio.html` | Native `/content` hub, `/studio` portfolio, `/tools`, `/json-workbench`, and `/subtitle-studio`; legacy authoring and publishing APIs remain separate |
| App integration | `agent.html`, `ai-workspace.html` | Public `/agent` UAI discovery is native and read-only; AI Workspace remains noindex and unexposed until its relay, provider-key vault, and server-side authorization receive a dedicated security review |
| Contact, legal and fallback | `privacy.html`, `404.html` | Contact is native; reconcile legal and not-found routes |
| Restricted/internal | `admin-support.html`, `academy-content-studio.html`, `academy-runner.html`, `legacy-app.html` | Keep private/noindex; migrate only after access and data boundaries are verified |

There are also shared CSS/JS bundles, a project catalog, a search index, offline caches, course payloads, and service-worker behavior. They must be inventoried by feature before being retired.

## Migration batches

1. **Foundation and public information:** native `/projects`, `/knowledge`, `/research`, and `/contact`; primary navigation, home entry points, metadata, filtering, and sitemap. Keep old source intact during the parity period.
2. **Engineering reference pages:** native `/ai-engineering`, `/software-engineering`, `/cybersecurity`, and `/lab`, using a shared topic renderer and one structured content catalogue.
3. **Public information architecture:** news and remaining public landing pages. Reuse existing native About/News routes where suitable.
4. **Learning parity:** native `/learn` preserves the old local checklist keys; map remaining legacy course entry points to native Academy and migrate missing curriculum without resetting local progress.
5. **Tools and creative environments:** native `/tools`, `/json-workbench`, `/subtitle-studio`, `/content`, and `/studio` are in place. The content hub aggregates existing public native routes and curated articles; it does not fabricate records or expose the legacy authoring API. The Digital Studio preserves the legacy local bookmark key and maps saved core projects to their current names.
6. **Application and restricted surfaces:** `/agent` publishes a public read-only UAI contract and native public index. The old Agent index no longer lists AI Workspace. AI Workspace itself remains noindex and is not exposed or migrated; its relay API, provider credential vault, and session boundary require a separate security/authorization review. Admin, support authoring, and private workspace capabilities remain restricted.
7. **Legacy retirement:** redirect old public URLs, remove duplicate navigation and sitemap entries, then retire only assets proven unused by code search and tests.

## Acceptance criteria

- The main navigation never sends visitors to a separately branded legacy shell for a migrated public feature.
- Every migrated feature works in the main shell on desktop and mobile, including keyboard navigation.
- Existing user-created local data and learning progress survive migration.
- Internal/private pages remain inaccessible to unauthorized visitors and absent from public indexes.
- Each old public URL has either a tested replacement/redirect or an explicit documented exception.
- Build, type checks, unit tests, D1 tests, accessibility checks, and performance budgets pass before merge.


## Status in this change set

The following sections now have native routes using the primary FARASOO shell:

- `/projects`
- `/knowledge` (including client-side text search and category filters)
- `/research`
- `/contact`
- `/ai-engineering`
- `/software-engineering`
- `/cybersecurity`
- `/lab`
- `/identity`
- `/site-map`
- `/learn` (retains the legacy localStorage progress keys)
- `/tools`
- `/json-workbench` (bounded local processing; no network upload or browser-storage persistence)
- `/subtitle-studio` (SRT/WebVTT editing, local video preview, quality checks, batch retiming and export; no upload or persistence)
- `/content` (native hub for existing public news, knowledge, research, Academy, projects, and curated editorial; no synthetic content)
- `/studio` (current four-product portfolio, search, and local bookmarks; preserves `mr-siavash-ai.studio.saved.v1`)
- `/agent` (public read-only UAI interface; no tool execution or private data access)

Their legacy source documents remain in place during the parity period. The rest of the 31-document source inventory is not yet considered migrated.

The native knowledge route has dedicated unit coverage for category filtering, combined text search, and empty results. Shared section styling is defined in the main application stylesheet, including narrow-screen layouts for the knowledge filters and research question details.

The engineering topic pages share one typed content catalogue and one renderer for cards, checklists, comparison tables, code examples and references. The lab records are explicitly labelled as planned and not yet executed.

The public identity profile and categorized site directory now use native routes. The directory intentionally lists only routes served by the main application; it does not send visitors back into the legacy sub-application.

The native `/learn` route retains the exact legacy localStorage key prefix and the existing track/lesson identifiers for the three personal checklists, so progress remains visible on the same browser. Learning backup format v3 exports these three checklist tracks plus the old 12-lesson Python course progress, and imports prior v1/v2 backups; restoring checklist and Python course progress merges completed markers by union without clearing local progress. The JSON workbench is implemented with bounded parsing and serialization limits matching the legacy utility, and it does not persist or upload the user's JSON.

The learning-backup v3 change adds only the three known public checklist stores (`python`, `web`, `security-ai`) and the validated legacy Python course store to backup files. Unknown localStorage keys remain excluded. Invalid known progress blocks export rather than being silently omitted. Version-1 and version-2 backup files remain importable; restoring progress unions completed markers and participates in the existing rollback-on-write-failure flow.

The native subtitle studio reuses the bounded parser/validator/serializer core and its regression cases. Subtitle files are limited to 2 MiB and 1,000 cues; local video preview is limited to 500 MiB. The browser uses object URLs and revokes them on replacement or unmount; files are not uploaded or persisted.

The legacy GPT-Live-1.2 editorial article now exists once in the typed curated article catalogue, retaining its original FARASOO publication date of 2026-12-20 and ordered body blocks. The native news list merges curated content with D1 publications without duplicate slugs; the detail loader resolves a curated fallback even when D1 is connected. Its native canonical route is included in the public sitemap.

The native `/academy/python` page preserves all 12 lessons and 12 practical tasks from the previous Python course. It reads and writes the exact `mr-siavash-ai.python-course.v1` key with the original `{v: 1, current, done}` shape, so existing lesson markers and the current lesson remain available. Backup v3 includes that progress with validation and union-based restore.

Learning backup format v4 now includes the three legacy Academy stores: course checklist and last-visited metadata, assessment history/project deliverables, and JavaScript practice completion/attempt counts. Only the six known legacy course IDs and six practice IDs are accepted; records are size-bounded and validated. Restore unions completed lesson/project/practice markers, retains the newer assessment result/history, preserves the current local course selection when present, and uses the existing transactional rollback path. Versions 1–3 remain importable.

The six legacy Academy knowledge checks and capstone rubrics are now served by the native assessment route. Their original 80% pass threshold, result history and project-deliverable markers are retained in the original local assessment key. The six old JavaScript practice challenges are available from the native practice route; users run examples in their own local environment and submit output text for comparison. Submitted code/output is not executed or stored, while challenge completion and attempt counts retain the original local practice key. Assessment and practice routes are listed in the native sitemap.


### Explicitly deferred private capability

The former AI Workspace is intentionally not promoted into the public native shell. Its client-side provider vault, model credentials, chat/relay calls, and local session handling have not passed a new server-side authorization and threat-model review. The legacy page continues to carry `noindex,nofollow`; it is excluded from the canonical public Agent index and root `llms.txt`. This is a deliberate security boundary, not a claim that the private Workspace was migrated.

No D1 schema or production data was changed as part of this migration. The old Gateway content database currently contains no rows with `status = published`, so `/content` uses existing published native sections and curated editorial rather than displaying fabricated results.


### Published-content proxy — production

The public content library reads the legacy Gateway only through the same-origin routes /api/published-content and /api/published-content/:slug. Both routes accept GET only, enforce bounded query values and response sizes, and call the existing mr-siavash-ai-gateway Worker through the GATEWAY service binding. The production Worker enables the fetch_redirect_error compatibility flag so redirects are rejected rather than followed implicitly. The UI renders returned body text as text, permits only HTTPS references, and does not expose create, edit, upload, publish, or administrative operations.

The current Gateway content table has no published records, so the public endpoint correctly returns an empty list (items: [], count: 0). This integration does not migrate or mutate D1 data and does not create placeholder content.
