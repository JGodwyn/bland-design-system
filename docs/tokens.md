# Tokens

Figma owns every token value. The repo holds a verified copy of the Figma variables and generates CSS from it. Never edit generated files by hand.

## Files

| Path | What | Edited by |
| --- | --- | --- |
| `tokens/figma/raw/NN.json` | Raw export from Figma, compact format, in chunks | The sync (copied from `use_figma` output) |
| `tokens/tokens.json` | Resolved tokens: CSS name, Light and Dark values, alias source, description | `npm run tokens` |
| `src/tokens/tokens.css` | CSS custom properties, shipped as `bland/tokens.css` | `npm run tokens` |
| `scripts/figma/dump-tokens.js` | Plugin API script that produces the raw chunks | By hand |
| `scripts/figma/checksum.js`, `checksum.ts` | Same hash computed in Figma and locally | By hand |
| `scripts/build-tokens.ts`, `scripts/tokens/core.ts` | Raw chunks to `tokens.json` and `tokens.css` (the logic lives in `core.ts`) | By hand |
| `scripts/drift.ts`, `scripts/tokens/drift.ts`, `scripts/figma/drift-check.js` | The drift check (below) | By hand |
| `tokens/figma/drift/` | The drift check's working files: `check.js`, `result-N.json`, `report.md`. Not committed | `npm run tokens:drift` |

## Syncing from Figma

The variables are local and unpublished, and the REST variables endpoint needs an Enterprise plan, so the export runs as a Plugin API script (file key `32J76yQH71a7sENjf60RqD`). **Run every script below with Figma Bridge** (`figma.md`, "Reaching Figma"): `figma-bridge run <script> --file "Bland Design System" > <result file>`. Where a step says `use_figma`, that is the Figma MCP's way to run the same script, for when Godwin subscribes again.

1. Run `scripts/figma/dump-tokens.js` through `use_figma` with `CHUNK = 0`. The result reports `of`, the number of chunks.
2. Run it again for each `CHUNK` from 1 to `of - 1` (these calls can run in parallel).
3. Replace `tokens/figma/raw/` with the results, one file per chunk: `00.json`, `01.json`, and so on.
4. Run `scripts/figma/checksum.js` through `use_figma` and `npm run tokens:checksum` locally. The `count` and `hash` must match. If they don't, a chunk was saved wrong; re-export it.
5. Run `npm run tokens`. It fails on unknown aliases, alias cycles, unbound style fields, unknown font weights and CSS name collisions.
6. Commit the raw chunks, `tokens/tokens.json` and `src/tokens/tokens.css` together. The `tokens.json` diff is the readable record of what changed.

Why chunks: `use_figma` caps a return value at 20 KB, the full export is about 200 KB, and the plugin sandbox has no `fetch`, so it cannot write anywhere else.

## Drift check

Answers "does the repo still match Figma?", variable by variable, and shows which CSS tokens a Figma change would move. Use it before a sync to see what changed, or on its own to confirm nothing has.

The work is split so almost nothing has to be copied out of Figma: the repo sends its hashes in, and Figma sends back only what differs.

