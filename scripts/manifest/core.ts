// The release manifest and change report (Godwin 2026-12-08, docs/manifest.md): one machine-readable record of
// everything a project can use from Bland (CSS tokens, exports, component props, icons), with a fingerprint per
// item, and the difference between two such records. Any tool reads them: the claude.ai Design System build, a
// Figma plugin, a changelog bot, a project's CI. Pure functions here; scripts/build-manifest.ts does the I/O.
import { createHash } from 'node:crypto';

export const MANIFEST_FORMAT = 1;

export type TokenEntry = { light: string; dark?: string; description?: string; deprecated?: { use: string; removeIn: string }; hash: string };
export type Prop = { name: string; type: string; required: boolean; default?: string; options?: string[] };
export type ComponentEntry = { file: string; props: Prop[]; propsHash: string; sourceHash: string };
export type Manifest = {
  $note: string;
  format: number;
  name: string;
  version: string;
  tokens: Record<string, TokenEntry>;
  exports: string[];
  components: Record<string, ComponentEntry>;
  icons: Record<string, { hash: string }>;
};

/** A short, stable fingerprint: sha256 of the value (JSON for anything but a string), first 16 hex digits. */
export const fingerprint = (value: unknown): string =>
  createHash('sha256')
    .update(typeof value === 'string' ? value : JSON.stringify(value))
    .digest('hex')
    .slice(0, 16);

/**
 * Every custom property in tokens.css with its light value and, when dark redefines it, its dark value.
 * Light is what :root and [data-theme="light"] set; dark is [data-theme="dark"]. The prefers-color-scheme
 * block repeats dark, so @media blocks are skipped.
 */
export function parseTokensCss(css: string): Record<string, { light: string; dark?: string }> {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out: Record<string, { light: string; dark?: string }> = {};
  let i = 0;
  while (i < text.length) {
    const open = text.indexOf('{', i);
    if (open < 0) break;
    const selector = text.slice(i, open).trim();
    // Find the matching close brace.
    let depth = 1;
    let j = open + 1;
    while (j < text.length && depth > 0) {
      if (text[j] === '{') depth++;
      else if (text[j] === '}') depth--;
      j++;
    }
    const body = text.slice(open + 1, j - 1);
    i = j;
    if (selector.startsWith('@')) continue;
    const dark = selector.includes('[data-theme="dark"]');
    for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
      const [, name, raw] = m as unknown as [string, string, string];
      const value = raw.trim().replace(/\s+/g, ' ');
      if (dark) {
        const entry = (out[name] ??= { light: value });
        if (entry.light !== value) entry.dark = value;
      } else {
        out[name] = { ...out[name], light: value };
      }
    }
  }
  return out;
}

/** The value exports of src/index.ts (`type` exports skipped); `export *` lines are expanded by the caller. */
export function parseExports(indexTs: string): { names: string[]; starFrom: string[] } {
  const text = indexTs.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const names: string[] = [];
  for (const m of text.matchAll(/export\s+(type\s+)?\{([^}]*)\}/g)) {
    if (m[1]) continue;
    for (const part of m[2]!.split(',')) {
      const item = part.trim();
      if (!item || item.startsWith('type ')) continue;
      names.push(item.split(/\s+as\s+/).pop()!.trim());
    }
  }
  const starFrom = [...text.matchAll(/export\s+\*\s+from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]!);
  return { names, starFrom };
}

export type ManifestInput = {
  name: string;
  version: string;
  tokensCss: string;
  descriptions: Record<string, string>;
  deprecated: { name: string; use: string; removeIn: string }[];
  exports: string[];
  components: Record<string, { file: string; props: Prop[]; source: string }>;
  icons: Record<string, string>;
};

