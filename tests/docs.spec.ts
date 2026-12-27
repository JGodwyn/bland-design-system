// The docs site: every page opens without errors, the theme switch works, demo controls drive the demo,
// the code view shows a whole file, and the search finds pages.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { pickOption, storyIds } from './stories';

const stylePages = ['colors', 'typography', 'spacing', 'radius', 'stroke', 'elevation', 'motion', 'breakpoints', 'grid', 'sizing', 'icons'];

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}

for (const path of ['', 'installation', 'brand', 'changelog', ...stylePages.map((p) => `styles/${p}`), ...storyIds.map((id) => `components/${id}`)]) {
  test(`docs page /${path} opens without errors`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`/#/${path}`);
    await expect(page.locator('.docs-page-header h1')).toBeVisible();
    await expect(page.locator('.docs-page-header h1')).not.toBeEmpty();
    expect(errors).toEqual([]);
  });
}

test('the theme switch follows the system until one is picked, then remembers it', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/#/styles/colors');
  const html = page.locator('html');
  await expect(html).not.toHaveAttribute('data-theme');
  await page.getByRole('button', { name: 'Switch to light' }).click();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('button', { name: 'Switch to dark' })).toBeVisible();
});

test('demo controls change the component and the code snippet', async ({ page }) => {
  await page.goto('/#/components/button');
  const demo = page.locator('.docs-demo-stage .bland-button');
  await expect(demo).toHaveAttribute('data-emotion', 'brand');
  await pickOption(page, 'emotion', 'danger');
  await expect(demo).toHaveAttribute('data-emotion', 'danger');
  await expect(page.locator('.docs-example-code')).toContainText('emotion="danger"');
  await page.locator('#ctl-children').fill('Delete file');
  await expect(demo).toContainText('Delete file');
});

test('the code view shows a whole file: the imports and a component', async ({ page }) => {
  await page.goto('/#/components/button');
  const code = page.locator('.docs-example-code code');
  await expect(code).toContainText("import { Button, PlusIcon } from 'bland-ui';");
  await expect(code).toContainText('export function Example() {');
  await expect(code).toContainText('iconStart={<PlusIcon />}');
});

test('search opens with the shortcut, finds pages and other mentions, and goes to a result', async ({ page }) => {
  await page.goto('/#/components/button');
  await page.keyboard.press('ControlOrMeta+k');
  const dialog = page.getByRole('dialog', { name: 'Search Bland' });
  await expect(dialog).toBeVisible();
  const field = dialog.getByRole('combobox', { name: 'Search Bland' });
  // It opens resting on the first result, Theming; the arrows move the highlight, focus stays in the field.
  await expect(field).toBeFocused();
  await expect(dialog.getByRole('option', { selected: true })).toHaveText('Theming');
  await field.press('ArrowDown');
  await expect(dialog.getByRole('option', { selected: true })).toHaveText('Colors');
  await expect(field).toBeFocused();
  await field.fill('brand');
  await expect(dialog.getByRole('option', { name: /^Theming/ })).toBeVisible(); // found by its description
  await field.fill('pin input');
  await expect(dialog.getByRole('option', { name: 'Pin Input', exact: true })).toBeVisible();
  await field.fill('surface-100');
  await expect(dialog.getByText('Other results')).toBeVisible();
  await field.fill('nothing matches this');
  await expect(dialog.getByText('Nothing found')).toBeVisible();
  await field.fill('pin input');
  await field.press('Enter');
  await expect(page).toHaveURL(/#\/components\/pin-input$/);
  await expect(dialog).toBeHidden();
});

test('the previous and next links at the foot walk the sidebar order', async ({ page }) => {
  await page.goto('/#/components/alert');
  await page.getByRole('link', { name: 'Next Avatar', exact: true }).click();
  await expect(page.locator('.docs-page-header h1')).toHaveText('Avatar');
  await page.getByRole('link', { name: 'Previous Alert', exact: true }).click();
  await expect(page.locator('.docs-page-header h1')).toHaveText('Alert');

  // Joined: one shared edge.
  const [prev, next] = [(await page.locator('.docs-pager-link').first().boundingBox())!, (await page.locator('.docs-pager-link').last().boundingBox())!];
  expect(next.x).toBe(prev.x + prev.width - 1);
  expect(next.y).toBe(prev.y);
  await page.goto('/#/');
  await expect(page.locator('.docs-pager-link')).toHaveText(['Previous This is the first page', 'Next Installation']);
  await expect(page.getByRole('link', { name: 'Previous This is the first page' })).toBeDisabled();
  await page.goto(`/#/components/${storyIds.at(-1)}`);
  await expect(page.locator('.docs-pager-link').last()).toHaveText('Next This is the last page');

  // A page too short to fill the window has them at its bottom, with nothing to scroll.
  await page.setViewportSize({ width: 1440, height: 5000 });
  await page.goto('/#/styles/stroke');
  await expect(page.locator('.docs-page-header h1')).toHaveText('Stroke');
  const foot = (await page.locator('.docs-pager').boundingBox())!;
  expect(foot.y + foot.height).toBe(5000 - 64);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(5000);
});

test('the toolbar stays at the top, and the contents rail scrolls a section to just under it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#/components/button');
  const toolbar = page.locator('.docs-toolbar');
  await page.getByRole('navigation', { name: 'On this page' }).getByRole('button', { name: 'Button props', exact: true }).click();
  await expect(toolbar).toHaveAttribute('data-stuck');
  await expect.poll(async () => Math.round((await page.locator('#props-Button').boundingBox())!.y)).toBe(112);
  expect((await toolbar.boundingBox())!.y).toBe(16); // inside the page's frame
});

test('the page sits in a frame with the sidebar color around it, which stays put while the page scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#/components/button');
  const frame = () =>
    page.locator('.docs').evaluate((el) => {
      const s = getComputedStyle(el, '::after');
      return { position: s.position, top: s.top, right: s.right, bottom: s.bottom, left: s.left, surround: s.boxShadow.includes(getComputedStyle(document.querySelector('.docs-sidebar')!).backgroundColor) };
    });
  expect(await frame()).toEqual({ position: 'fixed', top: '16px', right: '16px', bottom: '16px', left: '256px', surround: true });
  // It never takes a press, and the sidebar is above it.
  await page.getByRole('navigation', { name: 'Docs' }).getByRole('link', { name: 'Introduction' }).click();
  await expect(page.locator('.docs-page-header h1')).toHaveText('Bland design system');
  await page.setViewportSize({ width: 375, height: 700 });
  expect(await page.locator('.docs').evaluate((el) => getComputedStyle(el, '::after').content)).toBe('none');
});

test('the Introduction counts and links every foundation and component', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.docs-stat').last()).toHaveText(`${storyIds.length}Components`);
  await expect(page.locator('#components .docs-tile')).toHaveCount(storyIds.length);
  await page.locator('#foundations').getByRole('link', { name: 'Colors' }).click();
  await expect(page.locator('.docs-page-header h1')).toHaveText('Colors');
});

