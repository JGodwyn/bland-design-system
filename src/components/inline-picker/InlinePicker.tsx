import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { useFilter } from 'react-aria';
import { ArrowBendDownRightIcon, MagnifyingGlassIcon, XCircleIcon } from '../../icons';
import { Icon } from '../icon/Icon';
import { DropdownCaret } from '../overlay/DropdownCaret';
import './inline-picker.css';

export type InlinePickerSize = 'sm' | 'md';

export interface InlinePickerOption {
  /** Unique key: what `value` and `onValueChange` report. */
  id: string;
  /** What the option shows, and the row once it is chosen. */
  label: ReactNode;
  /** The text search looks through. Needed when `label` is not a string. */
  textValue?: string;
  /** Shown, but can't be chosen. */
  disabled?: boolean;
}

export interface InlinePickerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'defaultValue' | 'onChange'> {
  /** The name of what the row sets. Wraps when it is long. */
  label: ReactNode;
  /** The options, top to bottom: strings, or `{ id, label }` when the two differ. The open row lists all but the current one. */
  options?: (string | InlinePickerOption)[];
  /** Your own content for the open row, instead of `options`: a Slider, a field, a color picker. A function gets `close`, to fold the row when the person is done. */
  children?: ReactNode | ((close: () => void) => ReactNode);
  /** The chosen option's id, controlled (`null` for none). With your own content, the text the row shows. Pair it with `onValueChange`. */
  value?: string | null;
  /** The chosen option's id at first, uncontrolled. */
  defaultValue?: string | null;
  /** Called with the chosen option's id. */
  onValueChange?: (value: string) => void;
  /** Shown as the value instead of the option's label or `value`, such as a color swatch and its name. Keep it non-interactive. */
  valueLabel?: ReactNode;
  /** While nothing is chosen. Default "Select…". */
  placeholder?: string;
  /** Before each option: the arrow (`true`, the default), nothing (`false`) or any icon. */
  marker?: ReactNode;
  /** A search row above the options narrows them. For long lists. */
  searchable?: boolean;
  /** With `searchable`: the search row's placeholder and accessible name. Default "Search…". */
  searchPlaceholder?: string;
  /** With `searchable`: shown when nothing matches. Default "No results". */
  noResultsText?: string;
  /** With `searchable`: accessible name of the button that clears the search. Default "Clear". */
  clearLabel?: string;
  /** sm: a 32px row (default). md: a 40px row with more room around everything. In an InlinePickerGroup it follows the group's. */
  size?: InlinePickerSize;
  /** Open or closed, controlled. Pair it with `onOpenChange`. */
  open?: boolean;
  /** Open at first, uncontrolled. */
  defaultOpen?: boolean;
  /** Called with the new open state: a press on the row, a choice, Escape, or another row in the group opening. */
  onOpenChange?: (open: boolean) => void;
  /** The row keeps its value but can't be opened. */
  disabled?: boolean;
  /** Reaches the row's button. */
  ref?: Ref<HTMLButtonElement>;
}

interface GroupContext {
  size: InlinePickerSize;
  openId: string | null;
  setOpenId: (id: string) => void;
}

const Group = createContext<GroupContext | null>(null);

export interface InlinePickerGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** The InlinePickers, top to bottom. Opening one closes the others. */
  children: ReactNode;
  /** The size of every row, and the space between them. */
  size?: InlinePickerSize;
}

/** A stack of InlinePickers where one row is open at a time. Name it with `aria-label` or `aria-labelledby`. */
export function InlinePickerGroup({ children, size = 'sm', className, ...rest }: InlinePickerGroupProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const context = useMemo(() => ({ size, openId, setOpenId }), [size, openId]);
  return (
    <Group value={context}>
      <div role="group" {...rest} className={`bland-inline-picker-group${className ? ` ${className}` : ''}`} data-size={size}>
        {children}
      </div>
    </Group>
  );
}

