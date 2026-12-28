'use client';
import { useEffect, useRef, useState } from 'react';
import concepts from '@/data/knowledge-concepts.json';
import affiliations from '@/data/interview-affiliations.json';
import portraits from '@/data/knowledge-portraits.json';
import quotes from '@/data/lines.json';
import books from '@/data/books.json';
import relatedBooks from '@/data/related-books.json';
import sourceData from '@/data/sources.json';
import studies from '@/data/research.json';
import notes from '@/data/notes.json';
import { date, Filters, Firm, leaders, NotFound, Pic, person, Save, Share, CTA } from './Common';
const out = { target: '_blank', rel: 'noopener noreferrer' };
export type Note = [string, string, string, string, string, string, string[], string?, string?];
export type Source = [
  string,
  string,
  string,
  string,
  string,
  { id: string; body: string; authors?: string[] }?,
];
export const sources = sourceData as Source[];
export function Affiliation({ name, day, id }: { name: string; day: string; id?: string }) {
  const year = Number(day.slice(0, 4));
  const full = day.length === 10 ? day : '';
  const active = (start: string, end = '9999') => full >= start && full < end;
  const jobs = [
    year >= 1993 && (year < 2026 || active('2026-01-01', '2026-10-01') || active('2026-11-23')) ? 2 : -1,
    active('2023-07-12', '2026-02-02') || year === 2024 || year === 2025
      ? 9
      : year >= 2009 && (year < 2023 || active('2023-01-01', '2023-07-12'))
        ? 7
        : -1,
    year >= 2022 || active('2021-08-01')
      ? 0
      : year === 2018 || year === 2019 || active('2020-01-01', '2020-12-01')
        ? 5
        : -1,
    year >= 2024 || active('2023-01-01', '2023-11-17') || active('2023-11-30')
      ? 6
      : year >= 2016 && year < 2023
        ? 4
        : -1,
    year >= 2024 || active('2023-04-20') ? 1 : -1,
    year === 2016
      ? 4
      : active('2023-03-01', '2024-02-01')
        ? 3
        : (year >= 2018 && year <= 2021) || active('2022-01-01', '2022-07-01')
          ? 8
          : -1,
  ];
  const item =
    (id && affiliations.find((a) => a.episodes.includes(id))) || affiliations[jobs[leaders.indexOf(name)]];
  return item ? (
    <a className="dated" title="Affiliation at publication · View evidence" {...out} href={item.url}>
      <Firm name={item.name} />
    </a>
  ) : null;
}
export function Continue({ onMore, auto = false }: { onMore: () => void; auto?: boolean }) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!auto || !button.current || !window.IntersectionObserver) return;
    const io = new IntersectionObserver(
      (rows) => {
        if (rows.some((r) => r.isIntersecting && r.target.isConnected)) onMore();
      },
      { rootMargin: '900px 0px' },
    );
    io.observe(button.current);
    return () => io.disconnect();
  }, [auto, onMore]);
  return (
    <button ref={button} className="more solid" onClick={onMore}>
      Show more
    </button>
  );
}
export function Invitation() {
  return (
    <div className="archiveInvitation">
      <span>Found something worth paying for?</span> <a href="#Contribute">Support Singularity Hub →</a>
    </div>
  );
}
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
export function Volumes({ all = false, list }: { all?: boolean; list?: typeof books }) {
  return (
    <div className={'volumes ' + (all ? '' : 'shortList')}>
      {(list || books.slice(all ? 0 : 6)).map((b) => (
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
  const next = books[(books.indexOf(b) + 1) % books.length];
  const idea = concepts.find((x) => x.id === b.idea);
  return (
    <>
      <a className="src" href="#Library?view=books">
        ← The Singularity Bookshelf
      </a>
      <div className="volumePage">
        <div>
          <Jacket b={b} />
          <p className="note">Archive jacket{b.i === 0 ? ' · Published in Selected Stories' : ''}</p>
        </div>
        <div>
          <small>
            BEFORE IT HAPPENED &nbsp; / &nbsp; {b.year} · {b.kind === 'Forecast' ? 'Book' : b.kind}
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
          <aside>{b.prompt}</aside>
          <div className="row">
            {idea && (
              <a className="chip" href={'#Idea?id=' + b.idea}>
                <Pic name={idea.name} />
                {idea.title} →
              </a>
            )}
            <a className="src" href={base(next)}>
              Next · {next.title} →
            </a>
          </div>
          <div className="hubActions">
            <Save href={base(b)} />
            <Share href={base(b)} />
          </div>
        </div>
      </div>
      <CTA />
      <Invitation />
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
export function SourceRow({ row }: { row: Source }) {
  const [n, d, t, url, k] = row,
    video = url.match(/(?:[?&]v=|youtu\.be\/)([\w-]{11})/),
    href = video ? '#Episode?v=' + video[1] : url;
  const related = video ? [] : entries.filter((r) => r[0] === n && r[3] === url);
  const lines = video ? [] : quotes.filter((r) => r.name === n && r.url === url);
  const annotated = related.length > 0 || lines.length > 0;
  const label =
    video || /on-demand|ted.com\/talks|slideslive/.test(url)
      ? '▶ Video · ' + k
      : k === 'Paper'
        ? '▤ Research paper'
        : url.includes('transcript')
          ? '▤ Written transcript'
          : /nytimes.com.*pod|therobotbrains/.test(url)
            ? '◉ Podcast'
            : url.includes('dwarkesh.com')
              ? '▶ Video & transcript'
              : k === 'Panel'
                ? 'Event page · Panel'
                : '▤ Written · ' + (k === 'Source' ? 'Article' : k);
  if (row[5])
    return (
      <article className="searchSource">
        <a style={{ float: 'left', margin: '0 12px 8px 0' }} href={person(n)}>
          <Pic name={n} />
        </a>
        <small>
          <a href={person(n)}>{n}</a> · {k} · {d}
        </small>
        <strong>
          <a href={'#Record?id=' + encodeURIComponent(row[5].id)}>{t} →</a>
        </strong>
        {row[5].authors && <p>{row[5].authors.join(', ')}</p>}
        <a className="src" {...out} href={url}>
          Open source ↗
        </a>
      </article>
    );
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
          <Affiliation name={n} day={d} id={video?.[1]} />
        </div>
      </div>
      <div>
        {annotated ? (
          <details className="libNote20">
            <summary>{t}</summary>
            <small>From Singularity Hub</small>
            {related.map((r) => (
              <div key={r[4]}>
                <h4>{r[4]}</h4>
                <p>{r[5]}</p>
                {r[8] && (
                  <a className="src" href={'#Prediction?id=' + entries.indexOf(r)}>
                    Vote on this prediction →
                  </a>
                )}
              </div>
            ))}
            {lines.map((l) => (
              <div key={l.path}>
                <h4>“{l.body}”</h4>
                <p>{l.context}</p>
              </div>
            ))}
          </details>
        ) : (
          <a href={href} {...(video ? {} : out)}>
            <b>
              {t}
              {video ? '' : ' ↗'}
            </b>
          </a>
        )}
        <em>
          {label}
          {annotated ? ' · Read notes here' : ''}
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
export function sourceVideo(url: string) {
  const id = url.match(/(?:[?&]v=|youtu\.be\/)([\w-]{11})/)?.[1];
  const t = Number(url.match(/[?&]t=(\d+)/)?.[1] || 0);
  return id
    ? {
        id,
        t,
        href: '#Watch?v=' + id + '&t=' + t,
        stamp: new Date(t * 1000).toISOString().slice(t >= 3600 ? 11 : 14, 19),
      }
    : null;
}
export function NoteRow({ row }: { row: Note }) {
  const [n, d, title, url, h, b, tags, deadline, test] = row;
  const video = sourceVideo(url),
    id = entries.indexOf(row);
  return (
    <div className="sourceNote">
      <div className="authorLine">
        <a href={person(n)}>
          <Pic name={n} />
          {n}
        </a>
        <Affiliation name={n} day={d} id={video?.id} />
        <small>{date(d)}</small>
      </div>
      <h3>{title}</h3>
      <div className="row">
        {video ? (
          <a className="mainAction" href={video.href}>
            ▶ Play video{video.t ? ' at ' + video.stamp : ''}
          </a>
        ) : (
          <a className="mainAction" href={url} {...out}>
            Open original source ↗
          </a>
        )}
        <Save href={'#Share?item=%2Fnotes%2F' + (id + 1)} />
        <button
          type="button"
          className="reportLink"
          data-reader-note="correction"
          data-record={'/notes/' + (id + 1)}
        >
          Report an inaccuracy
        </button>
      </div>
      <p className="note">Archive note · Editorial summary</p>
      <b>{h}</b>
      <p>{b}</p>
      {test && (
        <details>
          <summary>{deadline || 'What to watch'}</summary>
          <p>{test}</p>
          <a className="src" href={'#Prediction?id=' + id}>
            Vote on this prediction →
          </a>
        </details>
      )}
      <div className="extras">
        <div className="row">
          {tags.map((tag) => (
            <a className="tag" key={tag} href={'#Archive?idea=' + encodeURIComponent(tag)}>
              {tag}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
function Writing() {
  const readings = [
    [
      'we-must-pace-the-frontier-part-2',
      '2026-11',
      'Which rules should apply across labs, and what can a company do before legislation passes?',
    ],
    [
      'we-must-pace-the-frontier',
      '2026-09',
      'Why Amodei wants work on safety to catch up with new model capabilities.',
    ],
    [
      'policy-on-the-ai-exponential',
      '2026-06',
      'How policy can change as evidence about AI risks accumulates.',
    ],
    [
      'the-adolescence-of-technology',
      '2026-01',
      'What could go wrong as powerful AI arrives, and which decisions could change the outcome?',
    ],
    [
      'the-urgency-of-interpretability',
      '2025-04',
      'Why inspecting the internal workings of a model matters even when its answers seem correct.',
    ],
    [
      'on-deepseek-and-export-controls',
      '2025-01',
      'How access to advanced chips affects the competition to build capable models.',
    ],
    [
      'machines-of-loving-grace',
      '2024-10',
      'What faster scientific research might mean for health, poverty and human agency.',
    ],
  ];
  return (
    <>
      <div className="row between">
        <h2>Dario Amodei’s writing</h2>
        <a className="src" {...out} href="https://darioamodei.com/">
          Author’s index ↗
        </a>
      </div>
      <p>Two essays and five short posts listed on his site. Checked December 26, 2026.</p>
      <div className="row">
        <a className="chip" href="#Library?person=Dario+Amodei">
          Full library
        </a>
        <a className="chip" href="#Library?person=Dario+Amodei&type=Op-ed">
          Op-eds
        </a>
        <a className="chip" href="#Listen?person=Dario+Amodei">
          Interviews
        </a>
      </div>
      {readings.map(([slug, month, text]) => {
        const r = sources.find((r) => r[3].endsWith('/' + slug));
        if (!r) return null;
        return (
          <div className="writing10" key={slug}>
            <Pic name={r[0]} />
            <div>
              <small>
                {date(month + '-01').replace(' 1,', '')} · {r[4]}
              </small>
              <h3>{r[2]}</h3>
              <p>{text}</p>
              <div className="row">
                <a className="mainAction" href={r[3]} {...out}>
                  {r[4] === 'Essay' ? 'Read essay' : 'Read post'} ↗
                </a>
                <Save href={r[3]} />
              </div>
            </div>
          </div>
        );
      })}
      <CTA />
      <Invitation />
    </>
  );
}
export default function Library({ route }: { route: string }) {
  const [page, params] = route.split('?'),
    q = new URLSearchParams(params),
    view = q.get('view'),
    query = q.get('q')?.trim() || '',
    size = page === 'Library' ? 32 : 16;
  const check = (value: string) =>
    query
      .toLowerCase()
      .split(/\s+/)
      .every((term) => value.toLowerCase().includes(term));
  const archiveTag =
    page === 'Archive' && entries.some((row) => row[6].includes(q.get('filter') || ''))
      ? q.get('filter')
      : '';
  const name = q.get('person') || (!archiveTag && q.get('filter')) || '',
    kind = archiveTag || q.get('idea') || q.get('type') || '',
    year = q.get('year') || '',
    order = ['asc', 'Oldest first'].includes(q.get('order') || '') ? 'Oldest first' : '';
  const [limit, more] = useState(size);
  const update = (field: string) => (value: string) => {
    const next = new URLSearchParams(q);
    if (archiveTag) {
      next.delete('filter');
      next.set('idea', archiveTag);
    }
    if (value) next.set(field, value);
    else next.delete(field);
    location.hash = page + '?' + next;
  };
  const reset = (
    <a className="src resetControl" href={'#' + page + '?'}>
      Reset
    </a>
  );
  const next = (count: number) =>
    !count ? (
      <p className="hubEmpty">No matches. Try clearing a filter.</p>
    ) : limit < count ? (
      <Continue auto={page === 'Library'} onMore={() => more(limit + size)} />
    ) : null;
  if (page === 'Library' && view === 'writing') return <Writing />;
  if (page === 'Book') return <Book id={q.get('id') || ''} />;
  if (page === 'Library' && view === 'books')
    return (
      <>
        <div className="atlas">
          <ShelfHeader all />
          <h3 className="shelfTitle">Before It Happened</h3>
          <p>
            Twelve books, stories and plays about the future. Read the fiction as speculation and test the
            forecasts against their original terms.
          </p>
          <Volumes all />
          <div className="hub44">
            <h2>More books by people in the Hub</h2>
            {relatedBooks.map(([author, publication, title, href]) => (
              <a className="item44" key={href} href={href} {...out}>
                <div className="portraits44">
                  <Pic name={author} />
                </div>
                <div>
                  <small>
                    {author} · {publication}
                  </small>
                  <h3>{title}</h3>
                </div>
                <span>Source ↗</span>
              </a>
            ))}
          </div>
          <p className="note">
            Select a title to read or buy the book. These are editorial selections. No endorsement by a
            featured author is implied.
          </p>
        </div>
        <CTA />
        <Invitation />
      </>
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
        <div className="story">
          <h2>How to read the record</h2>
          <h3>How we check a signature idea</h3>
          <p>
            Start with the speaker’s words. Record the author, publication date, original link and passage or
            timecode. Separate our explanation from direct quotes. A repeated interview can confirm what a
            person said. It cannot independently prove a prediction.
          </p>
          <p>
            <a className="src" href="#Idea?id=five-layers">
              Huang’s five layers
            </a>{' '}
            is the first source check. Its wording was matched to the essay using AI. Other signature ideas
            have linked sources and await this review. No independent model checks or human sign-offs are
            claimed.
          </p>
          <h3>What counts as a disagreement?</h3>
          <p>
            Compare the same metric, time frame and assumptions. A revised figure is a correction. A later
            position may be a change of mind. A direct conflict requires incompatible claims under the same
            conditions. If the evidence is incomplete, leave the question open.
          </p>
          <p>
            Check sources separately for supporting evidence and counterevidence. Inspect citations for
            overlap and verify each extract against the original text. Independent accounts of one interview
            still describe a single event. Editors can review a draft, cite the evidence and record a decision
            before publication. Only authorized editors can publish entries.
          </p>
          <p className="lead">
            Singularity Hub collects dated claims about AI and gives readers a way to test them.
          </p>
          <h3>People and organizations</h3>
          <p>
            Open Roles over time on a profile for dated sources. A logo on an item identifies an affiliation
            at publication, not sponsorship. We leave uncertain periods unmarked. For papers the date may
            refer to publication after the work took place. Company symbols use Simple Icons and Lobe Icons.
            The portraits are illustrations.
          </p>
          <h3>Attribution</h3>
          <p>
            The archive contains 71 AI-assisted editorial summaries from 65 sources. Headlines and summaries
            are paraphrases. A profile can include coauthored work or company reports about a talk. Open the
            original before quoting. Dates show publication month.
          </p>
          <h3>Forecasts</h3>
          <p>
            The horizon comes from the source. The test underneath is ours. Pending means we have yet to
            adjudicate the claim, even if the date has passed. Conditional forecasts stay conditional.
          </p>
          <h3>Portraits and interviews</h3>
          <p>
            The portraits are AI-generated illustrations. Interview headings are editorial paraphrases. Video
            dates refer to publication. Year-only entries follow precisely dated releases from the same year.
            We embed publisher players and link to the originals. We do not republish full transcripts. We
            index terms in selected answers from Lex Fridman and Dwarkesh Patel interviews. Timestamps follow
            transcripts or chapter outlines and can vary by edit. The full recordings remain with their
            publishers.
          </p>
          <p>
            Library items include personal writing, talks, credited papers and company reporting. NVIDIA
            coverage may mention Jensen Huang without being written by him. Bibliographic records come from
            publisher feeds, OpenAlex and arXiv.
          </p>
          <h3>Research</h3>
          <p>
            OpenAlex supplies bibliographic metadata and keywords for a selection of papers, reports and
            preprints. Searches favor highly cited work. Topic labels are editorial, dates refer to the
            indexed version and credits show up to three authors. DOI formats were checked. Individual papers
            have not all been read.
          </p>
          <h3>Search and saved items</h3>
          <p>
            Search matches words across topic headings, notes, titles and selected speech. The research index
            supports partial matches. Signed-out readers can save entries in this browser when local storage
            is available. You can copy your selection or download Markdown or JSON with links to original
            sources. The timeline counts archive notes by publication year. Signature ideas include source
            titles, shared research terms and editorial labels, identified on each page.
          </p>
        </div>
        <CTA />
      </>
    );
  if (page === 'Research') {
    const matches = papers.filter((r) => (!name || r[3] === name) && check(r.join(' ')));
    return (
      <>
        {sub}
        <h2>Research index</h2>
        <p>Selected papers and preprints from OpenAlex. {query && 'Matching “' + query + '”.'}</p>
        <div className="row">
          <Filters
            label="All topics"
            values={sorted(papers.map((r) => r[3]))}
            value={name}
            change={update('filter')}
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
                </a>
              </div>
            </article>
          ))}
        </div>
        {next(matches.length)}
        <CTA />
        <Invitation />
      </>
    );
  }
  const archived = page === 'Archive',
    data = archived ? entries : sources,
    shelf = !name && !kind && !year && !view && !query;
  const rows = data
    .filter(
      (r) =>
        (!name || r[0] === name) &&
        (!kind || (archived ? (r as Note)[6].includes(kind) : r[4] === kind)) &&
        (!year || r[1].startsWith(year)) &&
        check(r.join(' ')),
    )
    .sort((a, b) => (order ? 1 : -1) * a[1].localeCompare(b[1]));
  const filters = (
    <div className="row">
      <Filters
        label="All people"
        values={archived ? sorted(data.map((r) => r[0])) : leaders}
        value={name}
        change={update(archived ? 'filter' : 'person')}
      />
      <Filters
        label={archived ? 'All ideas' : 'All formats'}
        values={sorted(archived ? entries.flatMap((r) => r[6]) : sources.map((r) => r[4]))}
        value={kind}
        change={update(archived ? 'idea' : 'type')}
      />
      <Filters
        label="All years"
        values={sorted(data.map((r) => r[1].slice(0, 4))).reverse()}
        value={year}
        change={update('year')}
      />
      <Filters label="Newest first" values={['Oldest first']} value={order} change={update('order')} />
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
        <CTA />
      </>
    );
  return (
    <>
      {name && (
        <a className="bread" href={person(name)}>
          <img className="miniFace" alt="" src={(portraits as Record<string, string>)[name]} />
          {name}
        </a>
      )}
      <ShelfHeader />
      {(!name || name === 'Dario Amodei') && (
        <p>
          <a className="src" href="#Library?view=writing&person=Dario+Amodei">
            Dario Amodei’s essays &amp; short posts →
          </a>
        </p>
      )}
      {shelf && (
        <>
          <div className="row between">
            <h3 className="shelfTitle">The Singularity Bookshelf</h3>
            <a className="src" href="#Library?view=books">
              Explore all books →
            </a>
          </div>
          <Volumes />
          <h3 className="shelfTitle">Original sources</h3>
        </>
      )}
      {filters}
      <p>{rows.length} items</p>
      <div id="libRows20">
        {rows.slice(0, limit).map((r, i) => (
          <SourceRow key={i} row={r as Source} />
        ))}
      </div>
      {next(rows.length)}
      <CTA />
      <Invitation />
    </>
  );
}
