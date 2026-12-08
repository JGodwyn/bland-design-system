# Icons

The icons Bland's components use internally, exported from the Phosphor-based Icons page in Figma: a 32 grid, round caps and joins, stroked. They are drawn here in black at 32px with a 1.5 stroke; in code each is a React component (`CheckIcon`, `XIcon`, …) colored by `currentColor`.

Bland ships no icon pack. Every icon prop takes any SVG; wrap it in `<Icon>` and Bland sizes it from `icon-xs` 12, `icon-sm` 16, `icon-md` 20 or `icon-lg` 24 and colors it from the matching `Icon/*` token. Stroked icons (this set, Lucide) get `stroke-md` (1.5) at every size; filled packs (Phosphor React, any weight) keep their own weight. `Spinner.svg` is the loading ring, the one filled shape.
