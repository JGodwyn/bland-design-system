import { createContext, useId, type FieldsetHTMLAttributes, type ReactNode } from 'react';
import './selection-group.css';

/** plain: the bare options. card: rows in one bordered container. list: rows with no container. */
export type SelectionGroupType = 'plain' | 'card' | 'list';
export type SelectionGroupStatus = 'default' | 'danger';

/** A group needs a name: a visible `label`, or `aria-label`, or `aria-labelledby` pointing at a heading. */
export type SelectionGroupName = { label: ReactNode } | { 'aria-label': string } | { 'aria-labelledby': string };

/** What CheckboxGroup and RadioGroup share. Not exported from the package. */
export interface SelectionGroupProps {
  /** Shown above the options, and the group's name for screen readers. Leave it out and give the group an `aria-label` or `aria-labelledby`. */
  label?: ReactNode;
  /** Under the options and read with the group. Put the error message here for danger. */
  helperText?: ReactNode;
  /** danger turns the helper text and the unchecked borders (on a card, the container's border and its tray) red. */
  status?: SelectionGroupStatus;
  /** plain (default): the bare options. card: compact rows in one bordered container on a tinted tray, divided by lines. list: the same rows with no border, each its own rounded block that shows white on a gray page. card and list are always vertical. */
  type?: SelectionGroupType;
  /** For `type="list"`: no background or corners, less room at the sides, and lines between the rows. */
  flush?: boolean;
  /** Tints the selected rows of a card or list. `false` leaves the selection to the control alone. Defaults to true, and to false on a flush list. */
  highlight?: boolean;
}

/** Tells a Checkbox or Radio it is a row in a card or list, and whether its group has an error. */
export const SelectionGroupContext = createContext<{ row: boolean; invalid: boolean }>({ row: false, invalid: false });

const shown = (node: ReactNode) => node != null && node !== false;

/** The fieldset, label, options and helper text of CheckboxGroup and RadioGroup. */
export function SelectionGroup({
  label,
  helperText,
  status = 'default',
  type = 'plain',
  flush = false,
  highlight,
  size,
  orientation,
  className,
  children,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  ...rest
}: SelectionGroupProps &
  FieldsetHTMLAttributes<HTMLFieldSetElement> & { size: 'sm' | 'md'; orientation: 'vertical' | 'horizontal' }) {
  const id = useId();
  const labelId = `${id}label`;
  const helperId = `${id}helper`;
  const row = type !== 'plain';
  const flushList = type === 'list' && flush;
  const hasLabel = shown(label);
  const hasHelper = shown(helperText);

  const options = (
    <div className={`bland-selection-group__options${type === 'card' ? ' bland-smooth' : ''}`}>
      <SelectionGroupContext.Provider value={{ row, invalid: status === 'danger' }}>{children}</SelectionGroupContext.Provider>
    </div>
  );

  return (
    <fieldset
      {...rest}
      aria-labelledby={labelledBy ?? (hasLabel && !rest['aria-label'] ? labelId : undefined)}
      aria-describedby={[hasHelper ? helperId : null, describedBy].filter(Boolean).join(' ') || undefined}
      className={`bland-selection-group ${className}`}
      data-size={size}
      data-orientation={row ? 'vertical' : orientation}
      data-status={status}
      data-type={type}
      data-flush={flushList || undefined}
      data-highlight={(row && (highlight ?? !flushList)) || undefined}
    >
      {hasLabel && (
        <span className="bland-selection-group__label" id={labelId}>
          {label}
        </span>
      )}
      {type === 'card' ? <div className="bland-selection-group__tray bland-smooth">{options}</div> : options}
      {hasHelper && (
        <span className="bland-selection-group__helper" id={helperId}>
          {helperText}
        </span>
      )}
    </fieldset>
  );
}

/** A row's title and description in a card or list. The ids name and describe the input, so the description is not part of its name. */
export function SelectionRowText({ title, description, id }: { title: ReactNode; description?: ReactNode; id: string }) {
  return (
    <span className="bland-selection-row__text">
      <span className="bland-selection-row__title" id={`${id}title`}>
        {title}
      </span>
      {shown(description) && (
        <span className="bland-selection-row__description" id={`${id}description`}>
          {description}
        </span>
      )}
    </span>
  );
}

/** The input's name and description in a card or list row, unless the caller set their own. */
export function rowAria(
  id: string,
  title: ReactNode,
  description: ReactNode,
  own: { 'aria-label'?: string; 'aria-labelledby'?: string; 'aria-describedby'?: string },
) {
  return {
    'aria-labelledby': own['aria-labelledby'] ?? (shown(title) && !own['aria-label'] ? `${id}title` : undefined),
    'aria-describedby':
      [shown(description) ? `${id}description` : null, own['aria-describedby']].filter(Boolean).join(' ') || undefined,
  };
}
