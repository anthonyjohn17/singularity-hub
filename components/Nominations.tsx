'use client';

import { useEffect, useState } from 'react';
import { client, readLocal, useAccount, writeLocal } from '@/lib/backend';
import { leaders } from './Common';

type Props = { standalone?: boolean; initialName?: string };
type Candidate = { name: string; votes: number };
const app = process.env.NEXT_PUBLIC_HUB_APP_URL;
const localKey = 'nomination';
const clean = (s: string) => s.normalize('NFC').trim().replace(/\s+/g, ' ');
const equal = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const valid = (s: string) => s.length > 0 && s.length <= 70 && /\p{L}/u.test(s) && !/[\p{Cc}<>@/]/u.test(s);
const total = (value: number) => value + (value === 1 ? ' vote' : ' votes');
const guestChoice = () => {
  const stored = readLocal<unknown>(localKey, '');
  return typeof stored === 'string' ? stored : '';
};

export function Nominate(props: Props) {
  const { user, editor, loading } = useAccount();
  // Never show a previous reader's choice when the auth session changes.
  const uid = app ? undefined : user?.id;
  return (
    <Ballot
      {...props}
      key={uid || 'guest'}
      uid={uid}
      editor={editor && !app}
      authLoading={!app && loading}
    />
  );
}

