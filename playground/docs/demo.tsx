// What a component's docs page is built from: the demo's zoomable stage, its controls and code, and the props tables.
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Button } from '../../src/components/button/Button';
import { IconButton } from '../../src/components/button/IconButton';
import { CodeText } from '../../src/components/code-snippet/CodeText';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../src/components/table/Table';
import { MinusIcon, PlusIcon } from '../../src/icons';
import type { Control, Story } from '../story';
import { componentDocs, type PropDoc } from './data';
import { Prose, Section } from './parts';

export type Args = Record<string, unknown>;

const ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
const ZOOM_MIN = ZOOM_STEPS[0]!;
const ZOOM_MAX = ZOOM_STEPS.at(-1)!;
const clampZoom = (z: number) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));

/**
 * The demo's canvas. Zoom with the buttons at the bottom left, with + and - while the pointer is
 * over it, or by pinching on a trackpad; 0 resets the zoom and the position. Drag the background
 * to pan when zoomed in.
 */
export function ZoomStage({ children, focused }: { children: ReactNode; focused: boolean }) {
  const [zoom, setZoom] = useState(1);
  const view = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const hovering = useRef(false);
  // Buttons and keys move to the next step; a pinch can leave the zoom between steps.
  const step = (dir: 1 | -1) =>
    setZoom((z) =>
      dir > 0 ? (ZOOM_STEPS.find((s) => s > z + 0.001) ?? ZOOM_MAX) : ([...ZOOM_STEPS].reverse().find((s) => s < z - 0.001) ?? ZOOM_MIN),
    );
  // Reset bumps `recenter` too, so it moves the view back even when the zoom is already 100%.
  const [recenter, setRecenter] = useState(0);
  const reset = () => {
    setZoom(1);
    setRecenter((n) => n + 1);
  };

  // A pinch zooms around the pointer: it records where the pointer was and the scroll and zoom it
  // started from, and the layout effect keeps that point under the pointer.
  const zoomRef = useRef(1);
  const anchor = useRef<{ x: number; y: number; left: number; top: number; from: number } | null>(null);

  // Keep the content centered whenever the zoom changes from a button, a key or a reset.
  useLayoutEffect(() => {
    zoomRef.current = zoom;
    const el = stage.current;
    if (!el) return;
    const a = anchor.current;
    anchor.current = null;
    if (a) {
      const f = zoom / a.from;
      el.scrollLeft = (a.left + a.x) * f - a.x;
      el.scrollTop = (a.top + a.y) * f - a.y;
      return;
    }
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    // At 100% a demo taller than the stage (on a phone) starts from its top.
    el.scrollTop = zoom === 1 ? 0 : (el.scrollHeight - el.clientHeight) / 2;
  }, [zoom, recenter]);

  // While the content is larger than the stage, the stage is a Tab stop, so the arrow keys can scroll it.
  const [overflows, setOverflows] = useState(false);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => setOverflows(el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight);
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(el);
    for (const child of el.children) sizes.observe(child);
    return () => sizes.disconnect();
  }, [zoom]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!hovering.current || e.metaKey || e.ctrlKey || e.altKey) return;
      // Leave typing alone: text fields, selects and editable elements keep their keys (date and time segments are
      // contenteditable spinbuttons, not inputs); checkboxes and buttons don't need them.
      const target = e.target as HTMLElement;
      if (target.isContentEditable || target.closest('input:not([type=checkbox], [type=radio]), select, textarea, [role=spinbutton]')) return;
      if (e.key === '+' || e.key === '=') step(1);
      else if (e.key === '-' || e.key === '_') step(-1);
      else if (e.key === '0') reset();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Trackpad pinch, only over the playground: Chrome and Firefox send it as a wheel event with
  // ctrlKey, Safari as gesture events. preventDefault stops the browser zooming the whole page.
  useEffect(() => {
    const el = view.current;
    if (!el) return;
    const zoomTo = (next: number, clientX: number, clientY: number) => {
      const st = stage.current;
      if (!st) return;
      const r = st.getBoundingClientRect();
      const from = anchor.current?.from ?? zoomRef.current;
      anchor.current = { x: clientX - r.left, y: clientY - r.top, left: anchor.current?.left ?? st.scrollLeft, top: anchor.current?.top ?? st.scrollTop, from };
      zoomRef.current = clampZoom(next);
      setZoom(zoomRef.current);
    };
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return; // a plain two-finger scroll keeps scrolling
      e.preventDefault();
      zoomTo(zoomRef.current * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY);
    };
    type GestureEvent = UIEvent & { scale: number; clientX: number; clientY: number };
    let base = 1;
    const onGestureStart = (e: Event) => {
      e.preventDefault();
      base = zoomRef.current;
    };
    const onGestureChange = (e: Event) => {
      e.preventDefault();
      const g = e as GestureEvent;
      zoomTo(base * g.scale, g.clientX, g.clientY);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('gesturestart', onGestureStart);
    el.addEventListener('gesturechange', onGestureChange);
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('gesturestart', onGestureStart);
      el.removeEventListener('gesturechange', onGestureChange);
    };
  }, []);

  // Drag on the background (not on the component) to pan.
  const pan = (e: PointerEvent<HTMLDivElement>) => {
    const el = stage.current;
    const control = (e.target as HTMLElement).closest('button, a, input, select, textarea, [tabindex]');
    if (!el || e.button !== 0 || (control && control !== el && el.contains(control))) return;
    if (el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight) return;
    const start = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop };
    el.setPointerCapture(e.pointerId);
    el.dataset.panning = '';
    const move = (m: globalThis.PointerEvent) => {
      el.scrollLeft = start.left - (m.clientX - start.x);
      el.scrollTop = start.top - (m.clientY - start.y);
    };
    const up = () => {
      delete el.dataset.panning;
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };

  return (
    <div
      ref={view}
      className="docs-demo-view"
      onPointerEnter={() => (hovering.current = true)}
      onPointerLeave={() => (hovering.current = false)}
    >
      <div
        ref={stage}
        className="docs-demo-stage"
        onPointerDown={pan}
        data-testid="demo-stage"
        {...(overflows && { tabIndex: 0, role: 'group', 'aria-label': 'Preview' })}
      >
        <div className={`docs-demo-canvas${focused ? ' pg-focus' : ''}`} style={{ zoom }}>
          {children}
        </div>
      </div>
      <div className="docs-zoom" role="group" aria-label="Zoom">
        <IconButton size="sm" type="stroke" icon={<MinusIcon />} aria-label="Zoom out" title="Zoom out (-)" onClick={() => step(-1)} disabled={zoom <= ZOOM_MIN} />
        <Button size="sm" type="ghost" aria-label={`${Math.round(zoom * 100)}%, reset zoom`} title="Reset zoom and position (0)" onClick={reset} className="docs-zoom-level">
          {Math.round(zoom * 100)}%
        </Button>
        <IconButton size="sm" type="stroke" icon={<PlusIcon />} aria-label="Zoom in" title="Zoom in (+)" onClick={() => step(1)} disabled={zoom >= ZOOM_MAX} />
      </div>
    </div>
  );
}

