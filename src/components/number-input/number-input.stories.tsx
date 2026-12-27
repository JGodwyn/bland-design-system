import { useState } from 'react';
import type { Story } from '../../../playground/story';
import { NumberInput, type NumberInputControls, type NumberInputSize, type NumberInputStatus } from './NumberInput';

const sizes: NumberInputSize[] = ['sm', 'md', 'lg'];
const layouts: NumberInputControls[] = ['end', 'sides', 'none'];
const statuses: NumberInputStatus[] = ['default', 'danger', 'success', 'warning'];
const helper: Record<NumberInputStatus, string> = {
  default: 'Up to 10 guests',
  danger: 'Enter 10 or fewer',
  success: 'This table is free',
  warning: 'Only 2 seats left',
};
const column = { display: 'grid', gap: 16, width: '100%', maxWidth: 288 } as const;
const price = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;

/** Echoes its value, so tests/number-input.spec.ts can check it. */
function Controlled() {
  const [value, setValue] = useState<number | null>(2);
  return (
    <div style={column}>
      <NumberInput label="Controlled" min={0} max={10} value={value} onValueChange={setValue} />
      <output className="pg-label" data-testid="controlled-value">
        {value === null ? 'null' : value}
      </output>
    </div>
  );
}

/** clamp={false}: the number stays as typed and the project shows the error. */
function Unclamped() {
  const [value, setValue] = useState<number | null>(2);
  const over = value !== null && value > 10;
  return (
    <NumberInput
      label="Seats"
      max={10}
      clamp={false}
      value={value}
      onValueChange={setValue}
      status={over ? 'danger' : 'default'}
      helperText={over ? helper.danger : helper.default}
    />
  );
}

export default {
  title: 'Number Input',
  description: 'A field for a quantity or a price, with buttons that step the number up and down.',
  usage: [
    '`controls`: `end` lines the number up with your other fields, `sides` suits a short quantity, and `none` suits a price.',
    'Set `min` and `max`. A number typed outside them is corrected when people leave the field; set `clamp={false}` to keep it and show an error instead.',
    'For a price, put the currency in `leading` or `trailing` and use `formatOptions` for the decimals.',
    '`onValueChange` gives a number, or `null` when the field is empty.',
  ],
  whenToUse: [
    'People set an amount they may want to nudge, such as guests, items or copies.',
    'They type a price or a measurement.',
  ],
  whenNotToUse: [
    'For a one-time code, use PinInput.',
    'For a phone or card number, use TextInput: those are not amounts.',
    'For a rough value on a scale, use Slider.',
  ],
  variants: {
    props: { controls: ['end', 'sides', 'none'], size: ['sm', 'md', 'lg'], status: ['default', 'danger', 'success', 'warning'] },
    render: ({ controls, size, status }) => (
      <>
        <div style={column}>
          <NumberInput label="Guests" controls={controls} size={size} status={status} min={0} max={10} defaultValue={2} helperText={helper[status as NumberInputStatus]} />
        </div>
        <div style={column}>
          <NumberInput label="Price" controls={controls} size={size} status={status} min={0} defaultValue={25} leading="$" formatOptions={price} />
        </div>
      </>
    ),
  },
  components: ['NumberInput'],
  demo: {
    component: 'NumberInput',
    args: {
      label: 'Guests',
      helperText: helper.default,
      controls: 'end',
      size: 'sm',
      status: 'default',
      min: 0,
      max: 10,
      border: true,
      disabled: false,
      leading: '',
      trailing: '',
    },
    controls: {
      border: { kind: 'boolean' },
      disabled: { kind: 'boolean' },
      label: { kind: 'text' },
      helperText: { kind: 'text' },
      placeholder: { kind: 'text' },
      leading: { kind: 'text' },
      trailing: { kind: 'text' },
      min: false,
      max: false,
      step: false,
      value: false,
      defaultValue: false,
      formatOptions: false,
      clamp: false,
      name: false,
      id: false,
      className: false,
      decrementLabel: false,
      incrementLabel: false,
    },
    needs: {
      border: { prop: 'status', value: 'default' },
      readOnly: { prop: 'disabled', value: false },
      autoFocus: { prop: 'disabled', value: false },
    },
    render: ({ leading, trailing, ...args }) => (
      <div style={column}>
        <NumberInput {...(args as object)} defaultValue={2} leading={leading || undefined} trailing={trailing || undefined} />
      </div>
    ),
  },
  render: () => (
    <>
      {layouts.map((controls) => (
        <div key={controls} className="pg-stack">
          <span className="pg-label"><code>controls="{controls}"</code>: each <code>size</code>, then with add-ons</span>
          <div style={column}>
            {sizes.map((size) => (
              <NumberInput key={size} controls={controls} size={size} label={`Guests ${controls} ${size}`} min={0} max={10} defaultValue={2} />
            ))}
            <NumberInput controls={controls} label={`Price ${controls}`} min={0} defaultValue={1250} leading="$" trailing="USD" formatOptions={price} />
          </div>
        </div>
      ))}

      <div className="pg-stack">
        <span className="pg-label">Empty with a <code>placeholder</code>, at <code>min</code>, at <code>max</code>, <code>readOnly</code>, <code>disabled</code></span>
        <div style={column}>
          <NumberInput label="Empty" placeholder="0" />
          <NumberInput label="At min" min={0} max={10} defaultValue={0} />
          <NumberInput label="At max" min={0} max={10} defaultValue={10} />
          <NumberInput label="Read only" defaultValue={2} readOnly />
          <NumberInput label="Disabled" defaultValue={2} helperText={helper.default} disabled />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>status</code>: <code>default</code>, <code>danger</code>, <code>success</code>, <code>warning</code></span>
        <div style={column}>
          {statuses.map((status) => (
            <NumberInput key={status} status={status} label={status} defaultValue={2} helperText={helper[status]} />
          ))}
          <NumberInput controls="sides" status="danger" label="Sides, danger" defaultValue={12} helperText={helper.danger} />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Keyboard focus: the ring goes around the field (turned on here to show it)</span>
        <div className="pg-focus" style={column}>
          <NumberInput label="Focused" defaultValue={2} />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Try it: <code>value</code>, <code>name</code> in a form, <code>clamp={'{false}'}</code></span>
        <div className="pg-row" style={{ alignItems: 'flex-start' }}>
          <Controlled />
          <div style={column}>
            <NumberInput label="Amount" name="amount" min={0} defaultValue={25} formatOptions={price} helperText="Read with the input" />
            <Unclamped />
          </div>
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>border={'{false}'}</code>: rest, <code>status="danger"</code> (the colored border stays), <code>disabled</code></span>
        <div style={column}>
          <NumberInput border={false} label="No border" defaultValue={2} />
          <NumberInput border={false} status="danger" label="No border, danger" defaultValue={12} helperText={helper.danger} />
          <NumberInput border={false} label="No border, disabled" defaultValue={2} disabled />
        </div>
      </div>
    </>
  ),
} satisfies Story;
