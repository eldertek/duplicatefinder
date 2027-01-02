## 1.11.4 - 2027-01-02
### Changed
- Compare Free and Pro directly in the Nextcloud app. See how exact duplicates, similar photos and multi-group reviews differ.
- Clarify which features need a pilot account or subscription and how online validation works.
- Localize the pilot invitation and offer links in English, French, German and Spanish. Existing dismissal choices are preserved.

## 1.11.3 - 2026-12-24
### Changed
- Invite administrators and service providers to try Pro during the pilot with no purchase obligation. The invitation has a separate per-user preference and is hidden when Pro is installed.
- The pilot link opens a prefilled WhatsApp draft in French, English or German only on request. No server, account, file or scan data is included.
- The local Pro format count remains available on demand through the Help menu.

## 1.11.2 - 2026-12-10
### Added
- **Local post-scan Pro Format Preview counter** (`lib/Service/ProFormatPreviewService.php`, `lib/Controller/ScanApiController.php`, `appinfo/routes.php`, `src/components/ProUpgradeModal.vue`, `src/App.vue`, `src/tools/duplicatePreferences.js`): Computes a 100% local, privacy-preserving summary on the Nextcloud server (zero external network calls, zero telemetry, bounded 2,000-row primary-key windows) counting indexed user files and total byte volume across the four non-exact format packs supported by Duplicate Finder Pro v0.2 (Documents & PDF, HEIC/RAW & bursts, Video & Audio, and Archives). Displays the real server count in `ProUpgradeModal` and in a dismissible non-intrusive post-scan summary banner whenever `duplicatefinder_pro` is not installed.
- **Complete 40-locale translations for Pro Format Preview**: Added native translations in French (`fr`), German (`de`, `de_DE`), and all 40 fallback dictionaries (`l10n-fallback/*.json`), and updated `appinfo/info.xml` `<website>` metadata in compliance with `info.xsd`.

