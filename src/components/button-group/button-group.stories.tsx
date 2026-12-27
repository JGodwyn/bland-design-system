import type { Story } from '../../../playground/story';
import { CaretDownIcon, CaretLeftIcon, CaretRightIcon, MinusIcon, PlusIcon } from '../../icons';
import { Button, type ButtonSize, type ButtonType } from '../button/Button';
import { IconButton } from '../button/IconButton';
import { Menu } from '../menu/Menu';
import { ButtonGroup, ButtonGroupSeparator } from './ButtonGroup';

const types: ButtonType[] = ['stroke', 'primary', 'secondary', 'ghost'];
const sizes: ButtonSize[] = ['xs', 'sm', 'md', 'lg'];
const moreItems = [
  { id: 'schedule', label: 'Schedule send' },
  { id: 'draft', label: 'Save as draft' },
];

export default {
  title: 'Button Group',
  description:
    'Related buttons attached into one control: edge to edge, one outline, only the outer corners round. Use it for a set of actions on the same thing, or for a split button: an action plus a caret that opens a Menu of related actions.',
  usage: [
    'Give every button in a group the same `type`; set `size` on the group, not on each button.',
    'Name the group with `aria-label` (`role="group"` is set for you).',
    'For a split button, put an IconButton with `CaretDownIcon` inside a Menu as the last item.',
    'Ghost buttons have no edge, so put a `ButtonGroupSeparator` between them; stroke and filled buttons need none.',
  ],
  whenToUse: [
    'Two to four actions work on the same thing and belong together.',
    'One action is the usual choice and a few related ones sit behind a caret (a split button).',
  ],
  whenNotToUse: [
    'To pick one option out of several, use SegmentedBar or PillTabs.',
    'For a main action and a way out, such as Save and Cancel, use separate Buttons.',
    'For more than four actions, use Menu.',
  ],
  variants: {
    props: { type: ['stroke', 'primary', 'secondary', 'ghost'], size: ['md', 'lg', 'sm', 'xs'] },
    render: ({ type, size }) => (
      <>
        <ButtonGroup size={size} aria-label="Message actions">
          <Button type={type}>Archive</Button>
          {type === 'ghost' && <ButtonGroupSeparator />}
          <Button type={type}>Report</Button>
          {type === 'ghost' && <ButtonGroupSeparator />}
          <Button type={type}>Snooze</Button>
        </ButtonGroup>
        <ButtonGroup size={size} aria-label="Send">
          <Button type={type}>Send</Button>
          {type === 'ghost' && <ButtonGroupSeparator />}
          <Menu items={moreItems} aria-label="More ways to send" placement="bottom-end">
            <IconButton type={type} icon={<CaretDownIcon />} aria-label="More ways to send" />
          </Menu>
        </ButtonGroup>
      </>
    ),
  },
  components: ['ButtonGroup', 'ButtonGroupSeparator'],
  demo: {
    component: 'ButtonGroup',
    args: { orientation: 'horizontal', size: 'md', type: 'stroke', split: false, separator: true, 'aria-label': 'Message actions' },
    controls: {
      type: { kind: 'select', options: ['primary', 'secondary', 'ghost', 'stroke'] },
      split: { kind: 'boolean' },
      separator: { kind: 'boolean' },
    },
    needs: {
      separator: { prop: 'type', value: 'ghost' },
    },
    render: ({ type, split, separator, ...args }) => (
      <ButtonGroup {...(args as object)}>
        <Button type={type}>Archive</Button>
        {type === 'ghost' && separator && <ButtonGroupSeparator />}
        <Button type={type}>Report</Button>
        {type === 'ghost' && separator && <ButtonGroupSeparator />}
        {split ? (
          <Menu items={moreItems} aria-label="More actions" placement="bottom-end">
            <IconButton type={type} icon={<CaretDownIcon />} aria-label="More actions" />
          </Menu>
        ) : (
          <Button type={type}>Snooze</Button>
        )}
      </ButtonGroup>
    ),
    code: ({ type: _type, split: _split, separator: _separator, ...args }) => args,
  },
  render: () => (
    <>
      {types.map((type) => (
        <div key={type} className="pg-stack">
          <span className="pg-label">
            <code>type="{type}"</code> buttons: three, then a split button
            {type === 'ghost' && <>, with a <code>ButtonGroupSeparator</code> between the buttons</>}
          </span>
          <div className="pg-row">
            <ButtonGroup aria-label={`Message actions (${type})`}>
              <Button type={type}>Archive</Button>
              {type === 'ghost' && <ButtonGroupSeparator />}
              <Button type={type}>Report</Button>
              {type === 'ghost' && <ButtonGroupSeparator />}
              <Button type={type}>Snooze</Button>
            </ButtonGroup>
            <ButtonGroup aria-label={`Send (${type})`}>
              <Button type={type}>Send</Button>
              {type === 'ghost' && <ButtonGroupSeparator />}
              <Menu items={moreItems} aria-label={`More send options (${type})`} placement="bottom-end">
                <IconButton type={type} icon={<CaretDownIcon />} aria-label={`More send options (${type})`} />
              </Menu>
            </ButtonGroup>
          </div>
        </div>
      ))}

      <div className="pg-stack">
        <span className="pg-label"><code>size</code>: <code>xs</code>, <code>sm</code>, <code>md</code> (the buttons' default), <code>lg</code></span>
        {sizes.map((size) => (
          <ButtonGroup key={size} size={size} aria-label={`Zoom (${size})`}>
            <IconButton type="stroke" icon={<MinusIcon />} aria-label="Zoom out" />
            <Button type="stroke">100%</Button>
            <IconButton type="stroke" icon={<PlusIcon />} aria-label="Zoom in" />
          </ButtonGroup>
        ))}
      </div>

      <div className="pg-stack">
        <span className="pg-label">A <code>ButtonGroupSeparator</code> is as long as the button's icon: <code>icon/xs</code>, <code>sm</code>, <code>md</code>, <code>lg</code></span>
        {sizes.map((size) => (
          <ButtonGroup key={size} size={size} aria-label={`Message actions (ghost, ${size})`}>
            <Button type="ghost">Archive</Button>
            <ButtonGroupSeparator />
            <Button type="ghost">Report</Button>
            <ButtonGroupSeparator />
            <Button type="ghost">Snooze</Button>
          </ButtonGroup>
        ))}
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>orientation="vertical"</code>: the buttons take the widest one's width</span>
        <div className="pg-row" data-testid="vertical-row">
          <ButtonGroup orientation="vertical" aria-label="Zoom (vertical)">
            <IconButton type="stroke" icon={<PlusIcon />} aria-label="Zoom in" />
            <IconButton type="stroke" icon={<MinusIcon />} aria-label="Zoom out" />
          </ButtonGroup>
          <ButtonGroup orientation="vertical" size="sm" aria-label="Sort (vertical, stroke)">
            <Button type="stroke">Newest first</Button>
            <Button type="stroke">Oldest</Button>
            <Button type="stroke">Name</Button>
          </ButtonGroup>
          <ButtonGroup orientation="vertical" size="sm" aria-label="Sort (vertical, primary)">
            <Button>Newest first</Button>
            <Button>Oldest</Button>
            <Button>Name</Button>
          </ButtonGroup>
          <ButtonGroup orientation="vertical" size="sm" aria-label="Sort (vertical, ghost)">
            <Button type="ghost">Newest first</Button>
            <ButtonGroupSeparator />
            <Button type="ghost">Oldest</Button>
            <ButtonGroupSeparator />
            <Button type="ghost">Name</Button>
          </ButtonGroup>
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Nested groups sit <code>space-sm</code> apart</span>
        <ButtonGroup size="sm" aria-label="Pages">
          <ButtonGroup aria-label="Previous and next">
            <IconButton type="stroke" icon={<CaretLeftIcon />} aria-label="Previous page" />
            <IconButton type="stroke" icon={<CaretRightIcon />} aria-label="Next page" />
          </ButtonGroup>
          <ButtonGroup aria-label="Page">
            <Button type="stroke">1</Button>
            <Button type="stroke">2</Button>
            <Button type="stroke">3</Button>
          </ButtonGroup>
        </ButtonGroup>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>disabled</code> buttons dim their label and icon only; a stroke button keeps its border, so the outline stays whole</span>
        <div className="pg-row" data-testid="disabled-row">
          <ButtonGroup aria-label="Message actions (disabled stroke)">
            <Button type="stroke" disabled>Archive</Button>
            <Button type="stroke">Report</Button>
            <Button type="stroke" disabled>Snooze</Button>
            <Button type="stroke">Share</Button>
          </ButtonGroup>
          <ButtonGroup aria-label="Message actions (disabled primary)">
            <Button>Archive</Button>
            <Button disabled>Report</Button>
            <Button>Snooze</Button>
          </ButtonGroup>
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Keyboard focus: the focused button rises above its neighbours (turned on here to show it)</span>
        <div className="pg-row pg-focus">
          <ButtonGroup aria-label="Message actions (focused)">
            <Button type="stroke">Archive</Button>
            <Button type="stroke">Report</Button>
          </ButtonGroup>
        </div>
      </div>
    </>
  ),
} satisfies Story;
