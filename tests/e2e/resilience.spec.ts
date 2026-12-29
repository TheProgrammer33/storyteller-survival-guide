// A reload in the middle of a night step loses nothing, and every tab works with the network off (spec section 16).
import { expect, test } from '@playwright/test';
import { setUpGame, watchConsole } from './helpers';

const tabs = ['Setup', 'Night', 'Day', 'Notes', 'Characters', 'Scripts', 'Sets', 'Read aloud', 'Quiz', 'Past games'];

test('a reload mid-step keeps the choice, the false-information tick and finished steps', async ({ page }) => {
  await setUpGame(page, { script: 'Trouble Brewing', seats: [['Ann', 'Chef'], ['Ben', 'Empath'], ['Cat', 'Washerwoman'], ['Dan', 'Monk'], ['Eve', 'Undertaker'], ['Fin', 'Saint'], ['Gus', 'Poisoner'], ['Hal', 'Imp']] });
  await page.getByRole('button', { name: 'Start the first night' }).click();
  const steps = page.getByRole('region', { name: "Tonight's steps" });
  for (const title of ['Dusk', 'Minion information', 'Demon information']) {
    await steps.getByRole('article', { name: title }).getByRole('button', { name: 'Done', exact: true }).click();
  }
  const poisoner = steps.getByRole('article', { name: 'Poisoner' });
  await expect(poisoner).toBeVisible();
  await page.getByRole('region', { name: 'Player circle' }).getByRole('button', { name: /: Ben,/ }).click();
  await steps.getByRole('article', { name: 'Poisoner' }).getByRole('button', { name: 'Done', exact: true }).click();
  const washerwoman = steps.getByRole('article', { name: 'Washerwoman' });
  await page.getByRole('region', { name: 'Player circle' }).getByRole('button', { name: /: Ann,/ }).click();
  await washerwoman.getByRole('checkbox', { name: 'I showed false information' }).check();
  await page.waitForTimeout(400);

  await page.reload();
  // The cover opens on reload with a game in progress.
  await page.keyboard.press('Escape');
  const after = page.getByRole('region', { name: "Tonight's steps" }).getByRole('article', { name: 'Washerwoman' });
  await expect(after).toBeVisible();
  await expect(after.getByRole('checkbox', { name: 'I showed false information' })).toBeChecked();
  await expect(page.getByRole('region', { name: 'Player circle' }).getByRole('button', { name: /: Ann,.*selected/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Poisoner, Gus\. Done: Ben/ })).toBeVisible();
});

test('every tab works offline', async ({ page, context }) => {
  const errors = watchConsole(page);
  await page.goto('./#/setup');
  await expect(page.getByRole('navigation', { name: 'Sections' })).toBeVisible();
  // Wait for the service worker to take control, so the reload below comes from its cache.
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('navigation', { name: 'Sections' })).toBeVisible();
  for (const tab of tabs) {
    await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: tab }).click();
    await expect(page.getByRole('main')).not.toContainText('Opening…');
    await expect(page.getByRole('main')).not.toBeEmpty();
  }
  await page.getByRole('link', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await context.setOffline(false);
  expect(errors).toEqual([]);
});
