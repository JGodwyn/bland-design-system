import { useState } from 'react';
import type { Story } from '../../../playground/story';
import { Checkbox, type CheckboxChecked, type CheckboxSize } from './Checkbox';
import { CheckboxGroup } from './CheckboxGroup';

const sizes: CheckboxSize[] = ['sm', 'md'];
const states: CheckboxChecked[] = [false, true, 'mixed'];
const toppings = ['Cheese', 'Olives', 'Basil'];

/** A parent checkbox that is mixed while some children are checked, so tests/checkbox.spec.ts can check it. */
function SelectAll() {
  const [picked, setPicked] = useState<string[]>(['Cheese']);
  const all = picked.length === toppings.length ? true : picked.length ? 'mixed' : false;
  return (
    <div className="pg-stack">
      <Checkbox checked={all} onCheckedChange={() => setPicked(all === true ? [] : toppings)} data-testid="all">
        All toppings
      </Checkbox>
      <CheckboxGroup aria-label="Toppings" style={{ paddingInlineStart: 24 }}>
        {toppings.map((t) => (
          <Checkbox
            key={t}
            checked={picked.includes(t)}
            onCheckedChange={(on) => setPicked((p) => (on ? [...p, t] : p.filter((x) => x !== t)))}
            data-testid={`topping-${t}`}
          >
            {t}
          </Checkbox>
        ))}
      </CheckboxGroup>
    </div>
  );
}

/** A list that isn't flush shows its white rows only on another color, so the previews put it on a gray panel. */
const onGray = (type: string, flush: boolean) =>
  type === 'list' && !flush
    ? { boxSizing: 'border-box' as const, width: 352, padding: 16, borderRadius: 16, background: 'var(--surface-sunken)' }
    : {};

