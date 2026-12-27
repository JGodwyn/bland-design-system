import { useEffect, useLayoutEffect, useMemo, useRef, useState, type HTMLAttributes, type InputHTMLAttributes, type KeyboardEventHandler, type ReactNode, type Ref, type RefObject } from 'react';
import {
  HiddenSelect,
  mergeProps,
  mergeRefs,
  useAutocomplete,
  useButton,
  useComboBox,
  useFilter,
  useFocusVisible,
  useListBox,
  useListBoxSection,
  useOption,
  useSelect,
  VisuallyHidden,
  type AriaListBoxOptions,
} from 'react-aria';
import { useComboBoxState, useListState, useSelectState, type Key, type ListState, type Node } from 'react-stately';
import { CheckCircleIcon, MagnifyingGlassIcon, WarningCircleIcon, WarningOctagonIcon, XCircleIcon } from '../../icons';
import { Chip } from '../chip/Chip';
import { Icon } from '../icon/Icon';
import { disabledKeysOf, isSection, MenuRow, MenuSection, renderItem, rowsOf, textOf, type MenuEntry, type MenuItemData, type MenuSize } from '../menu/items';
import { DropdownCaret } from '../overlay/DropdownCaret';
import { FloatingPanel } from '../overlay/FloatingPanel';
import { ScrollArea } from '../scroll-area/ScrollArea';
import '../overlay/floating-panel.css';
import '../menu/menu.css';
import './dropdown.css';

export type DropdownType = 'basic' | 'filterable' | 'multi-select';
export type DropdownSize = 'sm' | 'md' | 'lg';
export type DropdownStatus = 'default' | 'danger' | 'success' | 'warning';
/** One option: the same rows as a Menu (Figma `_menu-item`). */
export type DropdownItem = MenuItemData;
/** What `items` takes: options, groups of options under a heading (`{ id, heading, items }`), or both. */
export type DropdownEntry = MenuEntry;

interface DropdownBaseProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> {
  /** The options, top to bottom. Group some under a heading with `{ id, heading, items }`. */
  items: DropdownEntry[];
  /** The field height. sm 32 (default), md 40, lg 48. */
  size?: DropdownSize;
  /** The border, the helper text color and a status icon. danger also sets `aria-invalid`. */
  status?: DropdownStatus;
  /** The resting border. Turn it off (`border={false}`) for a field in a toolbar, a header or a table cell, where the fill alone marks it; keep a visible label. A status still draws its colored border. Defaults to true. */
  border?: boolean;
  /** Tied to the field. Leave it out and give an `aria-label`. */
  label?: ReactNode;
  /** Under the field and read with it (`aria-describedby`). */
  helperText?: ReactNode;
  /** While empty. Default "Select…", or "Type to filter…" when filterable. */
  placeholder?: string;
  /** Any SVG at the start of the field. */
  icon?: ReactNode;
  /** An add-on before the field, cut off by a divider (text or an `<Icon>`). */
  leading?: ReactNode;
  /** The size of the menu's rows. Default md at every field size. */
  menuSize?: MenuSize;
  /** Stops it from opening; the field draws the disabled colors. */
  disabled?: boolean;
  /** The form field name: a hidden native select (basic, multi-select) or the input's text (filterable). */
  name?: string;
  /** Filterable only: the text in the input, controlled. Pair it with `onInputChange`. */
  inputValue?: string;
  /** Filterable only: the text in the input at first, uncontrolled. */
  defaultInputValue?: string;
  /** Filterable only: called with the input's text as it changes. */
  onInputChange?: (value: string) => void;
  /** Filterable and `searchable`: accessible name of the clear button, shown while the input has text. Default "Clear". */
  clearLabel?: string;
  /** Reaches the trigger: the button (basic, multi-select) or the input (filterable). */
  ref?: Ref<HTMLElement>;
  /** Reaches the bordered field box, the element the menu anchors to. */
  fieldRef?: Ref<HTMLDivElement>;
}

