import { useId, useRef, type FocusEventHandler, type ReactNode, type Ref } from 'react';
import { mergeRefs, useButton, useLocale, useNumberField, type AriaButtonProps } from 'react-aria';
import { useNumberFieldState } from 'react-stately';
import { MinusIcon, PlusIcon } from '../../icons';
import { Icon } from '../icon/Icon';
import { InputField, type TextInputSize, type TextInputStatus } from '../text-input/TextInput';
import './number-input.css';

export type NumberInputSize = TextInputSize;
export type NumberInputStatus = TextInputStatus;
export type NumberInputControls = 'sides' | 'end' | 'none';

export interface NumberInputProps {
  /** Where the minus and plus buttons sit. `end` (default): together at the end, the number lined up with other fields. `sides`: one at each side, the number centred, for short quantities. `none`: no buttons, for prices; the arrow keys still step. */
  controls?: NumberInputControls;
  /** sm 32 (default), md 40, lg 48. The text is body-lg at every size. */
  size?: NumberInputSize;
  /** The border, the helper text color and a status icon. danger also sets `aria-invalid`. */
  status?: NumberInputStatus;
  /** The resting border. Turn it off (`border={false}`) for a field in a toolbar, a header or a table cell, where the fill alone marks it; keep a visible label. A status still draws its colored border. Defaults to true. */
  border?: boolean;
  /** A `<label>` tied to the input. Leave it out and give the field an `aria-label`. */
  label?: ReactNode;
  /** Under the field and read with the input (`aria-describedby`). Put the error message here for danger. */
  helperText?: ReactNode;
  /** An add-on before the number, such as a currency sign. */
  leading?: ReactNode;
  /** An add-on after the number, such as a currency code or a unit. It comes last, after the buttons; with `controls="sides"` it stays beside the number. */
  trailing?: ReactNode;
  /** The number, controlled. `null` is an empty field. */
  value?: number | null;
  /** The starting number when `value` is left out. */
  defaultValue?: number | null;
  /** Called with the new number, or `null` when emptied: at once from the buttons and arrow keys, and when the person leaves the field or presses Enter after typing. */
  onValueChange?: (value: number | null) => void;
  /** The lowest number. The minus button is disabled there. */
  min?: number;
  /** The highest number. The plus button is disabled there. */
  max?: number;
  /** How far the buttons and arrow keys move. A typed number is rounded to a step only when you set this. Defaults to 1. */
  step?: number;
  /** What happens to a typed number outside `min` and `max` (or off the `step`). true (default): it is corrected when the person leaves the field. false: it stays, so you can show an error with `status` and `helperText`. */
  clamp?: boolean;
  /** How the number is written, as `Intl.NumberFormat` options: `{ minimumFractionDigits: 2, maximumFractionDigits: 2 }` for a price. */
  formatOptions?: Intl.NumberFormatOptions;
  /** Shown while the field is empty. */
  placeholder?: string;
  /** Disables the field and its buttons. */
  disabled?: boolean;
  /** The number can be read, focused and copied, not changed. */
  readOnly?: boolean;
  /** Marks the field as required for screen readers. */
  required?: boolean;
  /** Submits the plain number (`1250.5`, whatever the format) with a form under this name. */
  name?: string;
  /** Focuses the field on mount. */
  autoFocus?: boolean;
  /** The minus button's name for screen readers. Defaults to "Decrease" and the label, in the person's language. */
  decrementLabel?: string;
  /** The plus button's name for screen readers. Defaults to "Increase" and the label, in the person's language. */
  incrementLabel?: string;
  id?: string;
  /** On the wrapper. */
  className?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  onFocus?: FocusEventHandler<HTMLInputElement>;
  onBlur?: FocusEventHandler<HTMLInputElement>;
  /** Reaches the visible `<input>`, for focusing it. Its value is the formatted text; read the number from `onValueChange`. */
  ref?: Ref<HTMLInputElement>;
}

/** null is Bland's empty field, NaN React Aria's; undefined stays uncontrolled. */
const toAria = (value: number | null | undefined) => (value === null ? NaN : value);

