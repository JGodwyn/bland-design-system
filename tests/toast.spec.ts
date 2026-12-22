// Behaviour of Toast and Toaster: colors, the live region, timed dismissal with pause, the stack, where it sits and motion.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { css, tokenColor } from './feedback-helpers';
import { openStory, pickOption } from './stories';

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await openStory(page, 'toast', 'light');
});

test('a toast is its strong status fill with white content and the status elevation', async ({ page }) => {
  for (const [status, tint] of [['info', 'brand'], ['danger', 'danger'], ['success', 'success'], ['warning', 'warning']]) {
    const toast = page.locator(`.bland-toast[data-status="${status}"]`).first();
    expect(await css(toast, 'background-color')).toBe(await tokenColor(page, `--surface-${tint}-strong`));
    expect(await css(toast, 'box-shadow')).toContain(await tokenColor(page, `--shadow-${tint}-key`));
    expect(await css(toast.locator('.bland-toast__label'), 'color')).toBe(await tokenColor(page, '--text-on-color'));
    expect(await css(toast.locator('.bland-message__icon'), 'color')).toBe(await tokenColor(page, '--icon-on-color'));
  }
});

test('type secondary is the light status fill with a stroke-sm status border, text and icon in the status color', async ({ page }) => {
  for (const [status, tint, text] of [['info', 'brand', 'brand'], ['danger', 'danger', 'danger'], ['success', 'success', 'success'], ['warning', 'warning', 'warning']]) {
    const toast = page.locator(`.bland-toast[data-type="secondary"][data-status="${status}"]`).first();
    expect(await css(toast, 'background-color')).toBe(await tokenColor(page, `--surface-${tint}-light`));
    const shadow = await css(toast, 'box-shadow');
    expect(shadow).toContain(`${await tokenColor(page, `--border-${tint}`)} 0px 0px 0px 1px inset`);
    expect(shadow).toContain(await tokenColor(page, `--shadow-${tint}-key`));
    expect(await css(toast.locator('.bland-toast__label'), 'color')).toBe(await tokenColor(page, `--text-${text}`));
    expect(await css(toast.locator('.bland-message__icon'), 'color')).toBe(await tokenColor(page, `--icon-${tint}`));
  }
});

test('both types: space-xs space-md padding, space-sm on the icon side, 32 tall on one line, far elevation', async ({ page }) => {
  const bare = page.locator('.bland-toast', { hasText: 'Copied' });
  expect(await css(bare, 'padding')).toBe('4px 12px');
  for (const type of ['primary', 'secondary']) {
    const toast = page.locator(`.bland-toast[data-type="${type}"][data-status="info"]`).first();
    expect(await css(toast, 'padding')).toBe('4px 12px 4px 8px');
    expect(Math.round((await toast.boundingBox())!.height)).toBe(32);
    const far = await page.evaluate(() => {
      const probe = document.createElement('div');
      probe.style.boxShadow = 'var(--elevation-brand-far)';
      document.body.append(probe);
      const value = getComputedStyle(probe).boxShadow;
      probe.remove();
      return value;
    });
    expect(await css(toast, 'box-shadow')).toContain(far);
  }
});

test('the Toaster is a named polite live region that exists before any toast', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Notifications' });
  await expect(region).toHaveCount(1);
  await expect(region.locator('ol')).toHaveAttribute('aria-live', 'polite');
  await page.getByRole('button', { name: 'Show a toast' }).click();
  await expect(region.getByText('Changes saved')).toBeVisible();
});

test('a toast dismisses itself after 5s, then leaves after its exit transition', async ({ page }) => {
  await page.getByRole('button', { name: 'Show a toast' }).click();
  const item = page.locator('.bland-toaster__item', { hasText: 'Changes saved' });
  await page.mouse.move(0, 0);
  // The installed clock also runs in real time, so leave some margin either side of 5000.
  await page.clock.runFor(4000);
  await expect(item).toHaveAttribute('data-state', 'open');
  await page.clock.runFor(1100);
  await expect(item).toHaveAttribute('data-state', 'closed');
  await page.clock.runFor(450);
  await expect(item).toHaveCount(0);
});