const toOption = (option: string | InlinePickerOption): InlinePickerOption => (typeof option === 'string' ? { id: option, label: option } : option);
const textOf = (option: InlinePickerOption) => option.textValue ?? (typeof option.label === 'string' ? option.label : option.id);

/**
 * A row with a name and its current value that opens in place to change it, for settings and properties panels.
 * It lists `options`, or holds your own content.
 * Figma: Inline Picker page, sets "Inline Picker", "_inline-picker-option" and "Inline Picker Group".
 */
export function InlinePicker({
  label,
  options = [],
  children,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  valueLabel,
  placeholder = 'Select…',
  marker = true,
  searchable = false,
  searchPlaceholder = 'Search…',
  noResultsText = 'No results',
  clearLabel = 'Clear',
  size: sizeProp,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  className,
  onKeyDown,
  ref,
  ...rest
}: InlinePickerProps) {
  const group = useContext(Group);
  const size = sizeProp ?? group?.size ?? 'sm';
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  const [ownValue, setOwnValue] = useState(defaultValue);
  const value = valueProp !== undefined ? valueProp : ownValue;
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = (openProp ?? ownOpen) && !disabled;

  const custom = children != null && children !== false;
  const search = searchable && !custom;
  const [query, setQuery] = useState('');
  // The option left out of the list stays the same while the row is open and while it folds, so a choice doesn't
  // swap the list mid-motion. The search clears on the next open for the same reason.
  const [current, setCurrent] = useState(value);
  const [wasOpen, setWasOpen] = useState(open);
  // From the keyboard the row opens and closes at once (docs/motion.md).
  const [instant, setInstant] = useState(false);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setCurrent(value);
      setQuery('');
    }
  }

  const change = (next: boolean, keyboard: boolean) => {
    if (next === open) return;
    setInstant(keyboard);
    if (openProp === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };
  const head = () => root.current?.querySelector<HTMLButtonElement>('.bland-inline-picker__head');
  /**
   * Folds the row. Focus goes back to it when it was inside, or nowhere: Safari on the Mac doesn't focus a button on
   * click. Focus the content moved elsewhere on the page stays there.
   */
  const fold = (keyboard: boolean) => {
    const focused = document.activeElement;
    if (!focused || focused === document.body || root.current?.contains(focused)) head()?.focus({ preventScroll: true });
    change(false, keyboard);
  };

  // One open row in a group: the row that opens says so, and the others close.
  const openId = group?.openId;
  const setOpenId = group?.setOpenId;
  useLayoutEffect(() => {
    if (open) setOpenId?.(id);
  }, [open, id, setOpenId]);
  useLayoutEffect(() => {
    if (open && openId != null && openId !== id) change(false, false);
    // Only when another row opens.
  }, [openId]);

  // The search takes focus as the row opens (not when it starts open: that would pull the page to it).
  const mounted = useRef(false);
  useEffect(() => {
    if (mounted.current && open) input.current?.focus({ preventScroll: true });
    mounted.current = true;
  }, [open]);

  const { contains } = useFilter({ sensitivity: 'base' });
  const all = options.map(toOption);
  const chosen = all.find((o) => o.id === value);
  const shown = valueLabel ?? chosen?.label ?? (value || null);
  const text = query.trim();
  // A search covers the current option too, or looking for it would say there are no results.
  const listed = search && text !== '' ? all.filter((o) => contains(textOf(o), text)) : all.filter((o) => o.id !== current);

  const choose = (option: InlinePickerOption, keyboard: boolean) => {
    if (valueProp === undefined) setOwnValue(option.id);
    if (option.id !== value) onValueChange?.(option.id);
    fold(keyboard);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    // Keys from a popover opened inside the content bubble here through React; they aren't this row's.
    if (event.defaultPrevented || !open || !root.current?.contains(event.target as Node) || event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (event.target === input.current && query !== '') setQuery('');
      else fold(true);
      return;
    }
    if (custom) return;
    if (event.key === 'Enter' && event.target === input.current) {
      // Never submits the form around the row; picks the option once it is the only one left.
      event.preventDefault();
      const [only] = listed;
      if (text !== '' && only && listed.length === 1 && !only.disabled) choose(only, true);
      return;
    }
    // Arrows move between the search and the options. Tab reaches them too: they are plain buttons.
    const stops = [
      input.current ?? head(),
      ...root.current.querySelectorAll<HTMLButtonElement>('.bland-inline-picker__option:not(:disabled)'),
    ].filter((el) => el != null);
    const at = stops.indexOf(document.activeElement as HTMLButtonElement);
    const inField = event.target === input.current;
    let to: number | undefined;
    if (event.key === 'ArrowDown') to = Math.min(at + 1, stops.length - 1);
    else if (event.key === 'ArrowUp') to = Math.max(at - 1, 0);
    else if (event.key === 'Home' && !inField) to = Math.min(1, stops.length - 1);
    else if (event.key === 'End' && !inField) to = stops.length - 1;
    if (to === undefined || at < 0) return;
    event.preventDefault();
    stops[to]?.focus();
  };

  const mark = marker === true ? <ArrowBendDownRightIcon /> : marker;

  return (
    <div
      {...rest}
      ref={root}
      className={`bland-inline-picker bland-smooth${className ? ` ${className}` : ''}`}
      data-size={size}
      data-open={open || undefined}
      data-disabled={disabled || undefined}
      data-instant={instant || undefined}
      onKeyDown={handleKeyDown}
    >
      <button
        ref={ref}
        type="button"
        className="bland-inline-picker__head bland-focus-ring bland-smooth"
        aria-expanded={open}
        aria-controls={`${id}-content`}
        disabled={disabled}
        onClick={(event) => change(!open, event.detail === 0)}
      >
        <span className="bland-inline-picker__label" id={`${id}-label`}>
          {label}
        </span>{' '}
        <span className="bland-inline-picker__current">
          <span className="bland-inline-picker__value" data-placeholder={shown == null || undefined}>
            {shown ?? placeholder}
          </span>
          <DropdownCaret open={open} size="sm" />
        </span>
      </button>
      <div className="bland-inline-picker__fold" id={`${id}-content`} role="group" aria-labelledby={`${id}-label`} inert={!open}>
        <div className="bland-inline-picker__clip">
          {custom ? (
            <div className="bland-inline-picker__content">{typeof children === 'function' ? children(() => fold(false)) : children}</div>
          ) : (
            <>
              {search && (
                <div className="bland-inline-picker__search">
                  <span className="bland-inline-picker__search-slot">
                    <Icon>
                      <MagnifyingGlassIcon />
                    </Icon>
                  </span>
                  <input
                    ref={input}
                    type="search"
                    className="bland-inline-picker__search-input"
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    autoComplete="off"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                  {query !== '' && (
                    <button
                      type="button"
                      className="bland-inline-picker__search-clear"
                      aria-label={clearLabel}
                      tabIndex={-1}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setQuery('');
                        input.current?.focus();
                      }}
                    >
                      <Icon>
                        <XCircleIcon />
                      </Icon>
                    </button>
                  )}
                </div>
              )}
              {listed.length > 0 && (
                <ul className="bland-inline-picker__list">
                  {listed.map((option) => (
                    <li key={option.id}>
                      <button
                        type="button"
                        className="bland-inline-picker__option bland-focus-ring bland-smooth"
                        aria-current={option.id === value || undefined}
                        disabled={option.disabled}
                        onClick={(event) => choose(option, event.detail === 0)}
                      >
                        {mark != null && mark !== false && <Icon className="bland-inline-picker__marker">{mark}</Icon>}
                        <span className="bland-inline-picker__option-label">{option.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {/* Always there, so screen readers hear it when the text appears. */}
              {search && (
                <div role="status">{listed.length === 0 && <div className="bland-inline-picker__empty">{noResultsText}</div>}</div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
