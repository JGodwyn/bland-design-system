# Release

How Bland goes live: the package and the docs site. The package is on public npm as `bland-ui` (0.1.0 on 2026-10-30, 0.1.1 prepared 2026-10-31); the site is live at https://blandui.com since 2026-11-17 (Cloudflare Pages, below). The `brand` command is not in the package: projects copy their `brand.css` from the docs site's Brand theme page, or run `npm run brand` in a clone of this repo.

## What is ready

| Command | Does |
| --- | --- |
| `npm run build` | `dist/`: `index.js` (ES module; React, React Aria, React Stately, Floating UI and `@internationalized/*` stay imports), `index.d.ts` and one `.d.ts` per module, `index.css` (every component), `tokens.css`, `fonts.css`, `base.css` |
| `npm pack` | the tarball a registry would get. `prepack` runs the build first, so a pack or publish never ships a stale `dist/`. Holds `dist/`, `README.md`, `CHANGELOG.md`, `LICENSE`, `package.json` (about 140 kB packed, 74 files) |
| `npm run test:package` | packs, installs the tarball into a throwaway Vite + React 19 app, type-checks the app against Bland's declarations (`skipLibCheck` off), builds it and checks it in Chromium: the four stylesheets in order plus a `npm run brand` override with one extra color, Button, Badge, TextInput, Toggle, Alert and Tooltip in a light and a `data-theme="dark"` section. Fails unless the primary button takes the override's 600, Inter loads, the dark section switches, the extra's roles switch, and keyboard focus opens the tooltip. Needs the network. `-- <dir>` keeps the app there |
| `npm run docs:build` | the docs site as static files in `dist-docs/` (not committed) |
| `npm run docs:preview` | serves `dist-docs/` at http://localhost:5181 |

Package entry points (`exports`): `bland-ui` (JS and types), `bland-ui/tokens.css`, `bland-ui/fonts.css`, `bland-ui/base.css`, `bland-ui/styles.css`, `bland-ui/package.json`. `sideEffects` is `**/*.css`, so bundlers tree-shake the JS and keep the CSS imports. A new stylesheet in `src/styles/` needs both a line in the build's `cp` and an `exports` entry.

Peer dependencies are React and React DOM **19**: components take `ref` as a plain prop, which React 18 drops.

`fonts.css` `@import`s the `@fontsource` packages (dependencies of Bland), so it needs a bundler that resolves CSS imports from `node_modules`. Every mainstream one does.

## Decided (Godwin 2026-10-29)

