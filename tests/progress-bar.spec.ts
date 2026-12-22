// Behaviour of Progress-bar: the progressbar and meter roles and their values, sizes and any height,
// the tray and its fixed value column, value placements, segments, indeterminate, status icons, the
// cancel button and the fill's motion.
import { expect, test, type Locator } from '@playwright/test';
import { openStory } from './stories';

test.beforeEach(async ({ page }) => {
  await openStory(page, 'progress-bar', 'light');
});

/** How much of a fill shows: its width less the clip-path's inset at the end. */
async function shownWidth(fill: Locator) {
  return fill.evaluate((el) => {
    const width = el.getBoundingClientRect().width;
    const match = /inset\(\S+ ([\d.]+)(%|px)/.exec(getComputedStyle(el).clipPath);
    if (!match) return width;
    const cut = match[2] === '%' ? (width * Number(match[1])) / 100 : Number(match[1]);
    return width - cut;
  });
}

test('the track is a named progressbar with its value, range and helper text', async ({ page }) => {
  const bar = page.getByRole('progressbar', { name: 'Installing updates' });
  await expect(bar).toHaveAttribute('aria-valuenow', '62');
  await expect(bar).toHaveAttribute('aria-valuemin', '0');
  await expect(bar).toHaveAttribute('aria-valuemax', '100');
  await expect(bar).toHaveAccessibleDescription('About 2 minutes left');
});

test('tracks are progress/track-* high, in a tray, with the value hugging the end of the tray', async ({ page }) => {
  for (const [size, h] of [['sm', 12], ['md', 16], ['lg', 24], ['xl', 32]] as const) {
    const root = page.locator(`.bland-progress-bar[data-size="${size}"]`).first();
    expect((await root.locator('.bland-progress-bar__track').boundingBox())!.height).toBe(h);
    const tray = (await root.locator('.bland-progress-bar__tray').boundingBox())!;
    // The value's text (16) may use the tray's padding: an sm tray is 16 high, as Figma's.
    expect(tray.height).toBe(h + (size === 'lg' || size === 'xl' ? 2 : 4));
    expect((await root.boundingBox())!.width).toBe(256);
  }
  // Figma's padding: space-sm between track and value, space-xs after the value.
  const root = page.locator('.bland-progress-bar', { has: page.getByRole('progressbar', { name: 'Progress sm 25', exact: true }) });
  const tray = (await root.locator('.bland-progress-bar__tray').boundingBox())!;
  const value = (await root.locator('.bland-progress-bar__value').boundingBox())!;
  const track = (await root.getByRole('progressbar').boundingBox())!;
  expect(Math.round(value.x - (track.x + track.width))).toBe(8);
  expect(Math.round(tray.x + tray.width - (value.x + value.width))).toBe(4);
  expect(
    await page.locator('.bland-progress-bar').first().evaluate((el) => getComputedStyle(el.querySelector('.bland-progress-bar__tray')!).backgroundColor),
  ).not.toBe('rgba(0, 0, 0, 0)');
});

test('the value text grows with the size, and sm takes no value inside the track', async ({ page }) => {
  const sizes = { sm: '12px', md: '14px', lg: '16px', xl: '16px' };
  for (const [size, font] of Object.entries(sizes)) {
    await expect(page.locator(`.bland-progress-bar[data-size="${size}"] .bland-progress-bar__value`).first()).toHaveCSS('font-size', font);
  }
  const root = page.locator('.bland-progress-bar', { has: page.getByRole('progressbar', { name: 'Placement fallback sm' }) });
  await expect(root).toHaveAttribute('data-value-placement', 'end');
  await expect(root.locator('.bland-progress-bar__over')).toHaveCount(0);
  await expect(root.locator('.bland-progress-bar__value')).toHaveText('40%');
});

test('--bland-progress-height sets any height', async ({ page }) => {
  expect((await page.getByRole('progressbar', { name: 'Custom height 16' }).boundingBox())!.height).toBe(16);
  expect((await page.getByRole('progressbar', { name: 'Custom height 32' }).boundingBox())!.height).toBe(32);
});

test('the fill covers the value share of the track', async ({ page }) => {
  for (const value of [0, 25, 50, 75, 100]) {
    const track = page.getByRole('progressbar', { name: `Progress sm ${value}`, exact: true });
    const clip = (await track.locator('.bland-progress-bar__clip').boundingBox())!;
    const shown = await shownWidth(track.locator('.bland-progress-bar__fill'));
    expect(Math.abs(shown - (clip.width * value) / 100)).toBeLessThan(1);
  }
});

test('segments split the track and fill in turn, a value between two filling part of one', async ({ page }) => {
  const bar = page.getByRole('progressbar', { name: 'Segments 30' });
  const segments = bar.locator('.bland-progress-bar__segment');
  await expect(segments).toHaveCount(4);
  const widths = [];
  for (let i = 0; i < 4; i++) {
    const seg = (await segments.nth(i).boundingBox())!.width;
    widths.push((await shownWidth(segments.nth(i).locator('.bland-progress-bar__fill'))) / seg);
  }
  expect(widths.map((w) => Math.round(w * 10) / 10)).toEqual([1, 0.2, 0, 0]);
});

test('a value change fills the segments one after the other', async ({ page }) => {
  const stepper = page.getByTestId('stepper');
  const bar = stepper.getByRole('progressbar', { name: 'Uploading, in segments' });
  // Stop the 25 to 100 change halfway: 62.5% is two and a half of four segments.
  const halfway = await bar.evaluate(async (el) => {
    const tray = el.parentElement!;
    const next = [...el.closest('[data-testid="stepper"]')!.querySelectorAll('button')].find((b) => b.textContent === 'Next status')!;
    next.click();
    await new Promise((r) => setTimeout(r));
    const own = tray.getAnimations();
    for (const a of own) {
      a.pause();
      a.currentTime = 100;
    }
    return own.length;
  });
  expect(halfway).toBe(1);
  // Width and clip in one step: the track is still narrowing for the status icon.
  const shares = await bar.locator('.bland-progress-bar__fill').evaluateAll((fills) =>
    fills.map((el) => {
      const [, cut, unit] = /inset\(\S+ ([\d.]+)(%|px)/.exec(getComputedStyle(el).clipPath)!;
      const share = unit === '%' ? 1 - Number(cut) / 100 : 1 - Number(cut) / el.getBoundingClientRect().width;
      return Math.round(share * 100) / 100;
    }),
  );
  expect(shares).toEqual([1, 1, 0.5, 0]);
});

test('every track has a border-bold line', async ({ page }) => {
  for (const part of ['box', 'segment']) {
    const el = page.locator(`.bland-progress-bar__${part}`).first();
    const bold = await el.evaluate((e) => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--border-bold)';
      e.append(probe);
      const v = getComputedStyle(probe).color;
      probe.remove();
      return v;
    });
    expect(await el.evaluate((e) => getComputedStyle(e).boxShadow)).toContain(bold);
  }
});

