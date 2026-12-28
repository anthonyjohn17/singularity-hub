'use client';
import { useMemo, useState, type CSSProperties } from 'react';
import { Filters, Share, Save, NotFound, leaders, Pic, person, date, Firm, face } from './Common';
import { entries, NoteRow } from './Library';
import { Folio } from './KnowledgeFolio';
import { usePublished } from '@/lib/backend';
import milestoneData from '@/data/milestones.json';
import index from '@/data/knowledge-search.json';
import sources from '@/data/sources.json';
import studies from '@/data/research.json';
import releases from '@/data/releases.json';
import forecasts from '@/data/forecasts.json';
import books from '@/data/books.json';
import episodes from '@/data/episodes.json';
import quotes from '@/data/lines.json';
import shares from '@/data/shares.json';

type Hit = { href: string; title: string; body: string; kind: string; image?: string };
const compact = (v: string) =>
  v
    .toLocaleLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');
const hrefFor = (path: string) => '#Share?item=' + encodeURIComponent(path);
const staticIndex: Hit[] = [
  ...index,
  ...books.map((b) => ({
    title: b.title,
    href: '#Book?id=' + b.id,
    kind: 'Book',
    body: b.author + ' · ' + b.question,
  })),
  ...forecasts.map((x) => ({
    title: x.claim,
    href: '#Prediction?id=' + x.id,
    kind: 'Forecast',
    body: x.name + ' · ' + x.body,
  })),
  ...episodes.map((e) => ({
    title: e.title,
    body: [e.n, e.channel, ...e.parts.map((p) => p.h)].join(' · '),
    kind: 'Interview',
    href: '#Episode?v=' + e.id,
  })),
  ...releases.map(([, d, title, lab, href]) => ({ title, body: lab + ' · ' + d, kind: 'Release', href })),
  ...(sources as string[][]).map(([n, d, title, href, k]) => ({
    title,
    href,
    body: [n, d, k].join(' · '),
    kind: 'Source',
  })),
  ...(studies as [number, string, string, string, string, string[]][]).map(
    ([y, title, href, t, a, terms]) => ({
      title,
      href,
      kind: 'Research',
      body: [t, y, a, ...terms].join(' · '),
    }),
  ),
  ...Object.entries(shares).map(([path, x]) => ({
    title: x.body,
    href: hrefFor(path),
    body: [x.name, x.date, x.context].join(' · '),
    kind: x.kind,
  })),
];
function Results({ q }: { q: string }) {
  const [limit, more] = useState(30),
    [filter, select] = useState(''),
    { entries: edits } = usePublished();
  const results = useMemo(() => {
    const terms = compact(q).trim().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    const items: Hit[] = [
      ...edits.map((x) => ({
        title: x.title,
        href: '#Edition/' + x.slug,
        kind: 'Published',
        body: x.summary + ' ' + x.author + ' ' + x.topic,
      })),
      ...staticIndex,
    ];
    const seen = new Set<string>();
    return items
      .map((row) => {
        const title = compact(row.title),
          body = compact(row.body);
        return {
          row,
          rank: terms.reduce(
            (score, t) => score + (title === t ? 10 : title.includes(t) ? 5 : body.includes(t) ? 1 : -1000),
            0,
          ),
        };
      })
      .filter(({ row, rank }) => {
        if (rank <= 0 || seen.has(row.href)) return false;
        seen.add(row.href);
        return true;
      })
      .sort((a, b) => b.rank - a.rank)
      .map((m) => m.row);
  }, [edits, q]);
  const rows = results.filter((r) => !filter || r.kind === filter);
  return (
    <>
      <h2>Results for “{q}”</h2>
      <div className="hubActions">
        <Filters
          values={results.map((x) => x.kind)}
          label="All results"
          value={filter}
          change={(s) => {
            select(s);
            more(30);
          }}
        />
        <span>{rows.length} results</span>
      </div>
      <div className="edReview searchPeople">
        {rows.slice(0, limit).map((r) =>
          r.kind === 'Person' ? (
            <a className="folioPerson" href={r.href} key={r.href}>
              <img className="miniFace" src={r.image} alt="" />
              <div className="folioName">
                <strong>{r.title}</strong>
                <span>{r.body.split(' · ').slice(0, 2).join(' · ')}</span>
              </div>
              <div className="folioWorks">
                <b>View profile</b>
                <span>{r.kind}</span>
              </div>
              <span className="folioArrow">→</span>
            </a>
          ) : (
            <a
              className="hubNote"
              href={r.href}
              key={r.href}
              {...(r.href.startsWith('https:') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              <small>{r.kind}</small>
              <h3>{r.title}</h3>
              <p>
                {r.body.slice(0, 220)}
                {r.body.length > 220 ? '…' : ''}
              </p>
            </a>
          ),
        )}
      </div>
      {!rows.length ? (
        <p>No matches. Try a shorter topic, a full name or a different spelling.</p>
      ) : rows.length > limit ? (
        <button className="mainAction" onClick={() => more(limit + 30)}>
          Show more
        </button>
      ) : null}
    </>
  );
}
const nav = (tech: boolean) => (
  <nav className="ideaNav" aria-label="Timeline view">
    <a href="#Timeline" aria-current={!tech ? 'page' : undefined}>
      People
    </a>
    <a href="#Timeline?view=technology" aria-current={tech ? 'page' : undefined}>
      Technology
    </a>
  </nav>
);
const milestones = milestoneData as string[][];
const lab = (s: string) => (/google|deepmind/i.test(s) ? 'Google' : s.split(' ')[0]);
function Events({ q }: { q: URLSearchParams }) {
  const [company, setCompany] = useState(q.get('provider') || ''),
    [reverse, rev] = useState(q.get('order') === 'desc'),
    [pos, seek] = useState(Math.max(0, Number(q.get('event')) || 0));
  const rows = milestones
    .filter((m) => !company || lab(m[4]) === company)
    .sort((a, b) => (reverse ? -1 : 1) * a[0].localeCompare(b[0]));
  const max = Math.max(0, rows.length - 1),
    i = Math.min(pos, max),
    [d, k, h, b, c, url] = rows[i] || [];
  return (
    <div className="atlas history11">
      <div className="row between ideaHeading">
        <h2>Technology timeline</h2>
        {nav(true)}
      </div>
      <div className="org9">
        {['', ...new Set(milestones.map((m) => lab(m[4])).sort())].map((s) => (
          <button
            key={s}
            aria-pressed={company === s}
            onClick={() => {
              setCompany(s);
              seek(0);
            }}
          >
            {s ? <Firm name={s} /> : 'All providers'}
          </button>
        ))}
      </div>
      <div className="row">
        <select
          aria-label="Sort timeline"
          value={reverse ? 'desc' : 'asc'}
          onChange={() => {
            rev(!reverse);
            seek(max - i);
          }}
        >
          <option value="asc">Oldest first</option>
          <option value="desc">Newest first</option>
        </select>
        <button
          className="src resetControl"
          onClick={() => {
            setCompany('');
            rev(false);
            seek(0);
          }}
        >
          Reset
        </button>
      </div>
      {!rows.length ? (
        <NotFound />
      ) : (
        <div className="reader11">
          <div className="controls11">
            <button disabled={!i} onClick={() => seek(i - 1)}>
              ← Previous
            </button>
            <span id="count9">
              {i + 1} / {rows.length}
            </span>
            <button disabled={i === max} onClick={() => seek(i + 1)}>
              Next →
            </button>
          </div>
          <div className="rail12">
            <input
              type="range"
              id="seek12"
              min={0}
              max={max}
              step={1}
              value={i}
              style={
                { '--pos': (100 * i) / (max || 1) + '%', '--step': 100 / (max || 1) + '%' } as CSSProperties
              }
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Jump to event"
              aria-valuetext={date(d) + ' · ' + h}
            />
            <div>
              {rows.map(([d], j) =>
                j && d.slice(0, 4) === rows[j - 1][0].slice(0, 4) ? null : (
                  <button key={j} onClick={() => seek(j)}>
                    {d.slice(0, 4)}
                  </button>
                ),
              )}
            </div>
          </div>
          <div id="stage9" aria-live="polite">
            <div className="by11">
              <Firm name={c} />
              <span>{k}</span>
              <time>{date(d)}</time>
            </div>
            <h3>{h}</h3>
            <p>{b}</p>
            <div className="hubActions">
              <a className="src" href={url} target="_blank" rel="noopener noreferrer">
                Original source ↗
              </a>
              <Save href={url} />
              <Share
                href={
                  '#Timeline?' +
                  new URLSearchParams({
                    view: 'technology',
                    event: String(i),
                    order: reverse ? 'desc' : 'asc',
                    provider: company,
                  })
                }
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
function Timeline({ q }: { q: URLSearchParams }) {
  const year = q.get('year'),
    name = q.get('person'),
    years = Array.from({ length: 13 }, (_, i) => String(2014 + i));
  const rows = entries
    .filter(([n, d]) => (!name || name === n) && (!year || d.startsWith(year)))
    .sort((a, b) => a[1].localeCompare(b[1]));
  return (
    <div className="atlas">
      <div className="row between ideaHeading">
        <h2>People in AI</h2>
        {nav(false)}
        <Share href={'#Timeline?' + q} />
      </div>
      <p>
        When did machines begin to do work that once needed a human? Follow the claims, experiments and
        forecasts across six careers.
      </p>
      <div className="chronicle" style={{ '--years': 13 } as CSSProperties}>
        <div className="yearRow">
          <a className="axisLabel" href="#Timeline">
            All people
          </a>
          {years.map((y) => (
            <a href={'#Timeline?year=' + y + '&order=asc'} className={y === year ? 'on' : ''} key={y}>
              {y}
            </a>
          ))}
        </div>
        {leaders.map((n) => (
          <div className="yearRow" key={n}>
            <a className="axisLabel" href={'#Timeline?' + new URLSearchParams({ person: n })}>
              <Pic name={n} />
              {n.split(' ').at(-1)}
            </a>
            {years.map((y) => {
              const count = entries.filter(([who, d]) => n === who && d.startsWith(y)).length;
              return !count ? (
                <span key={y} className="blankYear" />
              ) : (
                <a
                  className="yearPoint"
                  key={y}
                  aria-label={[n, y, count + ' notes'].join(', ')}
                  href={'#Timeline?' + new URLSearchParams({ person: n, year: y, order: 'asc' })}
                >
                  <i style={{ width: Math.min(32, 8 + count * 3) }} />
                </a>
              );
            })}
          </div>
        ))}
      </div>
      <div className="hubActions">
        <b>
          {name || 'All people'} · {year || 'All years'} · {rows.length} notes
        </b>
        <a className="src" href="#Timeline">
          Reset
        </a>
      </div>
      <div className="list">
        {rows.map((r, i) => (
          <NoteRow key={i} row={r} />
        ))}
      </div>
    </div>
  );
}
function Lines({ q, single }: { q: URLSearchParams; single: boolean }) {
  const name = q.get('person'),
    recent = q.get('order') === 'recent',
    path = q.get('item') || '';
  const item = (shares as Record<string, Omit<(typeof quotes)[number], 'path'>>)[path];
  const rows = single
    ? item
      ? [{ ...item, path }]
      : []
    : quotes
        .filter((x) => !name || name === x.name)
        .sort((a, b) => (recent ? b.date.localeCompare(a.date) : 0));
  const [limit, more] = useState(8);
  return (
    <div className="story">
      {!single && (
        <>
          <h2>In their own words</h2>
          <nav className="ideaNav">
            <a href="#Lines?" aria-current={!recent ? 'page' : undefined}>
              Featured
            </a>
            <a href="#Lines?order=recent" aria-current={recent ? 'page' : undefined}>
              Most recent
            </a>
          </nav>
          <div className="peopleTabs">
            <a className={!name ? 'chosen' : ''} href="#Lines">
              Everyone
            </a>
            {leaders.map((n) => (
              <a
                className={n === name ? 'chosen' : ''}
                key={n}
                href={'#Lines?' + new URLSearchParams({ person: n, order: recent ? 'recent' : '' })}
              >
                <Pic name={n} />
                {n.split(' ').at(-1)}
              </a>
            ))}
          </div>
        </>
      )}
      {rows.slice(0, limit).map((x) => (
        <article key={x.path} className="folio" aria-label={x.kind}>
          <div className="paper">
            <div className="ident">
              <a className="head" href={person(x.name)}>
                <img src={face(x.name)} alt={x.name} />
              </a>
              <div className="who">
                <a data-ink="" href={person(x.name)}>
                  {x.name}
                </a>
                <time data-ink="">{date(x.date)}</time>
              </div>
            </div>
            <span className="origin" data-ink="">
              {x.kind} · {x.source}
            </span>
            <a className="words" data-ink="" href={hrefFor(x.path)}>
              {x.body}
            </a>
            <a href="#Home" className="mark">
              <img width={24} height={24} src="/icon.svg" alt="" />
              <span data-ink="">Singularity Hub</span>
            </a>
          </div>
          <Folio
            embedded
            label={x.kind}
            href={hrefFor(x.path)}
            name={x.name}
            source={x.source + ' · ' + date(x.date)}
            url={x.url}
            body={x.body}
            title={x.kind + ' · ' + x.name}
          />
          {x.context && <p>{x.context}</p>}
          <div className="hubActions">
            <a className="src" href={person(x.name)}>
              {x.name} →
            </a>
            <a className="src" href={x.url} rel="noopener noreferrer" target="_blank">
              Original source ↗
            </a>
            <Save href={hrefFor(x.path)} />
          </div>
        </article>
      ))}
      {!rows.length ? (
        <NotFound />
      ) : rows.length > limit ? (
        <button className="mainAction" onClick={() => more(limit + 8)}>
          Show more
        </button>
      ) : null}
    </div>
  );
}
function Collections() {
  const { entries: editions } = usePublished('edition');
  const topics = [
    ['The cost of intelligence', 'compute'],
    ['Learning from experience', 'self-play'],
    ['Agents at work', 'agents'],
    ['Safety and control', 'safety'],
    ['Robots in the world', 'robotics'],
    ['Energy for AI', 'energy'],
  ];
  return (
    <section className="desk45 reading48">
      <h2>Collections</h2>
      <div className="hubCards">
        {editions.map((x) => (
          <a className="hubNote" key={x.slug} href={'#Edition/' + x.slug}>
            <small>Editorial collection</small>
            <h3>{x.title}</h3>
            <p>{x.summary}</p>
          </a>
        ))}
        {topics.map(([title, term], i) => (
          <a className="hubNote" key={term} href={'#Search?q=' + term}>
            <img
              loading="lazy"
              style={{ width: '100%', height: 180, objectFit: 'cover', objectPosition: 'center 29%' }}
              src={face(leaders[i])}
              alt=""
            />
            <h3>{title}</h3>
            <span className="src">Explore records →</span>
          </a>
        ))}
      </div>
      <p>
        <a href="#Saved" className="src">
          My saved items →
        </a>
      </p>
    </section>
  );
}
export default function Discover({ route }: { route: string }) {
  const [page, params] = route.split('?'),
    q = new URLSearchParams(params);
  if (page === 'Search') return <Results q={q.get('q') || ''} />;
  if (page === 'Timeline') return q.get('view') === 'technology' ? <Events q={q} /> : <Timeline q={q} />;
  if (page === 'Lines' || page === 'Share') return <Lines q={q} single={page === 'Share'} />;
  return <Collections />;
}
