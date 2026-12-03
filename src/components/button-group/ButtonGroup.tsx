import type { HTMLAttributes, ReactNode, Ref } from 'react';
import { ButtonSizeContext, type ButtonSize } from '../button/Button';
import './button-group.css';

export type ButtonGroupOrientation = 'horizontal' | 'vertical';

export interface ButtonGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** Buttons and Icon Buttons (a Button inside a Menu counts: it is the Menu's trigger), `ButtonGroupSeparator`s, or other ButtonGroups, which sit `space-sm` apart. */
  children: ReactNode;
  /** `horizontal` (default) puts the buttons side by side; `vertical` stacks them at the width of the widest. */
  orientation?: ButtonGroupOrientation;
  /** The size of every Button and Icon Button inside, nested groups too. A button's own `size` still wins. Omitted, buttons keep their default (md). */
  size?: ButtonSize;
  /** Names the group for screen readers (or use `aria-labelledby`). Required. */
  'aria-label'?: string;
  /** Reaches the group's `<div>`. */
  ref?: Ref<HTMLDivElement>;
}

/**
 * Buttons attached into one control: edge to edge, one outline, only the outer corners round.
 * A `<div role="group">`; Tab moves through its buttons as usual. Figma: Buttons page, set "Button Group".
 */
export function ButtonGroup({ children, orientation = 'horizontal', size, className, ref, ...rest }: ButtonGroupProps) {
  const group = (
    <div
      role="group"
      {...rest}
      ref={ref}
      className={`bland-button-group${className ? ` ${className}` : ''}`}
      data-orientation={orientation}
    >
      {children}
    </div>
  );
  return size ? <ButtonSizeContext.Provider value={size}>{group}</ButtonSizeContext.Provider> : group;
}

export interface ButtonGroupSeparatorProps extends HTMLAttributes<HTMLSpanElement> {
  /** Reaches the separator's `<span>`. */
  ref?: Ref<HTMLSpanElement>;
}

/**
 * A line between two buttons of a group, for ghost buttons, which have no edge or fill of their own.
 * Stroke buttons share their edges and filled buttons show the surface between them, so they need none. Decorative (`aria-hidden`).
 */
export function ButtonGroupSeparator({ className, ref, ...rest }: ButtonGroupSeparatorProps) {
  return (
    <span
      aria-hidden="true"
      {...rest}
      ref={ref}
      className={`bland-button-group__separator${className ? ` ${className}` : ''}`}
    />
  );
}