export default {
  title: 'Checkbox',
  description:
    'Lets people pick any number of options from a set, or turn a single option on or off in a form.',
  usage: [
    'Use CheckboxGroup for a list of options, and give it a `label`. Without a visible one, use `aria-label` or `aria-labelledby`.',
    'For an error, set `status="danger"` on the group and say how to fix it in `helperText`.',
    'Use `type="card"` or `type="list"` when options need a `description` or more room.',
    'On a gray page or panel, use `type="list"`; add `flush` when the rows should line up with the content around them.',
    'Set `checked="mixed"` on a parent whose children are only partly checked.',
    'Write labels that say what checking the box means.',
  ],
  whenToUse: [
    'People can pick any number of options from a set, including none.',
    'One option in a form is either on or off, such as accepting terms.',
  ],
  whenNotToUse: [
    'When only one option can be picked, use Radio.',
    'For a setting that takes effect at once, use Toggle.',
    'For a long list of options, use Dropdown with `type="multi-select"`.',
  ],
  variants: {
    props: { type: ['plain', 'card', 'list'], flush: [false, true], size: ['sm', 'md'], disabled: [false, true] },
    render: ({ type, flush, size, disabled }) => (
      <div className="pg-stack" style={{ width: 320, maxWidth: '100%', ...onGray(type, flush) }}>
        <CheckboxGroup type={type} flush={flush} size={size} disabled={disabled} label="Status">
          <Checkbox defaultChecked description="You’re talking, but nothing’s agreed yet">
            Prospect
          </Checkbox>
          <Checkbox description="You’re working together now">
            Active
          </Checkbox>
          <Checkbox description="The work is done, for now">
            Past
          </Checkbox>
        </CheckboxGroup>
        <Checkbox size={size} disabled={disabled} defaultChecked="mixed">
          All statuses
        </Checkbox>
      </div>
    ),
  },
  components: ['Checkbox', 'CheckboxGroup'],
  demo: {
    component: 'CheckboxGroup',
    args: {
      label: 'Status',
      helperText: 'You can change this later',
      type: 'card',
      status: 'default',
      size: 'sm',
      orientation: 'vertical',
      flush: false,
      highlight: true,
      disabled: false,
    },
    controls: {
      label: { kind: 'text' },
      helperText: { kind: 'text' },
      disabled: { kind: 'boolean' },
    },
    needs: {
      flush: { prop: 'type', value: 'list' },
      orientation: { prop: 'type', value: 'plain' },
      highlight: [{ prop: 'type', value: ['card', 'list'] }, { prop: 'disabled', value: false }],
      status: { prop: 'disabled', value: false },
    },
    render: (args) => (
      <div style={{ width: 320, maxWidth: '100cqi', ...onGray(args.type, args.flush) }}>
        <CheckboxGroup {...(args as { label: string })}>
          <Checkbox defaultChecked description="You’re talking, but nothing’s agreed yet">
            Prospect
          </Checkbox>
          <Checkbox description="You’re working together now">
            Active
          </Checkbox>
          <Checkbox description="The work is done, for now">
            Past
          </Checkbox>
        </CheckboxGroup>
      </div>
    ),
    // The defaults are left out, and the props that do nothing on the picked type.
    code: ({ type, status, flush, highlight, disabled, orientation, ...args }) => ({
      ...args,
      type: type === 'plain' ? undefined : type,
      flush: (type === 'list' && flush) || undefined,
      highlight: type === 'plain' || highlight === !(type === 'list' && flush) ? undefined : highlight,
      status: status === 'default' ? undefined : status,
      orientation: type === 'plain' ? orientation : undefined,
      disabled: disabled || undefined,
      children: [
        `<Checkbox defaultChecked${type === 'plain' ? '' : ' description="You’re talking, but nothing’s agreed yet"'}>Prospect</Checkbox>`,
        `<Checkbox${type === 'plain' ? '' : ' description="You’re working together now"'}>Active</Checkbox>`,
        `<Checkbox${type === 'plain' ? '' : ' description="The work is done, for now"'}>Past</Checkbox>`,
      ].join('\n      '),
    }),
  },
  render: () => (
    <>
      {sizes.map((size) => (
        <div key={size} className="pg-stack">
          <span className="pg-label"><code>size="{size}"</code>: unchecked, checked, <code>mixed</code>; then <code>disabled</code>; then without a label</span>
          <div className="pg-row">
            {states.map((c) => (
              <Checkbox key={String(c)} size={size} checked={c} readOnly>
                {String(c)}
              </Checkbox>
            ))}
            {states.map((c) => (
              <Checkbox key={String(c)} size={size} checked={c} readOnly disabled>
                Disabled
              </Checkbox>
            ))}
            {states.map((c) => (
              <Checkbox key={String(c)} size={size} checked={c} readOnly aria-label={`No label ${String(c)}`} />
            ))}
          </div>
        </div>
      ))}

      <div className="pg-stack">
        <span className="pg-label">Keyboard focus: the ring shows when people tab to it (turned on here to show it)</span>
        <div className="pg-row pg-focus">
          <Checkbox>Focused</Checkbox>
          <Checkbox size="md" defaultChecked>
            Focused
          </Checkbox>
          <Checkbox defaultChecked="mixed" aria-label="Focused mixed" />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">CheckboxGroup: <code>vertical</code> and <code>horizontal</code>, <code>sm</code> and <code>md</code></span>
        <div className="pg-row" style={{ alignItems: 'flex-start' }}>
          {sizes.map((size) => (
            <CheckboxGroup key={size} size={size} aria-label={`Vertical ${size}`}>
              {['One', 'Two', 'Three'].map((l, i) => (
                <Checkbox key={l} defaultChecked={i === 0}>
                  {l}
                </Checkbox>
              ))}
            </CheckboxGroup>
          ))}
        </div>
        {sizes.map((size) => (
          <CheckboxGroup key={size} size={size} orientation="horizontal" aria-label={`Horizontal ${size}`}>
            {['One', 'Two', 'Three', 'Four'].map((l, i) => (
              <Checkbox key={l} defaultChecked={i === 1}>
                {l}
              </Checkbox>
            ))}
          </CheckboxGroup>
        ))}
        <CheckboxGroup disabled aria-label="Disabled group">
          <Checkbox defaultChecked>A disabled group disables every checkbox</Checkbox>
          <Checkbox>Second</Checkbox>
        </CheckboxGroup>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Try it: a parent that is <code>mixed</code> while its children are partly checked</span>
        <div className="pg-row" style={{ alignItems: 'flex-start' }}>
          <Checkbox data-testid="uncontrolled">Uncontrolled</Checkbox>
          <Checkbox defaultChecked="mixed" data-testid="default-mixed">
            Starts mixed
          </Checkbox>
          <Checkbox disabled data-testid="disabled">
            Disabled
          </Checkbox>
          <SelectAll />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">A long label wraps beside the box</span>
        <div style={{ maxWidth: 240 }}>
          <Checkbox size="md">Send me the weekly digest with every new design system update</Checkbox>
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">CheckboxGroup with a <code>label</code> and <code>helperText</code>, then <code>status="danger"</code></span>
        <div className="pg-row" style={{ alignItems: 'flex-start' }}>
          <CheckboxGroup label="Status" helperText="You can change this later">
            <Checkbox defaultChecked>
              Prospect
            </Checkbox>
            <Checkbox defaultChecked>
              Active
            </Checkbox>
            <Checkbox>
              Past
            </Checkbox>
          </CheckboxGroup>
          <CheckboxGroup label="Status with an error" helperText="Pick a status to continue" status="danger">
            <Checkbox>Prospect</Checkbox>
            <Checkbox>Active</Checkbox>
          </CheckboxGroup>
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>type="card"</code>: a divided row for each option, <code>sm</code> and <code>md</code>, <code>highlight={'{false}'}</code>, titles only, an error, disabled</span>
        <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fill, minmax(min(320px, 100%), 1fr))', alignItems: 'start', width: '100%' }}>
          <CheckboxGroup type="card" label="Card sm">
            <Checkbox defaultChecked description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Checkbox>
            <Checkbox defaultChecked description="You’re working together now">
              Active
            </Checkbox>
            <Checkbox description="The work is done, for now" disabled>
              Past
            </Checkbox>
          </CheckboxGroup>
          <CheckboxGroup type="card" size="md" label="Card md">
            <Checkbox defaultChecked description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Checkbox>
            <Checkbox defaultChecked description="You’re working together now">
              Active
            </Checkbox>
            <Checkbox description="The work is done, for now">
              Past
            </Checkbox>
          </CheckboxGroup>
          <CheckboxGroup type="card" highlight={false} label="No highlight">
            <Checkbox defaultChecked description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Checkbox>
            <Checkbox defaultChecked description="You’re working together now">
              Active
            </Checkbox>
            <Checkbox description="The work is done, for now">
              Past
            </Checkbox>
          </CheckboxGroup>
          <CheckboxGroup type="card" label="Titles only" helperText="You can change this later">
            <Checkbox defaultChecked>
              Prospect
            </Checkbox>
            <Checkbox defaultChecked>
              Active
            </Checkbox>
            <Checkbox>
              Past
            </Checkbox>
          </CheckboxGroup>
          <CheckboxGroup type="card" label="Card with an error" status="danger" helperText="Pick a status to continue">
            <Checkbox description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Checkbox>
            <Checkbox description="You’re working together now">
              Active
            </Checkbox>
            <Checkbox description="The work is done, for now">
              Past
            </Checkbox>
          </CheckboxGroup>
          <CheckboxGroup type="card" disabled label="Disabled card" helperText="Ask an admin to change this">
            <Checkbox defaultChecked description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Checkbox>
            <Checkbox defaultChecked description="You’re working together now">
              Active
            </Checkbox>
            <Checkbox description="The work is done, for now">
              Past
            </Checkbox>
          </CheckboxGroup>
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>type="list"</code>: no container, a white block for each option, <code>sm</code>, <code>md</code> and an error</span>
        <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fill, minmax(min(320px, 100%), 1fr))', alignItems: 'start', width: '100%', padding: 16, background: 'var(--surface-sunken)' }}>
          <CheckboxGroup type="list" label="List sm" helperText="You can change this later">
            <Checkbox defaultChecked description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Checkbox>
            <Checkbox defaultChecked description="You’re working together now">
              Active
            </Checkbox>
            <Checkbox disabled description="The work is done, for now">
              Past
            </Checkbox>
          </CheckboxGroup>
          <CheckboxGroup type="list" size="md" label="List md">
            <Checkbox defaultChecked description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Checkbox>
            <Checkbox defaultChecked description="You’re working together now">
              Active
            </Checkbox>
            <Checkbox description="The work is done, for now">
              Past
            </Checkbox>
          </CheckboxGroup>
          <CheckboxGroup type="list" label="List with an error" status="danger" helperText="Pick a status to continue">
            <Checkbox description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Checkbox>
            <Checkbox description="You’re working together now">
              Active
            </Checkbox>
            <Checkbox description="The work is done, for now">
              Past
            </Checkbox>
          </CheckboxGroup>
        </div>
        <span className="pg-label"><code>flush</code>: no background, lines between the rows; then <code>highlight</code>, and an error</span>
        <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fill, minmax(min(320px, 100%), 1fr))', alignItems: 'start', width: '100%' }}>
          <CheckboxGroup type="list" flush label="Flush list">
            <Checkbox defaultChecked description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Checkbox>
            <Checkbox defaultChecked description="You’re working together now">
              Active
            </Checkbox>
            <Checkbox disabled description="The work is done, for now">
              Past
            </Checkbox>
          </CheckboxGroup>
          <CheckboxGroup type="list" flush highlight label="Flush highlight">
            <Checkbox defaultChecked description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Checkbox>
            <Checkbox defaultChecked description="You’re working together now">
              Active
            </Checkbox>
            <Checkbox description="The work is done, for now">
              Past
            </Checkbox>
          </CheckboxGroup>
          <CheckboxGroup type="list" flush label="Flush with an error" status="danger" helperText="Pick a status to continue">
            <Checkbox description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Checkbox>
            <Checkbox description="You’re working together now">
              Active
            </Checkbox>
            <Checkbox description="The work is done, for now">
              Past
            </Checkbox>
          </CheckboxGroup>
        </div>
      </div>
    </>
  ),
} satisfies Story;
