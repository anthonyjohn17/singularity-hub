'use client';

import { createClient, type User } from '@supabase/supabase-js';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { authError, authFetch, expiredLink } from './auth';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const configured = !!(url && key);
let callback: 'recovery' | 'login' | null = null;
function detectCallback(url: URL, params: Record<string, string>) {
  if (
    url.searchParams.get('auth') !== 'account' &&
    !/^#(?:access_token|refresh_token|token_type|expires_in|expires_at|type|error|error_code|error_description)=/.test(
      url.hash,
    )
  )
    return false;
  if (
    !params.access_token &&
    !params.refresh_token &&
    !params.error &&
    !params.error_code &&
    !params.error_description
  )
    return false;
  // The SDK has parsed the fragment. Replace it before the SDK clears the hash, so Back
  // cannot return to a token-bearing URL. Retain only the public account route.
  callback = params.type === 'recovery' ? 'recovery' : 'login';
  window.history.replaceState(window.history.state, '', '/?auth=account');
  return true;
}
export const client =
  typeof window !== 'undefined' && url && key
    ? createClient(url, key, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: detectCallback },
        global: { fetch: authFetch },
      })
    : null;

export type Choice = 'agree' | 'disagree' | 'unsure';
export type Totals = Record<Choice, number>;
export type Collection = 'save' | 'follow' | 'think' | 'read' | 'alert';
export const kinds = [
  'person',
  'organization',
  'source',
  'idea',
  'episode',
  'chapter',
  'release',
  'forecast',
  'edition',
  'book',
  'research',
  'event',
] as const;
export type EntryStatus = 'draft' | 'review' | 'published' | 'archived';
export interface Entry {
  id: string;
  slug: string;
  kind: (typeof kinds)[number];
  title: string;
  summary: string;
  body: string;
  source_url: string;
  author: string;
  topic: string;
  published_at: string | null;
  updated_at: string;
  metadata: Record<string, unknown>;
  status: EntryStatus;
  version: number;
}
export interface Submission {
  id: string;
  title: string;
  summary: string;
  source_url: string;
  author: string;
  topic: string;
  metadata: Record<string, unknown>;
  created_at: string;
  status: 'pending' | 'reviewed' | 'dismissed';
}
export interface Reply {
  id: string;
  item_id: string;
  body: string;
  display_name: string;
  created_at: string;
  status: 'pending' | 'published' | 'hidden';
}
export const entryFields =
  'id,slug,title,summary,body,author,topic,source_url,metadata,published_at,updated_at,version,kind,status';
export const replyFields = 'id,item_id,body,display_name,created_at,status';
export const submissionFields = 'id,title,summary,author,topic,metadata,source_url,created_at,status';
export function errorText(e: unknown): string {
  return e && typeof e === 'object' && 'message' in e
    ? String(e.message)
    : 'Could not save. Please try again.';
}
export function readLocal<T>(name: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem('hub:' + name) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
}
export function writeLocal<T>(name: string, data: T) {
  localStorage.setItem('hub:' + name, JSON.stringify(data));
}
export function slugify(title: string) {
  return title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 160)
    .replace(/^-+|-+$/g, '');
}

type Store = {
  user: User | null;
  editor: boolean;
  loading: boolean;
  sessionLoading: boolean;
  callbackError: string;
  error: string;
  recovery: boolean;
  prefs: Record<Collection, string[]>;
  votes: Record<string, Choice>;
  totals: Record<string, Totals>;
  entries: Entry[];
  entriesError: string;
  pollsError: string;
  submissions: Submission[];
};
const blank = (): Store => ({
  user: null,
  editor: false,
  loading: true,
  sessionLoading: true,
  callbackError: '',
  error: '',
  recovery: false,
  prefs: { save: [], follow: [], think: [], read: [], alert: [] },
  votes: {},
  totals: {},
  entries: [],
  entriesError: '',
  pollsError: '',
  submissions: [],
});
const server = blank();
let current = blank();
const listeners = new Set<() => void>();
let started = false;
let generation = 0;
const snapshot = () => current;
const serverSnapshot = () => server;
function change(values: Partial<Store>) {
  current = { ...current, ...values };
  listeners.forEach((fn) => fn());
}

