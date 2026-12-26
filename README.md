# Bland

Design tokens as CSS custom properties and accessible React 19 components built on them. One package, rebranded per project from one color (13 brand steps, and neutrals tinted toward it), in light and dark. Docs and live examples at [blandui.com](https://blandui.com).

Made by Godwin for client work, MIT licensed, free for yours.

- Inter for text, Geist Mono for code, self-hosted; a project can set its own body, heading and code fonts (`--font-body`, `--font-heading`, `--font-code`).
- Every component value is a token: rebranding or theming never touches component CSS.
- React 19, React Aria for keyboard and screen reader behaviour, Floating UI for positioning.
- Left to right only: right-to-left (RTL) layouts are not supported yet.

## Install

Bland is published on npm as `bland-ui`:

```bash
npm install bland-ui
```

pnpm, Yarn and Bun work too: `pnpm add bland-ui`, `yarn add bland-ui`, `bun add bland-ui`. Yarn 2 and later keep packages out of `node_modules` by default, where `skills sync` looks for Bland: set `nodeLinker: node-modules` in `.yarnrc.yml` to use it. Every step, for Vite and Next.js, is on the [Installation page](https://blandui.com/docs/#/installation).

Peer dependencies: `react` and `react-dom` 19. Components take `ref` as a prop, which React 18 does not pass through.

## Load the CSS, in this order

```ts
import 'bland-ui/tokens.css';  // every token, light and dark
import 'bland-ui/fonts.css';   // Inter and Geist Mono (skip it if the project loads them, or its own fonts)
import 'bland-ui/base.css';    // light reset, page defaults, focus ring, corner smoothing, scroll fade
import 'bland-ui/styles.css';  // every component's CSS
import './brand.css';       // the project's brand override, last
```

The stylesheets are plain CSS. `fonts.css` imports the font files from the `@fontsource` packages Bland depends on, so it needs a bundler that resolves CSS `@import` from `node_modules` (Vite, webpack, Next.js, Parcel all do). Without a bundler, link `tokens.css`, `base.css` and `index.css` (the file behind `bland-ui/styles.css`) from `node_modules/bland-ui/dist/` and load the fonts yourself.

## Use the components

```tsx
import { Button, TextInput, Tooltip } from 'bland-ui';

export function Form() {
  return (
    <>
      <TextInput label="Name" placeholder="Ada Lovelace" />
      <Tooltip text="Saves the draft">
        <Button emotion="brand" type="primary">Save</Button>
      </Tooltip>
    </>
  );
}
```

Icons are any SVG passed as a React node (Phosphor, Lucide, your own); Bland sizes and colors them. Every component, its props and its variants are on the docs site.

## For your AI agent

Bland ships an agent skill with the package: what a coding agent needs to build UI with Bland: the stylesheet order, the no-hardcoded-values rule, which token to use for what, the brand override, and every component's props, generated from the code at each release so it matches the installed version. It works with any agent that reads skills (Codex, Cursor, Copilot, Claude Code, OpenCode and others), and people can read it too: it is plain Markdown in `node_modules/bland-ui/dist/skills/bland-ui/`.

After installing Bland, link it into your project with the [skills CLI](https://github.com/vercel-labs/skills) (Node 22.20 or later):

```bash
npx skills sync -y
```

It puts the skill in `.agents/skills/bland-ui` and links it into the folder of each agent it finds. The link points into `node_modules`, so the skill updates whenever you upgrade Bland. To keep it linked on every install, add the CLI as a dev dependency (`npm install -D skills`) and `"prepare": "skills sync -y"` to your `package.json` scripts.

Without the skills CLI, copy the folder to where your agent reads skills, and again after each upgrade:

```bash
mkdir -p .agents/skills && cp -R node_modules/bland-ui/dist/skills/bland-ui .agents/skills/bland-ui
```

Every token also ships as data, with its light and dark value and a description of where to use it: `node_modules/bland-ui/dist/tokens.json` (`import tokens from 'bland-ui/tokens.json' with { type: 'json' }`). The same descriptions are comments in `tokens.css`.

For tools that track Bland across versions, `bland-ui/manifest.json` lists every token, export, component prop and icon in this version with a fingerprint each, and `bland-ui/changes.json` says what was added, removed or changed since the release before, including anything that may break a project.

## Token lint (optional)

Bland ships a [Stylelint](https://stylelint.io) config that holds your CSS to Bland's tokens: a hardcoded color, size, space, radius, shadow, type value, duration or easing is an error that names the token to use (`padding: 16px` → `var(--space-lg)`). It reads the tokens of the version you have installed.

```bash
npm install -D stylelint
```

```json
{ "extends": ["bland-ui/stylelint"] }
```

Put that in `.stylelintrc.json` and run `npx stylelint "src/**/*.css"`. Your `brand.css` is skipped. Adopting Bland in an existing project? Lower it to warnings while you move over: `"rules": { "bland/use-tokens": [true, { "severity": "warning" }] }`. For a single deliberate exception, `/* stylelint-disable-next-line bland/use-tokens -- reason */`. Stylelint is an optional peer dependency: projects that don't lint install nothing more.

## Your brand

Bland ships blue. A project brings its own color by overriding the 13 `--brand-*` steps (and the 13 `--neutral-*` steps, tinted toward the brand) at `:root`; every brand-colored token follows in light and dark.

The 13 steps are worked out from one color, so make them with a tool rather than by hand. Both give the same CSS:

- **The Theming page on the docs site** (https://blandui.com/docs/#/brand): pick the color, check contrast, try fonts, then copy the CSS into your `brand.css`.
- **Or the `bland-ui` command that comes with the package**, which writes the file (your agent can run it too: tell it your brand color):

```bash
npx bland-ui brand "#ff5a1f" --fix --out src/brand.css
```

- `--neutrals full|subtle|none`: grays tinted toward the brand (default), half as much, or pure gray.
- `--fix`: moves other steps until the brand's contrast pairings pass. The color you entered never moves.
- `npx bland-ui brand check src/brand.css`: re-checks an override after a hand edit. It warns, never blocks.
- `npx bland-ui info`: what your project's Bland setup is (version, stylesheets and their order, your `brand.css` and what it sets) and anything wrong with it, CSS left over from a Vite or Next.js starter included. With Yarn, run `yarn bland-ui info`. `--json` for an agent.
- `npx bland-ui` alone lists every option. In a clone of the Bland repo, `npm run brand -- generate …` is the same tool.

Load `brand.css` after Bland's CSS and keep it on `:root`, not on a nested element.

### Extra colors

Up to three more colors for the project's own UI (charts, illustrations, a section, a tag). Bland's components never use them. Add them on the Theming page (Extra colors), or with the command:

```bash
npx bland-ui brand "#ff5a1f" --extra accent=#7c3aed --extra chart --out src/brand.css
```

Each gets 13 steps (`--accent-0` … `--accent-1000`) and six roles that switch in dark mode: `--accent-surface`, `-surface-strong` (the one that carries white text), `-surface-light`, `-text`, `-icon`, `-border`. Use the roles; the raw steps look the same in both modes. An extra with no color takes the next one in harmony with the brand.

### Your fonts

Every text style reads one of three family tokens, named by what the text does, so any font fits (serif, sans or anything else):

| Token | Text styles | Bland's font |
| --- | --- | --- |
| `--font-body` | Body | Inter |
| `--font-heading` | Display, Heading, Title | the body font (`var(--font-body)`) until you set it |
| `--font-code` | Code | Geist Mono |

Write them yourself in `brand.css`, on `:root`; no tool needed. Every component follows. One font for all text: set `--font-body` alone, and headings follow it. A separate heading font: set `--font-heading` too. Set only the ones you change.

```css
/* brand.css */
:root {
  /* … brand and neutral steps … */
  --font-body: "Söhne", system-ui, sans-serif;
  --font-heading: "Lora", Georgia, serif;
  --font-code: "Berkeley Mono", ui-monospace, monospace;
}
```

End each list with a generic family (`sans-serif`, `serif`, `monospace`) so text shows while the font loads. To try fonts first, use the Fonts tab on the docs site's Theming page; it copies these lines for you, with the install lines for the fonts it offers. The brand command writes them too (`--font-body "Söhne" --font-heading "Lora" --font-code "Berkeley Mono"`).

The tokens only name the family; load the font files yourself, under the same family name, with the weights the text styles use (body 400 and 500, heading 600, code 400, 500 and 600):

```css
/* fonts.css of your project, loaded instead of bland-ui/fonts.css */
@font-face {
  font-family: "Söhne";
  src: url("/fonts/soehne-400.woff2") format("woff2");
  font-weight: 400;
  font-display: swap;
}
/* … one @font-face per weight, the same for the heading and code fonts … */
```

Or use a font host's stylesheet (Google Fonts, Adobe Fonts, a Fontsource package). Skip `bland-ui/fonts.css` when you replace every font; keep it if you keep Inter or Geist Mono anywhere. Sizes, line heights and letter spacing stay Bland's, tuned for Inter and Geist Mono, so check a new font's look on the docs site's components.

## Light and dark

Without anything set, the theme follows the system (`prefers-color-scheme`). `data-theme="light"` or `data-theme="dark"` on any element wins for it and everything inside, so a theme toggle sets it on `<html>` (and removes it to follow the system again), and a dark section inside a light page works:

```html
<html data-theme="dark">
<section data-theme="light">…</section>
```

## Your own CSS

Build on the same tokens, never raw values: `color: var(--text-bold)`, `padding: var(--space-md)`, `font: var(--type-body-md)` with `letter-spacing: var(--type-body-md-letter-spacing)`, `box-shadow: var(--elevation-neutral-mid)`. Rounded corners: set `--bland-radius` and add the `bland-smooth` class.

## Docs

The docs site shows every token and component with live controls, in both themes: https://blandui.com/docs/. From a checkout, `npm run docs` runs it at http://localhost:5180 (`npm run docs:phone` for a phone on the same Wi-Fi).

## Developing Bland

See `CLAUDE.md` for the rules, `docs/commands.md` for every command, `docs/components.md` to build a component, `docs/tokens.md` to sync tokens from Figma, and `docs/release.md` to publish.

## License

MIT (`LICENSE`). Inter and Geist Mono are under the SIL Open Font License.
