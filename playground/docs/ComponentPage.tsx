// A component's docs page (Figma 7739:189444, 2026-12-15): props in a panel floating over the live preview, the demo's
// code, one small Variants box with pickers, Usage with when to use and when not to, and the props tables.
import { Fragment, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { IconButton } from '../../src/components/button/IconButton';
import { CodeSnippet } from '../../src/components/code-snippet/CodeSnippet';
import { CodeText } from '../../src/components/code-snippet/CodeText';
import { Icon } from '../../src/components/icon/Icon';
import { InlinePicker } from '../../src/components/inline-picker/InlinePicker';
import { Menu } from '../../src/components/menu/Menu';
import { DropdownCaret } from '../../src/components/overlay/DropdownCaret';
import { ScrollArea } from '../../src/components/scroll-area/ScrollArea';
import { TextInput } from '../../src/components/text-input/TextInput';
import { Toggle } from '../../src/components/toggle/Toggle';
import type { Story } from '../story';
import { buildControls, demoCode, PropsTable, ZoomStage, type Args } from './demo';
import { componentDocs, type PropDoc } from './data';
import { highlight } from './highlight';
import { ArrowsClockwiseIcon, ArrowUUpLeftIcon } from './icons';
import { resolveNeeds } from './needs';
import { storyDescription } from './pages';
import { PageHeader, Prose, Section } from './parts';
import { bySize } from './sizeOrder';
import './component-page.css';

/** A value as the panel shows it. Names and values keep their case from the code (Godwin 2026-12-15); one left unset is the default. */
const shown = (value: unknown) => (value === undefined ? 'default' : String(value));

/** A prop name that may wrap where a new word starts (keyboard|Activation), not in the middle of one. */
const wrapping = (name: string) => name.split(/(?=[A-Z])/).flatMap((word, i) => (i === 0 ? [word] : [<wbr key={i} />, word]));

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

const NO_PROPS: PropDoc[] = [];

function Playground({ demo }: { demo: NonNullable<Story['demo']> }) {
  const [picked, setPicked] = useState<Args>(demo.args);
  const [focused, setFocused] = useState(false);
  // One list of options open at a time, so the panel stays short.
  const [openRow, setOpenRow] = useState<string | null>(null);
  const props = componentDocs[demo.component]?.props ?? NO_PROPS;
  const controls = buildControls(demo, props);
  // The panel, the demo and its code all read these args: a control that has no effect right now counts as never set.
  const { args, waiting, unused } = useMemo(() => resolveNeeds(demo, buildControls(demo, props), picked), [demo, props, picked]);
  const set = (name: string, value: unknown) => setPicked((a) => ({ ...a, [name]: value }));

  // Focused is offered only when the demo renders something that takes keyboard focus.
  const rendered = useRef<HTMLDivElement>(null);
  const [focusable, setFocusable] = useState(false);
  useLayoutEffect(() => {
    const has = Boolean(rendered.current?.querySelector('.bland-focus-ring'));
    setFocusable(has);
    if (!has) setFocused(false);
  }, [args]);

  // An opened list that runs past the panel's edge scrolls into view once it has opened.
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opened = openRow && list.current?.querySelector(`#${CSS.escape(`ctl-${openRow}`)}`);
    if (!opened) return;
    let live = true;
    const running = opened.getAnimations({ subtree: true }).filter((a) => a instanceof CSSTransition && a.transitionProperty === 'grid-template-rows');
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    Promise.allSettled(running.map((a) => a.finished)).then(() => live && opened.scrollIntoView({ block: 'nearest', behavior }));
    return () => {
      live = false;
    };
  }, [openRow]);

  const control = ({ name, control }: (typeof controls)[number]) => {
    const value = args[name];
    const disabled = name in waiting;
    const describedBy = disabled ? `ctl-${name}-note` : undefined;
    if (control.kind === 'text') {
      return (
        <TextInput
          id={`ctl-${name}`}
          size="sm"
          label={name}
          value={String(value ?? '')}
          disabled={disabled}
          aria-describedby={describedBy}
          onChange={(e) => set(name, e.target.value)}
        />
      );
    }
    if (control.kind === 'boolean') {
      return <ToggleRow name={name} checked={Boolean(value)} disabled={disabled} describedBy={describedBy} onChange={(v) => set(name, v)} />;
    }
    if (control.options.length === 2) {
      return <SwapRow name={name} options={control.options} value={value} disabled={disabled} describedBy={describedBy} onChange={(v) => set(name, v)} />;
    }
    return (
      <InlinePicker
        id={`ctl-${name}`}
        label={wrapping(name)}
        options={control.options.map(String)}
        value={value === undefined ? null : String(value)}
        valueLabel={value === undefined ? shown(value) : undefined}
        disabled={disabled}
        open={openRow === name && !disabled}
        onOpenChange={(open) => setOpenRow((now) => (open ? name : now === name ? null : now))}
        onValueChange={(v) => set(name, control.options.find((o) => String(o) === v))}
      />
    );
  };
  const row = (c: (typeof controls)[number]) => (
    <Fragment key={c.name}>
      {control(c)}
      {waiting[c.name] && (
        <p id={`ctl-${c.name}-note`} className="docs-control-note">
          {waiting[c.name]!.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}
        </p>
      )}
    </Fragment>
  );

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
              setPicked(demo.args);
              setFocused(false);
              setOpenRow(null);
            }}
          />
          <form className="docs-panel" onSubmit={(e) => e.preventDefault()} aria-label="Props">
            <ScrollArea className="docs-panel-scroll" scrollbar={false}>
              <div ref={list} className="docs-panel-list">
                {controls.filter((c) => !c.nonVisual).map(row)}
                {focusable && (
                  <>
                    <ToggleRow name="focused" checked={focused} onChange={setFocused} />
                    <p className="docs-control-note">Focused previews the keyboard focus ring. It isn’t a prop: the ring shows on its own when people tab to the component.</p>
                  </>
                )}
                {controls.filter((c) => c.nonVisual).map(row)}
              </div>
            </ScrollArea>
          </form>
        </div>
      </div>
      <CodeSnippet className="docs-example-code" code={{ tsx: demoCode(demo, args, props, unused) }} languages={[{ id: 'tsx', label: 'React' }]} highlight={highlight} />
    </section>
  );
}

