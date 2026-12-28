// This repository is authorized for protected Vercel previews only.
if (process.env.VERCEL_ENV !== 'preview') {
  throw Error('Only preview builds are enabled for Singularity Hub.');
}
if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
  throw Error('Preview requires the dedicated Supabase browser settings.');
}
