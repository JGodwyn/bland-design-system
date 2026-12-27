// Behaviour of Segmented bar: native radio group (arrow keys, name, disabled), tabs with panels, colors.
import { expect, test } from '@playwright/test';
import { tokenColor } from './feedback-helpers';
import { openStory } from './stories';

test.beforeEach(async ({ page }) => {
  await openStory(page, 'segmented-bar', 'light');
});

test('without panels it is a radio group: arrow keys select, the value is reported', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Range' });
  const week = group.getByRole('radio', { name: 'Week' });
  await expect(week).toBeChecked();
  await week.focus();
  await page.keyboard.press('ArrowRight');
  await expect(group.getByRole('radio', { name: 'Month' })).toBeChecked();
  await expect(page.getByTestId('radios-value')).toHaveText('month');
  await group.getByRole('radio', { name: 'Day' }).click();
  await expect(page.getByTestId('radios-value')).toHaveText('day');
  const names = await group.getByRole('radio').evaluateAll((els) => new Set(els.map((e) => (e as HTMLInputElement).name)).size);
  expect(names).toBe(1);
});

test('a disabled segment cannot be chosen; icon only segments keep their label as the name', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Icons md' });
  await expect(group.getByRole('radio', { name: 'Off' })).toBeDisabled();
  await expect(group.getByRole('radio', { name: 'Info' })).toBeVisible();
});

test('with panels it is a tab list that shows the selected panel', async ({ page }) => {
  const root = page.getByTestId('tabs');
  await expect(root.getByRole('tablist', { name: 'Views' })).toBeVisible();
  await root.getByRole('tab', { name: 'Week' }).click();
  await expect(root.getByRole('tabpanel')).toHaveText('Week view');
});

test('selected segment: Segment/selected fill, the near elevation and the bold label; fills the track equally', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Three md' });
  const item = (name: string) => group.locator('.bland-segmented-bar__item', { hasText: name });
  const thumb = group.locator('.bland-segmented-bar__thumb');
  expect(await thumb.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(await tokenColor(page, '--segment-selected'));
  expect(await thumb.evaluate((e) => getComputedStyle(e).boxShadow)).not.toBe('none');
  expect(await thumb.boundingBox()).toEqual(await item('Week').boundingBox());
  expect(await item('Week').evaluate((e) => getComputedStyle(e).fontWeight)).toBe('600');
  // Segments are rad-md (8) since 2026-10-19, drawn doubled by .bland-smooth where corner-shape works.
  expect(await item('Week').evaluate((e) => getComputedStyle(e).getPropertyValue('--bland-radius').trim())).toBe('8px');
  const widths = await group.locator('.bland-segmented-bar__item').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().width)));
  expect(new Set(widths).size).toBe(1);
  expect(await group.evaluate((e) => e.getBoundingClientRect().height)).toBe(32);
});

test('sm: a 24 track of 20 segments, body-md labels, rad-sm (4) corners', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Three sm' });
  const item = group.locator('.bland-segmented-bar__item', { hasText: 'Week' });
  expect(await group.evaluate((e) => e.getBoundingClientRect().height)).toBe(24);
  expect(await item.evaluate((e) => e.getBoundingClientRect().height)).toBe(20);
  expect(await item.evaluate((e) => getComputedStyle(e).fontSize)).toBe('14px');
  for (const part of [group, item, group.locator('.bland-segmented-bar__thumb')]) {
    expect(await part.evaluate((e) => getComputedStyle(e).getPropertyValue('--bland-radius').trim())).toBe('4px');
  }
});

test('the selected segment slides to a pressed one', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Range' });
  const thumb = group.locator('.bland-segmented-bar__thumb');
  await group.getByRole('radio', { name: 'Day' }).click();
  await expect(thumb).toHaveAttribute('data-moving', '');
  await expect.poll(async () => (await thumb.boundingBox())!.x).toBe((await group.locator('.bland-segmented-bar__item').first().boundingBox())!.x);
});

test('the selection follows its segment when the bar resizes right after it was placed', async ({ page }) => {
  // The landing page in Safari's engine (2026-12-27): the page's styles arrived between the bar's first render and
  // the browser's first resize report, and the thumb stayed where the segment had been.
  const off = await page.getByRole('radiogroup', { name: 'Range' }).evaluate(async (track) => {
    const bar = track.parentElement!;
    track.querySelector<HTMLInputElement>('input[value="month"]')!.click();
    // React renders and places the thumb in a microtask; shrink the bar after it, before the next frame reports.
    for (let i = 0; i < 10 && !track.querySelector('label:last-child[data-selected]'); i++) await Promise.resolve();
    const placed = Boolean(track.querySelector('label:last-child[data-selected]'));
    bar.style.width = `${bar.offsetWidth / 2}px`;
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
    const tab = track.querySelector('[data-selected]')!.getBoundingClientRect();
    const thumb = track.querySelector('.bland-segmented-bar__thumb')!.getBoundingClientRect();
    return { placed, x: Math.abs(thumb.left - tab.left), w: Math.abs(thumb.width - tab.width) };
  });
  expect(off.placed).toBe(true);
  expect(off.x).toBeLessThan(1);
  expect(off.w).toBeLessThan(1);
});
