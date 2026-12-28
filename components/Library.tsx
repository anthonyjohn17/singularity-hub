'use client';
import { useState } from 'react';
import books from '@/data/books.json';
import sourceData from '@/data/sources.json';
import studies from '@/data/research.json';
import notes from '@/data/notes.json';
import { date, Filters, Firm, leaders, NotFound, Pic, person, Save, Share, CTA } from './Common';
const out = { target: '_blank', rel: 'noopener noreferrer' };
export type Note = [string, string, string, string, string, string, string[], string?, string?];
const sources = sourceData as string[][];
const papers = studies as [number, string, string, string, string, string[]][];
export const entries = notes as Note[];
const sorted = (v: string[]) => [...new Set(v)].sort();
const active = (v: boolean) => (v ? 'page' : undefined);
const base = (b: (typeof books)[number]) => '#Book?id=' + b.id;
function Jacket({ b }: { b: (typeof books)[number] }) {
  return (
    <div className="jacket10">
      <img src={'/books/' + b.i + '.svg'} alt={b.title + ' · ' + b.author} />
    </div>
  );
}
function Volumes({ all = false }: { all?: boolean }) {
  return (
    <div className={'volumes ' + (all ? '' : 'shortList')}>
      {books.slice(all ? 0 : 6).map((b) => (
        <div key={b.id}>
          <a className="volume" href={base(b)}>
            <Jacket b={b} />
            {all && (
              <>
                <b className="bookTitle10">{b.title}</b>
                <small>
                  {b.year} · {b.kind}
                </small>
                <strong>{b.question}</strong>
              </>
            )}
          </a>
          {all && <Save href={base(b)} />}
        </div>
      ))}
    </div>
  );
}
function Book({ id }: { id: string }) {
  const b = books.find((x) => x.id === id);
  if (!b) return <NotFound />;
  return (
    <>
      <a className="src" href="#Library?view=books">
        ← The Singularity Bookshelf
      </a>
      <div className="volumePage">
        <div>
          <Jacket b={b} />
          <p className="note">Archive jacket</p>
        </div>
        <div>
          <small>
            BEFORE IT HAPPENED &nbsp; / &nbsp; {b.year} · {b.kind}
          </small>
          <h2>{b.title}</h2>
          <p>{b.author}</p>
          <div className="row">
            <a className="mainAction book11" href={b.url} {...out}>
              Get the book ↗
            </a>
          </div>
          <h3>{b.question}</h3>
          <p>{b.about}</p>
          <small>ARCHIVE COMPARISON</small>
          <p>{b.comparison}</p>
          <h3>{b.prompt}</h3>
          <div className="hubActions">
            <Save href={base(b)} />
            <Share href={base(b)} />
            <a className="src" href={'#Idea?id=' + b.idea}>
              Explore the related idea →
            </a>
          </div>
        </div>
      </div>
      <CTA />
    </>
  );
}
function ShelfHeader({ all = false }: { all?: boolean }) {
  return (
    <div className="row between ideaHeading">
      <h2>Library</h2>
      <nav className="ideaNav" aria-label="Library sections">
        <a href="#Library?view=sources" aria-current={active(!all)}>
          Sources
        </a>
        <a href="#Library?view=books" aria-current={active(all)}>
          Bookshelf
        </a>
      </nav>
    </div>
  );
}
function SourceRow({ row }: { row: string[] }) {
  const [n, d, t, url, k] = row,
    video = url.match(/(?:[?&]v=|youtu\.be\/)([\w-]{11})/),
    href = video ? '#Episode?v=' + video[1] : url;
  const firm = ['NVIDIA', 'Tesla', 'Anthropic', 'OpenAI', 'Google DeepMind', 'Eureka Labs'][
    leaders.indexOf(n)
  ];
  return (
    <div className="line">
      <div className="personRow">
        <a href={person(n)}>
          <Pic name={n} />
        </a>
        <div>
          <a href={person(n)}>
            <b>{n}</b>
          </a>
          <em>{d}</em>
          {firm && (
            <a className="dated" href={'#People?section=Companies&lab=' + encodeURIComponent(firm)}>
              <Firm name={firm} />
            </a>
          )}
        </div>
      </div>
      <div>
        <a href={href} {...(video ? {} : out)}>
          <b>{t}</b>
        </a>
        <em>
          {video ? '▶ Video · ' : ''}
          {k}
        </em>
      </div>
      <span>
        <a href={href} {...(video ? {} : out)}>
          {video ? 'View video details' : 'Open source ↗'}
        </a>{' '}
        <Save href={href} />
      </span>
    </div>
  );
}
export function NoteRow({ row }: { row: Note }) {
  const [n, d, title, url, h, b, tags, deadline, test] = row;
  return (
    <div className="sourceNote">
      <div className="authorLine">
        <a href={person(n)}>
          <Pic name={n} />
          {n}
        </a>
        <time>{date(d)}</time>
      </div>
      <h3>{h}</h3>
      <p>{b}</p>
      {test && (
        <details>
          <summary>{deadline || 'What to watch'}</summary>
          <p>{test}</p>
        </details>
      )}
      <div className="hubActions">
        {tags.map((tag) => (
          <a className="tag" key={tag} href={'#Archive?idea=' + encodeURIComponent(tag)}>
            {tag}
          </a>
        ))}
        <a className="src" {...out} href={url}>
          {title} ↗
        </a>
        <Save href={url} />
      </div>
    </div>
  );
}
export default function Library({ route }: { route: string }) {
  const [page, params] = route.split('?'),
    q = new URLSearchParams(params),
    view = q.get('view');
  const [name, setName] = useState(q.get('person') || q.get('filter') || ''),
    [kind, setKind] = useState(q.get('idea') || q.get('type') || ''),
    [year, setYear] = useState(q.get('year') || ''),
    [order, setOrder] = useState(q.get('order') === 'asc' ? 'Oldest first' : ''),
    [limit, more] = useState(32);
  const reset = (
    <a
      className="src resetControl"
      href={'#' + page + '?'}
      onClick={() => {
        setName('');
        setKind('');
        setYear('');
        setOrder('');
        more(32);
      }}
    >
      Reset
    </a>
  );
  const next = (count: number) =>
    !count ? (
      <p className="hubEmpty">No matches. Try clearing a filter.</p>
    ) : limit < count ? (
      <button className="mainAction" onClick={() => more(limit + 32)}>
        Show more ({count - limit})
      </button>
    ) : null;
  if (page === 'Book') return <Book id={q.get('id') || ''} />;
  if (page === 'Library' && view === 'books')
    return (
      <div className="atlas">
        <ShelfHeader all />
        <h3 className="shelfTitle">Before It Happened</h3>
        <p>
          Twelve books, stories and plays about the future. Read the fiction as speculation and test the
          forecasts against their original terms.
        </p>
        <Volumes all />
        <CTA />
      </div>
    );
  const sub = (
    <div className="secondary">
      {[
        ['Research', 'Research'],
        ['Archive', 'Notes'],
        ['Method', 'Method'],
      ].map(([to, label]) => (
        <a key={to} className={page === to ? 'selected' : ''} href={'#' + to}>
          {label}
        </a>
      ))}
    </div>
  );
  if (page === 'Method')
    return (
      <>
        {sub}
        <div className="desk45">
          <h2>Sources &amp; method</h2>
          <h3>What counts as evidence?</h3>
          <p>
            Each record links to a dated publication, talk, interview, paper or announcement. Open the
            original source to check context. Affiliation dates refer to the time of publication where
            available.
          </p>
          <h3>Quotations and interpretation</h3>
          <p>
            Quoted language belongs to the speaker. Summaries, comparisons and questions are editorial
            readings. A video timestamp opens the relevant portion of an interview. Papers indexed through
            OpenAlex may include preprints.
          </p>
          <h3>How to read a forecast</h3>
          <p>
            Compare the claim with its original wording, horizon, conditions and the proposed test. Reader
            votes express opinions. Editors assess evidence independently and keep revisions.
          </p>
          <h3>Coverage</h3>
          <p>
            This edition contains a selection of records through December 27, 2026. Dates with no records
            indicate a gap in coverage.
          </p>
          <div className="hubActions">
            <a className="src" href="#Library">
              Browse sources →
            </a>
            <button data-reader-note="correction">Report an inaccuracy</button>
          </div>
        </div>
      </>
    );
  if (page === 'Research') {
    const matches = papers.filter((r) => !name || r[3] === name);
    return (
      <>
        {sub}
        <h2>Research index</h2>
        <p>Selected papers and preprints from OpenAlex. </p>
        <div className="row">
          <Filters
            label="All topics"
            values={sorted(papers.map((r) => r[3]))}
            value={name}
            change={setName}
          />
          {reset}
        </div>
        <p className="note">{matches.length} research records</p>
        <div className="list">
          {matches.slice(0, limit).map(([y, t, url, topic, a], i) => (
            <article key={i}>
              <div>
                <small>{y}</small>
                <p>
                  <a className="tag" href={'#Research?filter=' + encodeURIComponent(topic)}>
                    {topic}
                  </a>
                </p>
              </div>
              <div>
                <h3>
                  <a {...out} href={url}>
                    {t}
                  </a>
                </h3>
                <p>{a}</p>
                <a className="src" {...out} href={url}>
                  Open DOI
                </a>{' '}
                <Save href={url} />
              </div>
            </article>
          ))}
        </div>
        {next(matches.length)}
      </>
    );
  }
  const archived = page === 'Archive',
    data = archived ? entries : sources,
    writing = view === 'writing';
  const rows = data
    .filter(
      (r) =>
        (!name || r[0] === name) &&
        (!kind || (archived ? (r as Note)[6].includes(kind) : r[4] === kind)) &&
        (!year || r[1].startsWith(year)) &&
        (!writing || !/interview|video|conversation|podcast|talk/i.test(r[4])),
    )
    .sort((a, b) => (order ? 1 : -1) * a[1].localeCompare(b[1]));
  const filters = (
    <div className="row">
      <Filters label="All people" values={sorted(data.map((r) => r[0]))} value={name} change={setName} />
      <Filters
        label={archived ? 'All ideas' : 'All formats'}
        values={sorted(archived ? entries.flatMap((r) => r[6]) : sources.map((r) => r[4]))}
        value={kind}
        change={setKind}
      />
      <Filters
        label="All years"
        values={sorted(data.map((r) => r[1].slice(0, 4))).reverse()}
        value={year}
        change={setYear}
      />
      <Filters label="Newest first" values={['Oldest first']} value={order} change={setOrder} />
      {reset}
    </div>
  );
  if (archived)
    return (
      <>
        {sub}
        <h2>The archive</h2>
        {filters}
        <p className="note">{rows.length} entries</p>
        <div className="list">
          {rows.slice(0, limit).map((r, i) => (
            <NoteRow key={i} row={r as Note} />
          ))}
        </div>
        {next(rows.length)}
      </>
    );
  return (
    <>
      <ShelfHeader />
      {!writing ? (
        <>
          <p>
            <a className="src" href="#Library?view=writing&person=Dario+Amodei">
              Dario Amodei’s essays &amp; short posts →
            </a>
          </p>
          <div className="row between">
            <h3 className="shelfTitle">The Singularity Bookshelf</h3>
            <a className="src" href="#Library?view=books">
              Explore all books →
            </a>
          </div>
          <Volumes />
        </>
      ) : (
        <a className="src" href="#Library">
          ← All sources
        </a>
      )}
      <h3 className="shelfTitle">{writing ? 'Essays & short posts' : 'Original sources'}</h3>
      {filters}
      <p>{rows.length} items</p>
      <div id="libRows20">
        {rows.slice(0, limit).map((r, i) => (
          <SourceRow key={i} row={r as string[]} />
        ))}
      </div>
      {next(rows.length)}
      <CTA />
    </>
  );
}
