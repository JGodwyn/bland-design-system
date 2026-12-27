// Builds Bland's Design System artifact (docs/design-system.md) into dist-design-system/: the files that go under the
// artifact's project/ folder, plus the logo and icon SVGs that go to its asset store. Which of them changed since the
// last release (so need uploading again) comes from the release change report (scripts/build-manifest.ts).
// Run by `npm run design-system` after each release; publishing is the agent's step (docs/design-system.md, "Publish").
//
// Sources: tokens/tokens.json and src/tokens/tokens.css (tokens), the component library itself (one script that
// carries its own React 19 and assigns window.Bland), the generated props (component pages and types), skill/rules
// (rule sections), src/icons and the Logo drawing (assets), and the hand-written files in content/.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { build } from 'esbuild';
import { createElement, type ComponentType, type SVGProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import * as icons from '../../src/icons';
import { currentChanges } from '../build-manifest';
import { componentPages } from '../skill/components';
import { previews } from './previews';
import { buildTokens, motionTable, type BlandToken } from './tokens';

const root = resolve(import.meta.dirname, '../..');
const here = import.meta.dirname;
const outDir = join(root, 'dist-design-system');
const project = join(outDir, 'project');
const content = (name: string) => readFileSync(join(here, 'content', name), 'utf8');
const read = (path: string) => readFileSync(join(root, path), 'utf8');
const write = (path: string, data: string | Buffer) => {
  const full = join(project, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, data);
};

const version: string = JSON.parse(read('package.json')).version;
const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
// "-dirty" when Bland itself (its source, tokens or skill rules) has uncommitted changes, so the system says so.
const commit = git('rev-parse', '--short', 'HEAD') + (git('status', '--porcelain', '--', 'src', 'tokens', 'skill') ? '-dirty' : '');
const fill = (s: string) => s.replaceAll('{{version}}', version).replaceAll('{{commit}}', commit);

rmSync(outDir, { recursive: true, force: true });
mkdirSync(project, { recursive: true });

// Tokens.
const tokensCss = read('src/tokens/tokens.css');
const tokenList: BlandToken[] = JSON.parse(read('tokens/tokens.json')).tokens;
const tokens = buildTokens(tokenList, tokensCss, {
  source: 'github',
  repo: 'JGodwyn/bland-design-system',
  ref: `main@${commit}`,
  package: `bland-ui@${version}`,
  paths: {
    tokens: ['tokens/tokens.json', 'src/tokens/tokens.css'],
    fonts: ['@fontsource/inter', '@fontsource/geist-mono'],
    assets: ['src/icons/index.tsx', 'src/components/logo/Logo.tsx'],
    docs: ['scripts/design-system/content/', 'skill/rules/', 'playground/.generated/props.json'],
  },
  synced: new Date().toISOString().slice(0, 10),
});
write('tokens.json', JSON.stringify(tokens, null, 1) + '\n');

// The library as one classic script. It bundles its own React 19 (the artifact's preview frame offers React 18), so
// previews use window.Bland.React and window.Bland.mount, and the index lists no libraries.
const bundled = await build({
  stdin: {
    contents: `
      import * as Bland from './src/index.ts';
      import * as React from 'react';
      import * as ReactDOM from 'react-dom';
      import { createRoot } from 'react-dom/client';
      const roots = new WeakMap();
      function mount(el, node) { let r = roots.get(el); if (!r) { r = createRoot(el); roots.set(el, r); } r.render(node); return r; }
      window.Bland = Object.assign({}, Bland, { React, ReactDOM, createRoot, mount });`,
    resolveDir: root,
    loader: 'js',
    sourcefile: 'design-system-entry.js',
  },
  bundle: true,
  format: 'iife',
  minify: true,
  write: false,
  outdir: join(outDir, '.bundle'),
  define: { 'process.env.NODE_ENV': '"production"' },
  jsx: 'automatic',
  target: 'es2020',
  legalComments: 'none',
  logLevel: 'warning',
});
const output = (ext: string) => {
  const file = bundled.outputFiles.find((f) => f.path.endsWith(ext));
  if (!file) throw new Error(`esbuild wrote no ${ext} file`);
  return file.text;
};
const js = output('.js');
if (/<\/script|<!--/i.test(js)) throw new Error('bundle.js contains </script or <!--, which the artifact inlines: escape it');
const header = { format: 4, namespace: 'Bland', components: Object.keys(previews).map((name) => ({ name })) };
write('components/bundle.js', `/* @ds-bundle: ${JSON.stringify(header)} */\n${js}`);
const css = `/* Bland ${version}: the full token stylesheet (tokens.css), base.css and every component stylesheet, in that order. */\n${tokensCss}\n${read('src/styles/base.css')}\n${output('.css')}`;
if (/<\/style/i.test(css)) throw new Error('bundle.css contains </style');
write('components/bundle.css', css);

// Fonts: the weights the text styles use, Latin subset.
for (const font of tokens.type.fonts) {
  const pkg = font.family === 'Inter' ? 'inter' : 'geist-mono';
  const file = font.file.replace('fonts/', '');
  write(font.file, readFileSync(join(root, 'node_modules/@fontsource', pkg, 'files', file)));
}

// Component pages: the agent skill's generated reference, summary first, with each part on its parent's page.
const parts: Record<string, string[]> = {
  Checkbox: ['CheckboxGroup'],
  InlinePicker: ['InlinePickerGroup'],
  Radio: ['RadioGroup'],
  Table: ['TableHead', 'TableBody', 'TableRow', 'TableHeaderCell', 'TableCell', 'TableExpandCell', 'TableOptionCell'],
  Toast: ['Toaster'],
  Skeleton: ['SkeletonGroup'],
  ButtonGroup: ['ButtonGroupSeparator'],
};
const { pages } = componentPages(root, version);
const page = new Map(pages.map((p) => [p.name, p.md]));
const covered = new Set(Object.keys(previews).concat(Object.values(parts).flat()));
const uncovered = pages.map((p) => p.name).filter((n) => !covered.has(n));

function readme(name: string): string {
  const md = page.get(name);
  if (!md) throw new Error(`previews.ts has ${name}, which is not an exported component`);
  const body = md.split('\n').slice(1).join('\n').trim(); // drop "# Name (bland-ui x)"
  const imp = /^`import [^\n]+`/.exec(body)?.[0] ?? '';
  const [summary = '', ...rest] = body.slice(imp.length).trim().split('\n\n');
  let out = `# ${name}\n\n${summary}\n\n${imp} in a project. In this system's previews: \`const { ${name} } = window.Bland\`.\n\n${rest.join('\n\n')}\n`;
  for (const part of parts[name] ?? []) {
    const partMd = page.get(part);
    if (partMd) out += `\n${partMd.replace(/^# .*\n/, `## ${part}\n`).trim()}\n`;
  }
  return out;
}

for (const [name, [group, height, code]] of Object.entries(previews)) {
  write(`components/${name}/README.md`, readme(name));
  write(
    `components/${name}/preview.html`,
    `<!-- @dsCard group="${group}" height=${height} -->
<!doctype html>
<html><head><meta charset="utf-8"><style>
body{margin:0;padding:var(--space-lg);background:var(--surface-100);color:var(--text-bold);font:var(--type-body-md)}
.row{display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-md)}.col{display:flex;flex-direction:column;gap:var(--space-md)}
</style></head><body><div id="root"></div><script>
const B = window.Bland, h = B.React.createElement;
const R = (...k) => h('div', { className: 'row' }, ...k), C = (...k) => h('div', { className: 'col' }, ...k);
B.mount(document.getElementById('root'), ${code});
</script></body></html>
`,
  );
}
write('components/Cover/preview.html', content('cover.html'));

// Types as documentation, from the same generated props.
interface Prop { name: string; type?: string; options?: string[]; required?: boolean; default?: string; description?: string }
const props: Record<string, { description: string; props: Prop[] }> = JSON.parse(read('playground/.generated/props.json'));
const doc = (s: string) => s.replace(/\s+/g, ' ').replaceAll('*/', '* /').trim();
let dts = `// Bland (bland-ui ${version}): component props, generated from the TypeScript source. Documentation, not type-checked.\n`;
dts += `// In a project: import { Button } from 'bland-ui'. In this system: window.Bland.Button, with window.Bland.React and window.Bland.mount(element, node).\n`;
dts += `import type { ReactElement, ReactNode } from 'react';\n\n`;
for (const name of covered) {
  const c = props[name];
  if (!c) continue;
  dts += `/** ${doc(c.description.split('\n')[0] ?? '')} */\nexport interface ${name}Props {\n`;
  for (const p of c.props) {
    if (p.name === 'ref') continue;
    const type = p.options?.length ? p.options.map((o) => JSON.stringify(o)).join(' | ') : (p.type ?? 'unknown').replace(/\n/g, ' ');
    const key = /^\w+$/.test(p.name) ? p.name : JSON.stringify(p.name);
    dts += `  /** ${doc(p.description ?? '')}${p.default ? ` Default ${p.default}.` : ''} */\n  ${key}${p.required ? '' : '?'}: ${type};\n`;
  }
  dts += `}\nexport declare function ${name}(props: ${name}Props): ReactElement;\n\n`;
}
dts += 'export declare function mount(element: Element, node: ReactNode): void;\n';
write('components/index.d.ts', dts);

// Brand book and further sections (each *.md at the top is a section, in path order).
write('README.md', fill(content('README.md')));
write('grid.md', content('grid.md'));
write('motion.md', content('motion.md').replace('{{motion-table}}', motionTable(tokenList)));
const skillRefs: [RegExp, string][] = [
  [/`\.\.\/references\/components\/<Name>\.md`/g, "each component's page in this system"],
  [/`\.\.\/references\/using-components\.md`/g, 'the bland-ui agent skill (`references/using-components.md`)'],
  [/Check `\.\.\/references\/components\.md`/g, 'Check the components in this system'],
  [/`\.\.\/references\/(setup|css)\.md`/g, 'the bland-ui agent skill (`references/$1.md`)'],
];
for (const rule of ['brand', 'components', 'css']) {
  let md = fill(read(`skill/rules/${rule}.md`));
  for (const [from, to] of skillRefs) md = md.replace(from, to);
  if (md.includes('../')) console.warn(`rules-${rule}.md still points at a skill file: ${/\S*\.\.\/\S*/.exec(md)?.[0]}`);
  write(`rules-${rule}.md`, md);
}

// Assets: Bland's icons rendered from src/icons, the logo drawn from the Logo component's paths. The asset store
// shows SVGs through <img>, where currentColor means nothing, so each gets its ink (see content/icons.md, logos.md).
const assets: string[] = [];
const asset = (group: string, name: string, svg: string) => {
  const path = `assets/${group}/${name}`;
  mkdirSync(join(outDir, 'assets', group), { recursive: true });
  writeFileSync(join(outDir, path), svg);
  assets.push(path);
};

const logo = read('src/components/logo/Logo.tsx');
const grab = (re: RegExp, what: string) => {
  const m = re.exec(logo)?.[1];
  if (!m) throw new Error(`Logo.tsx: could not find the ${what} path; update scripts/design-system/build.ts`);
  return m;
};
const tile = grab(/<clipPath[^>]*>\s*<path d="([^"]+)"/, 'logomark tile');
const mark = grab(/clipRule="evenodd"\s*d="([^"]+)"/, 'logomark');
const wordTransform = grab(/<path\s+transform="(translate\([^)]+\))"\s*fill="currentColor"/, 'wordmark position');
const word = grab(/transform="translate\([^)]+\)"\s*fill="currentColor"\s*d="([^"]+)"/, 'wordmark');
const color = (name: string, mode: 'light' | 'dark') => {
  const t = tokenList.find((x) => x.css === `--${name}`);
  if (!t) throw new Error(`no token --${name}`);
  return mode === 'dark' ? (t.dark ?? t.light) : t.light;
};
const ns = 'xmlns="http://www.w3.org/2000/svg"';
const logomark = (fill: string) =>
  `<defs><clipPath id="tile"><path d="${tile}"/></clipPath></defs><path clip-path="url(#tile)" fill="${fill}" fill-rule="evenodd" clip-rule="evenodd" d="${mark}"/>`;
