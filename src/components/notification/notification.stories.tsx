import type { Story } from '../../../playground/story';
import { Button } from '../button/Button';
import { CountdownContext } from '../message/countdown';
import { Toaster, useToaster, type NotifyOptions } from '../toast/Toaster';
import { Notification, type NotificationOrientation, type NotificationStatus } from './Notification';

const statuses: NotificationStatus[] = ['info', 'danger', 'success', 'warning'];

/**
 * Figma's actions: a primary Button, then a stroke one; xs on horizontal, md on vertical.
 * The stroke Button's emotion follows what it does (brand, danger for a destructive action), not the status (Godwin 2026-12-02).
 */
function actionsFor(orientation: NotificationOrientation, count: number, emotion: 'brand' | 'danger' = 'brand') {
  const size = orientation === 'vertical' ? 'md' : 'xs';
  return count === 0 ? undefined : (
    <>
      <Button size={size}>View</Button>
      {count > 1 && (
        <Button size={size} type="stroke" emotion={emotion}>
          {emotion === 'danger' ? 'Delete' : 'Undo'}
        </Button>
      )}
    </>
  );
}

const stamp = <time dateTime="2026-10-18T09:41">9:41 AM</time>;

/** The demo: the notification as the controls set it, and a button that shows the same one on the screen. The preview itself does not close. */
function OnScreen({ message, options }: { message: string; options: NotifyOptions }) {
  const { notify } = useToaster();
  const { actions, duration: _duration, ...look } = options;
  return (
    <div className="pg-stack" style={{ alignItems: 'center', gap: 'var(--space-2xl)', maxWidth: '100cqi' }}>
      <Notification {...look} actions={typeof actions === 'function' ? actions(() => {}) : actions} onClose={() => {}}>
        {message}
      </Notification>
      <Button size="sm" type="stroke" onClick={() => notify(message, options)}>
        Show on screen
      </Button>
    </div>
  );
}

const messages: { status: NotificationStatus; title: string; text: string }[] = [
  { status: 'info', title: 'Invitation sent', text: 'Ada will get an email with a link to join.' },
  { status: 'success', title: 'Draft saved', text: 'Your changes are saved as a draft.' },
  { status: 'warning', title: 'Storage almost full', text: 'You have used 9.2 of 10 GB. Delete old drafts to make room.' },
  { status: 'danger', title: 'Upload failed', text: 'report-final.pdf is larger than 20 MB.' },
];
let next = 0;

/** Buttons that show notifications on the screen, for the Variants section and tests/notification.spec.ts. */
function Triggers() {
  const { notify } = useToaster();
  const one = (duration?: null) => {
    const { status, title, text } = messages[next++ % messages.length]!;
    notify(text, { status, title, orientation: 'vertical', duration });
  };
  return (
    <div className="pg-row">
      <Button type="secondary" size="sm" onClick={() => one()}>
        Show one
      </Button>
      <Button type="secondary" size="sm" onClick={() => one(null)}>
        Show one that stays
      </Button>
      <Button
        type="secondary"
        size="sm"
        onClick={() =>
          notify('The file is in the bin for 30 days.', {
            title: 'File deleted',
            orientation: 'vertical',
            status: 'success',
            actions: (dismiss) => <Button onClick={dismiss}>Undo</Button>,
          })
        }
      >
        Show one with an action
      </Button>
    </div>
  );
}

