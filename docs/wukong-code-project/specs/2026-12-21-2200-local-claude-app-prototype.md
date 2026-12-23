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
    - Workspace: `Started in <folder> · Save as environment` banner, 2-tier Code composer (`+ Type / for commands ↑` + footer meta bar with folder/Local/branch, `Default model`, `Accept edits ×`, `Auto` toggle), and toggleable right `Activity panel` (`Environment`: Local/Save, path, branch, Instructions, Memory).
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

## Addendum 2026-12-21 23:30 — second parity pass (issue #2)

Approved by the user after a side-by-side comparison at 1272×786 (screenshots + accessibility tree of the local app). Evidence class for every item below: runtime observation of local `Claude 19.39161.4`. Colours, radii and fonts still come only from `claude-classic-ui` tokens; only structure, copy, proportions and icon meaning follow the local app.

### P0 — structure and behaviour

1. Every sidebar nav item (`New`, `Projects`, `Artifacts`, `Scheduled`, `Plugins`, Code-mode items) shows the same filled active row.
2. `View all` opens a full `Recents` page: title, `Active` / `Archived` tabs, `Search your activity`, `Select`, `New session`, and a dated row list. It no longer opens the command palette.
3. Settings groups mirror the local app:
   - `Account`: `Profile` — `Avatar` (`Randomize avatar`), `Greet you by name in this app` toggle, `What best describes your work?` select.
   - `Usage`: intro line, range `This month / 7d / 30d / 90d`, three blocks `Chat` / `Tasks` / `Code`, each with total `input + output tokens`, `Input (uncached)`, `Output`, `Cache read`, `Cache write`, and `N web searches`. Numbers are demo data.
   - `Your Claude`: `Instructions` (`Instructions for Claude` textarea), `Memory` (`Use memory in sessions` toggle, `Claude’s memory` → `Open`).
   - `Notifications`: `On this computer` — `Permission requests`, `Questions`, `Task complete` selects (`Banners`), `Notification sound` select, `Bounce the Dock icon when Claude needs your attention` toggle.
   - `Privacy`: provider notice plus the three-item list of what the app may send to Anthropic. The provider host is a sanitized placeholder.
   - `Plugins`: filter field, `All / Connectors / Skills`, `Your plugins` empty state, `Built-in tools` (`Web search`, `Web fetch` with `Default / Always ask / Blocked`), `Active` → `Included` list of the ten Anthropic skills.
   - `Import & export`: `Import` row with `Import…` only.
   - `Developer`: `Local MCP servers`, `No servers added`, `Edit config`, `Developer docs`.
   - `Desktop app` gains the missing `Space Claude uses on this computer` → `Manage` row.
4. Code mode: `More` shows the current sub-page name and active state when one of its pages is open. `Scheduled` → `New task` opens a `Scheduled tasks / New local scheduled task` form page (notice, `Name *`, `Description *`, `Instructions`, `Select folder`, `Worktree`, permissions, model, `Schedule` frequency + time + timezone, `Cancel` / `Create`). `Create` stays disabled until both required fields are filled and adds the task to `Yours`.
5. Claude-mode `Activity panel` shows the `Nothing here yet` empty state.

### P1 — proportions

Sidebar default width 320px with 34px rows; shortcut hints only on hover/active; full-width account row; single-line reply composer (~40px) in chat and Code mode; Settings dialog up to 1024×696 with plain right-aligned selects and an icon-only theme switch; page headers at 32px left / 72px top; hairline under the session top bar; filled send button and time-based greeting variants on the welcome view; command palette 672px wide with fixed height and `title · folder` rows; Code footer `Accept edits ✕` + `Auto` switch; assistant action bar on hover in Code mode.

### P2 — icons and details

Icon meaning matches the local app (projects, artifacts, plug for plugins, sort `↑↓`, filter lines, list view, panel toggles, pushpin, folder before non-monospace paths); line illustrations for empty states; distinct icons for the six templates; accessible names exclude shortcut text; the `Recents` filter button shows on hover/focus only. New icons are Phosphor (MIT) per `AGENTS.md`.

### Not in scope

The local account menu could not be inspected, so it is unchanged. Assistant prose stays serif (Skill iron rule).

### Verification for this pass

