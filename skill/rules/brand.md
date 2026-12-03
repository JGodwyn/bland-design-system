# Brand rules, with examples

How a project gets its own color and fonts. The command's options and the details are in `../references/setup.md`, "The brand override".

## Contents

- The brand color comes from the brand command
- Pasted CSS from the Brand theme page goes in as is
- The override lives in `brand.css`, on `:root`, imported last
- Never edit Bland's files or copy its CSS
- Extra colors use their roles
- Fonts are three tokens

---

## The brand color comes from the brand command

**Wrong:** steps worked out by hand look close and are wrong (contrast, dark mode, the neutrals and the chart palette all depend on them).

```css
:root {
  --brand-500: #ff5a1f;
  --brand-600: #e04a10;
  --brand-700: #b83a0a;
}
```

**Right:**

```bash
npx bland-ui brand "#ff5a1f" --fix --out src/brand.css
```

The color lands unchanged on the step its lightness belongs on. `--fix` moves other steps until the brand pairings pass, never the color you gave. If the output still lists a pairing below its minimum, tell the user; don't change their color. Run it again with every option whenever one changes: it rewrites the whole file.

## Pasted CSS from the Brand theme page goes in as is

**Wrong:** reformatting it, rounding values, or "fixing" a step.

**Right:** replace `brand.css` with exactly what the user pasted from https://blandui.com/docs/#/brand ("Copy CSS").

## The override lives in `brand.css`, on `:root`, imported last

**Wrong:**

```ts
import './brand.css';
import 'bland-ui/tokens.css';
import 'bland-ui/styles.css';
```

```css
.app { --brand-600: #c13a00; }
```

**Right:**

```ts
import 'bland-ui/tokens.css';
import 'bland-ui/fonts.css';
import 'bland-ui/base.css';
import 'bland-ui/styles.css';
import './brand.css';
```

The roles are computed at `:root`, so steps set on a nested element change nothing. `npx bland-ui info` reports the import order.

## Never edit Bland's files or copy its CSS

**Wrong:** editing `node_modules/bland-ui/dist/tokens.css`, or copying a block of it into the project to change a value.

**Right:** the brand and neutral steps and fonts go in `brand.css`; one component's look in one area goes through its own tokens on a wrapper (`css.md`, "Recolor a component with its own tokens").

## Extra colors use their roles

**Wrong:**

```css
.tag { background: var(--accent-100); color: var(--accent-700); }
```

**Right:**

```bash
npx bland-ui brand "#ff5a1f" --extra accent=#7c3aed --fix --out src/brand.css
```

```css
.tag { background: var(--accent-surface-light); color: var(--accent-text); }
```

Each extra color gets six roles that switch in dark mode: `-surface`, `-surface-strong` (carries white text), `-surface-light`, `-text`, `-icon`, `-border`. Bland's components never use extra colors. Chart series use `--chart-1` … `--chart-8`; set a series' color with `--chart N=#hex`, not by editing `--chart-N`.

## Fonts are three tokens

**Wrong:**

```css
body { font-family: "Söhne", sans-serif; }
h1, h2 { font-family: "Lora", serif; }
```

**Right:**

```bash
npx bland-ui brand "#ff5a1f" --font-body "Söhne" --font-heading "Lora" --fix --out src/brand.css
```

`--font-body` (Body styles), `--font-heading` (Display, Heading, Title; the body font until set), `--font-code` (Code). Load the font files yourself with the weights Bland uses: body 400 and 500, heading 600, code 400, 500 and 600.
