import type { Story } from '../../../playground/story';
import { PlusIcon } from '../../icons';
import { Button } from '../button/Button';
import { Notification } from '../notification/Notification';
import { Toast, type ToastStatus, type ToastType } from './Toast';
import { Toaster, useToaster, type ToastOptions } from './Toaster';

const statuses: ToastStatus[] = ['info', 'danger', 'success', 'warning'];

type ToastLook = ToastOptions & { status?: ToastStatus; type?: ToastType; icon?: boolean };

/** The demo: the toast as the controls set it, and a button that shows the same one on the screen (as Notification's). */
function OnScreen({ message, options }: { message: string; options: ToastLook }) {
  const { toast } = useToaster();
  const { status, type, icon } = options;
  return (
    <div className="pg-stack" style={{ alignItems: 'center', gap: 'var(--space-2xl)', maxWidth: '100cqi' }}>
      <Toast status={status} type={type} icon={icon}>
        {message}
      </Toast>
      <Button size="sm" type="stroke" onClick={() => toast(message, options)}>
        Show on screen
      </Button>
    </div>
  );
}

/** Buttons that show toasts through a Toaster, so tests/toast.spec.ts can check timing and announcements. */
function Triggers() {
  const { toast, show, dismiss } = useToaster();
  return (
    <div className="pg-row">
      <Button type="secondary" size="sm" onClick={() => toast('Changes saved', { status: 'success' })}>
        Show a toast
      </Button>
      <Button type="secondary" size="sm" onClick={() => toast('Kept until dismissed', { duration: null, id: 'sticky' })}>
        Show a lasting toast
      </Button>
      <Button type="stroke" size="sm" onClick={() => dismiss('sticky')}>
        Dismiss it
      </Button>
      <Button
        type="secondary"
        size="sm"
        onClick={() =>
          show(
            (close) => (
              <Notification status="info" orientation="vertical" title="Invitation sent" onClose={close}>
                Ada will get an email with a link to join.
              </Notification>
            ),
            { duration: null },
          )
        }
      >
        Show a notification
      </Button>
    </div>
  );
}

export default {
  title: 'Toast',
  description:
    'A short message that floats above the page and goes away on its own, such as Saved or Message sent.',
  usage: [
    'Wrap your app in `Toaster`, then show one with `useToaster().toast()`. The newest sits in front of the others; hover or tab to the stack to spread it out.',
    '`position` on the `Toaster` places the stack, and `from` sets the direction toasts move in from.',
    'A toast leaves after a few seconds, counted only while someone is on the page. `duration: null` keeps it until you `dismiss` it.',
    '`type="secondary"` is the quieter version: a light status fill with a border, for a page where a solid toast would shout.',
    'Keep it to one short sentence. People can miss a toast, so never put something they must act on in one.',
  ],
  whenToUse: [
    'People did something and a few words confirm it, such as Saved or Link copied.',
    'Nothing is lost if they miss it.',
  ],
  whenNotToUse: [
    'For a message with a title, actions or a close button, use Notification.',
    'For an error on a field, use Alert or the field\'s `helperText`.',
    'For something people must act on, use Banner or Modal.',
  ],
  variants: {
    props: { status: ['success', 'info', 'danger', 'warning'], icon: [true, false] },
    render: ({ status, icon }) => (
      <>
        <Toast status={status} icon={icon}>
          Changes saved
        </Toast>
        <Toast status={status} type="secondary" icon={icon}>
          Link copied
        </Toast>
      </>
    ),
  },
  components: ['Toast', 'Toaster'],
  demo: {
    component: 'Toast',
    args: {
      children: 'Toasts display information only',
      status: 'info',
      type: 'primary',
      icon: true,
      position: 'bottom-end',
      from: 'auto',
      autoDismiss: true,
    },
    controls: {
      children: { kind: 'text' },
      icon: { kind: 'boolean' },
      position: { kind: 'select', options: ['top-start', 'top', 'top-end', 'bottom-start', 'bottom', 'bottom-end'] },
      from: { kind: 'select', options: ['auto', 'top', 'bottom', 'start', 'end'] },
      autoDismiss: { kind: 'boolean' },
    },
    render: ({ children, status, type, icon, position, from, autoDismiss }) => (
      <Toaster position={position} from={from === 'auto' ? undefined : from}>
        <OnScreen message={children} options={{ status, type, icon, ...(!autoDismiss && { duration: null }) }} />
      </Toaster>
    ),
    snippet: ({ children, status, type, icon, position, from, autoDismiss }) => {
      const quote = (text: string) => `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
      const options = [
        status !== 'info' && `status: '${status}'`,
        type !== 'primary' && `type: '${type}'`,
        !icon && 'icon: false',
        !autoDismiss && 'duration: null',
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
  const { toast } = useToaster();
  const show = () => toast(${quote(children)}${options.length ? `, { ${options.join(', ')} }` : ''});
  return <Button onClick={show}>Show on screen</Button>;
}
`;
    },
  },
  render: () => (
    <>
      <div className="pg-stack" style={{ alignItems: 'center' }}>
        <span className="pg-label"><code>status</code>: <code>info</code>, <code>danger</code>, <code>success</code>, <code>warning</code></span>
        {statuses.map((status) => (
          <Toast key={status} status={status}>
            Toasts display information only ({status})
          </Toast>
        ))}
      </div>

      <div className="pg-stack" style={{ alignItems: 'center' }}>
        <span className="pg-label"><code>type="secondary"</code>: the light fill, a status border, text and icon in the status color</span>
        {statuses.map((status) => (
          <Toast key={status} status={status} type="secondary">
            Toasts display information only ({status})
          </Toast>
        ))}
      </div>

      <div className="pg-stack" style={{ alignItems: 'center' }}>
        <span className="pg-label"><code>icon={'{false}'}</code>, another icon, and long text wrapping</span>
        <Toast status="success" icon={false}>
          Copied
        </Toast>
        <Toast status="info" icon={<PlusIcon />}>
          Added to your library
        </Toast>
        <Toast status="danger">We could not reach the server. Check your connection; your changes are kept until it is back.</Toast>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Try it: Toaster stacks toasts at the bottom of the screen, announces them and hides them after a few seconds (not while hovered or focused)</span>
        <Toaster>
          <Triggers />
        </Toaster>
      </div>
    </>
  ),
} satisfies Story;
