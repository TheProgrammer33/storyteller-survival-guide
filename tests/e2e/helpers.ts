// Shared steps for the screen tests: set up a game through the Setup tab the way the owner would.
import { expect, type Page } from '@playwright/test';

export interface GamePlan {
  script: 'Trouble Brewing' | 'Bad Moon Rising' | 'Sects & Violets';
  /** Seat order, clockwise: [player name, character name]. */
  seats: [string, string][];
  /** Answers in the set's "Before dealing" questions: question label to option label. */
  details?: Record<string, string>;
}

/** Fails the test on any console error or page error. */
export function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

export async function openBook(page: Page, hash = '#/setup'): Promise<void> {
  await page.goto(`./${hash}`);
  await expect(page.getByRole('navigation', { name: 'Sections' })).toBeVisible();
}

/** Makes a character set in the Sets tab: script, player count, characters and the details before dealing. */
export async function createSet(page: Page, plan: GamePlan, title: string): Promise<void> {
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Sets' }).click();
  const list = page.getByRole('region', { name: 'Character sets' });
  await list.getByRole('button', { name: 'New set' }).click();
  const editor = page.getByRole('region', { name: 'Set', exact: true });
  await editor.getByRole('textbox', { name: 'Set name' }).fill(title);
  await editor.getByRole('combobox', { name: 'Script' }).selectOption({ label: plan.script });
  await editor.getByRole('spinbutton', { name: 'Players (not counting Travellers)' }).fill(String(plan.seats.length));
  await editor.getByRole('button', { name: 'Choose characters', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Choose characters' });
  for (const [, character] of plan.seats) await dialog.getByRole('button', { name: character, exact: true }).click();
  await dialog.getByRole('button', { name: 'Close' }).click();
  for (const [question, answer] of Object.entries(plan.details ?? {})) await editor.getByRole('combobox', { name: question, exact: true }).selectOption({ label: answer });
  await expect(list.getByRole('button', { name: new RegExp(`^${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) })).toBeVisible();
  await editor.getByRole('button', { name: 'Save and close' }).first().click();
  await expect(editor.getByRole('heading', { name: 'Choose a set' })).toBeVisible();
}

export async function setUpGame(page: Page, plan: GamePlan): Promise<void> {
  await openBook(page);
  const title = `${plan.script} for ${plan.seats.length}`;
  await createSet(page, plan, title);
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Setup' }).click();
  const setup = page.getByRole('region', { name: 'Setup' });
  const startNight = setup.getByRole('button', { name: "Start tonight's game night" });
  const newGame = setup.getByRole('button', { name: '+ New game' });
  await expect(startNight.or(newGame)).toBeVisible();
  if (await startNight.isVisible()) await startNight.click();
  await newGame.click();
  await openSection(page, /^1\. Character set/);
  const setBox = setup.getByRole('combobox', { name: 'Character set' });
  const setId = await setBox.locator('option', { hasText: title }).first().getAttribute('value');
  await setBox.selectOption(setId ?? '');
  await expect(setup.getByRole('button', { name: /^1\. Character set .* players/ })).toBeVisible();

  await openSection(page, /^3\. Players/);
  for (const [name] of plan.seats) {
    await setup.getByRole('combobox', { name: 'New player name' }).fill(name);
    await setup.getByRole('button', { name: 'Add player' }).click();
  }
  await expect(setup.getByRole('button', { name: new RegExp(`^3\\. Players and seats ${plan.seats.length} seated`) })).toBeVisible();

  await openSection(page, /^4\. Who drew/);
  const seatsGroup = setup.getByRole('group', { name: 'Seats' });
  await seatsGroup.getByRole('button').first().click();
  for (const [name, character] of plan.seats) {
    await expect(setup.getByRole('heading', { name: `${name} drew…` })).toBeVisible();
    // A Drunk or Lunatic draws another character's token, shown as "Zombuul (is the Lunatic)".
    await setup.getByRole('button', { name: new RegExp(`^${character}$|\\(is the ${character}\\)$`) }).first().click();
  }
  await expect(setup.getByRole('button', { name: /^4\. Who drew what All recorded/ })).toBeVisible();
}

/** Opens a setup section if it is closed. */
export async function openSection(page: Page, name: RegExp): Promise<void> {
  const header = page.getByRole('region', { name: 'Setup' }).getByRole('button', { name });
  await expect(header).toBeVisible();
  if ((await header.getAttribute('aria-expanded')) !== 'true') await header.click();
  await expect(header).toHaveAttribute('aria-expanded', 'true');
}

/** What to pick at a night step, by step title: player names to select in the circle. */
export type NightPicks = Record<string, string[]>;

/**
 * Works through the night's steps in order, the way the owner would: select players where the card asks,
 * pick the first character offered where a character is needed, then Done. Stops at Dawn and starts the day.
 */
export async function playNight(page: Page, picks: NightPicks = {}, log = false): Promise<string[]> {
  const steps = page.getByRole('region', { name: "Tonight's steps" });
  const circle = page.getByRole('region', { name: 'Player circle' });
  const titles: string[] = [];
  await steps.getByRole('article').first().waitFor();
  for (let guard = 0; guard < 60; guard += 1) {
    const card = steps.getByRole('article').first();
    const title = (await card.getByRole('heading', { level: 2 }).first().textContent())?.trim() ?? '';
    titles.push(title);
    const snapshot = await card.ariaSnapshot();
    if (log) console.log(`----- ${title}\n${snapshot.split('\n').filter((line) => !line.includes('option') && !line.includes('img "') && !/^\s+- listitem:$/.test(line)).join('\n')}`);
    if (title === 'Dawn') {
      await confirmDawnDeaths(page);
      await card.getByRole('button', { name: 'Start the day' }).click();
      await expect(page.getByRole('region', { name: 'Today' })).toBeVisible();
      return titles;
    }
    const wanted = picks[title] ?? [];
    for (const name of wanted) await circle.getByRole('button', { name: new RegExp(`: ${name},`) }).click();
    const character = card.getByRole('combobox', { name: 'Character' });
    if (await character.count()) await character.first().selectOption({ index: 1 });
    await card.getByRole('button', { name: 'Done', exact: true }).click();
    await expect.poll(async () => (await steps.getByRole('article').first().getByRole('heading', { level: 2 }).first().textContent())?.trim()).not.toBe(title);
  }
  throw new Error(`The night did not reach Dawn. Steps seen: ${titles.join(', ')}`);
}

/** Records one nomination with the given voters. */
export async function nominate(page: Page, nominator: string, nominee: string, voters: string[]): Promise<void> {
  const circle = page.getByRole('region', { name: 'Player circle' });
  const nominations = page.getByRole('region', { name: 'Nominations' });
  await nominations.getByRole('button', { name: 'New nomination' }).click();
  await circle.getByRole('button', { name: new RegExp(`: ${nominator},`) }).click();
  await circle.getByRole('button', { name: new RegExp(`: ${nominee},`) }).click();
  for (const voter of voters) await circle.getByRole('button', { name: new RegExp(`: ${voter},`) }).click();
  await expect(nominations.getByText(`${voters.length}`, { exact: true }).first()).toBeVisible();
  await nominations.getByRole('button', { name: 'Record the vote' }).click();
  await expect(nominations.getByRole('button', { name: 'New nomination' })).toBeVisible();
}

/** Ends the day: executes the named player (or nobody), then starts the night. */
export async function endDay(page: Page, execute: string | null): Promise<void> {
  await page.getByRole('region', { name: 'Today' }).getByRole('button', { name: 'End the day' }).click();
  const end = page.getByRole('region', { name: 'End of day' });
  await end.getByRole('button', { name: execute ? `Execute ${execute}` : 'No execution' }).click();
  await end.getByRole('button', { name: 'Start the night' }).click();
  await expect(page.getByRole('region', { name: "Tonight's steps" })).toBeVisible();
}

/** Confirms every proposed death on the Dawn card, then starts the day. Used through playNight's onDawn. */
export async function confirmDawnDeaths(page: Page): Promise<string[]> {
  const dawn = page.getByRole('region', { name: "Tonight's steps" }).getByRole('article', { name: 'Dawn' });
  const marks = dawn.getByRole('button', { name: /^Mark .+ dead$/ });
  const names: string[] = [];
  while (await marks.count()) {
    const label = ((await marks.first().textContent()) ?? '').trim();
    names.push(label.replace(/^Mark | dead$/g, ''));
    await dawn.getByRole('button', { name: label, exact: true }).click();
    await expect(dawn.getByRole('button', { name: label, exact: true })).toBeHidden();
  }
  return names;
}

/** Records the result in the End of the game dialog. */
export async function endGame(page: Page, winner: 'Good' | 'Evil', howEnded: string): Promise<void> {
  await page.getByRole('button', { name: 'End the game' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'End of the game' });
  await dialog.getByRole('radio', { name: winner }).check();
  await dialog.getByRole('textbox', { name: 'How it ended' }).fill(howEnded);
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
}
