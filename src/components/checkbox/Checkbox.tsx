import {
  createContext,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react';
import { CheckIcon, MinusIcon } from '../../icons';
import { Icon } from '../icon/Icon';
import { rowAria, SelectionRowText, SelectionGroupContext } from '../selection-group/SelectionGroup';
import './checkbox.css';

export type CheckboxSize = 'sm' | 'md';
export type CheckboxChecked = boolean | 'mixed';

/** What a CheckboxGroup hands its checkboxes. */
export const CheckboxGroupContext = createContext<{ size?: CheckboxSize }>({});

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size' | 'checked' | 'defaultChecked' | 'children'> {
  /** Clickable. Leave it out and give the checkbox an `aria-label`. */
  children?: ReactNode;
  /** A second line under the label, read after it. Only for a checkbox in a group with `type="card"` or `type="list"`. */
  description?: ReactNode;
  /** sm: a 16 box in a 24 hit area, body-md label (default). md: 20 in 32, body-lg. Inside a CheckboxGroup, the group's size. */
  size?: CheckboxSize;
  /** Controlled: `true`, `false` or `'mixed'` (a parent whose children are partly selected; the native `indeterminate`). */
  checked?: CheckboxChecked;
  /** Starting state when `checked` is left out. `'mixed'` clears on the first click, as a native checkbox does. */
  defaultChecked?: CheckboxChecked;
  /** Called with the input's new checked state. The native `onChange` works too. */
  onCheckedChange?: (checked: boolean) => void;
  /** Reaches the native `<input>`, for form libraries. */
  ref?: Ref<HTMLInputElement>;
}

/**
 * Lets people select any number of options. A native `<input type="checkbox">` drawn as the Figma box, inside a
 * `<label>` that is the whole hit area; `className` goes on that label, every other prop on the input.
 * Figma: Checkbox page, set "Checkbox".
 */
export function Checkbox({
  children,
  description,
  size,
  checked,
  defaultChecked,
  onCheckedChange,
  onChange,
  className,
  ref,
  ...rest
}: CheckboxProps) {
  const group = useContext(CheckboxGroupContext);
  const { row, invalid } = useContext(SelectionGroupContext);
  const id = useId();
  const input = useRef<HTMLInputElement | null>(null);
  const mixed = checked === 'mixed';

  // `indeterminate` is a DOM property with no attribute, so it is set here.
  useLayoutEffect(() => {
    if (input.current && checked !== undefined) input.current.indeterminate = mixed;
  }, [checked, mixed]);
  useLayoutEffect(() => {
    if (input.current && defaultChecked === 'mixed') input.current.indeterminate = true;
    // Only on mount: an uncontrolled checkbox owns its state afterwards.
  }, []);

  const setRef = (el: HTMLInputElement | null) => {
    input.current = el;
    if (typeof ref === 'function') ref(el);
    else if (ref) ref.current = el;
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange?.(event);
    onCheckedChange?.(event.currentTarget.checked);
    // The browser clears indeterminate on click; a controlled mixed box stays mixed until `checked` changes.
    if (mixed) event.currentTarget.indeterminate = true;
  };

  return (
    <label className={`bland-checkbox${row ? ' bland-selection-row bland-smooth' : ''}${className ? ` ${className}` : ''}`} data-size={size ?? group.size ?? 'sm'}>
      <span className="bland-checkbox__control">
        <input
          aria-invalid={invalid || undefined}
          {...rest}
          {...(row ? rowAria(id, children, description, rest) : null)}
          ref={setRef}
          type="checkbox"
          className="bland-checkbox__input bland-focus-ring bland-smooth"
          checked={checked === undefined ? undefined : checked === true}
          defaultChecked={defaultChecked === undefined ? undefined : defaultChecked === true}
          onChange={handleChange}
        />
        <Icon className="bland-checkbox__check">
          <CheckIcon />
        </Icon>
        <Icon className="bland-checkbox__mixed">
          <MinusIcon />
        </Icon>
      </span>
      {children != null &&
        children !== false &&
        (row ? (
          <SelectionRowText id={id} title={children} description={description} />
        ) : (
          <span className="bland-checkbox__label">{children}</span>
        ))}
    </label>
  );
}
