import { useState, type CSSProperties } from 'react';
import type { Story } from '../../../playground/story';
import { MagnifyingGlassIcon, UserIcon } from '../../icons';
import { Dropdown, type DropdownEntry, type DropdownItem, type DropdownSize, type DropdownStatus, type DropdownType } from './Dropdown';

const sizes: DropdownSize[] = ['sm', 'md', 'lg'];
const statuses: DropdownStatus[] = ['default', 'danger', 'success', 'warning'];
const types: DropdownType[] = ['basic', 'filterable', 'multi-select'];
const helper: Record<DropdownStatus, string> = {
  default: 'Helper text',
  danger: 'Pick a country',
  success: 'Ships in two days',
  warning: 'Delivery may be late',
};
const column: CSSProperties = { display: 'grid', gap: 16, width: '100%', maxWidth: 288 };
const stage: CSSProperties = { display: 'grid', placeItems: 'center', minWidth: 280 };

const fruits: DropdownItem[] = [
  { id: 'apple', label: 'Apple' },
  { id: 'banana', label: 'Banana' },
  { id: 'cherry', label: 'Cherry' },
  { id: 'durian', label: 'Durian', disabled: true },
  { id: 'elderberry', label: 'Elderberry' },
  { id: 'fig', label: 'Fig' },
  { id: 'grape', label: 'Grape' },
];

const countries: DropdownItem[] = [
  'Argentina', 'Australia', 'Brazil', 'Canada', 'Chile', 'Denmark', 'Egypt', 'France', 'Germany', 'Ghana', 'India',
  'Japan', 'Kenya', 'Mexico', 'Nigeria', 'Norway', 'Peru', 'Portugal', 'Spain', 'Sweden',
].map((name) => ({ id: name.toLowerCase(), label: name }));

const people: DropdownEntry[] = [
  {
    id: 'design',
    heading: 'Design',
    items: [
      { id: 'ada', label: 'Ada Lovelace' },
      { id: 'dele', label: 'Dele Adeyemi' },
      { id: 'grace', label: 'Grace Hopper' },
    ],
  },
  {
    id: 'engineering',
    heading: 'Engineering',
    items: [
      { id: 'alan', label: 'Alan Turing' },
      { id: 'denise', label: 'Denise Okafor' },
      { id: 'linus', label: 'Linus Berg', disabled: true },
      { id: 'mary', label: 'Mary Jackson' },
    ],
  },
];

// Option names match the icon exports, so the docs code snippet reads like real usage.
const icons = { none: undefined, UserIcon: <UserIcon />, MagnifyingGlassIcon: <MagnifyingGlassIcon /> } as const;

/** Controlled dropdowns that echo their value, so tests/dropdown.spec.ts can check them. */
function Controlled() {
  const [single, setSingle] = useState<string | null>('banana');
  const [many, setMany] = useState<string[]>(['apple', 'cherry']);
  const [country, setCountry] = useState<string | null>(null);
  return (
    <div style={column}>
      <Dropdown label="Basic" items={fruits} value={single} onValueChange={setSingle} data-testid="basic" />
      <output className="pg-label" data-testid="basic-value">
        {single ?? 'none'}
      </output>
      <Dropdown type="multi-select" label="Multi-select" items={fruits} value={many} onValueChange={setMany} data-testid="multi" />
      <output className="pg-label" data-testid="multi-value">
        {many.join(', ') || 'none'}
      </output>
      <Dropdown type="filterable" label="Country" items={countries} value={country} onValueChange={setCountry} data-testid="filterable" />
      <output className="pg-label" data-testid="filterable-value">
        {country ?? 'none'}
      </output>
    </div>
  );
}

/** Options under headings, and a multi-select with a search row; both echo their value for the specs. */
function Grouped() {
  const [assignee, setAssignee] = useState<string | null>('dele');
  const [team, setTeam] = useState<string[]>(['ada', 'alan']);
  return (
    <div style={column}>
      <Dropdown label="Assign to" items={people} value={assignee} onValueChange={setAssignee} data-testid="grouped" />
      <output className="pg-label" data-testid="grouped-value">
        {assignee ?? 'none'}
      </output>
      <Dropdown type="multi-select" searchable label="Team" items={people} value={team} onValueChange={setTeam} data-testid="searchable" />
      <output className="pg-label" data-testid="searchable-value">
        {team.join(', ') || 'none'}
      </output>
    </div>
  );
}

