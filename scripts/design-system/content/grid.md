# Page grid

`.bland-grid` is Bland's page grid: the columns, gutters and side margins of the Figma grid styles, switching at the breakpoints, mobile first. It ships in `bland-ui/base.css` and is **optional**: components fill whatever holds them, so a page can use the grid, plain flex, or both.

## How it works

**The column width and the gutter set the design; the margins are what is left.** Column widths stay on the 8 grid (multiples of `space-sm`), gutters are spacing tokens, and the margins come out of the count and the column width, so they are not tokens.

Each layout sets a column count, a gutter and a **minimum margin**. The columns take the widest multiple of 8 that fits inside the minimum margins, and whatever is left is split between the two sides.

| Layout | From | Columns | Gutter | Minimum margin | Column width cap |
| --- | --- | --- | --- | --- | --- |
| Mobile | 0 | `--layout-columns-mobile` (4) | `--space-sm` (8) | `--space-lg` (16) | none |
| Tablet | `breakpoint-md` 768 | `--layout-columns-tablet` (6) | `--space-lg` (16) | `--space-2xl` (32) | none |
| Desktop sm | `breakpoint-xl` 1280 | `--layout-columns-desktop` (8) | `--space-lg` (16) | `--space-6xl` (64) | 128: content at most `--layout-max-width-sm` (1136) |
| Desktop md | `breakpoint-2xl` 1536 | 8 | 16 | 64 | 144: `--layout-max-width-md` (1264) |
| Desktop lg | `breakpoint-3xl` 1920 | 8 | 16 | 64 | 160: `--layout-max-width-lg` (1392) |

What that gives on common screens:

| Screen | Column width | Margins |
| --- | --- | --- |
| 360 / 375 | 72 | 24 / 31.5 |
| 390 | 80 | 23 |
| 412 / 430 | 88 | 18 / 27 |
| 768 | 104 | 32 |
| 912 | 128 | 32 |
| 1024 | 144 | 40 |
| 1280 / 1440 | 128 | 72 / 152 |
| 1536 | 144 | 136 |
| 1920 / 2560 | 160 | 264 / 584 |

The grid sets column gaps only. Rows are the page's: set `row-gap` with a space token. Any column count works (`--bland-grid-columns: 5`); even ones are preferred.

## Using it

```html
<main class="bland-grid">
  <header>Full row: no span</header>
  <aside style="--span-md: 2; --span-xl: 2">Filters</aside>
  <section style="--span-md: 4; --span-xl: 6">Results</section>
</main>
```

- A child spans `--span` columns; `--span-md` from tablet and `--span-xl` from desktop, each falling back to the one before (`--span-xl` → `--span-md` → `--span`).
- With no span a child fills the row, so content stacks on mobile without any span.
- A span larger than the grid is cut to the grid (`--span: 6` is 4 on mobile).
- Spans are custom properties, not classes, because media queries can't read `var()` but declarations inside them can. Set them inline, or in the project's own classes (`.results-filters { --span-md: 2; }`). In React: `style={{ '--span-md': 2 } as React.CSSProperties}`.
- `--bland-grid-margin` is the minimum margin. A landing page raises it (`--layout-margin-desktop`, 152), a dense dashboard lowers it (`--space-xl`). Set it on your own class inside the matching `@media (min-width: …)`, since the grid sets its own per breakpoint. `--bland-grid-columns` and `--bland-grid-gutter` can be overridden the same way.
- `data-inset` sets the minimum margin to none and drops the width cap: a grid inside a card, a panel, or the area beside a Sidebar. A nested grid divides its own width; its columns still snap to 8 and centre.
- `--span`, `--span-md` and `--span-xl` don't inherit, so a nested grid's children never take the span of the cell the grid sits in.

## Tokens

| Token | Value | Use |
| --- | --- | --- |
| `--layout-columns-mobile` | 4 | Mobile column count |
| `--layout-columns-tablet` | 6 | Tablet column count, from 768 |
| `--layout-columns-desktop` | 8 | Desktop column count, from 1280 |
| `--layout-max-width-sm` | 1136px | Eight 128 columns and seven 16 gutters |
| `--layout-max-width-md` | 1264px | Eight 144 columns, from 1536 |
| `--layout-max-width-lg` | 1392px | Eight 160 columns, from 1920 |
| `--layout-margin-mobile` | 24px | Not used by the grid; a Modal's distance from the screen edge |
| `--layout-margin-desktop` | 152px | What a 1440 screen gets, and a landing page's minimum margin |

Column counts are plain numbers in CSS (`--layout-columns-mobile: 4`).
