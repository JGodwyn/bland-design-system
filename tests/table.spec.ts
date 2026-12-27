// Behaviour of Table: table semantics, row selection (multiple and single), sorting, expand, sizes, hover, overflow.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { openStory, clickToFocus } from './stories';

/** The computed color of a token, resolved the way the browser resolves a background. */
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
const firstCell = (row: Locator) => row.locator('td').nth(1);

test.beforeEach(async ({ page }) => {
  await openStory(page, 'table', 'light');
});

test('a native table: named, column headers with scope, rows and cells', async ({ page }) => {
  const table = page.getByRole('table', { name: 'People sm', exact: true });
  await expect(table.getByRole('columnheader')).toHaveCount(4);
  await expect(table.locator('th').first()).toHaveAttribute('scope', 'col');
  await expect(table.getByRole('row')).toHaveCount(4);
  await expect(table.getByRole('cell', { name: 'Ada Lovelace' })).toBeVisible();
});

test('rows are table/sm, md and lg high, the first and last a border more, the header space-xs more; control columns are squares', async ({ page }) => {
  for (const [size, h] of [['sm', 32], ['md', 40], ['lg', 48]] as const) {
    const heights = await page.getByRole('table', { name: `People ${size}`, exact: true }).locator('tr').evaluateAll((rows) => rows.map((r) => r.getBoundingClientRect().height));
    expect(heights).toEqual([h + 4, h + 1, h, h + 1]);
  }
  const control = page.getByTestId('multiple').locator('td').first();
  expect(await control.evaluate((e) => e.getBoundingClientRect().width)).toBe(32);
});

test('multiple: a row Checkbox selects the row; select all goes mixed, then all, skipping a disabled row', async ({ page }) => {
  const table = page.getByTestId('multiple');
  const all = table.getByRole('checkbox', { name: 'Select all rows' });
  const ada = table.getByRole('row').filter({ hasText: 'Ada Lovelace' });
  const grace = table.getByRole('row').filter({ hasText: 'Grace Hopper' });
  const alan = table.getByRole('row').filter({ hasText: 'Alan Turing' });

  await expect(grace).toHaveAttribute('aria-selected', 'true');
  await expect(ada).toHaveAttribute('aria-selected', 'false');
  expect(await all.evaluate((i: HTMLInputElement) => i.indeterminate)).toBe(true);
  expect(await bg(firstCell(grace))).toBe(await tokenColor(page, '--table-surface-cell-selected'));

  await table.getByRole('checkbox', { name: 'Select Ada Lovelace' }).check();
  await expect(ada).toHaveAttribute('aria-selected', 'true');
  // Every enabled row is selected now, so select all is checked; the disabled row stays out.
  await expect(all).toBeChecked();
  expect(await all.evaluate((i: HTMLInputElement) => i.indeterminate)).toBe(false);
  await expect(table.getByRole('checkbox', { name: 'Select Alan Turing' })).toBeDisabled();
  await expect(alan).toHaveAttribute('aria-selected', 'false');
  // The header keeps the tray's fill (no selected tint since 2026-12-02): the checked select all says it.
  expect(await bg(table.locator('thead th').first())).toBe('rgba(0, 0, 0, 0)');

  await all.uncheck();
  await expect(ada).toHaveAttribute('aria-selected', 'false');
  await expect(grace).toHaveAttribute('aria-selected', 'false');
  await all.check();
  await expect(ada).toHaveAttribute('aria-selected', 'true');
  await expect(alan).toHaveAttribute('aria-selected', 'false');
});

test('multiple: Space on a focused row Checkbox toggles it', async ({ page }) => {
  const box = page.getByTestId('multiple').getByRole('checkbox', { name: 'Select Ada Lovelace' });
  await box.focus();
  await page.keyboard.press('Space');
  await expect(box).toBeChecked();
});

test('single: a Radio column selects one row at a time, under a blank header', async ({ page }) => {
  const table = page.getByTestId('single');
  await expect(table.locator('thead tr > :first-child')).toHaveText('');
  expect(await table.locator('thead tr > :first-child').evaluate((e) => e.tagName)).toBe('TD');
  const grace = table.getByRole('radio', { name: 'Select Grace Hopper' });
  await clickToFocus(grace);
  await expect(table.getByRole('row').filter({ hasText: 'Grace Hopper' })).toHaveAttribute('aria-selected', 'true');
  await expect(table.getByRole('row').filter({ hasText: 'Ada Lovelace' })).toHaveAttribute('aria-selected', 'false');
  // Arrow keys move the selection within the radio group, natively.
  await page.keyboard.press('ArrowDown');
  await expect(table.getByRole('row').filter({ hasText: 'Alan Turing' })).toHaveAttribute('aria-selected', 'true');
});