// The confirmation event can fire before React hydrates. Use the SDK's cached
// initialization result and validated session, never the URL alone, to enter recovery.
async function startAuth(auth: NonNullable<typeof client>['auth']) {
  // Next may restore the original URL once during hydration. Update its history
  // entry too, before waiting on a potentially slow token validation request.
  if (callback) window.history.replaceState(null, '', '/?auth=account');
  const { error } = await auth.initialize();
  if (callback && error) change({ callbackError: error.status === 0 ? authError(error) : expiredLink });
  let timer: ReturnType<typeof setTimeout>;
  let accountId: string | undefined;
  auth.onAuthStateChange((event, session) => {
    if (event === 'TOKEN_REFRESHED') return;
    const user = session?.user ?? null;
    if (event === 'INITIAL_SESSION') {
      let recovery = !!user && !error && callback === 'recovery';
      try {
        if (user && !callback) recovery = sessionStorage.getItem('hub:recovery') === user.id;
        if (recovery && user) sessionStorage.setItem('hub:recovery', user.id);
        else sessionStorage.removeItem('hub:recovery');
      } catch {
        // Session storage is optional. Recovery still works on the current page.
      }
      change({ recovery });
    } else if (event === 'SIGNED_OUT' || accountId !== user?.id) {
      endRecovery();
      clearCallbackError();
    }
    accountId = user?.id;
    // Keep the auth callback synchronous. Avoid duplicate loads for adjacent
    // INITIAL_SESSION and SIGNED_IN events and do all queries outside the SDK lock.
    clearTimeout(timer);
    timer = setTimeout(() => void load(user), 0);
  });
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  if (!started) {
    started = true;
    if (client) void startAuth(client.auth);
    else void load(null);
    window.addEventListener('storage', (e) => {
      if (!current.user && e.key?.startsWith('hub:')) void load(null);
    });
  }
  return () => {
    listeners.delete(fn);
  };
}
function useStore() {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
const zero = (): Totals => ({ agree: 0, disagree: 0, unsure: 0 });

async function load(user: User | null) {
  const id = ++generation;
  const initial = blank();
  initial.user = user;
  initial.sessionLoading = false;
  initial.callbackError = current.callbackError;
  initial.recovery = current.recovery;
  if (current.user?.id !== user?.id) change(initial);
  else if (current.sessionLoading) change({ sessionLoading: false });
  const local = !client || !user;
  if (local) {
    initial.prefs = { ...initial.prefs, ...readLocal('prefs', {}) };
    initial.votes = readLocal('votes', {});
    initial.submissions = readLocal('submissions', []);
  }
  if (!client) {
    initial.entries = readLocal<Entry[]>('local-editor', []).filter((row) => row.status === 'published');
    for (const [key, choice] of Object.entries(initial.votes)) {
      const counts = zero();
      counts[choice] = 1;
      initial.totals[key] = counts;
    }
  } else {
    const db = client;
    const publicData = async () => {
      const { data, error } = await db
        .from('hub_entries')
        .select(entryFields)
        .eq('status', 'published')
        .order('published_at', { ascending: false })
        .limit(1000);
      initial.entries = (data ?? []) as Entry[];
      initial.entriesError = error?.message ?? '';
    };
    const publicTotals = async () => {
      const { data, error } = await db
        .from('hub_poll_totals')
        .select('item_id,agree,disagree,unsure')
        .limit(1000);
      for (const r of data ?? [])
        initial.totals[r.item_id] = { agree: r.agree, disagree: r.disagree, unsure: r.unsure };
      initial.pollsError = error?.message ?? '';
    };
    const personal = async () => {
      if (!user) return;
      const [editor, preferences, ballots, submissions] = await Promise.all([
        db.from('hub_editors').select('user_id').eq('user_id', user.id).maybeSingle(),
        db.from('hub_preferences').select('kind,item_id').order('created_at', { ascending: false }),
        db.from('hub_votes').select('item_id,choice'),
        db
          .from('hub_submissions')
          .select(submissionFields)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
      ]);
      initial.editor = !!editor.data;
      initial.error =
        (editor.error ?? preferences.error ?? ballots.error ?? submissions.error)?.message ?? '';
      for (const r of preferences.data ?? []) initial.prefs[r.kind as Collection]?.push(r.item_id);
      for (const r of ballots.data ?? []) initial.votes[r.item_id] = r.choice;
      initial.submissions = (submissions.data ?? []) as Submission[];
    };
    try {
      await Promise.all([publicData(), publicTotals(), personal()]);
    } catch (e) {
      initial.error = errorText(e);
    }
  }
  if (id === generation)
    change({ ...initial, loading: false, recovery: current.recovery, callbackError: current.callbackError });
}
export async function refreshData() {
  await load(current.user);
}
export function endRecovery() {
  try {
    sessionStorage.removeItem('hub:recovery');
  } catch {
    // Storage may be disabled.
  }
  change({ recovery: false });
}
export function clearCallbackError() {
  if (current.callbackError) change({ callbackError: '' });
}
export function useAccount() {
  const { user, editor, loading, sessionLoading, callbackError, error, recovery } = useStore();
  return {
    user,
    editor,
    loading,
    sessionLoading,
    callbackError,
    error,
    recovery,
    configured,
    signOut: async () => {
      if (client) {
        const { error } = await client.auth.signOut({ scope: 'local' });
        if (error) throw error;
      } else void load(null);
    },
  };
}

const active = new Set<string>();
export function useCollection(kind: Collection) {
  const state = useStore();
  const [error, setError] = useState('');
  const local = !state.user;
  async function toggle(id: string) {
    const token = kind + ':' + id;
    if (active.has(token) || current.loading) return;
    active.add(token);
    setError('');
    const uid = current.user?.id;
    const remove = current.prefs[kind].includes(id);
    try {
      if (client && uid) {
        const { error } = await (remove
          ? client.from('hub_preferences').delete().eq('kind', kind).eq('item_id', id)
          : client.from('hub_preferences').insert({ kind, item_id: id }));
        if (error) throw error;
      }
      if (current.user?.id !== uid) return;
      const previous = current.prefs[kind];
      const prefs = {
        ...current.prefs,
        [kind]: remove ? previous.filter((v) => v !== id) : [id, ...previous],
      };
      if (!uid) writeLocal('prefs', prefs);
      change({ prefs });
    } catch (e) {
      setError(errorText(e));
    } finally {
      active.delete(token);
    }
  }
  return { ids: state.prefs[kind], toggle, loading: state.loading, local, error: error || state.error };
}

export function usePollTotals() {
  const { totals, loading, pollsError } = useStore();
  return { totals, loading, error: pollsError };
}

export function useVote(id: string) {
  const state = useStore();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const local = !state.user;
  async function vote(choice: Choice | null) {
    const token = 'vote:' + id;
    if (active.has(token) || current.loading || !id) return;
    active.add(token);
    setPending(true);
    setError('');
    const uid = current.user?.id;
    try {
      let counts: Totals | undefined;
      if (client && uid) {
        const { error } = await (choice
          ? client
              .from('hub_votes')
              .upsert({ item_id: id, user_id: uid, choice }, { onConflict: 'user_id,item_id' })
          : client.from('hub_votes').delete().eq('item_id', id));
        if (error) throw error;
        const result = await client
          .from('hub_poll_totals')
          .select('agree,disagree,unsure')
          .eq('item_id', id)
          .maybeSingle();
        if (result.error) setError(result.error.message);
        else counts = result.data ?? zero();
      }
      if (current.user?.id !== uid) return;
      const votes = { ...current.votes };
      if (choice) votes[id] = choice;
      else delete votes[id];
      if (!uid) writeLocal('votes', votes);
      if (!client) {
        counts = zero();
        if (choice) counts[choice] = 1;
      }
      change({ votes, totals: counts ? { ...current.totals, [id]: counts } : current.totals });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setPending(false);
      active.delete(token);
    }
  }
  return {
    choice: state.votes[id] ?? null,
    counts: state.totals[id] ?? zero(),
    vote,
    local,
    loading: state.loading || pending,
    error: error || state.pollsError || state.error,
  };
}

export function usePublished(kind?: string) {
  const { entries, entriesError, loading } = useStore();
  return { entries: kind ? entries.filter((e) => e.kind === kind) : entries, loading, error: entriesError };
}

export function useSubmissions() {
  const { submissions, user, loading, error } = useStore();
  return { submissions, loading, error, local: !user };
}
export async function submitPrediction(
  input: Pick<Submission, 'title' | 'summary' | 'author' | 'source_url'> & {
    topic?: string;
    metadata?: Record<string, unknown>;
  },
) {
  if (current.loading) throw new Error('Please wait for your account to finish loading.');
  if (!input.title.trim()) throw new Error('Enter a prediction.');
  const values = {
    title: input.title,
    author: input.author,
    summary: input.summary,
    topic: input.topic || 'Community',
    source_url: input.source_url,
    metadata: input.metadata ?? {},
  };
  const uid = current.user?.id;
  const local = !client || !uid;
  let row: Submission;
  if (client && uid) {
    const { data, error } = await client
      .from('hub_submissions')
      .insert(values)
      .select(submissionFields)
      .single();
    if (error) throw new Error(error.message);
    row = data as Submission;
  } else
    row = { ...values, created_at: new Date().toISOString(), id: crypto.randomUUID(), status: 'pending' };
  if (current.user?.id === uid) {
    const submissions = [row, ...current.submissions];
    if (local) writeLocal('submissions', submissions);
    change({ submissions });
  }
  return { local };
}
export function useDiscussion(id: string) {
  const { user, loading: authLoading } = useStore();
  const [comments, set] = useState<Reply[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [counter, setCounter] = useState(0);
  const local = !user;
  const key = 'comments:' + id;
  useEffect(() => {
    if (authLoading || !id) {
      set([]);
      setLoading(false);
      return;
    }
    let mounted = true;
    setError('');
    setLoading(true);
    set([]);
    const query = async () => {
      const replies: Reply[] = local ? readLocal(key, []) : [];
      if (client) {
        const { data, error } = await client
          .from('hub_comments')
          .select(replyFields)
          .eq('item_id', id)
          .neq('status', 'hidden')
          .order('created_at', { ascending: false })
          .limit(150);
        if (error && mounted) setError(error.message);
        if (data) replies.push(...(data as Reply[]));
      }
      if (mounted) {
        set(replies);
        setLoading(false);
      }
    };
    void query().catch((e) => {
      if (mounted) {
        setError(errorText(e));
        setLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, [key, id, local, authLoading, user?.id, counter]);
  async function post(body: string, displayName = 'Reader') {
    const values = { body: body.trim(), display_name: displayName.trim() || 'Reader', item_id: id };
    if (!values.body || values.body.length > 2000) throw new Error('Use 1–2,000 characters for the comment.');
    if (client && user) {
      const { error } = await client.from('hub_comments').insert(values);
      if (error) {
        setError(error.message);
        throw new Error(error.message);
      }
    } else
      writeLocal(key, [
        { ...values, id: crypto.randomUUID(), created_at: new Date().toISOString(), status: 'pending' },
        ...readLocal<Reply[]>(key, []),
      ]);
    setCounter((n) => n + 1);
  }
  return { comments, post, loading, error, local };
}
