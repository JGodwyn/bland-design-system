# Bland

Design tokens and accessible React components, rebranded per project from one color, in light and dark.

Bland is a personal design system reused across client projects: a Figma UI kit with a token pipeline, the `bland-ui` package on npm (MIT) and an agent skill. Neutral first, one brand color, and quiet by design: the project's content and its brand carry the personality, Bland keeps everything legible, consistent and accessible around it. This system is extracted from the `bland-ui` {{version}} source (commit `{{commit}}`).

## Using it in a project

```bash
npm install bland-ui
npx bland-ui brand "#ff5a1f" --fix --out src/brand.css
```

```ts
import 'bland-ui/tokens.css';
import 'bland-ui/fonts.css';
import 'bland-ui/base.css';
import 'bland-ui/styles.css';
import './brand.css'; // last: the project's brand, neutrals and fonts
import { Button } from 'bland-ui';
```

React 19 is a peer dependency. In this system's previews the whole library is one script, `window.Bland`, which carries its own React (`Bland.React`) and a `Bland.mount(element, node)` helper; the components' stylesheet includes Bland's full `tokens.css`.

## Content fundamentals

- **Plain words.** Write for a project's designer, not an engineer: say what a thing does and when to use it. No jargon in messages a person reads.
- **Sentence case** for every label, title and button. Buttons say the action ("Save", "Delete project"), never "OK" or "Submit".
- **No em dashes** in labels, descriptions or docs. Use a comma, a colon or two sentences.
- **Short labels, honest states.** "Saving", "Copied", "3 unread". A destructive action names what it destroys and whether it can be undone ("This removes the project and its files. You cannot undo it.").
- **Every name is spoken.** Icon-only buttons take an `aria-label`; decorative icons and avatars are hidden; status is never color alone (each status has its own icon).

## Visual foundations

**Color.** Three layers: primitives (`brand-*`, `neutral-*`, 13 steps each), Theme roles (`text-*`, `icon-*`, `surface-*`, `border-*`, `shadow-*`, plus a group per component) and scales. Components and project CSS use the roles, never the steps. A project changes its brand by overriding the 13 `brand-*` steps (and the 13 `neutral-*`, tinted toward the brand or pure gray) in `brand.css` at `:root`; every role follows. The default brand is blue: `brand-600` `#0062ff`.

- Page and panels: a gray page (`surface-sunken`) with white cards (`surface-raised`), or `surface-100` everywhere. `surface-sunken`, `surface-raised` and `surface-raised-hover` do not mirror in dark, so cards stay lighter than the page.
- Text: `text-bold` for headings and values, `text-subtle` for secondary text and placeholders, `text-minimal` for disabled. White text sits only on strong fills: use `text-on-color` on `surface-brand-strong` (`surface-brand` lightens in dark, where white on it is 2.7:1).
- Fields and small fills inside controls use `surface-field` (see-through, the brand's hue at 6%), so they read on any surface. A panel inside a panel or a table stripe uses `surface-alpha`.
- Status: info uses the brand; `danger` red, `success` green, `warning` amber, each with `-light` fills, borders and text roles. Danger primary labels stay white in dark (3.7:1) and success primary labels stay white in light (4.47:1), both deliberate.
- Charts: `chart-1` to `chart-8`, the brand then generated hues, 3:1 on the page and apart for color-blind readers. Components never use them.

**Dark mode.** `data-theme="light|dark"` on any element wins, so sections can nest; without it `prefers-color-scheme` decides. Neutrals mirror (0 to 950, 50 to 900…), tints become deep tones, solids move two steps lighter.

**Type.** Inter for text, Geist Mono for code; a project swaps them through `--font-body`, `--font-heading` and `--font-code`. Use the composites, with their letter spacing: `font: var(--type-body-md); letter-spacing: var(--type-body-md-letter-spacing)`. Display, Heading and Title are semibold 600; Body regular 400 with a `-bold` 500; Code regular, `-bold` 600. Body-lg (16/24) is the default reading size, body-md (14/20) for dense UI.

**Space, size, shape.** Spacing runs `space-3xs` 1 to `space-9xl` 256 on a 4/8 rhythm; controls are 24, 32, 40, 56 (`control-*`) and fields 32, 40, 48 (`input-*`). Radii `rad-xs` 2 to `rad-xl` 24 and `rad-rd` full. Every rounded corner has 100% corner smoothing: set `--bland-radius` and add `.bland-smooth` (a superellipse in Chromium, plain rounding elsewhere). Borders `stroke-sm` 1, icons `stroke-md` 1.5, focus `stroke-lg` 2.

**Depth.** Three elevations (`near`, `mid`, `far`), each an ambient and a key layer, in neutral and four tinted families. Tooltips near, menus mid, popovers, modals and sheets far.

**Focus and states.** `:focus-visible` only: a 2px `border-focused` ring, 2px out. States are rest, hover, pressed and disabled; disabled uses the disabled tokens, never opacity.

**Motion.** Durations `duration-xs` 125 to `duration-lg` 250 for UI; only Toast (`xl` 400) and Sidebar and sheets (`2xl` 500, `easing-drawer`) go longer. Enter and exit on `easing-out`, never `ease-in`. Nothing scales from 0 (start at 0.95 to 0.97 with opacity 0); presses scale to 0.97. Popovers open in `md` and close in `xs`. No motion for keyboard actions; every animation keeps only opacity and color under reduced motion.

**Overflow and layout.** Scrolling areas show an edge fade always and a scrollbar only while scrolling (`ScrollArea`); truncated text ends in an ellipsis, never a fade. Layouts are mobile first: `md` 768 for tablet, `xl` 1280 for desktop; the optional `.bland-grid` page grid runs 4, 6 and 8 columns. Text beside an icon or buttons centres on them while it is one line and aligns to its first line once it wraps.

## Iconography

Bland ships no icon pack: every icon prop takes any SVG, and `<Icon>` sizes it (12, 16, 20, 24) and colors it from `currentColor`. The design source is the Phosphor-based Icons page in Figma (32 grid, round caps, 1.5 stroke); the few icons the components need are in the Icons group here. Stroked packs such as Lucide get `stroke-md`; filled packs such as Phosphor React keep their own weight.

## Rules for using it

1. **No hardcoded values.** Every color, size, space, radius, stroke, shadow, type and motion value is a `var(--…)` token. If none fits, ask; do not invent one. `bland-ui/stylelint` enforces this in a project.
2. **Components before custom markup.** Check the components here before writing a styled `div`.
3. **The brand comes from the brand command** (`npx bland-ui brand`), on `:root`, imported last. Never edit Bland's own files.
4. The sections that follow go deeper: the page grid, motion, and the brand, component and CSS rules, each rule with a wrong and a right example.

## What this system holds

- Every token: colors, text styles, spacing, radius, stroke, shadows, breakpoints, the grid's column counts and all 171 sizes in three sections (controls, components, panels). Motion tokens are listed in the Motion section, since this page has no motion family; the type composites' line-height and letter-spacing variables live in the stylesheet only. Font files are the Latin subsets.
- Every public component, with a live preview built from the package source. Hooks and contexts (`useToaster`, `ButtonSizeContext`) and parts (Table cells, `CheckboxGroup`, `RadioGroup`, `Toaster`, `SkeletonGroup`, `ButtonGroupSeparator`) are documented on their parent's page.
- It is rebuilt from the repository after each release (`npm run design-system`), so edits made on this page are overwritten by the next release: change Bland in its repository instead.
