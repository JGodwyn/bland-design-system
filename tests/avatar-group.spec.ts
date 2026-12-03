// Behaviour of Avatar Group: a named list in reading order, max and "+N", stack order, overlap and the ring.
import { expect, test } from '@playwright/test';
import { openStory } from './stories';

test.beforeEach(async ({ page }) => {
  await openStory(page, 'avatar-group', 'light');
});

test('a named list of the people in reading order, then "N more"', async ({ page }) => {
  const group = page.getByRole('list', { name: 'People on this doc (first, md)' });
  const items = group.getByRole('listitem');
  await expect(items).toHaveCount(5);
  await expect(items.nth(0).getByRole('img')).toHaveAccessibleName('Ada Lovelace');
  await expect(items.nth(1).getByRole('img')).toHaveAccessibleName('Alan Turing');
  await expect(items.nth(4)).toHaveText(/3 more/);
  await expect(items.nth(4).locator('[aria-hidden="true"]')).toHaveText('+3');
});

test('without max everyone shows and there is no "+N"', async ({ page }) => {
  const group = page.getByTestId('no-max');
  await expect(group.getByRole('listitem')).toHaveCount(3);
  await expect(group.locator('.bland-avatar-group__more')).toHaveCount(0);
});

test('stack first puts the first avatar on top and "+N" under the last; stack last the reverse', async ({ page }) => {
  const zOrder = (testId: string) =>
    page.getByTestId(testId).evaluate((ul) => [...ul.children].map((li) => Number(getComputedStyle(li).zIndex)));
  expect(await zOrder('group-first-md')).toEqual([5, 4, 3, 2, 1]);
  expect(await zOrder('group-last-md')).toEqual([1, 2, 3, 4, 5]);
});

test('each avatar covers the one before it by the size overlap', async ({ page }) => {
  for (const [size, overlap] of [
    ['xs', 4],
    ['md', 8],
    ['lg', 12],
    ['3xl', 24],
  ] as const) {
    const items = page.getByTestId(`group-first-${size}`).getByRole('listitem');
    const a = (await items.nth(0).boundingBox())!;
    const b = (await items.nth(1).boundingBox())!;
    expect(a.x + a.width - b.x).toBeCloseTo(overlap, 0);
  }
});

test('the ring is the page surface, and a long count grows into a pill', async ({ page }) => {
  const ring = await page
    .getByTestId('group-first-md')
    .getByRole('listitem')
    .first()
    .evaluate((li) => getComputedStyle(li).boxShadow);
  expect(ring).toMatch(/0px 0px 0px 2px$/);
  const more = page.getByTestId('big-count').locator('.bland-avatar-group__more');
  await expect(more.locator('[aria-hidden="true"]')).toHaveText('+125');
  const box = (await more.boundingBox())!;
  expect(box.width).toBeGreaterThan(box.height);
});

test('with stack first the "+N" overlaps the last avatar one step less, so more of it shows', async ({ page }) => {
  for (const [size, first, last] of [
    ['xs', 2, 4],
    ['md', 4, 8],
    ['lg', 8, 12],
    ['3xl', 16, 24],
  ] as const) {
    for (const [stack, overlap] of [
      ['first', first],
      ['last', last],
    ] as const) {
      const items = page.getByTestId(`group-${stack}-${size}`).getByRole('listitem');
      const a = (await items.nth(3).boundingBox())!;
      const more = (await items.nth(4).boundingBox())!;
      expect(a.x + a.width - more.x).toBeCloseTo(overlap, 0);
    }
  }
});
