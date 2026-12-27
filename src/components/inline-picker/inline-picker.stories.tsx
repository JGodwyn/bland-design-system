import { useState, type ReactNode } from 'react';
import type { Story } from '../../../playground/story';
import { CaretRightIcon } from '../../icons';
import { Button } from '../button/Button';
import { Dropdown } from '../dropdown/Dropdown';
import { Slider } from '../slider/Slider';
import { TextInput } from '../text-input/TextInput';
import { InlinePicker, InlinePickerGroup, type InlinePickerSize } from './InlinePicker';

const sizes: InlinePickerSize[] = ['sm', 'md'];
const statuses = ['default', 'danger', 'success', 'warning'];
const countries = ['Benin', 'Cameroon', 'Côte d’Ivoire', 'Ghana', 'Kenya', 'Nigeria', 'Senegal', 'Togo'];

function Frame({ children }: { children: ReactNode }) {
  return <div style={{ width: 'var(--inline-picker-width)' }}>{children}</div>;
}

function Row({ children }: { children: ReactNode }) {
  return (
    <div className="pg-row" style={{ alignItems: 'flex-start' }}>
      {children}
    </div>
  );
}

/** The row's value follows the slider in its slot. */
function Opacity({ size, defaultOpen }: { size?: InlinePickerSize; defaultOpen?: boolean }) {
  const [value, setValue] = useState(60);
  return (
    <InlinePicker label="Opacity" value={`${value}%`} size={size} defaultOpen={defaultOpen}>
      <Slider aria-label="Opacity" value={value} onValueChange={setValue} />
    </InlinePicker>
  );
}

/** The content decides when to close: Save folds the row. */
function Name({ size, defaultOpen }: { size?: InlinePickerSize; defaultOpen?: boolean }) {
  const [value, setValue] = useState('Untitled');
  const [draft, setDraft] = useState(value);
  return (
    <InlinePicker label="Name" value={value} size={size} defaultOpen={defaultOpen} data-testid={`name-${size}`}>
      {(close) => (
        <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
          <TextInput aria-label="Name" value={draft} onChange={(e) => setDraft(e.target.value)} style={{ minWidth: 0 }} />
          <Button
            size="sm"
            onClick={() => {
              setValue(draft);
              close();
            }}
          >
            Save
          </Button>
        </div>
      )}
    </InlinePicker>
  );
}

/** Reports its state, so tests/inline-picker.spec.ts can check the callbacks. */
function Controlled() {
  const [value, setValue] = useState<string | null>('md');
  const [open, setOpen] = useState(false);
  return (
    <div className="pg-stack">
      <Frame>
        <InlinePicker label="Controlled" options={['sm', 'md', 'lg']} value={value} onValueChange={setValue} open={open} onOpenChange={setOpen} data-testid="controlled" />
      </Frame>
      <output className="pg-label" data-testid="controlled-state">
        {value}, {open ? 'open' : 'closed'}
      </output>
    </div>
  );
}

