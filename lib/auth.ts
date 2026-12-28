export const expiredLink = 'This email link has expired or has already been used. Please request a new link.';

export function isRateLimited(error: unknown) {
  if (!error || typeof error !== 'object') return false;
  const { status, code, message } = error as { status?: number; code?: string; message?: string };
  return (
    status === 429 ||
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    /rate limit exceeded|too many requests/i.test(message ?? '')
  );
}

// Supabase errors and redirect descriptions can contain internal details or arbitrary URL text.
export function authError(error: unknown): string {
  if (isRateLimited(error))
    return 'Too many requests. Check your inbox for a recent link or try again later.';
  const { code, status, name } = (error ?? {}) as { code?: string; status?: number; name?: string };
  if (status === 0 || name === 'TimeoutError' || name === 'AbortError')
    return 'Could not reach Singularity Hub. Check your connection and try again.';
  switch (code) {
    case 'invalid_credentials':
      return 'The email or password is incorrect. Try again or reset your password.';
    case 'email_not_confirmed':
      return 'Confirm your email using the link in your inbox before logging in.';
    case 'email_address_invalid':
      return 'Enter a valid email address.';
    case 'weak_password':
      return 'Choose a stronger password with at least eight characters.';
    case 'same_password':
      return 'Choose a different password from your current one.';
    case 'user_already_exists':
    case 'email_exists':
      return 'If you already have an account, try logging in or resetting your password.';
    case 'otp_expired':
      return expiredLink;
    case 'session_expired':
    case 'session_not_found':
      return 'Your session has expired. Log in again or request a new link.';
    default:
      return 'We could not complete your request. Please try again later.';
  }
}

// The SDK consumes the response headers. Keep only the retry deadline, never the request or address.
let retryAfter = 0;
export function retryDeadline() {
  return retryAfter > Date.now() ? retryAfter : Date.now() + 60_000;
}

export const authFetch: typeof fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  if (!new URL(url).pathname.startsWith('/auth/v1/')) return fetch(input, init);
  const signal = init?.signal ?? AbortSignal.timeout(15_000);
  const response = await fetch(input, { ...init, signal });
  if (response.status === 429) {
    const value = response.headers.get('retry-after');
    retryAfter = value && !/^\d+$/.test(value) ? Date.parse(value) : Date.now() + Number(value) * 1000;
  }
  return response;
};