export interface DropdownSingleProps extends DropdownBaseProps {
  /** basic picks one option from a button; filterable types into an input to narrow the options. */
  type?: 'basic' | 'filterable';
  /** The chosen option's id, controlled (`null` for none). Pair it with `onValueChange`. */
  value?: string | null;
  /** The chosen option's id at first, uncontrolled. */
  defaultValue?: string | null;
  /** Called with the chosen option's id (`null` when cleared). */
  onValueChange?: (value: string | null) => void;
}

export interface DropdownMultipleProps extends DropdownBaseProps {
  /** Options with checkboxes; the chosen ones show as Chips in the field. */
  type: 'multi-select';
  /** The chosen option ids, controlled. Pair it with `onValueChange`. */
  value?: string[];
  /** The chosen option ids at first, uncontrolled. */
  defaultValue?: string[];
  /** Called with every chosen id after a change. */
  onValueChange?: (value: string[]) => void;
  /** Multi-select only: a search row at the top of the open menu narrows the options. For long lists. */
  searchable?: boolean;
  /** With `searchable`: the search row's placeholder and accessible name. Default "Search…". */
  searchPlaceholder?: string;
  /** With `searchable`: shown when nothing matches. Default "No results". */
  noResultsText?: string;
}

export type DropdownProps = DropdownSingleProps | DropdownMultipleProps;

const statusIcons = {
  danger: <WarningOctagonIcon />,
  success: <CheckCircleIcon />,
  warning: <WarningCircleIcon />,
} as const;

/** The field a Dropdown draws, whichever type: label, the bordered box, helper text (Figma `_dropdown-trigger`). */
interface FieldProps {
  base: DropdownBaseProps & { type: DropdownType };
  open: boolean;
  filled: boolean;
  labelProps: HTMLAttributes<HTMLElement>;
  labelElement: 'label' | 'span';
  helperProps: HTMLAttributes<HTMLElement>;
  setField: (el: HTMLDivElement | null) => void;
  onFieldMouseDown?: (event: React.MouseEvent<HTMLDivElement>) => void;
  /** Rendered first in the box: the basic and multi-select trigger button, laid over the whole field. */
  overlay?: ReactNode;
  /** The middle of the main row: the value, the chips or the input. */
  children: ReactNode;
  /** Between the status icon and the chevron: the filterable clear button. */
  endAction?: ReactNode;
  /** The chevron: an icon, or the filterable toggle button. */
  chevron: ReactNode;
  popover: ReactNode;
  hidden?: ReactNode;
}

function Field({ base, open, filled, labelProps, labelElement, helperProps, setField, onFieldMouseDown, overlay, children, endAction, chevron, popover, hidden }: FieldProps) {
  const {
    type,
    size = 'sm',
    status = 'default',
    border = true,
    label,
    helperText,
    icon,
    leading,
    disabled,
    className,
    fieldRef,
    // Read by the trigger, the state or the menu, not the root.
    items: _items,
    placeholder: _placeholder,
    menuSize: _menuSize,
    name: _name,
    inputValue: _inputValue,
    defaultInputValue: _defaultInputValue,
    onInputChange: _onInputChange,
    clearLabel: _clearLabel,
    ref: _ref,
    id: _id,
    'aria-label': _ariaLabel,
    'aria-labelledby': _ariaLabelledBy,
    'aria-describedby': _ariaDescribedBy,
    value: _value,
    defaultValue: _defaultValue,
    onValueChange: _onValueChange,
    searchable: _searchable,
    searchPlaceholder: _searchPlaceholder,
    noResultsText: _noResultsText,
    ...rest
  } = base as DropdownBaseProps & { type: DropdownType } & Partial<Record<'value' | 'defaultValue' | 'onValueChange' | 'searchable' | 'searchPlaceholder' | 'noResultsText', unknown>>;
  const Label = labelElement;
  const statusIcon = status !== 'default' ? statusIcons[status] : null;
  return (
    <div
      {...rest}
      className={`bland-dropdown${className ? ` ${className}` : ''}`}
      data-type={type}
      data-size={size}
      data-status={status}
      data-border={border ? undefined : 'none'}
      data-filled={filled || undefined}
      data-open={open || undefined}
      data-disabled={disabled || undefined}
    >
      {label != null && label !== false && (
        <Label {...labelProps} className="bland-dropdown__label">
          {label}
        </Label>
      )}
      <div ref={mergeRefs(fieldRef, setField)} className="bland-dropdown__field bland-focus-ring bland-smooth" onMouseDown={onFieldMouseDown}>
        {overlay}
        {leading != null && leading !== false && (
          <span className="bland-dropdown__addon">
            <span className="bland-dropdown__addon-content">{leading}</span>
            <span className="bland-dropdown__divider" />
          </span>
        )}
        <span className="bland-dropdown__main">
          {icon && <Icon className="bland-dropdown__icon">{icon}</Icon>}
          {children}
          {statusIcon && <Icon className="bland-dropdown__status">{statusIcon}</Icon>}
          {endAction}
          {chevron}
        </span>
      </div>
      {helperText != null && helperText !== false && (
        <span {...helperProps} className="bland-dropdown__helper">
          {helperText}
        </span>
      )}
      {hidden}
      {popover}
    </div>
  );
}

