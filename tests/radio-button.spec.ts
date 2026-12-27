// Behaviour of Radio and Radio Group: one choice, arrow keys, controlled value, hit areas, states, focus.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { openStory, clickToFocus } from './stories';

/** The computed color of a token, resolved the same way the browser resolves the circle's background. */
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

test.beforeEach(async ({ page }) => {
  await openStory(page, 'radio-button', 'light');
});

test('a group is a named radiogroup and keeps one option selected', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Size' });
  const small = group.getByRole('radio', { name: 'Small' });
  const medium = group.getByRole('radio', { name: 'Medium' });
  await group.getByText('Small').click();
  await expect(small).toBeChecked();
  await group.getByText('Medium').click();
  await expect(medium).toBeChecked();
  await expect(small).not.toBeChecked();
});

test('arrow keys move the selection and skip a disabled option', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Size' });
  await clickToFocus(group.getByText('Small'), group.getByRole('radio', { name: 'Small' }));
  await page.keyboard.press('ArrowDown');
  await expect(group.getByRole('radio', { name: 'Medium' })).toBeChecked();
  await expect(group.getByRole('radio', { name: 'Medium' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  // Large is disabled, so it is skipped. Chromium and Firefox wrap to Small; WebKit's native radios stay on Medium.
  await expect(group.getByRole('radio', { name: 'Large' })).not.toBeChecked();
  if (test.info().project.name !== 'webkit') await expect(group.getByRole('radio', { name: 'Small' })).toBeChecked();
});

test('a controlled group reports the new value and follows it', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Plan' });
  await expect(group.getByRole('radio', { name: 'Free' })).toBeChecked();
  await group.getByText('Team').click();
  await expect(page.getByTestId('controlled-value')).toHaveText('team');
  await expect(group.getByRole('radio', { name: 'Team' })).toBeChecked();
  await expect(group.getByRole('radio', { name: 'Free' })).not.toBeChecked();
});

test('the hit area is control/xs (sm) or control/sm (md) around a 16 or 20 circle', async ({ page }) => {
  for (const [size, hit, box] of [['sm', 24, 16], ['md', 32, 20]] as const) {
    const input = page.locator(`.bland-radio[data-size="${size}"] .bland-radio__input`).first();
    const area = (await input.locator('xpath=..').boundingBox())!;
    expect([area.width, area.height]).toEqual([hit, hit]);
    expect((await input.boundingBox())!.width).toBe(box);
  }
  const small = page.getByRole('radiogroup', { name: 'Size' }).getByRole('radio', { name: 'Small' });
  const area = (await small.locator('xpath=..').boundingBox())!;
  await page.mouse.click(area.x + 1, area.y + 1); // the hit area's corner, outside the circle
  await expect(small).toBeChecked();
});

test('rest, hover and checked use the field and Control/checked tokens; disabled stays put', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Size' });
  const small = group.getByRole('radio', { name: 'Small' });
  expect(await bg(small)).toBe(await tokenColor(page, '--surface-field'));
  await group.getByText('Small').hover();
  await expect.poll(() => bg(small)).toBe(await tokenColor(page, '--surface-field-hover'));
  await group.getByText('Small').click();
  await expect.poll(() => bg(small)).toBe(await tokenColor(page, '--control-checked-hover'));
  await page.mouse.move(0, 0);
  await expect.poll(() => bg(small)).toBe(await tokenColor(page, '--control-checked-rest'));

  const large = group.getByRole('radio', { name: 'Large' });
  await expect(large).toBeDisabled();
  await group.getByText('Large').click({ force: true });
  await expect(large).not.toBeChecked();
  const disabledOn = page.locator('.bland-radio__input:disabled:checked').first();
  expect(await bg(disabledOn)).toBe(await tokenColor(page, '--control-checked-disabled'));
});

test('the focus ring shows on keyboard focus only', async ({ page }) => {
  const small = page.getByRole('radiogroup', { name: 'Size' }).getByRole('radio', { name: 'Small' });
  const outline = () => small.evaluate((e) => getComputedStyle(e).outlineStyle);
  await small.click();
  expect(await outline()).toBe('none');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(small).toBeFocused();
  expect(await outline()).toBe('solid');
});

