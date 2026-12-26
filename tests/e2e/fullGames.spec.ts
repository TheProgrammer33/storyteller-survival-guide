// Plays three full games through the screens (spec section 16): setup, nights, days, nominations, executions,
// deaths at dawn, the end of the game, and the replay in Past games. No console errors are allowed.
import { expect, test } from '@playwright/test';
import { endDay, endGame, nominate, playNight, setUpGame, watchConsole, type GamePlan } from './helpers';

async function expectInPastGames(page: import('@playwright/test').Page, script: string, winner: string): Promise<void> {
  await page.getByRole('link', { name: 'Past games' }).click();
  const link = page.getByRole('link', { name: new RegExp(`Game \\d+: ${script}`) });
  await expect(link).toBeVisible();
  await expect(page.getByText(`${winner} won`)).toBeVisible();
  await link.click();
  await expect(page.getByRole('heading', { name: new RegExp(`Game \\d+: ${script}`) })).toBeVisible();
  await expect(page.getByRole('slider', { name: 'Replay position' })).toBeVisible();
}

test('Trouble Brewing with 8 players', async ({ page }) => {
  const errors = watchConsole(page);
  const plan: GamePlan = {
    script: 'Trouble Brewing',
    seats: [['Ann', 'Chef'], ['Ben', 'Empath'], ['Cat', 'Washerwoman'], ['Dan', 'Monk'], ['Eve', 'Undertaker'], ['Fin', 'Saint'], ['Gus', 'Poisoner'], ['Hal', 'Imp']],
  };
  await setUpGame(page, plan);
  await page.getByRole('button', { name: 'Start the first night' }).click();
  await playNight(page, { Poisoner: ['Ben'], Washerwoman: ['Ann', 'Dan'] });

  await nominate(page, 'Ann', 'Gus', ['Ann', 'Ben', 'Cat', 'Dan', 'Eve']);
  await endDay(page, 'Gus');

  const night2 = await playNight(page, { Monk: ['Ann'], Imp: ['Eve'] });
  expect(night2).not.toContain('Poisoner');
  await expect(page.getByText('6 of 8 alive')).toBeVisible();

  await nominate(page, 'Ann', 'Hal', ['Ann', 'Ben', 'Cat', 'Dan']);
  await page.getByRole('region', { name: 'Today' }).getByRole('button', { name: 'End the day' }).click();
  await page.getByRole('region', { name: 'End of day' }).getByRole('button', { name: 'Execute Hal' }).click();
  await endGame(page, 'Good', 'The Imp was executed on day 2.');
  await expectInPastGames(page, 'Trouble Brewing', 'good');
  expect(errors).toEqual([]);
});

test('Bad Moon Rising with 12 players', async ({ page }) => {
  const errors = watchConsole(page);
  const plan: GamePlan = {
    script: 'Bad Moon Rising',
    seats: [
      ['Ann', 'Grandmother'], ['Ben', 'Sailor'], ['Cat', 'Chambermaid'], ['Dan', 'Exorcist'], ['Eve', 'Innkeeper'], ['Fin', 'Gambler'],
      ['Gus', 'Gossip'], ['Hal', 'Tea Lady'], ['Ivy', 'Goon'], ['Jon', 'Lunatic'], ['Kim', 'Godfather'], ['Lou', 'Zombuul'],
    ],
    details: { 'Lunatic: Which Demon does the Lunatic think they are?': 'Zombuul' },
  };
  await setUpGame(page, plan);
  await page.getByRole('button', { name: 'Start the first night' }).click();
  await playNight(page, { Sailor: ['Cat'], Chambermaid: ['Ann', 'Dan'], Godfather: [] });

  await nominate(page, 'Ben', 'Kim', ['Ann', 'Ben', 'Cat', 'Dan', 'Eve', 'Fin', 'Gus']);
  await endDay(page, 'Kim');

  await playNight(page, { Sailor: ['Dan'], Exorcist: ['Ann'], Innkeeper: ['Ann', 'Ben'], Gambler: ['Lou'], Chambermaid: ['Ann', 'Ben'], Zombuul: ['Gus'] });
  await nominate(page, 'Ann', 'Lou', ['Ann', 'Ben', 'Cat', 'Dan', 'Eve', 'Fin']);
  await page.getByRole('region', { name: 'Today' }).getByRole('button', { name: 'End the day' }).click();
  await page.getByRole('region', { name: 'End of day' }).getByRole('button', { name: 'Execute Lou' }).click();
  await endGame(page, 'Good', 'The Zombuul was executed.');
  await expectInPastGames(page, 'Bad Moon Rising', 'good');
  expect(errors).toEqual([]);
});

test('Sects & Violets with 10 players', async ({ page }) => {
  const errors = watchConsole(page);
  const plan: GamePlan = {
    script: 'Sects & Violets',
    seats: [
      ['Ann', 'Clockmaker'], ['Ben', 'Dreamer'], ['Cat', 'Seamstress'], ['Dan', 'Flowergirl'], ['Eve', 'Oracle'], ['Fin', 'Sage'],
      ['Gus', 'Mutant'], ['Hal', 'Witch'], ['Ivy', 'Cerenovus'], ['Jon', 'Vortox'],
    ],
  };
  await setUpGame(page, plan);
  await page.getByRole('button', { name: 'Start the first night' }).click();
  await playNight(page, { Witch: ['Ann'], Cerenovus: ['Ben'], Dreamer: ['Hal'], Seamstress: ['Dan', 'Eve'] });

  await nominate(page, 'Ann', 'Hal', ['Ann', 'Ben', 'Cat', 'Dan', 'Eve', 'Fin']);
  await endDay(page, 'Hal');

  await playNight(page, { Cerenovus: ['Cat'], Vortox: ['Fin'], Dreamer: ['Jon'] });
  await nominate(page, 'Ben', 'Jon', ['Ann', 'Ben', 'Cat', 'Dan']);
  await page.getByRole('region', { name: 'Today' }).getByRole('button', { name: 'End the day' }).click();
  await page.getByRole('region', { name: 'End of day' }).getByRole('button', { name: 'Execute Jon' }).click();
  await endGame(page, 'Good', 'The Vortox was executed.');
  await expectInPastGames(page, 'Sects & Violets', 'good');
  expect(errors).toEqual([]);
});
