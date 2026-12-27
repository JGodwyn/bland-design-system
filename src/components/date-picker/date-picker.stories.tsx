import { useState, type CSSProperties } from 'react';
import type { Story } from '../../../playground/story';
import { DatePicker, type DatePickerSize, type DatePickerStatus } from './DatePicker';

// locale="en-GB" draws Figma's dd/mm/yyyy (en-US would be mm/dd/yyyy). The screenshots run on a fixed clock,
// 11 November 2024 (tests/stories.ts). Opening the calendar moves focus into it, so only one opens here, first,
// where the viewport leaves room under it.
const sizes: DatePickerSize[] = ['sm', 'md', 'lg'];
const statuses: DatePickerStatus[] = ['default', 'danger', 'success', 'warning'];
const helper: Record<DatePickerStatus, string> = {
  default: 'Helper text',
  danger: 'Pick a date in the future',
  success: 'Available',
  warning: 'Close to the deadline',
};
const column: CSSProperties = { display: 'grid', gap: 16, width: '100%', maxWidth: 288 };
// No room is kept for the calendar: it opens over whatever is under the field (Godwin 2026-10-20).
const stage: CSSProperties = { display: 'grid', alignContent: 'start', width: '100%', maxWidth: 288 };

/** A controlled picker that echoes its value, so tests/date-picker.spec.ts can check it. */
function Controlled() {
  const [value, setValue] = useState<string | null>('2024-11-09');
  return (
    <div style={column}>
      <DatePicker label="Controlled" locale="en-GB" value={value} onValueChange={setValue} data-testid="controlled" />
      <output className="pg-label" data-testid="controlled-value">
        {value ?? 'none'}
      </output>
    </div>
  );
}

export default {
  title: 'Date Picker',
  description:
    'A date field with a calendar that opens from it. People can type the date or pick it.',
  usage: [
    'Values are ISO strings such as `"2024-11-09"`. The field shows them in the order `locale` uses (09/11/2024 in `en-GB`).',
    'Give it a `label`, and put help or an error in `helperText`.',
    'Limit the dates with `minValue` and `maxValue`. A date outside them turns the field to `danger` on its own.',
    'Set `confirm` to add Cancel and Apply, so a pick only counts once it is applied.',
  ],
  whenToUse: [
    'A form asks for one date.',
    'People may know the date and type it, or look it up in the calendar.',
  ],
  whenNotToUse: [
    'For a start and an end date, use DateRangePicker.',
    'When picking a date is the main task on the page, use Calendar.',
    'For a time of day, use TimePicker.',
  ],
  variants: {
    props: { size: ['sm', 'md', 'lg'], status: ['default', 'danger', 'success', 'warning'] },
    render: ({ size, status }) => (
      <>
        <div style={column}>
          <DatePicker label="Start date" locale="en-GB" size={size} status={status} helperText={helper[status as DatePickerStatus]} />
        </div>
        <div style={column}>
          <DatePicker label="Delivery date" locale="en-GB" size={size} status={status} defaultValue="2026-12-18" />
        </div>
      </>
    ),
  },
  components: ['DatePicker'],
  demo: {
    component: 'DatePicker',
    args: { size: 'sm', calendarSize: 'md', status: 'default', label: 'Label', helperText: '', locale: 'en-GB', confirm: false, border: true, disabled: false, readOnly: false },
    controls: {
      border: { kind: 'boolean' },
      label: { kind: 'text' },
      helperText: { kind: 'text' },
      locale: { kind: 'select', options: ['en-GB', 'en-US', 'nl-NL', 'de-DE', 'ja-JP'] },
      value: false,
      defaultValue: false,
      minValue: false,
      maxValue: false,
      open: false,
      defaultOpen: false,
      name: false,
      calendarLabel: false,
      cancelLabel: false,
      applyLabel: false,
      firstDayOfWeek: false,
    },
    nonVisual: ['readOnly'],
    needs: {
      border: { prop: 'status', value: 'default' },
      confirm: [{ prop: 'disabled', value: false }, { prop: 'readOnly', value: false }],
      calendarSize: [{ prop: 'disabled', value: false }, { prop: 'readOnly', value: false }],
      readOnly: { prop: 'disabled', value: false },
    },
    render: ({ helperText, locale, ...args }) => (
      <div style={stage}>
        <DatePicker {...args} key={String(locale)} locale={locale} helperText={helperText || undefined} />
      </div>
    ),
    code: ({ helperText, ...args }) => ({ ...args, helperText: helperText || undefined }),
  },
  render: () => (
    <>
      <div className="pg-stack">
        <span className="pg-label"><code>defaultOpen</code> with <code>confirm</code>: the calendar opens over what is under the field, with Cancel and Apply</span>
        <div style={stage}>
          <DatePicker locale="en-US" label="Label" defaultValue="2024-11-20" defaultOpen confirm />
        </div>
      </div>
      <div className="pg-stack">
        <span className="pg-label"><code>size</code>: <code>sm</code>, <code>md</code>, <code>lg</code>; empty, filled, <code>disabled</code></span>
        <div className="pg-row" style={{ alignItems: 'flex-start' }}>
          {sizes.map((size) => (
            <div key={size} style={column}>
              <DatePicker size={size} locale="en-GB" label="Label" />
              <DatePicker size={size} locale="en-GB" label="Filled" defaultValue="2024-11-09" />
              <DatePicker size={size} locale="en-GB" label="Disabled" defaultValue="2024-11-09" disabled />
            </div>
          ))}
        </div>
      </div>
      <div className="pg-stack">
        <span className="pg-label"><code>status</code> with <code>helperText</code>; a date before <code>minValue</code> turns <code>danger</code> on its own</span>
        <div className="pg-row" style={{ alignItems: 'flex-start' }}>
          <div style={column}>
            {statuses.map((status) => (
              <DatePicker key={status} locale="en-GB" status={status} label={status} helperText={helper[status]} defaultValue="2024-11-12" />
            ))}
          </div>
          <div style={column}>
            <DatePicker locale="en-GB" label="Check-in" minValue="2024-11-10" defaultValue="2024-11-05" helperText="From 10 November" />
            <DatePicker locale="en-US" label="en-US: mm/dd/yyyy" />
            <DatePicker locale="nl-NL" label="nl-NL: dd-mm-jjjj" defaultValue="2024-11-09" />
            <Controlled />
          </div>
        </div>
      </div>
      <div className="pg-stack">
        <span className="pg-label"><code>border={'{false}'}</code>: rest, filled, <code>status="danger"</code> (the colored border stays), <code>disabled</code></span>
        <div style={{ display: 'grid', gap: 16, width: '100%', maxWidth: 288 }}>
            <DatePicker border={false} locale="en-GB" label="No border" />
            <DatePicker border={false} locale="en-GB" label="No border, filled" defaultValue="2024-11-20" />
            <DatePicker border={false} locale="en-GB" status="danger" label="No border, danger" defaultValue="2024-11-20" helperText="Pick a weekday" />
            <DatePicker border={false} locale="en-GB" label="No border, disabled" defaultValue="2024-11-20" disabled />
        </div>
      </div>
    </>
  ),
} satisfies Story;