## 1.11.1 - 2026-11-28
### Fixed
- **Database migration index name length on Nextcloud 28-31 ([#252](https://github.com/eldertek/duplicatefinder/issues/252))**: Shortened the composite `(acknowledged, hash, type)` index name in `Version11019Date20261119000500` from `duplicatefinder_dups_ack_hash_type_idx` (38 chars) to `df_dups_ack_hash_type_idx` (25 chars) to comply with Nextcloud's 30-character identifier limit across MariaDB, MySQL, PostgreSQL, and SQLite, while keeping backwards compatibility for instances where the previous index already exists. Added a regression unit test verifying all migrations in `lib/Migration/` enforce the 30-character limit.

## 1.11.0 - 2026-11-28
### Added
- **Read-only CLI command `occ duplicates:stats`** (`lib/Command/DuplicateStats.php`, `appinfo/info.xml`): Streams indexed duplicates in batches of 200 and reports global totals, per-user reclaimable space, top file extensions, top wasted folders, and unindexed users, with `--user/-u`, `--min-size/-m`, `--top/-t`, `--output=table|json`, and `--include-shared` options.
- **Top Wasted Folders breakdown and Markdown export in Advanced/Expert sidebar** (`src/tools/duplicateStats.js`, `src/tools/duplicateSelectionAndExport.js`, `src/components/DuplicateNavigation.vue`): Ranks folders by reclaimable space while respecting protected origin folders, supports one-click folder prefix filtering, and adds a full `Export Markdown` audit report download alongside CSV and JSON exports.
- **Quick Copy Comparison panel and group Markdown audit summary** (`src/components/DuplicateDetails.vue`, `src/tools/duplicateSelectionAndExport.js`): Adds a collapsible side-by-side copy comparison table (file & folder, UTC modification time, size, path depth, and keep recommendation) with one-click `Copy Markdown` and `Export Markdown` actions in both the panel and the `More actions` menu.
- **Non-intrusive Duplicate Finder Pro information modal** (`src/components/ProUpgradeModal.vue`, `src/App.vue`, `src/components/DuplicateNavigation.vue`, `src/tools/duplicatePreferences.js`, `lib/Controller/PageController.php`): Explains the optional 19 EUR one-time offline Ed25519 companion app while keeping Community 100% AGPL-3.0; shows automatically once when duplicates exist, persists "Do not show again" per user, offers discreet manual reopen from the topbar and Help menu, and hides completely whenever `duplicatefinder_pro` is enabled.

### Improved
- **Complete 40-locale fallback translation parity**: Added native translations for French (`fr`), German (`de`, `de_DE`), Spanish (`es`), Italian (`it`), Dutch (`nl`), Portuguese (`pt_BR`, `pt_PT`), and Japanese (`ja`), and brought all 40 locales in `l10n-fallback/` to 100% merged coverage across all runtime strings without overwriting existing Transifex translations.

## 1.10.48 - 2026-11-26
### Fixed
- **UI centering polish across navigation, menus, details, and settings (#251)**:
  - Centered `Confirmed` and `Not confirmed` section navigation headers, chevron collapse toggles, and `DuplicateListItem` rows, thumbnails, and file-size slots via `:deep()` flex rules in `DuplicateNavigation.vue` and `DuplicateListItem.vue`.
  - Balanced vertical centering and padding across `.sort-option` (including `.sort-option.active`), `.category-more-option`, and `.search-type-option` in `DuplicateNavigation.vue` and `SearchBar.vue`, and aligned `.reclaimable-summary-badge` vertically.
  - Aligned Projects and Help `.menu-item` entries (`DuplicateNavigation.vue`), using CSS grid for Help entries with multi-line descriptions so icons stay centered.
  - Centered `.group-status-pill`, `.toolbar-button`, `.dropdown-menu button`, table column headers (`.col-preview`, `.col-name`, `.col-size`, `.col-status`, `.col-actions`), `.file-name-badge`, `.metadata-badge`, and `.file-status-badge` in `DuplicateDetails.vue` and `DuplicateFileDisplay.vue`.
  - Protected settings header SVG icons (`flex-shrink: 0`) across `FilterSettings.vue`, `OriginFoldersSettings.vue`, `ExcludedFoldersSettings.vue`, and `ProjectsSettings.vue`, centered `.filter-type` badges, and added clean path wrapping on `.selected-folder span`.

## 1.10.47 - 2026-11-26
### Fixed
- **UI polish and visual consistency (#250)**:
  - Centered `Normal`, `Advanced`, and `Expert` interface mode buttons (`display: inline-flex`, zero core margin/border bleed) and aligned active border color with the primary fill to remove visual artifacts in dark and light themes.
  - Eliminated the unintended horizontal scrollbar and left-edge clipping in the Sort & Filter dropdown across English and German (`de`, `de_DE`) locales (`overflow-x: hidden`, sidebar-safe width, zero-margin options).
  - Made active segments in the category segmented bar (`All | Images | Videos | More`) fill flush edge-to-edge with zero dark bottom gap and zero light right-border seam.
  - Unified typography tokens (`--df-font-family`, `--df-font-size-*`) and inherited font rules across buttons, inputs, selects, sidebar controls, details view, and dialogs.

## 1.10.46 - 2026-11-26
### Changed
- **Cleaner, more flexible sidebar (#249)**:
  - Introduced persisted **Interface mode** levels (`Normal`, `Advanced`, `Expert`) inside the Sort & Filter menu so normal users get an uncluttered sidebar while power users keep full controls (`Export CSV/JSON`, `Top extensions`, inline size/copy selectors).
  - Grouped **Minimum copies** (`Any count`, `3+ copies`, `5+ copies`) directly inside the Sort & Filter dropdown alongside **Sort order** and **Minimum file size**, removing duplicate controls from the default sidebar and making the dropdown scrollable cleanly.
  - Replaced the multi-row file-type pills with a compact single-row segmented bar (`All | Images | Videos | More`) opening a popover for `Audio`, `Documents`, `Archives`, and `> 10 MB`, keeping the **Folder filter** visible right underneath.
- **Complete German (`de`, `de_DE`) and French (`fr`) sidebar translations**: Translated all 44 newly added sidebar and sort-menu labels to eliminate mixed-language text.

## 1.10.45 - 2026-11-25
### Fixed
- **Database integrity (#248)**: Batched migration (`Version11022Date20261122000000`) deduplicates existing `path_hash` rows in `oc_duplicatefinder_finfo` and enforces a unique index (`duplicatefinder_ph_uniq_idx`), with atomic upsert handling in `FileInfoService` and distinct-path deduplication in `occ duplicates:list-all`.
- **Duplicate folder management (#193)**: Full `Keep this folder` bulk UI workflow, `GET /api/duplicates/folders` API, and `occ duplicates:folders` CLI command with origin-folder and Live Photo protections.
- **Security & reliability hardening**: Enforced CSRF checks on mutating API endpoints, hardened origin/excluded/empty-folder authorization and path-traversal checks, added scoped share scanning guards, removed global lock-table wipes in favor of scoped concurrency locks for scans and DB repair passes, and eliminated raw `v-html` rendering sinks.
- **Lean frontend bundle**: Removed unused experimental frontend workbench panels so the compiled Nextcloud bundle stays lean and fast (~3.6 MB) while preserving triage filters, reclaimable-space sorting, CWE-1236-safe CSV/JSON exports, and keyboard shortcuts.

## 1.10.44 - 2026-11-23
### Added
- **Toggle Bulk Delete view keyboard shortcut (`b`)** (`src/tools/keyboardShortcuts.js`, `src/App.vue`). Registered the `b` (`toggle-bulk-delete-view`) shortcut in `SHORTCUT_DEFINITIONS`, `SINGLE_KEY_ACTIONS`, and the `?` keyboard shortcuts `<dialog>`, wired `App.vue` (`toggleBulkDeleteView()`) to switch cleanly between the `details` triage view (when `hasDuplicates` is true) and the `bulk-delete` review view without triggering any deletion when `b` is pressed outside editable controls and open modal dialogs, and annotated the Bulk Delete / Back to duplicates topbar buttons with `aria-keyshortcuts="b"`.

## 1.10.43 - 2026-11-23
### Added
- **Select safe duplicate copies keyboard shortcut (`a`)** (`src/tools/keyboardShortcuts.js`, `src/components/DuplicateDetails.vue`, `src/App.vue`). Registered the `a` (`select-duplicate-copies`) shortcut in `SHORTCUT_DEFINITIONS`, `SINGLE_KEY_ACTIONS`, and the `?` keyboard shortcuts `<dialog>`, wired `App.vue` to invoke `selectAllFiles()` on the active `DuplicateDetails` group when `a` is pressed outside editable controls and open modal dialogs (strictly preserving `defaultSelectAllTargetFiles` and the Last-Copy Safety Guard), and updated `.select-all-button` with `:disabled="defaultSelectAllTargetFiles.length === 0"` and `aria-keyshortcuts="a"`.

## 1.10.42 - 2026-11-23
### Added
- **Export filtered JSON report keyboard shortcut (`x`)** (`src/tools/keyboardShortcuts.js`, `src/components/DuplicateNavigation.vue`, `src/App.vue`). Registered the `x` (`export-json-report`) shortcut in `SHORTCUT_DEFINITIONS`, `SINGLE_KEY_ACTIONS`, and the `?` keyboard shortcuts `<dialog>`, wired `App.vue` (`exportFilteredJsonReport()` via `exportFilteredReport('exportFilteredJson')`) to invoke `DuplicateNavigation.vue` (`exportFilteredJson()`) for structured `duplicatefinder.report.v1` JSON export when `filteredDuplicatesForExport` is non-empty and `x` is pressed outside editable controls and open modal dialogs, and annotated `.export-json-button` with `aria-keyshortcuts="x"`.

## 1.10.41 - 2026-11-23
### Added
- **Export filtered CSV report keyboard shortcut (`e`)** (`src/tools/keyboardShortcuts.js`, `src/components/DuplicateNavigation.vue`, `src/App.vue`). Registered the `e` (`export-csv-report`) shortcut in `SHORTCUT_DEFINITIONS`, `SINGLE_KEY_ACTIONS`, and the `?` keyboard shortcuts `<dialog>`, wired `App.vue` (`exportFilteredCsvReport()`) to invoke `DuplicateNavigation.vue` (`exportFilteredCsv()`) for CWE-1236-safe CSV export when `filteredDuplicatesForExport` is non-empty and `e` is pressed outside editable controls and open modal dialogs, and annotated `.export-csv-button` with `aria-keyshortcuts="e"`.

## 1.10.40 - 2026-11-23
### Added
- **Jump to largest reclaimable group keyboard shortcut (`g`)** (`src/tools/keyboardShortcuts.js`, `src/components/DuplicateNavigation.vue`, `src/App.vue`). Registered the `g` (`jump-to-largest-group`) shortcut in `SHORTCUT_DEFINITIONS`, `SINGLE_KEY_ACTIONS`, and the `?` keyboard shortcuts `<dialog>`, wired `App.vue` (`jumpToLargestDuplicateGroup()`) and `DuplicateNavigation.vue` (`jumpToLargestGroup()`) to select and scroll to `largestDuplicateGroup` when `g` is pressed outside editable controls and open modal dialogs, and annotated `.largest-group-jump-button` with `aria-keyshortcuts="g"`.

## 1.10.39 - 2026-11-23
### Added
- **Reset all active filters keyboard shortcut (`0`) and polite `aria-live` filtered group announcement** (`src/tools/keyboardShortcuts.js`, `src/components/DuplicateNavigation.vue`, `src/App.vue`). Registered the `0` (`reset-all-filters`) shortcut in `SHORTCUT_DEFINITIONS`, `SINGLE_KEY_ACTIONS`, and the `?` keyboard shortcuts `<dialog>`, wired `App.vue` to invoke `resetNavigationFilters()` when `0` is pressed outside editable controls and open modal dialogs, updated filter reset buttons with `aria-keyshortcuts="r 0"`, and added an `.sr-only` `role="status"` `aria-live="polite"` `aria-atomic="true"` region (`filteredGroupsAnnouncement`) in `DuplicateNavigation.vue` announcing filtered duplicate group counts.

## 1.10.38 - 2026-11-23
### Added
- **Copy active group hash keyboard shortcut (`y`)** (`src/tools/keyboardShortcuts.js`, `src/components/DuplicateDetails.vue`, `src/App.vue`). Registered the `y` (`copy-group-hash`) shortcut in `SHORTCUT_DEFINITIONS`, `SINGLE_KEY_ACTIONS`, and the `?` keyboard shortcuts `<dialog>`, wired `App.vue` to invoke `copyGroupHash()` on the active `DuplicateDetails` group (when multiple copies and a valid `fullGroupHash` are present, suppressed inside editable controls and open modal dialogs), and annotated the `Copy hash` button with `aria-keyshortcuts="y"`.

## 1.10.37 - 2026-11-23
### Added
- **1-click `Copy hash` button and short hash formatting in group header** (`src/tools/duplicateHashHelper.js`, `src/components/DuplicateDetails.vue`). Added the pure `formatShortHash` helper (12-char lowercase hex prefix) and a 44x44px-compliant `Copy hash` action in the group header summary banner using `copyTextSafely`, complete with `aria-live="polite"` feedback (`Copied` / `Copy failed`).

## 1.10.36 - 2026-11-23
### Added
- **Reset all active filters keyboard shortcut (`r`)** (`src/tools/keyboardShortcuts.js`, `src/components/DuplicateNavigation.vue`, `src/App.vue`). Registered the `r` (`reset-filters`) shortcut in `SHORTCUT_DEFINITIONS`, `SINGLE_KEY_ACTIONS`, and the `?` keyboard shortcuts `<dialog>`, wired `resetNavigationFilters()` / `resetActiveFilters()` to clear all active filters and sorting when `hasActiveFilters` is true (suppressed inside editable controls and open modal dialogs), and annotated the reset filter buttons with `aria-keyshortcuts="r"`.

## 1.10.35 - 2026-11-23
### Added
- **Full keyboard keep-rule triage shortcuts (`n` Keep newest, `s` Keep shortest path)** (`src/tools/keyboardShortcuts.js`, `src/App.vue`). Completed the `o` / `n` / `s` / `c` duplicate triage shortcut suite by registering `n` (`keep-newest`) and `s` (`keep-shortest-path`) in `SHORTCUT_DEFINITIONS` and `SINGLE_KEY_ACTIONS`, and wiring `KEEP_SHORTCUT_RULES` in `App.vue` to invoke `applyKeepRule('newest')` and `applyKeepRule('shortest_path')` while staying suppressed inside editable inputs and open modal dialogs.

## 1.10.34 - 2026-11-23
### Added
- **Structured JSON report export (`duplicatefinder.report.v1`)** (`src/tools/duplicateSelectionAndExport.js`, `src/components/DuplicateNavigation.vue`). Added `JSON_REPORT_SCHEMA`, `buildDuplicatesJson`, and `downloadDuplicatesJson` (sharing `triggerBlobDownload` with `downloadDuplicatesCsv`) to serialize filtered duplicate groups with export timestamp, group count, total reclaimable bytes, and per-file metadata, paired with an accessible `Export JSON` button (`exportFilteredJson`) in `DuplicateNavigation.vue`.

## 1.10.33 - 2026-11-23
### Added
- **Individually removable active filter chips** (`src/tools/duplicateFilters.js`, `src/components/DuplicateNavigation.vue`). Added the pure `buildActiveFilterChips` helper producing ordered chip descriptors across all 6 triage filter dimensions (category, extension, folder query, minimum size preset, minimum copies preset, and search query) and rendered clickable, keyboard-accessible active filter chips (`removeFilterChip`, `clearSearchFilter`) in `DuplicateNavigation.vue` so each active filter can be cleared individually.

## 1.10.32 - 2026-11-23
### Added
- **Live active filter counter (`Reset filters (N)`)** (`src/tools/duplicateFilters.js`, `src/components/DuplicateNavigation.vue`). Added the pure `countActiveTriageFilters` helper counting active triage filters across all 6 dimensions (category, extension, folder query, minimum size preset, minimum copies preset, and search query) and wired `activeTriageFilterCount` and `resetFiltersButtonLabel` (`Reset filters ({count})` with `aria-live="polite"` and `tabular-nums`) in `DuplicateNavigation.vue`.

## 1.10.31 - 2026-11-23
### Added
- **Minimum copies filter selector (`Any count`, `3+ copies`, `5+ copies`)** (`src/tools/duplicateFilters.js`, `src/components/DuplicateNavigation.vue`). Added `MIN_COPIES_PRESETS` and the pure `filterDuplicatesByMinCopies` helper, along with an accessible `<select>` control (`#duplicate-min-copies-select`) in `DuplicateNavigation.vue` using CSS logical properties and 44px touch targets to filter duplicate groups by minimum copy count and update live category counts.

## 1.10.30 - 2026-11-23
### Added
- **Minimum file size filter selector (`Any size`, `>= 1 MB`, `>= 10 MB`, `>= 100 MB`)** (`src/tools/duplicateFilters.js`, `src/components/DuplicateNavigation.vue`). Added `MIN_SIZE_PRESETS` and the pure `filterDuplicatesByMinSize` helper, along with an accessible `<select>` control (`#duplicate-min-size-select`) in `DuplicateNavigation.vue` using CSS logical properties and 44px touch targets to filter duplicate groups by minimum file size.

## 1.10.29 - 2026-11-23
### Added
- **Live category counts `(N)` on quick filter chips** (`src/tools/duplicateFilters.js`, `src/components/DuplicateNavigation.vue`). Added a pure `computeCategoryCounts` helper and displayed live `(N)` group counts on every category filter chip (`All`, `Images`, `Videos`, `Audio`, `Documents`, `Archives`, `> 10 MB`) reflecting active search, minimum size, and folder prefix filters.

## 1.10.28 - 2026-11-23
### Added
- **Deterministic sort by reclaimable space (`Reclaimable space (most wasted first)`)** (`src/tools/duplicateSortHelper.js`, `src/tools/duplicatePreferences.js`, `src/components/DuplicateNavigation.vue`). Added a pure `duplicateSortHelper` supporting deterministic sorting by reclaimable space (`(count - 1) * size`), unit size, copy count, and name/path without mutating input arrays, exposed the `Reclaimable space (most wasted first)` (`reclaimable-desc`) sort option in `DuplicateNavigation.vue`, and persisted it via the strictly whitelisted `DEFAULT_ALLOWED_SORT_KEYS` triage preference storage.

## 1.10.27 - 2026-11-23
### Added
- **Compact group header summary banner** (`src/tools/duplicateGroupSummary.js`, `src/components/DuplicateDetails.vue`). Added a pure `computeGroupHeaderSummary` helper and an accessible header summary banner displaying total copies, redundant copies, reclaimable space, and protected origin copy count for the active duplicate group.
- **Quick triage keyboard shortcuts `o` and `c`** (`src/tools/keyboardShortcuts.js`, `src/App.vue`, `src/components/DuplicateDetails.vue`). Added `o` to apply the `Keep oldest` selection rule and `c` to clear the active file selection during duplicate triage, suppressed cleanly inside editable controls and open modal dialogs.

## 1.10.26 - 2026-11-23
### Added
- **Clear selection button and Escape shortcut in duplicate details** (`src/components/DuplicateDetails.vue`). Added a one-click `Clear selection` action in the deletion safety bar (restoring focus cleanly when activated) and an `Escape` shortcut to clear active file selections without interrupting open dialogs or dropdowns.
- **Accessible 1-click Copy path button and safe clipboard helper** (`src/tools/clipboardHelper.js`, `src/components/DuplicateFileDisplay.vue`). Added a pure `copyTextSafely` helper using `navigator.clipboard.writeText` with zero raw HTML manipulation, paired with a 44x44px-compliant `Copy path` button and polite `aria-live` feedback (`Copied` / `Copy failed`) on each duplicate file item.

## 1.10.25 - 2026-11-23
### Added
- **Top-3 extension breakdown insights and largest-group jump** (`src/tools/duplicateStats.js`, `src/components/DuplicateNavigation.vue`). Added pure duplicate storage insights computing the Top-3 reclaimable extensions with interactive filter chips and a one-click `Largest` jump button to focus the highest-reclaimable duplicate group.
- **Explicit empty-state machine for filtered vs initial duplicate lists** (`src/components/DuplicateNavigation.vue`). Distinguished `populated`, `filtered-empty` (with a one-click `Reset filters` action), and initial `empty` (`No duplicates found yet`) states across unacknowledged and acknowledged duplicate sections.

### Fixed
- **Restore Issue #193 `l10n-fallback/` translations in `l10n/`**. Re-applied missing fallback translation keys across all 40 locales (`l10n/*.json` and `l10n/*.js`) after Transifex sync `c9849d1` without overwriting existing Transifex translations.

## 1.10.24 - 2026-11-23
### Added
- **Master copy metadata badges for duplicate triage** (`src/tools/duplicateMetadataBadges.js`, `DuplicateFileDisplay.vue`, `DuplicateDetails.vue`). Added deterministic per-copy metadata badges (`Oldest`, `Newest`, `Shortest path`, `Protected origin`, and normalized folder path labels) to help identify the master copy before deleting duplicates.
- **Triage preferences persistence, folder prefix filtering, and filter reset** (`src/tools/duplicatePreferences.js`, `DuplicateNavigation.vue`). Persisted strictly whitelisted category filter and sort preferences per user in `localStorage`, added folder-prefix include/exclude queries (`/Photos` and `!/Backups`) to navigation filtering, and added a one-click reset filters control.
- **Deletion safety guard, live summary, and native `<dialog>` confirmation** (`src/tools/deleteSafetyGuard.js`, `DuplicateDetails.vue`). Added a pure deletion-plan guard with live counts for selected files, surviving copies, reclaimable storage, and all-copies warnings, backed by an accessible native `<dialog>` confirmation before executing file deletions.

## 1.10.23 - 2026-11-23
### Added
- **Smart keep-rule selection and CWE-1236-safe CSV export** (`src/tools/duplicateSelectionAndExport.js`, `DuplicateDetails.vue`, `DuplicateNavigation.vue`). Added one-click keep-rule actions (`oldest`, `newest`, `shortest_path`) to preselect redundant copies safely while respecting protected origin folders, paired with RFC 4180 CSV export hardened against spreadsheet formula injection (CWE-1236).
- **File-type filter chips and live reclaimable space badge** (`src/tools/duplicateFilters.js`, `DuplicateNavigation.vue`). Added instant category chips (`all`, `images`, `videos`, `audio`, `documents`, `archives`, `large`) and a live reclaimable storage badge for faster duplicate triage.
- **Keyboard shortcuts for duplicate triage** (`src/tools/keyboardShortcuts.js`, `App.vue`, `DuplicateNavigation.vue`, `SearchBar.vue`). Added keyboard navigation (`j`/`ArrowDown`, `k`/`ArrowUp`), search focus (`/`), and shortcut help (`?`, `Escape`), automatically suppressed inside editable form controls and `contenteditable` elements.

### Security
- **Eliminate `v-html`/`innerHTML` sinks in FAQ rendering** (`src/tools/faqParser.js`, `src/components/help/FAQ.vue`). Replaced raw HTML FAQ rendering with a structured token parser and safe text/link bindings.

### Fixed
- **CSS logical properties, mobile/keyboard accessibility, `ProjectDuplicates` pagination, and lint compliance**. Converted physical layout styles to CSS logical properties across components, hardened mobile responsiveness and `:focus-visible` keyboard navigation, fixed pagination advancement in `ProjectDuplicates.vue`, and resolved remaining ESLint and Stylelint issues.

## 1.10.22 - 2026-11-23
### Fixed
- **Deduplicate `path_hash` rows and enforce unique database index** ([#248](https://github.com/eldertek/duplicatefinder/issues/248)). Added migration `Version11022Date20261122000000` to backfill missing `path_hash` values, remove duplicate `path_hash` rows in `oc_duplicatefinder_finfo`, and replace `duplicatefinder_ph_idx` with a unique index. Handled concurrent insert/rename conflicts atomically in `FileInfoService` (`deleteOtherByPathHash`) and defensively deduplicated list-all queries in `FileInfoMapper` (`COUNT(DISTINCT path)`) and `ListAllDuplicates`.
- **Bulk deletion `protectedFileCount` preservation, XSS removal, and mobile layout wrap** (`BulkDeletionSettings.vue`). Preserved `protectedFileCount` and `hasOnlyProtectedFiles` in bulk preview groups, replaced `v-html` path rendering (`humanizePath`) with safe text bindings (`humanizePathParts`), guarded `group.filesToDelete` selections, added `:focus-visible` outlines, and improved mobile wrapping and spacing in `.summary-actions` and `.file-display`.

## 1.10.21 - 2026-11-22
### Added
- **Duplicate Folders report API and "Keep this folder" bulk UI** ([#193](https://github.com/eldertek/duplicatefinder/issues/193)). Added `GET /api/duplicates/folders` (`DuplicateApiController::listFolders`) backed by `FolderDuplicateService::findFolderDuplicatesReport()` and `fetchDuplicateFolders()` in `src/tools/api.js`, along with a `Scan duplicate folders` workflow in `BulkDeletionSettings.vue` to inspect identical folder groups, highlight protected origin folders, and keep one folder while deleting matching duplicate files from the other identical folders (preserving origin folder protections, kept node IDs, Live Photo deletion ordering, and optional post-delete empty-folder detection).

### Fixed
- **Duplicate folder pagination, reclaimable size calculation, and accessibility/i18n polish** ([#193](https://github.com/eldertek/duplicatefinder/issues/193)). Preserved exact pagination offsets when scanning all user duplicates for folder analysis, capped reclaimable folder size accounting across shared/protected folders, synced runtime `l10n/` and `l10n-fallback/` translations, and ensured WCAG AA contrast on the protected origin badge.

## 1.10.20 - 2026-11-20
### Fixed
- **Nextcloud App Store `info.xml` XSD validation for Portuguese locale**. Changed `lang="pt-pt"` on `<summary>` and `<description>` in `appinfo/info.xml` to `lang="pt"` (matching the official `l10n-code` enumeration in Nextcloud `info.xsd`, while keeping `l10n/pt_PT.*` untouched) and enforced `info.xsd` language code validation in `StoreMetadataAndBulkContrastTest`.

## 1.10.19 - 2026-11-20
### Added
- **Live Photo pair deletion protection and confirmation flow** ([#240](https://github.com/eldertek/duplicatefinder/issues/240), PR [#241](https://github.com/eldertek/duplicatefinder/pull/241), PR [#243](https://github.com/eldertek/duplicatefinder/pull/243)). Detected Live Photo still/video peers across `FileService`, `LivePhotoResolver`, `LivePhotoStatusService`, and `LivePhotoDeletionService`, handled HookConnector silent aborts and `409 Conflict` responses, required explicit confirmation before deleting a redundant complete Live Photo pair, protected the last complete pair and origin folders, and surfaced missing Live Photo video status in the UI.
- **Composite database index for duplicate group pagination** (PR [#244](https://github.com/eldertek/duplicatefinder/pull/244)). Added migration `Version11019Date20261119000500` creating `duplicatefinder_dups_ack_hash_type_idx` on `(acknowledged, hash, type)` so acknowledged and unacknowledged list queries read rows in index order.
- **40 full UI locales, 38-language App Store metadata, and refreshed Nextcloud 35.0.1 screenshots** (PR [#242](https://github.com/eldertek/duplicatefinder/pull/242), PR [#245](https://github.com/eldertek/duplicatefinder/pull/245), PR [#246](https://github.com/eldertek/duplicatefinder/pull/246)). Expanded `l10n-fallback/` to 40 locales at 100% runtime coverage (`542/542` keys) with plural-form merging in `scripts/merge_l10n_fallback.py`, expanded `appinfo/info.xml` `<summary>` and `<description>` parity to 38 languages, and added `img/preview-empty-folders.png` alongside updated Nextcloud 35.0.1 screenshots.

### Changed
- **Documentation and CI security hardening** (PR [#239](https://github.com/eldertek/duplicatefinder/pull/239), PR [#247](https://github.com/eldertek/duplicatefinder/pull/247)). Updated `README.md` with Live Photos behavior, full `occ` CLI reference, 40-locale coverage, and 4 store previews, and hardened GitHub Actions workflows including production-scoped dependency audits (`security-audit.yml`).

### Fixed
- **Localization plural forms and translator context** (PR [#237](https://github.com/eldertek/duplicatefinder/pull/237), PR [#238](https://github.com/eldertek/duplicatefinder/pull/238)). Switched deleted file and folder notifications in `src/tools/api.js` to Nextcloud `n()` plural forms, added translator context for `Acknowledge it`, and synced Transifex translations in `l10n/`.

## 1.10.18 - 2026-11-17
### Changed
- **Consistent button border radius, vibrant destructive Delete button, and one-click Reset for ignored empty folders** ([#236](https://github.com/eldertek/duplicatefinder/issues/236)). Updated `.empty-folders-scan-btn` (`Scan folders`) and `.empty-folders-delete-pill` (`Permanently delete {count} folders`) to use the standard application corner radius (`var(--border-radius-large, 8px)`) instead of pill rounding, aligned the Empty Folders delete button color with the topbar bulk delete button (`#d32f2f` at rest, `#b71c1c` on hover), added a one-click reset button (`.modal-reset-ignored-folders-button` and `.modal-restore-all-ignored-button`) to restore all ignored empty folders at once, and clarified the German translation of `Ignore: {count}` as `Ignorieren: {count}`

## 1.10.17 - 2026-11-16
### Fixed
- **Empty Folders Cleanup modal toolbar alignment, button colors, and folder deletion confirmation** ([#236](https://github.com/eldertek/duplicatefinder/issues/236)). Widened the `Empty Folders Cleanup` modal (`size="large"`) and prevented unwanted line breaks in `.empty-folders-modal__toolbar` so `Scan folders`, `Unselect all`, `Ignore: {count}`, and `Show: {count}` stay on a single line, enforced explicit button background and text colors so Nextcloud's global `button` stylesheet no longer tints the action or delete buttons blue, rendered the confirmation dialog inside the modal above `NcModal`'s stacking context, and expanded selected parent folders with empty subfolders so deleting a parent folder removes its empty subfolders deepest-first

## 1.10.16 - 2026-11-16
### Changed
- **Refined Empty Folders Cleanup modal layout, folder icons, and dynamic eye / crossed-out eye indicator** ([#236](https://github.com/eldertek/duplicatefinder/issues/236)). Tidied up the Empty Folders Cleanup modal header and toolbar with a primary `Scan folders` pill button on the left and compact `Unselect all`, `Ignore: {count}`, and `Show: {count}` / `Hide: {count}` controls on the right, added a clear `Empty folders found: {count}` counter, a dedicated `Permanently delete {count} folders` pill button, a `Selected folders` subheading, and a folder outline icon on each row, and updated the per-folder visibility toggle to display the open eye icon while visible and the crossed-out eye icon (with strikethrough line) once hidden

## 1.10.15 - 2026-11-16
### Added
- **Nextcloud confirmation dialog replacing native browser `window.confirm()`** ([#235](https://github.com/eldertek/duplicatefinder/issues/235)). Replaced native browser `window.confirm()` prompts with an accessible Nextcloud confirmation dialog (`role="alertdialog"`, `aria-modal="true"`, keyboard Escape and backdrop dismissal, and explicit `Cancel` and destructive confirmation buttons) when deleting all copies of a duplicate group (`Delete all copies`), confirming bulk duplicate deletion, or deleting empty folders, while keeping server-side `allowLastCopy` protection unchanged
- **Folder ignore/review system with crossed-out eye toggle and clean checkbox styling in Empty Folders cleanup** ([#236](https://github.com/eldertek/duplicatefinder/issues/236)). Styled empty folder selection checkboxes consistently with the duplicate file table (removing the thick dark browser outline), added a per-folder crossed-out eye button to ignore/hide reviewed or auto-regenerated directories (such as `.cache`) or restore their visibility, added a bulk `Ignore selected ({count})` button and a `Show ignored ({count})` / `Hide ignored ({count})` toggle, and persisted ignored empty folders per user across scans and reloads

### Fixed
- **Prevent native browser `title` tooltip from overlapping the duplicate count breakdown popover** ([#234](https://github.com/eldertek/duplicatefinder/issues/234)). Removed redundant native `title` attributes from `.topbar-title` and `.topbar-count-help` (keeping `aria-label`, `data-tooltip`, and `.topbar-count-tooltip`) so the browser's native tooltip no longer overlaps on top of the custom Nextcloud duplicate count breakdown popover

## 1.10.14 - 2026-11-16
### Added
- **Tooltip explaining the duplicate count and breakdown in the top header bar** ([#234](https://github.com/eldertek/duplicatefinder/issues/234)). Added an accessible info badge and hover/focus tooltip next to the `Duplicates ({count})` header showing the exact breakdown between unacknowledged and acknowledged duplicate groups, clarifying that excluded folders and ignored files are not counted, and indicating that the count reflects active scan results matching the current size filter

### Fixed
- **Reconcile total duplicate count with live accessible groups when a section reaches its end** ([#234](https://github.com/eldertek/duplicatefinder/issues/234)). Reconciled `pagination.totalItems` in `DuplicateApiController::list()` and `App.vue` once `isLastFetched` / `hasMore === false` is reached so stale database index rows whose files were removed outside single-file events no longer inflate the topbar duplicate counter before the next background cleanup or scan

## 1.10.13 - 2026-11-15
### Added
- **Optional detection and batch deletion of empty folders after duplicate cleanup** ([#231](https://github.com/eldertek/duplicatefinder/issues/231), PR [#233](https://github.com/eldertek/duplicatefinder/pull/233)). Added `EmptyFolderCleanupService` and `/api/empty-folders/scan` + `/api/empty-folders/delete` endpoints to detect directories left completely empty (or containing only empty subdirectories) after duplicate removal, with an opt-in checkbox and dedicated `Scan empty folders` action in `Bulk Delete`, plus an `Empty Folders` button and cleanup modal in the main topbar (`Check cleaned locations` or `Scan all folders`); strictly preserves the user root `/`, configured `Origin Folders`, `Excluded Folders`, shared/external mounts, and non-deletable directories, and deletes selected folders deepest-first
- **Read-only CLI command `occ duplicates:list-folders` to report identical folder trees** ([#193](https://github.com/eldertek/duplicatefinder/issues/193), PR [#229](https://github.com/eldertek/duplicatefinder/pull/229)). Added `FolderDuplicateService` and `duplicates:list-folders` (`--user`, `--min-size`, `--min-files`, `--limit`, `--output=table|json`) to identify directories whose recursive relative file paths, content hashes, and total sizes match 100%, collapsing identical subdirectories already covered by an identical parent folder pair

### Fixed
- **Coalesce rapid success notifications during bulk triage and deletion** ([#230](https://github.com/eldertek/duplicatefinder/issues/230), PR [#232](https://github.com/eldertek/duplicatefinder/pull/232)). Replaced the sequential success toast queue with an in-place live-updating notification (`(xN)` counter and shorter `2200 ms` timeout) and suppressed redundant per-file success toasts inside `deleteFiles()` so rapid acknowledgements or multi-file deletions never stack stale notifications down the right side of the screen, while keeping error notifications queued so failures remain visible
- **German (`de` and `de_DE`) translations for Empty Folders cleanup and duplicate nouns**. Added German translations for all new `Empty Folders` actions and dialogs and restored German noun translations (`Duplikat`, `Duplikatgruppe`, `Duplikatdetails`, `Du bist bereit!`) after automated Transifex sync

## 1.10.12 - 2026-11-14
### Added
- **Automatic batch loading when reaching the end of duplicate lists** ([#227](https://github.com/eldertek/duplicatefinder/issues/227)). Automatically loads the next batch of duplicate groups in both the `Unacknowledged` and `Acknowledged` sidebar sections as soon as you reach the second-to-last or last displayed entry (whether by clicking down the list, resolving or acknowledging groups, or scrolling to the bottom), continuing seamlessly until all available results are loaded

### Fixed
- **Offset-accurate pagination when resolving or acknowledging duplicate groups** ([#227](https://github.com/eldertek/duplicatefinder/issues/227)). Added exact `offset` and `nextOffset` tracking between `/api/duplicates/{type}` and the Vue state so deleting or acknowledging entries from an open batch never skips subsequent database rows on the next batch load, and restored German noun translations (`Duplikat`, `Duplikatgruppe`, `Duplikatdetails`) after automated Transifex sync

## 1.10.11 - 2026-11-13
### Added
- **CLI size sorting and minimum size filtering in `occ duplicates:list`** (Fix [#194](https://github.com/eldertek/duplicatefinder/issues/194), PR [#225](https://github.com/eldertek/duplicatefinder/pull/225)). Added `--sort` / `-s` (`default`, `size-desc`, `size-asc`) and `--min-size` / `-m` (`500K`, `10M`, `1G`, or bytes) options to `occ duplicates:list`, displayed group size, and factorized `parseSize()` / `formatSize()` helpers into `CMDUtils`

### Fixed
- **Strict `pageSize` cap in `FileDuplicateService::findAll()` and received share filtering in `occ duplicates:list-all`** ([#202](https://github.com/eldertek/duplicatefinder/issues/202), PR [#223](https://github.com/eldertek/duplicatefinder/pull/223), [#197](https://github.com/eldertek/duplicatefinder/issues/197), PR [#224](https://github.com/eldertek/duplicatefinder/pull/224)). Capped `FileDuplicateService::findAll()` at `$pageSize` across batches while advancing `CMDUtils::showDuplicates()` via `pageKey`, and filtered copies under received Nextcloud share mountpoints in `occ duplicates:list-all` via `ShareService`

## 1.10.10 - 2026-11-13
### Fixed
- **Center initial loading spinner in the viewport** ([#220](https://github.com/eldertek/duplicatefinder/issues/220)). Wrapped the initial `<NcLoadingIcon>` in `App.vue` inside a full-width/full-height flex container (`.app-loading-container` with `display: flex; align-items: center; justify-content: center; width: 100%; min-height: calc(100vh - var(--header-height, 50px));`) so the loading indicator appears in the exact center of the screen instead of sitting at the left edge of `<NcContent>`

## 1.10.9 - 2026-11-12
### Fixed
- **Pixel-centered More actions dropdown arrow and consistent `not-allowed` cursor on disabled buttons** ([#206](https://github.com/eldertek/duplicatefinder/issues/206)). Centered the downward arrow inside the `34x34` `More actions` dropdown button with even `10x6` dimensions (`13px` top/bottom and `11px` left/right margins) and `padding: 0`, and set `pointer-events: none` on button children along with `cursor: not-allowed !important` on disabled buttons and their inner labels so hovering over the text of a disabled button (`Delete Selected` / `Bulk Delete`) never drops the `not-allowed` cursor

## 1.10.8 - 2026-11-12
### Fixed
- **Balanced left/right table edge spacing, clean Select All checkbox styling and pointer cursor, wider Preview column, Select All button toggle, and hover highlights/tooltips** ([#206](https://github.com/eldertek/duplicatefinder/issues/206)). Balanced the horizontal spacing between the left table edge and the first checkbox with the right table edge and the far-right delete button (`172px` action column for 4-button rows and `130px` for 3-button rows with `box-sizing: border-box`), removed the dark native outline around the top-left Select All checkbox so all checkboxes share identical custom styling and a `pointer` cursor on hover, widened the `Preview` column (`92px`) for balanced spacing before the `Name & Path` divider, made clicking the `Select All` button a second time toggle selection off, unified hover border highlights on the green `Acknowledge` (`<button>`) and red `Delete` buttons, and added instant hover tooltips (`data-tooltip`) on all icon-only action buttons

## 1.10.7 - 2026-11-12
### Changed
- **Table header Select All checkbox, uniform column divider and heading alignment, and complete German translations** ([#206](https://github.com/eldertek/duplicatefinder/issues/206)). Added a top-left `Select All` checkbox in the duplicate files table header that toggles selection of all deletable copies in the active duplicate group, added a vertical column divider before `Preview` matching the other columns, aligned all column headings (`Preview`, `Name & Path`, `Size`, `Status`, `Actions`) and cell contents consistently to the left of their dividers, and completed German (`de` and `de_DE`) translations for all table headings (`Größe`, `Aktionen`, `Name & Pfad`, `Vorschau`, `Status`) and recent UI strings in `l10n/de.json`, `l10n/de.js`, `l10n/de_DE.json`, and `l10n/de_DE.js`

## 1.10.6 - 2026-11-12
### Fixed
- **Opaque sort/filter dropdown menu, no automatic scan banner on page load/reload, and pixel-centered action button icons** ([#206](https://github.com/eldertek/duplicatefinder/issues/206)). Gave the sort and filter dropdown next to the search bar (as well as sidebar and toolbar popups) a solid opaque surface, stronger elevation shadow, and `z-index: 2000` stacking context so underlying sidebar items never bleed through in dark or translucent themes; prevented visiting or reloading the page from automatically showing the scan progress banner or activating interactive scan status during background cron runs, while persisting cleared stale states and registering a PHP shutdown handler so interrupted scans always mark completion cleanly; and centered all action button icons (`Open Folder`, `Open File`, `Keep Folder`, `Delete`, and `Protected`) with even `16x16` SVG dimensions, balanced `viewBox` coordinates, and explicit flex/margin resets

## 1.10.5 - 2026-11-12
### Changed
- **Visual refresh for the main duplicate details view and single top-right Bulk Delete button** ([#206](https://github.com/eldertek/duplicatefinder/issues/206)). Modernized the right-hand duplicate details panel with a structured group header and status badge, an elevated summary toolbar with icon action buttons (`Select All`, `Delete Selected`, `Acknowledge`/`Unacknowledge`, `Preview`, and `Copy File Hash`), a unified file table card with column headers (`Preview`, `Name & Path`, `Size`, `Status`, `Actions`), per-file size and `Original`/`Duplicate`/`Protected` status badges, and compact square icon buttons for `Open Folder`, `Open File`, `Keep Folder`, and `Delete` compatible with both light and dark Nextcloud themes; removed the redundant second `Bulk Delete` button from the left sidebar so `Bulk Delete` lives in a single clear location in the top-right header bar next to `Scan`

## 1.10.4 - 2026-11-12
### Added
- **Live scan progress banner, topbar Scan button, and automatic duplicate list refresh without page reload** ([#206](https://github.com/eldertek/duplicatefinder/issues/206)). Added a `Scan` action button in the top-right header bar alongside `Bulk Delete`, non-blocking per-user and global scan progress tracking (`/api/scan/status` and `/api/scan/start` with PHP session lock release so concurrent UI polling never stalls during multi-hour scans), an accessible progress banner showing percentage, scanned/total files, and estimated remaining time, and automatic in-place duplicate list refresh as soon as any scan completes (including background cron jobs, `occ` scans, or reverse-proxy timeouts) without unmounting open panels

### Fixed
- **Remember sidebar dropdown and sort states across page reloads and refreshes** ([#212](https://github.com/eldertek/duplicatefinder/issues/212)). Persisted the expanded/collapsed states of the `Acknowledged` and `Unacknowledged` sidebar sections as well as the active sort order and minimum size filter per Nextcloud user in `localStorage`, and switched post-boot duplicate list refreshes to update in place without briefly replacing the navigation sidebar with a full-screen spinner

## 1.10.3 - 2026-11-12
### Changed
- **Prominent Bulk Delete button in the top-right header bar and top of the sidebar, with automatic initial duplicate selection** ([#206](https://github.com/eldertek/duplicatefinder/issues/206)). Added a persistent top header bar in the main content area showing the total duplicate count alongside a clear top-right `Bulk Delete` button (and a `Back to duplicates` button while inside Bulk Delete) so bulk cleanup is immediately accessible without clicking an individual duplicate first; moved the sidebar `Bulk Delete` action above the collapsible duplicate lists with high-contrast Nextcloud button styling instead of dim borderless red text at the bottom; and auto-selected the first available duplicate group on initial load

## 1.10.2 - 2026-11-11
### Fixed
- **Folder selection window cramped layout and horizontal overflow in subfolders** ([#208](https://github.com/eldertek/duplicatefinder/issues/208)). Bundled `@nextcloud/dialogs/style.css` across the main and settings entry points so the `FilePicker` modal and dialog toasts receive their Nextcloud layout styles (`table-layout: fixed`, full-width `.file-picker__main`, inline folder icons, and ellipsis truncation), and let the folder `Name` column absorb available modal width without overflowing when navigating into subfolders with long names
- **Acknowledged and unacknowledged entries from excluded folders remained visible after excluding a folder or running a new scan** ([#208](https://github.com/eldertek/duplicatefinder/issues/208)). Adding an excluded folder (as well as starting a scan or encountering a `.nodupefinder` directory) now marks existing indexed entries in that folder as ignored, clears their file hashes, and removes orphaned duplicate groups (including acknowledged ones) whose remaining non-ignored copies drop below two; `FileInfoMapper::countByHash()` and project duplicate queries also exclude ignored rows consistently, and the web UI refreshes both sidebar lists immediately when excluded folders or filters change

## 1.10.1 - 2026-11-11
### Fixed
- **Selected duplicate entry turned white and unreadable in dark mode after collapsing and reopening its sidebar section** ([#207](https://github.com/eldertek/duplicatefinder/issues/207)). Replaced the hardcoded `#f0f0f0` active background on `DuplicateListItem` with Nextcloud theme variables (`--color-primary-element-light` and `--color-primary-element-light-text`) so the selected item keeps proper contrast in both light and dark themes
- **Long file and folder paths overlapped action buttons in duplicate details** ([#206](https://github.com/eldertek/duplicatefinder/issues/206)). Removed absolute button positioning over the path text in `DuplicateFileDisplay`, allowed long paths to wrap cleanly within the flex layout, and added full-path hover tooltips across the sidebar list, duplicate details view, and bulk deletion Keep Folder menu
- **Sidebar section row clickability, highlighting consistency, and sort button sizing** ([#206](https://github.com/eldertek/duplicatefinder/issues/206)). Clicking anywhere on the `Acknowledged` or `Unacknowledged` header row now toggles its collapsible list (not only the small arrow), both sections share consistent active highlighting and collapse button hover feedback, and the sort/filter icon button keeps its full 36 px clickable area

## 1.10.0 - 2026-11-11
### Added
- **Server-side size sorting (`size-desc`, `size-asc`) and minimum file size filter (`minSize`) across paginated duplicate lists and REST API** ([#194](https://github.com/eldertek/duplicatefinder/issues/194)). Sorting by largest or smallest files and filtering by minimum file size (preset thresholds or custom MB value in the sidebar, plus size sorting and minimum size presets in the bulk deletion dialog) are now executed directly in SQL across the entire duplicate index instead of only sorting the currently loaded page on the client, with accurate pagination counts
- **Keep Folder action in single duplicate group view and bulk deletion dialog** ([#193](https://github.com/eldertek/duplicatefinder/issues/193)). When a duplicate group spans multiple folders, a new Keep Folder action lets you keep all copies inside a chosen folder and select matching duplicates in other folders for deletion, both from an individual duplicate group and across multiple groups in the bulk deletion preview, while respecting protected origin folders and the server-side last-copy safeguard

## 1.9.2 - 2026-11-10
### Fixed
- **The web interface hung and timed out on multi-user instances** (Fix [#202](https://github.com/eldertek/duplicatefinder/issues/202), PR [#203](https://github.com/eldertek/duplicatefinder/pull/203)). `FileDuplicateMapper::findAll()` and `getTotalCount()` ignored the `$user` and `$type` parameters in SQL, so every call to `/api/duplicates/...` walked the global `duplicatefinder_dups` table and resolved every file node of every group in PHP before discarding the groups that did not belong to the current user (or that only had a single copy for that user, such as cross-user duplicates or shared single files). Groups are now filtered by user and acknowledgement status directly in SQL (requiring at least two non-ignored copies in the user's tree), `FileInfoService::enrich()` skips redundant filesystem node lookups when a `FileInfo` has already been enriched, and `App.vue` no longer triggers a second concurrent `/api/duplicates/all` fetch on mount. Checked on Nextcloud 28 and 34 with multiple users and shared folders: a user with no duplicate now gets an empty response in milliseconds instead of scanning every group in the database

### Changed
- **`occ duplicates:list-all` now leaves out shared views by default** (Fix [#197](https://github.com/eldertek/duplicatefinder/issues/197), PR [#204](https://github.com/eldertek/duplicatefinder/pull/204)). A file seen through a share is indexed with the path of the recipient (`/bob/files/...`) and the `owner` of the sharer (`alice`), so counting that row overstated the number of copies and the wasted space, and listed single shared files as duplicates. Rows whose path is not in their owner's tree are now excluded by default, and groups that have only one copy left are omitted. Pass `--include-shared` to include shared views in the report

## 1.9.1 - 2026-11-09
### Fixed
- **The file index grew by one row per path at every scan for files reached through a share** (Fix [#198](https://github.com/eldertek/duplicatefinder/issues/198)). The owner stored in a row is the owner of the file, but the row was looked up with the user who runs the scan, so for a shared path the existing row was never found and each scan inserted another one (4 scans, 4 rows per path). `occ duplicates:list-all` and the duplicate lists then showed the same path several times. The row of a path is now found by its path when the scanning user is not its owner, and the rows already in surplus (same path, same owner) are removed once after the update, by the repair step and then by the clean-up job. Checked on Nextcloud 28 and 34 with a folder shared between two users and three scans in a row: the number of rows stays the same
- Files skipped by the setting `ignore_mounted_files` were logged as errors ("Failed to handle file info event") on each run of the duplicate search, which kept the "Errors in the log" warning of the admin overview on, and the exception stopped the hashing of the other files of the same size (Fix [#199](https://github.com/eldertek/duplicatefinder/issues/199)). They are now skipped one by one, without any log line

### Changed
- **Faster scans** (PR [#190](https://github.com/eldertek/duplicatefinder/pull/190) by teddy0605, thank you). Folders are no longer stored in the file index (a repair step removes the folder rows already stored, by windows of ids so that the update stays short on large tables), files that are alone with their size are not processed again at each scan, the ignore rules and the `.nodupefinder` lookups are cached during a scan, and files that are already indexed and unchanged are skipped. Measured by the author on an instance of 240 000 files: the search job went from 6-7 hours to 157 seconds, with the same rows, hashes and groups after a scan. A filter added while a scan runs is seen from the next scan

## 1.9.0 - 2026-10-12
### Added
- **`occ duplicates:list-all`, a read only report of the duplicates of all users, for the administrator** (Fix [#195](https://github.com/eldertek/duplicatefinder/issues/195), follow-up of [#155](https://github.com/eldertek/duplicatefinder/issues/155)). It groups the indexed files by content hash whoever owns them and prints, for each group, the hash, the size, the number of copies, the space wasted by the extra copies, and the owner and path of every copy. The biggest waste comes first, so the old Debian ISOs that three users keep are at the top. Options: `--min-size` (bytes or a unit: `500K`, `10M`, `1G`), `--limit` (100 groups by default, `0` for all of them) and `--output=table|json`. Running `occ` needs access to the server, so the report is reserved to the administrator, and the web interface keeps showing every user only the files he can access. The command only reads the table of the indexed files: it deletes nothing, writes nothing, and scans or hashes nothing. It reads the hashes the app has already stored, so the users that have never been scanned (no indexed file) are named at the end of the report (`users_without_index` in the JSON), and `occ duplicates:find-all --user=NAME` indexes them. Ignored files, files without a hash and empty files (they waste no space) are left out. Measured on Nextcloud 35.0.1 with SQLite, MariaDB 12.3 and PostgreSQL 18, and on a table of 1.5 million rows with a memory limit of 96 MB (47 000 groups listed in under two minutes)
- Unit tests of the command (table, JSON, limit, minimum size, users never scanned, bad options, and the proof that it never writes)

## 1.8.5 - 2026-10-06
### Fixed
- **`occ app:enable duplicatefinder` and `occ upgrade` could be killed for lack of memory, and leave Nextcloud in maintenance mode, on a server that had indexed a million files or more** (Fix [#182](https://github.com/eldertek/duplicatefinder/issues/182), second report). Nextcloud runs the post-migration repair steps of an app each time the app is updated and each time it is enabled again. The step "Repair FileInfo objects" loaded the whole table of indexed files in memory, one object per row (about 2.5 KB each), to give a path hash to the rows that had none and to remove the rows that share a path and an owner. That is 3.8 GB for 1.5 million rows, so the kernel killed `occ` on a server with less free memory than that. Measured on Nextcloud 35.0.1 with 1.5 million rows and a memory limit of 1 GB, `occ app:enable` was killed after 9 to 14 seconds on SQLite, MariaDB 12.3 and PostgreSQL 18, and `occ upgrade` was killed on SQLite and left the server in maintenance mode. The step now walks the table by windows of 5 000 ids and never holds more than one window in memory. It gives the work 20 seconds at most, the clean-up background job goes on from where the step stopped (the position is kept in the app configuration), and a table that has been repaired costs a fraction of a second. With the same 1.5 million rows and the same memory limit, `occ app:enable` takes 5 to 14 seconds with about 80 MB of memory on the three databases, `occ upgrade` goes through and turns maintenance mode off, and a second activation takes 0.2 seconds. On a MariaDB server with a small buffer pool (128 MB) and a cold cache the step used its 20 seconds for the first 300 000 rows and the clean-up job did the rest in about a minute. If your server is still in maintenance mode, run `occ maintenance:mode --off`, update the app to 1.8.5 and enable it again with `occ app:enable duplicatefinder`.
- The clean-up background job also read the whole table of indexed files in memory before checking it (3.2 GB for 1.5 million rows). It now reads the table by batches of 1 000 rows (85 MB).
- While it recalculated a missing path hash, the repair step deleted the row when it could not find the file. It now only recalculates the path hash, and the clean-up job removes the rows of files that are really gone.

### Added
- Unit tests of the repair of the file info table (windows of ids, time budget, position kept between runs) and of the batch reading of the clean-up job

## 1.8.4 - 2026-10-06
### Fixed
- **The upgrade of Nextcloud could hang, end in maintenance mode or be killed after updating to 1.8.3** (Fix [#182](https://github.com/eldertek/duplicatefinder/issues/182)). The repair step added in 1.8.3 to merge the surplus rows of the duplicate groups loaded every group in memory and deleted the surplus rows one group at a time. On a table with hundreds of thousands of groups it ran for many minutes (540 s for 200 000 groups on SQLite, a deletion rate that puts it above 15 minutes on MariaDB and PostgreSQL) and used memory in proportion to the number of groups (143 MB for 200 000), so `occ upgrade` and `occ app:enable duplicatefinder` did not finish and could be killed. The surplus rows are now deleted by batches of 1 000 rows in id order, with a constant memory use (42 MB in the same test). The repair step gives this work at most 20 seconds and a table that is already clean costs a fraction of a second; whatever is left is removed by the clean-up background job, which goes on from where the step stopped. Measured with 200 000 groups of three rows, the table is cleaned in 11 seconds on SQLite and on MariaDB and in 42 seconds on PostgreSQL, and with 1 million groups in about 85 seconds on SQLite. If your server stayed in maintenance mode after the update: run `occ maintenance:mode --off`, disable the app with `occ app:disable duplicatefinder`, update the app to 1.8.4, then enable it again.

### Added
- Unit tests of the repair step and of the batch merging of the surplus rows

## 1.8.3 - 2026-10-03
### Fixed
- **Data loss risk when deleting duplicates** (Fix [#180](https://github.com/eldertek/duplicatefinder/issues/180)). In the details view of a project every file had a null id and the screen removed a deleted file from the list by id, so it always removed the first row: the copy that should be kept disappeared from the screen while the file that had just been deleted stayed listed, and further clicks removed copies that were meant to stay. The files of a project now carry their id (PR [#188](https://github.com/eldertek/duplicatefinder/pull/188) by kagithd) and the screen matches files by path when an id is missing. The checkboxes of the details view also toggled the selection twice: a file unticked after "Select All" was still deleted by "Delete Selected", and a file ticked on its own was not selected. A selection no longer follows you to another duplicate either. Reproduced on Nextcloud 35.0.1 before the fix, with a regression test for each case
- The server now refuses to delete the last remaining copy of a duplicate group, whatever the screen shows (HTTP 409, `LAST_COPY_PROTECTED`). Deleting every copy on purpose still works after the confirmation of the dialog
- Fixed "File not found" when deleting a file that belongs to another user (a share, or a file inside a shared folder mounted under another name): the interface now sends the node id of the file and the server looks it up for the current user instead of reusing the path of the owner (Fix [#177](https://github.com/eldertek/duplicatefinder/issues/177))
- Fixed deleted files and folders still being listed as duplicates that could not be deleted (Fix [#183](https://github.com/eldertek/duplicatefinder/issues/183)). The clean up job waited for an exception that is never thrown for a missing file, so these entries were never removed. It now removes the entries of files that are gone (and the duplicate group when no second file is left) and keeps those of nodes it cannot resolve, such as group folders of a missing user. Entries of files that cannot be found are also left out of the lists at once. After a whole folder was deleted the lists are correct at once and the clean up job removes its entries
- Fixed the rows of a duplicate group multiplying when several rows already existed for one hash, which logged `MultipleObjectsReturnedException` on every scan and made the table grow with every scan (Fix [#178](https://github.com/eldertek/duplicatefinder/issues/178), PR [#179](https://github.com/eldertek/duplicatefinder/pull/179) by JPP1). The existing surplus rows are merged when the app is updated, and a group made of several rows can be removed again
- A file that changed but kept the same size as another file is checked again instead of keeping its old duplicate group (PR [#184](https://github.com/eldertek/duplicatefinder/pull/184) by kagithd), and the previous duplicate group is refreshed after a hash change (PR [#186](https://github.com/eldertek/duplicatefinder/pull/186) by kagithd)

### Changed
- Listing duplicates by status no longer looks up the files of the groups that the status filter excludes (PR [#185](https://github.com/eldertek/duplicatefinder/pull/185) by kagithd)

### Added
- Frontend tests that render the settings page and the details view of a duplicate with jsdom (`npm run test:frontend`), thanks to the setup of PR [#187](https://github.com/eldertek/duplicatefinder/pull/187) by kagithd

## 1.8.2 - 2026-10-02
### Fixed
- Added support for Nextcloud 35. The supported range is now Nextcloud 28 to 35, so the app can be installed from the App Store and enabled again after upgrading to Nextcloud 35 (Fix [#189](https://github.com/eldertek/duplicatefinder/issues/189)). The backend needed no change: verified on real Nextcloud 35.0.1 (PHP 8.5, PostgreSQL 18 and MariaDB 12.3) and on Nextcloud 28.0.14 (PHP 8.2, MariaDB 10.11), with a fresh install, an upgrade from Nextcloud 34 to 35 that kept the app's data, duplicate scans, the REST API and the background jobs
- Fixed the blank admin settings page on Nextcloud 34 and 35 (Fix [#176](https://github.com/eldertek/duplicatefinder/issues/176), [#181](https://github.com/eldertek/duplicatefinder/issues/181)). Two causes: the page threw `Cannot read properties of undefined (reading 'toString')` because the text fields were rendered before the settings had been fetched, and the settings page of recent Nextcloud versions no longer provides the `#app-content` element that the app used as its mount point, so the app now mounts on an element of its own. Checked on Nextcloud 28 (old page layout), 34 and 35

## 1.8.1 - 2026-07-03
### Fixed
- **Critical**: Fixed duplicate detection being completely broken on Nextcloud 28-32. Version 1.8.0 used `fetchAssociative()`/`fetchAllAssociative()` on query results, but these methods only exist in the `OCP\DB\IResult` interface since Nextcloud 33, so every file event failed with "Call to undefined method OC\DB\ResultAdapter::fetchAllAssociative()" and no duplicates were found. Reverted to `fetch()`/`fetchAll()` which are available on all supported versions. Verified against real Nextcloud 30.0.14, 31.0.7, 32.0.0 (PostgreSQL), 33.0.6 and 34.0.1 instances
- Fixed `duplicates:find-all` crashing on PHP installations without the pcntl extension (signal handler is now only registered when pcntl is available)
- The scanner now sets up the scanned user's filesystem mounts explicitly, like the old storage scanner did. This makes background scans over several users reliable (user mounts no longer depend on lazy initialization order)
- Stopped calling `getUserFolder()` for file owners that do not exist as regular users (group folders, deleted accounts): Nextcloud core logged "Backends provided no user object" errors on every such file even though the app handled the failure (#158)
- The `.nodupefinder` ancestor lookup now stops at the virtual root instead of doing one extra mount lookup per scanned file

## 1.8.0 - 2026-07-03
### Fixed
- Stopped rescanning the file storage during duplicate scans. The app now walks the already indexed file tree instead of `OC\Files\Utils\Scanner`, which used to rewrite `mtime`/`etag` for the whole `oc_filecache` table and caused massive database load, lock wait timeouts and deadlocks on large instances (Fix [#160](https://github.com/eldertek/duplicatefinder/issues/160), [#164](https://github.com/eldertek/duplicatefinder/issues/164))
- Stopped logging "Failed to handle file info event" as an error for files that are simply unreachable (deleted files, group folders, vanished users). These cases are now handled gracefully and logged at debug level only (Fix [#154](https://github.com/eldertek/duplicatefinder/issues/154), [#158](https://github.com/eldertek/duplicatefinder/issues/158))
- Removed the extremely verbose per-file debug logging that could grow Nextcloud logs by gigabytes during scans (Fix [#156](https://github.com/eldertek/duplicatefinder/issues/156))
- Fixed crashes when a file node cannot be resolved (null node) during hash calculation or metadata update

### Changed
- Renamed the confusing "Merge selected files" button to "Delete selected files" and aligned the bulk deletion wording with what it actually does (Fix [#159](https://github.com/eldertek/duplicatefinder/issues/159))
- Extended the supported Nextcloud range to 34 (Fix [#173](https://github.com/eldertek/duplicatefinder/issues/173))

### Added
- New "Smart select" options in bulk deletion: select all files except the first (or last) of each duplicate group (Fix [#170](https://github.com/eldertek/duplicatefinder/issues/170))

## 1.7.5 - 2026-05-25
### Fixed
- Fixed checkbox array error in bulk delete by keeping `NcCheckboxRadioSwitch` boolean checkboxes out of checkbox-group mode (Fix [#145](https://github.com/eldertek/duplicatefinder/issues/145))
- Return a `FILE_LOCKED` API error and a clear notification when a locked file cannot be deleted (Fix [#161](https://github.com/eldertek/duplicatefinder/issues/161))
- Fixed compatibility with Nextcloud 32 and 33 by replacing deprecated QueryBuilder `execute()` calls, replacing deprecated `fetch()`/`fetchAll()` with `fetchAssociative()`/`fetchAllAssociative()`, replacing deprecated `PostgreSQL94Platform` with `PostgreSQLPlatform`, and extending the supported Nextcloud range to 33 (Fix [#168](https://github.com/eldertek/duplicatefinder/issues/168), [#166](https://github.com/eldertek/duplicatefinder/issues/166), [#171](https://github.com/eldertek/duplicatefinder/issues/171), PR [#169](https://github.com/eldertek/duplicatefinder/pull/169))
- Fixed project migration installation when legacy duplicate tables are missing (Fix [#157](https://github.com/eldertek/duplicatefinder/issues/157))

## 1.7.4 - 2025-01-11
### Critical Security Fix
- **CRITICAL**: Fixed automatic file deletion bug that could cause permanent data loss (Fix [#153](https://github.com/eldertek/duplicatefinder/issues/153))
- Files are no longer automatically deleted when temporarily inaccessible (network issues, permission changes, unmounted drives)
- Removed dangerous auto-deletion logic from `FileInfoService::enrich()` method
- Database entries for inaccessible files are now marked as stale instead of being deleted
- Physical file deletion now requires explicit user action with proper safeguards

### Fixed
- Fixed bulk delete not working properly with origin folders (Fix [#152](https://github.com/eldertek/duplicatefinder/issues/152))
- Bulk delete now shows the count of protected files in origin folders
- Allow deletion of non-protected duplicates even when only one non-protected copy exists (if protected copies exist)
- Improved UI to clearly indicate which files are protected and why some groups cannot be fully deleted
- Added visual indicators and explanatory messages for better user understanding
- Fixed Team Folders/Group Folders compatibility (Fix [#149](https://github.com/eldertek/duplicatefinder/issues/149))
- Handle files owned by non-existent system users (e.g., 'admin' in Team Folders)
- Gracefully handle `NoUserException` when accessing Team/Group folder files
- Fixed checkbox array error in bulk delete (Fix [#145](https://github.com/eldertek/duplicatefinder/issues/145))
- Made checkbox names unique to prevent NcCheckboxRadioSwitch from treating them as groups

### Added
- Added sort by size option in bulk delete (Fix [#151](https://github.com/eldertek/duplicatefinder/issues/151))
- Sort duplicates by size (largest or smallest first) in bulk delete preview
- Consistent sorting behavior with the main duplicate view

### Security Improvements
- Added safety checks to prevent accidental file deletion
- Improved handling of shared folders and external storage
- Better error handling for temporary file access issues

## 1.7.3 - 2025-01-05
### Fixed
- Fixed duplicate selection after deletion not respecting the current sort order
- When sorting by size (largest or smallest first), the next duplicate is now correctly selected based on the sort order
- Improved duplicate navigation to properly handle filtered and sorted lists

## 1.7.2 - 2025-04-27
### Fixed
- Fixed integration tests to work properly in the devcontainer environment
- Fixed deprecated method usage in `jsonSerialize()` methods by adding proper return types
- Fixed deprecated constant usage by replacing `ISO8601` with `DateTimeInterface::ATOM`
- Removed obsolete test files for commands that have been integrated into main commands

### Added
- Added comprehensive documentation for running tests in the devcontainer environment
- Added script to automate test setup and execution (`run-tests.sh`)
- Added `TestHelper` class to simplify writing new tests
- Updated README with detailed information about project features and command usage
- Added examples for CLI commands in the documentation

## 1.7.1 - 2025-04-20
### Added
- Comprehensive test suite for unit testing and integration testing
  - Added tests for command-line interfaces (FindDuplicates, ListDuplicates)
  - Added integration tests for duplicate detection
  - Added tests to verify user isolation (user A can't see user B's duplicates)
  - Added tests for API controllers
  - Improved integration tests to automatically create test users
  - Added tests for sorting duplicates by size (largest first or smallest first)
  - Added tests for merge functionality with origin folder protection
  - Added tests for custom filters (hash filters and name pattern filters)

### Changed
- Consolidated CLI commands for better usability:
  - Improved `duplicates:find-all` to include project scanning functionality
  - Enhanced `duplicates:list` with better formatting and readability
  - Updated `duplicates:clear` with clearer user feedback
  - Removed redundant commands by integrating their functionality into the main commands
- Improved CLI output format with better organization and readability

## 1.7.0 - 2025-04-13
### Added
- New Projects feature to scan specific folders for duplicates (Fix [#123](https://github.com/eldertek/duplicatefinder/issues/123))
- New sorting feature to sort duplicates by size (largest first or smallest first) to help regain disk space
- Improved duplicate management with "Merge" functionality that ensures at least one copy is preserved
- Added preview buttons to show file previews before merging duplicates
- Always show settings and navigation even when no duplicates are found (Fix [#125](https://github.com/eldertek/duplicatefinder/issues/125))
### Fixed
- Fix [#140](https://github.com/eldertek/duplicatefinder/issues/140): Ensure duplicate finder only scans files from the current user and not files from other users that don't exist for the current user
- Fix [#133](https://github.com/eldertek/duplicatefinder/issues/133): Fix database error "null value in column 'type' violates not-null constraint" that prevented duplicate detection
- Fix [#130](https://github.com/eldertek/duplicatefinder/issues/130): Properly skip directories with .nodupefinder files before scanning them
- Fix [#120](https://github.com/eldertek/duplicatefinder/issues/120): Properly handle Talk room shares to prevent "Backends provided no user object" errors
- Fix [#129](https://github.com/eldertek/duplicatefinder/issues/129): Properly handle user context in background jobs to prevent "User context required for this operation" errors

## 1.6.1 - 2025-04-13
### Added
- Support for Nextcloud 31

## 1.6.0 - 2025-01-03
### Added
- New filtering system to ignore files during scan:
  - Filter by file hash to ignore specific files
  - Filter by file name pattern with wildcard support (e.g., *.tmp, backup_*)
  - User-specific filters management through settings
  - Persistent filters stored in database
### Changed
- Enhanced logging throughout the application with detailed debug information
### Fixed
- Fix an issue where deleted files were still displayed in the duplicates list

## 1.5.3 - 2024-12-31
### Added
- Improved duplicate display: show filename instead of hash when all duplicates share the same name
- Shortened hash display (8 characters) for better readability when files have different names
### Fixed
- Further reduced folder path column lengths to 700 characters to ensure compatibility with MariaDB/MySQL UTF8MB4 encoding and key length limits
- Fix [#112](https://github.com/eldertek/duplicatefinder/issues/112)

## 1.5.2 - 2024-12-29
### Added
- Advanced search functionality with three modes:
  - Simple search: Basic text search in file names
  - Wildcard search: Support for * and ? patterns (e.g., IMG*.jpg)
  - Regular expression search: Full regex pattern support

## 1.5.1 - 2024-12-29
### Fixed
- Fix database installation issue on MariaDB/MySQL when column length exceeded maximum key length (3072 bytes)
- Reduce folder path column lengths to be compatible with all database configurations

## 1.5.0 - 2024-12-28
### Added
- Open folder/file in new window from duplicate details page
### Fixed
- Fix an issue with user context not being set correctly in command line

## 1.4.1 - 2024-12-27
### Added
- Added a help tooltip to explain how to use the app
- Added an onboarding guide to help users get started
- Added a FAQ section to help users

## 1.4.0 - 2024-12-27
### Added
- Added ability to exclude specific folders from duplicate scanning via settings page
### Fixed
- Handle when there is no file to delete in bulk deletion
- Fix an issue where the same file was displayed multiple times in duplicate

## 1.3.1 - 2024-12-26
### Added
- New bulk deletion feature allowing users to delete multiple duplicates at once
### Changed
- Improved documentation for the cleanup background job to clarify it only affects the database
- Updated settings interface with clearer descriptions about database cleanup operations
- Enhanced README documentation about background job behaviors

## 1.3.0 - 2024-12-18
### Fixed
- Error during occ update:check when no user context is available
- Database migration issue with MySQL when column length exceeded maximum key length

## 1.2.9 - 2024-12-17
### Added
- Origin folders configuration to protect files from deletion
- Backend API for file deletion with improved error handling
- Detailed error messages for file operations
### Changed
- File deletion now uses backend API instead of FileClient
- Improved error handling in frontend with specific error messages
### Fixed
- Better handling of protected files in origin folders
- More informative error messages when file deletion fails

## 1.2.8 - 2024-12-16
### Fixed
- Revert back to v1.2.5 lib

## 1.2.7 - 2024-12-16
### Fixed
- Fix POSTGRESQL issues

## 1.2.6 - 2024-08-07
### Added
- Support for Nextcloud 30

## 1.2.5 - 2024-08-06
### Changed
- Confirm box to prevent deleting all files of a duplicate
- Userid is now automatically set when inserting or updating an entity

## 1.2.4 - 2024-07-24
### Added
- Loading indicator while fetching duplicates
### Fixed
- Screen responsiveness

## 1.2.3 - 2024-07-16
### Added
- Parallel processing of duplicates

## 1.2.2 - 2024-07-16
### Added
- Select all files in duplicate

## 1.2.1 - 2024-07-16
### Fixed
- Line endings from CRLF to LF

## 1.2.0 - 2024-07-09
### Fixed
- File locking when interupting the scan
- Fix an issue where the same duplicate was displayed multiple times

## 1.1.11 - 2024-07-05
### Added
- Multi-select feature for duplicates
- "Delete Selected" button to remove multiple duplicates at once
- Search and filter functionality for duplicates by file path or name

### Fixed
- Improved error handling for batch deletion of duplicates

## 1.1.10 - 2024-05-21
### Added
- Support for Nextcloud 29

## 1.1.9 - 2024-05-09
### Fixed
- Fix [#57](https://github.com/eldertek/duplicatefinder/issues/57)

## 1.1.8 - 2024-02-21
### Fixed
- Fix [#52](https://github.com/eldertek/duplicatefinder/issues/52)

## 1.1.7 - 2024-02-20
### Fixed
- Refactor the code to use components

## 1.1.6 - 2024-02-17
### Fixed
- Fix an issue where the same duplicate was displayed multiple times

## 1.1.5 - 2024-02-12
### Added
- Limit number of errors/success messages to 2
- Limit number of fetched duplicates to 50
### Fixed
- Fix an issue where limit passed to the api was limiting files not entities.
- Fix an issue where nodeid was not corectly returned by the api
- Fix an issue where duplicates returned was not the user's one
- Fix [#45](https://github.com/eldertek/duplicatefinder/issues/45)
- Fix [#44](https://github.com/eldertek/duplicatefinder/issues/44)
- Fix [#43](https://github.com/eldertek/duplicatefinder/issues/43)
- Fix [#41](https://github.com/eldertek/duplicatefinder/issues/41)
- Fix [#40](https://github.com/eldertek/duplicatefinder/issues/40)
- Fix [#38](https://github.com/eldertek/duplicatefinder/issues/38)
- Fix [#37](https://github.com/eldertek/duplicatefinder/issues/37)
### Changed
- Show preview now relies on the file preview app
- Updated translations
- Updated dependencies
### Removed
- Remove support for Nextcloud 27

## 1.1.4 - 2023-11-19
### Added
- When clicking 'Acknowledge it', select the next unacknowledged entry automatically.
- Add a preview link to open the file in a new tab.
### Fixed
- Fix [#32](https://github.com/eldertek/duplicatefinder/issues/32)
- Fix [#33](https://github.com/eldertek/duplicatefinder/issues/33)

## 1.1.3 - 2023-11-12
### Added
- Paging of duplicates to avoid to load all duplicates at once
- Infinite-scrolling to load all duplicates in background

## 1.1.2 - 2023-11-11
### Added
- Auto-fetch duplicates again when reaching the end of the list
- Loading animation when fetching duplicates
### Removed
- Nextcloud 26 is no longer supported (DuplicateFinder will always be updated for the 2 last versions)

## 1.1.1 - 2023-11-10
### Fixed
- Fix [#24](https://github.com/eldertek/duplicatefinder/issues/24)

## 1.1.0 - 2023-11-04
### Fixed
- Fix [#19](https://github.com/eldertek/duplicatefinder/issues/19)
- Fix [#22](https://github.com/eldertek/duplicatefinder/issues/22)
- FindDuplicates background job is now correctly executed

## 1.0.9 - 2023-11-01
### Fixed
- Fix [#18](https://github.com/eldertek/duplicatefinder/issues/18)

## 1.0.8 - 2023-10-30
### Added
- In settings, you can now directly clear all and find all duplicates.
### Changed
- Updated translations
- Make the code more readable

## 1.0.7 - 2023-10-28
### Added
- Add a new acknowledge feature to avoid to display the same duplicate again and again.

## 1.0.6 - 2023-10-24
### Fixed
- Fix [#10](https://github.com/eldertek/duplicatefinder/issues/10)

## 1.0.5 - 2023-08-26
### Added
- Composer support
### Changed
- Clean up somes code
### Fixed
- Fix [#7](https://github.com/eldertek/duplicatefinder/issues/7)

## 1.0.4 - 2023-08-23
### Added
- French description now available in appinfo/info.xml.
- Easily ignore all duplicates inside a specific folder. Simply add a .nodupefinder file inside the relevant folder.

## 1.0.3 - 2023-08-22
### Changed
- Updated translations

## 1.0.2 - 2023-08-17
### Added
- Mobile responsive design
- Duplicate thumbnail in navigation
### Changed
- Updated screenshot
### Fixed
- Wrong container for App.vue
- No navigation button in administration section
- Navigation button not working (issue with @nextcloud/vue 8)
### Removed
- Source from appstore package

## 1.0.1 - 2023-08-16
### Added
- New preview in appstore
- New user interface and administration section
- Translation support (english, french)
### Changed
- Updated dependencies
### Removed
- Removed ignored file configuration from web interface

## 1.0.0 - 2023-08-11
### Added
- Added the first version of the app which is able to find duplicates. Working on NC26, NC27, NC28

## 1.5.4 - 2024-01-07
### Fixed
- Further reduced folder path column lengths to 700 characters to ensure compatibility with MariaDB/MySQL UTF8MB4 encoding and key length limits