test('value placements: inside ends at the fill, after starts past it, the bubble sits over its end', async ({ page }) => {
  const fillEnd = async (bar: Locator) => {
    const clip = (await bar.locator('.bland-progress-bar__clip').boundingBox())!;
    return clip.x + (await shownWidth(bar.locator('.bland-progress-bar__fill')));
  };
  const inside = page.getByRole('progressbar', { name: 'Placement inside 40' });
  const insideText = (await inside.locator('[data-on-fill] .bland-progress-bar__over-text').boundingBox())!;
  expect(Math.abs(insideText.x + insideText.width - (await fillEnd(inside)))).toBeLessThan(1);
  await expect(inside.locator('[data-on-fill]')).toHaveCSS('color', 'rgb(255, 255, 255)');

  const after = page.getByRole('progressbar', { name: 'Placement after 40' });
  const afterText = (await after.locator('.bland-progress-bar__over').first().locator('.bland-progress-bar__over-text').boundingBox())!;
  expect(Math.abs(afterText.x - (await fillEnd(after)))).toBeLessThan(1);

  // Near the end there is no room after the fill: the text stays inside the track.
  const late = page.getByRole('progressbar', { name: 'Placement after 97' });
  const lateText = (await late.locator('.bland-progress-bar__over-text').first().boundingBox())!;
  const lateClip = (await late.locator('.bland-progress-bar__clip').boundingBox())!;
  expect(lateText.x + lateText.width).toBeLessThanOrEqual(lateClip.x + lateClip.width + 0.5);

  const bubbleBar = page.getByRole('progressbar', { name: 'Placement bubble 40' });
  const bubble = (await bubbleBar.locator('.bland-progress-bar__bubble').boundingBox())!;
  const track = (await bubbleBar.boundingBox())!;
  expect(bubble.y + bubble.height).toBeLessThan(track.y);
  expect(bubble.x).toBeLessThan(await fillEnd(bubbleBar));
  expect(bubble.x + bubble.width).toBeGreaterThan(await fillEnd(bubbleBar));
  // It takes no room: the bar starts at the top of the component.
  const bubbleRoot = (await page.locator('.bland-progress-bar', { has: bubbleBar }).boundingBox())!;
  expect(Math.round(track.y - bubbleRoot.y)).toBe(2);
  expect(await bubbleBar.locator('.bland-progress-bar__bubble').evaluate((e) => getComputedStyle(e).position)).toBe('absolute');
});

