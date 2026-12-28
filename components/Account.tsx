'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { client, endRecovery, errorText, useAccount, useCollection } from '../lib/backend';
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
function AccountForm({ route }: { route: string }) {
  const { user, editor, configured, loading, recovery, error: accountError, signOut } = useAccount();
  const { ids: saves } = useCollection('save');
  const { ids: follows } = useCollection('follow');
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const params = readParams(route);
  const method = params.get('method');
  const mode: Mode = recovery
    ? 'reset'
    : method === 'new' || method === 'forgot' || method === 'link'
      ? method
      : 'password';
  const requested = params.get('next') || '';
  const next = ['Studio', 'Predict', 'Saved', 'Inbox', 'Saved?view=following', 'Readers', 'Request'].includes(
    requested,
  )
    ? requested
    : 'Account';
  const go = (m: Mode) => '#Account?method=' + m + '&next=' + encodeURIComponent(next);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!client || busy) return;
    setError('');
    setNote('');
    setBusy(true);
    const emailRedirectTo = window.location.origin + '/?auth=account';
    try {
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
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="hub-account">
      <a className="hub-account-brand" href="#Home" aria-label="Singularity Hub home">
        Singularity <span>Hub</span>
      </a>
      {loading ? (
        <p aria-live="polite">Checking your session…</p>
      ) : user && !recovery ? (
        <>
          <h1>Your account</h1>
          <p>{user.email}</p>
          <div className="hub-account-links">
            <a href="#Saved">{saves.length} saved</a>
            <a href="#Saved?view=following">{follows.length} following</a>
            {editor && <a href="#Studio">Editorial studio</a>}
          </div>
          <button
            onClick={() => {
              setError('');
              setNote('');
              void signOut().catch((e) => setError(errorText(e)));
            }}
          >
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
                <button type="submit" disabled={busy}>
                  {busy ? 'Please wait…' : options[mode][1]}
                </button>
              </form>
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
      {(error || accountError) && (
        <p className="hub-error" role="alert">
          {error || accountError}
        </p>
      )}
      {note && <p role="status">{note}</p>}
      <p>
        <a href="#Home">Continue browsing</a>
      </p>
    </div>
  );
}

export default function Account({ route }: { route?: string } = {}) {
  const [hash, setHash] = useState(route ?? 'Account');
  useEffect(() => {
    const update = () => setHash(window.location.hash.slice(1));
    update();
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  return <AccountForm key={hash} route={hash} />;
}