test('the Installation page opens from the sidebar, between Introduction and Theming', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Docs' });
  expect((await nav.getByRole('link').allTextContents()).slice(0, 3)).toEqual(['Introduction', 'Installation', 'Theming']);
  await nav.getByRole('link', { name: 'Installation' }).click();
  await expect(page).toHaveURL(/#\/installation$/);
  await expect(page.locator('.docs-page-header h1')).toHaveText('Installation');
  await expect(page.getByRole('link', { name: 'Previous Introduction', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Next Theming', exact: true })).toBeVisible();
});

test('one package manager and one framework pick change the whole Installation page', async ({ page }) => {
  await page.goto('/#/installation');
  const install = page.locator('#install-the-package');
  const brand = page.locator('#add-your-brand');
  await expect(install).toContainText('npm install bland-ui');
  await install.getByRole('tab', { name: 'pnpm' }).click();
  await expect(install).toContainText('pnpm add bland-ui');
  await expect(brand).toContainText('pnpm exec bland-ui brand "#7c3aed" --fix --out src/brand.css');
  await expect(page.locator('#set-up-your-ai-agent')).toContainText('pnpm dlx skills sync -y');
  await brand.getByRole('tab', { name: 'Bun' }).click(); // from any command, not just the first
  await expect(install).toContainText('bun add bland-ui');

  const styles = page.locator('#load-the-styles');
  // Both versions of a file are as tall, so what is below stays put when the framework changes.
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  const before = await height();
  await styles.getByRole('tab', { name: 'app/layout.tsx' }).click();
  await expect(styles).toContainText('RootLayout');
  await expect(page.locator('#use-a-component pre')).toContainText('function Page()');
  await expect(brand).toContainText('--out app/brand.css');
  expect(await height()).toBe(before);
});

test('Copy for AI agent copies the whole Installation page as Markdown', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#/installation');
  await page.getByRole('button', { name: 'Copy for AI agent' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Copied' })).toBeAttached();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toMatch(/^# Install Bland in a project\n/);
  // Every section, every package manager and both frameworks, whatever the page shows.
  for (const title of await page.locator('.docs-section > h2').allTextContents()) expect(text).toContain(`\n## ${title}\n`);
  for (const line of ['npm install bland-ui', 'pnpm add bland-ui', 'yarn add bland-ui', 'bun add bland-ui', '`src/main.tsx`:', '`app/layout.tsx`:', 'function Page()']) expect(text).toContain(line);
  expect(text).not.toContain('FOLDER');
  expect(text).not.toContain('](#');
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`the Installation page has no axe violations (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/#/installation');
    await expect(page.locator('.docs-page-header h1')).toHaveText('Installation');
    expect((await new AxeBuilder({ page }).include('.docs-content').analyze()).violations).toEqual([]);
  });
}

/** Every released version in CHANGELOG.md with its date, newest first: what the Changelog page has to show. */
const releases = [...readFileSync(resolve(import.meta.dirname, '../CHANGELOG.md'), 'utf8').matchAll(/^## (\S+) \((\d{4}-\d{2}-\d{2})\)/gm)].map((m) => ({ version: m[1]!, date: m[2]! }));
const releaseDates = [...new Set(releases.map((r) => r.date))];
const versionsOn = (date: string) => releases.filter((r) => r.date === date).map((r) => `${r.version} (${r.date})`);
/** The releases the cards on the page belong to, each once. */
const shownVersions = async (page: Page) => [...new Set(await page.locator('.docs-log-card-head > span').allTextContents())];

test('the Changelog opens from the sidebar, after Theming, on the latest release', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Docs' });
  expect((await nav.getByRole('link').allTextContents()).slice(2, 4)).toEqual(['Theming', 'Changelog']);
  await nav.getByRole('link', { name: 'Changelog' }).click();
  await expect(page).toHaveURL(/#\/changelog$/);
  await expect(page.locator('.docs-page-header h1')).toHaveText('Changelog');
  await expect(page.getByRole('link', { name: 'Previous Theming', exact: true })).toBeVisible();
  await expect(page.locator('.docs-log .bland-banner')).toContainText('Bland follows semantic versioning');
  await expect(page.locator('.docs-log-date[aria-current="page"] time')).toHaveAttribute('datetime', releaseDates[0]!);
  expect(await shownVersions(page)).toEqual(versionsOn(releaseDates[0]!));
  // No Markdown marks are left in the text, and Unreleased stays off the page.
  expect(await page.locator('.docs-log').innerText()).not.toMatch(/\*\*|`|Unreleased/);
});

test('every released version in CHANGELOG.md is on its date', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#/changelog');
  const seen: string[] = [];
  for (const year of [...new Set(releaseDates.map((d) => d.slice(0, 4)))]) {
    if (!releaseDates[0]!.startsWith(year)) await page.getByRole('button', { name: `Previous year: ${year}` }).click();
    for (const date of releaseDates.filter((d) => d.startsWith(year))) {
      const link = page.locator('.docs-log-date', { has: page.locator(`time[datetime="${date}"]`) });
      await link.click();
      await expect(link).toHaveAttribute('aria-current', 'page');
      await expect(page).toHaveURL(new RegExp(`#/changelog/${date}$`));
      const versions = await shownVersions(page);
      expect(versions).toEqual(versionsOn(date));
      // The line that closes a release needing no edits is not an entry.
      await expect(page.locator('.docs-log-card-box').getByText(/^Nothing (else )?to change in a project\.$/)).toHaveCount(0);
      seen.push(...versions);
    }
  }
  expect(seen).toEqual(releases.map((r) => `${r.version} (${r.date})`));
});

test('the Changelog dates work from the keyboard and the address, and stay in view while the page scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 700 });
  await page.goto('/#/changelog/2026-11-21');
  expect(await shownVersions(page)).toEqual(versionsOn('2026-11-21'));
  const dates = page.getByRole('navigation', { name: 'Release dates' });
  const top = (await dates.boundingBox())!.y;
  await page.mouse.move(900, 400);
  await page.mouse.wheel(0, 900);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(800);
  expect((await dates.boundingBox())!.y).toBeCloseTo(top, 0);
  // Another date starts at the top, with focus still on it.
  const link = dates.getByRole('link', { name: '20th Nov' });
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(link).toHaveAttribute('aria-current', 'page');
  await expect(link).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(await shownVersions(page)).toEqual(versionsOn('2026-11-20'));
});

test('on desktop the Changelog year is centred over the dates', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#/changelog');
  const middle = async (selector: string) => {
    const box = (await page.locator(selector).boundingBox())!;
    return box.x + box.width / 2;
  };
  expect(await middle('.docs-log-year')).toBeCloseTo(await middle('.docs-log-date[aria-current] > time'), 0);
});

test('picking a Changelog date with the pointer moves the tint and resizes both dates; the keyboard and reduced motion change at once', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#/changelog/2026-12-12'); // a fixed date: the latest changes with every release
  const link = (name: string) => page.locator('.docs-log-date', { hasText: name });
  // The animations the pick starts, by what they move. Slowed down, so they are still there to read;
  // in seconds, as a build writes every duration (250ms becomes .25s), which the dev server does not.
  await page.evaluate(() => document.documentElement.style.setProperty('--duration-lg', '5s'));
  const moves = () =>
    page.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => !(a instanceof CSSTransition) && (a.effect as KeyframeEffect).target?.closest('.docs-log-list'))
        .map((a) => {
          const effect = a.effect as KeyframeEffect;
          return { what: (effect.target as HTMLElement).dataset.move!, scale: parseFloat(String(effect.getKeyframes()[0]!.scale)) };
        }),
    );
  await link('21st Nov').click();
  await expect(link('21st Nov')).toHaveAttribute('aria-current', 'page');
  const running = Object.fromEntries((await moves()).map((m) => [m.what, m.scale]));
  expect(running.tint).toBeDefined();
  expect(running['2026-11-21']).toBeLessThan(1); // grows into its size
  expect(running['2026-12-12']).toBeGreaterThan(1); // shrinks into its size
  expect(running['2026-11-25']).toBe(1); // only shifts
  await link('20th Nov').press('Enter');
  await expect(link('20th Nov')).toHaveAttribute('aria-current', 'page');
  expect(await moves()).toEqual([]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await link('12th Dec').click();
  await expect(link('12th Dec')).toHaveAttribute('aria-current', 'page');
  expect(await moves()).toEqual([]);
});

test('the Changelog note closes, hands focus on, and stays closed on the next visit', async ({ page }) => {
  await page.goto('/#/changelog');
  const note = page.locator('.docs-log .bland-banner');
  await expect(note).toHaveAttribute('data-colored', 'true');
  await note.getByRole('button', { name: 'Dismiss' }).press('Enter');
  await expect(note).toHaveCount(0);
  await expect(page.locator('.docs-log-date[aria-current]')).toBeFocused();
  await page.reload();
  await expect(page.locator('.docs-log-card').first()).toBeVisible();
  await expect(note).toHaveCount(0);
});

test('on a short screen the Changelog dates scroll to the picked one', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 420 });
  await page.goto('/#/changelog/2026-10-30');
  await expect(page.locator('.docs-log-date[aria-current]')).toBeInViewport({ ratio: 0.9 }); // a whole pixel of scroll can cut a part of one
});

test('with releases in two years the Changelog switches between them, and shows nested text', async ({ page }) => {
  // CHANGELOG.md has one year so far, so the page gets a made-up file.
  const file = '# Changelog\n\nIntro.\n\n## Unreleased\n\n- **Secret.** Soon.\n\n## 0.7.0 (2027-01-02)\n\n- **New.** Text\n  goes on.\n  - nested `one`\n- Plain entry.\n\n## 0.6.0 (2026-12-31)\n\n- **Old thing.** Text.\n';
  await page.route(/CHANGELOG\.md\?.*raw/, (route) => route.fulfill({ contentType: 'text/javascript', body: `export default ${JSON.stringify(file)}` }));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#/changelog');
  await expect(page.locator('.docs-log-date')).toHaveText(['2nd Jan']);
  await expect(page.locator('.docs-log-card h2')).toHaveText(['New', 'Note']);
  await expect(page.locator('.docs-log-card').first()).toContainText('Text goes on.');
  await expect(page.locator('.docs-log-card li')).toHaveText(['nested one']);
  await expect(page.getByRole('button', { name: 'Next year' })).toBeDisabled();
  await page.getByRole('button', { name: 'Previous year: 2026' }).click();
  await expect(page.locator('.docs-log-date')).toHaveText(['31st Dec']);
  await expect(page.locator('.docs-log-card h2')).toHaveText(['Old thing']);
  await expect(page.getByRole('button', { name: 'Previous year' })).toBeDisabled();
  await page.getByRole('button', { name: 'Next year: 2027' }).click();
  await expect(page.locator('.docs-log-date')).toHaveText(['2nd Jan']);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`the Changelog has no axe violations (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/#/changelog/2026-11-21');
      await expect(page.locator('.docs-page-header h1')).toHaveText('Changelog');
      expect((await new AxeBuilder({ page }).include('.docs-content').analyze()).violations).toEqual([]);
    }
  });
}

test('a two-option row turns its icon once per press, and keeps it still from the keyboard', async ({ page }) => {
  await page.goto('/#/components/link');
  const row = page.locator('#ctl-underline');
  const icon = row.locator('.docs-row-swap');
  await row.click();
  await expect(row).toContainText('hover');
  await expect(icon).toHaveCSS('rotate', '360deg');
  await row.press('Enter');
  await expect(row).toContainText('always');
  await expect(icon).toHaveCSS('rotate', '360deg');
});

test('every component page shows a props table with rows', async ({ page }) => {
  for (const id of storyIds) {
    await page.goto(`/#/components/${id}`);
    await expect(page.locator('.docs-props tbody tr').first()).toBeVisible();
  }
});

test('the playground previews focus and zooms with its buttons and the +, - and 0 keys', async ({ page }) => {
  await page.goto('/#/components/button');
  const demo = page.locator('.docs-demo-stage .bland-button');
  const outline = () => demo.evaluate((e) => getComputedStyle(e).outlineStyle);
  expect(await outline()).toBe('none');
  await page.locator('#ctl-focused').check();
  expect(await outline()).toBe('solid');

  const level = page.locator('.docs-zoom-level');
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await expect(level).toHaveText('125%');
  await page.getByTestId('demo-stage').hover({ position: { x: 10, y: 10 } });
  await page.keyboard.press('+');
  await expect(level).toHaveText('150%');
  await page.keyboard.press('-');
  await page.keyboard.press('-');
  await expect(level).toHaveText('100%');
  await page.keyboard.press('-');
  await expect(level).toHaveText('75%');
  await page.keyboard.press('0');
  await expect(level).toHaveText('100%');

  // Keys only zoom while the pointer is over the playground.
  await page.mouse.move(1, 1);
  await page.keyboard.press('+');
  await expect(level).toHaveText('100%');
});

