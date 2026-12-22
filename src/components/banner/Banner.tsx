import type { HTMLAttributes, ReactNode } from 'react';
import { joinClass, MessageLayout, StatusIcon, type MessageIcon, type MessageOrientation, type MessageStatus } from '../message/Message';
import './banner.css';

/** The four message statuses, plus `neutral` for a message with no urgency. */
export type BannerStatus = MessageStatus | 'neutral';
export type BannerOrientation = MessageOrientation;
export type BannerIconPlacement = 'start' | 'top';

export interface BannerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Sets the icon, the strip it sits in and the border. `neutral` is gray, for a message with no urgency. */
  status?: BannerStatus;
  /** `false` (default): a pale strip on a raised surface. `true`: a strong strip on the status's light surface. */
  colored?: boolean;
  /** horizontal is one row with inline actions; vertical puts a title over the text and actions under it. */
  orientation?: BannerOrientation;
  /** Vertical only: the icon's strip at the side (`start`) or across the top (`top`). */
  iconPlacement?: BannerIconPlacement;
  /** Shown above the description. */
  title?: ReactNode;
  /** The description. */
  children?: ReactNode;
  /** One or two Buttons: a primary, then a `stroke` Button whose emotion follows what it does (`brand`, `danger` for a destructive action), not the status. They default to size sm in both orientations; a Button's own `size` wins. */
  actions?: ReactNode;
  /** Shows a close button that calls this. The banner never hides itself. */
  onClose?: () => void;
  /** Accessible name of the close button. */
  closeLabel?: string;
  /** `true` shows the status icon, `false` hides it and its strip, or pass any SVG to replace it. */
  icon?: MessageIcon;
}

/**
 * Persistent message in the page layout, usually full width under a header, until dismissed or the
 * condition clears. The status icon sits in its own strip; the text section beside it (or under it) holds
 * the text, actions and close button. No elevation. Figma: Banner page, set "Banner".
 */
export function Banner({
  status = 'info',
  orientation = 'horizontal',
  colored = false,
  iconPlacement = 'start',
  title,
  children,
  actions,
  onClose,
  closeLabel = 'Dismiss',
  icon = true,
  className,
  ...rest
}: BannerProps) {
  const hasIcon = icon !== false && icon !== null;

  return (
    <div
      {...rest}
      className={joinClass('bland-banner bland-message bland-smooth', className)}
      data-status={status}
      data-orientation={orientation}
      data-colored={colored}
      data-icon-placement={orientation === 'vertical' ? iconPlacement : 'start'}
    >
      {hasIcon && (
        <div className="bland-banner__icon-section">
          <StatusIcon status={status} icon={icon} />
        </div>
      )}
      <div className="bland-banner__text-section">
        <MessageLayout
          status={status}
          orientation={orientation}
          icon={false}
          title={title}
          description={children}
          actions={actions}
          onClose={onClose}
          closeLabel={closeLabel}
          actionSize="sm"
        />
      </div>
    </div>
  );
}
