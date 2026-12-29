// The quiz shows a grimoire for every question, highlights the seats it is about once answered, and keeps easy and
// hard levels apart (spec section 13).
import { expect, test } from '@playwright/test';
import { openBook, watchConsole } from './helpers';

test('a quiz question shows its grimoire and highlights the answer seats', async ({ page }) => {
  const errors = watchConsole(page);
  await openBook(page, '#/quiz');
  await page.getByRole('radio', { name: /^Hard/ }).check();
  await page.getByRole('button', { name: 'Start the quiz' }).click();

  const board = page.getByRole('group', { name: 'The grimoire for this question' });
  await expect(board).toBeVisible();
  await expect(board.getByText(/Question 1 of/)).toBeVisible();
  const seatCount = await board.getByRole('list', { name: 'Seats, clockwise' }).getByRole('listitem').count();
  expect(seatCount).toBeGreaterThanOrEqual(5);
  await expect(page.getByText(/^Hard ·/)).toBeVisible();
  // Every character on the board is listed with its ability text.
  const characters = page.getByRole('region', { name: 'Characters on this board' });
  expect(await characters.getByRole('listitem').count()).toBeGreaterThanOrEqual(3);
  await expect(characters.getByRole('listitem').first()).toContainText(/\w+ .{20,}/);
  // Resting the pointer on a token shows its ability.
  await expect(board.locator('[data-seat="0"]')).toHaveAttribute('title', /^[\w' -]+: .{20,}/);
  // Seat names are filled in: no {0} placeholders left on the page.
  await expect(page.getByText(/\{\d+\}/)).toHaveCount(0);

  await page.locator('ol button[aria-pressed]').first().click();
  await expect(page.getByText(/^(✓ Right|✗ Not quite)\./)).toBeVisible();
  await expect(page.getByText('✓ Right answer')).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'screenshots/light-quiz-board-answered.png' });

  await page.getByRole('button', { name: 'Next question' }).click();
  await expect(board.getByText(/Question 2 of/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('the quiz board in the dark theme', async ({ page }) => {
  await openBook(page, '#/settings');
  await page.getByRole('radio', { name: 'Dark', exact: true }).click();
  await page.goto('./#/quiz');
  await page.getByRole('button', { name: 'Start the quiz' }).click();
  // Choose a wrong answer, so both the red and green colours show.
  await page.locator('ol button[aria-pressed]').nth(1).click();
  await expect(page.getByText('✓ Right answer')).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'screenshots/dark-quiz-board-answered.png' });
});

test('a quiz on four picked characters starts and asks about them', async ({ page }) => {
  const errors = watchConsole(page);
  await openBook(page, '#/quiz');
  await page.getByRole('combobox', { name: 'Questions about' }).selectOption('characters');
  for (const name of ['Monk', 'Imp', 'Dreamer', 'Vortox']) {
    await page.getByRole('searchbox', { name: 'Find a character' }).fill(name);
    await page.getByRole('button', { name, exact: true }).click();
  }
  const start = page.getByRole('button', { name: 'Start the quiz' });
  await expect(start).toBeEnabled();
  await start.click();
  await expect(page.getByRole('group', { name: 'The grimoire for this question' }).getByText(/Question 1 of/)).toBeVisible();
  await expect(page.getByText(/Monk|Imp|Dreamer|Vortox/).first()).toBeVisible();
  expect(errors).toEqual([]);
});
