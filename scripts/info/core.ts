// `npx bland-ui info` (Godwin 2026-12-03): what a project's Bland setup is, for its agent (`--json`) or a person.
// Modelled on shadcn's `shadcn info`: the agent skill's first step is to run it, so the agent works from the
// project as it is (version, stylesheets and their order, brand.css and what it sets, React, the icon library,
// the skill copy) instead of guessing. Read only: it never changes a file.
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join, relative } from 'node:path';

export const SHEETS = ['tokens.css', 'fonts.css', 'base.css', 'styles.css'] as const;
export type Sheet = (typeof SHEETS)[number];

export type Info = {
  root: string;
  bland: { installed: boolean; version: string | null };
  react: string | null;
  packageManager: 'npm' | 'pnpm' | 'yarn' | 'bun' | null;
  /** Yarn's Plug'n'Play: packages stay zipped, with no node_modules. */
  plugAndPlay: boolean;
  iconLibraries: string[];
  stylesheets: { file: string; imports: string[] }[];
  brand: {
    file: string;
    imported: boolean;
    color: string | null;
    step: string | null;
    neutrals: string | null;
    extras: string[];
    fonts: { body?: string; heading?: string; code?: string };
    chart: boolean;
  } | null;
  skill: { path: string; linked: boolean; version: string | null }[];
  problems: string[];
};

const ICONS = ['@phosphor-icons/react', 'phosphor-react', 'lucide-react', '@tabler/icons-react', '@heroicons/react', 'react-icons', '@radix-ui/react-icons', '@iconify/react'];
const SKIP = new Set(['node_modules', 'dist', 'build', 'out', '.git', '.next', '.nuxt', '.svelte-kit', '.turbo', '.vercel', '.cache', 'coverage', '.agents', '.claude']);
const SOURCE = /\.(css|scss|sass|less|tsx?|jsx?|mjs|cjs|html|vue|svelte|astro)$/;

const readJson = (path: string): Record<string, any> | null => {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
};

/**
 * An installed package's package.json: in the project's node_modules, or where Node finds it from there, which is a
 * folder above in a monorepo and Yarn's zipped cache under Plug'n'Play (only in a command Yarn itself runs).
 */
function installed(root: string, name: string): Record<string, any> | null {
  const here = readJson(join(root, 'node_modules', name, 'package.json'));
  if (here) return here;
  try {
    return readJson(createRequire(join(root, 'package.json')).resolve(`${name}/package.json`));
  } catch {
    return null;
  }
}

/** Page styles a framework's starter comes with. They restyle <body> and #root over Bland's base.css. */
const STARTERS: { name: string; is: (css: string) => boolean }[] = [
  { name: 'Vite', is: (css) => /--social-bg:/.test(css) || /system-ui, Avenir, Helvetica/.test(css) || /\.logo\.react:hover/.test(css) },
  { name: 'Next.js', is: (css) => /--foreground: #171717/.test(css) && /\bbody\s*\{[^}]*(var\(--background\)|font-family: Arial)/.test(css) },
];

function sourceFiles(root: string, limit = 4000): string[] {
  const files: string[] = [];
  const walk = (dir: string, depth: number) => {
    if (depth > 8 || files.length >= limit) return;
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.name.startsWith('.') && entry.isDirectory()) continue;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!SKIP.has(entry.name)) walk(path, depth + 1);
      } else if (SOURCE.test(entry.name)) files.push(path);
    }
  };
  walk(root, 0);
  return files;
}

/** The Bland stylesheets a file imports, in source order, plus any import of `brandName`. */
export function importsIn(text: string, brandName?: string): string[] {
  const found: { at: number; name: string }[] = [];
  for (const m of text.matchAll(/bland-ui\/(tokens|fonts|base|styles)\.css/g)) found.push({ at: m.index!, name: `${m[1]}.css` });
  if (brandName) {
    const escaped = brandName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    for (const m of text.matchAll(new RegExp(`['"(/]${escaped}['")]`, 'g'))) found.push({ at: m.index!, name: brandName });
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.name);
}

