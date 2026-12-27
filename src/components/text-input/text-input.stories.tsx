import { useState } from 'react';
import type { Story } from '../../../playground/story';
import { MagnifyingGlassIcon, UserIcon, XIcon } from '../../icons';
import { Icon } from '../icon/Icon';
import { TextInput, type TextInputSize, type TextInputStatus } from './TextInput';

const sizes: TextInputSize[] = ['sm', 'md', 'lg'];
const statuses: TextInputStatus[] = ['default', 'danger', 'success', 'warning'];
const helper: Record<TextInputStatus, string> = {
  default: 'Helper text',
  danger: 'Enter a valid email address',
  success: 'This username is free',
  warning: 'Caps Lock is on',
};
const column = { display: 'grid', gap: 16, width: '100%', maxWidth: 288 } as const;

// Option names match the icon exports, so the docs code snippet reads like real usage.
const icons = { none: undefined, UserIcon: <UserIcon />, MagnifyingGlassIcon: <MagnifyingGlassIcon />, XIcon: <XIcon /> } as const;

/** A controlled field that echoes its value, so tests/text-input.spec.ts can check it. */
function Controlled() {
  const [value, setValue] = useState('Ada');
  return (
    <div style={column}>
      <TextInput label="Controlled" value={value} onChange={(e) => setValue(e.target.value)} data-testid="controlled" />
      <output className="pg-label" data-testid="controlled-value">
        {value}
      </output>
    </div>
  );
}

