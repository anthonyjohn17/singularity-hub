'use client';
import { useState } from 'react';
import marks from '@/data/marks.json';
import portraits from '@/data/knowledge-portraits.json';
import { useCollection } from '@/lib/backend';
export const leaders = [
  'Jensen Huang',
  'Elon Musk',
  'Dario Amodei',
  'Sam Altman',
  'Demis Hassabis',
  'Andrej Karpathy',
];
export const person = (n: string) => '#Person?' + new URLSearchParams({ person: n });
export const face = (n: string) =>
  leaders.includes(n)
    ? '/' + [0, 5, 1, 2, 3, 4][leaders.indexOf(n)] + '.jpg'
    : (portraits as Record<string, string>)[n] || '/icon.svg';
export const date = (d: string) =>
  !d || d.length < 10
    ? d
    : new Date(d.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
        day: 'numeric',
        timeZone: 'UTC',
      });
export function Pic({ name }: { name: string }) {
  return <img className="miniFace" alt="" src={face(name)} loading="lazy" />;
}
export function logo(name: string) {
  const id = name.toLowerCase().replace(/[^a-z]/g, '');
  return (marks as Record<string, string>)[id] || '';
}
export function Firm({ name }: { name: string }) {
  const id = name
    .toLowerCase()
    .split(' · ')[0]
    .replace(/[^a-z]/g, '');
  return (
    <span className={'firm ' + id}>
      {logo(id) && <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: logo(id) }} />}
      <span>{name}</span>
    </span>
  );
}
export function CTA() {
  return (
    <div className="post9 cta11">
      <div>
        <b>Stay up to date</b>
        <span>Get the latest interviews, writing and predictions in your inbox. It’s free.</span>
      </div>
      <a href="#Updates">Subscribe →</a>
    </div>
  );
}
export function Save({ href, follow = false }: { href: string; follow?: boolean }) {
  const { ids, toggle, error } = useCollection(follow ? 'follow' : 'save'),
    active = ids.includes(href);
  return (
    <>
      <button type="button" className="keep" aria-pressed={active} onClick={() => void toggle(href)}>
        {active ? (follow ? '✓ Following' : '✓ Saved') : follow ? '＋ Follow' : '＋ Save'}
      </button>
      {error && <small role="alert">{error}</small>}
    </>
  );
}
export function Share({ href }: { href: string }) {
  const [msg, set] = useState('Copy link');
  return (
    <button
      type="button"
      className="src"
      onClick={async () => {
        const url = new URL(href, location.origin).href;
        try {
          await navigator.clipboard.writeText(url);
          set('Copied');
          setTimeout(() => set('Copy link'), 1500);
        } catch {
          window.prompt('Copy link', url);
        }
      }}
    >
      {msg}
    </button>
  );
}
export function Search({ initial = '', mini = false }: { initial?: string; mini?: boolean }) {
  return (
    <form
      id={mini ? 'form' : undefined}
      data-person=""
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const q = String(new FormData(e.currentTarget).get('q')).trim();
        if (q) location.hash = 'Search?' + new URLSearchParams({ q });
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
        type="search"
        defaultValue={initial}
        name="q"
        aria-label="Search the archive"
        id={mini ? 'q' : undefined}
        placeholder={mini ? 'Search people or ideas' : 'Search the archive'}
        required
        autoComplete="off"
      />
      <button>Search</button>
    </form>
  );
}
export function NotFound() {
  return (
    <div className="story">
      <h2>We couldn’t find that entry</h2>
      <p>Search by person, publication or topic to find a related record.</p>
      <Search />
      <p>
        <a className="src" href="#Home">
          ← Home
        </a>
      </p>
    </div>
  );
}
export function Filters({
  values,
  label,
  value,
  change,
}: {
  values: string[];
  label: string;
  value: string;
  change: (s: string) => void;
}) {
  return (
    <select aria-label={label} value={value} onChange={(e) => change(e.target.value)}>
      <option value="">{label}</option>
      {Array.from(new Set(values)).map((s) => (
        <option key={s}>{s}</option>
      ))}
    </select>
  );
}
