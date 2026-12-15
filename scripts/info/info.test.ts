// Tests for `bland-ui info` (npm run test:info).
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

import { format, importsIn, inspect, readBrand } from './core';

function project(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), 'bland-info-'));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

const base = {
  'package.json': JSON.stringify({ dependencies: { 'bland-ui': '^0.5.0', react: '^19.0.0', '@phosphor-icons/react': '^2.1.0' } }),
  'node_modules/bland-ui/package.json': JSON.stringify({ version: '0.5.0' }),
  'node_modules/react/package.json': JSON.stringify({ version: '19.2.0' }),
  'package-lock.json': '{}',
};
const brand = `/* Brand override for Bland: generated from #ff5a1f at step 400, neutrals full tint. */
:root { --brand-500: #df4500; --font-body: "Söhne", system-ui, sans-serif; }
[data-theme="light"] { --accent-surface-strong: var(--accent-600); --chart-1: var(--brand-600); }`;
const goodMain = `import 'bland-ui/tokens.css';\nimport 'bland-ui/fonts.css';\nimport 'bland-ui/base.css';\nimport 'bland-ui/styles.css';\nimport './brand.css';\n`;

test('a project set up right has no problems', () => {
  const info = inspect(project({ ...base, 'src/main.tsx': goodMain, 'src/brand.css': brand }));
  assert.deepEqual(info.problems, []);
  assert.equal(info.bland.version, '0.5.0');
  assert.equal(info.react, '19.2.0');
  assert.equal(info.packageManager, 'npm');
  assert.deepEqual(info.iconLibraries, ['@phosphor-icons/react']);
  assert.deepEqual(info.stylesheets, [{ file: 'src/main.tsx', imports: ['tokens.css', 'fonts.css', 'base.css', 'styles.css', 'brand.css'] }]);
  assert.equal(info.brand?.file, 'src/brand.css');
  assert.equal(info.brand?.imported, true);
  assert.equal(info.brand?.color, '#ff5a1f');
  assert.deepEqual(info.brand?.extras, ['accent']);
  assert.equal(info.brand?.fonts.body, '"Söhne", system-ui, sans-serif');
  assert.match(format(info), /No problems found/);
});

test('the brand file before Bland\'s stylesheets is reported', () => {
  const main = `import './brand.css';\nimport 'bland-ui/tokens.css';\nimport 'bland-ui/fonts.css';\nimport 'bland-ui/base.css';\nimport 'bland-ui/styles.css';\n`;
  const info = inspect(project({ ...base, 'src/main.tsx': main, 'src/brand.css': brand }));
  assert.equal(info.problems.length, 1);
  assert.match(info.problems[0]!, /the order is tokens\.css, fonts\.css, base\.css, styles\.css, brand\.css/);
});

test('missing stylesheets, an unimported brand file and an old React are reported', () => {
  const info = inspect(project({ ...base, 'node_modules/react/package.json': JSON.stringify({ version: '18.3.1' }), 'src/index.css': `@import 'bland-ui/tokens.css';\n`, 'src/theme/colors.css': brand }));
  const text = info.problems.join('\n');
  assert.match(text, /React 18\.3\.1/);
  assert.match(text, /base\.css is not imported/);
  assert.match(text, /styles\.css is not imported/);
  assert.match(text, /fonts\.css is not imported/);
  assert.match(text, /src\/theme\/colors\.css is not imported/);
});

test('fonts.css may be left out when brand.css replaces all three fonts', () => {
  const allFonts = brand.replace('--font-body', '--font-heading: "Lora", serif; --font-code: "Fira Code", monospace; --font-body');
  const main = `import 'bland-ui/tokens.css';\nimport 'bland-ui/base.css';\nimport 'bland-ui/styles.css';\nimport './brand.css';\n`;
  assert.deepEqual(inspect(project({ ...base, 'src/main.tsx': main, 'src/brand.css': allFonts })).problems, []);
});

