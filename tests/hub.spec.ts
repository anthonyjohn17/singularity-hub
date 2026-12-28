import { expect, test as base, type Page } from '@playwright/test';
import forecasts from '../data/forecasts.json';

// Every test runs as a new guest. Serve a deterministic, read-only public feed
// for configured builds. No cookies, remote service requests or writes are needed.
const test = base.extend<{ offlineGuest: void }>({
  offlineGuest: [
    async ({ context, baseURL, page }, use) => {
      const origin = new URL(baseURL!).origin;
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await context.route('**/*', async (route) => {
        const request = route.request();
        const url = new URL(request.url());
        if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method())) {
          errors.push('Unexpected ' + request.method() + ' ' + url.pathname);
          return route.abort();
        }
        if (url.pathname.startsWith('/rest/v1/')) {
          const rows = url.pathname.endsWith('/hub_entries')
            ? forecasts.map((f) => ({
                slug: f.id,
                kind: 'forecast',
                status: 'published',
                version: 1,
                title: f.claim,
                author: f.name,
                topic: f.topics.join(', '),
                summary: f.test,
                body: f.body,
                source_url: f.source,
                metadata: {},
                published_at: f.date + 'T00:00:00Z',
              }))
            : [];
          return route.fulfill({ json: rows, headers: { 'access-control-allow-origin': origin } });
        }
        if (url.origin === origin) return route.continue();
        return route.abort();
      });
      await use();
      expect(errors, 'Browser exceptions and unexpected writes').toEqual([]);
    },
    { auto: true },
  ],
});

async function noHorizontalOverflow(page: Page, section: string) {
  const layout = await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    const root = document.documentElement;
    return { width: root.clientWidth, content: root.scrollWidth };
  });
  expect
    .soft(layout.content, section + ' spills past ' + layout.width + 'px')
    .toBeLessThanOrEqual(layout.width + 1);
}

const sizes = [
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
];
const sections = [
  ['Home', '.home h1'],
  ['People', '.folioPerson'],
  ['Person?person=Sam+Altman', '.edHero'],
  ['Ideas', '.ideaNote'],
  ['Ideas?view=signature', '.ideaGrid'],
  ['Idea?id=five-layers', '.layerArt'],
  ['Listen', 'h2:has-text("Interviews & talks")'],
  ['Library', 'h2:has-text("Library")'],
  ['Releases', '.releaseFilters'],
  ['Forecasts', '#deck19'],
  ['Studio', '.gate51 h1'],
];

for (const [width, height] of sizes) {
  test('Responsive pages fit at ' + width + ' × ' + height, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    for (const [route, selector] of sections) {
      await test.step(route, async () => {
        await page.evaluate((hash) => {
          location.hash = hash;
        }, route);
        await expect(page.locator('main').locator(selector).first()).toBeVisible();
        await noHorizontalOverflow(page, route);
      });
    }
  });
}

