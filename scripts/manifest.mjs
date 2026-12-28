import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const files = ['public', 'data']
  .flatMap((dir) =>
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((x) => x.isFile())
      .map((x) => x.parentPath + '/' + x.name),
  )
  .sort();
const manifest = files.map((path) => {
  const content = readFileSync(path);
  const category = path.startsWith('data/') ? 'editorial data' : path.split('/')[1].split('.')[0];
  return {
    path,
    category,
    bytes: content.byteLength,
    sha256: createHash('sha256').update(content).digest('hex'),
  };
});
const output =
  JSON.stringify(
    {
      version: 1,
      permission: 'Owner-authorized preview, December 2026',
      recordSources: 'See record-level citations and the Supabase catalog manifest.',
      files: manifest,
    },
    null,
    2,
  ) + '\n';
const file = 'docs/asset-manifest.json';
if (process.argv.includes('--check')) {
  if (readFileSync(file, 'utf8') !== output)
    throw Error('Asset manifest has changed. Review changes before regenerating.');
} else writeFileSync(file, output);
console.log(files.length + ' files checked');