test('no bland-ui installed', () => {
  const info = inspect(project({ 'package.json': '{}' }));
  assert.match(info.problems[0]!, /npm install bland-ui/);
  assert.equal(info.brand, null);
  assert.match(format(info), /Bland's own blue/);
});

test('an outdated copy of the skill is reported, a link is not', () => {
  const skill = '---\nname: bland-ui\n---\n# Bland (bland-ui 0.4.0)\n';
  const copied = inspect(project({ ...base, 'src/main.tsx': goodMain, 'src/brand.css': brand, '.agents/skills/bland-ui/SKILL.md': skill }));
  assert.deepEqual(copied.skill, [{ path: '.agents/skills/bland-ui', linked: false, version: '0.4.0' }]);
  assert.match(copied.problems.join('\n'), /copy for bland-ui 0\.4\.0, but 0\.5\.0 is installed/);

  const root = project({ ...base, 'src/main.tsx': goodMain, 'src/brand.css': brand, 'node_modules/bland-ui/dist/skills/bland-ui/SKILL.md': skill.replace('0.4.0', '0.5.0') });
  mkdirSync(join(root, '.agents/skills'), { recursive: true });
  symlinkSync(join(root, 'node_modules/bland-ui/dist/skills/bland-ui'), join(root, '.agents/skills/bland-ui'));
  const linked = inspect(root);
  assert.deepEqual(linked.skill, [{ path: '.agents/skills/bland-ui', linked: true, version: '0.5.0' }]);
  assert.deepEqual(linked.problems, []);
});

test('imports are read in source order from CSS and JS', () => {
  assert.deepEqual(importsIn(`@import "bland-ui/base.css";\n@import url('bland-ui/tokens.css');\n@import "./brand.css";`, 'brand.css'), ['base.css', 'tokens.css', 'brand.css']);
  assert.deepEqual(importsIn(`import 'some-brand.css';`, 'brand.css'), []);
});

test('a hand-made brand file is still found', () => {
  assert.deepEqual(readBrand(':root { --brand-600: #c13a00; }'), { color: null, step: null, neutrals: null, extras: [], fonts: {}, chart: false });
});

test('the page styles a starter came with are reported while something imports them', () => {
  const good = { ...base, 'src/brand.css': brand };
  const vite = ':root {\n  --social-bg: rgba(244, 243, 236, 0.5);\n}\n#root {\n  width: 1126px;\n}\n';
  const viteOld = ':root {\n  font-family: system-ui, Avenir, Helvetica, Arial, sans-serif;\n}\n';
  const next = ':root {\n  --background: #ffffff;\n  --foreground: #171717;\n}\nbody {\n  color: var(--foreground);\n  background: var(--background);\n  font-family: Arial, Helvetica, sans-serif;\n}\n';
  for (const css of [vite, viteOld]) {
    const { problems } = inspect(project({ ...good, 'src/main.tsx': `import './index.css';\n${goodMain}`, 'src/index.css': css }));
    assert.equal(problems.length, 1);
    assert.match(problems[0]!, /^src\/index\.css still has the Vite starter's page styles/);
  }
  const inNext = inspect(project({ ...good, 'src/app/layout.tsx': `import './globals.css';\n${goodMain}`, 'src/app/globals.css': next }));
  assert.match(inNext.problems.join('\n'), /^src\/app\/globals\.css still has the Next\.js starter's page styles/);
  // Not imported, emptied, or the project's own styles: nothing to say.
  assert.deepEqual(inspect(project({ ...good, 'src/main.tsx': goodMain, 'src/index.css': vite })).problems, []);
  assert.deepEqual(inspect(project({ ...good, 'src/main.tsx': `import './index.css';\n${goodMain}`, 'src/index.css': 'body { background: var(--surface-200); }\n' })).problems, []);
});

test('bland-ui and React installed in a folder above count as installed', () => {
  const root = project({ 'node_modules/bland-ui/package.json': JSON.stringify({ version: '0.5.0' }), 'node_modules/react/package.json': JSON.stringify({ version: '19.2.0' }), 'apps/web/package.json': base['package.json'], 'apps/web/src/main.tsx': goodMain, 'apps/web/src/brand.css': brand });
  const info = inspect(join(root, 'apps/web'));
  assert.deepEqual(info.problems, []);
  assert.equal(info.bland.version, '0.5.0');
  assert.equal(info.react, '19.2.0');
});

test('Yarn without node_modules: asks to be run through Yarn, not to install again', () => {
  const { 'package.json': pkg } = base;
  const info = inspect(project({ 'package.json': pkg, '.pnp.cjs': '', 'yarn.lock': '', 'src/main.tsx': goodMain, 'src/brand.css': brand }));
  assert.equal(info.plugAndPlay, true);
  assert.equal(info.problems.length, 1);
  assert.match(info.problems[0]!, /yarn bland-ui info/);
  assert.match(format(info), /nodeLinker: node-modules/);
});