// The lg logo: a 40 square holding the 32 mark (space-xs in), space-2xs, then the 87 x 40 wordmark.
const [x, y] = wordTransform.match(/[\d.]+/g)!.map(Number) as [number, number];
const fullLogo = (markFill: string, wordFill: string) =>
  `<svg ${ns} width="129" height="40" viewBox="0 0 129 40" fill="none"><g transform="translate(4 4)">${logomark(markFill)}</g><path transform="translate(${42 + x} ${y})" fill="${wordFill}" d="${word}"/></svg>`;
asset('Logos', 'bland-logo.svg', fullLogo(color('surface-brand', 'light'), color('text-bold', 'light')));
asset('Logos', 'bland-logo-dark.svg', fullLogo(color('surface-brand', 'dark'), color('text-bold', 'dark')));
asset('Logos', 'bland-logo-mono.svg', fullLogo(color('surface-inverse', 'light'), color('text-bold', 'light')));
asset('Logos', 'bland-logo-on-color.svg', fullLogo(color('text-on-color', 'light'), color('text-on-color', 'light')));
asset('Logos', 'bland-logomark.svg', `<svg ${ns} width="32" height="32" viewBox="0 0 32 32" fill="none">${logomark(color('surface-brand', 'light'))}</svg>`);

const ink = color('text-bold', 'light');
for (const [name, Icon] of Object.entries(icons)) {
  if (!name.endsWith('Icon') || typeof Icon !== 'function') continue;
  let svg = renderToStaticMarkup(createElement(Icon as ComponentType<SVGProps<SVGSVGElement>>, { xmlns: 'http://www.w3.org/2000/svg', width: 32, height: 32 }));
  svg = svg.replaceAll('currentColor', ink);
  // Stroked icons get stroke-md (1.5) from .bland-icon in code; outside it they need it written in.
  if (svg.includes('stroke=') && !svg.includes('stroke-width')) svg = svg.replace('<svg ', '<svg stroke-width="1.5" ');
  asset('Icons', name.replace(/Icon$/, '') + '.svg', svg);
}
write('assets/Logos/README.md', content('logos.md'));
write('assets/Icons/README.md', content('icons.md'));