export default {
  title: 'Dropdown',
  description:
    'A field that opens a list of options to choose from. Use it when there are too many options for radios or a segmented bar.',
  usage: [
    '`type`: `basic` picks one option, `filterable` lets people type to narrow a long list, `multi-select` picks several and shows them as chips.',
    'Add `searchable` to a multi-select with a long list: a search row sits at the top of its menu.',
    'The menu stops at 9.5 rows (380px at `menuSize="md"`), or sooner if the page has less room, then scrolls. Set `--bland-menu-max-height` in CSS for another height.',
    'Group options under a heading with `{ id, heading, items }` in `items`.',
    'Give it a `label`, and put help or an error in `helperText` with `status`.',
    'Keep options short and in a predictable order, such as alphabetical.',
  ],
  whenToUse: [
    'A form asks for one option, or several, out of more than about five.',
    'The list is long and people know what they look for (`type="filterable"`).',
  ],
  whenNotToUse: [
    'For a few options, use RadioGroup or SegmentedBar, so people see them all.',
    'For a list of actions, use Menu.',
    'For free text, use TextInput.',
  ],
  variants: {
    props: { type: ['basic', 'filterable', 'multi-select'], size: ['sm', 'md', 'lg'], status: ['default', 'danger', 'success', 'warning'] },
    render: ({ type, size, status }) => (
      <>
        <div style={column}>
          <Dropdown
            key={type}
            type={type}
            {...(type === 'multi-select' ? { searchable: true } : {})}
            size={size}
            status={status}
            label="Country"
            helperText={helper[status as DropdownStatus]}
            items={countries}
          />
        </div>
        <div style={column}>
          {type === 'multi-select' ? (
            <Dropdown key={type} type="multi-select" size={size} status={status} label="Fruit" items={fruits} defaultValue={['apple', 'cherry']} />
          ) : (
            <Dropdown key={type} type={type} size={size} status={status} label="Fruit" items={fruits} defaultValue="apple" />
          )}
        </div>
      </>
    ),
  },
  components: ['Dropdown'],
  demo: {
    component: 'Dropdown',
    args: {
      type: 'basic',
      label: 'Label',
      helperText: 'Helper text',
      placeholder: '',
      size: 'sm',
      status: 'default',
      menuSize: 'md',
      border: true, disabled: false,
      searchable: false,
      icon: 'none',
      leading: '',
    },
    controls: {
      border: { kind: 'boolean' },
      type: { kind: 'select', options: types },
      label: { kind: 'text' },
      helperText: { kind: 'text' },
      placeholder: { kind: 'text' },
      leading: { kind: 'text' },
      disabled: { kind: 'boolean' },
      icon: { kind: 'select', options: Object.keys(icons) },
      items: false,
      value: false,
      defaultValue: false,
      inputValue: false,
      defaultInputValue: false,
      clearLabel: false,
      name: false,
      searchable: { kind: 'boolean' },
      searchPlaceholder: false,
      noResultsText: false,
    },
    needs: {
      border: { prop: 'status', value: 'default' },
      searchable: [{ prop: 'type', value: 'multi-select' }, { prop: 'disabled', value: false }],
      menuSize: { prop: 'disabled', value: false },
    },
    render: ({ icon, leading, placeholder, type, searchable, ...args }) => (
      <div style={stage}>
        <Dropdown
          {...(args as object)}
          key={String(type)}
          type={type as 'basic'}
          {...(type === 'multi-select' ? { searchable } : {})}
          items={type === 'filterable' || (type === 'multi-select' && searchable) ? countries : fruits}
          icon={icons[icon as keyof typeof icons]}
          leading={leading || undefined}
          placeholder={placeholder || undefined}
        />
      </div>
    ),
    code: ({ icon, leading, placeholder, searchable, ...args }) => ({
      ...args,
      searchable: args.type === 'multi-select' && searchable ? true : undefined,
      icon: icon === 'none' ? undefined : `<${icon} />`,
      leading: leading || undefined,
      placeholder: placeholder || undefined,
      items: '{items}',
    }),
  },
  render: () => (
    <>
      {types.map((type) => (
        <div key={type} className="pg-stack">
          <span className="pg-label"><code>type="{type}"</code> at each size: empty, filled, <code>disabled</code></span>
          <div className="pg-row" style={{ alignItems: 'flex-start' }}>
            {sizes.map((size) => (
              <div key={size} style={column}>
                <Dropdown type={type as 'basic'} size={size} label={`Label ${size}`} helperText="Helper text" items={fruits} />
                {type === 'multi-select' ? (
                  <>
                    <Dropdown type="multi-select" size={size} label="Filled" items={fruits} defaultValue={['apple', 'banana']} />
                    <Dropdown type="multi-select" size={size} label="Disabled" items={fruits} defaultValue={['apple']} disabled />
                  </>
                ) : (
                  <>
                    <Dropdown type={type as 'basic'} size={size} label="Filled" items={fruits} defaultValue="cherry" />
                    <Dropdown type={type as 'basic'} size={size} label="Disabled" items={fruits} defaultValue="cherry" helperText="Helper text" disabled />
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="pg-stack">
        <span className="pg-label"><code>status</code>: <code>default</code>, <code>danger</code>, <code>success</code>, <code>warning</code>; then each <code>disabled</code></span>
        <div className="pg-row" style={{ alignItems: 'flex-start' }}>
          <div style={column}>
            {statuses.map((status) => (
              <Dropdown key={status} status={status} label={status} items={fruits} defaultValue="apple" helperText={helper[status]} />
            ))}
          </div>
          <div style={column}>
            {statuses.map((status) => (
              <Dropdown key={status} status={status} label={`${status} disabled`} items={fruits} defaultValue="apple" helperText={helper[status]} disabled />
            ))}
          </div>
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Keyboard focus: the ring goes around the field (turned on here to show it)</span>
        <div className="pg-focus" style={column}>
          <Dropdown label="Focused" items={fruits} />
          <Dropdown type="filterable" label="Focused filterable" items={fruits} />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>icon</code>, <code>leading</code>, many chips (one line, then a +N chip), a long chip, a long value, no visible label</span>
        <div style={column}>
          <Dropdown label="Icon" icon={<UserIcon />} items={fruits} />
          <Dropdown label="Leading add-on" leading="Fruit" items={fruits} defaultValue="fig" />
          <Dropdown type="multi-select" label="Many chips" items={fruits} defaultValue={['apple', 'banana', 'cherry', 'elderberry', 'fig']} data-testid="many-chips" />
          <Dropdown
            type="multi-select"
            label="Long chip"
            items={[{ id: 'long', label: 'A value much longer than the field is wide' }, ...fruits]}
            defaultValue={['long', 'apple']}
            data-testid="long-chip"
          />
          <Dropdown label="Long value" items={[{ id: 'long', label: 'A value much longer than the field is wide' }]} defaultValue="long" />
          <Dropdown aria-label="No visible label" items={fruits} placeholder="No label: aria-label instead" />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Try it</span>
        <Controlled />
      </div>
      <div className="pg-stack">
        <span className="pg-label"><code>border={'{false}'}</code>: basic, filterable, multi-select, <code>status="danger"</code> (the colored border stays), <code>disabled</code></span>
        <div style={{ display: 'grid', gap: 16, width: '100%', maxWidth: 288 }}>
            <Dropdown border={false} label="No border" items={fruits} />
            <Dropdown border={false} type="filterable" label="No border, filterable" items={fruits} />
            <Dropdown border={false} type="multi-select" label="No border, multi-select" items={fruits} defaultValue={['apple', 'banana']} />
            <Dropdown border={false} status="danger" label="No border, danger" items={fruits} helperText="Pick a fruit" />
            <Dropdown border={false} label="No border, disabled" items={fruits} disabled />
        </div>
      </div>
      <div className="pg-stack">
        <span className="pg-label">Options under headings, and <code>searchable</code> on a multi-select</span>
        <Grouped />
      </div>
    </>
  ),
} satisfies Story;
