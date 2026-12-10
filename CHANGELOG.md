# Changelog

## 0.26.0 (Unreleased)

### Added
- **access:** a custom role's *Changes*: a secondary action on the role's page opens a sheet with who changed the role, what and when, and for how many people it applied, newest first and by day (`GET /roles/:ref/changes`, route `access.roles.changes`, paged 20 at a time like a person's Changes). Each entry says who and what without gendering the person ("Emir Hodžić: turned on 1 permission"), lists the permissions turned on (+), off (−) or given another *whose* (~) with module · screen · whose from the catalogue (an unknown permission by its identifier), shows a rename and a changed restriction as `before → after`, and folds more than three permission lines into "and N more", which opens in place; an entry without an actor (the role was made outside the app) is a neutral tile. The header's meta line gains "Last changed {when}, {name}" from a one-row request that never blocks the page (nothing is shown while it loads, is empty or fails) and is read again after a save. Only for a custom role and whoever may view roles. Strings are `core.access.changes.*` in the five locales.
- **access:** the role editor's module list has a second level: the phases of the open module (the first dot-segment of a screen's `resource`, `usedvehicle.evaluation.offer` → `evaluation`; `permissionTree()` returns them as `PermissionGroup.phases`). A module with two or more phases shows them as a nested list under it on wide screens (held / total each, the phase in view in the tint colour with `aria-current`, click scrolls the pane to its heading, kept below the sticky bar, smooth unless the user prefers reduced motion), as a quieter chip row under the module bar on phones (the current chip follows scrolling and stays in view), and as headings with their counts in the pane. Inside a phase the group headers (and a phase label) keep only what follows the first " · " ("Priprema · Kontrolni obrazac" → "Kontrolni obrazac"), the phase heading sits one step below the module heading, a long phase name wraps in the list, and on phones the module bar and the chip row stick under the navigation bar and the phase's own screen needs no header. The phase's label is the `access.resources.<module>_<phase>` text, else its first screen's label. Phases and screens keep the catalogue's order instead of being sorted by key (go-core writes the application's definition order from v1.28.8 / v1.34.0-rc.5, so a module reads in its workflow order). A module with fewer than two phases looks as before. New string `core.access.phases` in the five locales. `src/modules/access` carries the route and `RoleChange` types by hand until the go-core release that has them (`check:modules` reports it); replace them with `npm run modules:sync`. The Playwright wire `serveAccess` answers `GET /iam/roles/:ref/changes` (`changes?: Record<string, RoleChange[]>` in its options, paged by `page` / `per_page`, empty by default).

## 0.25.1 — 2026-12-09

### Fixed
- **app:** a link clicked in a page open since before a deploy lands on its page. A link into another feature loads that feature's messages before its page; when the deploy had replaced them, the failure reloaded the page being left (`location.reload()`), and the page's own failed chunk then saw a reload already under way, so the click seemed to do nothing. A stale chunk during a navigation now loads the navigation's target, whichever file fails first. arv-next: after a deploy, navigation links in the installed app (Safari, Add to Dock) did nothing until the app was restarted.
- **app:** Safari's failed import of a chunk the server answered with its HTML page (`'text/html' is not a valid JavaScript MIME type.`) counts as a stale chunk too: a server whose SPA fallback answers a missing `/assets/*.js` with the shell left Safari without the reload (Chrome and Firefox name it a failed fetch).

## 0.25.0 — 2026-12-08

### Fixed
- **notifications:** the app icon's badge follows the unread count wherever the inbox changes it (the stream, mark read, mark all read, a refetch): `navigator.setAppBadge(n)` above zero, `clearAppBadge()` at zero, nothing where the API is missing, a rejected call ignored. Only the push worker set it before, so it stayed stale after reading in the app.

### Added
- **content:** `ClampedText`: a text cut to `lines` (two by default) that measures itself and, only when something is cut off, shows a link ("Show all") that opens the whole text in a popover; the `heading` slot is the popover's header, `preview` the text shown in the clamp (the message between quotes), `linkOnly` + `linkIcon` + `more` render just the link for a narrow layout. The strings are `core.clamped_text.more` and `.label` in the five locales.
- **collection:** `Column.minWidth` (pixels): the column takes the room the other columns leave, never less than this, and its cell truncates, so a long title no longer widens the table and pushes the actions off screen. Columns without it are unchanged.

## 0.24.0 — 2026-12-08

### Changed (breaking)
- **identity:** the Activity section reads go-core's richer rows (go-core v1.34.0-rc.4). `ActivityRow.action` is the audit action as written (`advance_phase`, `print.contract`) and the new `kind` (`created` | `changed` | `deleted`, the type `ActivityKind`, formerly `ActivityAction`) says what happened; rows also carry `fields`, `values`, `title`, `count`, `group` and `first_at`. The playwright `activity()` helper fills them (its kind follows the action).

### Added
- **identity:** `usersFeature({ activityWords(row, t) })` words a row (`{ sentence, details? }`, or nothing for the library's wording) and `activityFields(recordType, field)` names the fields it lists (`null` leaves one out); date values read in the person's format. Without them: created / changed / deleted by kind and "Printed a document", "Downloaded a document", "Exported data" by the `print.`, `download.` and `export.` prefixes, with an icon each; the record reads "Customer · Ivan Horvat" (title) and the changed fields show under the row (`Phone: 1 → 2`, a list of names for fields without values, folded after three with "+N"). Rows of one action on one kind of record within a minute are one line ("Made 120 records", "11:06") with a disclosure that loads them (`?group=`, paged).

## 0.23.5 — 2026-12-08

### Fixed
- **access:** the role editor offers only what its user may give. A permission the user does not hold (a System one, for instance), or one whose requirements they lack, is off and disabled with a hint saying why, and *Turn on all* skips it; a *whose* wider than the user holds is disabled. A permission the role already has stays switchable off. go-core's `CanSaveRole` still decides: it also compares attribute constraints and one clause at a time, which the browser does not know.

## 0.23.4 — 2026-12-07

### Fixed
- **app:** a tab opened before a deploy no longer fails on the screens it had not loaded yet. When a code-split chunk the deploy replaced fails to import ("Failed to fetch dynamically imported module" and the Firefox, Safari and Vite CSS forms), the application reloads once, to where the navigation was going when the router failed, and reports nothing; the other chunks of the same click are skipped. A second failure within 10 seconds of that reload is reported to `onError` as before, so a real outage still shows and nothing loops. `RouterGuardOptions.onError` gets the navigation's target as a second argument.

## 0.23.3 — 2026-12-02

### Fixed
- **shell:** the quick search palette paints above its scrim again. The dialog stack set the panel to `z-index: 9000` while the scrim, a separate `<body>` child, kept `z-9999`, so the scrim dimmed the palette; both now sit in one wrapper the stack raises, as `AlertDialog` does.

## 0.23.2 — 2026-11-27

### Fixed
- **button:** a keyboard shortcut no longer throws on a `keydown` without a `key` — Chrome's autofill dispatches one (a plain `Event`) when a saved password or address is picked; `matchesShortcut` now returns `false` for it.

## 0.23.1 — 2026-11-09

### New
- **form:** `DynamicForm` takes `path` (`"content"`) for values that sit under a key of the saved form: it reads `errors` under that prefix (pass `form.errors.all()` as it is) and marks its fields `content.<key>` (`content.<key>.<i>.<child>` in a collection), so `FormErrors` no longer lists them as not shown.

### Fixed
- **form:** an entry row stacks (label above, control full width) when its `FormGroup` is narrower than 30rem, a container query on the group, so a docked panel no longer squeezes a long text into a sliver. Setting and value rows and the `compact` rules are unchanged.

## 0.23.0 — 2026-11-08

`DynamicForm` is an Emerald Native grouped form. site-builder's content forms and the page editor's component panel were a label over a grey box; no code change on the app's side.

### Changed
- **form:** `DynamicForm` draws its fields as the rows of a `FormGroup` (entry rows for text, number, select, date and datetime; a setting row for a boolean; stacked rows for long text, rich text, multi select, image, document, gallery), a hint under the label, errors under the control, value rows when `readonly`. In `localeMode: "form"` the language switch is a segmented control in the group's header, the error mark kept. Inside a `FormGroup` of the app it draws rows only. Props, events, value shape, error keys and `ResourceSource` are unchanged.
- **form:** a `collection` (`RepeatField`) is a card per item: header "Row n" with move up, move down and delete as icon buttons, the item's fields as rows, an add row at the end; its label, hint and error sit above the cards. The markup changed (`data-repeat-row` is a group `section`; `data-add`, `data-move`, `data-remove` are kept).
- **form:** a read-only image, document or gallery shows its pictures (through `ResourceSource.thumbnail`), no longer the ids; one without a value has no row. A text in an entry row takes the value column, so a long value is not cut off.
- **form:** wrapped in the app's own `FormGroup` (`<FormGroup :header="…"><DynamicForm readonly /></FormGroup>`, instead of a `Panel`, so there is no card in a card) the form draws rows only and its language switch is a row of that group.
- **form:** `RichTextField`'s frame uses the filled control look and the separator colour instead of a hard border.

## 0.22.0 — 2026-11-08

Two gaps site-builder's page editor and content forms found.

### New
- **form:** a schema `number` field takes `props.grouping` and `props.decimals`, passed to `NumberField` (top-level and collection-child fields), so a year shows `2026`, not `2.026`.
- **styles:** the `scrollbar-hide` utility (`PhotoViewer`, `SectionNavigator` used it; it did not exist).
- **check:** `npm run check:css` (part of `check`): every static `class="…"` in `src/**/*.vue` must have a rule in `dist/styles.css`. `:class` expressions are not checked.

### Fixed
- **form:** the error mark on `DynamicForm`'s language switch, and the failed-load text in the resource picker and the rich text field, were never coloured: `text-critical` is not a theme class. They use `text-status-danger-content`.
- Other classes with no rule, replaced by theme tokens: `text-muted` → `text-content-muted`, `bg-surface-muted` (and its `hover:`/`aria-*` forms) → the `fill` ones, `hover:border-accent` → `hover:border-border-selected`, `text-accent` → `text-content-link`, `text-title3` → `text-headline` (`EffectiveAccess`, `PermissionTree`), `text-callout` → `text-subheadline` (`QuickSearchButton`).

## 0.21.0 — 2026-11-07

The list pieces for site-builder's pages list, template resources and Karakteristike (approved mock-ups in site-builder `next/design/`), and the screen of go-core's characteristics module. Needs go-core v1.34.0-rc.1.

### Known limits
- The characteristics item sheet has no discard-changes guard; the tree's drag handle sits left of its chevron. go-core gaps: the description has no per-level add text; the usage answer is counts, not a list of places; `options` omits inactive items and `show` needs `characteristics:view`, so a chosen inactive item's label comes from the caller (`selected`).

### New
- **collection:** `FileExplorer`, rows of folders, pages, links and files with a host switch, a breadcrumb, ticking (`v-model:selected`), a selection bar of labelled `PageAction`s that exists only while rows are ticked, per-row actions, `@open(row)`, and the open folder in the URL (`v-model:folder`, query parameter `folder`); the columns are the app's. `CollectionTree`, a tree of rows with indentation, chevrons (`aria-expanded`, `v-model:expanded`), reorder among siblings by drag or Alt+Arrow (`@reorder { id, parentId, index }`), an add button per level (`add-label`, `@add`), columns that belong to some branches only (`TreeColumn.visible`), an active switch column, search and filter that keep the ancestors of matches, row actions and `readonly`.
- **form:** `CharacteristicField`, a select (or, with `multiple`, a multi-select) over a branch of the characteristics tree: `level`, `parent`, `value` (`"id"` or a described column), `lang`, searchable, loading and failed states from the select it wraps, an already-chosen inactive item shown marked "(inactive)" through `selected`. Typed so `form.bind()` fits either mode.
- **characteristics:** `characteristicsFeature({ destination })`, `CharacteristicsPage`, `characteristicsPages`, `useCharacteristicsApi`, and go-core's types and routes. The tree, the item sheet (names per language, the described extra fields by type, read-only and branch-scoped fields), activate and deactivate, reorder, add at each level, and delete that shows where the item is used, offers to deactivate instead and sends `force` only after a second confirmation. Shown with `characteristics:view`, write actions with `characteristics:edit`. Add buttons are whole phrases ("Dodaj skupinu", "Dodaj stavku"), overridable per level with `characteristicsFeature({ addLabel })`; in the delete dialog Deactivate is the primary action and Delete the danger one.
- **modules:** `src/modules/characteristics` (go-core v1.34.0-rc.1; `goCore` in package.json moves from v1.19.0, the other modules' generated schemas now trim text).
- **controls:** `SortableList` `plain` (rows without a card, the handle at the top, for rows that hold a list of their own).
- **icon:** `folderLine`, `fileLine`, `tagLine`, `uploadLine`; texts in en, hr, bs, sl and sr-Latn with Croatian and Slovenian plurals. Recipes `file-explorer.md`, `collection-tree.md`, `characteristics.md`.

## 0.20.0 — 2026-11-07

The editor pieces for site-builder's template editor, page editor and page settings (approved mock-ups in site-builder `next/design/`).

### New
- **page:** `WorkbenchPage`, a full-viewport page of two panes with the standard header (back/path, badges, actions) and a dirty-state guard; `SplitPane`, a keyboard-resizable divider that remembers its size (`storage-key`) and stacks below a breakpoint.
- **form:** `CodeEditor`, the field-less core of `CodeField` (`fill`, `reveal(line, column?)`, `@cursor`, `@save`; still lazy-loaded); `MarkerList`, linter findings grouped by severity with plural counts and `@select` to jump to a line.
- **content:** `DiffView` (unified or split, folded unchanged runs, signs plus screen-reader text); `PreviewFrame` (desktop/tablet/mobile widths rendered and scaled to fit, loading and error states, `postMessage` accepted only from its own frame and origin; `previewScale`, `PREVIEW_WIDTHS`, `PreviewAction`).
- **controls:** `SortableList` (drag handle, Alt+Arrow moves announced in a live region); `Tabs` items take an `error` mark.
- **modal:** `Sheet` `size` (`md`, `lg`, `xl`) and `docked` (a non-modal panel beside the page, no scrim or focus trap; a bottom sheet on phones); `TabbedSheet`.
- **platform / router / shell:** a navigation node with `href` is a destination outside the app, drawn as a plain link with an external marker; unsafe hrefs are refused. Needs go-core v1.34.0-rc.1 (`navigation.Node.Href`).
- Icons `externalLink`, `draggable`; texts in en, hr, bs, sl and sr-Latn. Recipes `workbench.md`, `page-editor.md`, `diff-view.md`.

### Changed
- `CodeField` is built on `CodeEditor` (no API change). The editor's gutter, caret and selection follow the theme tokens (dark mode), and its border uses real tokens.

## 0.19.0 — 2026-11-06

A code editor for forms, for the templates, components and page code a site is built from.

### New
- **form:** `CodeField` (CodeMirror 6, optional peers loaded when the first one shows): `v-model` string, `language: "liquid" | "html" | "css" | "javascript"`, `readonly`, `lineNumbers`, `height` (resizable), `markers: CodeMarker[]` (`{ line, column?, severity, message }` from the server's linter, drawn in the gutter and as underlines), `@save` on Ctrl/Cmd+S, a `#preview` slot that puts the app's preview beside the editor (behind a button on narrow screens). Tab indents, Esc then Tab leaves the editor. Liquid is the official `@codemirror/lang-liquid`. New types `CodeLanguage`, `CodeMarker`; new texts `core.form.code.*`. Recipe: `docs/recipes/code-field.md`.
- **peers:** optional `@codemirror/{state,view,commands,language,lint,lang-liquid,lang-html,lang-css,lang-javascript}` and `@lezer/highlight`.
- **check:consumer:** fails when the packed output imports quill or CodeMirror statically.

## 0.18.0 — 2026-11-06

Forms and lists built from a schema at run time, for content whose fields are data (site-builder's content types). The `Dynamic*` pair generates fields and columns from a typed schema; it is not a page renderer.

### New
- **form:** `DynamicForm` (a form from a `FormSchema`: each field kind mapped to the existing field, `visible_when` hiding, `localeMode: "perField" | "form"`, go-core's 422 field messages), `RepeatField` (repeatable group of fields, reordered with buttons), `ResourceField` (one or several ids picked through `PickerModal` over an app-supplied `list`), `RichTextField` (Quill 2, optional peer `quill`, loaded on first mount; HTML string, no sanitising in the browser), `evaluateVisibility(rule, values)` and `isEmptyValue`, `buildValidator(schema, { zod })`, and the schema types (`FormSchema`, `SchemaField`, `FieldKind`, `VisibilityRule`, `VisibilityCondition`, `ResourceSource`). New texts `core.form.dynamic.*` in the five locales. Recipe: `docs/recipes/content-forms.md`.
- **collection:** `DynamicCollection`: columns, sort and filters from a schema, on `defineCollection`/`CollectionPage`.
- **test-data:** `test-data/content/visibility.json`, the `visible_when` cases shared with servers that evaluate the same rule (copy it, do not edit the copy).

### Fixed
- **collection:** `RowOf`, `SortOf`, `FilterOf` and `ViewOf` were `never` for every definition; they now infer from the definition, and runtime keys (`Row = Record<string, unknown>`) type-check.

## 0.17.0 — 2026-11-04

What every app built on vue-core wrote again: the phase and to-do components, date values in the date fields' own shape, a lazy locale loader, the author of a list row, "today at 14:35", typed access, two architecture rules as data, and the Playwright and vitest setup. Breaking only in that `Platform.access` is now typed by the registered permissions (see Changed).

### New
- **state:** `PhaseTrack`, `PhaseTiles`, `TodoRow`, `NextStepPanel`, `RequirementList` and their types (`PhaseStep`, `PhaseTile`, `PhaseTone`, `RequirementItem`, `TodoRowAction`, `TodoRowState`): where a record stands, what is next, and what is still missing. New texts `core.stepper`, `core.next_step`, `core.requirements`, `core.todo_state`, `core.phase_tiles` in the five locales. Recipe: `docs/recipes/workflow.md`.
- **i18n:** `localeMessages(namespace, import.meta.glob("./*.json"))`, still lazy: nothing loads until the namespace is needed. A file's locale is its name; `createApplication({ localeFiles: { bs: "ba" } })` renames the exceptions.
- **form:** `dateValue(api)` (`YYYY-MM-DD`, sliced as written), `dateTimeValue(api)` (`YYYY-MM-DDTHH:mm` in local time, the shape `DateTimeField` writes), `parseDateValue(model)` (the `T` and the space form, as local time), `now()`; `today()` is exported. Go's zero date is `null`.
- **collection:** `authorOf(meta, id)`, `ResourceAuthor`, `ResourceMeta`, for go-core's `meta.authors` / `meta.author` / `meta.editor`.
- **format:** `format.when(value)`: just now, minutes ago, today / yesterday / tomorrow at a time, else the date and time. New texts `core.when.*`.
- **platform:** `useAccess()`. An application registers its generated permissions once (`interface PermissionRegistry extends Record<Permission, true> {}`); `useAccess()`, `Platform.access`, route meta `access` and `AccessGate` then refuse an unknown permission at compile time, template literals over a namespace type included.
- **devkit:** `check-architecture` rule `permission-texts` (`architecture.permissions: { generated, keys, locales, dir }`): every generated permission has each key (`policies.{id}`, `policy_descriptions.{id}`) in each locale, and no locale keeps a text for one that is gone.
- **devkit:** `architecture.forbidden: [{ id, pattern, message, exclude? }]`: text rules as data. Comments are stripped (a `//` in a string or URL is kept), tests, e2e, docs and scripts are skipped by default, and each rule has its allowlist `allow[id]`.
- **playwright:** `playwrightConfig({ testDir, timezone, ignore, port, report }, overrides)`: `E2E_PORT`, the dev server, CI retries and workers, the reporters plus the JSON report `vue-core e2e-timings` reads, and the time zone for the specs and the browser.
- **config:** `vitestDefaults({ timezone, setupFiles })` for the vitest `test` block: globals, happy-dom, `e2e/` and `review/` excluded, `TZ` pinned.

### Changed
- **platform:** `Platform.access` is `AccessClient<Permission>`, the registered permissions. Code that assigned it to a narrower `AccessClient<X>` registers `X` instead.
- **format:** `Formatting.translate` receives the message parameters.

## 0.16.0 — 2026-10-22

Back to the page a record was opened from.

### New
- **page:** `useBackLinks()` returns `backHere(to)` and `keepBack(to)`. `backHere` adds `?back=<current path>&back_title=<the page's title>` (the title is the page chrome's, so a caller passes nothing and the link updates once the record has loaded); `keepBack` carries the page's own `back` and `back_title`. `BACK_PARAM` and `BACK_TITLE_PARAM` are exported.
- **page:** `AdaptivePageShell` (so `EditorPage`, `ResourcePage` and list pages) replaces the page's back with the valid `?back=`, on the desktop toolbar and the phone bar alike. The label is `back_title` (text, trimmed, 80 characters), else the target route's `meta.titleKey`. A back that is not a single-slash path of this app, resolves to no route (the catch-all does not count), is the current page, or has no label is ignored and the page keeps its own.

### Changed
- **router:** `useRouteSections` keeps `back` and `back_title` in a sub-page's section links (the rest of a sub-page's query is still left behind); sections already kept the whole query.
- **collection:** the previous / next links of `useCollectionNeighbors` drop `back` and `back_title`: another record is not reached from the page the user came from.

## 0.15.3 — 2026-10-21

A group sheet focuses its first error.

### Changed
- **form:** `GroupSheet` calls `focusFirstError` on its body once it has opened and after a refused Save, so a sheet opened with errors already set (`form.errors.add(field, message)` before `present()`) lands on the first flagged field in page order instead of the first control. No new API and no option: with no errors nothing changes. An application that focused the field itself after `present()` can drop that code.

## 0.15.2 — 2026-10-20

A hand-built `Idempotency-Key` header is now a lint error.

### New
- **eslint:** `vueCoreConfig` reports a hand-built `Idempotency-Key` header (`no-raw-idempotency-header`, a `no-restricted-syntax` entry): a `headers: { "Idempotency-Key": … }` object property in any casing, and `headers.set(...)` / `.append(...)` with that name. Use the request option `{ idempotencyKey }`, which is also re-sent on the renew-and-retry after a 401. `src/client` is excluded. An application that sets its own `no-restricted-syntax` replaces it and should spread `RAW_IDEMPOTENCY_HEADER_SELECTORS` (exported from `@wssto2/vue-core/eslint`).

## 0.15.1 — 2026-10-20

A dialog opened from a dialog could paint behind it.

### Fixed
- **overlay:** every dialog (Modal, Sheet, AlertDialog, PhotoViewer, ...) teleports to `<body>` with the same z-index, so a dialog whose Teleport was mounted earlier (the application's shell host) painted under one opened later. The dialog stack now gives each open dialog `z-index: 9000 + its depth`: the topmost paints on top whatever the mount order. Menus (10001) and tooltips (10002) stay above.

## 0.15.0 — 2026-10-19

What arv-next kept to itself and the library can say once: server field messages, a WhatsApp link, a stat card and the "no access" panel, two architecture rules and the request helpers every `api.ts` redefined. go-core is unchanged (`v1.19.0`). Breaking only in that `useForm` now words go-core's `validation_errors.*` keys itself (see Changed).

### New
- **i18n:** `useServerMessages({ prefixes })`. A field message that starts with one of the prefixes (default `["validation_errors"]`, go-core's) is a key: the application's text for it, else the library's `core.<key>`; a rule whose text needs a parameter the server does not send (`min`, `max`, `min_value`, `max_value`, `between`, `in`, `not_in`) reads as `<prefix>.out_of_range`. `fieldMessageWith(translator, options)` is the same outside setup. New text `core.validation_errors.out_of_range` in hr, en, sl, bs and sr-Latn.
- **phone:** `whatsAppLink(value, country)`: a `https://wa.me/` link for a number as typed; a local number gets the dial code of `country` (ISO code, any case), a number with `+` or `00` keeps its own, fewer than six digits give `null`.
- **content:** `StatSummary` (and `StatItem`, `StatTone`): one grouped card of numbers with tones, share bars, and header and footer rows.
- **access:** `RestrictedPanel`: the lock, `core.no_access` text, an optional `contact` address and a Back button (the application's history, else `home`). For `createApplication({ noAccess: () => h(RestrictedPanel, { contact }) })`. New texts `core.no_access.contact` and `core.no_access.back` in five languages.
- **client:** `RequestOptions.idempotencyKey`: sent as the `Idempotency-Key` header of that call (it wins over a header of the same name) and again on the renew-and-retry after a 401. The library's incident and service-account calls use it.
- **app:** `currentHttp()`: the current application's platform client, for an `api.ts`.
- **devkit:** `vue-core check-architecture` rule `no-hardcoded-copy` (`architecture.copy: { pattern, scope, properNames }`, allowlist `allow["no-hardcoded-copy"]`): no text in the authors' language in a template, in `form.ts` strings or, inside `scope`, in any string literal or copy attribute. It is arv-next's own heuristic, ported unchanged (checked against it on 951 files of its tree).
- **devkit:** rule `no-route-policy` (`architecture.routeAccess: { sessionField, exclude }`): no `policy:` / `requires:` in a `routes.ts`, and no `authStore.<sessionField>` / `state.<sessionField>`.

### Changed
- **form:** a form with no `describeFieldError` of its own and none from the application now words go-core's `validation_errors.*` keys (it showed them as sent before). Other messages still show as sent.
- **eslint:** `vueCoreConfig` gives `tests/**/*.{ts,vue}`, as well as `**/*.test.ts`, the vitest globals and the stub-component allowances.

### Tests
- Moved from arv-next's e2e: the saved-view save popover (Replace on a taken name), and the profile code step (resend countdown, tries left, expiry, the refusal sentences).

## 0.14.0 — 2026-10-19

An incident's occurrences for the staff, and Bosnian month names. Needs go-core v1.19.0 (`goCore`, `src/modules` synced).

### New
- **incidents:** the incident page has an "Occurrences" section for `incident:manage`: a paged list, newest first (time, method and route, person, request id, error class and code, message), each row opening to the stack and the captured context and request JSON (`incidentRoutes.occurrences`). Texts in hr, en, sl, bs and sr-Latn.
- **format:** `format.date(value, options)` takes `Intl.DateTimeFormatOptions` for the active locale (the application's `datePattern` does not apply there).

### Fixed
- **format:** a Bosnian date written with a month word uses the Bosnian names (`juni`, `juli`, `august`; `juna`, `jula`, `augusta` with a day; short = three letters), since `bs` reads `sr-Latn-BA` and Chromium has no Bosnian data.

### Changed
- **modules:** regenerated from go-core v1.19.0 (incident `OccurrenceResponse`, `occurrences`).

## 0.13.1 — 2026-10-19

go-core `v1.18.1`: a client error says where it came from.

### Changed
- **incidents:** `clientErrorReporter` sends every report's `source` (`vue`, `unhandledrejection`, `window`, `handled`) and a handled error's `detail` (at most 255 characters) as fields of `ClientErrorInput`; the message is the error's own again, without the `[handled: detail]` prefix of 0.13.0. go-core keeps both in the occurrence's context and groups the same error as one incident whether it was handled or not.
- **modules:** regenerated from go-core v1.18.1 (`ClientErrorInput.source`, `detail`, optional).

## 0.13.0 — 2026-10-18

Platform features an application kept to itself: per-person preferences (dark mode, dismissed tips) on go-core identity, an
anchored onboarding tip, the formatting options a house style needs, a Zod error map, handled-error reports and the bound
application for code outside setup. Needs go-core v1.18.0 (`goCore`, `src/modules` synced).

### New
- **platform:** `preferencesOf(platform)`, `mergePatch` (RFC 7396), `Preferences`, `PreferencesPatch`. The session snapshot carries `preferences` (the top-level `preferences` of the session payload; `{}` when absent or not an object); `session.update({ preferences })`; `createTestPlatform({ preferences })`.
- **identity:** `usePreferences<T>()`: a reactive `value` and `save(patch)`, applied at once, sent as `PUT /v1/auth/preferences` (`identityRoutes.preferencesUpdate`), replaced by the server's merged answer, saves one after another; a refusal takes back only that patch, with a toast.
- **onboarding:** new subpath `@wssto2/vue-core/onboarding` with `Tip`: an anchored, non-modal tip shown until closed and remembered in the person's preferences (`dismissedAt`, default `tips_dismissed`), one open at a time; the anchor glows (`[data-tip-anchor]`).
- **format:** `createFormatting` and `createApplication({ formatting })` take `intlLocale` (language code → `Intl` tag, used by every formatter and exposed as `format.intlLocale`), `datePattern` (a numeric date per language, `DD`/`MM`/`YYYY`), `numberSymbols` (group and decimal, grouping from four digits, `toFixed` rounding), `emptyNumber` and `translate`; `intlFormatters(settings)` takes the same settings.
- **format:** `format.day()` and `format.dayTime()`: "Today" / "Yesterday" / the date (`core.activity.*`), and the time after it.
- **form:** `zodErrorMap(application)`, a Zod 4 `customError` onto `validation_errors.*`: the application's key wins, else the library's new `core.validation_errors` (`required`, `min`, `max`, `min_value`, `max_value`, `email`, `url`, `date`, `datetime`) in five languages. `z.config({ customError: zodErrorMap(application) })`.
- **app:** `Application.report(error, { detail })` and `useApplication().report`: an error the code handled and the user saw, through `onError` with `source: "handled"`; `clientErrorReporter` sends it as an incident, its message headed `[handled: detail]` (go-core's `ClientErrorInput` has no source field yet).
- **app:** `currentApplication()`, the application `createApplication` made, for code outside setup (`currentApplication().platform.http` in an `api.ts`); `Application.platform` and `Application.format`. `createTestApplication()` in `@wssto2/vue-core/testing`.
- **resource / collection:** `readRecord`, `readRecordWithMeta`, `found`; `listLoader`, `routeListLoader`, on the current application.
- **i18n:** `core.tip.ok`, `core.preferences.save_failed`, `core.validation_errors.*` in hr, en, sl, bs and sr-Latn.

### Changed
- **shell:** `darkMode()` needs no options: it keeps `dark_mode` in the person's preferences. `dark` and `set` are optional, for a preference kept elsewhere.
- **format:** `toDate` reads `YYYY-MM-DD HH:mm[:ss]` as local time (Safari's `Date` refuses the space) and anything starting `0000-00-00`, `0001-01-01` or `1970-01-01` as empty, with or without a time.
- **form, content:** the calendar, the date picker, the phone and country pickers, `I18nField` and `ResourceHeader` follow the application's `intlLocale` map (the first day of the week of `en` → `en-GB` is Monday); `ResourceHeader` and the phone field need the formatting provider (always there in an application). `ActivityStream` writes its day headings with `format.day()`.
- **Breaking:** `firstWeekday`, `weekendDays`, `countryName` and `searchCountries` take the `Intl` tag (`format.intlLocale`), not the language code. `ApplicationOptions.formatting` is `Partial<Formatters> & FormattingSettings`. `testFormatting(i18n, settings?)`.
- **modules:** regenerated from go-core v1.18.0 (identity: `PreferencesResponse`, `SessionResponse.preferences`, `UpdatePreferencesInput`, `preferencesUpdate`).

## 0.12.1 — 2026-10-18

go-core `v1.16.1`: a type the wire writes as text is generated as a string.

### Fixed
- **modules:** regenerated from go-core v1.16.1. In the identity entities `ClauseInfo.qualifier` and `PermissionAccess.qualifier` are `Qualifier` (`"own" | "own_location" | "all"`, exported from `modules/identity/entities`); they were `number`, while the wire sends the text.
- **playwright:** `SessionExtra.access` and `accessOf` use the generated `MyAccess`; the `WireAccess` workaround for the number-typed qualifier is gone.

## 0.12.0 — 2026-10-18

The developer kit an application copied: one `vue-core` command for the ratcheted lint, the feature-folder architecture rules, the feature generator and the e2e timings, the ESLint config, and Playwright mocks of the library's own endpoints. Nothing existing changes. go-core is unchanged (`v1.15.0`; v1.16.0 changes no wire type).

### New
- **bin:** the `vue-core` command, `vue-core [--config <path>] <command>`: `lint`, `check-architecture`, `feature`, `e2e-timings`, all reading one `vue-core.config.mjs` (found from the current folder upwards). `@wssto2/vue-core/config` exports `defineConfig` and the config types.
- **lint:** `vue-core lint` runs ESLint with per-file, per-rule ceilings that only go down (`--fix`, `--update`, `--all`, `--report`, `--rule=`, `--file=`, `--summary`; `LINT_TYPED=1` lints the changed files type-aware). The `lint` section sets `baselines`, `generated`, `patternCounters`, `commands` and `policy`.
- **eslint:** `@wssto2/vue-core/eslint`: `vueCoreConfig({ typed, tsconfigRootDir, ignores, rules })`, the generic flat config, and `TYPED_RULES` / `TYPED_RULE_SET`, the one list of type-aware rules.
- **architecture:** `vue-core check-architecture`: outside code reaches a feature only through `index.ts` / `routes.ts`, no feature imports another, the shared layer imports no feature, generated code only through its subpaths, HTTP only in `api.ts`, one `ApiError`, single-word folder names, `views/` needs `index.ts` + `routes.ts`. Opt-in packs `design-values` and `presentation`, allowlists that only shrink, and an application's own rules (`architecture.rules`).
- **feature:** `vue-core feature <a/b> --entity <Name>` scaffolds a CRUD feature folder on go-core's route table. The default template uses vue-core subpaths only and creates its own modal; `generator.template` and `generator.out` configure it.
- **e2e-timings:** `vue-core e2e-timings [--report] [--top]`: the slowest files and tests of a Playwright JSON report.
- **playwright:** `@wssto2/vue-core/playwright`: Playwright mocks for the library's own endpoints (the go-core envelope, `/auth/me`, access, notifications, profile, users and service accounts), typed from the go-core module types. See docs/recipes/e2e.md.

### Changed
- `eslint`, `@eslint/js`, `eslint-plugin-vue`, `typescript-eslint`, `vue-eslint-parser`, `globals` and `@playwright/test` are optional peer dependencies: an application that does not lint or test with Playwright installs nothing.
- The library's own `eslint.config.js` uses `vueCoreConfig`.

## 0.11.0 — 2026-10-17

The five gaps an application met adopting 0.10.0's users screens and quick search. go-core is unchanged (`v1.15.0`).

### New
- **identity:** `PersonSection.after` (`general`, `signin`, `sessions`, `signins`, `changes` or `activity`, typed as `BuiltInPersonSection`) places an application's section right behind that built-in one, in its group (the section's own `groupKey` is replaced by the group's). Without it the section stays at the end. Another name is a start-up error that lists the valid ones.
- **identity:** `usersFeature({ collection })` is the one definition of the people list, used by the list page and by the previous / next of a person's record. Default `userList`. An application whose list filters by more than the library knows passes its own (`UsersCollection`), the one its `replace.list` page uses, and the record's pager then asks the server with those filters too.
- **i18n:** `useServerMessages` is exported from `@wssto2/vue-core/i18n` (moved from identity): `describeFieldError`, `failureMessage(kind, error)` and `sentence(error)` for any go-core refusal, in the app's `errors.<reason>` or the library's `core.errors.<reason>`.
- **app:** `useLanguages` is exported from `@wssto2/vue-core/app`: the application's locales as select options, each named in itself.
- **collection:** `<Highlight :text :search />`, the text with the words of the search in `<mark>`, over `highlightParts`. `RecordIdentity` and the quick-search palette use it, so the library has one highlight.

### Changed
- **shell:** `quickSearch` `placeholder`, `hint` and `noneHint` are `MaybeRefOrGetter<string>`, read when the palette renders, so an application whose messages load lazily passes `() => t("…")`. A plain string still works.
- **shell:** the quick-search palette marks matched words with the look `RecordIdentity` uses (the warning tone), not the tint it had.

## 0.10.0 — 2026-10-16

The last generic pieces an application kept to itself, and an identity whose users screens an application can shape. Needs go-core v1.15.0 (`goCore`, `src/modules` synced).

### New
- **identity:** `usersFeature` can be shaped by the application: `path` moves the users list (a record is `<path>/:id`; the route names `users.index` / `users.record` stay), `replace: { list, general, newUser, deactivate }` swaps a whole screen for the application's own under a documented contract (`UsersReplace`, `NewUserDialogHandle`, `DeactivateDialogProps`, `DeactivateDialogHandle`), `activityRecords` names and links the kinds of record in a person's Activity, and `changeWords(row, t)` words changes the library has no sentence for (with links in the details). `OpenChangeRow` is go-core's `ChangeRow` with an open `action`, for the actions only the application's change log writes.
- **identity:** the users list has a Last sign-in filter (never signed in, or not for a long time), sent as go-core's `last_sign_in`.
- **identity:** the pieces a replaced screen reuses are exported: `PageBar`, `SectionIntro`, `SessionList`, `SignInList`, `SignInTable`, `ChangeFeed`, `NewUserDialog`, `DeactivateDialog`, `statusTone`, `USER_VIEWS`, `userList`, `PERSON`, `usePersonActions`, `usePersonSessions`, `useUsersContext` and `useUserDialogs`. A replacement reads the server's `ext` from the person (`ext?: unknown` in go-core 1.15's generated types) and calls `identityRoutes.usersCreate`, `usersUpdate` and `usersDeactivate` (`details` on the deactivation) with it. `PersonSection.props` receives the person with its `ext`.
- **identity:** `identityPlatform({ embed })` with `embedSession()`: the client half of a bearer session for a page in a cross-origin iframe (token in `sessionStorage`, `Authorization: Bearer`, not renewable, cleared when it is refused, runs out or the person signs out).
- **content:** `ActivityStream` (events and comments in one chronological stream, day separators, oldest first), `Composer` (a capsule text area that grows, sends on Ctrl or ⌘ + Enter) and `CommentThread` (the two together: `comments`, `canAdd`, `canRemove`, `onAdd`, `@remove`; the draft clears unless `onAdd` resolves to `false`). Texts are `core.activity.*` and `core.comments.*`.
- **shell:** `quickSearch({ search, suggest?, recent?, onChoose?, placeholder?, hint?, noneHint?, minLength?, delayMs? })`, a feature with a search field in the `search` slot and a palette in `host`, opened by Ctrl or ⌘ + K (listed in the shortcut help, silent while a dialog is open). The app returns groups of rows (`QuickSearchGroup`, `QuickSearchRow`); typing is debounced, an older answer is dropped, words are highlighted, Ctrl or ⌘ + Enter opens a row in a new tab. `useQuickSearch()` opens it from a trigger of your own; `QuickSearchPalette` and `QuickSearchButton` are exported for custom shells.
- **shell:** `darkMode({ dark, set, themeColor? })` puts the mode on the page (the `dark` class and `<meta name="theme-color">`) and adds the switch to the account menu; the preference lives where the app keeps it. `DarkModeRow` and `applyDarkMode` are exported. `offlineNotice()` (and `OfflineNotice`) shows a status in the bottom dock while the browser is offline.
- **collection:** `createPicker<Row, Options>()` and `PickerModal`: the open, choose and cancel plumbing of a choose-one dialog. `await picker.pick(options)` resolves with the row or `null`; the dialog's body is a `CollectionTable` with `pick`, mounted afresh each time it opens.
- **collection:** `highlightParts` and `HighlightPart` are exported.
- **collection:** `ListPage<Row, Meta>` takes the shape of the backend's `meta` as a second type parameter, carried through `CollectionLoader`, `defineCollection`, `useCollection`, `Collection`, `httpList` and `readListPage`, so an app reads it without a cast. The default is today's type, now exported as `ListMeta`. Declare the shape with `type`, not `interface`.
- **pwa:** `AndroidInstallBanner`, `IosInstallGuide`, `InstallQrSheet` and `QrCode`, the install guides of an installable app, generic over `app-name` (texts under `core.pwa`). The QR code needs `uqr`, a new dependency used by this entry only.
- **i18n:** `slavicPluralRule` (hr, bs, sr-Latn), `slovenianPluralRule` (with the dual) and `slavicPluralRules`, to pass as `pluralRules`. Counts such as 111–114 take the "other" form; a two-form message reads `one | other`.
- **state:** `installBackgroundTasks`, `createBackgroundTasks`, `useBackgroundTasks` and `BackgroundTaskCapsule`, for work that outlives the page (provided per application, no store library); `useCountUp`, a number that counts up when its value arrives (instant under reduced motion).
- **format:** `slugify`, a URL-fragment slug that folds diacritics.
- **i18n:** `core.actions.open` in every locale.

### Changed
- **identity:** deactivating a person answers go-core's `DeactivateResult` (`{ ext? }`), as go-core v1.15.0 answers 200 instead of 204.

## 0.9.4 — 2026-10-16

### New
- **form:** `refineStorableText` (a `.superRefine` callback) and `hasUnsupportedCharacters(text)` flag text a utf8mb3 database column cannot store (emoji and other 4-byte characters) before the form is sent, the client half of go-core's `validation.CheckStorable`. The issue is `custom` with `params.code` `unsupportedCharactersCode` (`unsupported_characters`, the server's 422 code); the wording is the app's i18n.
## 0.9.3 — 2026-10-16

### Changed
- **format:** `format.money(amount, options?)` replaces `money(amount, currency?)`. `options` is `{ currency, decimals, whole, symbol }`: `decimals` sets the fraction digits (default 2), `whole` drops the fraction of an amount that has none (`39.600`, not `39.600,00`; `<Money whole>` uses the same rule), `symbol: false` gives the number alone. Migrate `format.money(x, "EUR")` to `format.money(x, { currency: "EUR" })`.
- **format:** the overridable `Formatters.money(amount, currency, locale)` receives a fourth argument, the `Intl.NumberFormatOptions` with the fraction digits when the caller set `decimals` or `whole`. An override that ignores it keeps working.

## 0.9.2 — 2026-10-16

### Fixed
- **Shortcuts and an open dialog:** while a Modal, Sheet or other dialog is open, only the shortcuts registered inside it fire; the page's own (`?`, `/`, the record pager's J/K) wait until it closes, as the help text says.

### New
- **client:** `saveBlob(blob, filename)` hands a downloaded file to the browser's downloads; `openBlob(blob)` shows it (a PDF) in a new tab and frees it after a minute. They pair with `http.download`.

## 0.9.1 — 2026-10-16

### New
- **`EditorPage` `disabledWhileClean`** (default false): an editor of a saved record keeps Save off until something changes. A create page keeps Save on, so an untouched form can be submitted to learn what is missing.

### Tests
- A 5 s default wait and a 15 s test limit (`vitest.setup.ts`), so a lazily loaded page no longer fails a test at random. Nothing in the package changes.

## 0.9.0 — 2026-10-15

File downloads and streams on the client, keyboard shortcuts that work on every layout, amounts with an application's own currency symbol, and the client half of an installable web app. go-core is unchanged (`v1.12.0`).

### Fixed
- **Shortcuts on a symbol key** (`/`, `?`) now fire on layouts where the symbol needs Shift, such as Shift+7 for `/` on a Croatian keyboard. Set `shiftKey` explicitly to require Shift. The help dialog's `?` no longer requires Shift.

### New
- **client:** `http.download(path, options)` fetches a file and resolves to `{ blob, filename, requestId }`; `filename` comes from `Content-Disposition` (RFC 6266: `filename*` wins, quotes handled, null when absent). `http.stream(path, options)` resolves to the raw `Response` for server-sent events and other streams. Both use the same base URL, credentials, `headers()` hook, `X-Request-ID`, abort and single 401 renew-and-retry as the JSON calls. `options` takes `accept` (default: any type) and, with `method: "POST"`, a `body` encoded like `post`. A non-2xx answer throws an `ApiError` built from the JSON error body, keeping `code`, `params` and `fields`. New exported types: `DownloadResult`, `RawRequestOptions`.
- **shortcuts:** `KeyboardShortcut.mod`. One registration `{ key: "k", mod: true }` means Ctrl or ⌘ alone, and is listed as "⌘ K" on Apple platforms and "Ctrl K" elsewhere.
- **format:** `createFormatting({ currencySymbol })` and `Formatting.currencySymbol`; `format.money(amount)` without an ISO currency shows the amount with two decimals through `formatters.number`, then the symbol (`1.234,50 KM`). `createApplication({ formatting: { currencySymbol } })` passes it on.
- **content:** `<Money>` (`amount`, `whole`, `decimals`, `symbol`, `emptyZero`, `signed`), formatted through the application's number formatter and currency symbol.
- **`@wssto2/vue-core/pwa`:** `captureInstallPrompt()`, `useInstallPrompt()` (`canInstall`, `installed`, `install()`), `isStandalone()`, `currentPlatform()`, and `registerServiceWorker({ url = "/sw.js", enabled = true })` with a `?build=` cache-buster. The caller passes `enabled: import.meta.env.PROD` (a worker would cache the dev server's modules). The worker itself stays the application's own file.

### Docs
- Typed-routes recipe: downloads and streams. App-setup recipe: amounts, install and offline.

## 0.8.0 — 2026-10-15

Saved views over go-core's `savedview` module, for go-core v1.12.0. The `SavedViews` seam gets its server adapter, so an application no longer writes its own.

### Requires
- **go-core `v1.12.0`**: the `savedview` module (`savedview.Install`, `GET | POST /v1/saved-views` and `DELETE /v1/saved-views/:id`, a person's views per list, 20 per list). `src/modules` is regenerated and gains `savedview/`; the other modules change only in their version header. **`vue` 3.5.19 or later**, unchanged.

### New
- **`serverSavedViews(http)`** from `/collection`: a `SavedViews` over the generated `savedview` routes. Pass it as `useCollection(def, { savedViews: serverSavedViews(usePlatform().http) })`; lists stay opt-in.
  - `list` passes the library's abort signal; `save` sends the state as a JSON string and returns the view with its state as the object it was saved as; `remove` takes the id.
  - The state is stored as the library wrote it, with its `version`. A view that carries none is not given one: `useCollection` skips it like a view of another `stateVersion`.
  - The server's refusals (400 at the cap, 404 for another person's view) reach the caller as `ApiError`.

### Docs
- The `SavedViews` doc comment names the adapter (it said go-core had no endpoint); the [list page](docs/recipes/list-page.md) recipe shows how a list opts in.

## 0.7.0 — 2026-10-15

The incident screens and the reporter of the browser's own errors, for go-core v1.11.0. ARV's own screens (list, incident, report dialog) move into the library, on the generated `incident` module types.

### Requires
- **go-core `v1.11.0`**: the `incident` module (`incident.Install`, the routes under `/v1/incidents` with `POST /v1/incidents/client-errors`, the permissions `incident:view | create | update | manage`, the people as `{ id, name, email }`). `src/modules` is regenerated and gains `incident/`. **`vue` 3.5.19 or later**, unchanged.

### New
- **`incidentsFeature({ destination?, appVersion? })`** from `/incidents`, with `incidentsRoutes` (`incidents.index` at `/incidents`, `incidents.details` at `/incidents/:incidentID`), `incidentRoutes` and the types (`Incident`, `IncidentReport`, `IncidentComment`, `IncidentPerson`, `IncidentMeta`).
  - **The list** (`CollectionPage`): last seen first, code, severity, status, source, report and occurrence counts; filters on date, status, severity and source; *Report a bug* behind `incident:create`.
  - **An incident**: what happened, the reports and comments (internal ones marked), a summary, previous / next within the list; for `incident:update` the management form (status, severity, visibility, resolution, external ticket); comments public or, for `incident:manage`, internal. The people (reporter, assignee, authors) show as name and e-mail.
  - **Report a bug**: a dialog from an account-menu row and the list, behind `incident:create`; the page, the browser and `appVersion` are filled in, and `incident:manage` also sees the advanced fields.
  - Texts in English, Croatian, Bosnian, Slovenian and Serbian (`core.incidents.*`, 81 keys each). The `client_error` source reads "Browser error".
- **`clientErrorReporter({ platform, appVersion?, onError?, origin? })`** from `/incidents`: an `onError` for `createApplication` that reports the browser's errors to `POST /v1/incidents/client-errors`. Reported: component errors, unhandled rejections and window errors that carry a real `Error` with a frame of the application's own origin, while someone is signed in. Not reported: `ApiError` of any kind, `Script error.`, extension and cross-origin errors, and effect, load and router failures. Each error (message plus top frame) goes once per page session, at most `MAX_REPORTS_PER_SESSION` (20); the message, stack, route path, browser, version and the last request ids are sent, cut to the server's bounds. It never throws, is never awaited and never reports its own failure; every report is handed on to `onError` (the console line by default).
- **`HttpClient.recentRequestIds()`** from `/client`, and `RECENT_REQUEST_IDS` (20): the `X-Request-ID`s of the last requests the client got an answer to or failed to reach, oldest first. A bug report quotes them to find the server's log.
- Three icons in the library's own set: `gitRepositoryCommitsFill`, `fileTextLine`, `chat4Fill`.

### Changed (no backward compatibility)
- **`HttpClient` has a new method, `recentRequestIds()`.** A fake that implements the interface adds it (`() => []`); `createHttpClient` and the test platform have it.

### Docs
- New recipe [incidents](docs/recipes/incidents.md); the README lists `/incidents`.

## 0.6.0 — 2026-10-15

The service account screens, for go-core v1.9.0. ARV's own screens (list, record, keys, new-key sheet, the key shown once) move into the library, on the generated `serviceaccount` module types.

### Requires
- **go-core `v1.9.0`**: `identity.WithServiceAccounts` (the routes under `/v1/iam/service-accounts`, with the access routes of an account), the wire names `tenant` / `tenant_id` and `owner` / `owner_id`. `src/modules` is regenerated and gains `serviceaccount/`. **`vue` 3.5.19 or later**, unchanged.

### New
- **`serviceAccountsFeature({ tenants?, destination? })`** from `/identity`, with `serviceAccountsRoutes` (`serviceaccounts.index` at `/iam/service-accounts`, `serviceaccounts.record` at `/iam/service-accounts/:id`) and `serviceaccountRoutes`, `ServiceAccount`, `ApiKey`, `CreatedApiKey`, `AccountTenant` and the list types. It requires `accessFeature()`.
  - **The list** in grouped rows: description, tenant (when the application has them), the person who answers, last call, live keys. Views Active / Inactive / All counted under the search, which reads name, description and the responsible person. *New service account* opens the new account on its *Access* tab.
  - **An account's record** in tabs (`?tab=general | access | keys`): its data, its roles (`PersonAccess` with `{ kind: "service", id }`) and its keys; *Edit account* and *Deactivate account* (which asks first and cannot be undone) behind `iam.serviceaccount:manage`.
  - **API keys**: each key with the start of it, who made it, last use and expiry; *New API key* (`:manage`; name and an optional expiry, the end of the chosen day), *Revoke* (`:revoke`, asks first). The secret is shown **once**, in a sheet with *Copy* (the clipboard, or the old selection copy on a page without one) that only *I have saved the key* closes, and is dropped when it does.
  - **Tenants** (`tenants: { labelKey, options }`): the application's word for a tenant and the ones to offer. Whoever holds `:manage` outside every tenant may also make an account of the whole organization; anyone who holds it at one tenant has to choose one. Without `tenants` none is shown or asked.
  - Texts in English, Croatian, Bosnian, Slovenian and Serbian (`core.serviceaccounts.*`).
- **`accessPermissions.manageServiceBindings`** (`iam.serviceaccount:manage`).

### Changed (no backward compatibility)
- **`accessFeature({ subjects })` is removed**, with `createAccessApi(http, subjects)`'s second argument, `AccessSubjects` and `SubjectRoutes`. A subject is a `user` or a `service` (go-core's `SubjectKind`), and go-core serves both: a `service` subject goes to `/v1/iam/service-accounts/:id/{access,scopes,bindings,bindings/:binding_id}` and `bindable-roles` with no configuration. An application that passed `subjects: { service: … }` deletes it.
- **`PersonAccess` offers *Add role* and removal by the subject's kind**: `iam.serviceaccount:manage` for a service account, `iam.user:manage` for a person (before, a service account's roles needed `iam.user:manage`).

### Docs
- New recipe [service accounts](docs/recipes/service-accounts.md); the access recipe's "Other kinds of subject" becomes "A service account's roles".

## 0.5.4 — 2026-10-14

A route says what its envelope's `meta` is, so a paged list reads its numbers with no cast. Needed by go-core v1.8.7's route tables.

### New
- **`route<In, Out, Meta = unknown>`** (and `ApiRoute<In, Out, Meta>`, `RouteResult<Out, Meta>`): a route can declare the type of go-core's top-level `meta`, and `client.request` resolves to `ApiResult<Out, Meta>`. A route without a meta type is unchanged (`meta: unknown`).
- **`PageMeta`** from `/client`: what go-core's `route.Page[T]` (`web.PageMeta`) writes: `total`, `page`, `per_page`, `last_page`, `from`, `to`, optional `views`, and any other key as `unknown`.
- **`readListPage`** accepts an `ApiResult<Row[], PageMeta>` with no cast.

## 0.5.3 — 2026-10-13

The access rows on a phone.

### Fixed
- **A role on a person and an effective permission read on a phone.** `BindingRow` and the rows of `EffectiveAccess` kept the place and the action in a right-hand column, which left the name one word per line. On compact widths they now stack: the name (and its icon) on the full width, the constraint line, the place (or where the permission comes from and its reach), then the action (*Remove*, *Why*) on its own line. Wide layouts are unchanged.

### New
- **`FormRow` `stackOnCompact`** (`setting` layout): the same stacking for an application's own settings-style rows.

## 0.5.2 — 2026-10-13

Access for service accounts, a working "turn on all", worded constraints, and this browser's push state for an app's own screens. Found by ARV's moves to the library's access and notifications.

### Changed (no backward compatibility)
- **Access takes the subject's kind.** `accessFeature({ subjects: { service: { base, bindable } } })` says where an application serves the routes of a kind other than `user` (`${base}/:id/{access,scopes,bindings,bindings/:binding_id}`, in go-core's wire). `PersonAccess` and *Add role* read and write there; a kind with no entry is refused with an error that names it, never sent to the user routes. `createAccessApi(http, subjects)` takes the entries, and its `bindable(subject, level, scopeId)` now takes the subject first.

### New
- **`usePushState()`** from `/notifications`: `ready`, `available`, `permission`, `subscribed`, `busy`, `enable()`, `disable()`, built on the settings page's own state. `subscribed` is true as soon as `ready` for a browser that already has push on. Type `PushState`.

### Fixed
- **Turn on all** granted only part of a module: it read "all on" inside its loop, and once the closures had granted everything the rest were revoked again.
- **Constraints are worded.** A role's constraints on a person's roles (`BindingRow`) use the `roleConstraints` option labels ("Used only"); an attribute or value with no label stays `attribute: value`.

### Docs
- The access recipe gains subjects and constraint labels; the notifications recipe gains `usePushState` and loses the stale "devices and push permission are not in these screens".

## 0.5.1 — 2026-10-13

One renewal, sessions that do not renew, and the language before the first page. Found by ARV's move to the library's sign-in.

### Changed (no backward compatibility)
- **`session.renew()`: one renewal for everyone.** The timer, the client's 401 path and an app's own fetch wrapper all call it. Concurrent callers share one in-flight renewal, so go-core's rotating refresh token is presented once (before, a timer and a 401 firing together signed the person out). It resolves `true` when the session goes on and `false` when it ended: a refused or throwing renewal expires the session, `onSessionExpired` runs once.
- **`createPlatform({ renewable })`**: `() => boolean`, asked each time; false for a session that cannot renew (an embed bearer token with no refresh token). Then `session.renew()` ends the session at once (a 401 does not call `renewSession`) and `keepSessionAlive` stays idle. `session.renewable` reads it. Without `renewSession` a session is not renewable. `identityPlatform({ renewable })` passes it through.
- **`keepSessionAlive()` takes no `renew` option** and calls `platform.session.renew()`. `renewIdentityTokens` is removed: `identityPlatform()`'s `renewSession` does the refresh. The old "without a renew call it only reads the session again" is gone: a session that renews with a read gives `renewSession` that read (`async (session) => (await session.refresh()).status === "authenticated"`).
- **The session user's language is applied before the first page.** When the session loads with a user whose `locale` is one the application offers and differs from the active one, `mount()` switches to it (loading its texts) before the first navigation. `LocaleSync` stays for later changes. Mapping the server's code to a locale code is the user parser's job.

## 0.5.0 — 2026-10-13

The screens for go-core v1.8.0. Web push comes into the library (owner 2026-10-12: push belongs in go-core and vue-core). My profile and the notification settings move to the current grouped-rows look. Apps get their own sections on both pages and their own role settings.

### Requires
- **go-core `v1.8.0`**: the push and device routes, the push settings channel, `authz.invalid` problems as objects, and compare of any two roles. `src/modules` is regenerated. **`vue` 3.5.19 or later**, unchanged.

### New
- **Web push.** It is on by default; `notificationsFeature({ push: false })` turns it off.
  - **This device:** turn push on or off on this browser. One state shows at a time: unsupported, iPhone or iPad in a Safari tab (the home-screen steps), blocked, off, or on. The permission is asked only from the button.
  - **Your devices:** a list with "This device", "Disabled", last use and last push. Rename, Send test and Remove are in the row's ⋯ menu; Remove asks first.
  - **Per category:** each category is a group with an E-mail row and a Push row. A setting the organisation enforces is locked and says so.
  - **Session sync:** once per session, an existing subscription is registered again. That refreshes the device's last use, re-enables a disabled device, and moves a shared computer's endpoint to whoever is signed in. A subscription made with an old key is replaced. Signing out removes the subscription at the account and in the browser.
- **`@wssto2/vue-core/push-worker`.** The app's own service worker calls `installPushHandlers({ icon?, badge?, fallbackTitle? })` once.
  - It shows each push from go-core's payload (`notification_id, category, title, body, link, tag, unread_count`) and sets the app badge.
  - A tap focuses a window of the app and navigates it to the link. A link to another origin opens "/".
  - Also exported: `readPayload`, `sameOriginLink`, and the types `PushPayload`, `PushHandlersOptions`, `PushWorkerScope`.
- **`usersFeature({ profileSections })`.** App-owned sections on My profile: `{ id, component, after?|before?, visible?(profile) }`. The component renders its own `FormGroup`s, gets `profile`, and may emit `updated`. `ActionRow` is exported from `/identity`, and the types are `ProfileSection` and `ProfilePanel`.
- **`notificationsFeature({ settingsSections })`.** App-owned sections on the notification settings page: `{ id, titleKey, descriptionKey?, component, order?, visible?(preferences) }`. The page draws the title, and the component renders `FormGroup`s and gets `preferences`. Built-in positions: channels 0, quiet hours 10, this device 20, devices 30.
- **`accessFeature({ roleConstraints })`.** An app's choice stored in a role's `attrs`: `[{ attribute, labelKey, options: [{ value, labelKey }], anyLabelKey? }]`.
  - The attribute is one lowercase word, as go-core requires.
  - It is a select row in the role editor and a read row on a predefined role. "All" leaves the key out.
  - Types: `RoleConstraint`, `RoleConstraintOption`.
- **`accessFeature({ problems })`.** The app's texts for its own `authz.invalid` problem codes. A refused role names every problem, one sentence each, with `{permission}` as the permission's label and `{detail}`.
  - The library has texts for its own 12 codes, plus a fallback sentence.
  - Exported: `useDescribeRefusal`, `roleProblems`, type `RoleProblem`.
- **"Return to my account" in the account menu** while signed in as someone else, next to the banner. Both use `useReturnToOwnAccount()`.

### Changes to existing behaviour
- **My profile is grouped rows** in one readable column, with no page Save.
  - **Details:** read rows. Edit opens a sheet with one Save; the username is read-only and keeps its note.
  - **E-mail:** the current address, then "Change e-mail address". A pending change shows the new address and how long the code is valid, with "Enter code" and "Cancel the change".
  - **Password:** a row that opens a dialog. Every other device is signed out.
  - **Sessions:** grouped rows. "Sign out" is the trailing action from `md` up and sits under the facts on a phone, with no separator ever starting or ending a line.
  - **Sign-in history:** grouped rows labelled by device ("Chrome · Linux"), with the raw User-Agent as a tooltip. The users record page's sign-in table uses the same label.
- **Notification settings are grouped sections** in one readable column, with no cards.
  - Quiet hours save as they change: the switch at once, a time when it is committed and valid. A failure restores the last saved values and says so under the group.
- **Compare any two roles.** Compare offers every role the actor may view, and every role page has it, predefined and computed ones included. Replace is still for predefined roles only.
- **A person outside the admin's reach** (404) shows the not-found state, not an error.
- **Refusals:**
  - A refused login-as names the reason, or "You cannot sign in as {name}." when the server gives none.
  - A language the server refuses (`identity.locale.unsupported`) says so, and the app goes back to the language the server kept.
  - Resend with no code pending shows its sentence.
- **`FormGroup`'s header action** (Edit) sits on the title's baseline.
- **Pinned and unchanged:**
  - the code entry sends once on the sixth digit, typed or pasted;
  - the code's expiry time uses the app's time format.

### Removed
- `DetailsPanel`, `EmailPanel`, `PasswordPanel`, `SessionsPanel`, `SignInsPanel` and `PanelActions` (My profile).
- `EmailPanel` of the notification settings, now `ChannelsSection`. The panels are now `QuietHoursSection`, `ThisDeviceSection` and `DevicesSection`.
- Message keys `core.profile.details.submit`, `quiet.saved`, `quiet.submit`, `push.on_description`, `push.off_description` and `email.note`.

### For ARV (H4, H6, H8)
- **`usersFeature`:** `profileSections` for mobile phone, dealer and location, roles and preferences. ARV's profile panels and `VerifyCodePanel` go.
- **`accessFeature`:**
  - `roleConstraints` with `vehiclekind` (all, new only, used only);
  - `problems` with `vehicle_kind_conflict`. ARV's `errors.authz.invalid` override stays as the fallback.
- **`notificationsFeature`:** `settingsSections` with the dealer policies.
  - These go: `ThisDevicePanel`, `PushPrompt`, `DevicesPanel`, `ChannelPreferencesPanel`, `QuietHoursPanel`, `usePushSubscription`, `utils/push.ts`, `pushApi` and `onBeforeLogout("notification.push")`.
- **`static/app/sw.js`:**
  - It keeps its caching and calls `installPushHandlers({ icon: "/static/app/icon-192.png", fallbackTitle: "ARV" })`.
  - Its own Web Push block and `pushsubscriptionchange` handler go, as does the SPA's `notification-open` listener.

### Not yet
- Tapping a notification reloads the app (`client.navigate`). Routing it inside the app, and marking it read, are a follow-up.

## 0.4.28 — 2026-10-12

From the owner's review of ARV W2's screenshots of 0.4.27: the changed-by cell and the row menu are quieter. Two items, one commit each; no new API.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Changes to existing behaviour
- **`Timestamp` with an `author` stacks.** The smallest `Avatar` is centred on two lines, the name on the first (a long one truncates) and the date on the second in muted text (never truncated, never wrapped). The cell is as wide as the wider of the name and the date, no wider, so a list column stays narrow instead of growing and cutting the row's own text. There is no `layout` option: one way. Without an author it is unchanged (date with the calendar icon); "No data" is unchanged. ARV: the "Uneseno/Uređeno" columns; nothing to change in the call sites.
- **`MenuButton` is plain at rest.** No fill and a `content-muted` icon, like an iOS row's "⋯"; the fill (and `content-strong` icon) shows on hover, `focus-visible` and while its menu is open (`data-pressed`, the stronger fill). The 44px touch target on compact stays an invisible hit area (`hit-target`), so a row of 36px content does not grow. `aria-expanded` and `data-pressed` are as before. ARV: `FollowUpRow`.
- **Pinned by tests that were updated:** `content.test.ts` "Timestamp with an author" (the inline layout: `shrink-0` date, three siblings in a row) now pins the grid, the two-row avatar and `whitespace-nowrap`; `Menu.test.ts` "MenuButton" gains the rest-state and hit-area test (the pressed-state test is unchanged).

## 0.4.27 — 2026-10-12

The gaps ARV lane W found when it moved its twin components onto the library. Four items (plus `Avatar` `src`, which `Timestamp` author needs); no existing default changes.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- **Page chrome spec hooks.** The toolbar root is `data-page-toolbar`, the breadcrumb `nav` `data-page-path` and the actions group `data-page-actions`, beside the existing `data-page-shell`, `-back`, `-action="<id>"`, `-overflow`, `-path-item` and `-status`. The phone nav bar now carries `data-page-back` and `data-page-overflow` on its back and "More" buttons. All are documented as stable spec hooks (testing recipe); each appears once per page. ARV: the 39 specs that select `[data-test="page-toolbar"]`, `page-back`, `page-action-overflow`, `page-shell`, `page-status`, `page-path` and `page-actions` move to `[data-page-*]` when the catalogue screens adopt the library shell.
- **`Timestamp` `author`** (`@wssto2/vue-core/content`): `{ name: string; avatarUrl?: string | null } | null`. With an author the calendar icon gives way to the smallest `Avatar` and the name (truncated), then the date in muted text, which never shrinks; `precision` still applies, no author is the date alone, and an empty value still reads "No data". `avatarUrl` is the photo's full URL, **built by the app** (no auth or fetching in the library); ARV joins its legacy URL and the photo path. ARV: the 22 non-deferred `Timestamp` users (`:date` becomes `:value`, `with-time` becomes `precision`).
- **`Avatar` `src`** (`@wssto2/vue-core/content`): `src?: string | null`, a full URL. Draws the photo (round, `object-cover`, `alt` = the name, not draggable); the initials show when `src` is empty, while it loads and if it fails to load (never a broken-image icon), and a changed `src` retries.
- **`asyncState({ loading, error, value })`** (`@wssto2/vue-core/state`): the `AsyncState` of a region driven by plain flags, for `AsyncSection`'s one `state` prop (no second props surface). `value` is `undefined` until there is an answer (`null` is an answer, shown as empty); loading over a value is `refreshing`, an error over a value is `stale`, loading wins over an error, an empty error is none, and nothing yet is `loading`. ARV: the offer and contract document sections.
- **`MenuButton`** (`@wssto2/vue-core/overlay`): the round "⋯" button for a `Menu`'s `#trigger` slot. `<MenuButton v-bind="trigger" label="…" />` (props `label` required, `icon` default `moreLine`, plus the slot scope `presented`, `toggle`, `attrs`). It carries the trigger attrs and shows a pressed look (`data-pressed`) while the menu is open. ARV: `FollowUpRow`.

### Changes to existing behaviour
- None. **Pinned by tests that were updated:** none.

## 0.4.26 — 2026-10-12

A typed platform declared once, and the signed-in user changed in place. From ARV cutover g (the step f map, wave 2 step 0). Three items, one commit each.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- **`PlatformRegistry`** (`@wssto2/vue-core/platform`): the app says once what its session user and bootstrap config are, as it does for permissions: `declare module "@wssto2/vue-core/platform" { interface PlatformRegistry { user: ArvUser; config: ArvConfig } }`. Bare `Platform` (what `usePlatform()`, `createApplication({ platform })`, `createTestPlatform()` and `createTestSession()` use) is then `Platform<ArvUser, ArvConfig>`; a key left out falls back to `SessionUser` / `BootstrapConfig` (`RegisteredUser` and `RegisteredConfig` are exported). `createPlatform<U, C>` stays generic. **Moving from explicit generics:** declare the registry once, then drop the casts at every `usePlatform()` read and `Platform<User, Config>` annotations (they still compile: the same type). Checked by `typing.test-d.ts` (not augmented) and `test-data/registry` (augmented; `npm run typecheck:registry`, part of `check`).
- **`useSessionUser()`**: the signed-in user as a readonly computed ref, typed from the registry, `null` unless authenticated (a held, expired session is not a signed-in user). The impersonator stays on `session.state`. No `useSession()` reader: `usePlatform().session` is enough. ARV: the 39 files reading `useAuthStore().user` can read it.
- **`session.update(patch)`**: `patch` is `Partial<Pick<SessionSnapshot, "user" | "access" | "navigation">>` (`SessionPatch`). It replaces those parts of a signed-in session and keeps the status, `expiresAt`, impersonator and the rest. It is not a change of who is signed in: nothing in flight is cancelled and no late answer is dropped (a `refresh()` already asked still lands with the server's version). Reactive readers (`useSessionUser`, the access client, the application's locale-from-user) see the new value. A no-op unless authenticated; a `user.id` other than the signed-in one **throws** (a programming error: a different person is `session.establish`). ARV: `useAuthStore.write()` becomes `session.update(...)`, so a language or profile save no longer re-establishes the session.

### Changes to existing behaviour
- **Bare `Platform` follows the registry.** Without an augmentation nothing changes. With one, a platform built with another user type no longer fits bare `Platform`. `createTestPlatform({ config })` must then give the registered config's own fields (the test has no other source for them). ARV: `frontend/tests/app/features.test.ts` and `frontend/tests/support/arvApp.ts` (`createTestPlatform`) once the registry declares `config`.
- **Pinned by tests that were updated:** none.

## 0.4.25 — 2026-10-12

The photo viewer's actions on a phone. From ARV cutover g (wave 1, the vehicle gallery). Two items, one commit each.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- **`PhotoViewerAction`** (`@wssto2/vue-core/overlay`): the content of `PhotoViewer`'s `#actions` slot. `label`, `tone?: "critical"` (the destructive one, in the danger colour), `disabled?` (stays focusable, `aria-disabled`, emits nothing); emits `select`. A 44 px text button made for the viewer's dark surface, contrast-tested. ARV: `VehiclePhotoGallery.vue` replaces its hand-styled `<button>`s ("Postavi kao naslovnu", "Obriši") and their `text-xs` with two `PhotoViewerAction`s, `data-test` kept.

### Changes to existing behaviour
- **On a phone the `#actions` move to a bottom toolbar.** Where `useCompactPresentation()` is true the slot renders once, in a centred toolbar (`data-test="photo-toolbar"`, safe-area aware) between the photo and the thumbnail strip; the header keeps the counter, rotate, download and close. On a wide screen nothing changes (the actions stay in the header). No `#actions`, no toolbar. ARV: the vehicle gallery's viewer (390 px: the counter is no longer cut to "2." and the actions no longer shrink).
- **The counter is never cut.** In the header only the title truncates; the counter stays whole.
- **Pinned by tests that were updated:** none.

## 0.4.24 — 2026-10-11

A refusal in the server's words, a dialog that only shows, a new record with a start. From ARV cutover e8a (both lanes). Three items, one commit each.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- **`CommandDialog` `editable` (default `true`).** `:editable="false"` is the same dialog for someone who may only look: the fields read as `FormGroup :editable="false"` shows them (the dialog provides the form's read mode, so every `FormGroup` and field inside inherits it), there is no primary action and no `#actions`, the dismiss button says "Close" (Zatvori) instead of "Cancel", and closing never asks about a discard. One component, one body. ARV: lane B `OrderModal.vue` / `RepairCostModal.vue` drop the second `Modal` and `OrderFormBody.vue` / `RepairCostFormBody.vue` copy; lane A `LocaleModal.vue` (Jezik aplikacije) uses `:editable="false"` instead of `confirm-disabled`.
- **`useRecordDialog().create(initial?: Partial<Values>)`.** The values are laid over the defaults and become the baseline, as `edit(row)` does with `toValues(row)`: the untouched dialog is not dirty and closes without asking. ARV: lane B Narudžba `create({ category })` instead of setting it after `create()`.

### Changes to existing behaviour
- **A refused submit says the reason.** The default sentence of `form.failure.message` (every `useForm`, `useCommand`, `useRecordDialog`, `EditorPage`, step form) is no longer one generic sentence per kind. For a request failure (an `ApiError`) it is, in order:
  - **the error has a reason code** (any kind): the client's text for the code (`errors.<code>`, `core.errors.<code>` with the error's params), then the server's already translated sentence; with neither, the per-kind sentence below;
  - **`invalid`, the refusal names no field** (a business rule in a 422): the server's sentence, else the per-kind one; **`invalid` that names fields**: "Check the marked fields and try again." (as before); a validator refusal: the same (as before);
  - **`failed` with a 4xx other than 401/403/409/422** (404, 429, 400…): the library's "not found" / "too many requests", else the server's sentence;
  - **`forbidden`, `conflict`, `unauthorized`, `offline` without a reason code**, **a server fault (5xx, unreadable) and anything thrown that is not an `ApiError`**: the library's per-kind sentence, as before ("You do not have permission…", "The record changed while you were editing it.", "The changes could not be saved. Try again."…);
  - **`refresh`**: "Your changes were saved, but the updated record could not be loaded…", as before.
  The app's `describeError` (`createApplication({ describeError })`) is asked first, for any error (its older HTTP client's included), and wins when it has a sentence; `failureMessage` still overrides all of it, returning `undefined` for the default. ARV: `features/vehicles/composables/useFailureSentence.ts` and its nine callers can go: its `refresh` / `invalid`-with-fields / `invalid`-without-fields cases are the default now, and for `forbidden`, `conflict`, `offline` it said `describeError`'s sentence ("You are not authorized to perform this action.", "The record changed or already exists…") where the default says the form wording; a caller that must keep `describeError`'s words for those keeps an override. Lane A needs no workaround, and its refusal pins can be exact again.
- **Pinned by tests that were updated:** none; no test pinned an old default (existing tests that read "changed while you were editing" and "could not be saved" still hold).

## 0.4.23 — 2026-10-11

Test and tooling only; no change to the library's code or behaviour. Two items, one commit each.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Fixed
- **The notifications gear test no longer fails on a loaded machine.** `notificationsFeature > has a gear in the inbox…` waited for the lazy settings page inside `waitFor`'s 1s default, and the first import of `SettingsPage.vue` is a cold transform (about 800ms idle, several seconds under load), so it ended on `home`. The page is now imported in a `beforeAll`. It was never tied to the clock: it passes at 00:30, 06:00, 12:00 and 23:50 UTC under `TZ=UTC` and `TZ=Europe/Zagreb`.
- **`npm run lint` ignores `.claude/`.** An agent worktree inside the checkout was linted as part of the project and failed `npm run check` (and so `prepublishOnly`).

### Changes to existing behaviour
- None.

## 0.4.22 — 2026-10-11

An empty month/year says so, and a question is the only thing on the form. From the ARV cleanup run on 0.4.21. Three items, one commit each. `CHANGELOG.md` now ships in the package.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- **`placeholder` on `MonthYearField`**, shown while both month and year are empty, in the muted placeholder style at every width. By default it is the library's "Choose…" (`core.form.select.choose`, the wording `DateField` and `SelectField` use: en "Choose…", hr "Odaberite…", bs and sr-Latn "Izaberite…", sl "Izberite…"). Read mode is unchanged. ARV: `components/vehicle-entry/EntryVinStep.vue` (Prva registracija, step 1), `features/vehicles/components/VehicleEntrySection.vue` and `VehicleBasicSection.vue` now show "Odaberite…" in an empty field; none passes a placeholder, none needs to.
- **`icon?: IconName` on `CommandQuestion`**, passed to the question's `AlertDialog` (its default still follows the tone). ARV: `features/vehicles/components/phase/DeliverSheet.vue` gives Isporuka's question `icon: "archive2Fill"` when it moves to 0.4.22.

### Fixed
- **A question no longer sits over a stale failure.** `form.validate()` clears `form.failure` when the inputs check out, as it already cleared the errors. A command with `ask` that was refused once ("Check the marked fields and try again."), then fixed and pressed again, showed the question over the old banner. A command without `ask` already cleared it (its call does); a test pins both. Chosen in `useForm`, not `useCommand.run()`: `run()` only sees a read-only `failure`, and every caller of `validate()` gets the right behaviour (a successful check means the earlier refusal no longer holds). ARV: the only `ask` is Isporuka; ARV's own `form.validate()` calls are its form core's, not this one.

### Changes to existing behaviour
- **An empty `MonthYearField` shows "Choose…"** where it showed an empty pill.
- **`useForm().validate()` clears the failure on success.**
- **Pinned by tests that were updated:** none; no test pinned an old default.

## 0.4.21 — 2026-10-10

A step opens at its top, and a command can ask before it runs. From ARV wave 3 (vehicle entry at 390, Isporuka). Two items, one commit each.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- **`ask` on `useCommand`**: `ask: (input) => ({ title, message?, confirmLabel?, tone? }) | null`. After the inputs check out and before anything is sent, `CommandDialog` puts the question in an `AlertDialog` over the filled form. Yes calls with the usual idempotency key; Cancel returns to the form untouched and sends nothing; a refusal after Yes (422, conflict) lands on the form like any other. `null` asks nothing this time. The question may depend on the input and on what the caller holds. An invalid form is not asked about: its errors go on the fields as before. New on the command: `question` (a ref, set instead of calling) and `answer(yes)`; `confirm()` skips the question (it is the answer). The type of `CommandDialog`'s `command` takes `question` and `answer` as optional, so a hand-made adapter still type-checks. ARV: `features/vehicles/components/phase/DeliverSheet.vue` (the `ask()` wrapper, the `sheet` adapter, `runDeliver` and its own `AlertDialog`) becomes `ask: () => ({ title, message: payments.confirmBody(...), confirmLabel, tone: "neutral" })` on `deliver` and `:command="deliver"`. It is the only form-then-question flow in ARV; the other `AlertDialog`s ask without inputs.

### Fixed
- **`StepForm` opens a step at its top.** It focused the step body on every step change without `preventScroll`, so a sheet on a phone scrolled the body into view and the progress went out of view (vehicle entry › Podaci o vozilu at 390). Focus now goes to the step with `preventScroll`, and when the form's top is scrolled out above its container (a sheet's body, else the page) it is brought back to the top; a page that shows its top does not jump. Next and Back alike. A refused Next still scrolls to and focuses the first field in error. ARV: none; the vehicle entry step at 390 is re-shot after adopting.

### Changes to existing behaviour
- **`StepForm` scrolls on a step change** when the form's top is out of view (see above), and focuses the step without scrolling.
- **Pinned by tests that were updated:** none; no test pinned an old default.

## 0.4.20 — 2026-10-10

The notes from ARV's wave 2: what each ARV screen had to build by hand around the fields. Six items, one commit each.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- **`blur` and `focus` events** (the `FocusEvent`) on `TextField`, `NumberField`, `MoneyField`, `TextareaField`, `ComboField`, `DateField`, `DateTimeField` and `TimeField`: `<TextField @blur="check" />`. A typed date or time is committed first and a combo has put its chosen label back, so the listener reads what the field now holds. (`DateTimeField` emits for its date text; its clock input is part of the same control and does not.) `SelectField`, `MultiSelectField` and the other fields have none. ARV: `VehicleBasicSection.vue` (`vinEvents`), `VehicleEntrySection.vue` (`entryVinEvents`) and `arvvehicledefinition/components/VersionForm.vue` (`codeBlur`) bind `onFocusout` through `v-bind`; each becomes `@blur`.
- **`blank-zero` on `NumberField` and `MoneyField`** (default off): a value of 0 reads as an empty field, editing and reading; the value stays 0 and what is emitted is unchanged. A 0 the user types stays visible while the field has focus and reads blank once it is left. ARV: the `blank()` / `asBlank()` helpers of `arvvehicledefinition/components/PriceRuleTab.vue` (costs and the calculator's four samples) and the offers of `used_vehicles/evaluations/views/Offers.vue` become `blank-zero` and are deleted.
- **`#value` slot on `SelectField` and `ComboField`**: the chosen option's own content, `{ option }` typed like `#option`'s (with the `meta` the options carry; type `ValueSlotScope` exported from `@wssto2/vue-core/form`). A select replaces the chosen text with it, in the control (desktop and phone) and in read mode; a combo shows it before the text it keeps editable, and in read mode instead of the text. Only while an option is chosen; the placeholder is not the slot's. Default rendering unchanged. ARV: `VehicleBasicSection.vue` passes `VehicleColorSwatch` in `#option` only; the chosen colour gets the same in `#value`.
- **`data-group` on `FormGroup`** (the group's name, on the section only; its Edit button is inside it): a spec finds a group's Edit with `[data-group=contact] [data-test=group-edit]`. ARV: `groupMark()` in `features/vehicles/utils.ts` and its `v-bind="groupMark('…')"` on the `FormGroup`s of `VehicleBasicSection.vue`, `VehicleCharacteristicsSection.vue`, `VehicleEntrySection.vue`, `VehicleRsPanel.vue`, `VehicleSiPanel.vue` and `VehicleStatusSection.vue` are deleted.
- **Tests for colour contrast and touch size** (`src/tokens.test.ts`): the `--app-*` colour pairs (text, muted, destructive and brand on the four surfaces, on-tint, inverse, status tones on their surfaces, the nine category tones, control borders) meet WCAG AA in light and dark, computed from `theme.css` with no browser; the hit area and row are 44 px on touch and narrow screens, and Button (all sizes), SwitchField, PopupButton and DateButton carry `hit-target`.

### Fixed
- **Clearing a `NumberField` or `MoneyField` always emits `null`.** Two causes. On focus the formatted text (`120.00`) became the typed text (`120`) only on Vue's next render; Playwright's `fill("")` selects, focuses, and presses Delete, and the render collapsed the selection, so Delete cleared nothing and no update was sent (select-all + Backspace by hand worked). The text is now swapped in the focus handler, and the `select` event that follows a swap with the caret collapsed selects the text again (until the first key or pointer press). And `defineModel` drops an update equal to the value the parent passed, so a parent that shows a 0 as empty (`null`) never heard the clear; `NumberField` emits every change itself. A paste of nothing, a cut and Backspace were already emitting and are tested.

### Changes to existing behaviour
- **`NumberField` emits `update:modelValue` on every change of its text, including one equal to the value it was given** (it used `defineModel`, which dropped those). A parent that counts updates sees more of them; no ARV call site does (every `NumberField` / `MoneyField` is `v-model` or `form.bind`). `MoneyField` passes them on the same way.
- **Declaring `focus` and `blur` means a listener bound with `v-bind` or `@blur` on these fields is now the component's event**; before, `blur` (which does not bubble) never reached it. ARV's `onFocusout` listeners are unaffected until moved to `@blur`.
- **Pinned by tests that were updated:** none; no test pinned an old default.

## 0.4.19 — 2026-10-10

Pickers with rich rows in narrow columns, a date-time that stays inside its row on a phone, and a flag before a translation. Found moving ARV's vehicle and customer pickers onto the `#option` slot.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- **`row-layout?: "setting" | "stacked"` on `ComboField` and `SelectField`**, typed as on `SegmentedField`: `stacked` puts the control under its label at the row's full width (a picker in a ~230 px column), `setting` at the end of the row; without it the row is a label column and the control, as before. `MultiSelectField` is always stacked and has no option.
- **`#prefix` slot on `TextField`**: an icon or image before the value, inside the control while editing and in front of the value while reading (not before "not entered"); `Field` has the same `prefix` slot for a control of your own. For a country's flag before its translation (ARV katalog › Verzija). The text `prefix` prop is unchanged. A decorative image takes `alt=""`; one that carries meaning brings its own `alt`.
- **`OptionSlotScope` and `OptionWithMeta` are exported from `@wssto2/vue-core/form`**, the types an `#option` slot receives.

### Fixed
- **`DateTimeField` on a phone no longer runs past its row**: the capsule kept "12.10.2026. 10:00" on one line inside a button narrower than its text (about 33 px past the card at 390 with a long label). The date and the time are now two unbreakable words and the capsule wraps between them, right-aligned.

### Changes to existing behaviour
- **The list under a `ComboField` (and a `TextField` with `suggestions`) is at least 20rem wide** and never wider than the screen: the field's width when that is more, aligned to the field's start. On a phone (viewport under 640 px) it spans the screen minus an 8 px gutter, so `#option` rows keep their photo and badge; it stays a list under the input (a sheet would hide the text being typed). Before it was exactly as wide as the field. ARV call sites it touches (no code change; lists only get wider where the field was under 20rem): the 11 files with a `ComboField` (`lead/views/Vehicle.vue`, `offer/components/OfferVehicleSection.vue` and `OfferCustomerSection.vue`, `contract/components/ContractTradeInGroup.vue`, `lead/components/LeadModalImproved.vue`, `customer/components/CustomerCreateModal.vue`, `transportlist/components/DraftForm.vue`, `evaluations/components/EvaluationCustomerField.vue`, `vehicles/components/phase/DeliverSheet.vue` and `RecordSaleSheet.vue`, `used/takeover/views/PurchaseContract.vue`) and the `TextField :suggestions` of `lead/views/Customer.vue` and `customer/views/General.vue`.
- **The `SelectField` and `MultiSelectField` popover is at least 20rem wide** (was 18rem; every ARV select, no code change). Phones keep the sheet.
- **A stacked `ComboField` aligns its text left on a phone** (a field in a label column still aligns it right).
- **`DateButton` text is right-aligned** (visible only when it wraps). ARV's `DateTimeField` call sites (`lead/views/General.vue`, `offer/components/OfferDetailsSection.vue` and the others) need no change.

## 0.4.18 — 2026-10-10

One record in a dialog, and selects whose options load that say they can come back empty. Found moving ARV's admin dialogs and vehicle forms.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- **`useRecordDialog({ defaults, validator, toValues?, create, update?, done? })`** (`@wssto2/vue-core/form`): the dialog that adds and edits one small record, on `useCommand` and `CommandDialog`. Returns `{ command, form, editing, create(), edit(row) }`. `create()` presents the defaults; `edit(row)` presents `toValues(row)` over them; `editing` is the row or `null` (the title, a field only a new record has, "Save and add another" via `#actions`, a delete button of an edit); a save calls `create(input, { idempotencyKey })` or `update(row, input, { idempotencyKey })` by it; `done(result, { editing })` is told which row was saved (`null` for a new one). The recipe "One record in a dialog" is rewritten on it (the wiring drops from about 30 lines to about 14).

- **An `#option` slot on `SelectField`, `MultiSelectField` and `ComboField`**, `{ option, active, selected }`: it replaces what a row says (an icon, a photo, a badge, a VIN); the row, its check, keys and roles stay, and without the slot nothing changes. `TextField` suggestions are unchanged.
- **`SelectOption<Value, Meta = undefined>` with `meta?: Meta`**: the row's own data, typed through `useOptions`, the three fields and the slot, so `#option="{ option }"` reads `option.meta.vin` without a cast. `Meta` is a new last type parameter of `SelectOption`, `AsyncOptions`, `OptionsSource` and `useOptions`; options without `meta` are `SelectOption<Value>` as before. Give every option a `meta` when the slot reads it (the slot's type says it is there). Recent choices of a `ComboField` keep their `meta` in the recents store.

### Fixed
- **A `DateField`, `DateTimeField` or `TimeField` in a narrow grouped row no longer runs past the card** (a date-time control in a half-width column overflowed by about 116 px): the popover's inline trigger wrappers now shrink (`max-w-full min-w-0`). `MonthYearField` shares the popover and fits too.
- **The `FileField` dropzone reads "Izaberi datoteku ili prevucite datoteku ovdje"**, in every locale: the space between the two messages was lost by the template (it read "datotekuili prevucite").

### Changes to existing behaviour
- **`SelectField` with options from `useOptions` emits `Value | null`**, whatever `clearable` says (it clears a value the new options lack). Before it was typed `Value` unless `clearable`. A draft field bound to such a select must now be able to hold `null` (`make: null as string | null`); a field typed without `null` no longer compiles. A list of options and `clearable` keep the 0.4.15 rule. `SelectField` gained a third type parameter (`Source`, inferred from `options`). `ComboField` (always `Value | null`) and `MultiSelectField` (a list) already told the truth. No ARV call site passes `useOptions` today.

## 0.4.17 — 2026-10-10

Bosnian numbers and dates in every browser, and a command dialog whose primary action can wait. Found in ARV's Bosnian market on screens already moved to the library.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Changes to existing behaviour
- **`bs` is formatted with `sr-Latn-BA` data.** Chromium (Chrome, Edge, Playwright) ships no Bosnian `Intl` data: it formatted `bs` as English (`400,000.50`, `BAM 1,234.50`, `2026 M10 10, Sat`, "Germany") while still reporting `bs`. Every `Intl` call in the library now goes through one internal function that gives `Intl` `sr-Latn-BA` for `bs` (`400.000,50`, `1.234,50 KM`, `oktobar 2026.`, "Njemačka") and every other locale unchanged: the default formatters (`date`, `dateTime`, `time`, `number`, `money`, `relative`), the calendar and date sheet (month and weekday names, first weekday), the `ResourceHeader` count, phone country names and search, and the language names on `I18nField` tabs (named in the UI language). A language's own name (`languageName`) still asks for `bs`. Nothing to configure; a custom `formatters` entry still receives the app's locale (`bs`). An application with its own `Intl` calls for `bs` can drop its workaround.

### Added
- `CommandDialog` **`confirmDisabled`**: while true the primary action is disabled and `run()` does nothing; the fields, Cancel and the leave guard work as before, and the primary works again when it clears.

## 0.4.16 — 2026-10-09

Bosnian and Serbian in the library's own words, a trailing slot on every field, and numbers as written. Found when ARV's dealer, location and follow-up forms moved onto the library.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- **`sr-Latn`: the library's Serbian** (ekavian, Latin script), every `core` key, registered beside `bs` in `coreMessages`. The default `locale.supported` is now `en`, `hr`, `bs`, `sl`, `sr-Latn`. Name the locale `sr-Latn` (a bare `sr` prints Cyrillic) and `bs`, not a market code (`ba`, `rs`). Before, an application that listed `sr-Latn` showed the `fallback` language's library texts; now it shows Serbian.
- **`#trailing`, `#labelTrailing` and `#readonly` on every field**, as `Field` has them: `TextField`, `TextareaField`, `NumberField`, `MoneyField`, `SelectField`, `MultiSelectField`, `ComboField`, `SegmentedField`, `ChoiceChips`, `CardSelectField`, `SwitchField`, `DateField`, `DateTimeField`, `TimeField`, `MonthYearField`, `FileField` (`PhotoField` and `I18nField` pass the ones they do not use themselves). Until now every field swallowed them, so a per-row Save beside a select was not possible. Typed as `FieldSlots` (`@wssto2/vue-core/form`).
- `NumberField` **`minDecimals`**: the fraction digits always shown, at most `decimals` (default `decimals`, so an amount still reads `1.50`). `:decimals="7" :min-decimals="0"` reads `43.566139`, not `43.5661390`.
- `NumberField` **`mono`**: the monospaced face of `TextField mono`, editing and reading.

### Changes to existing behaviour
- **The `bs` texts are Bosnian**: 70 of 688 values changed, to the words ARV's own Bosnian screens use (`Sačuvaj`, `Nesačuvane promjene`, `Izaberite…`, `Ova sedmica`, `Obavještenja`, `ovlaštenja`, `opseg`, `Popis`). Keys, placeholders and `|` counts are unchanged. An application that overrode a key to say the Bosnian word is unaffected; one that pins a Croatian word in a `bs` test is not.
- **A `Field` on its own renders `#trailing`** beside the control (it used to render it only in a group's row).
- The language tab of an `I18nField` for `sr-Latn` reads `SR-LATN`.

## 0.4.15 — 2026-10-09

Six gaps in forms, found when the first two ARV forms moved onto the library.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- `SelectField` without `clearable` emits `Value`, not `Value | null`, so a draft field typed `1 | 2 | 3` binds to it (a second generic, `Clearable`). With `clearable` it still emits `Value | null`. It still takes `null` as the value it is given.
- `labelHidden` on every field: the label stays the control's accessible name (and the read row's) but is not drawn, and the row lays out without a label column.
- `NumberField` `maxDigits`: the most digits the field takes (fraction digits count; sign, separators and decimal mark do not). A digit past the limit is not accepted; a pasted longer number keeps its first digits.
- `useSaveChrome`: `disabledWhileClean` (default `true`), and `cancel` is optional (without it there is no Cancel).
- `useHiddenFieldErrors({ form, root })` returns the errors whose field is not on screen, as `ComputedRef<readonly { field, message }[]>`. `FormErrors` uses it.
- `createApplication({ describeFieldError })`: the application's one sentence for a server field message, `(message, field) => string`, asked by every `useForm`, `useResourceForm` and `useCommand` that has none of its own. Without either, messages show as sent.

### Changes to existing behaviour
- **`useSaveChrome` disables Save while the form has no changes.** `EditorPage` and the new-role editor pass `disabledWhileClean: false` (a create page submits an untouched form to learn what is missing); the user's General section and an edited role start with Save disabled.
- **The form option `translate` is renamed `describeFieldError`**, to match the application's. `useServerMessages()` returns `describeFieldError` instead of `translate`.

## 0.4.14 — 2026-10-09

An app can say its own error sentences once, and a load can be abandoned.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- `createApplication({ describeError })`: the app's own sentence for an error, asked before the library's. `useDescribeError` and the default failure text of `useLoad` and `useResource` all use it. Return `undefined` to leave an error to the library. This is for error types the library does not know, such as an older HTTP client's.
- `useLoad`'s context has `abandon()`. It ends the load with nothing to show and no error, for a page that is leaving instead (a 403 that redirects). The state stays as it was.

### Changes to existing behaviour
- None without `describeError`.

## 0.4.13 — 2026-10-08

A record can open on its own hub.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- `SectionNavigator` takes `desktop="hub"` and `compact="hub"`. This is for a workflow record whose first section already leads to the others (its to-dos, each a row into a section). The navigator shows no navigation, every other section gets a back link to the first, and a long form in a section lists its own sections beside it on wide screens. The summary shows on the first section only, as with drill-in rows.

### Changes to existing behaviour
- None.

## 0.4.12 — 2026-10-08

Back to the list keeps the user's place in more cases.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- `useCollectionBack(definition, { list, backLabel })`: back to the list a record was opened from, with the list's state from `?from=`, for a record page without a pager. It asks nothing of the list. Pass it as `ResourcePage`'s `list`.

### Fixed
- `useCollectionNeighbors` led back to the plain list when the record was no longer in it (sold, removed, filtered out), dropping the user's page, filters and sort. Back now keeps the state the record was opened with.

### Changes to existing behaviour
- `listRoute` is set as soon as the state is read, also when the record is not found; it stays null without list state.

## 0.4.11 — 2026-10-08

A record page can say what a missing record means.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- `ResourcePage` takes a `#not-found` slot. It replaces the generic not-found state (404 or an invalid address) where a missing record means something, such as a vehicle sold or given to someone else, and offers the way on. Without the slot nothing changes.

### Changes to existing behaviour
- None.

## 0.4.10 — 2026-10-07

The record pager follows the page to another section.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Fixed
- `useCollectionNeighbors` built each neighbor's `to` once, from the route when the neighbors resolved. After the page moved to another section (or hash) of the same record, previous and next still linked to the section it was opened on. `to` now reads the current route.

### Changes to existing behaviour
- None, apart from the fix.

## 0.4.9 — 2026-10-07

A cell slot a page adds after the first render now shows.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Fixed
- `DataTable`, `CollectionTable` and `CollectionPage` read their slots once, on the first render, and passed only those on to the rows. A `#cell-<key>` slot the page adds later (a column added while editing, one slot per line with `v-for`) never rendered. They read them on every render now.

### Changes to existing behaviour
- None, apart from the fix.

## 0.4.8 — 2026-10-07

A list you pick from: `pick` mode on the collection's table, for modals that assign or select.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- `pick?: (row) => void` on `CollectionTable`, `CollectionPage` and `DataTable`, and `pickLabel?: string` (the choices' accessible name, default "Choose one"; `core.collection.pick_label` in `hr`, `bs`, `sl`, `en`). Instead of `recordRoute` and the open-record link: a row is a choice or a link, never both.
  - **Pointer:** a click or tap anywhere on the row picks it; a button or link inside the row keeps its own click (as in record rows). Hover and press are visible. Row actions still work if the caller gives them; otherwise there is no long press and no swipe.
  - **Keyboard:** the rows are one listbox with one tab stop. Down and Up (Home, End) move the current row, which shows the focus ring; Enter or Space picks it. In the search field, Down moves into the rows, and Enter picks the only row when exactly one is shown (the list loaded, the search applied, no further page); with none, several, a pending search or a loading list it does nothing. Escape is not handled: the dialog closes as usual.
  - **ARIA:** `role="listbox"` (named) with `role="option"` rows and `aria-activedescendant`, on the table (the table itself is `presentation` while picking) and on the phone rows.
- Recipe "Picking a row" (`docs/recipes/list-page.md`); playground `/customers/pick`, a picker dialog with a search.

### Changes to existing behaviour
- None: a list without `pick` renders and behaves as in 0.4.7.

## 0.4.7 — 2026-10-06

An empty list under its own start says what it is empty for and offers the way out.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- The library's empty state under a `useCollection` start: when `display` is `"empty"`, the list has no `#empty` slot and starting filters (`defaults.filters`) still apply, it reads "No data" and "Showing only: Location: Zagreb - Jankomir" (the filters named as the toolbar chip names them) and offers one **Show all** button. On desktop and phone; `hr`, `bs`, `sl`, `en` (`core.collection.empty.start_description`, `show_all`).
- `Collection.startFilters` (`ComputedRef<readonly Filter[]>`): the starting filters that still apply (a filter the user changed or cleared is not listed), and `Collection.clearStart()`: clears exactly those and keeps the search, other filters, view and sort. Not `reset()`, which would bring the start back. A consumer's `#empty` slot can offer the same action (see the list recipe).
- Playground `/customers/local`: a toggle to drop the page's own `#empty` slot and show the library state.

### Changes to existing behaviour
- Only the empty state of a list that has `defaults.filters` and no `#empty` slot changes (it was "No data / No results found for your search."). A list without `defaults`, a list with an empty start, a list with its own `#empty` slot, and `no-matches` are unchanged.

## 0.4.6 — 2026-10-06

A list's own starting values: the state it opens on and that Reset returns to, which is not a search the user ran.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- `useCollection` option `defaults?: { filters?, search?, view?, sort?, direction? }`, typed by the definition's keys, each field given replacing the definition's own `defaults` field. It is the state the list starts from when the URL (or a saved view without that field) holds none, and the state `reset()` returns to. The starting filter is sent to the backend like any filter. A URL with an explicit state, and `linked` params (`"any"` clears a starting filter), win over it. It is checked against the query contract like the definition's defaults (a filter or sort the contract does not list throws at creation).
- `isFiltered`, and so `display`, count a filter or the search as narrowing only when it differs from the use's `defaults`: a list that opens on the user's own location and has nothing there is `"empty"` (the `#empty` first-use content), and becomes `"no-matches"` only after the user changes the filter or searches. A cleared starting filter shows everything and does not read as a search. A view never counted.
- The URL state is written so it reads back the same with and without the start (a record page's `?from=` is decoded against the bare definition): a field either side defaults is written even when the user emptied it (`f` as `{}`, `s` as `""`, `w` as `""`).

### Changes to existing behaviour
- A list without `defaults` behaves exactly as in 0.4.5; the definition's own `defaults` still count as narrowing. One internal difference: with `display` `"empty"`, `CollectionTable` no longer draws the no-results chips (nothing could be narrowing then before, so nothing changes without `defaults`).
- **API change:** `useDatePresetFilter(key, label?)` returns a `ComputedRef<FilterDescriptor<Filter>>` instead of a descriptor, and `label` is a `MaybeRefOrGetter<string>`. It takes `t` from `useI18n()` at setup, and the label and option labels follow the locale (a `label` getter such as `() => t("…")` follows it too). Call it once at setup and put `.value` in the computed: `const created = useDatePresetFilter("created_at"); const filters = computed(() => [created.value, …]);`. Callers add `.value` (arv-next's lists do).

### Fixes
- The `useDatePresetFilter` doc comment (and the list recipe, and the playground) told callers to call it inside the `filters` computed. It uses `useI18n`, which exists only during setup: it threw when the computed ran again, and options that load later never appeared. Call it once at setup. Calling it once, though, left the labels in the old language when the user changed language while a list was open, so it is now reactive (below).

## 0.4.5 — 2026-10-06

The quiet row tile, a phone row subtitle that is a subtitle, and a status dot in a filter option.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- `IconTile` `weight="soft"` (default `solid`, so nothing existing changes): a light tint of the tone with its glyph and a hairline ring instead of the solid fill, light and dark. `brand` uses new tokens (`--app-tile-brand-soft`, `--app-tile-brand-soft-foreground`, derived from the primary palette, so a re-brand follows); `anchor` is the soft brand tint with the link colour, `neutral` the fill with the muted colour. The recipe for a list says a `#leading` slot is `<IconTile weight="soft" size="sm" icon="…" />`.
- `IconTile` `size="sm"`: 32 px (`size-8`), the leading tile of a list row. `row` is unchanged (22 px desktop, 29 px compact): it is the metric of grouped rows and navigation.
- `FilterOption.dot?: Tone`, `MenuItem.dot?: Tone` and `SelectOption.dot?: Tone`: a small status dot (a tone of the status roles, `positive` = success, `warning`, `critical`, `info`, `neutral`) before the label, in the toolbar filter menu and the capsule of the applied option, the desktop filter panel's select (list and trigger), and on phones the chips, the drill-down rows and the row that names the chosen option. Options merged by `dependsOn` keep the first one's dot. The applied-filter tokens that list a panel filter's value stay text.

### Changes to existing behaviour
- The phone row (`CollectionRows`, columns with `mobile` roles `primary` and `accessory`): when the primary column is a standard `identity` cell (no cell slot), the accessory sits beside the title only; the subtitle is regular weight (it inherited the title's semibold through the row's wrapper) and muted, and runs under both on the full width, ending in an ellipsis only at the card's edge. A primary column with a cell slot, a non-identity primary column, and several primary columns lay out as before. `text-row-subtitle` is now explicitly `font-normal`. The desktop table and `RecordIdentity` on its own are unchanged (`RecordIdentity` gains `spread`, used by the phone row).

## 0.4.4 — 2026-10-05

Back to a list returns focus to the row you left from, also when the list keeps its state in the URL.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Fixes
- `AdaptivePageShell` (and so `CollectionPage`) remembered the focused link under the URL the page had when it mounted. A list that keeps its state in the query rewrites the URL right after mounting (`/customers` → `/customers?query=…`), so Back from a row never found the memory: the row lost its focus. The memory is now kept under the URL the page shows when it goes away; query changes on the same route are followed, the navigation that leaves the page is not.

## 0.4.3 — 2026-10-05

A plain toast, and a typed `onDismiss`.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Added
- `toast.message(message, options?)`: the plain toast, no status icon, for a neutral fact usually with an action (`toast.message(t("filterDeleted"), { action: { label: t("undo"), onClick: undo }, onDismiss: commit })`). `success`, `info`, `warning`, `error` and `loading` keep their icons.
- `ToastOptions.onDismiss(id)`, on every toast kind: runs when the user swipes the toast away (or closes it, where a close button is shown). It does not run when the toast times out, when its action is pressed, or when code calls `toast.dismiss(id)`. It receives the toast's id (Sonner itself passes the whole toast).

### Fixes
- `keepSessionAlive` no longer reads the session back after a `renew` that ended it. An app that expired the session on a refused refresh was signed straight back in by that read (the access token was still valid), and the new session renewed at once: arv-next called `/auth/me` and `/auth/refresh` every ~150 ms until the access token ran out or the rate limiter answered 429. A `renew` that leaves the session signed in is read back as before.

## 0.4.2 — 2026-10-05

A checked menu item now shows its tick.

### Requires
- go-core unchanged: **`v1.7.0`**; **`vue` 3.5.19 or later**.

### Changes to existing behaviour
- A `Menu` item with `checked: true` draws a tick (the same one the account menu uses for its selected row) at the trailing end, after the label and before a `shortcut`; on phones it sits at the trailing end beside the icon. Unchecked items reserve nothing. The role stays `menuitemradio` with `aria-checked`; the tick is `aria-hidden`. This shows the current choice in every `CollectionFilterMenu` and in a location switcher built on `Menu`.

## 0.4.1 — 2026-10-05

Shell fixes for the arv-next cutover: a search place in the shell, pull to refresh, and the dev-mode readonly warnings gone.

### Requires
- go-core unchanged: **`v1.7.0`**.
- **`vue` 3.5.19 or later** (peer, was 3.5.0). Before 3.5.19 Vue wrote the element into the readonly ref `useTemplateRef` returns, so every first mount of a dev build logged `Set operation on key "value" failed: target is readonly` (about ten times in the shell, once at a sign-in route). Upgrade `vue` to clear them.

### Added
- The shell's `search` slot: a contribution `{ slot: "search", component }` renders at the top of the sidebar, under the brand, and at the top of the phone drawer. Nothing contributed, nothing rendered. `backofficeShell()` offers it; a custom shell lists `"search"` in its `slots` and renders `<ShellOutlet name="search" />`, or marks the contribution `optional`.
- `useOptionalPageChrome` is exported from `@wssto2/vue-core/page` (the page chrome, or `null`, for a component that may be mounted without the application, e.g. in a unit test).

### Changes to existing behaviour
- Pull to refresh is on in `BackofficeShell` whenever the application runs installed (`display-mode: standalone`, or iOS `navigator.standalone`): pulling down from the top of the page reloads the page only (the shell's page outlet remounts; the sidebar, top bar, drawer and open popovers stay). Vertical downward drags from the scroll top only; never with a dialog or the drawer open; threshold 72, resistance 0.5, the indicator spins at least 600 ms, reduced motion keeps it still; unsaved changes ask first. Turn it off with `backofficeShell({ pullToRefresh: false })`. An application that had its own pull to refresh should remove it.
- The readonly warnings above are gone with the `vue` peer bump; no source change.

## 0.4.0 — 2026-10-04

The screens for go-core's notification module (in-app notifications, e-mail settings and quiet hours) and the failed events of its event queue. Built and checked against go-core `v1.7.0`.

### Requires
- go-core **`v1.7.0`** or later on the server (`package.json` `"goCore"`); the committed module types are now written by it (`src/modules/notification`, `src/modules/events`; identity and access are unchanged). `Item.category` is a plain string; `GET /v1/events/consumers` needs `events.deadletter:view`.

### Notifications (`/notifications`, new)
- `notificationsFeature({ categories?, deadLetters?, settings? })`: the bell in the shell's `headerActions` (unread count, `99+`), the inbox it opens (a popover on wide screens, a bottom sheet on phones: newest first, "Show older" by `before_id`, unread marked, relative time, a category icon and hue; a tap marks the notification read and opens its link through the router; "Mark all as read" sends the newest id the inbox shows, so one that arrives meanwhile stays unread) and the live stream behind it. The stream is read with `fetch` through the session's cookies, reconnects with a 1 s to 30 s backoff after refetching the count, drops a connection silent for two heartbeats, catches up when the page returns to the foreground or the network returns, and is ended and cleared with the session (sign-out, expiry, signing in as somebody else).
- The failed events page (`/events/dead-letters`, route `events.deadletters`, `events.deadletter:view`): the dead letters of every consumer with a consumer filter and paging; "Retry" and "Retry all for this consumer" (after a question) behind `events.deadletter:retry`. `deadLettersRoutes`, `notificationRoutes`, `eventsRoutes` and the wire types are exported; `deadLetters: { destination }` binds the menu, `deadLetters: false` leaves the page out.
- Notification settings (`settings`, default true): the page `/profile/notifications` (route `notifications.settings`, target `notificationSettingsRoutes.index`) for any signed-in person, from the account menu ("Notification settings") and from a gear in the inbox (beside the close button in the sheet's header on phones). "E-mail me about": a switch per category go-core lists, saved as it is switched (at once, taken back with a message when refused); a setting someone else enforces is a locked row, "Set by your organisation"; without e-mail on the server one sentence and no switches; in-app listed as always on. Quiet hours: on or off, from and to (`TimeField`), a line in words with the server's time zone, over midnight allowed, equal times refused on the field. The names of the categories are the application's texts `notifications.categories.<code>.label` (and `.description`), the code split at its dots, falling back to the code. `settings: false` leaves the page, the entry and the gear out.
- The "Consumer" filter of Failed events is a choice among the consumers `GET /v1/events/consumers` lists (a text field if they cannot be read).
- Texts `core.notifications.*`, `core.notifications.settings.*` and `core.notifications.dead_letters.*`, and go-core's reasons `core.errors.notification.*`, in en, hr, bs, sl. Playground: `identity.html` has the bell and "Send a test notification". Recipe "Notifications".
- Core icons `notification3Line`, `checkDoubleLine`, `settings3Line` and `moonLine`.
- `Sheet` has an `actions` slot: buttons in its default header, just before the close button.

### Changes to existing behaviour
- `defineCollection({ query: { search: false } })` leaves the search field out of the toolbar (`collection.searchable`); the default is unchanged.
- The desktop sidebar is stacked above the page toolbar (`z-30`), so a popover opened from the rail is not painted under the page.
- A context menu that closes while it is being positioned no longer throws (`Menu`).

## 0.3.0 — 2026-10-03

The screens for go-core's identity and access modules: sign-in, the session-expiry prompt, impersonation, users and "my profile", a person's activity, roles and access; and typed routes on the HTTP client. Built and checked against go-core `v1.6.0`.

### Requires
- go-core **`v1.6.0`** or later on the server (`package.json` `"goCore"` names the version the committed module types come from).
- `zod` is an optional peer dependency: only needed when you use the generated input schemas.

### Changes to existing behaviour
- `HttpClient` gained `request(route, input)`: a hand-written `HttpClient` implementation must add it.
- `createPlatform({ renewSession })` is called with the platform's client as a second argument (`(session, http) => …`); one-argument functions keep working.
- A custom shell must render `<ShellOutlet name="banner" />` (the impersonation strip) and keep a `host` slot to use `identityFeature`; it fails at start-up otherwise. `backofficeShell()` has both.
- `identityPlatform({ parseUser })` needs the user to keep a `login` (the session-expiry prompt shows it).
- An expired session can now be held on its page (`defineFeature({ holdsExpiredSession })`); apps without such a feature behave as before.

### Identity and access (`/identity`, `/access`, new)
- go-core's module contracts, committed under `src/modules/` (`cmd/modulets`): entity types, input types (`Inputs.*`, types only) and the route tables `identityRoutes` / `accessRoutes`. `npm run modules:sync -- <go-core checkout>` rewrites them; `npm run check:modules` (part of `npm run check`) fails on another go-core version than `package.json` `"goCore"` or a hand edit. `zod` is an optional peer dependency (the declarations of the input types name it).
- `identityFeature({ home? })`: the sign-in page at `/login` (route `login`; required fields, generic failure, the lock with the time it ends, 429), session upkeep (`keepSessionAlive`), and the person's language kept in step with the server (the saved language applied when the session begins, a language chosen in the account menu saved with `change-locale`).
- `identityPlatform({ parseUser? })`: `createPlatform({ config, ...identityPlatform() })` wires the session to `/v1/auth/*` (read `me`, with one refresh when the access token ran out; sign-out) and the refresh on a 401. `signIn`, `lockedUntil`, `identitySessionAdapter`, `renewIdentityTokens`, `parseIdentityUser` for applications with their own page. Checked against go-core's session payload fixture.
- Texts: `core.identity.signin.*`, `core.errors.identity.*` (signin failed / locked / inactive, session invalid, locale invalid, impersonation disabled, account not found / inactive) in en, hr, bs, sl.
- Playground: `identity.html` signs in against go-core's dev server (`go run github.com/wssto2/go-core/cmd/devserver`, Vite proxies `/api`). Recipe "Sign-in".
- The session-expiry prompt (`docs/design/SessionExpiry.dc.html`): a session that expires while someone works stays on its page; a dialog (wide screens) or bottom sheet (phones) asks for the password with the login fixed, drafts survive, Escape does nothing, "Sign out instead" asks the unsaved-changes question first. Not held when the session was an impersonation. Behind it: `defineFeature({ holdsExpiredSession })`, `session.holdExpired(enabled)` (set by `createApplication`), `heldSession(state)` and `previous` on the anonymous/expired state (`/platform`); the shell, menu, navigation and permissions follow the held session; `installRouterGuards({ holdExpired })`.
- Impersonation (`docs/design/Impersonation.dc.html`): `SessionSnapshot.impersonator` (`{ id, name }`, read from go-core's payload); a warning strip in the new `banner` shell slot, sticky at the top (the sidebar, top bar, page toolbars and side navigators start below it through `--shell-banner-h`) ("Return to my account" calls `login-as/return`, then home; not dismissible); `SignInAsButton` (only with the permission you name, never for oneself or while impersonating); `signInAs`, `returnToOwnAccount`. Custom shells render `<ShellOutlet name="banner" />`; `identityFeature` fails at start-up in a shell without a `banner` or `host` slot.
- `src/modules` contains no `any`, so it is linted like the rest.
- `identityPlatform({ parseUser })` needs the user to keep a `login` (the expiry prompt shows it).

### Users and "my profile" (`/identity`)
- `usersFeature({ people?, profile?, signInAs?, destination?, sections? })`: the users list (`/users`: views active / locked / inactive / all, search, sort, paging, state in the URL, "New user") and a person's record (`/users/:id`: details edited in place, sign-in with the lock / unlock / new password / `SignInAsButton`, sessions, sign-in history, changes with before and after; deactivate with confirmation and the reason of the application's hook, activate), and "my profile" (`/profile`: name and phone, password, e-mail change by code with `OtpInput`, resend with the server's cooldown, resume or cancel; own sessions with this device marked; own sign-ins; an account-menu entry). Every screen and action is behind the permission go-core checks; `people: false` / `profile: false` leave a part out, `destination` binds the list to the menu, `sections` adds sections of the application's own to the record (a `PersonSection`: child route, `props` from the person, route meta). Typed targets `usersRoutes`, `profileRoutes`. Server field errors land on the fields, forms guard unsaved changes, refusals are said in words: `core.errors.identity.*` (all of go-core's reasons for these routes) in en, hr, bs, sl. Texts `core.users.*`, `core.profile.*`, `core.account.*`.
- Activity section on a person's record (`iam.user.activity:view`, go-core `GET /v1/iam/users/:id/activity`): area tabs with the server's counts, a date range, rows by day, the "signed in as" mark; `usersFeature({ activityAreas })` names the application's areas.
- New core icons (`listCheck`, `user3Line`, `key2Line`, `deviceLine`, `timeFill`, `edit`, `lockLine`, `checkCircle`, `addLine`, `mailUnreadFill`, `eyeOff`).
- Playground: `identity.html` shows both sides against go-core's dev server. Recipe "Users and profile".
- History rows carry `{ id, name }` (`PersonRef`) as `actor`, `opened_by`, `signed_in_as`; the screens show those names (empty name, a deleted person, reads "somebody else") and `useActorNames` with its per-person lookups is gone, so "my profile" names who signed in as the person too. `ListResult.meta.views` is typed `readonly ViewCount[]` (`{ key, count }`, `ViewCount` exported from `/client`): the users list, activity, sign-in and changes tabs read their counts with no cast. New tabs with counts: sign-ins **All / Failed** (record and "my profile"), changes **All / Access / Details**; the `view` input is a typed enum (invalid: 422 `identity.list.view_invalid` / `identity.history.view_invalid`).

### Roles and access screens (`/access`)
- `accessFeature({ catalogue, subjectRoute?, scopes?, destination? })`: the roles list (`/iam/roles`, kinds and search), a role's page with the editor, holders, *Copy* (`/iam/roles/new?copy=`), *Compare with a predefined role*, *Replace* (its holders move; all or none) and *Delete* (its own permission), a new role. The permission tree is the application's `authzts` catalogue: modules as tabs, screens as groups, requirements kept consistent (a role that lacks what its permissions need is completed on load, with a note), *whose* held once per record type, sensitive / system / whole-organization marks. Pages and actions behind `iam.role:view|manage|delete` and `iam.user:view|manage`; typed targets `accessPages`.
- `PersonAccess` (a person's roles with *Add role* and *Remove*, and *What {name} can do* with *Why*), `BindingRow`, `personRolesSection` (the `meta` for a record section). *Add role* reads the places from the server (`/scopes`), derives the hierarchy from them (no level names in the library), asks level and place only where the hierarchy has levels, and lists the roles the actor may give there; with one level it asks nothing, and the root level is the `root_level` the server reports.
- `authz.*` refusals in words in en, hr, bs, sl (`core.errors.authz.*`, overridable with `errors.authz.*`): `useRefusalMessage()` for a form's `failureMessage`.
- Texts under `core.access.*`; the application supplies a permission's label (its catalogue's keys), `access.modules.*`, `access.resources.*`, `access.ownable.*`, `access.roles.<key>`, `access.levels.*`. Icons `shieldStarFill`, `addLine`, `swapBoxLine` join the library's own.
- Playground: `identity.html` edits roles and binds them to people against go-core's dev server. Recipe "Roles and access".

### Client (`/client`)
- `route<In, Out>(method, path, options?)` and `route.raw(...)`: plain typed route values, the shape go-core's generator emits (`permission`, `public`). Raw routes (streams, files) keep method and path for links and are not callable through `request`.
- `client.request(route, input, options?)`: `:params` filled from `input` (encoded), the rest the query for GET/DELETE and the JSON body for POST/PUT/PATCH; resolves to `ApiResult` as `get`/`post` (`data: null` for a `void` route). A missing path parameter throws a plain `Error` naming the route, before sending. Path parameters are checked by go-core, not by TypeScript.
- `ListResult<Row>`: the wire type of go-core's datatable result; `readListPage` (`/collection`) takes it with `Row` inferred.
- Recipe "Typed routes". Type fixtures from go-core's generated route tables in `test-data/go-core` (go-core 727a37b), run by `npm run typecheck:fixtures` (adds `zod` as a dev dependency).

## 0.2.0 — 2026-10-02

What arv-next needs before it can switch to the library. Additions only; nothing public was removed or renamed.

### Forms (`/form`)
- `useOptions({ for, load })`: select options that load from the server. `SelectField` and `MultiSelectField` take them in `options`: a spinner in the field while loading, a "Loading…" row, a failed row with "Try again", the latest input wins (older requests are aborted). A value is cleared only when options arrive for a different input (the user picked another make), never on the first load, so an edit form keeps a saved value the list no longer offers.
- `selected` on `SelectField` / `MultiSelectField`: the label of the current value before the options arrive.
- `NumberField :grouping="false"`: no thousands separator (years, coordinates).
- The select list is at least as wide as its field (`Popover` `matchTriggerWidth`).
- `CommandDialog` `#actions` slot and `run({ addAnother: true })`: save and add another. Recipe "One record in a dialog (create and edit)".

### App, state and shell
- `AccessGate` (`/platform`): shows its content only when the user holds `permission`, `any` or `all`; `#fallback`.
- `useLoad(load, { watch })` (`/state`): one load with latest-wins, `reload()`, `update(value)`; pairs with `AsyncSection`.
- `useDescribeError()` (`/i18n`): an `ApiError` (or any error) as a sentence for the user; app `errors.<code>` keys win over `core.errors.*`.
- `useOpenDialogCount()` (`/overlay`), `modalPlacementKey` and `Modal` `placement` (`/modal`): for an app shown inside another page's frame.
- Keyboard shortcuts take `group` and `label`; `useShortcutRegistry()`, `shortcutKeys()` (`/button`) and the `ShortcutHelp` "?" dialog (`/modal`). The library's own shortcuts are listed.
- `createApplication({ locale: { flags } })`: the language menu shows a flag and the language's own name.
- `Badge hue="…"`: nine category colours (amber, lime, teal, cyan, blue, indigo, violet, fuchsia, pink), separate from the status tones, AA contrast in light and dark; tinted or `appearance="dot"`.

### Tables (`/collection`)
- `DataTable`: a table over an array (no fetching, paging or URL state), built from the same parts as `CollectionTable`, with phone rows for columns that have `mobile` roles.
- `RowActions`: the row's action buttons from the same `RowAction[]` as swipe and the context menu.

### Testing (`/testing`, new)
- `createTestPlatform`, `createTestApp`, `withSetup`, `stubRoutes`, `scriptedTransport`, `routedTransport`, `jsonResponse`, `fakeLoader`, `listPage`, `createTestI18n`, `testFormatting`, `settle`, `deferred`, `mockMedia`. No test-runner dependency. Recipe: `docs/recipes/testing.md`.

## 0.1.0 — 2026-10-01

First release: shell, routing, permissions, lists, record pages, forms and fields, dates and times, phone numbers, suggestions, per-language text, photo viewer, step forms.
