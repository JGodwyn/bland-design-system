// Behaviour of Banner: no live role by default, the close button, keyboard and layout.
import { expect, test, type Page } from '@playwright/test';
import { css, tokenColor } from './feedback-helpers';
import { openStory } from './stories';

test.beforeEach(async ({ page }) => {
  await openStory(page, 'banner', 'light');
});

test('a banner has no live role unless one is passed, and spans its container', async ({ page }) => {
  const banner = page.locator('.bland-banner').first();
  await expect(banner).not.toHaveAttribute('role');
  const frame = (await page.getByTestId('frame-light').locator('.pg-stack').first().boundingBox())!;
  expect((await banner.boundingBox())!.width).toBe(frame.width);
});

const statuses: [status: string, tint: string][] = [['info', 'brand'], ['danger', 'danger'], ['success', 'success'], ['warning', 'warning']];

test('the icon sits in a pale strip on surface-raised; colored makes the strip strong and the surface pale', async ({ page }) => {
  for (const [status, tint] of statuses) {
    for (const colored of [false, true]) {
      const banner = page.locator(`.bland-banner[data-status="${status}"][data-colored="${colored}"]`).first();
      const strip = banner.locator('.bland-banner__icon-section');
      expect(await css(banner, 'background-color')).toBe(await tokenColor(page, colored ? `--surface-${tint}-light` : '--surface-raised'));
      expect(await css(strip, 'background-color')).toBe(await tokenColor(page, `--surface-${tint}-${colored ? 'strong' : 'light'}`));
      expect(await css(strip.locator('.bland-icon'), 'color')).toBe(await tokenColor(page, colored ? '--icon-on-color' : `--icon-${tint}`));
      // The pale outline outside; the status border is drawn over the sections.
      expect(await css(banner, 'box-shadow')).toBe(`${await tokenColor(page, `--surface-${tint}-light`)} 0px 0px 0px 2px`);
      const border = await banner.evaluate((el) => getComputedStyle(el, '::after').boxShadow);
      expect(border).toBe(`${await tokenColor(page, `--border-${tint}`)} 0px 0px 0px 1px inset`);
    }
  }
});

test('neutral is gray, with an inverse strip when colored', async ({ page }) => {
  for (const [colored, bg, strip, icon] of [[false, '--surface-raised', '--surface-300', '--icon-subtle'], [true, '--surface-200', '--surface-inverse', '--icon-inverse']]) {
    const banner = page.locator(`.bland-banner[data-status="neutral"][data-colored="${colored}"]`).first();
    const section = banner.locator('.bland-banner__icon-section');
    expect(await css(banner, 'background-color')).toBe(await tokenColor(page, bg as string));
    expect(await css(section, 'background-color')).toBe(await tokenColor(page, strip as string));
    expect(await css(section.locator('.bland-icon'), 'color')).toBe(await tokenColor(page, icon as string));
    expect(await banner.evaluate((el) => getComputedStyle(el, '::after').boxShadow)).toContain(await tokenColor(page, '--border-bold'));
  }
});

test('heights match Figma: 40 on one line, 48 with sm Buttons, 66 vertical, 96 with the strip on top', async ({ page }) => {
  const height = async (selector: string, hasText: string) => (await page.locator(`.bland-banner${selector}`, { hasText }).first().boundingBox())!.height;
  expect(await height('[data-orientation="horizontal"]', 'Banners display important announcements (info)')).toBe(40);
  expect(await height('[data-orientation="horizontal"]', 'A new version is available')).toBe(48);
  expect(await height('[data-orientation="vertical"]', 'Banners display important announcements (danger)')).toBe(66);
  expect(await height('[data-icon-placement="top"]', 'Banners display important announcements (danger)')).toBe(96);
});

test('the strip is full height at the side, or full width across the top; no icon, no strip', async ({ page }) => {
  const side = page.getByTestId('wrapping');
  const root = (await side.boundingBox())!;
  const strip = (await side.locator('.bland-banner__icon-section').boundingBox())!;
  expect([strip.width, strip.height]).toEqual([36, root.height]);

  const top = page.locator('.bland-banner[data-icon-placement="top"]').first();
  const topRoot = (await top.boundingBox())!;
  const topStrip = (await top.locator('.bland-banner__icon-section').boundingBox())!;
  expect([topStrip.width, topStrip.height]).toEqual([topRoot.width, 30]);

  const bare = page.locator('.bland-banner', { hasText: 'No icon, horizontal' });
  await expect(bare.locator('.bland-banner__icon-section')).toHaveCount(0);
  const text = (await bare.locator('.bland-message__text').boundingBox())!;
  expect(text.x - (await bare.boundingBox())!.x).toBe(12); // space-md without a strip
});