export function buildManifest(input: ManifestInput): Manifest {
  const tokens: Record<string, TokenEntry> = {};
  const parsed = parseTokensCss(input.tokensCss);
  for (const name of Object.keys(parsed).sort()) {
    const { light, dark } = parsed[name]!;
    const description = input.descriptions[name];
    const dep = input.deprecated.find((d) => d.name === name);
    const entry: TokenEntry = { light, ...(dark !== undefined && { dark }), ...(description && { description }), hash: '' };
    if (dep) entry.deprecated = { use: dep.use, removeIn: dep.removeIn };
    entry.hash = fingerprint({ light, dark });
    tokens[name] = entry;
  }
  const components: Record<string, ComponentEntry> = {};
  for (const name of Object.keys(input.components).sort()) {
    const c = input.components[name]!;
    const props = c.props.map((p) => ({
      name: p.name,
      type: p.type,
      required: p.required,
      ...(p.default !== undefined && { default: p.default }),
      ...(p.options && { options: p.options }),
    }));
    components[name] = { file: c.file, props, propsHash: fingerprint(props), sourceHash: fingerprint(c.source) };
  }
  const icons: Record<string, { hash: string }> = {};
  for (const name of Object.keys(input.icons).sort()) icons[name] = { hash: fingerprint(input.icons[name]!) };
  return {
    $note: 'Generated by scripts/build-manifest.ts (docs/manifest.md). Everything a project can use from this version of Bland, with a fingerprint per item. Do not edit by hand.',
    format: MANIFEST_FORMAT,
    name: input.name,
    version: input.version,
    tokens,
    exports: [...new Set(input.exports)].sort(),
    components,
    icons,
  };
}

export type ValueChange = { from: string | undefined; to: string | undefined };
export type TokenChange = { name: string; light?: ValueChange; dark?: ValueChange; description?: boolean };
export type PropChange = { name: string; type?: ValueChange; required?: { from: boolean; to: boolean }; default?: ValueChange; options?: { added: string[]; removed: string[] } };
export type ComponentChange = {
  name: string;
  props?: { added: string[]; removed: string[]; changed: PropChange[] };
  /** Its own folder's code or CSS changed (props may be the same): its look or behaviour may differ. */
  source?: boolean;
};
export type Changes = {
  $note: string;
  format: number;
  name: string;
  from: string | null;
  to: string;
  /** True when this build differs from the saved record of its own version: work not yet released. */
  unreleased: boolean;
  summary: { added: number; removed: number; changed: number; breaking: number };
  tokens: { added: string[]; removed: { name: string; wasDeprecated: boolean }[]; changed: TokenChange[]; deprecated: string[] };
  exports: { added: string[]; removed: string[] };
  components: { added: string[]; removed: string[]; changed: ComponentChange[] };
  icons: { added: string[]; removed: string[]; changed: string[] };
  /** Anything a project may have to change for: removals that were not deprecated first, props removed or newly required, options removed. */
  breaking: string[];
};

const keysDiff = (a: Record<string, unknown> | string[], b: Record<string, unknown> | string[]) => {
  const ka = new Set(Array.isArray(a) ? a : Object.keys(a));
  const kb = new Set(Array.isArray(b) ? b : Object.keys(b));
  return { added: [...kb].filter((k) => !ka.has(k)).sort(), removed: [...ka].filter((k) => !kb.has(k)).sort(), both: [...kb].filter((k) => ka.has(k)).sort() };
};

