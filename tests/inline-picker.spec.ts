// Behaviour of InlinePicker: opening, choosing, keyboard, search, groups, own content, sizes, motion.
import { expect, test, type Locator } from '@playwright/test';
import { openStory } from './stories';

const head = (row: Locator) => row.locator('.bland-inline-picker__head');
const options = (row: Locator) => row.locator('.bland-inline-picker__option');
const height = async (el: Locator) => (await el.boundingBox())!.height;
const style = (el: Locator, prop: string) => el.evaluate((e, p) => getComputedStyle(e).getPropertyValue(p), prop);

test.beforeEach(async ({ page }) => {
  await openStory(page, 'inline-picker', 'light');
});

test('a press opens it, a choice sets the value, folds it and keeps focus on the row', async ({ page }) => {
  const row = page.getByTestId('closed-sm');
  await expect(head(row)).toHaveAccessibleName('Status default');
  await expect(head(row)).toHaveAttribute('aria-expanded', 'false');
  await head(row).click();
  await expect(head(row)).toHaveAttribute('aria-expanded', 'true');
  await expect(options(row)).toHaveText(['danger', 'success', 'warning']);
  await options(row).nth(1).click();
  await expect(head(row)).toHaveAccessibleName('Status success');
  await expect(head(row)).toHaveAttribute('aria-expanded', 'false');
  await expect(head(row)).toBeFocused();
  await expect.poll(() => height(row)).toBe(32);
  await head(row).click();
  await expect(options(row)).toHaveText(['default', 'danger', 'warning']);
});

test('folded content is out of reach', async ({ page }) => {
  await expect(page.getByTestId('closed-sm').locator('.bland-inline-picker__fold')).toHaveJSProperty('inert', true);
});

