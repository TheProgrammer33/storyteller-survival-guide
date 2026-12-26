// The Choose characters dialog keeps every chosen card's checkmark and name inside the card (spec section 9).
import { expect, test } from '@playwright/test';
import roles from '../../src/content/official/roles.json' with { type: 'json' };
import { openBook, openSection } from './helpers';

test('chosen cards keep their checkmark and name inside the card', async ({ page }) => {
  await openBook(page);
  const setup = page.getByRole('region', { name: 'Setup' });
  const startNight = setup.getByRole('button', { name: "Start tonight's game night" });
  const newGame = setup.getByRole('button', { name: '+ New game' });
  await expect(startNight.or(newGame)).toBeVisible();
  if (await startNight.isVisible()) await startNight.click();
  await newGame.click();
  await openSection(page, /^1\. Script/);
  await setup.getByRole('combobox', { name: 'Script' }).selectOption({ label: 'Sects & Violets' });
  await openSection(page, /^2\. Choose characters/);
  await setup.getByRole('button', { name: 'Choose characters', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Choose characters' });
  const names = ['Clockmaker', 'Mathematician', 'Town Crier', 'Seamstress', 'Philosopher', 'Snake Charmer', 'Vigormortis'];
  for (const name of names) await dialog.getByRole('button', { name, exact: true }).click();

  for (const theme of ['light', 'dark'] as const) {
    await page.evaluate((value) => { document.documentElement.dataset.theme = value; }, theme);
    for (const name of names) {
      const card = dialog.getByRole('button', { name, exact: true, pressed: true });
      const spill = await card.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const span = element.querySelector('span:last-child') as HTMLElement;
        const label = { right: span.getBoundingClientRect().left + span.scrollWidth };
        const mark = getComputedStyle(element, '::after');
        return { nameSpills: label.right > box.right + 0.5, hasMark: mark.content.includes('✓'), markColour: mark.color, badgeColour: mark.backgroundColor, cardColour: getComputedStyle(element).backgroundColor };
      });
      expect(spill.nameSpills, `${name} name spills out in ${theme}`).toBe(false);
      expect(spill.hasMark, `${name} has no checkmark in ${theme}`).toBe(true);
      expect(spill.markColour, `${name} checkmark is invisible in ${theme}`).not.toBe(spill.badgeColour);
      expect(spill.badgeColour, `${name} badge is invisible in ${theme}`).not.toBe(spill.cardColour);
    }
    await dialog.getByRole('button', { name: 'Clockmaker', exact: true }).scrollIntoViewIfNeeded();
    await dialog.screenshot({ path: `screenshots/${theme}-character-picker.png` });
  }

  // Every official name's longest word fits the room a card leaves for the name, so no word is ever cut.
  const tooWide = await dialog.getByRole('button', { name: 'Dreamer', exact: true }).evaluate((card, words) => {
    const span = card.querySelector('span:last-child') as HTMLElement;
    const style = getComputedStyle(card);
    const icon = card.querySelector('img')!.getBoundingClientRect().width;
    // A chosen card has the thicker border, so measure the room it leaves.
    const room = card.getBoundingClientRect().width - 2 * 3 - 2 * 6 - icon - parseFloat(style.columnGap || '0');
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
    span.appendChild(probe);
    const wide = words.filter((word) => { probe.textContent = word; return probe.getBoundingClientRect().width > room; });
    probe.remove();
    return wide;
  }, [...new Set(roles.flatMap((role) => role.name.split(' ')))]);
  expect(tooWide).toEqual([]);
});

