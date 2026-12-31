# Bland Design System

Bland is Godwin's personal design system: a Figma UI kit reused across client projects, being turned into code with a token pipeline and (later) a docs site. Figma is finished; this repo is the code side.

- Light and dark themes. A per-project brand color: a project overrides the 13 `--brand-*` steps (and the 13 `--neutral-*`, tinted toward its brand or pure gray) at `:root` and everything follows (`docs/brand.md`). Up to three extra project colors (charts, illustrations, its own UI) get 13 steps and light/dark roles each; Bland's components never use them.
- Inter for text, Geist Mono for code (a project sets its own through `--font-body`, `--font-heading` and `--font-code` in its `brand.css`), Phosphor icons, 100% corner smoothing on every rounded corner.
- One-person system (Godwin plus Claude). Keep process light: no review flow, no client-facing docs yet.

## Repo

```
docs/            long-form notes (docs/README.md is the index)
tokens/          raw Figma export and tokens.json (generated); deprecated.json by hand
src/tokens/      tokens.css (generated), shipped as bland-ui/tokens.css
src/styles/      fonts.css, base.css (reset, focus, smoothing, .bland-grid)
src/components/  one folder per component: <Name>.tsx, <name>.css, <name>.stories.tsx
src/icons/       Bland's own icons, exported from Figma
playground/      the docs site; #/raw/<id> is what Playwright screenshots
site/            the public site: landing page, 404, Cloudflare Pages files
tests/           Playwright: screenshots, axe checks, behaviour specs
scripts/         token build, drift check, lint rule, brand tool, release, manifest, skill
skill/           the agent skill shipped in the package (by hand)
releases/        each release's manifest
```

Everyday commands. Every other script, and the decisions behind them: **`docs/commands.md`**, read it before building, releasing or touching `scripts/`.

- `npm run docs`: the docs site at http://localhost:5180 (`npm run docs:stop` frees a stuck port). `npm run site`: the landing page on 5182.
- `npm run typecheck`, `npm run lint:css`, `npm test` (Chromium and WebKit): run before calling work done. `npm run test:update` re-baselines screenshots, only after an intended visual change.
- `npm run tokens`: regenerate `tokens.json` and `tokens.css`. `npm run tokens:drift`: compare with Figma.
- `npm run build`, `npm run test:package`: the package, and a smoke test of it. Publishing: `docs/release.md`.
- npm, not pnpm. Node 24 (`.node-version`). Package name `bland-ui`, MIT. Vite 8 library mode, TypeScript strict, React as a peer dependency.

**Building a component: follow `docs/components.md`.** To sync tokens from Figma, follow `docs/tokens.md` step by step. Never hand-edit generated files, or the Design System artifact (`docs/design-system.md`).

**Agent skill:** for any agent and for people, never one agent's features, and it teaches using Bland correctly, not how to design an app (Godwin 2026-12-03). When a decision in `docs/agent-skill.md` changes how a project uses Bland, update the matching `skill/` file in the same commit.

## Project logs — read and write these

Three append-as-you-go files at the repo root, the working memory this file is too short to hold:

- **`INTERFACE.md`**: every design and API decision settled in code (tokens, conventions, icons, overflow, motion, each component, the docs site). **Read it before building a component**; write to it the moment a decision is made.
- **`LEARNINGS.md`**: symptom → cause → rule for everything this project has been bitten by (Figma MCP limits, fonts, TypeScript 7, CSS, ports, parallel sessions). Read the section matching what you're about to touch; add an entry the moment something surprises you.
- **`EXECUTIONS.md`**: the steps taken, task by task, including dead ends. Append a section **during** the task, not reconstructed after. Side sessions append their own.

**`docs/agent-skill.md`** is the fourth: what a project's agent must know to use Bland (setup, colors, CSS rules, components), the raw material for the agent skill at the end of the project. Add a line there whenever a decision changes how a project uses Bland.

They merge with git's `union` strategy (`.gitattributes`): append, never restructure another session's section.

## Hard rule

**No hardcoded values in component code.** Every color, size, space, radius, stroke, shadow and type value is a `var(--…)` token. If no token fits, stop and ask; do not invent a value or a token.

## Sources of truth

