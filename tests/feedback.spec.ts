import { expect, test, type Page } from '@playwright/test';

// These tests never send feedback, mail or credentials outside Playwright.
// To exercise the authenticated scenarios, build with a public Supabase URL
// and publishable key (offline placeholders are sufficient).
const email = 'reader@example.com';
async function mockReader(page: Page, baseURL: string) {
  const user = {
    id: '2c168209-15ca-44ed-a28d-b748e6ac147b',
    email,
    email_confirmed_at: '2026-01-01T00:00:00Z',
    role: 'authenticated',
    app_metadata: {},
    user_metadata: {},
  };
  const origin = new URL(baseURL).origin;
  const writes: { table: string; body: Record<string, unknown> }[] = [];
  let subscription: Record<string, unknown> = { status: 'pending', posts: true, collections: false };
  const fail = { load: false, save: false };
  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === origin && request.method() === 'GET') return route.continue();
    if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password')
      return route.fulfill({
        json: {
          access_token: 'offline-reader',
          refresh_token: 'offline-refresh',
          expires_in: 3600,
          token_type: 'bearer',
          user,
        },
      });
    if (url.pathname === '/auth/v1/user') return route.fulfill({ json: user });
    if (!url.pathname.startsWith('/rest/v1/')) return route.abort();
    const table = url.pathname.split('/').at(-1)!;
    if (request.method() === 'GET') {
      if (table === 'hub_subscriptions') {
        if (fail.load) return route.fulfill({ status: 403, json: { message: 'test refusal' } });
        return route.fulfill({ json: [subscription] });
      }
      return route.fulfill({ json: [] });
    }
    if (request.method() !== 'POST') return route.abort();
    const body = request.postDataJSON();
    writes.push({ table, body });
    if (table === 'hub_feedback') return route.fulfill({ status: 201, body: '' });
    if (table !== 'hub_subscriptions') return route.abort();
    if (fail.save) return route.fulfill({ status: 403, json: { message: 'test refusal' } });
    subscription = { posts: body.posts, collections: body.collections, status: body.status };
    return route.fulfill({ status: 201, json: subscription });
  });
  return { writes, fail };
}

test('short feedback cannot be submitted, even with padding or a long source link', async ({
  page,
  baseURL,
}) => {
  const { writes } = await mockReader(page, baseURL!);
  await page.goto('/#Feedback');
  const field = page.locator('.desk45 textarea');
  await expect(field).toHaveAttribute('minlength', '10');
  for (const text of ['x', '   x          ', '😊😊😊😊😊']) {
    await field.fill(text);
    await page.getByRole('button', { name: 'Send to editors' }).click();
    expect(writes).toHaveLength(0);
  }
  await expect(page.locator('.desk45 [role=status]')).toContainText('at least 10 characters');
  await page.locator('#readerFeedback .reportLink').click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('input[type=url]').fill('https://example.org/evidence');
  await dialog.locator('textarea').fill('        x      ');
  await dialog.getByRole('button', { name: 'Send correction' }).click();
  await expect(dialog.getByRole('status')).toContainText('at least 10 characters');
  expect(writes).toHaveLength(0);
});

test('verified readers manage topics, opt out and resubscribe without feedback writes', async ({
  page,
  baseURL,
}) => {
  const { writes, fail } = await mockReader(page, baseURL!);
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/#Updates');
  const login = page.getByRole('link', { name: 'Log in to manage preferences' });
  const unavailable = page.getByText('Newsletter preferences are unavailable on this preview.');
  await expect(login.or(unavailable)).toBeVisible();
  test.skip(await unavailable.isVisible(), 'Requires a build with a configured client.');
  await expect(login).toHaveAttribute('href', '#Account?next=Updates');
  await expect(page.locator('#mail51 input')).toHaveCount(0);
  await login.click();
  await page.locator('.hub-account input[type=email]').fill(email);
  await page.locator('.hub-account input[type=password]').fill('offline-fixture');
  fail.load = true;
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/#Updates$/);
  await expect(page.locator('.mailbox [role=alert]')).toContainText('couldn’t load');
  fail.load = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  const form = page.locator('#mail51');
  await expect(form.getByLabel('Email address')).toHaveValue(email);
  await expect(form.getByLabel('Email address')).not.toBeEditable();
  await expect(form).toContainText('Review your earlier request');
  const posts = form.getByLabel('New posts and interviews');
  const collections = form.getByLabel('New people and collections');
  const save = form.getByRole('button', { name: 'Save preferences' });
  const status = page.locator('.mailbox [role=status]');
  await expect(posts).toBeChecked();
  await expect(collections).not.toBeChecked();
  await posts.uncheck();
  await save.click();
  await expect(status).toContainText('Select at least one topic');
  expect(writes).toHaveLength(0);
  await collections.check();
  fail.save = true;
  await save.click();
  await expect(status).toContainText('couldn’t save');
  await expect(collections).toBeChecked();
  fail.save = false;
  await save.click();
  await expect(status).toContainText('have been saved');
  expect(writes.at(-1)).toEqual({
    table: 'hub_subscriptions',
    body: { email, posts: false, collections: true, status: 'active' },
  });
  await page.reload();
  await expect(collections).toBeChecked();
  await expect(posts).not.toBeChecked();
  await expect(page.locator('.mailbox a[href="#Unsubscribe"]')).toBeVisible();
  await page.goto('/#Account');
  await expect(page.locator('.hub-account a[href="#Updates"]')).toBeVisible();
  await page.locator('.hub-account a[href="#Unsubscribe"]').click();
  await form.getByRole('button', { name: 'Unsubscribe' }).click();
  await expect(status).toContainText('unsubscribed from all newsletter updates');
  expect(writes.at(-1)).toEqual({
    table: 'hub_subscriptions',
    body: { email, posts: false, collections: false, status: 'unsubscribed' },
  });
  await page.getByRole('link', { name: 'Manage preferences' }).click();
  await expect(form).toContainText('You’re unsubscribed');
  await expect(posts).not.toBeChecked();
  await expect(collections).not.toBeChecked();
  await posts.check();
  await save.click();
  await expect(status).toContainText('have been saved');
  expect(writes.at(-1)).toEqual({
    table: 'hub_subscriptions',
    body: { email, posts: true, collections: false, status: 'active' },
  });
  expect(writes.filter(({ table }) => table !== 'hub_subscriptions')).toEqual([]);
});

test('ten-character feedback is trimmed and accepted on the page and in the correction dialog', async ({
  page,
  baseURL,
}) => {
  const { writes } = await mockReader(page, baseURL!);
  await page.goto('/#Updates');
  const unavailable = page.getByText('Newsletter preferences are unavailable on this preview.');
  await expect(page.locator('#mail51').or(unavailable)).toBeVisible();
  test.skip(await unavailable.isVisible(), 'Requires a build with a configured client.');
  await page.goto('/#Feedback');
  await page.locator('.desk45 textarea').fill('  Ten chars!  ');
  await page.getByRole('button', { name: 'Send to editors' }).click();
  await expect(page.locator('.desk45 [role=status]')).toContainText('submitted for review');
  await page.locator('#readerFeedback .reportLink').click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('textarea').fill('  Ten chars!  ');
  await dialog.getByRole('button', { name: 'Send correction' }).click();
  await expect(dialog.getByRole('status')).toContainText('submitted for review');
  expect(writes.map(({ table, body }) => [table, body.kind, body.message])).toEqual([
    ['hub_feedback', 'suggestion', 'Ten chars!'],
    ['hub_feedback', 'correction', 'Ten chars!'],
  ]);
});
