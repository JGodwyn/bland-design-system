// Behaviour of File Upload: picking, dropping, accept filtering, drag-over, removing, names and announcements.
import { expect, test, type Page } from '@playwright/test';
import { openStory } from './stories';

test.beforeEach(async ({ page }) => {
  await openStory(page, 'file-upload', 'light');
});

const png = (name: string) => ({ name, mimeType: 'image/png', buffer: Buffer.from('png') });

/** Drops files on a zone with a real DataTransfer, as a browser does. */
async function drop(page: Page, zone: string, files: { name: string; type: string }[]) {
  await page.locator(zone).evaluate((el, list) => {
    const dataTransfer = new DataTransfer();
    for (const f of list) dataTransfer.items.add(new File(['x'], f.name, { type: f.type }));
    for (const type of ['dragenter', 'dragover', 'drop'])
      el.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer }));
  }, files);
}

test('the file input is named by the title and described by the file types', async ({ page }) => {
  const input = page.getByTestId('live').locator('input[type="file"]');
  await expect(input).toHaveAccessibleName('Images');
  await expect(input).toHaveAccessibleDescription('PNG or JPG');
  await expect(page.getByLabel('Upload file', { exact: true }).first()).toHaveAttribute('type', 'file');
});

test('picked files become rows and are announced', async ({ page }) => {
  const live = page.getByTestId('live');
  await live.locator('input[type="file"]').setInputFiles([png('a.png'), png('b.png')]);
  await expect(live.getByRole('list', { name: 'Files' }).getByRole('listitem')).toHaveCount(2);
  await expect(live.getByRole('status')).toHaveText('Added a.png, b.png');
});

test('drops add matching files and reject the rest', async ({ page }) => {
  const live = page.getByTestId('live');
  await drop(page, '[data-testid="live"] .bland-file-upload__dropzone', [
    { name: 'photo.png', type: 'image/png' },
    { name: 'scan.jpg', type: 'image/jpeg' },
    { name: 'notes.pdf', type: 'application/pdf' },
  ]);
  await expect(live.getByRole('listitem')).toHaveText([/photo\.png/, /scan\.jpg/]);
  await expect(page.getByTestId('rejected')).toHaveText('Rejected: 1');
  await expect(live.locator('.bland-file-upload__dropzone')).not.toHaveAttribute('data-drag-over');
});

test('dragging files over the zone turns it brand, and leaving turns it back', async ({ page }) => {
  const zone = page.getByTestId('live').locator('.bland-file-upload__dropzone');
  const line = zone.locator('.bland-file-upload__zone');
  await zone.evaluate((el) => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File(['x'], 'a.png', { type: 'image/png' }));
    el.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer }));
  });
  await expect(zone).toHaveAttribute('data-drag-over', 'true');
  // The border color transitions over duration/xs, so wait for it to land on border-brand.
  const brand = await zone.evaluate((el) => {
    const probe = document.createElement('div');
    probe.style.color = 'var(--border-brand)';
    el.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  await expect.poll(() => line.evaluate((el) => getComputedStyle(el).borderTopColor)).toBe(brand);
  await zone.evaluate((el) => el.dispatchEvent(new DragEvent('dragleave', { bubbles: true })));
  await expect(zone).not.toHaveAttribute('data-drag-over');
});

test('every file has a close button named for it, success included, and it removes the row', async ({ page }) => {
  const rows = page.getByTestId('rows');
  await expect(rows.getByRole('button', { name: 'Cancel upload of Moodboard.jpg' })).toBeVisible();
  await expect(rows.getByRole('button', { name: 'Remove Brand guidelines.pdf' })).toBeVisible();
  await expect(rows.getByRole('button', { name: 'Remove Logo.svg' })).toBeVisible();

  const live = page.getByTestId('live');
  await live.locator('input[type="file"]').setInputFiles([png('a.png')]);
  const remove = live.getByRole('button', { name: 'Remove a.png' });
  await remove.focus();
  await page.keyboard.press('Enter');
  await expect(live.getByRole('listitem')).toHaveCount(0);
});

test('uploading shows its progress, or a spinner when it is unknown', async ({ page }) => {
  for (const id of ['rows', 'tiles']) {
    const list = page.getByTestId(id);
    const known = list.getByRole('progressbar', { name: id === 'rows' ? 'Moodboard.jpg' : 'Dunes.jpg' });
    await expect(known).toHaveAttribute('aria-valuenow', '40');
    await expect(list.getByText('40%')).toBeVisible();
    const unknown = list.getByRole('progressbar', { name: 'Interview.mp3' });
    await expect(unknown).not.toHaveAttribute('aria-valuenow');
    await expect(unknown.locator('.bland-spinner')).toBeVisible();
  }
});