| What | Owner | Rule |
| --- | --- | --- |
| Token values, styles, component visuals | [Figma file](https://www.figma.com/design/32J76yQH71a7sENjf60RqD/Bland-Design-System), key `32J76yQH71a7sENjf60RqD` | Read through Figma Bridge (below). Never hand-edit generated tokens in the repo. |
| Component behaviour, APIs, rules | This repo: `CLAUDE.md` + `docs/` | Figma descriptions stand alone and never point here (`docs/figma.md`, File rules). |
| Planning chats | claude.ai project "Bland design system" | Reads the repo via GitHub; keeps no copies. |

- **Figma access: Figma Bridge is the default** (Godwin 2026-12-15), for reading and editing. It is Godwin's own plugin plus a local server (`~/Code/figma-bridge`), with no API rate limit; use its `figma-bridge` skill. Don't use the Figma MCP, or ask Godwin to sign in to it, while his Figma subscription is lapsed. **When he says he has subscribed again, switch back to the MCP** and update this rule. Wherever the docs say `use_figma`, run the same script with `figma-bridge run script.js --file "<exact file name>"`; Godwin opens the file, starts the plugin and turns on Allow edits. Details: `docs/figma.md`, "Reaching Figma".
- The REST variables endpoint needs Enterprise, so variables are read with a script that returns JSON. For a component, read its bindings with a script and its look from an image export (or Godwin's **Export selection**).
- Every variable and component set has a description written for code. **Read descriptions before guessing intent.**
- Names starting with `_` (`_menu-item`, `_fade`, `_Spinner`, `_scrollbar`) are private building blocks, not public components.
- Build components from the component set and its description, never from screenshots alone.
- No Code Connect (Godwin's call). The component map (`docs/component-map.md`) replaces it.

## Token architecture

Three layers. **Components bind only to Theme or scale tokens, never primitives.** 678 variables in 12 collections (as of 2026-12-17), plus 15 elevation styles and 23 text styles. Primitives are not emitted to CSS, except the 13 brand and 13 neutral steps (`--brand-*`, `--neutral-*`), which exist only for a project's brand override (the lint keeps components off them), and the three font families `--font-body` / `--font-heading` / `--font-code`, which the text styles read so a project can swap its fonts.

- **Primitive, hidden:** `_Core Colors`, `_Functional Colors`, `_Units`, `_Typography`.
- **Semantic and component (Light, Dark):** `Theme`: `Text/`, `Icon/`, `Surface/`, `Border/`, `Shadow/`, `Scrollbar/`, `Fade/`, and one group per component.
- **Scale:** `Spacing`, `Corner Radius`, `Stroke`, `Effects`, `Sizing`, `Motion`, `Breakpoints`.

What each one holds, with values and dates: `docs/tokens.md`, "Collections". The values themselves: `tokens/tokens.json`.

### Export rules

Implemented in `scripts/build-tokens.ts`; CSS naming and the sync steps are in `docs/tokens.md`.

- Output is CSS custom properties (`--space-md`, `--surface-100`, …). Dark mode redefines the Theme variables only. No Tailwind theme.
- In components, use the composites: `font: var(--type-body-md)`, `box-shadow: var(--elevation-neutral-mid)`.
- Resolve alias chains to final values. Theme tokens alias primitives in both modes.
- Component tokens alias primitives directly, never another component's tokens (so they can diverge). Sole exception: `Badge/*` aliases `Indicator/*` on purpose.
- Alpha primitives are stored as `{color: alias, opacity: N}`. Resolve to the source color at that opacity.
- **Do not export `Fade/*-clear`** (Figma-only drawing aids).
- Export every variable's description alongside its value.
- Elevation: 15 styles `Elevation/{neutral,brand,danger,success,warning}/{near,mid,far}`, each an ambient + key layer. Geometry from `Effects`, color from `Shadow/{family}-{ambient,key}`. In code each is **one `box-shadow` variable** whose color switches in dark mode.
- Text styles: Display, Heading, Title, Body (incl. `-bold`, `-underline`), `Code/*` in Geist Mono. Each is a `font` shorthand (`--type-body-md`) plus `--type-body-md-line-height` and `--type-body-md-letter-spacing`; set the letter spacing beside the `font`. The family is a role token: `var(--font-body)` in Body, `var(--font-heading)` in Display, Heading and Title (it is `var(--font-body)` until a project sets it), `var(--font-code)` in `Code/*` (Godwin 2026-10-30: named by role so any font fits, Title counts as a heading). These three family tokens are the only font tokens (Godwin 2026-10-29, reversing the earlier no-`--font-*` rule, so a project can swap its fonts in `brand.css`; `docs/brand.md`, "Fonts"). Still no `--font-size-*`, `--font-weight-*`, `--line-height-*` or `--letter-spacing-*` tokens. Components keep using the `--type-*` composites. Body `-bold` styles are `weight/semibold` (600) like Title, Heading and Display, one clear step above Regular (Godwin 2026-12-22; they were `weight/medium` 500, too close to 400); `weight/medium` is left to the Code title and heading styles. `weight/semibold` (Inter "Semi Bold") and `weight/mono-semibold` (Geist "SemiBold") are both real: the families spell the style differently.
- Naming: size steps follow value order (`xs` < `sm` < `md` < `lg`). Variant values lowercase; property names capitalized.

## Decisions code must follow

- **Dark mode switch (Godwin 2026-10-27): both.** `data-theme="light|dark"` on any element wins (nested sections work); without it `prefers-color-scheme` decides. This is how `tokens.css` is generated; a project's theme toggle sets `data-theme` on `<html>`.
- **Dark mode:** Neutral mirrors (0↔950, 50↔900, …); color tints (50–300) become deep tones; color solids (400+) move two steps lighter. `surface-sunken` / `surface-raised` / `surface-raised-hover` don't mirror (a gray page with white cards stays darker than its cards in dark; Godwin 2026-11-02, `INTERFACE.md`). Parts that are white in light use `surface-raised`; fields and small fills inside controls use `surface-field` (see-through, so they read on any surface; Godwin 2026-11-02; Brand950 at 6% in light and Brand50 at 6% in dark since 2026-11-23, so fields carry the brand's hue, `INTERFACE.md`); any other area that should sit one step apart from whatever it is on (a panel in a panel, a table stripe) uses `surface-alpha` / `-alpha-hover`, same values, kept separate (Godwin 2026-11-20). Toggle knob is white in both modes. Danger primary Badge/Indicator label stays white in dark (3.7:1, deliberate). Success primary Badge/Indicator label stays white in light (4.47:1, deliberate, decided 2026-10-18). An inset Slider's value stays white in dark over its Neutral500 fill (4.17:1, deliberate, decided 2026-12-22). A secondary danger Toast's red label on its light fill is 4.32:1 in light (deliberate, decided 2026-12-22).
- **Focus:** `:focus-visible` only, never a state or prop. 2px ring (`stroke-lg`) in `Border/border-focused`, offset 2px. Figma's `👀 Focused` boolean is dropped in code.
- **States:** rest, hover, pressed (where relevant), disabled. Selected and checked are their own props.
- **Slots:** Figma `🧩` slots map to `children` or named slot props.
- **Prop names:** strip Figma prefixes (`👀` boolean, `✏️` text, `🌟` instance swap, `🧩` slot).
- **Corner smoothing:** components set `--bland-radius` to the Figma radius and add `.bland-smooth`, which draws twice that radius with `corner-shape: superellipse(2)` (Figma's 100% smoothing spreads the curve over 2× the radius; tuned 2026-10-18). Safari/Firefox fall back to plain rounding at the Figma radius; that is accepted.
- **Icons (decided 2026-10-17):** Bland ships no icon pack. Every icon prop takes any SVG as a React node; Bland sizes it from `icon/*` (12, 16, 20, 24) and colors it through `currentColor` from the matching `Icon/*` token. Stroked icons (the Figma set, Lucide) get `stroke-sm` (1) up to `icon/sm` (16) and `stroke-md` (1.5) from 20, so small ones don't look bulky (Godwin 2026-12-22; the icon slot does it from its size, components never set it; only Avatar's placeholder from xl draws at 2); filled packs (Phosphor React, any weight) keep their own weight. The design source is the Phosphor-based Figma Icons page; the few icons Bland needs internally (spinner, caret, close, check) are exported from it into `src/icons/` as components need them. Details in `docs/components.md`.
- **Overflow:** every overflowing scroll area shows **both** a scrollbar (thumb `Scrollbar/thumb`, width `scrollbar/width`) and an edge fade. **The scrollbar shows only while the area scrolls** (Godwin 2026-10-22): it appears on scroll, stays while held or under the pointer, and fades out over `duration/md` once scrolling has stopped for `duration/scrollbar-hide-delay` (1000); the fade is always there. The fade is a real `mask-image: linear-gradient(...)` on the scroll container, transparent only on edges with hidden content, length `fade/md` (32) by default or `fade/sm` (16), updated on scroll; a focused item scrolls clear of it. (Figma's surface-colored overlay is only a workaround.) In code every fade uses the shared `.bland-scroll-fade` class; don't write another mask. Scrolling in Figma today: Menu, Calendar month/year, Sidebar, Code snippet, Text Area. Table, Modal body and chat list follow the same rule if they scroll in code. **Exceptions, fade alone with no scrollbar:** tab rows (Section, Pill, File tab) scroll sideways (Godwin 2026-10-19; a vertical wheel scrolls them sideways), and the Sidebar's list (Godwin 2026-10-20).
- **Disabled:** disabled states use the disabled color tokens (`Button/*-disabled`, `Toggle/*-disabled`, `Control/checked-disabled`). No opacity, and no opacity token; the lint rejects `opacity` on disabled selectors.
- **Page grid** (Godwin 2026-10-28): optional `.bland-grid` in `base.css`. Column width and gutter set the design, margins are what is left: 4 / 6 / 8 columns (mobile, `md`, `xl`) whose width is the widest multiple of 8 inside a minimum margin (space-lg, space-2xl, space-6xl), gutters space-sm then space-lg, desktop columns at most 128, 144 from `2xl`, 160 from `3xl` (`Layout/max-width-sm/md/lg`), centred; `--bland-grid-margin` raises or lowers the minimum (landing page, dashboard); children span `--span` / `--span-md` / `--span-xl`; `data-inset` for nested grids. Figma has nine matching grid styles (Mobile, Tablet and Desktop sm/md/lg) on every Screen templates variant; the Dashboard styles were removed (`docs/grid.md`).
- **Layout:** mobile-first. Base styles are mobile, `breakpoint/md` (768) is the tablet layout, `breakpoint/xl` (1280) the desktop layout; `sm`, `lg`, `2xl` and `3xl` are for component-level tweaks (the page grid also widens at `2xl` and `3xl`). Media queries use `min-width` on a breakpoint value only (`var()` does not work there; the lint holds the list). `--breakpoint-*` exist for JS (`matchMedia`, Floating UI).
- **Motion:** details and reasons in `docs/motion.md`.
  - Durations and easings are Motion tokens only. Never `ease-in` on UI; entering and exiting use `easing/out`.
  - UI motion stays at or under `duration/lg` (250). Only Toast (`xl`) and Sidebar/sheets (`2xl`, with `easing/drawer`) go above. Loading spinners rotate continuously at `duration/spin` with `easing/linear`; typing dots wave continuously at `duration/typing` with `easing/in-out`.
  - Don't animate keyboard-initiated actions or anything used hundreds of times a day.
  - Never scale from 0: start at 0.95 to 0.97 with opacity 0. Popovers, dropdowns and tooltips scale from their trigger; modals stay centered.
  - Press feedback: `scale(0.97)` on `:active`, `duration/sm`, `easing/out`.
  - Exit along the same path as the entrance, quicker: popovers close in `duration/xs`, open in `duration/md` (Godwin 2026-10-27).
  - Every animation has a `prefers-reduced-motion` fallback: keep opacity and color, drop transform motion.
  - Gate hover motion behind `@media (hover: hover) and (pointer: fine)`.
  - Name exact properties, never `transition: all`.
  - Stagger lists 30 to 80ms per item. No stagger token until a component needs one.
- **First-line alignment** (Godwin 2026-10-27): text in a row with an icon, buttons or other items is centred with them while it is one line, and everything stays at the top (lined up with the first line) once it wraps. `align-items: flex-start` plus a half-the-difference offset on the shorter items, never `align-items: center` on a row whose text can wrap. Recipe in `docs/components.md` (CSS).
- **Truncation is not overflow:** truncated text always ends in an ellipsis, never a fade.
- **Tooltip placement:** Floating UI names (`top-start` … `right-end`).
- **Writing:** descriptions and docs never use em dashes.

## Code stack

Raw build: plain CSS on token variables (decided 2026-10-17: plain classes, not CSS Modules). Classes are `bland-<component>`, variants are data attributes (`data-size`, `data-type`), parts are `bland-<component>__<part>`. **No Tailwind, no shadcn.**

- **Raw HTML components:** Button, Button Group, Badge, Indicator, Chip, Avatar, Alert, Banner, Toast, Progress, Breadcrumb, Table, Empty State, Accordion (`<details>`), Toggle, Checkbox, Radio (native inputs).
- **React Aria for behaviour only** (keyboard, focus, screen reader); all styling is Bland CSS: Dropdown/Menu, Modal, Tooltip, Tabs, Slider, Date and Time pickers, Pagination input. Chosen over Radix and Base UI for focus handling and date components.
- **Positioning:** Floating UI for Tooltip and Dropdown. Native `<dialog>` and `popover` are fine where they fit; don't rely on CSS anchor positioning yet.
- **Framework:** React (confirmed 2026-10-16). It's the standard for design systems and React Aria requires it. Tokens stay plain CSS, so non-React client projects can still use them.
- **Lint:** Stylelint with a strict-value rule rejects any color, size, space, radius, stroke, shadow or font value that is not `var(--…)`. Each error names the token to use and why, so an agent can fix it in one pass. Set this up before building components.

## Workflow

1. Godwin changes a token, style or component in Figma.
2. Token sync: read variables through Figma Bridge, write token JSON into the repo, regenerate CSS, as one commit/PR whose diff shows exactly what changed.
3. Components pick it up because they only read tokens.
4. A decision made while coding goes into `docs/` or this file **in the same commit**, with its reason and date. If it changes what a component is or how to use it, update the matching Figma description too, in plain words: no names, dates or repo file pointers, because the file is going public on the Figma Community (Godwin 2026-12-31; `docs/figma.md`, File rules).
5. Changing a component means updating its row in the component map in the same commit.
6. Renaming or removing a published token, prop or component follows the deprecation policy (`docs/release.md`, "Deprecation"): the old name keeps working, with a warning, for one minor version. A token sync that drops or renames a variable stops and asks first.

A drift-check script compares Figma variables with repo tokens and reports differences (optionally as a weekly scheduled task).

## Component map

**`docs/component-map.md`**: for each component, its Figma set, code import and Figma property to prop mapping, with the decisions behind them. Before touching a component, read its row (`grep -n '^| Toggle' docs/component-map.md`), not the whole file. Update the row in the same commit as the change.

## Progress tracker

Godwin follows progress in the [Bland Build Tracker](https://claude.ai/code/artifact/6bcbb578-c0e8-411f-a75c-966e611e0134), a Claude Doc that both of you edit. **Keep it current as you work**, with the Claude Docs tools (read the doc first; Godwin's edits win):

- **Where we are:** one short paragraph, rewritten when the state changes.
- **Needs your call:** open decisions and Godwin's tasks as a checklist. When Godwin answers one, apply it in the repo, record it here or in `docs/`, and remove it from the list.
- **Next up:** the next few tasks in order.
- **Checklist:** every task by phase. Tick it when it's done.
- **Log:** one row per meaningful step (a merge, a sync, a decision), newest first.

The doc shows status; `docs/roadmap.md` and the component map stay the source for scope.

**Audit findings live in a second doc, the [Bland Audit Tracker](https://claude.ai/artifact/823kGkGnk4eBSmEJ7cdNDX)** (Godwin 2026-11-03), separate from the build: one row per finding with severity, owner and a status (Open, In progress, Done, Won't fix). Not every finding gets fixed; a Won't fix row says why in its Why cell. When you work on a finding, set its status there; the report behind it is `docs/audit-2026-11-03.md`. A later audit adds its findings as new rows and a score column.

## Roadmap

Open items only, in order; done items and dates are in `docs/roadmap.md`. Tick or add items in both.

- [ ] Repo + sync setup. Done: git repo on GitHub (public since 2026-11-10, [JGodwyn/bland-design-system](https://github.com/JGodwyn/bland-design-system)), `docs/` seeded, handoff archived. Handoff files merged and archived (2026-10-29). Left: connect it to the claude.ai project and delete the two `claude/bland-handoff*.md` files there (Godwin).
- [ ] Weekly drift check on a schedule (optional): it needs the Figma MCP (Figma Bridge only works while Godwin has the file and plugin open), so it would be a scheduled Claude task once he subscribes again.
- [ ] Before the docs site goes live: review its copy (Godwin 2026-10-27): plain words a project's designer understands, no jargon messages (the chart check's ΔE and color-vision terms were the trigger).

## Open questions (ask Godwin, don't assume)

None open (2026-10-29).

## Pending context to merge into `docs/`

Nothing left (2026-10-29). Both claude.ai handoff files and the original Claude Code handoff are archived in `docs/archive/`, merged into `docs/figma.md` and `LEARNINGS.md`; this repo is the only source. The [Figma audit doc](https://claude.ai/code/artifact/8aba9baf-ab27-4b44-b98b-133ba5093546) is history.
