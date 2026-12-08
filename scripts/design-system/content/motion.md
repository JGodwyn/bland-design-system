# Motion

How Bland moves, and how a project's own motion should move beside it. Every duration and easing is a token; the token lint (`bland-ui/stylelint`) rejects raw `ms` and `s` values, easing keywords, `cubic-bezier()`, `steps()` and `linear()`, and `ease-in` outright.

## Tokens

{{motion-table}}

`--duration-xs` to `--duration-lg` are for UI motion; `--duration-xl` is Toast's and `--duration-2xl` the Sidebar's and sheets', with `--easing-drawer`. The loops (`spin`, `typing`, `pulse`) repeat, so they sit above the 250ms limit. The delays and `-visible` durations are not animations: they are how long something waits or stays.

## Rules

- **Never ease-in on UI.** It starts slow, so the interface feels late to respond. Entering and exiting use `--easing-out`.
- **Stay at or under 250ms** (`--duration-lg`). Only Toast (`xl`) and Sidebar or sheets (`2xl`) go above, because they travel further and are not on the hot path.
- **Don't animate what people do constantly.** No motion on keyboard-initiated actions (shortcuts, arrow-key navigation, command palettes) or anything used hundreds of times a day. Motion there reads as lag.
- **Never scale from 0.** Start at `scale(0.95)` to `scale(0.97)` with `opacity: 0`.
- **Scale from the origin.** Popovers, dropdowns and tooltips scale from their trigger. Modals stay centered.
- **Press feedback** is `transform: scale(0.97)` on `:active`, over `--duration-sm` with `--easing-out`.
- **Exit the way you came in, but quicker.** The exit runs the entrance in reverse, same path and curve, at a shorter duration: `--duration-xs` out against `--duration-md` in for popovers. The user has already moved on, so the system answers fast.
- **Reduced motion.** Every animation has a `@media (prefers-reduced-motion: reduce)` fallback that keeps opacity and color changes and drops transform motion.
- **Hover motion only for real hover.** Gate it behind `@media (hover: hover) and (pointer: fine)`, so touch devices don't get stuck hover states.
- **Name the properties.** List exactly what transitions (`background-color, transform`), never `transition: all`.
- **The same motion in every engine.** Use only CSS that Safari and Firefox animate too: no `height: auto` with `interpolate-size`, no exits through `overlay` or `display` transitions. Corner smoothing is the one Chromium-only look.
- **Stagger** list items 30 to 80ms apart.

## Pattern

```css
.popover {
  transform-origin: var(--popover-origin); /* set from the trigger's side */
  transition:
    opacity var(--duration-md) var(--easing-out),
    transform var(--duration-md) var(--easing-out);
}

.popover[data-state="closed"] {
  opacity: 0;
  transform: scale(0.96);
}

.button {
  transition: transform var(--duration-sm) var(--easing-out);
}

.button:active {
  transform: scale(0.97);
}

@media (hover: hover) and (pointer: fine) {
  .button:hover {
    background: var(--button-brand-primary-hover);
  }
}

@media (prefers-reduced-motion: reduce) {
  .popover,
  .button {
    transition-property: opacity, background-color;
  }

  .popover[data-state="closed"],
  .button:active {
    transform: none;
  }
}
```
