// Enforce the hosted configuration on both Vercel targets. Local builds and
// the independent static catalog have their own commands and never run this step.
if (!['preview', 'production'].includes(process.env.VERCEL_ENV)) {
  throw Error('Expected a Vercel preview or production build.');
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url) || !key?.startsWith('sb_publishable_')) {
  throw Error('The public Supabase project URL and publishable browser key are required.');
}
if (process.env.NEXT_PUBLIC_HUB_APP_URL) throw Error('The static catalog flag is not valid on Vercel.');