/** An on/off prop: the whole row switches it. */
function ToggleRow({ name, checked, disabled = false, describedBy, onChange }: { name: string; checked: boolean; disabled?: boolean; describedBy?: string; onChange: (checked: boolean) => void }) {
  return (
    <div className="docs-row docs-row-toggle bland-smooth" data-disabled={disabled || undefined}>
      <label htmlFor={`ctl-${name}`}>{wrapping(name)}</label>
      <Toggle id={`ctl-${name}`} size="sm" checked={checked} disabled={disabled} aria-describedby={describedBy} onCheckedChange={onChange} />
    </div>
  );
}

/**
 * A prop with exactly two options: a press swaps to the other one, with nothing to open, and the icon makes a full turn
 * (Godwin 2026-12-15). The turns add up, so a quick second press carries on from where the icon is. From the keyboard
 * (a click with no detail) it stays still, as every keyboard action here does.
 */
function SwapRow({
  name,
  options,
  value,
  disabled,
  describedBy,
  onChange,
}: {
  name: string;
  options: (string | boolean)[];
  value: unknown;
  disabled: boolean;
  describedBy?: string;
  onChange: (value: string | boolean) => void;
}) {
  const [turns, setTurns] = useState(0);
  const swap = (e: MouseEvent) => {
    if (e.detail > 0) setTurns((n) => n + 1);
    onChange(options.find((o) => o !== value)!);
  };
  return (
    <div className="docs-row bland-smooth" data-disabled={disabled || undefined}>
      <button type="button" id={`ctl-${name}`} className="docs-row-head bland-focus-ring" data-swap="" disabled={disabled} aria-describedby={describedBy} onClick={swap}>
        <span className="docs-row-name">{wrapping(name)}</span>
        <span className="docs-row-current">
          <span className="docs-row-value">{shown(value)}</span>
          <Icon size="sm" className="docs-row-swap" style={{ rotate: `${turns * 360}deg` }}>
            <ArrowsClockwiseIcon />
          </Icon>
        </span>
      </button>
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
