// Small pieces shared by the docs pages.
import type { ReactNode } from 'react';
import { CodeText } from '../../src/components/code-snippet/CodeText';
import { Icon } from '../../src/components/icon/Icon';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../src/components/table/Table';
import { CaretLeftIcon, CaretRightIcon } from '../../src/icons';
import type { DocsPage, Token } from './data';
import { useLiveValue } from './fontStore';
import { docsPages } from './pages';

/**
 * Docs text with code in it: each `backtick` pair becomes Code text, so prop names and values read as code.
 * Story descriptions, usage rules, prop descriptions and style page leads are written this way.
 */
export function Prose({ children }: { children: string }) {
  return (
    <>
      {children.split(/`([^`]+)`/).map((part, i) =>
        i % 2 ? (
          <CodeText key={i} size="lg">
            {part}
          </CodeText>
        ) : (
          part
        ),
      )}
    </>
  );
}

/** A CSS variable name as Code text, with its copy button. */
export function TokenName({ css }: { css: string }) {
  return (
    <CodeText size="md" copyable className="docs-token">
      {css}
    </CodeText>
  );
}

/**
 * A page's title, then its lead text and anything else that belongs to the introduction (a component's import line).
 * The contents rail lists it as Installation on component pages. `action` is a page's own button, beside the title.
 */
export function PageHeader({ title, href, action, children }: { title: string; href: string; action?: ReactNode; children?: ReactNode }) {
  return (
    <header className="docs-page-header" id="installation" data-toc={href.startsWith('#/components/') ? 'Installation' : 'Introduction'}>
      <div className="docs-title-row">
        <h1>{title}</h1>
        {action}
      </div>
      {children && <div className="docs-lead">{children}</div>}
    </header>
  );
}

/**
 * The previous and next page in sidebar order, at the foot of every page: two links joined into one outline, as stroke
 * buttons are in a Button Group (Godwin 2026-12-15, after uiarc.dev). On the first and last page the side with nowhere
 * to go stays, looks disabled and says why.
 */
export function Pager({ href }: { href: string }) {
  const at = docsPages.findIndex((p) => p.href === href);
  if (at < 0) return null;
  return (
    <nav className="docs-pager" aria-label="Previous and next page">
      <PagerLink way="prev" page={docsPages[at - 1]} />
      <PagerLink way="next" page={docsPages[at + 1]} />
    </nav>
  );
}

function PagerLink({ way, page }: { way: 'prev' | 'next'; page?: DocsPage }) {
  const back = way === 'prev';
  const icon = <Icon size="md">{back ? <CaretLeftIcon /> : <CaretRightIcon />}</Icon>;
  return (
    <a className="docs-pager-link bland-focus-ring bland-smooth" data-way={way} {...(page ? { href: page.href, rel: way } : { role: 'link', 'aria-disabled': true })}>
      {back && icon}
      <span>
        <span className="docs-pager-way">{back ? 'Previous' : 'Next'}</span> {page ? page.title : back ? 'This is the first page' : 'This is the last page'}
      </span>
      {!back && icon}
    </a>
  );
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** A titled section, listed in the page contents rail under its title. */
export function Section({ id, title, children, note, action, className, toc = true }: { id?: string; title: string; children: ReactNode; note?: ReactNode; action?: ReactNode; className?: string; toc?: boolean }) {
  return (
    <section className={`docs-section${className ? ` ${className}` : ''}`} id={id ?? slug(title)} data-toc={toc ? title : undefined}>
      {action ? (
        <div className="docs-section-heading">
          <h2>{title}</h2>
          {action}
        </div>
      ) : (
        <h2>{title}</h2>
      )}
      {note && <p className="docs-note">{note}</p>}
      {children}
    </section>
  );
}

/** Light and dark values side by side when they differ. */
export function Values({ token }: { token: Token }) {
  if (!token.dark || token.dark === token.light) return <code className="docs-value">{token.light}</code>;
  return (
    <span className="docs-values">
      <code className="docs-value">
        <span className="docs-mode">Light</span> {token.light}
      </code>
      <code className="docs-value">
        <span className="docs-mode">Dark</span> {token.dark}
      </code>
    </span>
  );
}

/** Tokens whose value names a font family: the families and the text styles built on them. */
const namesFont = (t: Token) => t.type === 'FONT_FAMILY' || t.type === 'FONT';

/**
 * A table of tokens with a visual sample per row, in Bland's Table (as the props tables). Font values are read from
 * the page, so they name the fonts picked on the Theming page's Fonts tab, as the samples show them.
 */
export function TokenTable({ items, sample, sampleLabel = 'Sample', className }: { items: Token[]; sample?: (t: Token) => ReactNode; sampleLabel?: string; className?: string }) {
  const live = useLiveValue();
  return (
    <Table size="md" className={`docs-data docs-tokens${className ? ` ${className}` : ''}`} data-sample={sample ? '' : undefined} aria-label={items[0] ? `${items[0].collection} tokens` : 'Tokens'}>
      <TableHead>
        <TableRow>
          {sample && <TableHeaderCell>{sampleLabel}</TableHeaderCell>}
          <TableHeaderCell>Token</TableHeaderCell>
          <TableHeaderCell>Value</TableHeaderCell>
          <TableHeaderCell>Use</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {items.map((t) => (
          <TableRow key={t.css}>
            {sample && <TableCell>{sample(t)}</TableCell>}
            <TableCell>
              <TokenName css={t.css} />
              <span className="docs-figma-name">{t.name}</span>
            </TableCell>
            <TableCell>
              <Values token={namesFont(t) ? { ...t, light: live(t.css, t.light) } : t} />
            </TableCell>
            <TableCell>{t.description}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
