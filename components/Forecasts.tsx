'use client';

import { Fragment, useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import './forecasts.css';
import forecasts from '../data/forecasts.json';
import options from '../data/forecasts-options.json';
import {
  configured,
  submitPrediction,
  useAccount,
  useCollection,
  useDiscussion,
  usePollTotals,
  usePublished,
  useSubmissions,
  useVote,
} from '../lib/backend';

type BuiltIn = (typeof forecasts)[number];
type Forecast = BuiltIn & {
  statement?: string;
  conditions?: string;
  reviewed?: string;
  community?: boolean;
  fromCMS?: boolean;
};
type Entry = ReturnType<typeof usePublished>['entries'][number];
type Choice = 'agree' | 'disagree' | 'unsure';
type PollCounts = Record<Choice, number>;
const choices: Choice[] = ['agree', 'disagree', 'unsure'];
const labels = { agree: 'Agree', disagree: 'Disagree', unsure: 'Unsure' };
const outcomes: Record<string, string> = {
  pending: 'Pending',
  under_review: 'Under review',
  fulfilled: 'Fulfilled',
  partial: 'Partially fulfilled',
  not_fulfilled: 'Not fulfilled',
  revised: 'Revised',
  unresolvable: 'Unresolvable',
};
const horizonOptions = ['Open-ended', 'Within 1 year', '1–5 years', 'Over 5 years'];
const byId = new Map(forecasts.map((row) => [row.id, row]));
const dateFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});
const day = 86400000;
const text = (s: unknown) => (typeof s === 'string' ? s.trim() : '');
const asDate = (s: string) => (Number.isFinite(Date.parse(s)) ? dateFormat.format(Date.parse(s)) : s);
const cleanURL = (s: string) => (/^https?:\/\//i.test(s) ? s : '');
const detail = (id: string) => '#Prediction?id=' + encodeURIComponent(id);
// Use the app origin in the actual links too, so opening a new tab from Pages
// reaches the account host without first loading a second copy of the catalog.
const appOrigin = process.env.NEXT_PUBLIC_HUB_APP_URL;
const appLink = (hash: string) => (appOrigin ? appOrigin + '/' : '') + hash;
const plainDate = () => new Date().toISOString().slice(0, 10);

function fromEditor(row: Entry): Forecast {
  const saved = byId.get(row.slug);
  const m = row.metadata || {};
  if (saved && row.version <= 2) {
    return { ...saved, outcome: text(m.outcome) || saved.outcome };
  }
  const associated = row.author === saved?.name ? saved : null;
  const publisher = text(m.publisher) || associated?.publisher || row.author;
  const source = cleanURL(row.source_url);
  const outcome = text(m.outcome) || 'pending';
  const evidence = text(m.evidence);
  const statement = text(m.statement);
  const topic = row.topic.split(/\s*[,·]\s*/).filter(Boolean);
  const deadline = text(m.target_date);
  return {
    id: row.slug,
    name: row.author,
    claim: row.title,
    test: text(m.criteria) || row.summary,
    date: text(m.stated_at) || row.published_at?.slice(0, 10) || '',
    deadline,
    publisher,
    source,
    sourceHref: source,
    sourceLabel: 'Original source ↗',
    dateNote: deadline ? 'The marker uses the stated deadline.' : 'No fixed deadline recorded.',
    body: row.body || row.summary,
    topics: topic,
    statement,
    conditions: text(m.conditions),
    outcome,
    community: m.community === true || row.topic === 'Community',
    fromCMS: true,
    portrait: associated?.portrait || '',
    profile: associated?.profile || '',
    affiliation: associated?.affiliation || '',
    affiliationUrl: associated?.affiliationUrl || '',
    statusTitle: outcomes[outcome] || 'Under review',
    status: cleanURL(evidence) ? '' : evidence || 'No resolution has been published.',
    reviewed: row.published_at?.slice(0, 10),
    wrapped: true,
    evidence: [
      ...(cleanURL(evidence) ? [{ url: evidence, label: 'Review evidence ↗' }] : []),
      ...(saved?.evidence || []),
    ],
    related: saved?.related || [],
    watch: associated?.watch || '',
    time: associated?.time || '',
  };
}

function sourceClock(href: string) {
  const t = Number(new URLSearchParams(href.split('?')[1]).get('t'));
  if (!t || !Number.isSafeInteger(t) || t < 0 || t > 86400) return '';
  return ' at ' + new Date(t * 1000).toISOString().slice(t >= 3600 ? 11 : 14, 19);
}

function TimeWindow({ row }: { row: Forecast }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const tick = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(tick);
  }, []);
  const start = Date.parse(row.date),
    end = Date.parse(row.deadline);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end)
    return <div className="noDate12">{row.dateNote || 'No date window available.'}</div>;
  const pct = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
  const years = Math.round((end - start) / (365.25 * day));
  const today = new Date(now).toISOString();
  const year =
    Number(today.slice(0, 4)) -
    Number(row.date.slice(0, 4)) +
    (today.slice(5, 10) >= row.date.slice(5) ? 1 : 0);
  const caption = !now
    ? ''
    : now >= end
      ? 'Time window ended'
      : ['18', '26', '36'].includes(row.id)
        ? 'Year ' + Math.min(years, Math.max(1, year)) + ' of ' + years
        : Math.ceil((end - now) / day) + ' days left';
  return (
    <div className="clock12" data-clock12={row.id}>
      <div className="row between">
        <b>{caption}</b>
        <span>{Math.floor(pct)}% of time elapsed</span>
      </div>
      <div className="track12" style={{ '--pos': pct + '%' } as CSSProperties}>
        <i />
      </div>
      <div className="row between">
        <span>{asDate(row.date)}</span>
        <span>{asDate(row.deadline)}</span>
      </div>
      {row.dateNote && <small>{row.dateNote}</small>}
    </div>
  );
}