for (const width of [390, 1440]) {
  test('Navigation, search, and profile filters at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const search = page.locator('.home input[type=search]');
    await search.fill('Ray Kurzweil');
    await search.press('Enter');
    await expect(page.getByRole('heading', { name: /Results for .*Ray Kurzweil/ })).toBeVisible();
    await page.locator('.searchPeople .folioPerson').filter({ hasText: 'Ray Kurzweil' }).first().click();
    await expect(page.getByRole('heading', { name: 'Ray Kurzweil', exact: true })).toBeVisible();
    await page.locator('#nav').getByRole('link', { name: 'People' }).click();
    const directory = page.getByRole('searchbox', { name: 'Find a person or company' });
    await directory.fill('no-such-person-in-the-catalog');
    await expect(page.locator('.folioPerson')).toHaveCount(0);
    await directory.fill('Sam Altman');
    await expect(page.locator('.folioPerson')).toHaveCount(1);
    await page.locator('.folioPerson').click();
    await page.getByRole('button', { name: 'Full timeline', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    const more = page.locator('#moreNav');
    await more.click();
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    await noHorizontalOverflow(page, 'Expanded navigation');
    await page.keyboard.press('Escape');
    await expect(more).toBeFocused();
    await more.click();
    await page.locator('#morePanel').getByRole('link', { name: 'Forecasts' }).click();
    await expect(page.locator('#deck19')).toBeVisible();
    await expect(more).toHaveAttribute('aria-expanded', 'false');
  });
}

test('Forecast tracker filters, card navigation, and list mode', async ({ page }) => {
  await page.goto('/#Forecasts');
  const deck = page.locator('#deck19');
  const row = deck.locator('[data-card19]');
  await expect(row).toHaveCount(1);
  const first = await row.getAttribute('data-card19');
  await page.getByRole('button', { name: 'Next prediction' }).click();
  await expect(row).not.toHaveAttribute('data-card19', first!);
  await page.keyboard.press('ArrowLeft');
  await expect(row).toHaveAttribute('data-card19', first!);
  await page.getByRole('combobox', { name: 'All people' }).selectOption({ label: 'Sam Altman' });
  await expect(page).toHaveURL(/filter=Sam\+Altman/);
  await expect(deck.locator('.authorLine').first()).toContainText('Sam Altman');
  await page.getByRole('button', { name: 'More filters' }).click();
  await expect(page.getByRole('combobox', { name: 'All outcomes' })).toBeVisible();
  await page.getByRole('link', { name: 'Reset', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'All people' })).toHaveValue('');
  await deck.locator('.toggle19').click();
  await expect(deck).toHaveAttribute('data-all', 'true');
  await expect(row).toHaveCount(forecasts.length);
  await deck.locator('.toggle19').click();
  await expect(row).toHaveCount(1);
});

test('Guest forecast votes can change, survive reload, and be withdrawn', async ({ page }) => {
  await page.goto('/#Forecasts');
  const deck = page.locator('#deck19');
  const agree = deck.locator('[data-choice12="agree"]');
  const disagree = deck.locator('[data-choice12="disagree"]');
  await expect(agree).toBeEnabled();
  await agree.click();
  await expect(agree).toHaveAttribute('aria-pressed', 'true');
  await disagree.click();
  await expect(agree).toHaveAttribute('aria-pressed', 'false');
  await expect(disagree).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(disagree).toHaveAttribute('aria-pressed', 'true');
  await disagree.click();
  await expect(disagree).toHaveAttribute('aria-pressed', 'false');
});

test('An idea can be saved, reopened from Saved, and removed', async ({ page }) => {
  await page.goto('/#Ideas');
  const first = page.locator('.ideaNote').first();
  const save = first.locator('[data-ia="save"]');
  await save.click();
  await expect(save).toHaveAttribute('aria-pressed', 'true');
  const body = await first.locator('p').first().innerText();
  await page.getByRole('link', { name: 'My saved ideas →' }).click();
  await expect(page.locator('.iaShelf')).toContainText(body);
  await page.reload();
  await page.locator('.iaShelf').getByRole('link', { name: 'Open idea →' }).click();
  await expect(save).toHaveAttribute('aria-pressed', 'true');
  await save.click();
  await expect(save).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('link', { name: 'My saved ideas →' }).click();
  await expect(page.locator('.iaLibrary')).toContainText('Save an idea or follow a question');
});

test('Guests land on the studio gate and cannot publish', async ({ page }) => {
  await page.goto('/#Studio');
  const gate = page.locator('main .gate51');
  await expect(gate.getByRole('heading', { name: 'Creator Studio' })).toBeVisible();
  await expect(gate.locator('a[href="#Account?next=Studio"],button.go51')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /publish|new entry|save draft/i })).toHaveCount(0);
  await expect(page.locator('main form')).toHaveCount(0);
  await gate.getByRole('link', { name: /Browse published work/ }).click();
  await expect(page.getByRole('heading', { name: 'Published work' })).toBeVisible();
});
