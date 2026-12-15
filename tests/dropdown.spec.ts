// Behaviour of Dropdown: basic (select), multi-select (chips), filterable (combobox), forms, placement and
// screenshots of open menus.
import { expect, test, type Page } from '@playwright/test';
import { openStory } from './stories';

const listbox = (page: Page) => page.getByRole('listbox');
const field = (page: Page, id: string) => page.getByTestId(id).locator('.bland-dropdown__field');
const button = (page: Page, id: string) => page.getByTestId(id).locator('.bland-dropdown__button');

test.beforeEach(async ({ page }) => {
  await openStory(page, 'dropdown', 'light');
});

test('basic: a press opens the options under the field, as wide as it; choosing one sets the value', async ({ page }) => {
  const trigger = button(page, 'basic');
  await expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
  await expect(trigger).toHaveAccessibleName('Banana Basic');
  await trigger.click();
  await expect(listbox(page)).toBeVisible();
  const panel = page.locator('.bland-floating:popover-open .bland-menu');
  await expect.poll(() => panel.evaluate((e) => getComputedStyle(e.parentElement!).opacity)).toBe('1');
  const f = (await field(page, 'basic').boundingBox())!;
  const m = (await panel.boundingBox())!;
  expect(m.y - (f.y + f.height)).toBeCloseTo(4, 0);
  expect(m.width).toBeCloseTo(f.width, 0);
  // Rows are Menu md (40) whatever the field size.
  expect((await page.getByRole('option', { name: 'Apple' }).boundingBox())!.height).toBeCloseTo(40, 0);
  await expect(page.getByRole('option', { name: 'Banana' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('option', { name: 'Banana' }).locator('.bland-menu__check')).toBeVisible();
  await page.getByRole('option', { name: 'Cherry' }).click();
  await expect(listbox(page)).toBeHidden();
  await expect(page.getByTestId('basic-value')).toHaveText('cherry');
  await expect(trigger).toBeFocused();
});

test('basic: the keyboard opens it at once on the chosen option; disabled options are skipped; Escape closes', async ({ page }) => {
  const trigger = button(page, 'basic');
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  await expect(listbox(page)).toBeVisible();
  await expect(page.locator('.bland-floating:popover-open')).toHaveAttribute('data-instant', 'true');
  await expect(page.getByRole('option', { name: 'Banana' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('option', { name: 'Cherry' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('option', { name: 'Elderberry' })).toBeFocused(); // Durian is disabled
  await expect(page.getByRole('option', { name: 'Elderberry' })).toHaveAttribute('data-focus-visible', 'true');
  await page.keyboard.press('Escape');
  await expect(listbox(page)).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page.getByTestId('basic-value')).toHaveText('banana');
  await page.keyboard.press('Enter');
  await expect(listbox(page)).toBeVisible();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('basic-value')).toHaveText('apple');
});

/** Logs each flip the caret animates from here on, as its duration. */
const caretTurns = (page: Page, id: string) =>
  page.getByTestId(id).locator('.bland-dropdown__chevron').evaluate((e) => {
    const log: string[] = [];
    e.addEventListener('transitionrun', (event) => (event as TransitionEvent).propertyName === 'rotate' && log.push(getComputedStyle(e).transitionDuration));
    Object.assign(e, { turns: log });
  });
const turns = (page: Page, id: string) =>
  page.getByTestId(id).locator('.bland-dropdown__chevron').evaluate((e) => (e as unknown as { turns: string[] }).turns);

for (const id of ['basic', 'multi', 'filterable']) {
  test(`${id}: the caret flips over with the menu on a press, at once from the keyboard`, async ({ page }) => {
    const caret = page.getByTestId(id).locator('.bland-dropdown__chevron');
    const press = page.getByTestId(id).locator(id === 'filterable' ? '.bland-dropdown__toggle' : '.bland-dropdown__button');
    await caretTurns(page, id);
    await press.click();
    await expect(caret).toHaveCSS('rotate', 'x 180deg');
    await press.click({ force: true });
    await expect(listbox(page)).toBeHidden();
    await expect(caret).toHaveCSS('rotate', 'none');
    expect(await turns(page, id)).toEqual(['0.25s', '0.25s']); // duration/lg both ways
    await page.getByTestId(id).locator(id === 'filterable' ? 'input[role="combobox"]' : '.bland-dropdown__button').focus();
    await page.keyboard.press('ArrowDown');
    await expect(listbox(page)).toBeVisible();
    await expect(caret).toHaveCSS('rotate', 'x 180deg');
    await page.keyboard.press('Escape');
    await expect(caret).toHaveCSS('rotate', 'none');
    expect(await turns(page, id)).toHaveLength(2);
  });
}

test('the caret flips at once under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await caretTurns(page, 'basic');
  await button(page, 'basic').click();
  await expect(page.getByTestId('basic').locator('.bland-dropdown__chevron')).toHaveCSS('rotate', 'x 180deg');
  expect(await turns(page, 'basic')).toEqual([]);
});

test('multi-select: options toggle with checkboxes and stay open; chips show and remove the values', async ({ page }) => {
  const trigger = button(page, 'multi');
  await expect(trigger).toHaveAccessibleName('Apple, Cherry Multi-select');
  await trigger.click();
  await page.getByRole('option', { name: 'Fig' }).click();
  await expect(listbox(page)).toBeVisible();
  await expect(page.getByRole('option', { name: 'Fig' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('option', { name: 'Fig' }).locator('.bland-menu__checkbox[data-checked]')).toBeVisible();
  await expect(page.getByTestId('multi-value')).toHaveText('apple, cherry, fig');
  await page.keyboard.press('Escape');
  await expect(listbox(page)).toBeHidden();
  const chips = page.getByTestId('multi').locator('.bland-chip[data-chip]');
  await expect(chips).toHaveText(['Apple', 'Cherry', 'Fig']);
  await page.getByTestId('multi').getByRole('button', { name: 'Remove Cherry' }).click();
  await expect(page.getByTestId('multi-value')).toHaveText('apple, fig');
  await expect(chips).toHaveText(['Apple', 'Fig']);
});

test('multi-select: the field stays one line; chips that do not fit become a "+N" chip, worked out again on resize', async ({ page }) => {
  const root = page.getByTestId('many-chips');
  const shown = root.locator('.bland-dropdown__chips > .bland-chip:not([data-overflow]):not([data-measure])');
  const f = field(page, 'many-chips');
  await expect(shown).toHaveText(['Apple', 'Banana', '+3']);
  expect((await f.boundingBox())!.height).toBeCloseTo(32, 0);
  // Chips start as far in from the left as the field's padding from the top (space-sm).
  const chip = (await shown.first().boundingBox())!;
  expect(chip.x - (await f.boundingBox())!.x).toBeCloseTo(8, 0);
  // Hidden chips are out of the accessibility tree and the Tab order; the trigger still names every value.
  await expect(root.getByRole('button', { name: 'Remove Cherry' })).toHaveCount(0);
  await expect(root.locator('.bland-dropdown__more:not([data-measure])')).toHaveAttribute('aria-hidden', 'true');
  await expect(button(page, 'many-chips')).toHaveAccessibleName('Apple, Banana, Cherry, Elderberry, Fig Many chips');
  // Wider: more chips fit. Narrower: fewer, never wrapping.
  await root.evaluate((e) => (e.style.width = '400px'));
  await expect(shown).toHaveText(['Apple', 'Banana', 'Cherry', '+2']);
  await root.evaluate((e) => (e.style.width = '180px'));
  await expect(shown).toHaveText(['Apple', '+4']);
  expect((await f.boundingBox())!.height).toBeCloseTo(32, 0);
  // A press on "+N" opens the menu, as anywhere else on the field.
  await root.locator('.bland-dropdown__more:not([data-measure])').click({ force: true }); // the trigger under it takes the press
  await expect(listbox(page)).toBeVisible();
  await page.keyboard.press('Escape');
  // Removing a shown chip brings the next one in.
  await root.evaluate((e) => (e.style.width = ''));
  await root.getByRole('button', { name: 'Remove Apple' }).click();
  await expect(shown).toHaveText(['Banana', 'Cherry', '+2']);
});

test('multi-select: a chip too wide for the field ends in an ellipsis beside "+N"', async ({ page }) => {
  const root = page.getByTestId('long-chip');
  const shown = root.locator('.bland-dropdown__chips > .bland-chip:not([data-overflow]):not([data-measure])');
  await expect(shown).toHaveText(['A value much longer than the field is wide', '+1']);
  const row = (await root.locator('.bland-dropdown__chips').boundingBox())!;
  const more = (await shown.last().boundingBox())!;
  expect(more.x + more.width).toBeLessThanOrEqual(row.x + row.width + 0.5);
  const label = shown.first().locator('.bland-chip__label');
  expect(await label.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
});

test('filterable: typing narrows the options, arrows and Enter choose, Clear empties it', async ({ page }) => {
  const input = page.getByRole('combobox', { name: 'Country' });
  await input.fill('');
  await input.pressSequentially('no');
  await expect(listbox(page)).toBeVisible();
  await expect(page.getByRole('option')).toHaveText(['Norway']);
  await input.press('Backspace');
  await input.pressSequentially('ig');
  await expect(page.getByRole('option')).toHaveText(['Nigeria']);
  await input.press('ArrowDown');
  await expect(input).toHaveAttribute('aria-activedescendant', /.+/);
  await expect(page.getByRole('option', { name: 'Nigeria' })).toHaveAttribute('data-focus-visible', 'true');
  await input.press('Enter');
  await expect(listbox(page)).toBeHidden();
  await expect(input).toHaveValue('Nigeria');
  await expect(page.getByTestId('filterable-value')).toHaveText('nigeria');
  await page.getByTestId('filterable').getByRole('button', { name: 'Clear' }).click();
  await expect(input).toHaveValue('');
  await expect(input).toBeFocused();
  await expect(page.getByTestId('filterable-value')).toHaveText('none');
});

test('a disabled dropdown never opens', async ({ page }) => {
  const disabled = page.locator('.bland-dropdown[data-disabled][data-type="basic"]').first().locator('button');
  await expect(disabled).toBeDisabled();
  await disabled.click({ force: true });
  await expect(listbox(page)).toBeHidden();
});

test('basic and multi-select post their values through a hidden select', async ({ page }) => {
  const values = await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="basic"] select, [data-testid="multi"] select')].map((s) =>
      [...(s as HTMLSelectElement).selectedOptions].map((o) => o.value).join(','),
    ),
  );
  expect(values).toEqual(['banana', 'apple,cherry']);
});

for (const theme of ['light', 'dark'] as const) {
  test(`open dropdowns look the same (${theme})`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'screenshot baselines are Chromium (playwright.config.ts)');
    await openStory(page, 'dropdown', theme);
    for (const [id, open] of [
      ['basic', (p: Page) => button(p, 'basic').focus().then(() => p.keyboard.press('ArrowDown'))],
      ['multi', (p: Page) => button(p, 'multi').focus().then(() => p.keyboard.press('ArrowDown'))],
      ['filterable', (p: Page) => p.getByRole('combobox', { name: 'Country' }).pressSequentially('a')],
    ] as const) {
      await page.getByTestId(id).evaluate((el) => el.scrollIntoView({ block: 'start' }));
      await open(page);
      const popover = page.locator('.bland-floating:popover-open');
      await expect(popover).toBeVisible();
      const f = (await page.getByTestId(id).boundingBox())!;
      const b = (await popover.boundingBox())!;
      const pad = 16;
      const x = Math.min(f.x, b.x) - pad;
      const y = Math.min(f.y, b.y) - pad;
      const clip = { x, y, width: Math.max(f.x + f.width, b.x + b.width) + pad - x, height: Math.max(f.y + f.height, b.y + b.height) + pad - y };
      await expect(page).toHaveScreenshot(`dropdown-open-${id}-${theme}.png`, { clip });
      await page.keyboard.press('Escape');
      await expect(popover).toHaveCount(0);
    }
  });
}