1. `npm run tokens:drift`. With no Figma result saved, it writes `tokens/figma/drift/check.js`: `scripts/figma/drift-check.js` with a hash of every variable in `tokens/figma/raw` filled in (about 17 KB, under `use_figma`'s 50 KB code limit). Exit code 2.
2. Run `check.js` through `use_figma` (read-only). Figma hashes its own variables the same way and returns only the records that differ, the ids that are gone, and the collections and styles if those changed. Save the result as `tokens/figma/drift/result-0.json`. If it reports `of` above 1, run it again with `CHUNK = 1`, … and save `result-1.json`, ….
3. `npm run tokens:drift` again.
   - **No drift:** "No drift: all 612 variables, the collections and the styles match Figma." Exit code 0.
   - **Drift:** a report in the terminal and in `tokens/figma/drift/report.md`, exit code 1. It has two tables. **Variables** lists each added, removed or changed variable with the field that changed (name, collection, type, description, or the value per mode, with aliases shown by name). **CSS tokens affected** lists every generated token whose value or description would change, including the ones that change only through an alias: recoloring `Brand/Brand600` lists `--button-brand-primary-rest` in both modes, `--surface-brand` in light only, and the brand shadows. If the Figma version would not build (a deleted variable that others alias), the report says so first.
4. To take the Figma version: `npm run tokens:drift -- --apply` writes it into `tokens/figma/raw` (re-chunked) without a full export. Then run `npm run tokens`, and confirm `npm run tokens:checksum` equals `scripts/figma/checksum.js` in Figma before committing, as in a normal sync.

A result saved against an older `tokens/figma/raw` is ignored and a fresh `check.js` is written, so a stale check can't report the wrong thing. `npm run test:drift` simulates drift on a copy of the real export (a recolor, a reworded description, an added and a removed variable, a broken alias) and checks the report.

Not set up yet: running the check on a schedule. It needs the Figma MCP (Figma Bridge only works while the file and plugin are open), so it would run as a scheduled Claude task rather than a plain cron job.

## What the build does

- **Deprecated names** (`tokens/deprecated.json`, kept by hand) become `--old: var(--new)` aliases in every block that defines the new token, for one minor version after a rename (`docs/release.md`, "Deprecation").
- **Held-back variables:** `sheet/*` and `Sheet/*` were skipped with `Fade/*-clear` until the Sheet component was built; emitted since 2026-11-21 (0.3.0).
- **Primitives are not emitted, except the brand and neutral scales and the two font families.** `_Core Colors`, `_Functional Colors`, `_Units` and `_Typography` are hidden collections. The 13 `Brand/BrandN` steps are emitted as `--brand-N` in a `:root` block of their own, and every token whose alias chain ends in one holds `var(--brand-N)` (alpha steps a `color-mix`), so a project's override cascades (`brand.md`). Every exported token resolves through them to a final value.
- **Alias chains resolve to values**, per mode. `tokens.json` keeps the first alias hop (`aliasOf`) so you can see which primitive a token points at.
- **Alpha primitives** (`{color: alias, opacity: N}`) resolve to the source color at exactly N%, written as `rgb(r g b / N%)`.
- **`Fade/*-clear` is skipped** (Figma-only drawing aids). The build lists them under `skipped` in `tokens.json`.
- **Elevation styles** become one `box-shadow` value each, ambient layer first, then key. The colors come from `Shadow/*` Theme tokens, so each elevation token is redefined in Dark.
- **Text styles** become a `font` shorthand value each (`weight size/line-height family`), plus `--type-<style>-line-height` and `--type-<style>-letter-spacing` (the shorthand can't carry letter spacing, so components set it beside the `font`). The `-underline` styles also need `text-decoration: underline`; their description says so.
- **Font weights** map from Figma style names to numbers: Regular 400, Medium 500, Semi Bold / SemiBold 600.
- **Font families** are three tokens named by role (Godwin 2026-10-29, roles 2026-10-30), `--font-body`, `--font-heading` and `--font-code`, in the overridable `:root` block beside the brand and neutral steps. Each text style's family is bound in Figma to a `family/<role>` variable, and the build makes it read `var(--font-<role>)`: Body styles `--font-body`, Display, Heading and Title `--font-heading`, Code `--font-code`, so the shorthand is `600 34px/40px var(--font-heading)`. A family variable holds the family and a fallback stack (`"Inter", system-ui, sans-serif`, `"Geist Mono", ui-monospace, monospace`); one that aliases another family variable (`family/heading` → `family/body`) becomes `var()` of that token, so `--font-heading: var(--font-body)` and one override sets both. `tokens.json` keeps resolved values in `light` and the `var()` forms under `cssValue`, as for the brand. A family Figma names that the build has no stack for gets the role's fallbacks (`"Söhne", system-ui, sans-serif`), and a text style bound to anything but a `family/<role>` variable fails the build. A project overrides them in its `brand.css` (`brand.md`, "Fonts"). These are the only font tokens: no `--font-size-*`, `--line-height-*` or `--letter-spacing-*`.
- All dimensions are in `px`. Column counts (`Layout/columns-*`) are plain numbers.
- **Durations** (Figma `TIMING`, stored in seconds as float32, so 0.16 arrives as 0.1599999964) become whole milliseconds: `--duration-sm: 160ms`.
- **Easings** (Figma `EASING`) become `cubic-bezier()` with coordinates rounded to 3 decimals, and `LINEAR` becomes `linear`. Any other easing type fails the build.
- **Breakpoints** are emitted as `--breakpoint-*` for JS (`matchMedia`, Floating UI). CSS media queries cannot read `var()`, so `bland/use-tokens` reads the values from `tokens.json` and allows only those in `@media` (see `lint.md`).

## CSS names

| Figma | CSS | Rule |
| --- | --- | --- |
| `Surface/surface-100` | `--surface-100` | Group dropped when the token name already starts with it |
| `Button/brand-primary-rest` | `--button-brand-primary-rest` | Otherwise the path joins with `-` |
| `Date/Calendar-item/surface-hover` | `--date-calendar-item-surface-hover` | Lowercased, any depth |
| `space-md`, `rad-md`, `stroke-md` | `--space-md`, `--rad-md`, `--stroke-md` | Scale tokens keep their names |
| `control/sm`, `icon/md` | `--control-sm`, `--icon-md` | Sizing |
| `elevation/mid/key-y` | `--elevation-mid-key-y` | Effects geometry |
| `Elevation/neutral/mid` (style) | `--elevation-neutral-mid` | Full `box-shadow` |
| `family/body`, `family/heading`, `family/code` (via the text styles) | `--font-body`, `--font-heading`, `--font-code` | Named by role, not by family, so any font fits |
| `Body/body-md` (style) | `--type-body-md` | Use as `font: var(--type-body-md)` |
| `Code/body-md` (style) | `--type-code-body-md` | |
| `Body/body-md` line height, letter spacing | `--type-body-md-line-height`, `--type-body-md-letter-spacing` | From the style's bindings |
| `duration/md` | `--duration-md` | Motion |
| `easing/in-out` | `--easing-in-out` | Motion |
| `breakpoint/md` | `--breakpoint-md` | Breakpoints |
| `Layout/columns-mobile` | `--layout-columns-mobile` | Page grid (`grid.md`), unitless |

Prefer the composite tokens in components: `font: var(--type-body-md)` and `box-shadow: var(--elevation-neutral-mid)`. Reach for the parts (`--type-body-md-line-height`, `--elevation-mid-key-y`) only when a component needs one property alone. Weights and sizes have no tokens of their own: pick the text style. The family tokens are for a project's font choice; in a component, `font-family: var(--font-code)` is only for the rare part that changes the family alone inside a text style.

## Light and dark

Light values sit on `:root` (and `[data-theme="light"]`). Dark redefines only the Theme tokens and the elevation shadows, and applies when:

- an ancestor has `data-theme="dark"`, or
- the system prefers dark and no ancestor has `data-theme="light"`.

This supports both an explicit switch and the system preference. Which one the products use is still an open question (see `CLAUDE.md`), and the selectors may change once it's answered.

## Collections

Twelve collections; the table below lists what each holds. Emitted: `Theme` (Light and Dark), `Spacing`, `Corner Radius`, `Stroke`, `Effects`, `Sizing`, `Motion`, `Breakpoints`, plus the elevation and text styles. Hidden and never emitted: `_Core Colors`, `_Functional Colors`, `_Units`, `_Typography`.

| Collection | Layer | Modes | Holds |
| --- | --- | --- | --- |
| `_Core Colors` | Primitive, hidden | 1 | `Brand/*`, `Neutral/*`, `Purple/*` (OKLCH) + `Alpha/AlphaN` tints (Neutral also `AlphaWhite6`, `AlphaWhite10`; Brand also `AlphaDeep6`/`10` from Brand950 and `AlphaPale6`/`10` from Brand50, the field fills). Primitive names have no dash (`Brand100`, `AlphaDeep6`; Godwin 2026-11-23), unlike Theme names (`surface-100`) |
| `_Functional Colors` | Primitive, hidden | 1 | `Red/*`, `Green/*`, `Amber/*` + alphas |
| `_Units` | Primitive, hidden | 1 | `unit/0`–`unit/640`, `unit/0-5`, `unit/1-5`, `unit/full` |
| `Theme` | Semantic + component | Light, Dark | `Text/`, `Icon/`, `Surface/` (numbered steps plus `surface-sunken`, `-raised`, `-raised-hover`, and the see-through `surface-field`, `-field-hover`, `surface-alpha`, `-alpha-hover`), `Border/`, `Shadow/`, `Scrollbar/`, `Fade/`, one group per component (`Button/`, `Indicator/`, `Badge/`, `Toggle/`, `TextInput/`, `Menu/`, `Table/`, `Messaging/`, `Code/`, …) |
| `Spacing` | Scale | 1 | `space-none` 0 – `space-9xl` 256, `Layout/margin-desktop` 152, `Layout/margin-mobile` 24, `Layout/columns-mobile` 4, `-tablet` 6, `-desktop` 8 (plain numbers in CSS), `Layout/max-width-sm` 1136, `-md` 1264, `-lg` 1392 (page grid, `docs/grid.md`) |
| `Corner Radius` | Scale | 1 | `rad-null` 0, `rad-xs` 2, `rad-sm` 4, `rad-md` 8, `rad-lg` 16, `rad-xl` 24, `rad-rd` full |
| `Stroke` | Scale | 1 | `stroke-none` 0, `stroke-xs` 0.5, `stroke-sm` 1 (borders, icons up to 16), `stroke-md` 1.5 (icons from 20), `stroke-lg` 2 (focus), `stroke-xl` 4 |
| `_Typography` | Primitive, hidden | 1 | `family/`, `weight/`, `size/`, `line-height/`, `letter-spacing/normal` (0). Hidden 2026-10-25: type reaches code only through text styles, plus `family/body`, `family/heading` (an alias of body) and `family/code` as `--font-body` / `--font-heading` / `--font-code` (2026-10-29, roles 2026-10-30) |
| `Effects` | Scale | 1 | `elevation/{near,mid,far}/{ambient,key}-{y,blur,spread}`, `elevation/x` |
| `Sizing` | Scale | 1 | `control/*`, `icon/*`, `input/*`, `avatar/*`, `table/*`, `fade/*`, `scrollbar/width`, `logo/mark-*`, `spinner/xl` 32 and `spinner/2xl` 48 (2026-11-21), … |
| `Motion` | Scale | 1 | `duration/xs` 125, `sm` 160, `md` 200, `lg` 250, `xl` 400 (Toast), `2xl` 500 (Sidebar, sheets), `spin` 800 (one turn of a loading spinner), `typing` 1200 (one wave of a typing bubble's dots, looping), `pulse` 1600 (one Skeleton pulse, looping; added 2026-11-21), `progress` 1600 (one slide there and back of an indeterminate ProgressBar, looping; added 2026-12-22), `toast-visible` 5000 (how long a Toast stays on screen, not an animation), `tooltip-delay` 500 and `tooltip-close-delay` 100 (a Tooltip's hover delays, not animations), `sidebar-peek-delay` 200 and `sidebar-peek-close-delay` 300 (a minimized Sidebar's hover delays), `scrollbar-hide-delay` 1000 (how long a scrollbar stays after scrolling stops) and `copied-visible` 2000 (how long a copy button shows Copied), both added 2026-10-22; `easing/out`, `in-out`, `drawer`, `ease`, `linear` |
| `Breakpoints` | Scale | 1 | `breakpoint/sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536, `3xl` 1920 (mobile-first `min-width`; 3xl added 2026-10-28 for the Desktop/lg grid) |

## Sync of 2026-10-25 (`_Typography` hidden)

Godwin hid the Typography collection from publishing (renamed `_Typography`) so files using the library show only text styles. Kept, as the standard setup. The variables were already in sync (628, `a4d83579`, equal in Figma and the repo); only `00.json`'s collection record changed, checked by hashing the meta in Figma and locally (`94b32fe7`). The build drops the 28 `--font-*`, `--line-height-*` and `--letter-spacing-normal` tokens and adds a line height and letter spacing per text style (46); the `--type-*` composites are unchanged. 550 tokens emitted. Components moved onto the per-style tokens in the same commit.

## Sync of 2026-10-20 (Sidebar delays)

Two Motion variables added in Figma for the Sidebar's hover intent, through the drift check (`--apply`): `duration/sidebar-peek-delay` (200ms, how long the pointer rests on the rail before it opens) and `duration/sidebar-peek-close-delay` (300ms, how long it lingers after the pointer leaves). Delays, not animations, like Tooltip's. The check also reported the Typography collection's rename to `_Typography`; only the variable records were taken (`metaChanged` false), as before. Checksum 626 variables, `679912ec`, equal in Figma and the repo.

## Sync of 2026-10-19 (Tooltip)

- Added `duration/tooltip-delay` (500ms) and `duration/tooltip-close-delay` (100ms) in Motion and `tooltip/offset` (Sizing, alias of `unit/4`) for the Tooltip. Synced through the drift check (three added variables) and `--apply`; only `00.json` and `06.json` changed. Checksum: count 616, hash `e8f5443`, equal in Figma and locally. 521 tokens emitted.
- Not synced: the same check reported Figma's `Typography` collection renamed to `_Typography` and hidden. The build skips hidden collections, so taking it would drop every `--font-*`, `--line-height-*` and `--letter-spacing-normal` token. Left for Godwin; the repo keeps `Typography` (the checksum covers variables only, so it still matches).

## Sync of 2026-10-18

- Added `duration/toast-visible` (Motion, 5s) for the Toaster. Synced through the drift check (one added variable) and `--apply`; only `00.json` and `06.json` changed. Checksum: count 613, hash `5e42e07e`, equal in Figma and locally. 518 tokens emitted.

## Sync of 2026-10-17

- Added `Motion` (11: six durations, five easings) and `Breakpoints` (5), and `letter-spacing/normal` in Typography. 611 variables, 516 tokens emitted.
- Chunks 01 to 05 were byte-identical to the previous export (checked by per-chunk hash in Figma), so only `00.json` and `06.json` changed. Full checksum: count 611, hash `b0959f0e`, equal in Figma and locally.

## Notes from the first export (2026-10-16)

- 594 variables (the handoff said 584), 15 elevation styles, 23 text styles. 499 tokens emitted.
- The raw descriptions of the `Purple/*` primitives contain an HTML entity (`&#39;`). The build decodes it. Fix it at the source in Figma when convenient.

## Sync of 2026-10-28 (page grid)

Four Spacing variables added in Figma for the page grid (`docs/grid.md`): `Layout/columns-mobile` 4, `Layout/columns-tablet` 6, `Layout/columns-desktop` 8 and `Layout/max-width` 1136. Synced through the drift check (4 added) and `--apply`; checksum 635 variables, `e33ab92a`, equal in Figma and the repo. The column counts are the first unitless FLOATs: the build emits `Layout/columns-*` as plain numbers (`--layout-columns-mobile: 4`). 583 tokens emitted.

## Sync of 2026-10-28 (Desktop md and lg grids)

`breakpoint/3xl` 1920 and `Layout/max-width-md` 1264 / `-lg` 1392 added; `Layout/max-width` renamed `Layout/max-width-sm` (so `--layout-max-width` became `--layout-max-width-sm`; nothing outside the grid used it); `breakpoint/2xl`'s description now names the grid. Through the drift check (3 added, 2 changed) and `--apply`; checksum 638 variables, `4a186ff6`, equal in Figma and the repo. 586 tokens emitted.

## Sync of 2026-11-02 (raised and sunken surfaces)

Three Theme variables added in Figma (Godwin): `Surface/surface-sunken` (Neutral50 / Neutral950), `Surface/surface-raised` (Neutral0 / Neutral900) and `Surface/surface-raised-hover` (Neutral50 / Neutral800), the light/dark pairs the mirrored numbered surfaces can't make (`INTERFACE.md`, "Light and dark"). `surface-200`'s description no longer says wells; it points to `surface-sunken`. Through the drift check (3 added, 1 changed) and `--apply`; the Figma side returned only the four records (meta unchanged), and the checksum confirms the rest: 642 variables, `fce24ba5`, equal in Figma and the repo. 592 tokens emitted. Figma turned an apostrophe in a new description into `&#39;`; reworded without one.

## Sync of 2026-11-21 (Spinner sizes)

Two Sizing variables added in Figma for the Spinner: `spinner/xl` (alias unit/32) and `spinner/2xl` (alias unit/48). Drift check: 2 added, nothing else; `--apply`, only `00.json` and `07.json` changed. Checksum 670 / `9ce36001`, equal in Figma and the repo. 623 tokens emitted.

## Sync of 2026-11-21 (Skeleton pulse, Link underline styles)

One variable added in Figma for the Skeleton, Motion `duration/pulse` 1.6 s (`TIMING`, like the other durations), and the two text styles the Link session added (`Body/body-md-underline`, `Body/body-sm-underline`), whose sync was still pending. Drift check: 1 added, text styles changed; `--apply`. The pulse was first made a `FLOAT`, which the build writes as `1.6px`; it was recreated as `TIMING` in Figma and synced again (the old id shows as removed). Checksum 668 / `e9f9fdb3`, equal in Figma and the repo. 621 tokens emitted.

## Sync of 2026-11-21 (Popover)

Five variables added in Figma for the Popover: `unit/320`, `popover/width-sm` (alias unit/256), `popover/width-md` (alias unit/320), `Popover/surface` and `Popover/border` (the Menu panel's primitives). Synced through the drift check (5 added) and `--apply`; only `00.json` and `07.json` changed. Checksum 667 / `e5833034`, equal in Figma and the repo. 614 tokens emitted.

## Sync of 2026-11-20 (Toggle xs, Segmented bar sm, surface alpha; Sheet held)

Fifteen variables added in Figma (Godwin): `toggle/track-xs` 32, `toggle/height-xs` 16, `toggle/knob-xs` 12, `segment/sm` 24, Theme `Surface/surface-alpha` / `-alpha-hover` (Alpha a6 / a10 in light, white-a6 / white-a10 in dark), and nine for the Sheet designed in Figma (`sheet/*`, `Sheet/*`). Through the drift check (15 added, nothing changed or removed) and `--apply`; checksum 661 variables, `9527f708`, equal in Figma and the repo. **The Sheet tokens are held back** (Godwin): `scripts/tokens/core.ts` skips `sheet/*` and `Sheet/*` like `Fade/*-clear`, so their names are not published before the Sheet component is built; drop that pattern in the release that adds Sheet. 600 tokens emitted, 14 skipped.

The first checksum disagreed although every record matched: the scripts sorted ids with `localeCompare`, and Figma's sandbox and Node's ICU order `7331:364` and `73:16841` differently. Both checksum scripts now sort by plain code-unit order (`LEARNINGS.md`).

## Sync of 2026-11-02 (see-through field fills)

Added in Figma: `Neutral/Alpha/white-a6` and `white-a10` (Neutral0 at 6% and 10%), and Theme `Surface/surface-field` / `surface-field-hover` (Alpha a6 / a10 in light, white-a6 / white-a10 in dark). `TextInput/surface-rest`, `-hover`, `Dropdown/surface-rest`, `-hover` and `Messaging/surface-messagebar` moved to the same alphas; the a6 and a10 descriptions name the field use. Through the drift check (4 added, 7 changed) with the short Figma-side script, `--apply`, then the checksum: 646 variables, `43def3ff`, equal in Figma and the repo. 594 tokens emitted. Why: `INTERFACE.md`, "Raised parts and see-through fields".

## Sync of 2026-12-02 (Table tray)

Two Theme variables repointed in Figma for the Table's new tray (Godwin, after his Ahia table): `Table/surface-header-rest` Neutral50 / Neutral950 (was Neutral100 / Neutral800) and `Table/surface-header-hover` Neutral100 / Neutral800 (was Neutral200 / Neutral700); their descriptions and `Table/surface-header-selected`'s (now unused) rewritten. Drift check written from the three records Figma returned for those ids (count 677 unchanged): 3 changed, the three `--table-surface-header-*` tokens; `--apply`, `npm run tokens` (635 emitted). Checksum 677 / `27c1f967`, equal in Figma and the repo.

Same day, dark mode (Godwin: the borderless tray vanished on the dark page): `Table/surface-header-rest` dark Neutral900, `Table/surface-cell-rest` dark Neutral800, `Table/surface-cell-hover` dark Neutral700. Drift: 3 changed, dark values only (plus the header description); `--apply`, `npm run tokens`. Checksum 677 / `2d2f3811`, equal in Figma and the repo.

Same day again (Godwin: dark cells too bright, row lines invisible): `Table/surface-cell-rest` dark `Neutral/Alpha/AlphaWhite6`, `-cell-hover` dark `AlphaWhite10` (both emitted as `color-mix` of `--neutral-0`). Drift: 2 changed; `--apply`, `npm run tokens`. Checksum 677 / `75f6a1a`, equal in Figma and the repo.

## Sync of 2026-12-17 (File Upload thumbnails)

One Sizing variable added for the File Upload redesign: `file-upload/thumbnail` (80, alias of `unit/80`). Descriptions of `FileUpload/surface` and `FileUpload/close` (now unused) rewritten; `Surface/surface-600`'s description caught up with Notification's countdown. The check also listed 13 `Purple/*` and `popover/width-sm` descriptions: the repo held `&#39;` where Figma has an apostrophe, left from the Figma MCP's output; Figma Bridge returns them clean, so they were taken too. It reported all 15 elevation styles as changed, the known false alarm (compared, equal), so the collections and styles were left alone. `--apply`, `npm run tokens` (636 emitted). Checksum 678 / `e22678a9`, equal in Figma and the repo.

## Sync of 2026-12-22 (Slider thick track)
Three Sizing variables added in Figma for the Slider's thick line: `slider/track-thick-sm`, `-md`, `-lg` (unit/8, 12, 16). `Slider/surface-track` (Theme, Neutral0 light) was already in the raw export from an earlier sync the same day; its dark value, Neutral500, was set by Godwin and synced later that day (690 variables, checksum `a6b35a04`). Drift: 3 added; `--apply`, `npm run tokens` (647 emitted). Checksum 690 / `9bb65014`, equal in Figma and the repo.

## Sync of 2026-12-22 (Progress-bar)
Added `Progress/bar-track` (Theme, Surface/surface-100 light, Surface/surface-300 dark, set by Godwin by hand), `progress/track-lg` and `-xl` (24, 32) and `duration/progress` (1600ms). `progress/track-sm` and `-md` went from 4 and 8 to 12 and 16. Checksum 690 / 50fa87a1.

## Sync of 2026-12-22 (Slider icon)
One Theme variable added: `Slider/icon` (Neutral600 light; dark is white until Godwin links it to Neutral50). Drift: 1 added; 648 emitted, checksum 691 / `aeb96c86`, equal in Figma and the repo.

## Sync of 2026-12-22 (Body bold weight)
Godwin: regular and bold body text looked too alike. In Figma `Body/body-lg-bold`, `-md-bold`, `-sm-bold` and `body-lg-bold-underline` now bind `weight/semibold` (Inter Semi Bold, 600) instead of `weight/medium` (500); `weight/medium` stays for the Code title and heading styles, and both weight descriptions say so. Full export through Figma Bridge (only those two variables and four styles differed; Figma returned the chunks in a different order), `npm run tokens` (647 emitted). Checksum 690 / `dc454a5`, equal in Figma and the repo.

## Sync of 2026-12-27 (Selected row)
One Theme variable added: `Control/surface-selected` (Brand50 light, Brand900 dark, set by Godwin by hand), the tint of a selected row in a card or list style Checkbox or Radio group. Drift: 1 added; 649 emitted, checksum 692 / `8b0d5d67`, equal in Figma and the repo.

## Sync of 2026-12-27 (Inline Picker width)
One Sizing variable added: `inline-picker/width` (256, alias of `unit/256`), the default width in Figma of the Inline Picker and its group, bound on all 12 variants. In code the row fills its container; only the story reads the token. Drift: 1 added; 650 emitted, checksum 693 / `50e7c858`, equal in Figma and the repo.

## Sync of 2026-12-31 (public descriptions)
Descriptions only, ahead of the Figma Community: 27 variables and 24 text styles (21 had none) say what the token is and when to use it, without names, dates or repo file pointers, and "Numeric Input Field" is now Pin Input (`figma.md`, File rules). Full export through Figma Bridge, compared record by record: no value, name, mode or count changed. `npm run tokens` (650 emitted). Checksum 693 / `55a6475c`, equal in Figma and the repo.
