'use client';
import { useMemo, useState, type CSSProperties } from 'react';
import { CTA, Filters, logo, Save, NotFound, leaders, Pic, person, date, face } from './Common';
import {
  entries,
  NoteRow,
  Continue,
  SourceRow,
  Volumes,
  Affiliation,
  sourceVideo,
  Invitation,
  sources,
} from './Library';
import { Folio, useShareLink } from './KnowledgeFolio';
import { usePublished } from '@/lib/backend';
import milestoneData from '@/data/milestones.json';
import index from '@/data/knowledge-search.json';
import people from '@/data/knowledge-people.json';
import concepts from '@/data/knowledge-concepts.json';
import records from '@/data/knowledge-records.json';
import speech from '@/data/response-terms.json';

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
  ...forecasts.map((x) => ({
    title: x.claim,
    href: '#Prediction?id=' + x.id,
    kind: 'Forecast',
    body: x.name + ' · ' + x.body,
  })),
  ...releases.map(([, d, title, lab, href]) => ({ title, body: lab + ' · ' + d, kind: 'Release', href })),
  ...Object.entries(shares).map(([path, x]) => ({
    title: x.body,
    href: hrefFor(path),
    body: [x.name, x.date, x.context].join(' · '),
    kind: x.kind,
  })),
];
type Moment = {
  name: string;
  source: string;
  date: string;
  body: string;
  url: string;
  topic: string;
  terms?: string;
};
const indexedShares: Record<string, (typeof shares)[keyof typeof shares]> = shares;
const moments: Moment[] = episodes.flatMap((e) =>
  e.guide
    ? e.parts.map((p) => ({
        name: e.n,
        date: e.d,
        source: indexedShares['/moments/' + e.id + '-' + p.t + 's']?.source || e.channel || e.title,
        body: p.h,
        url: p.url,
        topic: p.topic,
      }))
    : [],
);
const responses: Moment[] = Object.entries(speech).map(([key, [topic, terms]]) => ({
  ...indexedShares['/moments/' + key],
  topic,
  terms,
}));
function PlayRow({ item: x }: { item: Moment }) {
  const v = sourceVideo(x.url);
  if (!v) return null;
  const listen = '#Listen?' + new URLSearchParams({ person: x.name });
  return (
    <div className="playrow">
      <a href={listen}>
        <Pic name={x.name} />
      </a>
      <div>
        <a className="src" href={listen}>
          {x.name}
        </a>
        <span className="note"> · Video · {date(x.date)}</span>
        <a href={v.href.replace('#Watch', '#Episode')}>
          <h3>{x.body}</h3>
          <span className="note">{x.source.split(' · ')[0]}</span>
        </a>
      </div>
      <a className="chip mainAction" href={v.href}>
        ▶ Play {v.stamp}
      </a>
    </div>
  );
}
const searchRecords = records.items.filter((x) => /^(report|voice|work|daily|coverage)\//.test(x.id));
function Results({ params, explore }: { params: URLSearchParams; explore: boolean }) {
  const q = params.get('q')?.trim() || '',
    who = params.get('person') || '',
    topic = params.get('topic') || '';
  const [limit, more] = useState(16),
    { entries: edits } = usePublished();
  const phrase = compact(q)
    .replace(/['’]s\b/g, '')
    .replace(/^(?:dr|prof)\.?\s+/, '');
  const terms = phrase.split(/\s+/).filter(Boolean);
  const test = (...values: unknown[]) => {
    const value = compact(values.join(' '));
    return terms.every((w) => value.includes(w));
  };
  const by = (name: string) => !who || who === name;
  const rank = (name: string) => (compact(name) === phrase ? 0 : test(name) ? 1 : 2);
  const peopleRows =
    who || !q
      ? []
      : people
          .filter((p) => test(p.name, p.context))
          .sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
  const profiles = (rows: typeof peopleRows) => (
    <div className="edReview searchPeople">
      {rows.map((p) => (
        <a className="folioPerson" href={person(p.name)} key={p.id}>
          <img className="miniFace" src={p.portrait || face(p.name)} alt="" />
          <div className="folioName">
            <strong>{p.name}</strong>
            <span>{p.display || p.role}</span>
          </div>
          <div className="folioWorks">
            <b>View profile</b>
            <span>{p.genres.join(' · ')}</span>
          </div>
          <span aria-hidden="true" className="folioArrow">
            →
          </span>
        </a>
      ))}
    </div>
  );
  const titles = q && !who ? books.filter((b) => test(b.title, b.author, b.kind)) : [];
  const ideas =
    explore && q ? concepts.filter((c) => by(c.name) && test(c.name, c.title, c.question, c.summary)) : [];
  const fits = (x: Moment) => by(x.name) && (!topic || x.topic === topic);
  const chapters = moments.filter((x) => fits(x) && test(x.name, x.source, x.body, x.topic));
  const replies = responses.filter((x) => fits(x) && test(x.name, x.terms));
  const notes = entries.filter((r) => by(r[0]) && (!topic || r[6].includes(topic)) && test(...r));
  const library = sources.filter((r) => !r[5] && by(r[0]) && test(r[0], r[2], r[4]));
  const seen = new Set(library.map((r) => r[3]));
  const extra = searchRecords.filter((x) => {
    if (
      !q ||
      !x.source ||
      !by(x.name) ||
      seen.has(x.source) ||
      !test(x.name, x.topic, x.body, x.type, x.kind, x.format)
    )
      return false;
    seen.add(x.source);
    return true;
  });
  const exact = peopleRows[0] && rank(peopleRows[0].name) === 0 ? peopleRows[0].name : '';
  const merged = [
    ...library.map((r) => ({ day: r[1], name: r[0], r })),
    ...extra.map((x) => ({ day: x.date, name: x.name, x })),
  ].sort(
    (a, b) => (exact ? Number(b.name === exact) - Number(a.name === exact) : 0) || b.day.localeCompare(a.day),
  );
  const tabs = [
    ['Moments', chapters.length],
    ['Notes', notes.length],
    ...(topic ? [] : [['Library', merged.length]]),
    ['Responses', replies.length],
  ] as [string, number][];
  const [tab, count] =
    tabs.find(([label]) => label === params.get('show')) ||
    (exact && tabs.find(([label, n]) => label === 'Library' && n)) ||
    tabs.find(([, n]) => n) ||
    tabs[0];
  const size = tab === 'Library' ? Math.max(32, limit) : limit;
  const other = useMemo(
    () =>
      q
        ? [
            ...edits.map((x) => ({
              title: x.title,
              body: [x.summary, x.author, x.topic].join(' · '),
              href: '#Edition/' + x.slug,
              kind: 'Published',
            })),
            ...staticIndex.filter((r) =>
              ['Forecast', 'Idea', 'Signature idea', 'Discussion', 'Release', 'Quotation'].includes(r.kind),
            ),
          ].filter((r) => test(r.title, r.body))
        : [],
    [edits, q],
  );
  const missing = !count && !peopleRows.length && !titles.length && !ideas.length && !other.length;
  return (
    <>
      {who && (
        <a className="bread" href={person(who)}>
          <Pic name={who} />
          {who}
        </a>
      )}
      <h2>{topic || (q ? 'Results for “' + q + '”' : 'Explore the archives')}</h2>
      {peopleRows.length > 0 && profiles(peopleRows.slice(0, 4))}
      {peopleRows.length > 4 && (
        <details>
          <summary>Show {peopleRows.length - 4} more people</summary>
          {profiles(peopleRows.slice(4))}
        </details>
      )}
      {titles.length > 0 && <Volumes list={titles} />}
      <div className="bar">
        {tabs.map(([label, n]) => (
          <a
            className={tab === label ? 'active' : ''}
            key={label}
            href={
              '#Explore?' + new URLSearchParams({ ...(who ? { person: who } : {}), topic, q, show: label })
            }
          >
            {label} {n}
          </a>
        ))}
        {!who && !topic && <a href={'#Research?' + new URLSearchParams({ q })}>Research</a>}
      </div>
      {!!count && tab === 'Moments' && (
        <p className="note">
          Choose a topic to play the conversation from that point. Chapter times are approximate.
        </p>
      )}
      {!!count && tab === 'Responses' && (
        <p className="note">
          Matches come from indexed speech. Each row shows the nearest interview topic and the start of the
          speaker’s response. Open the timestamp to hear it in context.
        </p>
      )}
      {ideas.length > 0 && (
        <div className="row">
          {ideas.map((c) => (
            <a key={c.id} className="chip" href={'#Idea?id=' + c.id}>
              Idea · {c.title}
            </a>
          ))}
        </div>
      )}
      {tab === 'Library' ? (
        <div id="libRows20">
          {merged.slice(0, size).map((row, i) => {
            if ('r' in row) return <SourceRow key={i} row={row.r} />;
            const { x } = row,
              claim = forecasts.find((f) => String(f.id) === String(x.forecast)),
              url = claim ? '#Prediction?id=' + claim.id : x.href || x.source || '#Library',
              local = url.startsWith('#');
            return (
              <article key={i} className="searchSource">
                <small>
                  <a href={person(x.name || '')}>{x.name}</a> · {x.type} · {x.date}
                </small>
                <strong>
                  <a href={url} {...(local ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>
                    {claim?.claim || (x.topic.length < 24 ? x.body : x.topic)} {local ? '→' : '↗'}
                  </a>
                </strong>
                {local && (
                  <a className="src" target="_blank" rel="noopener noreferrer" href={x.source}>
                    Open source ↗
                  </a>
                )}
              </article>
            );
          })}
        </div>
      ) : tab === 'Notes' ? (
        notes.slice(0, size).map((row, i) => <NoteRow row={row} key={i} />)
      ) : (
        (tab === 'Moments' ? chapters : replies)
          .slice(0, size)
          .map((item, i) => <PlayRow item={item} key={i} />)
      )}
      {count > size && (
        <Continue auto={tab === 'Library'} onMore={() => more(size + (tab === 'Library' ? 32 : 16))} />
      )}
      {missing && (
        <>
          <p>No matches here. Try a shorter search or another collection.</p>
          <section className="missingSearch">
            <h3>What were you looking for?</h3>
            <p>Nominate someone for Singularity Hub, recommend a source or tell us how we can improve.</p>
            <div className="row">
              <a className="mainAction" href="#Request">
                Nominate someone
              </a>
              <a className="reportLink" href="#Feedback">
                Give feedback or make a recommendation
              </a>
            </div>
          </section>
        </>
      )}
      {other.length > 0 && (
        <details open={!count && !peopleRows.length}>
          <summary>Related records ({other.length})</summary>
          {other.map((r, i) => (
            <a key={i} className="hubNote" href={r.href}>
              <small>{r.kind}</small>
              <h3>{r.title}</h3>
              <p>{r.body.slice(0, 220)}</p>
            </a>
          ))}
        </details>
      )}
      <CTA />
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
const lab = (s: string) =>
  /google|deepmind/i.test(s) ? 'Google' : s.includes('et al.') ? 'Research' : s.split(' ')[0];
function ProviderMark({ name }: { name: string }) {
  const mark = logo(lab(name));
  return mark ? (
    <span className="provider11" aria-hidden="true" dangerouslySetInnerHTML={{ __html: mark }} />
  ) : (
    <span className="provider11" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
        <path d="M5 2h10l4 4v16H5zM9 9h6M9 13h6M9 17h4" />
      </svg>
    </span>
  );
}
function Events({ q }: { q: URLSearchParams }) {
  const company = q.get('provider') || '',
    kind = q.get('type') || '',
    reverse = ['desc', 'Newest first'].includes(q.get('order') || ''),
    pos = Math.max(0, Math.trunc(Number(q.get('event'))) || 0);
  const rows = milestones
    .filter((m) => (!company || lab(m[4]) === company) && (!kind || m[1] === kind))
    .sort((a, b) => (reverse ? -1 : 1) * a[0].localeCompare(b[0]));
  const max = Math.max(0, rows.length - 1),
    i = Math.min(pos, max),
    [d, k, h, b, c, url] = rows[i] || [];
  function timelineLink(provider: string, type: string, descending: boolean, index: number) {
    const next = new URLSearchParams({ view: 'technology' });
    if (provider) next.set('provider', provider);
    if (type) next.set('type', type);
    if (descending) next.set('order', 'desc');
    if (index) next.set('event', String(index));
    return '#Timeline?' + next;
  }
  const { share, status, setStatus } = useShareLink(timelineLink(company, kind, reverse, i));
  function filter(provider: string, type: string, descending: boolean, index = 0) {
    setStatus('');
    location.hash = timelineLink(provider, type, descending, index);
  }
  function seek(index: number) {
    // Dragging the slider shouldn't produce a history entry for each event.
    setStatus('');
    const oldURL = location.href;
    history.replaceState(history.state, '', timelineLink(company, kind, reverse, index));
    dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: location.href }));
  }
  const years = Array.from(new Set(rows.map((r) => r[0].slice(0, 4))));
  const jump = (index: number) => {
    seek(index);
    document.querySelector('.reader11')?.scrollIntoView({ block: 'center' });
  };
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
            onClick={() => filter(s, kind, reverse)}
          >
            {s && <ProviderMark name={s} />}
            {s || 'All providers'}
          </button>
        ))}
      </div>
      <div className="row">
        <Filters
          label="All events"
          values={[...new Set(milestones.map((m) => m[1]))].sort()}
          value={kind}
          change={(v) => filter(company, v, reverse)}
        />
        <select
          aria-label="Oldest first"
          value={reverse ? 'desc' : 'asc'}
          onChange={() => filter(company, kind, !reverse, max - i)}
        >
          <option value="asc">Oldest first</option>
          <option value="desc">Newest first</option>
        </select>
        <button className="src resetControl" onClick={() => filter('', '', false)}>
          Reset
        </button>
      </div>
      {!rows.length ? (
        <p>No matches. Try clearing a filter.</p>
      ) : (
        <div className="reader11">
          <div className="controls11">
            <button aria-label="Previous event" onClick={() => seek(i ? i - 1 : max)}>
              ← Previous
            </button>
            <span id="count9">
              {i + 1} / {rows.length}
            </span>
            <button aria-label="Next event" onClick={() => seek(i === max ? 0 : i + 1)}>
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
              <ProviderMark name={c} />
              <b>{c}</b>
              <span>{k}</span>
              <time>{date(d)}</time>
            </div>
            <h3>{h}</h3>
            <p>{b}</p>
            {d === '2017-06-12' && (
              <div className="example11">
                <b>“The dog chased the ball because it was excited.”</b> Which noun does “it” refer to? Change
                “excited” to “round” and the likely answer changes.
              </div>
            )}
            <div className="row">
              <a className="mainAction" href={url} target="_blank" rel="noopener noreferrer">
                Original source ↗
              </a>
              <Save href={url} />
            </div>
          </div>
        </div>
      )}
      <div className="row between">
        <h3 className="shelfTitle">All events</h3>
        <button className="chip" onClick={() => void share('Technology timeline')}>
          {status || 'Share timeline ↑'}
        </button>
      </div>
      <div className="row years11">
        {years.map((y) => (
          <button key={y} className="chip" onClick={() => jump(rows.findIndex((r) => r[0].startsWith(y)))}>
            {y}
          </button>
        ))}
      </div>
      <div>
        {rows.map(([day, , title, , provider], j) => (
          <button className="line11" key={j} aria-pressed={j === i} onClick={() => jump(j)}>
            <ProviderMark name={provider} />
            <span>{provider}</span>
            <b>{title}</b>
            <time>{date(day)}</time>
          </button>
        ))}
      </div>
      <CTA />
    </div>
  );
}
function Timeline({ q }: { q: URLSearchParams }) {
  const { share, status } = useShareLink('#Timeline?' + q);
  const newest = ['Newest first', 'desc'].includes(q.get('order') || '');
  const filter = (key: string) => (value: string) => {
    const next = new URLSearchParams(q);
    if (value) next.set(key, value);
    else next.delete(key);
    location.hash = 'Timeline?' + next;
  };
  const year = q.get('year'),
    name = q.get('person'),
    years = Array.from({ length: 13 }, (_, i) => String(2014 + i));
  const rows = entries
    .filter(([n, d]) => (!name || name === n) && (!year || d.startsWith(year)))
    .sort((a, b) => (newest ? -1 : 1) * a[1].localeCompare(b[1]));
  return (
    <div className="atlas">
      <div className="row between ideaHeading">
        <h2>People in AI</h2>
        {nav(false)}
        <button type="button" className="mainAction graphShare" onClick={() => void share('People in AI')}>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3v12M7 8l5-5 5 5M5 13v7h14v-7" />
          </svg>
          {status || 'Share timeline'}
        </button>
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
                  className={'yearPoint ' + (year === y && (!name || name === n) ? 'on' : '')}
                  title={n + ' · ' + y + ' · ' + count + ' notes'}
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
      <p className="note">
        Choose a dot to see one person’s year. Larger dots mean more archive notes. Dot size does not measure
        AI capability.
      </p>
      <div className="row timeFilters">
        <Filters label="All people" values={leaders} value={name || ''} change={filter('person')} />
        <Filters label="All years" values={years} value={year || ''} change={filter('year')} />
        <Filters
          label="Oldest first"
          values={['Newest first']}
          value={newest ? 'Newest first' : ''}
          change={filter('order')}
        />
        <a className="src resetControl" href="#Timeline?">
          Reset
        </a>
        <a className="src" href="#Discussions">
          Read comparisons →
        </a>
      </div>
      {Array.from(new Set(rows.map((r) => r[1].slice(0, 4)))).map((y) => {
        const group = rows.filter((r) => r[1].startsWith(y));
        return (
          <div className="yearGroup" key={y}>
            <div>
              <h3>{y}</h3>
              <small>
                {group.length} note{group.length === 1 ? '' : 's'}
              </small>
            </div>
            <div>
              {group.map(([n, d, title, url, h], i) => {
                const v = sourceVideo(url);
                return (
                  <div className="evidence" key={i}>
                    <a href={person(n)}>
                      <Pic name={n} />
                    </a>
                    <div>
                      <small>
                        {n} · {date(d)} <Affiliation name={n} day={d} id={v?.id} />
                      </small>
                      <a
                        href={v?.href || url}
                        {...(v ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                      >
                        {title.replace(' · ' + n, '')} {v ? '▶' : '↗'}
                      </a>
                      <div className="note">{h}</div>
                    </div>
                    <Save href={url} />
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      <CTA />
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
      {rows.map((x) => {
        const video = sourceVideo(x.url);
        return (
          <div key={x.path} className="folio" aria-label={x.kind}>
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
                  <Affiliation name={x.name} day={x.date} id={video?.id} />
                </div>
              </div>
              <span className="origin" data-ink="">
                {video ? 'Video source' : 'Source'} · {x.source.split(' · ')[0]}
                {video ? ' · ' + new Date(video.t * 1000).toISOString().slice(11, 19) : ''}
              </span>
              <a className="words" data-ink="" href={hrefFor(x.path)}>
                {x.body}
              </a>
              <a href="#Home" className="mark">
                <img width={24} height={24} src="/icon.svg" alt="" />
                <span data-ink="">Singularity Hub</span>
              </a>
            </div>
            {x.context && <p className="quoteContext">{x.context}</p>}
            <div className="row quoteReference">
              {video ? (
                <a className="mainAction" href={video.href}>
                  ▶ Play video{video.t ? ' at ' + video.stamp : ''}
                </a>
              ) : (
                <a className="src" href={x.url} rel="noopener noreferrer" target="_blank">
                  Original source ↗
                </a>
              )}
            </div>
            <Folio
              before={<Save href={hrefFor(x.path)} />}
              embedded
              label={x.kind}
              href={hrefFor(x.path)}
              name={x.name}
              source={x.source + ' · ' + date(x.date)}
              url={x.url}
              body={x.body}
              title={x.kind + ' · ' + x.name}
            />
          </div>
        );
      })}
      {!rows.length ? <NotFound /> : null}
      <CTA />
      <Invitation />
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
  if (page === 'Search' || page === 'Explore') return <Results params={q} explore={page === 'Explore'} />;
  if (page === 'Timeline') return q.get('view') === 'technology' ? <Events q={q} /> : <Timeline q={q} />;
  if (page === 'Lines' || page === 'Share') return <Lines q={q} single={page === 'Share'} />;
  return <Collections />;
}
