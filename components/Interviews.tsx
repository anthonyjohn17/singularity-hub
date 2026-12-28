'use client';

import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import episodes from '@/data/episodes.json';
import affiliations from '@/data/interview-affiliations.json';
import { CTA, Firm, NotFound, Pic, Save, date, leaders, person } from './Common';
import { Folio } from './KnowledgeFolio';
import { readLocal, writeLocal, usePublished, type Entry } from '@/lib/backend';

type Episode = (typeof episodes)[number];
type Chapter = Episode['parts'][number];
const featured = 'oXqDllZfe5g';
const host = 'https://www.youtube-nocookie.com';
const listen = (name: string) => '#Listen?' + new URLSearchParams({ person: name });
const details = (item: Episode) => '#Episode?v=' + item.id;
const watch = (item: Episode, t = 0) => '#Watch?v=' + item.id + '&t=' + t;
const original = (item: Episode, t: number) =>
  'https://www.youtube.com/watch?v=' + item.id + '&t=' + t + 's';
const stamp = (t: number, full = false) =>
  new Date(t * 1000).toISOString().slice(t >= 3600 || full ? 11 : 14, 19);
const normalized = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
const affiliationByVideo = new Map(affiliations.flatMap((a) => a.episodes.map((id) => [id, a] as const)));
const searchText = (e: Episode) =>
  normalized(
    [
      e.n,
      e.title,
      e.channel,
      e.type,
      e.d,
      affiliationByVideo.get(e.id)?.name,
      ...e.parts.flatMap((p) => [p.h, p.topic]),
    ].join(' '),
  );

function videoID(source: string) {
  try {
    const url = new URL(source);
    const site = url.hostname.replace(/^(www|m)\./, '');
    if (url.protocol !== 'https:' || !['youtu.be', 'youtube.com', 'youtube-nocookie.com'].includes(site))
      return '';
    const path = url.pathname.split('/');
    const id =
      site === 'youtu.be'
        ? path[1]
        : ['embed', 'shorts', 'live'].includes(path[1])
          ? path[2]
          : url.searchParams.get('v');
    return id && /^[\w-]{11}$/.test(id) ? id : '';
  } catch {
    return '';
  }
}

// Only approved YouTube sources become embeds. Other publications keep their source links in Editions.
function catalogWithEdits(entries: Entry[]) {
  const catalog = new Map(episodes.map((e) => [e.id, e]));
  const ids = new Map<string, string>();
  const linked = new Set<string>();
  for (const e of entries) {
    if (e.kind !== 'episode') continue;
    const id = videoID(e.source_url);
    if (!id) continue;
    ids.set(e.slug, id);
    if (linked.has(id)) continue;
    linked.add(id);
    const old = catalog.get(id);
    const channel = String(e.metadata.show || old?.channel || '');
    const d = String(e.metadata.stated_at || old?.d || e.published_at?.slice(0, 10) || '');
    catalog.set(id, {
      id,
      n: e.author,
      d,
      channel,
      title: e.title,
      type: old?.type || 'Interview',
      guide: old?.guide || false,
      thumbnail: 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg',
      parts: old?.parts || [{ t: 0, h: e.title, topic: e.topic, url: e.source_url }],
    });
  }
  for (const e of entries) {
    if (e.kind !== 'chapter') continue;
    const parent = String(e.metadata.episode_slug || '');
    const source = videoID(e.source_url);
    const id = ids.get(parent) || parent || source;
    const old = catalog.get(id);
    const t = Number(e.metadata.at_seconds);
    if (!old || (source && source !== id) || !Number.isSafeInteger(t) || t < 0 || t >= 86400) continue;
    const parts = old.parts.filter((part) => part.t !== t);
    parts.push({ t, h: e.title, topic: e.topic, url: original(old, t) });
    catalog.set(id, { ...old, guide: true, parts: parts.sort((a, b) => a.t - b.t) });
  }
  return Array.from(catalog.values()).sort((a, b) => b.d.localeCompare(a.d));
}