const Chevron = (props: { open: boolean; keyboard?: boolean }) => <DropdownCaret {...props} className="bland-dropdown__chevron" />;

/**
 * A field that opens a menu of options to pick from. Figma `Type`: `basic` (one option, from a button),
 * `filterable` (type to narrow the options, a combobox) or `multi-select` (several, shown as Chips). React Aria
 * runs the behaviour (`useSelect`, `useComboBox`, `useListBox`); the menu is Bland's Menu panel, placed under the
 * field and as wide as it. Figma: Dropdown page, sets "Dropdown", "_dropdown-trigger" and "Menu".
 */
export function Dropdown(props: DropdownProps) {
  return props.type === 'filterable' ? <FilterableDropdown {...props} /> : <SelectDropdown {...props} />;
}

// ---- basic and multi-select: useSelect, a button laid over the field ----

function SelectDropdown(props: DropdownProps) {
  const {
    type = 'basic',
    items,
    size = 'sm',
    status = 'default',
    label,
    helperText,
    placeholder = 'Select…',
    menuSize = 'md',
    disabled = false,
    name,
    value,
    defaultValue,
    onValueChange,
    ref,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    id,
  } = props;
  const multiple = type === 'multi-select';
  const search = props.type === 'multi-select' && props.searchable ? props : null;
  const [searching, setSearching] = useState(false);
  const state = useSelectState<DropdownEntry, 'single' | 'multiple'>({
    items,
    children: renderItem,
    disabledKeys: disabledKeysOf(items),
    selectionMode: multiple ? 'multiple' : 'single',
    value: value as Key | Key[] | null | undefined,
    defaultValue: defaultValue as Key | Key[] | null | undefined,
    onChange: (next) => (onValueChange as ((v: unknown) => void) | undefined)?.(Array.isArray(next) ? next.map(String) : next == null ? null : String(next)),
    isDisabled: disabled,
    label,
    description: helperText,
  });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { labelProps, triggerProps, valueProps, menuProps, descriptionProps } = useSelect(
    {
      selectionMode: multiple ? 'multiple' : 'single',
      isDisabled: disabled,
      label,
      description: helperText,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      'aria-describedby': ariaDescribedBy,
      id,
      name,
    },
    state,
    buttonRef,
  );
  const { buttonProps } = useButton(triggerProps, buttonRef);
  const [field, setField] = useState<HTMLDivElement | null>(null);

  // No motion when it opens from the keyboard (React Aria's input modality) or is open from the start.
  const { isFocusVisible: keyboard } = useFocusVisible();
  const [prevOpen, setPrevOpen] = useState(state.isOpen);
  const [instant, setInstant] = useState(true);
  if (state.isOpen !== prevOpen) {
    setPrevOpen(state.isOpen);
    if (state.isOpen) setInstant(keyboard);
  }

  const selected = state.selectedItems ?? [];
  const filled = selected.length > 0;
  const first = selected[0];
  const keys = (state.value ?? []) as Key[];
  const remove = (key: Key) => state.setValue(keys.filter((k) => k !== key));

  return (
    <Field
      base={{ ...props, type }}
      open={state.isOpen}
      filled={filled}
      labelProps={labelProps}
      labelElement="span"
      helperProps={descriptionProps}
      setField={setField}
      overlay={
        <button
          {...buttonProps}
          ref={mergeRefs(buttonRef, ref as Ref<HTMLButtonElement>)}
          className="bland-dropdown__button"
          aria-invalid={status === 'danger' || undefined}
        />
      }
      chevron={<Chevron open={state.isOpen} />}
      hidden={<HiddenSelect state={state} triggerRef={buttonRef} label={label} name={name} isDisabled={disabled} />}
      popover={
        <FloatingPanel
          open={state.isOpen}
          reference={field}
          placement="bottom-start"
          matchWidth
          keepSide={state.isOpen && searching}
          instant={instant}
          onClose={state.close}
          returnFocus={buttonRef}
        >
          <div className="bland-menu bland-smooth" data-size={menuSize}>
            {search ? (
              <SearchList
                items={items}
                listProps={menuProps}
                value={keys}
                onChange={(next) => state.setValue(next)}
                size={menuSize}
                placeholder={search.searchPlaceholder}
                noResultsText={search.noResultsText}
                clearLabel={search.clearLabel}
                onSearching={setSearching}
              />
            ) : (
              <ListBox listProps={menuProps} state={state} size={menuSize} mark={multiple ? 'checkbox' : 'check'} />
            )}
          </div>
        </FloatingPanel>
      }
    >
      {multiple && filled ? (
        <>
          <ChipRow size={size} chips={selected.map((node) => ({ key: node.key, label: labelOf(node), name: node.textValue }))} onRemove={disabled ? undefined : remove} />
          {/* The button's name reads the value from here; the chips' remove buttons would add "Remove …". */}
          <VisuallyHidden {...valueProps}>{selected.map((n) => n.textValue).join(', ')}</VisuallyHidden>
        </>
      ) : (
        <span {...valueProps} className="bland-dropdown__value">
          {first ? labelOf(first) : placeholder}
        </span>
      )}
    </Field>
  );
}

