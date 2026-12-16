// What changed in each release, from CHANGELOG.md (releases.ts). Figma 7753:231341: the dates beside the article,
// one picked at a time, with that day's changes as cards.
import { Fragment, useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';
import { Banner } from '../../src/components/banner/Banner';
import { IconButton } from '../../src/components/button/IconButton';
import { CodeText } from '../../src/components/code-snippet/CodeText';
import { Link } from '../../src/components/link/Link';
import { tokenMs } from '../../src/components/overlay/floating';
import { ScrollArea } from '../../src/components/scroll-area/ScrollArea';
import { CaretLeftIcon, CaretRightIcon } from '../../src/icons';
import { changelogIntro, releaseDays, releaseYears, shortDate, type Change, type Release } from './releases';
import { changelogPage } from './pages';
import { PageHeader } from './parts';
import './changelog.css';

const REPO_URL = 'https://github.com/JGodwyn/bland-design-system/blob/main/';

/** The Markdown an entry uses: `code`, [links](url) and **bold**. A link to a file in the repo opens it on GitHub. */
function Markdown({ children }: { children: string }) {
  const nodes: ReactNode[] = [];
  let at = 0;
  for (const m of children.matchAll(/`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|\*\*(.+?)\*\*/g)) {
    nodes.push(children.slice(at, m.index));
    if (m[1]) nodes.push(<CodeText size="lg">{m[1]}</CodeText>);
    else if (m[2])
      nodes.push(
        <Link href={new URL(m[3]!, REPO_URL).href} target="_blank" rel="noreferrer">
          <Markdown>{m[2]}</Markdown>
        </Link>,
      );
    else
      nodes.push(
        <strong>
          <Markdown>{m[4]!}</Markdown>
        </strong>,
      );
    at = m.index + m[0].length;
  }
  nodes.push(children.slice(at));
  return nodes.map((node, i) => <Fragment key={i}>{node}</Fragment>);
}

const wideQuery = matchMedia('(min-width: 1280px)'); // breakpoint/xl
const useWide = () =>
  useSyncExternalStore(
    (on) => {
      wideQuery.addEventListener('change', on);
      return () => wideQuery.removeEventListener('change', on);
    },
    () => wideQuery.matches,
  );

type Place = { x: number; y: number; width: number; height: number; fontSize: number };
/** Where the tint and each date show in the list right now, in the middle of a move too. */
function readPlaces(list: HTMLElement) {
  const origin = list.getBoundingClientRect();
  return new Map(
    [...list.querySelectorAll<HTMLElement>('[data-move]')].map((el): [string, Place] => {
      const { left, top, width, height } = el.getBoundingClientRect();
      const fontSize = (parseFloat(getComputedStyle(el).fontSize) * height) / el.offsetHeight;
      return [el.dataset.move!, { x: left - origin.left + width / 2, y: top - origin.top + height / 2, width, height, fontSize }];
    }),
  );
}

/**
 * Eases the list from `before` to what it shows now: the tint moves to the picked date, that date grows into its new
 * size and the former one shrinks into its own, and the dates between them shift over. Returns the running animations.
 */
function movePlaces(list: HTMLElement, before: Map<string, Place>) {
  const timing = { duration: tokenMs('--duration-lg'), easing: getComputedStyle(list).getPropertyValue('--easing-out') };
  const now = readPlaces(list);
  return [...list.querySelectorAll<HTMLElement>('[data-move]')].flatMap((el) => {
    const from = before.get(el.dataset.move!);
    const to = now.get(el.dataset.move!)!;
    if (!from) return [];
    const scale = el.matches('time') ? `${from.fontSize / to.fontSize}` : `${from.width / to.width} ${from.height / to.height}`;
    return [el.animate({ translate: [`${from.x - to.x}px ${from.y - to.y}px`, '0 0'], scale: [scale, '1'] }, timing)];
  });
}

const dayHref = (date: string) => `${changelogPage.href}/${date}`;

/** The year switcher and that year's release dates: a column beside the article, a row above the cards on smaller screens. */
function Dates({ picked }: { picked: string }) {
  const wide = useWide();
  const nav = useRef<HTMLElement>(null);
  const year = picked.slice(0, 4);
  const days = releaseDays.filter((d) => d.date.startsWith(year));
  const yearAt = releaseYears.indexOf(year);
  const older = releaseYears[yearAt + 1];
  const newer = releaseYears[yearAt - 1];
  const go = (to: string) => () => {
    location.hash = dayHref(releaseDays.find((d) => d.date.startsWith(to))!.date);
  };

  // A press on a date notes where everything is; once the new date is picked, it all eases from there. Not from the
  // keyboard, nor under reduced motion: those change at once.
  const list = useRef<HTMLUListElement>(null);
  const before = useRef<Map<string, Place>>(undefined);
  const moving = useRef<Animation[]>([]);
  const press = (e: MouseEvent) => {
    const still = e.detail === 0 || matchMedia('(prefers-reduced-motion: reduce)').matches;
    before.current = still ? undefined : readPlaces(list.current!);
  };
  useLayoutEffect(() => {
    for (const animation of moving.current) animation.cancel();
    moving.current = before.current ? movePlaces(list.current!, before.current) : [];
    before.current = undefined;
  }, [picked]);

  // A long list scrolls: keep the picked date in view in it.
  useLayoutEffect(() => {
    const current = nav.current?.querySelector('[aria-current]');
    const viewport = nav.current?.querySelector('.bland-scroll-area__viewport');
    if (!current || !viewport) return;
    const c = current.getBoundingClientRect();
    const v = viewport.getBoundingClientRect();
    const behavior = moving.current.length ? 'smooth' : 'auto';
    if (c.top < v.top || c.bottom > v.bottom) viewport.scrollBy({ top: c.top - v.top - (v.height - c.height) / 2, behavior });
    if (c.left < v.left || c.right > v.right) viewport.scrollBy({ left: c.left - v.left - (v.width - c.width) / 2, behavior });
  }, [picked, wide]);

  return (
    <nav ref={nav} className="docs-log-dates" aria-label="Release dates">
      <div className="docs-log-year bland-smooth">
        <IconButton size="xs" type="ghost" icon={<CaretLeftIcon />} aria-label={older ? `Previous year: ${older}` : 'Previous year'} disabled={!older} onClick={older ? go(older) : undefined} />
        <span>{year}</span>
        <IconButton size="xs" type="ghost" icon={<CaretRightIcon />} aria-label={newer ? `Next year: ${newer}` : 'Next year'} disabled={!newer} onClick={newer ? go(newer) : undefined} />
      </div>
      <ScrollArea className="docs-log-scroll" axis={wide ? 'y' : 'x'} scrollbar={false}>
        <ul ref={list} className="docs-log-list">
          {days.map(({ date }) => (
            <li key={date}>
              {date === picked && <span className="docs-log-tint" data-move="tint" aria-hidden="true" />}
              <a href={dayHref(date)} className="docs-log-date bland-focus-ring" aria-current={date === picked ? 'page' : undefined} onClick={press}>
                <time dateTime={date} data-move={date}>{shortDate(date)}</time>
              </a>
            </li>
          ))}
        </ul>
      </ScrollArea>
    </nav>
  );
}

/** One change. An entry without a title of its own ("Nothing to change in a project.") is titled Note. */
function ChangeCard({ release, change }: { release: Release; change: Change }) {
  return (
    <article className="docs-log-card">
      <header className="docs-log-card-head">
        <h2>
          <Markdown>{change.title ?? 'Note'}</Markdown>
        </h2>
        <span>
          {release.version} ({release.date})
        </span>
      </header>
      {(change.text.length > 0 || change.items.length > 0) && (
        <div className="docs-log-card-box">
          {change.text.map((text) => (
            <p key={text}>
              <Markdown>{text}</Markdown>
            </p>
          ))}
          {change.items.length > 0 && (
            <ul>
              {change.items.map((item) => (
                <li key={item}>
                  <Markdown>{item}</Markdown>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </article>
  );
}

const NOTE_KEY = 'bland-docs-changelog-note';
function noteClosed() {
  try {
    return localStorage.getItem(NOTE_KEY) === 'closed';
  } catch {
    return false;
  }
}

/** `date` comes from the address (#/changelog/2026-12-12); without one, or with one that has no release, the latest shows. */
export function Changelog({ date }: { date?: string }) {
  const day = releaseDays.find((d) => d.date === date) ?? releaseDays[0]!;
  const cards = useRef<HTMLElement>(null);
  const shown = useRef(day.date);
  const [note, setNote] = useState(() => !noteClosed());
  // Stays closed on later visits. Focus goes on to the picked date, as the close button leaves with the note.
  const closeNote = () => {
    setNote(false);
    document.querySelector<HTMLElement>('.docs-log-date[aria-current]')?.focus({ preventScroll: true });
    try {
      localStorage.setItem(NOTE_KEY, 'closed');
    } catch {
      /* Private mode: closed for this visit only. */
    }
  };

  // Another date starts at its first card: back to the top when that has scrolled away, otherwise the page stays put,
  // so the row of dates on a phone doesn't move from under the finger.
  useLayoutEffect(() => {
    if (shown.current === day.date) return;
    shown.current = day.date;
    const bar = document.querySelector('.docs-toolbar')?.getBoundingClientRect().bottom ?? 0;
    if (cards.current!.getBoundingClientRect().top < bar) window.scrollTo({ top: 0 });
  }, [day.date]);

  return (
    <div className="docs-log">
      <div className="docs-log-intro">
        <PageHeader title="Changelog" href={changelogPage.href} />
        {note && (
          <Banner colored onClose={closeNote}>
            <Markdown>{changelogIntro}</Markdown>
          </Banner>
        )}
      </div>
      <Dates picked={day.date} />
      <section ref={cards} className="docs-log-cards" aria-label={`Changes on ${shortDate(day.date)} ${day.date.slice(0, 4)}`}>
        {day.releases.flatMap((release) => release.changes.map((change, i) => <ChangeCard key={`${release.version}-${i}`} release={release} change={change} />))}
      </section>
    </div>
  );
}
