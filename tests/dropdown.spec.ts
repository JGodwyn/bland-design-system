// Behaviour of Dropdown: basic (select), multi-select (chips), filterable (combobox), forms, placement and
// screenshots of open menus.
import AxeBuilder from '@axe-core/playwright';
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
      ['grouped', (p: Page) => button(p, 'grouped').focus().then(() => p.keyboard.press('ArrowDown'))],
      ['searchable', (p: Page) => button(p, 'searchable').focus().then(() => p.keyboard.press('ArrowDown'))],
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

const search = (page: Page) => page.getByRole('searchbox', { name: 'Search…' });

test('groups: a heading names its options, is skipped by the keyboard and lines up with the rows', async ({ page }) => {
  await button(page, 'grouped').focus();
  await page.keyboard.press('ArrowDown');
  const design = page.getByRole('group', { name: 'Design' });
  await expect(design.getByRole('option')).toHaveText(['Ada Lovelace', 'Dele Adeyemi', 'Grace Hopper']);
  await expect(page.getByRole('option', { name: 'Dele Adeyemi' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('option', { name: 'Alan Turing' })).toBeFocused();
  const heading = page.locator('.bland-menu__heading').first();
  expect(await heading.evaluate((e) => getComputedStyle(e).paddingInlineStart)).toBe(
    await page.getByRole('option').first().evaluate((e) => getComputedStyle(e).paddingInlineStart),
  );
  await heading.click();
  await expect(listbox(page)).toBeVisible();
  await page.getByRole('option', { name: 'Mary Jackson' }).click();
  await expect(page.getByTestId('grouped-value')).toHaveText('mary');
});

test('searchable: typing narrows the options under their headings, Enter ticks, hidden choices stay', async ({ page }) => {
  await button(page, 'searchable').click();
  await expect(search(page)).toBeFocused();
  await search(page).pressSequentially('de');
  await expect(page.getByRole('option')).toHaveText(['Dele Adeyemi', 'Denise Okafor']);
  await expect(page.getByRole('group')).toHaveCount(2);
  await expect(search(page)).toHaveAttribute('aria-activedescendant', /.+/);
  await search(page).press('ArrowDown');
  await search(page).press('Enter');
  await expect(page.getByTestId('searchable-value')).toHaveText('ada, alan, denise');
  await expect(listbox(page)).toBeVisible();
  await page.getByRole('option', { name: 'Dele Adeyemi' }).click();
  await expect(page.getByTestId('searchable-value')).toHaveText('ada, alan, denise, dele');
  await expect(search(page)).toBeFocused();
  await search(page).fill('lovelace');
  await page.getByRole('option', { name: 'Ada Lovelace' }).click();
  await expect(page.getByTestId('searchable-value')).toHaveText('alan, denise, dele');
});

test('searchable: no match says so; Clear and Escape empty the search, Escape again closes', async ({ page }) => {
  const status = page.locator('.bland-menu__status');
  await button(page, 'searchable').click();
  await search(page).fill('zz');
  await expect(status).toHaveText('No results');
  await expect(page.getByRole('option')).toHaveCount(0);
  await page.locator('.bland-menu').getByRole('button', { name: 'Clear' }).click();
  await expect(search(page)).toHaveValue('');
  await expect(search(page)).toBeFocused();
  await expect(page.getByRole('option')).toHaveCount(7);
  await search(page).pressSequentially('ma');
  await search(page).press('Escape');
  await expect(search(page)).toHaveValue('');
  await expect(listbox(page)).toBeVisible();
  await search(page).press('Escape');
  await expect(listbox(page)).toBeHidden();
  await expect(button(page, 'searchable')).toBeFocused();
  await expect(page.getByTestId('searchable-value')).toHaveText('ada, alan');
  // Each open starts with an empty search.
  await page.keyboard.press('Enter');
  await expect(search(page)).toHaveValue('');
});

test('searchable: Enter with nothing to tick never submits the form around it, and every value is posted', async ({ page }) => {
  const root = page.getByTestId('searchable');
  await root.evaluate((el) => {
    const form = document.createElement('form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      form.dataset.submitted = 'true';
    });
    el.parentElement!.insertBefore(form, el);
    form.append(el);
  });
  await button(page, 'searchable').click();
  await search(page).fill('zz');
  await search(page).press('Enter');
  await expect(page.locator('form[data-submitted]')).toHaveCount(0);
  expect(await root.locator('select').evaluate((s) => [...(s as HTMLSelectElement).selectedOptions].map((o) => o.value))).toEqual(['ada', 'alan']);
});

test('searchable: above the field, the menu stays there as the list gets shorter', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 500 });
  await page.getByTestId('searchable').evaluate((el) => el.scrollIntoView({ block: 'end' }));
  await button(page, 'searchable').click();
  const panel = page.locator('.bland-floating:popover-open');
  await expect(panel).toHaveAttribute('data-side', 'top');
  await search(page).fill('lovelace');
  await expect(page.getByRole('option')).toHaveCount(1);
  await expect(panel).toHaveAttribute('data-side', 'top');
  const f = (await field(page, 'searchable').boundingBox())!;
  await expect.poll(async () => { const b = (await panel.boundingBox())!; return Math.round(f.y - (b.y + b.height)); }).toBe(4);
});

test('open menus with headings and a search have no axe violations', async ({ page }) => {
  for (const theme of ['light', 'dark'] as const) {
    await openStory(page, 'dropdown', theme);
    await button(page, 'searchable').focus();
    await page.keyboard.press('Enter');
    await search(page).pressSequentially('de');
    const { violations } = await new AxeBuilder({ page }).include('.bland-floating:popover-open').analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  }
});

test('searchable: the search text lines up with the option labels', async ({ page }) => {
  await button(page, 'searchable').click();
  // Read together: the menu scales while it opens.
  const label = page.getByRole('option').first().locator('.bland-menu__label');
  await expect(label).toBeVisible();
  const apart = await label.evaluate((e) => e.getBoundingClientRect().left - document.querySelector('.bland-menu__search-input')!.getBoundingClientRect().left);
  expect(Math.abs(apart)).toBeLessThan(0.1);
});

test('multi-select: a disabled field fades its chips\' text', async ({ page }) => {
  const chip = page.locator('.bland-dropdown[data-disabled] .bland-chip').first();
  const minimal = await page.locator('.bland-dropdown[data-disabled] .bland-dropdown__helper').first().evaluate((e) => getComputedStyle(e).color);
  await expect(chip).toHaveCSS('color', minimal);
});
