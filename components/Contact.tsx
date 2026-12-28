'use client';
import { useState, type FormEvent } from 'react';
import { client } from '@/lib/backend';
import { face, leaders } from './Common';
export default function Contact({ route }: { route: string }) {
  const [page, params] = route.split('?'),
    q = new URLSearchParams(params);
  const [kind, choose] = useState(
    page === 'Updates'
      ? 'subscription'
      : page === 'Unsubscribe'
        ? 'unsubscribe'
        : page === 'Removal'
          ? 'removal'
          : page === 'Support' || page === 'Contribute'
            ? 'support'
            : q.get('kind') === 'correction'
              ? 'correction'
              : 'suggestion',
  );
  const [message, set] = useState(''),
    [busy, pending] = useState(false),
    [done, finish] = useState(false);
  const email = kind === 'subscription' || kind === 'unsubscribe';
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      topics = f.getAll('topics').join(', ');
    if (kind === 'subscription' && !topics) {
      set('Select at least one topic.');
      return;
    }
    pending(true);
    set('');
    try {
      if (!client) throw Error();
      const { error } = await client.from('hub_feedback').insert({
        kind,
        record: String(f.get('record') || '').trim(),
        email: String(f.get('email') || '').trim(),
        message: email ? topics || 'Unsubscribe from all email' : String(f.get('message') || '').trim(),
      });
      if (error) throw error;
      finish(true);
      set(
        email
          ? 'Your email preferences have been recorded.'
          : 'Thank you. Your message has been submitted for review.',
      );
    } catch {
      set('We couldn’t save this request. Please check your connection and try again.');
    } finally {
      pending(false);
    }
  }
  if (page === 'Terms' || page === 'Privacy')
    return (
      <div className="desk45">
        <h1>{page === 'Terms' ? 'Terms of use' : 'Privacy & offers'}</h1>
        {page === 'Terms' ? (
          <>
            <p>
              Singularity Hub collects AI research, interviews and forecasts. Check each record against its
              linked sources before relying on it.
            </p>
            <h3>Contributions</h3>
            <p>
              Submit material you have the right to share. Include a source and date for factual claims.
              Editors can review, correct or remove submissions. Contact the team if a record needs correction
              or removal.
            </p>
          </>
        ) : (
          <>
            <p>
              Reading preferences and bookmarked items can be saved in this browser. Signing in allows
              supported items to sync to your account in Supabase. Clear local site data to remove
              browser-only records.
            </p>
            <h3>Messages and subscriptions</h3>
            <p>
              Feedback and subscription requests go to the editorial team. Newsletter delivery has not
              started. You can{' '}
              <a className="src" href="#Unsubscribe">
                withdraw your request
              </a>{' '}
              at any time.
            </p>
            <h3>Connected services</h3>
            <p>
              Vercel hosts the application. GitHub Pages hosts a separate catalog with browser-only
              preferences. Supabase handles accounts and stored records on the main site. Opening external
              links, loading video thumbnails or playing an interview can share request information with
              third-party providers.
            </p>
          </>
        )}
        <div className="hubActions">
          <a className="src" href="#Feedback">
            Contact us
          </a>
          <a className="src" href="#Removal">
            Request removal
          </a>
        </div>
      </div>
    );
  if (email)
    return (
      <div className="mailbox">
        <div className="faces">
          {leaders.map((n) => (
            <img src={face(n)} alt="" key={n} />
          ))}
        </div>
        <small className="cap">Singularity Hub</small>
        <h1>{kind === 'subscription' ? 'Subscribe to Singularity Hub' : 'Unsubscribe'}</h1>
        <p>
          {kind === 'subscription'
            ? 'Choose your topics. We’ll save your preferences for when the newsletter launches.'
            : 'Request removal from every email list.'}{' '}
          <a className="src" href="#Privacy">
            Privacy &amp; offers
          </a>
        </p>
        <div id="status">
          {!done && (
            <form id="mail51" onSubmit={send}>
              <label>
                Email address
                <input
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  maxLength={254}
                  required
                />
              </label>
              {kind === 'subscription' && (
                <>
                  <label>
                    <input type="checkbox" name="topics" value="posts" defaultChecked /> New posts and
                    interviews
                  </label>
                  <label>
                    <input type="checkbox" name="topics" value="collections" defaultChecked /> New people and
                    collections
                  </label>
                </>
              )}
              <button className="go51" disabled={busy}>
                {kind === 'subscription' ? 'Subscribe for free' : 'Unsubscribe'}
              </button>
              {kind === 'subscription' && (
                <small>
                  Singularity Hub records your choices. Email delivery is pending. Unsubscribe at any time.
                </small>
              )}
            </form>
          )}
          <p role="status">{message}</p>
        </div>
      </div>
    );
  return (
    <div className="desk45">
      <h1>
        {kind === 'support'
          ? 'Support Singularity Hub'
          : kind === 'removal'
            ? 'Request removal'
            : 'Help improve Singularity Hub'}
      </h1>
      <p>
        {kind === 'support'
          ? 'Offer research, source material or an editorial contribution. No payment is collected here.'
          : 'Include the relevant record and any evidence that will help the editors review it.'}
      </p>
      {!done && (
        <form className="hubStack" onSubmit={send}>
          <label>
            Request type
            <select value={kind} onChange={(e) => choose(e.target.value)}>
              <option value="suggestion">Suggest an improvement</option>
              <option value="correction">Report an inaccuracy</option>
              <option value="support">Offer support</option>
              <option value="removal">Request removal</option>
            </select>
          </label>
          <label>
            Record or source link
            <input
              name="record"
              defaultValue={q.get('record')?.slice(0, 500) || ''}
              maxLength={500}
              required={kind === 'removal'}
            />
          </label>
          <label>
            Message
            <textarea name="message" rows={6} maxLength={3000} required />
          </label>
          <label>
            Email address {kind !== 'removal' && '(optional)'}
            <input
              type="email"
              name="email"
              autoComplete="email"
              maxLength={254}
              required={kind === 'removal'}
            />
          </label>
          <button className="mainAction" disabled={busy}>
            {busy ? 'Sending…' : 'Send to editors'}
          </button>
        </form>
      )}
      <p role="status">{message}</p>
    </div>
  );
}