// Report.
const count = (dir: string): number =>
  readdirSync(dir, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(join(dir, e.name)) : 1), 0);
// What to upload again: from the release change report, since the artifact is republished after each release.
const changes = currentChanges();
const logoTokens = ['--surface-brand', '--text-bold', '--surface-inverse', '--text-on-color'];
const logoChanged =
  changes.components.added.includes('Logo') ||
  changes.components.changed.some((c) => c.name === 'Logo' && c.source) ||
  changes.tokens.changed.some((t) => logoTokens.includes(t.name));
const iconPath = (n: string) => `assets/Icons/${n.replace(/Icon$/, '')}.svg`;
const changed = [
  ...(logoChanged ? assets.filter((a) => a.startsWith('assets/Logos/')) : []),
  ...[...changes.icons.added, ...changes.icons.changed].map(iconPath),
];
const removed = changes.icons.removed.map(iconPath);
const sizeCounts = Object.entries(tokens)
  .filter(([k]) => k.startsWith('size-'))
  .map(([k, f]) => `${k} ${(f as { tokens: unknown[] }).tokens.length}`)
  .join(', ');
console.log(`Design system for bland-ui ${version} (${commit}) in dist-design-system/`);
console.log(`  project/: ${count(project)} files; ${tokens.color.tokens.length} colors, ${tokens.type.groups.reduce((n, g) => n + g.styles.length, 0)} text styles, ${sizeCounts}`);
console.log(`  components: ${Object.keys(previews).length} with previews`);
if (uncovered.length) console.log(`  WITHOUT a preview (add them to scripts/design-system/previews.ts): ${uncovered.join(', ')}`);
const since = changes.from ? `since ${changes.from}${changes.unreleased ? ' (unreleased work)' : ''}` : 'with no earlier release record, so all';
console.log(`  assets: ${assets.length} SVGs; ${changed.length} new or changed ${since}${changed.length ? `: ${changed.join(', ')}` : ''}`);
if (removed.length) console.log(`  assets gone ${since}: ${removed.join(', ')}`);
const s = changes.summary;
console.log(`  Bland ${since}: ${s.added} added, ${s.removed} removed, ${s.changed} changed (dist/changes.json after npm run manifest)`);
