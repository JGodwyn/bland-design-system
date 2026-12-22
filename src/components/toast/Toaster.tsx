import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type HTMLAttributes,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { CountdownContext } from '../message/countdown';
import { joinClass, type MessageIcon } from '../message/Message';
import { Notification, type NotificationProps } from '../notification/Notification';
import { Toast, type ToastStatus, type ToastType } from './Toast';
import './toast.css';

export interface ToastOptions {
  /** Milliseconds before it dismisses itself; `null` keeps it until dismissed. Defaults to the Toaster's `duration`. */
  duration?: number | null;
  /** Reuse an id to replace a toast that is still showing instead of stacking a second one. */
  id?: string;
}

export interface NotifyOptions
  extends ToastOptions,
    Pick<NotificationProps, 'status' | 'orientation' | 'colored' | 'title' | 'timestamp' | 'icon' | 'closeLabel' | 'closePlacement'> {
  /** One or two Buttons, as Notification's `actions`. A function receives `dismiss`, for a button that also closes it. */
  actions?: ReactNode | ((dismiss: () => void) => ReactNode);
}

export interface ToasterApi {
  /** Shows a Toast with this message. Returns its id. */
  toast: (message: ReactNode, options?: ToastOptions & { status?: ToastStatus; type?: ToastType; icon?: MessageIcon }) => string;
  /** Shows a Notification with this message, its close button wired up and ringed by the countdown. Returns its id. */
  notify: (message: ReactNode, options?: NotifyOptions) => string;
  /** Shows any content. A function receives `dismiss`, for a close button. Returns its id. */
  show: (content: ReactNode | ((dismiss: () => void) => ReactNode), options?: ToastOptions) => string;
  /** Starts the exit of one toast. */
  dismiss: (id: string) => void;
}

export type ToasterPosition = 'top-start' | 'top' | 'top-end' | 'bottom-start' | 'bottom' | 'bottom-end';
export type ToasterFrom = 'top' | 'bottom' | 'start' | 'end';

export interface ToasterProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** The app (or the part of it) that shows toasts with `useToaster()`. */
  children?: ReactNode;
  /** Where the stack sits on the screen. Below the tablet breakpoint it is always centred. */
  position?: ToasterPosition;
  /** The direction toasts move in from, and leave towards. Omitted, it is the edge the stack sits on: `bottom` or `top`. */
  from?: ToasterFrom;
  /** How many show at once. Older ones are out of sight behind them; their time runs on, so each one lasts as long as the next. */
  limit?: number;
  /**
   * Default time on screen in milliseconds; `null` keeps toasts until dismissed. Omitted, it is the
   * `--duration-toast-visible` token (5000ms), read where the `Toaster` sits.
   * It only runs while someone is on the page: it pauses while the tab is hidden, another window is in front,
   * the pointer is over the stack or keyboard focus is inside it.
   */
  duration?: number | null;
  /** Accessible name of the region that holds the toasts. */
  label?: string;
}

interface Item {
  id: string;
  render: (dismiss: () => void) => ReactNode;
  duration: number | null;
  closing: boolean;
  /** Changes each time the id is shown again: a new countdown and a new measurement. */
  run: number;
}

/** An item's own size in px. `over` and `under` are what stands above and below the card: a Notification's close button. */
interface Size {
  height: number;
  width: number;
  over: number;
  under: number;
}

const noSize: Size = { height: 0, width: 0, over: 0, under: 0 };

const ToasterContext = createContext<ToasterApi | null>(null);

/** The `--duration-toast-visible` token in milliseconds, or `null` (keep until dismissed) when tokens.css is not loaded. */
function tokenDuration(el: Element | null): number | null {
  const raw = el ? getComputedStyle(el).getPropertyValue('--duration-toast-visible').trim() : '';
  const n = parseFloat(raw);
  if (!Number.isFinite(n)) return null;
  return raw.endsWith('ms') ? n : n * 1000;
}

/** Shows toasts and notifications from anywhere inside a `<Toaster>`. */
export function useToaster(): ToasterApi {
  const api = useContext(ToasterContext);
  if (!api) throw new Error('useToaster() needs a <Toaster> around the component that calls it.');
  return api;
}

/** True while nobody is on this page: its tab is hidden, or another window or app is in front. */
function useAway() {
  const [away, setAway] = useState(false);
  useEffect(() => {
    // hasFocus() stays true while focus is in an iframe of this page, which also fires blur.
    const update = () => setAway(document.visibilityState === 'hidden' || !document.hasFocus());
    update();
    document.addEventListener('visibilitychange', update);
    window.addEventListener('focus', update);
    window.addEventListener('blur', update);
    return () => {
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('focus', update);
      window.removeEventListener('blur', update);
    };
  }, []);
  return away;
}

