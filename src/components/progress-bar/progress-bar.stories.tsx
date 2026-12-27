import { useState, type CSSProperties } from 'react';
import type { Story } from '../../../playground/story';
import { Button } from '../button/Button';
import { ProgressBar, type ProgressBarSize, type ProgressBarStatus, type ProgressBarValuePlacement } from './ProgressBar';

const sizes: ProgressBarSize[] = ['sm', 'md', 'lg', 'xl'];
const placements: ProgressBarValuePlacement[] = ['end', 'inside', 'after', 'bubble'];
const values = [0, 25, 50, 75, 100];

/** Steps the value by a quarter and the status through default, success and danger, so the motion can be seen and tested. */
function Stepper() {
  const [value, setValue] = useState(25);
  const [status, setStatus] = useState<ProgressBarStatus>('default');
  const next = { default: 'success', success: 'danger', danger: 'default' } as const;
  return (
    <div className="pg-stack" data-testid="stepper" style={{ paddingTop: 'var(--space-xl)' }}>
      {/* Room for the bubble when the row wraps. */}
      <div className="pg-row" style={{ rowGap: 'var(--space-3xl)' }}>
        <ProgressBar label="Uploading" value={value} status={status} onCancel={() => {}} />
        <ProgressBar aria-label="Uploading, value inside" size="lg" valuePlacement="inside" value={value} status={status} />
        <ProgressBar aria-label="Uploading, value in a bubble" size="md" valuePlacement="bubble" value={value} status={status} />
        <ProgressBar aria-label="Uploading, in segments" segments={4} value={value} status={status} />
      </div>
      <div className="pg-row">
        <Button size="sm" type="secondary" onClick={() => setValue((v) => (v >= 100 ? 0 : v + 25))}>
          Step
        </Button>
        <Button size="sm" type="secondary" onClick={() => setStatus((s) => next[s])}>
          Next status
        </Button>
      </div>
    </div>
  );
}

