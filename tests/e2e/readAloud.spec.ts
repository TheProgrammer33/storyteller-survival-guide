// Read aloud: a text added by mistake can be deleted, after confirming (spec section 13).
import { expect, test } from '@playwright/test';
import { openBook, watchConsole } from './helpers';

test('a read-aloud text can be added and deleted', async ({ page }) => {
  const errors = watchConsole(page);
  await openBook(page, '#/read');
  const list = page.getByRole('region', { name: 'Texts' });
  const reading = page.getByRole('region', { name: 'Text to read' });
  await expect(reading.getByRole('heading', { name: 'Things you say out loud' })).toBeVisible();
  await list.getByRole('button', { name: 'Add a text' }).click();
  await reading.getByRole('textbox', { name: 'Title' }).fill('Oops');
  await reading.getByRole('button', { name: 'Save' }).click();
  await expect(list.getByRole('button', { name: 'Oops' })).toBeVisible();
  await reading.getByRole('button', { name: 'Delete' }).click();
  await reading.getByRole('button', { name: 'Keep it' }).click();
  await expect(list.getByRole('button', { name: 'Oops' })).toBeVisible();
  await reading.getByRole('button', { name: 'Delete' }).click();
  await reading.getByRole('button', { name: 'Yes, delete this text' }).click();
  await expect(list.getByRole('button', { name: 'Oops' })).toHaveCount(0);
  await expect(reading.getByRole('heading', { name: 'Things you say out loud' })).toBeVisible();
  expect(errors).toEqual([]);
});
