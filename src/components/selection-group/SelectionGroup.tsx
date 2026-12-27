import { createContext, useId, type FieldsetHTMLAttributes, type ReactNode } from 'react';
import './selection-group.css';

export type SelectionGroupStatus = 'default' | 'danger';

/** A group needs a name: a visible `label`, or `aria-label`, or `aria-labelledby` pointing at a heading. */
export type SelectionGroupName = { label: ReactNode } | { 'aria-label': string } | { 'aria-labelledby': string };

/** What CheckboxGroup and RadioGroup share. Not exported from the package. */
export interface SelectionGroupProps {
  /** Shown above the options, and the group's name for screen readers. Leave it out and give the group an `aria-label` or `aria-labelledby`. */
  label?: ReactNode;
  /** Under the options and read with the group. Put the error message here for danger. */
  helperText?: ReactNode;
  /** danger turns the helper text and the unchecked borders (the container's border on a card) red. */
  status?: SelectionGroupStatus;
  /** Puts the options in one bordered container, a divided row each, with more room. Always vertical. */
  card?: boolean;
  /** Tints the selected rows of a card. `highlight={false}` leaves the selection to the control alone. Defaults to true. */
  highlight?: boolean;
}

/** Tells a Checkbox or Radio it is a row in a card, and whether its group has an error. */
export const SelectionGroupContext = createContext<{ card: boolean; invalid: boolean }>({ card: false, invalid: false });

const shown = (node: ReactNode) => node != null && node !== false;

/** The fieldset, label, options and helper text of CheckboxGroup and RadioGroup. */
export function SelectionGroup({
  label,
  helperText,
  status = 'default',
  card = false,
  highlight = true,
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
  const hasLabel = shown(label);
  const hasHelper = shown(helperText);

  return (
    <fieldset
      {...rest}
      aria-labelledby={labelledBy ?? (hasLabel && !rest['aria-label'] ? labelId : undefined)}
      aria-describedby={[hasHelper ? helperId : null, describedBy].filter(Boolean).join(' ') || undefined}
      className={`bland-selection-group ${className}`}
      data-size={size}
      data-orientation={card ? 'vertical' : orientation}
      data-status={status}
      data-card={card || undefined}
      data-highlight={(card && highlight) || undefined}
    >
      {hasLabel && (
        <span className="bland-selection-group__label" id={labelId}>
          {label}
        </span>
      )}
      <div className={`bland-selection-group__options${card ? ' bland-smooth' : ''}`}>
        <SelectionGroupContext.Provider value={{ card, invalid: status === 'danger' }}>{children}</SelectionGroupContext.Provider>
      </div>
      {hasHelper && (
        <span className="bland-selection-group__helper" id={helperId}>
          {helperText}
        </span>
      )}
    </fieldset>
  );
}

/** A row's title and description in a card. The ids name and describe the input, so the description is not part of its name. */
export function SelectionCardText({ title, description, id }: { title: ReactNode; description?: ReactNode; id: string }) {
  return (
    <span className="bland-selection-card__text">
      <span className="bland-selection-card__title" id={`${id}title`}>
        {title}
      </span>
      {shown(description) && (
        <span className="bland-selection-card__description" id={`${id}description`}>
          {description}
        </span>
      )}
    </span>
  );
}

/** The input's name and description in a card row, unless the caller set their own. */
export function cardAria(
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
