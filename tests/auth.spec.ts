import { expect, test as base, type Page } from '@playwright/test';

// The real browser SDK talks only to these fixtures. No test may contact the auth provider.
const reader = {
  id: '10000000-0000-4000-8000-000000000004',
  email: 'reader@example.invalid',
  role: 'authenticated',
  app_metadata: {},
  user_metadata: {},
};
const session = {
  access_token: 'test-access',
  refresh_token: 'test-refresh',
  token_type: 'bearer',
  expires_in: 3600,
  user: reader,
};
const callback = (type: string) =>
  '/?auth=account#' +
  new URLSearchParams({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    token_type: 'bearer',
    expires_in: '3600',
    type,
  });
type Mock = {
  calls: string[];
  failure?: 'rate' | 'abort' | 'invalid' | 'server';
  delayData?: Promise<void>;
};
const test = base.extend<{ mock: Mock }>({
  mock: [
    async ({ context, page, baseURL }, use) => {
      const origin = new URL(baseURL!).origin;
      const mock: Mock = { calls: [] };
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await context.route('**/*', async (route) => {
        const request = route.request();
        const url = new URL(request.url());
        const method = request.method();
        const headers = {
          'access-control-allow-origin': origin,
          'x-supabase-api-version': '2024-01-01',
          'access-control-expose-headers': 'x-supabase-api-version,retry-after',
        };
        if (url.pathname.startsWith('/rest/v1/') && method === 'GET') {
          if (mock.delayData) await mock.delayData;
          return route.fulfill({ json: [], headers });
        }
        if (url.pathname.startsWith('/auth/v1/')) {
          const endpoint = url.pathname.split('/').pop()!;
          mock.calls.push(method + ' ' + endpoint);
          if (['signup', 'otp', 'recover'].includes(endpoint)) {
            expect(url.searchParams.get('redirect_to')).toBe(origin + '/?auth=account');
            if (endpoint === 'otp') expect(request.postDataJSON().create_user).toBe(false);
          }
          if (mock.failure === 'abort') return route.abort('connectionreset');
          if (mock.failure === 'rate')
            return route.fulfill({
              status: 429,
              json: { code: 'over_email_send_rate_limit', message: 'email rate limit exceeded' },
              headers: { ...headers, 'retry-after': '2' },
            });
          if (mock.failure === 'invalid')
            return route.fulfill({
              status: 400,
              json: { code: 'invalid_credentials', message: 'raw login error' },
              headers,
            });
          if (mock.failure === 'server')
            return route.fulfill({
              status: 500,
              json: { message: 'raw internal error' },
              headers,
            });
          if (endpoint === 'user' && method === 'PUT')
            expect(request.postDataJSON().password).toBe('sample-replacement');
          if (endpoint === 'logout') return route.fulfill({ status: 204, headers });
          return route.fulfill({
            json: endpoint === 'token' ? session : endpoint === 'user' || endpoint === 'signup' ? reader : {},
            headers,
          });
        }
        if (url.origin === origin && ['GET', 'HEAD'].includes(method)) return route.continue();
        if (method !== 'GET') errors.push('Unexpected ' + method + ' ' + url.pathname);
        return route.abort();
      });
      await use(mock);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

async function open(page: Page, path: string) {
  await page.goto(path);
  const panel = page.locator('.hub-account');
  await expect(panel.getByRole('heading')).toBeVisible();
  test.skip(
    await panel.getByText('Account access is unavailable', { exact: false }).isVisible(),
    'Build without Supabase browser configuration',
  );
  return panel;
}

for (const [method, endpoint, title, notice] of [
  ['link', 'otp', 'Log in via email', /sign-in link/],
  ['forgot', 'recover', 'Reset your password', /reset link will arrive/],
  ['new', 'signup', 'Create an account', /confirmation link/],
] as const) {
  test(
    'Cold ' + method + ' route works while data is stalled and uses the account callback',
    async ({ page, mock }) => {
      let release!: () => void;
      mock.delayData = new Promise<void>((resolve) => {
        release = resolve;
      });
      try {
        const panel = await open(page, '/#Account?method=' + method);
        await expect(panel.getByRole('heading')).toHaveText(title);
        await panel.getByLabel('Email address').fill(reader.email);
        if (method === 'new') {
          await panel.getByLabel('Password').fill('short');
          await panel.locator('[type=submit]').click();
          expect(mock.calls).toEqual([]);
          await panel.getByLabel('Password').fill('sample-password');
        }
        await panel.locator('[type=submit]').click();
        await expect(panel.getByRole('status')).toHaveText(notice);
        expect(mock.calls).toEqual(['POST ' + endpoint]);
      } finally {
        release();
      }
    },
  );
}

test('Rate limits pause email requests, respect Retry-After and allow password login', async ({
  page,
  mock,
}) => {
  mock.failure = 'rate';
  const panel = await open(page, '/#Account?method=forgot');
  await panel.getByLabel('Email address').fill(reader.email);
  const submit = panel.locator('[type=submit]');
  await submit.click();
  await expect(panel.getByRole('alert')).toContainText('Too many email requests');
  await expect(panel).not.toContainText(/rate limit exceeded|429/i);
  await expect(submit).toBeDisabled();
  await panel.getByRole('link', { name: 'Log in' }).click();
  await expect(panel.getByRole('button', { name: 'Log in' })).toBeEnabled();
  await panel.getByRole('link', { name: 'Use an email link' }).click();
  await expect(submit).toBeDisabled();
  await expect(submit).toBeEnabled({ timeout: 4500 });
  expect(mock.calls).toEqual(['POST recover']);
});

for (const type of ['signup', 'magiclink', 'recovery']) {
  test(
    type + ' callback validates the reader, scrubs the URL, survives reload and signs out',
    async ({ page, mock }) => {
      const panel = await open(page, callback(type));
      const heading = panel.getByRole('heading');
      const expected = type === 'recovery' ? 'Choose a new password' : 'Your account';
      await expect(heading).toHaveText(expected);
      expect(page.url()).not.toMatch(/test-access|test-refresh|token_type/);
      await page.reload();
      await expect(heading).toHaveText(expected);
      if (type === 'recovery') {
        await panel.getByLabel('New password').fill('sample-replacement');
        await panel.getByRole('button', { name: 'Update password' }).click();
        await expect(heading).toHaveText('Your account');
        await expect(panel.getByRole('status')).toHaveText('Password updated.');
        await page.reload();
        await expect(heading).toHaveText('Your account');
      }
      await expect(panel).toContainText(reader.email);
      await expect(panel.getByRole('link', { name: 'Manage email preferences' })).toHaveAttribute(
        'href',
        '#Updates',
      );
      await expect(panel.getByRole('link', { name: 'Unsubscribe' })).toHaveAttribute('href', '#Unsubscribe');
      await expect(panel.getByText('Editorial studio')).toHaveCount(0);
      await panel.getByRole('button', { name: 'Sign out' }).click();
      await expect(heading).toHaveText(/Log in to/);
      await page.reload();
      await expect(heading).toHaveText(/Log in to/);
      expect(mock.calls).toEqual(
        type === 'recovery' ? ['GET user', 'PUT user', 'POST logout'] : ['GET user', 'POST logout'],
      );
    },
  );
}

test('An expired callback never displays URL content or opens recovery', async ({ page, mock }) => {
  const panel = await open(
    page,
    '/?auth=account#error=access_denied&error_code=otp_expired&error_description=raw-text&type=recovery',
  );
  await expect(panel.getByRole('alert')).toContainText('expired');
  await expect(panel).not.toContainText('raw-text');
  expect(page.url()).not.toContain('raw-text');
  await panel.getByRole('link', { name: 'Forgot password?' }).click();
  await expect(panel.getByRole('heading')).toHaveText('Reset your password');
  await expect(panel.getByRole('alert')).toHaveCount(0);
  expect(mock.calls).toEqual([]);
});

test('Password sign-in recovers from offline, interrupted, invalid and server errors', async ({
  page,
  context,
  mock,
}) => {
  const panel = await open(page, '/Account?method=password&next=https%3A%2F%2Fexample.invalid');
  await panel.getByLabel('Email address').fill(reader.email);
  await panel.getByLabel('Password').fill('sample-password');
  const submit = panel.locator('[type=submit]');
  await context.setOffline(true);
  await submit.click();
  await expect(panel.getByRole('alert')).toContainText('offline');
  expect(mock.calls).toEqual([]);
  await context.setOffline(false);
  for (const [failure, copy] of [
    ['abort', 'connection'],
    ['invalid', 'incorrect'],
    ['server', 'try again later'],
  ] as const) {
    mock.failure = failure;
    await submit.click();
    await expect(panel.getByRole('alert')).toContainText(copy);
    await expect(submit).toBeEnabled();
  }
  mock.failure = undefined;
  await submit.click();
  await expect(panel.getByRole('heading')).toHaveText('Your account');
  await expect(page).toHaveURL(/#Account$/);
  await page.reload();
  await expect(panel).toContainText(reader.email);
});

test('A rejected recovery callback cannot act on an existing user', async ({ page, mock }) => {
  const panel = await open(page, callback('magiclink'));
  await expect(panel.getByRole('heading')).toHaveText('Your account');
  mock.failure = 'invalid';
  await page.goto('/?auth=account&attempt=2' + callback('recovery').slice(callback('recovery').indexOf('#')));
  await expect(panel.getByRole('alert')).toContainText('expired');
  await expect(panel.getByRole('heading')).toHaveText('Your account');
  await expect(panel.getByLabel('New password')).toHaveCount(0);
});

test('Email links and reset forms fit the reader viewports', async ({ page }, testInfo) => {
  const panel = await open(page, '/#Account?method=link');
  for (const method of ['link', 'forgot']) {
    if (method === 'forgot') {
      await panel.getByRole('link', { name: 'Log in' }).click();
      await panel.getByRole('link', { name: 'Forgot password?' }).click();
      await expect(panel.getByRole('heading')).toHaveText('Reset your password');
    }
    for (const [width, height] of [
      [320, 740],
      [390, 844],
      [430, 932],
      [768, 1024],
      [1024, 768],
      [1440, 900],
      [1920, 1080],
    ]) {
      await page.setViewportSize({ width, height });
      await expect(panel.getByLabel('Email address')).toBeInViewport();
      await expect(panel.locator('[type=submit]')).toBeInViewport();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await page.screenshot({ path: testInfo.outputPath(method + '-' + width + '.png') });
    }
  }
});
