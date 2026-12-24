import { expect, test, type Locator } from '@playwright/test';
import { isolateExternalServices } from './helpers';

// Runs only in the Chrome projects: Playwright's bundled Chromium has no H.264 decoder,
// so there a broken film cannot be told apart from an unsupported one.
test.beforeEach(async ({ page }) => { await isolateExternalServices(page); });

async function expectPlaying(film: Locator) {
  await expect(film).toHaveJSProperty('paused', false);
  await expect.poll(() => film.evaluate((v: HTMLVideoElement) => v.error?.message ?? v.currentTime),
    { message: 'the film should decode and advance' }).toBeGreaterThan(0.2);
  expect(await film.evaluate((v: HTMLVideoElement) => v.videoWidth)).toBeGreaterThan(0);
}

test('this browser can decode the H.264 films', async ({ page }) => {
  expect(await page.evaluate(() => document.createElement('video').canPlayType('video/mp4; codecs="avc1.64001f"'))).not.toBe('');
});

test('the hero plays and respects a manual pause', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const video = page.locator('#start video');
  const pause = page.getByRole('button', { name: '배경 영상 일시정지' });
  await expectPlaying(video);
  await pause.click();
  await expect(video).toHaveJSProperty('paused', true);
  await page.locator('#services').scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.getByRole('button', { name: '배경 영상 재생' }).click();
  await expect(pause).toBeVisible();
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await expect(video).toHaveJSProperty('paused', true);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(pause).toBeVisible();
});

for (const [path, count] of [['/', 11], ['/services/', 5]] as const) {
  test(`every film on ${path} plays when it enters view`, async ({ page }) => {
    await page.goto(path, { waitUntil: 'networkidle' });
    const films = page.locator('video');
    await expect(films).toHaveCount(count);
    for (let i = 0; i < count; i += 1) {
      await films.nth(i).evaluate(v => v.scrollIntoView({ behavior: 'instant', block: 'center' }));
      await expectPlaying(films.nth(i));
    }
  });
}
