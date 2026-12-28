'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import parse from 'html-react-parser';
import Home, { Releases, Nominate } from './Home';
import { useCollection } from '@/lib/backend';
import { ReaderFeedback } from './ReaderFeedback';
import more from '@/data/more.json';
import { NotFound, Search } from './Common';
const Knowledge = dynamic(() => import('./Knowledge'));
const Forecasts = dynamic(() => import('./Forecasts'));
const Interviews = dynamic(() => import('./Interviews'));
const Library = dynamic(() => import('./Library'));
const Studio = dynamic(() => import('./Studio'));
const Account = dynamic(() => import('./Account'));
const Published = dynamic(() => import('./Studio').then((m) => m.PublishedEntry));
const Reading = dynamic(() => import('./Reading'));
const AlertCount = dynamic(() => import('./Reading').then((m) => m.AlertCount));
const Contact = dynamic(() => import('./Contact'));
const Discover = dynamic(() => import('./Discover'));
const nav = [
  ['People', 'People'],
  ['Ideas', 'Ideas'],
  ['Listen', 'Interviews'],
  ['Releases', 'Releases'],
];
const sections: Record<string, string> = {
  Person: 'People',
  Contributor: 'People',
  Record: 'People',
  Idea: 'Ideas',
  Conversation: 'Ideas',
  Episode: 'Listen',
  Watch: 'Listen',
};
const primary = new Set(['Home', 'Listen', 'Forecasts', 'Watch', 'CatchUp', 'Updates']);
// GitHub Pages uses a shared origin. Personal sessions and all writes belong on the application host.
const appURL = process.env.NEXT_PUBLIC_HUB_APP_URL;
const hosted = new Set([
  'Account',
  'Studio',
  'Feedback',
  'Contribute',
  'Updates',
  'Support',
  'Removal',
  'Unsubscribe',
  'Request',
  'Editions',
  'Edition',
  'Discussion',
  'Predict',
  'Readers',
  'ReaderPrediction',
]);
function hostedPage(route: string) {
  return !!appURL && hosted.has(route.split(/[?/]/)[0]);
}
function technologyTimeline(route: string) {
  return (
    route.startsWith('Timeline?') && new URLSearchParams(route.split('?')[1]).get('view') === 'technology'
  );
}
function Page({ route }: { route: string }) {
  const [name, query] = route.split('?'),
    q = new URLSearchParams(query);
  if (hostedPage(route))
    return (
      <div className="desk45">
        <h2>Continue on Singularity Hub</h2>
        <a className="src" href={appURL + '/#' + route}>
          Open the full application →
        </a>
      </div>
    );
  switch (name) {
    case 'Home':
      return <Home />;
    case 'Releases':
      return <Releases company={q.get('company') || q.get('lab') || ''} />;
    case 'Request':
      return <Nominate standalone initialName={q.get('name')?.slice(0, 70)} />;
    case 'People':
    case 'Ideas':
    case 'Idea':
    case 'Person':
    case 'Contributor':
    case 'Conversation':
    case 'Entry':
    case 'Record':
    case 'Debates':
    case 'Exchanges':
    case 'Debate':
    case 'Topic':
    case 'Discussions':
      return <Knowledge route={route} />;
    case 'Prediction':
    case 'Forecasts':
    case 'Discussion':
    case 'Predict':
    case 'Readers':
    case 'ReaderPrediction':
      return <Forecasts route={route} />;
    case 'Listen':
    case 'Episode':
    case 'Watch':
    case 'Video':
      return <Interviews route={route} />;
    case 'Book':
    case 'Library':
    case 'Research':
    case 'Archive':
    case 'Method':
      return <Library route={route} />;
    case 'Saved':
      if (q.get('view') === 'ideas') return <Knowledge route={route} />;
    case 'Today':
    case 'CatchUp':
    case 'Inbox':
      return <Reading route={route} />;
    case 'Explore':
    case 'Search':
    case 'Timeline':
    case 'Share':
    case 'Lines':
    case 'Collections':
    case 'Collection':
      return <Discover route={route} />;
    case 'Feedback':
    case 'Privacy':
    case 'Terms':
    case 'Contribute':
    case 'Updates':
    case 'Support':
    case 'Removal':
    case 'Unsubscribe':
      return <Contact route={route} />;
    case 'Account':
      return <Account route={route} />;
    case 'Studio':
      return <Studio />;
    case 'Editions':
    case 'Edition':
      return <Published slug={q.get('slug') || undefined} />;
    default:
      return name.startsWith('Edition/') ? <Published slug={name.slice(8)} /> : <NotFound />;
  }
}
export default function Hub({ initialRoute = 'Home' }: { initialRoute?: string }) {
  const [route, setRoute] = useState(initialRoute),
    [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null),
    menu = useRef<HTMLDivElement>(null);
  const page = route.split('?')[0];
  const alerts = useCollection('alert');
  useEffect(() => {
    let previous = '';
    const sync = () => {
      const hash = location.hash.slice(1);
      const next =
        /^(?:access_token|refresh_token|token_type|expires_in|expires_at|type|error|error_code|error_description)=/.test(
          hash,
        ) ||
        (new URLSearchParams(location.search).get('auth') === 'account' && !hash)
          ? 'Account'
          : hash || initialRoute;
      // Some browsers send both popstate and hashchange for a single navigation.
      if (previous === next) return;
      if (hostedPage(next)) {
        window.location.replace(appURL + '/#' + next);
        return;
      }
      setOpen(false);
      setRoute(next);
      const stayOnCard =
        previous.split('?')[0] === 'Forecasts' &&
        next.startsWith('Forecasts?') &&
        new URLSearchParams(next.split('?')[1]).has('pick');
      if (!stayOnCard && !(technologyTimeline(previous) && technologyTimeline(next))) window.scrollTo(0, 0);
      previous = next;
      document.title =
        (next === 'Home' ? '' : next.split(/[/?]/)[0].replace(/([a-z])([A-Z])/g, '$1 $2') + ' · ') +
        'Singularity Hub';
    };
    // History API edits may change sections without emitting hashchange. Leave
    // same-section URL updates (such as chapter seeking) to their own controls.
    const navigation = (window as Window & { navigation?: EventTarget }).navigation;
    const entryChange = () => {
      if (location.hash.slice(1).split('?')[0] !== previous.split('?')[0]) sync();
    };
    const click = (e: MouseEvent) => {
      const el = e.target as Element;
      if (!toggle.current?.contains(el) && !menu.current?.contains(el)) setOpen(false);
      if (el.closest('#morePanel a')) setOpen(false);
      if (el.closest('a')?.getAttribute('href') === location.hash) window.scrollTo(0, 0);
    };
    const key = (e: KeyboardEvent) => {
      const panel = menu.current;
      const button = toggle.current;
      if (!panel || panel.hidden || !button) return;
      if (e.key === 'Escape') {
        setOpen(false);
        button.focus();
      }
      if (e.key === 'Tab') {
        // The fixed panel sits outside the nav in the DOM. Bridge its boundaries
        // in both directions, leaving ordinary link traversal to the browser.
        const links = panel.querySelectorAll('a');
        if (e.target === button && !e.shiftKey) {
          e.preventDefault();
          links[0]?.focus();
        } else if (e.target === links[0] && e.shiftKey) {
          e.preventDefault();
          button.focus();
        } else if (e.target === links[links.length - 1] && !e.shiftKey) {
          e.preventDefault();
          setOpen(false);
          document.querySelector<HTMLAnchorElement>('#nav .bell45')?.focus();
        } else if (e.target === button && e.shiftKey) {
          setOpen(false);
        }
      }
    };
    void sync();
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    window.addEventListener('pageshow', sync);
    navigation?.addEventListener('currententrychange', entryChange);
    document.addEventListener('click', click);
    document.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
      window.removeEventListener('pageshow', sync);
      navigation?.removeEventListener('currententrychange', entryChange);
      document.removeEventListener('click', click);
      document.removeEventListener('keydown', key);
    };
  }, [initialRoute]);
  useEffect(() => {
    if (!open) return;
    const place = () => {
      const el = menu.current,
        rect = toggle.current?.getBoundingClientRect();
      if (!el || !rect) return;
      el.style.left =
        Math.max(
          11,
          Math.min(document.body.clientWidth - el.offsetWidth - 11, rect.left - el.offsetWidth / 2),
        ) + 'px';
      el.style.top = rect.bottom + 6 + 'px';
      el.style.maxHeight = 'calc(100dvh - ' + (rect.bottom + 18) + 'px)';
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open]);
  return (
    <>
      <div
        id="top"
        className={
          primary.has(page) ||
          (page === 'Library' && new URLSearchParams(route.split('?')[1]).get('view') === 'books')
            ? ''
            : 'mini'
        }
      >
        <header>
          <a className="brand" aria-label="Singularity Hub · Home" href="#Home">
            <svg viewBox="0 0 36 36" id="seal" aria-hidden="true">
              <g fill="none" stroke="#262825" strokeWidth="1.15" transform="rotate(-23 18 18)">
                <circle cx="18" cy="18" r="15" />
                <ellipse cx="18" cy="18" rx="7" ry="15" />
                <ellipse cx="18" cy="18" rx="12" ry="15" />
                <path d="M3 18h30M5 10q13 5 26 0M5 26q13-5 26 0M18 3v30" />
              </g>
              <circle cx="24" cy="12" r="3" fill="#b63714" />
            </svg>
            Singularity <span>Hub</span>
          </a>
          <nav id="nav" aria-label="Hub navigation">
            {nav.map(([to, label]) => (
              <a key={to} href={'#' + to} className={(sections[page] || page) === to ? 'on' : ''}>
                {label}
              </a>
            ))}
            <button
              id="moreNav"
              ref={toggle}
              type="button"
              aria-expanded={open}
              aria-controls="morePanel"
              onClick={() => setOpen(!open)}
            >
              More <span aria-hidden="true">···</span>
            </button>
            <a href="#Inbox" className="bell45" aria-label="Notifications">
              <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.8" aria-hidden="true">
                <path d="M3 17h18l-2-4V9A7 7 0 005 9v4zM10 20q2 3 4 0" />
              </svg>
              {alerts.ids.includes('followed') ? <AlertCount /> : <sup id="bell45" hidden />}
            </a>
            <a className="notify" href="#Updates">
              Subscribe
            </a>
          </nav>
        </header>
        <div ref={menu} id="morePanel" hidden={!open}>
          {(more as [string, string[][]][]).map(([heading, items]) => (
            <div key={heading}>
              <small>{heading}</small>
              {items.map(([href, icon, label]) => (
                <a key={label} href={href}>
                  {parse(icon)}
                  {label}
                </a>
              ))}
            </div>
          ))}
        </div>
        <section>
          <Search
            mini
            key={route}
            initial={
              ['Search', 'Explore'].includes(page)
                ? new URLSearchParams(route.split('?')[1]).get('q') || ''
                : ''
            }
          />
        </section>
      </div>
      <main id="out">
        <Page route={route} key={page === 'Forecasts' || technologyTimeline(route) ? page : route} />
      </main>
      <ReaderFeedback route={route} key={route} />
      <footer>
        {[
          ['Privacy', 'Privacy choices'],
          ['Feedback', 'Contact us'],
          ['Contribute', 'Support the Hub'],
          ['Removal', 'Request removal'],
          ['Terms', 'Terms'],
          ['Account', 'Account'],
          ['Privacy', 'Privacy & offers'],
          ['Archive', 'All archive notes'],
          ['Home', 'Singularity Hub'],
          ['Method', 'Sources & method'],
        ].map(([to, label]) => (
          <a id={to === 'Contribute' ? 'giveFooter' : undefined} href={'#' + to} key={label}>
            {label}
          </a>
        ))}
      </footer>
    </>
  );
}
