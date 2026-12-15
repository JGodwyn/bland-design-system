// CHANGELOG.md, read as data for the Changelog page when the site is built, so a release updates the page by itself.
import source from '../../CHANGELOG.md?raw';

/** A change: its bold opening words as the title (none when the entry has no bold start), and the rest. */
export type Change = { title?: string; text: string[]; items: string[] };
export type Release = { version: string; date: string; changes: Change[] };
/** Everything released on one day, newest version first. */
export type ReleaseDay = { date: string; releases: Release[] };

/**
 * `- **Title.** Description`, with any indented text or list under it. Bold words that start a sentence
 * ("**Notification without an icon** has 16px …") are the title too, and the sentence stays whole under it.
 */
function parseChange(lines: string[]): Change {
  const text: string[] = [''];
  const items: string[] = [];
  let list = false;
  for (const line of lines) {
    const item = line.match(/^\s+[-*] (.*)$/);
    if (item) {
      items.push(item[1]!);
      list = true;
    } else if (!line.trim()) {
      if (text.at(-1)) text.push('');
      list = false;
    } else if (list) items[items.length - 1] += ` ${line.trim()}`;
    else text[text.length - 1] = `${text.at(-1)} ${line.trim()}`.trim();
  }
  const bold = text[0]!.match(/^\*\*(.+?)\*\*\s*/);
  let title: string | undefined;
  if (bold) {
    title = bold[1]!.replace(/[.:]$/, '');
    const rest = text[0]!.slice(bold[0].length);
    const oneSentence = title === bold[1] && /^[a-z]/.test(rest);
    // On its own line the rest starts with a capital, unless its first word is a name like blandui.com.
    text[0] = oneSentence ? `${title} ${rest}` : rest.replace(/^[a-z]+(?=\s)/, (word) => word[0]!.toUpperCase() + word.slice(1));
  }
  return { title, text: text.filter(Boolean), items };
}

/** A release's closing line when an upgrade needs no edits. As a card of its own it reads as an empty entry, so it is left out. */
const saysNothing = (change: Change) => !change.title && change.items.length === 0 && /^Nothing (else )?to change in a project\.$/.test(change.text.join(' '));

/** A release's lines: each top-level bullet with what is indented under it, or a plain paragraph. */
function parseChanges(body: string): Change[] {
  const changes: string[][] = [];
  let open = false;
  for (const line of body.split('\n')) {
    if (line.startsWith('- ')) {
      changes.push([line.slice(2)]);
      open = true;
    } else if (!line.trim()) {
      if (changes.length) changes.at(-1)!.push('');
      open = false;
    } else if (open || (/^\s/.test(line) && changes.length)) changes.at(-1)!.push(line);
    else {
      changes.push([line]);
      open = true;
    }
  }
  return changes.map(parseChange).filter((change) => !saysNothing(change));
}

// The file is the intro, then one `## ` section per version. Only dated ones are releases: Unreleased is not on npm yet.
const [head = '', ...sections] = source.replace(/\r\n/g, '\n').split(/^## /m);

/** The paragraph under the file's title: how versions work. */
export const changelogIntro = head.replace(/^# .*$/m, '').trim();

const releases: Release[] = sections.flatMap((section) => {
  const end = section.indexOf('\n');
  const heading = section.slice(0, end < 0 ? undefined : end).match(/^(\S+) \((\d{4}-\d{2}-\d{2})\)/);
  return heading ? [{ version: heading[1]!, date: heading[2]!, changes: parseChanges(section.slice(end + 1)) }] : [];
});

/** Newest first. */
export const releaseDays: ReleaseDay[] = [...new Set(releases.map((r) => r.date))]
  .sort()
  .reverse()
  .map((date) => ({ date, releases: releases.filter((r) => r.date === date) }));

/** Newest first. */
export const releaseYears = [...new Set(releaseDays.map((d) => d.date.slice(0, 4)))];

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** 2026-12-12 as "12th Dec". */
export function shortDate(date: string) {
  const day = Number(date.slice(8));
  const ending = day > 10 && day < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][day % 10] ?? 'th');
  return `${day}${ending} ${months[Number(date.slice(5, 7)) - 1]}`;
}
