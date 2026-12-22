// Turns Bland's resolved tokens (tokens/tokens.json + the chart palette and text styles in src/tokens/tokens.css) into
// the Design System artifact's tokens.json (docs/design-system.md). Pure: it reads nothing itself, so it can be tested.
//
// The artifact's grammar: `color` is one flat list with a value per theme ("{name}" aliases another color token);
// every other family is `{ tokens: [{ name, value, usage }] }`, at most 60 tokens each and 12 extra families; names are
// unique across families. Motion has no family there: it is a section of its own (motion.md).

export interface BlandToken {
  name: string;
  css: string;
  collection: string;
  type: string;
  description: string;
  light: string;
  dark?: string;
  aliasOf?: { light?: string; dark?: string };
}

interface Entry {
  name: string;
  value: string | { light: string; dark: string };
  usage: string;
}

interface Family {
  note?: string;
  tokens: Entry[];
}

const strip = (css: string) => css.replace(/^--/, '');
const usage = (t: BlandToken) => t.description.replace(/\s+/g, ' ').trim().slice(0, 1000);
const px = (v: string) => (v === '9999px' ? Infinity : parseFloat(v));

/**
 * The 171 Sizing tokens in three sections of at most 60 (the artifact's cap per family), by what they size.
 * A new prefix in Figma lands in `size-panels` until it is placed here.
 */
const SIZE_SECTIONS: { key: string; note: string; prefixes: string[] }[] = [
  {
    key: 'size-controls',
    note: 'Controls and fields: touch targets, inputs, digit and selection boxes, toggles and sliders.',
    prefixes: ['control', 'input', 'digit', 'selection', 'toggle', 'slider'],
  },
  {
    key: 'size-parts',
    note: 'Small parts: icons, avatars, badges, chips, spinners, the logo, fades and scrollbars.',
    prefixes: ['icon', 'avatar-xs', 'avatar-sm', 'avatar-md', 'avatar-lg', 'avatar-xl', 'avatar-2xl', 'avatar-3xl', 'indicator', 'badge', 'chip', 'pill', 'spinner', 'logo', 'fade', 'scrollbar'],
  },
  {
    key: 'size-components',
    note: 'Component parts and widths: avatar slots, messages, progress, tabs, lists and pagination. Widths named after a component are its Figma frame; in code the component fills its container.',
    prefixes: ['avatar-icon', 'avatar-slot', 'tooltip', 'notification', 'alert', 'toast', 'banner', 'progress', 'empty-state', 'tab', 'segment', 'file-tab', 'pagination', 'list', 'accordion'],
  },
  {
    key: 'size-panels',
    note: 'Panels and larger components: tables, menus, modals, sheets, popovers, the sidebar, calendar, code, upload and messaging.',
    prefixes: [],
  },
];

function sizeSection(name: string): string {
  for (const s of SIZE_SECTIONS) {
    if (s.prefixes.some((p) => name === p || name.startsWith(p + '-'))) return s.key;
  }
  return 'size-panels';
}

/** The `--chart-N` values for one theme block of tokens.css's chart palette. */
function chartBlock(css: string, selector: RegExp): Record<string, string> {
  const start = css.indexOf('/* The chart palette');
  if (start < 0) throw new Error('tokens.css has no chart palette block');
  const block = selector.exec(css.slice(start))?.[1];
  if (!block) throw new Error('chart palette: theme block not found');
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/--(chart-\d+):\s*([^;]+);/g)) {
    const v = m[2]!.trim();
    const ref = /^var\(--([\w-]+)\)$/.exec(v);
    out[m[1]!] = ref ? `{${ref[1]}}` : v;
  }
  return out;
}