// ---- multi-select chips: one line, as many as fit, then "+N" ----

interface ChipRowProps {
  size: DropdownSize;
  chips: { key: Key; label: ReactNode; name: string }[];
  onRemove?: (key: Key) => void;
}

/**
 * The chosen values as Chips on one line (Godwin 2026-12-02): as many as fit in the row, in the order they were
 * picked, then a plain Chip "+N" for the rest. Every chip is rendered; the ones past the line are taken out of the
 * flow and hidden (`visibility`, so they keep their width for measuring and leave the Tab order and the
 * accessibility tree). The count is worked out again whenever the row's width or the values change. "+N" is
 * aria-hidden: the trigger's name already reads every value. A press on it falls through to the trigger.
 */
function ChipRow({ size, chips, onRemove }: ChipRowProps) {
  const rowRef = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(chips.length);
  const signature = chips.map((c) => String(c.key)).join('\u0000');

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const fit = () => {
      const items = [...row.querySelectorAll<HTMLElement>(':scope > [data-chip]')];
      const measure = row.querySelector<HTMLElement>(':scope > [data-measure]');
      const n = items.length;
      if (n === 0) return;
      const room = row.clientWidth;
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      const more = measure ? measure.getBoundingClientRect().width : 0;
      // A squeezed chip (the only one shown) is measured at its full width: its label's scroll width.
      const widths = items.map((el) => {
        const label = el.querySelector<HTMLElement>('.bland-chip__label');
        return el.getBoundingClientRect().width + (label ? label.scrollWidth - label.clientWidth : 0);
      });
      let next = 1;
      let used = 0;
      for (let k = 1; k <= n; k++) {
        used += (widths[k - 1] ?? 0) + (k > 1 ? gap : 0);
        if ((k < n ? used + gap + more : used) <= room + 0.5) next = k;
      }
      setShown(next);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(row);
    return () => observer.disconnect();
  }, [signature, size]);

  const visible = Math.min(Math.max(shown, 1), chips.length);
  const rest = chips.length - visible;
  return (
    <span ref={rowRef} className="bland-dropdown__chips">
      {chips.map((chip, i) => (
        <Chip
          key={chip.key}
          data-chip=""
          data-overflow={i >= visible || undefined}
          data-squeeze={(visible === 1 && i === 0) || undefined}
          size={size}
          onRemove={onRemove ? () => onRemove(chip.key) : undefined}
          removeLabel={`Remove ${chip.name}`}
        >
          {chip.label}
        </Chip>
      ))}
      {rest > 0 && (
        <Chip className="bland-dropdown__more" size={size} aria-hidden>
          {`+${rest}`}
        </Chip>
      )}
      {chips.length > 1 && (
        <Chip className="bland-dropdown__more" data-measure="" size={size} aria-hidden>
          {`+${chips.length - 1}`}
        </Chip>
      )}
    </span>
  );
}

