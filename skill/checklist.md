# Review checklist

Run this after changing UI in a project that uses Bland, before saying the work is done. It checks that Bland is used correctly; it says nothing about how the app should look, which is the designer's call.

## 1. The project's setup

```bash
npx bland-ui info
```

It should end with "No problems found". Fix what it lists (missing or misordered stylesheets, a `brand.css` that isn't imported, an outdated copy of this skill).

## 2. Searches

If the project lints with `bland-ui/stylelint` (`references/setup.md`, "The token lint"), run it first: `npx stylelint "src/**/*.css"`. It covers the CSS searches below (raw colors and sizes, type, brand steps, opacity on disabled parts, motion, breakpoints) with the token to use for each; run the rest.

Run each from the project root over the folders that hold the project's UI (here `src`; add `app`, `components` or others as the project has them). A hit is a line to look at, not always a mistake: each says what to look for. Leave `node_modules`, generated files and `brand.css` out unless a check says otherwise.

**Raw colors in CSS.** Every color is a role token (`rules/css.md`, "Every value is a token").

```bash
grep -rnE '#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|oklch\(|\b(white|black)\b' --include='*.css' --include='*.scss' src | grep -v 'brand.css'
```

**Raw sizes in CSS.** Space, size, radius and stroke are tokens. Media queries are the exception: `min-width` on 640, 768, 1024, 1280, 1536 or 1920.

```bash
grep -rnE '[^-a-z][0-9.]+(px|rem|em)\b' --include='*.css' --include='*.scss' src | grep -v '@media'
```

**Raw values in inline styles.** The same rule holds in `style={{ … }}`.

```bash
grep -rnE 'style=\{\{[^}]*([0-9]+(px)?[,} ]|#[0-9a-fA-F]{3,8})' --include='*.tsx' --include='*.jsx' src
```

**Type set by hand.** Text uses a `--type-*` style with its letter spacing; families come from `brand.css`.

```bash
grep -rnE '(font-size|font-weight|line-height|font-family)\s*:' --include='*.css' --include='*.scss' src | grep -v 'brand.css'
```

**Brand or neutral steps outside `brand.css`.** Use the roles (`--surface-brand`, `--text-subtle`, …) or an extra color's roles.

```bash
grep -rnE 'var\(--(brand|neutral)-[0-9]+\)|var\(--[a-z]+-(0|50|[1-9]00|950|1000)\)' --include='*.css' --include='*.scss' --include='*.tsx' --include='*.jsx' src | grep -v 'brand.css'
```

**Separate dark styles.** Role tokens switch by themselves; `data-theme` sets the theme.

```bash
grep -rnE '\.dark\b|\bdark:|prefers-color-scheme' --include='*.css' --include='*.scss' --include='*.tsx' --include='*.jsx' src
```

**Opacity on disabled parts.** Disabled uses the disabled tokens.

```bash
grep -rnE 'opacity\s*:' --include='*.css' --include='*.scss' src
```

**Rounded corners without `bland-smooth`.** Set `--bland-radius` and add the class; `border-radius` is only for full-round parts (`--rad-rd`).

```bash
grep -rnE 'border-radius\s*:' --include='*.css' --include='*.scss' src | grep -v 'rad-rd'
```

**Removed or hand-made focus outlines.** Focus is `bland-focus-ring`.

```bash
grep -rnE 'outline\s*:\s*(none|0)|:focus\b[^-]' --include='*.css' --include='*.scss' src
```

**Hand-made scroll fades.** Scrolling areas are `ScrollArea`.

```bash
grep -rnE 'mask-image|-webkit-mask' --include='*.css' --include='*.scss' src
```

**Motion outside the tokens.** Durations and easings are tokens; name each property.

```bash
grep -rnE 'transition\s*:\s*all|ease-in\b|[^-]\b[0-9]+m?s\b' --include='*.css' --include='*.scss' src
```

**Rows that center wrapping text.** Look at each: if its text can wrap, align it to the first line (`rules/css.md`).

```bash
grep -rnE 'align-items\s*:\s*center' --include='*.css' --include='*.scss' src
```

**Plain links and buttons.** Use `Link` and `Button`; router links go through `renderLink`.

```bash
grep -rnE '<a\s|<button\s' --include='*.tsx' --include='*.jsx' src
```

**Submit buttons.** A Button's native type is `htmlType`; `type` is its look.

```bash
grep -rnE '<(Button|IconButton)[^>]*\btype="(submit|reset|button)"' --include='*.tsx' --include='*.jsx' src
```

**Icon-only controls.** Each `IconButton` needs `aria-label`; look at every hit.

```bash
grep -rnE '<IconButton' --include='*.tsx' --include='*.jsx' src
```

## 3. Look at it

- **Both themes.** Set `data-theme="dark"` on `<html>`, then `"light"`. Nothing should keep a light color in dark or the other way round.
- **320px wide.** The page never scrolls sideways; wide content (a Table, code) scrolls inside itself.
- **Keyboard.** Tab through the changed screen: every control shows the focus ring and works with the keyboard.
- **Names.** Icon-only controls, Tables, dialogs without a `title` and fields without a visible label each have an `aria-label`.

## 4. The project's own checks

Run the project's type check, lint and tests.

## 5. Report

Say what changed, which Bland components it uses, and any check above that still fails and why.