Same four criteria as above, plus a Playwright script that asserts each P0 item (active row background on all five nav items, `Recents` page contents, settings group copy, Code scheduled form, Activity empty state).

### Testing note

`examples/claude-app` is a demo prototype without a unit-test harness; behaviour is checked by the Playwright script in `examples/claude-app/scripts/parity-check.mjs`, written before each fix and confirmed failing first.

### Outcome notes (same pass)

- The "filled send button" item was dropped: the local button only looks filled when there is something to send, which the prototype already does with the terracotta send action (iron rule 2).
- `View all` Select-mode archiving, the `What best describes your work?` options, notification style options and the scheduled-form select options are inferred; their menus could not be opened in the local app.
- Run the behaviour checks with `npm run dev` then `npm run parity` inside `examples/claude-app` (39 checks).

### Correction 2026-12-22 — no status strip above the Code composer

The repo / branch / Context / Cost strip above the Code composer is not a built-in Claude feature (user decision; on the observed machine it came from a custom status line). It is removed together with its demo data.

### Addendum 2026-12-22 — menus behind every "more" and popup button

Requested by the user ("检查所有更多按钮中的菜单"). Every popup in the local app was opened in the foreground with the user's consent and read from the accessibility tree and screenshots; nothing but submenu parents was activated on purpose.

- **Session menus.** Code: `Open in ›` (Split view, New window | apps), `Pin P`, `Mark as unread U`, `Rename R`, `Move to section ›` (sections | New section), `Fork F`, `More ›` (Copy session ID, `Nest under ›` with a session search | Keep awake for this session), `Archive A`, `Delete ⌫`. Claude: `Mark as unread U` | `Pin P`, `Rename R`, `Add to project ›` (search, New project | projects), `Move to group ›` (New group…) | `Archive A`, `Delete ⌫`. Used by sidebar rows, right-click, the session title and Recents rows. Forked and nested sessions indent under their parent.
- **Sidebar.** Code `More`: Scheduled | Edit sidebar…. `Group and sort`: Group by (Date, Status, Folder, Environment, None), Sort by, Last activity (1d, 3d, 7d, 30d, All), Show (Metadata | Scheduled, Side chats, Empty groups, Lists in full | Sections), New section, Reset to defaults, View all. Recents filter: Status (Active, Archived, All), Last activity, Scheduled (Shown, Grouped, Hidden) | Group by (Date, Unread, State, Custom groups, None), Sort by. Account: Settings, Language, Setup, Help (Keyboard shortcuts, View changelog | About Anthropic, Tutorials, Courses | Legal) | Log out. `New task`: Create with Claude, Set up manually. `Create project` opens the `Create a project` dialog. Pinned project: Unpin, Edit details | Archive, Delete.
- **Pages.** Projects sort: Last updated, Date created, Alphabetical. Scheduled filter: All, Active, Paused, Turned off automatically, On hold; sort: Next run, Name | Include completed. Plugins filter: From your organization, Created by you; Add: Upload plugin | Create a plugin, Create with Claude | Add marketplace. Settings › Plugins row: Remove (disabled).
- **Composers.** Claude Add: Upload, Add files, Add folder | Plugins (| Memory on the New page). Code Add: Add files or photos, Add folder, Import GitHub issue (New page), Slash commands, Connectors (in a session), Plugins, Permission mode. `Project or folder`: search, Filter and sort, Pinned projects, New project, Add folder. Code New page: tall composer, `What’s up next?`, `Environment:` picker (Search; Recent: Start from scratch, folders | Folders ›, Environments ›, Open a folder), `Runs on:` (Local, Other machines › | Branch, Worktree). Code session footer: `Folder:` (Show in Finder, Open repository on GitHub | Copy path, Change folder…, Add folder… | Open in terminal pane), `Environment:` (New session), `Branch:` (Switch branch, Copy branch name), `Context` popover.
- **Activity panel.** Folder menu (as above plus `Open in ›`), branch menu (Copy branch name | Open in terminal), `Instructions for <folder>` dialog, `Memory` dialog.
- **Code message actions.** User: Fork from here, Rewind to here, Edit, Copy. Assistant: Copy, Fork from here, Pin as chapter, Ask in side chat.

Not readable, so inferred or left as placeholders: `Sort by` options other than the current value (both sidebars), `Other machines`, `Environments`, `Language`, and the editor apps listed under `Open in` (machine-specific, omitted). Actions with no meaning in a demo show a toast.