test('the default time on screen is the --duration-toast-visible token', async ({ page }) => {
  expect(await css(page.locator('.bland-toaster'), '--duration-toast-visible')).toBe('5000ms');
  // A project can retune it with the token alone, here on the Toaster itself.
  await page.locator('.bland-toaster').evaluate((e) => (e as HTMLElement).style.setProperty('--duration-toast-visible', '1000ms'));
  await page.getByRole('button', { name: 'Show a toast' }).click();
  const item = page.locator('.bland-toaster__item', { hasText: 'Changes saved' });
  await page.mouse.move(0, 0);
  await page.clock.runFor(1600);
  await expect(item).toHaveAttribute('data-state', 'closed');
});

test('the timer pauses while the pointer is over the stack and resumes after', async ({ page }) => {
  await page.getByRole('button', { name: 'Show a toast' }).click();
  const item = page.locator('.bland-toaster__item', { hasText: 'Changes saved' });
  await page.clock.runFor(1000);
  await item.hover();
  await page.clock.runFor(10000);
  await expect(item).toHaveAttribute('data-state', 'open');
  await page.mouse.move(0, 0);
  await page.clock.runFor(1000);
  await expect(item).toHaveAttribute('data-state', 'open');
  await page.clock.runFor(4100);
  await expect(item).toHaveAttribute('data-state', 'closed');
});

test('focus inside the stack pauses it; a notification closes from its button', async ({ page }) => {
  await page.getByRole('button', { name: 'Show a notification' }).click();
  const close = page.getByRole('region', { name: 'Notifications' }).getByRole('button', { name: 'Dismiss' });
  await page.getByRole('button', { name: 'Show a toast' }).click();
  const toast = page.locator('.bland-toaster__item', { hasText: 'Changes saved' });
  await page.keyboard.press('Tab'); // keyboard focus: a clicked button that keeps focus does not hold the stack
  await close.focus();
  await page.clock.runFor(8000);
  await expect(toast).toHaveAttribute('data-state', 'open');
  await page.keyboard.press('Enter');
  await page.clock.runFor(450);
  await expect(page.locator('.bland-toaster__item', { hasText: 'Invitation sent' })).toHaveCount(0);
});

test('duration null keeps a toast until dismiss(id); a reused id replaces it', async ({ page }) => {
  const show = page.getByRole('button', { name: 'Show a lasting toast' });
  await show.click();
  await show.click();
  const item = page.locator('.bland-toaster__item', { hasText: 'Kept until dismissed' });
  await expect(item).toHaveCount(1);
  await page.mouse.move(0, 0);
  await page.clock.runFor(20000);
  await expect(item).toHaveAttribute('data-state', 'open');
  await page.getByRole('button', { name: 'Dismiss it' }).click();
  await page.clock.runFor(450);
  await expect(item).toHaveCount(0);
});

test('toasts enter at duration/xl with easing/out, moving and fading, and exit at duration/lg; reduced motion only fades', async ({ page }) => {
  await page.getByRole('button', { name: 'Show a lasting toast' }).click();
  const item = page.locator('.bland-toaster__item').first();
  expect(await css(item, 'transition-property')).toBe('opacity, transform, height, width, visibility');
  expect(new Set((await css(item, 'transition-duration')).split(', '))).toEqual(new Set(['0.4s']));
  expect(new Set((await css(item, 'transition-timing-function')).split(/, (?=cubic)/))).toEqual(new Set(['cubic-bezier(0.23, 1, 0.32, 1)']));

  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await css(item, 'transition-property')).toBe('opacity');
  await page.getByRole('button', { name: 'Dismiss it' }).click();
  await expect(item).toHaveAttribute('data-state', 'closed');
  expect(await css(item, 'transition-duration')).toBe('0.25s');
  expect(await css(item, 'transform')).toBe('matrix(1, 0, 0, 1, 0, 0)'); // stays in place
});

// ---- The stack, on the Notification story: its Triggers show notifications in a Toaster ----

