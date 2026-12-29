// The Dreamer's two shown characters, the false-information tick, and the Savant's two statements (spec sections 8
// and 9).
import { expect, test } from '@playwright/test';
import { playNight, setUpGame, watchConsole } from './helpers';

test('the Dreamer records both characters shown, and the Savant records two statements', async ({ page }) => {
  const errors = watchConsole(page);
  await setUpGame(page, {
    script: 'Sects & Violets',
    seats: [['Ann', 'Clockmaker'], ['Ben', 'Dreamer'], ['Cat', 'Savant'], ['Dan', 'Flowergirl'], ['Eve', 'Oracle'], ['Fin', 'Sage'], ['Hal', 'Witch'], ['Jon', 'Fang Gu']],
  });
  await page.getByRole('button', { name: 'Start the first night' }).click();
  const steps = page.getByRole('region', { name: "Tonight's steps" });
  const firstTitle = async () => (await steps.getByRole('article').first().getByRole('heading', { level: 2 }).first().textContent())?.trim();
  for (let guard = 0; guard < 20 && (await firstTitle()) !== 'Dreamer'; guard += 1) {
    const title = await firstTitle();
    const character = steps.getByRole('article').first().getByRole('combobox', { name: 'Character' });
    if (await character.count()) await character.first().selectOption({ index: 1 });
    await steps.getByRole('article').first().getByRole('button', { name: 'Done', exact: true }).click();
    await expect.poll(firstTitle).not.toBe(title);
  }
  const dreamer = steps.getByRole('article', { name: 'Dreamer' });
  await page.getByRole('region', { name: 'Player circle' }).getByRole('button', { name: /: Hal,/ }).click();
  await dreamer.getByRole('combobox', { name: 'Good character you show' }).selectOption({ label: 'Oracle (in play)' });
  await dreamer.getByRole('combobox', { name: 'Evil character you show' }).selectOption({ label: 'Witch (in play)' });
  const tick = dreamer.getByRole('checkbox', { name: 'I showed false information' });
  await expect(tick).not.toBeChecked();
  await dreamer.getByRole('combobox', { name: 'Evil character you show' }).selectOption({ label: 'Cerenovus' });
  await expect(tick).toBeChecked();
  await dreamer.screenshot({ path: 'screenshots/info-dreamer.png' });
  await dreamer.getByRole('button', { name: 'Show to player' }).click();
  const card = page.getByRole('dialog', { name: 'Show to player' });
  await expect(card.getByRole('heading', { name: 'This player is one of these' })).toBeVisible();
  await expect(card.getByText('Cerenovus', { exact: true })).toBeVisible();
  await card.getByRole('button', { name: 'Close' }).click();
  await playNight(page);

  const abilities = page.getByRole('region', { name: 'Day abilities' });
  await abilities.getByRole('button', { name: 'Savant statements' }).click();
  await abilities.getByRole('textbox', { name: 'Statement 1' }).fill('The Demon is a neighbour of the Sage');
  await abilities.getByRole('textbox', { name: 'Statement 2' }).fill('There are 2 Outsiders');
  await abilities.getByRole('checkbox', { name: 'True' }).first().check();
  await expect(abilities.getByText('One true and one false.')).toBeVisible();
  await abilities.getByRole('checkbox', { name: 'True' }).nth(1).check();
  await expect(abilities.getByText('Both marked true.')).toBeVisible();
  await abilities.screenshot({ path: 'screenshots/info-savant.png' });
  await abilities.getByRole('button', { name: 'Record' }).click();
  await expect(abilities.getByText('“The Demon is a neighbour of the Sage” (true); “There are 2 Outsiders” (true)')).toBeVisible();
  expect(errors).toEqual([]);
});
