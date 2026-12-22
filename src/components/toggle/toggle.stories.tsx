import { useState } from 'react';
import type { Story } from '../../../playground/story';
import { Toggle, type ToggleShape, type ToggleSize } from './Toggle';

const sizes: ToggleSize[] = ['sm', 'md', 'lg', 'xl'];
const shapes: ToggleShape[] = ['square', 'round'];
const states = [false, true];

/** A controlled toggle that reports its state, so tests/toggle.spec.ts can check onCheckedChange. */
function Controlled() {
  const [on, setOn] = useState(false);
  return (
    <Toggle checked={on} onCheckedChange={setOn} data-testid="controlled">
      Wi-Fi is {on ? 'on' : 'off'}
    </Toggle>
  );
}

export default {
  title: 'Toggle',
  description:
    'Turns a single setting on or off, and takes effect at once.',
  usage: [
    'Name the setting, not the action: Notifications, not Turn on notifications.',
    'Without a visible label, give it an `aria-label`.',
    'Pick one `shape` for a product: `square` (the default) or `round`.',
    'Keep `size="sm"` for dense layouts such as table rows and toolbars: its track is under the 24px touch target, so keep a label beside it.',
  ],
  whenToUse: [
    'A setting is on or off and changes the moment people press it, such as notifications.',
  ],
  whenNotToUse: [
    'For a choice in a form people submit, use Checkbox.',
    'For two options that both need a name, use SegmentedBar.',
    'For a filter over a list, use Pill.',
  ],
  variants: {
    props: { size: ['md', 'sm', 'lg', 'xl'], shape: ['square', 'round'], disabled: [false, true] },
    render: ({ size, shape, disabled }) => (
      <>
        <Toggle size={size} shape={shape} disabled={disabled} defaultChecked>
          Email updates
        </Toggle>
        <Toggle size={size} shape={shape} disabled={disabled}>
          Quiet hours
        </Toggle>
      </>
    ),
  },
  components: ['Toggle'],
  demo: {
    component: 'Toggle',
    args: { children: 'Label', size: 'md', shape: 'square', defaultChecked: true, disabled: false },
    controls: {
      children: { kind: 'text' },
      size: { kind: 'select', options: sizes },
      defaultChecked: { kind: 'boolean' },
      disabled: { kind: 'boolean' },
      checked: false,
    },
    // The key remounts the toggle when defaultChecked changes in the controls.
    render: (args) => <Toggle key={String(args.defaultChecked)} {...(args as object)} />,
  },
  render: () => (
    <>
      {shapes.map((shape) =>
        sizes.map((size) => (
          <div key={`${shape}-${size}`} className="pg-stack">
            <span className="pg-label">
              <code>shape="{shape}" size="{size}"</code>: off, on; then <code>disabled</code>; then without a label
            </span>
            <div className="pg-row">
              {states.map((c) => (
                <Toggle key={String(c)} shape={shape} size={size} checked={c} readOnly>
                  {c ? 'On' : 'Off'}
                </Toggle>
              ))}
              {states.map((c) => (
                <Toggle key={String(c)} shape={shape} size={size} checked={c} readOnly disabled>
                  Disabled
                </Toggle>
              ))}
              {states.map((c) => (
                <Toggle
                  key={String(c)}
                  shape={shape}
                  size={size}
                  checked={c}
                  readOnly
                  aria-label={`No label ${shape} ${size} ${c ? 'on' : 'off'}`}
                />
              ))}
            </div>
          </div>
        )),
      )}

      <div className="pg-stack">
        <span className="pg-label">Keyboard focus: the ring shows when people tab to it (turned on here to show it)</span>
        <div className="pg-row pg-focus">
          <Toggle>Focused</Toggle>
          <Toggle size="xl" defaultChecked>
            Focused
          </Toggle>
          <Toggle shape="round" defaultChecked>
            Focused
          </Toggle>
          <Toggle defaultChecked aria-label="Focused without a label" />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Try it: uncontrolled, controlled, <code>disabled</code></span>
        <div className="pg-row">
          <Toggle size="sm" data-testid="uncontrolled-sm">
            Small
          </Toggle>
          <Toggle data-testid="uncontrolled">Uncontrolled</Toggle>
          <Controlled />
          <Toggle size="lg" data-testid="uncontrolled-lg">
            Large
          </Toggle>
          <Toggle size="xl" data-testid="uncontrolled-xl">
            Extra large
          </Toggle>
          <Toggle shape="round" data-testid="uncontrolled-round">
            Round
          </Toggle>
          <Toggle disabled data-testid="disabled">
            Disabled
          </Toggle>
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">A long label wraps beside the track</span>
        <div className="pg-row" style={{ alignItems: 'flex-start' }}>
          {sizes.map((size) => (
            <div key={size} style={{ maxWidth: 240 }}>
              <Toggle size={size} defaultChecked>
                Notify me when someone mentions me in a comment
              </Toggle>
            </div>
          ))}
        </div>
      </div>
    </>
  ),
} satisfies Story;
