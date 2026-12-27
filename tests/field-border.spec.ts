// border={false} on every field (Godwin 2026-12-12): no resting or disabled border, a status keeps its colored one.
import { expect, test, type Page } from '@playwright/test';
import { openStory } from './stories';

/** The computed color of a token, as the browser resolves it inside the story frame. */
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

const transparent = 'rgba(0, 0, 0, 0)';

/** The inset border's color: the start of the computed box-shadow, or none. */
async function borderColor(page: Page, root: string, label: string, part: string) {
  const el = page.locator(root, { has: page.getByText(label, { exact: true }) }).locator(part).first();
  const shadow = await el.evaluate((node) => getComputedStyle(node).boxShadow);
  if (shadow === 'none') return transparent;
  return shadow.match(/^rgba?\([^)]*\)/)?.[0] ?? shadow;
}

const fields = [
  { story: 'text-input', root: '.bland-text-input', part: '.bland-text-input__field' },
  { story: 'text-area', root: '.bland-text-area', part: '.bland-text-area__field' },
  { story: 'number-input', root: '.bland-text-input', part: '.bland-text-input__field' },
  { story: 'pin-input', root: '.bland-pin-input', part: '.bland-pin-input__box' },
  { story: 'dropdown', root: '.bland-dropdown', part: '.bland-dropdown__field' },
  { story: 'date-picker', root: '.bland-text-input', part: '.bland-text-input__field' },
  { story: 'time-picker', root: '.bland-text-input', part: '.bland-text-input__field' },
];

for (const { story, root, part } of fields) {
  test(`${story}: border={false} hides the resting border and keeps the danger border`, async ({ page }) => {
    await openStory(page, story, 'light');
    expect(await borderColor(page, root, 'No border', part)).toBe(transparent);
    expect(await borderColor(page, root, 'No border, danger', part)).toBe(await tokenColor(page, '--border-danger'));
    // The bordered fields above are unchanged.
    const bordered = await page.locator(`${root}:not([data-border])`).first().locator(part).first().evaluate((n) => getComputedStyle(n).boxShadow);
    expect(bordered).toContain(await tokenColor(page, '--border-input'));
  });
}

test('chat-message-bar: border={false} drops the field border', async ({ page }) => {
  await openStory(page, 'chat-message-bar', 'light');
  const field = page.locator('.bland-chat-message-bar[data-border="none"] .bland-chat-message-bar__field').first();
  expect(await field.evaluate((n) => getComputedStyle(n).boxShadow)).toBe('none');
});

test('search-input and date-range-picker: border={false} reaches the field', async ({ page }) => {
  await openStory(page, 'search-input', 'light');
  await expect(page.locator('.bland-text-input[data-border="none"]')).toHaveCount(3);
  await openStory(page, 'date-range-picker', 'light');
  await expect(page.locator('.bland-date-field[data-border="none"]')).toHaveCount(2);
});