test('vertical rows touch, horizontal items sit 16 apart, and a disabled group disables every radio', async ({ page }) => {
  const rows = page.getByRole('radiogroup', { name: 'Vertical sm' }).locator('.bland-radio');
  const a = (await rows.nth(0).boundingBox())!;
  const b = (await rows.nth(1).boundingBox())!;
  expect(b.y).toBe(a.y + a.height);

  const items = page.getByRole('radiogroup', { name: 'Horizontal sm' }).locator('.bland-radio');
  const c = (await items.nth(0).boundingBox())!;
  const d = (await items.nth(1).boundingBox())!;
  expect(d.x - (c.x + c.width)).toBe(16);

  for (const r of await page.getByRole('radiogroup', { name: 'Disabled group' }).getByRole('radio').all()) {
    await expect(r).toBeDisabled();
  }
  await expect(page.getByRole('radiogroup', { name: 'Vertical md' }).locator('.bland-radio').first()).toHaveAttribute('data-size', 'md');
});

test('a visible label names the group, and the helper text describes it', async ({ page }) => {
  await expect(page.getByRole('radiogroup', { name: 'Status', exact: true })).toHaveAccessibleDescription('You can change this later');
});

test('an error marks the group and reddens the unchecked borders', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Status with an error' });
  await expect(group).toHaveAccessibleDescription('Pick a status to continue');
  await expect(group).toHaveAttribute('aria-invalid', 'true');
  const shadow = await group.getByRole('radio', { name: 'Prospect' }).evaluate((e) => getComputedStyle(e).boxShadow);
  expect(shadow).toContain(await tokenColor(page, '--border-danger'));
});

test('a card row is one hit area, named by its title and described by its description', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Card md' });
  const past = group.getByRole('radio', { name: 'Past', exact: true });
  await expect(past).toHaveAccessibleDescription('The work is done, for now');
  const row = past.locator('xpath=ancestor::label[1]');
  const box = (await row.boundingBox())!;
  await row.click({ position: { x: box.width - 4, y: box.height - 4 } }); // the row's far corner
  await expect(past).toBeChecked();
});

test('a card tints its selected rows, unless highlight is off or the row is disabled', async ({ page }) => {
  const row = (name: string) =>
    page.getByRole('radiogroup', { name }).getByRole('radio', { name: 'Prospect' }).locator('xpath=ancestor::label[1]');
  const clear = 'rgba(0, 0, 0, 0)';
  const tint = await tokenColor(page, '--control-surface-selected');
  expect(tint).not.toBe(clear);
  expect(await bg(row('Card sm'))).toBe(tint);
  expect(await bg(row('No highlight'))).toBe(clear);
  expect(await bg(row('Disabled card'))).toBe(clear);
});

test('list rows are white blocks 4 apart; flush rows touch and have no fill', async ({ page }) => {
  const rows = (name: string) => page.getByRole('radiogroup', { name, exact: true }).locator('.bland-selection-row');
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
    const row = page.getByRole('radiogroup', { name, exact: true }).locator('.bland-selection-row').first();
    await expect(row).toHaveCSS('padding', '8px 12px 8px 8px');
    expect((await row.boundingBox())!.height).toBe(height);
    const control = (await row.locator('.bland-radio__control').boundingBox())!;
    const title = (await row.locator('.bland-selection-row__title').boundingBox())!;
    expect([control.width, control.height]).toEqual([24, 24]);
    expect(title.x - (control.x + control.width)).toBe(gap);
    expect(title.y + title.height / 2).toBeCloseTo(control.y + control.height / 2, 0);
  }
});

test('a card sits in a tinted tray, 4 in on every side; the label stays outside', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Card sm', exact: true });
  const tray = group.locator('.bland-selection-group__tray');
  expect(await bg(tray)).toBe(await tokenColor(page, '--surface-alpha'));
  await expect(tray).toHaveCSS('padding', '4px');
  const error = page.getByRole('radiogroup', { name: 'Card with an error' }).locator('.bland-selection-group__tray');
  expect(await bg(error)).toBe(await tokenColor(page, '--surface-danger-light'));
  await expect(tray.locator('.bland-selection-group__label')).toHaveCount(0);
  const border = await tray.locator('.bland-selection-group__options').evaluate((e) => getComputedStyle(e, '::after').boxShadow);
  expect(border).toContain(await tokenColor(page, '--border-bold'));
  await expect(page.getByRole('radiogroup', { name: 'List sm', exact: true }).locator('.bland-selection-group__tray')).toHaveCount(0);
});
