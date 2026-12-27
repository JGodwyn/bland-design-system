// Bland landing page (npm run site). Sections are built one at a time from the Figma frame 7079:35060.
import { StrictMode, Suspense, lazy, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/tokens/tokens.css';
import '../../src/styles/fonts.css';
import '../../src/styles/base.css';
// The headline is Inter Bold (700); Bland itself loads 400 to 600 only, so without this the browser fakes it from 600.
import '@fontsource/inter/700.css';
import './landing-values.css';
import './landing.css';
import { DialRoot } from 'dialkit';
import 'dialkit/styles.css';
import { Hero } from './hero/Hero';
import { loadedAll, loadOrReload, once } from './load-again';
import { rememberScroll } from './scroll-memory';

// The hero is in this script. Everything under it loads once the hero has painted, so the hero shows without waiting
// for the rest of the page (Godwin 2026-11-10), in two steps: the feature row, which comes right under the hero, then
// the other sections (rest.tsx). The row needs well under half of the code, so on a slow connection it no longer waits
// for the showcase's (2026-12-27). Sections and Footer share the second chunk.
//
// If a file doesn't arrive the page reloads (load-again.ts); a part that still fails is left out, and the hero stays.
const Missing = (): ReactNode => null;
const row = once(() => loadOrReload<{ FeatureRow: () => ReactNode }>(() => import('./features/row/FeatureRow'), { FeatureRow: Missing }));
/** After the row's own files, so the two don't share the network. */
const rest = once(async () => {
  await row();
  return loadOrReload<{ Sections: () => ReactNode; Footer: () => ReactNode }>(() => import('./rest').then((m) => (loadedAll(), m)), { Sections: Missing, Footer: Missing });
});
const FeatureRow = lazy<() => ReactNode>(() => row().then((m) => ({ default: m.FeatureRow })));
const Sections = lazy<() => ReactNode>(() => rest().then((m) => ({ default: m.Sections })));
const Footer = lazy<() => ReactNode>(() => rest().then((m) => ({ default: m.Footer })));

/**
 * True once the hero has painted (two frames after mount). The code for the rest of the page is only asked for
 * then, so on a slow phone it doesn't share the network with the hero's own files before the first paint
 * (landing audit 2026-11-10: fetched at once, it pushed Lighthouse's simulated phone LCP to 2.8 s).
 */
function useAfterFirstPaint() {
  const [painted, setPainted] = useState(false);
  useEffect(() => {
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => setPainted(true));
    });
    return () => cancelAnimationFrame(id);
  }, []);
  return painted;
}

function Landing() {
  const painted = useAfterFirstPaint();
  return (
    <>
      <main className="landing">
        <Hero />
        {/* The feature cards, a row that moves sideways as you scroll (Godwin 2026-11-08). */}
        <Suspense fallback={null}>{painted ? <FeatureRow /> : null}</Suspense>
        <Suspense fallback={null}>{painted ? <Sections /> : null}</Suspense>
      </main>
      {/* Outside main, so it is the page's contentinfo landmark. */}
      <Suspense fallback={null}>{painted ? <Footer /> : null}</Suspense>
    </>
  );
}

rememberScroll();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Landing />
    {/* DialKit's tuning panel (site/src/hero/tuning.ts): shown in npm run site only, hidden in builds. */}
    <DialRoot position="bottom-right" defaultOpen={false} />
  </StrictMode>,
);
