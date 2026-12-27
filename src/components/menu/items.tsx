import type { HTMLAttributes, ReactNode, Ref } from 'react';
import { Item, Section } from 'react-stately';
import { CheckIcon } from '../../icons';
import { Icon } from '../icon/Icon';

export type MenuSize = 'sm' | 'md' | 'lg';

/** One row of a Menu or a Dropdown (Figma `_menu-item`). */
export interface MenuItemData {
  /** Unique key: what `onAction`, `value` and `selectedKeys` report. */
  id: string;
  /** Wraps onto more lines when it is long. */
  label: ReactNode;
  /** The text typeahead and screen readers use. Needed when `label` is not a string. */
  textValue?: string;
  /** An icon or an Avatar in the 24px leading slot. */
  leading?: ReactNode;
  /** A shortcut, a caret or a Badge. Keep it non-interactive. */
  trailing?: ReactNode;
  /** A destructive action, label in `text-danger`. */
  danger?: boolean;
  /** Shown, skipped by the keyboard, cannot be chosen. */
  disabled?: boolean;
  /** A line along the row's bottom edge, to separate it from the next group. */
  divider?: boolean;
}

/** Rows under a small heading, among a Menu's or a Dropdown's `items`. A line separates it from what comes before and after. */
export interface MenuSectionData {
  /** Unique among the items' ids too. */
  id: string;
  /** Names the group on screen and for screen readers. Can't be chosen, and the keyboard skips it. */
  heading: ReactNode;
  /** The group's rows, top to bottom. */
  items: MenuItemData[];
}

/** What `items` takes: rows, groups of rows under a heading, or both. */
export type MenuEntry = MenuItemData | MenuSectionData;

export const isSection = (entry: MenuEntry): entry is MenuSectionData => 'items' in entry;

/** Every row, whether or not it sits in a group. */
export const rowsOf = (entries: MenuEntry[]): MenuItemData[] => entries.flatMap((entry) => (isSection(entry) ? entry.items : [entry]));

/** The text typeahead, filtering and screen readers use for a row. */
export const textOf = (item: MenuItemData) => item.textValue ?? (typeof item.label === 'string' ? item.label : item.id);

/** The React Stately collection element for one entry, so the hooks get its key and typeahead text. */
export function renderItem(item: MenuEntry) {
  if (isSection(item)) {
    return (
      <Section key={item.id} title={item.heading} items={item.items}>
        {renderItem}
      </Section>
    );
  }
  return (
    <Item key={item.id} textValue={textOf(item)}>
      {item.label}
    </Item>
  );
}

export const disabledKeysOf = (entries: MenuEntry[]) => rowsOf(entries).filter((i) => i.disabled).map((i) => i.id);

interface MenuRowProps extends HTMLAttributes<HTMLLIElement> {
  item: MenuItemData;
  size: MenuSize;
  /** How a selected row is marked: a Check in the trailing slot, or a checkbox in the leading slot. */
  mark?: 'check' | 'checkbox';
  selected?: boolean;
  focusVisible?: boolean;
  pressed?: boolean;
  disabled?: boolean;
  labelProps?: HTMLAttributes<HTMLElement>;
  ref?: Ref<HTMLLIElement>;
}

/** The row a Menu item or a Dropdown option renders; the hooks give it its role and props. */
export function MenuRow({ item, size, mark, selected = false, focusVisible, pressed, disabled, labelProps, className, ref, ...rest }: MenuRowProps) {
  const checkbox = mark === 'checkbox';
  const check = mark === 'check' && selected;
  const leading = checkbox ? (
    <span className="bland-menu__checkbox bland-smooth" data-checked={selected || undefined} aria-hidden="true">
      {selected && (
        <Icon className="bland-menu__checkbox-check">
          <CheckIcon />
        </Icon>
      )}
    </span>
  ) : (
    item.leading
  );
  const trailing = check ? (
    <Icon className="bland-menu__check">
      <CheckIcon />
    </Icon>
  ) : (
    item.trailing
  );
  return (
    <li
      {...rest}
      ref={ref}
      className={`bland-menu__item${className ? ` ${className}` : ''}`}
      data-size={size}
      data-danger={item.danger || undefined}
      data-divider={item.divider || undefined}
      data-focus-visible={focusVisible || undefined}
      data-pressed={pressed || undefined}
      data-disabled={disabled || undefined}
    >
      {leading != null && leading !== false && <span className="bland-menu__slot" data-slot="leading">{leading}</span>}
      <span {...labelProps} className="bland-menu__label">
        {item.label}
      </span>
      {trailing != null && trailing !== false && <span className="bland-menu__slot" data-slot="trailing">{trailing}</span>}
    </li>
  );
}

interface MenuSectionProps {
  heading: ReactNode;
  /** From React Aria's `useMenuSection` or `useListBoxSection`. */
  itemProps: HTMLAttributes<HTMLElement>;
  headingProps: HTMLAttributes<HTMLElement>;
  groupProps: HTMLAttributes<HTMLElement>;
  children: ReactNode;
}

/** A group of rows under its heading, for a Menu or a Dropdown. */
export function MenuSection({ heading, itemProps, headingProps, groupProps, children }: MenuSectionProps) {
  return (
    <li {...itemProps} className="bland-menu__section">
      <span {...headingProps} className="bland-menu__heading">
        {heading}
      </span>
      <ul {...groupProps} className="bland-menu__list">
        {children}
      </ul>
    </li>
  );
}
