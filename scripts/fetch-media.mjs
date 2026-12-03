// Downloads every image and file the site uses from the live WordPress site into public/.
// Run `npm run fetch-media` while dipanrout.com still points to WordPress. Safe to run again.
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const origin = process.argv[2] ?? 'https://dipanrout.com';
const list = JSON.parse(await readFile(join(root, 'src/data/media.json'), 'utf8'));
const failed = [];

for (const url of list) {
  const target = join(root, 'public', decodeURIComponent(url));
  if (existsSync(target)) continue;
  try {
    const res = await fetch(origin + url);
    const type = res.headers.get('content-type') ?? '';
    if (!res.ok || type.startsWith('text/html')) throw new Error(`${res.status} ${type}`);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, Buffer.from(await res.arrayBuffer()));
    console.log('saved ', url);
  } catch (error) {
    failed.push(url);
    console.error('FAILED', url, error.message);
  }
}
console.log(`${list.length - failed.length} of ${list.length} files are in public/.`);
if (failed.length) process.exitCode = 1;
