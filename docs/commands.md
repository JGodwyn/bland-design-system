# Repo layout and commands

Every folder and npm script, with the decisions behind them. Moved out of `CLAUDE.md` on 2026-12-26, word for word; the everyday commands are still listed there.

```
CLAUDE.md                 rules (this file)
docs/                     long-form notes: components.md (how to build one), tokens.md, brand.md, lint.md, motion.md, grid.md, figma.md (keeping the Figma file), agent-skill.md, manifest.md (release manifest and change report), design-system.md (the claude.ai artifact)
tokens/figma/raw/         raw Figma export, verified by checksum (generated)
tokens/tokens.json        resolved tokens with descriptions (generated)
tokens/deprecated.json    old token names kept as aliases for one minor (by hand, docs/release.md)
src/tokens/tokens.css     CSS custom properties, shipped as bland/tokens.css (generated)
src/styles/               fonts.css (self-hosted Inter, Geist Mono) and base.css (reset, focus and smoothing helpers, the .bland-grid page grid)
src/components/           one folder per component: <Name>.tsx, <name>.css, <name>.stories.tsx
src/icons/                Bland's own icons, exported from Figma
playground/               the docs site (npm run docs): style pages from tokens.json, component pages from stories and generated props; #/raw/<id> is what Playwright screenshots
tests/                    Playwright: screenshots, axe checks, behaviour specs
scripts/build-tokens.ts   raw export -> tokens.json + tokens.css
scripts/tokens/           token build core (core.ts) and drift check logic (drift.ts)
scripts/figma/            Plugin API scripts run through Figma Bridge (or use_figma), plus the local checksum
scripts/stylelint/        bland/use-tokens lint rule, fixtures and test
scripts/release/          package smoke test (npm run test:package)
scripts/manifest/         release manifest and change report logic (core.ts) and tests
releases/                 each release's manifest, saved by hand at release (npm run manifest -- --save), what the next is compared with
scripts/design-system/    builds the claude.ai Design System artifact into dist-design-system/ (npm run design-system; content/ by hand)
docs/hosting/             inert host config examples for the docs site (docs/release.md)
skill/                    the agent skill shipped in the package as dist/skills/bland-ui/ (SKILL.md, rules/, checklist.md and references/, by hand; references/components.md and references/components/<Name>.md are generated at build)
evals/skill/              prompts and expectations for checking the agent skill with any agent (not shipped)
site/                     the public site's own files beside the docs (the landing page, its 404 page, and site/public/ host files for Cloudflare Pages)
```

