'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { client, useAccount } from '@/lib/backend';
import { feedbackDetail, feedbackHint, feedbackMinimum } from './ReaderFeedback';
import { face, leaders } from './Common';
export default function Contact({ route }: { route: string }) {
  const [page, params] = route.split('?'),
    q = new URLSearchParams(params);
  const [kind, choose] = useState(
    page === 'Removal'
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
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const detail = feedbackDetail(f);
    if (!detail) return set(feedbackHint);
    pending(true);
    set('');
    try {
      if (!client) throw Error();
      const { error } = await client.from('hub_feedback').insert({
        kind,
        record: String(f.get('record') || '').trim(),
        email: String(f.get('email') || '').trim(),
        message: detail,
      });
      if (error) throw error;
      finish(true);
      set('Thank you. Your message has been submitted for review.');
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
              Editors review feedback. Sign in with your confirmed email address to{' '}
              <a className="src" href="#Updates">
                manage newsletter preferences
              </a>{' '}
              or{' '}
              <a className="src" href="#Unsubscribe">
                unsubscribe
              </a>{' '}
              at any time. Newsletter delivery hasn’t started. Unsubscribing does not affect account emails.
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
  if (page === 'Updates' || page === 'Unsubscribe') return <Newsletter page={page} />;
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
            <textarea
              name="message"
              rows={6}
              minLength={feedbackMinimum}
              maxLength={3000}
              required
              aria-describedby="contact-message-hint"
            />
          </label>
          <small id="contact-message-hint">{feedbackHint}</small>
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

function Newsletter({ page }: { page: 'Updates' | 'Unsubscribe' }) {
  const { user, sessionLoading, configured } = useAccount();
  const unsubscribe = page === 'Unsubscribe';
  const email = user?.email?.trim().toLowerCase();
  return (
    <div className="mailbox">
      <div className="faces">
        {leaders.map((n) => (
          <img src={face(n)} alt="" key={n} />
        ))}
      </div>
      <small className="cap">Singularity Hub</small>
      <h1>{unsubscribe ? 'Unsubscribe' : 'Singularity Hub newsletter'}</h1>
      <p>
        {unsubscribe
          ? 'Stop all newsletter updates. You’ll still receive account emails.'
          : 'Choose your topics for the upcoming newsletter. Delivery hasn’t started.'}
      </p>
      <div id="status">
        {sessionLoading ? (
          <p role="status">Checking your session…</p>
        ) : !configured ? (
          <p role="status">Newsletter preferences are unavailable on this preview.</p>
        ) : !user ? (
          <div id="mail51">
            <p>Sign in with the address you want to manage. Only its owner can change preferences.</p>
            <a className="go51" href={'#Account?next=' + page}>
              {unsubscribe ? 'Log in to unsubscribe' : 'Log in to manage preferences'}
            </a>
            <a className="src" href={'#Account?method=new&next=' + page}>
              Create an account
            </a>
          </div>
        ) : !email || !user.email_confirmed_at ? (
          <p role="status">Confirm your account email before changing newsletter preferences.</p>
        ) : (
          <NewsletterForm key={user.id + email} email={email} unsubscribe={unsubscribe} />
        )}
      </div>
      <a className="src" href={unsubscribe ? '#Updates' : '#Unsubscribe'}>
        {unsubscribe ? 'Manage preferences' : 'Unsubscribe'}
      </a>
      <a className="src" href="#Privacy">
        Privacy &amp; offers
      </a>
    </div>
  );
}

type Subscription = { posts: boolean; collections: boolean; status: 'pending' | 'active' | 'unsubscribed' };
const subscriptionFields = 'posts,collections,status';

function NewsletterForm({ email, unsubscribe }: { email: string; unsubscribe: boolean }) {
  const [saved, setSaved] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(!unsubscribe);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, notify] = useState('');
  useEffect(() => {
    // Readers must be able to opt out even when reading preferences fails.
    if (unsubscribe) return;
    let current = true;
    async function load() {
      setLoading(true);
      setFailed(false);
      try {
        if (!client) throw Error();
        // RLS returns only this reader's row. Keep the address out of request URLs.
        const { data, error } = await client
          .from('hub_subscriptions')
          .select(subscriptionFields)
          .maybeSingle();
        if (error) throw error;
        if (current) setSaved(data);
      } catch {
        if (current) setFailed(true);
      } finally {
        if (current) setLoading(false);
      }
    }
    void load();
    return () => {
      current = false;
    };
  }, [attempt, unsubscribe]);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const topics = new FormData(event.currentTarget).getAll('topics');
    const posts = !unsubscribe && topics.includes('posts');
    const collections = !unsubscribe && topics.includes('collections');
    if (!unsubscribe && !posts && !collections)
      return notify('Select at least one topic or choose Unsubscribe.');
    setBusy(true);
    notify('Saving…');
    try {
      if (!client) throw Error();
      const { data, error } = await client
        .from('hub_subscriptions')
        .upsert(
          { email, posts, collections, status: unsubscribe ? 'unsubscribed' : 'active' },
          { onConflict: 'email' },
        )
        .select(subscriptionFields)
        .single();
      if (error || !data) throw Error();
      setSaved(data);
      notify(
        unsubscribe
          ? 'You’ve unsubscribed from all newsletter updates.'
          : 'Your newsletter preferences have been saved.',
      );
    } catch {
      notify('We couldn’t save your preferences. Please check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p role="status">Loading newsletter preferences…</p>;
  if (failed)
    return (
      <div id="mail51">
        <p role="alert">We couldn’t load your preferences.</p>
        <button className="go51" onClick={() => retry(attempt + 1)}>
          Try again
        </button>
      </div>
    );
  return (
    <>
      {(!unsubscribe || saved?.status !== 'unsubscribed') && (
        <form id="mail51" onSubmit={save} onChange={() => notify('')}>
          <label>
            Email address
            <input type="email" name="email" value={email} readOnly />
          </label>
          {!unsubscribe && (
            <>
              {saved?.status === 'pending' && (
                <p>Review your earlier request and save to confirm your topics.</p>
              )}
              {saved?.status === 'unsubscribed' && (
                <p>You’re unsubscribed. Choose topics and save to resubscribe.</p>
              )}
              <label>
                <input
                  type="checkbox"
                  name="topics"
                  value="posts"
                  defaultChecked={saved?.posts ?? true}
                  disabled={busy}
                />{' '}
                New posts and interviews
              </label>
              <label>
                <input
                  type="checkbox"
                  name="topics"
                  value="collections"
                  defaultChecked={saved?.collections ?? true}
                  disabled={busy}
                />{' '}
                New people and collections
              </label>
            </>
          )}
          <button className="go51" disabled={busy}>
            {unsubscribe ? 'Unsubscribe' : 'Save preferences'}
          </button>
        </form>
      )}
      <p role="status">{message}</p>
    </>
  );
}
