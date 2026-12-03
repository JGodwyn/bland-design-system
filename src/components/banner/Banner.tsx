import type { HTMLAttributes, ReactNode } from 'react';
import { joinClass, MessageLayout, type MessageIcon, type MessageOrientation, type MessageStatus } from '../message/Message';
import './banner.css';

export type BannerStatus = MessageStatus;
export type BannerOrientation = MessageOrientation;

export interface BannerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Sets the icon and its color, and when `colored` the surface and border. */
  status?: BannerStatus;
  /** The tinted status surface and border. Default `false`: surface-raised with border-bold. */
  colored?: boolean;
  /** horizontal is one row with inline actions; vertical puts a title over the text and actions under it. */
  orientation?: BannerOrientation;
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
  /** `true` shows the status icon, `false` hides it, or pass any SVG to replace it. */
  icon?: MessageIcon;
}

/**
 * Persistent message in the page layout, usually full width under a header, until dismissed or the
 * condition clears. No elevation. Figma: Banner page, set "Banner".
 */
export function Banner({
  status = 'info',
  orientation = 'horizontal',
  colored = false,
  title,
  children,
  actions,
  onClose,
  closeLabel = 'Dismiss',
  icon = true,
  className,
  ...rest
}: BannerProps) {
  return (
    <div
      {...rest}
      className={joinClass('bland-banner bland-message bland-smooth', className)}
      data-status={status}
      data-orientation={orientation}
      data-colored={colored}
    >
      <MessageLayout
        status={status}
        orientation={orientation}
        icon={icon}
        title={title}
        description={children}
        actions={actions}
        onClose={onClose}
        closeLabel={closeLabel}
        actionSize="sm"
      />
    </div>
  );
}