/** What changed from `prev` to `next`. `prev` null means there is no earlier record: everything counts as added. */
export function compareManifests(prev: Manifest | null, next: Manifest, unreleased = false): Changes {
  const before: Manifest = prev ?? { ...next, version: '', tokens: {}, exports: [], components: {}, icons: {} };
  const breaking: string[] = [];

  const t = keysDiff(before.tokens, next.tokens);
  const tokenChanged: TokenChange[] = [];
  for (const name of t.both) {
    const a = before.tokens[name]!;
    const b = next.tokens[name]!;
    const c: TokenChange = { name };
    if (a.light !== b.light) c.light = { from: a.light, to: b.light };
    if (a.dark !== b.dark) c.dark = { from: a.dark, to: b.dark };
    if ((a.description ?? '') !== (b.description ?? '')) c.description = true;
    if (Object.keys(c).length > 1) tokenChanged.push(c);
  }
  const tokenRemoved = t.removed.map((name) => ({ name, wasDeprecated: Boolean(before.tokens[name]!.deprecated) }));
  for (const r of tokenRemoved) if (!r.wasDeprecated) breaking.push(`Token ${r.name} was removed without being deprecated first.`);
  const newlyDeprecated = Object.keys(next.tokens).filter((n) => next.tokens[n]!.deprecated && !before.tokens[n]?.deprecated).sort();

  const e = keysDiff(before.exports, next.exports);
  for (const name of e.removed) breaking.push(`Export ${name} was removed.`);

  const c = keysDiff(before.components, next.components);
  const compChanged: ComponentChange[] = [];
  for (const name of c.both) {
    const a = before.components[name]!;
    const b = next.components[name]!;
    const change: ComponentChange = { name };
    if (a.propsHash !== b.propsHash) {
      const pa = Object.fromEntries(a.props.map((p) => [p.name, p]));
      const pb = Object.fromEntries(b.props.map((p) => [p.name, p]));
      const p = keysDiff(pa, pb);
      const changed: PropChange[] = [];
      for (const n of p.both) {
        const x = pa[n]!;
        const y = pb[n]!;
        const pc: PropChange = { name: n };
        if (x.type !== y.type) pc.type = { from: x.type, to: y.type };
        if (x.required !== y.required) pc.required = { from: x.required, to: y.required };
        if (x.default !== y.default) pc.default = { from: x.default, to: y.default };
        const o = keysDiff(x.options ?? [], y.options ?? []);
        if (o.added.length || o.removed.length) pc.options = { added: o.added, removed: o.removed };
        if (Object.keys(pc).length > 1) changed.push(pc);
        if (!x.required && y.required) breaking.push(`${name}: prop ${n} is now required.`);
        if (o.removed.length) breaking.push(`${name}: prop ${n} lost option${o.removed.length > 1 ? 's' : ''} ${o.removed.join(', ')}.`);
      }
      for (const n of p.removed) breaking.push(`${name}: prop ${n} was removed.`);
      for (const n of p.added) if (pb[n]!.required) breaking.push(`${name}: new prop ${n} is required.`);
      if (p.added.length || p.removed.length || changed.length) change.props = { added: p.added, removed: p.removed, changed };
    }
    if (a.sourceHash !== b.sourceHash) change.source = true;
    if (change.props || change.source) compChanged.push(change);
  }

  const i = keysDiff(before.icons, next.icons);
  const iconChanged = i.both.filter((n) => before.icons[n]!.hash !== next.icons[n]!.hash);

  const added = t.added.length + e.added.length + c.added.length + i.added.length;
  const removed = t.removed.length + e.removed.length + c.removed.length + i.removed.length;
  const changed = tokenChanged.length + compChanged.length + iconChanged.length;
  return {
    $note: 'Generated by scripts/build-manifest.ts (docs/manifest.md): what changed in Bland between two versions. Do not edit by hand.',
    format: MANIFEST_FORMAT,
    name: next.name,
    from: prev ? prev.version : null,
    to: next.version,
    unreleased,
    summary: { added, removed, changed, breaking: breaking.length },
    tokens: { added: t.added, removed: tokenRemoved, changed: tokenChanged, deprecated: newlyDeprecated },
    exports: { added: e.added, removed: e.removed },
    components: { added: c.added, removed: c.removed, changed: compChanged },
    icons: { added: i.added, removed: i.removed, changed: iconChanged },
    breaking,
  };
}

/** Semver-ish compare for x.y.z (pre-release tags sort before their release). */
export function compareVersions(a: string, b: string): number {
  const parse = (v: string) => {
    const [core, pre] = v.split('-', 2) as [string, string | undefined];
    return { nums: core.split('.').map(Number), pre };
  };
  const x = parse(a);
  const y = parse(b);
  for (let k = 0; k < 3; k++) if ((x.nums[k] ?? 0) !== (y.nums[k] ?? 0)) return (x.nums[k] ?? 0) - (y.nums[k] ?? 0);
  if (x.pre === y.pre) return 0;
  if (x.pre === undefined) return 1;
  if (y.pre === undefined) return -1;
  return x.pre < y.pre ? -1 : 1;
}

/**
 * Which saved release record to compare against. A record of this very version that differs from the build means
 * work after that release (compare with it, `unreleased`); one that matches means this is the release build itself
 * (compare with the release before). Otherwise the newest record older than this version.
 */
export function pickBaseline(
  version: string,
  current: Manifest,
  saved: Manifest[],
): { baseline: Manifest | null; unreleased: boolean } {
  const same = saved.find((m) => m.version === version);
  const sameContent = (m: Manifest) => JSON.stringify({ ...m, $note: '' }) === JSON.stringify({ ...current, $note: '' });
  if (same && !sameContent(same)) return { baseline: same, unreleased: true };
  const older = saved.filter((m) => compareVersions(m.version, version) < 0).sort((a, b) => compareVersions(b.version, a.version));
  return { baseline: older[0] ?? null, unreleased: false };
}