// ---- filterable: useComboBox, an input ----

function FilterableDropdown(props: DropdownSingleProps) {
  const {
    items,
    status = 'default',
    label,
    helperText,
    placeholder = 'Type to filter…',
    menuSize = 'md',
    disabled = false,
    name,
    value,
    defaultValue,
    onValueChange,
    inputValue,
    defaultInputValue,
    onInputChange,
    clearLabel = 'Clear',
    ref,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    id,
  } = props;
  const { contains } = useFilter({ sensitivity: 'base' });
  const options = {
    // defaultItems, not items: React Aria filters only uncontrolled items (it reads them on every render).
    defaultItems: items,
    children: renderItem,
    disabledKeys: disabledKeysOf(items),
    defaultFilter: contains,
    value,
    defaultValue,
    onChange: (next: Key | null) => onValueChange?.(next == null ? null : String(next)),
    inputValue,
    defaultInputValue,
    onInputChange,
    isDisabled: disabled,
    label,
    description: helperText,
    placeholder,
    name,
    id,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
  };
  const state = useComboBoxState<DropdownEntry>(options);
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listBoxRef = useRef<HTMLUListElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const { labelProps, inputProps, listBoxProps, buttonProps, descriptionProps } = useComboBox(
    { ...options, inputRef, buttonRef, listBoxRef, popoverRef },
    state,
  );
  const { buttonProps: toggleProps } = useButton(buttonProps, buttonRef);
  const [field, setField] = useState<HTMLDivElement | null>(null);
  const filled = state.inputValue !== '';
  // For the caret: the keyboard always goes through the input, the pointer through the toggle or the options.
  const [keyboard, setKeyboard] = useState(false);

  const clear = () => {
    state.setInputValue('');
    state.setValue(null);
    inputRef.current?.focus();
  };

  // A press anywhere in the field (padding, icons) focuses the input, as a native field would.
  const focusInput = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target === inputRef.current || target.closest('button, input')) return;
    event.preventDefault();
    inputRef.current?.focus();
  };

  return (
    <Field
      base={{ ...props, type: 'filterable' }}
      open={state.isOpen}
      filled={filled}
      labelProps={labelProps}
      labelElement="label"
      helperProps={descriptionProps}
      setField={setField}
      onFieldMouseDown={focusInput}
      endAction={
        filled && !disabled ? (
          <button
            type="button"
            className="bland-dropdown__clear"
            aria-label={clearLabel}
            tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            onClick={clear}
          >
            <Icon className="bland-dropdown__clear-icon">
              <XCircleIcon />
            </Icon>
          </button>
        ) : null
      }
      chevron={
        <button {...toggleProps} ref={buttonRef} className="bland-dropdown__toggle" onPointerDownCapture={() => setKeyboard(false)}>
          <Chevron open={state.isOpen} keyboard={keyboard} />
        </button>
      }
      popover={
        <FloatingPanel
          ref={popoverRef}
          open={state.isOpen}
          reference={field}
          placement="bottom-start"
          matchWidth
          instant
          dismissable={false}
          onClose={state.close}
        >
          <div className="bland-menu bland-smooth" data-size={menuSize} onPointerDownCapture={() => setKeyboard(false)}>
            <ListBox listProps={listBoxProps} state={state} size={menuSize} mark="check" listRef={listBoxRef} />
          </div>
        </FloatingPanel>
      }
    >
      <input
        {...inputProps}
        onKeyDownCapture={() => setKeyboard(true)}
        ref={mergeRefs(inputRef, ref as Ref<HTMLInputElement>)}
        className="bland-dropdown__input"
        aria-invalid={status === 'danger' || undefined}
      />
    </Field>
  );
}

