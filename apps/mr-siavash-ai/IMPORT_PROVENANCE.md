# Import provenance — MR_SIAVASH_AI website source

This directory preserves the complete source snapshot that was matched to the requested legacy website by its responsive layout and grouped hamburger navigation.

- Source repository: https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI
- Source branch: `main`
- Source commit: `6cd7b42da80a8ec3492da942ae74f71f7e5588e1`
- Source commit timestamp: `2026-12-19T23:03:57Z`
- Source tree: `bb1bc6165958685311711556917371f42ad4e158`
- Imported files: **318**
- Destination: `legacy/mr-siavash-ai-source/`

## Preservation and execution boundary

This is an archival source copy, not a second active application runtime. The current FARASOO application remains under `app/`; the already-imported classic static site remains under `public/mr-siavash-ai/`. The responsive navigation drawer has been adapted to the real FARASOO routes in `app/components/site-shell.tsx`.

The source `.github/workflows/` files are nested inside this archive directory. GitHub Actions only discovers workflows from the repository-root `.github/workflows/` directory, so these archived files are not active workflows in FARASOO. Do not copy historical deployment workflows into the root without a separate review.

No production deployment, Worker configuration change, database migration, secret change, Telegram webhook change, or external service activation is part of this import. The original source repository remains unchanged.

## Source identity note

The GitHub repository exactly named `MR_SIAVASH_IR` was not visible in the connected account's accessible repository list. The source selected above is the 318-file Persian-first website whose README and page source contain the requested grouped hamburger navigation. The separate `MR_SIAVASH_IR_H_BOT` repository is a one-page chat-games app and was not used as the website source.

The source commit and file paths are preserved for traceability. This document does not assert that the original GitHub repository has been deleted or that deletion is safe.
