// How to install Bland in a project, start to finish (Godwin 2026-12-15, the order modelled on uiarc.dev's page).
// The content is in installationSteps.ts, shared with the Markdown that Copy for AI agent copies.
import { Fragment, useState, type ReactNode } from 'react';
import { IconButton } from '../../src/components/button/IconButton';
import { CodeSnippet } from '../../src/components/code-snippet/CodeSnippet';
import { CodeText } from '../../src/components/code-snippet/CodeText';
import { useCopy } from '../../src/components/code-snippet/copy';
import { Link } from '../../src/components/link/Link';
import { Tooltip } from '../../src/components/tooltip/Tooltip';
import { CheckIcon, CopyIcon } from '../../src/icons';
import { highlight } from './highlight';
import { commandFor, frameworks, installationMarkdown, lead, managers, steps, type Block, type Framework, type Manager } from './installationSteps';
import { installationPage } from './pages';
import { PageHeader, Section } from './parts';

/** The steps' text: `code`, **bold** (which may hold code) and [links](url). A link to another site opens a new tab. */
function Text({ children }: { children: string }): ReactNode {
  return children.split(/(\*\*.+?\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/).map((part, i) => {
    const link = /^\[(.+)\]\((.+)\)$/.exec(part);
    if (link) {
      const away = link[2]!.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {};
      return (
        <Link key={i} href={link[2]!} {...away}>
          {link[1]}
        </Link>
      );
    }
    if (part.startsWith('**')) return <strong key={i}><Text>{part.slice(2, -2)}</Text></strong>;
    if (part.startsWith('`')) return <CodeText key={i} size="lg">{part.slice(1, -1)}</CodeText>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

function CopyForAgent() {
  const { copied, copy, status } = useCopy('Copied');
  return (
    <>
      <Tooltip text="Copy for AI agent" placement="top">
        <IconButton type="stroke" icon={copied ? <CheckIcon /> : <CopyIcon />} aria-label="Copy for AI agent" onClick={() => copy(installationMarkdown())} />
      </Tooltip>
      {status}
    </>
  );
}

export function Installation() {
  // One pick for the whole page: every command follows the package manager, every file the framework.
  const [manager, setManager] = useState<Manager>('npm');
  const [framework, setFramework] = useState<Framework>('vite');
  const { folder, label } = frameworks.find((f) => f.id === framework)!;

  const draw = (block: Block) => {
    if ('text' in block)
      return (
        <p className="docs-note">
          <Text>{block.text}</Text>
        </p>
      );
    if ('list' in block)
      return (
        <ul className="docs-intro-list">
          {block.list.map((item) => (
            <li key={item}>
              <Text>{item}</Text>
            </li>
          ))}
        </ul>
      );
    if ('command' in block)
      return (
        <CodeSnippet
          code={Object.fromEntries(managers.map((m) => [m.id, commandFor(block, m.id, folder)]))}
          languages={[...managers]}
          language={manager}
          onLanguageChange={(id) => setManager(id as Manager)}
          switcher="tabs"
          languageLabel="Package manager"
          lineNumbers={false}
        />
      );
    if ('files' in block)
      return (
        <CodeSnippet
          files={frameworks.map((f) => ({ id: f.id, ...block.files[f.id] }))}
          file={framework}
          onFileChange={(id) => setFramework(id as Framework)}
          languages={[{ id: 'tsx', label }]}
          highlight={highlight}
        />
      );
    const language = [{ id: block.language, label: block.label }];
    return block.file ? (
      <CodeSnippet files={[{ id: block.file, name: block.file, code: block.code }]} languages={language} highlight={highlight} lineNumbers={false} />
    ) : (
      <CodeSnippet code={{ [block.language]: block.code }} languages={language} highlight={highlight} lineNumbers={false} />
    );
  };

  return (
    <>
      <PageHeader title="Installation" href={installationPage.href} action={<CopyForAgent />}>
        <p>{lead} Pick your package manager in any command below and the rest of the page follows.</p>
      </PageHeader>
      {steps.map((step) => (
        <Section key={step.title} title={step.title} className="docs-intro-section">
          {step.blocks.map((block, i) => (
            <Fragment key={i}>{draw(block)}</Fragment>
          ))}
        </Section>
      ))}
    </>
  );
}