export default {
  title: 'Notification',
  description:
    'A message that floats over the page to report the result of an action or a system event, with an optional title, timestamp and actions. The ring around its close button counts down to when it leaves.',
  usage: [
    'Wrap your app in `Toaster`, then show one with `useToaster().notify()`. The newest sits in front of the others; hover or tab to the stack to spread it out.',
    '`position` on the `Toaster` places the stack, and `from` sets the direction notifications move in from.',
    'The countdown only runs while someone is on the page. It pauses while they are in another tab or window, hover the stack or tab into it.',
    '`closePlacement` moves the close button above, below or beside (`start`, `end`) the card. `none` hides it, and the countdown ring with it.',
    'Set `duration: null` when someone has to act on the message, so it stays until they close it.',
    '`status` sets the icon and colors. `colored` (on by default) tints the surface.',
    'Add up to two `actions`: a primary Button, then a `stroke` Button whose emotion follows what it does (`brand`, or `danger` for a destructive action), not the status. Add a `timestamp` when the time matters.',
  ],
  whenToUse: [
    'Something finished or failed while people were busy elsewhere on the page, such as an upload.',
    'News from outside the page that people may want to open, such as an invitation or a new message.',
    'The message needs a title, a time or up to two `actions`.',
  ],
  whenNotToUse: [
    'For a short confirmation with no title, actions or close button, use Toast.',
    'For a message that stays in place on the page, use Banner.',
    'For feedback on one field or element, use Alert.',
    'When people must decide before they go on, use Modal.',
  ],
  variants: {
    props: { colored: [true, false], orientation: ['vertical', 'horizontal'] },
    height: 480,
    render: ({ colored, orientation }) => (
      <>
        <Notification status="info" colored={colored} orientation={orientation} title={orientation === 'vertical' ? 'Invitation sent' : undefined} onClose={() => {}}>
          Ada will get an email with a link to join.
        </Notification>
        <Notification status="danger" colored={colored} orientation={orientation} title={orientation === 'vertical' ? 'Upload failed' : undefined} onClose={() => {}}>
          report-final.pdf is larger than 20 MB.
        </Notification>
      </>
    ),
  },
  components: ['Notification', 'Toaster'],
  demo: {
    component: 'Notification',
    args: {
      children: 'Notifications float on the screen',
      title: 'Notification title',
      status: 'info',
      orientation: 'vertical',
      colored: true,
      timestamp: '9:41 AM',
      actions: 'none',
      icon: true,
      position: 'bottom-end',
      from: 'auto',
      countdown: true,
      closePlacement: 'top-end',
    },
    controls: {
      children: { kind: 'text' },
      title: { kind: 'text' },
      timestamp: { kind: 'text' },
      actions: { kind: 'select', options: ['none', 'one', 'two'] },
      icon: { kind: 'boolean' },
      position: { kind: 'select', options: ['top-start', 'top', 'top-end', 'bottom-start', 'bottom', 'bottom-end'] },
      from: { kind: 'select', options: ['auto', 'top', 'bottom', 'start', 'end'] },
      countdown: { kind: 'boolean' },
      onClose: false,
      closeLabel: false,
    },
    needs: {
      orientation: {
        when: ({ actions, title }) => actions !== 'none' || title === '',
        note: 'Looks the same both ways with a `title` and no `actions`.',
      },
    },
    render: ({ children, actions, title, timestamp, position, from, countdown, ...look }) => (
      <Toaster position={position} from={from === 'auto' ? undefined : from}>
        <OnScreen
          message={children}
          options={{
            ...look,
            title: title === '' ? undefined : title,
            timestamp: timestamp === '' ? undefined : timestamp,
            actions: actionsFor(look.orientation, ['none', 'one', 'two'].indexOf(actions)),
            ...(!countdown && { duration: null }),
          }}
        />
      </Toaster>
    ),
    snippet: ({ children, actions, title, timestamp, status, orientation, colored, icon, position, from, countdown, closePlacement }) => {
      const quote = (text: string) => `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
      const size = orientation === 'vertical' ? 'md' : 'xs';
      const options = [
        title && `title: ${quote(title)}`,
        status !== 'info' && `status: '${status}'`,
        orientation !== 'horizontal' && `orientation: '${orientation}'`,
        !colored && 'colored: false',
        timestamp && `timestamp: ${quote(timestamp)}`,
        !icon && 'icon: false',
        actions === 'one' && `actions: <Button size="${size}">View</Button>`,
        actions === 'two' && `actions: (dismiss) => (\n        <>\n          <Button size="${size}">View</Button>\n          <Button size="${size}" type="stroke" onClick={dismiss}>Undo</Button>\n        </>\n      )`,
        closePlacement !== 'top-end' && `closePlacement: '${closePlacement}'`,
        !countdown && 'duration: null',
      ].filter(Boolean);
      const toaster = ['Toaster', position !== 'bottom-end' && `position="${position}"`, from !== 'auto' && `from="${from}"`].filter(Boolean).join(' ');
      return `import { Button, Toaster, useToaster } from 'bland-ui';

// Once, around your app.
export function App() {
  return (
    <${toaster}>
      <Example />
    </Toaster>
  );
}

// Anywhere inside it.
function Example() {
  const { notify } = useToaster();
  const show = () =>
    notify(${quote(children)}${options.length ? `, {\n${options.map((o) => `      ${o},\n`).join('')}    }` : ''});
  return <Button onClick={show}>Show on screen</Button>;
}
`;
    },
  },
  render: () => (
    <>
      {([true, false] as const).map((colored) => (
        <div key={String(colored)} className="pg-stack">
          <span className="pg-label"><code>colored={String(colored)}</code>: <code>horizontal</code>, then <code>vertical</code></span>
          {statuses.map((status) => (
            <div key={status} className="pg-row" style={{ alignItems: 'flex-start' }}>
              <Notification status={status} colored={colored} onClose={() => {}}>
                Notifications float on the screen ({status})
              </Notification>
              <Notification status={status} colored={colored} orientation="vertical" title="Notification title" timestamp={stamp} onClose={() => {}}>
                Notifications float on the screen ({status})
              </Notification>
            </div>
          ))}
        </div>
      ))}

      <div className="pg-stack">
        <span className="pg-label"><code>actions</code>, <code>timestamp</code>, a <code>title</code> on <code>horizontal</code>, no close, no icon</span>
        <div className="pg-row" style={{ alignItems: 'flex-start' }}>
          <div className="pg-stack">
            <Notification status="success" actions={actionsFor('horizontal', 1)} timestamp={stamp}>
              File deleted
            </Notification>
            <Notification status="success" title="File deleted" actions={actionsFor('horizontal', 1)} timestamp={stamp} onClose={() => {}}>
              Horizontal, with a title
            </Notification>
          </div>
          <Notification status="danger" orientation="vertical" title="Upload failed" timestamp={stamp} actions={actionsFor('vertical', 2)} onClose={() => {}}>
            report-final.pdf is larger than 20 MB. Compress it or split it into smaller files, then try again.
          </Notification>
          <Notification status="info" icon={false} colored={false}>
            Without the icon or close button
          </Notification>
          <Notification status="warning" orientation="vertical" title="A title long enough to wrap onto a second line" timestamp={stamp} onClose={() => {}}>
            The timestamp stays on the title's first line
          </Notification>
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Two <code>actions</code>: the primary, then a <code>stroke</code> Button whose emotion follows what it does, whatever the status</span>
        <div className="pg-row" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <Notification status="success" orientation="vertical" title="Draft saved" actions={actionsFor('vertical', 2)} onClose={() => {}}>
            Your changes are saved as a draft.
          </Notification>
          <Notification status="warning" orientation="vertical" title="Old drafts" actions={actionsFor('vertical', 2, 'danger')} onClose={() => {}}>
            Three drafts have not been opened in a year.
          </Notification>
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>closePlacement</code></span>
        <div className="pg-row" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
          {(['top-start', 'top', 'top-end', 'bottom-start', 'bottom', 'bottom-end', 'start', 'end', 'none'] as const).map((placement) => (
            <Notification key={placement} closePlacement={placement} onClose={() => {}}>
              {placement}
            </Notification>
          ))}
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">The countdown around the close button, about two thirds through</span>
        <CountdownContext.Provider value={{ duration: 5000, elapsed: 3250, paused: true, run: 1 }}>
          <Notification status="info" orientation="vertical" title="Invitation sent" onClose={() => {}}>
            Ada will get an email with a link to join.
          </Notification>
        </CountdownContext.Provider>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Try it: on the screen, in a Toaster. Show a few to see them stack, then hover the stack</span>
        <Toaster>
          <Triggers />
        </Toaster>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Keyboard focus: the actions and close button take focus (turned on here to show it)</span>
        <div className="pg-row pg-focus">
          <Notification status="warning" actions={actionsFor('horizontal', 1)} onClose={() => {}}>
            Storage almost full
          </Notification>
        </div>
      </div>
    </>
  ),
} satisfies Story;
