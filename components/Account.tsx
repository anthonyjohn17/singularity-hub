'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { clearCallbackError, client, endRecovery, useAccount, useCollection } from '../lib/backend';
import { authError, isRateLimited, retryDeadline } from '../lib/auth';
import './studio.css';

type Mode = 'password' | 'new' | 'forgot' | 'link' | 'reset';
const options: Record<Mode, [string, string]> = {
  password: ['Log in to Singularity Hub', 'Log in'],
  new: ['Create an account', 'Sign up'],
  forgot: ['Reset your password', 'Send reset link'],
  link: ['Log in via email', 'Send an email link'],
  reset: ['Choose a new password', 'Update password'],
};
function readParams(route: string) {
  return new URLSearchParams(route.split('?')[1] || '');
}
let emailRetryAt = 0;
export default function Account({ route = 'Account' }: { route?: string } = {}) {
  const {
    user,
    editor,
    configured,
    sessionLoading,
    loading,
    recovery,
    callbackError,
    error: accountError,
    signOut,
  } = useAccount();
  const { ids: saves } = useCollection('save');
  const { ids: follows } = useCollection('follow');
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [retryAt, setRetryAt] = useState(0);
  const params = readParams(route);
  const method = params.get('method');
  const mode: Mode = recovery
    ? 'reset'
    : method === 'new' || method === 'forgot' || method === 'link'
      ? method
      : 'password';
  const requested = params.get('next') || '';
  const next = [
    'Studio',
    'Predict',
    'Saved',
    'Inbox',
    'Saved?view=following',
    'Readers',
    'Request',
    'Updates',
    'Unsubscribe',
  ].includes(requested)
    ? requested
    : 'Account';
  const go = (m: Mode) => '#Account?method=' + m + '&next=' + encodeURIComponent(next);
  const sendsEmail = mode === 'forgot' || mode === 'link' || mode === 'new';
  useEffect(() => {
    if (sendsEmail && emailRetryAt > Date.now()) setRetryAt(emailRetryAt);
    return clearCallbackError;
  }, [sendsEmail]);
  useEffect(() => {
    if (!retryAt) return;
    const timer = window.setTimeout(() => setRetryAt(0), Math.max(0, retryAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [retryAt]);
  async function logout() {
    setBusy(true);
    setError('');
    setNote('');
    setPassword('');
    try {
      await signOut();
    } catch (e) {
      setError(authError(e));
    } finally {
      setBusy(false);
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!client || busy || retryAt) return;
    clearCallbackError();
    setError('');
    setNote('');
    setBusy(true);
    const emailRedirectTo = window.location.origin + '/?auth=account';
    try {
      if (!navigator.onLine) {
        setError('You are offline. Reconnect and try again.');
        return;
      }
      if (mode === 'reset') {
        const { error } = await client.auth.updateUser({ password });
        if (error) throw error;
        endRecovery();
        setNote('Password updated.');
      } else if (mode === 'forgot') {
        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: emailRedirectTo });
        if (error) throw error;
        setNote('If this address has an account, a password reset link will arrive shortly.');
      } else if (mode === 'link') {
        const { error } = await client.auth.signInWithOtp({
          email,
          options: { shouldCreateUser: false, emailRedirectTo },
        });
        if (error) throw error;
        setNote('Check your inbox for the sign-in link.');
      } else if (mode === 'new') {
        const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo } });
        if (error) throw error;
        if (!data.session)
          setNote('Check your email for a confirmation link. If you already have an account, use Log in.');
        else window.location.hash = next;
      } else {
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
        window.location.hash = next;
      }
      setPassword('');
    } catch (e) {
      if (isRateLimited(e)) {
        const deadline = retryDeadline();
        if (sendsEmail) emailRetryAt = deadline;
        setRetryAt(deadline);
      } else setError(authError(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="hub-account">
      <a className="hub-account-brand" href="#Home" aria-label="Singularity Hub home">
        Singularity <span>Hub</span>
      </a>
      {sessionLoading ? (
        <p role="status">Checking your session…</p>
      ) : user && !recovery ? (
        <>
          <h1>Your account</h1>
          <p>{user.email}</p>
          <div className="hub-account-links">
            <a href="#Saved">{loading || accountError ? 'Saved items' : saves.length + ' saved'}</a>
            <a href="#Saved?view=following">
              {loading || accountError ? 'Following' : follows.length + ' following'}
            </a>
            <a href="#Updates">Manage email preferences</a>
            <a href="#Unsubscribe">Unsubscribe</a>
            {editor && <a href="#Studio">Editorial studio</a>}
          </div>
          <button disabled={busy} onClick={logout}>
            Sign out
          </button>
        </>
      ) : (
        <>
          {!recovery && (
            <nav aria-label="Account access" className="hub-login-mode">
              <a aria-current={mode !== 'new' ? 'page' : undefined} href={go('password')}>
                Log in
              </a>
              <a aria-current={mode === 'new' ? 'page' : undefined} href={go('new')}>
                Sign up
              </a>
            </nav>
          )}
          <h1>{options[mode][0]}</h1>
          {configured ? (
            <>
              <form onSubmit={submit}>
                {mode !== 'reset' && (
                  <label>
                    Email address
                    <input
                      required
                      maxLength={254}
                      type="email"
                      autoComplete="username"
                      name="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value.trim())}
                    />
                  </label>
                )}
                {mode !== 'link' && mode !== 'forgot' && (
                  <label>
                    {mode === 'reset' ? 'New password' : 'Password'}
                    <input
                      type="password"
                      required
                      maxLength={128}
                      minLength={mode === 'password' ? 1 : 8}
                      autoComplete={mode === 'password' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      name="password"
                    />
                  </label>
                )}
                {(mode === 'new' || mode === 'reset') && <small>Use at least eight characters.</small>}
                <button type="submit" disabled={busy || !!retryAt}>
                  {busy ? 'Please wait…' : options[mode][1]}
                </button>
              </form>
              {mode === 'reset' && (
                <button disabled={busy} onClick={logout}>
                  Cancel and sign out
                </button>
              )}
              {mode === 'password' && (
                <div className="hub-account-links">
                  <a href={go('forgot')}>Forgot password?</a>
                  <a href={go('link')}>Use an email link</a>
                </div>
              )}
            </>
          ) : (
            <>
              <p>
                Account access is unavailable in this preview. Your saved items, follows and votes stay in
                this browser.
              </p>
              <div className="hub-account-links">
                <a href="#Saved">Saved items</a>
                <a href="#Studio">Editorial studio</a>
              </div>
            </>
          )}
        </>
      )}
      {(error || callbackError || accountError || !!retryAt) && (
        <p className="hub-error" role="alert">
          {retryAt
            ? sendsEmail
              ? 'Too many email requests. Check your inbox and spam folder for a recent link, or try again later.'
              : 'Too many attempts. Please wait before trying again.'
            : error ||
              callbackError ||
              'Some account details could not load. Check your connection and reload.'}
        </p>
      )}
      {note && <p role="status">{note}</p>}
      <p>
        <a href="#Home">Continue browsing</a>
      </p>
    </div>
  );
}