function StepButton({ icon, ...props }: AriaButtonProps & { icon: ReactNode }) {
  const ref = useRef<HTMLButtonElement>(null);
  const { buttonProps } = useButton(props, ref);
  return (
    <button {...buttonProps} ref={ref} className="bland-number-input__button">
      <Icon>{icon}</Icon>
    </button>
  );
}

/**
 * A field for a quantity or a price: Text Input's field with minus and plus buttons. The number is written for the
 * person's locale (1,250.5 or 1.250,5) and only number characters can be typed. Arrow Up and Down step, Home and
 * End go to `min` and `max`, and holding a button keeps stepping. Scrolling over the field never changes it.
 * Figma: Text-input page, "Number Input".
 */
export function NumberInput({
  controls = 'end',
  size = 'sm',
  status = 'default',
  border = true,
  label,
  helperText,
  leading,
  trailing,
  value,
  defaultValue,
  onValueChange,
  min,
  max,
  step,
  clamp = true,
  formatOptions,
  placeholder,
  disabled,
  readOnly,
  required,
  name,
  autoFocus,
  decrementLabel,
  incrementLabel,
  id,
  className,
  onFocus,
  onBlur,
  ref,
  ...aria
}: NumberInputProps) {
  const { locale } = useLocale();
  const input = useRef<HTMLInputElement>(null);
  const autoId = useId();
  const hasLabel = label != null && label !== false;

  const props = {
    id: id ?? `${autoId}input`,
    label: hasLabel ? label : undefined,
    value: toAria(value),
    defaultValue: toAria(defaultValue),
    onChange: (next: number) => onValueChange?.(Number.isNaN(next) ? null : next),
    minValue: min,
    maxValue: max,
    step,
    commitBehavior: clamp ? ('snap' as const) : ('validate' as const),
    formatOptions,
    placeholder,
    isDisabled: disabled,
    isReadOnly: readOnly,
    isRequired: required,
    isInvalid: status === 'danger',
    // Validity is `status`, so nothing blocks a form by itself.
    validationBehavior: 'aria' as const,
    autoFocus,
    decrementAriaLabel: decrementLabel,
    incrementAriaLabel: incrementLabel,
    // Scrolling the page with the pointer over a focused field must not change a price.
    isWheelDisabled: true,
    ...aria,
  };
  const state = useNumberFieldState({ ...props, locale });
  const { labelProps, inputProps, decrementButtonProps, incrementButtonProps } = useNumberField(
    { ...props, onFocus: onFocus as never, onBlur: onBlur as never },
    state,
    input,
  );

  // The visible <label for> names the input, so React Aria's reference to its own label is dropped from it.
  const { 'aria-labelledby': _labelledby, defaultValue: _default, size: _size, ...field } = inputProps;
  const labelText = hasLabel ? <span id={labelProps.id}>{label}</span> : undefined;

  const minus = <StepButton {...decrementButtonProps} icon={<MinusIcon />} />;
  const plus = <StepButton {...incrementButtonProps} icon={<PlusIcon />} />;
  const divider = <span className="bland-text-input__divider" />;

  return (
    <>
      <InputField
        {...field}
        ref={mergeRefs(input, ref)}
        aria-labelledby={hasLabel ? undefined : aria['aria-labelledby']}
        aria-describedby={aria['aria-describedby']}
        className={`bland-number-input${className ? ` ${className}` : ''}`}
        data-controls={controls}
        size={size}
        status={status}
        border={border}
        label={labelText}
        helperText={helperText}
        leading={leading}
        trailing={trailing}
        startCell={
          controls === 'sides' && (
            <span className="bland-number-input__buttons">
              {minus}
              {divider}
            </span>
          )
        }
        // The trailing add-on brings its own divider, so it sits last, after plus (Godwin 2026-12-27).
        innerEndCell={
          controls === 'end' && (
            // One divider, between the two: none before the first (Godwin 2026-12-27).
            <span className="bland-number-input__buttons">
              {minus}
              {divider}
              {plus}
            </span>
          )
        }
        endCell={
          controls === 'sides' && (
            <span className="bland-number-input__buttons">
              {divider}
              {plus}
            </span>
          )
        }
      />
      {name && <input type="hidden" name={name} value={Number.isNaN(state.numberValue) ? '' : state.numberValue} disabled={disabled} />}
    </>
  );
}
