// Package smoke test: what a project gets from `npm install bland-ui` (docs/release.md, "Check the package").
//
//   npm run test:package              packs bland, installs the tarball into a throwaway Vite + React app,
//                                     type-checks and builds that app, then checks it in Chromium
//   npm run test:package -- <dir>     builds the app in <dir> (kept) instead of a temp folder
//
// The app imports the four stylesheets in the documented order, a brand override made by `npm run brand`
// (with one extra color and its own code font) and a few components, in a light and a dark section. Needs the network (npm install).
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const root = resolve(import.meta.dirname, '../..');
const app = process.argv[2] ? resolve(process.argv[2]) : mkdtempSync(join(tmpdir(), 'bland-smoke-'));
const port = 5191;
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const dev = pkg.devDependencies as Record<string, string>;

function run(cmd: string, args: string[], cwd: string, allowFail = false) {
  console.log(`\n$ ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit' });
  if (r.status !== 0 && !allowFail) throw new Error(`${cmd} ${args.join(' ')} exited ${r.status}`);
  return r.status;
}

// 1. Pack (prepack runs the build) and check what the tarball holds.
mkdirSync(app, { recursive: true });
console.log(`$ npm pack (into ${app})`);
const packed = spawnSync('npm', ['pack', '--json', '--pack-destination', app], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
if (packed.status !== 0) throw new Error('npm pack failed');
const [info] = JSON.parse(packed.stdout.slice(packed.stdout.indexOf('['))) as { filename: string; size: number; unpackedSize: number; files: { path: string }[] }[];
const files = info!.files.map((f) => f.path);
const required = ['package.json', 'LICENSE', 'README.md', 'CHANGELOG.md', 'dist/index.js', 'dist/index.d.ts', 'dist/index.css', 'dist/tokens.css', 'dist/tokens.json', 'dist/manifest.json', 'dist/changes.json', 'dist/cli.js', 'dist/fonts.css', 'dist/base.css', 'dist/stylelint.js',
  'dist/skills/bland-ui/SKILL.md', 'dist/skills/bland-ui/references/components.md', 'dist/skills/bland-ui/references/components/Button.md', 'dist/skills/bland-ui/references/setup.md', 'dist/skills/bland-ui/references/css.md', 'dist/skills/bland-ui/references/using-components.md'];
const missing = required.filter((f) => !files.includes(f));
const stray = files.filter((f) => !/^(package\.json|README\.md|CHANGELOG\.md|LICENSE|dist\/.*\.(js|d\.ts|css)|dist\/(tokens|manifest|changes)\.json|dist\/skills\/.*\.md)$/.test(f) || /stories|\.test\./.test(f));
console.log(`${info!.filename}: ${files.length} files, ${(info!.size / 1024).toFixed(0)} kB packed, ${(info!.unpackedSize / 1024).toFixed(0)} kB unpacked`);
if (missing.length || stray.length) throw new Error(`tarball: missing ${missing.join(', ') || 'none'}; unexpected ${stray.join(', ') || 'none'}`);
// The agent skill and tokens.json (2026-11-21): the skill names this version, and every component a project can import has a section.
{
  const dist = join(root, 'dist');
  // Without it, a Next.js page that imports Bland fails to build (2026-12-15).
  if (!/^['"]use client['"];/.test(readFileSync(join(dist, 'index.js'), 'utf8'))) throw new Error("dist/index.js does not start with 'use client'");
  const skill = readFileSync(join(dist, 'skills/bland-ui/SKILL.md'), 'utf8');
  const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
  if (!skill.startsWith('---\nname: bland-ui\n') || !skill.includes(`bland-ui ${version}`) || skill.includes('{{version}}')) throw new Error('dist/skills/bland-ui/SKILL.md: frontmatter or version missing');
  const reference = readFileSync(join(dist, 'skills/bland-ui/references/components.md'), 'utf8');
  for (const name of ['Button', 'Link', 'Popover', 'Sheet', 'Skeleton', 'Spinner', 'TextInput']) {
    if (!reference.includes(`](components/${name}.md)`)) throw new Error(`components.md lists no ${name}`);
    const page = readFileSync(join(dist, `skills/bland-ui/references/components/${name}.md`), 'utf8');
    if (!page.includes(`import { ${name} } from 'bland-ui'`) || !page.includes('| Prop |')) throw new Error(`components/${name}.md looks wrong`);
  }
  const tokens = JSON.parse(readFileSync(join(dist, 'tokens.json'), 'utf8')).tokens as { css: string; description: string }[];
  if (tokens.length < 600 || !tokens.some((t) => t.css === '--surface-alpha' && t.description)) throw new Error('dist/tokens.json looks wrong');
  console.log(`skill: SKILL.md for ${version}, components.md and one file per component; tokens.json: ${tokens.length} tokens`);
}

// 2. The throwaway app.
mkdirSync(join(app, 'src'), { recursive: true });
writeFileSync(join(app, 'package.json'), JSON.stringify({
  name: 'bland-smoke-app',
  private: true,
  type: 'module',
  scripts: { build: 'tsc --noEmit && vite build', preview: `vite preview --port ${port} --strictPort` },
  dependencies: { 'bland-ui': `file:./${info!.filename}`, react: dev.react, 'react-dom': dev['react-dom'] },
  devDependencies: { stylelint: dev.stylelint, vite: dev.vite, '@vitejs/plugin-react': dev['@vitejs/plugin-react'], typescript: dev.typescript, '@types/react': dev['@types/react'], '@types/react-dom': dev['@types/react-dom'] },
}, null, 2));
// ES2023 lib: React Aria's @internationalized/number types use Intl.NumberRangeFormatPart. skipLibCheck off, so Bland's own .d.ts files are checked too.
writeFileSync(join(app, 'tsconfig.json'), JSON.stringify({
  compilerOptions: { target: 'ES2023', lib: ['ES2023', 'DOM', 'DOM.Iterable'], module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx', strict: true, skipLibCheck: false, noEmit: true, types: [] },
  include: ['src'],
}, null, 2));
writeFileSync(join(app, 'vite.config.js'), `import react from '@vitejs/plugin-react';\nexport default { plugins: [react()] };\n`);
writeFileSync(join(app, 'index.html'), `<!doctype html>\n<html lang="en"><head><meta charset="utf-8" /><title>Bland smoke</title></head>\n<body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>\n`);
writeFileSync(join(app, 'src/css.d.ts'), `declare module '*.css';\n`);
writeFileSync(join(app, 'src/main.tsx'), `// Order: tokens, fonts, base, components, then the project's brand override.
import 'bland-ui/tokens.css';
import 'bland-ui/fonts.css';
import 'bland-ui/base.css';
import 'bland-ui/styles.css';
import './brand.css';
import './app.css';
import { createRoot } from 'react-dom/client';
import { Alert, Badge, Button, CodeText, TextInput, Toggle, Tooltip, type ButtonProps } from 'bland-ui';

const primary: ButtonProps['emotion'] = 'brand';

function Section({ theme }: { theme: 'light' | 'dark' }) {
  return (
    <section data-theme={theme} data-testid={theme} className="section">
      <h2 className="title">Settings</h2>
      <Tooltip text="Saves the draft">
        <Button emotion={primary} type="primary">Save</Button>
      </Tooltip>
      <Badge emotion="success">Live</Badge>
      <TextInput label="Name" placeholder="Ada Lovelace" />
      <Toggle defaultChecked>Notifications</Toggle>
      <Alert status="warning">Heads up</Alert>
      <CodeText>npm install bland-ui</CodeText>
      <div className="accent" data-testid={theme + '-accent'}>Accent</div>
    </section>
  );
}

createRoot(document.getElementById('root')!).render(<><Section theme="light" /><Section theme="dark" /></>);
`);
writeFileSync(join(app, 'src/app.css'), `.section { display: flex; flex-wrap: wrap; gap: var(--space-md); padding: var(--space-lg); background: var(--surface-100); color: var(--text-bold); }
.accent { padding: var(--space-sm); background: var(--accent-surface-light); color: var(--accent-text); }
.title { margin: 0; font: var(--type-title-md); letter-spacing: var(--type-title-md-letter-spacing); }
`);

// 3. Install. A reused app dir would keep the old tarball's copy (same version), so drop it.
rmSync(join(app, 'node_modules/bland-ui'), { recursive: true, force: true });
rmSync(join(app, 'package-lock.json'), { force: true });
rmSync(join(app, 'src/brand.css'), { force: true });
run('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error'], app);

// 4. The brand override, made by the package's own command, as a project (or its agent) would (it exits 1 on a
// contrast warning; that's fine here). Then type-check and build.
run('npx', ['bland-ui', 'brand', '#ff5a1f', '--extra', 'accent', '--font-heading', 'Smoke Serif, serif', '--font-code', 'Smoke Mono', '--out', 'src/brand.css'], app, true);
if (!existsSync(join(app, 'src/brand.css'))) throw new Error('npx bland-ui brand wrote no brand.css');
run('npm', ['run', 'build'], app);

// 4a. `npx bland-ui info` reads the app: this version, its brand.css, no problems.
{
  console.log('$ npx bland-ui info --json');
  const result = spawnSync('npx', ['bland-ui', 'info', '--json'], { cwd: app, encoding: 'utf8' });
  const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
  const info = JSON.parse(result.stdout) as { bland: { version: string }; brand: { file: string; imported: boolean } | null; problems: string[] };
  if (info.bland.version !== version || !info.brand?.imported || info.problems.length) throw new Error(`bland-ui info: ${result.stdout}`);
  console.log(`info: bland-ui ${info.bland.version}, ${info.brand.file}, no problems`);
}

// 4c. The project lint, bland-ui/stylelint: the app's own CSS passes (brand.css is skipped), a hardcoded value fails
// with the token to use.
{
  writeFileSync(join(app, 'stylelint.config.js'), `export default { extends: ['bland-ui/stylelint'] };\n`);
  console.log('$ npx stylelint "src/**/*.css"');
  const clean = spawnSync('npx', ['stylelint', 'src/**/*.css'], { cwd: app, encoding: 'utf8' });
  if (clean.status !== 0) throw new Error(`bland-ui/stylelint rejected the app's CSS:\n${clean.stdout}${clean.stderr}`);
  writeFileSync(join(app, 'src/lint-bad.css'), '.bad { padding: 16px; }\n');
  const bad = spawnSync('npx', ['stylelint', 'src/lint-bad.css'], { cwd: app, encoding: 'utf8' });
  rmSync(join(app, 'src/lint-bad.css'), { force: true });
  if (bad.status === 0 || !`${bad.stdout}${bad.stderr}`.includes('var(--space-lg)')) throw new Error(`bland-ui/stylelint missed a hardcoded value:\n${bad.stdout}${bad.stderr}`);
  console.log('stylelint: app CSS passes, a hardcoded value fails naming var(--space-lg)');
}