function chapters(item: Episode): Chapter[] {
  if (!item.parts[0]?.t) return item.parts;
  return [{ t: 0, h: 'Opening', topic: 'Opening', url: original(item, 0) }, ...item.parts];
}
function Affiliation({ item }: { item: Episode }) {
  const company = affiliationByVideo.get(item.id);
  return company ? (
    <a
      className="dated"
      title="Affiliation at publication · View evidence"
      target="_blank"
      rel="noopener noreferrer"
      href={company.url}
    >
      <Firm name={company.name} />
    </a>
  ) : null;
}
function VideoCredit({ item }: { item: Episode }) {
  return (
    <div className="credit17">
      <a className="who15" href={listen(item.n)}>
        <Pic name={item.n} />
        {item.n}
      </a>
      <Affiliation item={item} />
    </div>
  );
}
function Poster({ item }: { item: Episode }) {
  const [failed, failedToLoad] = useState(false);
  return (
    <a className="poster17" aria-label={'Play ' + item.n + ' · ' + item.title} href={watch(item)}>
      <span>
        <Pic name={item.n} />
        {item.channel || item.title}
      </span>
      {!failed && (
        <img
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          src={item.thumbnail}
          alt=""
          onError={() => failedToLoad(true)}
        />
      )}
      <b aria-hidden="true">▶</b>
    </a>
  );
}
function VideoInfo({ item, spot = false }: { item: Episode; spot?: boolean }) {
  return (
    <>
      <VideoCredit item={item} />
      <h3>
        <a href={watch(item)}>{item.title}</a>
      </h3>
      <div className="show17">
        {item.channel || item.type} · {date(item.d)}
      </div>
      {spot && (
        <p>
          Can AI labs agree to slow down? Altman discusses what it would take, and who could put thousands
          of AI agents to work.
        </p>
      )}
      <div className="actions17">
        <a className="mainAction" href={watch(item)}>
          ▶ Play video
        </a>
        <a href={details(item)}>{item.guide ? chapters(item).length + ' chapters' : 'Details'}</a>
        <Save href={details(item)} />
      </div>
    </>
  );
}

