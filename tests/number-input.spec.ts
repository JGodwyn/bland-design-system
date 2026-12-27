// Behaviour of Number Input: buttons, arrow keys, limits, typing and formatting, empty value, forms, layouts.
import { expect, test, type Page } from '@playwright/test';
import { openStory } from './stories';

const field = (page: Page, label: string) => page.getByRole('textbox', { name: label, exact: true });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test.beforeEach(async ({ page }) => {
  await openStory(page, 'number-input', 'light');
});

test('the buttons step the number, are named after the field and stop at min and max', async ({ page }) => {
  const input = field(page, 'Controlled');
  const out = page.getByTestId('controlled-value');
  await button(page, 'Increase Controlled').click();
  await expect(input).toHaveValue('3');
  await expect(out).toHaveText('3');
  for (let i = 0; i < 3; i++) await button(page, 'Decrease Controlled').click();
  await expect(out).toHaveText('0');
  await expect(button(page, 'Decrease Controlled')).toBeDisabled();
  await expect(button(page, 'Increase At max')).toBeDisabled();
});

test('the arrow keys step, Home and End go to the limits, and the buttons are not Tab stops', async ({ page }) => {
  const input = field(page, 'Controlled');
  await input.focus();
  await input.press('ArrowUp');
  await expect(input).toHaveValue('3');
  await input.press('End');
  await expect(input).toHaveValue('10');
  await input.press('Home');
  await expect(input).toHaveValue('0');
  await input.press('Tab');
  await expect(field(page, 'Amount')).toBeFocused();
});

test('a typed number is corrected to max on leaving; letters are ignored; empty is null', async ({ page }) => {
  const input = field(page, 'Controlled');
  const out = page.getByTestId('controlled-value');
  await input.click();
  await input.press('ControlOrMeta+a');
  await page.keyboard.type('4x2');
  await expect(input).toHaveValue('42');
  await input.blur();
  await expect(input).toHaveValue('10');
  await expect(out).toHaveText('10');
  await input.fill('');
  await input.blur();
  await expect(out).toHaveText('null');
});

test('clamp={false} keeps the number so the project can show an error', async ({ page }) => {
  const input = field(page, 'Seats');
  await input.fill('12');
  await input.blur();
  await expect(input).toHaveValue('12');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(input).toHaveAccessibleDescription('Enter 10 or fewer');
});

test('a price is formatted, and submits the plain number', async ({ page }) => {
  const input = field(page, 'Amount');
  await expect(input).toHaveValue('25.00');
  await expect(input).toHaveAccessibleDescription('Read with the input');
  await input.fill('1250.5');
  await input.blur();
  await expect(input).toHaveValue('1,250.50');
  await expect(page.locator('input[type="hidden"][name="amount"]')).toHaveValue('1250.5');
});

test('scrolling over a focused field does not change it', async ({ page }) => {
  const input = field(page, 'Controlled');
  await input.click();
  await page.mouse.wheel(0, 200);
  await page.waitForTimeout(100);
  await expect(input).toHaveValue('2');
});

test('disabled and read only: no stepping', async ({ page }) => {
  await expect(field(page, 'Disabled')).toBeDisabled();
  await expect(button(page, 'Increase Disabled')).toBeDisabled();
  await expect(button(page, 'Increase Read only')).toBeDisabled();
  await field(page, 'Read only').focus();
  await page.keyboard.press('ArrowUp');
  await expect(field(page, 'Read only')).toHaveValue('2');
});

test('buttons are squares as tall as the field; one divider at the end, one per side, none without buttons', async ({ page }) => {
  for (const [size, px] of [['sm', 32], ['md', 40], ['lg', 48]] as const) {
    const box = (await button(page, `Increase Guests end ${size}`).boundingBox())!;
    expect([box.width, box.height]).toEqual([px, px]);
  }
  const root = (label: string) => page.locator('.bland-number-input', { has: page.getByText(label, { exact: true }) });
  await expect(root('Guests end sm').locator('.bland-text-input__divider')).toHaveCount(1);
  await expect(root('Guests sides sm').locator('.bland-text-input__divider')).toHaveCount(2);
  await expect(root('Guests none sm').locator('.bland-text-input__divider')).toHaveCount(0);
  await expect(root('Guests none sm').getByRole('button')).toHaveCount(0);
});

test('controls="sides": the number stays centred beside a status icon', async ({ page }) => {
  const middle = async (l: ReturnType<typeof field>) => {
    const b = (await l.boundingBox())!;
    return b.x + b.width / 2;
  };
  const input = field(page, 'Sides, danger');
  const box = page.locator('.bland-text-input__field', { has: input });
  expect(Math.abs((await middle(input)) - (await middle(box)))).toBeLessThanOrEqual(0.5);
});
