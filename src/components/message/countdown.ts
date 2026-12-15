// The time a Toaster gives what it shows. Notification draws it as the ring around its close button. Internal.
import { createContext } from 'react';

export interface Countdown {
  /** The whole countdown in milliseconds. */
  duration: number;
  /** Milliseconds already gone when the ring first draws. */
  elapsed: number;
  paused: boolean;
  /** Changes when the countdown starts over (a reused id), so the ring does too. */
  run: number;
}

/** `null`: no countdown, so the close button keeps a plain ring. */
export const CountdownContext = createContext<Countdown | null>(null);
