import { Suspense, useRef, useState, type HTMLAttributes, type ReactNode, type Ref, type RefObject } from 'react';
import { I18nProvider, mergeProps, mergeRefs, useDateField, useDatePicker, useFocusVisible, useLocale } from 'react-aria';
import { useDateFieldState, useDatePickerState, type DateValue } from 'react-stately';
import { createCalendar } from '@internationalized/date';
import { CalendarBlankIcon } from '../../icons';
import { Button } from '../button/Button';
import { SingleCalendar, type CalendarSize } from '../calendar/Calendar';
import { fromDate, useDateOptProp, useDateProp } from '../calendar/dates';
import { FieldButton, FieldShell, Segments, type DateFieldStatus } from '../date-field/DateField';
import { FloatingPanel } from '../overlay/FloatingPanel';
import '../overlay/floating-panel.css';

export type DatePickerSize = 'sm' | 'md' | 'lg';
export type DatePickerStatus = DateFieldStatus;

/** Figma's action bar Buttons per calendar size: xs on sm, sm on md, md on lg. */
export const actionButtonSize = { sm: 'xs', md: 'sm', lg: 'md' } as const;

/** Props Date Picker and Date Range Picker share. */
export interface DatePickerBaseProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> {
  /** The field height: sm 32, md 40, lg 48. Default sm. */
  size?: DatePickerSize;
  /** The calendar's size (Calendar `size`), whatever the field's. Default md. */
  calendarSize?: CalendarSize;
  /** Sets the border, helper text color and status icon. A date out of bounds or unavailable turns the field to danger on its own. */
  status?: DatePickerStatus;
  /** The resting border. Turn it off (`border={false}`) for a field in a toolbar, a header or a table cell, where the fill alone marks it; keep a visible label. A status still draws its colored border. Defaults to true. A range turns off both fields' borders. */
  border?: boolean;
  /** Under the field and read with it. Put the error message here for danger. */
  helperText?: ReactNode;
  /** The earliest date that can be entered or picked, `"2024-01-01"`. */
  minValue?: string;
  /** The latest date that can be entered or picked. */
  maxValue?: string;
  /** Marks single dates as not available: drawn disabled in the calendar, invalid when typed. Called with `"2024-11-09"`. */
  isDateUnavailable?: (date: string) => boolean;
  /**
   * The calendar: Cancel and Apply under the grid. A picked date waits for Apply;
   * Cancel, Escape or a press outside drop it. Off by default: a picked date applies at once and
   * closes the calendar.
   */
  confirm?: boolean;
  /** Text of the action bar's Cancel button. Default "Cancel". */
  cancelLabel?: string;
  /** Text of the action bar's Apply button. Default "Apply". */
  applyLabel?: string;
  /** Whether the calendar is open, controlled. Pair it with `onOpenChange`. */
  open?: boolean;
  /** Whether the calendar is open at first, uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the calendar opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** The first column of the calendar's weeks. Default from the locale. */
  firstDayOfWeek?: 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat';
  /**
   * The locale: the order, separators and placeholders of the segments (en-US mm/dd/yyyy, en-GB dd/mm/yyyy,
   * nl-NL dd-mm-jjjj) and the calendar's names. Default the app's (React Aria's I18nProvider, else the browser's).
   */
  locale?: string;
  /** No editing, no calendar; the field draws the disabled colors. */
  disabled?: boolean;
  /** Shows the value; it cannot be changed. */
  readOnly?: boolean;
  /** Required in a form: an empty field is invalid on submit. */
  required?: boolean;
  /** Reaches the bordered field box, the element the calendar anchors to. */
  fieldRef?: Ref<HTMLDivElement>;
}

export interface DatePickerProps extends DatePickerBaseProps {
  /** The field's label. Leave it out and give an `aria-label`. */
  label?: ReactNode;
  /** The date, `"2024-11-09"`, controlled (`null` for empty). Pair it with `onValueChange`. */
  value?: string | null;
  /** The date at first, uncontrolled. */
  defaultValue?: string | null;
  /** Called with the date once it is complete (`null` when cleared). */
  onValueChange?: (value: string | null) => void;
  /** Form field name: a hidden input submits the date as `"2024-11-09"`. */
  name?: string;
  /** Accessible name of the calendar button. Default React Aria's ("Calendar"). */
  calendarLabel?: string;
}