test('without a value the bar is indeterminate: no value, a sliding fill, a pulse under reduced motion', async ({ page }) => {
  const bar = page.getByRole('progressbar', { name: 'Preparing files' });
  expect(await bar.getAttribute('aria-valuenow')).toBeNull();
  const root = page.locator('.bland-progress-bar[data-indeterminate]').first();
  await expect(root.locator('.bland-progress-bar__value')).toHaveCount(0);
  const fill = bar.locator('.bland-progress-bar__fill');
  expect(await fill.evaluate((e) => getComputedStyle(e).animationName)).toBe('bland-progress-slide, bland-progress-stripes');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await fill.evaluate((e) => getComputedStyle(e).animationName)).toBe('bland-progress-pulse');
});

test('meter makes the bar a meter', async ({ page }) => {
  const meter = page.getByRole('meter', { name: 'Storage', exact: true });
  await expect(meter).toHaveAttribute('aria-valuenow', '46');
  await expect(meter).toHaveAttribute('aria-valuemax', '50');
  await expect(meter).toHaveAccessibleDescription('46 of 50 GB used');
});

test('success and danger put their icon before the value in the tray, in the status color, with still stripes', async ({ page }) => {
  for (const [status, color] of [['success', 'text-success'], ['danger', 'text-danger']]) {
    const root = page.locator(`.bland-progress-bar[data-status="${status}"]`).first();
    const icon = root.locator(`.bland-progress-bar__tray .bland-progress-bar__end [data-for="${status}"] .bland-progress-bar__status-icon`);
    await expect(icon).toBeVisible();
    await expect(root.locator('.bland-progress-bar__status[data-open]')).toHaveCSS('opacity', '1');
    await expect(root.locator('.bland-progress-bar__status[data-open]')).toHaveAttribute('data-for', status!);
    expect((await icon.boundingBox())!.width).toBe(12);
    expect(await icon.locator('svg').evaluate((e) => getComputedStyle(e).strokeWidth)).toBe('1px');
    const expected = await root.evaluate((e, c) => {
      const probe = document.createElement('span');
      probe.style.color = `var(--${c})`;
      e.append(probe);
      const v = getComputedStyle(probe).color;
      probe.remove();
      return v;
    }, color);
    await expect(root.locator('.bland-progress-bar__value')).toHaveCSS('color', expected);
    await expect(root.getByRole('button')).toHaveCount(0);
    expect(await root.locator('.bland-progress-bar__fill').first().evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
  }
});

test('the stripes travel along while the work runs, and stand still under reduced motion', async ({ page }) => {
  const fill = page.getByRole('progressbar', { name: 'Progress sm 50', exact: true }).locator('.bland-progress-bar__fill');
  expect(await fill.evaluate((e) => getComputedStyle(e).animationName)).toBe('bland-progress-stripes');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await fill.evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
});

test('the cancel button is named, keyboard reachable and 24 by 24', async ({ page }) => {
  const cancel = page.getByRole('button', { name: 'Cancel' }).first();
  const box = (await cancel.boundingBox())!;
  expect([box.width, box.height]).toEqual([24, 24]);
  await cancel.focus();
  await expect(cancel).toBeFocused();
  expect(await cancel.evaluate((e) => getComputedStyle(e).outlineWidth)).toBe('2px');
});

test('a value change moves the fill linearly, and jumps under reduced motion', async ({ page }) => {
  const fill = page.getByTestId('stepper').locator('.bland-progress-bar__fill').first();
  const timing = await fill.evaluate((e) => {
    const cs = getComputedStyle(e);
    return [cs.transitionProperty, cs.transitionTimingFunction];
  });
  expect(timing[0]).toContain('clip-path');
  expect(timing[1]).toContain('linear');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await fill.evaluate((e) => getComputedStyle(e).transitionProperty)).not.toContain('clip-path');
  await page.getByTestId('stepper').getByRole('button', { name: 'Step' }).click();
  await expect(page.getByTestId('stepper').getByRole('progressbar').first()).toHaveAttribute('aria-valuenow', '50');
});

