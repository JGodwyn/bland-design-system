// A component's docs page (Figma 7739:189444, 2026-12-15): props in a panel floating over the live preview, the demo's
// code, one small Variants box with pickers, Usage with when to use and when not to, and the props tables.
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { IconButton } from '../../src/components/button/IconButton';
import { CodeSnippet } from '../../src/components/code-snippet/CodeSnippet';
import { CodeText } from '../../src/components/code-snippet/CodeText';
import { Icon } from '../../src/components/icon/Icon';
import { Menu } from '../../src/components/menu/Menu';
import { DropdownCaret } from '../../src/components/overlay/DropdownCaret';
import { ScrollArea } from '../../src/components/scroll-area/ScrollArea';
import { TextInput } from '../../src/components/text-input/TextInput';
import { Toggle } from '../../src/components/toggle/Toggle';
import type { Control, Story } from '../story';
import { buildControls, demoCode, PropsTable, ZoomStage, type Args } from './demo';
import { componentDocs } from './data';
import { highlight } from './highlight';
import { ArrowBendDownRightIcon, ArrowsClockwiseIcon, ArrowUUpLeftIcon } from './icons';
import { storyDescription } from './pages';
import { PageHeader, Prose, Section } from './parts';
import { bySize } from './sizeOrder';
import './component-page.css';

/** A value as the panel shows it. Names and values keep their case from the code (Godwin 2026-12-15); one left unset is the default. */
const shown = (value: unknown) => (value === undefined ? 'default' : String(value));

export function ComponentPage({ id, story }: { id: string; story: Story }) {
  const names = story.components ?? (story.demo ? [story.demo.component] : []);
  return (
    <>
      <PageHeader title={story.title} href={`#/components/${id}`}>
        <p>
          <Prose>{storyDescription(id)}</Prose>
        </p>
        {names.length > 0 && (
          <CodeText size="lg" copyable className="docs-import">{`import { ${names.join(', ')} } from 'bland-ui';`}</CodeText>
        )}
      </PageHeader>
      {story.demo && <Playground key={id} demo={story.demo} />}
      {story.variants && <Variants key={`${id}-variants`} variants={story.variants} />}
      <Usage story={story} />
      {names.map((name) => (
        <PropsTable key={name} name={name} />
      ))}
    </>
  );
}

/** The panel's order, as in Figma: what you type, then the switches, then the choices. */
const kinds: Control['kind'][] = ['text', 'boolean', 'select'];

function Playground({ demo }: { demo: NonNullable<Story['demo']> }) {
  const [args, setArgs] = useState<Args>(demo.args);
  const [focused, setFocused] = useState(false);
  // One list of options open at a time, so the panel stays short.
  const [openRow, setOpenRow] = useState<string | null>(null);
  const props = componentDocs[demo.component]?.props ?? [];
  const controls = buildControls(demo, props).sort((a, b) => kinds.indexOf(a.control.kind) - kinds.indexOf(b.control.kind));
  const set = (name: string, value: unknown) => setArgs((a) => ({ ...a, [name]: value }));

  // Focused is offered only when the demo renders something that takes keyboard focus.
  const rendered = useRef<HTMLDivElement>(null);
  const [focusable, setFocusable] = useState(false);
  useLayoutEffect(() => {
    const has = Boolean(rendered.current?.querySelector('.bland-focus-ring'));
    setFocusable(has);
    if (!has) setFocused(false);
  }, [args]);

  return (
    <section className="docs-section" id="playground" data-toc="Playground" aria-label="Playground">
      <div className="docs-tray docs-play" style={demo.height ? ({ '--_story-view': `${demo.height}px` } as CSSProperties) : undefined}>
        <div className="docs-tray-box docs-play-box">
          <ZoomStage focused={focused}>
            <div ref={rendered} className="docs-demo-render">
              {demo.render(args)}
            </div>
          </ZoomStage>
          <IconButton
            className="docs-play-reset"
            size="sm"
            type="stroke"
            icon={<ArrowUUpLeftIcon />}
            aria-label="Reset props"
            title="Reset props"
            onClick={() => {
              setArgs(demo.args);
              setFocused(false);
              setOpenRow(null);
            }}
          />
          <form className="docs-panel" onSubmit={(e) => e.preventDefault()} aria-label="Props">
            <ScrollArea className="docs-panel-scroll" scrollbar={false}>
              <div className="docs-panel-list">
                {controls.map(({ name, control }) => {
                  const value = args[name];
                  if (control.kind === 'text') {
                    return <TextInput key={name} id={`ctl-${name}`} size="sm" label={name} value={String(value ?? '')} onChange={(e) => set(name, e.target.value)} />;
                  }
                  if (control.kind === 'boolean') {
                    return <ToggleRow key={name} name={name} checked={Boolean(value)} onChange={(v) => set(name, v)} />;
                  }
                  if (control.options.length === 2) {
                    return <SwapRow key={name} name={name} options={control.options} value={value} onChange={(v) => set(name, v)} />;
                  }
                  return (
                    <ChoiceRow
                      key={name}
                      name={name}
                      options={control.options}
                      value={value}
                      open={openRow === name}
                      onOpenChange={(open) => setOpenRow(open ? name : null)}
                      onChange={(v) => set(name, v)}
                    />
                  );
                })}
                {focusable && (
                  <>
                    <ToggleRow name="focused" checked={focused} onChange={setFocused} />
                    <p className="docs-control-note">Focused previews the keyboard focus ring. It isn’t a prop: the ring shows on its own when people tab to the component.</p>
                  </>
                )}
              </div>
            </ScrollArea>
          </form>
        </div>
      </div>
      <CodeSnippet className="docs-example-code" code={{ tsx: demoCode(demo, args, props) }} languages={[{ id: 'tsx', label: 'React' }]} highlight={highlight} />
    </section>
  );
}