/**
 * A date field with a calendar popover. The field is Figma's exposed Text Input with editable segments (type
 * the digits, arrows step them; the order and placeholder follow the locale); the CalendarBlank button opens
 * the Calendar under it. React Aria runs it (`useDatePicker`, `useDateField`); values are ISO dates.
 * Figma: Date & Time page, set "Single Date picker".
 */
export function DatePicker(props: DatePickerProps) {
  const inner = <DatePickerInner {...props} />;
  // It reads today's date, which Next.js allows while prerendering only inside a Suspense boundary (LEARNINGS.md).
  return <Suspense>{props.locale ? <I18nProvider locale={props.locale}>{inner}</I18nProvider> : inner}</Suspense>;
}

/**
 * Pressing the field (its segments or padding, not the calendar button) opens the calendar and leaves focus
 * where it was, so typing goes on (Godwin 2026-10-20). Those presses don't count as outside the popover;
 * Escape in the field or focus leaving field and popover closes it. The button opens it as before, with focus
 * in the calendar. `fromField` says how the open calendar was opened.
 */
export function useFieldOpen(
  state: { isOpen: boolean; setOpen: (open: boolean) => void },
  group: HTMLElement | null,
  popover: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  const pressed = useRef(false);
  const [fromField, setFromField] = useState(false);
  const [prevOpen, setPrevOpen] = useState(state.isOpen);
  if (state.isOpen !== prevOpen) {
    setPrevOpen(state.isOpen);
    if (state.isOpen) setFromField(pressed.current);
    pressed.current = false;
  }
  const isButton = (el: Element) => el.closest('.bland-date-field__button') != null;
  const handlers: HTMLAttributes<HTMLElement> = {
    // Capture phase: React Aria's segments stop pointerdown from bubbling.
    onPointerDownCapture: (event) => {
      if (!enabled || event.button !== 0 || state.isOpen || isButton(event.target as Element)) return;
      pressed.current = true;
      state.setOpen(true);
    },
    onKeyDown: (event) => {
      if (event.key !== 'Escape' || !state.isOpen) return;
      event.stopPropagation();
      state.setOpen(false);
    },
    onBlur: (event) => {
      if (!state.isOpen || !fromField) return;
      const next = event.relatedTarget as Node | null;
      if (next && (event.currentTarget.contains(next) || popover.current?.contains(next))) return;
      state.setOpen(false);
    },
  };
  const keepOpenOn = (el: Element) => group?.contains(el) === true && !isButton(el);
  return { fromField, handlers, keepOpenOn };
}

/** No motion when it opens from the keyboard (React Aria's input modality), as Dropdown. */
export function useInstant(open: boolean) {
  const { isFocusVisible: keyboard } = useFocusVisible();
  const [prevOpen, setPrevOpen] = useState(open);
  const [instant, setInstant] = useState(true);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setInstant(keyboard);
  }
  return instant;
}