function Library({ catalog, params }: { catalog: Episode[]; params: URLSearchParams }) {
  const guest = params.get('person') || '';
  const year = params.get('year') || '';
  const oldest = params.get('order') === 'Oldest first';
  const [query, setQuery] = useState(params.get('q') || '');
  const [gallery, setGallery] = useState(false);
  useEffect(() => {
    setGallery(readLocal('interview-gallery', false));
  }, []);
  function layout(gallery: boolean) {
    setGallery(gallery);
    try {
      writeLocal('interview-gallery', gallery);
    } catch {}
  }
  function filter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (query) next.set('q', query);
    else next.delete('q');
    location.hash = 'Listen?' + next;
  }
  const guestEpisodes = guest ? catalog.filter((e) => e.n === guest) : catalog;
  const searchable = useMemo(() => new Map(catalog.map((e) => [e.id, searchText(e)])), [catalog]);
  const years = [...new Set(guestEpisodes.map((e) => e.d.slice(0, 4)))].sort().reverse();
  const words = normalized(query).trim().split(/\s+/).filter(Boolean);
  const shown = guestEpisodes.filter(
    (e) => e.d.startsWith(year) && words.every((w) => searchable.get(e.id)?.includes(w)),
  );
  if (oldest) shown.sort((a, b) => a.d.localeCompare(b.d));
  const spot = !guest && !year && !oldest && catalog.find((e) => e.id === featured);
  return (
    <>
      <div className="showcase">
        {spot && (
          <div className="spot18">
            <h2>Featured interview</h2>
            <div className="feature17">
              <Poster item={spot} />
              <div>
                <VideoInfo item={spot} spot />
              </div>
            </div>
          </div>
        )}
        <div className="catalog18">
          <div>
            <h2>{guest ? guest + ' interviews' : 'Interviews'} &amp; talks</h2>
            <p id="count17" role="status">
              {shown.length} video{shown.length === 1 ? '' : 's'}
            </p>
          </div>
          <div className="view18" role="group" aria-label="Interview layout">
            <button type="button" data-layout="list" aria-pressed={!gallery} onClick={() => layout(false)}>
              List
            </button>
            <button type="button" data-layout="gallery" aria-pressed={gallery} onClick={() => layout(true)}>
              Gallery
            </button>
          </div>
        </div>
        <div className="row">
          <input
            type="search"
            id="find17"
            aria-label="Search interviews"
            placeholder="Search guests, shows or topics"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <select
            aria-label="All years"
            data-filter28="year"
            value={year}
            onChange={(event) => filter('year', event.target.value)}
          >
            <option value="">All years</option>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
          <select
            aria-label="Newest first"
            data-filter28="order"
            value={oldest ? 'Oldest first' : ''}
            onChange={(event) => filter('order', event.target.value)}
          >
            <option value="">Newest first</option>
            <option>Oldest first</option>
          </select>
          <a className="src resetControl" onClick={() => setQuery('')} href="#Listen?">
            Reset
          </a>
        </div>
        <div className="peopleTabs">
          <a className={guest ? '' : 'chosen'} href="#Listen?" onClick={() => setQuery('')}>
            Everyone
          </a>
          {leaders.map((name) => (
            <a
              key={name}
              className={name === guest ? 'chosen' : ''}
              href={listen(name)}
              onClick={() => setQuery('')}
            >
              <Pic name={name} />
              {name.split(' ').at(-1)}
            </a>
          ))}
        </div>
        <div className="gallery17" data-layout-mode={gallery ? 'gallery' : 'list'}>
          {shown.map((e) => (
            <div className="tile17" data-video={e.id} key={e.id}>
              <Poster item={e} />
              <VideoInfo item={e} />
            </div>
          ))}
        </div>
        {!shown.length && (
          <div id="empty17">
            No matching videos. Try a different name or year.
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
          </div>
        )}
      </div>
      <CTA />
    </>
  );
}

function Correction({ href }: { href: string }) {
  return (
    <button
      type="button"
      className="reportLink"
      onClick={() => {
        location.hash = 'Feedback?record=' + encodeURIComponent(href);
      }}
    >
      Report an inaccuracy
    </button>
  );
}
function Invitation() {
  return (
    <div className="archiveInvitation">
      <span>Found something worth paying for?</span> <a href="#Contribute">Support Singularity Hub →</a>
    </div>
  );
}

function Overview({ item, catalog, start }: { item: Episode; catalog: Episode[]; start: number }) {
  const related = catalog.filter((e) => e.n === item.n);
  const next =
    related.length > 1
      ? related[(related.indexOf(item) + 1) % related.length]
      : catalog[(catalog.indexOf(item) + 1) % catalog.length];
  return (
    <>
      <div className="story overview">
        <a className="src" href={listen(item.n)}>
          ← All {related.length} video{related.length === 1 ? '' : 's'} with {item.n}
        </a>{' '}
        <Save href={details(item)} />
        <div className="presenter">
          <Pic name={item.n} />
          <a href={person(item.n)}>{item.n}</a>
          <Affiliation item={item} />
        </div>
        <small>
          Video · {item.type} · {date(item.d)}
        </small>
        <h2>{item.title}</h2>
        <p>{item.channel}</p>
        <Correction href={details(item)} />
        <div className="row between">
          <a className="solid" href={watch(item, start)}>
            ▶ Play video{start ? ' at ' + stamp(start) : ''}
          </a>
          <a className="src" href={details(next)}>
            Next video details →
          </a>
        </div>
        {item.guide && (
          <>
            <h3>Chapters</h3>
            {chapters(item).map((p) => (
              <a key={p.t} className="part" href={watch(item, p.t)}>
                <time>▶ {stamp(p.t)}</time>
                {p.h}
              </a>
            ))}
          </>
        )}
        {related.length > 1 && (
          <>
            <h3>More with {item.n}</h3>
            {related
              .filter((e) => e !== item)
              .slice(0, 4)
              .map((e) => (
                <a className="part" key={e.id} href={details(e)}>
                  <Pic name={e.n} />
                  <div>
                    <small>Video · {date(e.d)}</small>
                    <br />
                    {e.title}
                  </div>
                </a>
              ))}
          </>
        )}
      </div>
      <CTA />
      <Invitation />
    </>
  );
}