/** What a brand override file sets: the header the generator writes, extras, fonts, chart. */
export function readBrand(text: string) {
  const header = text.match(/generated from (#[0-9a-f]{6})(?: at step (\d+))?(?:, neutrals (\w+))?/i);
  const extras = [...new Set([...text.matchAll(/--([a-z][a-z0-9-]*?)-surface-strong:/g)].map((m) => m[1]!))].filter((n) => !['brand', 'danger', 'success', 'warning'].includes(n));
  const font = (role: string) => text.match(new RegExp(`--font-${role}:\\s*([^;]+);`))?.[1]!.trim();
  const fonts: { body?: string; heading?: string; code?: string } = {};
  for (const role of ['body', 'heading', 'code'] as const) {
    const value = font(role);
    if (value) fonts[role] = value;
  }
  return { color: header?.[1] ?? null, step: header?.[2] ?? null, neutrals: header?.[3] ?? null, extras, fonts, chart: /--chart-1:/.test(text) };
}

const isBrandFile = (text: string) => /Brand override for Bland/.test(text) || /--brand-(500|600):\s*#/.test(text);

export function inspect(root: string): Info {
  const problems: string[] = [];
  const pkg = readJson(join(root, 'package.json'));
  const deps: Record<string, string> = { ...pkg?.dependencies, ...pkg?.devDependencies, ...pkg?.peerDependencies };

  const blandPkg = installed(root, 'bland-ui');
  const plugAndPlay = existsSync(join(root, '.pnp.cjs')) && !existsSync(join(root, 'node_modules/bland-ui'));
  const bland = { installed: !!blandPkg, version: (blandPkg?.version as string) ?? null };
  if (!bland.installed) problems.push(plugAndPlay && deps['bland-ui'] ? 'This project keeps its packages in Yarn\'s own store, which only Yarn can read: run yarn bland-ui info.' : deps['bland-ui'] ? 'bland-ui is in package.json but not installed: run your package manager\'s install.' : 'bland-ui is not installed: npm install bland-ui');

  const react = (installed(root, 'react')?.version as string) ?? deps.react ?? null;
  if (react && /^\D*(\d+)/.test(react) && Number(react.match(/^\D*(\d+)/)![1]) < 19) problems.push(`React ${react}: Bland needs React 19.`);

  const lock: [string, Info['packageManager']][] = [['pnpm-lock.yaml', 'pnpm'], ['yarn.lock', 'yarn'], ['bun.lockb', 'bun'], ['bun.lock', 'bun'], ['package-lock.json', 'npm']];
  const packageManager = lock.find(([file]) => existsSync(join(root, file)))?.[1] ?? null;
  const iconLibraries = ICONS.filter((name) => deps[name]);

  const files = sourceFiles(root);
  const texts = new Map<string, string>();
  const read = (file: string) => {
    if (!texts.has(file)) {
      try {
        texts.set(file, readFileSync(file, 'utf8'));
      } catch {
        texts.set(file, '');
      }
    }
    return texts.get(file)!;
  };

  const brandFile = files.find((f) => /\.css$/.test(f) && isBrandFile(read(f)));
  const brandName = brandFile ? basename(brandFile) : undefined;

  const stylesheets = files
    .map((file) => ({ file: relative(root, file), imports: importsIn(read(file), brandName) }))
    .filter((s) => s.imports.length && (!brandFile || s.file !== relative(root, brandFile)));

  const imported = new Set(stylesheets.flatMap((s) => s.imports));
  for (const sheet of SHEETS) {
    if (imported.has(sheet)) continue;
    if (sheet === 'fonts.css') continue; // checked below, with the fonts
    problems.push(`bland-ui/${sheet} is not imported anywhere.`);
  }
  for (const { file, imports } of stylesheets) {
    const order = [...SHEETS, ...(brandName ? [brandName] : [])];
    const positions = imports.map((name) => order.indexOf(name as Sheet));
    if (positions.some((p, i) => i > 0 && p < positions[i - 1]!)) problems.push(`${file} imports them as ${imports.join(', ')}; the order is ${order.filter((n) => imports.includes(n)).join(', ')}.`);
  }

  for (const file of files) {
    if (!/\.css$/.test(file) || file === brandFile) continue;
    const starter = STARTERS.find((s) => s.is(read(file)));
    if (!starter) continue;
    const used = files.some((other) => other !== file && importsIn(read(other), basename(file)).includes(basename(file)));
    if (used) problems.push(`${relative(root, file)} still has the ${starter.name} starter's page styles, which change Bland's: remove them, or the file's import.`);
  }

  let brand: Info['brand'] = null;
  if (brandFile) {
    const facts = readBrand(read(brandFile));
    brand = { file: relative(root, brandFile), imported: !!brandName && imported.has(brandName), ...facts };
    if (!brand.imported) problems.push(`${brand.file} is not imported: import it after bland-ui/styles.css.`);
  }
  const allFonts = !!(brand?.fonts.body && brand.fonts.heading && brand.fonts.code);
  if (!imported.has('fonts.css') && !allFonts) problems.push('bland-ui/fonts.css is not imported: Inter and Geist Mono won\'t load (skip it only when brand.css replaces all three fonts).');

  const skill: Info['skill'] = [];
  for (const dir of ['.agents/skills/bland-ui', '.claude/skills/bland-ui', '.cursor/skills/bland-ui', '.codex/skills/bland-ui', '.github/skills/bland-ui']) {
    const path = join(root, dir);
    if (!existsSync(join(path, 'SKILL.md'))) continue;
    const version = readFileSync(join(path, 'SKILL.md'), 'utf8').match(/bland-ui (\d+\.\d+\.\d+)/)?.[1] ?? null;
    const linked = lstatSync(path).isSymbolicLink();
    skill.push({ path: dir, linked, version });
    if (!linked && version && bland.version && version !== bland.version) problems.push(`${dir} is a copy for bland-ui ${version}, but ${bland.version} is installed: run npx skills sync -y (or copy node_modules/bland-ui/dist/skills/bland-ui again).`);
  }

  return { root, bland, react, packageManager, plugAndPlay, iconLibraries, stylesheets, brand, skill, problems };
}

export function format(info: Info): string {
  const lines: string[] = [];
  const row = (label: string, value: string) => lines.push(`${label.padEnd(14)}${value}`);
  row('bland-ui', info.bland.version ?? 'not installed');
  row('React', info.react ?? 'not found');
  row('Icons', info.iconLibraries.join(', ') || 'none found (any SVG works)');
  if (info.stylesheets.length) for (const s of info.stylesheets) row('Stylesheets', `${s.file}: ${s.imports.join(', ')}`);
  else row('Stylesheets', 'no Bland stylesheet imports found');
  if (info.brand) {
    const b = info.brand;
    row('Brand', `${b.file}${b.imported ? '' : ' (not imported)'}${b.color ? `, from ${b.color}${b.step ? ` at step ${b.step}` : ''}` : ', made by hand'}${b.neutrals ? `, neutrals ${b.neutrals}` : ''}`);
    if (b.extras.length) row('Extra colors', b.extras.join(', '));
    const fonts = Object.entries(b.fonts).map(([role, value]) => `${role} ${value}`);
    if (fonts.length) row('Fonts', fonts.join('; '));
  } else row('Brand', 'none: Bland\'s own blue (make one with npx bland-ui brand "#hex" --out src/brand.css)');
  for (const s of info.skill) row('Agent skill', `${s.path} (${s.linked ? 'linked, follows upgrades' : `copy${s.version ? ` for ${s.version}` : ''}`})`);
  if (!info.skill.length) row('Agent skill', info.plugAndPlay ? 'not installed (npx skills sync -y, after setting nodeLinker: node-modules in .yarnrc.yml)' : 'not installed (npx skills sync -y)');
  lines.push('');
  if (info.problems.length) {
    lines.push('Problems:');
    for (const p of info.problems) lines.push(`  - ${p}`);
  } else lines.push('No problems found.');
  return lines.join('\n');
}
