# Design System artifact

Bland as a Design System artifact on claude.ai: [Bland](https://claude.ai/artifact/VTQyz76J5qmwSkuumaqE2S) (made 2026-12-08, Godwin). One page that holds the tokens, type, fonts, logos, icons, brand book and a live preview of every component, for browsing Bland and for any agent designing with it. It is private until Godwin shares it from its Share menu.

It is **built from this repository, never edited by hand**: `npm run design-system` writes it, and an agent publishes it after each release. Edits made on the page are overwritten by the next publish, so change Bland here.

## What the script builds

`npm run design-system` (`npm run props`, then `scripts/design-system/build.ts`) writes `dist-design-system/` (gitignored):

| Output | From |
| --- | --- |
| `project/tokens.json` | `tokens/tokens.json` and `src/tokens/tokens.css` (`scripts/design-system/tokens.ts`): 287 colors in light and dark (Theme roles that alias a brand or neutral step stay aliases), the 28 text styles, spacing, radius, stroke, shadows, breakpoints, the grid's column counts, and the sizes in four sections |
| `project/components/bundle.js` | the whole library as one script assigning `window.Bland`, with its own React 19 and a `mount(element, node)` helper |
| `project/components/bundle.css` | `tokens.css`, `base.css` and every component stylesheet |
| `project/components/<Name>/preview.html` | `scripts/design-system/previews.ts`, one card per component |
| `project/components/<Name>/README.md`, `index.d.ts` | the generated props (`playground/.generated/props.json`), the same pages as the agent skill's `references/components/` |
| `project/README.md`, `grid.md`, `motion.md` | `scripts/design-system/content/` (hand-written; the motion token table is generated) |
| `project/rules-*.md` | `skill/rules/`, with the skill's file pointers rewritten |
| `project/fonts/` | Inter and Geist Mono 400/500/600, Latin, from Fontsource |
| `project/components/Cover/preview.html`, `project/assets/*/README.md` | `scripts/design-system/content/` |
| `assets/Logos/*.svg`, `assets/Icons/*.svg` | the Logo component's paths and `src/icons`, for the artifact's asset store |

The run prints the counts, any exported component without a preview, and which SVGs to upload again. That last list comes from the release change report (`docs/manifest.md`): icons added or changed since the last release, and the five logos when the Logo component or a token it is drawn in changed. The artifact is republished after every release, so the last release is what it holds.

### Choices

- **The library carries its own React.** The artifact's preview frame offers React 18; Bland needs 19. So the index lists no libraries and previews use `window.Bland.React` and `window.Bland.mount`.
- **The full stylesheet is inside `bundle.css`.** The artifact generates its own `tokens.css` from `tokens.json`, which has no motion, composites or chart roles; `bundle.css` loads after it and redefines everything with Bland's real `tokens.css`, so previews look exactly as in a project.
- **Sizes in four sections.** The page shows at most 60 tokens per family, so the Sizing tokens are split by what they size (`SIZE_SECTIONS` in `tokens.ts`): controls and fields, small parts, component parts, panels (four since 0.8.0). The build stops if one passes 60; a new prefix lands in panels until it is placed.
- **No motion family.** The artifact has none, so the Motion section lists the tokens (from their descriptions) with the rules.
- **Logos as one-ink SVGs.** The asset store shows SVGs through `<img>`, where `currentColor` means nothing, so each logo variant and icon has its colors written in (from the tokens).

## Keeping it current

After each release (`docs/release.md`, "Before every release"), and whenever a component is added:

1. Add a preview for any new component to `scripts/design-system/previews.ts` (the run lists the ones without). Update `content/` if a decision changes what it says.
2. `npm run design-system`. Check its report.
3. Check the previews render (an agent can load each `preview.html` with `bundle.css` and `bundle.js` in a headless browser and look for errors; that is how the first build was checked).

## Publish

An agent with the claude.ai Artifacts tools does this (no API token exists for it):

1. Read the live index, `project/design-system.json`, on the artifact. Keep every key as it is.
2. Upload each SVG the report names as new or changed to the artifact's asset store (`upload_asset`), and put its new blob id and size in the index's `assetGroups.<Group>.files.<name>` record (new files also go in that group's `order`).
3. Publish the changed files under `dist-design-system/project/` at their `project/…` paths with `publish_files` against the live version, and the index **last**, with `lastChange` set (`by` Godwin John, `via` "Claude Code · JGodwyn/bland-design-system@<commit> (npm run design-system)", a one-line `note`). Never publish `index.html`, `SKILL.md` or `artifact-type/`: they are the type's.
4. If the publish warns that the page saved a version since your read, check what it replaced. The page saves on its own when it first opens a new version (generated cards), and those it rebuilds itself.

Old logo and icon uploads stay in the asset store after a replacement; delete them only when Godwin asks.
