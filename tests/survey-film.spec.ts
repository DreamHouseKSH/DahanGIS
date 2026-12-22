import { expect, test } from '@playwright/test';
import { isolateExternalServices } from './helpers';

test('survey film loads on demand, suspends guided scrolling and releases playback on close', async ({ page }) => {
  await isolateExternalServices(page);
  await page.clock.install();
  const media = '/media/aerial-survey.mp4';
  const requests: string[] = [];
  page.on('request', request => { if (request.url().endsWith(media)) requests.push(request.url()); });
  await page.goto('/', { waitUntil: 'networkidle' });
  const trigger = page.getByRole('link', { name: /홍보영상 재생/ });
  await expect(trigger).toHaveAttribute('href', media);
  expect(requests).toHaveLength(0);
  const response = page.waitForResponse(r => r.url().endsWith(media));
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: '항공사진측량' });
  await expect(dialog).toBeVisible();
  const video = dialog.locator('video');
  expect((await response).headers()['content-type']).toBe('video/mp4');
  // Some open-source Chromium builds omit H.264 and AAC.
  if (await video.evaluate((v: HTMLVideoElement) => v.canPlayType('video/mp4; codecs="avc1.64001f, mp4a.40.2"'))) {
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0);
  }
  const initial = await page.evaluate(() => scrollY);
  await page.clock.fastForward(35_000);
  await expect(page.locator('[data-auto-controls]')).toHaveAttribute('data-state', 'paused');
  expect(await page.evaluate(() => scrollY)).toBe(initial);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.locator('video')).not.toHaveAttribute('src');
  await expect(trigger).toBeFocused();
  await expect(page.locator('[data-auto-controls]')).toHaveAttribute('data-state', 'waiting');
  await trigger.click();
  await dialog.getByRole('button', { name: '홍보영상 닫기' }).click();
  await expect(dialog).toBeHidden();
});