export function buildTokens(tokens: BlandToken[], css: string, meta: Record<string, unknown>) {
  const colorName = new Map(tokens.filter((t) => t.type === 'COLOR').map((t) => [t.name, strip(t.css)]));
  const order: Record<string, number> = { Brand: 0, Neutral: 1, Theme: 2 };

  // A Theme role that aliases a brand or neutral step stays an alias, so the page shows it follows a rebrand.
  const themeValue = (t: BlandToken, mode: 'light' | 'dark') => {
    const target = t.aliasOf?.[mode];
    const ref = target ? colorName.get(target) : undefined;
    if (ref && ref !== strip(t.css)) return `{${ref}}`;
    return (mode === 'dark' ? t.dark : undefined) ?? t.light;
  };

  const colors: Entry[] = tokens
    .filter((t) => t.type === 'COLOR')
    .sort((a, b) => (order[a.collection] ?? 9) - (order[b.collection] ?? 9))
    .map((t) => ({
      name: strip(t.css),
      value: t.collection === 'Theme' ? { light: themeValue(t, 'light'), dark: themeValue(t, 'dark') } : { light: t.light, dark: t.dark ?? t.light },
      usage: usage(t),
    }));

  const light = chartBlock(css, /:root,\s*\[data-theme="light"\]\s*\{([^}]*)\}/);
  const dark = chartBlock(css, /\[data-theme="dark"\]\s*\{([^}]*)\}/);
  for (const key of Object.keys(light)) {
    const n = Number(key.split('-')[1]);
    colors.push({
      name: key,
      value: { light: light[key]!, dark: dark[key] ?? light[key]! },
      usage: `Chart series ${n}. ${n === 1 ? 'The brand.' : 'A generated hue, 3:1 on the page and apart from its neighbours for color-blind readers.'} For charts and data visualisation only: Bland's components never use it.`,
    });
  }

  const family = (collection: string, keep: (t: BlandToken) => boolean = () => true): Entry[] =>
    tokens.filter((t) => t.collection === collection && keep(t)).map((t) => ({ name: strip(t.css), value: t.light, usage: usage(t) }));

  const spacing = family('Spacing', (t) => !t.css.includes('columns'));
  const layout = tokens
    .filter((t) => t.collection === 'Spacing' && t.css.includes('columns'))
    .map((t) => ({ name: strip(t.css), value: t.light.replace(/px$/, ''), usage: usage(t) }));
  const radius = family('Corner Radius').sort((a, b) => px(a.value as string) - px(b.value as string));
  const stroke = family('Stroke').sort((a, b) => px(a.value as string) - px(b.value as string));
  const breakpoint = family('Breakpoints');
  const shadow: Entry[] = tokens
    .filter((t) => t.type === 'SHADOW')
    .map((t) => ({ name: strip(t.css), value: { light: t.light, dark: t.dark ?? t.light }, usage: usage(t) }));

  const sizes: Record<string, Family> = {};
  for (const s of SIZE_SECTIONS) sizes[s.key] = { note: s.note, tokens: [] };
  for (const t of family('Sizing')) sizes[sizeSection(t.name)]!.tokens.push(t);
  for (const [key, f] of Object.entries(sizes)) {
    if (f.tokens.length > 60) throw new Error(`${key} has ${f.tokens.length} tokens; the artifact shows at most 60 per family. Move a prefix in SIZE_SECTIONS.`);
  }

  // Text styles: the `font` composites in tokens.css, described by tokens.json.
  const styleUsage = new Map(tokens.filter((t) => t.type === 'FONT').map((t) => [strip(t.css), usage(t)]));
  const groups = new Map<string, { name: string; family: string; styles: Record<string, unknown>[] }>();
  for (const m of css.matchAll(/--type-([\w-]+):\s*(\d+) (\d+)px\/(\d+)px var\(--font-(\w+)\);/g)) {
    const [, name, weight, size, lineHeight] = m as unknown as [string, string, string, string, string];
    const group = name.startsWith('code-') ? 'Code' : name.charAt(0).toUpperCase() + name.slice(1).split('-')[0];
    if (!groups.has(group)) {
      groups.set(group, { name: group, family: group === 'Code' ? 'code' : ['Display', 'Heading', 'Title'].includes(group) ? 'heading' : 'body', styles: [] });
    }
    const underline = name.includes('underline');
    groups.get(group)!.styles.push({
      name,
      fontSize: `${size}px`,
      lineHeight: `${lineHeight}px`,
      fontWeight: Number(weight),
      letterSpacing: '0px',
      usage: (styleUsage.get(`type-${name}`) ?? '') + (underline ? ' Underlined.' : ''),
      ...(underline ? { sample: 'Underlined body text' } : {}),
    });
  }

  const fonts = [
    ['Inter', 'inter'],
    ['Geist Mono', 'geist-mono'],
  ].flatMap(([family, file]) => ['400', '500', '600'].map((weight) => ({ family: family!, file: `fonts/${file}-latin-${weight}-normal.woff2`, weight, style: 'normal' })));

  const out = {
    name: 'Bland',
    version: 1,
    meta,
    color: { themes: [{ id: 'light', name: 'Light' }, { id: 'dark', name: 'Dark' }], tokens: colors },
    type: {
      fonts,
      families: { body: '"Inter", system-ui, sans-serif', heading: '"Inter", system-ui, sans-serif', code: '"Geist Mono", ui-monospace, monospace' },
      groups: ['Display', 'Heading', 'Title', 'Body', 'Code'].map((g) => groups.get(g)).filter((g) => g !== undefined),
    },
    spacing: { tokens: spacing },
    radius: { tokens: radius },
    shadow: { note: 'Elevation: one box-shadow per style, an ambient and a key layer. Neutral for most raised things; the status families tint the shadow for status-colored surfaces (Toast).', tokens: shadow },
    stroke: { note: 'Border and line widths: stroke-sm for borders, stroke-md for icons, stroke-lg for focus rings.', tokens: stroke },
    ...sizes,
    breakpoint: { note: 'Mobile-first min-width values. Media queries cannot read var(), so write the number; these exist for JS.', tokens: breakpoint },
    layout: { note: 'Page grid column counts, plain numbers (see the Page grid section).', tokens: layout },
  };

  const names = [...colors, ...spacing, ...radius, ...shadow, ...stroke, ...Object.values(sizes).flatMap((f) => f.tokens), ...breakpoint, ...layout].map((t) => t.name);
  const dupes = names.filter((n, i) => names.indexOf(n) !== i);
  if (dupes.length) throw new Error(`duplicate token names across families: ${dupes.join(', ')}`);
  return out;
}

/** The Motion section's token table, from the same descriptions as everything else. */
export function motionTable(tokens: BlandToken[]): string {
  const rows = tokens
    .filter((t) => t.collection === 'Motion')
    .sort((a, b) => (a.type === b.type ? parseFloat(a.light) - parseFloat(b.light) : a.type === 'TIMING' ? -1 : 1))
    .map((t) => `| \`${t.css}\` | \`${t.light}\` | ${usage(t).replace(/\|/g, '\\|')} |`);
  return ['| Token | Value | Use |', '| --- | --- | --- |', ...rows].join('\n');
}