/**
 * Props that change nothing you can see: what screen readers hear, and behavior. A name that is only sometimes
 * one of these (`label`, `readOnly`) goes in the story's `demo.nonVisual` instead.
 */
const NON_VISUAL = new Set([
  // Accessible names and semantics
  ...['alt', 'cancelLabel', 'collapseLabel', 'copiedLabel', 'copyLabel', 'expandLabel', 'filesLabel', 'languageLabel', 'meter', 'required', 'titleAs'],
  // Behavior
  ...['autoDismiss', 'autoFocus', 'dismissable', 'href', 'keyboardActivation', 'multiple', 'snap'],
]);
const isNonVisual = (name: string, demo: NonNullable<Story['demo']>) =>
  name.startsWith('aria-') || NON_VISUAL.has(name) || Boolean(demo.nonVisual?.includes(name));

/** The panel's order, as in Figma: what you type, then the switches, then the choices. */
const kinds: Control['kind'][] = ['text', 'boolean', 'select'];

/** Controls for the demo: the story's overrides first, then any prop with a type that has one. Those that change nothing you can see come last (Godwin 2026-12-27). */
export function buildControls(demo: NonNullable<Story['demo']>, props: PropDoc[]) {
  const names = [...new Set([...Object.keys(demo.args), ...props.map((p) => p.name)])];
  const out: { name: string; control: Control; nonVisual: boolean }[] = [];
  for (const name of names) {
    const override = demo.controls?.[name];
    if (override === false) continue;
    const prop = props.find((p) => p.name === name);
    const control = override ?? (prop ? autoControl(prop) : undefined);
    if (control) out.push({ name, control, nonVisual: isNonVisual(name, demo) });
  }
  return out.sort((a, b) => Number(a.nonVisual) - Number(b.nonVisual) || kinds.indexOf(a.control.kind) - kinds.indexOf(b.control.kind));
}

function autoControl(prop: PropDoc): Control | undefined {
  if (prop.options) return { kind: 'select', options: prop.options };
  if (prop.type === 'boolean') return { kind: 'boolean' };
  if (prop.type === 'string') return { kind: 'text' };
  return undefined; // ReactNode, objects and functions have no control
}

/** The current args as JSX attributes and children, leaving out props at their default. Values named like icons render as elements. */
function jsx(args: Args, props: PropDoc[]) {
  const attrs: string[] = [];
  let children = '';
  for (const [name, value] of Object.entries(args)) {
    const prop = props.find((p) => p.name === name);
    if (name === 'children') {
      children = typeof value === 'string' && /Icon$/.test(value) ? `<${value} />` : String(value ?? '');
      continue;
    }
    if (value === undefined || value === '' || value === 'none') continue;
    if (prop?.default !== undefined && String(value) === prop.default) continue;
    if (prop === undefined && value === false) continue;
    if (value === true) attrs.push(name);
    else if (value === false) attrs.push(`${name}={false}`);
    else if (typeof value === 'string' && /Icon$/.test(value)) attrs.push(`${name}={<${value} />}`);
    else if (typeof value === 'string' && value.startsWith('<')) attrs.push(`${name}={${value}}`);
    else if (typeof value === 'string') attrs.push(`${name}="${value}"`);
    else attrs.push(`${name}={${JSON.stringify(value)}}`);
  }
  return { attrs, children };
}

