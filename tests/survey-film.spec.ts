import { expect, test } from '@playwright/test';
import { isolateExternalServices } from './helpers';

test.beforeEach(async ({ page }) => { await isolateExternalServices(page); });

// Actual decoding and the pause control are covered by film-playback.spec.ts.
test('the hero film is set up to play silently in place', async ({ page, isMobile }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const video = page.locator('#start video');
  await expect(video).toBeVisible();
  await expect(video).toHaveAttribute('src', '/media/survey-loop-' + (isMobile ? 640 : 1280) + '.mp4');
  for (const prop of ['muted', 'loop', 'playsInline']) await expect(video).toHaveJSProperty(prop, true);
  await expect(video).toHaveJSProperty('controls', false);
  await expect(page.locator('#start dialog')).toHaveCount(0);
});

test('reduced motion starts with a poster and no video request', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const media: string[] = [];
  page.on('request', request => { if (request.url().endsWith('.mp4')) media.push(request.url()); });
  await page.goto('/', { waitUntil: 'networkidle' });
  const video = page.locator('#start video');
  await expect(video).toHaveAttribute('poster', '/media/survey-loop.webp');
  await expect(video).not.toHaveAttribute('src');
  expect(media).toHaveLength(0);
  await page.getByRole('button', { name: '배경 영상 재생' }).click();
  await expect(video).toHaveAttribute('src', /survey-loop-.*\.mp4/);
});

test('chapter backgrounds only load as they enter view and stop when out of view', async ({ page, isMobile }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const chapters = ['about', 'services', 'why', 'process', 'contact'];
  await expect(page.locator('[data-film] video[src]')).toHaveCount(0);
  let previous = page.locator('#start video');
  for (const chapter of chapters) {
    const film = page.locator(`#${chapter} [data-film="${chapter}"] video`);
    await film.evaluate(v => v.scrollIntoView({ behavior: 'instant', block: 'center' }));
    await expect(film).toHaveAttribute('src', `/media/${chapter}-loop-${isMobile ? 640 : 1280}.mp4`);
    await expect(film).toHaveJSProperty('controls', false);
    await expect(film).toHaveJSProperty('muted', true);
    await expect(film).toHaveJSProperty('loop', true);
    await expect(previous).toHaveJSProperty('paused', true);
    previous = film;
  }
  await expect(page.locator('video')).toHaveCount(11);
});

for (const path of ['/', '/services/']) {
  test(`service films on ${path} load individually and play inline`, async ({ page, isMobile }) => {
    await page.goto(path, { waitUntil: 'networkidle' });
    for (const key of ['ortho', 'data', 'consult', 'software', 'edu']) {
      const film = page.locator(`#${key} [data-film="${key}"] video`);
      await film.evaluate(v => v.scrollIntoView({ behavior: 'instant', block: 'center' }));
      await expect(film).toHaveAttribute('src', `/media/${key}-loop-${isMobile ? 640 : 960}.mp4`);
      for (const prop of ['muted', 'loop', 'playsInline']) await expect(film).toHaveJSProperty(prop, true);
      await expect(film).toHaveJSProperty('controls', false);
    }
  });
}