function ChapterShare({ item, part }: { item: Episode; part: Chapter }) {
  const source =
    'Video source · ' +
    (item.channel ? item.channel + ' — ' : '') +
    item.title +
    ' · ' +
    stamp(part.t, true);
  const href = watch(item, part.t);
  return (
    <details className="chapterShare">
      <summary>Share chapter</summary>
      <div className="folio" aria-label="Interview topic">
        <div className="paper">
          <div className="ident">
            <a className="head" href={person(item.n)}>
              <Pic name={item.n} />
            </a>
            <div className="who">
              <a data-ink="" href={person(item.n)}>
                {item.n}
              </a>
              <time data-ink="">{date(item.d)}</time>
              <Affiliation item={item} />
            </div>
          </div>
          <span className="origin" data-ink="">
            {source}
          </span>
          <span data-ink="" className="editor">
            Interview topic
          </span>
          <div className="words" data-ink="">
            {part.h}
          </div>
          <a href="#Home" className="mark">
            <span data-ink="">Singularity Hub</span>
          </a>
        </div>
        <div className="actions">
          <Save href={href} />
        </div>
        <Folio
          embedded
          href={href}
          label="Interview topic"
          title={item.title}
          body={part.h}
          name={item.n}
          source={source}
          url={original(item, part.t)}
        />
      </div>
    </details>
  );
}