test.describe('the stack', () => {
  const items = (page: Page) => page.locator('.bland-toaster__item');
  const top = async (item: Locator) => Math.round((await item.boundingBox())!.y);
  const show = async (page: Page, name: string, times = 1) => {
    for (let i = 0; i < times; i++) await page.getByRole('button', { name, exact: true }).click();
    await page.mouse.move(0, 0);
    await settle(page);
  };
  /** Waits for the CSS transitions, which run on the real clock. */
  const settle = (page: Page) =>
    page.waitForFunction(() => document.querySelector('.bland-toaster')!.getAnimations({ subtree: true }).every((a) => !(a instanceof CSSTransition)));

  test.beforeEach(async ({ page }) => {
    await openStory(page, 'notification', 'light');
  });

  test('the newest is in front; older ones show an edge behind it, at its size and with nothing to read', async ({ page }) => {
    await show(page, 'Show one that stays', 3);
    const [third, second, front] = [items(page).nth(0), items(page).nth(1), items(page).nth(2)];
    await expect(front).toHaveAttribute('data-front', 'true');
    const y = await top(front);
    expect(await top(second)).toBe(y - 12); // space-md each
    expect(await top(third)).toBe(y - 24);
    expect((await second.boundingBox())!.width).toBeLessThan((await front.boundingBox())!.width);
    expect(await css(second, 'height')).toBe(await css(front, 'height'));
    expect(await css(second.locator('.bland-message__content'), 'opacity')).toBe('0');
    expect(await css(front.locator('.bland-message__content'), 'opacity')).toBe('1');
  });

  test('the pointer spreads the stack out and each one can be closed; leaving puts it back', async ({ page }) => {
    await show(page, 'Show one that stays', 3);
    await items(page).nth(2).hover();
    await expect(page.locator('.bland-toaster')).toHaveAttribute('data-expanded', 'true');
    await settle(page);
    const boxes = await items(page).evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ top: r.top, bottom: r.bottom })));
    expect(Math.round(boxes[1]!.top - boxes[0]!.bottom)).toBe(48); // space-sm, then room for the close button above the card
    expect(Math.round(boxes[2]!.top - boxes[1]!.bottom)).toBe(48);
    await items(page).nth(0).getByRole('button', { name: 'Dismiss' }).click();
    await page.clock.runFor(300);
    await expect(items(page)).toHaveCount(2);
    await page.mouse.move(0, 0);
    await expect(page.locator('.bland-toaster')).not.toHaveAttribute('data-expanded', 'true');
  });

  test('past the limit the oldest is out of sight, and its time runs on: each lasts as long as the next', async ({ page }) => {
    await show(page, 'Show one', 4);
    await expect(items(page).nth(0)).toHaveAttribute('data-waiting', 'true');
    await expect(items(page).nth(0)).toBeHidden();
    await page.clock.runFor(5200);
    await page.clock.runFor(450);
    await expect(items(page)).toHaveCount(0);
  });

  test('the countdown only runs while someone is on the page: another window or tab stops it', async ({ page }) => {
    await show(page, 'Show one');
    const region = page.locator('.bland-toaster');
    const ring = items(page).locator('.bland-notification__progress');
    expect(await css(ring, 'animation-play-state')).toBe('running');
    expect(await css(ring, 'animation-duration')).toBe('5s');

    await page.evaluate(() => {
      document.hasFocus = () => false;
      window.dispatchEvent(new Event('blur'));
    });
    await expect(region).toHaveAttribute('data-paused', 'true');
    expect(await css(ring, 'animation-play-state')).toBe('paused');
    await page.clock.runFor(60000);
    await expect(items(page)).toHaveAttribute('data-state', 'open');

    // Back in the window, but on another tab.
    await page.evaluate(() => {
      document.hasFocus = () => true;
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.clock.runFor(60000);
    await expect(items(page)).toHaveAttribute('data-state', 'open');

    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(region).not.toHaveAttribute('data-paused', 'true');
    await page.clock.runFor(5100);
    await page.clock.runFor(450);
    await expect(items(page)).toHaveCount(0);
  });

  test('one without a countdown stays, and its ring is only the track', async ({ page }) => {
    await show(page, 'Show one that stays');
    await expect(items(page).locator('.bland-notification__progress')).toHaveCount(0);
    await page.clock.runFor(60000);
    await expect(items(page)).toHaveAttribute('data-state', 'open');
  });

  test('an action can close its notification', async ({ page }) => {
    await show(page, 'Show one with an action');
    await items(page).getByRole('button', { name: 'Undo' }).click();
    await page.clock.runFor(450);
    await expect(items(page)).toHaveCount(0);
  });

  test('closing from the keyboard moves focus to the next one, then back to where it came from', async ({ page }) => {
    await show(page, 'Show one that stays', 2);
    const trigger = page.getByRole('button', { name: 'Show one that stays' });
    await trigger.focus();
    const close = (n: number) => items(page).nth(n).getByRole('button', { name: 'Dismiss' });
    await page.keyboard.press('Tab'); // makes the focus a keyboard one
    await trigger.focus();
    await close(1).focus();
    await expect(page.locator('.bland-toaster')).toHaveAttribute('data-expanded', 'true');
    await page.keyboard.press('Enter');
    await expect(close(0)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(trigger).toBeFocused();
    await page.clock.runFor(450);
    await expect(items(page)).toHaveCount(0);
  });
});

test('the playground shows the toast on the screen, as the controls set it, and it leaves on its own', async ({ page }) => {
  await page.goto('/#/components/toast');
  await page.locator('#ctl-children').fill('Shown for real');
  await pickOption(page, 'status', 'success');
  await pickOption(page, 'position', 'top-start');
  const button = page.getByRole('button', { name: 'Show on screen' });
  await button.click();
  await button.click();
  const items = page.locator('.docs-demo-render .bland-toaster__item');
  await expect(items).toHaveCount(2);
  const front = items.last().locator('.bland-toast');
  await expect(front).toHaveAttribute('data-status', 'success');
  await expect(front.getByText('Shown for real')).toBeVisible();
  await expect.poll(async () => Math.round((await items.last().boundingBox())!.x)).toBe(16); // space-lg from the start edge
  expect((await items.last().boundingBox())!.y).toBeLessThan(100);
  await expect(page.locator('.docs-example-code')).toContainText(`toast('Shown for real', { status: 'success' })`);
  await expect(page.locator('.docs-example-code')).toContainText('position="top-start"');
  await page.clock.runFor(6000);
  await expect(items).toHaveCount(0);
});

test('position and from: the stack sits on that edge and its toasts come from that side', async ({ page }) => {
  await page.goto('/#/components/notification');
  for (const [position, from, edge] of [
    ['top-end', 'auto', 'top'],
    ['bottom-start', 'start', 'start'],
    ['bottom', 'auto', 'bottom'],
  ]) {
    for (const [prop, value] of [['position', position], ['from', from]]) {
      await pickOption(page, prop!, value!);
    }
    const region = page.locator('.docs-demo-render .bland-toaster');
    await expect(region).toHaveAttribute('data-position', position!);
    await expect(region).toHaveAttribute('data-from', edge!);
  }
});

for (const position of ['bottom-end', 'top-end']) {
  for (const placement of ['bottom-start', 'top', 'start', 'end', 'none']) {
    test(`closePlacement ${placement} in a ${position} stack: all of it inside the screen, spread-out ones apart`, async ({ page }) => {
      await page.goto('/#/components/notification');
      for (const [prop, value] of [['position', position], ['closePlacement', placement]]) {
        await pickOption(page, prop!, value!);
      }
      await page.locator('#ctl-countdown').click(); // off, so none leaves before the measuring
      const region = page.locator('.docs-demo-render .bland-toaster');
      for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Show on screen' }).click();
      await region.locator('.bland-toaster__item').last().hover();
      await expect(region).toHaveAttribute('data-expanded', 'true');
      await page.waitForFunction(() =>
        document.querySelector('.docs-demo-render .bland-toaster')!.getAnimations({ subtree: true }).every((a) => !(a instanceof CSSTransition)),
      );
      // Each one with its close button, from the top of the screen down.
      const boxes = await region.locator('.bland-toaster__item').evaluateAll((els) =>
        els
          .map((el) => [el, ...el.querySelectorAll('.bland-notification__close')].map((e) => e.getBoundingClientRect()))
          .map((r) => ({ top: Math.min(...r.map((b) => b.top)), bottom: Math.max(...r.map((b) => b.bottom)), right: Math.max(...r.map((b) => b.right)) }))
          .sort((a, b) => a.top - b.top),
      );
      for (const box of boxes) expect(Math.round(page.viewportSize()!.width - box.right)).toBe(16);
      const edge = position === 'top-end' ? boxes[0]!.top : page.viewportSize()!.height - boxes[1]!.bottom;
      expect(Math.round(edge)).toBe(16); // space-lg
      expect(Math.round(boxes[1]!.top - boxes[0]!.bottom)).toBe(8); // space-sm
    });
  }
}