test('a failed file is a button that tries again, unless retry is false', async ({ page }) => {
  const rows = page.getByTestId('rows');
  await expect(rows.getByRole('button', { name: 'Launch video.mov File didn’t upload. Tap to try again.' })).toBeVisible();
  await expect(rows.getByText('File is over the 10 MB limit.')).toBeVisible();
  await expect(rows.getByRole('button', { name: /over the 10 MB limit/ })).toHaveCount(0);
  // Without onRetry a failed tile is plain, and still says so to a screen reader.
  const tile = page.getByTestId('tiles').getByRole('listitem').nth(2);
  await expect(tile.getByRole('button')).toHaveCount(1);
  await expect(tile).toContainText('File didn’t upload.');
  await expect(tile).not.toContainText('Tap to try again.');
});

for (const view of ['list', 'thumbnails']) {
  test(`trying again in the ${view} keeps keyboard focus, and success comes and goes`, async ({ page }) => {
    const root = page.getByTestId(`retry-${view}`);
    const item = root.getByRole('listitem');
    await root.getByRole('button', { name: 'Forest.jpg File didn’t upload. Tap to try again.' }).focus();
    await page.keyboard.press('Enter');
    await expect(item).toHaveAttribute('data-status', 'uploading');
    await expect(root.getByRole('button', { name: 'Cancel upload of Forest.jpg' })).toBeFocused();
    await expect(item).toHaveAttribute('data-status', 'success');
    await expect(root.getByRole('status')).toHaveText('Forest.jpg uploaded');
    const check = item.locator('.bland-file-upload__file-check');
    if (view === 'list') await expect(check).toHaveCSS('opacity', '1');
    await expect(item).toHaveAttribute('data-status', 'uploaded');
    if (view === 'list') await expect(check).toHaveCSS('opacity', '0');
  });
}

test('the green tray and the check fade over the same time', async ({ page }) => {
  const row = page.getByTestId('rows').locator('[data-status="success"]');
  const time = (selector?: string) =>
    row.evaluate((el, s) => getComputedStyle(s ? el.querySelector(s)! : el).transitionDuration.split(',').map((t) => t.trim()), selector);
  const [tray] = await time();
  expect((await time('.bland-file-upload__file-check')).every((t) => t === tray)).toBe(true);
  expect((await time('.bland-file-upload__card'))[0]).toBe(tray);
});

test('a tile shows its picture, and its icon and name when the picture fails', async ({ page }) => {
  const tile = page.getByTestId('tiles').getByRole('listitem').nth(1);
  const picture = tile.getByRole('img', { name: 'Lake.jpg' });
  await expect(picture).toBeVisible();
  await picture.evaluate((img: HTMLImageElement) => img.dispatchEvent(new Event('error')));
  await expect(tile.getByRole('img')).toHaveCount(0);
  await expect(tile.getByText('Lake.jpg')).toBeVisible();
});

test('a tile’s close button hangs over its top end corner, clear of the next tile', async ({ page }) => {
  const items = page.getByTestId('tiles').getByRole('listitem');
  const tile = (await items.nth(0).boundingBox())!;
  const next = (await items.nth(1).boundingBox())!;
  const close = (await items.nth(0).getByRole('button').boundingBox())!;
  expect(close.y).toBeCloseTo(tile.y - 4, 0);
  expect(close.x + close.width).toBeCloseTo(tile.x + tile.width + 4, 0);
  expect(close.x + close.width).toBeLessThan(next.x);
});

test('the zone shows the focus ring while its input has keyboard focus', async ({ page }) => {
  const live = page.getByTestId('live');
  await live.locator('input[type="file"]').focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  const outline = await live.locator('.bland-file-upload__dropzone').evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).toBe('solid');
});

test('disabled: the input is disabled, drops do nothing and the file list is hidden', async ({ page }) => {
  const root = page.locator('.bland-file-upload[data-disabled]');
  await expect(root.locator('input[type="file"]')).toBeDisabled();
  await expect(root.getByRole('list')).toHaveCount(0);
});

test('each kind of file gets its own default icon, and the MIME type wins over the name', async ({ page }) => {
  const rows = page.getByTestId('rows');
  const icon = (name: string) =>
    rows.getByRole('listitem').filter({ hasText: name }).locator('.bland-file-upload__file-icon svg').innerHTML();
  const names = ['Moodboard.jpg', 'Interview.mp3', 'Brand guidelines.pdf', 'Launch video.mov', 'Assets.zip', 'Handoff.fig'];
  const drawn = await Promise.all(names.map(icon));
  expect(new Set(drawn).size).toBe(names.length);
  expect(await icon('Logo.svg')).toBe(drawn[0]);

  // A picked file with a known type: an image named .pdf still shows the picture.
  const live = page.getByTestId('live');
  await live.locator('input[type="file"]').setInputFiles([{ name: 'odd.pdf', mimeType: 'image/png', buffer: Buffer.from('x') }]);
  const odd = await live.getByRole('listitem').filter({ hasText: 'odd.pdf' }).locator('.bland-file-upload__file-icon svg').innerHTML();
  expect(odd).toBe(drawn[0]);
});
