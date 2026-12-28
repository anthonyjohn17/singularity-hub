import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Hub from '@/components/Hub';
import links from '@/data/permalinks.json';

type Props = {
  params: Promise<{ path: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
const sections =
  'Home People Ideas Library Timeline Forecasts Entry Explore Conversation Record Discussions Exchanges Debate Debates Contributor Topic ReaderPrediction Removal Share Video Collection Listen Releases Today Research Archive Method Studio Account Saved CatchUp Updates Collections Inbox Lines Feedback Search Edition Editions Request Terms Privacy Contribute Watch Episode Predict Readers Book Discussion Unsubscribe Support'.split(
    ' ',
  );

async function resolve({ params, searchParams }: Props) {
  const { path } = await params;
  const permalink = (links as Record<string, string>)['/' + path.join('/')];
  if (permalink) return permalink.substring(1);
  if (path[0] === 'editions' && path.length === 2 && /^[a-z0-9-]+$/.test(path[1]))
    return 'Edition/' + path[1];
  const name = sections.find((n) => n.toLowerCase() === path.join('/').toLowerCase());
  if (!name) notFound();
  const paramsOut = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) {
    if (typeof v === 'string' && !['access_token', 'refresh_token', 'token', 'code', 'email'].includes(k))
      paramsOut.set(k, v);
  }
  return name + (paramsOut.size ? '?' + paramsOut.toString() : '');
}
export async function generateMetadata(props: Props): Promise<Metadata> {
  const route = await resolve(props);
  const [page, search] = route.split('?');
  return {
    title: (new URLSearchParams(search).get('person') || page.split('/')[0]) + ' · Singularity Hub',
  };
}
export default async function Page(props: Props) {
  return <Hub initialRoute={await resolve(props)} />;
}
