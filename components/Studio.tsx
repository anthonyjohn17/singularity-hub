'use client';

import { useState, useEffect, type FormEvent } from 'react';
import {
  client,
  configured,
  entryFields,
  errorText,
  kinds,
  readLocal,
  refreshData,
  replyFields,
  slugify,
  submissionFields,
  useAccount,
  useCollection,
  usePublished,
  writeLocal,
  type Entry,
  type EntryStatus,
  type Reply,
  type Submission,
} from '../lib/backend';
import { useShareLink } from './KnowledgeFolio';
import './studio.css';

const labels: Record<Entry['kind'], string> = {
  person: 'Person',
  organization: 'Organization',
  source: 'Source',
  idea: 'Idea',
  episode: 'Interview',
  chapter: 'Chapter',
  release: 'Release',
  forecast: 'Forecast',
  edition: 'Daily edition',
  book: 'Book',
  research: 'Research',
  event: 'Timeline event',
};
const results = {
  pending: 'Pending',
  under_review: 'Under review',
  fulfilled: 'Fulfilled',
  partial: 'Partially fulfilled',
  not_fulfilled: 'Not fulfilled',
  revised: 'Revised',
  unresolvable: 'Unresolvable',
};
const date = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
const blank = (): Entry => ({
  id: '',
  slug: '',
  title: '',
  kind: 'edition',
  summary: '',
  body: '',
  topic: '',
  author: '',
  source_url: '',
  metadata: {},
  version: 0,
  status: 'draft',
  updated_at: '',
  published_at: null,
});
const meta = (r: Entry, key: string) => (typeof r.metadata[key] === 'string' ? String(r.metadata[key]) : '');
function validURL(url: string) {
  try {
    return /^https?:$/.test(new URL(url).protocol) && /^https?:\/\//.test(url);
  } catch {
    return false;
  }
}
const href = (row: Entry) =>
  row.kind === 'forecast' ? '#Prediction?id=' + encodeURIComponent(row.slug) : '#Edition/' + row.slug;

export function PublishedEntry({ slug }: { slug?: string }) {
  const { entries, error, loading } = usePublished();
  const { ids, toggle, error: saveError, local } = useCollection('save');
  const { share, copy, status } = useShareLink('/#Edition/' + encodeURIComponent(slug || ''));
  const [query, setQuery] = useState('');
  const [filter, select] = useState('');
  if (loading) return <p role="status">Loading editions…</p>;
  if (error)
    return (
      <div className="desk45">
        <h1>Published work</h1>
        <p role="alert">The latest editions could not be loaded.</p>
        <div className="hubActions">
          <button onClick={() => void refreshData()}>Try again</button>
          <a className="src" href="#Library">
            Read the library →
          </a>
        </div>
      </div>
    );
  const row = entries.find((e) => e.slug === slug);
  if (slug && !row)
    return (
      <div className="hub-article">
        <h1>Edition unavailable</h1>
        <a href="#Editions">Browse editions</a>
      </div>
    );
  if (row) {
    const key = '#Edition/' + row.slug;
    return (
      <article className="hub-article">
        <a href="#Editions">← Published work</a>
        <h1>{row.title}</h1>
        <small>
          {[labels[row.kind], row.author, date(row.published_at), row.topic].filter(Boolean).join(' · ')}
        </small>
        <p className="hub-lead">{row.summary}</p>
        {row.body && <p className="hub-copy">{row.body}</p>}
        {row.kind === 'forecast' && (
          <p>
            <a href={href(row)}>Open in Forecast Tracker →</a>
          </p>
        )}
        {validURL(row.source_url) && (
          <p>
            <a href={row.source_url} target="_blank" rel="noreferrer">
              View source ↗
            </a>
          </p>
        )}
        <div className="hub-actions">
          <button className="hub-ctl" aria-pressed={ids.includes(key)} onClick={() => void toggle(key)}>
            {ids.includes(key) ? 'Saved' : 'Save'}
            {local ? ' on this device' : ''}
          </button>
          <button type="button" className="hub-ctl" onClick={() => void share(row.title)}>
            Share
          </button>
          <button type="button" className="hub-ctl" onClick={() => void copy()}>
            Copy link
          </button>
        </div>
        <div role="status">{status}</div>
        {saveError && <p role="alert">{saveError}</p>}
      </article>
    );
  }
  const filtered = entries.filter(
    (e) =>
      (!filter || e.kind === filter) &&
      [e.title, e.author, e.summary, e.topic, e.body].join(' ').toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="hub-article">
      <h1>Published work</h1>
      <div className="hub-actions">
        <input
          type="search"
          aria-label="Search published work"
          placeholder="Search published work"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select aria-label="Content type" value={filter} onChange={(e) => select(e.target.value)}>
          <option value="">All types</option>
          {kinds
            .filter((k) => entries.some((e) => e.kind === k))
            .map((k) => (
              <option key={k} value={k}>
                {labels[k]}
              </option>
            ))}
        </select>
      </div>
      {!filtered.length && (
        <p>{entries.length ? 'No matching work.' : 'No editions have been published yet.'}</p>
      )}
      {filtered.map((e) => (
        <article className="hub-item" key={e.id}>
          <small>{[labels[e.kind], e.author, date(e.published_at)].filter(Boolean).join(' · ')}</small>
          <h2>
            <a href={'#Edition/' + e.slug}>{e.title}</a>
          </h2>
          <p>{e.summary}</p>
        </article>
      ))}
    </div>
  );
}

