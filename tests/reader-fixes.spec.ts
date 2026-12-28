import { expect, test, type Locator } from '@playwright/test';

test.beforeEach(async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await page.route('**/*', (route) => {
    const request = route.request();
    if (new URL(request.url()).origin !== origin || request.method() !== 'GET') return route.abort();
    return route.continue();
  });
});

// The visible pills keep their editorial dimensions. Probe the actual pointer
// targets at both edges, including any transparent extension from a pseudo-element.
async function touchTargets(controls: Locator) {
  const missed = await controls.evaluateAll((elements) =>
    elements.flatMap((el) => {
      const { x, y, width, height } = el.getBoundingClientRect();
      const center = Math.floor(y + height / 2);
      const hit = (row: number) => el.contains(document.elementFromPoint(x + width / 2, row + 0.5));
      let top = center,
        bottom = center;
      while (top > center - 30 && hit(top - 1)) top--;
      while (bottom < center + 30 && hit(bottom + 1)) bottom++;
      const size = bottom - top + 1;
      return size >= 44 ? [] : [el.outerHTML.slice(0, 90) + ' hit area ' + size];
    }),
  );
  expect(missed).toEqual([]);
}

test('More stays opaque and readable at all seven audit sizes with mobile touch targets', async ({
  page,
}) => {
  await page.goto('/#Home');
  await expect(page.locator('.home')).toBeVisible();
  const menu = page.locator('#morePanel');
  const more = page.locator('#moreNav');
  for (const [width, height] of [
    [320, 740],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    if (width <= 768) await touchTargets(page.locator('#nav > a, #moreNav'));
    await more.click();
    await expect(menu).toBeVisible();
    await expect(menu).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(menu).toHaveCSS('opacity', '1');
    await expect
      .poll(() =>
        menu.evaluate((el) => {
          const rect = el.getBoundingClientRect();
          return (
            rect.left >= 0 &&
            rect.right <= document.body.clientWidth &&
            rect.bottom <= innerHeight &&
            el.scrollWidth <= el.clientWidth
          );
        }),
      )
      .toBe(true);
    for (const name of ['Discussions', 'Nominations', 'Notifications']) {
      const link = menu.getByRole('link', { name, exact: true });
      expect(
        await link.evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el.lastChild!);
          return range.getClientRects().length;
        }),
        name + ' at ' + width,
      ).toBe(1);
    }
    await page.keyboard.press('Escape');
    await expect(more).toBeFocused();
  }
  await page.goto('/#Forecasts');
  await expect(page.locator('#deck19')).toBeVisible();
  for (const [width, height] of [
    [320, 740],
    [390, 844],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    await touchTargets(page.locator('.tracker19 .resetControl, .tracker19 .bar50 > div > a'));
  }
});

test('Tab enters the open More panel, Shift+Tab returns, and Escape restores focus', async ({ page }) => {
  await page.goto('/#Home');
  const more = page.locator('#moreNav');
  const links = page.locator('#morePanel a');
  await more.focus();
  await more.press('Enter');
  await expect(more).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Tab');
  await expect(links.first()).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(more).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  await expect(more).toBeFocused();
  await more.press('Space');
  await links.last().focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#nav .bell45')).toBeFocused();
  await expect(more).toHaveAttribute('aria-expanded', 'false');
});