/** An on/off prop: the whole row switches it. */
function ToggleRow({ name, checked, onChange }: { name: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <div className="docs-row docs-row-toggle bland-smooth">
      <label htmlFor={`ctl-${name}`}>{name}</label>
      <Toggle id={`ctl-${name}`} size="sm" checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

/**
 * A prop with exactly two options: a press swaps to the other one, with nothing to open, and the icon makes a full turn
 * (Godwin 2026-12-15). The turns add up, so a quick second press carries on from where the icon is. From the keyboard
 * (a click with no detail) it stays still, as every keyboard action here does.
 */
function SwapRow({ name, options, value, onChange }: { name: string; options: (string | boolean)[]; value: unknown; onChange: (value: string | boolean) => void }) {
  const [turns, setTurns] = useState(0);
  const swap = (e: MouseEvent) => {
    if (e.detail > 0) setTurns((n) => n + 1);
    onChange(options.find((o) => o !== value)!);
  };
  return (
    <div className="docs-row bland-smooth">
      <button type="button" id={`ctl-${name}`} className="docs-row-head bland-focus-ring" data-swap="" onClick={swap}>
        <span className="docs-row-name">{name}</span>
        <span className="docs-row-value">{shown(value)}</span>
        <Icon size="sm" className="docs-row-swap" style={{ rotate: `${turns * 360}deg` }}>
          <ArrowsClockwiseIcon />
        </Icon>
      </button>
    </div>
  );
}

/** A prop with three or more options: the row shows the current one and opens to list the others under it. Escape closes it. */
function ChoiceRow({
  name,
  options,
  value,
  open,
  onOpenChange,
  onChange,
}: {
  name: string;
  options: (string | boolean)[];
  value: unknown;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (value: string | boolean) => void;
}) {
  const id = useId();
  const head = useRef<HTMLButtonElement>(null);
  // The listed options are fixed while the row is open and while it folds, so a pick doesn't swap them mid-motion.
  const [listed, setListed] = useState(value);
  const [instant, setInstant] = useState(false);

  const change = (next: boolean, keyboard: boolean) => {
    setInstant(keyboard);
    if (next) setListed(value);
    onOpenChange(next);
  };

  // An opened list that runs past the panel's edge scrolls into view.
  useEffect(() => {
    if (!open) return;
    const row = head.current?.parentElement;
    const show = () => row?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const fold = row?.querySelector('.docs-row-fold');
    const running = fold?.getAnimations() ?? [];
    let live = true;
    Promise.allSettled(running.map((a) => a.finished)).then(() => live && show());
    return () => {
      live = false;
    };
  }, [open]);

  return (
    <div
      className="docs-row docs-row-choice bland-smooth"
      data-open={open || undefined}
      data-instant={instant || undefined}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return;
        e.stopPropagation();
        change(false, true);
        head.current?.focus();
      }}
    >
      <button
        ref={head}
        type="button"
        id={`ctl-${name}`}
        className="docs-row-head bland-focus-ring"
        aria-expanded={open}
        aria-controls={id}
        onClick={(e) => change(!open, e.detail === 0)}
      >
        <span className="docs-row-name">{name}</span>
        <span className="docs-row-value">{shown(value)}</span>
        <DropdownCaret open={open} size="sm" />
      </button>
      <div className="docs-row-fold" inert={!open}>
        <ul id={id} aria-label={`${name} options`}>
          {options
            .filter((o) => o !== listed)
            .map((o) => (
              <li key={String(o)}>
                <button
                  type="button"
                  className="docs-row-option bland-focus-ring"
                  onClick={(e) => {
                    onChange(o);
                    change(false, e.detail === 0);
                    head.current?.focus({ preventScroll: true });
                  }}
                >
                  <Icon size="md">
                    <ArrowBendDownRightIcon />
                  </Icon>
                  {String(o)}
                </button>
              </li>
            ))}
        </ul>
      </div>
    </div>
  );
}

