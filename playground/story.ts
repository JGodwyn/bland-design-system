import type { ReactNode } from 'react';

/** A control in a component page's live demo. Most come from the props' types; override one here. */
export type Control =
  | { kind: 'select'; options: (string | boolean)[] }
  | { kind: 'boolean' }
  | { kind: 'text' };

/**
 * What a control waits for (Story `demo.needs`): another control at a value, or at any of a list of values. For
 * anything else, `when` with its own `note` (backticks as in prose).
 * `keep`: the prop still does its job, only not at this moment (a loading button gets its icon back), so what was
 * picked stays in the panel and the code.
 */
export type Need = ({ prop: string; value: string | boolean | (string | boolean)[] } | { when: (args: Record<string, any>) => boolean; note: string }) & { keep?: boolean };

/**
 * One component's docs page and screenshot fixture. File: src/components/<name>/<name>.stories.tsx.
 * `render` shows every state: it is what Playwright screenshots (#/raw/<name>). The page shows `demo` and `variants`.
 */
export interface Story {
  title: string;
  /**
   * The page's lead: what the component is and when to use it, in one to three short sentences. Wrap prop names
   * and values in backticks (`size`, `sm`): they render as code text. Falls back to the component's JSDoc.
   */
  description?: string;
  /** The Usage section: a few rules a designer, developer or agent needs, each one sentence, backticks as above. */
  usage?: string[];
  /** The Usage section's two cards: the situations that call for it, and those that call for something else (name it). */
  whenToUse?: string[];
  whenNotToUse?: string[];
  /**
   * The page's Variants box: at most two previews, and a picker for each prop in `props` (its options, the first shown
   * first, though a picker lists sizes from small to large; `{}` for none). Anything else is for the playground to show.
   */
  variants?: {
    props: Record<string, (string | boolean)[]>;
    render: (picked: Record<string, any>) => ReactNode;
    /** The box's minimum height in px, when picking changes how tall the previews are: the tallest, so the page stays put. */
    height?: number;
  };
  /** Export names whose props tables appear on the page, e.g. ['Button', 'IconButton']. */
  components?: string[];
  /** Live demo: controls built from `component`'s props, starting at `args`. */
  demo?: {
    component: string;
    args: Record<string, unknown>;
    /** Override a generated control, or `false` to hide one. Props of type ReactNode never get one. */
    controls?: Record<string, Control | false>;
    /**
     * Controls that change nothing you can see on this page, on top of the ones every page counts as such
     * (`isNonVisual` in docs/demo.tsx). The panel lists them last.
     */
    nonVisual?: string[];
    /**
     * Controls that have no effect until another one is set: `{ searchable: { prop: 'type', value: 'multi-select' } }`.
     * Until then the control is disabled, a line under it says what it needs, and the demo and its code act as if it
     * was never set (docs/needs.ts). A list means all of them, and the line names the first one missing.
     */
    needs?: Record<string, Need | Need[]>;
    render: (args: Record<string, any>) => ReactNode;
    /** Minimum height of the demo view in px, for a demo that grows (File Upload's list). Defaults to 384. */
    height?: number;
    /**
     * The args the code snippet shows, when they differ from the controls: controls that only build
     * a slot's content are removed, and a string starting with "<" is printed as JSX.
     */
    code?: (args: Record<string, any>) => Record<string, unknown>;
    /** The whole code snippet, for a demo that is used through a hook rather than as JSX (Notification's `notify()`). Wins over `code`. */
    snippet?: (args: Record<string, any>) => string;
  };
  render: () => ReactNode;
}