function DatePickerInner({
  size = 'sm',
  calendarSize = 'md',
  status = 'default',
  label,
  helperText,
  value,
  defaultValue,
  onValueChange,
  minValue,
  maxValue,
  isDateUnavailable,
  confirm = false,
  cancelLabel = 'Cancel',
  applyLabel = 'Apply',
  open,
  defaultOpen,
  onOpenChange,
  firstDayOfWeek,
  locale: _locale,
  disabled = false,
  readOnly = false,
  required = false,
  name,
  calendarLabel,
  fieldRef,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  ...rest
}: DatePickerProps) {
  const { locale } = useLocale();
  const ariaProps = {
    label,
    description: helperText,
    value: useDateProp(value),
    defaultValue: useDateProp(defaultValue),
    onChange: onValueChange ? (next: DateValue | null) => onValueChange(fromDate(next)) : undefined,
    minValue: useDateOptProp(minValue),
    maxValue: useDateOptProp(maxValue),
    isDateUnavailable: isDateUnavailable ? (date: DateValue) => isDateUnavailable(fromDate(date)) : undefined,
    isOpen: open,
    defaultOpen,
    onOpenChange,
    isDisabled: disabled,
    isReadOnly: readOnly,
    isRequired: required,
    granularity: 'day' as const,
    // 09/11/2024 in every locale, as Figma draws it (nl-NL would print 9-11-2024).
    shouldForceLeadingZeros: true,
    shouldCloseOnSelect: !confirm,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
  };
  const state = useDatePickerState(ariaProps);
  const boxRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { groupProps, labelProps, fieldProps, buttonProps, dialogProps, calendarProps, descriptionProps } = useDatePicker(
    ariaProps,
    state,
    boxRef,
  );

  const fieldState = useDateFieldState({ ...fieldProps, locale, createCalendar });
  const segmentsRef = useRef<HTMLDivElement>(null);
  const field = useDateField(fieldProps, fieldState, segmentsRef);

  // With confirm, the calendar edits a pending date that Apply commits; it starts from the value on each open.
  // Typing while it is open moves the pending date too.
  const [pending, setPending] = useState<DateValue | null>(state.value);
  const [prevOpen, setPrevOpen] = useState(state.isOpen);
  const [prevValue, setPrevValue] = useState(state.value);
  if (state.isOpen !== prevOpen || state.value !== prevValue) {
    setPrevOpen(state.isOpen);
    setPrevValue(state.value);
    if (state.isOpen) setPending(state.value);
  }
  const instant = useInstant(state.isOpen);
  const popoverRef = useRef<HTMLDivElement>(null);
  const fieldOpen = useFieldOpen(state, box, popoverRef, !disabled && !readOnly);

  return (
    <FieldShell
      {...rest}
      size={size}
      status={status === 'default' && state.isInvalid ? 'danger' : status}
      label={label}
      helperText={helperText}
      labelProps={labelProps}
      helperProps={descriptionProps}
      boxProps={mergeProps(groupProps, fieldOpen.handlers)}
      boxRef={mergeRefs<HTMLDivElement>(boxRef, (el: HTMLDivElement | null) => setBox(el), fieldRef)}
      disabled={disabled}
      filled={state.value != null}
      end={
        <FieldButton
          {...buttonProps}
          buttonRef={buttonRef}
          aria-label={calendarLabel ?? buttonProps['aria-label']}
          icon={<CalendarBlankIcon />}
        />
      }
      after={
        <>
          {name && <input type="hidden" name={name} value={fromDate(state.value) ?? ''} />}
          <FloatingPanel
            open={state.isOpen}
            reference={box}
            placement="bottom-start"
            instant={instant}
            onClose={() => state.setOpen(false)}
            keepOpenOn={fieldOpen.keepOpenOn}
            returnFocus={buttonRef}
            ref={popoverRef}
          >
            <div {...dialogProps} role="dialog" className="bland-date-picker__dialog">
              <SingleCalendar
                size={calendarSize}
                firstDayOfWeek={firstDayOfWeek}
                aria={{
                  ...calendarProps,
                  autoFocus: !fieldOpen.fromField,
                  ...(confirm && { value: pending, onChange: setPending }),
                }}
                actions={
                  confirm && (
                    <>
                      <Button size={actionButtonSize[calendarSize]} type="secondary" onClick={() => state.setOpen(false)}>
                        {cancelLabel}
                      </Button>
                      <Button
                        size={actionButtonSize[calendarSize]}
                        onClick={() => {
                          if (pending) state.setValue(pending);
                          state.setOpen(false);
                        }}
                      >
                        {applyLabel}
                      </Button>
                    </>
                  )
                }
              />
            </div>
          </FloatingPanel>
        </>
      }
    >
      <Segments state={fieldState} fieldProps={field.fieldProps} fieldRef={segmentsRef} />
    </FieldShell>
  );
}
