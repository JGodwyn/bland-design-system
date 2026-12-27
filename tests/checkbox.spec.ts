// Behaviour of Checkbox and Checkbox Group: native toggling, mixed, labels and hit areas, states, focus, groups.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { openStory, clickToFocus } from './stories';

/** The computed color of a token, resolved the same way the browser resolves the box's background. */
async function tokenColor(page: Page, token: string) {
  return page.evaluate((t) => {
    const probe = document.createElement('div');
    probe.style.backgroundColor = `var(${t})`;
    document.querySelector('[data-testid^="frame-"]')!.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  }, token);
}

const bg = (el: Locator) => el.evaluate((e) => getComputedStyle(e).backgroundColor);
const indeterminate = (el: Locator) => el.evaluate((e) => (e as HTMLInputElement).indeterminate);
const label = (input: Locator) => input.locator('xpath=ancestor::label[1]');

test.beforeEach(async ({ page }) => {
  await openStory(page, 'checkbox', 'light');
});

test('clicking the label or pressing Space toggles the native checkbox', async ({ page }) => {
  const box = page.getByTestId('uncontrolled');
  await expect(box).not.toBeChecked();
  await clickToFocus(page.getByText('Uncontrolled', { exact: true }), box);
  await expect(box).toBeChecked();
  await expect(box).toBeFocused();
  await page.keyboard.press('Space');
  await expect(box).not.toBeChecked();
});

test('the whole hit area toggles, and it is control/xs (sm) or control/sm (md) around the box', async ({ page }) => {
  const box = page.getByTestId('uncontrolled');
  const hit = (await box.locator('xpath=..').boundingBox())!;
  expect([hit.width, hit.height]).toEqual([24, 24]);
  expect(((await box.boundingBox())!).width).toBe(16);
  await page.mouse.click(hit.x + 1, hit.y + 1); // the hit area's corner, outside the 16px box
  await expect(box).toBeChecked();

  const md = page.locator('.bland-checkbox[data-size="md"] .bland-checkbox__input').first();
  const mdHit = (await md.locator('xpath=..').boundingBox())!;
  expect([mdHit.width, mdHit.height]).toEqual([32, 32]);
  expect(((await md.boundingBox())!).width).toBe(20);
});

test('checked="mixed" sets the native indeterminate state and shows the minus', async ({ page }) => {
  const mixed = page.locator('.bland-checkbox__input:indeterminate').first();
  await expect(mixed).toBeVisible();
  await expect(mixed.locator('xpath=..').locator('.bland-checkbox__mixed')).toBeVisible();
  await expect(mixed.locator('xpath=..').locator('.bland-checkbox__check')).toBeHidden();
});

test('an uncontrolled mixed checkbox becomes checked on click', async ({ page }) => {
  const box = page.getByTestId('default-mixed');
  expect(await indeterminate(box)).toBe(true);
  await box.click();
  expect(await indeterminate(box)).toBe(false);
  await expect(box).toBeChecked();
});

test('a parent is mixed while some children are checked, and selects or clears them all', async ({ page }) => {
  const all = page.getByTestId('all');
  expect(await indeterminate(all)).toBe(true);

  await all.click();
  expect(await indeterminate(all)).toBe(false);
  await expect(all).toBeChecked();
  for (const t of ['Cheese', 'Olives', 'Basil']) await expect(page.getByTestId(`topping-${t}`)).toBeChecked();

  await all.click();
  await expect(all).not.toBeChecked();
  for (const t of ['Cheese', 'Olives', 'Basil']) await expect(page.getByTestId(`topping-${t}`)).not.toBeChecked();

  await page.getByTestId('topping-Olives').click();
  expect(await indeterminate(all)).toBe(true);
});

test('a disabled checkbox does not toggle and greys its label', async ({ page }) => {
  const box = page.getByTestId('disabled');
  await expect(box).toBeDisabled();
  await label(box).click({ force: true });
  await expect(box).not.toBeChecked();
  expect(await label(box).evaluate((e) => getComputedStyle(e).color)).toBe(await tokenColor(page, '--text-minimal'));
});

test('rest, hover and checked use the field and Control/checked tokens', async ({ page }) => {
  const box = page.getByTestId('uncontrolled');
  expect(await bg(box)).toBe(await tokenColor(page, '--surface-field'));
  await page.getByText('Uncontrolled', { exact: true }).hover();
  await expect.poll(() => bg(box)).toBe(await tokenColor(page, '--surface-field-hover'));
  await page.getByText('Uncontrolled', { exact: true }).click();
  await expect.poll(() => bg(box)).toBe(await tokenColor(page, '--control-checked-hover'));
  await page.mouse.move(0, 0);
  await expect.poll(() => bg(box)).toBe(await tokenColor(page, '--control-checked-rest'));

  const disabledOn = page.locator('.bland-checkbox__input:disabled:checked').first();
  expect(await bg(disabledOn)).toBe(await tokenColor(page, '--control-checked-disabled'));
});

test('the focus ring shows on keyboard focus only, on the box', async ({ page }) => {
  const box = page.getByTestId('uncontrolled');
  const outline = () => box.evaluate((e) => getComputedStyle(e).outlineStyle);
  await box.click();
  expect(await outline()).toBe('none');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(box).toBeFocused();
  expect(await outline()).toBe('solid');
});

