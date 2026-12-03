# Agent skill notes

Raw material for the agent skill: what an agent needs to know to build a project's UI with Bland. Add to it the moment something is settled that a project's agent (not an agent working on Bland itself) must follow. Short rules, each with where the detail lives. This file is not the skill: the skill is `skill/` (shipped as `dist/skill/` since 2026-11-21, `dist/skills/bland-ui/` since 2026-12-03 so `npx skills sync` finds it), written from this file. When you add a rule here, put it in the matching skill file in the same commit (`SKILL.md` for the rules every task needs, `references/setup.md`, `css.md` or `using-components.md` for the rest, and a wrong and right example in `rules/css.md`, `components.md` or `brand.md` when it's easy to get wrong; a search for it in `checklist.md` when one can catch it); component props are generated, so don't copy them. The skill covers using Bland correctly, never how to design an app (Godwin 2026-12-03: no layout recipes or required patterns; Bland ships no blocks), and it is for any agent and for people (Godwin 2026-12-03). Check a change with the prompts in `evals/skill/`.

## Setup in a project

- Install with `npm install bland-ui` (the product is Bland; the npm name is `bland-ui`, published 2026-10-30). Needs React 19. Import `bland-ui/tokens.css`, `bland-ui/fonts.css`, `bland-ui/base.css`, `bland-ui/styles.css`, then the project's `brand.css`: the override comes after Bland's tokens (`docs/brand.md`, README). Components: `import { Button } from 'bland-ui'`. MIT license.
- The skill itself (2026-12-03): `npx skills sync -y` links `node_modules/bland-ui/dist/skills/bland-ui` into `.agents/skills/` and each installed agent's folder, so it follows upgrades; without the skills CLI, copy that folder. For any agent and for people reading it (Godwin 2026-12-03).
- Fonts: Inter and Geist Mono ship self-hosted in `src/styles/fonts.css`; base reset and helpers in `base.css`.
- Changing fonts (2026-10-29, roles 2026-10-30): three tokens on `:root` in `brand.css`, `--font-body` (Body styles), `--font-heading` (Display, Heading, Title; it is `var(--font-body)` until set, so one font needs only `--font-body`) and `--font-code` (Code). `npx bland-ui brand "#hex" --font-body "Söhne" --font-heading "Lora" --font-code "…"` writes them. Load the font files yourself (an `@font-face` per weight: body 400/500, heading 600, code 400/500/600) and skip `bland-ui/fonts.css` if every font is replaced. Every `--type-*` style follows; sizes, line heights and letter spacing stay Bland's. Never set a family in project CSS beside a text style; never redefine the tokens anywhere but `:root` (`docs/brand.md`, "Fonts").
- Trying fonts first (2026-10-30): the docs site's Brand theme page, Fonts tab, offers six self-hosted fonts for body and heading (Inter, Geist, DM Sans, Source Serif 4, Lora, Playfair Display) and, from 2026-10-31, four for code (Geist Mono, JetBrains Mono, Fira Code, IBM Plex Mono), and applies the pick to every docs page. Its How to use tab gives the `--font-*` lines, the `npm install @fontsource/<name>` line and the CSS imports for the weights Bland uses (body 400/500, heading 600, code 400/500/600). Keep `bland-ui/fonts.css`: it loads Inter and Geist Mono.
- Theme (Godwin 2026-10-27: both ways): `data-theme="light|dark"` on any element wins; without it `prefers-color-scheme` decides. Nested `data-theme` sections work. A theme toggle sets `data-theme` on `<html>` (and removes it to follow the system again); don't add a class or a second set of dark styles.

## Brand and colors

- A project's brand is 13 `--brand-*` steps and 13 `--neutral-*` steps at `:root`, from Bland's generator, never by hand (2026-11-21 skill test: hand-made steps came close and were wrong). Two ways in, same CSS (Godwin 2026-11-21): the user gives a brand color, so the agent runs `npx bland-ui brand "#hex" --fix --out src/brand.css` (the command ships in the package since the release after 0.3.1); or the user pastes the Brand theme page's CSS, which goes into `brand.css` as is. Fonts can also be written by hand. Never edit Bland's tokens to rebrand.
- To show another brand in one area only (a theme preview, an illustration), set its `--brand-*` steps and `data-theme="light"` (or `"dark"`) on the same element: the theme rule recomputes Bland's roles from that element's steps. Steps alone on a nested element change nothing, since the roles are computed at `:root` (2026-11-07, landing page; `LEARNINGS.md`).
- The entered color lands unchanged on the step its lightness belongs on; Fix contrast moves the other steps only. Never change a project's brand color to clear a contrast miss; a miss on that color's own step is the project's to keep or answer with another color.
- To change fonts in one area only, set `--font-body` and `--font-heading` on an element with `data-theme="light"`, and put a dark `data-theme` on an element inside it if the area is dark: the text styles are computed only in the light theme rule, so fonts set on a dark element alone change nothing (2026-11-09, landing page; `LEARNINGS.md`).
- Up to three extra colors (`--extra name=#hex`), for the project's own UI: charts, illustrations, a section, a tag. Bland's components never read them.
- A new extra's default color is the next one in harmony with the brand (complement, then the square); pass a hex to choose your own.
- **Use roles, not steps.** Brand: Bland's Theme tokens (`--surface-brand`, `--text-brand`, …). Extras: `--name-surface`, `-surface-strong`, `-surface-light`, `-text`, `-icon`, `-border`, which switch in dark mode. Raw steps (`--name-600`) are the same in both modes: only for something meant to look identical in light and dark.
- White text goes on `-surface-strong`, never `-surface` (it lightens in dark).
- **Charts:** series use `--chart-1` … `--chart-8` in order (series 1 = `--chart-1`, the brand), never cycled; past eight, fold into Other or split the chart. They switch in dark mode and hold 3:1 on `--surface-100`; keep a legend, and label series directly when the check warns. Meaning (good/bad) uses danger/success/warning tokens instead. Bland's components never use chart tokens.
- To use a specific color for a chart series, pick it on the Brand theme page (Chart colors) or regenerate with `npx bland-ui brand "#hex" --chart N=#hex` rather than editing `--chart-N` by hand, so it gets a dark value and the check runs (other series are unchanged); then `check brand.css`.
- **Gray page with white cards:** the page is `--surface-sunken`, the cards `--surface-raised` (hover `--surface-raised-hover`). Not `--surface-200` under `--surface-100`: those mirror, so in dark the page would turn lighter than its cards. A white page keeps `--surface-100`; a recessed area on it (a well, a demo stage) is `--surface-sunken` with a border.
- **Fields and small fills on your own parts:** use `--surface-field` (hover `--surface-field-hover`), not `--surface-200`. It is see-through (the brand's 950 step at 6% in light, its 50 step at 6% in dark, since 2026-11-23), so it reads on the page, a card or a modal. A white part of your own (a tag, a toolbar) on the page uses `--surface-raised`, so it lifts in dark instead of turning black.
- **An area one step apart from what it sits on** (a panel inside a panel, a table stripe, inline code): `--surface-alpha`, hover `--surface-alpha-hover`. One token works on any neutral background because it is see-through (darker in light, lighter in dark). One layer only, never on brand or status fills. Since 0.2.1.
- **Borders on your own form parts:** a text field of your own takes `--border-input` (soft: about 1.6:1 light, 2:1 dark; the label and fill mark it too). A checkbox-like box or anything whose outline is the whole control takes `--control-border`, which keeps 3:1. Since 0.3.0.
- To recolor a Bland component in one area, override that component's tokens on a wrapper: `.promo { --button-brand-primary-rest: var(--accent-surface-strong); }`.
- After a hand change to the colors, re-check them: `npx bland-ui brand check src/brand.css`; it warns, never blocks.

## Writing project CSS

- Every color, size, space, radius, stroke, shadow, type value, duration and easing is a `var(--…)` token; the Stylelint rule `bland/use-tokens` names the token to use (`docs/lint.md`).
- Components bind only to Theme or scale tokens, never `--brand-*` / `--neutral-*` primitives.
- Type: `font: var(--type-body-md)` plus `letter-spacing: var(--type-body-md-letter-spacing)`.
- Shadows: `box-shadow: var(--elevation-neutral-mid)` (also brand, danger, success, warning).
- Rounded corners: set `--bland-radius` and add `.bland-smooth`.
- Scroll areas: `ScrollArea` or `.bland-scroll-fade`, never a custom mask. Truncated text ends in an ellipsis, never a fade.
- Media queries: `min-width` on the breakpoint values only, mobile first.
- Page layout (optional, `docs/grid.md`): `class="bland-grid"` on the main container gives 4 / 6 / 8 columns per breakpoint whose width stays on the 8 grid, spacing-token gutters, and margins that take what is left (never set a margin as the design: set `--bland-grid-margin`, the minimum, higher for a landing page or lower for a dashboard, inside your own media query); place children with `--span`, `--span-md`, `--span-xl` (a child with none fills the row); `data-inset` for a grid inside a card or beside a Sidebar. Set `row-gap` yourself with a space token. Don't hardcode column counts or a page max width: use `--layout-columns-*` and `--layout-max-width-sm`, `-md`, `-lg`.
- Motion: tokens only, `easing/out` for enter and exit, at most `duration/lg` for UI, reduced-motion fallback, no animation on keyboard actions (`docs/motion.md`).
- Focus: `:focus-visible` ring only (`.bland-focus-ring`).

## Using components

- The component map in `CLAUDE.md` is the prop reference (Figma name → prop); the docs site shows each with live props.
- Phones: Bland's components fit 320px wide; DateRangePicker stacks its fields below 640. Give wide content (Table, code) its own sideways scroll and never let the page scroll sideways; in a CSS grid that means `minmax(0, 1fr)` columns.
- Copy buttons (CodeSnippet, CodeText) work on plain-http pages too (a fallback), so a phone on the LAN can copy.
- Icons: Bland ships none for the project; pass any SVG (Phosphor React recommended). Icon-only controls need `aria-label`.
- Variants are props (`size`, `emotion`, `type`), never class overrides. Defaults: most sizes default to sm or md; check the map.
- Routers: links take `renderLink` (Link, Breadcrumb, TabBar, Sidebar, Pagination, ListItem, Logo).
- Text links: use `Link`, never a styled `<a>`. Inside running text leave `size` off (it takes the text's font) and keep `underline="always"`; links on their own get a `size` and may use `underline="hover"`; `color="inherit"` for footers, legal text and brand fills. `target="_blank"` adds the external mark by itself.
- Sidebar peek: the minimized rail opens over the page, past its own box, so no ancestor may clip it (`overflow: hidden`) narrower than `--sidebar-width`.
- `Logo` is the Bland logo (logomark and drawn wordmark), not a slot for a project's name: a project with its own name renders its own logo. `mono` for one color, `color="on-color" mono` on brand fills, `mark={false}` for the wordmark alone. `children` was removed in 0.3.0.
- `Sheet` for a panel from a screen edge (details, editing, filters, phone navigation): `side="end"` (default) / `"start"` / `"bottom"`, logical, so they flip in right-to-left pages; `floating` detaches it. Same title, description, `children`, `actions` and open props as Modal. Use Modal for a decision that needs an answer.
- `Popover` for a small panel beside the element that opened it (a profile, Share, a few filters): not modal, closes on a press outside or Escape. Pass the opener as `trigger`; title and actions are off until passed, use sm Buttons in `actions`. Use Menu for a list of actions, Modal for a decision.
- Modal and Sheet bodies have one slot, `children`; Modal's `top` was removed in 0.4.0.
- Sidebar look: `selectedStyle="raised"` (a white current row with a small shadow) instead of the brand tint; `floating` floats the panel space-sm off the screen edges (its box grows by that); `border={false}` drops the edge on a gray page. Breadcrumb `size` lg / md / sm follows Link's sizes.
- Sidebar logo: pass `top` as `({ rail }) => rail ? <Mark /> : <Logo />` when the product has a logo mark; a plain `top` hides in the rail and the expand button takes its place.
- Loading: `Skeleton` in place of the content (`type` = the text style the real text uses, `shape="circle" size` = the Avatar size, `shape="rect"` with the image's height), inside one `SkeletonGroup` per loading region (it carries `aria-busy` and the single "Loading" announcement; set `loading={false}` and render the content when it arrives). Never put `aria-busy` or a Loading text on each skeleton.
- Loading with no known layout or length: `<Spinner>` (`type` ring or spokes, `size` xs to 2xl, `color`), with `label` saying what loads and `showLabel` to show it; `decorative` inside a loading Button or an `aria-busy` region. Known progress is a ProgressBar.
- Steps of a flow: `<ProgressWizard steps current>`. A list of steps down the side of a page (checkout, onboarding) is `orientation="vertical"`; a horizontal wizard with more than three steps should be `orientation="auto"` so it stacks on phones (below 768px). It shows progress only; the page holds each step's form.
- Disabled uses the disabled tokens, never opacity.
- Left to right only: right-to-left (RTL) layouts are not supported yet (Godwin 2026-11-03). Don't promise an RTL page with Bland; Toggle and Slider are known not to mirror.
- Deprecated names (`docs/release.md`, "Deprecation"): an old token name, prop or component keeps working for one minor version, with a console warning in development for props and components. When the CHANGELOG or a warning names a replacement, switch to it in the same upgrade; never add new uses of a deprecated name.
- ChatBubble audio: the project owns the `<audio>` element and its playback; the bubble only draws it (`playing`, `onPlayingChange`, `progress`, `duration`). Wire play/pause and progress to the project's own player.

## Open

- Whether the package ships the token lint rule (`bland/use-tokens`) for projects: not now (Godwin 2026-11-21).
- The brand command stays in the Bland repo; projects use the docs site's Brand theme page.
