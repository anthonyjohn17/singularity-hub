'use client';

import {
  Fragment,
  useEffect,
  useRef,
  useState,
  createContext,
  useContext,
  type CSSProperties,
  type ReactNode,
} from 'react';
import parse from 'html-react-parser';
import permalinks from '../data/permalinks.json';
import peopleSeed from '../data/knowledge-people.json';
import discussionSeed from '../data/knowledge-discussions.json';
import recordSeed from '../data/knowledge-records.json';
import ideaSeed from '../data/knowledge-ideas.json';
import concepts from '../data/knowledge-concepts.json';
import figures from '../data/knowledge-art.json';
import guides from '../data/knowledge-details.json';
import stack from '../data/knowledge-stack.json';
import iconSeed from '../data/knowledge-icons.json';
import companySeed from '../data/knowledge-companies.json';
import exchanges from '../data/knowledge-exchanges.json';
import galleries from '../data/knowledge-gallery.json';
import quotes from '../data/lines.json';
import releases from '../data/releases.json';
import books from '../data/books.json';
import episodes from '../data/episodes.json';
const { marks, networks } = iconSeed;
const { companies, aliases, publishers } = companySeed;
import { configured, readLocal, writeLocal, useCollection, useVote, usePublished } from '../lib/backend';
import { Folio, download, useShareLink } from './KnowledgeFolio';
import { Firm } from './Common';
import { Affiliation, Invitation, NoteRow, entries as notes, sourceVideo } from './Library';
import { ForecastCard } from './Forecasts';
import './knowledge.css';

interface Reply {
  relation: string;
  handle: string;
  parent: string;
  source: string;
  name: string;
  date: string;
  exchange?: string[];
}
interface Person {
  id: string;
  name: string;
  role: string;
  portrait: string;
  context: string;
  display: string;
  links: Record<string, string>;
  genres: string[];
  works: number;
  compact: boolean;
  keywords: string;
  views: string[][];
  career: string[][] | null;
  careerChecked: string;
  careerHighlights?: string[] | null;
  careerEvidence?: Record<string, string[]> | null;
  replies: Record<string, Reply>;
}
interface Entry {
  id: string;
  name?: string;
  date: string;
  body: string;
  topic: string;
  tags: string[];
  authors?: string[];
  href: string;
  source?: string;
  video?: string;
  seconds?: number;
  watch?: string;
  kind?: string;
  format?: string;
  type: string;
  book?: string;
  event?: string;
  test?: string;
  move?: string;
  label?: { title?: string; summary?: string; by?: string };
  category?: string;
  postLabel?: string;
  forecast?: number;
  linkable?: boolean;
}

type Thread = (typeof discussionSeed.threads)[number];
type Idea = (typeof ideaSeed)[number];
type Concept = (typeof concepts)[number];
type Preferences = ReturnType<typeof useCollection>;
const Reader = createContext<{ save: Preferences; follow: Preferences; think: Preferences } | null>(null);
const useReader = () => useContext(Reader)!;
const people = peopleSeed as unknown as Person[];
const names = new Map(people.map((person) => [person.name, person]));
const records = recordSeed.items as unknown as Entry[];
const items = new Map(records.map((row) => [row.id, row]));
const links = recordSeed.lists as Record<string, string[]>;
const { threads, exchangeStart, legacyStart } = discussionSeed;
const featured = [
  'Jensen Huang',
  'Dario Amodei',
  'Sam Altman',
  'Demis Hassabis',
  'Andrej Karpathy',
  'Elon Musk',
];
const speakers = (name: string) => threads.filter((t) => t.speakers.includes(name));
const profile = (name: string, section?: string) =>
  routeFor('Person', { person: name, ...(section ? { section } : {}) });
