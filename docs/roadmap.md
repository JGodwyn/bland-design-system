# Roadmap

The full list with what was done and when. Moved out of `CLAUDE.md` on 2026-12-26; only the open items are repeated there.

In order; tokens come before components.

- [ ] Repo + sync setup. Done: git repo on GitHub (public since 2026-11-10, [JGodwyn/bland-design-system](https://github.com/JGodwyn/bland-design-system)), `docs/` seeded, handoff archived. Handoff files merged and archived (2026-10-29). Left: connect it to the claude.ai project and delete the two `claude/bland-handoff*.md` files there (Godwin).
- [x] Drift check with a per-variable diff report (2026-10-18): `npm run tokens:drift`, see `docs/tokens.md`.
- [ ] Weekly drift check on a schedule (optional): it needs the Figma MCP (Figma Bridge only works while Godwin has the file and plugin open), so it would be a scheduled Claude task once he subscribes again.
- [x] Token export pipeline (Light/Dark CSS, resolved aliases and alphas, descriptions kept, `Fade/*-clear` skipped). First export 2026-10-16.
- [x] Token lint (Stylelint) before any component code. Set up 2026-10-16, see `docs/lint.md`.
- [x] Playwright (decided 2026-10-17): screenshots of every story in both themes, axe checks and behaviour specs, against the playground. Set up 2026-10-17. WebKit and Firefox for axe and behaviour specs added 2026-11-03 (screenshots stay Chromium).
- [x] Base: fonts, reset, focus and smoothing helpers, icon slot, scroll area, conventions in `docs/components.md`. Done 2026-10-17. Grid system done 2026-10-28: `.bland-grid` on new Layout column and max-width tokens (`docs/grid.md`).
- [x] Docs site, local (2026-10-17): sidebar of styles and components, live demo with controls, variants, props tables, theme switch. Runs with `npm run docs`. Redesigned from the Figma Doc site page (2026-10-22): Bland controls, full code view, props in Table, search (⌘K), page contents rail; see INTERFACE.md.
- [x] Docs site hosting: Cloudflare Pages, public (Godwin 2026-10-29), landing page at `/` (Godwin designs it in Figma), docs at `/docs/`, domain **blandui.com** (bought 2026-11-17, `SITE_URL` in `site/vite.config.ts`). `npm run site:build` ready and checked; steps in `docs/release.md`. Landing page built and checked 2026-11-17. Live 2026-11-17: Pages project `bland`, deploys on every push to `main` (`docs/release.md`).
- [x] Extra project colors beside the brand: built 2026-10-27 (up to three, steps + light/dark roles, `docs/brand.md`). Chart palette `--chart-1…8` generated from the brand and extras, 2026-10-27 (Godwin: generated, not designed in Figma first).
- [ ] Before the docs site goes live: review its copy (Godwin 2026-10-27): plain words a project's designer understands, no jargon messages (the chart check's ΔE and color-vision terms were the trigger).
- [x] Publish the package: `bland-ui` 0.1.0 on public npm, 2026-10-30 (MIT; npm account `gdwn`, 2FA; publishing confirms in the browser, so run `npm publish` in an interactive terminal, `docs/release.md`).
- [x] Agent skill: how a project's agent uses Bland (install, tokens and the no-hardcoded-values rule, components and props, brand override, extra colors) (Godwin 2026-10-27). Shipped in the package as `dist/skill/` (`dist/skills/bland-ui/` since 2026-12-03) with `dist/tokens.json` (2026-11-21). The token lint for projects shipped as `bland-ui/stylelint` (2026-12-03).
