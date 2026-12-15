import { useContext, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { XIcon } from '../../icons';
import { Icon } from '../icon/Icon';
import { CountdownContext } from '../message/countdown';
import { joinClass, MessageLayout, type MessageIcon, type MessageOrientation, type MessageStatus } from '../message/Message';
import './notification.css';

export type NotificationStatus = MessageStatus;
export type NotificationOrientation = MessageOrientation;
export type NotificationClosePlacement = 'top-start' | 'top' | 'top-end' | 'bottom-start' | 'bottom' | 'bottom-end' | 'start' | 'end' | 'none';

export interface NotificationProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Sets the icon, and when `colored` the surface, border and shadow. */
  status?: NotificationStatus;
  /** `horizontal` is one line with inline `actions`; `vertical` adds a `title`, `timestamp` and `actions` under the text. */
  orientation?: NotificationOrientation;
  /** The tinted status surface and border. `false` is `surface-raised` with `border-bold` and a neutral shadow. */
  colored?: boolean;
  /** Shown above the description. */
  title?: ReactNode;
  /** The description. */
  children?: ReactNode;
  /** Next to the title on `vertical`, after the text on `horizontal`. A `<time>` element works well. */
  timestamp?: ReactNode;
  /** One or two Buttons, size `xs` on `horizontal`, `md` on `vertical`: a primary, then a `stroke` Button whose emotion follows what it does (`brand`, `danger` for a destructive action), not the status. */
  actions?: ReactNode;
  /** Shows the round close button outside the card and calls this. `notify()` passes it for you; with `show()`, pass the dismiss function. */
  onClose?: () => void;
  /** Where the close button and its countdown ring sit: above or below the card (at its start, middle or end), or beside it at `start` or `end`. `none` hides them; with `duration: null`, add an action that closes it. */
  closePlacement?: NotificationClosePlacement;
  /** Accessible name of the close button. */
  closeLabel?: string;
  /** `true` shows the status icon, `false` hides it, or pass any SVG to replace it. */
  icon?: MessageIcon;
}

/**
 * Floating message that reports the result of an action or a system event, with an optional
 * title, timestamp, actions and close button. Show it with `useToaster().notify()`, which moves it onto the
 * screen, stacks it, announces it and times it out: the ring around the close button is that countdown.
 * Figma: Notification page, set "Notification".
 */
export function Notification({
  status = 'info',
  orientation = 'horizontal',
  colored = true,
  title,
  children,
  timestamp,
  actions,
  onClose,
  closePlacement = 'top-end',
  closeLabel = 'Dismiss',
  icon = true,
  className,
  ...rest
}: NotificationProps) {
  const countdown = useContext(CountdownContext);
  const closable = onClose && closePlacement !== 'none';
  return (
    <div
      {...rest}
      className={joinClass('bland-notification', className)}
      data-status={status}
      data-orientation={orientation}
      data-colored={colored}
      data-close={closable ? closePlacement : undefined}
    >
      <div className="bland-notification__card bland-message bland-smooth" data-status={status} data-orientation={orientation}>
        <MessageLayout
          status={status}
          orientation={orientation}
          icon={icon}
          title={title}
          description={children}
          timestamp={timestamp}
          actions={actions}
          closeLabel={closeLabel}
        />
      </div>
      {/* After the card, so the message is read before its close button; CSS places it. */}
      {closable && (
        <button type="button" className="bland-notification__close bland-focus-ring" aria-label={closeLabel} onClick={onClose}>
          <svg className="bland-notification__ring" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <circle className="bland-notification__track" cx="16" cy="16" r="15" />
            {countdown && (
              <circle
                key={countdown.run}
                className="bland-notification__progress"
                cx="16"
                cy="16"
                r="15"
                pathLength={1}
                data-paused={countdown.paused || undefined}
                style={{ '--_countdown': `${countdown.duration}ms`, '--_elapsed': `${-countdown.elapsed}ms` } as CSSProperties}
              />
            )}
          </svg>
          <Icon>
            <XIcon />
          </Icon>
        </button>
      )}
    </div>
  );
}