/**
 * A fixed region that shows toasts and notifications as a stack: the newest in front, older ones showing their
 * edge behind it, spread out while the pointer or keyboard focus is on them. `position` places it and `from` sets
 * the direction they move in from. It is an aria-live="polite" region that exists before any toast, so each one
 * is announced when it appears. Each dismisses itself after `duration`, counted only while someone is on the
 * page. It sits in the top layer (a manual popover), so it shows above the page without a z-index.
 */
export function Toaster({
  children,
  position = 'bottom-end',
  from,
  limit = 3,
  duration,
  label = 'Notifications',
  className,
  ...rest
}: ToasterProps) {
  const [items, setItems] = useState<Item[]>([]);
  const [sizes, setSizes] = useState<Record<string, Size>>({});
  const [width, setWidth] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const away = useAway();
  const region = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const prefix = useId();
  const count = useRef(0);

  useEffect(() => {
    const el = region.current;
    if (el && 'showPopover' in el && !el.matches(':popover-open')) el.showPopover();
  }, []);

  // Text wraps differently when the screen's width changes, so the items measure themselves again.
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setWidth(el.offsetWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // A finger has no hover: a tap spreads the stack, a tap anywhere else puts it back.
  useEffect(() => {
    if (!hovered) return;
    const onDown = (event: globalThis.PointerEvent) => {
      if (event.pointerType === 'touch' && !region.current?.contains(event.target as Node)) setHovered(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [hovered]);

  // An item that leaves from under the pointer or focus sends no leave or blur event.
  useEffect(() => {
    if (items.length === 0) setHovered(false);
    if (!region.current?.contains(document.activeElement)) setFocused(false);
  }, [items]);

  const dismiss = useCallback((id: string) => {
    // Keyboard focus would be lost with the item: it goes to the next one, or back to where it came from.
    const el = region.current;
    const active = document.activeElement as HTMLElement | null;
    const leaving = el && active && el.contains(active) ? active.closest<HTMLElement>('.bland-toaster__item') : null;
    if (leaving?.dataset.id === id && active!.matches(':focus-visible')) {
      const others = [...el!.querySelectorAll<HTMLElement>('.bland-toaster__item[data-state="open"]:not([data-waiting])')].filter((o) => o !== leaving);
      const next = others.reverse().map((o) => o.querySelector<HTMLElement>('button, a[href]')).find(Boolean);
      (next ?? (returnTo.current?.isConnected ? returnTo.current : null))?.focus();
    }
    setItems((all) => all.map((item) => (item.id === id && !item.closing ? { ...item, closing: true } : item)));
  }, []);

  const remove = useCallback((id: string) => {
    setItems((all) => all.filter((item) => item.id !== id));
    setSizes(({ [id]: _gone, ...others }) => others);
  }, []);

  const measured = useCallback((id: string, size: Size) => {
    setSizes((all) => {
      const old = all[id];
      return old && old.height === size.height && old.width === size.width && old.over === size.over && old.under === size.under ? all : { ...all, [id]: size };
    });
  }, []);

  const api = useMemo<ToasterApi>(() => {
    const show: ToasterApi['show'] = (content, options = {}) => {
      const run = ++count.current;
      const id = options.id ?? `${prefix}${run}`;
      const item: Item = {
        id,
        render: typeof content === 'function' ? content : () => content,
        duration: options.duration !== undefined ? options.duration : duration !== undefined ? duration : tokenDuration(region.current),
        closing: false,
        run,
      };
      setItems((all) => (all.some((i) => i.id === id) ? all.map((i) => (i.id === id ? item : i)) : [...all, item]));
      return id;
    };
    return {
      show,
      dismiss,
      toast: (message, { status, type, icon, ...options } = {}) =>
        show(
          <Toast status={status} type={type} icon={icon}>
            {message}
          </Toast>,
          options,
        ),
      notify: (message, { duration: time, id, actions, ...props } = {}) =>
        show(
          (close) => (
            <Notification {...props} actions={typeof actions === 'function' ? actions(close) : actions} onClose={close}>
              {message}
            </Notification>
          ),
          { duration: time, id },
        ),
    };
  }, [dismiss, duration, prefix]);

  const onFocus = (event: FocusEvent<HTMLElement>) => {
    const before = event.relatedTarget as HTMLElement | null;
    if (before && !event.currentTarget.contains(before)) returnTo.current = before;
    // A clicked button keeps focus, but only someone on the keyboard is still reading from it.
    if (event.target.matches(':focus-visible')) setFocused(true);
  };
  const onBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
  };
  const onPointer = (over: boolean) => (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'touch') setHovered(over);
  };

  // Each item's place: how many open ones are newer than it, and the room those take when the stack is spread.
  const places = new Map<string, { index: number; room: number }>();
  let index = 0;
  let room = 0;
  for (const item of [...items].reverse()) {
    places.set(item.id, { index, room });
    if (item.closing) continue;
    const size = sizes[item.id] ?? noSize;
    index += 1;
    room += size.height + size.over + size.under;
  }
  const open = items.filter((item) => !item.closing);
  const front = sizes[(open.at(-1) ?? items.at(-1))?.id ?? ''] ?? noSize;
  const reading = hovered || focused;
  const top = position.startsWith('top');

  return (
    <ToasterContext.Provider value={api}>
      {children}
      <section
        {...rest}
        ref={region}
        popover="manual"
        aria-label={label}
        className={joinClass('bland-toaster', className)}
        data-position={position}
        data-from={from ?? (top ? 'top' : 'bottom')}
        data-expanded={(reading && open.length > 1) || undefined}
        data-paused={reading || away || undefined}
        onPointerEnter={onPointer(true)}
        onPointerLeave={onPointer(false)}
        onPointerDown={(event) => event.pointerType === 'touch' && setHovered(true)}
        onFocus={onFocus}
        onBlur={onBlur}
      >
        <ol
          ref={list}
          className="bland-toaster__list"
          aria-live="polite"
          style={{ '--_front-height': `${front.height}px`, '--_front-width': `${front.width}px`, '--_front-inset': `${top ? front.over : front.under}px` } as CSSProperties}
        >
          {items.map((item) => {
            const place = places.get(item.id)!;
            const waiting = place.index >= limit;
            return (
              <ToasterItem
                key={item.id}
                item={item}
                index={Math.min(place.index, limit)}
                room={place.room}
                size={sizes[item.id]}
                width={width}
                waiting={waiting}
                paused={reading || away}
                measured={measured}
                dismiss={dismiss}
                remove={remove}
              />
            );
          })}
        </ol>
      </section>
    </ToasterContext.Provider>
  );
}

interface ToasterItemProps {
  item: Item;
  index: number;
  room: number;
  size?: Size;
  width: number;
  waiting: boolean;
  paused: boolean;
  measured: (id: string, size: Size) => void;
  dismiss: (id: string) => void;
  remove: (id: string) => void;
}

/** One toast in the stack: its size, its timer (which pauses and resumes) and its exit. */
function ToasterItem({ item, index, room, size, width, waiting, paused, measured, dismiss, remove }: ToasterItemProps) {
  const ref = useRef<HTMLLIElement>(null);
  const { id, run, duration, closing } = item;
  const onDismiss = useCallback(() => dismiss(id), [dismiss, id]);
  const remaining = useRef(duration);

  // Its own size, read with the stack's height and width off it.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.dataset.measuring = '';
    const close = el.querySelector<HTMLElement>('.bland-notification__close');
    const height = el.offsetHeight;
    const next = {
      height,
      width: el.offsetWidth,
      over: close ? Math.max(0, -close.offsetTop) : 0,
      under: close ? Math.max(0, close.offsetTop + close.offsetHeight - height) : 0,
    };
    delete el.dataset.measuring;
    measured(id, next);
  }, [id, run, width, measured]);

  useEffect(() => {
    remaining.current = duration;
  }, [run, duration]);

  useEffect(() => {
    if (paused || closing || remaining.current === null) return;
    const started = Date.now();
    const timer = setTimeout(onDismiss, remaining.current);
    return () => {
      clearTimeout(timer);
      if (remaining.current !== null) remaining.current -= Date.now() - started;
    };
  }, [paused, closing, run, duration, onDismiss]);

  // The exit plays in CSS (toast.css); the item leaves the DOM when its transition ends.
  useEffect(() => {
    if (!closing) return;
    const el = ref.current;
    const ms = el ? Math.max(0, ...getComputedStyle(el).transitionDuration.split(',').map((s) => parseFloat(s) * 1000)) : 0;
    const timer = setTimeout(() => remove(id), ms);
    return () => clearTimeout(timer);
  }, [closing, remove, id]);

  const countdown = useMemo(
    () => (duration === null ? null : { duration, elapsed: 0, paused: paused || closing, run }),
    [duration, paused, closing, run],
  );

  return (
    <li
      ref={ref}
      className="bland-toaster__item"
      data-id={id}
      data-state={closing ? 'closed' : 'open'}
      data-front={index === 0 || undefined}
      data-waiting={waiting || undefined}
      style={
        {
          '--_index': index,
          '--_room': `${room}px`,
          ...(size && { '--_height': `${size.height}px`, '--_width': `${size.width}px` }),
        } as CSSProperties
      }
    >
      <CountdownContext.Provider value={countdown}>{item.render(onDismiss)}</CountdownContext.Provider>
    </li>
  );
}
