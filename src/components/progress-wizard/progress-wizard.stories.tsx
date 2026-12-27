import type { Story } from '../../../playground/story';
import {
  ProgressWizard,
  type ProgressWizardLayout,
  type ProgressWizardStep,
  type ProgressWizardStyle,
} from './ProgressWizard';

const layouts: ProgressWizardLayout[] = ['inline', 'centered', 'stacked'];
const styles: ProgressWizardStyle[] = ['bar', 'connector'];

const fiveSteps: ProgressWizardStep[] = [
  { title: 'Account', description: 'Your details' },
  { title: 'Company', description: 'Your team' },
  { title: 'Plan', description: 'Pick a plan' },
  { title: 'Payment', description: 'Card details' },
  { title: 'Done', description: 'Start using it' },
];

const stepsOf = (count: number) => fiveSteps.slice(0, count);

/** The demo's steps, with or without their descriptions. */
const demoSteps = (count: number, description: boolean) =>
  stepsOf(count).map((step) => (description ? step : { title: step.title }));

export default {
  title: 'Progress-wizard',
  description:
    'Shows the steps of a multi-step flow and where people are in it. It shows progress only; it isn\'t navigation.',
  usage: [
    'Pass `steps` and the `current` step\'s index; the steps before it show as done. Set `current` to `steps.length` when every step is done.',
    '`layout` and `style` set how the steps are drawn. `fill` stretches them across the container.',
    '`orientation="vertical"` stacks the steps top to bottom (a checkout or onboarding list down the side of a page); `auto` is vertical on phones and horizontal from 768px.',
    'Keep step titles to a word or two.',
  ],
  whenToUse: [
    'A flow has three to five steps, such as a checkout or a sign-up.',
    'Knowing how much is left helps people finish.',
  ],
  whenNotToUse: [
    'For one task with a known length, use ProgressBar.',
    'For views people can open in any order, use SectionTabs.',
    'For where a page sits in a site, use Breadcrumb.',
  ],
  variants: {
    props: { style: ['bar', 'connector'], layout: ['inline', 'centered', 'stacked'], orientation: ['horizontal', 'vertical'] },
    render: ({ style, layout, orientation }) => (
      <ProgressWizard style={style} layout={layout} orientation={orientation} steps={stepsOf(4)} current={1} aria-label="Example sign-up" />
    ),
  },
  components: ['ProgressWizard'],
  demo: {
    component: 'ProgressWizard',
    args: { steps: 3, current: 1, description: true, orientation: 'horizontal', layout: 'inline', style: 'bar', disabled: false },
    controls: {
      steps: { kind: 'select', options: ['2', '3', '4', '5'] },
      current: { kind: 'select', options: ['0', '1', '2', '3', '4', '5'] },
      // Figma's 👀 Description: in code, a step with or without its `description`.
      description: { kind: 'boolean' },
      progressLabels: false,
    },
    needs: {
      fill: { prop: 'orientation', value: ['auto', 'horizontal'] },
      layout: { prop: 'orientation', value: ['auto', 'horizontal'] },
    },
    render: ({ steps, current, description, ...args }) => (
      <ProgressWizard
        {...args}
        steps={demoSteps(Number(steps), description)}
        current={Number(current)}
        aria-label="Sign-up progress"
      />
    ),
    code: ({ steps, current, description, ...args }) => ({
      ...args,
      current: Number(current),
      steps: demoSteps(Number(steps), description),
    }),
  },
  render: () => (
    <>
      {styles.map((style) => (
        <div key={style} className="pg-stack">
          <span className="pg-label"><code>style="{style}"</code>: layouts <code>inline</code>, <code>centered</code>, <code>stacked</code></span>
          {layouts.map((layout) => (
            <ProgressWizard
              key={layout}
              layout={layout}
              style={style}
              steps={fiveSteps}
              current={1}
              aria-label={`${layout} ${style}`}
            />
          ))}
        </div>
      ))}

      <div className="pg-stack">
        <span className="pg-label">2, 3 and 4 steps; every step done (<code>current</code> set to <code>steps.length</code>)</span>
        <ProgressWizard steps={stepsOf(2)} current={1} aria-label="Two steps" />
        <ProgressWizard steps={stepsOf(3)} current={1} style="connector" layout="centered" aria-label="Three steps" />
        <ProgressWizard steps={stepsOf(4)} current={4} style="connector" aria-label="All done" />
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>disabled</code>: every step, both styles</span>
        {styles.map((style) => (
          <ProgressWizard
            key={style}
            style={style}
            layout={style === 'bar' ? 'inline' : 'centered'}
            steps={stepsOf(3)}
            current={1}
            disabled
            aria-label={`Disabled ${style}`}
          />
        ))}
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>fill</code>: the steps share the container's width</span>
        {styles.map((style) => (
          <div key={style} style={{ width: 960, maxWidth: '100%' }}>
            <ProgressWizard fill style={style} steps={stepsOf(3)} current={1} aria-label={`Fill ${style}`} />
          </div>
        ))}
      </div>

      <div className="pg-stack">
        <span className="pg-label">A long title in an <code>inline</code> <code>connector</code> step ends in an ellipsis, so the line stays visible</span>
        <ProgressWizard
          style="connector"
          steps={[{ title: 'Billing and shipping address' }, { title: 'Payment' }, { title: 'Review' }]}
          current={0}
          aria-label="Long title"
        />
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>orientation="vertical"</code>: <code>bar</code> and <code>connector</code>, then disabled and every step done</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3xl)', alignItems: 'flex-start' }}>
          {styles.map((style) => (
            <div key={style} style={{ width: 256 }}>
              <ProgressWizard orientation="vertical" style={style} steps={fiveSteps} current={1} aria-label={`Vertical ${style}`} />
            </div>
          ))}
          <div style={{ width: 256 }}>
            <ProgressWizard orientation="vertical" style="connector" steps={stepsOf(3)} current={1} disabled aria-label="Vertical disabled" />
          </div>
          <div style={{ width: 256 }}>
            <ProgressWizard orientation="vertical" style="connector" steps={stepsOf(3)} current={3} aria-label="Vertical complete" />
          </div>
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Vertical titles and descriptions wrap; the marker stays on the title's first line</span>
        <div style={{ width: 200 }}>
          <ProgressWizard
            orientation="vertical"
            style="connector"
            steps={[
              { title: 'Billing and shipping address', description: 'Where we send the invoice and the parcel' },
              { title: 'Payment' },
              { title: 'Review' },
            ]}
            current={0}
            aria-label="Vertical long title"
          />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>orientation="auto"</code>: vertical below 768px, horizontal from there (resize the window)</span>
        <ProgressWizard orientation="auto" style="connector" layout="centered" steps={stepsOf(4)} current={1} aria-label="Auto wizard (centered)" />
        <ProgressWizard orientation="auto" style="connector" steps={stepsOf(4)} current={1} aria-label="Auto wizard (inline)" />
        <ProgressWizard orientation="auto" style="bar" layout="stacked" steps={stepsOf(4)} current={1} aria-label="Auto wizard (stacked, bar)" />
      </div>

      <div className="pg-stack">
        <span className="pg-label">Without descriptions</span>
        <ProgressWizard
          steps={stepsOf(4).map(({ title }) => ({ title }))}
          current={2}
          style="connector"
          aria-label="Titles only"
        />
      </div>
    </>
  ),
} satisfies Story;
