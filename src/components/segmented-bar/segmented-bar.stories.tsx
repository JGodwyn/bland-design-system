import { useState } from 'react';
import type { Story } from '../../../playground/story';
import { InfoIcon, UserIcon } from '../../icons';
import { SegmentedBar, type SegmentedBarItem, type SegmentedBarSize } from './SegmentedBar';

const sizes: SegmentedBarSize[] = ['sm', 'md', 'lg'];
const names = ['Day', 'Week', 'Month', 'Year'];
const segments = (n: number, extra: Partial<SegmentedBarItem> = {}): SegmentedBarItem[] =>
  names.slice(0, n).map((label) => ({ id: label.toLowerCase(), label, ...extra }));

/** A controlled radio bar that reports its value, for tests/segmented-bar.spec.ts. */
function Controlled() {
  const [value, setValue] = useState('week');
  return (
    <div className="pg-stack">
      <SegmentedBar aria-label="Range" data-testid="radios" items={segments(3)} value={value} onValueChange={setValue} />
      <output className="pg-label" data-testid="radios-value">
        {value}
      </output>
    </div>
  );
}

export default {
  title: 'Segmented bar',
  description:
    'Two to four equal segments for picking one option, or switching views, in a small space.',
  usage: [
    'Without panels it is a radio group: give it a `name` for forms. Give the items a `panel` and it becomes tabs.',
    'Keep labels to a word each, or show icons with `hideLabel`.',
  ],
  whenToUse: [
    'People pick one of two to four short options, such as Day, Week and Month.',
    'The choice takes effect at once and space is tight.',
  ],
  whenNotToUse: [
    'For more than four options, use Dropdown or PillTabs.',
    'For options with long names, use RadioGroup.',
    'For one setting that is on or off, use Toggle.',
  ],
  variants: {
    props: { size: ['md', 'lg', 'sm'], disabled: [false, true] },
    render: ({ size, disabled }) => (
      <>
        <div style={{ width: 320, maxWidth: '100%' }}>
          <SegmentedBar aria-label="Period" size={size} disabled={disabled} items={segments(3)} />
        </div>
        <div style={{ width: 320, maxWidth: '100%' }}>
          <SegmentedBar aria-label="Owner" size={size} disabled={disabled} items={[{ id: 'mine', label: 'Mine', icon: <UserIcon /> }, { id: 'all', label: 'All', icon: <InfoIcon /> }]} />
        </div>
      </>
    ),
  },
  components: ['SegmentedBar'],
  demo: {
    component: 'SegmentedBar',
    args: { tabs: '3', size: 'md', icon: false, disabled: false },
    controls: {
      tabs: { kind: 'select', options: ['2', '3', '4'] },
      icon: { kind: 'boolean' },
      items: false,
      value: false,
      defaultValue: false,
      name: false,
      keyboardActivation: false,
    },
    render: ({ tabs: n, icon, ...args }) => (
      <div style={{ width: 320 }}>
        <SegmentedBar {...(args as object)} aria-label="Demo" items={segments(Number(n), { icon: icon ? <InfoIcon /> : undefined })} />
      </div>
    ),
    code: ({ tabs: n, icon, ...args }) => ({
      ...args,
      'aria-label': 'Range',
      items: segments(Number(n)).map((s) => ({ ...s, ...(icon ? { icon: '<InfoIcon />' } : {}) })),
    }),
  },
  render: () => (
    <>
      {sizes.map((size) => (
        <div key={size} className="pg-stack" style={{ maxWidth: 384 }}>
          <span className="pg-label"><code>size="{size}"</code>: 2, 3 and 4 segments, then icons, a disabled segment, the whole bar <code>disabled</code></span>
          <SegmentedBar aria-label={`Two ${size}`} size={size} items={segments(2)} />
          <SegmentedBar aria-label={`Three ${size}`} size={size} items={segments(3)} defaultValue="week" />
          <SegmentedBar aria-label={`Four ${size}`} size={size} items={segments(4)} defaultValue="year" />
          <SegmentedBar
            aria-label={`Icons ${size}`}
            size={size}
            items={[
              { id: 'people', label: 'People', icon: <UserIcon /> },
              { id: 'info', label: 'Info', icon: <InfoIcon />, hideLabel: true },
              { id: 'off', label: 'Off', disabled: true },
            ]}
          />
          <SegmentedBar aria-label={`Disabled ${size}`} size={size} items={segments(3)} disabled />
        </div>
      ))}
      <div className="pg-stack" style={{ maxWidth: 384 }}>
        <span className="pg-label">Try it: as a radio group</span>
        <Controlled />
      </div>
      <div className="pg-stack" style={{ maxWidth: 384 }}>
        <span className="pg-label">As tabs: segments with a <code>panel</code> each</span>
        <SegmentedBar
          aria-label="Views"
          data-testid="tabs"
          items={segments(3).map((s) => ({ ...s, panel: <p className="pg-label">{s.label} view</p> }))}
        />
      </div>
      <div className="pg-stack" style={{ maxWidth: 384 }}>
        <span className="pg-label">Keyboard focus: the ring shows when people tab to it (turned on here to show it)</span>
        <div className="pg-focus">
          <SegmentedBar aria-label="Focused" items={segments(2)} />
        </div>
      </div>
    </>
  ),
} satisfies Story;
