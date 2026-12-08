// Writes the release manifest and change report into dist/ (docs/manifest.md; Godwin 2026-12-08):
//   dist/manifest.json  everything a project can use from this version: CSS tokens (light, dark, description),
//                       value exports, each component's props, Bland's icons, each with a fingerprint
//   dist/changes.json   what changed since the last saved release record in releases/<version>.json
// Run by `npm run build` (after Vite, which empties dist/) and by `npm run manifest`. `--save` also writes
// releases/<version>.json, the record the next release is compared with: a release step (docs/release.md).
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { createElement, type ComponentType, type SVGProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import * as icons from '../src/icons';
import { buildManifest, compareManifests, parseExports, pickBaseline, type Changes, type Manifest, type Prop } from './manifest/core';

const root = resolve(import.meta.dirname, '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');
const pkg = JSON.parse(read('package.json')) as { name: string; version: string };

export function currentManifest(): Manifest {
  const tokensJson = JSON.parse(read('tokens/tokens.json')) as { tokens: { css: string; description?: string }[] };
  const descriptions = Object.fromEntries(tokensJson.tokens.filter((t) => t.description).map((t) => [t.css, t.description!]));
  const deprecated = (JSON.parse(read('tokens/deprecated.json')) as { tokens: { name: string; use: string; removeIn: string }[] }).tokens;

  const iconNames = Object.keys(icons).filter((n) => n.endsWith('Icon') && typeof (icons as Record<string, unknown>)[n] === 'function');
  const { names, starFrom } = parseExports(read('src/index.ts'));
  for (const from of starFrom) {
    if (from !== './icons') throw new Error(`src/index.ts: export * from '${from}' is not handled; add it to scripts/build-manifest.ts`);
    names.push(...iconNames);
  }

  if (!existsSync(join(root, 'playground/.generated/props.json'))) throw new Error('Run `npm run props` first.');
  const props = JSON.parse(read('playground/.generated/props.json')) as Record<string, { file: string; props: Prop[] }>;
  const components: Record<string, { file: string; props: Prop[]; source: string }> = {};
  for (const name of names) {
    const entry = props[name];
    if (!entry) continue;
    // Its own folder's code and CSS, stories and tests left out.
    const dir = dirname(entry.file);
    const source = readdirSync(join(root, dir))
      .filter((f) => /\.(tsx?|css)$/.test(f) && !/\.(stories|test|spec)\./.test(f))
      .sort()
      .map((f) => `${f}\n${read(join(dir, f))}`)
      .join('\n');
    components[name] = { file: entry.file, props: entry.props, source };
  }

  const iconSvgs: Record<string, string> = {};
  for (const name of iconNames) {
    const Icon = (icons as Record<string, unknown>)[name] as ComponentType<SVGProps<SVGSVGElement>>;
    iconSvgs[name] = renderToStaticMarkup(createElement(Icon));
  }

  return buildManifest({
    name: pkg.name,
    version: pkg.version,
    tokensCss: read('src/tokens/tokens.css'),
    descriptions,
    deprecated,
    exports: names,
    components,
    icons: iconSvgs,
  });
}

export function savedReleases(): Manifest[] {
  const dir = join(root, 'releases');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as Manifest);
}

export function currentChanges(manifest = currentManifest()): Changes {
  const { baseline, unreleased } = pickBaseline(pkg.version, manifest, savedReleases());
  return compareManifests(baseline, manifest, unreleased);
}

const json = (v: unknown) => JSON.stringify(v, null, 2) + '\n';

if (import.meta.main) {
  const manifest = currentManifest();
  const changes = currentChanges(manifest);
  mkdirSync(join(root, 'dist'), { recursive: true });
  writeFileSync(join(root, 'dist/manifest.json'), json(manifest));
  writeFileSync(join(root, 'dist/changes.json'), json(changes));
  const s = changes.summary;
  console.log(
    `manifest: ${Object.keys(manifest.tokens).length} tokens, ${manifest.exports.length} exports, ${Object.keys(manifest.components).length} components, ${Object.keys(manifest.icons).length} icons`,
  );
  console.log(
    `changes: ${changes.from ? `${changes.from} -> ${changes.to}${changes.unreleased ? ' (unreleased)' : ''}` : `no earlier release record, everything counts as added`}: ${s.added} added, ${s.removed} removed, ${s.changed} changed, ${s.breaking} breaking`,
  );
  for (const b of changes.breaking) console.log(`  breaking: ${b}`);
  if (process.argv.includes('--save')) {
    mkdirSync(join(root, 'releases'), { recursive: true });
    writeFileSync(join(root, `releases/${pkg.version}.json`), json(manifest));
    console.log(`saved releases/${pkg.version}.json`);
  }
}
