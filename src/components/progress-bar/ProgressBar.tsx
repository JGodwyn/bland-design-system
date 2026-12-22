import { useId, type CSSProperties, type HTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { CheckCircleIcon, WarningIcon, XIcon } from '../../icons';
import { Icon } from '../icon/Icon';
import './progress-bar.css';

export type ProgressBarSize = 'sm' | 'md' | 'lg' | 'xl';
export type ProgressBarStatus = 'default' | 'success' | 'danger';
export type ProgressBarValuePlacement = 'end' | 'inside' | 'after' | 'bubble' | 'none';

interface ProgressBarBaseProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /**
   * The current value, from `min` to `max`. Any value works, not only quarters. Leave it out
   * while the length of the work is unknown: the bar is indeterminate, its fill slides back and
   * forth and no value shows.
   */
  value?: number;
  /** The value at which the bar is full. Defaults to 100. */
  max?: number;
  /** The value at which the bar is empty. Defaults to 0. */
  min?: number;
  /**
   * The track's height: sm 12 (default), md 16, lg 24, xl 32 (`progress/track-*`); the tray adds
   * its padding around it, and the value's text grows with it. For any other height set
   * `--bland-progress-height` to a token (the size still picks the text).
   */
  size?: ProgressBarSize;
  /** Splits the track into this many equal segments (2 or more). A value between two fills part of a segment. */
  segments?: number;
  /**
   * default while in progress; success and danger when it has finished (or, with `meter`, when the
   * amount is fine or past its limit): the value takes the status color, with its icon before it in
   * the tray, and the change fades in. success fills the bar (not a meter's). Say what happened in
   * `helperText`: the icon is decorative.
   */
  status?: ProgressBarStatus;
  /** @deprecated Use `valuePlacement="none"`. Goes in 0.9.0. */
  showValue?: boolean;
  /**
   * Where the percentage sits: `end` of the tray (default), `inside` the fill (moving with
   * it), just `after` the fill, in a `bubble` above the fill's end (laid over what is above the
   * bar, taking no room), or `none` to hide it (screen readers still hear it). `sm` is too short for text inside it: `inside` and `after` fall back to
   * `end` there.
   */
  valuePlacement?: ProgressBarValuePlacement;
  /**
   * The bar shows an amount against a limit (storage used, a quota), not the progress of a task:
   * its role becomes `meter`. Set `status` yourself, such as danger past your threshold.
   */
  meter?: boolean;
  /** Below the bar, colored by the status. */
  helperText?: ReactNode;
  /**
   * Shows a close button after the bar (default status only) and is called when it is pressed.
   * Stopping the work is the app's job.
   */
  onCancel?: (event: MouseEvent<HTMLButtonElement>) => void;
  /** Accessible name of the cancel button. Defaults to "Cancel". */
  cancelLabel?: string;
}

/** A progress bar needs a name: a visible `label`, or `aria-label` / `aria-labelledby`. */
export type ProgressBarProps = ProgressBarBaseProps &
  (
    | {
        /** Above the bar, and the progress bar's accessible name. */
        label: ReactNode;
      }
    | { label?: undefined; 'aria-label': string }
    | { label?: undefined; 'aria-labelledby': string }
  );

const statusIcons = [
  ['success', <CheckCircleIcon />],
  ['danger', <WarningIcon />],
] as const;

// The library builds without Node types; bundlers replace `process.env.NODE_ENV`.
declare const process: { env: { NODE_ENV?: string } } | undefined;
let warnedShowValue = false;

/**
 * Linear progress (or, with `meter`, an amount against a limit) in a tray: an optional label,
 * value, segments, helper text and cancel button; indeterminate without a `value`. Figma:
 * Progress indicators page, set "Progress-bar".
 */
