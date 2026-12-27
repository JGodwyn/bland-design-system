import { useState } from 'react';
import type { Story } from '../../../playground/story';
import { Radio, type RadioSize } from './Radio';
import { RadioGroup } from './RadioGroup';

const sizes: RadioSize[] = ['sm', 'md'];

/** A controlled group that reports its value, so tests/radio-button.spec.ts can check it. */
function Controlled() {
  const [plan, setPlan] = useState('free');
  return (
    <div className="pg-stack">
      <RadioGroup aria-label="Plan" value={plan} onValueChange={setPlan} data-testid="controlled">
        <Radio value="free">Free</Radio>
        <Radio value="pro">Pro</Radio>
        <Radio value="team">Team</Radio>
      </RadioGroup>
      <output className="pg-label" data-testid="controlled-value">
        {plan}
      </output>
    </div>
  );
}

/** A list that isn't flush shows its white rows only on another color, so the previews put it on a gray panel. */
const onGray = (type: string, flush: boolean) =>
  type === 'list' && !flush
    ? { boxSizing: 'border-box' as const, width: 352, padding: 16, borderRadius: 16, background: 'var(--surface-sunken)' }
    : {};

export default {
  title: 'Radio Button',
  description:
    'Lets people pick exactly one option from a set they can see all at once.',
  usage: [
    'Put radios in a RadioGroup, and give it a `label`. Without a visible one, use `aria-label` or `aria-labelledby`.',
    'For an error, set `status="danger"` on the group and say how to fix it in `helperText`.',
    'Use `type="card"` or `type="list"` when options need a `description` or more room.',
    'On a gray page or panel, use `type="list"`; add `flush` when the rows should line up with the content around them.',
    'Pick a default with `defaultValue` when one option suits most people.',
  ],
  whenToUse: [
    'People pick exactly one option out of two to about seven.',
    'Seeing every option side by side helps them choose.',
  ],
  whenNotToUse: [
    'When people can pick several, use Checkbox.',
    'For more than about seven options, use Dropdown.',
    'For switching a view at once, use SegmentedBar.',
  ],
  variants: {
    props: { type: ['plain', 'card', 'list'], flush: [false, true], size: ['sm', 'md'], disabled: [false, true] },
    render: ({ type, flush, size, disabled }) => (
      <div className="pg-stack" style={{ width: 320, maxWidth: '100%', ...onGray(type, flush) }}>
        <RadioGroup defaultValue="prospect" type={type} flush={flush} size={size} disabled={disabled} label="Status">
          <Radio value="prospect" description="You’re talking, but nothing’s agreed yet">
            Prospect
          </Radio>
          <Radio value="active" description="You’re working together now">
            Active
          </Radio>
          <Radio value="past" description="The work is done, for now">
            Past
          </Radio>
        </RadioGroup>
      </div>
    ),
  },
  components: ['Radio', 'RadioGroup'],
  demo: {
    component: 'RadioGroup',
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
      name: false,
      value: false,
      defaultValue: false,
    },
    needs: {
      flush: { prop: 'type', value: 'list' },
      orientation: { prop: 'type', value: 'plain' },
      highlight: [{ prop: 'type', value: ['card', 'list'] }, { prop: 'disabled', value: false }],
      status: { prop: 'disabled', value: false },
    },
    render: (args) => (
      <div style={{ width: 320, maxWidth: '100cqi', ...onGray(args.type, args.flush) }}>
        <RadioGroup defaultValue="prospect" {...(args as { label: string })}>
          <Radio value="prospect" description="You’re talking, but nothing’s agreed yet">
            Prospect
          </Radio>
          <Radio value="active" description="You’re working together now">
            Active
          </Radio>
          <Radio value="past" description="The work is done, for now">
            Past
          </Radio>
        </RadioGroup>
      </div>
    ),
    // The defaults are left out, and the props that do nothing on the picked type.
    code: ({ type, status, flush, highlight, disabled, orientation, ...args }) => ({
      ...args,
      defaultValue: 'prospect',
      type: type === 'plain' ? undefined : type,
      flush: (type === 'list' && flush) || undefined,
      highlight: type === 'plain' || highlight === !(type === 'list' && flush) ? undefined : highlight,
      status: status === 'default' ? undefined : status,
      orientation: type === 'plain' ? orientation : undefined,
      disabled: disabled || undefined,
      children: [
        `<Radio value="prospect"${type === 'plain' ? '' : ' description="You’re talking, but nothing’s agreed yet"'}>Prospect</Radio>`,
        `<Radio value="active"${type === 'plain' ? '' : ' description="You’re working together now"'}>Active</Radio>`,
        `<Radio value="past"${type === 'plain' ? '' : ' description="The work is done, for now"'}>Past</Radio>`,
      ].join('\n      '),
    }),
  },
  render: () => (
    <>
      {sizes.map((size) => (
        <div key={size} className="pg-stack">
          <span className="pg-label"><code>size="{size}"</code>: unchecked, checked; then <code>disabled</code>; then without a label</span>
          <div className="pg-row">
            {[false, true].map((c) => (
              <Radio key={String(c)} value={String(c)} size={size} checked={c} readOnly>
                {String(c)}
              </Radio>
            ))}
            {[false, true].map((c) => (
              <Radio key={String(c)} value={String(c)} size={size} checked={c} readOnly disabled>
                Disabled
              </Radio>
            ))}
            {[false, true].map((c) => (
              <Radio key={String(c)} value={String(c)} size={size} checked={c} readOnly aria-label={`No label ${String(c)}`} />
            ))}
          </div>
        </div>
      ))}

      <div className="pg-stack">
        <span className="pg-label">Keyboard focus: the ring shows when people tab to it (turned on here to show it)</span>
        <div className="pg-row pg-focus">
          <Radio value="a" name="focus-a">
            Focused
          </Radio>
          <Radio value="b" name="focus-b" size="md" defaultChecked>
            Focused
          </Radio>
          <Radio value="c" name="focus-c" aria-label="Focused without a label" />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">RadioGroup: <code>vertical</code> and <code>horizontal</code>, <code>sm</code> and <code>md</code></span>
        <div className="pg-row" style={{ alignItems: 'flex-start' }}>
          {sizes.map((size) => (
            <RadioGroup key={size} size={size} defaultValue="one" aria-label={`Vertical ${size}`}>
              <Radio value="one">One</Radio>
              <Radio value="two">Two</Radio>
              <Radio value="three">Three</Radio>
            </RadioGroup>
          ))}
        </div>
        {sizes.map((size) => (
          <RadioGroup key={size} size={size} orientation="horizontal" defaultValue="two" aria-label={`Horizontal ${size}`}>
            <Radio value="one">One</Radio>
            <Radio value="two">Two</Radio>
            <Radio value="three">Three</Radio>
            <Radio value="four">Four</Radio>
          </RadioGroup>
        ))}
        <RadioGroup disabled defaultValue="a" aria-label="Disabled group">
          <Radio value="a">A disabled group disables every radio</Radio>
          <Radio value="b">Second</Radio>
        </RadioGroup>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Try it: uncontrolled and controlled groups</span>
        <div className="pg-row" style={{ alignItems: 'flex-start' }}>
          <RadioGroup aria-label="Size" data-testid="uncontrolled">
            <Radio value="s">Small</Radio>
            <Radio value="m">Medium</Radio>
            <Radio value="l" disabled>
              Large
            </Radio>
          </RadioGroup>
          <Controlled />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">A long label wraps beside the circle</span>
        <div style={{ maxWidth: 240 }}>
          <RadioGroup size="md" aria-label="Long label">
            <Radio value="long">Deliver to the address on file, and email me when it ships</Radio>
          </RadioGroup>
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">RadioGroup with a <code>label</code> and <code>helperText</code>, then <code>status="danger"</code></span>
        <div className="pg-row" style={{ alignItems: 'flex-start' }}>
          <RadioGroup defaultValue="prospect" label="Status" helperText="You can change this later">
            <Radio value="prospect">
              Prospect
            </Radio>
            <Radio value="active">
              Active
            </Radio>
            <Radio value="past">
              Past
            </Radio>
          </RadioGroup>
          <RadioGroup label="Status with an error" helperText="Pick a status to continue" status="danger">
            <Radio value="a">Prospect</Radio>
            <Radio value="b">Active</Radio>
          </RadioGroup>
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>type="card"</code>: a divided row for each option, <code>sm</code> and <code>md</code>, <code>highlight={'{false}'}</code>, titles only, an error, disabled</span>
        <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fill, minmax(min(320px, 100%), 1fr))', alignItems: 'start', width: '100%' }}>
          <RadioGroup defaultValue="prospect" type="card" label="Card sm">
            <Radio value="prospect" description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Radio>
            <Radio value="active" description="You’re working together now">
              Active
            </Radio>
            <Radio value="past" description="The work is done, for now" disabled>
              Past
            </Radio>
          </RadioGroup>
          <RadioGroup defaultValue="prospect" type="card" size="md" label="Card md">
            <Radio value="prospect" description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Radio>
            <Radio value="active" description="You’re working together now">
              Active
            </Radio>
            <Radio value="past" description="The work is done, for now">
              Past
            </Radio>
          </RadioGroup>
          <RadioGroup defaultValue="prospect" type="card" highlight={false} label="No highlight">
            <Radio value="prospect" description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Radio>
            <Radio value="active" description="You’re working together now">
              Active
            </Radio>
            <Radio value="past" description="The work is done, for now">
              Past
            </Radio>
          </RadioGroup>
          <RadioGroup defaultValue="prospect" type="card" label="Titles only" helperText="You can change this later">
            <Radio value="prospect">
              Prospect
            </Radio>
            <Radio value="active">
              Active
            </Radio>
            <Radio value="past">
              Past
            </Radio>
          </RadioGroup>
          <RadioGroup type="card" label="Card with an error" status="danger" helperText="Pick a status to continue">
            <Radio value="prospect" description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Radio>
            <Radio value="active" description="You’re working together now">
              Active
            </Radio>
            <Radio value="past" description="The work is done, for now">
              Past
            </Radio>
          </RadioGroup>
          <RadioGroup defaultValue="prospect" type="card" disabled label="Disabled card" helperText="Ask an admin to change this">
            <Radio value="prospect" description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Radio>
            <Radio value="active" description="You’re working together now">
              Active
            </Radio>
            <Radio value="past" description="The work is done, for now">
              Past
            </Radio>
          </RadioGroup>
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>type="list"</code>: no container, a white block for each option, <code>sm</code>, <code>md</code> and an error</span>
        <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fill, minmax(min(320px, 100%), 1fr))', alignItems: 'start', width: '100%', padding: 16, background: 'var(--surface-sunken)' }}>
          <RadioGroup defaultValue="prospect" type="list" label="List sm" helperText="You can change this later">
            <Radio value="prospect" description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Radio>
            <Radio value="active" description="You’re working together now">
              Active
            </Radio>
            <Radio value="past" disabled description="The work is done, for now">
              Past
            </Radio>
          </RadioGroup>
          <RadioGroup defaultValue="prospect" type="list" size="md" label="List md">
            <Radio value="prospect" description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Radio>
            <Radio value="active" description="You’re working together now">
              Active
            </Radio>
            <Radio value="past" description="The work is done, for now">
              Past
            </Radio>
          </RadioGroup>
          <RadioGroup type="list" label="List with an error" status="danger" helperText="Pick a status to continue">
            <Radio value="prospect" description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Radio>
            <Radio value="active" description="You’re working together now">
              Active
            </Radio>
            <Radio value="past" description="The work is done, for now">
              Past
            </Radio>
          </RadioGroup>
        </div>
        <span className="pg-label"><code>flush</code>: no background, lines between the rows; then <code>highlight</code>, and an error</span>
        <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fill, minmax(min(320px, 100%), 1fr))', alignItems: 'start', width: '100%' }}>
          <RadioGroup defaultValue="prospect" type="list" flush label="Flush list">
            <Radio value="prospect" description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Radio>
            <Radio value="active" description="You’re working together now">
              Active
            </Radio>
            <Radio value="past" disabled description="The work is done, for now">
              Past
            </Radio>
          </RadioGroup>
          <RadioGroup defaultValue="prospect" type="list" flush highlight label="Flush highlight">
            <Radio value="prospect" description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Radio>
            <Radio value="active" description="You’re working together now">
              Active
            </Radio>
            <Radio value="past" description="The work is done, for now">
              Past
            </Radio>
          </RadioGroup>
          <RadioGroup type="list" flush label="Flush with an error" status="danger" helperText="Pick a status to continue">
            <Radio value="prospect" description="You’re talking, but nothing’s agreed yet">
              Prospect
            </Radio>
            <Radio value="active" description="You’re working together now">
              Active
            </Radio>
            <Radio value="past" description="The work is done, for now">
              Past
            </Radio>
          </RadioGroup>
        </div>
      </div>
    </>
  ),
} satisfies Story;
