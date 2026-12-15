import type { CSSProperties } from 'react';
import type { Story } from '../../../playground/story';
import type { AvatarSize } from '../avatar/Avatar';
import { AvatarGroup, type AvatarGroupItem } from './AvatarGroup';
// Figma's Avatar photo, kept local so the docs and screenshots never wait on the network.
import portrait from '../../../playground/assets/avatar-portrait.jpg';

const sizes: AvatarSize[] = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'];

const people: AvatarGroupItem[] = [
  { id: 'ada', alt: 'Ada Lovelace', src: portrait, initials: 'AL' },
  { id: 'alan', alt: 'Alan Turing', initials: 'AT' },
  { id: 'grace', alt: 'Grace Hopper' },
  { id: 'katherine', alt: 'Katherine Johnson', src: portrait, initials: 'KJ' },
  { id: 'john', alt: 'John Doe', initials: 'JD' },
  { id: 'margaret', alt: 'Margaret Hamilton', initials: 'MH' },
  { id: 'dennis', alt: 'Dennis Ritchie', initials: 'DR' },
  { id: 'barbara', alt: 'Barbara Liskov', initials: 'BL' },
];

const many: AvatarGroupItem[] = Array.from({ length: 128 }, (_, i) => ({
  id: `person-${i}`,
  alt: `Person ${i + 1}`,
  initials: `P${(i % 9) + 1}`,
}));

export default {
  title: 'Avatar Group',
  description:
    'Overlapping avatars in a row: a team, the people on a doc. `stack` picks whether the first or the last avatar sits on top; `max` folds the rest into a "+N".',
  usage: [
    'Give each person an `alt` with their name, and name the group with `aria-label` ("People on this doc").',
    'Screen readers read the people first to last whatever `stack` is, then the "+N" as "N more" (`moreLabel` rewords it).',
    'The ring between avatars is the page color, `surface-100`. On another surface, set `--bland-avatar-group-ring` to that surface token.',
    'Avatar Group isn\'t interactive. Show the full list of people elsewhere, or wrap the group in a button that opens it.',
  ],
  whenToUse: [
    'Several people share something, such as a team, a document or a call, and there is little room.',
    'Who is there matters less than how many, or the names are shown elsewhere.',
  ],
  whenNotToUse: [
    'For one person, use Avatar.',
    'For people someone has to pick, read or manage, use a list of ListItem rows.',
  ],
  variants: {
    props: { size: ['lg', 'xl', '2xl', 'sm', 'md'], stack: ['first', 'last'] },
    render: ({ size, stack }) => (
      <>
        <AvatarGroup size={size} stack={stack} items={people.slice(0, 4)} aria-label="Editors" />
        <AvatarGroup size={size} stack={stack} items={people} max={4} aria-label="Viewers" />
      </>
    ),
  },
  components: ['AvatarGroup'],
  demo: {
    component: 'AvatarGroup',
    args: { size: 'lg', stack: 'first', max: 4, people: '6', 'aria-label': 'People on this doc' },
    controls: {
      items: false,
      moreLabel: false,
      max: { kind: 'select', options: ['none', '1', '2', '3', '4', '5', '6'] },
      people: { kind: 'select', options: ['2', '3', '4', '5', '6', '7', '8'] },
    },
    render: ({ people: count, max, ...args }) => (
      <AvatarGroup
        {...(args as object)}
        items={people.slice(0, Number(count))}
        max={max === 'none' ? undefined : Number(max)}
      />
    ),
    // The snippet shows the people as data, with a sample photo path in place of the bundled image.
    code: ({ people: count, max, ...args }) => ({
      ...args,
      items: people.slice(0, Number(count)).map(({ src, ...person }) => (src ? { ...person, src: `/${person.id}.jpg` } : person)),
      max: max === 'none' ? undefined : Number(max),
    }),
  },
  render: () => (
    <>
      {(['first', 'last'] as const).map((stack) => (
        <div key={stack} className="pg-stack">
          <span className="pg-label">
            <code>stack="{stack}"</code>: the {stack} avatar on top, at every size, <code>max={'{4}'}</code>
          </span>
          {sizes.map((size) => (
            <div key={size} className="pg-row">
              <AvatarGroup
                size={size}
                stack={stack}
                max={4}
                items={people.slice(0, 7)}
                aria-label={`People on this doc (${stack}, ${size})`}
                data-testid={`group-${stack}-${size}`}
              />
            </div>
          ))}
        </div>
      ))}

      <div className="pg-stack">
        <span className="pg-label">Without <code>max</code> everyone shows; a long count grows into a pill</span>
        <div className="pg-row">
          <AvatarGroup items={people.slice(0, 3)} aria-label="Team" data-testid="no-max" />
          <AvatarGroup items={many} max={3} aria-label="Everyone" data-testid="big-count" />
          <AvatarGroup items={many} max={3} size="xs" aria-label="Everyone (xs)" />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">On another surface, point the ring at it with <code>--bland-avatar-group-ring</code></span>
        <div
          className="pg-row"
          style={
            {
              background: 'var(--surface-200)',
              padding: 'var(--space-lg)',
              '--bland-avatar-group-ring': 'var(--surface-200)',
            } as CSSProperties
          }
        >
          <AvatarGroup items={people.slice(0, 5)} max={3} aria-label="Reviewers" />
        </div>
      </div>
    </>
  ),
} satisfies Story;