test('sortable headers are buttons; aria-sort follows the sort and the rows reorder', async ({ page }) => {
  const table = page.getByTestId('sortable');
  const name = table.getByRole('columnheader', { name: 'Name' });
  const seen = table.getByRole('columnheader', { name: 'Last seen' });
  const firstName = () => table.locator('tbody tr').first().locator('td').first();

  await expect(name).toHaveAttribute('aria-sort', 'ascending');
  await expect(seen).not.toHaveAttribute('aria-sort');
  await expect(firstName()).toHaveText('Ada Lovelace');
  // Role is not sortable: no button.
  await expect(table.getByRole('columnheader', { name: 'Role' }).getByRole('button')).toHaveCount(0);

  await name.getByRole('button').click();
  await expect(name).toHaveAttribute('aria-sort', 'descending');
  await expect(firstName()).toHaveText('Grace Hopper');

  await seen.getByRole('button').focus();
  await page.keyboard.press('Enter');
  await expect(seen).toHaveAttribute('aria-sort', 'ascending');
  await expect(name).not.toHaveAttribute('aria-sort');
});

test('a sort button shows the inset focus ring and the header hover fill', async ({ page }) => {
  const button = page.getByTestId('sortable').getByRole('button', { name: 'Name' });
  await button.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(button).toBeFocused();
  await expect(button).toHaveCSS('outline-width', '2px');
  await expect(button).toHaveCSS('outline-offset', '-2px');
  const th = page.getByTestId('sortable').getByRole('columnheader', { name: 'Name' });
  await button.hover();
  expect(await bg(th)).toBe(await tokenColor(page, '--surface-alpha'));
});

test('body rows take the hover fill; selected rows keep the selected fill', async ({ page }) => {
  const table = page.getByTestId('multiple');
  const ada = table.getByRole('row').filter({ hasText: 'Ada Lovelace' });
  await firstCell(ada).hover();
  expect(await bg(firstCell(ada))).toBe(await tokenColor(page, '--table-surface-cell-hover'));
  const grace = table.getByRole('row').filter({ hasText: 'Grace Hopper' });
  await firstCell(grace).hover();
  expect(await bg(firstCell(grace))).toBe(await tokenColor(page, '--table-surface-cell-selected'));
});

test('expand: the caret button sets aria-expanded and shows the details row; a disabled row disables its buttons', async ({ page }) => {
  const table = page.getByRole('table', { name: 'Expandable people sm' });
  const ada = table.getByRole('button', { name: 'Details for Ada Lovelace' });
  await expect(ada).toHaveAttribute('aria-expanded', 'false');
  await ada.click();
  await expect(ada).toHaveAttribute('aria-expanded', 'true');
  await expect(table.getByRole('cell', { name: /ada@example.com/ })).toBeVisible();
  const controls = await ada.getAttribute('aria-controls');
  await expect(table.locator(`#${controls}`)).toBeVisible();
  await expect(table.getByRole('button', { name: 'Details for Alan Turing' })).toBeDisabled();
  await expect(table.getByRole('button', { name: 'Options for Alan Turing' })).toBeDisabled();
  await expect(table.getByRole('button', { name: 'Table options' })).toBeEnabled();
});

test('option: the DotsThree button opens a Menu of the row actions; choosing one runs it and returns focus', async ({ page }) => {
  const table = page.getByRole('table', { name: 'Expandable people sm' });
  const ada = table.getByRole('button', { name: 'Options for Ada Lovelace' });
  await expect(ada).toHaveAttribute('aria-haspopup', 'true');
  await ada.click();
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();
  await expect(menu).toHaveAccessibleName('Options for Ada Lovelace');
  await expect(menu.getByRole('menuitem')).toHaveText(['Edit', 'Send a message', 'Remove']);
  // bottom-end: the menu's right edge lines up with the button's.
  const [b, m] = [(await ada.boundingBox())!, (await menu.locator('xpath=ancestor::*[contains(@class,"bland-menu ")][1]').boundingBox())!];
  expect(Math.round(m.x + m.width)).toBe(Math.round(b.x + b.width));
  await page.getByRole('menuitem', { name: 'Remove' }).click();
  await expect(menu).toBeHidden();
  await expect(table).toHaveAttribute('data-last-action', 'ada:remove');
  await expect(ada).toBeFocused();
});