// Hover is a CSS state, so it shows on interaction, not here; tests/inline-picker.spec.ts covers it.
export default {
  title: 'Inline Picker',
  description:
    'A row with a name and its current value that opens in place to change it. Use it in settings and properties panels, where each row sets one thing. It lists `options`, or holds your own content, such as a Slider.',
  usage: [
    'Wrap related rows in `InlinePickerGroup`: opening one closes the others, so the panel stays short.',
    'Turn on `searchable` when the list is too long to scan.',
    'Set `marker` to `false` to hide the arrows, or pass another icon. Avoid a check, because it makes every option look selected.',
    'Put your own content in `children`, and set `value` to the text the row should show. A function gets `close`, for content with a Save button.',
  ],
  whenToUse: [
    'A panel lists several settings and people change one at a time.',
    'The current value matters as much as the choices, so it should always show.',
    'Changing the value takes a small control, such as a Slider or one field.',
  ],
  whenNotToUse: [
    'For a field in a form, or a list that should float over the page, use Dropdown.',
    'For a section of content with no value, use Accordion.',
    'For on and off, use Toggle.',
  ],
  variants: {
    props: { size: ['sm', 'md'], marker: [true, false] },
    render: ({ size, marker }) => (
      <>
        <Frame>
          <InlinePicker label="Status" options={statuses} defaultValue="default" size={size} marker={marker} defaultOpen />
        </Frame>
        <Frame>
          <Opacity size={size} defaultOpen />
        </Frame>
      </>
    ),
  },
  components: ['InlinePicker', 'InlinePickerGroup'],
  demo: {
    component: 'InlinePicker',
    args: { label: 'Status', options: statuses, defaultValue: 'default', size: 'sm', marker: true, searchable: false, defaultOpen: true, disabled: false },
    controls: {
      label: { kind: 'text' },
      marker: { kind: 'boolean' },
      defaultOpen: { kind: 'boolean' },
      placeholder: false,
      searchPlaceholder: false,
      noResultsText: false,
      clearLabel: false,
      value: false,
      defaultValue: false,
      open: false,
    },
    needs: {
      marker: { prop: 'disabled', value: false },
      searchable: { prop: 'disabled', value: false },
      defaultOpen: { prop: 'disabled', value: false },
    },
    // defaultOpen only counts on mount, so the key remounts the row when the control changes.
    render: ({ defaultOpen, ...args }) => (
      <Frame>
        <InlinePicker key={String(defaultOpen)} {...(args as any)} defaultOpen={defaultOpen} />
      </Frame>
    ),
  },
  render: () => (
    <>
      {sizes.map((size) => (
        <div key={size} className="pg-stack">
          <span className="pg-label">
            <code>{size}</code>: closed, open, <code>marker</code> hidden, another icon as <code>marker</code>
          </span>
          <Row>
            <Frame>
              <InlinePicker label="Status" options={statuses} defaultValue="default" size={size} data-testid={`closed-${size}`} />
            </Frame>
            <Frame>
              <InlinePicker label="Status" options={statuses} defaultValue="default" size={size} defaultOpen data-testid={`open-${size}`} />
            </Frame>
            <Frame>
              <InlinePicker label="Status" options={statuses} defaultValue="default" size={size} defaultOpen marker={false} data-testid={`plain-${size}`} />
            </Frame>
            <Frame>
              <InlinePicker label="Status" options={statuses} defaultValue="default" size={size} defaultOpen marker={<CaretRightIcon />} data-testid={`icon-${size}`} />
            </Frame>
          </Row>
          <span className="pg-label">
            <code>{size}</code>: <code>searchable</code>, and your own content in <code>children</code>
          </span>
          <Row>
            <Frame>
              <InlinePicker label="Country" options={countries} defaultValue="Nigeria" size={size} searchable defaultOpen data-testid={`search-${size}`} />
            </Frame>
            <Frame>
              <Opacity size={size} defaultOpen />
            </Frame>
            <Frame>
              <Name size={size} defaultOpen />
            </Frame>
          </Row>
          <span className="pg-label">
            <code>{size}</code>: <code>InlinePickerGroup</code>, one row open at a time
          </span>
          <Frame>
            <InlinePickerGroup size={size} aria-label={`Props, ${size}`} data-testid={`group-${size}`}>
              <InlinePicker label="size" options={['sm', 'md', 'lg']} defaultValue="sm" />
              <InlinePicker label="status" options={statuses} defaultValue="default" defaultOpen />
              <InlinePicker label="locale" options={['en-GB', 'en-US', 'fr-FR']} defaultValue="en-GB" />
            </InlinePickerGroup>
          </Frame>
        </div>
      ))}

      <div className="pg-stack">
        <span className="pg-label">
          <code>disabled</code>, nothing chosen, one disabled option, a long label and a long value
        </span>
        <Row>
          <Frame>
            <InlinePicker label="Status" options={statuses} defaultValue="default" disabled data-testid="disabled" />
          </Frame>
          <Frame>
            <InlinePicker label="Status" options={statuses} data-testid="empty" />
          </Frame>
          <Frame>
            <InlinePicker
              label="Plan"
              options={[{ id: 'free', label: 'Free' }, { id: 'pro', label: 'Pro' }, { id: 'team', label: 'Team', disabled: true }]}
              defaultValue="free"
              defaultOpen
              data-testid="plan"
            />
          </Frame>
          <Frame>
            <InlinePicker label="How often we send the summary" options={['Every week', 'Every month']} defaultValue="Every week" data-testid="long" />
          </Frame>
          <Frame>
            <InlinePicker label="Zone" options={['America/Argentina/ComodRivadavia', 'Africa/Lagos']} defaultValue="America/Argentina/ComodRivadavia" />
          </Frame>
        </Row>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Keyboard focus: the ring shows when people tab to it (turned on here to show it)</span>
        <div className="pg-focus">
          <Frame>
            <InlinePicker label="Focused" options={statuses} defaultValue="default" />
          </Frame>
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">
          Controlled with <code>value</code> and <code>open</code>, and a Dropdown inside the row
        </span>
        <Row>
          <Controlled />
          <Frame>
            <InlinePicker label="Language" value="English" defaultOpen data-testid="nested">
              <Dropdown aria-label="Language" items={[{ id: 'en', label: 'English' }, { id: 'fr', label: 'French' }]} defaultValue="en" />
            </InlinePicker>
          </Frame>
        </Row>
      </div>
    </>
  ),
} satisfies Story;
