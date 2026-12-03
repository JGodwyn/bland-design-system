// Builds the agent skill that ships in the package at dist/skills/bland-ui/ (Godwin 2026-11-21; moved from
// dist/skill/ 2026-12-03 so `npx skills sync` finds it, the shared skills CLI for any agent):
// the hand-written files in skill/ (SKILL.md and references/), with {{version}} filled in, plus
// references/components.md (an index) and references/components/<Name>.md generated from playground/.generated/props.json (npm run props), so the
// component reference always matches the code it ships with. Run by `npm run build` after Vite.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const src = join(root, 'skill');
const out = join(root, 'dist/skills/bland-ui');
// The old path, deprecated in 0.5.0 and kept as a copy for one minor version (docs/release.md, "Deprecation").
const oldOut = join(root, 'dist/skill');
const version: string = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;

type Prop = { name: string; type: string; options?: string[]; required: boolean; default?: string; description: string };
type Doc = { description: string; file: string; props: Prop[] };

const propsFile = join(root, 'playground/.generated/props.json');
if (!existsSync(propsFile)) throw new Error('build-skill: run `npm run props` first (playground/.generated/props.json is missing)');
const docs: Record<string, Doc> = JSON.parse(readFileSync(propsFile, 'utf8'));

// Only what a project can import: the names exported from src/index.ts.
const index = readFileSync(join(root, 'src/index.ts'), 'utf8');
const exported = new Set(
  [...index.matchAll(/export\s*\{([^}]+)\}\s*from/g)]
    .flatMap((m) => m[1]!.split(','))
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith('type '))
    .map((s) => s.split(/\s+as\s+/).pop()!.trim()),
);

// Internal notes don't help a project: the Figma pointer at the end of each description.
const clean = (text: string) =>
  text
    .replace(/\s+/g, ' ')
    .replace(/\s*Figma:.*?\.(?=\s+[A-Z`]|$)/g, '')
    .trim();
const cell = (text: string) => text.replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();

const names = Object.keys(docs).filter((n) => exported.has(n)).sort((a, b) => a.localeCompare(b, 'en'));
const missing = [...exported].filter((n) => /^[A-Z]/.test(n) && !n.endsWith('Icon') && !docs[n]);

// One file per component (2026-12-03, as shadcn's per-component docs): an agent reads only the component it uses.
// references/components.md is the index: every component with its import and first sentence.
const firstSentence = (text: string) => (text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text).trim();
const pages = new Map<string, string>();
let indexMd = `# Bland components (bland-ui ${version})\n\n`;
indexMd +=
  'Every component a project can import, generated from the package\'s TypeScript at build time. ' +
  'Each has its own file in `components/` with its description and every prop: read the one you use, e.g. `components/Button.md`. ' +
  'Every component also takes the native attributes of its root element (`className`, `id`, `data-*`, `aria-*`), unless its file says where they go. ' +
  'Bland\'s own icons (`CheckIcon`, `XIcon`, …) are exported too; any SVG works in every icon prop.\n\n';
indexMd += '| Component | What it is |\n| --- | --- |\n';
for (const name of names) {
  const doc = docs[name]!;
  const description = clean(doc.description);
  indexMd += `| [\`${name}\`](components/${name}.md) | ${cell(firstSentence(description))} |\n`;
  let md = `# ${name} (bland-ui ${version})\n\n\`import { ${name} } from 'bland-ui'\`\n\n`;
  if (description) md += `${description}\n\n`;
  if (!doc.props.length) md += 'No props of its own.\n';
  else {
    md += 'Also takes the native attributes of its root element unless a prop below says where they go.\n\n';
    md += '| Prop | Type | Default | Description |\n| --- | --- | --- | --- |\n';
    for (const p of doc.props) {
      const type = p.options?.length ? p.options.map((o) => `\`'${o}'\``).join(' \\| ') : `\`${cell(p.type)}\``;
      const def = p.default != null && p.default !== '' ? `\`${cell(p.default)}\`` : p.required ? 'required' : '';
      md += `| \`${p.name}\` | ${type} | ${def} | ${cell(p.description)} |\n`;
    }
  }
  pages.set(name, md);
}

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
for (const [name, md] of pages) writeFileSync(join(out, `references/components/${name}.md`), md);
rmSync(oldOut, { recursive: true, force: true });
cpSync(out, oldOut, { recursive: true });

console.log(`skill: dist/skills/bland-ui (and the deprecated dist/skill) for bland-ui ${version}, ${names.length} components in references/components/` + (missing.length ? `; no props found for ${missing.join(', ')}` : ''));
