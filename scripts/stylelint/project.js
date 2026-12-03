// The Stylelint config a project uses, shipped as bland-ui/stylelint (Godwin 2026-12-03). Bundled by esbuild into
// dist/stylelint.js beside dist/tokens.json, so the rule always reads the tokens of the installed version.
// stylelint stays external: it is an optional peer dependency, installed only by projects that lint.
//
//   // stylelint.config.js (or .stylelintrc.json: { "extends": ["bland-ui/stylelint"] })
//   export default { extends: ['bland-ui/stylelint'] }
//
// Errors by default (the skill's main rule). A project adopting Bland mid-way can lower it to warnings:
//   rules: { 'bland/use-tokens': [true, { severity: 'warning' }] }
// One exception, with a reason: /* stylelint-disable-next-line bland/use-tokens -- third-party widget */
// The project's brand override (a file that defines --brand-* steps) is skipped: its raw values are the point.

import { readFileSync } from 'node:fs'
import { createUseTokens } from './use-tokens.js'

const tokenFile = JSON.parse(readFileSync(new URL('./tokens.json', import.meta.url), 'utf8'))

export const plugin = createUseTokens({
  tokenFile,
  text: {
    rule: 'Bland: every value is a var(--…) token (bland-ui skill, rules/css.md).',
    ask: 'If none fits, ask the designer rather than invent a value or a token; for a one-off exception add /* stylelint-disable-next-line bland/use-tokens -- reason */.',
    scrollFade: "For a scrolling area's edge fade use Bland's ScrollArea component.",
    colorPick: '',
    tokensFile: 'node_modules/bland-ui/dist/tokens.json',
    familyOverride: (name) =>
      `${name} is the project's font choice: set it once, at :root in brand.css (npx bland-ui brand --font-body "…" writes it). Elsewhere use a text style, font: var(--type-…), which follows it.`,
    primitive: 'Use the role tokens built on it (they follow the brand in light and dark); the steps belong in brand.css only.',
    motionDoc: '',
    url: 'https://blandui.com/docs/',
    skipBrandOverride: true,
  },
})

export default {
  plugins: [plugin],
  rules: { 'bland/use-tokens': true },
}