function RevisionList({ row, restore }: { row: Entry; restore: (r: Entry) => void }) {
  const [history, setHistory] = useState<Entry[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    let mounted = true;
    if (client)
      void client
        .from('hub_revisions')
        .select('snapshot')
        .eq('entry_id', row.id)
        .order('version', { ascending: false })
        .then(({ data, error }) => {
          if (!mounted) return;
          setError(error?.message || '');
          setHistory((data || []).map((d) => d.snapshot as Entry));
        });
    else setHistory(readLocal<Entry[]>('versions:' + row.id, []));
    return () => {
      mounted = false;
    };
  }, [row.id, row.version]);
  return (
    <details className="hub-history">
      <summary>Version history ({history.length})</summary>
      {error && <p role="alert">{error}</p>}
      {history.map((r) => (
        <details key={r.version}>
          <summary>
            Version {r.version} · {r.status} · {date(r.updated_at)}
          </summary>
          <h3>{r.title}</h3>
          <p>{r.summary}</p>
          <p className="hub-copy">{r.body}</p>
          <p>
            {r.author} · {r.source_url}
          </p>
          {Object.entries(r.metadata)
            .filter(([, v]) => !!v)
            .map(([key, v]) => (
              <p key={key}>
                <b>{key}</b> {String(v)}
              </p>
            ))}
          {r.version !== row.version && (
            <button type="button" className="hub-ctl" onClick={() => restore(r)}>
              Load into editor
            </button>
          )}
        </details>
      ))}
    </details>
  );
}

function authorValues(r: Entry) {
  return {
    kind: r.kind,
    title: r.title,
    summary: r.summary,
    body: r.body,
    author: r.author,
    source_url: r.source_url,
    metadata: r.metadata,
    topic: r.topic,
  };
}
async function persist(row: Entry, status: EntryStatus) {
  const title = row.title.trim();
  const slug = row.slug || slugify(title) || crypto.randomUUID();
  if (!title) throw new Error('Enter a title.');
  if (row.source_url && !validURL(row.source_url))
    throw new Error('Use a complete HTTP or HTTPS source link.');
  const metadata = { ...row.metadata };
  const next = { ...row, status, slug, title, metadata };
  if (status === 'review' || status === 'published') {
    if (!row.author.trim() || !row.summary.trim() || !row.source_url || !meta(row, 'rights').trim())
      throw new Error('Complete the author, summary, evidence URL and usage rights before review.');
    if (row.kind === 'forecast') {
      if (!meta(row, 'stated_at') || !meta(row, 'criteria').trim())
        throw new Error('Specify a forecast date and resolution criteria.');
      if (!['', 'pending', 'under_review'].includes(meta(row, 'outcome')) && !meta(row, 'evidence').trim())
        throw new Error('Include evidence for this outcome.');
    }
  }
  if (client) {
    const values = { ...authorValues(next), status };
    const query = row.id
      ? client.from('hub_entries').update(values).eq('id', row.id).eq('version', row.version)
      : client.from('hub_entries').insert({ ...values, slug });
    const { data, error } = await query.select(entryFields).maybeSingle();
    if (error)
      throw new Error(
        error.code === '23505' ? 'That title already has a permalink. Use a distinct title.' : error.message,
      );
    if (!data) throw new Error('The entry changed in another session. Reopen it before saving.');
    return data as Entry;
  }
  const records = readLocal<Entry[]>('local-editor', []);
  if (records.some((r) => r.slug === slug && r.id !== row.id))
    throw new Error('Use a distinct title for this permalink.');
  const now = new Date().toISOString();
  const result: Entry = {
    ...next,
    updated_at: now,
    published_at: status === 'published' ? now : row.published_at,
    id: row.id || crypto.randomUUID(),
    version: row.version + 1,
  };
  writeLocal('versions:' + result.id, [result, ...readLocal<Entry[]>('versions:' + result.id, [])]);
  writeLocal('local-editor', [result, ...records.filter((r) => r.id !== result.id)]);
  return result;
}