test('success fills the bar; status changes fade in over duration/md', async ({ page }) => {
  const stepper = page.getByTestId('stepper');
  const bar = stepper.getByRole('progressbar', { name: 'Uploading', exact: true });
  await expect(bar).toHaveAttribute('aria-valuenow', '25');
  const status = stepper.locator('.bland-progress-bar__status').first();
  await expect(status).toHaveCSS('opacity', '0');
  expect(await status.evaluate((e) => getComputedStyle(e).transitionDuration)).toContain('0.2s');
  await stepper.getByRole('button', { name: 'Next status' }).click();
  await expect(bar).toHaveAttribute('aria-valuenow', '100');
  await expect(status).toHaveCSS('opacity', '1');
  await expect(stepper.locator('.bland-progress-bar__value').first()).toHaveText('100%');
  // A meter's success does not fill it.
  await expect(page.getByRole('meter', { name: 'Storage used' })).toHaveAttribute('aria-valuenow', '12');
});

test('every status change opens one icon place while the other closes, and closes the cancel button', async ({ page }) => {
  const stepper = page.getByTestId('stepper');
  const next = stepper.getByRole('button', { name: 'Next status' });
  // The bar with a value at its end, and one whose value is in a bubble (nothing at the end until a status).
  for (const n of [0, 2]) {
    const root = stepper.locator('.bland-progress-bar').nth(n);
    const place = (name: string) => root.locator(`.bland-progress-bar__status[data-for="${name}"]`);
    const size = n === 0 ? '12px' : '16px';
    await expect(place('success')).toHaveCSS('width', '0px');
    await next.click();
    await expect(place('success')).toHaveCSS('width', size);
    await expect(place('danger')).toHaveCSS('width', '0px');
    await next.click();
    await expect(place('success')).toHaveCSS('width', '0px');
    await expect(place('success')).toHaveCSS('opacity', '0');
    await expect(place('danger')).toHaveCSS('width', size);
    await next.click();
    await expect(place('danger')).toHaveCSS('width', '0px');
  }
  const cancel = stepper.getByRole('button', { name: 'Cancel' });
  await expect(cancel).toBeVisible();
  await next.click();
  await expect(cancel).toHaveCount(0);
  const [row, tray] = await Promise.all(['row', 'tray'].map((p) => stepper.locator(`.bland-progress-bar__${p}`).first().boundingBox()));
  expect(tray!.width).toBe(row!.width);
});

test('valuePlacement none hides the value and leaves no room for it; the bar still says it', async ({ page }) => {
  const bar = page.getByRole('progressbar', { name: 'No value' });
  await expect(bar).toHaveAttribute('aria-valuenow', '62');
  const root = page.locator('.bland-progress-bar', { has: bar });
  await expect(root.locator('.bland-progress-bar__value, .bland-progress-bar__over, .bland-progress-bar__bubble')).toHaveCount(0);
  const tray = (await root.locator('.bland-progress-bar__tray').boundingBox())!;
  expect((await bar.boundingBox())!.width).toBe(tray.width - 4);
});

test('in dark the value inside the fill is dark, since the fill is light', async ({ page }) => {
  await openStory(page, 'progress-bar', 'dark');
  const onFill = page.getByRole('progressbar', { name: 'Placement inside 40' }).locator('[data-on-fill]');
  await expect(onFill).toHaveCSS('color', 'rgb(10, 12, 16)');
});