test('a group is a named fieldset; vertical rows touch, horizontal items sit 16 apart', async ({ page }) => {
  const vertical = page.getByRole('group', { name: 'Vertical sm' });
  await expect(vertical).toBeVisible();
  const rows = vertical.locator('.bland-checkbox');
  const a = (await rows.nth(0).boundingBox())!;
  const b = (await rows.nth(1).boundingBox())!;
  expect(b.y).toBe(a.y + a.height);

  const horizontal = page.getByRole('group', { name: 'Horizontal sm' }).locator('.bland-checkbox');
  const c = (await horizontal.nth(0).boundingBox())!;
  const d = (await horizontal.nth(1).boundingBox())!;
  expect(d.x - (c.x + c.width)).toBe(16);

  for (const box of await page.getByRole('group', { name: 'Disabled group' }).getByRole('checkbox').all()) {
    await expect(box).toBeDisabled();
  }
});

test('a group passes its size to its checkboxes', async ({ page }) => {
  await expect(page.getByRole('group', { name: 'Vertical md' }).locator('.bland-checkbox').first()).toHaveAttribute('data-size', 'md');
});

test('a visible label names the group, and the helper text describes it', async ({ page }) => {
  await expect(page.getByRole('group', { name: 'Status', exact: true })).toHaveAccessibleDescription('You can change this later');
});

test('an error marks the group and reddens the unchecked borders', async ({ page }) => {
  const group = page.getByRole('group', { name: 'Status with an error' });
  await expect(group).toHaveAccessibleDescription('Pick a status to continue');
  await expect(group.getByRole('checkbox', { name: 'Prospect' })).toHaveAttribute('aria-invalid', 'true');
  const shadow = await group.getByRole('checkbox', { name: 'Prospect' }).evaluate((e) => getComputedStyle(e).boxShadow);
  expect(shadow).toContain(await tokenColor(page, '--border-danger'));
});

test('a card row is one hit area, named by its title and described by its description', async ({ page }) => {
  const group = page.getByRole('group', { name: 'Card md' });
  const past = group.getByRole('checkbox', { name: 'Past', exact: true });
  await expect(past).toHaveAccessibleDescription('The work is done, for now');
  const row = past.locator('xpath=ancestor::label[1]');
  const box = (await row.boundingBox())!;
  await row.click({ position: { x: box.width - 4, y: box.height - 4 } }); // the row's far corner
  await expect(past).toBeChecked();
});

test('a card tints its selected rows, unless highlight is off or the row is disabled', async ({ page }) => {
  const row = (name: string) =>
    page.getByRole('group', { name }).getByRole('checkbox', { name: 'Prospect' }).locator('xpath=ancestor::label[1]');
  const clear = 'rgba(0, 0, 0, 0)';
  const tint = await tokenColor(page, '--control-surface-selected');
  expect(tint).not.toBe(clear);
  expect(await bg(row('Card sm'))).toBe(tint);
  expect(await bg(row('No highlight'))).toBe(clear);
  expect(await bg(row('Disabled card'))).toBe(clear);
});

test('list rows are white blocks 4 apart; flush rows touch and have no fill', async ({ page }) => {
  const rows = (name: string) => page.getByRole('group', { name, exact: true }).locator('.bland-selection-row');
  const gap = async (name: string) => {
    const a = (await rows(name).nth(0).boundingBox())!;
    const b = (await rows(name).nth(1).boundingBox())!;
    return b.y - (a.y + a.height);
  };
  expect(await gap('List sm')).toBe(4);
  expect(await bg(rows('List sm').nth(2))).toBe(await tokenColor(page, '--surface-raised'));
  expect(await gap('Flush list')).toBe(0);
  expect(await bg(rows('Flush list').first())).toBe('rgba(0, 0, 0, 0)'); // selected, but highlight is off by default
  await rows('List md').nth(2).hover();
  await expect.poll(() => bg(rows('List md').nth(2))).toBe(await tokenColor(page, '--surface-300'));
});

test('a card row is as compact in both sizes: 8 around, 12 on the right, the title centred on the control', async ({ page }) => {
  for (const [name, height, gap] of [['Card sm', 56, 4], ['Card md', 60, 8]] as const) {
    const row = page.getByRole('group', { name, exact: true }).locator('.bland-selection-row').first();
    await expect(row).toHaveCSS('padding', '8px 12px 8px 8px');
    expect((await row.boundingBox())!.height).toBe(height);
    const control = (await row.locator('.bland-checkbox__control').boundingBox())!;
    const title = (await row.locator('.bland-selection-row__title').boundingBox())!;
    expect([control.width, control.height]).toEqual([24, 24]);
    expect(title.x - (control.x + control.width)).toBe(gap);
    expect(title.y + title.height / 2).toBeCloseTo(control.y + control.height / 2, 0);
  }
});

test('a card sits in a tinted tray, 4 in on every side; the label stays outside', async ({ page }) => {
  const group = page.getByRole('group', { name: 'Card sm', exact: true });
  const tray = group.locator('.bland-selection-group__tray');
  expect(await bg(tray)).toBe(await tokenColor(page, '--surface-alpha'));
  await expect(tray).toHaveCSS('padding', '4px');
  const error = page.getByRole('group', { name: 'Card with an error' }).locator('.bland-selection-group__tray');
  expect(await bg(error)).toBe(await tokenColor(page, '--surface-danger-light'));
  await expect(tray.locator('.bland-selection-group__label')).toHaveCount(0);
  const border = await tray.locator('.bland-selection-group__options').evaluate((e) => getComputedStyle(e, '::after').boxShadow);
  expect(border).toContain(await tokenColor(page, '--border-bold'));
  await expect(page.getByRole('group', { name: 'List sm', exact: true }).locator('.bland-selection-group__tray')).toHaveCount(0);
});
