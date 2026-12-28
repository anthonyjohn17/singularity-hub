'use client';
import { useRef, useState } from 'react';
import { useCollection, usePublished } from '@/lib/backend';
import calendar from '@/data/days.json';
import daily from '@/data/daily.json';
import discussions from '@/data/knowledge-discussions.json';
import feed from '@/data/feed.json';
import search from '@/data/knowledge-search.json';
import forecasts from '@/data/forecasts.json';
import episodes from '@/data/episodes.json';
import books from '@/data/books.json';
import { CTA, date, person, Pic, logo } from './Common';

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
const shift = (s: string, delta: number) =>
  new Date(Date.parse(s + 'T00:00:00Z') + 86400000 * delta).toISOString().slice(0, 10);
const latest = dates[0];
const monday = shift(latest, -((new Date(latest).getUTCDay() + 6) % 7));
const previousMonth = shift(latest.slice(0, 7) + '-01', -1);
const presets: Record<string, string[]> = {
  'Last 7 days': [shift(latest, -6), latest],
  'Last 30 days': [shift(latest, -29), latest],
  'Last week': [shift(monday, -7), shift(monday, -1)],
  'Last month': [previousMonth.slice(0, 7) + '-01', previousMonth],
};
const years = [...new Set(groups.map((m) => m.slice(0, 4)))];
function DatePicker({ day, end = '' }: { day: string; end?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [month, pick] = useState(day.slice(0, 7));
  const [range, choose] = useState(!!end);
  const [first, start] = useState(day);
  const [last, finish] = useState(end);
  const [year, m] = month.split('-').map(Number);
  const offset = new Date(Date.UTC(year, m - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(year, m, 0)).getUTCDate();
  const records = dates
    .filter((d) => d >= first && d <= last)
    .reduce((total, d) => total + days[d].length, 0);
  const months = range
    ? years
        .flatMap((y) => Array.from({ length: 12 }, (_, i) => y + '-' + String(12 - i).padStart(2, '0')))
        .filter((t) => t >= groups[groups.length - 1] && t <= groups[0])
    : groups;
  const position = months.indexOf(month);
  const navigate = (a: string, b?: string) => {
    dialog.current?.close();
    location.hash = 'Today?' + (b ? 'from=' + a + '&to=' + b : 'day=' + a);
  };
  const select = (s: string) => {
    if (!range) return navigate(s);
    if (!first || last) {
      start(s);
      finish('');
    } else {
      start(s < first ? s : first);
      finish(s < first ? first : s);
    }
  };
  const setRange = (r: boolean) => {
    choose(r);
    start(r ? '' : day);
    finish('');
    if (!r && !groups.includes(month)) pick(day.slice(0, 7));
  };
  return (
    <>
      <button
        id="dayPreview"
        aria-haspopup="dialog"
        onClick={() => {
          choose(!!end);
          pick(day.slice(0, 7));
          start(day);
          finish(end);
          dialog.current?.showModal();
        }}
      >
        <svg viewBox="0 0 24 24" height="18" width="18" fill="none" stroke="currentColor" aria-hidden>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M3 10h18M7 2v6M17 2v6" />
        </svg>
        {date(day)}
        {end && ' – ' + date(end)} <span aria-hidden>⌄</span>
      </button>
      <dialog ref={dialog} id="issuePicker" aria-labelledby="pickTitle">
        <div className="issueBar">
          <b id="pickTitle">Daily archive</b>
          <button data-closeissue="" aria-label="Close calendar" onClick={() => dialog.current?.close()}>
            ×
          </button>
        </div>
        <div className="issueModes">
          <button aria-pressed={!range} onClick={() => setRange(false)}>
            Single date
          </button>
          <button aria-pressed={range} onClick={() => setRange(true)}>
            Date range
          </button>
        </div>
        <div className="issueQuick">
          {Object.entries(presets).map(([label, [a, b]]) => (
            <button key={label} onClick={() => navigate(a, b)}>
              {label}
            </button>
          ))}
        </div>
        <div className="issueBar">
          <button
            data-shift="1"
            aria-label="Previous month"
            disabled={!months[position + 1]}
            onClick={() => pick(months[position + 1])}
          >
            ←
          </button>
          <select aria-label="Month" value={month} onChange={(e) => pick(e.target.value)}>
            {months
              .filter((t) => t.startsWith(String(year)))
              .reverse()
              .map((t) => (
                <option key={t} value={t}>
                  {new Date(t + '-01T12:00:00Z').toLocaleDateString('en-US', {
                    month: 'long',
                    timeZone: 'UTC',
                  })}
                </option>
              ))}
          </select>
          <select
            aria-label="Year"
            value={year}
            onChange={(e) => {
              const value = e.target.value;
              const target = value + month.slice(4);
              pick(months.includes(target) ? target : months.find((d) => d.startsWith(value)) || month);
            }}
          >
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
          <button
            data-shift="-1"
            aria-label="Next month"
            disabled={!months[position - 1]}
            onClick={() => pick(months[position - 1])}
          >
            →
          </button>
        </div>
        <div className="issueGrid">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
            <small key={d}>{d}</small>
          ))}
          {Array.from({ length: offset }, (_, i) => (
            <span key={'empty' + i} />
          ))}
          {Array.from({ length: count }, (_, i) => {
            const d = month + '-' + String(i + 1).padStart(2, '0'),
              n = days[d]?.length || 0;
            return n || (range && d >= dates[dates.length - 1] && d <= latest) ? (
              <button
                key={d}
                aria-label={date(d) + ', ' + n + ' updates'}
                aria-current={first === d || last === d ? 'date' : undefined}
                className={(n ? 'hasIssue ' : '') + (first < d && last > d ? 'inside' : '')}
                onClick={() => select(d)}
              >
                {i + 1}
              </button>
            ) : (
              <span key={d}>{i + 1}</span>
            );
          })}
        </div>
        {range && (
          <div className="rangeFoot">
            <div aria-live="polite">
              {!first
                ? 'Choose a start date'
                : !last
                  ? date(first) + ' · Choose an end date'
                  : date(first) + ' – ' + date(last)}
            </div>
            <button data-apply="" disabled={!records} onClick={() => navigate(first, last)}>
              {records
                ? 'Show records (' + records + ')'
                : last
                  ? 'No records in this range'
                  : 'Show records'}
            </button>
          </div>
        )}
        <div className="issueBar">
          <small>● Dates with records</small>
          <button onClick={() => navigate(latest)}>Latest →</button>
        </div>
      </dialog>
    </>
  );
}
function WindowArchive({ from, to, page }: { from: string; to: string; page: number }) {
  const results = dates.filter((d) => d >= from && d <= to);
  const limit = 30;
  const index = Math.min(Math.max(0, page), Math.max(0, Math.ceil(results.length / limit) - 1));
  const url = '#Today?from=' + from + '&to=' + to + '&page=';
  return (
    <div className="hub44">
      <div className="eyebrow44">Singularity Hub</div>
      <h1>Today in AI</h1>
      <div className="top44">
        <div>
          {results.reduce((n, d) => n + days[d].length, 0)} records on {results.length} dates · Newest first
        </div>
        <a className="src" href="#Today">
          Latest edition →
        </a>
      </div>
      <div className="tabs44">
        <DatePicker day={from} end={to} />
      </div>
      {!results.length && <p role="status">No records in this range.</p>}
      {results.slice(index * limit, (index + 1) * limit).map((d) => (
        <div className="day44" key={d}>
          <time>
            <a href={'#Today?day=' + d}>{date(d)} ↗</a>
          </time>
          <div>
            {days[d].map(([n, title, href, kind], i) => (
              <a key={i} className="item44" href={safe(href)} {...(href.startsWith('http') ? external : {})}>
                <div className="portraits44">{destinations.has(person(n)) && <Pic name={n} />}</div>
                <div>
                  <small>
                    {href.startsWith('https://x.com/') && (
                      <span className="xStamp" aria-hidden dangerouslySetInnerHTML={{ __html: logo('x') }} />
                    )}
                    {n} · {kind}
                  </small>
                  <h3>{title}</h3>
                </div>
                <span className="dayAction">
                  {href.startsWith('https://x.com/')
                    ? 'Read the post ↗'
                    : /^https:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)\//.test(href)
                      ? 'Watch this ↗'
                      : 'Read source ↗'}
                </span>
              </a>
            ))}
          </div>
        </div>
      ))}
      <div className="tabs44">
        {index > 0 && (
          <a className="src" href={url + (index - 1)}>
            ← Newer
          </a>
        )}
        {(index + 1) * limit < results.length && (
          <a className="src" href={url + (index + 1)}>
            Older →
          </a>
        )}
      </div>
    </div>
  );
}
function reminder() {
  const now = new Date(),
    tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const start =
    String(tomorrow.getFullYear()) +
    String(tomorrow.getMonth() + 1).padStart(2, '0') +
    String(tomorrow.getDate()).padStart(2, '0');
  const link = new URL('#Today', location.href);
  link.search = '';
  return (
    'data:text/calendar;charset=utf-8,' +
    encodeURIComponent(
      [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Singularity Hub//Daily Reading//EN',
        'BEGIN:VEVENT',
        'UID:morning-reading@singularity-hub.vercel.app',
        'DTSTAMP:' +
          now
            .toISOString()
            .replace(/[-:]/g, '')
            .replace(/\.\d+Z/, 'Z'),
        'DTSTART:' + start + 'T090000',
        'DURATION:PT5M',
        'RRULE:FREQ=DAILY',
        'SUMMARY:Read Singularity Hub',
        'URL:' + link.href,
        'DESCRIPTION:Check the Hub for new ideas and interviews.',
        'BEGIN:VALARM',
        'TRIGGER:PT0S',
        'ACTION:DISPLAY',
        'DESCRIPTION:Read Singularity Hub',
        'END:VALARM',
        'END:VEVENT',
        'END:VCALENDAR',
        '',
      ].join('\r\n'),
    )
  );
}

