// The docs site's first page: what Bland is, what is in it, and how to start (Figma 7739:189444, Godwin 2026-12-15).
import type { ReactNode } from 'react';
import { CodeSnippet } from '../../src/components/code-snippet/CodeSnippet';
import { Link } from '../../src/components/link/Link';
import { inCollection, stories, tokens, type DocsPage } from './data';
import { brandPage, componentPageList, installationPage, introductionPage, PageIcon, stylePageList } from './pages';
import { PageHeader, Prose, Section } from './parts';

const FIGMA_URL = 'https://www.figma.com/design/32J76yQH71a7sENjf60RqD/Bland-Design-System';
const GITHUB_URL = 'https://github.com/JGodwyn/bland-design-system';
const NPM_URL = 'https://www.npmjs.com/package/bland-ui';

/** A component page's sections, in the order they appear. */
const reading = [
  { name: 'Installation', text: 'what the component is for, and the line that imports it.' },
  { name: 'Playground', text: 'try the component with your own text and options. The code below it follows every change, ready to copy.' },
  { name: 'Variants', text: 'the main looks side by side.' },
  { name: 'Usage', text: 'when to pick it, and when another component fits better.' },
  { name: 'Props', text: 'every prop with its type, its default and what it does.' },
];

/** A dotted box in a brand-tinted tray. */
const Tray = ({ children }: { children: ReactNode }) => (
  <div className="docs-intro-tray bland-smooth">
    <div className="docs-intro-box docs-dots bland-smooth">{children}</div>
  </div>
);

const Tiles = ({ pages }: { pages: DocsPage[] }) => (
  <Tray>
    <ul className="docs-tiles">
      {pages.map((p) => (
        <li key={p.href} className="docs-tile-halo bland-smooth">
          <a className="docs-tile bland-focus-ring bland-smooth" href={p.href}>
            <PageIcon page={p} />
            {p.title}
          </a>
        </li>
      ))}
    </ul>
  </Tray>
);

const Shell = ({ code }: { code: string }) => <CodeSnippet code={{ bash: code }} languages={[{ id: 'bash', label: 'Terminal' }]} />;

export function Introduction() {
  const stats = [
    { n: tokens.length, label: 'Tokens' },
    { n: inCollection('Theme').length, label: 'Theme colors' },
    { n: stories.length, label: 'Components' },
  ];
  return (
    <>
      <PageHeader title="Bland design system" href={introductionPage.href}>
        <div className="docs-intro-text">
          <p>
            Bland is a React design system you make your own. It has {stories.length} components built on {tokens.length} design tokens: named values for color, type, spacing,
            corners, shadows and motion. Components read every value from those tokens, so one change reaches all of them, in light and dark.
          </p>
          <p>
            Start with your brand color. Bland makes the rest of the palette from it: 13 brand steps, grays that lean toward your brand, and colors for charts. Bring your own fonts
            too. The <Link href={brandPage.href}>Theming</Link> page lets you try it all on this site, then copy it as one CSS file.
          </p>
          <p>
            <Prose>
              {
                'You install Bland from npm as `bland-ui`. It comes with a guide for AI coding agents, and the public site adds an `llms.txt` index and a Markdown page for every component, so your agent can look up the right piece and its props. Every demo here runs the same code you install, so the keyboard behavior, loading states and motion you try are what you get.'
              }
            </Prose>
          </p>
        </div>
      </PageHeader>

      <Tray>
        <ul className="docs-stats">
          {stats.map((s) => (
            <li key={s.label} className="docs-stat bland-smooth">
              <span className="docs-stat-card bland-smooth">
                <span className="docs-stat-n">{s.n}</span>
                <span className="docs-stat-l">{s.label}</span>
              </span>
            </li>
          ))}
        </ul>
      </Tray>

      <Section title="Foundations" className="docs-intro-section" note="The shared decisions under every component. Each page lists its tokens, shows what they look like and says when to use them.">
        <Tiles pages={stylePageList} />
      </Section>

      <Section title="Components" className="docs-intro-section" note="Single jobs, from a button to a date picker. Each one works with a keyboard and a screen reader, and follows your brand and theme.">
        <Tiles pages={componentPageList} />
      </Section>

      <Section title="Reading a component page" className="docs-intro-section" note="Every component page has the same order, so you can jump straight to the part you need.">
        <ul className="docs-intro-list">
          {reading.map((r) => (
            <li key={r.name}>
              <strong>{r.name}:</strong> {r.text}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Use it in a project" className="docs-intro-section" note="Install one package, load its styles, and import the components you want.">
        <Shell code="npm install bland-ui" />
        <p className="docs-note">
          The <Link href={installationPage.href}>Installation</Link> page has every step: other package managers, Vite and Next.js, your brand, dark mode, and fixes for common problems.
        </p>
      </Section>

      <Section
        title="Set up your AI agent"
        className="docs-intro-section"
        note="The guide that comes with the package tells an agent how to load Bland, which token to use where, and every component’s props for the version you installed. After installing Bland, link it into your project with one command. It works with Codex, Cursor, Copilot, Claude Code and any other agent that reads skills."
      >
        <Shell code="npx skills sync -y" />
      </Section>

      <Section title="Next steps" className="docs-intro-section">
        <ul className="docs-intro-list">
          <li>
            <Link href={installationPage.href}>Installation</Link>: add Bland to your project, step by step.
          </li>
          <li>
            <Link href={brandPage.href}>Theming</Link>: make Bland match your brand.
          </li>
          <li>
            <Link href={FIGMA_URL} target="_blank" rel="noreferrer">
              Figma file
            </Link>
            : the same components and tokens, for designing.
          </li>
          <li>
            <Link href={GITHUB_URL} target="_blank" rel="noreferrer">
              GitHub
            </Link>
            : the source code, free to use under the MIT license.
          </li>
          <li>
            <Link href={NPM_URL} target="_blank" rel="noreferrer">
              npm
            </Link>
            : the package and its versions.
          </li>
        </ul>
      </Section>
    </>
  );
}
