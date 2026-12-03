import type { CSSProperties, HTMLAttributes } from 'react';
import { Avatar, type AvatarProps, type AvatarSize } from '../avatar/Avatar';
import './avatar-group.css';

export type AvatarGroupStack = 'first' | 'last';

/** One person in the group: every Avatar prop except `size` (the group's), plus a key and a required name. */
export interface AvatarGroupItem extends Omit<AvatarProps, 'size' | 'alt'> {
  /** Stable key for the person. */
  id: string;
  /** The person's name. Required: in a group no name is printed beside the avatar. */
  alt: string;
}

export interface AvatarGroupProps extends HTMLAttributes<HTMLUListElement> {
  /** The people, in reading order. */
  items: AvatarGroupItem[];
  /** xs 16, sm 24, md 32 (default), lg 40, xl 48, 2xl 64, 3xl 80: Avatar's sizes. */
  size?: AvatarSize;
  /** Which avatar sits on top of the stack: `first` (default) or `last`. Screen readers read first to last either way. */
  stack?: AvatarGroupStack;
  /** Shows at most this many avatars, then a "+N" circle for the rest. Omit it to show everyone. */
  max?: number;
  /** What screen readers hear for the "+N" circle. Default "N more". */
  moreLabel?: (count: number) => string;
}

const defaultMoreLabel = (count: number) => `${count} more`;

/**
 * Overlapping avatars in a row: a team, the people on a doc. A list; name it with `aria-label`.
 * Figma: Avatar page, set "Avatar Group".
 */
export function AvatarGroup({
  items,
  size = 'md',
  stack = 'first',
  max,
  moreLabel = defaultMoreLabel,
  className,
  ...rest
}: AvatarGroupProps) {
  const limit = max == null ? items.length : Math.max(1, Math.floor(max));
  const shown = items.slice(0, limit);
  const hidden = items.length - shown.length;
  // z-order only: the DOM keeps reading order. The "+N" comes last in the stack too: under the last avatar on
  // stack first (its smaller overlap keeps it readable), on top on stack last.
  const z = (index: number) => (stack === 'first' ? shown.length + 1 - index : index + 1);

  return (
    <ul
      role="list"
      {...rest}
      className={`bland-avatar-group${className ? ` ${className}` : ''}`}
      data-size={size}
      data-stack={stack}
    >
      {shown.map(({ id, ...avatar }, index) => (
        <li key={id} className="bland-avatar-group__item" style={{ '--_z': z(index) } as CSSProperties}>
          <Avatar {...avatar} size={size} />
        </li>
      ))}
      {hidden > 0 && (
        <li
          className="bland-avatar-group__item bland-avatar-group__more"
          style={{ '--_z': z(shown.length) } as CSSProperties}
        >
          <span aria-hidden="true">+{hidden}</span>
          <span className="bland-avatar-group__hidden">{moreLabel(hidden)}</span>
        </li>
      )}
    </ul>
  );
}
