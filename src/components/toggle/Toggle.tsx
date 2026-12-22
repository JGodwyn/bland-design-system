import type { ChangeEvent, InputHTMLAttributes, ReactNode, Ref } from 'react';
import './toggle.css';

export type ToggleSize = 'sm' | 'md' | 'lg' | 'xl';
export type ToggleShape = 'square' | 'round';

export interface ToggleProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'role' | 'size' | 'children'> {
  /** Clickable, beside the track. Leave it out and give the toggle an `aria-label`. */
  children?: ReactNode;
  /**
   * sm: a 32 x 16 track with a 12 knob and a body-md label, below the 24px touch target, so only for dense
   * layouts (the label stays the hit area). md: 40 x 20 with a 16 knob (default; the hit area stays 24 tall).
   * lg: 48 x 24 with a 20 knob. xl: 56 x 32 with a 28 knob. md, lg and xl labels are body-lg.
   * `xs` is deprecated: it is now `sm`, and goes in 0.9.0.
   */
  size?: ToggleSize | 'xs';
  /**
   * square (default): rounded-square track and knob with smoothed corners. round: a pill track and a round knob.
   */
  shape?: ToggleShape;
  /** On or off, controlled. */
  checked?: boolean;
  /** Starting state when `checked` is left out. */
  defaultChecked?: boolean;
  /** Called with the new on/off state. The native `onChange` works too. */
  onCheckedChange?: (checked: boolean) => void;
  /** Reaches the native `<input>`, for form libraries. */
  ref?: Ref<HTMLInputElement>;
}

// The library builds without Node types; bundlers replace `process.env.NODE_ENV`.
declare const process: { env: { NODE_ENV?: string } } | undefined;

let warnedXs = false;

/**
 * Switches a single setting on or off, taking effect immediately. A native `<input type="checkbox" role="switch">`
 * drawn as the Figma track, with the knob beside it, inside a `<label>` that is the whole hit area; `className` goes
 * on that label, every other prop on the input. Figma: Toggle page, set "Toggle".
 */
export function Toggle({ children, size = 'md', shape = 'square', onCheckedChange, onChange, className, ...rest }: ToggleProps) {
  if (size === 'xs' && !warnedXs && typeof process !== 'undefined' && process.env.NODE_ENV !== 'production') {
    warnedXs = true;
    console.warn('bland-ui: Toggle `size="xs"` is deprecated and goes in 0.9.0. It is now `size="sm"`.');
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange?.(event);
    onCheckedChange?.(event.currentTarget.checked);
  };

  // Square corners are smoothed; round ones are full pills, which smoothing would turn into squircles.
  const smooth = shape === 'square' ? ' bland-smooth' : '';

  return (
    <label className={`bland-toggle${className ? ` ${className}` : ''}`} data-size={size === 'xs' ? 'sm' : size} data-shape={shape}>
      <span className="bland-toggle__control">
        <input
          {...rest}
          type="checkbox"
          role="switch"
          className={`bland-toggle__track bland-focus-ring${smooth}`}
          onChange={handleChange}
        />
        <span className={`bland-toggle__knob${smooth}`} aria-hidden="true" />
      </span>
      {children != null && children !== false && <span className="bland-toggle__label">{children}</span>}
    </label>
  );
}