test('a table wider than its container scrolls sideways and takes focus; labels end in an ellipsis', async ({ page }) => {
  const viewport = page.getByTestId('narrow').locator('.bland-scroll-area__viewport');
  expect(await viewport.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
  await expect(viewport).toHaveAttribute('tabindex', '0');
  await expect(page.getByTestId('narrow').locator('.bland-scroll-area')).toHaveAttribute('data-overflow', '');
  // Basic columns keep table/cell-width.
  const widths = await page.getByTestId('narrow').locator('thead th').evaluateAll((ths) => ths.map((t) => t.getBoundingClientRect().width));
  expect(widths).toEqual([128, 128, 128, 128]);
  const label = page.getByTestId('narrow').locator('thead .bland-table__label').first();
  expect(await label.evaluate((e) => e.scrollWidth > e.clientWidth && getComputedStyle(e).textOverflow === 'ellipsis')).toBe(true);
  // A table that fits is not a tab stop.
  await expect(page.getByTestId('multiple').locator('xpath=ancestor::div[contains(@class,"bland-scroll-area__viewport")]')).not.toHaveAttribute('tabindex');
});

test('the tray: surface-alpha and rad-md corners, no border by default, around a rounded body card; flush drops it', async ({ page }) => {
  const table = page.getByRole('table', { name: 'People sm', exact: true });
  const tray = await table.evaluate((t) => {
    const cs = getComputedStyle(t);
    return { bg: cs.backgroundColor, border: cs.borderTopWidth, pad: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft] };
  });
  expect(tray.bg).toBe(await tokenColor(page, '--surface-alpha'));
  expect(tray.border).toBe('0px');
  expect(tray.pad).toEqual(['0px', '4px', '4px', '4px']);
  expect(await bg(table.locator('thead th').first())).toBe('rgba(0, 0, 0, 0)');
  const corners = await table.locator('tbody td').evaluateAll((tds) => tds.map((td) => getComputedStyle(td).borderTopLeftRadius !== '0px' || getComputedStyle(td).borderBottomRightRadius !== '0px'));
  expect(corners.filter(Boolean).length).toBe(2);
  // No divider under the last row inside the card.
  expect(await table.locator('tbody tr:last-child td').first().evaluate((e) => getComputedStyle(e).boxShadow)).toBe('none');

  const flush = page.getByRole('table', { name: 'Flush people', exact: true });
  const f = await flush.evaluate((t) => ({ bg: getComputedStyle(t).backgroundColor, border: getComputedStyle(t).borderTopWidth }));
  expect(f).toEqual({ bg: 'rgba(0, 0, 0, 0)', border: '0px' });
  expect(await bg(flush.locator('thead th').first())).toBe(await tokenColor(page, '--table-surface-header-rest'));
  const heights = await flush.locator('tr').evaluateAll((rows) => rows.map((r) => r.getBoundingClientRect().height));
  expect(heights).toEqual([32, 32, 32, 32]);
});

test('border: a stroke-sm border around the tray, off by default', async ({ page }) => {
  const table = page.getByRole('table', { name: 'Bordered people', exact: true });
  const t = await table.evaluate((e) => ({ bg: getComputedStyle(e).backgroundColor, border: getComputedStyle(e).borderTopWidth, pad: getComputedStyle(e).paddingLeft }));
  expect(t).toEqual({ bg: await tokenColor(page, '--surface-alpha'), border: '1px', pad: '4px' });
});

for (const theme of ['light', 'dark'] as const) {
  test(`the rows have a stroke-sm surface-alpha-hover border, the same color as the lines between them (${theme})`, async ({ page }) => {
    await openStory(page, 'table', theme);
    const line = await tokenColor(page, '--surface-alpha-hover');
    const cells = page.getByRole('table', { name: 'People sm', exact: true }).locator('tbody tr');
    const edges = (row: number, cell: 'first' | 'last') =>
      cells.nth(row).locator('td')[cell]().evaluate((e) => {
        const cs = getComputedStyle(e);
        return { top: cs.borderTopWidth, right: cs.borderRightWidth, bottom: cs.borderBottomWidth, left: cs.borderLeftWidth, color: cs.borderLeftColor, shadow: cs.boxShadow };
      });
    const last = (await cells.count()) - 1;
    const first = await edges(0, 'first');
    expect(first).toMatchObject({ top: '1px', right: '0px', bottom: '0px', left: '1px', color: line });
    expect(first.shadow).toContain(line);
    expect(await edges(last, 'last')).toMatchObject({ top: '0px', right: '1px', bottom: '1px', left: '0px', shadow: 'none' });

    // Flush has no border around its rows.
    const flush = page.getByRole('table', { name: 'Flush people', exact: true }).locator('tbody td').first();
    expect(await flush.evaluate((e) => getComputedStyle(e).borderWidth)).toBe('0px');
  });
}

test('in the tray, body cells line up with their headers and a Badge is centred in its row', async ({ page }) => {
  for (const size of ['sm', 'md', 'lg']) {
    const table = page.locator(`.bland-table[data-size="${size}"]:not([data-flush])`).first();
    const edges = (els: Element[]) => els.map((e) => [e.getBoundingClientRect().left, e.getBoundingClientRect().right]);
    const head = await table.locator('thead .bland-table__inner').evaluateAll(edges);
    const body = await table.locator('tbody tr').nth(1).locator('.bland-table__inner').evaluateAll(edges);
    expect(body).toEqual(head);

    // The second row: the first has the card's border on top.
    const badge = (await table.locator('tbody tr').nth(1).locator('.bland-badge').boundingBox())!;
    const inner = (await table.locator('tbody tr').nth(1).locator('.bland-table__inner', { has: page.locator('.bland-badge') }).boundingBox())!;
    expect(Math.abs(badge.y + badge.height / 2 - (inner.y + inner.height / 2))).toBeLessThanOrEqual(0.5);
  }
});