test('Hash edits and same-document history traversal keep the active section in sync', async ({ page }) => {
  await page.goto('/#Home');
  await expect(page.locator('.home')).toBeVisible();
  await page.goto('/#Studio');
  await expect(page.getByRole('heading', { name: 'Creator Studio' })).toBeVisible();
  await page.evaluate(() => {
    location.hash = 'Account';
  });
  await expect(page.locator('.hub-account')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Creator Studio' })).toBeVisible();
  await page.goForward();
  await expect(page.locator('.hub-account')).toBeVisible();
  await page.evaluate(() => history.pushState(history.state, '', '#Home'));
  await expect(page.locator('.home')).toBeVisible();
});

test('A filtered technology event restores on reload, history navigation and reset', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/#Timeline?view=technology');
  await page.locator('.org9 button').filter({ hasText: 'OpenAI' }).click();
  const type = page.getByRole('combobox', { name: 'All events' });
  await type.selectOption({ label: 'Model' });
  await expect(page).toHaveURL(/provider=OpenAI&type=Model/);
  await page.getByRole('button', { name: 'Next event' }).click();
  await expect(page).toHaveURL(/event=1/);
  const slider = page.locator('#seek12');
  await slider.press('ArrowRight');
  await expect(page).toHaveURL(/event=2/);
  await expect(slider).toBeFocused();
  const event = await page.locator('#stage9 h3').innerText();
  await page.getByRole('combobox', { name: 'Oldest first' }).selectOption('desc');
  await expect(page).toHaveURL(/order=desc/);
  await page.reload();
  await expect(page.locator('#stage9 h3')).toHaveText(event);
  await expect(type).toHaveValue('Model');
  await page.goBack();
  await expect(slider).toHaveValue('2');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page).toHaveURL(/#Timeline\?view=technology$/);
  await expect(type).toHaveValue('');
  await expect(slider).toHaveValue('0');
});

test('Forecast filters remain open during combinations and close on reset', async ({ page }) => {
  await page.goto('/#Forecasts');
  await page.getByRole('button', { name: 'More filters' }).click();
  const outcome = page.getByRole('combobox', { name: 'All outcomes' });
  const horizon = page.getByRole('combobox', { name: 'All time horizons' });
  await page.getByRole('combobox', { name: 'All ideas' }).selectOption('Work');
  await expect(page.locator('.turn19 strong')).toContainText('of 4');
  await expect(outcome).toBeVisible();
  await outcome.selectOption('under_review');
  await horizon.selectOption('Within 1 year');
  await expect(page).toHaveURL(/status=under_review&horizon=Within\+1\+year/);
  await page.reload();
  await expect(outcome).toHaveValue('under_review');
  await expect(horizon).toHaveValue('Within 1 year');
  await horizon.selectOption('');
  await outcome.selectOption('');
  await expect(page).toHaveURL(/#Forecasts\?idea=Work$/);
  await expect(horizon).toBeVisible();
  await page.getByRole('link', { name: 'Reset', exact: true }).click();
  await expect(outcome).toBeHidden();
  await expect(page.locator('.turn19 strong')).toContainText('of 36');
});

test('Edition details share and copy the canonical URL with either supported slug form', async ({
  page,
  baseURL,
}) => {
  const entry = {
    slug: '1004',
    title: 'Reader edition',
    summary: 'Share test',
    body: '',
    author: '',
    topic: '',
    source_url: '',
    metadata: {},
    published_at: null,
    kind: 'article',
    status: 'published',
  };
  await page.addInitScript((item) => {
    localStorage.setItem('hub:local-editor', JSON.stringify([item]));
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (url: string) => {
          document.documentElement.dataset.copied = url;
        },
      },
    });
    Object.defineProperty(navigator, 'share', {
      value: async ({ url }: { url: string }) => {
        document.documentElement.dataset.shared = url;
      },
    });
  }, entry);
  await page.route('**/rest/v1/hub_entries?*', (route) => route.fulfill({ json: [entry] }));
  await page.route('**/rest/v1/hub_poll_totals?*', (route) => route.fulfill({ json: [] }));
  const expected = new URL('/#Edition/1004', baseURL).href;
  for (const path of ['/#Edition?slug=1004', '/#Edition/1004']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: entry.title })).toBeVisible();
    const article = page.locator('.hub-article');
    await article.getByRole('button', { name: 'Share', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-shared', expected);
    await article.getByRole('button', { name: 'Copy link' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-copied', expected);
    await expect(article.getByRole('status')).toHaveText('Link copied');
  }
});
