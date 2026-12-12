// Behaviour of Button Group: corners, shared stroke edges, the gap between filled buttons, size, the split button's Menu,
// separator length and disabled borders.
import { expect, test, type Locator } from '@playwright/test';
import { openStory } from './stories';

test.beforeEach(async ({ page }) => {
  await openStory(page, 'button-group', 'light');
});

const radii = (button: Locator) =>
  button.evaluate((el) => {
    const s = getComputedStyle(el);
    return [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].map((r) => r !== '0px');
  });

test('is a named group; only the outer corners round, also past a Menu panel', async ({ page }) => {
  const group = page.getByRole('group', { name: 'Message actions (stroke)' });
  const buttons = group.locator('.bland-button');
  expect(await radii(buttons.nth(0))).toEqual([true, false, false, true]);
  expect(await radii(buttons.nth(1))).toEqual([false, false, false, false]);
  expect(await radii(buttons.nth(2))).toEqual([false, true, true, false]);

  const split = page.getByRole('group', { name: 'Send (stroke)' });
  await expect(split.locator('.bland-floating')).toHaveCount(1); // the Menu panel sits after its trigger
  expect(await radii(split.locator('.bland-button').last())).toEqual([false, true, true, false]);

  const vertical = page.getByRole('group', { name: 'Sort (vertical, stroke)' }).locator('.bland-button');
  expect(await radii(vertical.nth(0))).toEqual([true, true, false, false]);
  expect(await radii(vertical.nth(2))).toEqual([false, false, true, true]);
});

test('stroke buttons share one edge; filled buttons sit space-3xs apart', async ({ page }) => {
  const stroke = page.getByRole('group', { name: 'Message actions (stroke)' }).locator('.bland-button');
  const [a, b] = [(await stroke.nth(0).boundingBox())!, (await stroke.nth(1).boundingBox())!];
  expect(b.x).toBe(a.x + a.width);
  // The second button draws three edges (no start edge); the first draws all four as one spread shadow.
  expect((await stroke.nth(1).evaluate((el) => getComputedStyle(el).boxShadow)).split('inset').length - 1).toBe(3);

  const primary = page.getByRole('group', { name: 'Message actions (primary)' }).locator('.bland-button');
  const [c, d] = [(await primary.nth(0).boundingBox())!, (await primary.nth(1).boundingBox())!];
  expect(d.x - (c.x + c.width)).toBe(1);
});

test('size reaches every button, and pressing does not scale them', async ({ page }) => {
  const lg = page.getByRole('group', { name: 'Zoom (lg)' }).locator('.bland-button');
  for (const button of await lg.all()) await expect(button).toHaveAttribute('data-size', 'lg');
  const button = lg.nth(1);
  const box = (await button.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  expect(await button.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
  await page.mouse.up();
});

test('the split button opens its Menu', async ({ page }) => {
  const trigger = page.getByRole('group', { name: 'Send (stroke)' }).getByRole('button', { name: 'More send options (stroke)' });
  await trigger.click();
  await expect(page.getByRole('menuitem', { name: 'Schedule send' })).toBeVisible();
});

test('a separator is as long as the button icon and centred on the buttons', async ({ page }) => {
  const lengths = { xs: 12, sm: 16, md: 20, lg: 24 };
  for (const [size, length] of Object.entries(lengths)) {
    const group = page.getByRole('group', { name: `Message actions (ghost, ${size})` });
    const separator = group.locator('.bland-button-group__separator').first();
    const [line, button] = [(await separator.boundingBox())!, (await group.locator('.bland-button').first().boundingBox())!];
    expect(line.height).toBe(length);
    expect(line.width).toBe(1);
    expect(line.y + line.height / 2).toBe(button.y + button.height / 2);
  }
  const vertical = (await page.getByRole('group', { name: 'Sort (vertical, ghost)' }).locator('.bland-button-group__separator').first().boundingBox())!;
  expect([vertical.width, vertical.height]).toEqual([16, 1]);
});

test('a disabled stroke button keeps its border; only its label dims', async ({ page }) => {
  const buttons = page.getByRole('group', { name: 'Message actions (disabled stroke)' }).locator('.bland-button');
  const color = (i: number) => buttons.nth(i).evaluate((el) => getComputedStyle(el).boxShadow.match(/rgba?\([^)]*\)|oklch\([^)]*\)|color\([^)]*\)/)?.[0]);
  expect(await color(0)).toBe(await color(1)); // disabled first button, enabled second
  expect(await color(2)).toBe(await color(3));
  const label = (i: number) => buttons.nth(i).evaluate((el) => getComputedStyle(el).color);
  expect(await label(0)).not.toBe(await label(1));
});