1. **Name: `bland-ui`.** `bland` is taken on npm (someone else's 0.0.1). The product stays Bland; only the install name and import path change (`npm install bland-ui`, `import … from 'bland-ui'`, `bland-ui/tokens.css`). Renamed in package.json, the README, the docs site's import lines, the stories and the component map. A name is only held once something is published under it, so publishing 0.1.0 soon keeps it.
2. **License: MIT** (`LICENSE`, `"license": "MIT"`): anyone may use, change and share Bland if they keep the copyright notice. The fonts are SIL Open Font License, Phosphor is MIT.
3. **Docs site: public**, on Cloudflare Pages (below).
4. **Registry: public npm** follows from the name (option A). GitHub Packages would need a scoped name (`@jgodwyn/bland-ui`); a git install would work with any name.

## Published

`bland-ui` 0.1.0 went to public npm on 2026-10-30 (account `gdwn`, two-factor auth on). npm asks for a browser confirmation on each publish, which a non-interactive shell cannot wait for (it fails with EOTP): run `npm publish` in a terminal you can see, press Enter, approve in the browser. While a version is processed npm briefly shows a `0.0.0-stage` placeholder; `npm view bland-ui dist-tags` shows the real version a minute later.

## Before every release

```bash
npm run typecheck && npm run lint:css && npm test && npm run test:package
```

Save the release's manifest, the record the next release is compared with (`docs/manifest.md`), after `npm version` and before the release commit:

```bash
npm run manifest -- --save
```

It prints the change report; every line under `breaking` should be in the CHANGELOG entry with what to change. Commit `releases/<version>.json` with the release.

After the release, rebuild the Design System artifact with `npm run design-system` and republish it (`docs/design-system.md`), so its tokens, previews and props match the published version.

Move the CHANGELOG's "unreleased" heading to the version and date, then `npm version <patch|minor> --no-git-tag-version` for the next one (0.1.0 is set already), commit, and tag `v<version>`. Until 1.0, a minor may break an API; a patch never does (`CHANGELOG.md`).

## Deprecation (Godwin 2026-11-03)

When a token, prop or component is renamed or removed, the old name keeps working for a while, so a project can upgrade first and switch at its own pace. Even under 1.0, where a minor may break, Bland gives one minor version of warning.

- **Renamed token:** the old name stays as an alias of the new one (`--old-name: var(--new-name);`) for one minor version, then goes. Its description in `tokens.json` and the CHANGELOG entry say "Deprecated: use `--new-name`", and the entry names the version that removes it. Bland's own CSS never uses the old name (the lint holds it).
- **Renamed prop:** the component accepts the old prop for one minor version and maps it to the new one, with a `console.warn` in development only (`process.env.NODE_ENV !== 'production'`), once per component, naming the new prop. Types keep the old prop marked `@deprecated` so editors strike it through.
- **Removed component:** one release marks it deprecated (a development warning on first render, `@deprecated` on its export, a CHANGELOG line with what to use instead), and the next minor removes it.
- **Moved package path** (first used 2026-12-03, the agent skill `dist/skill/` to `dist/skills/bland-ui/`): the build writes a copy at the old path for one minor version, the CHANGELOG names the version that drops it, then `scripts/build-skill.ts` stops copying.
- **A patch never deprecates or removes anything.** Every deprecation and removal gets a CHANGELOG line saying what a project has to change.
- **How a token rename works** (built 2026-11-03): rename the variable in Figma and sync as usual, then add the old name to `tokens/deprecated.json` (kept by hand): `{ "name": "--old", "use": "--new", "since": "0.2.0", "removeIn": "0.3.0" }`. `npm run tokens` writes `--old: var(--new)` with a "Deprecated" comment in every block that defines `--new` (light, dark, the system-dark media query), so a themed alias follows dark mode and nested `data-theme` sections, and lists the entry under `deprecated` in `tokens.json`. The build stops if the old name still exists or the new one doesn't. The lint rejects the old name in Bland's CSS and names the new one. In the `removeIn` release, delete the entry. `npm run test:tokens` tests it. A rename that skips this list breaks projects: the drift check shows a renamed variable, so check for one before every sync.
- Figma follows the same names: a renamed variable is renamed in Figma, and the old CSS name lives only in code during its minor.

## Package option A: public npm

Name and license are done. Left:

1. In `package.json`: delete `"private": true`.
2. `npm login` once (an npm account with two-factor auth).

Go live:

```bash
npm publish
```

A project installs it with `npm install bland-ui`.

## Package option B: GitHub Packages

Needs: the scoped name `@jgodwyn/bland-ui`, and a classic personal access token with `write:packages` (publishing) or `read:packages` (installing). The `repository` field is already set, which links the package to the repo.

1. In `package.json`: `"name": "@jgodwyn/bland-ui"`, delete `"private": true`, add `"publishConfig": { "registry": "https://npm.pkg.github.com" }` and a `license`.
2. Update the import lines.
3. In `~/.npmrc` (never in the repo): `//npm.pkg.github.com/:_authToken=<token with write:packages>`.

Go live:

```bash
npm publish
```

Each project then needs an `.npmrc` with `@jgodwyn:registry=https://npm.pkg.github.com` and a `read:packages` token (GitHub's npm registry asks for one even for public packages), then `npm install @jgodwyn/bland`.

## Package option C: install from the GitHub repo

Needs: the repo to stay reachable by whoever installs (SSH key or token for the private repo), and a `prepare` script. Works with the name `bland-ui` and `"private": true` (that only blocks publishing).

1. In `package.json` scripts: `"prepare": "npm run build"`. A git install installs Bland's dev dependencies and runs `prepare` before packing; `prepack` alone runs without them and fails. The cost: every `npm install` in this repo also runs the build (a few seconds).
2. Tag the release.

Go live (pushes, so only with Godwin's yes):

```bash
git tag v0.1.0 && git push origin main v0.1.0
```

A project installs it with `npm install github:JGodwyn/bland-design-system#v0.1.0`. Installs are slower (Bland's dev dependencies come along for the build). Tried 2026-10-27 on a local clone tagged v0.1.0: without `prepare` the install succeeds with no `dist/`; with it, `dist/` is built (about 10 s). npm 11 warns that `bland`'s `prepare` is not covered by `allowScripts` but runs it; if a later npm blocks unapproved scripts, the project runs `npm install-scripts approve bland` once.

## Docs site

`npm run docs:build` writes a static site to `dist-docs/`. Asset paths are relative (`base: './'`) and every route is a hash (`#/components/button`), so it works at a domain root or under a subpath with no rewrites or 404 page. Checked 2026-10-27 from a plain static server under `/bland-design-system/` (the GitHub Pages path): pages, fonts, images, no failed requests.

The site is the whole playground, Brand theme page included; anything hosted publicly shows every component and token. Host configs are kept as inert examples in `docs/hosting/`: copy one into place to use it.

### Cloudflare Pages (Godwin's pick, 2026-10-29)

The public site is the landing page at `/` and the docs at `/docs/`. `/` is the landing page (the old redirect to `/docs/` was removed 2026-11-10); `site/public/_redirects` is empty. Any path with no file gets `404.html` with a 404 status (Cloudflare Pages does this once the file exists).

- `npm run site:build` builds the docs and assembles `dist-site/`: the landing page at the root, `404.html` (logo, "Page not found", links home and to the docs), `docs/` beside it, and the files in `site/public/` as they are: `_redirects`, `_headers` (security headers and immutable caching for hashed assets), `llms.txt`, `favicon.svg`, `apple-touch-icon.png` and `og.png` (the share card). `robots.txt` is written by the build; with `SITE_URL` set in `site/vite.config.ts` the build also writes the canonical link, an absolute `og:image` and `og:url`, `sitemap.xml` (`/` and `/docs/`) and the agent manifest `/.well-known/ard.json` (one entry, `llms.txt`). `SITE_URL` is `https://blandui.com` (Godwin bought the domain 2026-11-17); left undefined, the build warns and leaves them out (landing audit 2026-11-10, `docs/landing-audit-2026-11-10.md`). The build preloads the hero's two Inter files (`site/vite.config.ts`).
- `.node-version` (24) sets Node for Cloudflare's build image.
- Checked 2026-10-29 with Cloudflare's own local server (`npx wrangler pages dev dist-site`): `/` answers 302 to `/docs/`, `/docs` 308 to `/docs/`, pages, fonts and images load, no failed requests.
- Free plan. Public by default; Cloudflare Access (Zero Trust, free up to 50 people) can put it behind an email sign-in.

Needs from Godwin: a Cloudflare account (sign in yourself). The site is public (decided 2026-10-29), so no Access.

Go live (deploys on every push to `main` from then on): Cloudflare dashboard, Workers & Pages, Create, Pages, Connect to Git, pick `JGodwyn/bland-design-system` (private repos are fine), then:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Build command | `npm run site:build` |
| Build output directory | `dist-site` |

The site is then at `https://<project-name>.pages.dev` (a custom domain can be added in the project's settings). Cloudflare builds what is on GitHub, so local commits need a push first.

**Live since 2026-11-17** at https://blandui.com: Pages project `bland` (https://bland-65y.pages.dev) in Godwin's account, built from `main` on every push (preview deployments off, build caching on, `NODE_VERSION` 24). Cloudflare's GitHub app is installed on `JGodwyn/bland-design-system` only. Domains `blandui.com` and `www.blandui.com`, each a proxied CNAME to `bland-65y.pages.dev` in the blandui.com zone. Created through the Cloudflare API MCP (`claude mcp add --transport http cloudflare https://mcp.cloudflare.com/mcp`); adding a domain to a Pages project through the API does not write its DNS record, the dashboard does (`LEARNINGS.md`).

**Analytics (2026-11-17):** Cloudflare Web Analytics on the blandui.com zone (site tag `87ac42d0076b440d9a199c572911d2f4`, automatic install, every path). Cloudflare's edge adds its beacon script to HTML pages served to browsers (`curl` without a browser user agent gets the page without it), so there is no code in the repo and nothing to redeploy. No cookies and no personal data, so no consent banner. Visits, pages, referrers, countries and browsers are in the dashboard under Analytics & Logs, Web Analytics. The docs use hash routes, so docs pages likely all count as `/docs/`. `_headers` sets no `script-src`; a future Content-Security-Policy must allow `static.cloudflareinsights.com` (script) and `cloudflareinsights.com` (connect).

Or deploy from this Mac without Git (after `npx wrangler login` once):

```bash
npm run site:build && npx wrangler pages deploy dist-site --project-name bland
```

### Vercel

Needs: a Vercel account with GitHub connected (Hobby works with a private repo for a personal account; password protection is a paid feature).

1. Copy `docs/hosting/vercel.json` to the repo root (or enter the same build command `npm run docs:build` and output directory `dist-docs` in the project settings).
2. Import the repo at vercel.com/new: it then deploys on every push to `main`.

Go live from the command line instead (after `npx vercel link` once):

```bash
npx vercel --prod
```

### Netlify

Needs: a Netlify account (password protection is a paid feature).

1. Copy `docs/hosting/netlify.toml` to the repo root.
2. Connect the repo in Netlify (deploys on every push), or deploy from here (after `npx netlify-cli login` and `npx netlify-cli link` once):

```bash
npx netlify-cli deploy --build --prod
```

### GitHub Pages

Needs: a public repo, or GitHub Pro/Team for Pages on a private repo; the site itself is public either way. URL: `https://jgodwyn.github.io/bland-design-system/`.

1. Copy `docs/hosting/github-pages.yml` to `.github/workflows/docs.yml`.
2. Repo Settings → Pages → Source: **GitHub Actions**.

Go live (pushes, so only with Godwin's yes): commit the workflow and

```bash
git push origin main
```

It then rebuilds and deploys on every push to `main`.

## Not in 0.1.0

- The brand tool (`npm run brand`) lives in this repo, not the package: a project runs it from a Bland checkout or uses the docs site's Brand theme page. Shipping it as a `bin` is a later call.
- No CI runs the tests on push; `npm test` needs Chromium and the docs server.
