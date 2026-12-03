// Builds the agent skill that ships in the package at dist/skills/bland-ui/ (Godwin 2026-11-21; moved from
// dist/skill/ 2026-12-03 so `npx skills sync` finds it, the shared skills CLI for any agent):
// the hand-written files in skill/ (SKILL.md and references/), with {{version}} filled in, plus
// references/components.md (an index) and references/components/<Name>.md generated from playground/.generated/props.json (npm run props), so the
// component reference always matches the code it ships with. Run by `npm run build` after Vite.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { cell, componentPages } from './skill/components';

const root = resolve(import.meta.dirname, '..');
const src = join(root, 'skill');
const out = join(root, 'dist/skills/bland-ui');
// The old path, deprecated in 0.5.0 and kept as a copy for one minor version (docs/release.md, "Deprecation").
const oldOut = join(root, 'dist/skill');
const version: string = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;

const { pages, missing } = componentPages(root, version);

// One file per component (2026-12-03, as shadcn's per-component docs): an agent reads only the component it uses.
// references/components.md is the index: every component with its import and first sentence.
let indexMd = `# Bland components (bland-ui ${version})\n\n`;
indexMd +=
  'Every component a project can import, generated from the package\'s TypeScript at build time. ' +
  'Each has its own file in `components/` with its description and every prop: read the one you use, e.g. `components/Button.md`. ' +
  'Every component also takes the native attributes of its root element (`className`, `id`, `data-*`, `aria-*`), unless its file says where they go. ' +
  'Bland\'s own icons (`CheckIcon`, `XIcon`, …) are exported too; any SVG works in every icon prop.\n\n';
indexMd += '| Component | What it is |\n| --- | --- |\n';
for (const page of pages) indexMd += `| [\`${page.name}\`](components/${page.name}.md) | ${cell(page.summary)} |\n`;

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(src, out, { recursive: true });
const fill = (dir: string) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) fill(path);
    else if (entry.name.endsWith('.md')) writeFileSync(path, readFileSync(path, 'utf8').replaceAll('{{version}}', version));
  }
};
fill(out);
mkdirSync(join(out, 'references'), { recursive: true });
writeFileSync(join(out, 'references/components.md'), indexMd);
mkdirSync(join(out, 'references/components'), { recursive: true });
for (const page of pages) writeFileSync(join(out, `references/components/${page.name}.md`), page.md);
rmSync(oldOut, { recursive: true, force: true });
cpSync(out, oldOut, { recursive: true });

console.log(`skill: dist/skills/bland-ui (and the deprecated dist/skill) for bland-ui ${version}, ${pages.length} components in references/components/` + (missing.length ? `; no props found for ${missing.join(', ')}` : ''));
