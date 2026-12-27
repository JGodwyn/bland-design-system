import type { Story } from '../../../playground/story';
import { ScrollArea } from './ScrollArea';

const rows = Array.from({ length: 24 }, (_, i) => `Row ${i + 1}`);

export default {
  title: 'Scroll area',
  description:
    'A scrolling container with an edge fade and a scrollbar that shows only while it scrolls. Every scrolling part of Bland\'s components uses it.',
  usage: [
    'Use it for any area of your own that scrolls: `axis="y"` (the default) or `axis="x"`.',
    'Use `fadeSize="sm"` in compact areas such as menus.',
  ],
  whenToUse: [
    'A part of your own layout has a fixed size and its content can be longer, such as a panel or a feed.',
    'A row of items runs past the side on small screens (`axis="x"`).',
  ],
  whenNotToUse: [
    'For the page itself, let the browser scroll it.',
    'For text that is cut short on one line, end it in an ellipsis.',
    'Inside Bland components that scroll, such as Menu or Modal: they already have it.',
  ],
  variants: {
    props: { axis: ['y', 'x'], fadeSize: ['md', 'sm'] },
    render: ({ axis, fadeSize }) => (
      <ScrollArea key={axis} axis={axis} fadeSize={fadeSize} viewportProps={{ tabIndex: 0, role: 'group', 'aria-label': 'Example rows' }} style={{ width: 'min(320px, 100%)', height: axis === 'x' ? undefined : 240, border: 'var(--stroke-sm) solid var(--border-subtle)', borderRadius: 'var(--rad-md)' }}>
        <div style={{ display: 'flex', flexDirection: axis === 'x' ? 'row' : 'column', gap: 'var(--space-sm)', padding: 'var(--space-lg)', width: axis === 'x' ? 'max-content' : undefined }}>
          {rows.map((r) => (
            <span key={r} style={{ padding: 'var(--space-xs) var(--space-sm)', background: 'var(--surface-200)', borderRadius: 'var(--rad-sm)' }}>
              {r}
            </span>
          ))}
        </div>
      </ScrollArea>
    ),
  },
  components: ['ScrollArea'],
  demo: {
    component: 'ScrollArea',
    args: { axis: 'y', fadeSize: 'md', scrollbar: true },
    controls: { viewportProps: false },
    render: ({ axis, fadeSize, scrollbar }) => (
      <ScrollArea axis={axis} fadeSize={fadeSize} scrollbar={scrollbar} viewportProps={{ tabIndex: 0, role: 'group', 'aria-label': 'Rows' }} style={{ width: 'min(320px, 100%)', height: 200, border: 'var(--stroke-sm) solid var(--border-subtle)', borderRadius: 'var(--rad-md)' }}>
        <div style={{ display: 'flex', flexDirection: axis === 'x' ? 'row' : 'column', gap: 'var(--space-sm)', padding: 'var(--space-lg)', width: axis === 'x' ? 'max-content' : undefined }}>
          {rows.map((r) => (
            <span key={r} style={{ padding: 'var(--space-xs) var(--space-sm)', background: 'var(--surface-200)', borderRadius: 'var(--rad-sm)' }}>{r}</span>
          ))}
        </div>
      </ScrollArea>
    ),
  },
  render: () => (
    <>
      <div className="pg-stack">
        <span className="pg-label"><code>axis="y"</code>, overflowing</span>
        <ScrollArea style={{ height: 240, border: 'var(--stroke-sm) solid var(--border-subtle)', borderRadius: 'var(--rad-md)' }} data-testid="scroll-y" viewportProps={{ tabIndex: 0, 'aria-label': 'Rows' }}>
          <ul style={{ margin: 0, padding: 'var(--space-sm) var(--space-lg)', listStyle: 'none' }}>
            {rows.map((r) => (
              <li key={r} style={{ padding: 'var(--space-xs) 0' }}>{r}</li>
            ))}
          </ul>
        </ScrollArea>
      </div>
      <div className="pg-stack">
        <span className="pg-label"><code>axis="x"</code> with <code>fadeSize="sm"</code></span>
        <ScrollArea axis="x" fadeSize="sm" style={{ border: 'var(--stroke-sm) solid var(--border-subtle)', borderRadius: 'var(--rad-md)' }} data-testid="scroll-x" viewportProps={{ tabIndex: 0, 'aria-label': 'Chips' }}>
          <div style={{ display: 'flex', gap: 'var(--space-sm)', padding: 'var(--space-lg)', width: 'max-content' }}>
            {rows.map((r) => (
              <span key={r} style={{ padding: 'var(--space-xs) var(--space-sm)', background: 'var(--surface-200)', borderRadius: 'var(--rad-sm)' }}>{r}</span>
            ))}
          </div>
        </ScrollArea>
      </div>
      <div className="pg-stack">
        <span className="pg-label">Content that fits: no scrollbar, no fade</span>
        <ScrollArea style={{ height: 120, border: 'var(--stroke-sm) solid var(--border-subtle)', borderRadius: 'var(--rad-md)' }} data-testid="scroll-fits">
          <p style={{ margin: 0, padding: 'var(--space-lg)' }}>Short content.</p>
        </ScrollArea>
      </div>
    </>
  ),
} satisfies Story;
