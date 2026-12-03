# CSS rules, with examples

For the project's own CSS next to Bland. Each rule has a wrong and a right example. The reasons and the full token tables are in `../references/css.md`.

## Contents

- Every value is a token
- Type is a text style, with its letter spacing
- Colors are roles, not steps
- Light and dark switch by themselves
- A gray page with white cards
- White text goes on a strong fill
- Rounded corners use `bland-smooth`
- Focus uses `bland-focus-ring`
- Disabled uses the disabled tokens, not opacity
- Text beside an icon aligns to the first line
- Scrolling areas use `ScrollArea`
- Media queries use Bland's breakpoints
- Motion uses the motion tokens
- Recolor a component with its own tokens

---

## Every value is a token

**Wrong:**

```css
.card {
  padding: 16px 24px;
  border: 1px solid #e5e5e5;
  border-radius: 8px;
  color: #333;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}
```

**Right:**

```css
.card {
  padding: var(--space-lg) var(--space-xl);
  border: var(--stroke-sm) solid var(--border-subtle);
  --bland-radius: var(--rad-md);
  color: var(--text-bold);
  box-shadow: var(--elevation-neutral-mid);
}
```

```html
<div class="card bland-smooth">…</div>
```

No token fits? Search the descriptions in `node_modules/bland-ui/dist/tokens.json`. If still nothing, say so and ask. Don't invent a value, and don't define a `--token` of your own that imitates Bland's.

## Type is a text style, with its letter spacing

**Wrong:**

```css
.title {
  font-size: 20px;
  font-weight: 600;
  line-height: 28px;
}
```

**Right:**

```css
.title {
  font: var(--type-title-md);
  letter-spacing: var(--type-title-md-letter-spacing);
}
```

There are no size, weight or line-height tokens. Never set `font-family` beside a text style: the family comes from `--font-body`, `--font-heading` or `--font-code`, set in `brand.css`.

## Colors are roles, not steps

**Wrong:** the steps look the same in light and dark, and exist only for the brand override.

```css
.badge { background: var(--brand-100); color: var(--brand-700); }
.muted { color: var(--neutral-500); }
```

**Right:**

```css
.badge { background: var(--surface-brand-light); color: var(--text-brand); }
.muted { color: var(--text-subtle); }
```

## Light and dark switch by themselves

**Wrong:**

```css
.panel { background: white; }
.dark .panel { background: #111; }
@media (prefers-color-scheme: dark) { .panel { background: #111; } }
```

**Right:** one rule; every role token has its dark value already.

```css
.panel { background: var(--surface-raised); }
```

A theme toggle sets `data-theme="light"` or `"dark"` on `<html>` (any element works, for a section). Never add a `.dark` class.

## A gray page with white cards

**Wrong:** `--surface-200` and `--surface-100` mirror in dark, so the page ends up lighter than its cards.

```css
body { background: var(--surface-200); }
.card { background: var(--surface-100); }
```

**Right:**

```css
body { background: var(--surface-sunken); }
.card { background: var(--surface-raised); }
```

## White text goes on a strong fill

**Wrong:** `--surface-brand` lightens in dark mode, and white text on it fails contrast.

```css
.hero { background: var(--surface-brand); color: white; }
```

**Right:**

```css
.hero { background: var(--surface-brand-strong); color: var(--text-on-color); }
```

The same for status: `--surface-danger-strong`, `--surface-success-strong`, `--surface-warning-strong`.

## Rounded corners use `bland-smooth`

**Wrong:**

```css
.tile { border-radius: var(--rad-lg); }
```

**Right:**

```css
.tile { --bland-radius: var(--rad-lg); }
```

```html
<div class="tile bland-smooth">…</div>
```

`bland-smooth` draws Figma's corner smoothing where the browser can, and plain rounding elsewhere. Full-round parts (pills, circles) use `border-radius: var(--rad-rd)` without it.

## Focus uses `bland-focus-ring`

**Wrong:**

```css
.row:focus { outline: none; }
.row:focus { box-shadow: 0 0 0 3px blue; }
```

**Right:**

```html
<a class="row bland-focus-ring" href="/settings">…</a>
```

The ring shows on keyboard focus only (`:focus-visible`), 2px, in `--border-focused`. Bland's components have it already.

## Disabled uses the disabled tokens, not opacity

**Wrong:**

```css
.option[aria-disabled="true"] { opacity: 0.5; }
```

**Right:**

```css
.option[aria-disabled="true"] { color: var(--text-minimal); }
.option[aria-disabled="true"] .option__icon { color: var(--icon-minimal); }
```

## Text beside an icon aligns to the first line

**Wrong:** once the text wraps, the icon floats to the middle of the paragraph.

```css
.feature { display: flex; align-items: center; gap: var(--space-sm); }
```

**Right:** centred while the text is one line, on the first line once it wraps.

```css
.feature {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
  font: var(--type-body-md);
  letter-spacing: var(--type-body-md-letter-spacing);
}
.feature__icon {
  margin-block-start: calc((var(--type-body-md-line-height) - var(--icon-sm)) / 2);
}
```

`align-items: center` is fine where the text can never wrap (`white-space: nowrap`, one-word labels).

## Scrolling areas use `ScrollArea`

**Wrong:**

```css
.list {
  overflow-y: auto;
  mask-image: linear-gradient(to bottom, transparent, black 32px);
}
```

**Right:**

```tsx
<ScrollArea className="list">
  <ul>…</ul>
</ScrollArea>
```

```css
.list { max-height: var(--space-9xl); }
```

`ScrollArea` draws the edge fade only on edges with hidden content, and Bland's scrollbar. Truncated text ends in an ellipsis (`text-overflow: ellipsis`), never a fade.

## Media queries use Bland's breakpoints

**Wrong:** `var()` does not work in a media query, and 900 is not a Bland breakpoint.

```css
@media (max-width: 900px) { … }
@media (min-width: var(--breakpoint-md)) { … }
```

**Right:** mobile first, `min-width` on one of 640, 768, 1024, 1280, 1536, 1920.

```css
.grid { grid-template-columns: minmax(0, 1fr); }
@media (min-width: 768px) {
  .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
```

## Motion uses the motion tokens

**Wrong:**

```css
.panel { transition: all 300ms ease-in; }
```

**Right:**

```css
.panel {
  transition: opacity var(--duration-md) var(--easing-out), transform var(--duration-md) var(--easing-out);
}
@media (prefers-reduced-motion: reduce) {
  .panel { transition: opacity var(--duration-md) var(--easing-out); }
}
```

Name each property. Keep a reduced-motion version that drops movement and keeps opacity and color.

## Recolor a component with its own tokens

**Wrong:** overriding a component's internals.

```css
.promo .bland-button { background: purple !important; }
```

**Right:** set the component's own token on a wrapper, to a role token.

```css
.promo { --button-brand-primary-rest: var(--accent-surface-strong); }
```

Component tokens are listed in `tokens.json` (`collection` Theme, named after the component). To change the brand everywhere, use `brand.css` instead (`brand.md`).
