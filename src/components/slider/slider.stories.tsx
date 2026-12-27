import type { Story } from '../../../playground/story';
import { Slider, type SliderSize } from './Slider';

// Hover, dragging and the value tooltip are interaction states, so they show on use, not here
// (tests/slider.spec.ts screenshots the tooltip).
const sizes: SliderSize[] = ['sm', 'md', 'lg'];

// Figma Icons page: SpeakerHigh. Bland ships no icon pack; a project passes its own.
const Speaker = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7.5 15.75H3a.75.75 0 0 1-.75-.75V9A.75.75 0 0 1 3 8.25h4.5L14.25 3v18L7.5 15.75Z" />
    <path d="M7.5 8.25v7.5" />
    <path d="M18 10.02a3 3 0 0 1 0 3.96" />
    <path d="M20.78 7.5a6.75 6.75 0 0 1 0 9" />
  </svg>
);

// The demo's labels control: on (five), off, or a count.
const labelOptions = { true: true, false: false, '4': 4, '3': 3, '2': 2 } as const;
const labelsArg = (labels: unknown) => labelOptions[String(labels) as keyof typeof labelOptions];

export default {
  title: 'Slider',
  description:
    'Picks a number, or a range with two thumbs, by dragging along a track.',
  usage: [
    '`type="double"` picks a range; the value is then `[start, end]`.',
    'Name it with `aria-label` or `aria-labelledby`.',
    'Turn on `inputField` when people need an exact value. `labels` shows the scale under the track.',
    'Use `snap` to keep the thumbs on set values.',
    '`track="thick"` draws a heavier line. `track="inset"` draws a tray whose fill is the handle, with an `icon` at the start and the value at the end; `showValue` and `grip` turn those off.',
  ],
  whenToUse: [
    'People set a value where about right is good enough, such as volume or brightness.',
    'They pick a range, such as a price from and to (`type="double"`).',
  ],
  whenNotToUse: [
    'For an exact number, use TextInput.',
    'For a few set options, use SegmentedBar or RadioGroup.',
    'To show progress, use ProgressBar.',
  ],
  variants: {
    props: { type: ['single', 'double', 'inset'], size: ['sm', 'md', 'lg'], inputField: [false, true] },
    render: ({ type, size, inputField }) => (
      type === 'inset' ? (
        <>
          <Slider key="volume" track="inset" size={size} inputField={inputField} labels={false} icon={<Speaker />} defaultValue={52} aria-label="Volume" />
          <Slider key="brightness" track="inset" size={size} inputField={inputField} labels={false} grip={false} defaultValue={30} aria-label="Brightness" />
        </>
      ) : (
      <>
        {type === 'double' ? (
          <Slider key="price-range" type="double" size={size} inputField={inputField} defaultValue={[20, 60]} aria-label="Price range" />
        ) : (
          <Slider key="price" size={size} inputField={inputField} defaultValue={40} aria-label="Highest price" />
        )}
        {type === 'double' ? (
          <Slider key="hours-range" type="double" size={size} inputField={inputField} labels={false} defaultValue={[30, 80]} aria-label="Distance range" />
        ) : (
          <Slider key="hours" size={size} inputField={inputField} labels={false} defaultValue={70} aria-label="Longest distance" />
        )}
      </>
      )
    ),
  },
  components: ['Slider'],
  demo: {
    component: 'Slider',
    args: { type: 'single', track: 'thin', icon: false, showValue: true, grip: true, size: 'sm', labels: true, snap: false, inputField: false, tooltip: true, disabled: false, 'aria-label': 'Volume' },
    controls: {
      type: { kind: 'select', options: ['single', 'double'] },
      track: { kind: 'select', options: ['thin', 'thick', 'inset'] },
      icon: { kind: 'boolean' },
      showValue: { kind: 'boolean' },
      grip: { kind: 'boolean' },
      labels: { kind: 'select', options: Object.keys(labelOptions) },
      snap: { kind: 'boolean' },
      'aria-label': { kind: 'text' },
      value: false,
      defaultValue: false,
      formatOptions: false,
      name: false,
      thumbLabels: false,
    },
    needs: {
      type: { prop: 'track', value: ['thin', 'thick'] },
      icon: { prop: 'track', value: 'inset' },
      showValue: { prop: 'track', value: 'inset' },
      grip: { prop: 'track', value: 'inset' },
      tooltip: { prop: 'disabled', value: false },
      snap: { prop: 'disabled', value: false },
    },
    // The type changes the value's shape, so a new type starts a new slider.
    render: ({ type, labels, track, icon, ...args }) =>
      type === 'double' ? (
        <Slider key="double" {...args} type="double" track={track === 'inset' ? 'thin' : track} labels={labelsArg(labels)} defaultValue={[25, 75]} />
      ) : (
        <Slider key="single" {...args} track={track} icon={icon ? <Speaker /> : undefined} labels={labelsArg(labels)} defaultValue={50} />
      ),
    code: ({ labels, icon, ...args }) => ({
      ...args,
      icon: icon ? '<SpeakerHighIcon />' : undefined,
      labels: labelsArg(labels),
      defaultValue: args.type === 'double' ? [25, 75] : 50,
    }),
  },
  render: () => (
    <>
      <div className="pg-stack">
        <span className="pg-label"><code>type="single"</code>: <code>sm</code>, <code>md</code>, <code>lg</code></span>
        {sizes.map((size) => (
          <Slider key={size} size={size} defaultValue={50} aria-label={`Single ${size}`} />
        ))}
      </div>
      <div className="pg-stack">
        <span className="pg-label"><code>type="double"</code>: <code>sm</code>, <code>md</code>, <code>lg</code></span>
        {sizes.map((size) => (
          <Slider key={size} type="double" size={size} defaultValue={[25, 75]} aria-label={`Double ${size}`} />
        ))}
      </div>
      <div className="pg-stack">
        <span className="pg-label"><code>labels</code>: 4, 3, 2, <code>false</code>; an array with <code>formatOptions</code> (percent)</span>
        <Slider labels={4} defaultValue={35} aria-label="Four labels" />
        <Slider labels={3} defaultValue={70} aria-label="Three labels" />
        <Slider labels={2} defaultValue={0} aria-label="Two labels" />
        <Slider labels={false} defaultValue={100} aria-label="No labels" />
        <Slider
          min={0}
          max={1}
          step={0.05}
          labels={[0, 0.5, 1]}
          formatOptions={{ style: 'percent' }}
          defaultValue={0.4}
          aria-label="Opacity"
        />
      </div>
      <div className="pg-stack">
        <span className="pg-label"><code>inputField</code>: <code>single</code> at each size; <code>double</code>, with a field each side</span>
        {sizes.map((size) => (
          <Slider key={size} size={size} inputField defaultValue={50} aria-label={`Field ${size}`} />
        ))}
        <Slider type="double" inputField labels={3} defaultValue={[20, 80]} aria-label="Price" />
      </div>
      <div className="pg-stack">
        <span className="pg-label"><code>snap</code>: to the labels, and to an array of values</span>
        <Slider snap defaultValue={50} aria-label="Snap single" />
        <Slider type="double" snap labels={4} defaultValue={[0, 100]} aria-label="Snap range" />
        <Slider snap labels={3} inputField defaultValue={50} aria-label="Snap field" />
        <Slider snap={[0, 10, 20, 50, 100]} labels={[0, 10, 20, 50, 100]} defaultValue={20} aria-label="Snap array" />
      </div>
      <div className="pg-stack">
        <span className="pg-label"><code>track="thick"</code>: <code>sm</code>, <code>md</code>, <code>lg</code>, and a range</span>
        {sizes.map((size) => (
          <Slider key={size} track="thick" size={size} labels={false} defaultValue={60} aria-label={`Thick ${size}`} />
        ))}
        <Slider track="thick" type="double" size="md" labels={false} defaultValue={[25, 75]} aria-label="Thick range" />
      </div>
      <div className="pg-stack">
        <span className="pg-label"><code>track="inset"</code> with an <code>icon</code>: <code>sm</code>, <code>md</code>, <code>lg</code></span>
        {sizes.map((size) => (
          <Slider key={size} track="inset" size={size} icon={<Speaker />} labels={false} defaultValue={52} aria-label={`Inset ${size}`} />
        ))}
      </div>
      <div className="pg-stack">
        <span className="pg-label">Inset at 0, 12 and 100; without the icon, the value or the grip; with labels and a field; disabled</span>
        <Slider track="inset" size="md" icon={<Speaker />} labels={false} defaultValue={0} aria-label="Inset at 0" />
        <Slider track="inset" size="md" icon={<Speaker />} labels={false} defaultValue={12} aria-label="Inset at 12" />
        <Slider track="inset" size="md" icon={<Speaker />} labels={false} defaultValue={100} aria-label="Inset at 100" />
        <Slider track="inset" size="md" labels={false} defaultValue={40} aria-label="Inset, no icon" />
        <Slider track="inset" size="md" icon={<Speaker />} showValue={false} labels={false} defaultValue={40} aria-label="Inset, no value" />
        <Slider track="inset" size="md" icon={<Speaker />} grip={false} labels={false} defaultValue={40} aria-label="Inset, no grip" />
        <Slider track="inset" size="md" icon={<Speaker />} labels={3} inputField defaultValue={60} aria-label="Inset, labels and field" />
        <Slider track="inset" size="md" icon={<Speaker />} labels={false} disabled defaultValue={40} aria-label="Inset, disabled" />
      </div>
      <div className="pg-stack">
        <span className="pg-label"><code>disabled</code></span>
        <Slider disabled defaultValue={50} aria-label="Disabled single" />
        <Slider type="double" disabled inputField labels={3} defaultValue={[25, 75]} aria-label="Disabled double" />
      </div>
      <div className="pg-stack">
        <span className="pg-label">Keyboard focus: the ring shows when people tab to it (turned on here to show it)</span>
        <div className="pg-focus">
          <Slider size="md" defaultValue={50} labels={false} aria-label="Focused" />
        </div>
        <div className="pg-focus">
          <Slider track="inset" size="md" icon={<Speaker />} defaultValue={50} labels={false} aria-label="Focused inset" />
        </div>
      </div>
    </>
  ),
} satisfies Story;
