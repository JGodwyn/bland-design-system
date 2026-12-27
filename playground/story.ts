import type { ReactNode } from 'react';

/** A control in a component page's live demo. Most come from the props' types; override one here. */
export type Control =
  | { kind: 'select'; options: (string | boolean)[] }
  | { kind: 'boolean' }
  | { kind: 'text' };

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
     * Switches that only work beside a certain value of another prop: `{ searchable: { prop: 'type', value: 'multi-select' } }`.
     * Until it is picked, the switch is off and disabled, and a line under it says what it needs.
     */
    needs?: Record<string, { prop: string; value: string }>;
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
