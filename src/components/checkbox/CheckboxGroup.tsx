import type { FieldsetHTMLAttributes, ReactNode } from 'react';
import { CheckboxGroupContext, type CheckboxSize } from './Checkbox';
import { SelectionGroup, type SelectionGroupName, type SelectionGroupProps } from '../selection-group/SelectionGroup';
import './checkbox.css';

export type CheckboxGroupOrientation = 'vertical' | 'horizontal';

interface CheckboxGroupBaseProps extends FieldsetHTMLAttributes<HTMLFieldSetElement>, SelectionGroupProps {
  /** The Checkbox elements. */
  children: ReactNode;
  /** Passed to every Checkbox inside that sets none. Default sm. */
  size?: CheckboxSize;
  /** Vertical rows touch (no gap); horizontal items sit space-lg (16) apart and wrap. A card or list is always vertical. */
  orientation?: CheckboxGroupOrientation;
  /** Disables every checkbox inside (the native fieldset `disabled`). */
  disabled?: boolean;
}

/** A group needs a name: a visible `label`, or `aria-label`, or `aria-labelledby` pointing at a heading. */
export type CheckboxGroupProps = CheckboxGroupBaseProps & SelectionGroupName;

/** Lists Checkbox instances vertically or horizontally, as a `<fieldset>`. Figma: Checkbox page, set "Checkbox Group". */
export function CheckboxGroup({ children, size = 'sm', orientation = 'vertical', className, ...rest }: CheckboxGroupProps) {
  return (
    <SelectionGroup
      {...rest}
      className={`bland-checkbox-group${className ? ` ${className}` : ''}`}
      size={size}
      orientation={orientation}
    >
      <CheckboxGroupContext.Provider value={{ size }}>{children}</CheckboxGroupContext.Provider>
    </SelectionGroup>
  );
}
