# Spec: Local Claude App 19.39161.4 (bdcc34) Prototype on `claude-classic-ui`

## Goal

Rebuild `examples/claude-app/` so its information architecture, modules, and UX flows strictly match the local macOS desktop app **`Claude 19.39161.4 (bdcc34)`** (observed read-only with user authorization), while **100% preserving the `claude-classic-ui` warm parchment & warm charcoal visual design system** (`#FAF9F5` / `#F5F4ED` / `#262624` / terracotta `#C6613F` / `#D97757`, 20px composer, 18px right-aligned user bubbles, borderless serif prose, `var(--cds-*)` tokens only).

## Scope & Strict Exclusions

- **Included**:
  - Dual-mode desktop shell (`Claude` | `Code`) with macOS Electron `hiddenInset` titlebar, traffic light spacer (both expanded & collapsed), `Hide sidebar`, `Back` / `Forward` navigation history, and resizable sidebar splitter.
  - **Claude mode**:
    - Sidebar: 6 primary items (`New` `⌘N`, `Search` `⌘K`, `Projects` + quick add, `Artifacts`, `Scheduled` + quick add, `Plugins`), collapsible `Pinned` and `Recents` (with filter/group + `View all`), bottom account menu (`W` avatar + user menu with `Settings ⌘,`).
    - Views: `New` welcome view (spark + greeting + minimal 20px composer + bottom-outside `Project or folder` & `Default model`), `Chat` session view (title + `...`, `Activity panel` & `Side panel` toggles, right-aligned user bubble, borderless assistant prose, `Copy` / `Spin off a new task` / `Retry` + timestamp, compact reply composer, dismissible provider error notice), `Search` command palette (`⌘K` with 6 type tabs `All / Artifacts / Sessions / Code / Projects / Scheduled`, `Recents` & `Actions`, full keyboard footer), `Projects` list + detail view, `Artifacts` view (search, list/grid toggle, `New artifact`, empty state + starter chip), `Scheduled tasks` view (`Yours` / `Templates`, toolbar, empty state + wavy divider + 6 official preset template cards), `Plugins` view (search, `All / Connectors / Skills` segmented filter, `Add`, `Your organization` empty state).
  - **Code mode**:
    - Sidebar: compact nav (`New`, `Search`, `Plugins`, `More`) + collapsible folder-grouped session tree with 2-line items (title + latest summary) and PR status badges (`Merged`, `PR #...`).
    - Workspace: `Started in <folder> · Save as environment` banner, 3-tier Code composer (status bar with repo/branch/context ring/cost + `+ Type / for commands ↑` + footer meta bar with folder/Local/branch, `Default model`, `Accept edits ×`, `Auto` toggle, context popup), and toggleable right `Activity panel` (`Environment`: Local/Save, path, branch, Instructions, Memory).
  - **Two-column Settings dialog (`⌘,`)**:
    - Left searchable navigation across 4 groups (11 tabs): `Account`, `Usage` | `Appearance`, `Your Claude`, `Notifications`, `Privacy` | `Plugins`, `Code` | `Desktop app`, `Import & export`, `Developer`.
    - Interactive controls in `Appearance` (Theme System/Light/Dark, Interface font, Response font mapped to classic 3-mode font switch, Transcript width Narrow/Wide, Zoom, Accessibility toggles), `Code`, and `Desktop app` (version `19.39161.4`).
- **Removed (not present in local `19.39161.4`)**:
  - Old `ShareModal` and header `Share` button.
  - Old sidebar `Starred / Previous 7 Days` grouping and standalone footer Settings gear.
  - Old in-composer `Extended thinking` / `Style` pill controls and fabricated MCP approval cards.
  - Old `ArtifactsPane` standalone prototype split demo (replaced by real `Activity panel` + `Side panel`).
- **Privacy / Sanitization**:
  - Zero real private chats, personal repo names, real local paths, or real account identifiers from the user's machine. All session/project/folder examples use generic sanitized bilingual copy while retaining authentic app feature labels, official scheduled templates, and settings terminology.

## Verification Criteria

1. `cd examples/claude-app && npm run build` (`tsc --noEmit && vite build`) passes with zero errors.
2. `node scripts/verify-classic-ui.mjs examples/claude-app` passes with 0 errors and 0 warnings.
3. `npm run verify` and `npm test` in repository root pass completely.
4. Playwright visual & behavioral checks verify Claude mode (all 6 pages + Chat + Search), Code mode (grouped sidebar + 3-tier composer + Activity panel), and two-column Settings in both Light and Dark modes with zero console/page errors.