function Ballot({
  standalone = false,
  initialName = '',
  uid,
  editor,
  authLoading,
}: Props & { uid?: string; editor: boolean; authLoading: boolean }) {
  const [name, enter] = useState(initialName);
  const [slate, setSlate] = useState<Candidate[]>([]);
  const [mine, choose] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(Boolean(client && !app));
  const [failed, setFailed] = useState(false);
  const [revision, reload] = useState(0);
  const [message, tell] = useState('');
  const [approvedName, approve] = useState('');
  const [editorMessage, inform] = useState('');

  useEffect(() => {
    if (app) return;
    let active = true;
    const storage = (event: StorageEvent) => {
      if (!uid && (event.key === 'hub:' + localKey || !event.key)) choose(guestChoice());
    };
    window.addEventListener('storage', storage);
    if (!uid) choose(guestChoice());
    async function refresh() {
      if (!client) return;
      setLoading(true);
      try {
        const [list, ballot] = await Promise.all([
          client
            .from('hub_nominees')
            .select('name,votes')
            .order('votes', { ascending: false })
            .order('name'),
          uid ? client.from('hub_nomination_votes').select('name').eq('user_id', uid).maybeSingle() : null,
        ]);
        if (!active) return;
        if (list.error || ballot?.error) throw Error();
        setSlate(list.data || []);
        if (uid) choose(ballot?.data?.name || '');
        setFailed(false);
      } catch {
        if (active) setFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    void refresh();
    return () => {
      active = false;
      window.removeEventListener('storage', storage);
    };
  }, [uid, revision]);

  const disabled = busy || loading || authLoading;
  const selected = slate.find((row) => equal(row.name, mine));
  async function vote(raw: string | null) {
    if (disabled) return;
    const submitted = raw === null ? '' : clean(raw);
    if (raw !== null && !valid(submitted)) {
      tell('Enter a person’s name of up to 70 characters.');
      return;
    }
    if (app) {
      // Keep the name in a URL fragment. The hosted form still requires submission.
      window.location.assign(app + '/#Request?' + new URLSearchParams({ name: submitted }));
      return;
    }
    const candidate = slate.find((row) => equal(row.name, submitted));
    const choice = candidate?.name || submitted;
    setBusy(true);
    tell('Saving…');
    try {
      if (uid && client) {
        // The database routes unlisted names to the private inbox in the same transaction.
        const result = await (choice
          ? client
              .from('hub_nomination_votes')
              .upsert({ user_id: uid, name: choice }, { onConflict: 'user_id' })
          : client.from('hub_nomination_votes').delete().eq('user_id', uid));
        if (result.error) throw result.error;
        reload((n) => n + 1);
      } else {
        // Existing choices are local for guests. Only a new, explicitly submitted
        // nomination can send a name to the editorial inbox.
        if (client && choice && !candidate) {
          const { error } = await client
            .from('hub_feedback')
            .insert({ kind: 'nomination', message: choice });
          if (error) throw error;
        }
        try {
          writeLocal(localKey, choice);
        } catch {
          tell(
            client && choice && !candidate
              ? 'Nomination sent for review. Browser storage is unavailable for your vote.'
              : 'Allow browser storage to save a vote on this device.',
          );
          return;
        }
      }
      choose(choice);
      enter('');
      tell(
        !choice
          ? 'Vote removed.'
          : !client
            ? 'Vote saved on this device. Public nominations require the hosted site.'
            : !candidate
              ? uid
                ? 'Nomination sent for review. Your vote will count once approved.'
                : 'Nomination sent for review. Your vote is saved on this device.'
              : uid
                ? 'Your vote has been counted.'
                : 'Vote saved on this device. Sign in and vote to join the public tally.',
      );
    } catch {
      tell('Could not save your vote. Please try again in a minute.');
    } finally {
      setBusy(false);
    }
  }

  async function moderate(remove: boolean) {
    const value = clean(approvedName);
    if (!client || !editor || disabled) return;
    if (!valid(value)) {
      inform('Enter the candidate’s public name.');
      return;
    }
    const existing = slate.find((row) => equal(row.name, value));
    if (remove && !existing) {
      inform('Choose a published name to withdraw.');
      return;
    }
    if (!remove && existing) {
      inform('This name is already public.');
      return;
    }
    setBusy(true);
    try {
      const result = await (remove
        ? client.from('hub_nominees').delete().eq('name', existing!.name)
        : client.from('hub_nominees').insert({ name: value }));
      if (result.error) throw result.error;
      inform(remove ? 'Name withdrawn.' : 'Approved name published.');
      approve('');
      reload((n) => n + 1);
    } catch {
      inform('Could not update the public list. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={standalone ? 'story request12' : 'invite16'}>
      {standalone ? (
        <>
          <h2>Who should we add next?</h2>
          <p>Nominate an AI thinker or vote for a name below. You can change your vote anytime.</p>
        </>
      ) : (
        <>
          <div className="label16">Reader nominations</div>
          <h3>Who should we add next?</h3>
          <label className="portraits74" htmlFor="nominee74" aria-label="Suggest someone">
            {leaders.map((l, i) => (
              <span
                key={l}
                aria-hidden
                style={{ backgroundPosition: (i % 3) * 50 + '% ' + (i > 2 ? 100 : 0) + '%' }}
              />
            ))}
          </label>
        </>
      )}
      <form
        id="nominate12"
        onSubmit={(event) => {
          event.preventDefault();
          void vote(name);
        }}
      >
        <input
          id="nominee74"
          required
          maxLength={70}
          aria-label="Person’s name"
          value={name}
          onChange={(e) => enter(e.target.value)}
          placeholder={standalone ? 'Full name' : 'Who do you have in mind?'}
          autoComplete="off"
          list={standalone ? 'names16' : undefined}
        />
        <datalist id="names16">
          {slate.map((row) => (
            <option key={row.name} value={row.name}>
              {total(row.votes)}
            </option>
          ))}
        </datalist>
        <button className="mainAction" disabled={disabled}>
          {app ? 'Continue nomination →' : 'Nominate & vote'}
        </button>
      </form>
      <p className="note">
        One vote per reader. Only approved names and totals are public. Your vote stays private.
      </p>
      <div role="status" id="voteMessage12">
        {message}
      </div>
      {standalone && !uid && !app && (
        <p className="note">
          Guest votes stay on this device.{' '}
          <a href="#Account" className="src">
            Sign in
          </a>{' '}
          to count your vote publicly.
        </p>
      )}
      {mine && (!standalone || !selected) && (
        <div id="current16">
          <div className="voted16">
            Your vote · {mine}
            {!selected && client && !failed && !loading ? ' · Unlisted' : ''}{' '}
            <button className="src" disabled={disabled} onClick={() => void vote(null)}>
              Undo
            </button>
          </div>
        </div>
      )}
      {standalone ? (
        <div id="nominees12" aria-busy={loading}>
          {failed ? (
            <p>
              Vote totals unavailable.{' '}
              <button className="src" onClick={() => reload((n) => n + 1)}>
                Try again
              </button>
            </p>
          ) : !slate.length ? (
            <p>{loading ? 'Loading nominations…' : 'Be the first to nominate someone.'}</p>
          ) : (
            slate.map((row) => {
              const active = equal(row.name, mine);
              return (
                <div className="candidate12" key={row.name}>
                  <b>{row.name}</b>
                  <span>{total(row.votes)}</span>
                  <button
                    className="chip"
                    disabled={disabled}
                    aria-pressed={active}
                    onClick={() => void vote(active ? null : row.name)}
                  >
                    {active ? 'Undo vote' : 'Vote'}
                  </button>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <a className="more16" href="#Request">
          See all nominations →
        </a>
      )}
      {standalone && editor && client && (
        <details>
          <summary>Moderate nominations</summary>
          <p>
            Review suggestions in the{' '}
            <a className="src" href="#Studio">
              Studio inbox
            </a>
            . Enter only the approved public name here. Publishing includes matching signed-in votes.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void moderate(false);
            }}
          >
            <label>
              Public name{' '}
              <input
                required
                maxLength={70}
                autoComplete="off"
                list="names16"
                value={approvedName}
                onChange={(e) => approve(e.target.value)}
              />
            </label>
            <div className="row">
              <button disabled={disabled} className="mainAction">
                Publish approved name
              </button>
              <button
                type="button"
                disabled={disabled}
                className="chip"
                onClick={() => void moderate(true)}
              >
                Withdraw name
              </button>
            </div>
          </form>
          <p role="status">{editorMessage}</p>
        </details>
      )}
    </div>
  );
}