test('a trackpad pinch over the playground zooms it, and nowhere else', async ({ page }) => {
  await page.goto('/#/components/button');
  const level = page.locator('.docs-zoom-level');
  const box = (await page.getByTestId('demo-stage').boundingBox())!;
  // Chrome and Firefox report a pinch as a wheel event with ctrlKey; deltaY < 0 spreads the fingers.
  const pinch = (x: number, y: number, deltaY: number) =>
    page.evaluate(({ x, y, deltaY }) => {
      const event = new WheelEvent('wheel', { deltaY, ctrlKey: true, clientX: x, clientY: y, bubbles: true, cancelable: true });
      document.elementFromPoint(x, y)!.dispatchEvent(event);
      return event.defaultPrevented;
    }, { x, y, deltaY });

  expect(await pinch(box.x + 20, box.y + 20, -50)).toBe(true); // the page itself does not zoom
  await expect(level).not.toHaveText('100%');
  await pinch(box.x + 20, box.y + 20, 1000);
  await expect(level).toHaveText('50%');

  expect(await pinch(1, 1, -50)).toBe(false);
  await expect(level).toHaveText('50%');
});

test('focused is offered only for components that take keyboard focus', async ({ page }) => {
  const focused = page.locator('#ctl-focused');
  for (const id of ['button', 'pills']) {
    await page.goto(`/#/components/${id}`);
    await expect(focused, `${id} takes focus`).toBeVisible();
  }
  for (const id of ['icon', 'badge', 'indicator', 'avatar']) {
    await page.goto(`/#/components/${id}`);
    await expect(page.locator('.docs-demo-stage')).toBeVisible();
    await expect(focused, `${id} never takes focus`).toHaveCount(0);
  }
  // A Chip only takes focus through its remove button.
  await page.goto('/#/components/chip');
  await expect(focused).toHaveCount(0);
  await page.locator('#ctl-onRemove').check();
  await expect(focused).toBeVisible();
  await focused.check();
  await page.locator('#ctl-onRemove').uncheck();
  await expect(focused).toHaveCount(0);
});

test('the panel changes the demo, one option list opens at a time, Reset undoes it', async ({ page }) => {
  await page.goto('/#/components/notification');
  const demo = page.locator('.docs-demo-stage .bland-notification');
  const status = page.locator('#ctl-status .bland-inline-picker__head');
  await status.click();
  await expect(status).toHaveAttribute('aria-expanded', 'true');
  await page.locator('#ctl-position').click();
  await expect(status).toHaveAttribute('aria-expanded', 'false');
  await status.click();
  await page.getByRole('button', { name: 'danger', exact: true }).click();
  await expect(demo).toHaveAttribute('data-status', 'danger');
  await expect(status).toBeFocused();
  await expect(page.locator('.docs-example-code code')).toContainText("status: 'danger'");

  // Keyboard: Enter opens, Escape closes and keeps focus on the row.
  await page.keyboard.press('Enter');
  await expect(status).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  await expect(status).toHaveAttribute('aria-expanded', 'false');
  await expect(status).toBeFocused();

  await page.getByRole('button', { name: 'Reset props' }).click();
  await expect(demo).toHaveAttribute('data-status', 'info');
});

test('the panel lists controls that change nothing visible last, after focused', async ({ page }) => {
  // Godwin 2026-12-27. One page with a prop from the shared list, one with a prop its story names, one with all kinds.
  const last = { modal: ['dismissable'], icon: ['label'], 'number-input': ['aria-label', 'aria-labelledby', 'aria-describedby', 'required', 'autoFocus'] };
  for (const [id, names] of Object.entries(last)) {
    await page.goto(`/#/components/${id}`);
    await expect(page.locator(`[id="ctl-${names[0]}"]`)).toBeVisible();
    const order = await page.locator('.docs-panel-list [id^="ctl-"]').evaluateAll((els) => els.map((el) => el.id.replace('ctl-', '')));
    expect(order.slice(-names.length)).toEqual(names);
    if (id !== 'icon') expect(order.at(-names.length - 1)).toBe('focused');
  }
});

test('prop names in the props tables are whole, on one line', async ({ page }) => {
  for (const id of ['chip', 'calendar', 'modal', 'sidebar', 'table', 'dropdown']) {
    await page.goto(`/#/components/${id}`);
    const bad = await page.locator('.docs-prop-name code').evaluateAll((els) =>
      els
        .filter((el) => {
          const name = el.getBoundingClientRect();
          const label = el.closest('.bland-table__label')!.getBoundingClientRect();
          return name.right > label.right + 0.5 || name.height > 28;
        })
        .map((el) => el.textContent),
    );
    expect(bad).toEqual([]);
  }
});

test('the Variants box shows at most two previews, and its pickers change both', async ({ page }) => {
  await page.goto('/#/components/notification');
  const shown = page.locator('#variants .bland-notification');
  await expect(shown).toHaveCount(2);
  await page.getByRole('button', { name: 'colored true' }).click();
  await page.getByRole('menuitemradio', { name: 'false' }).click();
  for (const n of await shown.all()) await expect(n).toHaveAttribute('data-colored', 'false');
});

test('a long prop name wraps and keeps its icon inside the row', async ({ page }) => {
  await page.goto('/#/components/section-tab');
  const row = page.locator('#ctl-keyboardActivation');
  await row.scrollIntoViewIfNeeded();
  const end = async (l: typeof row) => l.evaluate((e) => e.getBoundingClientRect().right);
  expect(await end(row.locator('.docs-row-swap'))).toBeLessThanOrEqual((await end(row)) - 8);
});

test('a prop with two options swaps on a press, with nothing to open', async ({ page }) => {
  await page.goto('/#/components/notification');
  const demo = page.locator('.docs-demo-stage .bland-notification');
  const row = page.locator('#ctl-orientation');
  await pickOption(page, 'actions', 'one'); // orientation waits for a notification it changes
  await expect(row).not.toHaveAttribute('aria-expanded');
  await expect(demo).toHaveAttribute('data-orientation', 'vertical');
  await row.click();
  await expect(demo).toHaveAttribute('data-orientation', 'horizontal');
  await expect(row).toHaveText('orientationhorizontal');
  await page.keyboard.press('Enter');
  await expect(demo).toHaveAttribute('data-orientation', 'vertical');
});

for (const id of storyIds) {
  test(`${id}: the Variants box holds at most two previews and stays inside the page, and the page passes axe`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/#/components/${id}`);
    const box = page.locator('.docs-variants-box');
    await expect(box).toBeVisible();
    const previews = await box.evaluate((el) => {
      const kids = [...el.children];
      const row = kids.length === 1 && kids[0]!.matches('.pg-row, .pg-stack') ? [...kids[0]!.children] : kids;
      return row.filter((kid) => !kid.matches('[popover]')).length; // a Tooltip's own popover is not a preview
    });
    expect(previews).toBeLessThanOrEqual(2);
    expect(await box.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    await expect(page.locator('.docs-when-card')).toHaveCount(2); // when to use, when not to
    // Contrast leaves out what a11y.spec.ts exempts: disabled text and the success label, white in light on purpose.
    const all = await new AxeBuilder({ page }).include('.docs-main').disableRules(['color-contrast']).analyze();
    const contrast = new AxeBuilder({ page }).include('.docs-main').withRules(['color-contrast']);
    for (const exempt of ['.bland-menu__item[data-disabled]', '.bland-badge[data-emotion="success"][data-type="primary"]']) contrast.exclude(exempt);
    const violations = [...all.violations, ...(await contrast.analyze()).violations];
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  });
}

