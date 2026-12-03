// The component reference, generated from the package's TypeScript (playground/.generated/props.json, npm run props):
// one Markdown page per component a project can import, plus each one's first sentence for an index. Used by the
// agent skill (scripts/build-skill.ts) and the public site's llms.txt (scripts/build-llms.ts), 2026-12-03.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

type Prop = { name: string; type: string; options?: string[]; required: boolean; default?: string; description: string };
type Doc = { description: string; file: string; props: Prop[] };

export type ComponentPage = { name: string; summary: string; md: string };

const cell = (text: string) => text.replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
// Internal notes don't help a project: the Figma pointer in a description.
const clean = (text: string) =>
  text
    .replace(/\s+/g, ' ')
    .replace(/\s*Figma:.*?\.(?=\s+[A-Z`]|$)/g, '')
    .trim();
const firstSentence = (text: string) => (text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text).trim();

export { cell };

/** Every exported component's page, sorted by name, and the exported names with no props entry. */
export function componentPages(root: string, version: string): { pages: ComponentPage[]; missing: string[] } {
  const propsFile = join(root, 'playground/.generated/props.json');
  if (!existsSync(propsFile)) throw new Error('run `npm run props` first (playground/.generated/props.json is missing)');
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
  const names = Object.keys(docs).filter((n) => exported.has(n)).sort((a, b) => a.localeCompare(b, 'en'));
  const missing = [...exported].filter((n) => /^[A-Z]/.test(n) && !n.endsWith('Icon') && !docs[n]);

  const pages = names.map((name) => {
    const doc = docs[name]!;
    const description = clean(doc.description);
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
    return { name, summary: firstSentence(description), md };
  });
  return { pages, missing };
}