export default {
  title: 'Progress-bar',
  description:
    'Shows how far a task has come, such as an upload or an import.',
  usage: [
    'Pass `value` from 0 to 100, or set your own `min` and `max`. Leave it out while you don\'t know how long the task takes.',
    'Pick a `size` (default `sm`), or set `--bland-progress-height` to any token.',
    'Place the value with `valuePlacement`, split the bar with `segments`, and set `meter` for an amount against a limit, such as storage used.',
    'Set `status` to `success` or `danger` when the task ends.',
    'Give it a `label`, or an `aria-label`. Add `onCancel` when people can stop the task.',
  ],
  whenToUse: [
    'A task takes a while and you know how far along it is, such as an upload or an import.',
    'People may want to stop it (`onCancel`).',
  ],
  whenNotToUse: [
    'For a small wait inside a button or a row, use Spinner.',
    'While a page or a card loads, use Skeleton.',
    'For the steps of a flow, use ProgressWizard.',
  ],
  variants: {
    props: { size: ['sm', 'md', 'lg', 'xl'], status: ['default', 'success', 'danger'] },
    render: ({ size, status }) => (
      <>
        <ProgressBar label="Uploading photos" size={size} status={status} value={status === 'success' ? 100 : 40} />
        <ProgressBar label="Importing contacts" size={size} status={status} value={status === 'success' ? 100 : 80} helperText={status === 'danger' ? 'The connection was lost' : '1,240 of 1,550 rows'} onCancel={() => {}} />
      </>
    ),
  },
  components: ['ProgressBar'],
  demo: {
    component: 'ProgressBar',
    args: { label: 'Uploading', value: 40, size: 'sm', status: 'default', valuePlacement: 'end', segments: 'none', meter: false, helperText: '', cancel: false },
    controls: { showValue: false, label: { kind: 'text' }, segments: { kind: 'select', options: ['none', '3', '4', '5'] }, helperText: { kind: 'text' }, cancel: { kind: 'boolean' }, onCancel: false },
    needs: {
      cancelLabel: { prop: 'cancel', value: true },
    },
    render: ({ cancel, helperText, segments, ...args }) => (
      <ProgressBar
        {...(args as { label: string; value: number })}
        segments={segments === 'none' ? undefined : Number(segments)}
        helperText={helperText || undefined}
        onCancel={cancel ? () => {} : undefined}
      />
    ),
    code: ({ cancel, helperText, segments, ...args }) => ({
      ...args,
      ...(segments !== 'none' ? { segments: Number(segments) } : {}),
      ...(helperText ? { helperText } : {}),
      ...(cancel ? { onCancel: '{() => {}}' } : {}),
    }),
  },
  render: () => (
    <>
      {sizes.map((size) => (
        <div key={size} className="pg-stack">
          <span className="pg-label"><code>size="{size}"</code>: 0, 25, 50, 75 and 100%</span>
          {values.map((value) => (
            <ProgressBar key={value} size={size} value={value} aria-label={`Progress ${size} ${value}`} />
          ))}
        </div>
      ))}

      <div className="pg-stack">
        <span className="pg-label">Any height: <code>--bland-progress-height</code> set to <code>var(--space-lg)</code> and <code>var(--space-2xl)</code></span>
        <div className="pg-row">
          <ProgressBar value={40} aria-label="Custom height 16" style={{ '--bland-progress-height': 'var(--space-lg)' } as CSSProperties} />
          <ProgressBar value={40} valuePlacement="inside" aria-label="Custom height 32" style={{ '--bland-progress-height': 'var(--space-2xl)' } as CSSProperties} />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>valuePlacement</code>: <code>end</code>, <code>inside</code>, <code>after</code> and <code>bubble</code> (inside and after on <code>lg</code>; on <code>sm</code> those two fall back to the end)</span>
        {placements.map((placement) => (
          // The bubble takes no room: give it some above the bar.
          <div key={placement} className="pg-row" style={placement === 'bubble' ? { paddingTop: 'var(--space-xl)' } : undefined}>
            {[4, 40, 97].map((value) => (
              <ProgressBar
                key={value}
                size={placement === 'inside' || placement === 'after' ? 'lg' : 'sm'}
                valuePlacement={placement}
                value={value}
                aria-label={`Placement ${placement} ${value}`}
              />
            ))}
          </div>
        ))}
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>valuePlacement="inside"</code> on <code>sm</code> falls back to the end</span>
        <ProgressBar valuePlacement="inside" value={40} aria-label="Placement fallback sm" />
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>segments</code>: 4 segments at 25 and 30%, 5 at 100%, 3 on <code>lg</code></span>
        <div className="pg-row">
          <ProgressBar segments={4} value={25} aria-label="Segments 25" />
          <ProgressBar segments={4} value={30} aria-label="Segments 30" />
        </div>
        <div className="pg-row">
          <ProgressBar segments={5} value={100} aria-label="Segments 100" />
          <ProgressBar segments={3} size="lg" value={50} aria-label="Segments lg" />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Indeterminate: no <code>value</code></span>
        <div className="pg-row">
          <ProgressBar label="Preparing files" />
          <ProgressBar size="lg" aria-label="Indeterminate lg" />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>meter</code>: an amount against a limit, with your own <code>status</code></span>
        <div className="pg-row">
          <ProgressBar meter value={46} max={50} label="Storage" helperText="46 of 50 GB used" status="danger" />
          <ProgressBar meter value={12} max={50} label="Storage used" helperText="12 of 50 GB used" />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>status</code>: <code>success</code> and <code>danger</code></span>
        {sizes.map((size) => (
          <div key={size} className="pg-row">
            <ProgressBar size={size} status="success" value={100} label="Upload" helperText="Upload complete" />
            <ProgressBar size={size} status="danger" value={100} label="Upload" helperText="Upload failed" />
          </div>
        ))}
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>label</code>, <code>helperText</code>, <code>valuePlacement="none"</code>, and any value</span>
        <div className="pg-row">
          <ProgressBar value={62} label="Installing updates" helperText="About 2 minutes left" />
          <ProgressBar value={62} valuePlacement="none" label="No value" />
          <ProgressBar value={3} label="Just started" />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>onCancel</code>: a cancel button after the tray</span>
        <div className="pg-row">
          {sizes.map((size) => (
            <ProgressBar key={size} size={size} value={50} label="Uploading" onCancel={() => {}} />
          ))}
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Keyboard focus on the cancel button (turned on here to show it)</span>
        <div className="pg-row pg-focus">
          <ProgressBar value={50} label="Uploading" onCancel={() => {}} />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Try it: the fill moves between values, and status changes fade (success fills the bar)</span>
        <Stepper />
      </div>
    </>
  ),
} satisfies Story;
