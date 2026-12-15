// The Installation page's content, once: Installation.tsx draws it, and `installationMarkdown` writes the same steps
// as Markdown for an AI agent (the page's copy button, and /docs/installation.md from scripts/build-llms.ts).
// Text may hold `code`, **bold** and [links](url). No DOM or React here: the build script reads it in Node.
// Every command and file was run in a throwaway app (EXECUTIONS.md); run a changed step again before editing it.

const DOCS_URL = 'https://blandui.com/docs/';

export const managers = [
  { id: 'npm', label: 'npm' },
  { id: 'pnpm', label: 'pnpm' },
  { id: 'yarn', label: 'Yarn' },
  { id: 'bun', label: 'Bun' },
] as const;
export type Manager = (typeof managers)[number]['id'];

/** `folder` is where the framework's starter keeps its files: what the brand and lint commands point at. */
export const frameworks = [
  { id: 'vite', label: 'Vite', folder: 'src' },
  { id: 'next', label: 'Next.js', folder: 'app' },
] as const;
export type Framework = (typeof frameworks)[number]['id'];

/** The same command for each package manager: `add` a package, `run` a command a package installed, or `fetch` one from npm and run it. */
const prefix = {
  add: { npm: 'npm install', pnpm: 'pnpm add', yarn: 'yarn add', bun: 'bun add' },
  addDev: { npm: 'npm install -D', pnpm: 'pnpm add -D', yarn: 'yarn add -D', bun: 'bun add -D' },
  run: { npm: 'npx', pnpm: 'pnpm exec', yarn: 'yarn', bun: 'bunx' },
  fetch: { npm: 'npx', pnpm: 'pnpm dlx', yarn: 'yarn dlx', bun: 'bunx' },
} satisfies Record<string, Record<Manager, string>>;

export type Block =
  | { text: string }
  | { list: string[] }
  /** A command, written after the package manager's own start. FOLDER stands for the framework's folder. */
  | { command: keyof typeof prefix; rest: string }
  /** One file, in its Vite and its Next.js version. */
  | { files: Record<Framework, { name: string; code: string }> }
  | { code: string; language: string; label: string; file?: string };
export type Step = { title: string; blocks: Block[] };

export const commandFor = (block: { command: keyof typeof prefix; rest: string }, manager: Manager, folder: string) =>
  `${prefix[block.command][manager]} ${block.rest.replace('FOLDER', folder)}`;

const styles = `import 'bland-ui/tokens.css';
import 'bland-ui/fonts.css';
import 'bland-ui/base.css';
import 'bland-ui/styles.css';`;

// The Vite and Next.js versions of a file have the same number of lines: the tabs follow
// each other, and a taller file above would push the pressed tab away (Safari does not hold the scroll position).
const entry = (imports: string) => ({
  vite: {
    name: 'src/main.tsx',
    code: `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
${imports}
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`,
  },
  next: {
    name: 'app/layout.tsx',
    code: `import type { ReactNode } from 'react';
${imports}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
`,
  },
});

const form = (name: string) => `import { Button, TextInput } from 'bland-ui';

export default function ${name}() {
  return (
    <form>
      <TextInput label="Email" type="email" />
      <Button htmlType="submit">Subscribe</Button>
    </form>
  );
}
`;
const firstComponent = {
  vite: { name: 'src/App.tsx', code: form('App') },
  next: { name: 'app/page.tsx', code: form('Page') },
};

export const lead = 'Add Bland to a React project: install one package, load its styles once, then import the components you need.';

