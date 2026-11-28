/* Перевірка зібраного сайту: внутрішні посилання, якорі, файли зображень і базове SEO. */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const pages = readdirSync(dist).filter((f) => f.endsWith('.html'));
const html = Object.fromEntries(pages.map((f) => [f, readFileSync(dist + f, 'utf8')]));
const problems = [];
const titles = new Set();

for (const [page, source] of Object.entries(html)) {
  const fail = (text) => problems.push(`${page}: ${text}`);
  if ((source.match(/<h1[\s>]/g) || []).length !== 1) fail('має бути рівно один h1');
  const title = source.match(/<title>([^<]+)<\/title>/)?.[1];
  if (!title || titles.has(title)) fail('title відсутній або повторюється');
  titles.add(title);
  const description = source.match(/<meta name="description" content="([^"]+)"/)?.[1] || '';
  if (description.length < 50 || description.length > 170) fail(`description має ${description.length} символів (потрібно 50–170)`);

  const links = [...source.matchAll(/\s(?:href|src)="([^"]*)"/g)].map((m) => m[1]);
  for (const set of source.matchAll(/\ssrcset="([^"]*)"/g)) links.push(...set[1].split(',').map((s) => s.trim().split(' ')[0]));
  for (const link of links) {
    if (link === '#' || link === '') { fail('порожнє посилання'); continue; }
    if (/^(https?:|mailto:|tel:|data:)/.test(link) || link === '/') continue;
    const [path, hash] = link.split('#');
    const file = path.split('?')[0] || page;
    if (!existsSync(dist + file)) { fail(`немає файлу ${file}`); continue; }
    if (hash && html[file] && !html[file].includes(`id="${hash}"`)) fail(`немає якоря ${link}`);
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`Посилання, зображення та SEO в порядку (сторінок: ${pages.length}).`);