/** One box with at most two previews; the pickers over it change a prop on both. Everything else is in the playground. */
function Variants({ variants }: { variants: NonNullable<Story['variants']> }) {
  const [picked, setPicked] = useState<Args>(() => Object.fromEntries(Object.entries(variants.props).map(([name, options]) => [name, options[0]])));
  return (
    <Section id="variants" title="Variants">
      <div className="docs-tray">
        {Object.keys(variants.props).length > 0 && (
          <div className="docs-picks">
            {Object.entries(variants.props).map(([name, options]) => (
              <span key={name} className="docs-pick">
                <span id={`pick-${name}`}>{name}</span>
                <Pick name={name} options={options} value={picked[name] as string | boolean} onChange={(v) => setPicked((p) => ({ ...p, [name]: v }))} />
              </span>
            ))}
          </div>
        )}
        <div className="docs-tray-box docs-variants-box" style={variants.height ? { minHeight: variants.height } : undefined}>
          {variants.render(picked)}
        </div>
      </div>
    </Section>
  );
}

function Pick({ name, options, value, onChange }: { name: string; options: (string | boolean)[]; value: string | boolean; onChange: (value: string | boolean) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Menu
      className="docs-pick-menu"
      items={bySize(options).map((o) => ({ id: String(o), label: String(o) }))}
      selectionMode="single"
      selectedKeys={[String(value)]}
      onSelectionChange={([key]) => {
        const next = options.find((o) => String(o) === key);
        if (next !== undefined) onChange(next);
      }}
      open={open}
      onOpenChange={setOpen}
    >
      <button type="button" id={`pick-${name}-value`} className="docs-pick-button bland-focus-ring bland-smooth" aria-labelledby={`pick-${name} pick-${name}-value`}>
        {String(value)}
        <DropdownCaret open={open} size="sm" />
      </button>
    </Menu>
  );
}

function Rules({ rules }: { rules: string[] }) {
  return (
    <ul className="docs-rules">
      {rules.map((rule) => (
        <li key={rule}>
          <Prose>{rule}</Prose>
        </li>
      ))}
    </ul>
  );
}

function Usage({ story: { usage, whenToUse, whenNotToUse } }: { story: Story }) {
  if (!usage && !whenToUse && !whenNotToUse) return null;
  return (
    <Section id="usage" title="Usage">
      {usage && <Rules rules={usage} />}
      {(whenToUse || whenNotToUse) && (
        <div className="docs-when">
          {whenToUse && (
            <div className="docs-when-card bland-smooth">
              <h3>When to use</h3>
              <Rules rules={whenToUse} />
            </div>
          )}
          {whenNotToUse && (
            <div className="docs-when-card bland-smooth">
              <h3>When not to use</h3>
              <Rules rules={whenNotToUse} />
            </div>
          )}
        </div>
      )}
    </Section>
  );
}