function Watch({
  item,
  catalog,
  start,
  autoplay,
}: {
  item: Episode;
  catalog: Episode[];
  start: number;
  autoplay: boolean;
}) {
  const index = catalog.indexOf(item);
  const adjacent = (offset: number) => catalog[(index + offset + catalog.length) % catalog.length];
  const next = adjacent(1),
    previous = adjacent(-1);
  const frame = useRef<HTMLIFrameElement>(null);
  const queue = useRef<HTMLDivElement>(null);
  const [automatic, setAutomatic] = useState(true);
  const [unavailable, setUnavailable] = useState(true);
  const ready = useRef(false);
  const [clock, setClock] = useState(start);
  const parts = chapters(item);
  const current = Math.max(
    0,
    parts.findLastIndex((p) => p.t <= clock),
  );
  const part = parts[current];
  const embed = new URL(host + '/embed/' + item.id);
  embed.search = new URLSearchParams({
    enablejsapi: '1',
    playsinline: '1',
    rel: '0',
    start: String(start),
    ...(typeof window !== 'undefined' ? { origin: location.origin } : {}),
    ...(autoplay ? { autoplay: '1' } : {}),
  }).toString();
  function send(message: object) {
    frame.current?.contentWindow?.postMessage(JSON.stringify(message), host);
  }
  function connect() {
    send({ event: 'listening', id: 'video' });
    for (const event of ['onStateChange', 'onError'])
      send({ event: 'command', func: 'addEventListener', args: [event] });
  }
  function restart(e: MouseEvent<HTMLAnchorElement>, t: number) {
    // Seek in a ready player so changing chapters doesn't reload the video.
    if (ready.current && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      history.replaceState(history.state, '', watch(item, t));
      setClock(t);
      send({ event: 'command', func: 'seekTo', args: [t, true] });
      send({ event: 'command', func: 'playVideo', args: [] });
    }
  }
  useEffect(() => {
    setAutomatic(readLocal('play-next', true));
  }, []);
  useEffect(() => {
    const container = queue.current;
    const active = container?.querySelector<HTMLElement>('.playing');
    if (!container || !active) return;
    const top = active.offsetTop;
    if (
      top < container.scrollTop ||
      top + active.offsetHeight > container.scrollTop + container.clientHeight
    ) {
      container.scrollTop = Math.max(0, top - container.clientHeight / 3);
    }
  }, [current]);
  useEffect(() => {
    let advanced = false;
    const listen = window.setInterval(() => {
      if (!ready.current) connect();
    }, 1200);
    const timeout = window.setTimeout(() => window.clearInterval(listen), 10000);
    function receive(event: MessageEvent) {
      if (event.origin !== host || event.source !== frame.current?.contentWindow) return;
      let payload = event.data;
      if (typeof payload === 'string') {
        try {
          payload = JSON.parse(payload);
        } catch {
          return;
        }
      }
      if (!payload || typeof payload !== 'object') return;
      if (payload.event === 'onError') {
        ready.current = false;
        setUnavailable(true);
        return;
      }
      if (!['onReady', 'onStateChange', 'infoDelivery', 'initialDelivery'].includes(payload.event)) return;
      if (!ready.current) {
        ready.current = true;
        setUnavailable(false);
        window.clearInterval(listen);
      }
      const state = payload.event === 'onStateChange' ? payload.info : payload.info?.playerState;
      const time = payload.info?.currentTime;
      if (
        typeof time === 'number' &&
        Number.isFinite(time) &&
        time >= 0 &&
        (state === 1 || state === 2 || time > 0)
      )
        setClock(Math.floor(time));
      if (state === 0 && automatic && !advanced) {
        advanced = true;
        location.hash = watch(next) + '&play=1';
      }
    }
    function key(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        e.repeat ||
        e.shiftKey ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        (e.target instanceof Element &&
          e.target.closest('input:not([type="checkbox"]),textarea,select,dialog,[contenteditable]')) ||
        document.querySelector('#morePanel:not([hidden]),dialog[open]')
      )
        return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        location.hash = watch(e.key === 'ArrowLeft' ? previous : next);
      }
    }
    window.addEventListener('message', receive);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('message', receive);
      window.removeEventListener('keydown', key);
      window.clearTimeout(timeout);
      window.clearInterval(listen);
    };
  }, [next, previous, automatic]);

  return (
    <>
      <div className="watchPage">
        <div className="row between">
          <a className="src" href="#Listen">
            ← All interviews
          </a>
          <label className="note">
            <input
              id="auto"
              type="checkbox"
              checked={automatic}
              onChange={(e) => {
                setAutomatic(e.target.checked);
                try {
                  writeLocal('play-next', e.target.checked);
                } catch {}
              }}
            />{' '}
            Play next interview
          </label>
        </div>
        <div className="theater">
          <div>
            <div className="switch18">
              <a aria-label="Previous interview" aria-keyshortcuts="ArrowLeft" href={watch(previous)}>
                ← Previous
              </a>
              <div>
                <span>
                  Interview {index + 1} of {catalog.length}
                </span>
                <small>Use ← → to switch interviews</small>
              </div>
              <a aria-label="Next interview" aria-keyshortcuts="ArrowRight" href={watch(next)}>
                Next →
              </a>
            </div>
            <div className="screen">
              <iframe
                ref={frame}
                id="video"
                title={item.n + ' on ' + item.title}
                src={embed.href}
                onLoad={connect}
                onError={() => setUnavailable(true)}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
            {unavailable && (
              <div id="vidError" role="status">
                If playback is unavailable,{' '}
                <a className="src" target="_blank" rel="noopener noreferrer" href={original(item, start)}>
                  continue on YouTube
                </a>{' '}
                or{' '}
                <a className="src" href={watch(next)}>
                  try the next interview
                </a>
                .
              </div>
            )}
            <div id="controls">
              {parts.length > 1 && (
                <>
                  {current > 0 ? (
                    <a
                      className="chip"
                      href={watch(item, parts[current - 1].t)}
                      onClick={(e) => restart(e, parts[current - 1].t)}
                    >
                      Previous chapter
                    </a>
                  ) : (
                    <span />
                  )}
                  <span className="note">
                    Chapter {current + 1} of {parts.length}
                  </span>
                  {current + 1 < parts.length ? (
                    <a
                      className="solid"
                      href={watch(item, parts[current + 1].t)}
                      onClick={(e) => restart(e, parts[current + 1].t)}
                    >
                      Next chapter
                    </a>
                  ) : (
                    <span />
                  )}
                </>
              )}
            </div>
            <div className="presenter">
              <Pic name={item.n} />
              <div>
                <a href={person(item.n)}>{item.n}</a>
                <div className="note">
                  {[item.title, item.channel, date(item.d)].filter(Boolean).join(' · ')}
                </div>
              </div>
              <Affiliation item={item} />
            </div>
            <div id="now">
              <h2>{part.h}</h2>
              <div className="row between">
                <a className="src" target="_blank" rel="noopener noreferrer" href={original(item, part.t)}>
                  Open on YouTube · {stamp(part.t)}
                </a>
                <Save href={item.guide ? watch(item, part.t) : details(item)} />
                {item.guide && <ChapterShare key={part.t} item={item} part={part} />}
              </div>
            </div>
            <Correction href={watch(item, part.t)} />
          </div>
          <div className="queue">
            <div className="row between">
              <strong>Chapters</strong>
              <span className="note">
                {item.guide ? parts.length + ' in this video' : 'Full recording'}
              </span>
            </div>
            <div className="chapterScroll" ref={queue}>
              {parts.map((p, i) => (
                <a
                  key={p.t}
                  data-chapter={i}
                  href={watch(item, p.t)}
                  className={current === i ? 'playing' : ''}
                  aria-current={current === i ? 'step' : undefined}
                  onClick={(e) => restart(e, p.t)}
                >
                  <time>{stamp(p.t)}</time>
                  <span>{p.h}</span>
                </a>
              ))}
            </div>
            <div className="nextShow">
              <a href={listen(next.n)} aria-label={next.n}>
                <Pic name={next.n} />
              </a>
              <div>
                <a href={listen(next.n)}>{next.n}</a>
                <a style={{ display: 'block' }} href={watch(next)}>
                  <small>▶ Next interview · Video</small>
                  <div>{next.title}</div>
                </a>
              </div>
            </div>
          </div>
        </div>
        <h2>Keep watching</h2>
        <div className="moreShows">
          {Array.from({ length: Math.min(6, catalog.length - 1) }, (_, i) => adjacent(i + 1)).map((e) => (
            <div key={e.id} className="moreVideo">
              <a href={listen(e.n)}>
                <Pic name={e.n} />
                {e.n}
              </a>
              <a href={watch(e)}>
                Video · {date(e.d)}
                <br />
                {e.title}
              </a>
            </div>
          ))}
        </div>
      </div>
      <CTA />
      <Invitation />
    </>
  );
}

export default function Interviews({ route }: { route: string }) {
  const [page, query] = route.split('?');
  const params = new URLSearchParams(query);
  const { entries, loading } = usePublished();
  const catalog = useMemo(() => catalogWithEdits(entries), [entries]);
  if (page === 'Listen') return <Library key={route} catalog={catalog} params={params} />;
  const item = catalog.find((e) => e.id === params.get('v'));
  if (!item && loading) return <p role="status">Loading interview…</p>;
  if (!item) return <NotFound />;
  const seconds = Number(params.get('t') || 0);
  const start = Number.isSafeInteger(seconds) && seconds >= 0 && seconds < 86400 ? seconds : 0;
  if (page === 'Episode') return <Overview item={item} catalog={catalog} start={start} />;
  return (
    <Watch key={route} catalog={catalog} item={item} start={start} autoplay={params.get('play') === '1'} />
  );
}
