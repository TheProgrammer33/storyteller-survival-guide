// Setup only, at the smallest and largest player counts (spec section 16).
import { expect, test } from '@playwright/test';
import { openSection, setUpGame, watchConsole } from './helpers';

test('Trouble Brewing setup for 5 players', async ({ page }) => {
  const errors = watchConsole(page);
  await setUpGame(page, { script: 'Trouble Brewing', seats: [['Ann', 'Chef'], ['Ben', 'Empath'], ['Cat', 'Monk'], ['Dan', 'Poisoner'], ['Eve', 'Imp']] });
  const setup = page.getByRole('region', { name: 'Setup' });
  await openSection(page, /^1\. Character set/);
  for (const count of ['Townsfolk 3 of 3', 'Outsiders 0 of 0', 'Minions 1 of 1', 'Demon 1 of 1']) await expect(setup.getByText(count, { exact: true })).toBeVisible();
  await setup.getByRole('button', { name: 'Start the first night' }).click();
  const steps = page.getByRole('region', { name: "Tonight's steps" });
  await expect(steps.getByRole('article', { name: 'Dusk' })).toBeVisible();
  // With fewer than 7 players there is no Minion or Demon information step.
  await expect(steps.getByText('Minion information')).toHaveCount(0);
  await page.screenshot({ path: 'screenshots/setup-5-players.png' });
  expect(errors).toEqual([]);
});

test('Bad Moon Rising setup for 15 players', async ({ page }) => {
  const errors = watchConsole(page);
  const names = ['Ann', 'Ben', 'Cat', 'Dan', 'Eve', 'Fin', 'Gus', 'Hal', 'Ivy', 'Jon', 'Kim', 'Lou', 'Max', 'Nia', 'Oli'];
  const characters = ['Grandmother', 'Sailor', 'Chambermaid', 'Exorcist', 'Innkeeper', 'Gambler', 'Gossip', 'Courtier', 'Professor', 'Goon', 'Tinker', 'Mastermind', "Devil's Advocate", 'Assassin', 'Po'];
  await setUpGame(page, { script: 'Bad Moon Rising', seats: names.map((name, index) => [name, characters[index] ?? '']) });
  const setup = page.getByRole('region', { name: 'Setup' });
  await openSection(page, /^1\. Character set/);
  for (const count of ['Townsfolk 9 of 9', 'Outsiders 2 of 2', 'Minions 3 of 3', 'Demon 1 of 1']) await expect(setup.getByText(count, { exact: true })).toBeVisible();
  // Every seat fits in the circle without overlapping at 1366×650.
  const boxes = await page.getByRole('region', { name: 'Player circle' }).getByRole('listitem').evaluateAll((items) => items.map((item) => item.getBoundingClientRect()).map((rect) => ({ x: rect.x, y: rect.y, w: rect.width, h: rect.height })));
  expect(boxes).toHaveLength(15);
  for (let first = 0; first < boxes.length; first += 1) {
    for (let second = first + 1; second < boxes.length; second += 1) {
      const a = boxes[first]!;
      const b = boxes[second]!;
      // Seats are circles: they overlap when their centres are closer than the sum of their radii.
      const distance = Math.hypot(a.x + a.w / 2 - (b.x + b.w / 2), a.y + a.h / 2 - (b.y + b.h / 2));
      expect(distance + 1 >= (a.w + b.w) / 2, `seats ${first + 1} and ${second + 1} overlap`).toBe(true);
    }
  }
  await page.screenshot({ path: 'screenshots/setup-15-players.png' });
  expect(errors).toEqual([]);
});
