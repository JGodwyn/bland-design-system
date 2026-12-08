# Release manifest and change report

Godwin 2026-12-08. Two files in every build of the package, for any tool that needs to know what Bland holds and what changed between versions: a docs site, a Figma plugin, a changelog bot, the claude.ai Design System build (`docs/design-system.md`), or a project's own CI checking an upgrade. Plain JSON, no tool or agent assumed.

| File | Import | Holds |
| --- | --- | --- |
| `dist/manifest.json` | `bland-ui/manifest.json` | everything a project can use from this version, each with a fingerprint |
| `dist/changes.json` | `bland-ui/changes.json` | what changed since the release before |

Built by `scripts/build-manifest.ts` (logic in `scripts/manifest/core.ts`) at the end of `npm run build`, or alone with `npm run manifest`. `npm run test:manifest` runs its tests. Both files are deterministic: the same source gives the same bytes, with no dates in them.

## manifest.json

```json
{
  "format": 1,
  "name": "bland-ui",
  "version": "0.5.0",
  "tokens": {
    "--surface-100": { "light": "var(--neutral-0)", "dark": "var(--neutral-950)", "description": "Base page surface: …", "hash": "11453700ef93808c" }
  },
  "exports": ["Accordion", "Alert", "…", "XIcon", "useToaster"],
  "components": {
    "Button": { "file": "src/components/button/Button.tsx", "props": [{ "name": "size", "type": "ButtonSize", "required": false, "default": "md", "options": ["xs", "sm", "md", "lg"] }], "propsHash": "…", "sourceHash": "…" }
  },
  "icons": { "CheckIcon": { "hash": "…" } }
}
```

- **tokens:** every custom property in `tokens.css`, as a project writes it: the light value (`:root`), the dark value when dark redefines it, the description from `tokens.json`, and `deprecated: { use, removeIn }` for an old name kept as an alias (`tokens/deprecated.json`). Values are as in the CSS, so a brand-colored token reads `var(--brand-600)`, not a hex. `hash` covers the values, not the description.
- **exports:** the value exports of `bland-ui` (components, hooks, icons), types left out.
- **components:** each export with generated props (`npm run props`): the props a project passes (name, type, required, default, options), `propsHash` over them, and `sourceHash` over the component's own folder (its `.tsx`, `.ts` and `.css`, stories left out). A changed `sourceHash` with the same props means its look or behaviour may have changed. Shared internals (`overlay/`, `message/`, …) are not in any component's hash.
- **icons:** Bland's own icons, each hashed from its rendered SVG.
- `hash` values are the first 16 hex digits of a sha256; compare them, don't decode them. `format` goes up if the shape changes.

## changes.json

`from` and `to` versions, `unreleased`, a `summary` (counts), then per kind: `tokens` (`added`, `removed` with `wasDeprecated`, `changed` with the light and dark values before and after and whether the description changed, `deprecated` for names newly deprecated), `exports` (`added`, `removed`), `components` (`added`, `removed`, `changed` with props added, removed and changed, and `source: true` when its code or CSS changed), `icons` (`added`, `removed`, `changed`), and `breaking`: plain sentences for anything a project may have to change for (a token removed without being deprecated first, an export removed, a prop removed or newly required, an option removed). The CHANGELOG stays the human record; `breaking` is the check that it says everything it should.

### What it compares with

Each release's manifest is saved in the repo as `releases/<version>.json` (a release step, `docs/release.md`). The build compares with:

- the saved record of its own version, when it differs from it: work after that release, `unreleased: true`;
- otherwise (the release build itself, or a new version number) the newest saved record older than this version.

With no saved record at all, `from` is null and everything counts as added. `releases/0.5.0.json` is the first record.

## Reading it from a project

```js
import manifest from 'bland-ui/manifest.json' with { type: 'json' };
import changes from 'bland-ui/changes.json' with { type: 'json' };
```

To compare two versions further apart, compare their two `manifest.json` files item by item (`hash` first, then values), as `scripts/manifest/core.ts` does; `changes.json` only spans one release.
