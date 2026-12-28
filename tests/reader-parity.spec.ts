import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await page.route('**/*', (route) => {
    const request = route.request();
    if (new URL(request.url()).origin !== origin || request.method() !== 'GET') return route.abort();
    return route.continue();
  });
});

test('Daily archive opens an inclusive range and restores it from its URL', async ({ page }) => {
  await page.goto('/#Today');
  await page.locator('#dayPreview').click();
  await page.getByRole('button', { name: 'Last 7 days' }).click();
  await expect(page).toHaveURL(/#Today\?from=2026-12-21&to=2026-12-27/);
  await expect(page.locator('main')).toContainText('89 records on 7 dates');
  await page.reload();
  await expect(page.locator('.day44 .item44')).toHaveCount(89);
  await expect(page.locator('.day44 .dayAction')).toHaveCount(89);
  await expect(page.locator('.day44 .dayAction').first()).toHaveText('Watch this ↗');
});

test('Forecast corrections open in context and can be dismissed without submitting', async ({ page }) => {
  await page.goto('/#Forecasts');
  await expect(page.locator('.tracker19')).toBeVisible();
  await page.locator('#readerFeedback .reportLink').click();
  await expect(page.locator('#feedbackDialog textarea')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#feedbackDialog')).toBeHidden();
  await expect(page).toHaveURL(/#Forecasts$/);
});

test('Source links, search terms and the Moves archive survive direct navigation', async ({ page }) => {
  await page.goto('/#Entry?i=27');
  await expect(page.locator('main')).toContainText('Gemini 3: Introducing the latest Gemini AI model');
  await page.goto('/#Explore?q=compute');
  await expect(page.locator('#q')).toHaveValue('compute');
  await page.goto('/#People?section=Moves');
  await expect(page.locator('main')).toContainText('Joe Benton');
});

test('Provider filtering works on a narrow technology timeline', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/#Timeline?view=technology');
  await expect(page.locator('#stage9 .by11 b')).toHaveText('Google Brain & Research');
  await page.locator('.org9 button').filter({ hasText: 'OpenAI' }).click();
  await expect(page.locator('#stage9 .by11 b')).toContainText('OpenAI');
  await page.getByRole('button', { name: 'Next event' }).click();
  await expect(page.locator('#count9')).toContainText('2 /');
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBeLessThanOrEqual(0);
});

test('Bookshelf includes the complete reading list and linked author works', async ({ page }) => {
  await page.goto('/#Library?view=books');
  await expect(page.locator('main .volume')).toHaveCount(12);
  await expect(page.locator('main .hub44 a.item44')).toHaveCount(9);
  await expect(page.getByRole('heading', { name: 'Probabilistic Logic Networks' })).toBeVisible();
  await expect(page.locator('#out')).toHaveCSS('padding-top', '0px');
});