// ---- multi-select with `searchable`: a search row pinned above the options ----

interface SearchListProps {
  items: DropdownEntry[];
  listProps: AriaListBoxOptions<DropdownEntry>;
  value: Key[];
  onChange: (value: Key[]) => void;
  size: MenuSize;
  placeholder?: string;
  noResultsText?: string;
  clearLabel?: string;
  /** Told whether there is a query, so the panel keeps its side while the list changes height. */
  onSearching: (searching: boolean) => void;
}

/**
 * The open menu of a searchable multi-select (Godwin 2026-12-27). The search input keeps the focus and points at the
 * options (React Aria's useAutocomplete, virtual focus): arrows move, Enter ticks, Escape empties the search and
 * then closes. The list is its own state over the matching options, sharing the Dropdown's value, so what is
 * chosen but filtered out stays chosen. Mounted on every open, so each one starts with an empty search.
 */
function SearchList({
  items,
  listProps,
  value,
  onChange,
  size,
  placeholder = 'Search…',
  noResultsText = 'No results',
  clearLabel = 'Clear',
  onSearching,
}: SearchListProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const { contains } = useFilter({ sensitivity: 'base' });
  // The state useAutocomplete works on (React Stately doesn't export its hook for it).
  const [inputValue, setText] = useState('');
  const [focusedNodeId, setFocusedNodeId] = useState<string | null>(null);
  const setInputValue = (text: string) => {
    setText(text);
    onSearching(text !== '');
  };
  const search = { inputValue, setInputValue, focusedNodeId, setFocusedNodeId };
  const query = search.inputValue.trim();
  const matches = useMemo(() => {
    if (query === '') return items;
    const match = (item: DropdownItem) => contains(textOf(item), query);
    return items.flatMap<DropdownEntry>((entry) => {
      if (!isSection(entry)) return match(entry) ? [entry] : [];
      const rows = entry.items.filter(match);
      return rows.length > 0 ? [{ ...entry, items: rows }] : [];
    });
  }, [items, query, contains]);
  const state = useListState<DropdownEntry>({
    items: matches,
    children: renderItem,
    disabledKeys: disabledKeysOf(items),
    selectionMode: 'multiple',
    selectedKeys: value,
    // "all" (Ctrl+A on the list) means the options it shows; anything already chosen stays.
    onSelectionChange: (next) =>
      onChange(next === 'all' ? [...new Set([...value, ...rowsOf(matches).filter((i) => !i.disabled).map((i) => i.id)])] : [...next]),
  });
  const { inputProps, collectionProps, collectionRef } = useAutocomplete<DropdownEntry>({ inputRef, collectionRef: listRef }, search);
  const { onChange: onText, onKeyDown, ...input } = inputProps;
  const { 'aria-label': _suggestions, ...virtual } = collectionProps;

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
    return () => onSearching(false);
    // Once per open: this component mounts with the menu.
  }, []);

  const clear = () => {
    search.setFocusedNodeId(null);
    search.setInputValue('');
    inputRef.current?.focus();
  };

  return (
    <>
      <div className="bland-menu__search">
        {/* The rows' slot, so the search text lines up with the option labels. */}
        <span className="bland-menu__slot">
          <Icon>
            <MagnifyingGlassIcon />
          </Icon>
        </span>
        <input
          {...(input as InputHTMLAttributes<HTMLInputElement>)}
          ref={inputRef}
          type="search"
          className="bland-menu__search-input"
          placeholder={placeholder}
          aria-label={placeholder}
          onChange={(event) => onText?.(event.target.value)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Escape' && search.inputValue !== '') {
              event.preventDefault();
              event.stopPropagation();
              clear();
              return;
            }
            (onKeyDown as KeyboardEventHandler | undefined)?.(event);
            // Never submits the form around the Dropdown.
            if (event.key === 'Enter') event.preventDefault();
          }}
        />
        {search.inputValue !== '' && (
          <button
            type="button"
            className="bland-menu__search-clear"
            aria-label={clearLabel}
            tabIndex={-1}
            onMouseDown={(event) => event.preventDefault()}
            onClick={clear}
          >
            <Icon>
              <XCircleIcon />
            </Icon>
          </button>
        )}
      </div>
      <ListBox
        listProps={{ ...mergeProps(listProps, virtual), escapeKeyBehavior: 'none' }}
        state={state}
        size={size}
        mark="checkbox"
        listRef={collectionRef as RefObject<HTMLUListElement | null>}
      />
      {/* Always there, so screen readers hear it when the text appears. */}
      <div role="status" className="bland-menu__status">
        {matches.length === 0 && <div className="bland-menu__empty">{noResultsText}</div>}
      </div>
    </>
  );
}