- `npm run tokens`: regenerate `tokens.json` and `tokens.css` from the raw export.
- `npm run tokens:checksum`: hash of the raw export; must equal `scripts/figma/checksum.js` run in Figma.
- `npx bland-ui brand "#hex" --out src/brand.css` in a project: the same brand tool, shipped in the package as its `bin` (`scripts/cli.ts` bundles `scripts/brand.ts` into `dist/cli.js` with esbuild, `npm run cli`, part of `npm run build`; Godwin 2026-11-21). `npm run test:package` runs it in the installed app.
- `npx bland-ui info [--json]` in a project: its Bland setup (version, React, icon library, stylesheet imports and order, `brand.css` and what it sets, the skill copy) and what's wrong with it, read only (`scripts/info/core.ts`, Godwin 2026-12-03, modelled on `shadcn info`). The agent skill's first step. `npm run test:info` runs its tests.
- `npm run brand`: the brand override tool: `generate "#hex"` makes 13 brand steps from one color and 13 neutral steps leaning toward it (`--neutrals full|subtle|none`), plus up to three `--extra name=#hex` colors and the project's fonts (`--font-body "…"`, `--font-heading "…"`, `--font-code "…"`), `check brand.css` tests the brand pairings (warns, never blocks), `--fix` applies suggested steps (`docs/brand.md`). `npm run test:brand` runs its tests.
- Chart palette: `--chart-1` … `--chart-8`, the brand, then the extras, then generated hues, light and dark, 3:1 on the page and neighbours apart for color-blind readers; Bland's own is appended to `tokens.css`, a project's is in its override file; a project can pick its own color for any later series (`--chart N=#hex`, or tap it on the Theming page), which changes no other series. Components never use them (`docs/brand.md`, "Chart palette").
- `npm run tokens:drift`: drift check against Figma, variable by variable, with the CSS tokens each change reaches; `-- --apply` takes the Figma version. Two steps around one script run in Figma (`docs/tokens.md`, "Drift check"). `npm run test:drift` runs its tests.
- `tokens/deprecated.json` (kept by hand): old token names that `npm run tokens` writes as aliases of their replacement for one minor version, after a rename in Figma (`docs/release.md`, "Deprecation"). `npm run test:tokens` runs its tests.
- `npm run build`: tokens, props, Vite library build, `dist/tokens.css` and `dist/tokens.json`, type declarations, and the agent skill in `dist/skills/bland-ui/` (`scripts/build-skill.ts`: `skill/` with the version filled in, plus `references/components.md` generated from the props). `npm pack` runs it first (`prepack`). `npm run skill` rebuilds the skill alone.
- **Agent skill** (Godwin 2026-11-21): ships in the package at `dist/skills/bland-ui/` (moved from `dist/skill/` 2026-12-03, the old path's copy removed in 0.6.0), where `npx skills sync` finds and links it for any agent (README, "For your AI agent"). The skill is for any agent and for people, never one agent's features (Godwin 2026-12-03), and it teaches using Bland correctly, not how to design an app (Godwin 2026-12-03; Bland ships no blocks). Write `skill/` from `docs/agent-skill.md`: when a decision there changes how a project uses Bland, update the matching skill file in the same commit.
- `npm run test:package`: packs Bland, installs the tarball into a throwaway Vite + React 19 app with a brand override, type-checks, builds and checks it in Chromium. Needs the network. Publishing: `docs/release.md` (`bland-ui` is on public npm since 2026-10-30).
- `npm run docs:build`: the docs site as static files in `dist-docs/` (relative paths, hash routes: any host or subpath); `npm run docs:preview` serves it at http://localhost:5181. `npm run site:build`: the public site for Cloudflare Pages in `dist-site/`: the landing page at `/`, its `404.html`, and the docs under `/docs/`. `scripts/build-llms.ts` then adds the agent-readable component reference (Godwin 2026-12-03): `/llms.txt` (the hand-written `site/public/llms.txt` plus a Components list and the agent skill's commands), `/docs/components/<Name>.md` per component and `/llms-full.txt`, from the same generator as the skill (`scripts/skill/components.ts`).
- `npm run typecheck`.
- `npm run manifest` (Godwin 2026-12-08, part of `npm run build`): `dist/manifest.json` (every token, export, component prop and icon, fingerprinted) and `dist/changes.json` (what changed since the last `releases/<version>.json`, with a `breaking` list), shipped as `bland-ui/manifest.json` and `bland-ui/changes.json` for any tool; `-- --save` writes this version's record at release (`docs/manifest.md`, `docs/release.md`). `npm run test:manifest` runs its tests.
- `npm run design-system` (Godwin 2026-12-08): rebuilds the [Bland Design System artifact](https://claude.ai/artifact/VTQyz76J5qmwSkuumaqE2S) (tokens with all 171 sizes, every component's preview, props and README, the grid, motion and skill rules, logos, icons, fonts) into `dist-design-system/`; which SVGs to upload again comes from the change report; an agent republishes it after each release (`docs/design-system.md`). Never edit the artifact by hand.
- `bland-ui/stylelint` (Godwin 2026-12-03): the same `bland/use-tokens` rule for a project's CSS, with project wording; errors by default, `brand.css` skipped; `scripts/stylelint/project.js` bundled into `dist/stylelint.js` by `npm run lint:bundle` (part of `npm run build`), Stylelint an optional peer dependency (`docs/lint.md`, "For projects").
- `npm run lint:css`: Stylelint on `src/components/**/*.css`; rejects any value that is not a `var(--…)` token (including durations, easings and `@media` widths) and names the token to use (`docs/lint.md`). `npm run test:lint` runs its fixtures.
- `npm test`: Playwright against the docs site, in Chromium (screenshots of every story in both themes, axe, behaviour specs, docs smoke tests) and WebKit (axe and behaviour specs). `npm run test:firefox` runs the axe and behaviour specs in Firefox (its Playwright build does not start on macOS 27 yet, `LEARNINGS.md`). `npm run test:update` re-baselines screenshots after an intended visual change.
- `npm run docs:stop`: frees port 5180 when an old dev server holds it ("Port 5180 is already in use").
- `npm run docs`: the docs site at http://localhost:5180. It first runs `npm run props`, which reads each component's props from its TypeScript (via a TypeScript 5.9 alias, since TypeScript 7 has no JS API) into `playground/.generated/props.json`.
- `npm run docs:phone`: the same site on the local network, to try it on a phone on the same Wi-Fi: open the `Network:` address Vite prints (http://<this Mac's IP>:5180). Stop `npm run docs` first (one port). Every docs page is checked at 320px wide in `tests/docs.spec.ts` ("on a phone").

**Building a component: follow `docs/components.md`.**
- Package name `bland-ui` (Godwin 2026-10-29; the product is still Bland): `npm install bland-ui`, `import … from 'bland-ui'`, `bland-ui/tokens.css`. MIT license.
- `npm run audit`: `npm audit --omit=dev`, the audit check. The full audit flags dev-only `braces` with no fix yet (`docs/lint.md`).
- npm, not pnpm. Vite 8 library mode, TypeScript strict, React as a peer dependency.

To sync tokens from Figma, follow `docs/tokens.md` step by step. Never hand-edit generated files.