export const steps: Step[] = [
  {
    title: 'What you need',
    blocks: [{ list: ['**React 19.** Bland does not work with React 18.', '**A build tool that loads CSS from packages.** Vite, Next.js, webpack and Parcel all do.'] }],
  },
  {
    title: 'Install the package',
    blocks: [{ text: 'In your project’s folder, run:' }, { command: 'add', rest: 'bland-ui' }],
  },
  {
    title: 'Load the styles',
    blocks: [
      { text: 'Import the four stylesheets once, in this order, in the file that starts your app: `src/main.tsx` in Vite, `app/layout.tsx` in Next.js.' },
      { files: entry(styles) },
      {
        list: [
          '`tokens.css`: every color, size and space, in light and dark.',
          '`fonts.css`: Inter and Geist Mono. Skip it only if you replace every font with your own.',
          '`base.css`: page defaults, focus rings and smooth corners.',
          '`styles.css`: how every component looks.',
        ],
      },
      { text: 'Starting from a new project? Remove the starter’s own CSS first, or it will restyle your page: `index.css` and `App.css` in Vite, `globals.css` in Next.js.' },
    ],
  },
  {
    title: 'Use a component',
    blocks: [
      { text: 'Import what you need from `bland-ui`. In Next.js, a file that handles clicks or typing still starts with `\'use client\'`, as with any React component.' },
      { files: firstComponent },
    ],
  },
  {
    title: 'Add your brand',
    blocks: [
      { text: 'Bland starts out blue. Give this command your own color, and it writes a `brand.css` with your whole palette, then tells you about any colors that are hard to read together.' },
      { command: 'run', rest: 'bland-ui brand "#7c3aed" --fix --out FOLDER/brand.css' },
      { text: 'Then import that file after the other four, so your colors win:' },
      { files: entry(`${styles}\nimport './brand.css';`) },
      { text: 'Rather see it first? Try colors and fonts on the [Theming](#/brand) page, then copy the result into the same file.' },
    ],
  },
  {
    title: 'Light and dark',
    blocks: [
      { text: 'Both themes are built in, and Bland follows the person’s system setting. To choose one yourself, set `data-theme` to `light` or `dark` on `<html>`. Remove it to follow the system again.' },
      { code: '<html data-theme="dark">\n', language: 'html', label: 'HTML' },
    ],
  },
  {
    title: 'Set up your AI agent',
    blocks: [
      {
        text: 'Bland comes with a guide for AI coding agents: how to load it, which token to use where, and every component’s props. This command links the guide into your project for Codex, Cursor, Copilot, Claude Code and any other agent that reads skills. It uses the [skills tool](https://github.com/vercel-labs/skills), which needs Node 22.20 or later.',
      },
      { command: 'fetch', rest: 'skills sync -y' },
      { text: 'The guide follows your installed version, so upgrading Bland upgrades it too. On Yarn 1, use the npm command.' },
    ],
  },
  {
    title: 'Keep to the tokens',
    blocks: [
      {
        text: 'Optional. Bland has rules for [Stylelint](https://stylelint.io), a tool that checks CSS. They point out any typed-in color, size or space in your own CSS, and name the token to use instead.',
      },
      { command: 'addDev', rest: 'stylelint' },
      { code: '{ "extends": ["bland-ui/stylelint"] }\n', language: 'json', label: 'JSON', file: '.stylelintrc.json' },
      { command: 'run', rest: 'stylelint "FOLDER/**/*.css"' },
    ],
  },
  {
    title: 'Check your setup',
    blocks: [
      { text: 'This command reads your project and lists what it finds: the version, the stylesheets and their order, your brand, and anything that needs fixing, such as a missing stylesheet or CSS left over from the starter. It changes nothing.' },
      { command: 'run', rest: 'bland-ui info' },
    ],
  },
  {
    title: 'Common problems',
    blocks: [
      {
        list: [
          '**Components show without their colors or spacing.** One of the four stylesheets is missing. Load all of them, in the order above.',
          '**Your brand color does not show.** Load `brand.css` after the other four, and keep its values on `:root`.',
          '**Text or page layout looks off in a new project.** The starter’s own CSS is still there. Remove it: `index.css` and `App.css` in Vite, `globals.css` in Next.js.',
          '**Yarn: the agent guide can’t find Bland.** Yarn 2 and later keep packages out of `node_modules`, where the skills tool looks. Add `nodeLinker: node-modules` to `.yarnrc.yml`, then run `yarn install`.',
          '**pnpm installs an older version right after a release.** pnpm waits a day before it picks up a new version. To get it sooner, add its number, as in `pnpm add bland-ui@1.2.3`.',
        ],
      },
    ],
  },
  {
    title: 'Without a build tool',
    blocks: [
      {
        text: 'The components need a build tool, but the tokens are plain CSS that works on any page. Copy `tokens.css` and `base.css` from `node_modules/bland-ui/dist/` to your site, link them in this order, and load the fonts yourself.',
      },
      { code: '<link rel="stylesheet" href="/bland/tokens.css" />\n<link rel="stylesheet" href="/bland/base.css" />\n', language: 'html', label: 'HTML' },
    ],
  },
  {
    title: 'Upgrade',
    blocks: [
      { text: 'Install the latest version, then read the [changelog](#/changelog) for what is new. When something is renamed, the old name keeps working for one minor version, so you have time to switch.' },
      { command: 'add', rest: 'bland-ui@latest' },
    ],
  },
];

const fence = (language: string, code: string) => `\`\`\`${language}\n${code.trimEnd()}\n\`\`\``;

function blockMarkdown(block: Block): string {
  if ('text' in block) return block.text.replace(/\]\(#/g, `](${DOCS_URL}#`);
  if ('list' in block) return block.list.map((item) => `- ${item}`).join('\n');
  if ('command' in block) {
    const lines = managers.map((m) => `- ${m.label}: \`${commandFor(block, m.id, 'src')}\``).join('\n');
    return block.rest.includes('FOLDER') ? `${lines}\n\nIn Next.js, use \`app/\` in place of \`src/\`, or the folder that holds \`layout.tsx\`.` : lines;
  }
  if ('files' in block) return frameworks.map((f) => `${f.label}, \`${block.files[f.id].name}\`:\n\n${fence('tsx', block.files[f.id].code)}`).join('\n\n');
  return `${block.file ? `\`${block.file}\`:\n\n` : ''}${fence(block.language, block.code)}`;
}

/** The whole page for an agent: every package manager and both frameworks, whatever is picked on the page. */
export const installationMarkdown = () =>
  [
    '# Install Bland in a project',
    lead,
    `Follow the steps in order. Use the package manager and framework the project already uses: each command and file is listed for all of them, so run one, not every one. Keep the project’s own code in the files you edit. \`#7c3aed\` is an example color: ask for the project’s brand color, or skip that step. The page these steps come from: ${DOCS_URL}#/installation`,
    ...steps.flatMap((s) => [`## ${s.title}`, ...s.blocks.map(blockMarkdown)]),
  ].join('\n\n') + '\n';
