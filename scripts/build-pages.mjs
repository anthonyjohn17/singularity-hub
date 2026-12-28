// Build a self-contained GitHub Pages artifact without altering the server build.
// Run from the project root: node scripts/build-pages.mjs
// The public catalog uses browser storage; authenticated actions open the app.
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const basePath = process.env.PAGES_BASE_PATH ?? '/singularity-hub';
if (basePath !== '' && !/^\/[A-Za-z0-9_-]+$/.test(basePath)) {
  throw new Error('PAGES_BASE_PATH must be a single project path or the empty string.');
}
const appURL = 'https://singularity-hub-japa-projects.vercel.app';

const work = mkdtempSync(join(tmpdir(), 'hub-pages-'));
const output = resolve(root, 'dist/pages');
function edit(file, transform) {
  const filename = join(work, file);
  const input = readFileSync(filename, 'utf8');
  const result = transform(input);
  if (input !== result) writeFileSync(filename, result);
}
function replace(file, match, replacement) {
  edit(file, (input) => {
    if (!input.includes(match)) throw new Error('Review Pages URL handling in ' + file + '.');
    return input.replaceAll(match, replacement);
  });
}

// Next.js basePath covers framework routes and chunks. The editorial records
// and native img tags also carry project-local root-relative paths.
function scopeAssets() {
  for (const dir of ['components', 'app', 'data']) {
    for (const file of readdirSync(join(work, dir), { recursive: true })) {
      if (!/\.(?:tsx?|json|css)$/.test(file)) continue;
      edit(join(dir, file), (text) =>
        text.replace(
          /(["'\x60])\/(?=(?:knowledge|design|portraits|books)\/|[0-5]\.jpg|icon\.svg)/g,
          '$1' + basePath + '/',
        ),
      );
    }
  }
  replace('components/Common.tsx', "'/' + [0, 5, 1, 2, 3, 4]", "'" + basePath + "/' + [0, 5, 1, 2, 3, 4]");
  replace('components/Knowledge.tsx', "'/' + i + '.jpg'", "'" + basePath + "/' + i + '.jpg'");
  replace('public/design/editorial.css', 'url("/design/', 'url("' + basePath + '/design/');
  replace('app/not-found.tsx', 'href="/"', 'href="' + basePath + '/"');
  replace(
    'components/Common.tsx',
    'new URL(href, location.origin)',
    "new URL(href, location.origin + '" + basePath + "/')",
  );
  replace('components/Forecasts.tsx', "location.origin + '/'", "location.origin + '" + basePath + "/'");
  replace('components/Account.tsx', "'/?auth=account'", "'" + basePath + "/?auth=account'");
}

// Pages has no server-side catch-all route. Export tiny, same-origin landing
// documents for every curated permalink and the first-level section aliases.
function aliases(site) {
  const links = JSON.parse(readFileSync(join(root, 'data/permalinks.json'), 'utf8'));
  const route = readFileSync(join(root, 'app/[...path]/page.tsx'), 'utf8');
  const sections = route.match(/const sections\s*=\s*['"]([A-Za-z ]+)['"]/);
  if (!sections) throw new Error('Review named sections for static export.');
  for (const section of sections[1].split(' ')) links['/' + section.toLowerCase()] = '#' + section;
  for (const [path, hash] of Object.entries(links)) {
    if (!/^\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/.test(path) || !hash.startsWith('#')) {
      throw new Error('Invalid record alias ' + path);
    }
    const dir = join(site, path.slice(1));
    mkdirSync(dir, { recursive: true });
    const destination = JSON.stringify(basePath + '/' + hash).replaceAll('<', '\\u003c');
    const fallback = (basePath + '/' + hash)
      .replaceAll('&', '&amp;')
      .replaceAll('"', '&quot;')
      .replaceAll('<', '&lt;');
    writeFileSync(
      join(dir, 'index.html'),
      '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Singularity Hub</title>' +
        '<script>const target=' +
        destination +
        ';const q=new URLSearchParams(location.search);for(const k of ["code","email","token","access_token","refresh_token"])q.delete(k);location.replace(target+(!target.includes("?")&&q.size?"?"+q:""))</script>' +
        '</head><body><a href="' +
        fallback +
        '">Continue to Singularity Hub</a></body></html>',
    );
  }
  return Object.keys(links).length;
}

try {
  // An isolated source tree keeps .env files, private documents, server output
  // and untracked dependencies out of the publishable directory.
  for (const dir of ['app', 'components', 'data', 'lib', 'public']) {
    cpSync(join(root, dir), join(work, dir), {
      recursive: true,
      filter: (file) => !file.includes('[...path]') && !file.endsWith('.map') && !file.includes('.env'),
    });
  }
  for (const file of ['tsconfig.json', 'package.json', 'postcss.config.mjs'])
    cpSync(join(root, file), join(work, file));
  symlinkSync(join(root, 'node_modules'), join(work, 'node_modules'), 'junction');
  writeFileSync(
    join(work, 'next.config.mjs'),
    'export default ' +
      JSON.stringify({
        output: 'export',
        basePath,
        trailingSlash: true,
        poweredByHeader: false,
        agentRules: false,
        experimental: { agentUpgrade: false, cpus: 2 },
        images: { unoptimized: true },
        productionBrowserSourceMaps: false,
      }),
  );
  scopeAssets();
  const env = { ...process.env, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1' };
  for (const name of Object.keys(env))
    if (name.startsWith('NEXT_PUBLIC_') || name.startsWith('SUPABASE_')) delete env[name];
  env.NEXT_PUBLIC_SUPABASE_URL = '';
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = '';
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY = '';
  env.NEXT_PUBLIC_HUB_APP_URL = appURL;
  const result = spawnSync(
    process.execPath,
    [join(root, 'node_modules/next/dist/bin/next'), 'build', '--webpack'],
    {
      cwd: work,
      env,
      stdio: 'inherit',
    },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('Next.js static export failed.');
  const site = join(work, 'out');
  if (!existsSync(join(site, 'index.html')) || !existsSync(join(site, '_next/static')))
    throw new Error('Export incomplete.');
  for (const file of readdirSync(site, { recursive: true })) {
    if (
      file.endsWith('.map') ||
      file.includes('.env') ||
      /(^|\/)(?:docs|supabase|scripts|node_modules|\.git)(?:\/|$)/.test(file)
    ) {
      throw new Error('Unexpected file in Pages output: ' + file);
    }
    if (
      /\.(?:js|html|css|txt)$/.test(file) &&
      /sb_(?:secret|publishable)_[A-Za-z0-9_-]{12,}|https:\/\/[a-z0-9-]+\.supabase\.co|-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(
        readFileSync(join(site, file), 'utf8'),
      )
    ) {
      throw new Error('Possible database configuration or credential found. Stopping export.');
    }
  }
  writeFileSync(join(site, '.nojekyll'), '');
  const count = aliases(site);
  mkdirSync(dirname(output), { recursive: true });
  rmSync(output, { recursive: true, force: true });
  cpSync(site, output, { recursive: true });
  console.log('GitHub Pages artifact: dist/pages (' + count + ' aliases, local reader data).');
} finally {
  rmSync(work, { recursive: true, force: true });
}