### Correction 2026-12-22 — `Edit sidebar…`

Opened in the local app: an `Edit sidebar` dialog with one checkbox per Code-mode nav item (`Scheduled`, `Plugins`) and `Done`. Checked items are pinned in the sidebar; unchecked ones sit under `More`. Local default: `Plugins` pinned, `Scheduled` under `More`.

### Addendum 2026-12-22 — Side panel

Requested by the user with three screenshots; each tab was also opened once in the local app (Code session) and closed again.

- The panel spans the full window height beside the chat. Its top bar holds the tabs, a `New tab` (+) menu, tab-specific buttons, `Expand` and the `Side panel` hide button; the session top bar's own `Side panel` button is hidden while the panel is open, and the Activity panel gives way to it.
- With no tab open it shows a centred launcher: `Changes` (with the +/− totals) ⇧⌘D, `Browser` ⇧⌘P, `Files` ⇧⌘F, `Terminal` ⌘J, `Side chat` ⌘;, `Background tasks`. `New tab` lists the same six with a separator before `Side chat`.
- `Changes`: `Diff scope: <folder> <branch> → working tree` (All changes vs main, Uncommitted changes | Compare against main), `Show files`, `Changes settings` (Show files, File list position | Go to file, Find in changes, Collapse all files, Expand all files | Side by side, Word wrap, Hide whitespace changes, More settings | Refresh); file rows with expand caret, name, folder, +/− counts, `Open file`, `More actions` (Attach as context, Copy | Open file, Open in, Show in Finder).
- `Browser`: disabled back / forward / reload, `Dev servers`, `Browser settings`; `Preview your app`, `Detect dev server`.
- `Files`: `Open files appear here` beside a filterable project tree.
- `Terminal`: prompt and input. `Side chat`: `No messages yet` and an `Ask a quick question` composer. `Background tasks`: `Finished N` list with durations and `Clear finished tasks`.

Demo-only behaviour: commands and side-chat replies are canned, folders do not expand, the shortcuts are shown but not bound, and the divider between chat and panel is not draggable. The Claude-mode side panel was not inspected and reuses the same panel.

### Addendum 2026-12-22 — side panel shortcuts, divider, and Activity sections

Approved by the user ("要").

- In a session, ⇧⌘D, ⇧⌘P, ⇧⌘F, ⌘J and ⌘; open the side panel on Changes, Browser, Files, Terminal and Side chat. The hide shortcut was cut off in the screenshot and is not bound.
- The divider between chat and side panel drags to resize (panel at least 320px, chat area at least 640px minus panels) and resets on double-click. Open tabs survive hiding the panel.
- Correction: the Activity panel stays visible beside the side panel, as in the local app; the earlier note that it gives way was wrong.
- The Code-mode Activity panel gains collapsible `Outputs` (file list with `Show more` / `Show less`; a file opens the Files tab) and `Changes` (`Open changes, N added, M removed` opens the Changes tab; `Commit changes`). Section reordering by drag is not implemented.

### Addendum 2026-12-22 — side panel tab context menus

Reported by the user (tabs could not be right-clicked). Both menus were read from the local app.

- Tool tab: `Close tab`, `Close other tabs`, `Close all tabs` | `Refresh` | `Reorder ›`, `Move to ›` (Left, Right, Top, Bottom), `Move to new window`. The "other / all" and `Reorder` entries are shown only when several tabs are open (observed with two tabs; the single-tab file menu had none of them).
- File tab: `Close tab`, `Keep open` | `Attach as context`, `Copy ›` (Absolute path, Relative path, Filename, File contents) | `Open in ›` (apps | Default app), `Show in Finder`, `Show in file tree` | `Find in file ⌘F`, `Reload file` | `Move to ›`, `Move to new window`.
- Opening a file turns the `Files` tab into a file tab: italic title until `Keep open`, a toolbar with the path, `Preview` / `Code` view switch, `Copy file contents` and `Show file tree`.
- `Move to`: superseded by the split addendum below.

Inferred: the `Reorder` submenu (Move left / Move right) and which tool tabs offer `Refresh`. Editor apps under `Open in` are machine-specific and omitted. The prototype keeps a single file tab; opening another file replaces it.

### Addendum 2026-12-22 — `Move to` as single-tab splits