// 4b. The agent skill installs the way the README says, through the shared skills CLI (any agent): its plan
// must link .agents/skills/bland-ui to the package's dist/skills/bland-ui. A dry run, so the app is left as it was.
{
  console.log('$ npx skills sync --dry-run -y');
  const sync = spawnSync('npx', ['--yes', 'skills@1', 'sync', '--dry-run', '-y'], { cwd: app, encoding: 'utf8', env: { ...process.env, DISABLE_TELEMETRY: '1' } });
  const out = `${sync.stdout}${sync.stderr}`;
  if (sync.status !== 0 || !out.includes('node_modules/bland-ui/dist/skills/bland-ui')) throw new Error(`npx skills sync did not find the bland-ui skill:\n${out}`);
  console.log('skills sync: finds bland-ui');
}

// 5. Serve the build and check it in Chromium.
const server = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { cwd: app, stdio: 'ignore' });
const problems: string[] = [];
try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  const browser = await chromium.launch();
  const page = await browser.newPage();
  // tsx compiles named inner functions with an __name() helper that page.evaluate carries into the page.
  await page.addInitScript('window.__name = (fn) => fn');
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
  await page.goto(`http://localhost:${port}/`);
  await page.evaluate(() => document.fonts.ready);

  const result = await page.evaluate(() => {
    const color = (el: Element, prop: string) => getComputedStyle(el).getPropertyValue(prop);
    const probe = (value: string, host: Element = document.body) => {
      const el = document.createElement('i');
      el.style.color = value;
      host.append(el);
      const c = getComputedStyle(el).color;
      el.remove();
      return c;
    };
    const light = document.querySelector('[data-testid=light]')!;
    const dark = document.querySelector('[data-testid=dark]')!;
    const button = light.querySelector('.bland-button')!;
    return {
      buttonFill: color(button, 'background-color'),
      brand600: probe('var(--brand-600)'),
      blandBlue: probe('#0062ff'),
      font: color(button, 'font-family'),
      interLoaded: document.fonts.check('16px Inter'),
      codeFont: color(light.querySelector('.bland-code-text__code')!, 'font-family'),
      titleFont: color(light.querySelector('.title')!, 'font-family'),
      lightSurface: color(light, 'background-color'),
      darkSurface: color(dark, 'background-color'),
      lightAccent: color(document.querySelector('[data-testid=light-accent]')!, 'color'),
      darkAccent: color(document.querySelector('[data-testid=dark-accent]')!, 'color'),
      smoothRadius: color(button, 'border-top-left-radius'),
      toggle: !!light.querySelector('input[role=switch]:checked'),
    };
  });
  console.log('\n', result);
  if (result.buttonFill !== result.brand600) problems.push(`primary button fill ${result.buttonFill} is not the brand override's 600 (${result.brand600})`);
  if (result.buttonFill === result.blandBlue) problems.push('primary button is still Bland blue: the brand override did not apply');
  if (!result.interLoaded || !result.font.includes('Inter')) problems.push(`Inter not in use (${result.font})`);
  if (!result.codeFont.startsWith('"Smoke Mono"')) problems.push(`CodeText does not follow the brand file's --font-code (${result.codeFont})`);
  // A heading font of its own reaches the Title styles while body text stays on Inter.
  if (result.titleFont !== '"Smoke Serif", serif') problems.push(`a Title style does not follow the brand file's --font-heading (${result.titleFont})`);
  if (result.lightSurface === result.darkSurface) problems.push('data-theme="dark" section has the light surface');
  if (!result.lightAccent || result.lightAccent === result.darkAccent) problems.push('extra color roles do not switch in dark');
  if (!result.toggle) problems.push('Toggle did not render checked');

  // Behaviour through the packaged React Aria: keyboard focus opens the tooltip at once.
  await page.keyboard.press('Tab');
  const tooltip = await page.getByRole('tooltip').textContent({ timeout: 2000 }).catch(() => null);
  if (tooltip !== 'Saves the draft') problems.push(`tooltip on focus: ${tooltip ?? 'none'}`);
  await page.screenshot({ path: join(app, 'smoke.png'), fullPage: true });
  await browser.close();
} finally {
  server.kill();
}

if (problems.length) {
  console.error(`\nPackage smoke test failed:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`\nPackage smoke test passed. App and screenshot: ${app}`);