function Today({ day }: { day: string }) {
  const current = dates.includes(day) ? day : dates[0];
  const index = dates.indexOf(current);
  const rows = days[current];
  const read = useCollection('read');
  const marker = 'daily/' + current;
  const marked = read.ids.some((id) => id.startsWith('daily/') && id.slice(6) >= current);
  const related = discussions.threads
    .filter((t) => t.speakers.some((n) => rows.some((row) => row[0] === n)))
    .sort((a, b) => a.id - b.id)
    .slice(0, 2);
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
          <DatePicker day={current} />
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
            const time = Number(url.match(/[?&]t=(\d+)/)?.[1] || 0);
            if (kind === 'Publisher headline')
              return (
                <a key={i} className="item44" href={url} {...external}>
                  <div className="portraits44" />
                  <div>
                    <small>
                      {n} · {kind}
                    </small>
                    <h3>{title}</h3>
                  </div>
                  <span className="dayAction">Read source ↗</span>
                </a>
              );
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
                      ? 'Watch this' +
                        (time ? ' · ' + Math.floor(time / 60) + ':' + String(time % 60).padStart(2, '0') : '')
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
        {!!related.length && (
          <>
            <h2>Related discussions</h2>
            {related.map((t) => (
              <a key={t.id} className="item44" href={'#Conversation?id=' + t.id}>
                <div className="portraits44">
                  {t.speakers.slice(0, 2).map((n) => (
                    <Pic key={n} name={n} />
                  ))}
                </div>
                <div>
                  <small>
                    {t.speakers.slice(0, 2).join(' & ')} · {t.label} · {t.speakers.length} contributors
                  </small>
                  <h3>{t.title}</h3>
                </div>
                <span>Read →</span>
              </a>
            ))}
          </>
        )}
        <div className="tabs44">
          <button
            aria-pressed={marked}
            onClick={() => void read.toggle(marker)}
            disabled={read.loading || marked}
          >
            {marked ? 'Read through ' : 'Mark read through '}
            {date(current)}
          </button>
          <span className="note">{read.local ? 'Saved in this browser' : 'Saved to your account'}</span>
        </div>
        {read.error && <p role="alert">{read.error}</p>}
        <h2>Make it a morning read</h2>
        <p className="note">
          Check back each morning for new interviews, research and replies. We’ll show what changed since you
          marked this page read.
        </p>
        <a
          className="src"
          download="Singularity Hub morning reminder.ics"
          href="#Today"
          onClick={(e) => {
            e.currentTarget.href = reminder();
          }}
        >
          Add a daily 9 am reminder ↗
        </a>
        <p className="note">Optional calendar file · Opens Today in AI.</p>
        <h2>Explore the archive</h2>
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
        <p className="note">
          Archive through {date(dates[0])}. Dates reflect the original sources. Only dates with records
          appear.
        </p>
      </div>
      <CTA />
    </>
  );
}
function GuestPanel({
  title,
  description,
  next,
  link,
  label,
}: {
  title: string;
  description: string;
  next: string;
  link: string;
  label: string;
}) {
  const after = encodeURIComponent(next);
  return (
    <div className="desk45 gate51">
      <small>Singularity Hub</small>
      <h1>{title}</h1>
      <p>{description}</p>
      <div className="access78">
        <a className="go51" href={'#Account?next=' + after}>
          Log in
        </a>
        <a className="go51" href={'#Account?next=' + after + '&method=new'}>
          Sign up
        </a>
      </div>
      <a href={link}>{label}</a>
    </div>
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
  if (target.local && !target.loading && !target.ids.length && view !== 'thinking')
    return (
      <>
        <div className="saved22">
          <h2>Saved</h2>
          <nav className="ideaNav" aria-label="Saved sections">
            <a href="#Saved" aria-current={view !== 'following' ? 'page' : undefined}>
              Collection
            </a>
            <a href="#Saved?view=following" aria-current={view === 'following' ? 'page' : undefined}>
              Following
            </a>
            <a href="#Saved?view=ideas">Ideas</a>
          </nav>
          <div role="status" id="followError22">
            {target.error}
          </div>
        </div>
        <GuestPanel
          title={view === 'following' ? 'Follow people' : 'Your saved items'}
          description={
            view === 'following'
              ? 'Sign in to follow people and see their latest interviews, ideas and predictions here.'
              : 'Sign in to save ideas, interviews and quotes in your private library and access them on any device. Items you save as a guest stay in this browser.'
          }
          next={view === 'following' ? 'Saved?view=following' : 'Saved'}
          link={view === 'following' ? '#People' : '#Ideas'}
          label={view === 'following' ? 'Browse people' : 'Explore ideas'}
        />
        {thinking.ids.length > 0 && (
          <a className="src" href="#Saved?view=thinking">
            Thought-provoking →
          </a>
        )}
        <CTA />
      </>
    );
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
          <a key={k} aria-current={k === view ? 'page' : undefined} href={'#Saved' + (k ? '?view=' + k : '')}>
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
    [limit, more] = useState(15),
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
  const cutoff =
    read.ids
      .filter((id) => id.startsWith('through/') || id.startsWith('daily/'))
      .map((id) => id.slice(id.indexOf('/') + 1))
      .sort()
      .at(-1) || '';
  const caught = cutoff >= rows[0].date;
  const watching = (r: (typeof rows)[number]) =>
    follow.ids.includes(r.href) || r.people.some((n) => follow.ids.includes(person(n)));
  const matches = rows.filter(
    (r) =>
      (!inbox || watching(r) || r.section === 'Community') &&
      (tab === 'All' || (tab === 'Following' ? watching(r) : r.section === tab)) &&
      (!term || [r.title, r.label, ...r.people].join(' ').toLowerCase().includes(term.toLowerCase())) &&
      (all || r.date > cutoff),
  );
  const page = matches.slice(0, limit);
  const active = alerts.ids.includes('followed');
  if (inbox && follow.local && !follow.loading && !follow.ids.length)
    return (
      <GuestPanel
        title="Notifications"
        description="Sign in to read replies and updates about your forecasts."
        next="Inbox"
        link="#Forecasts"
        label="Browse forecasts"
      />
    );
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
                : 'Browse the latest entries. Mark all caught up to start tracking changes across your devices.'}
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
                  more(15);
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
        <h2>{inbox ? 'Following' : 'Latest entries'}</h2>
        {!inbox && <p className="note">Ordered by source date. Older material can be newly added.</p>}
        {cutoff && (
          <button className="src" onClick={() => showAll(!all)}>
            {all ? 'Show new only' : 'Show all entries'}
          </button>
        )}
        {inbox && (
          <label>
            <input type="checkbox" checked={active} onChange={() => void alerts.toggle('followed')} /> Show
            unread updates in the navigation
          </label>
        )}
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
                      <small>
                        {r.href.startsWith('https://x.com/') && (
                          <span
                            className="xStamp"
                            aria-hidden
                            dangerouslySetInnerHTML={{ __html: logo('x') }}
                          />
                        )}
                        {[r.people.join(', '), r.label].filter(Boolean).join(' · ')}
                      </small>
                      <h3>{r.title}</h3>
                    </div>
                    <span>
                      {r.href.startsWith('https://x.com/')
                        ? 'View on X ↗'
                        : r.href.startsWith('http')
                          ? 'Source ↗'
                          : 'Read →'}
                    </span>
                  </a>
                ))}
            </div>
          </div>
        ))}
        {matches.length > limit && (
          <button className="solid" onClick={() => more(limit + 15)}>
            Show more ↓
          </button>
        )}
      </div>
      <div id="foot44">
        <p className="note">
          Marking all caught up covers every category, including hidden entries. Your place syncs with your
          Hub account. Followed forecast alerts stay unread until marked separately.
        </p>
        <div className="hubActions">
          <input
            type="search"
            placeholder="Filter updates"
            aria-label="Filter updates"
            value={term}
            onChange={(e) => filter(e.target.value)}
          />
        </div>
      </div>
      <p id="status44" role="status" className="note">
        {read.error}
      </p>
    </div>
  );
}
export default function Reading({ route }: { route: string }) {
  const [page, query] = route.split('?'),
    q = new URLSearchParams(query);
  if (page === 'Saved') return <Saved view={q.get('view') || ''} />;
  if (page === 'Today') {
    const from = q.get('from') || '',
      to = q.get('to') || '';
    const valid = (s: string) =>
      /^\d{4}-\d{2}-\d{2}$/.test(s) &&
      Number.isFinite(Date.parse(s)) &&
      s >= dates[dates.length - 1] &&
      s <= latest;
    if (valid(from) && valid(to) && from <= to)
      return <WindowArchive from={from} to={to} page={parseInt(q.get('page') || '0', 10) || 0} />;
    return <Today day={q.get('day') || ''} />;
  }
  return <Feed q={q} inbox={page === 'Inbox'} />;
}
