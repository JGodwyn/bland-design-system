import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildManifest, compareManifests, compareVersions, parseExports, parseTokensCss, pickBaseline, type ManifestInput } from './core';

const css = `/* header */
:root { --brand-0: #fff; }
:root, [data-theme="light"] { color-scheme: light; --surface-100: var(--neutral-0); --space-md: 16px; }
[data-theme="dark"] { --surface-100: var(--neutral-950); }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --surface-100: #000; } }
`;

const input = (over: Partial<ManifestInput> = {}): ManifestInput => ({
  name: 'bland-ui',
  version: '1.0.0',
  tokensCss: css,
  descriptions: { '--space-md': 'Default gap.' },
  deprecated: [],
  exports: ['Button', 'CheckIcon'],
  components: { Button: { file: 'src/components/button/Button.tsx', props: [{ name: 'size', type: 'ButtonSize', required: false, default: 'md', options: ['sm', 'md'] }], source: 'a' } },
  icons: { CheckIcon: '<svg/>' },
  ...over,
});

test('parseTokensCss reads light and dark, skips @media', () => {
  const t = parseTokensCss(css);
  assert.deepEqual(t['--surface-100'], { light: 'var(--neutral-0)', dark: 'var(--neutral-950)' });
  assert.deepEqual(t['--space-md'], { light: '16px' });
  assert.deepEqual(t['--brand-0'], { light: '#fff' });
});

test('parseExports keeps value exports only', () => {
  const r = parseExports(`export { A, type B, C as D } from './a';\nexport type { E } from './e';\nexport * from './icons';`);
  assert.deepEqual(r.names, ['A', 'D']);
  assert.deepEqual(r.starFrom, ['./icons']);
});

test('the same input gives the same manifest', () => {
  assert.deepEqual(buildManifest(input()), buildManifest(input()));
});

test('no changes between identical manifests', () => {
  const c = compareManifests(buildManifest(input()), buildManifest(input()));
  assert.deepEqual(c.summary, { added: 0, removed: 0, changed: 0, breaking: 0 });
});

test('token value, removal and deprecation', () => {
  const a = buildManifest(input());
  const b = buildManifest(
    input({
      tokensCss: css.replace('16px', '20px').replace('--brand-0: #fff;', ''),
      deprecated: [{ name: '--surface-100', use: '--surface-base', removeIn: '1.1.0' }],
    }),
  );
  const c = compareManifests(a, b);
  assert.deepEqual(c.tokens.changed, [{ name: '--space-md', light: { from: '16px', to: '20px' } }]);
  assert.deepEqual(c.tokens.removed, [{ name: '--brand-0', wasDeprecated: false }]);
  assert.deepEqual(c.tokens.deprecated, ['--surface-100']);
  assert.equal(c.breaking.length, 1);
});

test('a deprecated token removed later is not breaking', () => {
  const a = buildManifest(input({ deprecated: [{ name: '--brand-0', use: '--brand-50', removeIn: '1.1.0' }] }));
  const b = buildManifest(input({ tokensCss: css.replace('--brand-0: #fff;', '') }));
  const c = compareManifests(a, b);
  assert.deepEqual(c.tokens.removed, [{ name: '--brand-0', wasDeprecated: true }]);
  assert.equal(c.breaking.length, 0);
});

test('prop changes and breaking ones', () => {
  const a = buildManifest(input());
  const b = buildManifest(
    input({
      components: {
        Button: {
          file: 'src/components/button/Button.tsx',
          props: [
            { name: 'size', type: 'ButtonSize', required: true, options: ['md', 'lg'] },
            { name: 'loading', type: 'boolean', required: false },
          ],
          source: 'b',
        },
      },
    }),
  );
  const [btn] = compareManifests(a, b).components.changed;
  assert.equal(btn!.source, true);
  assert.deepEqual(btn!.props!.added, ['loading']);
  assert.deepEqual(btn!.props!.changed[0]!.options, { added: ['lg'], removed: ['sm'] });
  const breaking = compareManifests(a, b).breaking;
  assert.ok(breaking.some((s) => s.includes('now required')));
  assert.ok(breaking.some((s) => s.includes('lost option sm')));
});

test('exports and icons', () => {
  const a = buildManifest(input());
  const b = buildManifest(input({ exports: ['Button', 'XIcon'], icons: { XIcon: '<svg/>' } }));
  const c = compareManifests(a, b);
  assert.deepEqual(c.exports, { added: ['XIcon'], removed: ['CheckIcon'] });
  assert.deepEqual(c.icons, { added: ['XIcon'], removed: ['CheckIcon'], changed: [] });
});

test('compareVersions', () => {
  assert.ok(compareVersions('0.10.0', '0.9.1') > 0);
  assert.ok(compareVersions('1.0.0-beta.1', '1.0.0') < 0);
  assert.equal(compareVersions('0.5.0', '0.5.0'), 0);
});

test('pickBaseline: unreleased work, the release build, a new version', () => {
  const r050 = buildManifest(input({ version: '0.5.0' }));
  const r040 = buildManifest(input({ version: '0.4.0', icons: {} }));
  const work = buildManifest(input({ version: '0.5.0', icons: { CheckIcon: '<svg>2</svg>' } }));
  assert.deepEqual(pickBaseline('0.5.0', work, [r040, r050]), { baseline: r050, unreleased: true });
  assert.deepEqual(pickBaseline('0.5.0', r050, [r040, r050]), { baseline: r040, unreleased: false });
  const next = buildManifest(input({ version: '0.6.0' }));
  assert.deepEqual(pickBaseline('0.6.0', next, [r040, r050]), { baseline: r050, unreleased: false });
});