function StudioForm({
  initial,
  save,
  close,
}: {
  initial: Entry;
  save: (r: Entry) => void;
  close: () => void;
}) {
  const [row, set] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, notify] = useState('');
  const [error, setError] = useState('');
  const dirty = JSON.stringify(authorValues(initial)) !== JSON.stringify(authorValues(row));
  useEffect(() => {
    if (!dirty) return;
    const prevent = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', prevent);
    return () => window.removeEventListener('beforeunload', prevent);
  }, [dirty]);
  async function submit(status: EntryStatus) {
    setBusy(true);
    setError('');
    notify('');
    try {
      const result = await persist(row, status);
      save(result);
      set(result);
      notify(
        [
          status === 'published'
            ? 'Published'
            : status === 'review'
              ? 'Sent for review'
              : status === 'archived'
                ? 'Archived'
                : 'Draft saved',
          configured ? '' : 'in this browser',
        ]
          .join(' ')
          .trim() + '.',
      );
      await refreshData();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  const modify = (patch: Partial<Entry>) => {
    set({ ...row, ...patch });
    notify('');
    setError('');
  };
  const setMeta = (key: string, v: string) => modify({ metadata: { ...row.metadata, [key]: v } });
  const optional = (key: string, label: string, type = 'text') => (
    <label>
      {label}
      <input
        type={type}
        maxLength={2000}
        value={meta(row, key)}
        onChange={(e) => setMeta(key, e.target.value)}
      />
    </label>
  );
  const back = () => {
    if (!dirty || window.confirm('Discard unsaved edits?')) close();
  };
  const send = (e: FormEvent) => {
    e.preventDefault();
    void submit('draft');
  };
  return (
    <div className="hub-form-content">
      <button type="button" className="hub-text-link" onClick={back} disabled={busy}>
        ← All entries
      </button>
      <h1>{row.id ? 'Edit entry' : 'New entry'}</h1>
      <small>
        {row.id
          ? 'Version ' + row.version + ' · ' + row.status + ' · ' + date(row.updated_at)
          : 'Start with a draft or send a complete entry for review.'}
      </small>
      <form onSubmit={send}>
        <div className="hub-fields">
          <label>
            Content type
            <select
              value={row.kind}
              disabled={!!row.id}
              onChange={(e) => modify({ kind: e.target.value as Entry['kind'] })}
            >
              {kinds.map((k) => (
                <option key={k} value={k}>
                  {labels[k]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Topic
            <input value={row.topic} maxLength={300} onChange={(e) => modify({ topic: e.target.value })} />
          </label>
        </div>
        <label>
          Title
          <input
            required
            value={row.title}
            maxLength={300}
            onChange={(e) => modify({ title: e.target.value })}
          />
        </label>
        <label>
          Editorial summary
          <textarea
            value={row.summary}
            rows={3}
            maxLength={4000}
            onChange={(e) => modify({ summary: e.target.value })}
          />
        </label>
        <label>
          Body
          <textarea
            rows={7}
            value={row.body}
            maxLength={100000}
            onChange={(e) => modify({ body: e.target.value })}
          />
        </label>
        <h2>Attribution & evidence</h2>
        <div className="hub-fields">
          <label>
            Author or speaker
            <input value={row.author} maxLength={200} onChange={(e) => modify({ author: e.target.value })} />
          </label>
          {optional('publisher', 'Publisher or affiliation')}
          <label>
            Evidence URL
            <input
              type="url"
              value={row.source_url}
              maxLength={2048}
              placeholder="https://"
              onChange={(e) => modify({ source_url: e.target.value.trim() })}
            />
          </label>
          {optional('rights', 'Usage rights')}
          {optional('stated_at', row.kind === 'forecast' ? 'Forecast date' : 'Source date', 'date')}
          {optional('locator', 'Page or timecode')}
        </div>
        {(row.kind === 'episode' || row.kind === 'chapter') && (
          <>
            <h2>Interview details</h2>
            <div className="hub-fields">
              {optional('show', 'Show')}
              {optional('duration', 'Duration (hh:mm:ss)')}
              {row.kind === 'chapter' && optional('episode_slug', 'Parent episode slug')}
              {row.kind === 'chapter' && optional('at_seconds', 'Start time in seconds', 'number')}
            </div>
          </>
        )}
        {row.kind === 'forecast' && (
          <>
            <h2>Forecast review</h2>
            {optional('statement', 'Original quotation, if available')}
            {optional('conditions', 'Conditions')}
            {optional('criteria', 'Resolution criteria')}
            <div className="hub-fields">
              {optional('target_date', 'Target date', 'date')}
              <label>
                Outcome
                <select
                  value={meta(row, 'outcome') || 'pending'}
                  onChange={(e) => setMeta('outcome', e.target.value)}
                >
                  {Object.entries(results).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {optional('evidence', 'Resolution notes or evidence URL')}
          </>
        )}
        {row.id && optional('correction', 'Revision or correction note')}
        {row.status === 'published' && (
          <p>Saving a revision withdraws the current publication until it passes review again.</p>
        )}
        <div className="hub-actions">
          <button className="hub-ctl" disabled={busy} type="submit">
            Save draft
          </button>
          {row.status === 'review' && !dirty ? (
            <button
              className="hub-ctl hub-primary"
              type="button"
              disabled={busy}
              onClick={() => void submit('published')}
            >
              {configured ? 'Publish' : 'Publish locally'}
            </button>
          ) : (
            <button
              className="hub-ctl hub-primary"
              type="button"
              disabled={busy}
              onClick={() => void submit('review')}
            >
              Send for review
            </button>
          )}
          {row.id && row.status !== 'archived' && (
            <button
              className="hub-ctl"
              type="button"
              disabled={busy}
              onClick={() => {
                if (window.confirm('Archive this entry and remove it from published work?'))
                  void submit('archived');
              }}
            >
              Archive
            </button>
          )}
        </div>
        {message && (
          <p role="status">
            {message} {row.status === 'published' && <a href={'#Edition/' + row.slug}>View entry →</a>}
          </p>
        )}
        {error && (
          <p role="alert" className="hub-error">
            {error}
          </p>
        )}
      </form>
      {row.id && (
        <RevisionList
          row={row}
          restore={(r) => {
            modify(authorValues(r));
            notify('Earlier version loaded. Save to record another revision.');
          }}
        />
      )}
    </div>
  );
}

function ReviewQueue({ open }: { open: (entry: Entry) => void }) {
  const [comments, setComments] = useState<Reply[]>([]);
  const [suggestions, setSuggestions] = useState<Submission[]>([]);
  const [loading, busy] = useState(true);
  const [error, setError] = useState('');
  const [counter, reload] = useState(0);
  useEffect(() => {
    if (!client) return;
    let active = true;
    void Promise.all([
      client
        .from('hub_comments')
        .select(replyFields)
        .eq('status', 'pending')
        .order('created_at', { ascending: false }),
      client
        .from('hub_submissions')
        .select(submissionFields)
        .eq('status', 'pending')
        .order('created_at', { ascending: false }),
    ]).then(([replies, submitted]) => {
      if (active) {
        busy(false);
        setComments((replies.data || []) as Reply[]);
        setSuggestions((submitted.data || []) as Submission[]);
        setError((replies.error || submitted.error)?.message || '');
      }
    });
    return () => {
      active = false;
    };
  }, [counter]);
  async function mark(table: 'hub_comments' | 'hub_submissions', id: string, status: string) {
    if (!client) return;
    busy(true);
    const { error } = await client
      .from(table)
      .update({ status })
      .eq('id', id)
      .eq('status', 'pending')
      .select('id')
      .single();
    if (error) {
      setError(error.message);
      busy(false);
      return;
    }
    reload((n) => n + 1);
  }
  return (
    <>
      {error && <p role="alert">{error}</p>}
      {loading ? (
        <p>Loading queue…</p>
      ) : (
        <>
          <h2>Reader predictions</h2>
          {!suggestions.length && <p>No pending predictions.</p>}
          {suggestions.map((s) => (
            <article className="hub-item" key={s.id}>
              <small>
                {s.author} · {date(s.created_at)}
              </small>
              <h3>{s.title}</h3>
              <p>{s.summary}</p>
              <div className="hub-actions">
                <button
                  className="hub-ctl"
                  onClick={() =>
                    open({
                      ...blank(),
                      kind: 'forecast',
                      title: s.title,
                      summary: s.summary,
                      author: s.author,
                      source_url: s.source_url,
                      topic: s.topic,
                      metadata: {
                        community: true,
                        stated_at: String(s.metadata?.stated_at ?? ''),
                        target_date: String(s.metadata?.target_date ?? ''),
                        criteria: String(s.metadata?.criteria ?? ''),
                        submission: s.id,
                      },
                    })
                  }
                >
                  Open as draft
                </button>
                <button className="hub-ctl" onClick={() => void mark('hub_submissions', s.id, 'reviewed')}>
                  Mark reviewed
                </button>
                <button className="hub-ctl" onClick={() => void mark('hub_submissions', s.id, 'dismissed')}>
                  Dismiss
                </button>
              </div>
            </article>
          ))}
          <h2>Discussion</h2>
          {!comments.length && <p>No comments awaiting review.</p>}
          {comments.map((c) => (
            <article key={c.id} className="hub-item">
              <small>
                {c.display_name} · {date(c.created_at)} · {c.item_id}
              </small>
              <p>{c.body}</p>
              <div className="hub-actions">
                <button className="hub-ctl" onClick={() => void mark('hub_comments', c.id, 'published')}>
                  Approve
                </button>
                <button className="hub-ctl" onClick={() => void mark('hub_comments', c.id, 'hidden')}>
                  Hide
                </button>
              </div>
            </article>
          ))}
        </>
      )}
    </>
  );
}

type Feedback = {
  id: string;
  kind: string;
  message: string;
  record: string;
  email: string;
  reviewed: boolean;
  created_at: string;
};
function NomineeControl({ name }: { name: string }) {
  const [visible, setVisible] = useState<boolean | null>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const clean = name.trim();
  const valid = !!clean && clean.length <= 70 && !/[<>@/\r\n]/.test(clean);
  useEffect(() => {
    let active = true;
    if (client && valid)
      void client
        .from('hub_nominees')
        .select('name')
        .eq('name', clean)
        .maybeSingle()
        .then(({ data, error }) => {
          if (!active) return;
          if (error) setError('Could not read the public nominee list.');
          else setVisible(!!data);
        });
    return () => {
      active = false;
    };
  }, [clean, valid]);
  async function change() {
    if (!client || working || visible === null) return;
    const prompt = visible
      ? 'Remove “' + clean + '” from the public voting list?'
      : 'Publish the name “' + clean + '” and its vote total for all readers?';
    if (!window.confirm(prompt)) return;
    setWorking(true);
    setError('');
    try {
      const nominees = client.from('hub_nominees');
      const { error } = await (
        visible ? nominees.delete().eq('name', clean) : nominees.insert({ name: clean })
      )
        .select('name')
        .single();
      if (error) throw error;
      setVisible(!visible);
    } catch {
      setError('Could not update the public list. Check the name and editorial access.');
    } finally {
      setWorking(false);
    }
  }
  return (
    <div className="hub-actions">
      {valid && visible !== null && (
        <button type="button" className="hub-ctl" disabled={working} onClick={() => void change()}>
          {visible ? 'Remove public nominee' : 'Publish nominee for voting'}
        </button>
      )}
      {!valid && <small>Only a single name of up to 70 characters can be published.</small>}
      {error && <small role="alert">{error}</small>}
    </div>
  );
}

function FeedbackInbox() {
  const [items, setItems] = useState<Feedback[]>([]);
  const [reviewed, setReviewed] = useState(false);
  const [filter, select] = useState('');
  const [loading, busy] = useState(true);
  const [error, setError] = useState('');
  const [counter, reload] = useState(0);
  useEffect(() => {
    if (!client) return;
    let active = true;
    busy(true);
    let request = client
      .from('hub_feedback')
      .select('id,kind,message,record,email,reviewed,created_at')
      .eq('reviewed', reviewed)
      .order('created_at', { ascending: false })
      .limit(250);
    if (filter) request = request.eq('kind', filter);
    void request.then(({ data, error }) => {
      if (active) {
        busy(false);
        setError(error?.message || '');
        setItems((data || []) as Feedback[]);
      }
    });
    return () => {
      active = false;
    };
  }, [counter, filter, reviewed]);
  async function mark(item: Feedback) {
    if (!client) return;
    busy(true);
    const { error } = await client
      .from('hub_feedback')
      .update({ reviewed: !item.reviewed })
      .eq('id', item.id)
      .eq('reviewed', item.reviewed)
      .select('id')
      .single();
    if (error) {
      busy(false);
      setError(error.message);
      return;
    }
    reload((n) => n + 1);
  }
  return (
    <>
      <h2>Reader inbox</h2>
      <div className="hub-actions">
        <select aria-label="Request type" value={filter} onChange={(e) => select(e.target.value)}>
          <option value="">All requests</option>
          {[
            'nomination',
            'support',
            'correction',
            'suggestion',
            'removal',
            'subscription',
            'unsubscribe',
          ].map((k) => (
            <option key={k} value={k}>
              {k[0].toUpperCase() + k.slice(1)}
            </option>
          ))}
        </select>
        <button className="hub-ctl" aria-pressed={!reviewed} onClick={() => setReviewed(false)}>
          Open
        </button>
        <button className="hub-ctl" aria-pressed={reviewed} onClick={() => setReviewed(true)}>
          Reviewed
        </button>
      </div>
      <small>
        Reviewing a request changes its inbox status only. Subscription changes and email delivery require
        separate processing.
      </small>
      {error && <p role="alert">{error}</p>}
      {loading ? (
        <p role="status">Loading requests…</p>
      ) : items.length ? (
        items.map((r) => (
          <article key={r.id} className="hub-item">
            <small>
              {r.kind} · {date(r.created_at)}
            </small>
            <p>{r.message}</p>
            {r.record && <p>{r.record}</p>}
            {r.email && <p>{r.email}</p>}
            {r.kind === 'nomination' && <NomineeControl name={r.message} />}
            <button className="hub-ctl" onClick={() => void mark(r)}>
              {r.reviewed ? 'Reopen' : 'Mark reviewed'}
            </button>
          </article>
        ))
      ) : (
        <p>No matching requests.</p>
      )}
    </>
  );
}

function Editor() {
  const [rows, setRows] = useState<Entry[]>([]);
  const [row, open] = useState<Entry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, search] = useState('');
  const [filter, select] = useState('');
  const [mode, setMode] = useState<'entries' | 'moderate' | 'inbox'>('entries');
  useEffect(() => {
    let mounted = true;
    if (client)
      void client
        .from('hub_entries')
        .select(entryFields)
        .order('updated_at', { ascending: false })
        .limit(1000)
        .then(({ data, error }) => {
          if (mounted) {
            setRows((data || []) as Entry[]);
            setError(error?.message || '');
            setLoading(false);
          }
        });
    else {
      setRows(readLocal<Entry[]>('local-editor', []));
      setLoading(false);
    }
    return () => {
      mounted = false;
    };
  }, []);
  const filtered = rows.filter(
    (r) =>
      (!filter || r.status === filter) &&
      [r.title, r.author, r.kind, r.topic, r.summary].join(' ').toLowerCase().includes(query.toLowerCase()),
  );
  const saved = (entry: Entry) => {
    setRows((prev) => [entry, ...prev.filter((r) => r.id !== entry.id)]);
    open(entry);
  };
  return (
    <div className="hub-studio">
      {!configured && (
        <div className="hub-local">
          Local preview · Changes and publications are visible only in this browser.
        </div>
      )}
      {row ? (
        <StudioForm initial={row} close={() => open(null)} save={saved} />
      ) : (
        <>
          <div className="hub-actions hub-space">
            <h1>Editorial studio</h1>
            <button className="hub-ctl hub-primary" onClick={() => open(blank())}>
              New entry
            </button>
          </div>
          <div className="hub-actions">
            <button className="hub-ctl" aria-pressed={mode === 'entries'} onClick={() => setMode('entries')}>
              Entries
            </button>
            {configured && (
              <button
                className="hub-ctl"
                aria-pressed={mode === 'moderate'}
                onClick={() => setMode('moderate')}
              >
                Review submissions
              </button>
            )}
            {configured && (
              <button className="hub-ctl" aria-pressed={mode === 'inbox'} onClick={() => setMode('inbox')}>
                Reader inbox
              </button>
            )}
            <a href="#Editions">Published work →</a>
          </div>
          {mode === 'inbox' ? (
            <FeedbackInbox />
          ) : mode === 'moderate' ? (
            <ReviewQueue
              open={(r) => {
                setMode('entries');
                open(r);
              }}
            />
          ) : (
            <>
              <div className="hub-actions">
                <input
                  type="search"
                  aria-label="Search entries"
                  placeholder="Search by title, topic or author"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                <select aria-label="Status" value={filter} onChange={(e) => select(e.target.value)}>
                  <option value="">All statuses</option>
                  {['draft', 'review', 'published', 'archived'].map((s) => (
                    <option value={s} key={s}>
                      {s[0].toUpperCase() + s.slice(1)} ({rows.filter((r) => r.status === s).length})
                    </option>
                  ))}
                </select>
              </div>
              {error ? (
                <p role="alert">{error}</p>
              ) : loading ? (
                <p role="status">Loading entries…</p>
              ) : !filtered.length ? (
                <p>
                  {rows.length
                    ? 'No entries match these filters.'
                    : 'No entries yet. Choose New entry to create your first draft.'}
                </p>
              ) : null}
              {filtered.map((r) => (
                <article className="hub-item" key={r.id}>
                  <small>
                    {[labels[r.kind], r.status, r.author, date(r.updated_at)].filter(Boolean).join(' · ')}
                  </small>
                  <h2>
                    <button className="hub-title-link" onClick={() => open(r)}>
                      {r.title}
                    </button>
                  </h2>
                  {r.status === 'published' && <a href={href(r)}>View publication →</a>}
                </article>
              ))}
            </>
          )}
        </>
      )}
    </div>
  );
}

export default function Studio() {
  const { user, editor, loading, error } = useAccount();
  const [preview, showPreview] = useState(false);
  if (loading) return <p role="status">Loading studio…</p>;
  if ((editor && user) || (!configured && preview)) return <Editor key={user?.id ?? 'local'} />;
  return (
    <div className="desk45 gate51">
      <small>Singularity Hub</small>
      <h1>Creator Studio</h1>
      <p>
        {user
          ? 'Editorial access is assigned by an administrator. You can still browse published work and save items for later.'
          : 'Create and revise entries, review forecasts and publish work to Singularity Hub.'}
      </p>
      {error && <p role="alert">{error}</p>}
      {!configured ? (
        <button className="go51" onClick={() => showPreview(true)}>
          Open local editor preview
        </button>
      ) : !user ? (
        <div className="access78">
          <a className="go51" href="#Account?next=Studio">
            Log in
          </a>
          <a className="go51" href="#Account?method=new&next=Studio">
            Sign up
          </a>
        </div>
      ) : null}
      <a href="#Editions">Browse published work →</a>
    </div>
  );
}