/** The code view's text for the demo's current props. */
export function demoCode(demo: NonNullable<Story['demo']>, args: Args, props: PropDoc[], unused: string[] = []) {
  if (demo.snippet) return demo.snippet(args);
  const shown = demo.code ? demo.code(args) : args;
  return example(demo.component, Object.fromEntries(Object.entries(shown).filter(([name]) => !unused.includes(name))), props);
}

const LINE = 72;

/**
 * A whole file to copy, as shadcn shows it: the import of every Bland name the JSX uses, and a
 * component that renders the demo with the current props. Long tags put one attribute per line.
 */
function example(component: string, args: Args, props: PropDoc[]) {
  const { attrs, children } = jsx(args, props);
  const open = [component, ...attrs].join(' ');
  const oneLine = children ? `<${open}>${children}</${component}>` : `<${open} />`;
  let body: string;
  if (oneLine.length + 9 <= LINE) body = `  return ${oneLine};`;
  else {
    const tag =
      `<${open}>`.length + 4 <= LINE
        ? [`    <${open}${children ? '>' : ' />'}`]
        : [`    <${component}`, ...attrs.map((a) => `      ${a}`), children ? '    >' : '    />'];
    body = ['  return (', ...tag, ...(children ? [`      ${children}`, `    </${component}>`] : []), '  );'].join('\n');
  }
  const names = [...new Set([component, ...[...body.matchAll(/<([A-Z]\w*)/g)].map((m) => m[1]!)])];
  return `import { ${names.join(', ')} } from 'bland-ui';\n\nexport function Example() {\n${body}\n}\n`;
}

/**
 * A prop's description with its own values in backticks, so `sm` and `primary` read as code where the text lists
 * them: a value followed by punctuation, a number, "or", "and" or the end. A value word inside a sentence ("an image
 * that fails") stays prose. Words that are plain English on their own (default, none, auto) and bare numbers are
 * left to the description to mark.
 */
function codeValues(p: PropDoc) {
  const values = (p.options ?? []).filter((o) => !['default', 'none', 'auto', 'true', 'false'].includes(o) && !/^\d+\+?$/.test(o));
  if (!values.length) return p.description;
  const escaped = values.map((v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((x, y) => y.length - x.length);
  const word = new RegExp(`(?<![\\w\`/.-])(${escaped.join('|')})(?=[:,.;)]|\\s\\(|\\s\\d|\\s(?:or|and)\\b|$)`, 'g');
  // Only outside existing code spans: split on them and mark the plain parts.
  return p.description
    .split(/(`[^`]*`)/)
    .map((part) => (part.startsWith('`') ? part : part.replace(word, '`$1`')))
    .join('');
}

/** A long type may break after its punctuation, so a name inside it stays whole. */
function breakable(type: string) {
  return type.split(/(?<=[<(|,])/).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ));
}

export function PropsTable({ name }: { name: string }) {
  const doc = componentDocs[name];
  const id = `props-${name}`;
  if (!doc) {
    return (
      <Section id={id} title={`${name} props`}>
        <p className="docs-note">Props are generated when the docs start. Run npm run docs.</p>
      </Section>
    );
  }
  return (
    <Section
      id={id}
      title={`${name} props`}
      note={
        <>
          Native {name === 'ScrollArea' ? 'div' : 'element'} attributes also pass through. Source: <CodeText size="lg">{doc.file}</CodeText>
        </>
      }
    >
      <Table size="md" className="docs-data docs-props" aria-label={`${name} props`}>
        <TableHead>
          <TableRow>
            <TableHeaderCell>Prop</TableHeaderCell>
            <TableHeaderCell>Type</TableHeaderCell>
            <TableHeaderCell>Default</TableHeaderCell>
            <TableHeaderCell>Description</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {doc.props.map((p) => (
            <TableRow key={p.name}>
              <TableCell>
                <span className="docs-prop-name">
                  <CodeText size="md">{p.name}</CodeText>
                  {p.required && <span className="docs-required">Required</span>}
                </span>
              </TableCell>
              <TableCell>
                <span className="docs-type">
                  {p.options ? p.options.map((o) => <CodeText key={o} size="md">{`"${o}"`}</CodeText>) : <CodeText size="md">{breakable(p.type)}</CodeText>}
                </span>
              </TableCell>
              <TableCell>
                {p.default !== undefined ? (
                  <span className="docs-type">
                    <CodeText size="md">{p.default}</CodeText>
                  </span>
                ) : (
                  <span className="docs-muted">–</span>
                )}
              </TableCell>
              <TableCell>
                <Prose>{codeValues(p)}</Prose>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Section>
  );
}
