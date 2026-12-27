// Loads a part of the page, and reloads the page when one of its files doesn't arrive (2026-12-27). A visit in the
// first moments after a deploy can ask for a file the server doesn't have yet, and any connection can drop one. React
// removes the whole page, hero included, when a lazy part fails, so one missing file left it blank.
// It reloads rather than calling import() again because Safari remembers a failed module until the page goes, and Vite
// asks for each stylesheet once. The reader's place is kept (scroll-memory.ts).
const KEY = 'bland-landing-reloads';
/** The wait before each reload, in ms. After the last one the part is left out and the hero stays. */
const WAITS_MS = [1000, 3000, 8000];

/** Reloads so far in this tab; no storage counts as none left, so the page can't reload forever. */
function reloads() {
  try {
    return Number(sessionStorage.getItem(KEY)) || 0;
  } catch {
    return WAITS_MS.length;
  }
}

function setReloads(count: number) {
  try {
    if (count) sessionStorage.setItem(KEY, String(count));
    else sessionStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * Asks for the page's scripts and stylesheets again, past every cache, and says whether all of them came. Reloading
 * before they do would not help, and offline it would swap the hero for the browser's error page. Safari also needs
 * it: it keeps a failed script across a reload, until something fetches that script afresh.
 */
async function filesArrive() {
  const links = [...document.querySelectorAll<HTMLLinkElement>('link[rel="modulepreload"], link[rel="stylesheet"]')];
  const came = await Promise.all(links.map((link) => fetch(link.href, { cache: 'reload' }).then((r) => r.ok, () => false)));
  return came.every(Boolean);
}

/** The page has everything: the next failure starts counting from none. */
export const loadedAll = () => void setReloads(0);

/** `load`, or `missing` once the reloads are used up. */
export async function loadOrReload<T>(load: () => Promise<T>, missing: T): Promise<T> {
  try {
    return await load();
  } catch {
    for (let count = reloads(); count < WAITS_MS.length; count++) {
      await new Promise((resolve) => window.setTimeout(resolve, WAITS_MS[count]));
      if (!(await filesArrive())) continue;
      if (!setReloads(count + 1)) break;
      location.reload();
      // Nothing more to do on this page.
      return new Promise<T>(() => {});
    }
    return missing;
  }
}

/** `load`, run on the first call only; later calls get the same promise. */
export function once<T>(load: () => Promise<T>): () => Promise<T> {
  let started: Promise<T> | undefined;
  return () => (started ??= load());
}