export default {
  title: 'Text Input',
  description:
    'A field for one line of text, such as a name or an email address.',
  usage: [
    'Give it a `label`, and put help or an error in `helperText`.',
    'When the value is invalid, set `status="danger"` and say why in `helperText`; screen readers hear the field as invalid.',
    'Use `leading` and `trailing` for add-ons such as a domain, and `altText` for a unit.',
    'Don\'t use `placeholder` as the label: it disappears once people type.',
  ],
  whenToUse: [
    'People type something short that you can\'t list for them, such as a name or an email address.',
    'The value has a fixed start or end, such as a domain (`leading`, `trailing`).',
  ],
  whenNotToUse: [
    'For more than one line, use TextArea.',
    'To pick from a list, use Dropdown.',
    'For a search, use SearchInput.',
    'For a quantity or a price, use NumberInput. For a one-time code, use PinInput. For a date, use DatePicker.',
  ],
  variants: {
    props: { size: ['sm', 'md', 'lg'], status: ['default', 'danger', 'success', 'warning'], border: [true, false] },
    render: ({ size, status, border }) => (
      <>
        <div style={column}>
          <TextInput label="Username" placeholder="ada" size={size} status={status} border={border} iconStart={<UserIcon />} helperText={helper[status as TextInputStatus]} />
        </div>
        <div style={column}>
          <TextInput label="Website" defaultValue="blandui" size={size} status={status} border={border} leading="https://" trailing=".com" />
        </div>
      </>
    ),
  },
  components: ['TextInput'],
  demo: {
    component: 'TextInput',
    args: {
      label: 'Label',
      placeholder: 'Placeholder',
      helperText: 'Helper text',
      size: 'sm',
      status: 'default',
      border: true, disabled: false,
      iconStart: 'none',
      iconEnd: 'none',
      altText: '',
      leading: '',
      trailing: '',
    },
    controls: {
      border: { kind: 'boolean' },
      label: { kind: 'text' },
      placeholder: { kind: 'text' },
      helperText: { kind: 'text' },
      altText: { kind: 'text' },
      leading: { kind: 'text' },
      trailing: { kind: 'text' },
      disabled: { kind: 'boolean' },
      iconStart: { kind: 'select', options: Object.keys(icons) },
      iconEnd: { kind: 'select', options: Object.keys(icons) },
    },
    needs: {
      border: { prop: 'status', value: 'default' },
    },
    render: ({ iconStart, iconEnd, altText, leading, trailing, ...args }) => (
      <div style={column}>
        <TextInput
          {...(args as object)}
          iconStart={icons[iconStart as keyof typeof icons]}
          iconEnd={icons[iconEnd as keyof typeof icons]}
          altText={altText || undefined}
          leading={leading || undefined}
          trailing={trailing || undefined}
        />
      </div>
    ),
  },
  render: () => (
    <>
      {sizes.map((size) => (
        <div key={size} className="pg-stack">
          <span className="pg-label"><code>size="{size}"</code>: empty with a <code>placeholder</code>, filled, <code>disabled</code></span>
          <div style={column}>
            <TextInput size={size} label="Label" placeholder="Placeholder" helperText="Helper text" />
            <TextInput size={size} label="Label" defaultValue="User input" helperText="Helper text" />
            <TextInput size={size} label="Label" defaultValue="User input" helperText="Helper text" disabled />
          </div>
        </div>
      ))}

      <div className="pg-stack">
        <span className="pg-label"><code>status</code>: <code>default</code>, <code>danger</code>, <code>success</code>, <code>warning</code>; then each <code>disabled</code></span>
        <div style={column}>
          {statuses.map((status) => (
            <TextInput key={status} status={status} label={status} defaultValue="User input" helperText={helper[status]} />
          ))}
          {statuses.map((status) => (
            <TextInput key={status} status={status} label={`${status} disabled`} defaultValue="User input" helperText={helper[status]} disabled />
          ))}
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Keyboard focus: the ring goes around the field (turned on here to show it)</span>
        <div className="pg-focus" style={column}>
          <TextInput label="Focused" placeholder="Placeholder" />
          <TextInput label="Focused danger" status="danger" defaultValue="User input" helperText={helper.danger} />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>iconStart</code>, <code>iconEnd</code>, <code>altText</code>, <code>leading</code> and <code>trailing</code> at each size</span>
        <div style={column}>
          <TextInput label="Icons" iconStart={<UserIcon />} iconEnd={<XIcon />} placeholder="Name" />
          <TextInput label="Alt text" altText="kg" defaultValue="72" inputMode="decimal" />
          {sizes.map((size) => (
            <TextInput key={size} size={size} label={`Add-ons ${size}`} leading="https://" trailing=".com" placeholder="example" />
          ))}
          <TextInput label="Filled add-ons" leading="https://" trailing=".com" defaultValue="bland" />
          <TextInput label="Disabled add-ons" leading="https://" trailing=".com" defaultValue="bland" disabled />
          <TextInput
            label="Icon add-on"
            leading={
              <Icon>
                <UserIcon />
              </Icon>
            }
            placeholder="Username"
          />
          <TextInput aria-label="No visible label" placeholder="No label: aria-label instead" />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Try it</span>
        <div className="pg-row" style={{ alignItems: 'flex-start' }}>
          <div style={column}>
            <TextInput label="Uncontrolled" placeholder="Type here" helperText="Read with the input" data-testid="uncontrolled" leading="@" />
            <TextInput label="Invalid" status="danger" helperText="Required" data-testid="invalid" />
          </div>
          <Controlled />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Long label, value and helper text</span>
        <div style={{ ...column, maxWidth: 240 }}>
          <TextInput
            label="A long label that wraps onto a second line"
            defaultValue="A value much longer than the field is wide"
            helperText="Helper text wraps under the field when it is longer than the field"
          />
        </div>
      </div>
      <div className="pg-stack">
        <span className="pg-label"><code>border={'{false}'}</code>: rest, filled, each <code>status</code> (the colored border stays), <code>disabled</code></span>
        <div style={{ display: 'grid', gap: 16, width: '100%', maxWidth: 288 }}>
            <TextInput border={false} label="No border" placeholder="Placeholder" helperText="Helper text" />
            <TextInput border={false} label="No border, filled" defaultValue="User input" />
            {statuses.filter((s) => s !== 'default').map((status) => (
              <TextInput key={status} border={false} status={status} label={`No border, ${status}`} defaultValue="User input" helperText={helper[status]} />
            ))}
            <TextInput border={false} label="No border, disabled" defaultValue="User input" disabled />
        </div>
      </div>
    </>
  ),
} satisfies Story;
