// Screenshots of every tab in both themes at the three target sizes, a colour contrast check, keyboard reach and
// no console errors (spec section 16). Screenshots go to screenshots/ (ignored by git) to be looked at.
import { expect, test, type Page } from '@playwright/test';
import { endDay, nominate, playNight, setUpGame, watchConsole } from './helpers';

const sizes = [
  { width: 1366, height: 650 },
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
];
const pages = ['setup', 'night', 'day', 'notes', 'characters', 'characters/fortuneteller', 'scripts', 'scripts/tb', 'sets', 'sets/first', 'read', 'quiz', 'past', 'past/players', 'settings'];

/** Text whose contrast against its background is below WCAG AA (4.5:1, or 3:1 for large text). */
async function contrastProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const parse = (value: string): [number, number, number, number] | null => {
      const match = value.match(/rgba?\(([^)]+)\)/);
      if (!match) return null;
      const parts = match[1]!.split(/[ ,/]+/).filter(Boolean).map(Number);
      return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0, parts[3] ?? 1];
    };
    const luminance = ([r, g, b]: number[]) => {
      const channel = (value: number) => { const v = value / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * channel(r!) + 0.7152 * channel(g!) + 0.0722 * channel(b!);
    };
    const background = (element: Element): number[] | null => {
      for (let node: Element | null = element; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.backgroundImage !== 'none' && !style.backgroundImage.startsWith('linear')) return null;
        const colour = parse(style.backgroundColor);
        if (colour && colour[3] > 0.9) return colour;
      }
      return [255, 255, 255, 1];
    };
    const problems: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set<Element>();
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent?.trim();
      const element = walker.currentNode.parentElement;
      if (!text || !element || seen.has(element)) continue;
      seen.add(element);
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      if (!rect.width || !rect.height || style.visibility === 'hidden' || Number(style.opacity) < 0.5) continue;
      if (element.closest('[aria-hidden="true"], [disabled], [inert], .sr-only, option')) continue;
      const fg = parse(style.color);
      const bg = background(element);
      if (!fg || !bg) continue;
      const [lighter, darker] = [luminance(fg), luminance(bg)].sort((a, b) => b - a) as [number, number];
      const ratio = (lighter + 0.05) / (darker + 0.05);
      const size = parseFloat(style.fontSize);
      const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
      if (ratio < (large ? 3 : 4.5)) problems.push(`${ratio.toFixed(2)} "${text.slice(0, 40)}" (${style.color} on rgb(${bg.slice(0, 3).join(',')}))`);
    }
    return problems;
  });
}

/** Form controls and buttons that a screen reader would announce without a name. */
async function unnamedControls(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const problems: string[] = [];
    for (const element of document.querySelectorAll<HTMLElement>('button, select, textarea, input:not([type="hidden"]), [role="button"], a[href]')) {
      if (element.closest('[hidden], [inert]') || !element.getClientRects().length) continue;
      const labelled = element.getAttribute('aria-label') || element.getAttribute('aria-labelledby') || element.getAttribute('title')
        || ('labels' in element && (element as HTMLInputElement).labels?.length)
        || (['BUTTON', 'A'].includes(element.tagName) || element.getAttribute('role') === 'button' ? element.textContent?.trim() || element.querySelector('img[alt]:not([alt=""])') : '');
      if (!labelled) problems.push(`no name: <${element.tagName.toLowerCase()} class="${element.className}">`);
    }
    return problems;
  });
}

async function setTheme(page: Page, theme: 'Light' | 'Dark'): Promise<void> {
  await page.goto('./#/settings');
  const radio = page.getByRole('radio', { name: theme, exact: true });
  await radio.click();
  await expect(radio).toBeChecked();
}

test('every tab in both themes at three sizes', async ({ page }) => {
  test.setTimeout(300_000);
  const errors = watchConsole(page);
  await setUpGame(page, { script: 'Trouble Brewing', seats: [['Ann', 'Chef'], ['Ben', 'Empath'], ['Cat', 'Washerwoman'], ['Dan', 'Monk'], ['Eve', 'Undertaker'], ['Fin', 'Saint'], ['Gus', 'Poisoner'], ['Hal', 'Imp']] });
  await page.getByRole('button', { name: 'Start the first night' }).click();
  await playNight(page, { Poisoner: ['Ben'], Washerwoman: ['Ann', 'Dan'] });
  await nominate(page, 'Ann', 'Gus', ['Ann', 'Ben', 'Cat', 'Dan', 'Eve']);
  await endDay(page, 'Gus');

  const allProblems: string[] = [];
  for (const theme of ['Light', 'Dark'] as const) {
    await setTheme(page, theme);
    for (const size of sizes) {
      await page.setViewportSize(size);
      for (const path of pages) {
        await page.goto(`./#/${path === 'sets/first' ? 'sets' : path}`);
        // The set made by setUpGame has a generated id, so open it from the list.
        if (path === 'sets/first') await page.getByRole('region', { name: 'Character sets' }).getByRole('listitem').first().getByRole('button').click();
        await expect(page.getByRole('main').or(page.getByRole('heading', { name: 'Settings' })).first()).toBeVisible();
        await page.waitForTimeout(250);
        await page.screenshot({ path: `screenshots/${theme.toLowerCase()}-${size.width}x${size.height}-${path.replace(/\//g, '-')}.png` });
        if (size.width === 1366) {
          for (const problem of await contrastProblems(page)) allProblems.push(`${theme} ${path}: ${problem}`);
          for (const problem of await unnamedControls(page)) allProblems.push(`${theme} ${path}: ${problem}`);
        }
        // Nothing may spill past the window.
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth || document.documentElement.scrollHeight > window.innerHeight);
        expect(overflow, `${theme} ${path} at ${size.width}x${size.height} scrolls the window`).toBe(false);
      }
    }
  }
  await setTheme(page, 'Light');
  expect([...new Set(allProblems)]).toEqual([]);
  expect(errors).toEqual([]);
});

test('the ribbons, cover and main buttons work by keyboard', async ({ page }) => {
  await page.goto('./#/setup');
  await expect(page.getByRole('navigation', { name: 'Sections' })).toBeVisible();
  await page.keyboard.press('4');
  await expect(page).toHaveURL(/#\/notes/);
  await page.keyboard.press('7');
  await expect(page).toHaveURL(/#\/sets/);
  await page.keyboard.press('0');
  await expect(page).toHaveURL(/#\/past/);
  await page.keyboard.press('9');
  await expect(page).toHaveURL(/#\/quiz/);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Open the book' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('navigation', { name: 'Sections' })).toBeVisible();
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  // Tab reaches the quiz start button with a visible focus outline.
  for (let presses = 0; presses < 40; presses += 1) {
    await page.keyboard.press('Tab');
    if (await page.getByRole('button', { name: 'Start the quiz' }).evaluate((element) => element === document.activeElement)) break;
  }
  const outline = await page.getByRole('button', { name: 'Start the quiz' }).evaluate((element) => getComputedStyle(element).outlineStyle);
  expect(outline).not.toBe('none');
});
