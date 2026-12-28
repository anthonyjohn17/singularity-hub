import { expect, test } from '@playwright/test';
import options from '../data/forecasts-options.json';

test.beforeEach(async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await page.route('**/*', (route) => {
    const request = route.request();
    if (new URL(request.url()).origin !== origin || request.method() !== 'GET') return route.abort();
    return route.continue();
  });
});

for (const width of [390, 1363]) {
  test(
    'Forecast parity at ' + width + 'px keeps the selected card below the list toolbar',
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/#Forecasts');
      const first = page.locator('[data-card19]');
      await expect(first).toHaveCount(1);
      await page.getByRole('button', { name: 'Next prediction' }).click();
      await expect(page.locator('.turn19 strong')).toContainText('Prediction 2 of');
      const id = await first.getAttribute('data-card19');
      const current = page.locator('[data-card19="' + id + '"]');
      await page.locator('.toggle19').click();
      await page.mouse.move(0, 0);
      await expect(page.locator('#deck19')).toHaveAttribute('data-all', 'true');
      await expect
        .poll(() =>
          current.evaluate((node) => {
            const bar = document.querySelector('.nav19')!.getBoundingClientRect();
            return Math.abs(node.getBoundingClientRect().top - bar.bottom);
          }),
        )
        .toBeLessThan(1);
      await page.getByRole('button', { name: 'One at a time' }).click();
      await expect(first).toHaveCount(1);
      await expect(current).toBeVisible();
      await current.locator('.claim20').click();
      await expect(current.locator('.evidence20')).toHaveAttribute('open', '');
      await expect(current.locator('.status11')).toBeInViewport();
    },
  );
}

test('Forecast parity preserves filter context and selection on the detail round trip', async ({ page }) => {
  await page.goto('/#Forecasts?filter=Sam+Altman');
  await page.getByRole('button', { name: 'Next prediction' }).click();
  await expect(page.locator('.turn19 strong')).toContainText('Prediction 2 of');
  const record = page.locator('[data-card19]');
  const id = await record.getAttribute('data-card19');
  await page.getByRole('link', { name: 'Open prediction →' }).click();
  await expect(page.locator('.story .turn19 strong')).toContainText('Prediction 2 of');
  await expect(page.locator('.archiveInvitation a')).toBeVisible();
  await page.getByRole('link', { name: '← Forecast tracker' }).click();
  await expect(record).toHaveAttribute('data-card19', id!);
  await expect(page.getByRole('combobox', { name: 'All people' })).toHaveValue('Sam Altman');
});

test('Forecast parity keeps profile subjects out of idea filters and internal evidence local', async ({
  page,
}) => {
  await page.goto('/#Forecasts?view=list&idea=Work');
  await expect(page.locator('[data-filter28="idea"] option')).toHaveText([
    'All ideas',
    ...options.filters.idea,
  ]);
  const cards = page.locator('[data-card19]');
  await expect(cards).toHaveCount(4);
  expect(await cards.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-card19')))).toEqual([
    '36',
    '18',
    '6',
    '2',
  ]);
  const card = page.locator('[data-card19="6"]');
  await card.locator('.evidence20 summary').click();
  const evidence = card.getByRole('link', { name: 'Simulation', exact: true });
  await expect(evidence).toHaveAttribute('href', '#Entry?i=27');
  await expect(evidence).not.toHaveAttribute('target', '_blank');
});

test('Outcome filters count reviewed and pending snapshots separately', async ({ page }) => {
  await page.goto('/#Forecasts?view=list');
  await page.getByRole('button', { name: 'More filters' }).click();
  const outcomes = page.getByRole('combobox', { name: 'All outcomes' });
  const cards = page.locator('[data-card19]');
  await outcomes.selectOption('under_review');
  await expect(cards).toHaveCount(15);
  await outcomes.selectOption('pending');
  await expect(cards).toHaveCount(21);
  await outcomes.selectOption('');
  await expect(cards).toHaveCount(36);
});