Requested by the user. Observed in the local app by moving a Changes tab to each place and closing it afterwards.

- There are five places with their own tab group (tabs, `New tab`, `Expand`): the side panel plus four docks. `Left` sits between the sidebar and the chat; `Right` sits to the right of the side panel; `Top` and `Bottom` span the chat and the side panel.
- `Move to` lists the other docks, plus `Side panel` when the tab is in a dock. From the side panel, `Right` is offered only when the group has more than one tab.
- A dock exists only while it has tabs. The side panel stays (showing the launcher when empty).
- The hide button sits in the group at the window's top-right corner: `Top`, else `Right`, else the side panel.
- A tool is open in one place at a time; opening it elsewhere moves it. Tab contents survive moves.

Prototype-only: every dock can be resized by its inner edge (the local app's dock splitters were not exercised), `Expand` fills the main area with that group, hiding the side panel hides the docks too. (The Activity panel now floats instead of hiding; see below.)

### Addendum 2026-12-22 — floating Activity panel and draggable sections

Reported by the user with a screenshot of the local app.

- When the chat column is narrow the Activity panel is a popover hanging below its toggle (rounded, bordered, shadowed) instead of a 290px column. The screenshot shows it floating at a chat width of about 715px, and it was inline at about 950px, so the prototype switches at 760px.
- The floating panel's width follows its content (user decision 2026-12-23: "宽度跟随内容"): it uses `fit-content` sizing capped at the column width minus margins instead of the earlier fixed 396px, so rows like long folder paths are no longer truncated when room allows, narrow content shrinks the panel, and narrowing the column still clamps it inside the card. Height keeps hugging content within the same vertical cap.
- Each section (`Environment`, `Outputs`, `Changes`) has its caret next to the title and a drag handle on the right, shown on hover or focus. Dragging the handle reorders the sections; the handle also moves its section with ArrowUp / ArrowDown. The order is kept when the panel switches between column and popover.

Inferred: the exact switch width, and that pressing outside the popover dismisses it (menus and dialogs opened from it do not).

### Addendum 2026-12-22 — Activity panel checked against the local app

Requested by the user ("你对照本机claude 检查一下"). The local panel was opened in both forms and restored afterwards.

Confirmed:
- Pressing outside the floating panel dismisses it.
- Hiding the side panel hides the docks as well, and showing it brings them back with their tabs.

Corrected:
- The column is 320px wide (was 290px), its section titles are small and regular weight, and sections are separated by spacing; hairlines appear only in the floating form.
- The floating panel keeps a 6px margin and is as wide as the chat allows up to 396px; it stops above the composer and scrolls inside.
- `Environment`: an unsaved environment shows `Local` + `Save`; a saved one shows its name with an `Edit environment` gear that opens the dialog (Name, Folders with `Add`, a folder row with `AGENTS.md` and `Worktree`, `Memory`, `Environment variables`, `Cancel` / `Save`).
- `Changes`: a session with a pull request lists it (state icon, title, number, `Archive session`, and a menu: Open on GitHub, Copy link | Auto-archive on merge or close | Dismiss). Sessions without one keep the diff summary.

Still unverified: the width at which the panel switches form. It floated at chat widths of about 225px, 320px and 715px and stayed a column at about 950px and 1190px; the prototype switches at 760px.

### Addendum 2026-12-22 — Code `View all` and page width

From a user screenshot of the local app.

- `View all` in the Code `Group and sort` menu opens a `Sessions` page, not the search palette: title `Sessions`, a `Find missing sessions` action on the right, `Active` / `Archived` tabs, search, `New session`, and rows with the session title, its folder and its date. It has no `Select` button.
- List pages (`Projects`, `Artifacts`, `Scheduled tasks`, `Plugins`, `Recents`, `Sessions`) are capped at 1000px and centred; the screenshot shows 1000px of content in a 1236px pane.
- `Group and sort` opens beside the sidebar, level with its folder row.

### Addendum 2026-12-22 — unread dot

Approved by the user. The local app marks sessions that need attention with an orange dot on the right of the row (before the folder name on the `Sessions` page, and on a collapsed folder that contains one).

- The dot uses the existing `--cds-warning` status token. Clay is not used: iron rule 2 reserves it and names badges and system emphasis as neutral-ink cases, while status colours are separate tokens. No new colour value is introduced, so the dot is amber-brown in light mode rather than the local app's brighter orange.
- It hides while the row is hovered, where the `…` button takes its place.

### Correction 2026-12-22 — `Show` items are checkboxes

From a user screenshot of the local app ("本机claude不是按钮，是复选框", issue #7).

- In the Code `Group and sort › Show` submenu, `Metadata`, `Scheduled`, `Side chats`, `Empty groups`, `Lists in full` and each item under `Sections` are checkbox items: a small square box before the label, ticked when on. They are not switches on the right.
- Toggling an item keeps the menu open, as before.
- The checked box uses ink (`--cds-text-primary` fill with a `--cds-surface-0` tick), matching the prototype's other checkboxes; no new clay position is introduced. The local app's blue system accent is not copied.
- Other menu booleans (Composer `Worktree`) keep `.cds-menu-switch` until checked against the local app.

### Correction 2026-12-22 — Settings columns share one surface

From a user screenshot and decision ("设置页左侧底色与右侧一致看看", issue #9).

- The Settings dialog keeps the local app's two-column information structure, but the left navigation no longer uses a contrasting sidebar surface. Both columns transparently inherit the dialog's `--cds-surface-popover`, in light and dark mode.
- This is a visual decision for the classic-ui re-design, not a measurement from the local app.

### Addendum 2026-12-22 — Code session split view

Requested by the user with two local-app screenshots ("参考本机claude，实现 split view 功能", issue #10). The interaction model is corroborated by Anthropic's Claude Desktop documentation: a session can be opened beside the current session with `Open in › Split view` or Option-click; the pane opened or clicked last has focus while the other panes are dimmed; clicking a session in the sidebar retargets the focused pane.

- Scope: Code sessions only. Claude-mode conversation rows do not gain `Open in`.
- `Open in › Split view` and Option-clicking a Code session open that session beside the current Code session. Repeating the action appends further equal-width session columns; choosing a session that is already open focuses its column instead of duplicating it. Choosing the only currently visible session does not create a meaningless duplicate.
- Every split column has its own title bar, transcript, and Code composer. Sending in one column appends only to that column's session, and simulated responses in separate columns finish independently. Columns share the window height and keep a 320px minimum width; if they do not fit, the row scrolls horizontally.
- The most recently opened or clicked column is focused. Unfocused columns are visibly dimmed but remain readable. A normal click on a sidebar session replaces the session in the focused column; Option-click still adds a column.
- A column close control removes that column. When one column remains, the prototype returns to the normal single-session view. `Cmd+Ctrl+W` exits split view with the focused session as the single session.
- Prototype non-goals for this pass: dragging columns to reorder or stack them; new-window opening; Claude-initiated split opening; persisting layouts across relaunch.

### Addendum 2026-12-22 — Split pane session tools

Requested by the user with close-up screenshots of the local app ("看看还缺什么，每个会话右上角", issue #11). Runtime inspection of local Claude 19.39161.4 shows that every split session column carries the same session-tool cluster, not only a close button.

- The left title cluster is a compact pill containing the session title, that session's `More options` menu, and `Close split view`.
- The right side of every column has, in order, `Activity panel`, `Expand split view`, and `Side panel`.
- `Activity panel` is scoped to the column's session. In narrow split columns it appears as the prototype's floating Activity panel inside that column rather than using the global single-session rail.
- `Expand split view` hides the other columns and lets the selected column use the full width; the expanded column drops any explicit width fraction it carries from manual resizing so it always fills the row instead of staying pinned to its former column width (user report 2026-12-23). While expanded, the control becomes `Show N hidden` when the width allows it (or `Show all split views` as its accessible name); activating it restores every column. Hidden columns remain part of split view rather than being closed.
- `Side panel` belongs to each session view rather than the window (user correction 2026-12-22: "side panel 应该在每个会话view中"). Every split column owns an independent side panel instance inside its own column — tabs, zones, visibility and contents do not leak across columns, several columns can show their panels at once, and the window-level panel is not used while split view is active. Keyboard shortcuts for panel tabs (`⇧⌘D` / `⇧⌘P` / `⇧⌘F` / `⌘J` / `⌘;`) target the focused column's panel; message-level `Side chat` opens that column's own Side chat tab.
- `More options` in a split column reuses the existing session menu. Split-layout reordering/stacking commands in the local menu remain a non-goal for this pass, as do reordering and persistence.
- While a column's side panel is open, the session header's Side panel button is not repeated there; the single remaining control is the corner dock's hide button (user screenshot evidence 2026-12-22: duplicate buttons in the merged title row). When the panel is closed the header opener returns.
- The split column header is a single shared title row (user screenshot evidence 2026-12-22: "二者标题行也不一样"): the session title cluster, session tools, and every visible dock's tab strip all sit on one horizontal row. Structurally the session header renders inside the column's chat area rather than spanning the pane above the docks, so each dock's tab bar aligns with it in the same row. Top/Bottom docks keep their own in-dock bars.
- Moving a panel tab into a dock inside a split column never squeezes the transcript away (user screenshot evidence 2026-12-22: in the local app the conversation column stays visible beside the docks). The column's chat area keeps a 240px minimum width and the docks compress proportionally instead.
- While split view is active, every session open in a pane keeps a filled row in the sidebar (user screenshot evidence 2026-12-22), but the fills differ in strength by focus (user decision 2026-12-22: "聚焦哪一列，对应的标题行高亮程度和其他标题行应该不一样", superseding the earlier no-distinction note): the focused pane's row carries the strong `--cds-fill-ghost-selected` treatment with medium weight plus a 1px clay leading-edge bar (`data-split-focused`, user decision 2026-12-22: "聚焦的高亮和其他未聚焦的高亮行，需要有明显区分" — fill strength alone was too subtle), while the other split-open rows use the lighter `--cds-fill-ghost-hover` fill via `data-split-open` with no edge bar. The strong fill and edge bar follow pane focus as it moves. Closing back to one session returns to single active row semantics.
- Column boundaries are visually distinct at rest (user request 2026-12-22: "split 列与 split 列之间使用某种特殊的线，让人一眼就能知道列与列之间的边界"; user picked the floating-card direction from mockups A/B/C on 2026-12-22): the split row backdrop is `--cds-alpha-1` and every column renders as a floating card — the pane keeps its transparent layout box with `0 1px` horizontal padding inside the border-box so width fractions and drag math are untouched, while the split row itself carries `2px 1px` padding, while the dock layout inside becomes the visible card (`--radius-md` 6px corners — user decision 2026-12-23: the shared 12px `--radius-card` read too round against the 2px gaps and the pill capsules, stepped down to the token ladder's `--radius-md` — `1px` `--cds-border-strong` border, `--cds-shadow-sm`). Adjacent cards are separated by a 2px backdrop gap (user decisions 2026-12-22: 12px -> 8px -> 4px -> 2px) and every card sits 2px from all four outer edges of the row — a uniform 2px rhythm on gaps and frame alike (user decision 2026-12-23: "让四边协调"); at this width the boundary reads mostly through the paired card borders and shadows rather than the backdrop slit; the splitter grip pill is hidden at rest (user decision 2026-12-22: "抓手不要常驻") and only appears in clay on hover, drag or keyboard focus. This is a prototype design decision — the local app's boundary treatment is subtler and was not separately measured.
- The collapsed sidebar's hover-open drawer closes on a deferred, cancellable timer (user report 2026-12-23: moving the pointer up into the title strip collapsed the drawer before its buttons could be clicked). Moving into the window title strip — which visually continues the same control band — keeps the drawer open, re-entering the drawer cancels a pending close, and only leaving both regions for good closes it after the grace period.
- Column widths are user-resizable (user request 2026-12-22: "每个split 列的宽度可以手拖动"), matching the local app's `splitter Resize pane columns`. A vertical separator sits on every column boundary with the same hit area, dead zone, clay active affordance and 16px keyboard step as the dock resizers. Widths are stored as fractions of the row width, so resized columns keep their ratio when the window resizes; columns never go below the 320px minimum, double-click or `Enter` restores even widths, and the separators hide while a column is expanded. Fractions are normalized at render time (user report 2026-12-22: "我split 4 列，但是只显示 2列"): columns without an explicit fraction receive a fair `1/n` share and explicit fractions rescale proportionally into the remaining budget, so adding or closing columns never starves a column off-screen nor overflows the row; when the row genuinely cannot fit `n x 320px` the horizontal-scroll fallback still applies.

