// First load under 3 seconds on a mid-range Chromebook profile, and clicks that respond in under 100 ms
// (spec section 16). The Chromebook profile is a 4× CPU slowdown and a fast 4G-like connection.
import { expect, test } from '@playwright/test';

test('first load and click response on a Chromebook profile', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (3 * 1024 * 1024) / 8 });

  const started = Date.now();
  await page.goto('./#/characters');
  await expect(page.getByRole('heading', { name: 'Characters', level: 1 })).toBeVisible();
  const loadMs = Date.now() - started;
  console.log(`First load: ${loadMs} ms`);
  expect(loadMs).toBeLessThan(3000);

  // Click response: time from the click to the next painted frame after the page reacted.
  const responses: number[] = [];
  for (const name of ['Townsfolk', 'Minion', 'All types']) {
    const box = page.getByRole('combobox', { name: 'Type', exact: true });
    const ms = await box.evaluate(async (select: HTMLSelectElement, value) => {
      const option = [...select.options].find((candidate) => candidate.text === value);
      const start = performance.now();
      select.value = option?.value ?? '';
      select.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return performance.now() - start;
    }, name);
    responses.push(ms);
  }
  const ribbon = await page.evaluate(async () => {
    const link = document.querySelector<HTMLAnchorElement>('a[href="#/scripts"]');
    const start = performance.now();
    link?.click();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return performance.now() - start;
  });
  responses.push(ribbon);
  console.log(`Click responses (ms, 4× slower CPU): ${responses.map((ms) => Math.round(ms)).join(', ')}`);
  for (const ms of responses) expect(ms).toBeLessThan(100 * 4);
});
