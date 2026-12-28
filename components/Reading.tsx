'use client';
import { useRef, useState } from 'react';
import { useCollection, usePublished } from '@/lib/backend';
import calendar from '@/data/days.json';
import daily from '@/data/daily.json';
import feed from '@/data/feed.json';
import search from '@/data/knowledge-search.json';
import forecasts from '@/data/forecasts.json';
import episodes from '@/data/episodes.json';
import books from '@/data/books.json';
import { CTA, date, person, Pic, Save } from './Common';

const days = calendar as Record<string, string[][]>;
const dates = Object.keys(days).sort().reverse();
const groups = [...new Set(dates.map((d) => d.slice(0, 7)))];
const tabs = [
  'All',
  'Latest',
  'Following',
  'Interviews',
  'On X',
  'Writing',
  'Ideas',
  'Forecasts',
  'Releases',
  'Community',
];
const external = { target: '_blank', rel: 'noopener noreferrer' };
const destinations = new Map<string, string>([
  ...search.map((x) => [x.href, x.title] as [string, string]),
  ...feed.map((x) => [x.href, x.title] as [string, string]),
  ...forecasts.map((x) => ['#Prediction?id=' + x.id, x.claim] as [string, string]),
  ...episodes.map((x) => ['#Episode?v=' + x.id, x.title] as [string, string]),
  ...books.map((x) => ['#Book?id=' + x.id, x.title] as [string, string]),
]);
function safe(href: string) {
  return /^(#|https?:\/\/)/.test(href) ? href : '#Home';
}
function Today({ day }: { day: string }) {
  const current = dates.includes(day) ? day : dates[0];
  const index = dates.indexOf(current);
  const rows = days[current];
  const [month, pick] = useState(current.slice(0, 7));
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <div className="hub44">
        <div className="eyebrow44">Singularity Hub</div>
        <h1>Today in AI</h1>
        <div className="top44">
          <div>
            <strong>{date(current)}</strong> · {rows.length} records
          </div>
          <a className="src" href="#CatchUp">
            Since you were away →
          </a>
        </div>
        <div className="tabs44">
          {dates[index + 1] && (
            <a className="src" href={'#Today?day=' + dates[index + 1]}>
              ← Earlier
            </a>
          )}
          <button id="dayPreview" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
            <svg viewBox="0 0 24 24" height="18" width="18" fill="none" stroke="currentColor" aria-hidden>
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M3 10h18M7 2v6M17 2v6" />
            </svg>
            {date(current)} <span aria-hidden>⌄</span>
          </button>
          <dialog className="hubPicker" aria-labelledby="pickTitle" ref={dialog}>
            <div className="row between">
              <h3 id="pickTitle">Choose a date</h3>
              <button onClick={() => dialog.current?.close()}>Close</button>
            </div>
            <select aria-label="Month" value={month} onChange={(e) => pick(e.target.value)}>
              {groups.map((m) => (
                <option key={m} value={m}>
                  {new Date(m + '-01T12:00:00Z').toLocaleDateString('en-US', {
                    month: 'long',
                    year: 'numeric',
                    timeZone: 'UTC',
                  })}
                </option>
              ))}
            </select>
            <div className="hubActions">
              {dates
                .filter((d) => d.startsWith(month))
                .reverse()
                .map((d) => (
                  <button
                    key={d}
                    aria-pressed={d === current}
                    onClick={() => {
                      dialog.current?.close();
                      location.hash = 'Today?day=' + d;
                    }}
                  >
                    {d.slice(8)}
                  </button>
                ))}
            </div>
            <p className="note">Only dates with records appear.</p>
          </dialog>
          {index > 0 && (
            <a className="src" href={'#Today?day=' + dates[index - 1]}>
              Later →
            </a>
          )}
        </div>
        {day !== current && day && (
          <p className="note">No records for that day. Showing the most recent edition.</p>
        )}
        <div className="edReview">
          {rows.map(([n, title, url, kind], i) => {
            const note = index === 0 ? daily.find((x) => x[0] === title) : undefined;
            const profile = destinations.has(person(n));
            return (
              <article className="edRow" key={i}>
                <div className="edWhen">
                  <b>{kind}</b>
                  {profile ? (
                    <a className="dialogueProfile" href={person(n)}>
                      <Pic name={n} />
                      {n}
                    </a>
                  ) : (
                    <span>{n}</span>
                  )}
                </div>
                <div className="edStory">
                  <h2>{title}</h2>
                  {note && (
                    <>
                      <p>{note[1]}</p>
                      <p>
                        <strong>What to watch</strong> {note[2]}
                      </p>
                    </>
                  )}
                  <a className="edRef dayAction" href={url} {...external}>
                    {kind === 'Interview'
                      ? 'Watch this'
                      : kind === 'Post'
                        ? 'Read the post'
                        : 'Original source'}{' '}
                    ↗
                  </a>
                </div>
              </article>
            );
          })}
        </div>
        <div className="path21">
          {[
            ['People', 'People'],
            ['People?section=Discussions', 'Discussions'],
            ['People?section=Companies', 'Companies'],
            ['People?section=Moves', 'Departures & moves'],
            ['Library?view=books', 'Books'],
          ].map(([to, label]) => (
            <a className="foot21" key={to} href={'#' + to}>
              {label} →
            </a>
          ))}
        </div>
        <p className="note">Archive through {date(dates[0])}. Dates reflect the original sources.</p>
      </div>
      <CTA />
    </>
  );
}
function Saved({ view }: { view: string }) {
  const saved = useCollection('save'),
    following = useCollection('follow'),
    thinking = useCollection('think');
  const target = view === 'following' ? following : view === 'thinking' ? thinking : saved;
  const [term, set] = useState('');
  const label = (id: string) => destinations.get(id) || id.replace(/^#/, '').replaceAll('+', ' ');
  const list = target.ids.filter((id) => label(id).toLowerCase().includes(term.toLowerCase()));
  return (
    <div className="desk45 saved82">
      <h1>Saved</h1>
      <nav className="ideaNav">
        {[
          ['', 'All saved'],
          ['ideas', 'Ideas'],
          ['following', 'Following'],
          ['thinking', 'Thought-provoking'],
        ].map(([k, title]) => (
          <a
            key={k}
            aria-current={k === view ? 'page' : undefined}
            href={'#Saved' + (k ? '?view=' + k : '')}
          >
            {title}
          </a>
        ))}
      </nav>
      <div className="hubStack">
        <label>
          Filter your list
          <input type="search" value={term} onChange={(e) => set(e.target.value)} />
        </label>
      </div>
      {target.loading ? (
        <p>Loading your list…</p>
      ) : !list.length ? (
        <p>
          {term ? 'No matching items.' : 'Your list is empty.'}{' '}
          <a className="src" href="#Ideas">
            Explore ideas →
          </a>
        </p>
      ) : (
        list.map((id) => (
          <div className="hubNote" key={id}>
            <h3>
              <a href={safe(id)} {...(id.startsWith('http') ? external : {})}>
                {label(id)}
              </a>
            </h3>
            <button className="keep" onClick={() => void target.toggle(id)}>
              {view === 'following' ? 'Unfollow' : 'Remove'}
            </button>
          </div>
        ))
      )}
      {target.local && (
        <p className="note">
          Saved on this device.{' '}
          <a className="src" href="#Account">
            Sign in for a synced list →
          </a>
        </p>
      )}
    </div>
  );
}
export function AlertCount() {
  const read = useCollection('read'),
    following = useCollection('follow');
  const latest = feed[0].date;
  const count = read.ids.some((id) => id.startsWith('through/') && id.substring(8) >= latest)
    ? 0
    : feed.filter(
        (r) =>
          r.date === latest &&
          (following.ids.includes(r.href) || r.people.some((n) => following.ids.includes(person(n)))),
      ).length;
  return (
    <sup id="bell45" hidden={!count}>
      {count || ''}
    </sup>
  );
}
function Feed({ q, inbox }: { q: URLSearchParams; inbox: boolean }) {
  const read = useCollection('read'),
    follow = useCollection('follow'),
    alerts = useCollection('alert'),
    { entries } = usePublished();
  const [tab, select] = useState(q.get('tab') || 'All'),
    [limit, more] = useState(30),
    [all, showAll] = useState(q.has('all')),
    [term, filter] = useState('');
  const published = entries
    .filter((e) => e.kind === 'edition' || e.metadata?.community === true)
    .map((e) => ({
      key: 'edition/' + e.slug,
      date: e.published_at?.slice(0, 10) || '',
      people: e.author ? [e.author] : [],
      title: e.title,
      href: '#Edition/' + e.slug,
      label: e.topic || 'Editorial',
      section: 'Community',
    }));
  const rows = [...published, ...feed].sort((a, b) => b.date.localeCompare(a.date));
  const marker = 'through/' + rows[0].date;
  const caught = read.ids.includes(marker);
  const watching = (r: (typeof rows)[number]) =>
    follow.ids.includes(r.href) || r.people.some((n) => follow.ids.includes(person(n)));
  const matches = rows.filter(
    (r) =>
      (!inbox || watching(r) || r.section === 'Community') &&
      (tab === 'All' || (tab === 'Following' ? watching(r) : r.section === tab)) &&
      (!term || [r.title, r.label, ...r.people].join(' ').toLowerCase().includes(term.toLowerCase())) &&
      (all || !caught),
  );
  const page = matches.slice(0, limit);
  const active = alerts.ids.includes('followed');
  return (
    <div className="hub44">
      <div className="eyebrow44">Singularity Hub</div>
      <h1>{inbox ? 'Notifications' : 'Since you were away'}</h1>
      <div id="summary44">
        <div className="top44">
          <div>
            {caught
              ? 'You’re caught up through ' + date(rows[0].date) + '.'
              : inbox
                ? 'Updates from the people and forecasts you follow.'
                : 'Browse the latest entries. Mark all caught up to start tracking changes.'}
          </div>
          <button
            className="solid"
            disabled={caught || read.loading}
            onClick={() => void read.toggle(marker)}
          >
            Mark all caught up
          </button>
        </div>
      </div>
      <div id="bar44">
        {!inbox && (
          <div className="tabs44">
            {tabs.map((t) => (
              <button
                key={t}
                aria-pressed={tab === t}
                onClick={() => {
                  select(t);
                  more(30);
                }}
              >
                {t}
              </button>
            ))}
          </div>
        )}
        <div className="opts44">
          <a href={inbox ? '#CatchUp' : '#Inbox'}>{inbox ? 'All activity' : 'Notifications'}</a>{' '}
          <a href="#Saved?view=following">Manage follows →</a>
        </div>
      </div>
      <div id="results44">
        <div className="hubActions">
          <h2>{inbox ? 'Following' : 'Latest entries'}</h2>
          {caught && (
            <button className="src" onClick={() => showAll(!all)}>
              {all ? 'Show new only' : 'Show all entries'}
            </button>
          )}
        </div>
        {inbox && (
          <label>
            <input type="checkbox" checked={active} onChange={() => void alerts.toggle('followed')} /> Show
            unread updates in the navigation
          </label>
        )}
        <div className="hubActions">
          <input
            type="search"
            placeholder="Filter updates"
            aria-label="Filter updates"
            value={term}
            onChange={(e) => filter(e.target.value)}
          />
        </div>
        {!matches.length && (
          <p>
            {caught && !all
              ? 'No new updates.'
              : inbox || tab === 'Following'
                ? 'Follow a person or prediction to see their updates.'
                : 'No matching updates.'}{' '}
            <a href="#People" className="src">
              Explore people →
            </a>
          </p>
        )}
        {[...new Set(page.map((x) => x.date))].map((d) => (
          <div className="day44" key={d}>
            <time>{date(d)}</time>
            <div>
              {page
                .filter((r) => r.date === d)
                .map((r, i) => (
                  <a
                    key={i}
                    href={safe(r.href)}
                    {...(r.href.startsWith('http') ? external : {})}
                    className="item44"
                  >
                    <div className="portraits44">
                      {r.people.slice(0, 2).map((n) => (
                        <Pic key={n} name={n} />
                      ))}
                    </div>
                    <div>
                      <small>{[r.people.join(', '), r.label].filter(Boolean).join(' · ')}</small>
                      <h3>{r.title}</h3>
                    </div>
                    <span>{r.href.startsWith('http') ? 'Source ↗' : 'Read →'}</span>
                  </a>
                ))}
            </div>
          </div>
        ))}
        {matches.length > limit && (
          <button className="mainAction" onClick={() => more(limit + 30)}>
            Show more
          </button>
        )}
      </div>
    </div>
  );
}
export default function Reading({ route }: { route: string }) {
  const [page, query] = route.split('?'),
    q = new URLSearchParams(query);
  if (page === 'Saved') return <Saved view={q.get('view') || ''} />;
  if (page === 'Today') return <Today day={q.get('day') || ''} />;
  return <Feed q={q} inbox={page === 'Inbox'} />;
}