function Identity({ row }: { row: Forecast }) {
  const { name, portrait, affiliation, affiliationUrl, profile } = row;
  const company = options.brands[affiliation as keyof typeof options.brands];
  return (
    <div className="authorLine">
      {profile ? (
        <a href={profile}>
          {portrait && <img className="miniFace" alt="" src={portrait} />}
          {name}
        </a>
      ) : (
        <b>{name}</b>
      )}
      {company && affiliationUrl && (
        <a
          className="dated"
          target="_blank"
          rel="noopener noreferrer"
          title="Affiliation at publication · View evidence"
          href={affiliationUrl}
        >
          <span className={company.klass}>
            <svg aria-hidden="true" role="img" viewBox="0 0 24 24">
              {company.paths.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </svg>
            <span>{affiliation}</span>
          </span>
        </a>
      )}
      <time dateTime={row.date}>{asDate(row.date)}</time>
    </div>
  );
}

function VoteIcon({ choice, active }: { choice: Choice; active: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {active ? (
        <path d="m4 12 5 5L20 6" />
      ) : choice === 'unsure' ? (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.3 9a2.8 2.8 0 1 1 4.2 2.4Q12 12.3 12 14m0 3h.01" />
        </>
      ) : (
        <path
          transform={choice === 'disagree' ? 'rotate(180 12 12)' : undefined}
          d="M6 10H3v11h3m0-11v11h11a3 3 0 0 0 3-2.5l1-6A2.2 2.2 0 0 0 19 10h-5l1-4c.5-2-1-4-3-4L9 8z"
        />
      )}
    </svg>
  );
}

function Poll({ row }: { row: Forecast }) {
  const { vote, counts, choice, loading, error, local } = useVote(row.id);
  const [notice, setNotice] = useState('');
  const [shareText, setShareText] = useState('');
  const [pending, setPending] = useState(false);
  const votes = choices.reduce((sum, k) => sum + counts[k], 0);
  const closed = row.community && row.deadline && row.deadline < plainDate();
  async function cast(next: Choice) {
    setNotice('');
    setShareText('');
    setPending(true);
    try {
      await vote(next === choice ? null : next);
    } catch {
      setNotice('Vote could not be saved. Please retry.');
    } finally {
      setPending(false);
    }
  }
  async function share(includeVote: boolean) {
    const url = new URL(detail(row.id), location.origin + '/').href;
    const text = (includeVote && choice ? labels[choice] + ' · ' : '') + row.name + ' · ' + row.claim;
    setNotice('');
    setShareText('');
    try {
      if (navigator.share) await navigator.share({ title: 'Singularity Hub', text, url });
      else {
        await navigator.clipboard.writeText(text + '\n' + url);
        setNotice('Copied to clipboard.');
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) setShareText(text + '\n' + url);
    }
  }
  return (
    <div className="conversation12">
      <h4>{closed ? 'Voting closed' : 'Cast your vote'}</h4>
      <div data-poll12={row.id}>
        <div className="choices12" role="group" aria-label="Cast your vote">
          {choices.map((c) => {
            const pct = votes ? Math.round((counts[c] * 100) / votes) : 0;
            return (
              <div key={c}>
                <button
                  type="button"
                  data-choice12={c}
                  disabled={loading || pending || !!closed}
                  aria-pressed={choice === c}
                  onClick={() => cast(c)}
                >
                  <VoteIcon choice={c} active={choice === c} />
                  {labels[c]}
                </button>
                {(choice || closed) && (
                  <div className="result13" style={{ '--pct': pct + '%' } as CSSProperties}>
                    <span>
                      {pct}% · {counts[c]}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="voteCount12" aria-live="polite">
          {closed ? (
            votes + ' votes'
          ) : choice ? (
            <>
              {votes}
              {local && configured ? ' public' : ''} vote{votes !== 1 ? 's' : ''}
              {local && configured ? '' : ' including yours'} · Select again to withdraw
              {local ? ' · Your vote is saved on this device.' : ''}
            </>
          ) : error ? (
            'Vote totals unavailable.'
          ) : (
            'Vote to see the results.'
          )}
        </div>
        <div className="shares20">
          {choice && (
            <button type="button" className="share12" onClick={() => share(true)}>
              Share my vote ↗
            </button>
          )}
          <button type="button" className="neutral20" onClick={() => share(false)}>
            Share your take ↗
          </button>
        </div>
      </div>
      <div className="feedback12" role="status">
        {error && choice ? 'Vote totals unavailable.' : notice}
      </div>
      {shareText && (
        <textarea
          aria-label="Copy prediction"
          readOnly
          onFocus={(e) => e.target.select()}
          style={{ width: '100%' }}
          value={shareText}
        />
      )}
      <a className="discuss45" href={appLink('#Discussion?id=' + encodeURIComponent(row.id))}>
        <svg
          aria-hidden="true"
          width={20}
          height={20}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          viewBox="0 0 24 24"
        >
          <path d="M4 3h16q2 0 2 2v11q0 2-2 2H9l-6 4v-4q-1 0-1-2V5q0-2 2-2Z" />
          <path d="M6 9h12M6 13h7" />
        </svg>{' '}
        Discuss <span>For &amp; against</span> →
      </a>
    </div>
  );
}

function Status({ row }: { row: Forecast }) {
  const content = (
    <>
      {row.statusTitle && <b>{row.statusTitle}</b>}
      {row.id === '45' && !row.fromCMS && (
        <div className="metrics10">
          <span>
            GB200 baseline<b>100</b>
          </span>
          <span>
            Rubin target<b>10</b>
          </span>
          <span>
            NVIDIA estimate<b>≈10</b>
          </span>
          <span>
            Independent<b>Unknown</b>
          </span>
        </div>
      )}
      {row.status && <p>{row.status}</p>}
      {row.reviewed && <small>Updated {asDate(row.reviewed)}</small>}
      {row.evidence.map((item, index) => (
        <Fragment key={index}>
          {index > 0 ? ' · ' : ''}
          <a
            className="src"
            target={item.url.startsWith('#') ? undefined : '_blank'}
            rel="noopener noreferrer"
            href={item.url}
          >
            {item.label}
          </a>
        </Fragment>
      ))}
    </>
  );
  return (
    <div className="status11">
      <strong>Status</strong>
      {row.wrapped ? <div className="readout10">{content}</div> : content}
      {row.related.map((item) => (
        <div key={item.url} className="evidence12">
          <b>{item.title}</b>
          <p>{item.body}</p>
          <a
            className="src"
            target={item.url.startsWith('#') ? undefined : '_blank'}
            rel="noopener noreferrer"
            href={item.url}
          >
            {item.label}
          </a>
        </div>
      ))}
    </div>
  );
}

function Evidence({ row }: { row: Forecast }) {
  const saved = useCollection('save'),
    following = useCollection('follow');
  const link = detail(row.id);
  const kept = saved.ids.includes(link),
    tracked = following.ids.includes(link);
  const external = row.sourceHref.startsWith('http');
  const [message, setMessage] = useState('');
  async function toggle(kind: 'save' | 'follow') {
    setMessage('');
    try {
      await (kind === 'save' ? saved : following).toggle(link);
    } catch {
      setMessage('Could not save this change. Please retry.');
    }
  }
  return (
    <>
      <TimeWindow row={row} />
      <Status row={row} />
      <h4>How to measure it</h4>
      <p>{row.test}</p>
      {row.conditions && (
        <>
          <h4>Conditions</h4>
          <p>{row.conditions}</p>
        </>
      )}
      <div className="original11">
        <small>Original source</small>
        <p>
          {row.publisher} · {asDate(row.date)}
        </p>
        {row.statement && <blockquote>{row.statement}</blockquote>}
        {(Number(row.id) >= 1000 || row.fromCMS) && row.body && <p>{row.body}</p>}
        <div className="row">
          {row.sourceHref && (
            <a
              className={Number(row.id) < 1000 ? 'mainAction' : 'src'}
              href={row.sourceHref}
              target={external ? '_blank' : undefined}
              rel={external ? 'noopener noreferrer' : undefined}
            >
              {row.sourceLabel}
            </a>
          )}
          <button
            type="button"
            className="keep"
            aria-pressed={kept}
            disabled={saved.loading}
            onClick={() => toggle('save')}
          >
            {kept ? '✓ Saved' : '＋ Save'}
          </button>
          <button
            type="button"
            className="reportLink"
            onClick={() => {
              location.hash = 'Feedback?record=' + encodeURIComponent(link);
            }}
          >
            Report an inaccuracy
          </button>
        </div>
      </div>
      <div data-follow12={row.id}>
        <button
          type="button"
          className="follow12"
          aria-pressed={tracked}
          disabled={following.loading}
          onClick={() => toggle('follow')}
        >
          {tracked ? '✓ Following · Unfollow' : '+ Follow prediction'}
        </button>
        <p>
          Find followed predictions and evidence in <a href="#Saved">Saved</a>.
        </p>
      </div>
      <div role="status" className="feedback12">
        {saved.error || following.error || message}
      </div>
    </>
  );
}

function Card({
  row,
  featured = false,
  single = false,
  href,
}: {
  row: Forecast;
  featured?: boolean;
  single?: boolean;
  href?: string;
}) {
  const details = useRef<HTMLDetailsElement>(null);
  const reveal = useRef(false);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (expanded && reveal.current) details.current?.scrollIntoView({ block: 'nearest' });
    reveal.current = false;
  }, [expanded]);
  function toggle() {
    if (!details.current) return;
    reveal.current = !details.current.open;
    details.current.open = !details.current.open;
  }
  return (
    <div className="forecast11">
      <Identity row={row} />
      <small>{row.community ? 'Reader prediction' : 'Prediction · In the Hub’s own words'}</small>
      <h3>
        <button type="button" className="claim20" aria-expanded={expanded} onClick={toggle}>
          {row.claim}
        </button>
      </h3>
      {featured && row.id === '36' && (
        <div className="essay72">
          <a className="src" href={row.source} target="_blank" rel="noopener noreferrer">
            Read the essay · The Adolescence of Technology ↗
          </a>
        </div>
      )}
      <Poll row={row} />
      {(row.watch || !single) && (
        <div className="row predictionLinks">
          {row.watch && (
            <a className="src" href={row.watch}>
              Watch interview{sourceClock(row.watch)}
            </a>
          )}
          {!single && (
            <a className="src" href={href || detail(row.id)}>
              Open prediction →
            </a>
          )}
        </div>
      )}
      <details ref={details} className="evidence20" onToggle={(e) => setExpanded(e.currentTarget.open)}>
        <summary>
          <span>Status, timeline &amp; original source</span>
          <b className="expand48">
            <span>See more</span>
            <span>Show less</span>
          </b>
        </summary>
        {expanded && <Evidence row={row} />}
      </details>
    </div>
  );
}

export function ForecastCard({ id, featured = false }: { id: number | string; featured?: boolean }) {
  const { entries, loading, error } = usePublished('forecast');
  const published = entries.find((row) => row.slug === String(id));
  const row = published
    ? fromEditor(published)
    : !configured || loading || error
      ? byId.get(String(id))
      : undefined;
  return row ? <Card key={row.id} row={row} featured={featured} /> : null;
}

function TrackerTabs({ community = false }: { community?: boolean }) {
  return (
    <div className="bar50">
      <div>
        <a aria-current={community ? undefined : 'page'} href="#Forecasts">
          Archive
        </a>
        <a aria-current={community ? 'page' : undefined} href={appLink('#Readers')}>
          Community
        </a>
      </div>
      <a className="make50" href={appLink('#Predict')}>
        + Make a prediction
      </a>
    </div>
  );
}

function Subscribe() {
  return (
    <div className="post9 cta11">
      <div>
        <b>Stay up to date</b>
        <span>Choose your topics for our upcoming newsletter. It’s free.</span>
      </div>
      <a href={appLink('#Updates')}>Subscribe →</a>
    </div>
  );
}

function Discussion({ row }: { row: Forecast }) {
  const { comments, post, loading, local, error } = useDiscussion(row.id);
  const [position, side] = useState('For');
  const [body, contribute] = useState('');
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  async function send() {
    if (!body.trim() || pending) return;
    if (/https?:\/\/|www\./i.test(body)) {
      setNotice('Remove external links before posting.');
      return;
    }
    setPending(true);
    setNotice('');
    try {
      await post('[' + position + '] ' + body.trim());
      contribute('');
      setNotice(local ? 'Saved to this device.' : 'Submitted for editorial review.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to post. Please retry.');
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="desk45">
      <a href={detail(row.id)}>← Forecast</a>
      <h1>The discussion</h1>
      <div className="panel45">
        {row.portrait && <img className="miniFace" alt="" src={row.portrait} />} {row.name}
        <h2>{row.claim}</h2>
        <label id="side45">
          Make the case{' '}
          <select id="position45" value={position} onChange={(e) => side(e.target.value)}>
            <option>For</option>
            <option>Against</option>
          </select>
        </label>
        <textarea
          id="post45"
          maxLength={600}
          value={body}
          onChange={(e) => contribute(e.target.value)}
          aria-label="Contribution"
          placeholder="What evidence supports your view?"
        />
        <p>
          {local
            ? 'Saved privately on this device. Sign in to submit for review.'
            : 'Other readers see contributions after moderation.'}{' '}
          No paid posts, external links or affiliate promotions.
        </p>
        <button type="button" className="hot45" disabled={pending || !body.trim()} onClick={send}>
          {pending ? 'Saving…' : 'Post contribution'}
        </button>
        <div role="status">{error || notice}</div>
      </div>
      <div id="thread45">
        {loading ? (
          <p>Loading discussion…</p>
        ) : (
          <div className="cols45">
            {['For', 'Against'].map((key) => {
              const thread = comments.filter((c) => c.body.startsWith('[Against] ') === (key === 'Against'));
              return (
                <div key={key}>
                  <h2>
                    {key} · {thread.length}
                  </h2>
                  {thread.map((c) => (
                    <div className="panel45" key={c.id}>
                      <small>
                        {c.display_name} · {asDate(c.created_at)}
                        {c.status === 'pending' ? (local ? ' · On this device' : ' · Under review') : ''}
                      </small>
                      <p style={{ overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>
                        {c.body.replace(/^\[(For|Against)\] /, '')}
                      </p>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function PredictionAccess({ drafts }: { drafts: boolean }) {
  const { user, loading } = useAccount();
  if (loading)
    return (
      <p className="note" role="status">
        Checking your account…
      </p>
    );
  if (user || drafts || !configured) return <Compose />;
  return (
    <div className="desk45 gate51">
      <small>Singularity Hub</small>
      <h1>Make a prediction</h1>
      <p>Publish under your own name, set a deadline and see how readers vote.</p>
      <div className="access78">
        <a className="go51" href="#Account?next=Predict">
          Log in
        </a>
        <a className="go51" href="#Account?method=new&next=Predict">
          Sign up
        </a>
      </div>
      <a href="#Readers">Browse reader predictions</a>
      <a className="localDraft" href="#Predict?draft=1">
        Draft privately on this device
      </a>
    </div>
  );
}

function Compose() {
  const [form, setForm] = useState({ claim: '', author: '', criteria: '', due: '' });
  const [state, setState] = useState<'compose' | 'preview' | 'saving' | 'draft' | 'sent'>('compose');
  const [error, setError] = useState('');
  const tomorrow = new Date(Date.now() + day).toISOString().slice(0, 10);
  function preview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (
      form.claim.trim().length < 10 ||
      form.criteria.trim().length < 10 ||
      !form.author.trim() ||
      /https?:\/\/|www\./i.test(form.claim + form.criteria)
    ) {
      setError('Enter a name, at least ten characters in each text field and no promotional links.');
      return;
    }
    setError('');
    setState('preview');
  }
  async function submit() {
    if (state !== 'preview') return;
    setState('saving');
    try {
      const result = await submitPrediction({
        title: form.claim.trim(),
        summary: form.criteria.trim(),
        author: form.author.trim(),
        source_url: '',
        topic: 'Community',
        metadata: {
          community: true,
          stated_at: plainDate(),
          target_date: form.due,
          criteria: form.criteria.trim(),
        },
      });
      setState(result.local ? 'draft' : 'sent');
    } catch (err) {
      setState('preview');
      setError(err instanceof Error ? err.message : 'Unable to submit your prediction. Please retry.');
    }
  }
  return (
    <section className="desk45 community50" id="reader50">
      <a href="#Readers">← Community predictions</a>
      <h1>Make a prediction</h1>
      {state === 'compose' ? (
        <form id="compose50" onSubmit={preview}>
          <label>
            Public name
            <input
              required
              autoComplete="nickname"
              maxLength={80}
              value={form.author}
              onChange={(e) => setForm({ ...form, author: e.target.value })}
              placeholder="Byline"
            />
          </label>
          <label>
            What do you think will happen?
            <textarea
              id="claim50"
              value={form.claim}
              onChange={(e) => setForm({ ...form, claim: e.target.value })}
              rows={3}
              required
              minLength={10}
              maxLength={280}
              placeholder="By the end of 2028, at least three major phone makers will ship an offline AI assistant by default."
            />
          </label>
          <label>
            When should we check?
            <input
              id="due50"
              required
              min={tomorrow}
              type="date"
              value={form.due}
              onChange={(e) => setForm({ ...form, due: e.target.value })}
            />
          </label>
          <label>
            How will readers know if you were right?
            <textarea
              id="test50"
              value={form.criteria}
              onChange={(e) => setForm({ ...form, criteria: e.target.value })}
              rows={3}
              required
              minLength={10}
              maxLength={400}
              placeholder="Name a source, a threshold and what counts as success."
            />
          </label>
          <p>Use your own words. No promotional material or links.</p>
          <button className="hot45">Preview prediction →</button>
        </form>
      ) : (
        <div id="review50">
          <div className="paper50">
            <div className="identity50">
              <div>
                <strong>{form.author}</strong>
                <small>Reader prediction</small>
              </div>
            </div>
            <h2>{form.claim}</h2>
            <div className="line50">
              <span>{asDate(plainDate())}</span>
              <span>By {asDate(form.due)}</span>
            </div>
            <progress max={1} value={0} />
            <h3>How to check it</h3>
            <p>{form.criteria}</p>
          </div>
          {state === 'sent' || state === 'draft' ? (
            <>
              <p role="status">
                {state === 'draft'
                  ? 'Saved privately on this device. Sign in to submit for editorial review.'
                  : 'Submitted for editorial review. Your prediction will appear publicly only after approval.'}
              </p>
              <a href="#Readers?mine=1">My predictions →</a>
            </>
          ) : (
            <>
              <p>Signed-in submissions go to editorial review. Guest predictions are saved on this device.</p>
              <button type="button" disabled={state === 'saving'} onClick={() => setState('compose')}>
                Edit
              </button>
              <button type="button" className="hot45" disabled={state === 'saving'} onClick={submit}>
                {state === 'saving' ? 'Saving…' : 'Submit prediction'}
              </button>
            </>
          )}
        </div>
      )}
      {error && (
        <p id="error50" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

function Readers({
  rows,
  mine,
  totals,
}: {
  rows: Forecast[];
  mine: boolean;
  totals: Record<string, PollCounts>;
}) {
  const { submissions, loading, error, local } = useSubmissions();
  return (
    <section className="desk45 community50" id="reader50">
      <h1>Forecast tracker</h1>
      <TrackerTabs community />
      <div className="bar50">
        <h2>{mine ? 'My predictions' : 'Reader predictions'}</h2>
        <a href={mine ? '#Readers' : '#Readers?mine=1'}>{mine ? 'All predictions' : 'My predictions'} →</a>
      </div>
      {mine && (
        <p>{local ? 'Predictions saved on this device.' : 'Your submissions and their review status.'}</p>
      )}
      {mine && loading ? (
        <p>Loading predictions…</p>
      ) : mine && error ? (
        <p role="alert">{error}</p>
      ) : mine && submissions.length ? (
        submissions.map((s) => (
          <article key={s.id} className="paper50">
            <small>
              {s.author} · {asDate(s.created_at)} · {local ? 'Local draft' : s.status}
            </small>
            <h2>{s.title}</h2>
            <p>{s.summary}</p>
            {text(s.metadata?.target_date) && <small>Deadline {asDate(text(s.metadata.target_date))}</small>}
          </article>
        ))
      ) : !mine && rows.length ? (
        rows.map((row) => {
          const n = choices.reduce((sum, k) => sum + (totals[row.id]?.[k] || 0), 0);
          return (
            <a
              key={row.id}
              href={'#ReaderPrediction?id=' + encodeURIComponent(row.id)}
              className="prediction50"
            >
              <small>
                {row.name} · {asDate(row.date)}
              </small>
              <h3>{row.claim} →</h3>
              <small>
                {row.deadline ? 'Deadline ' + asDate(row.deadline) + ' · ' : ''}
                {n} vote{n === 1 ? '' : 's'}
              </small>
            </a>
          );
        })
      ) : (
        <div className="paper50">
          <h2>What do you see coming?</h2>
          <p>
            Make a claim, set a deadline and tell readers how to check it. They can vote and make the case for
            or against.
          </p>
          <a href="#Predict" className="make50">
            Make a prediction →
          </a>
        </div>
      )}
    </section>
  );
}

function spice(poll?: PollCounts) {
  const n = (poll?.agree || 0) + (poll?.disagree || 0);
  return n >= 10 && poll
    ? { score: (200 * Math.min(poll.agree, poll.disagree)) / n, tied: n }
    : { score: -1, tied: 0 };
}

function horizon(row: Forecast) {
  if (!row.deadline) return horizonOptions[0];
  const distance = (Date.parse(row.deadline) - Date.parse(row.date)) / day;
  return horizonOptions[distance <= 366 ? 1 : distance <= 1827 ? 2 : 3];
}

const unique = (items: string[]) =>
  [...new Set(items.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'en'));
function Filter({
  name,
  label,
  values,
  params,
}: {
  name: string;
  label: string;
  values: string[];
  params: URLSearchParams;
}) {
  return (
    <select
      aria-label={label}
      data-filter28={name}
      value={params.get(name) || ''}
      onChange={(e) => {
        const next = new URLSearchParams(params);
        next.delete('pick');
        e.target.value ? next.set(name, e.target.value) : next.delete(name);
        location.hash = 'Forecasts' + (next.size ? '?' + next : '');
      }}
    >
      <option value="">{label}</option>
      {values.map((value) => (
        <option key={value}>{value}</option>
      ))}
    </select>
  );
}

// The supplemental profile records have free-form subjects, not editorial
// idea tags. Keep their subjects searchable without adding them to the menu.
const ideaTags = (row: Forecast) => (!row.fromCMS && Number(row.id) >= 1000 ? [] : row.topics);

function filterForecasts(rows: Forecast[], params: URLSearchParams, totals: Record<string, PollCounts>) {
  const read = (key: string) => params.get(key) || '';
  const spicy = read('order') === 'Spiciest';
  const list = read('view') === 'list';
  const methods = [...new Set([...options.filters.idea, ...unique(rows.flatMap(ideaTags))])];
  const idea = read('idea') || (methods.includes(read('filter')) ? read('filter') : '');
  const person = methods.includes(read('filter')) ? '' : read('filter');
  const keywords = read('q').trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const filtered = rows.filter((r) => {
    if (
      (person && r.name !== person) ||
      (idea && !ideaTags(r).includes(idea)) ||
      !r.date.startsWith(read('year'))
    )
      return false;
    if (read('horizon') && read('horizon') !== horizon(r)) return false;
    if (read('status') && (r.outcome || 'pending') !== read('status')) return false;
    const haystack = [r.name, r.claim, r.body, r.publisher, ...r.topics].join(' ').toLocaleLowerCase();
    return keywords.every((k) => haystack.includes(k));
  });
  filtered.sort((a, b) => {
    if (spicy) {
      const left = spice(totals[a.id]),
        right = spice(totals[b.id]);
      if (left.score !== right.score || left.tied !== right.tied)
        return right.score - left.score || right.tied - left.tied;
    }
    const order = a.date.localeCompare(b.date);
    return read('order') === 'Oldest first' ? order : -order;
  });
  return { filtered, methods, idea, spicy, list };
}

function Tracker({
  rows,
  params,
  totals,
}: {
  rows: Forecast[];
  params: URLSearchParams;
  totals: Record<string, PollCounts>;
}) {
  const current = useRef<HTMLDivElement>(null);
  const deck = useRef<HTMLDivElement>(null);
  const read = (key: string) => params.get(key) || '';
  const { filtered, methods, idea, spicy, list } = filterForecasts(rows, params, totals);
  const horizonFilter = read('horizon');
  const statusFilter = read('status');
  const [more, setMore] = useState(!!(horizonFilter || statusFilter));
  useEffect(() => {
    // Reveal active filters on a deep link or history traversal, but keep the
    // panel open while a reader clears or combines individual filters.
    if (horizonFilter || statusFilter) setMore(true);
  }, [horizonFilter, statusFilter]);
  const count = filtered.length;
  const index = Math.max(
    0,
    filtered.findIndex((r) => r.id === read('pick')),
  );
  const selected = filtered[index];
  const query = params.toString();
  const context = new URLSearchParams(query);
  context.delete('pick');
  context.delete('id');
  const suffix = context.size ? '&' + context : '';
  function turn(step: number) {
    if (count < 2) return;
    const next = new URLSearchParams(query);
    const target = filtered[(index + count + step) % count];
    next.set('pick', target.id);
    if (!step) {
      if (list) next.delete('view');
      else next.set('view', 'list');
    }
    // Replace the current page in browser history for arrow navigation.
    const before = location.href;
    history.replaceState(history.state, '', '#Forecasts?' + next);
    dispatchEvent(new HashChangeEvent('hashchange', { oldURL: before, newURL: location.href }));
  }
  useEffect(() => {
    if (list || count < 2) return;
    const handle = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.metaKey ||
        (e.target instanceof Element && e.target.closest('input,textarea,select,dialog,[contenteditable]')) ||
        document.querySelector('#morePanel:not([hidden]),dialog[open]')
      )
        return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        turn(e.key === 'ArrowLeft' ? -1 : 1);
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  });
  useEffect(() => {
    if (list && index > 0 && current.current) {
      // Account for the sticky navigation, including the shorter list toolbar.
      const height = deck.current?.querySelector('.nav19')?.getBoundingClientRect().height || 0;
      window.scrollBy({ top: current.current.getBoundingClientRect().top - height, behavior: 'instant' });
    } else if (deck.current && deck.current.getBoundingClientRect().top < 0)
      deck.current.scrollIntoView({ block: 'start' });
  }, [list, index]);
  const fields = [
    ['filter', 'All people', unique(rows.map((r) => r.name))],
    ['idea', 'All ideas', methods],
    [
      'year',
      'All years',
      unique([...options.filters.year, ...rows.map((r) => r.date.slice(0, 4))]).reverse(),
    ],
    ['order', 'Newest first', options.filters.order],
  ] as const;
  const hasRank = filtered.some((row) => spice(totals[row.id]).score >= 0);
  const normalized = new URLSearchParams(params);
  if (idea && !read('idea')) {
    normalized.delete('filter');
    normalized.set('idea', idea);
  }
  return (
    <>
      <div className="tracker19">
        <h2>Forecast tracker</h2>
        <TrackerTabs />
        <div id="updates12" />
        <p className="note">Status last reviewed December 26, 2026.</p>
        <div className="row">
          {fields.map(([key, label, values]) => (
            <Filter key={key} name={key} label={label} values={values} params={normalized} />
          ))}
          <a className="src resetControl" href="#Forecasts" onClick={() => setMore(false)}>
            Reset
          </a>
          <button
            type="button"
            className="src resetControl"
            aria-expanded={more}
            aria-controls="advancedForecasts"
            onClick={() => setMore(!more)}
          >
            {more ? 'Fewer filters' : 'More filters'}
          </button>
        </div>
        {more && (
          <div id="advancedForecasts" className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
            <Filter name="horizon" label="All time horizons" values={horizonOptions} params={normalized} />
            <select
              aria-label="All outcomes"
              value={read('status')}
              onChange={(e) => {
                const next = new URLSearchParams(normalized);
                next.delete('pick');
                if (e.target.value) next.set('status', e.target.value);
                else next.delete('status');
                location.hash = 'Forecasts' + (next.size ? '?' + next : '');
              }}
            >
              <option value="">All outcomes</option>
              {Object.entries(outcomes).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        )}
        {spicy && count > 0 && (
          <section className="spiceGuide">
            <p id="spiceNote" role="status">
              {hasRank
                ? 'Ranked by disagreement. Predictions with fewer than 10 votes taking a side follow in date order.'
                : 'No prediction here has 10 Agree or Disagree votes yet. Showing newest first.'}
            </p>
            <details>
              <summary>How is spice measured?</summary>
              <p>
                A 50/50 split scores 100. A 75/25 split scores 50. We double the smaller share of Agree and
                Disagree votes, excluding Unsure. Ranking starts at 10 votes taking a side. Ties favor more
                votes, then newer predictions. The score measures disagreement. It says nothing about
                accuracy.
              </p>
            </details>
          </section>
        )}
        {!count ? (
          <p>
            No predictions match these filters.{' '}
            <a className="src" href="#Forecasts" onClick={() => setMore(false)}>
              Clear filters
            </a>
          </p>
        ) : (
          <div id="deck19" data-all={String(list)} ref={deck}>
            {count > 1 && (
              <div className="nav19">
                <div className="turn19" hidden={list}>
                  <button type="button" aria-label="Previous prediction" onClick={() => turn(-1)}>
                    ← Previous
                  </button>
                  <strong role="status">
                    Prediction {index + 1} of {count}
                  </strong>
                  <button type="button" aria-label="Next prediction" onClick={() => turn(1)}>
                    Next →
                  </button>
                </div>
                <button className="toggle19" type="button" onClick={() => turn(0)}>
                  {list ? 'One at a time' : 'View all ' + count}
                </button>
              </div>
            )}
            {(list ? filtered : [selected]).map((row) => {
              const { score, tied } = spice(totals[row.id]);
              return (
                <div key={row.id} data-card19={row.id} ref={row === selected ? current : undefined}>
                  {spicy && score >= 0 && (
                    <strong className="spiceScore">
                      Spice {Math.round(score)} / 100 · {tied} votes taking a side
                    </strong>
                  )}
                  <Card row={row} href={detail(row.id) + suffix} />
                </div>
              );
            })}
          </div>
        )}
      </div>
      <Subscribe />
      <div className="secondary">
        <a href="#Research">Research</a>
        <a href="#Archive">Notes</a>
        <a href="#Method">Method</a>
      </div>
    </>
  );
}

export default function Forecasts({ route }: { route: string }) {
  const [page, query] = route.split('?');
  const params = new URLSearchParams(query);
  const id = params.get('id');
  const { entries, loading, error } = usePublished('forecast');
  const { totals } = usePollTotals();
  const records = new Map<string, Forecast>(configured && !loading && !error ? [] : byId);
  for (const entry of entries) records.set(entry.slug, fromEditor(entry));
  const all = Array.from(records.values()).sort((a, b) => b.date.localeCompare(a.date));
  const community = all.filter((r) => r.community);
  const editorial = all.filter((r) => !r.community);
  if (page === 'Readers') return <Readers rows={community} mine={params.has('mine')} totals={totals} />;
  if (page === 'Predict') return <PredictionAccess drafts={params.get('draft') === '1'} />;
  if (page === 'Forecasts') return <Tracker rows={editorial} params={params} totals={totals} />;
  const row = records.get(id || '');
  if (!row)
    return (
      <div className="story">
        <a className="src" href="#Forecasts">
          ← Forecast tracker
        </a>
        <p>{loading ? 'Loading prediction…' : error || 'Prediction unavailable.'}</p>
      </div>
    );
  if (page === 'Discussion') return <Discussion key={row.id} row={row} />;
  const context = new URLSearchParams(params);
  context.delete('id');
  const filtered = filterForecasts(editorial, context, totals).filtered;
  const scoped = !row.community && context.size > 0 && filtered.includes(row);
  const list = row.community ? community : scoped ? filtered : editorial;
  const suffix = scoped ? '&' + context : '';
  const back = row.community
    ? '#Readers'
    : scoped
      ? '#Forecasts?' + context + '&pick=' + encodeURIComponent(row.id)
      : '#Forecasts?pick=' + encodeURIComponent(row.id);
  const index = list.indexOf(row);
  const previous = list[(index + list.length - 1) % list.length],
    next = list[(index + 1) % list.length];
  return (
    <>
      <div className="story">
        <a className="src" href={back}>
          ← {row.community ? 'Reader predictions' : 'Forecast tracker'}
        </a>
        {list.length > 1 && (
          <div className="turn19">
            <a href={detail(previous.id) + suffix}>← Previous</a>
            <strong>
              Prediction {index + 1} of {list.length}
            </strong>
            <a href={detail(next.id) + suffix}>Next →</a>
          </div>
        )}
        <Card key={row.id} row={row} single />
      </div>
      <Subscribe />
      {!row.community && (
        <div className="archiveInvitation">
          <span>Found something worth paying for?</span>{' '}
          <a href={appLink('#Contribute')}>Support Singularity Hub →</a>
        </div>
      )}
    </>
  );
}
