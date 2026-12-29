// Setup's games and seats: removing a game, the player name list and copying seats from the previous game (spec section 7).
import { expect, test } from '@playwright/test';
import { openBook, openSection, watchConsole } from './helpers';

test('games can be removed, and the name list skips seated players', async ({ page }) => {
  const errors = watchConsole(page);
  await openBook(page);
  const setup = page.getByRole('region', { name: 'Setup' });
  await setup.getByRole('button', { name: "Start tonight's game night" }).click();
  const gameTabs = setup.getByRole('tablist', { name: 'Games tonight' });
  const addGame = async (number: number) => {
    await setup.getByRole('button', { name: '+ New game' }).click();
    await expect(gameTabs.getByRole('tab', { name: `Game ${number}`, selected: true })).toBeVisible();
  };
  await addGame(1);

  // Game 1 has no copy button; seat three players.
  await openSection(page, /^3\. Players/);
  await expect(setup.getByRole('button', { name: /^Copy seats from game/ })).toHaveCount(0);
  const nameBox = setup.getByRole('combobox', { name: 'New player name' });
  for (const name of ['Zed', 'Amy', 'Bo']) {
    await nameBox.fill(name);
    await nameBox.press('Enter');
  }
  await expect(setup.getByRole('button', { name: /^3\. Players and seats 3 seated/ })).toBeVisible();
  await nameBox.fill('amy');
  await nameBox.press('Enter');
  await expect(setup.getByRole('alert')).toContainText('already in this game');

  // Game 2 offers game 1's seats, and the list shows only players not yet seated, alphabetically.
  await addGame(2);
  await openSection(page, /^3\. Players/);
  await nameBox.fill('');
  await nameBox.click();
  const suggestions = setup.getByRole('listbox', { name: 'New player name suggestions' });
  await expect(suggestions.getByRole('option')).toHaveText([/^Amy/, /^Bo/, /^Zed/]);
  await page.screenshot({ path: 'screenshots/light-setup-name-list.png' });
  await suggestions.getByRole('option', { name: 'Bo', exact: true }).click();
  await expect(suggestions.getByRole('option')).toHaveText([/^Amy/, /^Zed/]);
  await suggestions.getByRole('button', { name: 'Take Zed off the name list' }).click();
  await expect(suggestions.getByRole('option')).toHaveText([/^Amy/]);
  await nameBox.press('Escape');
  await expect(setup.getByRole('button', { name: 'Copy seats from game 1' })).toBeVisible();

  // Game 3 copies from game 2 only; removing it leaves games 1 and 2.
  await addGame(3);
  await openSection(page, /^3\. Players/);
  await expect(setup.getByRole('button', { name: /^Copy seats from game/ })).toHaveText('Copy seats from game 2');
  await setup.getByRole('button', { name: 'Remove game 3' }).click();
  await expect(gameTabs.getByRole('tab')).toHaveText(['Game 1', 'Game 2']);
  await expect(setup.getByRole('button', { name: 'Undo remove' })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('the name list and Save and close in the dark theme', async ({ page }) => {
  await openBook(page, '#/settings');
  await page.getByRole('radio', { name: 'Dark', exact: true }).click();
  await page.goto('./#/setup');
  const setup = page.getByRole('region', { name: 'Setup' });
  await setup.getByRole('button', { name: "Start tonight's game night" }).click();
  await setup.getByRole('button', { name: '+ New game' }).click();
  await expect(setup.getByRole('tab', { name: 'Game 1', selected: true })).toBeVisible();
  await openSection(page, /^3\. Players/);
  const nameBox = setup.getByRole('combobox', { name: 'New player name' });
  for (const name of ['Cat', 'Ann', 'Ben']) {
    await nameBox.fill(name);
    await nameBox.press('Enter');
  }
  await setup.getByRole('button', { name: '+ New game' }).click();
  await expect(setup.getByRole('tab', { name: 'Game 2', selected: true })).toBeVisible();
  await openSection(page, /^3\. Players/);
  await nameBox.click();
  await nameBox.press('ArrowDown');
  await expect(setup.getByRole('option', { name: 'Ann', selected: true })).toBeVisible();
  await page.screenshot({ path: 'screenshots/dark-setup-name-list.png' });

  await page.goto('./#/sets');
  await page.getByRole('region', { name: 'Character sets' }).getByRole('button', { name: 'New set' }).click();
  await expect(page.getByRole('region', { name: 'Set', exact: true }).getByRole('button', { name: 'Save and close' }).first()).toBeVisible();
  await page.screenshot({ path: 'screenshots/dark-set-editor.png' });
});
