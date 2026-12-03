// Stylelint plugin bland/use-tokens for Bland's own component CSS (npm run lint:css). The rule itself is
// use-tokens.js; this file gives it the repo's tokens and the wording for this repo (the CLAUDE.md hard rule).
// Projects get the same rule with their own wording from project.js (bland-ui/stylelint). See docs/lint.md.

import { readFileSync } from 'node:fs'
import { createUseTokens } from './use-tokens.js'

export default createUseTokens({
  tokenFile: JSON.parse(readFileSync(new URL('../../tokens/tokens.json', import.meta.url), 'utf8')),
  text: {
    rule: 'CLAUDE.md hard rule: component CSS uses var(--…) tokens only.',
    ask: 'If none fits, stop and ask Godwin; do not invent a value or a token.',
    scrollFade: 'For the overflow fade use the shared .bland-scroll-fade class (src/components/scroll-area/scroll-fade.css).',
    colorPick: " (a component's own group inside that component)",
    tokensFile: 'tokens/tokens.json',
    familyOverride: (name) =>
      `${name} is a project's font choice: a project sets it at :root in its brand.css (docs/brand.md, "Fonts"). Components never redefine it; they read the text styles, which follow it.`,
    primitive: 'Components use Theme tokens, which follow the brand in both modes.',
    motionDoc: ' See docs/motion.md.',
    url: 'docs/lint.md',
    skipBrandOverride: false,
  },
})
