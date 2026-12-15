import { useState } from 'react';
import { useFocusVisible } from 'react-aria';
import { CaretDownIcon } from '../../icons';
import { Icon, type IconSize } from '../icon/Icon';
import './dropdown-caret.css';

interface DropdownCaretProps {
  open: boolean;
  size?: IconSize;
  className?: string;
  /** Whether the last input was the keyboard. Only for text inputs, whose keys useFocusVisible leaves out. */
  keyboard?: boolean;
}

/**
 * Internal: the CaretDown of anything that opens a list (Dropdown, the Code snippet's language button). It flips
 * over, top to bottom, as the list opens and closes (Godwin 2026-12-15), and at once from the keyboard.
 */
export function DropdownCaret({ open, size, className, keyboard }: DropdownCaretProps) {
  const { isFocusVisible } = useFocusVisible();
  const [prevOpen, setPrevOpen] = useState(open);
  const [instant, setInstant] = useState(true);
  if (open !== prevOpen) {
    setPrevOpen(open);
    setInstant(keyboard ?? isFocusVisible);
  }
  return (
    <Icon
      size={size}
      className={`bland-dropdown-caret${className ? ` ${className}` : ''}`}
      data-open={open || undefined}
      data-instant={instant || undefined}
    >
      <CaretDownIcon />
    </Icon>
  );
}
