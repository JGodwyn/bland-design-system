# Bland docs

Long-form notes on how Bland works in code. Rules every change must follow live in [`../CLAUDE.md`](../CLAUDE.md). This folder holds the detail behind them.

| Doc | Covers |
| --- | --- |
| [tokens.md](tokens.md) | The token pipeline: syncing from Figma, what the build does, CSS naming, light and dark |
| [lint.md](lint.md) | The token lint: what `bland/use-tokens` rejects and allows, and how it picks the token to suggest |
| [component-map.md](component-map.md) | Each component's Figma set, code import and props, one row each |
| [commands.md](commands.md) | The repo layout and every npm script |
| [roadmap.md](roadmap.md) | What was built and when, and what is left |
| Docs site | `npm run docs`: every style and component, live, in light and dark |
| [components.md](components.md) | How to build a component: files, CSS, props, icons, testing, and the order to build them in |
| [release.md](release.md) | Publishing the package and hosting the docs site: what's ready, the options, the command to go live for each |
| [motion.md](motion.md) | Motion tokens and the rules every animation follows |
| [figma.md](figma.md) | Keeping the Figma file: doc pages, deleting variables, descriptions, how overflow is drawn, Plugin API techniques |
| [archive/](archive/) | Retired handoff documents, kept for history. The repo wins wherever they disagree. |

When a decision is made while coding, write it here or in `CLAUDE.md` in the same commit. Figma descriptions never point here: update one only when what the thing is, or how to use it, changed ([figma.md](figma.md), File rules).