test('the close button is a named 24px Icon Button with a 20px icon-subtle X, and works by keyboard', async ({ page }) => {
  const close = page.getByRole('button', { name: 'Dismiss maintenance notice' });
  const box = (await close.boundingBox())!;
  expect([box.width, box.height]).toEqual([24, 24]);
  const icon = close.locator('.bland-icon');
  expect((await icon.boundingBox())!.width).toBe(20);
  expect(await css(icon, 'color')).toBe(await tokenColor(page, '--icon-subtle'));

  await close.focus();
  expect(await css(close, 'outline-style')).toBe('solid');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('dismissed')).toBeVisible();
  await expect(page.getByTestId('dismissible')).toHaveCount(0);
});

test('vertical banners put the actions under the text; horizontal ones keep them on the line', async ({ page }) => {
  const vertical = page.locator('.bland-banner', { hasText: 'Payment failed' });
  const text = (await vertical.locator('.bland-message__text').boundingBox())!;
  const actions = (await vertical.locator('.bland-message__actions').boundingBox())!;
  expect(actions.y - (text.y + text.height)).toBe(8); // space-sm (Figma; Notification has space-md)
  expect(actions.height).toBe(32); // Buttons default to sm

  const horizontal = page.locator('.bland-banner', { hasText: 'A new version is available' }).first();
  const line = (await horizontal.locator('.bland-message__content').boundingBox())!;
  const inline = (await horizontal.locator('.bland-message__actions').boundingBox())!;
  expect(inline.x).toBeGreaterThanOrEqual(line.x + line.width);
  expect(inline.height).toBe(32);
});

test("Buttons in the actions default to sm; a Button's own size wins", async ({ page }) => {
  const sizes = await page
    .locator('.bland-banner .bland-message__actions .bland-button:not(:has-text("Own size"))')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-size')));
  expect(sizes.length).toBeGreaterThan(0);
  expect(new Set(sizes)).toEqual(new Set(['sm']));
  await expect(page.getByRole('button', { name: 'Own size' })).toHaveAttribute('data-size', 'xs');
  // Elsewhere the default is still md, and the close button keeps xs.
  await expect(page.locator('.bland-banner .bland-message__close').first()).toHaveAttribute('data-size', 'xs');
});

for (const [name, pick] of [
  ['one line', (page: Page) => page.locator('.bland-banner', { hasText: 'A new version is available' }).first()],
  ['wrapped', (page: Page) => page.getByTestId('wrapping')],
] as const) test(`on a horizontal banner the first line centres on its sm Buttons (${name})`, async ({ page }) => {
  if (name === 'wrapped') await page.setViewportSize({ width: 800, height: 900 });
  const banner = pick(page);
  const mid = async (sel: string) => {
    const b = (await banner.locator(sel).first().boundingBox())!;
    return b.y + b.height / 2;
  };
  const button = await mid('.bland-message__actions .bland-button');
  const text = (await banner.locator('.bland-message__description').boundingBox())!;
  if (name === 'wrapped') expect(text.height).toBeGreaterThanOrEqual(48);
  expect(Math.abs(text.y + 12 - button)).toBeLessThanOrEqual(0.5); // half of the first 24px line
  expect(Math.abs((await mid('.bland-message__icon')) - button)).toBeLessThanOrEqual(0.5);
  expect(Math.abs((await mid('.bland-message__close')) - button)).toBeLessThanOrEqual(0.5);
});

test('a horizontal banner with a close and no Buttons keeps it on the first line of wrapped text', async ({ page }) => {
  const banner = page.locator('.bland-banner', { hasText: 'Your trial ends in three days' });
  await page.setViewportSize({ width: 700, height: 900 });
  const text = (await banner.locator('.bland-message__description').boundingBox())!;
  const close = (await banner.locator('.bland-message__close').boundingBox())!;
  expect(text.height).toBeGreaterThanOrEqual(48);
  expect(close.y).toBe(text.y);
});
