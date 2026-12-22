// Stroked icons draw at 1 up to 16px and at 1.5 from 20 (Godwin 2026-12-22), in every component. Avatar's large
// placeholders (24 and up) are the one exception, at 2.
import { expect, test } from '@playwright/test';
import { openStory, storyIds } from './stories';

for (const id of storyIds) {
  test(`${id}: stroked icons at 16 and under draw at 1, larger ones at 1.5`, async ({ page }) => {
    await openStory(page, id, 'light');
    const wrong = await page.evaluate(() =>
      [...document.querySelectorAll('.bland-icon > svg')].flatMap((svg) => {
        const drawn = [svg, ...svg.querySelectorAll('*')].find((el) => (el.getAttribute('stroke') ?? 'none') !== 'none');
        const size = parseFloat(getComputedStyle(svg.parentElement!).width);
        if (!drawn || !size || svg.closest('.bland-avatar:is([data-size="xl"], [data-size="2xl"], [data-size="3xl"])')) return [];
        const stroke = parseFloat(getComputedStyle(drawn).strokeWidth);
        const want = size <= 16 ? 1 : 1.5;
        return stroke === want ? [] : [`${svg.parentElement!.className}: ${size}px draws at ${stroke}`];
      }),
    );
    expect([...new Set(wrong)]).toEqual([]);
  });
}