export function ProgressBar({
  value,
  max = 100,
  min = 0,
  size = 'sm',
  segments,
  status = 'default',
  showValue,
  valuePlacement = 'end',
  meter = false,
  label,
  helperText,
  onCancel,
  cancelLabel = 'Cancel',
  className,
  style,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  ...rest
}: ProgressBarProps) {
  if (showValue !== undefined && !warnedShowValue && typeof process !== 'undefined' && process.env.NODE_ENV !== 'production') {
    warnedShowValue = true;
    console.warn('bland-ui: ProgressBar `showValue` is deprecated and goes in 0.9.0. Hide the value with `valuePlacement="none"`.');
  }
  const id = useId();
  const labelId = `${id}-label`;
  const helperId = `${id}-helper`;
  const indeterminate = value == null || Number.isNaN(value);
  // A finished task (success) fills the bar; a meter's success only says the amount is fine.
  const clamped = indeterminate ? min : status === 'success' && !meter ? max : Math.min(Math.max(value, min), max);
  const percent = !indeterminate && max > min ? ((clamped - min) / (max - min)) * 100 : 0;
  const shown = `${Math.round(percent)}%`;
  const describedBy = [ariaDescribedby, helperText != null ? helperId : null].filter(Boolean).join(' ') || undefined;
  const count = !indeterminate && segments != null && segments >= 2 ? Math.floor(segments) : 0;
  // sm has no room for text inside the track.
  const wanted = showValue === false || indeterminate ? 'none' : valuePlacement;
  const placement = size === 'sm' && (wanted === 'inside' || wanted === 'after') ? 'end' : wanted;
  // inside and after lay the value over the track; a segmented track has no single fill to follow.
  const overTrack = (placement === 'inside' || placement === 'after') && count === 0;
  const atEnd = placement === 'end' || ((placement === 'inside' || placement === 'after') && count > 0);

  return (
    <div
      {...rest}
      className={`bland-progress-bar${className ? ` ${className}` : ''}`}
      style={{ ...style, '--_value': `${percent}%` } as CSSProperties}
      data-size={size}
      data-status={status}
      data-indeterminate={indeterminate || undefined}
      data-value-placement={placement}
    >
      {label != null && (
        <span id={labelId} className="bland-progress-bar__label">
          {label}
        </span>
      )}
      <div className="bland-progress-bar__row">
        <div
          className="bland-progress-bar__tray bland-smooth"
          data-segmented={count > 0 || undefined}
          style={count > 0 ? ({ '--bland-progress-filled': (percent / 100) * count } as CSSProperties) : undefined}
        >
          <div
            role={meter && !indeterminate ? 'meter' : 'progressbar'}
            className="bland-progress-bar__track"
            aria-valuenow={indeterminate ? undefined : clamped}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-label={ariaLabel}
            aria-labelledby={label != null ? labelId : ariaLabelledby}
            aria-describedby={describedBy}
          >
            {placement === 'bubble' && (
              <span className="bland-progress-bar__bubble bland-smooth" aria-hidden="true">
                {shown}
              </span>
            )}
            {count > 0 ? (
              Array.from({ length: count }, (_, i) => (
                <span
                  key={i}
                  className="bland-progress-bar__segment bland-smooth"
                  style={{ '--_index': i } as CSSProperties}
                >
                  <span className="bland-progress-bar__fill bland-smooth" />
                </span>
              ))
            ) : (
              <span className="bland-progress-bar__box bland-smooth">
                <span className="bland-progress-bar__clip bland-smooth">
                  {indeterminate ? (
                    <span className="bland-progress-bar__fill bland-progress-bar__fill--indeterminate bland-smooth" />
                  ) : (
                    <span className="bland-progress-bar__fill bland-smooth" />
                  )}
                  {overTrack && (
                    <>
                      <span className="bland-progress-bar__over" aria-hidden="true">
                        <span className="bland-progress-bar__over-text">{shown}</span>
                      </span>
                      <span className="bland-progress-bar__over" data-on-fill="" aria-hidden="true">
                        <span className="bland-progress-bar__over-text">{shown}</span>
                      </span>
                    </>
                  )}
                </span>
              </span>
            )}
          </div>
          {/* Always there, closed up while it has nothing to show, so every status can fade in and out. */}
          <span
            className="bland-progress-bar__end"
            data-empty={(!atEnd && status === 'default') || undefined}
            aria-hidden="true"
          >
            {statusIcons.map(([name, icon]) => (
              <span key={name} className="bland-progress-bar__status" data-for={name} data-open={status === name || undefined}>
                <Icon className="bland-progress-bar__status-icon">{icon}</Icon>
              </span>
            ))}
            {atEnd && <span className="bland-progress-bar__value">{shown}</span>}
          </span>
        </div>
        {onCancel && (
          <button
            type="button"
            disabled={status !== 'default'}
            data-closed={status !== 'default' || undefined}
            className="bland-progress-bar__cancel bland-focus-ring bland-smooth"
            aria-label={cancelLabel}
            onClick={onCancel}
          >
            <Icon>
              <XIcon />
            </Icon>
          </button>
        )}
      </div>
      {helperText != null && (
        <span id={helperId} className="bland-progress-bar__helper">
          {helperText}
        </span>
      )}
    </div>
  );
}
