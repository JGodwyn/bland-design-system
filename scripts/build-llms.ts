// Adds the component reference to the public site for agents that haven't installed Bland yet (Godwin 2026-12-03),
// as shadcn and Arc publish theirs. Run by `npm run site:build` after Vite, on dist-site/:
//   /llms.txt                       the hand-written summary (site/public/llms.txt) plus a Components section
//                                   listing every component's page and an Agent skill section
//   /docs/components/<Name>.md      one page per component: description and every prop, the same text as the
//                                   agent skill's references/components/<Name>.md (scripts/skill/components.ts)
//   /docs/installation.md           the Installation page's steps (playground/docs/installationSteps.ts)
//   /llms-full.txt                  every component page in one file
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { installationMarkdown } from '../playground/docs/installationSteps';
import { cell, componentPages } from './skill/components';

const root = resolve(import.meta.dirname, '..');
const out = join(root, 'dist-site');
const llmsFile = join(out, 'llms.txt');
if (!existsSync(llmsFile)) throw new Error('build-llms: dist-site/llms.txt is missing; run the site build first');
const version: string = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
const { pages } = componentPages(root, version);
if (pages.length < 50 || !pages.some((p) => p.name === 'Button')) throw new Error(`build-llms: only ${pages.length} component pages; is playground/.generated/props.json current (npm run props)?`);

mkdirSync(join(out, 'docs/components'), { recursive: true });
for (const page of pages) writeFileSync(join(out, `docs/components/${page.name}.md`), page.md);
writeFileSync(join(out, 'docs/installation.md'), installationMarkdown());

let llms = readFileSync(llmsFile, 'utf8').trimEnd();
llms += `

## Components

Every component in bland-ui ${version}, each a Markdown page with its import, description and every prop. All of them in one file: [llms-full.txt](/llms-full.txt).

${pages.map((p) => `- [${p.name}](/docs/components/${p.name}.md): ${cell(p.summary)}`).join('\n')}

## Agent skill

The package ships a skill for coding agents (setup, the token rules with examples, a review checklist, every component's props), matching the installed version. In a project with bland-ui installed:

- \`npx skills sync -y\` links it into \`.agents/skills/bland-ui\` and each agent's own skills folder.
- \`npx bland-ui info --json\` reports the project's Bland setup and anything wrong with it.
- \`npx bland-ui brand "#hex" --fix --out src/brand.css\` makes the brand override from one color.
- \`{ "extends": ["bland-ui/stylelint"] }\` in the Stylelint config enforces the tokens in the project's CSS.
`;
writeFileSync(llmsFile, llms);

const full = `# Bland components (bland-ui ${version})\n\nEvery component a project can import from bland-ui, with its description and every prop. Summary and links: /llms.txt.\n\n${pages.map((p) => p.md.replace(/^# /, '## ')).join('\n')}`;
writeFileSync(join(out, 'llms-full.txt'), full);

console.log(`llms: llms.txt, llms-full.txt and ${pages.length} pages in dist-site/docs/components/`);