test('keyboard: arrows move, Enter chooses, Escape folds; no motion', async ({ page }) => {
  const row = page.getByTestId('closed-md');
  await head(row).focus();
  await page.keyboard.press('Enter');
  await expect(row).toHaveAttribute('data-instant', 'true');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(options(row).nth(1)).toBeFocused();
  await page.keyboard.press('End');
  await expect(options(row).nth(2)).toBeFocused();
  await page.keyboard.press('Home');
  await expect(options(row).nth(0)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(head(row)).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(head(row)).toHaveAccessibleName('Status danger');
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  await expect(head(row)).toHaveAttribute('aria-expanded', 'false');
  await expect(head(row)).toBeFocused();
});

test('search: narrows, finds the current value, says when nothing matches, clears', async ({ page }) => {
  const row = page.getByTestId('search-sm');
  const input = row.getByRole('searchbox', { name: 'Search…' });
  await expect(options(row)).toHaveCount(7);
  await input.fill('cote');
  await expect(options(row)).toHaveText(['Côte d’Ivoire']);
  await input.fill('nig');
  await expect(options(row)).toHaveText(['Nigeria']);
  await expect(options(row)).toHaveAttribute('aria-current', 'true');
  await input.fill('zz');
  await expect(row.getByRole('status')).toHaveText('No results');
  await input.press('Escape');
  await expect(input).toHaveValue('');
  await expect(head(row)).toHaveAttribute('aria-expanded', 'true');
  await input.fill('gha');
  await row.getByRole('button', { name: 'Clear' }).click();
  await expect(options(row)).toHaveCount(7);
  // Enter picks the only match left, and nothing while there are several.
  await input.fill('n');
  await input.press('Enter');
  await expect(head(row)).toHaveAccessibleName('Country Nigeria');
  await input.fill('gha');
  await input.press('Enter');
  await expect(head(row)).toHaveAccessibleName('Country Ghana');
  await head(row).click();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('');
});

test('marker: the arrow, nothing, or another icon', async ({ page }) => {
  await expect(page.getByTestId('open-sm').locator('.bland-inline-picker__marker')).toHaveCount(3);
  await expect(page.getByTestId('plain-sm').locator('.bland-inline-picker__marker')).toHaveCount(0);
  await expect(page.getByTestId('icon-sm').locator('.bland-inline-picker__marker')).toHaveCount(3);
  const end = async (id: string) => {
    const box = (await options(page.getByTestId(id)).first().locator('.bland-inline-picker__option-label').boundingBox())!;
    const row = (await page.getByTestId(id).boundingBox())!;
    return Math.round(row.x + row.width - box.x - box.width);
  };
  expect(await end('plain-sm')).toBe(await end('open-sm'));
});

test('a group keeps one row open', async ({ page }) => {
  const rows = page.getByTestId('group-sm').locator('.bland-inline-picker');
  await expect(head(rows.nth(1))).toHaveAttribute('aria-expanded', 'true');
  await head(rows.nth(0)).click();
  await expect(head(rows.nth(0))).toHaveAttribute('aria-expanded', 'true');
  await expect(head(rows.nth(1))).toHaveAttribute('aria-expanded', 'false');
  await head(rows.nth(1)).click();
  await expect(head(rows.nth(0))).toHaveAttribute('aria-expanded', 'false');
});

test('own content decides when to close', async ({ page }) => {
  const row = page.getByTestId('name-sm');
  await row.getByRole('textbox').fill('Poster');
  await expect(head(row)).toHaveAccessibleName('Name Untitled');
  await row.getByRole('button', { name: 'Save' }).click();
  await expect(head(row)).toHaveAccessibleName('Name Poster');
  await expect(head(row)).toHaveAttribute('aria-expanded', 'false');
  await expect(head(row)).toBeFocused();
});

test('Escape in a Dropdown inside the row closes only the Dropdown', async ({ page }) => {
  const row = page.getByTestId('nested');
  await row.locator('.bland-dropdown__button').click();
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toBeHidden();
  await expect(head(row)).toHaveAttribute('aria-expanded', 'true');
});

test('controlled: callbacks report the value and the open state', async ({ page }) => {
  const row = page.getByTestId('controlled');
  const state = page.getByTestId('controlled-state');
  await head(row).click();
  await expect(state).toHaveText('md, open');
  await options(row).filter({ hasText: 'lg' }).click();
  await expect(state).toHaveText('lg, closed');
});

test('disabled: does not open; a disabled option cannot be chosen', async ({ page }) => {
  await expect(head(page.getByTestId('disabled'))).toBeDisabled();
  await expect(options(page.getByTestId('plan')).filter({ hasText: 'Team' })).toBeDisabled();
});

test('sizes and spacing match Figma', async ({ page }) => {
  for (const [size, row, option, side, open] of [['sm', 32, 28, '8px', 122], ['md', 40, 32, '12px', 148]] as const) {
    expect(await height(page.getByTestId(`closed-${size}`))).toBe(row);
    expect(await height(options(page.getByTestId(`open-${size}`)).first())).toBe(option);
    expect(await height(page.getByTestId(`open-${size}`))).toBe(open);
    expect(await style(head(page.getByTestId(`closed-${size}`)), 'padding-left')).toBe(side);
  }
  for (const [size, empty, icon] of [['sm', 38, 10], ['md', 52, 14]] as const) {
    const row = page.getByTestId(`search-${size}`);
    await row.getByRole('searchbox').fill('zz');
    expect(await height(row.getByRole('status'))).toBe(empty);
    const svg = (await row.locator('.bland-inline-picker__search .bland-icon').first().boundingBox())!;
    expect(svg.x - (await row.boundingBox())!.x).toBe(icon);
  }
  const long = page.getByTestId('long');
  expect(await style(head(long), 'column-gap')).toBe('8px');
  expect(await style(long.locator('.bland-inline-picker__current'), 'column-gap')).toBe('4px');
  // The label wraps onto three lines; the value stays on its first line.
  expect(await height(long)).toBe(80);
  const top = async (part: string) => (await long.locator(part).boundingBox())!.y;
  expect(await top('.bland-inline-picker__value')).toBe(await top('.bland-inline-picker__label'));
});

test('hover fills the closed row and an option', async ({ page }) => {
  const row = page.getByTestId('closed-sm');
  const rest = await style(row, 'background-color');
  await row.hover();
  await expect.poll(() => style(row, 'background-color')).not.toBe(rest);
  const option = options(page.getByTestId('open-sm')).first();
  await option.hover();
  expect(await style(option, 'background-color')).not.toBe('rgba(0, 0, 0, 0)');
});

test('the height eases with a press, and not under reduced motion', async ({ page }) => {
  const fold = page.getByTestId('closed-sm').locator('.bland-inline-picker__fold');
  expect(await style(fold, 'transition-duration')).toBe('0.2s');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await style(fold, 'transition-duration')).toBe('0s');
});
