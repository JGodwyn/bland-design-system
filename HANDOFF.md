# Bland: handoff to the Claude Code project

Written 2026-12-26, at version 0.8.0. It holds what the repo's other files don't: how to work from a cloud project, and rules that lived only in Godwin's local sessions. Where this file and the repo disagree on anything else, the repo wins.

## Setup (Godwin, once)

1. **Repository:** add `JGodwyn/bland-design-system`. No need to upload the docs; every cloud thread clones the repo.
2. **Project settings > General > Project instructions:** paste the block below.
3. **Project settings > Environment:**
   - Setup script (a Playwright upgrade in `package.json` means changing the version here too):
     ```bash
     npx -y playwright@1.64.1 install --with-deps chromium webkit
     ```
   - Network access Limited, "Allow package managers" on, and `cdn.playwright.dev` added to Allowed domains.
4. **Connectors:** Claude Docs on (both trackers live there).
5. **For Figma work:** in the Claude desktop app, turn on Remote Control and add the Bland folder. Then choose **Work in a local folder** for those tasks. The Mac must be awake.
6. **First thread:** use the prompt under "First thread". The cloud environment has not been tested yet.

## Project instructions (paste these)

```text
Bland is Godwin's design system: tokens, React components, docs site, npm package (bland-ui). All work is in JGodwyn/bland-design-system.

- Read CLAUDE.md and HANDOFF.md first, then the INTERFACE.md and LEARNINGS.md sections and the docs/component-map.md row for what you touch. Search those files; don't load them whole. Append to EXECUTIONS.md as you work.
- Cloud threads: branch from main, one draft PR per thread. Never push to main or merge without my yes: main deploys blandui.com.
- Two threads never edit the same component at once.
- Use Node 24.
- Before calling work done, run npm run typecheck, npm run lint:css and the Playwright specs for what you changed. Paste the results.
- Screenshot baselines were made on my Mac. Never update them from the cloud. Report the differences instead.
- Anything needing Figma, npm publish or my own Chrome runs on my computer. Say so and stop. Never guess a design value.
- For releases, you write and date the CHANGELOG entry. I only run npm publish.
- Bland, its skill and its docs serve any coding agent and people working by hand, never Claude Code alone.
- The agent skill teaches correct use of Bland, never how to design an app.
- Flag strategy and scope implications. Don't just execute.
```

## Where things stand

- `bland-ui` 0.9.1 is on npm (published 2026-12-27). Every component on the roadmap is built.
- The public site is live at blandui.com, deployed by Cloudflare Pages on every push to `main`.
- 0.9.2 (table and checkbox and radio group looks) was prepared on 2026-12-27 for Godwin to publish (`npm view bland-ui version` shows whether it is out).
- The release after, 0.10.0, removes `NumericInputField` (now `PinInput`). Check `tokens/deprecated.json` and the CHANGELOG for the full list.
- Open items: `CLAUDE.md`, "Roadmap". Live status: the Bland Build Tracker and Bland Audit Tracker, linked from `CLAUDE.md`, "Progress tracker".

## Where to look

| Need | File |
| --- | --- |
| Rules for every change | `CLAUDE.md` |
| One component's Figma set, import and props | its row in `docs/component-map.md` |
| Building a component | `docs/components.md` |
| Every npm script and folder | `docs/commands.md` |
| Why something looks or behaves as it does | `INTERFACE.md` (large: search for the component) |
| Things that went wrong before | `LEARNINGS.md` (large: read the matching section) |
| What was done, step by step | `EXECUTIONS.md` (large: search it) |
| Releases, npm, hosting, deprecation | `docs/release.md` |

## Cloud or Mac

| Cloud threads | Godwin's Mac |
| --- | --- |
| Bug fixes, refactors, accessibility | New components and visual changes that start in Figma |
| Tests and audits | Token syncs and drift checks (Figma Bridge) |
| Docs, site copy, the agent skill | Updating screenshot baselines |
| Build scripts, CLI, lint rule | `npm publish` (browser sign-in), visual review in Godwin's Chrome |

- **Figma:** the paid subscription lapsed on 2026-12-14. Figma Bridge, a plugin plus a local server on the Mac, is the only route until Godwin says he has resubscribed. A cloud thread can't reach it, and shouldn't fall back to the Figma MCP.
- **Branches:** local sessions work directly on `main`. Cloud threads don't; they use a branch and a draft PR, because several can run at once.
- **Local sessions** test in Godwin's own Chrome and leave a dev server running with its URL. Cloud threads can't do this; put screenshots in the PR or thread instead.
- **Logs:** `INTERFACE.md`, `LEARNINGS.md` and `EXECUTIONS.md` merge with git's `union` strategy. Append your own section and never reorder someone else's.
- **Node:** cloud sessions default to Node 22. Put `/opt/node24/bin` first on `PATH` in the same command.

## First thread

```text
Change nothing in the repo. With Node 24, run npm ci, npm run typecheck, npm run lint:css and npm test. Report what fails, and separate real failures from screenshots that differ only because the baselines were made on a Mac. If a browser or a download is missing, name the exact host or package.
```

Known before you start: on the Mac, a feature-row test in WebKit (`feature-row.spec.ts`) fails now and then. It is flaky, not a regression.

Once that has run, record in `LEARNINGS.md` what the cloud needs, and correct the setup steps above.