test('the component page passes axe in dark, with an option list open', async ({ page }) => {
  for (const colorScheme of ['dark'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto('/#/components/notification');
    await page.locator('#ctl-status').click();
    const { violations } = await new AxeBuilder({ page }).include('.docs-main').analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  }
});

test('the Pin Input boxes sit in the middle of its Variants box, whatever is picked', async ({ page }) => {
  await page.goto('/#/components/pin-input');
  const box = page.locator('.docs-variants-box');
  const pick = async (name: string, value: string) => {
    await page.locator('.docs-pick', { hasText: name }).locator('.docs-pick-button').click();
    await page.getByRole('menuitemradio', { name: value, exact: true }).click();
  };
  const offsets = () =>
    box.evaluate((el) => {
      const middle = (a: DOMRect, b = a) => (a.left + b.right) / 2;
      return [...el.querySelectorAll('.bland-pin-input__boxes')].map((row) =>
        Math.abs(Math.round(middle(row.firstElementChild!.getBoundingClientRect(), row.lastElementChild!.getBoundingClientRect()) - middle(el.getBoundingClientRect()))),
      );
    });
  await expect.poll(offsets).toEqual([0, 0]);
  await pick('size', 'xs');
  for (const status of ['danger', 'success', 'warning', 'default']) {
    await pick('status', status);
    await expect.poll(offsets).toEqual([0, 0]);
  }
});

test('zooming never changes the size of the playground', async ({ page }) => {
  await page.goto('/#/components/avatar');
  const view = page.locator('.docs-demo-view');
  const before = (await view.boundingBox())!;
  const zoomIn = page.getByRole('button', { name: 'Zoom in' });
  while (await zoomIn.isEnabled()) await zoomIn.click();
  await expect(page.locator('.docs-zoom-level')).toHaveText('400%');
  const after = (await view.boundingBox())!;
  expect([after.width, after.height]).toEqual([before.width, before.height]);
});

test('the Avatar demo builds its slot content from the controls', async ({ page }) => {
  await page.goto('/#/components/avatar');
  const stage = page.getByTestId('demo-stage');
  const code = page.locator('.docs-example-code code');
  await expect(stage.locator('[data-slot="top"]')).toHaveText('3');
  await page.locator('#ctl-topCount').fill('12');
  await expect(stage.locator('[data-slot="top"]')).toHaveText('12');
  await pickOption(page, 'bottomSlot', 'none');
  await expect(stage.locator('[data-slot="bottom"]')).toHaveCount(0);
  await expect(code).toContainText('topSlot={<Indicator ring size="lg" emotion="danger">12</Indicator>}');
  await expect(code).not.toContainText('bottomSlot');
});

test('the demo zoom keys leave date and time segments alone (0 types a zero)', async ({ page }) => {
  await page.goto('/#/components/date-picker');
  const stage = page.locator('.docs-demo-stage');
  const year = stage.getByRole('spinbutton', { name: /year/i });
  await stage.hover();
  await year.focus();
  await page.keyboard.type('2026');
  await expect(year).toHaveText('2026');
});

test('the brand page makes a scale from a picked color with tinted or gray neutrals, fixes its contrast, applies it to every page and resets', async ({ page }) => {
  await page.goto('/#/brand');
  const html = page.locator('html');
  const brand = (step: string) => html.evaluate((el, s) => el.style.getPropertyValue(`--brand-${s}`), step);
  const apply = page.getByRole('button', { name: 'Apply to site' });
  await expect(apply).toBeDisabled(); // Bland's own blue: nothing to reset or apply
  await expect(page.getByRole('button', { name: 'Reset', exact: true })).toBeDisabled();
  await expect(page.locator('.docs-brand-contrast')).toBeHidden(); // nothing to report on Bland's own palette
  // Changing only the neutral tint leaves the brand Bland's: still nothing to report.
  await page.getByRole('radio', { name: 'Pure gray' }).check({ force: true });
  await expect(page.locator('.docs-brand-contrast')).toBeHidden();
  await page.getByRole('radio', { name: 'Tinted' }).check({ force: true });

  // The swatch opens the picker; a typed hex lands on the step its lightness belongs on (orange: 400).
  await page.getByRole('button', { name: /^Brand color #0062FF/ }).click();
  await page.getByRole('textbox', { name: 'HEX color' }).fill('#ff5a1f');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /^Brand color #FF5A1F/ })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Brand steps' })).toContainText('400#ff5a1f');
  await expect(page.getByText('Contrast warning')).toBeVisible();
  await page.getByRole('button', { name: 'Show breakdown' }).click();
  await expect(page.getByRole('table', { name: 'Color pairs that are hard to read' })).toContainText('Progress fill');
  // The only miss is the entered color's own: the fix may not move it.
  await expect(page.getByRole('table', { name: 'Color pairs that are hard to read' })).toContainText('Step 400 is your color');
  await expect(page.getByRole('button', { name: 'Fix contrast' })).toHaveCount(0);
  await expect(page.getByText('because of your color itself, which stays exactly as you picked it')).toBeVisible();

  // The field switches format (kept for the next visit) and reads what is typed in it.
  await page.getByRole('button', { name: /^Brand color #/ }).click();
  const picker = page.getByRole('dialog', { name: 'Pick a brand color' });
  await picker.getByRole('button', { name: 'Color format: HEX' }).click();
  await page.getByRole('menuitemradio', { name: 'HSL' }).click();
  // One field per number, so values can't run together; units sit beside them.
  const hsl = picker.getByRole('group', { name: 'HSL color' });
  await expect(hsl.getByRole('textbox', { name: 'Hue' })).toHaveValue('15.8');
  await expect(hsl.getByRole('textbox', { name: 'Saturation' })).toHaveValue('100');
  await expect(hsl.getByRole('textbox', { name: 'Lightness' })).toHaveValue('56.1');
  await hsl.getByRole('textbox', { name: 'Lightness' }).fill('50');
  await hsl.getByRole('textbox', { name: 'Hue' }).fill('48');
  await expect(page.getByRole('button', { name: /^Brand color #FFCC00/ })).toBeVisible();
  await picker.getByRole('button', { name: 'Color format: HSL' }).click();
  await page.getByRole('menuitemradio', { name: 'HEX' }).click();
  // Dragging in the picker hides the contrast result until the pointer is released.
  const result = page.locator('.docs-brand-contrast');
  const area = (await picker.getByRole('slider', { name: 'Saturation and brightness' }).boundingBox())!;
  await page.mouse.move(area.x + area.width * 0.9, area.y + area.height * 0.1);
  await page.mouse.down();
  await page.mouse.move(area.x + area.width * 0.95, area.y + area.height * 0.05, { steps: 4 });
  await expect(result).toBeHidden(); // out of the layout, not just invisible
  await page.mouse.up();
  await expect(result).toBeVisible();
  await picker.getByRole('textbox', { name: 'HEX color' }).fill('#ffcc00');
  await page.keyboard.press('Escape');
  await expect(picker).toBeHidden();
  await page.getByRole('button', { name: 'Fix contrast' }).click();
  await expect(result).toBeHidden(); // nothing misses: no banner at all, not a "checks out" one
  await expect(page.getByText('Contrast checks out')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Brand color #FFCC00/ })).toBeVisible(); // the fix never changes the entered color
  // Leaving the page and coming back keeps the color and its fix.
  await page.goto('/#/styles/colors');
  await page.goto('/#/brand');
  await expect(page.getByRole('button', { name: /^Brand color #FFCC00/ })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Brand steps' })).toContainText('200#ffcc00');
  await expect(page.getByText('Contrast warning')).toBeHidden();
  await apply.click();
  await expect(page.getByRole('button', { name: 'Applied to site' })).toBeDisabled();
  expect(await brand('200')).toBe('#ffcc00');
  const applied = await brand('600');
  expect(applied).toMatch(/^#[0-9a-f]{6}$/);

  // The neutrals lean toward the brand by default; Pure gray takes the hue out.
  const neutral600 = () => html.evaluate((el) => el.style.getPropertyValue('--neutral-600'));
  const tinted = await neutral600();
  expect(tinted).toMatch(/^#[0-9a-f]{6}$/);
  expect(tinted).not.toBe('#576275');
  await page.getByRole('radio', { name: 'Pure gray' }).check({ force: true }); // the radio covers its label, as in the theme switch
  await page.getByRole('button', { name: 'Apply to site' }).click();
  const gray = await neutral600();
  expect(gray.slice(1, 3)).toBe(gray.slice(3, 5));
  expect(gray.slice(3, 5)).toBe(gray.slice(5, 7));

  // It carries to other pages and survives a reload.
  await page.goto('/#/components/button');
  await page.reload();
  expect(await brand('600')).toBe(applied);
  expect(await neutral600()).toBe(gray);
  const fill = await page.locator('.docs-content .bland-button[data-emotion="brand"][data-type="primary"]').first().evaluate((el) => getComputedStyle(el).getPropertyValue('--_bg').trim());
  expect(fill).toBe(applied);

  await page.goto('/#/brand');
  await expect(page.getByRole('button', { name: /^Brand color #FFCC00/ })).toBeVisible();
  // Extra colors (their own tab): up to three, named, with their steps and light/dark roles in the CSS; Reset clears them.
  await page.goto('/#/brand');
  const tab = (name: string) => page.getByRole('tab', { name });
  await tab('Extra colors').click();
  await expect(page.getByText('No colors added')).toBeVisible();
  await expect(page.locator('#preview')).toHaveCount(0); // no extras, no preview on this tab
  const add = page.getByRole('button', { name: 'Add color' });
  for (let i = 0; i < 3; i++) await add.click();
  await expect(add).toBeDisabled();
  const names = page.getByRole('textbox', { name: 'Name' });
  await names.first().fill('surface');
  await expect(page.getByText('Bland already uses --surface-…; pick another name.')).toBeVisible();
  await names.first().fill('chart');
  await expect(page.getByText('Bland uses --chart-1 … --chart-8 for the chart palette; pick another name.')).toBeVisible();
  await names.first().fill('charts');
  // Its roles show the value for the page's theme.
  await expect(page.getByRole('list', { name: 'Roles of charts' })).toContainText(/--charts-surface\s*#[0-9a-f]{6}/, { useInnerText: true });
  await tab('How to use').click();
  const css = page.locator('#use-in-a-project pre');
  await expect(css).toContainText(/--charts-600: #[0-9a-f]{6};/);
  await expect(css).toContainText('--charts-surface: var(--charts-400);');
  // The chart palette follows: the brand, then the extras in order.
  await expect(css).toContainText('--chart-1: var(--brand-600);');
  await expect(css).toContainText('--chart-2: var(--charts-600);');
  await tab('Extra colors').click();
  await page.getByRole('button', { name: /^Remove/ }).last().click();
  await expect(add).toBeEnabled();

  await tab('Brand colors').click();
  // Reset warns first (extras go too, no undo); Cancel keeps everything.
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  const warning = page.getByRole('dialog', { name: 'Reset to Bland’s colors?' });
  await expect(warning).toContainText('Reset this color to Bland’s default color. Your 2 extra accent colors will also be removed. You can’t undo this.');
  await expect(warning).toContainText('Copy the CSS under How to use first');
  await warning.getByRole('button', { name: 'Cancel' }).click();
  await expect(warning).toBeHidden();
  expect(await brand('600')).not.toBe('');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await warning.getByRole('button', { name: 'Reset colors' }).click();
  await expect(warning).toBeHidden();
  await expect(page.locator('.docs-brand-contrast')).toBeHidden();
  expect(await brand('600')).toBe('');
  expect(await neutral600()).toBe('');
  await expect(page.getByRole('button', { name: 'Reset', exact: true })).toBeDisabled();
  await tab('Extra colors').click();
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveCount(0);
  // An extra on Bland's own brand shows its own result, never one for the brand.
  await add.click();
  await expect(page.locator('.docs-brand-contrast')).toBeVisible();
  await tab('Brand colors').click();
  await expect(page.locator('.docs-brand-contrast')).toBeHidden();
});


test('the brand page shows the chart palette in both themes, takes your own picks, checks it in plain words, and puts it in the preview chart and the CSS', async ({ page }) => {
  await page.goto('/#/brand');
  // Bland ships its own palette in tokens.css: the brand first, then generated hexes.
  const root = (name: string) => page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);
  expect(await root('--chart-1')).toBe(await root('--brand-600'));
  expect(await root('--chart-8')).toMatch(/^#[0-9a-f]{6}$/);

  await page.getByRole('tab', { name: 'Chart colors' }).click();
  const list = page.getByRole('list', { name: 'Chart colors' });
  const item = (n: number) => list.getByRole('listitem').nth(n - 1);
  await expect(list.getByRole('listitem')).toHaveCount(8);
  // Each color is a block like an extra color's: its token, where it comes from, its card and its own check.
  await expect(item(1)).toContainText(/--chart-1\s*Brand color\s*You can’t change this\s*#0062FF/, { useInnerText: true });
  await expect(item(1)).not.toContainText('Tap to change'); // the brand changes under Brand colors
  await expect(item(2)).toContainText('Tap to change');
  // Only a problem shows: no "checks out" banner on any color.
  await expect(list.locator('.docs-brand-chart-check:visible')).toHaveCount(0);
  const reset = page.getByRole('button', { name: 'Use Bland’s picks' });
  await expect(reset).toBeDisabled();
  // The swatch shows the color for the page's theme.
  await page.getByRole('button', { name: 'Switch to dark' }).click();
  await expect(item(1)).toContainText('#659CFF');
  await page.getByRole('button', { name: 'Switch to light' }).click();
  await expect(item(1)).toContainText('#0062FF');

  // Your own color keeps its place; its check speaks plainly, and Fix color names the color it moves to.
  await item(3).getByRole('button', { name: /^Series 3 #/ }).click();
  await page.getByRole('textbox', { name: 'HEX color' }).fill('#f4f000');
  await page.keyboard.press('Escape');
  await expect(item(3).getByRole('button', { name: 'Series 3 #F4F000, change it' })).toBeVisible();
  await expect(item(3)).toContainText('This color needs a change');
  await expect(item(3)).toContainText('Too faint on the white page.'); // said of this color, on this color
  await expect(item(3).locator('.docs-brand-chart-check')).not.toContainText('Series 3');
  await expect(item(3)).not.toContainText(/ΔE|protan|deutan|tritan|:1/);
  await expect(item(3)).toContainText(/Too faint on the white page\. (.+\. )?Fixing this color changes it to #[0-9A-F]{6}\./);
  await page.getByRole('tab', { name: 'How to use' }).click();
  await expect(page.locator('#use-in-a-project pre')).toContainText('--chart-3: #f4f000; /* picked */');
  await page.getByRole('tab', { name: 'Chart colors' }).click();
  await item(3).getByRole('button', { name: 'Fix color' }).click();
  await expect(item(3).locator('.docs-brand-chart-check')).toBeHidden();
  await expect(item(3).getByRole('button', { name: /^Series 3 #/ })).not.toHaveAccessibleName('Series 3 #F4F000, change it');
  await item(3).getByRole('button', { name: 'Series 3: back to Bland’s pick' }).click();
  await expect(item(3)).toContainText('Bland’s pick');
  // A clash between two of your colors shows on the one you just changed.
  const pick = async (n: number, hex: string) => {
    await item(n).getByRole('button', { name: new RegExp(`^Series ${n} #`) }).click();
    await page.getByRole('textbox', { name: 'HEX color' }).fill(hex);
    await page.keyboard.press('Escape');
  };
  await pick(4, '#854d38');
  await pick(5, '#7a5040');
  // Visible only: a folded warning keeps its words while it leaves.
  const clash = (n: number, other: number) => item(n).locator('.docs-brand-chart-check:visible', { hasText: `--chart-${other}` });
  await expect(clash(5, 4)).toHaveCount(1);
  await expect(clash(4, 5)).toHaveCount(0);
  await pick(4, '#7d4f3c');
  await expect(clash(4, 5)).toHaveCount(1);
  await expect(clash(5, 4)).toHaveCount(0);
  await expect(reset).toBeEnabled();
  await reset.click();
  await expect(reset).toBeDisabled();

  // Each preview sets the palette for its own theme, and its sample chart draws every series. The preview shows
  // under How to use only (Godwin 2026-11-23).
  await page.getByRole('tab', { name: 'How to use' }).click();
  const previews = page.locator('.docs-brand-preview');
  const series = (i: number, n: number) => previews.nth(i).evaluate((el, k) => getComputedStyle(el).getPropertyValue(`--chart-${k}`).trim(), n);
  expect(await series(0, 1)).toBe('#0062ff');
  expect(await series(1, 1)).toBe('#659cff');
  expect(await series(0, 8)).toBe(await root('--chart-8'));
  await expect(previews.first().locator('.docs-brand-chart-track').first().locator('span')).toHaveCount(8);
  await expect(previews.first().getByText('Series 8')).toBeVisible();
  await page.getByRole('tab', { name: 'Chart colors' }).click();

  // An extra color goes to series 2, but your pick there stays, over it, until Use Bland's pick; changing the
  // extra's color leaves it alone. Every color but the brand's can be picked, an extra's too.
  await pick(2, '#2b2bd0');
  await page.getByRole('tab', { name: 'Extra colors' }).click();
  await page.getByRole('button', { name: 'Add color' }).click();
  await page.getByRole('tab', { name: 'Chart colors' }).click();
  await expect(item(2).getByRole('button', { name: 'Series 2 #2B2BD0, change it' })).toBeVisible();
  await expect(item(2).getByRole('button', { name: 'Series 2: back to Bland’s pick' })).toBeVisible();
  await page.getByRole('tab', { name: 'Extra colors' }).click();
  await page.getByRole('button', { name: /^Extra color accent #/ }).click();
  await page.getByRole('textbox', { name: 'HEX color' }).fill('#e11d48');
  await page.keyboard.press('Escape');
  await page.getByRole('tab', { name: 'Chart colors' }).click();
  await expect(item(2).getByRole('button', { name: 'Series 2 #2B2BD0, change it' })).toBeVisible();
  await item(2).getByRole('button', { name: 'Series 2: back to Bland’s pick' }).click();
  await expect(item(2)).toContainText('Extra color accent');
  await expect(item(2)).toContainText('Tap to change');
  await page.getByRole('tab', { name: 'How to use' }).click();
  const css = page.locator('#use-in-a-project pre');
  await expect(css).toContainText('--chart-2: var(--accent-600);');
  await expect(css).toContainText('--chart-1: var(--brand-400);');
});

test('the page grid keeps columns on the 8 grid, leaves the rest to the margins, and switches at md and xl', async ({ page }) => {
  await page.goto('/#/styles/grid');
  const grid = page.locator('.docs-grid-live .bland-grid');
  const read = () =>
    grid.evaluate((g) => ({
      columns: getComputedStyle(g).gridTemplateColumns.split(' ').length,
      gap: getComputedStyle(g).columnGap,
      spans: [...g.children].map((c) => getComputedStyle(c).gridColumnStart),
    }));
  for (const [width, expected] of [
    [375, { columns: 4, gap: '8px', spans: ['span 4', 'span 4', 'span 4', 'span 2', 'span 2'] }],
    [800, { columns: 6, gap: '16px', spans: ['span 6', 'span 3', 'span 3', 'span 2', 'span 4'] }],
    [1440, { columns: 8, gap: '16px', spans: ['span 8', 'span 2', 'span 2', 'span 2', 'span 2'] }],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(read).toEqual(expected);
  }
  // A page grid at the Figma frame widths: column width and margins as in the Figma grid styles.
  // overflow hidden, so the window's scrollbar does not take width the Figma frames don't have.
  const measure = () =>
    page.evaluate(() => {
      document.documentElement.style.overflow = 'hidden';
      const g = document.createElement('div');
      g.className = 'bland-grid';
      g.innerHTML = '<div style="--span: 2"><div class="bland-grid" data-inset><i></i></div></div><div style="--span: 12"></div>';
      document.body.prepend(g);
      const cols = getComputedStyle(g).gridTemplateColumns.split(' ');
      const first = g.children[0]!.getBoundingClientRect();
      const out = {
        column: cols[0],
        margin: first.left - document.body.getBoundingClientRect().left,
        nested: getComputedStyle(g.querySelector('[data-inset] > i')!).gridColumnStart,
        cut: getComputedStyle(g.children[1]!).gridColumnStart,
      };
      g.remove();
      document.documentElement.style.overflow = '';
      return out;
    });
  for (const [width, column, margin, all] of [
    [360, '72px', 24, 'span 4'],
    [768, '104px', 32, 'span 6'],
    [912, '128px', 32, 'span 6'],
    [1024, '144px', 40, 'span 6'],
    [1280, '128px', 72, 'span 8'],
    [1440, '128px', 152, 'span 8'],
    [1536, '144px', 136, 'span 8'],
    [1920, '160px', 264, 'span 8'],
    [2560, '160px', 584, 'span 8'],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    expect(await measure()).toEqual({ column, margin, nested: all, cut: all });
  }
});

test('the Grid page sits on its own grid, and Shift+G or the switch shows its columns', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#/styles/grid');
  const overlay = page.locator('.docs-grid-overlay');
  await expect(overlay).toBeHidden();
  await page.keyboard.press('Shift+G');
  await expect(overlay).toBeVisible();
  const columns = await overlay.locator('span').evaluateAll((spans) =>
    spans.filter((s) => getComputedStyle(s).display !== 'none').map((s) => Math.round(s.getBoundingClientRect().left)),
  );
  expect(columns).toHaveLength(8);
  // The page header, a section and a note start on the first column.
  for (const selector of ['.docs-page-header', '.docs-grid-page > .docs-section', '.docs-grid-page .docs-section > .docs-note'])
    expect(Math.round((await page.locator(selector).first().boundingBox())!.x)).toBe(columns[0]);
  await expect(page.getByRole('button', { name: 'Show columns' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Hide columns' }).click();
  await expect(overlay).toBeHidden();
  await page.getByRole('button', { name: 'Show columns' }).click();
  await expect(overlay).toBeVisible();
});

// The Fonts tab's tests pick from its self-hosted presets (Fontsource packages): nothing touches the network.
const rootVar = (page: Page, name: string) => page.locator('html').evaluate((el, n) => el.style.getPropertyValue(n), name);
const computedVar = (page: Page, name: string) => page.locator('html').evaluate((el, n) => getComputedStyle(el).getPropertyValue(n).trim(), name);
const fontOf = (page: Page, selector: string) => page.locator(selector).first().evaluate((el) => getComputedStyle(el).fontFamily);
async function openFonts(page: Page) {
  await page.goto('/#/brand');
  await page.getByRole('tab', { name: 'Fonts' }).click();
}
/** Opens a role's font list (its sample is the toggle) if it is closed, and picks a font by its name. */
async function pickFont(page: Page, role: 'Body' | 'Heading' | 'Code', font: string) {
  const card = page.getByRole('region', { name: role });
  const toggle = card.getByRole('button', { name: new RegExp(`^${role} font:`) });
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
  // The name's label covers the row (and its radio), so press the row as a person would.
  await card.locator('.docs-font-row label').getByText(font, { exact: true }).click();
  await expect(card.getByRole('radio', { name: font, exact: true })).toBeChecked();
  await expect(card.locator('.bland-chip')).toHaveText(font);
}
/** The font a role's card shows in its Chip. */
const chipOf = (page: Page, role: string) => page.getByRole('region', { name: role }).locator('.bland-chip');
/** Whether a family's face in a weight has loaded, so text really draws in it. */
const fontLoaded = (page: Page, family: string, weight: string) =>
  page.evaluate(async ([f, w]) => (await document.fonts.load(`${w} 16px "${f}"`)).length > 0, [family, weight] as const);

test('the Fonts tab: a serif picked for Body is set on the root and every page uses it', async ({ page }) => {
  await openFonts(page);
  await expect(chipOf(page, 'Body')).toHaveText('Inter');
  await expect(chipOf(page, 'Heading')).toHaveText('Same as body');
  // Any font works in a project, not only the presets: the tab says how, with the CSS to copy.
  const own = page.getByRole('region', { name: 'Your own font' });
  await expect(own).toContainText('Your project can use any font');
  await expect(own.locator('pre')).toContainText('--font-body: "Acme Sans", system-ui, sans-serif;');
  await expect(chipOf(page, 'Code')).toHaveText('Geist Mono');
  await expect(page.getByRole('button', { name: 'Reset fonts' })).toBeDisabled();
  // The list opens from the sample and closes again.
  const toggle = page.getByRole('button', { name: /^Body font:/ });
  await expect(page.getByRole('radiogroup', { name: 'Body' })).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('radiogroup', { name: 'Body' }).getByRole('radio')).toHaveCount(6);
  // A press anywhere on a row picks its font, not only on the name: here on its "Serif", once the list has unfolded.
  await page.locator('.docs-font .docs-fold:not([hidden])').evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
  const serifText = page.getByRole('listitem').filter({ hasText: 'Source Serif 4' }).locator('.bland-list-item__alt').first();
  await serifText.scrollIntoViewIfNeeded();
  const serif = (await serifText.boundingBox())!;
  await page.mouse.click(serif.x + serif.width / 2, serif.y + serif.height / 2);
  await expect(chipOf(page, 'Body')).toHaveText('Source Serif 4');
  await toggle.click();
  await expect(page.getByRole('radiogroup', { name: 'Body' })).toBeHidden();
  await pickFont(page, 'Body', 'Lora');
  expect(await rootVar(page, '--font-body')).toBe('"Lora", serif');
  expect(await fontLoaded(page, 'Lora', '400')).toBe(true);
  expect(await fontOf(page, '.docs-font-sample[data-role="body"]')).toContain('Lora');
  expect(await fontOf(page, '.docs-font-sample[data-role="code"]')).toContain('Geist Mono');

  // Another page follows, component demos included, and a reload keeps it.
  await page.goto('/#/components/button');
  await expect(page.locator('.docs-page-header h1')).toBeVisible();
  expect(await fontOf(page, '.docs-content .bland-button')).toContain('Lora');
  await page.reload();
  expect(await rootVar(page, '--font-body')).toBe('"Lora", serif');
  expect(await fontLoaded(page, 'Lora', '500')).toBe(true);
});

test('the Fonts tab: Heading follows Body until it has its own font', async ({ page }) => {
  await openFonts(page);
  await pickFont(page, 'Body', 'DM Sans');
  expect(await rootVar(page, '--font-heading')).toBe('');
  expect(await computedVar(page, '--font-heading')).toBe('"DM Sans", system-ui, sans-serif');
  expect(await fontOf(page, '.docs-page-header h1')).toContain('DM Sans');

  await pickFont(page, 'Heading', 'Playfair Display');
  expect(await rootVar(page, '--font-heading')).toBe('"Playfair Display", serif');
  expect(await fontLoaded(page, 'Playfair Display', '600')).toBe(true);
  expect(await fontOf(page, '.docs-page-header h1')).toContain('Playfair Display');
  expect(await fontOf(page, '.docs-font-sample[data-role="body"]')).toContain('DM Sans');

  await pickFont(page, 'Heading', 'Same as body');
  expect(await rootVar(page, '--font-heading')).toBe('');
  expect(await fontOf(page, '.docs-page-header h1')).toContain('DM Sans');
});

test('the Fonts tab: How to use gives the font lines, the install line and the imports', async ({ page }) => {
  await openFonts(page);
  await page.getByRole('tab', { name: 'How to use' }).click();
  await expect(page.locator('.docs-font-install')).toHaveCount(0); // Inter needs nothing: bland-ui/fonts.css loads it
  await page.getByRole('tab', { name: 'Fonts' }).click();
  await pickFont(page, 'Body', 'Source Serif 4');
  await pickFont(page, 'Heading', 'Geist');
  await page.getByRole('tab', { name: 'How to use' }).click();
  const css = page.locator('#use-in-a-project pre').first();
  await expect(css).toContainText('--font-body: "Source Serif 4", serif;');
  await expect(css).toContainText('--font-heading: "Geist", system-ui, sans-serif;');
  await expect(css).not.toContainText('--font-code');
  await expect(page.locator('.docs-font-install pre')).toHaveText('npm install @fontsource/source-serif-4 @fontsource/geist');
  await expect(page.locator('.docs-font-imports pre')).toHaveText(
    ['@import "@fontsource/source-serif-4/400.css";', '@import "@fontsource/source-serif-4/600.css";', '@import "@fontsource/geist/600.css";'].join('\n'),
  );

  // While headings follow the body font, it needs the same weights: body 400 and 600 (Body -bold is 600 since 2026-12-22).
  await page.getByRole('tab', { name: 'Fonts' }).click();
  await pickFont(page, 'Heading', 'Same as body');
  await page.getByRole('tab', { name: 'How to use' }).click();
  await expect(page.locator('.docs-font-install pre')).toHaveText('npm install @fontsource/source-serif-4');
  await expect(page.locator('.docs-font-imports pre')).toContainText('@import "@fontsource/source-serif-4/600.css";');
});

test('the Fonts tab: Reset fonts goes back to Inter', async ({ page }) => {
  await openFonts(page);
  await pickFont(page, 'Body', 'Lora');
  await pickFont(page, 'Heading', 'Geist');
  await page.getByRole('button', { name: 'Reset fonts' }).click();
  expect(await rootVar(page, '--font-body')).toBe('');
  expect(await rootVar(page, '--font-heading')).toBe('');
  expect(await fontOf(page, '.docs-page-header h1')).toContain('Inter');
  await expect(chipOf(page, 'Body')).toHaveText('Inter');
  await expect(chipOf(page, 'Heading')).toHaveText('Same as body');
  await expect(page.getByRole('button', { name: 'Reset fonts' })).toBeDisabled();
  await page.reload();
  expect(await rootVar(page, '--font-body')).toBe('');
});

test('the Fonts tab: a code font picked is set on the root, and Code text on other pages uses it', async ({ page }) => {
  await openFonts(page);
  const toggle = page.getByRole('button', { name: /^Code font:/ });
  await toggle.click();
  const list = page.getByRole('radiogroup', { name: 'Code' });
  await expect(list.getByRole('radio')).toHaveCount(4);
  await expect(list.getByRole('radio', { name: 'Geist Mono', exact: true })).toBeChecked();
  await expect(page.getByRole('region', { name: 'Code' }).getByRole('listitem').filter({ hasText: 'Fira Code' })).toContainText('Ligatures');

  await pickFont(page, 'Code', 'JetBrains Mono');
  expect(await rootVar(page, '--font-code')).toBe('"JetBrains Mono", ui-monospace, monospace');
  expect(await fontLoaded(page, 'JetBrains Mono', '400')).toBe(true);
  expect(await fontLoaded(page, 'JetBrains Mono', '600')).toBe(true);
  expect(await fontOf(page, '.docs-font-sample[data-role="code"]')).toContain('JetBrains Mono');
  expect(await fontOf(page, '.docs-font-sample[data-role="body"]')).toContain('Inter');

  // A CodeText on another page follows.
  await page.goto('/#/components/code-snippet');
  await expect(page.locator('.docs-page-header h1')).toBeVisible();
  expect(await fontOf(page, '.docs-content .bland-code-text code')).toContain('JetBrains Mono');
});

test('the Fonts tab: Reset fonts brings back Geist Mono for code', async ({ page }) => {
  await openFonts(page);
  await pickFont(page, 'Code', 'Fira Code');
  await expect(page.getByRole('button', { name: 'Reset fonts' })).toBeEnabled();
  await page.getByRole('button', { name: 'Reset fonts' }).click();
  expect(await rootVar(page, '--font-code')).toBe('');
  expect(await fontOf(page, '.docs-font-sample[data-role="code"]')).toContain('Geist Mono');
  await expect(chipOf(page, 'Code')).toHaveText('Geist Mono');
  await expect(page.getByRole('radiogroup', { name: 'Code' }).getByRole('radio', { name: 'Geist Mono', exact: true })).toBeChecked();
  await page.reload();
  expect(await rootVar(page, '--font-code')).toBe('');
});

test('the Fonts tab: How to use gives the code font line, its install and its imports', async ({ page }) => {
  await openFonts(page);
  await pickFont(page, 'Code', 'Fira Code');
  await page.getByRole('tab', { name: 'How to use' }).click();
  const css = page.locator('#use-in-a-project pre').first();
  await expect(css).toContainText('--font-code: "Fira Code", ui-monospace, monospace;');
  await expect(css).not.toContainText('--font-body');
  await expect(page.locator('.docs-font-install pre')).toHaveText('npm install @fontsource/fira-code');
  await expect(page.locator('.docs-font-imports pre')).toHaveText(['@import "@fontsource/fira-code/400.css";', '@import "@fontsource/fira-code/500.css";', '@import "@fontsource/fira-code/600.css";'].join('\n'));
  await expect(page.locator('#use-in-a-project')).toContainText('it loads Inter and Geist Mono');
});

test('the Typography page names the picked fonts in its values', async ({ page }) => {
  await openFonts(page);
  await pickFont(page, 'Body', 'DM Sans');
  await pickFont(page, 'Code', 'JetBrains Mono');
  await page.goto('/#/styles/typography');
  await expect(page.locator('.docs-page-header h1')).toBeVisible();
  const families = page.getByRole('table', { name: 'Font families tokens' });
  const family = (css: string) => families.getByRole('row').filter({ has: page.locator('.docs-token').getByText(css, { exact: true }) }).locator('.docs-value');
  await expect(family('--font-body')).toHaveText('"DM Sans", system-ui, sans-serif');
  await expect(family('--font-heading')).toHaveText('"DM Sans", system-ui, sans-serif');
  await expect(family('--font-code')).toHaveText('"JetBrains Mono", ui-monospace, monospace');
  const row = (css: string) => page.locator('.docs-type-row').filter({ has: page.getByText(css, { exact: true }) });
  await expect(row('--type-display-lg').locator('.docs-value')).toHaveText('600 83px/88px "DM Sans", system-ui, sans-serif');
  await expect(row('--type-code-body-md').locator('.docs-value')).toContainText('"JetBrains Mono"');
  await expect(page.locator('.docs-content')).not.toContainText('"Inter", system-ui');
  // Reset goes back to Bland's own.
  await page.goto('/#/brand');
  await page.getByRole('tab', { name: 'Fonts' }).click();
  await page.getByRole('button', { name: 'Reset fonts' }).click();
  await page.goto('/#/styles/typography');
  await expect(row('--type-display-lg').locator('.docs-value')).toHaveText('600 83px/88px "Inter", system-ui, sans-serif');
});

/** How far the page scrolls sideways: 0 when nothing runs past the screen. */
const sidewaysScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe('on a phone', () => {
  test.use({ viewport: { width: 320, height: 700 }, hasTouch: true });

  for (const path of ['', 'installation', 'brand', 'changelog', ...stylePages.map((p) => `styles/${p}`), ...storyIds.map((id) => `components/${id}`)]) {
    test(`/${path} never scrolls sideways`, async ({ page }) => {
      await page.goto(`/#/${path}`);
      await expect(page.locator('.docs-page-header h1')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await sidewaysScroll(page)).toBe(0);
      // The page clips what runs past it, so the title, its button and the links at the foot are checked on their own.
      for (const part of await page.locator('.docs-title-row > *, .docs-pager-link').filter({ visible: true }).all()) {
        const box = (await part.boundingBox())!;
        expect(box.x + box.width).toBeLessThanOrEqual(320);
      }
    });
  }

  test('the Changelog year fills the row, a button at each end', async ({ page }) => {
    await page.goto('/#/changelog');
    const row = (await page.getByRole('navigation', { name: 'Release dates' }).boundingBox())!;
    const year = (await page.locator('.docs-log-year').boundingBox())!;
    expect(year.width).toBeCloseTo(row.width, 0);
    const older = (await page.getByRole('button', { name: /^Previous year/ }).boundingBox())!;
    const newer = (await page.getByRole('button', { name: /^Next year/ }).boundingBox())!;
    expect(older.x - year.x).toBeCloseTo(year.x + year.width - newer.x - newer.width, 0);
    expect(older.x - year.x).toBeLessThan(12);
  });

  // Godwin 2026-12-16 (Figma 7763:248866): the panel floats over the bottom of the preview at a fixed height.
  for (const height of [568, 745])
    test(`the playground and its panel fit a ${height} tall screen together, and only the panel scrolls`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height });
      await page.goto('/#/components/button');
      const box = page.locator('.docs-play-box');
      const demo = page.locator('.docs-demo-stage .bland-button');
      await expect(page.locator('.docs-panel')).toBeVisible();
      await expect.poll(() => page.locator('.docs-panel').evaluate((el) => el.getAnimations().length)).toBe(0);
      const top = (await page.locator('.docs-topbar').boundingBox())!.height;
      expect((await box.boundingBox())!.height).toBeLessThanOrEqual(height - top);

      const before = (await demo.boundingBox())!;
      const boxTop = (await box.boundingBox())!.y;
      const panel = (await page.locator('.docs-panel').boundingBox())!;
      expect(before.y + before.height).toBeLessThan(panel.y);
      const scroller = page.locator('.docs-panel .bland-scroll-area__viewport');
      await scroller.evaluate((el) => el.scrollTo(0, el.scrollHeight));
      expect(await scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
      expect((await demo.boundingBox())!.y - (await box.boundingBox())!.y).toBeCloseTo(before.y - boxTop, 0);
    });

  test('a demo taller than the phone preview starts at its top, under the panel', async ({ page }) => {
    await page.goto('/#/components/sidebar');
    const stage = page.getByTestId('demo-stage');
    await expect(stage).toBeVisible();
    expect(await stage.evaluate((el) => [el.scrollTop, el.scrollHeight > el.clientHeight])).toEqual([0, true]);
    const covered = () =>
      page.locator('.docs-panel').evaluate((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + 40));
      });
    await page.locator('.docs-play-box').evaluate((el) => el.scrollIntoView({ block: 'end' }));
    await expect.poll(covered).toBe(true);
  });

  test('picking a Changelog date keeps the row of dates in place, and the picked date in view', async ({ page }) => {
    await page.goto('/#/changelog');
    const dates = page.getByRole('navigation', { name: 'Release dates' });
    const link = dates.getByRole('link', { name: '21st Nov' });
    await link.scrollIntoViewIfNeeded();
    const before = (await dates.boundingBox())!.y;
    await link.click();
    await expect(link).toHaveAttribute('aria-current', 'page');
    await expect(link).toBeInViewport({ ratio: 1 });
    expect((await dates.boundingBox())!.y).toBeCloseTo(before, 0);
  });

  test('the Fonts tab fits the screen, with a long font picked and a font list open', async ({ page }) => {
    await page.goto('/#/brand');
    await page.getByRole('tab', { name: 'Fonts' }).click();
    await pickFont(page, 'Heading', 'Playfair Display');
    await page.getByRole('button', { name: /^Body font:/ }).click();
    await expect(page.getByRole('radiogroup', { name: 'Body' })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await sidewaysScroll(page)).toBe(0);
  });

  test('the Fonts tab fits the screen with the code font list open', async ({ page }) => {
    await page.goto('/#/brand');
    await page.getByRole('tab', { name: 'Fonts' }).click();
    await pickFont(page, 'Code', 'IBM Plex Mono');
    await expect(page.getByRole('radiogroup', { name: 'Code' })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await sidewaysScroll(page)).toBe(0);
    // Each row fits: no font's name is cut short by what the font is known for.
    for (const name of await page.getByRole('radiogroup', { name: 'Code' }).locator('.bland-list-item__title').all())
      expect(await name.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  });

  test('the brand contrast breakdown stays inside its card as a stacked list', async ({ page }) => {
    await page.goto('/#/brand');
    await page.getByRole('button', { name: /^Brand color #/ }).click();
    await page.getByRole('textbox', { name: 'HEX color' }).fill('#224B8D');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Show breakdown' }).click();
    const list = page.getByRole('list', { name: 'Color pairs that are hard to read' });
    await expect(list).toBeVisible();
    await expect(page.getByRole('table', { name: 'Color pairs that are hard to read' })).toBeHidden(); // the table is for wider screens
    const card = (await page.locator('.docs-brand-card').first().boundingBox())!;
    for (const box of [await list.boundingBox(), await page.locator('.docs-brand-contrast .bland-banner').boundingBox()])
      expect(box!.x + box!.width).toBeLessThanOrEqual(card.x + card.width);
    expect(await sidewaysScroll(page)).toBe(0);
  });

  test('the theme and search bar slides away while scrolling down and comes back on a scroll up', async ({ page }) => {
    await page.goto('/#/components/button');
    const toolbar = page.locator('.docs-toolbar');
    const top = page.locator('.docs-topbar');
    const hidden = async () => (await toolbar.boundingBox())!.y + (await toolbar.boundingBox())!.height <= (await top.boundingBox())!.y + (await top.boundingBox())!.height + 1;
    await page.mouse.wheel(0, 600);
    await expect.poll(hidden).toBe(true);
    await page.mouse.wheel(0, -100);
    await expect.poll(hidden).toBe(false);
    await expect(page.getByRole('button', { name: 'Switch to dark' })).toBeInViewport();
    // Near the top it always shows.
    await page.mouse.wheel(0, 600);
    await expect.poll(hidden).toBe(true);
    await page.evaluate(() => window.scrollTo({ top: 0 }));
    await expect.poll(hidden).toBe(false);
  });

  test('the menu button opens the sidebar from the right and pushes the page left; the strip, Escape or a link closes it', async ({ page }) => {
    await page.goto('/#/components/button');
    const nav = page.getByRole('navigation', { name: 'Docs' });
    const main = page.locator('.docs-main');
    await expect(nav).toBeHidden();
    const before = (await main.boundingBox())!.x;
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await expect(nav).toBeVisible();
    await expect(page.getByRole('button', { name: 'Hide menu' })).toHaveAttribute('aria-expanded', 'true');
    const sidebar = (await page.locator('.docs-sidebar').boundingBox())!;
    await expect.poll(async () => (await page.locator('.docs-sidebar').boundingBox())!.x).toBe(320 - sidebar.width);
    await expect.poll(async () => (await main.boundingBox())!.x).toBe(before - sidebar.width);
    await expect(page.getByRole('button', { name: 'Hide menu' })).toBeInViewport(); // pushed along, it stays in the strip
    expect(await sidewaysScroll(page)).toBe(0);
    // Hide comes in beside the EyeClosed button and closes the menu too.
    await page.locator('.docs-topbar-hide').click();
    await expect(nav).toBeHidden();
    await expect(page.locator('.docs-topbar-hide')).toHaveCSS('opacity', '0');
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page.mouse.click(10, 400); // the strip of page beside the menu
    await expect(nav).toBeHidden();
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page.keyboard.press('Escape');
    await expect(nav).toBeHidden();
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await nav.getByRole('link', { name: 'Colors' }).click();
    await expect(page).toHaveURL(/#\/styles\/colors$/);
    await expect(nav).toBeHidden();
    await expect.poll(async () => (await main.boundingBox())!.x).toBe(before);
  });

  test('the Grid page\'s columns switch floats at the bottom right, wherever the page is scrolled', async ({ page }) => {
    await page.goto('/#/styles/grid');
    await page.mouse.wheel(0, 1500);
    const button = page.getByRole('button', { name: 'Show columns' });
    await expect(button).toBeInViewport();
    const box = (await button.boundingBox())!;
    expect(Math.round(box.x + box.width)).toBe(320 - 16);
    expect(Math.round(box.y + box.height)).toBe(700 - 16);
    await button.click();
    await expect(page.locator('.docs-grid-overlay')).toBeVisible();
  });

  test('a swipe to the left opens the menu and one to the right closes it; a row that can still scroll scrolls first', async ({ page }) => {
    // A one-finger swipe, as touch events from the element under its start.
    const swipe = (selector: string, dx: number) =>
      page.locator(selector).first().evaluate((el, dx) => {
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + Math.min(r.height / 2, 20);
        const touch = (cx: number) => new Touch({ identifier: 1, target: el, clientX: cx, clientY: y });
        el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [touch(x)], changedTouches: [touch(x)] }));
        el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [touch(x + dx)] }));
      }, dx);
    const nav = page.getByRole('navigation', { name: 'Docs' });
    await page.goto('/#/brand');
    await swipe('.docs-page-header', -120);
    await expect(nav).toBeVisible();
    await swipe('.docs-sidebar', 120);
    await expect(nav).toBeHidden();
    // The Brand page's tab row overflows at 320: while it can scroll further, a swipe on it does not open the menu.
    const row = page.locator('.docs-brand-tabs .bland-scroll-area__viewport').first();
    await swipe('.docs-brand-tabs .bland-scroll-area__viewport', -120);
    await expect(nav).toBeHidden();
    await row.evaluate((el) => (el.scrollLeft = el.scrollWidth));
    await swipe('.docs-brand-tabs .bland-scroll-area__viewport', -120);
    await expect(nav).toBeVisible();
  });

  test('after a tap on the theme switch the bar still slides away on scroll', async ({ page }) => {
    await page.goto('/#/components/button');
    await page.locator('.docs-theme').tap(); // focus stays on it
    await page.mouse.wheel(0, 600);
    await expect.poll(async () => (await page.locator('.docs-toolbar').evaluate((el) => getComputedStyle(el).translate))).not.toBe('none');
  });

  test('the menu, search and color picker fit the screen', async ({ page }) => {
    await page.goto('/#/brand');
    await page.getByRole('button', { name: /^Brand color #/ }).click();
    const picker = (await page.getByRole('dialog', { name: 'Pick a brand color' }).boundingBox())!;
    expect(picker.x).toBeGreaterThanOrEqual(0);
    expect(picker.x + picker.width).toBeLessThanOrEqual(320);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await expect(page.getByRole('navigation', { name: 'Docs' })).toBeVisible();
    expect(await sidewaysScroll(page)).toBe(0);
    await page.getByRole('button', { name: 'Hide menu' }).click();
    await page.getByRole('button', { name: /Search Bland/ }).click();
    await page.keyboard.type('button');
    expect(await sidewaysScroll(page)).toBe(0);
  });
});

test('the Dropdown playground: searchable waits for multi-select, then shows the search row', async ({ page }) => {
  await page.goto('/#/components/dropdown');
  const toggle = page.locator('#ctl-searchable');
  await expect(toggle).toBeDisabled();
  await expect(toggle).toHaveAccessibleDescription('Works only when type is multi-select.');
  await pickOption(page, 'type', 'multi-select');
  await expect(toggle).toBeEnabled();
  await expect(page.locator('#ctl-searchable-note')).toHaveCount(0);
  await toggle.click();
  await page.getByTestId('demo-stage').locator('.bland-dropdown__button').click();
  await expect(page.getByRole('searchbox', { name: 'Search…' })).toBeFocused();
  await page.keyboard.type('aus');
  await expect(page.getByRole('option')).toHaveText(['Australia']);
});

test('a control with no effect is disabled, says what it needs, and leaves the demo and the code', async ({ page }) => {
  await page.goto('/#/components/slider');
  const code = page.locator('.docs-example-code code');
  const grip = page.locator('#ctl-grip');
  // A switch, off while it waits; its pick comes back with it.
  await expect(grip).toBeDisabled();
  await expect(grip).not.toBeChecked();
  await expect(grip).toHaveAccessibleDescription('Works only when track is inset.');
  await pickOption(page, 'type', 'double');
  await expect(code).toContainText('type="double"');
  await pickOption(page, 'track', 'inset');
  await expect(grip).toBeEnabled();
  await expect(grip).toBeChecked();
  // A choice, back at its first value while it waits.
  const type = page.locator('#ctl-type');
  await expect(type).toBeDisabled();
  await expect(type).toHaveAccessibleDescription('Works only when track is thin or thick.');
  await expect(type.locator('.docs-row-value')).toHaveText('single');
  await expect(code).not.toContainText('type="double"');
  await pickOption(page, 'track', 'thin');
  await expect(type.locator('.docs-row-value')).toHaveText('double');

  // Typed text, and a control that needs two others: the line names the first one missing.
  await page.goto('/#/components/avatar');
  const count = page.locator('#ctl-bottomCount');
  await expect(count).toBeDisabled();
  await expect(count).toHaveAccessibleDescription('Works only when bottomSlot is count.');
  await pickOption(page, 'size', 'md');
  await pickOption(page, 'bottomSlot', 'count');
  await expect(count).toHaveAccessibleDescription('Works only when size is xl, 2xl or 3xl.');
  await pickOption(page, 'size', '2xl');
  await expect(count).toBeEnabled();
  // The initials wait for a photo that fails, but stay in the code: that is how Avatar is used.
  await expect(page.locator('#ctl-initials')).toBeDisabled();
  await expect(code).toContainText('initials="AL"');
});

test('every playground control that waits for another names real controls and values', async ({ page }) => {
  await page.goto('/#/');
  const wrong = await page.evaluate(async () => {
    const load = (path: string) => import(/* @vite-ignore */ path);
    const { stories, componentDocs } = await load('/docs/data.ts');
    const { buildControls } = await load('/docs/demo.tsx');
    const out: string[] = [];
    for (const { id, story } of stories) {
      if (!story.demo?.needs) continue;
      const controls = new Map<string, any>(buildControls(story.demo, componentDocs[story.demo.component]?.props ?? []).map((c: any) => [c.name, c.control]));
      for (const [name, need] of Object.entries<any>(story.demo.needs)) {
        if (!controls.has(name)) out.push(`${id}: ${name} is not a control`);
        for (const n of [need].flat()) {
          if (n.when) continue;
          const control = controls.get(n.prop);
          const values = control?.kind === 'boolean' ? ['true', 'false'] : (control?.options ?? []).map(String);
          if (!(n.prop in story.demo.args)) out.push(`${id}: ${n.prop} has no value at first`);
          for (const v of [n.value].flat()) if (!values.includes(String(v))) out.push(`${id}: ${n.prop} is never ${v}`);
        }
      }
    }
    return out;
  });
  expect(wrong).toEqual([]);
});

test('the Dropdown variants: the multi-select shows its search row, in a menu that stops at 380', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1200 });
  await page.goto('/#/components/dropdown');
  await page.locator('.docs-pick', { hasText: 'type' }).locator('.docs-pick-button').click();
  await page.getByRole('menuitemradio', { name: 'multi-select', exact: true }).click();
  const field = page.locator('.docs-variants-box .bland-dropdown').first();
  await field.scrollIntoViewIfNeeded();
  await field.locator('.bland-dropdown__button').click();
  await expect(page.getByRole('searchbox', { name: 'Search…' })).toBeFocused();
  await expect.poll(() => page.locator('.bland-menu', { has: page.getByRole('searchbox') }).evaluate((e) => (e as HTMLElement).offsetHeight)).toBe(380);
});
