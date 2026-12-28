'use client';
import { useState } from 'react';
import { CTA, date, face, Firm, leaders, logo, person, Pic, Search } from './Common';
import books from '@/data/books.json';
import releases from '@/data/releases.json';
import { ForecastCard } from './Forecasts';
import { client, usePublished } from '@/lib/backend';
const companies = ['NVIDIA', 'xAI', 'Anthropic', 'OpenAI', 'Google DeepMind', 'Anthropic · May 2026'];
const ideas = [
  ['The Gentle Singularity', 'gentle-singularity', 3],
  ['AI Is a 5-Layer Cake', 'five-layers', 0],
  ['The decade of agents', 'decade-of-agents', 5],
  ['Learning through self-play', 'self-play', 4],
  ['The compressed 21st century', 'compressed-century', 2],
  ['The bandwidth gap', 'bandwidth', 1],
] as const;
const stats = [
  [13, 12],
  [11, 19],
  [11, 13],
  [14, 14],
  [10, 11],
  [12, 22],
];
export function ReleaseItem({ row }: { row: string[] }) {
  const [, d, title, lab, url, kind] = row;
  return (
    <a className="item44" target="_blank" rel="noopener noreferrer" href={url}>
      <div className="portraits44" dangerouslySetInnerHTML={{ __html: logo(lab) }} />
      <div>
        <small>
          {lab} · {date(d)} · {kind}
        </small>
        <h3>{title}</h3>
      </div>
      <span>Source ↗</span>
    </a>
  );
}
function ReleaseCTA() {
  return (
    <div className="releaseSignup">
      <span>Follow AI releases through the Hub’s posts and interviews.</span>
      <a href="#Updates">Subscribe for free →</a>
    </div>
  );
}
export function Releases({ company }: { company: string }) {
  const labs = ['', ...new Set(releases.map((r) => r[3]).sort())],
    lab = labs.includes(company) ? company : '',
    rs = releases.filter((r) => !lab || r[3] === lab);
  return (
    <div className="hub44 releaseIndex">
      <h1>Releases</h1>
      <nav className="releaseFilters" aria-label="Filter releases by company">
        {labs.map((l) => (
          <a
            key={l}
            href={'#Releases' + (l ? '?lab=' + l : '')}
            aria-current={l === lab ? 'page' : undefined}
          >
            {l || 'All companies'}
          </a>
        ))}
      </nav>
      <div className="releaseCount">
        <span>
          {rs.length} releases · Latest {date(rs[0][1])} · Pending review
        </span>
        <a className="src" href={'#People?section=Companies' + (lab ? '&lab=' + lab : '')}>
          {lab || 'Explore companies'} →
        </a>
      </div>
      <ReleaseCTA />
      {rs.map((r) => (
        <ReleaseItem key={r[0]} row={r} />
      ))}
    </div>
  );
}
export function Nominate({
  standalone = false,
  initialName = '',
}: {
  standalone?: boolean;
  initialName?: string;
}) {
  const [message, set] = useState(''),
    [name, enter] = useState(initialName);
  return (
    <div className={standalone ? 'story request12' : 'invite16'}>
      {standalone ? (
        <>
          <h2>Who should we add next?</h2>
          <p>Nominate an AI thinker for the directory.</p>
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
        onSubmit={async (e) => {
          e.preventDefault();
          if (!name.trim()) return;
          if (process.env.NEXT_PUBLIC_HUB_APP_URL) {
            window.location.assign(
              process.env.NEXT_PUBLIC_HUB_APP_URL +
                '/#Request?' +
                new URLSearchParams({ name: name.trim() }),
            );
            return;
          }
          try {
            if (!client) throw Error();
            const { error } = await client
              .from('hub_feedback')
              .insert({ kind: 'nomination', message: name.trim() });
            if (error) throw error;
            set('Nomination sent for review.');
            enter('');
          } catch {
            set('Could not submit. Please try again later.');
          }
        }}
      >
        <input
          id="nominee74"
          required
          maxLength={70}
          aria-label="Person’s name"
          value={name}
          onChange={(e) => enter(e.target.value)}
          placeholder="Who do you have in mind?"
          autoComplete="off"
        />
        <button className="mainAction">
          {process.env.NEXT_PUBLIC_HUB_APP_URL ? 'Continue nomination →' : 'Nominate'}
        </button>
      </form>
      <p className="note">Nominations are reviewed before publication.</p>
      <div role="status" id="voteMessage12">
        {message}
      </div>
      {!standalone && (
        <a className="more16" href="#Request">
          See all nominations →
        </a>
      )}
    </div>
  );
}
function Highlights({
  title,
  link,
  footer,
  items,
}: {
  title: string;
  link: string;
  footer: string;
  items: string[][];
}) {
  return (
    <div className="group21" data-group21={title}>
      <h2>
        <a href={link}>
          {title}
          <span aria-hidden>→</span>
        </a>
      </h2>
      {items.map(([href, src, t, sub]) => (
        <a className="item21" key={href} href={href}>
          <img className={title === 'Library' ? 'cover21' : 'miniFace'} alt="" src={src} loading="lazy" />
          <span>
            <b>{t}</b>
            <small>{sub}</small>
          </span>
        </a>
      ))}
      <a className="foot21" href={link}>
        {footer} →
      </a>
    </div>
  );
}
export default function Home() {
  const { entries } = usePublished('edition');
  return (
    <div className="landing15">
      <div className="home">
        <h1>Singularity Hub</h1>
        <p>
          Keep up with what’s happening in AI today and explore the ideas, interviews and forecasts behind
          it.
        </p>
        <Search />
        <div className="faces">
          {leaders.map((n, i) => (
            <a key={n} className="face" href={person(n)}>
              <img width="210" height="210" src={face(n)} alt="" />
              <b>{n}</b>
              <Firm name={companies[i]} />
            </a>
          ))}
        </div>
      </div>
      <div className="returnLine">
        <a href="#Today">
          <div className="dailyName">
            <strong>Today in AI</strong>
            <small>Dec 27, 2026 · 4 updates</small>
          </div>
          <span className="dailyHeadline">
            <Pic name="Geoffrey Hinton" />
            <span>
              <b>Geoffrey Hinton</b>Who chooses what kind of AI we build?
            </span>
          </span>
          <span className="dailyEnter">
            Open daily archive <span aria-hidden>→</span>
          </span>
        </a>
      </div>
      {entries[0] && (
        <a className="hubNote" href={'#Edition/' + entries[0].slug}>
          <small>Latest edition</small>
          <h3>{entries[0].title}</h3>
        </a>
      )}
      <div className="directory21">
        <Highlights
          title="Ideas"
          link="#Ideas"
          footer="All 18 signature ideas"
          items={ideas.map(([t, k, i]) => ['#Idea?id=' + k, face(leaders[i]), t, leaders[i]])}
        />
        <Highlights
          title="People"
          link="#People"
          footer="All people"
          items={leaders.map((n, i) => [
            person(n),
            face(n),
            n,
            stats[i][0] + ' notes · ' + stats[i][1] + ' videos',
          ])}
        />
        <Highlights
          title="Library"
          link="#Library?view=books"
          footer="All 12 books"
          items={[4, 7, 11, 8, 10, 9].map((i) => [
            '#Book?id=' + books[i].id,
            '/books/' + i + '.svg',
            books[i].title,
            books[i].author,
          ])}
        />
      </div>
      <div className="path21">
        <a className="back44 foot21" href="#CatchUp">
          Catch up →
        </a>
        <a className="foot21" href="#Library">
          Library · 631 sources →
        </a>
        <a className="foot21" href="#Timeline?view=technology">
          Technology timeline →
        </a>
        <a className="foot21" href="#People?section=Discussions">
          Discussions →
        </a>
        <a className="foot21" href="#Exchanges">
          On X →
        </a>
        <button
          className="foot21"
          onClick={() => document.getElementById('latestReleases')?.scrollIntoView({ behavior: 'smooth' })}
        >
          Releases ↓
        </button>
      </div>
      <a className="foot21" href="#CatchUp?tab=Latest&all=1">
        Latest from AI labs &amp; researchers →
      </a>
      <CTA />
      <div className="archiveInvitation">
        <span>Found something worth paying for?</span> <a href="#Contribute">Support Singularity Hub →</a>
      </div>
      <div className="band15">
        <div className="heading15">
          <h2>Featured prediction</h2>
          <a href="#Forecasts">All forecasts →</a>
        </div>
        <ForecastCard id="36" featured />
      </div>
      <div className="pair16">
        <Nominate />
      </div>
      <section className="band15 hub44" id="latestReleases">
        <div className="heading15">
          <h2>Releases</h2>
          <a href="#Releases">All {releases.length} releases →</a>
        </div>
        <p className="note">
          Newest first · <a href="#People?section=Companies">Explore companies and model histories →</a>
        </p>
        {releases.slice(0, 6).map((r) => (
          <ReleaseItem key={r[0]} row={r} />
        ))}
        <details>
          <summary>View {releases.length - 6} more releases</summary>
          {releases.slice(6).map((r) => (
            <ReleaseItem key={r[0]} row={r} />
          ))}
        </details>
        <ReleaseCTA />
      </section>
    </div>
  );
}