// ---- the options ----

/** What the field shows for a chosen option. */
const labelOf = (node: Node<DropdownEntry>) => (node.value as DropdownItem | null)?.label ?? node.textValue;

interface ListBoxProps {
  listProps: AriaListBoxOptions<DropdownEntry>;
  state: ListState<DropdownEntry>;
  size: MenuSize;
  mark: 'check' | 'checkbox';
  listRef?: RefObject<HTMLUListElement | null>;
}

function ListBox({ listProps, state, size, mark, listRef }: ListBoxProps) {
  const ownRef = useRef<HTMLUListElement>(null);
  const ref = listRef ?? ownRef;
  const { listBoxProps } = useListBox(listProps, state, ref);
  return (
    <ScrollArea fadeSize="sm" className="bland-menu__scroll">
      <ul {...listBoxProps} ref={ref} className="bland-menu__list">
        {[...state.collection].map((node) => {
          const row = (n: Node<DropdownEntry>) => <Option key={n.key} node={n} state={state} size={size} mark={mark} />;
          return node.type === 'section' ? (
            <Group key={node.key} heading={node.rendered}>
              {[...node.childNodes].map(row)}
            </Group>
          ) : (
            row(node)
          );
        })}
      </ul>
    </ScrollArea>
  );
}

function Group({ heading, children }: { heading: ReactNode; children: ReactNode }) {
  return (
    <MenuSection heading={heading} {...useListBoxSection({ heading })}>
      {children}
    </MenuSection>
  );
}

function Option({ node, state, size, mark }: { node: Node<DropdownEntry>; state: ListState<DropdownEntry>; size: MenuSize; mark: 'check' | 'checkbox' }) {
  const ref = useRef<HTMLLIElement>(null);
  const { optionProps, labelProps, isSelected, isFocusVisible, isPressed, isDisabled } = useOption({ key: node.key }, state, ref);
  return (
    <MenuRow
      {...mergeProps(optionProps)}
      ref={ref}
      item={node.value as DropdownItem}
      size={size}
      mark={mark}
      selected={isSelected}
      focusVisible={isFocusVisible}
      pressed={isPressed}
      disabled={isDisabled}
      labelProps={labelProps}
    />
  );
}