const ideaLink = (id: string) => routeFor('Ideas', { entry: id });
const conceptLink = (id: string) => routeFor('Idea', { id });
const topicLink = (topic: string) => routeFor('Ideas', { view: 'topics', topic });
const threadLink = (id: number) => '#Conversation?id=' + id;
const dayFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});
const monthFormatter = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', year: 'numeric', month: 'short' });
function when(date: string) {
  if (/^\d{4}$/.test(date)) return date;
  if (/^\d{4}-\d\d$/.test(date)) return monthFormatter.format(new Date(date + '-01'));
  return /^\d{4}-\d\d-\d\d$/.test(date) ? dayFormatter.format(new Date(date)) : 'Undated';
}
function routeFor(page: string, params: Record<string, string>) {
  return '#' + page + '?' + new URLSearchParams(params);
}
function avatar(name: string) {
  const i = featured.indexOf(name);
  return i >= 0 ? '/' + i + '.jpg' : names.get(name)?.portrait;
}
function Face({ name }: { name: string }) {
  const src = avatar(name);
  return src ? <img className="miniFace" alt="" src={src} loading="lazy" /> : null;
}
function Source({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  if (!href) return null;
  return (
    <a
      className={className}
      href={href}
      {...(/^https?:\/\//.test(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </a>
  );
}
function Correction({ profilePage = false, id }: { profilePage?: boolean; id?: string }) {
  return (
    <button
      type="button"
      className={'reportLink' + (profilePage ? ' profileCorrection' : '')}
      data-reader-note="correction"
      data-record={id}
    >
      {profilePage ? (
        <>
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 16 16 4a3 3 0 0 1 4 4L8 20l-5 1zM14 6l4 4" />
          </svg>
          Suggest a correction
        </>
      ) : (
        'Report an inaccuracy'
      )}
    </button>
  );
}
function CTA({ request = false }: { request?: boolean }) {
  return (
    <div className="post9 cta11">
      <div>
        <b>{request ? 'Who should we add next?' : 'Stay up to date'}</b>
        <span>
          {request
            ? 'Suggest another AI thinker or support a nomination.'
            : 'Get the latest interviews, writing and predictions in your inbox. It’s free.'}
        </span>
      </div>
      <a href={request ? '#Request' : '#Updates'}>{request ? 'Cast your vote' : 'Subscribe'} →</a>
    </div>
  );
}
const menu = [
  ['', 'People'],
  ['Discussions', 'Discussions'],
  ['Moves', 'Departures & moves'],
  ['Companies', 'Companies'],
];
function PeopleTabs({ value = '' }: { value?: string }) {
  return (
    <nav className="edTabs rankTabs">
      {menu.map(([key, label]) => (
        <a
          key={key}
          aria-current={value === key ? 'page' : undefined}
          href={'#People' + (key ? '?section=' + key : '')}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
function Directory({ section }: { section: string }) {
  const [query, setQuery] = useState('');
  const { entries } = usePublished('person');
  const featuredCount = people.filter((p) => p.works >= 2).length;
  const tabs = [
    ['', 'Featured', featuredCount],
    ['Index', 'All people', people.length],
    ['Notes', 'Limited coverage', people.length - featuredCount],
  ] as const;
  const words = query.trim().toLowerCase().split(/\s+/);
  const matches = people.filter((person) =>
    query.trim()
      ? words.every((word) => person.keywords.toLowerCase().includes(word))
      : section === 'Index' || (section === 'Notes' ? person.works < 2 : person.works >= 2),
  );
  return (
    <div className="edReview depth">
      <h1>People</h1>
      <PeopleTabs />
      <div className="rankTools">
        <div className="scopeLinks">
          {tabs.map(([key, label, count]) => (
            <a
              key={key}
              aria-current={section === key ? 'page' : undefined}
              href={'#People' + (key ? '?section=' + key : '')}
            >
              {label} <b>{count}</b>
            </a>
          ))}
        </div>
        <input
          aria-label="Find a person or company"
          placeholder="Search people or companies"
          type="search"
          id="filter53"
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
      </div>
      <div className="folioCaption">
        <span id="count53" aria-live="polite">
          {matches.length ? matches.length + (matches.length === 1 ? ' person' : ' people') : 'No matches.'}
        </span>
        <span>In the archive</span>
      </div>
      {entries
        .filter((entry) =>
          words.every((w) =>
            (entry.title + ' ' + entry.summary + ' ' + entry.topic).toLowerCase().includes(w),
          ),
        )
        .map((entry) => (
          <a className="folioPerson" key={entry.slug} href={'#Edition/' + entry.slug}>
            <img className="miniFace" alt="" src="/icon.svg" />
            <div className="folioName">
              <strong>{entry.title}</strong>
              <span>{entry.summary}</span>
            </div>
            <div className="folioWorks">
              <b>{entry.topic}</b>
              <span>{entry.author}</span>
            </div>
            <span aria-hidden="true" className="folioArrow">
              →
            </span>
          </a>
        ))}
      {matches.map((p, i) => (
        <a key={p.id} className="folioPerson" href={profile(p.name)}>
          <img className="miniFace" alt="" src={p.portrait} loading={i < 8 ? 'eager' : 'lazy'} />
          <div className="folioName">
            <strong>{p.name}</strong>
            <span>{p.display}</span>
          </div>
          <div className="folioWorks">
            <b>{p.works ? p.works + (p.works === 1 ? ' work' : ' works') : 'Statements'}</b>
            <span>{p.genres.join(' · ')}</span>
          </div>
          <span aria-hidden="true" className="folioArrow">
            →
          </span>
        </a>
      ))}
      {!matches.length && (
        <section className="missingSearch">
          <h3>What were you looking for?</h3>
          <p>Nominate someone for Singularity Hub, recommend a source or tell us how we can improve.</p>
          <div className="row">
            <a className="mainAction" href="#Request">
              Nominate someone
            </a>
            <button type="button" className="reportLink" data-reader-note="suggestion">
              Give feedback or make a recommendation
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

// The profile index groups records by person. Keep the original editorial
// order from the public record index when several moves share a source date.
const editorialOrder = new Map(Object.keys(permalinks).map((path, index) => [path, index]));
const sourceOrder = (row: Entry) => editorialOrder.get('/entries/' + row.id) ?? Number.MAX_SAFE_INTEGER;
const moves = records
  .filter((row) => row.event)
  .sort((a, b) => b.date.localeCompare(a.date) || sourceOrder(a) - sourceOrder(b));
function Moves() {
  return (
    <div className="desk45 edReview">
      <h1>Departures &amp; moves</h1>
      <PeopleTabs value="Moves" />
      <p>Sorted by source date. Effective dates are shown where known.</p>
      {moves.map((row) => (
        <article key={row.id} className="edRow">
          <div className="edWhen">
            <b>{row.event}</b>
            <time>{when(row.date)}</time>
          </div>
          <div className="edStory">
            <h2>
              <a href={profile(row.name!)}>{row.name}</a>
            </h2>
            <p>{row.body}</p>
            <p>{row.move}</p>
            <Source className="edRef" href={row.source || row.href}>
              Read original ↗
            </Source>
          </div>
        </article>
      ))}
    </div>
  );
}

const states: Record<string, string> = {
  current: 'Current',
  former: 'Former',
  left: 'Left',
  planned: 'Planned',
  reported: 'Reported',
  recorded: 'Status unknown',
  unknown: 'Unconfirmed',
  leave: 'On leave',
  stale: 'Update needed',
};
const logoKeys: Record<string, string> = {
  'OpenAI Foundation': 'openai',
  'X.AI Holdings': 'xai',
  'Twitter / X': 'x',
  'X.com': 'xpayments',
  DeepMind: 'googledeepmind',
  'Google DeepMind': 'googledeepmind',
  'Google Cloud': 'googlecloud',
  'Y Combinator': 'ycombinator',
  'Microsoft AI': 'microsoft',
  'Microsoft Research': 'microsoft',
  'Microsoft Research India': 'microsoft',
  'Google Brain': 'google',
  'Meta AI': 'meta',
};
const logoLetters: Record<string, string> = {
  'X.com': 'X.com',
  Zip2: 'Zip2',
  Neuralink: 'N',
  'OpenAI Foundation': 'O',
  'Sun Microsystems': 'Sun',
  'LSI Logic': 'LSI',
  Loopt: 'loopt',
  Alphabet: 'A',
};
function Logo({ org }: { org: string }) {
  const key = logoKeys[org] || org.toLowerCase().replace(/[^a-z0-9]/g, '');
  const icon = (marks as Record<string, string>)[key];
  return (
    <span className={'pathLogo ' + key} aria-hidden="true">
      {icon
        ? parse(icon)
        : logoLetters[org] ||
          org
            .split(/\s+/)
            .map((w) => w[0])
            .join('')
            .slice(0, 2)}
    </span>
  );
}
function Network({ label, url }: { label: string; url: string }) {
  const key = label
    .toLowerCase()
    .replace(/[^a-z]/g, '')
    .replace('xbeffjezos', 'x');
  const d = (networks as Record<string, string>)[key];
  const colors: Record<string, string> = {
    linkedin: '#0868ac',
    instagram: '#b52f72',
    youtube: '#ce1f23',
    facebook: '#2164c4',
    bluesky: '#1477cd',
    substack: '#e74e14',
    twitch: '#7343ba',
    reddit: '#cd4318',
    mastodon: '#574ec4',
    orcid: '#517d19',
    huggingface: '#a46b00',
  };
  return (
    <Source className="network" href={url}>
      <svg
        aria-hidden="true"
        style={{ color: colors[key] || '#272521' }}
        viewBox="0 0 24 24"
        width="17"
        height="17"
      >
        {d ? (
          <path fill="currentColor" d={d} />
        ) : (
          <g fill="none" stroke="currentColor" strokeWidth="1.7">
            {/Website|Blog/.test(label) ? (
              <>
                <circle cx="12" cy="12" r="9" />
                <ellipse cx="12" cy="12" rx="4" ry="9" />
                <path d="M3 12h18" />
              </>
            ) : (
              <path d="M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-3 3M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l3-3" />
            )}
          </g>
        )}
      </svg>
      {label}
    </Source>
  );
}
function stateFor(person: Person, row: string[]) {
  const flag = row[4] || 'unknown';
  if (!['current', 'planned', 'leave'].includes(flag)) return flag;
  // Role status expires 90 days after the last editorial verification.
  const age = Date.now() - Date.parse(person.careerChecked);
  return !Number.isFinite(age) || age < 0 || age > 90 * 86400000 ? 'stale' : flag;
}
function Biography({ person }: { person: Person }) {
  if (person.compact || !person.career?.length)
    return <div className="edBio">{person.compact ? person.context : 'Current role unconfirmed'}</div>;
  const current = person.career.filter((row) => stateFor(person, row) === 'current');
  const byTeam = new Map<string, string[]>();
  for (const [firm, , position] of current) byTeam.set(firm, [...(byTeam.get(firm) || []), position]);
  const last = person.career.at(-1)!;
  const detail = (
    { left: 'Left ', planned: 'Planned move to ', former: 'Former · ', reported: 'Reported · ' } as Record<
      string,
      string
    >
  )[stateFor(person, last)];
  const expired = person.career.some((r) => stateFor(person, r) === 'stale');
  return (
    <div className="edBio careerNow">
      <b className={current.length ? 'isCurrent' : 'uncertain'}>
        {current.length ? 'Current' : expired ? 'Current role needs an update' : 'Current role unconfirmed'}
      </b>
      {[...byTeam].map(([org, titles], idx) => (
        <Fragment key={org}>
          {idx > 0 && <br />}
          {titles.join(' · ')} · {org}
        </Fragment>
      ))}
      {!current.length && detail && [detail + last[0], last[1]].filter(Boolean).join(' · ')}
    </div>
  );
}

function Career({ person }: { person: Person }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const roles = person.career;
  if (!roles?.length) return null;
  const companies = new Map<string, string[][]>();
  for (const row of roles) {
    if (!/\bintern(ship)?\b/i.test(row[2])) companies.set(row[0], [...(companies.get(row[0]) || []), row]);
  }
  const chosen = (person.careerHighlights || [...companies.keys()]).filter((key) => companies.has(key));
  const strip = chosen.length > 7 ? [...chosen.slice(0, 3), ...chosen.slice(-4)] : chosen;
  const steps = roles.map((row, i) => {
    const [org, date, role, url] = row;
    const state = stateFor(person, row);
    const sources = [url, ...(person.careerEvidence?.[org + ' · ' + role] || [])].filter(Boolean);
    return (
      <li key={i} data-state={state}>
        <div className="pathStep">
          <Logo org={org} />
          <span className="pathCopy">
            <span className="pathDate">
              <b>{states[state]}</b> ·{' '}
              {date || (state === 'current' ? 'Start date unknown' : 'Dates unknown')}
            </span>
            <strong>{org}</strong>
            <span className="pathRole">{role}</span>
            {sources.length ? (
              sources.map((href, j) => (
                <a
                  key={j}
                  className="pathSource"
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={['Source', org, role, date, states[state]].filter(Boolean).join(', ')}
                >
                  Source{j ? ' ' + (j + 1) : ''} ↗
                </a>
              ))
            ) : (
              <span className="pathSource">Source unavailable</span>
            )}
          </span>
        </div>
      </li>
    );
  });
  const single = roles.length === 1 && !!strip.length;
  return (
    <details className={'careerPath ' + (single ? 'briefPath' : 'compactPath')} open>
      <summary>
        Career timeline{' '}
        <span>{roles.length === 1 ? 'Limited coverage' : 'As of ' + when(person.careerChecked)}</span>
      </summary>
      {single ? (
        <ol>{steps}</ol>
      ) : (
        <>
          <button
            type="button"
            className="fullCareer"
            aria-haspopup="dialog"
            onClick={() => dialog.current?.showModal()}
          >
            Full timeline
          </button>
          <ol
            className="careerStrip"
            aria-label="Selected organizations in career order"
            tabIndex={0}
            style={{ '--steps': strip.length } as CSSProperties}
          >
            {strip.map((org) => {
              const group = companies.get(org)!;
              const flags = group.map((row) => stateFor(person, row));
              const state = flags.includes('current')
                ? 'current'
                : flags.includes('stale')
                  ? 'stale'
                  : flags.at(-1)!;
              const date = group[0][1];
              const yr = date?.match(/\d{4}/)?.[0];
              const label = !date
                ? 'Date unknown'
                : !yr ||
                    /–|before|until|through|prior|reported|by |listed|from |documented|announced|returned|rejoined|appointed/i.test(
                      date,
                    )
                  ? date
                  : yr;
              return (
                <li key={org} data-state={state}>
                  <Logo org={org} />
                  <strong>{org}</strong>
                  <span className="pathDate">
                    {label} · <b>{states[state]}</b>
                  </span>
                </li>
              );
            })}
          </ol>
          <dialog
            ref={dialog}
            className="careerDialog"
            aria-label={person.name + ' full career timeline'}
            onClick={(e) => {
              if (e.target === dialog.current) dialog.current.close();
            }}
          >
            <div className="careerHead">
              <div>
                <strong>{person.name}</strong>
                <span>
                  Partial history ·{' '}
                  {person.careerChecked ? 'As of ' + when(person.careerChecked) : 'Update date unknown'}
                </span>
              </div>
              <button
                type="button"
                className="closeCareer"
                aria-label="Close full timeline"
                onClick={() => dialog.current?.close()}
              >
                ×
              </button>
            </div>
            <ol className="careerList" tabIndex={0} aria-label="Full career history">
              {steps}
            </ol>
          </dialog>
        </>
      )}
    </details>
  );
}
function Timecode({ seconds }: { seconds: number }) {
  return (
    <>
      {Math.floor(seconds / 3600) ? String(Math.floor(seconds / 3600)).padStart(2, '0') + ':' : ''}
      {String(Math.floor(seconds / 60) % 60).padStart(2, '0')}:
      {String(Math.floor(seconds % 60)).padStart(2, '0')}
    </>
  );
}

function AuthorLine({ authors }: { authors: string[] }) {
  const list = authors.map((name, index) => (
    <span key={name + index}>
      {index ? ', ' : ''}
      {names.has(name) ? <a href={profile(name)}>{name}</a> : name}
    </span>
  ));
  return authors.length > 4 ? (
    <details className="criteria">
      <summary>All {authors.length} authors</summary>
      <p>{list}</p>
    </details>
  ) : (
    <p className="edPub">{list}</p>
  );
}

function entryKind(row: Entry) {
  if (row.event) return row.event;
  if (row.format === 'Reporting') return 'Coverage';
  if (row.id.startsWith('work/')) return row.format;
  if (row.tags.includes('Posts')) return 'Post on X' + (row.tags.includes('Ideas') ? ' · Idea' : '');
  if (row.book || row.format === 'Book') return 'Book';
  if (row.format === 'Discussion') return row.format;
  if (row.format === 'Research') return 'Paper';
  if (row.tags.includes('Interviews'))
    return row.format === 'Audio' ? 'Audio' : row.video ? 'Interview' : 'Interview & talk';
  if (row.tags.includes('Predictions')) return 'Prediction';
  if (row.tags.includes('Ideas')) return 'Idea';
  return row.kind === 'Update' ? 'News' : 'Writing';
}
const broadTopics = new Set([
  'Oversight',
  'Work',
  'Risk',
  'Practice',
  'Industry update',
  'Limits',
  'Training',
  'Resignation',
  'Departure',
  'Arrival',
  'Dismissal',
  'Adoption',
  'Timelines',
  'Acceleration',
  'Earlier departure revisited',
]);

function PostContext({ reply }: { reply: Reply }) {
  const authors: Record<string, string> = {
    DavidSacks: 'David Sacks',
    METR_Evals: 'METR',
    RichardHanania: 'Richard Hanania',
    DanielZambrini: 'Daniel Zambrini',
    BradSmi: 'Brad Smith',
    DKokotajlo: 'Daniel Kokotajlo',
    GuthmannR: 'Rafael R. Guthmann',
    bot: 'Grok Bot',
    ajeya_cotra: 'Ajeya Cotra',
    EricSteinb: 'Eric Steinberger',
    mehdirhasan: 'Mehdi Hasan',
  };
  const [question, opening, response] = reply.exchange || [];
  const voice = (href: string, label: string, text: string) => (
    <div className="voiceText">
      <Source href={href}>
        {label}
        <span aria-hidden="true">↗</span>
      </Source>
      <p>{text}</p>
    </div>
  );
  return (
    <div className="conversation">
      <Source className="edRef" href={reply.parent}>
        {reply.relation} @{reply.handle} ↗
      </Source>
      {question && (
        <details>
          <summary>Read both sides</summary>
          <article className="dialogueEntry">
            <div className="dialogueDate">
              {when(reply.date)}
              <span> · </span>
              {reply.relation === 'Reply to' ? 'Direct reply' : 'Quote post'}
            </div>
            <h2>{question}</h2>
            <div className="voicePair">
              {voice(reply.parent, authors[reply.handle] || '@' + reply.handle, opening)}
              {voice(reply.source, reply.name, response)}
            </div>
            <a className="dialogueProfile" href={profile(reply.name)}>
              <Face name={reply.name} />
              <span>More from {reply.name} →</span>
            </a>
          </article>
        </details>
      )}
    </div>
  );
}
function EntryCard({
  row,
  section = '',
  reply = row.name ? names.get(row.name)?.replies[row.id] : undefined,
}: {
  row: Entry;
  section?: string;
  reply?: Reply;
}) {
  if (row.forecast != null && ['Latest', 'Predictions'].includes(section))
    return (
      <div className="profileForecast" data-entry={row.id}>
        <ForecastCard id={row.forecast} />
      </div>
    );
  const isPost = row.tags.includes('Posts');
  const full = row.video && row.seconds ? '#Watch?v=' + row.video + '&t=0' : '';
  const browse = full && ['Interviews', 'Works'].includes(section);
  const href = browse ? full : row.href;
  let pub =
    row.label?.by ||
    (isPost && /^https:\/\/(www\.)?(x|twitter)\.com\//.test(row.source || '')
      ? '@' + row.source!.split('/')[3]
      : row.type);
  let title = row.label?.title || row.topic || row.type;
  if (row.id.startsWith('work/') && row.format !== 'Announcement')
    title = title.replaceAll('$', '').replaceAll('\\pi_{0.5}', 'π0.5').replaceAll('\\pi_0', 'π0');
  let text = row.label?.summary || row.body;
  const showText =
    row.kind !== 'Source' ||
    !!row.authors?.length ||
    row.id.startsWith('work/') ||
    (row.id.startsWith('coverage/') && !/-time-\d{4}$/.test(row.id));
  if (
    !row.label?.title &&
    text &&
    title !== text &&
    row.kind !== 'Source' &&
    (broadTopics.has(title) || title.startsWith('On X · '))
  ) {
    pub = [pub, title.replace(/^On X · /, '')].filter(Boolean).join(' · ');
    const parts = text.match(/^(.{32,150}?[.!?]) (.+)$/);
    title = parts ? parts[1] : text;
    text = parts ? parts[2] : '';
  }
  const bookIndex = books.findIndex((book) => book.id === row.book);
  const local = href.startsWith('#');
  const label = row.video
    ? 'Watch interview'
    : row.book
      ? 'Open book'
      : isPost && !local
        ? 'View post on X'
        : local
          ? 'Open in Hub'
          : 'Read original';
  return (
    <article className={'edRow' + (row.video ? ' edFilm' : '')} data-entry={row.id}>
      <div className="edWhen">
        <b>
          {isPost && (
            <span className="xStamp" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d={networks.x} />
              </svg>
            </span>
          )}
          {entryKind(row)}
        </b>
        <time>{when(row.date)}</time>
      </div>
      <div className="edStory">
        <div className="edPub">
          {[pub, row.move, row.kind === 'Prediction' && !row.test && 'No test specified']
            .filter(Boolean)
            .join(' · ')}
        </div>
        <h2>
          <Source href={href}>{title}</Source>
        </h2>
        {!!row.authors?.length && <AuthorLine authors={row.authors} />}
        {showText && text && title !== text && <p>{text}</p>}
        {row.test && (
          <p>
            <strong>What to check</strong> {row.test}
          </p>
        )}
        {row.postLabel && <div className="postReason">{row.postLabel}</div>}
        {reply && <PostContext reply={reply} />}
        <div className="edActions">
          {full ? (
            <>
              <a href={full}>Watch from start</a>
              <a href={row.href}>
                Watch at <Timecode seconds={row.seconds!} />
              </a>
            </>
          ) : (
            <Source href={href}>
              {label}
              {local ? '' : ' ↗'}
            </Source>
          )}
          {row.video && row.source && !row.source.includes('youtu') && (
            <Source className="edRef" href={row.source}>
              {/transcript/i.test(row.type) ? 'Transcript' : 'Source'} ↗
            </Source>
          )}
          {row.linkable && <a href={routeFor('Record', { id: row.id })}>Permalink</a>}
          <Correction id={row.id} />
        </div>
      </div>
      {row.video && (
        <iframe
          loading="lazy"
          title={row.name + ' · ' + title}
          src={
            'https://www.youtube-nocookie.com/embed/' +
            row.video +
            '?playsinline=1&rel=0&start=' +
            (browse ? 0 : row.seconds || 0)
          }
          allow="fullscreen; encrypted-media; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      )}
      {bookIndex >= 0 && (
        <div className="volumes shortList">
          <div>
            <a className="volume" href={href}>
              <div className="jacket10">
                <img
                  src={'/books/' + bookIndex + '.svg'}
                  alt={books[bookIndex].title + ' · ' + books[bookIndex].author}
                />
              </div>
            </a>
          </div>
        </div>
      )}
    </article>
  );
}
function MoreFrom({ name, archive = false }: { name: string; archive?: boolean }) {
  const videos = episodes.filter((ep) => ep.n === name);
  const listen = routeFor('Listen', { person: name });
  const discussion = speakers(name).find((t) => t.id >= legacyStart && t.id < exchangeStart);
  const exchanges = speakers(name).filter((t) => t.id >= exchangeStart);
  const spotlight = discussion ? (
    <div className="spot">
      <span className="pair">
        {discussion.speakers.map((speaker) => (
          <Face key={speaker} name={speaker} />
        ))}
      </span>
      <a href={'#Debates?i=' + (discussion.id - legacyStart)}>
        <small>
          <svg
            className="symbol sDebate"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 8h17l-4-4M21 16H4l4 4" />
          </svg>{' '}
          {discussion.subject}
        </small>
        <strong>{discussion.title}</strong>
      </a>
      <a className="src" href="#People?section=Discussions">
        All discussions
      </a>
    </div>
  ) : (
    <div className="spot">
      <Face name={name} />
      <Face name="Sam Altman" />
      <a href="#Exchanges?i=0">
        <small>On X · Musk and Altman</small>
        <strong>How restrictive should ChatGPT be?</strong>
      </a>
    </div>
  );
  return (
    <>
      <div className="post9 cta11">
        <div>
          <b>Keep up with {name}</b>
          <span>
            Subscribe to Singularity Hub for new interviews, essays and ideas from all six people. It’s free.
          </span>
        </div>
        <a href="#Updates">Subscribe →</a>
      </div>
      {archive && name === 'Dario Amodei' && (
        <a className="mainAction" href={routeFor('Library', { view: 'writing', person: name })}>
          All seven essays &amp; posts →
        </a>
      )}
      <div className="watchHome">
        <a className="solid" href={listen}>
          Browse {videos.length} videos
        </a>
        {quotes.some((q) => q.name === name && q.url.startsWith('https://x.com/')) && (
          <a className="chip" href={routeFor('Exchanges', { person: name })}>
            Latest on X
          </a>
        )}
        {!exchanges.length && (
          <a className="chip" href={routeFor('Library', { person: name })}>
            Browse {name.split(' ').at(-1)}’s library
          </a>
        )}
        {!!exchanges.length && (
          <a className="chip" href={routeFor('Exchanges', { person: name, view: 'exchanges' })}>
            {exchanges.length} exchanges on X
          </a>
        )}
        <a className="chip" href={routeFor('Timeline', { person: name })}>
          By year
        </a>
        {!archive && (
          <a className="chip" href={profile(name, 'Archive')}>
            Archive notes
          </a>
        )}
      </div>
      {archive && spotlight}
      {archive ? (
        <div className="columns">
          <div className="block signature">
            <div>
              <strong>Signature ideas</strong>
              <a href={routeFor('Ideas', { person: name })}>View all</a>
            </div>
            {concepts
              .filter((c) => c.name === name)
              .map((c) => (
                <a key={c.id} href={conceptLink(c.id)}>
                  <Face name={name} />
                  <div>
                    <small>{name}</small>
                    <br />
                    {c.title}
                  </div>
                </a>
              ))}
          </div>
          <VideoBlock name={name} />
          {galleries
            .find((g) => g.name === name)
            ?.blocks.map((b) => (
              <div className="block" key={b.href}>
                <div>
                  <strong>{b.title}</strong>
                  <a href={b.href}>View all</a>
                </div>
                {b.rows.map(([href, label]) => (
                  <a key={href} href={href}>
                    {label.replace(/\d+$/, '')}
                    <span>{label.match(/\d+$/)?.[0]}</span>
                  </a>
                ))}
              </div>
            ))}
        </div>
      ) : (
        <VideoBlock name={name} />
      )}
      {!archive && spotlight}
    </>
  );
}

function VideoBlock({ name }: { name: string }) {
  const videos = episodes.filter((ep) => ep.n === name);
  const listen = routeFor('Listen', { person: name });
  return (
    <div className="block recent">
      <div>
        <strong>Latest videos</strong>
        <a href={listen}>All {videos.length}</a>
      </div>
      {videos.slice(0, 5).map((ep) => (
        <section key={ep.id}>
          <a href={listen}>
            <Face name={name} />
          </a>
          <div>
            <a href={listen}>{name}</a>
            <small>Video · {when(ep.d)}</small>
            <a href={'#Episode?v=' + ep.id}>{ep.title}</a>
            <div className="note">{ep.channel}</div>
          </div>
        </section>
      ))}
    </div>
  );
}

const profileSections = [
  'Latest',
  'Works',
  'Discussions',
  'Moves',
  'Ideas',
  'Predictions',
  'Interviews',
  'Writing & news',
  'Posts',
  'Library',
];
function FollowPerson({ name }: { name: string }) {
  const { follow } = useReader();
  const [prompt, setPrompt] = useState(false);
  const following = follow.ids.includes(profile(name));
  const signIn = follow.local && !following;
  return (
    <div className="person22">
      <button
        type="button"
        data-person22={name}
        aria-pressed={following}
        aria-expanded={signIn ? prompt : undefined}
        onClick={() => (signIn ? setPrompt(!prompt) : follow.toggle(profile(name)))}
      >
        {following ? 'Following ' : signIn ? 'Sign in to follow ' : 'Follow '}
        {name}
      </button>
      {prompt && signIn && (
        <div className="hubActions">
          {configured ? (
            <a className="src" href="#Account">
              Sign in →
            </a>
          ) : (
            <span className="note">Account sync is unavailable in this preview.</span>
          )}
          <button
            type="button"
            onClick={() => {
              setPrompt(false);
              void follow.toggle(profile(name));
            }}
          >
            Follow on this device
          </button>
        </div>
      )}
    </div>
  );
}
function Profile({ person, section }: { person: Person; section: string }) {
  const { name } = person;
  const overview = section === 'Latest';
  const original = featured.includes(name);
  const all = (links[name] || []).map((id) => items.get(id)).filter((row): row is Entry => !!row);
  const inSection = (row: Entry, tab: string): boolean => {
    if (tab === 'Latest') return true;
    if (tab === 'Archive')
      return row.id.startsWith('/notes/') || row.id.startsWith('/lines/') || row.id.startsWith('/sources/');
    if (tab === 'Works') return !!row.category;
    if (
      tab === 'Discussions' &&
      (person.replies[row.id] || ['Exchange on X', 'Discussion'].includes(row.type))
    )
      return true;
    return row.tags.includes(tab);
  };
  const visible = all.filter((row) => inSection(row, section));
  if (overview) visible.sort((a, b) => Number(!!b.category) - Number(!!a.category));
  const supporting = visible.filter(
    (row) =>
      overview &&
      row.tags.includes('Posts') &&
      !row.event &&
      !person.replies[row.id]?.exchange &&
      row.type !== 'Exchange on X' &&
      !person.views.some(([, id]) => id === row.id),
  );
  const discussions = speakers(name);
  const renderRow = (row: Entry) => (
    <EntryCard key={row.id} row={row} section={section} reply={person.replies[row.id]} />
  );
  return (
    <div className="edReview">
      <div className="edHero">
        <div>
          <a className="edBack" href="#People?section=Index">
            ← All people
          </a>
          <h1>{name}</h1>
          {original && <FollowPerson name={name} />}
          <Biography person={person} />
          <div className="edSocial">
            {Object.entries(person.links).map(([label, url]) => (
              <Network key={label} label={label} url={url} />
            ))}
          </div>
          <Correction profilePage />
        </div>
        <img src={person.portrait} alt={name} />
      </div>
      {overview && (
        <>
          <Career person={person} />
          {person.views.map(([title, id]) => {
            const row = items.get(id);
            if (!row) return null;
            return (
              <aside className="stance" key={id}>
                <small>Point of view · {when(row.date)}</small>
                <h2>{title}</h2>
                <p>
                  {name === 'Jensen Huang'
                    ? 'Huang cites rising radiologist employment alongside increased automation of image analysis. This example alone cannot establish how automation affects hiring.'
                    : person.replies[id]?.exchange?.[2] || row.body}
                </p>
                <Source className="edRef" href={row.watch || row.source || row.href}>
                  Source ↗
                </Source>
                {person.replies[id] && <PostContext reply={person.replies[id]} />}
              </aside>
            );
          })}
        </>
      )}
      <nav className="edTabs" aria-label="Profile sections">
        {profileSections.map((tab) => {
          const count = all.filter((row) => inSection(row, tab)).length;
          return count || tab === section ? (
            <a key={tab} href={profile(name, tab)} aria-current={tab === section ? 'page' : undefined}>
              {tab === 'Latest' ? 'Overview' : tab === 'Posts' ? 'X posts' : tab} <span>{count}</span>
            </a>
          ) : null;
        })}
      </nav>
      {overview && !!discussions.length && (
        <div className="hub44">
          <h2>Ideas &amp; discussions</h2>
          {discussions.slice(0, 3).map((t) => (
            <ThreadRow key={t.id} thread={t} />
          ))}
          <a className="src" href={routeFor('Contributor', { name })}>
            All discussions with {name} →
          </a>
        </div>
      )}
      {section === 'Archive' && <h2>Archive notes</h2>}
      {visible.filter((row) => !supporting.includes(row)).map(renderRow)}
      {!!supporting.length && (
        <details className="criteria" open={supporting.length === visible.length}>
          <summary>Supporting posts ({supporting.length})</summary>
          {supporting.map(renderRow)}
        </details>
      )}
      {!visible.length && <p>No published entries in this section.</p>}
      {original && overview && <MoreFrom name={name} />}
    </div>
  );
}

const scopes: Record<string, string> = {
  'Direct exchanges': 'People speaking together or corresponding directly.',
  'Published responses': 'Published replies to another person’s argument.',
  'Social posts': 'Conversations and replies on X.',
  'Editorial comparisons': 'Independent sources grouped around the same question.',
  'Reader responses': 'Questions and comments from readers.',
  All: '',
};
function ThreadRow({ thread }: { thread: Thread }) {
  const pictured = thread.speakers.filter((n) => names.has(n)).slice(0, 2);
  return (
    <a className="item44" href={threadLink(thread.id)}>
      <div className="portraits44">
        {!pictured.length && '✦'}
        {pictured.map((n) => (
          <Face key={n} name={n} />
        ))}
      </div>
      <div>
        <small>
          {[pictured.join(' & '), thread.label, thread.speakers.length + ' contributors']
            .filter(Boolean)
            .join(' · ')}
        </small>
        <h3>{thread.title}</h3>
      </div>
      <span>Read →</span>
    </a>
  );
}
function Discussions({ name, filter = 'Direct exchanges' }: { name?: string; filter?: string }) {
  const selected = name ? speakers(name) : threads.filter((t) => filter === 'All' || filter === t.group);
  return (
    <div className="edReview depth">
      <h1>{name || 'Discussions'}</h1>
      <PeopleTabs value="Discussions" />
      <div className="hub44">
        {name ? (
          <p className="note">Guest appearances in Singularity Hub</p>
        ) : (
          <>
            <div className="scopeLinks">
              {Object.keys(scopes).map((s) => (
                <a
                  key={s}
                  href={routeFor('People', { section: 'Discussions', filter: s })}
                  aria-current={filter === s ? 'page' : undefined}
                >
                  {s}
                </a>
              ))}
            </div>
            <p className="note">{scopes[filter]}</p>
          </>
        )}
        {selected.map((t) => (
          <ThreadRow key={t.id} thread={t} />
        ))}
        {!selected.length && (
          <p>
            There are no discussions for this selection.{' '}
            <a href="#People?section=Discussions&filter=All">All discussions →</a>
          </p>
        )}
      </div>
    </div>
  );
}
function TurnShare({ thread, index }: { thread: Thread; index: number }) {
  const turn = thread.turns[index];
  const href = threadLink(thread.id) + '&point=' + turn.id;
  return (
    <Folio
      label={thread.label}
      title={thread.title}
      body={turn.body}
      href={href}
      name={turn.name}
      source={turn.source}
      url={turn.url}
    />
  );
}
function Toggle({
  kind,
  href,
  label,
  activeLabel,
}: {
  kind: 'think' | 'follow' | 'save';
  href: string;
  label: string;
  activeLabel?: string;
}) {
  const collection = useReader()[kind];
  const active = collection.ids.includes(href);
  return (
    <button
      type="button"
      className="iaToggle"
      data-ia={kind}
      data-key={href}
      disabled={collection.loading}
      title={collection.local ? 'Saved on this device' : undefined}
      aria-pressed={active}
      onClick={() => collection.toggle(href)}
    >
      {kind === 'think' ? (
        <>
          <svg
            aria-hidden="true"
            width="19"
            height="19"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          >
            <path className="iaGlass" d="M9 16c0-2.8-3-3.6-3-7a6 6 0 0 1 12 0c0 3.4-3 4.2-3 7Z" />
            <path d="M9.5 19h5M11 22h2" />
            <path
              className="iaRays"
              d="M1 9h2m18 0h2M3 2l1.5 1.5M21 2l-1.5 1.5M3 16l1.5-1.5M21 16l-1.5-1.5"
            />
          </svg>
          <span>{label}</span>
        </>
      ) : active ? (
        '✓ ' + activeLabel
      ) : (
        label
      )}
    </button>
  );
}
function FollowQuestion() {
  return (
    <Toggle kind="follow" href={threadLink(2)} label="Follow question" activeLabel="Following question" />
  );
}
type Position = { date: string; text: string };
function Question({ thread }: { thread: Thread }) {
  const [history, setHistory] = useState(() => readLocal<Position[]>('perspectives', []));
  const [error, setError] = useState('');
  const position = history.at(-1)?.text;
  function choose(text: string) {
    try {
      const next = [...history, { text, date: dayFormatter.format(new Date()) }];
      writeLocal('perspectives', next);
      setHistory(next);
    } catch {
      setError('Browser storage unavailable. Could not save your position.');
    }
  }
  return (
    <div className="iaQuestion">
      <div className="iaTools">
        <FollowQuestion />
        <a href="#Prediction?id=36">Related forecast ↗</a>
        <a href="#Saved?view=ideas">My saved ideas →</a>
      </div>
      <details>
        <summary>Evidence over time</summary>
        {[1, 2, 0].map((i) => {
          const turn = thread.turns[i];
          return (
            <p key={i}>
              <b>
                {turn.source.replace(' ↗', '')} · {turn.name}
              </b>
              <br />
              {turn.body}{' '}
              <Source className="src" href={turn.url}>
                Source ↗
              </Source>
            </p>
          );
        })}
      </details>
      <details>
        <summary>My position{position ? ' · ' + position : ''}</summary>
        <p>What do you expect as companies automate more tasks?</p>
        <div className="iaTools">
          {['Fewer jobs', 'Different responsibilities', 'It depends on the field', 'Undecided'].map(
            (value) => (
              <button
                key={value}
                data-ia="position"
                aria-pressed={value === position}
                onClick={() => choose(value)}
              >
                {value}
              </button>
            ),
          )}
        </div>
        <div className="iaLocal" role="status">
          {error || 'Positions stay on this device.'}
        </div>
      </details>
    </div>
  );
}
function Conversation({ thread, point }: { thread: Thread; point: string | null }) {
  useEffect(() => {
    if (point !== null) {
      const frame = requestAnimationFrame(() =>
        document.getElementById('point-' + point)?.scrollIntoView({ block: 'center' }),
      );
      return () => cancelAnimationFrame(frame);
    }
  }, [point]);
  const related = threads
    .filter(
      (t) =>
        t.id !== thread.id &&
        t.id !== 19 &&
        (t.subject === thread.subject || t.speakers.some((s) => thread.speakers.includes(s))),
    )
    .slice(0, 4);
  return (
    <div className="edReview depth argumentPage">
      <a className="edBack" href="#People?section=Discussions">
        ← Discussions
      </a>
      <div className="argumentMeta">{thread.meta}</div>
      <h1>{thread.title}</h1>
      <p className="argumentIntro">{thread.intro}</p>
      {thread.id === 2 && <Question thread={thread} />}
      <ol className="argumentList">
        {thread.turns.map((turn, i) => (
          <li
            key={turn.id}
            id={'point-' + turn.id}
            className={turn.branch + (point === String(turn.id) ? ' linkedPoint' : '')}
          >
            <div className="stepNumber" aria-hidden="true">
              {String(i + 1).padStart(2, '0')}
            </div>
            <div className="stepBody">
              {turn.group && <div className="sourceGroup">{turn.group}</div>}
              <h2>{turn.role}</h2>
              {turn.topic && <div className="stepTopic">{turn.topic}</div>}
              {turn.name && (
                <a className="stepAuthor" href={turn.href || routeFor('Contributor', { name: turn.name })}>
                  <Face name={turn.name} />
                  {turn.name}
                </a>
              )}
              <p>{turn.body}</p>
              <div className="edActions">
                <Source className="edRef" href={turn.url}>
                  {turn.source}
                </Source>
              </div>
              {turn.note && (
                <div className="archiveNote">
                  <small>Hub note</small>
                  <p>{turn.note}</p>
                </div>
              )}
              <TurnShare thread={thread} index={i} />
            </div>
          </li>
        ))}
      </ol>
      {thread.id >= exchangeStart && (
        <a className="src" href={'#Exchanges?i=' + ((thread.id - exchangeStart + 1) % exchanges.length)}>
          Next exchange →
        </a>
      )}
      {!!related.length && (
        <div className="hub44">
          <h2>Related discussions</h2>
          {related.map((t) => (
            <ThreadRow key={t.id} thread={t} />
          ))}
        </div>
      )}
    </div>
  );
}
const answers = { agree: 'Agree', disagree: 'Disagree', unsure: 'Undecided' };
const choices = Object.keys(answers) as Array<keyof typeof answers>;
function Reason({ id }: { id: string }) {
  const [value, setValue] = useState(() => readLocal('reason:' + id, ''));
  const [status, setStatus] = useState(
    value ? 'Saved in this browser only.' : 'Your explanation stays on this device.',
  );
  return (
    <form
      className="iaReason"
      onSubmit={(event) => {
        event.preventDefault();
        try {
          writeLocal('reason:' + id, value);
          setStatus('Saved in this browser only.');
        } catch {
          setStatus('Browser storage unavailable. Could not save your explanation.');
        }
      }}
    >
      <label>
        Why do you think so? <span>Optional · Private to this browser</span>
        <textarea
          name="reason"
          maxLength={280}
          rows={2}
          placeholder="What shaped your view?"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setStatus('Unsaved changes.');
          }}
        />
      </label>
      <div>
        <button type="submit">{status.startsWith('Saved') ? 'Update' : 'Save'} reason</button>
        <output>{value.length}/280</output>
      </div>
      <div className="iaLocal" role="status">
        {status}
      </div>
    </form>
  );
}
function Poll({ idea, expanded = false }: { idea: Idea; expanded?: boolean }) {
  const { choice, counts, vote, local, loading, error } = useVote('idea:' + idea.id);
  const total = choices.reduce((sum, key) => counts[key] + sum, 0);
  return (
    <details className="iaPoll" data-poll={idea.id} open={expanded}>
      <summary>Where do you stand?{choice ? ' · ' + answers[choice] : ''}</summary>
      <div className="iaBallot">
        <small>Hub paraphrase</small>
        <p>{idea.question}</p>
        <div className="iaOptions">
          {choices.map((key, i) => (
            <button
              key={key}
              type="button"
              disabled={loading}
              data-answer={i}
              aria-pressed={choice === key}
              onClick={() => vote(key === choice ? null : key)}
            >
              {choice === key ? '✓ ' : ''}
              {answers[key]}
            </button>
          ))}
        </div>
        {error && (
          <div className="iaLocal" role="alert">
            {error}
          </div>
        )}
        {choice ? (
          <>
            <div className="iaResults" role="status">
              <div className="iaLocal">
                {total} {total === 1 ? 'vote' : 'votes'} ·{' '}
                {local ? 'Your response stays on this device.' : 'Including yours'}
              </div>
              {choices.map((key) => {
                const n = counts[key],
                  percent = total ? Math.round((n * 100) / total) : 0;
                return (
                  <div className="iaBar" key={key}>
                    <span>
                      {answers[key]} ({n})
                    </span>
                    <div>
                      <i style={{ width: percent + '%' }} />
                    </div>
                    <b>{percent}%</b>
                  </div>
                );
              })}
            </div>
            <Reason key={choice} id={idea.id + ':' + choice} />
          </>
        ) : (
          <div className="iaLocal">
            {local ? 'Vote on this device or sign in to sync. ' : ''}Vote to see results. Only totals are
            shown to other readers.
          </div>
        )}
      </div>
    </details>
  );
}
const jobIdeas = [
  'report/23c6da0e5e5dcca7',
  'report/65123f4d6253fe25',
  'voice/4029677447-3053011627',
  'voice/3223461220-2634004796',
  'voice/1087392695-38001927',
];
function IdeaNote({ idea, single = false, vote = false }: { idea: Idea; single?: boolean; vote?: boolean }) {
  const { name, date, subject, source, format, type, post, body, id } = idea;
  const href = ideaLink(id);
  const { share, status } = useShareLink(href);
  const title = [post ? 'View post on X' : format === type ? '' : format, type].filter(Boolean).join(' · ');
  return (
    <article className="ideaNote">
      <div>
        <a href={profile(name)}>
          <Face name={name} />
          {name}
        </a>
        <time>{when(date)}</time>
      </div>
      <div>
        <a className="ideaSubject" href={topicLink(subject)}>
          {subject}
        </a>
        <p>{body}</p>
        <Source className="ideaOriginal" href={source}>
          {post && (
            <span className="xStamp" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d={networks.x} />
              </svg>
            </span>
          )}
          {title} ↗
        </Source>
        <div className="iaTools">
          <Toggle kind="think" href={href} label="Made me think" />
          <Toggle kind="save" href={href} label="Save" activeLabel="Saved" />
          {!post && (
            <button data-ia="share" onClick={() => share(name + ' · ' + idea.topic)}>
              {status || 'Share ↗'}
            </button>
          )}
          {!post && !single && <a href={href}>Open idea →</a>}
        </div>
        {idea.question && <Poll idea={idea} expanded={vote} />}
        {jobIdeas.includes(id) && (
          <div className="iaTools">
            <a href={threadLink(2)}>Compare perspectives →</a>
          </div>
        )}
        {id === 'report/575822c1135a0550' && (
          <div className="iaTools">
            <a href={threadLink(21)}>Explore human control →</a>
          </div>
        )}
        {single && (
          <div className="iaTools">
            <Toggle
              kind="follow"
              href={topicLink(subject)}
              label="Follow topic"
              activeLabel="Following topic"
            />
            <a href={topicLink(subject)}>More in {subject} →</a>
          </div>
        )}
      </div>
    </article>
  );
}

function SaveConcept({ concept }: { concept: Concept }) {
  const { save } = useReader();
  const href = conceptLink(concept.id);
  const saved = save.ids.includes(href);
  return (
    <button
      type="button"
      className="keep"
      aria-pressed={saved}
      title={save.local ? 'Saved on this device' : undefined}
      onClick={() => save.toggle(href)}
    >
      {saved ? '✓ Saved' : '＋ Save'}
    </button>
  );
}
function Graphic({ src, label, figure }: { src: string; label: string; figure?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const image = new Image();
    image.onload = () => canvas.current?.getContext('2d')?.drawImage(image, 0, 0);
    image.src = src;
    return () => {
      image.onload = null;
    };
  }, [src]);
  return (
    <canvas
      ref={canvas}
      id={figure == null ? 'cake' : undefined}
      width={960}
      height={figure == null ? 1140 : 760}
      data-figure9={figure}
      aria-label={label}
      role="img"
    />
  );
}
function SignatureGrid({ person }: { person: string }) {
  const list = concepts.filter((c) => !person || c.name === person);
  return (
    <>
      <p className="ideaInfo">
        Explore {list.length} ideas in depth, with original sources and illustrated explanations.
      </p>
      <div className="ideaGrid">
        {list.map((c) => (
          <div className="concept" key={c.id}>
            <a href={profile(c.name)}>
              <Face name={c.name} />
              {c.name}
            </a>
            <a className="smallArt9" aria-label={c.title} href={conceptLink(c.id)}>
              <Graphic
                src={(figures as Record<string, string>)[c.id]}
                label={c.title}
                figure={concepts.indexOf(c)}
              />
            </a>
            <div className="ideaBody">
              <h3>{c.title}</h3>
              <p>{c.question}</p>
            </div>
            <div className="row between">
              <a className="mainAction" href={conceptLink(c.id)}>
                Explore idea <span aria-hidden="true">→</span>
              </a>
              <SaveConcept concept={c} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
const groups = Array.from(new Set(ideaSeed.map((idea) => idea.subject)))
  .map((subject) => ({ subject, rows: ideaSeed.filter((idea) => idea.subject === subject) }))
  .sort((a, b) =>
    a.subject === 'Other perspectives'
      ? 1
      : b.subject === 'Other perspectives'
        ? -1
        : b.rows.length - a.rows.length,
  );
function IdeaGroups() {
  return (
    <>
      <p className="ideaInfo">Browse {ideaSeed.length} ideas by subject.</p>
      <div className="ideaGroups">
        {groups.map(({ subject, rows }) => (
          <a key={subject} href={topicLink(subject)}>
            <small>{rows.length} ideas</small>
            <h3>{subject} →</h3>
            <div>
              {Array.from(new Set(rows.map((row) => row.name)))
                .slice(0, 3)
                .map((name) => (
                  <Face key={name} name={name} />
                ))}
            </div>
          </a>
        ))}
      </div>
    </>
  );
}
const ideaMenu = [
  ['latest', 'Latest ideas'],
  ['top', 'Most thought-provoking'],
  ['signature', 'Signature ideas'],
  ['topics', 'By topic'],
];
function IdeaFeed({ params, view }: { params: URLSearchParams; view: string }) {
  const { think } = useReader();
  const { entries } = usePublished('idea');
  const top = view === 'top',
    vote = view === 'vote';
  const topic = view === 'topics' ? params.get('topic') : '';
  const entry = params.get('entry');
  const single = ideaSeed.find((idea) => idea.id === entry);
  const rows = single
    ? [single]
    : ideaSeed.filter((row) =>
        vote
          ? row.question
          : topic
            ? row.subject === topic
            : top
              ? think.ids.includes(ideaLink(row.id))
              : true,
      );
  const page = Math.max(
    1,
    Math.min(Math.ceil(rows.length / 12), Number.parseInt(params.get('page') || '1', 10) || 1),
  );
  const jump = (index: number) =>
    routeFor('Ideas', { view, ...(topic ? { topic } : {}), page: String(index) });
  if (view === 'topics' && !topic) return <IdeaGroups />;
  if (top && !rows.length)
    return (
      <>
        <p className="ideaInfo">
          {think.loading
            ? 'Loading reader reactions…'
            : 'Ideas appear here when readers select the lightbulb.'}
        </p>
        <a className="src" href="#Ideas">
          Browse latest ideas →
        </a>
      </>
    );
  return (
    <>
      {single ? (
        <a className="src" href="#Ideas">
          ← All ideas
        </a>
      ) : (
        !topic &&
        !top &&
        !vote && (
          <section className="hub44 iaFeatured">
            <div className="eyebrow44">Featured question · 3 perspectives</div>
            <h3>When AI can do a task, what happens to the job?</h3>
            <div className="iaTools">
              <a href={threadLink(2)}>Compare perspectives →</a>
              <FollowQuestion />
            </div>
          </section>
        )
      )}
      {topic && (
        <>
          <Toggle kind="follow" href={topicLink(topic)} label="Follow topic" activeLabel="Following topic" />
          <a className="src" href="#Ideas?view=topics">
            ← All topics
          </a>
          <h3>{topic}</h3>
        </>
      )}
      <p className="ideaInfo">
        {vote
          ? 'Selected ideas · Vote on the Hub’s paraphrase'
          : single
            ? 'Hub summary'
            : rows.length +
              ' ideas · ' +
              (top ? 'Made you think' : 'Newest first') +
              ' · Summaries by Singularity Hub'}
      </p>
      {!single &&
        !top &&
        !vote &&
        page === 1 &&
        entries
          .filter((entry) => !topic || entry.topic === topic)
          .map((entry) => (
            <article className="ideaNote" key={entry.slug}>
              <div>
                <a href={'#Edition/' + entry.slug}>
                  <Face name={entry.author} />
                  {entry.author || 'Editorial'}
                </a>
                {entry.published_at && <time>{when(entry.published_at.slice(0, 10))}</time>}
              </div>
              <div>
                <a className="ideaSubject" href={'#Edition/' + entry.slug}>
                  {entry.title}
                </a>
                <p>{entry.summary}</p>
                <a className="ideaOriginal" href={'#Edition/' + entry.slug}>
                  Open idea →
                </a>
              </div>
            </article>
          ))}
      {rows.slice((page - 1) * 12, page * 12).map((idea) => (
        <IdeaNote key={idea.id} idea={idea} single={!!single} vote={false} />
      ))}
      <div className="row between">
        {page > 1 && (
          <a className="src" href={jump(page - 1)}>
            ← Newer ideas
          </a>
        )}
        {page * 12 < rows.length && (
          <a className="mainAction" href={jump(page + 1)}>
            Older ideas →
          </a>
        )}
      </div>
    </>
  );
}
function Ideas({ params }: { params: URLSearchParams }) {
  const person = params.get('person') || '';
  const view = params.get('view') || (person ? 'signature' : 'latest');
  return (
    <div className="atlas ideaBrowse">
      <div className="row between ideaHeading">
        <h2>Ideas</h2>
        <nav className="ideaNav" aria-label="Browse ideas">
          {ideaMenu.map(([key, label]) => (
            <a
              key={key}
              href={'#Ideas?view=' + key}
              aria-current={(view === 'vote' ? 'latest' : view) === key ? 'page' : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
      </div>
      <div className="ideaRail">
        <a className="src" href="#Saved?view=ideas">
          My saved ideas →
        </a>
        {view === 'vote' ? (
          <a className="src" href="#Ideas">
            ← All ideas
          </a>
        ) : (
          <a className="src" href="#Ideas?view=vote">
            Where do you stand? →
          </a>
        )}
      </div>
      {view === 'signature' ? <SignatureGrid person={person} /> : <IdeaFeed params={params} view={view} />}
    </div>
  );
}
function SavedIdeas() {
  const { save, follow, think } = useReader();
  const positions = readLocal<Position[]>('perspectives', []);
  const favourites = ideaSeed.filter((idea) => save.ids.includes(ideaLink(idea.id)));
  const signatures = concepts.filter((c) => save.ids.includes(conceptLink(c.id)));
  const thoughts = ideaSeed.filter((idea) => think.ids.includes(ideaLink(idea.id)));
  const follows = groups.filter((g) => follow.ids.includes(topicLink(g.subject)));
  const question = follow.ids.includes(threadLink(2));
  const hasItems =
    favourites.length + signatures.length + thoughts.length + follows.length + positions.length > 0 ||
    question;
  const shelf = (ideas: Idea[]) =>
    ideas.map((idea) => (
      <div className="iaShelf" key={idea.id}>
        <a href={profile(idea.name)}>
          <Face name={idea.name} />
          {idea.name}
        </a>
        <p>{idea.body}</p>
        {idea.post ? (
          <Source href={idea.source}>View original post on X ↗</Source>
        ) : (
          <a href={ideaLink(idea.id)}>Open idea →</a>
        )}
      </div>
    ));
  return (
    <div className="saved22 iaLibrary">
      <h2>Saved</h2>
      <nav className="ideaNav">
        <a href="#Saved">Collection</a>
        <a href="#Saved?view=following">Following</a>
        <a href="#Saved?view=ideas" aria-current="page">
          Ideas
        </a>
      </nav>
      <p className="note">
        {save.local
          ? 'Saved on this device.'
          : 'Ideas and reactions sync with your account. Positions stay in this browser.'}
      </p>
      <a className="src" href="#Ideas">
        ← Browse ideas
      </a>
      {!hasItems && <p>Save an idea or follow a question to see it here.</p>}
      {!!(favourites.length + signatures.length) && (
        <>
          <h3>Saved ideas</h3>
          {shelf(favourites)}
          {signatures.map((c) => (
            <p key={c.id}>
              <a href={conceptLink(c.id)}>{c.title} →</a>
            </p>
          ))}
        </>
      )}
      {!!thoughts.length && (
        <>
          <h3>Made me think</h3>
          {shelf(thoughts)}
        </>
      )}
      {(!!follows.length || question) && (
        <>
          <h3>Following</h3>
          {question && (
            <p>
              <a className="src" href={threadLink(2)}>
                From tasks to jobs →
              </a>
            </p>
          )}
          {follows.map((g) => (
            <p key={g.subject}>
              <a className="src" href={topicLink(g.subject)}>
                {g.subject} →
              </a>
            </p>
          ))}
        </>
      )}
      {!!positions.length && (
        <>
          <h3>My positions</h3>
          {positions
            .slice()
            .reverse()
            .map((p, i) => (
              <p key={i}>
                <a href={threadLink(2)}>From tasks to jobs →</a> · {p.date} · {p.text}
              </p>
            ))}
        </>
      )}
    </div>
  );
}

type Guide = (typeof guides)[keyof typeof guides];
function ResearchBrief({ concept, guide }: { concept: Concept; guide: Guide }) {
  function exportData(markdown: boolean) {
    const body = markdown ? guide.markdown : JSON.stringify(guide.brief, null, 2);
    const type = markdown ? 'text/markdown' : 'application/json';
    download(new Blob([body], { type: type + ';charset=utf-8' }), concept.id + (markdown ? '.md' : '.json'));
  }
  return (
    <details className="tools7">
      <summary>Use with AI · Research brief</summary>
      <p>{guide.blurb}</p>
      <details>
        <summary>Preview the full brief</summary>
        <pre>{guide.markdown}</pre>
      </details>
      <div className="row">
        <button className="chip" onClick={() => exportData(true)}>
          Download Markdown
        </button>
        <button className="chip" onClick={() => exportData(false)}>
          Download JSON
        </button>
      </div>
      <p className="note">
        Upload Markdown to a chat. JSON contains the same research in structured fields. Human review pending.
      </p>
    </details>
  );
}
function ShareIdea({ concept }: { concept: Concept }) {
  const { status, share } = useShareLink(conceptLink(concept.id));
  return (
    <button className="shareIdea" onClick={() => share(concept.title)}>
      {status || 'Share idea ↑'}
    </button>
  );
}
function EssayPassage({ jobs = false }: { jobs?: boolean }) {
  const anchor = jobs ? 'The labor required to support this buildout' : 'At the foundation is energy';
  return (
    <div className="passGuide">
      <small>NVIDIA BLOG &nbsp; / &nbsp; AI AS INFRASTRUCTURE</small>
      <h3>{jobs ? 'Who builds the data center?' : 'Why does Huang start with energy?'}</h3>
      <Source
        className="mainAction"
        href={guides['five-layers'].primary + '#:~:text=' + encodeURIComponent(anchor)}
      >
        {jobs ? 'Read the passage on jobs ↗' : 'Read the energy passage ↗'}
      </Source>
      <p>
        {jobs
          ? 'Just after listing the five layers, Huang names trades involved in construction. He then turns to radiology to distinguish an individual task from the purpose of a profession.'
          : 'In the opening paragraph under Energy, Huang connects every generated token to a physical demand for electricity and cooling.'}
      </p>
    </div>
  );
}
function StackStory({ concept, guide }: { concept: Concept; guide: Guide }) {
  const [level, setLevel] = useState(-1);
  return (
    <>
      <div className="spread">
        <div className="lede">
          <div className="authorLine">
            <a href={profile(concept.name)}>
              <Face name={concept.name} />
              {concept.name}
            </a>
            <Firm name="NVIDIA" />
          </div>
          <h2>
            AI Is a <span style={{ whiteSpace: 'nowrap' }}>5-Layer</span> Cake
          </h2>
          <div className="figLabel">ESSAY &nbsp; / &nbsp; MARCH 10, 2026</div>
          <blockquote>
            “That is the five-layer cake:
            <br />
            Energy → chips → infrastructure → models → applications.”
          </blockquote>
          <p className="provenance">{guide.label2}</p>
          <div className="row">
            <Source className="mainAction" href={guide.primary}>
              {guide.label}
            </Source>
            <ShareIdea concept={concept} />
            <SaveConcept concept={concept} />
          </div>
          <Source className="videoCite" href="https://www.weforum.org/videos/ai-five-layer-cake-jensen-huang">
            ▶ &nbsp; Watch at Davos &nbsp; · &nbsp; 4:30 ↗
          </Source>
          <Correction id={concept.id} />
          <ResearchBrief concept={concept} guide={guide} />
        </div>
        <div className="plate">
          <div className="row between">
            <span className="figLabel">FIG. 01 &nbsp; / &nbsp; THE STACK</span>
            <button type="button" data-level="-1" onClick={() => setLevel(-1)}>
              All layers
            </button>
          </div>
          <div className="layerArt">
            <Graphic
              src={stack.images[level + 1]}
              label="AI infrastructure, from energy and chips to infrastructure, models, and applications"
            />
            {stack.layers.map(([label], i) => (
              <button
                key={label}
                type="button"
                data-level={i}
                aria-pressed={level === i}
                aria-label={'Explore ' + label}
                onClick={() => setLevel(i === level ? -1 : i)}
              />
            ))}
          </div>
          <div id="diagramNote" aria-live="polite">
            {level < 0 ? (
              'Choose a layer to trace how a self-driving car depends on the stack.'
            ) : (
              <>
                <b>{stack.layers[level][0]}</b> · {stack.layers[level][1]}
              </>
            )}
          </div>
        </div>
      </div>
      <div className="readingTrail">
        <h3>Inside Jensen’s essay</h3>
        <p>
          Choose a passage to open in the original essay. If your browser opens at the top, look under{' '}
          <i>AI as Infrastructure</i>.
        </p>
        <div className="pair8">
          <EssayPassage />
          <EssayPassage jobs />
        </div>
      </div>
      <div className="behind">
        <div>
          <span className="figLabel">THE EVIDENCE</span>
          <h3>What did Huang say?</h3>
          <p>
            In the section on infrastructure, Huang lists all five layers in this order. The World Economic
            Forum published its Davos clip on February 9, a month before the essay. Both records feature the
            same speaker.
          </p>
          <div className="reviewBox">
            <b>Source check</b>
            <p>
              Excerpt matched to the NVIDIA essay. We joined two lines for readability. The diagram and
              driving example are our interpretation.
            </p>
            <p>Human review pending · Excluded from MCP</p>
            <a className="src" href="#Method">
              How we check claims →
            </a>
          </div>
        </div>
        <div>
          <span className="figLabel">HUB ANALYSIS</span>
          <h3>Is power always the bottleneck?</h3>
          <p>
            Huang puts electricity at the base. How much power will a new application need? The International
            Energy Agency models different outcomes as chip efficiency and adoption change. The order of the
            layers alone can’t answer that question.
          </p>
          <Source className="src" href="https://www.iea.org/reports/energy-and-ai/energy-demand-from-ai">
            Read the IEA scenarios ↗
          </Source>
          <p className="note">Different questions, no direct contradiction established.</p>
          <a className="chip" href="#Timeline?view=technology">
            See the technology timeline →
          </a>
        </div>
      </div>
    </>
  );
}
function SourceStory({ concept, guide }: { concept: Concept; guide: Guide }) {
  const shelf = useRef<HTMLDivElement>(null);
  return (
    <>
      <div className="spread idea9">
        <div className="lede">
          <div className="authorLine">
            <a href={profile(concept.name)}>
              <Face name={concept.name} />
              {concept.name}
            </a>
            <small>{guide.heading}</small>
          </div>
          <h2>{concept.title}</h2>
          <small className="by10">HUB EXPLANATION</small>
          <p className="intro9">{guide.lede}</p>
          {guide.quotation && (
            <>
              <blockquote>{guide.quotation}</blockquote>
              <p className="provenance">
                {guide.label2.replace('Transcript ↗', '')}
                <Source className="src" href="https://lexfridman.com/?p=5969">
                  Transcript ↗
                </Source>
              </p>
            </>
          )}
          <div className="primary10">
            <small>{guide.byline}</small>
            <div className="row">
              <Source className="mainAction" href={guide.primary}>
                {guide.label}
              </Source>
              <ShareIdea concept={concept} />
            </div>
            <div className="row moreIdea12">
              <button
                className="chip"
                onClick={() => {
                  shelf.current?.focus({ preventScroll: true });
                  shelf.current?.scrollIntoView({ block: 'start' });
                }}
              >
                Explore the sources ↓
              </button>
              <SaveConcept concept={concept} />
              <Correction id={concept.id} />
            </div>
          </div>
          <ResearchBrief concept={concept} guide={guide} />
        </div>
        <div className="explain10">
          <small>AN EXAMPLE</small>
          <p>{guide.example[0]}</p>
          <small>WHAT TO WATCH FOR</small>
          <p>{guide.example[1]}</p>
        </div>
      </div>
      <div id="sources9" tabIndex={-1} ref={shelf}>
        <h3 className="shelfTitle">
          {concept.id === 'bandwidth' ? 'Two moments in the conversation' : 'Inside the sources'}
        </h3>
        <p className="note">Hub summaries · Select a source to check the original.</p>
        {guide.features.map((feature, i) => (
          <div className="feature9" key={i}>
            <a
              href={feature.href}
              aria-label={feature.title}
              {...(feature.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              {feature.media ? (
                <div className="still9">
                  <img className="under9" alt="" src={avatar(concept.name)} />
                  <b>{feature.media}</b>
                </div>
              ) : (
                <div className="paper9">
                  <span>{feature.domain}</span>
                  <strong>{feature.name}</strong>
                  <span>{feature.date}</span>
                </div>
              )}
            </a>
            <div>
              <small>{feature.meta}</small>
              <h3>{feature.title}</h3>
              <p>{feature.summary}</p>
              <div className="row">
                {feature.actions.map(([label, href], j) => (
                  <Source key={j} className={j ? 'src' : 'mainAction'} href={href}>
                    {label}
                  </Source>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
function ConceptDetail({ concept }: { concept: Concept }) {
  const guide = guides[concept.id as keyof typeof guides];
  const sameAuthor = concepts.filter((c) => c.name === concept.name);
  const next = sameAuthor[(sameAuthor.indexOf(concept) + 1) % sameAuthor.length];
  const cake = concept.id === 'five-layers';
  const bottom = (
    <>
      <aside>{cake ? concept.prompt : guide.brief.questions[0]}</aside>
      <div className="row between">
        <a className="src" href={routeFor('Timeline', { person: concept.name })}>
          {guide.followup || 'Huang by year'}
        </a>
        <a className="chip" href={conceptLink(next.id)}>
          Next idea · {next.title} →
        </a>
      </div>
    </>
  );
  return (
    <div className="exhibit">
      <div className="row between">
        <a className="src" href="#Ideas?view=signature">
          ← Signature ideas
        </a>
        <span className="figLabel">
          SINGULARITY HUB &nbsp; / &nbsp; {String(concepts.indexOf(concept) + 1).padStart(2, '0')}
        </span>
      </div>
      {cake ? (
        <StackStory concept={concept} guide={guide} />
      ) : (
        <SourceStory concept={concept} guide={guide} />
      )}
      {cake ? (
        bottom
      ) : (
        <div className="wrap9">
          <small>A QUESTION TO CONSIDER</small>
          {bottom}
        </div>
      )}
    </div>
  );
}
function Missing() {
  return (
    <div className="edReview depth">
      <h1>Entry not found</h1>
      <p>
        <a href="#People">Browse people</a> · <a href="#Ideas">Explore ideas</a>
      </p>
    </div>
  );
}
function View({ route }: { route: string }) {
  const [page, query] = route.split('?');
  const params = new URLSearchParams(query);
  const section = params.get('section') || '';
  const person = names.get(params.get('person') || '');
  const id = params.get('id') || '';
  if (page === 'Ideas') return <Ideas params={params} />;
  if (page === 'Idea') {
    const concept = concepts.find((c) => c.id === id);
    return concept ? <ConceptDetail concept={concept} /> : <Missing />;
  }
  if (page === 'Saved') return <SavedIdeas />;
  if (page === 'Entry') return <SourceEntry index={params.get('i')} />;
  if (page === 'Person' && person && section === 'Archive' && featured.includes(person.name))
    return <PersonalGallery person={person} />;
  if (page === 'Person')
    return person ? <Profile person={person} section={section || 'Latest'} /> : <Missing />;
  if (page === 'Record') {
    const row = items.get(id);
    return row ? (
      <div className="edReview story">
        <a className="edBack" href={row.name ? profile(row.name) : '#People'}>
          {row.name || 'All people'}
        </a>
        <EntryCard row={row} section="Latest" />
      </div>
    ) : (
      <Missing />
    );
  }
  if (page === 'Contributor') return <Discussions name={params.get('name') || ''} />;
  if (page === 'Exchanges' && !params.has('i')) return <ExchangeDirectory params={params} />;
  if (page === 'Debate')
    return (
      <Conversation
        thread={threads.find((t) => t.id === Number(params.get('i') ?? id) + legacyStart) || threads[0]}
        point={params.get('point')}
      />
    );
  if (page === 'Discussions' || (page === 'Debates' && !params.has('i')))
    return <Discussions filter={params.get('filter') || undefined} />;
  if (page === 'Topic')
    return (
      <Ideas
        params={
          new URLSearchParams({ view: 'topics', topic: params.get('topic') || params.get('name') || id })
        }
      />
    );
  if (['Conversation', 'Exchanges', 'Debates'].includes(page)) {
    const index =
      page === 'Conversation'
        ? Number(id)
        : Number(params.get('i')) + (page === 'Debates' ? legacyStart : exchangeStart);
    const thread = threads.find((t) => t.id === index);
    return thread ? <Conversation thread={thread} point={params.get('point')} /> : <Missing />;
  }
  if (section === 'Discussions') return <Discussions filter={params.get('filter') || undefined} />;
  if (section === 'Companies' || section === 'Research') return <Companies params={params} />;
  if (section === 'Moves') return <Moves />;
  return <Directory section={section} />;
}
export default function Knowledge({ route }: { route: string }) {
  const save = useCollection('save'),
    follow = useCollection('follow'),
    think = useCollection('think');
  const request =
    route.startsWith('Person?') && featured.includes(new URLSearchParams(route.slice(7)).get('person') || '');
  const error = save.error || follow.error || think.error;
  return (
    <Reader.Provider value={{ save, follow, think }}>
      <View key={route} route={route} />
      {error && (
        <p role="alert" className="note">
          {error}
        </p>
      )}
      <CTA request={request} />
      {route.startsWith('Idea?') && <Invitation />}
    </Reader.Provider>
  );
}

const companyURL = (lab: string, view = 'Overview', query: Record<string, string> = {}) =>
  routeFor('People', { section: 'Companies', lab, view, ...query });
const parentCompany = (name: string) =>
  Object.entries(aliases).find(([, subsidiaries]) => subsidiaries.includes(name))?.[0] || name;
const modelFamily = (name: string) =>
  /^llama\b/i.test(name)
    ? 'Llama'
    : name.startsWith('OpenAI o1')
      ? 'o1'
      : name.startsWith('Nano Banana')
        ? 'Nano Banana'
        : name.split(/[ -]/)[0];
type RoleHistory = { person: Person; roles: string[][] };
type Organization = ReturnType<typeof buildCompany>;
function buildCompany(name: string) {
  const byDate = (a: string[], b: string[]) => b[1].localeCompare(a[1]);
  const history = releases.filter((r) => parentCompany(r[3]) === name).sort(byDate);
  const models = history.filter((r) => r[5] === 'Model');
  const families = Array.from(new Set(models.map((r) => modelFamily(r[2])))).sort();
  const research = publishers.filter((r) => parentCompany(r[0]) === name).sort(byDate);
  const roster: RoleHistory[] = [];
  for (const person of people) {
    const roles = person.career?.filter((r) => parentCompany(r[0]) === name);
    if (roles?.length) roster.push({ person, roles });
  }
  const tabs = Object.entries({
    Models: models.length,
    Releases: history.length,
    Research: research.length,
    People: roster.length,
  }).filter(([, count]) => count);
  return { name, history, models, families, research, roster, tabs };
}
const organizations = companies.map(buildCompany);
function CompanySymbol({ name }: { name: string }) {
  const svg = (marks as Record<string, string>)[name.toLowerCase()];
  return svg ? parse(svg) : name.slice(0, 1);
}
function CompanyTimeline({ rows }: { rows: string[][] }) {
  return (
    <>
      <p className="dialogueNote">Selected releases · Pending review · Newest first</p>
      <ol className="releaseHistory">
        {rows.map(([id, date, title, , url, type]) => (
          <li key={id}>
            <time dateTime={date}>{when(date)}</time>
            <div>
              <small>{type}</small>
              <h3>{title}</h3>
              <Source className="edRef" href={url}>
                Release announcement ↗
              </Source>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
function CompanyPerson({ history, full = false }: { history: RoleHistory; full?: boolean }) {
  const { person, roles } = history;
  return (
    <article className="companyPerson">
      <a href={profile(person.name)}>
        <img className="miniFace" src={person.portrait} loading="lazy" alt="" />
        {person.name}
      </a>
      {(full ? roles : roles.slice(-1)).map(([org, date, label, href, ...rest], i) => (
        <div className="roleCopy" key={i}>
          <p>
            {label} · {org}
          </p>
          <small>
            {states[stateFor(person, [org, date, label, href, ...rest])] || states.unknown} · {date}
            {full && href && (
              <>
                {' '}
                ·{' '}
                <Source className="edRef" href={href}>
                  Source ↗
                </Source>
              </>
            )}
          </small>
        </div>
      ))}
    </article>
  );
}
function Publications({ rows }: { rows: string[][] }) {
  return (
    <>
      {rows.map(([publisher, date, title, href], i) => (
        <article className="companyPost" key={href + i}>
          <small>
            {publisher} · {when(date)}
          </small>
          <h3>
            <Source href={href} className="edRef">
              {title} ↗
            </Source>
          </h3>
        </article>
      ))}
    </>
  );
}
function CompanyResearch({ org, params }: { org: Organization; params: URLSearchParams }) {
  const sources = Array.from(new Set(org.research.map((row) => row[0]))).sort();
  const requested =
    params.get('section') === 'Research' ? params.get('lab') || 'Anthropic' : params.get('publisher') || '';
  const publisher = sources.includes(requested) ? requested : '';
  const topic = (params.get('topic') || '').trim();
  const rows = org.research.filter(
    (row) => (!publisher || publisher === row[0]) && row[2].toLowerCase().includes(topic.toLowerCase()),
  );
  const limit = Math.max(25, Math.min(rows.length, Number.parseInt(params.get('limit') || '25', 10) || 25));
  const link = (query: Record<string, string>) =>
    companyURL(org.name, 'Research', { publisher, topic, ...query });
  return (
    <>
      <h2>Company research</h2>
      {sources.length > 1 && (
        <nav className="scopeLinks" aria-label="Research publishers">
          {['', ...sources].map((source) => (
            <a
              key={source}
              href={link({ publisher: source })}
              aria-current={source === publisher ? 'page' : undefined}
            >
              {source || 'All publishers'}
            </a>
          ))}
        </nav>
      )}
      <form
        className="companySearch"
        onSubmit={(event) => {
          event.preventDefault();
          window.location.hash = link({
            topic: String(new FormData(event.currentTarget).get('topic') || '').trim(),
          });
        }}
      >
        <input
          type="search"
          name="topic"
          aria-label="Search publication titles"
          placeholder="Search publication titles"
          defaultValue={topic}
        />
        <button>Search</button>
      </form>
      {topic && <a href={link({ topic: '' })}>Clear search</a>}
      <p className="dialogueNote">{rows.length} publications and announcements · Newest first</p>
      <Publications rows={rows.slice(0, limit)} />
      {rows.length > limit && (
        <div className="companyMore">
          <a href={link({ limit: String(limit + 25) })}>Show more ↓</a>
        </div>
      )}
    </>
  );
}
function CompanyBody({
  org,
  view,
  active,
  params,
}: {
  org: Organization;
  active: string;
  view: string;
  params: URLSearchParams;
}) {
  const { name, history, models, families, research, roster } = org;
  const subscribe = (
    <div className="releaseSignup">
      <span>Keep up with AI releases through Singularity Hub’s posts and interviews.</span>
      <a href="#Updates">Subscribe for free →</a>
    </div>
  );
  const heading = (title: string, key: string) => (
    <div className="companyHeading">
      <h2>{title}</h2>
      <a href={companyURL(name, key)}>View all →</a>
    </div>
  );
  if (active === 'Research') return <CompanyResearch org={org} params={params} />;
  if (active === 'People')
    return (
      <>
        <h2>Past and present roles</h2>
        <div className="companyRoster">
          {roster.map((item) => (
            <CompanyPerson key={item.person.name} history={item} full />
          ))}
        </div>
      </>
    );
  if (active === 'Releases')
    return (
      <>
        <h2>Release history</h2>
        <CompanyTimeline rows={history} />
        {subscribe}
      </>
    );
  if (active === 'Models') {
    const family = families.includes(view) ? view : '';
    return (
      <>
        <h2>Model history</h2>
        {families.length > 1 && (
          <nav className="scopeLinks" aria-label="Model families">
            {['', ...families].map((f) => (
              <a
                key={f}
                href={companyURL(name, f || 'Models')}
                aria-current={family === f ? 'page' : undefined}
              >
                {f || 'All models'}
              </a>
            ))}
          </nav>
        )}
        <CompanyTimeline rows={family ? models.filter((row) => modelFamily(row[2]) === family) : models} />
        {subscribe}
      </>
    );
  }
  return (
    <>
      <div className="companyBody">
        <div>
          {!!history.length && (
            <>
              {heading('Latest releases', 'Releases')}
              <CompanyTimeline rows={history.slice(0, 3)} />
            </>
          )}
          {!!research.length && (
            <>
              {heading('Recent research & announcements', 'Research')}
              <Publications rows={research.slice(0, 3)} />
            </>
          )}
        </div>
        <aside className="companyRelated">
          {!!families.length && (
            <>
              <h2>Model families</h2>
              <div className="familyLinks">
                {families.map((f) => (
                  <a key={f} href={companyURL(name, f)}>
                    {f}
                  </a>
                ))}
              </div>
            </>
          )}
          {!!roster.length && (
            <>
              {heading('People', 'People')}
              {roster.slice(0, 4).map((item) => (
                <CompanyPerson key={item.person.name} history={item} />
              ))}
            </>
          )}
        </aside>
      </div>
      {!!history.length && subscribe}
    </>
  );
}
function Companies({ params }: { params: URLSearchParams }) {
  const legacy = params.get('section') === 'Research';
  const lab = parentCompany(params.get('lab') || (legacy ? 'Anthropic' : ''));
  const org = organizations.find((company) => company.name === lab);
  if (!org)
    return (
      <div className="edReview depth companyPage">
        <h1>Companies</h1>
        <PeopleTabs value="Companies" />
        <p className="companyIntro">Explore companies and research labs.</p>
        <div className="hub44">
          {organizations.map(({ name, tabs }) => (
            <a className="item44" key={name} href={companyURL(name)}>
              <div className="portraits44">
                <CompanySymbol name={name} />
              </div>
              <div>
                <small>{tabs.map((tab) => tab.join(' ')).join(' · ')}</small>
                <h3>{name}</h3>
              </div>
              <span>View profile →</span>
            </a>
          ))}
        </div>
      </div>
    );
  const view = legacy ? 'Research' : params.get('view') || 'Overview';
  const tabs: [string, number][] = [['Overview', 0], ...org.tabs];
  const target = org.families.includes(view) ? 'Models' : view === 'All releases' ? 'Releases' : view;
  const active = tabs.some(([key]) => key === target) ? target : 'Overview';
  return (
    <div className="edReview depth companyPage">
      <div className="companyTop">
        <a className="edBack" href="#People?section=Companies">
          ← All companies
        </a>
        <details className="companyChooser">
          <summary>Switch company</summary>
          <div>
            {companies
              .filter((name) => name !== lab)
              .map((name) => (
                <a key={name} href={companyURL(name)}>
                  <span className="companyMark">
                    <CompanySymbol name={name} />
                  </span>
                  {name}
                </a>
              ))}
          </div>
        </details>
      </div>
      <div className="companyIdentity">
        <span className="companyMark">
          <CompanySymbol name={lab} />
        </span>
        <h1>{lab}</h1>
      </div>
      <nav className="edTabs companyTabs" aria-label={lab + ' profile'}>
        {tabs.map(([key, count]) => (
          <a key={key} href={companyURL(lab, key)} aria-current={key === active ? 'page' : undefined}>
            {key}
            {!!count && (
              <>
                {' '}
                <span>{count}</span>
              </>
            )}
          </a>
        ))}
      </nav>
      <CompanyBody org={org} view={view} active={active} params={params} />
    </div>
  );
}

function BrandMark() {
  return (
    <>
      <svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true">
        <g fill="none" stroke="#262825" strokeWidth="1.15" transform="rotate(-23 18 18)">
          <circle cx="18" cy="18" r="15" />
          <ellipse cx="18" cy="18" rx="7" ry="15" />
          <ellipse cx="18" cy="18" rx="12" ry="15" />
          <path d="M3 18h30M5 10q13 5 26 0M5 26q13-5 26 0M18 3v30" />
        </g>
        <circle cx="24" cy="12" r="3" fill="#b63714" />
      </svg>
      <span>Singularity Hub</span>
    </>
  );
}
function Keep({ href }: { href: string }) {
  const { save } = useReader();
  const active = save.ids.includes(href);
  return (
    <button
      type="button"
      className="keep"
      aria-pressed={active}
      title={save.local ? 'Saved on this device' : undefined}
      onClick={() => save.toggle(href)}
    >
      {active ? '✓ Saved' : '＋ Save'}
    </button>
  );
}
function Quote({ item, standalone = false }: { item: (typeof quotes)[number]; standalone?: boolean }) {
  const video = sourceVideo(item.url);
  const highlight = [
    'gradual-change',
    'learning-how-to-learn',
    'ai-and-children',
    'software-verification',
    'more-ai',
  ].includes(item.path.slice(7));
  const href = routeFor('Share', { item: item.path });
  const { copy, status } = useShareLink(href);
  const isPost = item.url.startsWith('https://x.com/');
  const person = profile(item.name);
  return (
    <div className="folio" aria-label="Quotation">
      <div className="paper">
        <div className="ident">
          <a className="head" href={person}>
            <img src={avatar(item.name)} alt={item.name} />
          </a>
          <div className="who">
            <a href={person}>{item.name}</a>
            <time>{when(item.date)}</time>
            <Affiliation name={item.name} day={item.date} id={video?.id} />
          </div>
        </div>
        <span className="origin">
          {video ? 'Video source' : 'Source'} · {isPost ? 'On X' : item.source.split(' · ')[0]}
          {video && item.url.includes('&t=')
            ? ' · ' + new Date(video.t * 1000).toISOString().slice(11, 19)
            : ''}
        </span>
        {standalone ? (
          <div className="words">{item.body}</div>
        ) : (
          <a className="words" href={href}>
            {item.body}
          </a>
        )}
        <a href="#Home" className="mark">
          <BrandMark />
        </a>
      </div>
      {item.context && <p className="quoteContext">{item.context}</p>}
      {isPost ? (
        <>
          <div className="actions native16">
            <Source className="original16" href={item.url}>
              Open on X ↗
            </Source>
            <Keep href={href} />
            <details>
              <summary>Hub options</summary>
              <button onClick={() => copy()}>Copy Hub link</button>
            </details>
            <span className="hint16">To quote it on X, choose Repost → Quote.</span>
            <output role="status">{status}</output>
          </div>
          {standalone && item.context && (
            <div className="postContext11">
              <p>{item.context}</p>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="row quoteReference">
            {video ? (
              <a className="mainAction" href={video.href}>
                ▶ Play video{video.t ? ' at ' + video.stamp : ''}
              </a>
            ) : highlight ? (
              <Source className="quoteSource" href={item.url + '#:~:text=' + encodeURIComponent(item.body)}>
                Read the passage in {item.source} ↗
              </Source>
            ) : (
              <Source className="mainAction" href={item.url}>
                {item.url.includes('ai-5-layer-cake') ? 'Read Jensen’s essay' : 'Open original source'} ↗
              </Source>
            )}
          </div>
          <Folio
            embedded
            label={item.kind}
            title={item.name}
            body={item.body}
            href={href}
            name={item.name}
            source={item.source}
            url={item.url}
            before={<Keep href={href} />}
          />
        </>
      )}
    </div>
  );
}
type Exchange = (typeof exchanges)[number];
function SocialPost({
  post,
  replyTo,
  children,
}: {
  post: Exchange['posts'][number];
  replyTo?: string;
  children?: ReactNode;
}) {
  return (
    <div className="post">
      <Face name={post.name} />
      <div>
        <div className="row between">
          <b>{post.name}</b>
          {post.affiliation && (
            <Source className="dated" href={post.evidence}>
              <Firm name={post.affiliation} />
            </Source>
          )}
          <Source className="src" href={post.url}>
            <span className="xStamp" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d={networks.x} />
              </svg>
            </span>
            {when(post.date)}
          </Source>
        </div>
        {replyTo && (
          <span className="note">
            {post.type === 'quote' ? 'Quoted ' : 'Replied to '}
            {replyTo}
          </span>
        )}
        <p>“{post.text}”</p>
        {children}
      </div>
    </div>
  );
}
function ExchangeBlock({ item }: { item: Exchange }) {
  const [a, b] = item.posts;
  const href = '#Exchanges?i=' + item.id;
  const first = <SocialPost post={a} />;
  return (
    <div className="exchange folio">
      <div className="duelShot">
        <small>{item.stance.toUpperCase()} ON X</small>
        <h3>{item.title}</h3>
        {b.type === 'quote' ? (
          <SocialPost post={b} replyTo={a.name}>
            {first}
          </SocialPost>
        ) : (
          <>
            {first}
            <SocialPost post={b} replyTo={a.name} />
          </>
        )}
        <aside>{item.context}</aside>
        <div className="mark">
          <BrandMark />
        </div>
      </div>
      <Folio
        embedded
        label={item.stance + ' on X'}
        shareLabel="Share exchange on X"
        href={href}
        title={item.title}
        body={a.name + ' · ' + a.text + ' ' + b.name + ' · ' + b.text}
        name={a.name + ' and ' + b.name}
        source={when(b.date)}
        url={item.source}
        before={<Keep href={href} />}
      />
      {item.source && (
        <p>
          <Source className="src" href={item.source}>
            Further context ↗
          </Source>
        </p>
      )}
    </div>
  );
}
const recentPosts = quotes
  .filter((q) => q.url.startsWith('https://x.com/'))
  .sort((a, b) => b.date.localeCompare(a.date));
const sortedExchanges = exchanges.slice().sort((a, b) => b.posts[1].date.localeCompare(a.posts[1].date));
function ExchangeDirectory({ params }: { params: URLSearchParams }) {
  const person = params.get('person') || '';
  const direct = params.get('view') === 'exchanges';
  const rows = recentPosts.filter((post) => !person || post.name === person);
  const selected = sortedExchanges.filter(
    (item) => !person || item.posts.some((post) => post.name === person),
  );
  const link = (name: string, threads: boolean) =>
    routeFor('Exchanges', { ...(name ? { person: name } : {}), ...(threads ? { view: 'exchanges' } : {}) });
  const people = ['', 'Elon Musk', 'Dario Amodei', 'Sam Altman', 'Demis Hassabis', 'Andrej Karpathy'];
  return (
    <div className="story threads">
      <h2>On X</h2>
      <nav className="ideaNav">
        <a href={link(person, false)} aria-current={!direct ? 'page' : undefined}>
          Recent posts
        </a>
        <a href={link(person, true)} aria-current={direct ? 'page' : undefined}>
          Direct exchanges
        </a>
      </nav>
      <div className="peopleTabs">
        {people.map((name) => (
          <a className={name === person ? 'chosen' : ''} href={link(name, direct)} key={name}>
            {name ? (
              <>
                <Face name={name} />
                {name.split(' ').at(-1)}
              </>
            ) : (
              'Everyone'
            )}
          </a>
        ))}
      </div>
      {direct ? (
        <>
          <p>
            Selected replies and quote posts, newest first. This collection is updated by hand. Select a date
            to read the original.
          </p>
          {selected.map((item) => (
            <ExchangeBlock key={item.id} item={item} />
          ))}
        </>
      ) : (
        <>
          <p className="note">
            {rows.length} selected excerpts, newest first. We check posts individually. Last reviewed December
            26, 2026.
          </p>
          {rows.map((post) => (
            <Quote key={post.path} item={post} standalone />
          ))}
        </>
      )}
      {!(direct ? selected : rows).length && (
        <a href={link('', direct)} className="src">
          Show everyone →
        </a>
      )}
    </div>
  );
}
function GalleryNote({ index }: { index: number }) {
  const id = '/notes/' + (index + 1);
  const forecast = items.get(id)?.forecast;
  if (forecast != null) return <ForecastCard id={forecast} />;
  const [name, date, title, url, , , tags] = notes[index];
  if (url !== guides['five-layers'].primary) return <NoteRow row={notes[index]} />;
  return (
    <div className="sourceNote">
      <div className="authorLine">
        <a href={profile(name)}>
          <Face name={name} />
          {name}
        </a>
        <Affiliation name={name} day={date} />
        <small>{when(date)}</small>
      </div>
      <h3>{title}</h3>
      <div className="row">
        <Source className="mainAction" href={url}>
          Read Jensen’s essay ↗
        </Source>
        <Keep href={routeFor('Share', { item: id })} />
        <Correction id={id} />
      </div>
      <EssayPassage jobs={id === '/notes/48'} />
      <a className="chip" href={conceptLink('five-layers')}>
        Explore the five layers →
      </a>
      <div className="extras">
        <div className="row">
          {tags.map((tag) => (
            <a className="tag" key={tag} href={routeFor('Archive', { idea: tag })}>
              {tag}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

function SourceEntry({ index }: { index: string | null }) {
  if (!index || !/^\d+$/.test(index) || !notes[Number(index)]) return <Missing />;
  const selected = Number(index);
  const tags = new Set(notes[selected][6]);
  const related = notes
    .map((note, i) => ({ i, date: note[1], tags: note[6] }))
    .filter((note) => note.i !== selected && note.tags.some((tag) => tags.has(tag)))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);
  return (
    <>
      <a className="src" href="#Archive">
        Browse archive
      </a>
      <GalleryNote index={selected} />
      <h2>Related entries</h2>
      {related.map(({ i }) => (
        <GalleryNote key={i} index={i} />
      ))}
    </>
  );
}

function PersonalGallery({ person }: { person: Person }) {
  const { name } = person;
  const record = galleries.find((g) => g.name === name)!;
  const entries = links[name].filter((id) => id.startsWith('/notes/')).map((id) => items.get(id)!);
  return (
    <>
      <div className="profile">
        <div>
          <Firm name={record.org} />
          <small>{record.period}</small>
          <h1>
            The archive of
            <br />
            {name}
          </h1>
          <FollowPerson name={name} />
          <p>{record.bio}</p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const q = String(new FormData(event.currentTarget).get('q')).trim();
              window.location.hash = routeFor('Search', { person: name, q });
            }}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="1.6"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="10" cy="10" r="7" />
              <path d="m15 15 6 6" />
            </svg>
            <input
              name="q"
              required
              type="search"
              aria-label="Search the archive"
              placeholder={'Search ' + name.split(' ').at(-1) + '’s archive'}
            />
            <button>Search</button>
          </form>
          <div className="numbers">
            {record.stats.map((stat) => (
              <span key={stat}>
                <b>{stat.split(' ')[0]}</b>
                {stat.slice(stat.indexOf(' '))}
              </span>
            ))}
          </div>
          <details className="career">
            <summary>Roles over time</summary>
            {record.history.map(([org, date, label, url], i) => {
              const text = (
                <>
                  <Firm name={org || ''} />
                  <span>{date}</span>
                  <span>{label}</span>
                </>
              );
              return url ? (
                <Source href={url} key={i}>
                  {text}
                </Source>
              ) : (
                <div key={i}>{text}</div>
              );
            })}
            <p className="note">
              Selected milestones. Logos identify affiliations at publication where dates support them.
              Personal views belong to the speaker.
            </p>
          </details>
        </div>
        <img className="portrait" src={avatar(name)} alt={name} />
      </div>
      <MoreFrom name={name} archive />
      {quotes
        .filter((q) => q.name === name)
        .map((item) => (
          <Quote key={item.path} item={item} />
        ))}
      <div className="row between">
        <h2>Archive notes</h2>
        {entries.some((entry) => entry.forecast != null) && (
          <a className="src" href={routeFor('Forecasts', { filter: name })}>
            View forecasts
          </a>
        )}
      </div>
      {entries.map((row) => (
        <GalleryNote key={row.id} index={Number(row.id.slice(7)) - 1} />
      ))}
    </>
  );
}
