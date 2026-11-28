/* Генератор сайту: збирає сторінки зі спільного макета, будує картки з cars.json і компілює CSS. */
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { calculate, formatMoney, startingPrice } from '../public/js/lib/pricing.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(root + path, 'utf8');
const data = JSON.parse(read('public/data/cars.json'));

// Адреса сайту для canonical та sitemap. Netlify задає URL, Vercel задає VERCEL_PROJECT_PRODUCTION_URL.
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const siteUrl = (process.env.SITE_URL || (vercelHost ? `https://${vercelHost}` : process.env.URL) || '').replace(/\/+$/, '');

const NAV = [
  ['index.html', 'Головна'],
  ['fleet.html', 'Автопарк'],
  ['calculator.html', 'Калькулятор'],
  ['about.html', 'Про нас'],
  ['contacts.html', 'Бронювання'],
];

const e = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Українська множина: plural(2, 'місце', 'місця', 'місць'). */
function plural(n, one, few, many) {
  const last = n % 10;
  const teen = n % 100 >= 11 && n % 100 <= 14;
  if (!teen && last === 1) return one;
  if (!teen && last >= 2 && last <= 4) return few;
  return many;
}

/** Якщо точний рік машини невідомий, показуємо роки випуску моделі. */
const yearText = (car) => (car.years ? `модель ${car.years}` : String(car.year));

function creditCard(title, image, photo) {
  const license = photo.licenseUrl ? `<a class="underline" href="${e(photo.licenseUrl)}" target="_blank" rel="noopener license">${e(photo.license)}</a>` : e(photo.license);
  return `<li class="card flex items-center gap-4 p-4">
  <img class="h-20 w-28 shrink-0 rounded-lg object-cover" src="assets/images/${image}" width="112" height="80" alt="" loading="lazy">
  <div class="min-w-0 text-sm">
    <h2 class="font-semibold text-brand">${e(title)}</h2>
    <p>Автор: ${e(photo.author)}. Ліцензія: ${license}.</p>
    <a class="inline-flex min-h-10 items-center underline" href="${e(photo.source)}" target="_blank" rel="noopener">Оригінал на Вікісховищі<span class="sr-only">: ${e(title)}</span></a>
  </div>
</li>`;
}

function picture(car, sizes, extra = '', eager = false) {
  const base = `assets/images/${car.image}`;
  const [width, height] = [1024, 768]; // усі фото авто обрізані під 4:3
  return `<img src="${base}-768.webp" srcset="${base}-480.webp 480w, ${base}-768.webp 768w, ${base}.webp ${width}w" sizes="${sizes}" width="${width}" height="${height}" alt="${e(car.alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"${extra}>`;
}

function carCard(car, index, full) {
  const events = car.tags.map((tag) => data.categories.find((c) => c.id === tag).label).join(' · ');
  const image = picture(car, '(min-width: 1280px) 290px, (min-width: 640px) 50vw, 100vw');
  const media = full
    ? `<a class="block overflow-hidden" href="assets/images/${car.image}.webp" data-fancybox="catalog" data-caption="${e(`${car.name}. Фото: ${car.photo.author}, ${car.photo.license}`)}" aria-label="Збільшити фото: ${e(car.name)}">${image}</a>`
    : `<div class="overflow-hidden">${image}</div>`;
  const details = full
    ? `<details><summary class="min-h-10 cursor-pointer py-2 text-sm font-semibold text-brand">Докладніше</summary><p class="text-sm text-muted">${e(car.details)}</p></details>`
    : '';
  const favorite = full
    ? `<button type="button" class="chip invisible w-full" data-favorite="${car.id}" aria-pressed="false"><span aria-hidden="true">♥&nbsp;</span><span data-favorite-label>В обране</span><span class="sr-only">: ${e(car.name)}</span></button>`
    : '';
  return `<article class="car-card" data-car="${car.id}" data-tags="${car.tags.join(' ')}" data-rate="${car.rate}" data-year="${car.year}" data-order="${index}">
  ${media}
  <div class="flex flex-1 flex-col gap-2 p-5">
    <p class="text-xs font-semibold uppercase tracking-wider text-green">${e(events)}</p>
    <h3 class="h3">${e(car.name)}</h3>
    <p class="text-sm text-muted">${yearText(car)} · ${e(car.bodyName)}</p>
    <p class="text-sm">${e(car.short)}</p>
    <ul class="flex flex-wrap gap-x-4 text-sm text-muted"><li>${car.seats} ${plural(car.seats, 'місце', 'місця', 'місць')}</li><li>${car.luggage} ${plural(car.luggage, 'валіза', 'валізи', 'валіз')}</li><li>${car.gearbox}</li></ul>
    ${details}
    <p class="mt-auto pt-2"><strong class="text-2xl text-brand">${formatMoney(startingPrice(car.id, data))}</strong><span class="block text-sm text-muted">${data.pricing.hoursMin} години без водія й додатків, зі збором</span></p>
    <a class="btn-primary" href="calculator.html?car=${car.id}">Розрахувати<span class="sr-only">: ${e(car.name)}</span></a>
    ${favorite}
  </div>
</article>`;
}

function packageCard(pack) {
  const car = data.cars.find((c) => c.id === pack.car);
  return `<article class="card flex flex-col gap-2 p-6">
  <h3 class="h3">${e(pack.name)}</h3>
  <p class="text-muted">${e(pack.text)}</p>
  <p class="text-sm">${e(car.name)} · ${pack.hours} ${plural(pack.hours, 'година', 'години', 'годин')}</p>
  <p class="mt-auto pt-2 text-2xl font-bold text-brand">${formatMoney(calculate(pack, data).total)}</p>
  <a class="btn-outline" href="calculator.html?package=${pack.id}">У калькулятор<span class="sr-only">: ${e(pack.name)}</span></a>
</article>`;
}

const blocks = {
  carCount: String(data.cars.length),
  credits: [
    creditCard('Головна: Mercedes-Benz 280 SL', 'hero-640.webp', data.heroPhoto),
    ...data.cars.map((car) => creditCard(car.name, `${car.image}-480.webp`, car.photo)),
  ].join('\n'),
  featured: data.cars.slice(0, 12).map((car, i) => carCard(car, i, false)).join('\n'),
  catalog: data.cars.map((car, i) => carCard(car, i, true)).join('\n'),
  slides: data.cars.slice(0, 12).map((car, i) => `<div class="swiper-slide"><figure class="card overflow-hidden">${picture(car, '(min-width: 1536px) 480px, (min-width: 1024px) 400px, 85vw', ' class="aspect-[4/3] w-full object-cover"', i === 0)}<figcaption class="p-4"><span class="h3 block">${e(car.name)}</span><span class="text-sm text-muted">${yearText(car)} · ${formatMoney(car.rate)} за годину</span></figcaption></figure></div>`).join('\n'),
  filters: data.categories.map((c) => `<button type="button" class="chip" data-filter="${c.id}" aria-pressed="${c.id === 'all'}">${e(c.label)}</button>`).join('\n'),
  packages: data.packages.map(packageCard).join('\n'),
  reviews: data.reviews.map((r) => `<figure class="card p-6"><blockquote><p>«${e(r.text)}»</p></blockquote><figcaption class="mt-4 text-sm font-semibold text-muted">${e(r.author)} · ${e(r.event)}</figcaption></figure>`).join('\n'),
  carOptions: data.cars.map((car) => `<option value="${car.id}">${e(car.name)}: ${formatMoney(car.rate)}/год</option>`).join('\n'),
  packageButtons: data.packages.map((p) => `<button type="button" class="chip" data-package="${p.id}" aria-pressed="false">${e(p.name)}</button>`).join('\n'),
  kmRate: formatMoney(data.pricing.kmRate),
  driverRate: formatMoney(data.pricing.driverPerHour),
  decorPrice: formatMoney(data.pricing.decor),
  hoursMin: String(data.pricing.hoursMin),
  hoursMax: String(data.pricing.hoursMax),
  kmMax: String(data.pricing.kmMax),
  serviceFee: String(Math.round(data.pricing.serviceFee * 100)),
  longFrom: String(data.pricing.longRentalFrom),
};

/** Замінює {{назва}} на готовий блок. Невідома назва зупиняє збірку. */
const fill = (template, values) => template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
  if (!(key in values)) throw new Error(`Невідомий блок {{${key}}}`);
  return values[key];
});

/** Перший коментар сторінки містить її метадані у форматі JSON. */
function parsePage(source, file) {
  const match = source.match(/^<!--\s*(\{[\s\S]*?\})\s*-->/);
  if (!match) throw new Error(`${file}: немає метаданих на початку`);
  return { meta: JSON.parse(match[1]), body: source.slice(match[0].length).trim() };
}

rmSync(root + 'dist', { recursive: true, force: true });
mkdirSync(root + 'dist/assets', { recursive: true });
cpSync(root + 'public', root + 'dist', { recursive: true });

const layout = read('src/layout.html');
const pages = readdirSync(root + 'src/pages').filter((f) => f.endsWith('.html'));

for (const file of pages) {
  const { meta, body } = parsePage(read(`src/pages/${file}`), file);
  const links = (cls) => NAV.map(([href, label]) =>
    `<li><a class="${cls}" href="${href}"${href === file ? ' aria-current="page"' : ''}>${label}</a></li>`).join('\n');
  const pageUrl = siteUrl ? `${siteUrl}/${file === 'index.html' ? '' : file}` : '';
  let seo = '';
  if (meta.noindex) seo += '  <meta name="robots" content="noindex">\n';
  else if (pageUrl) seo += `  <link rel="canonical" href="${pageUrl}">\n  <meta property="og:url" content="${pageUrl}">\n`;
  seo += `  <meta property="og:image" content="${siteUrl ? `${siteUrl}/` : ''}assets/images/og-cover.jpg">\n`;

  writeFileSync(`${root}dist/${file}`, fill(layout, {
    title: e(meta.title),
    description: e(meta.description),
    // 404 відкривається за будь-якою адресою, тому її шляхи рахуються від кореня сайту
    base: file === '404.html' ? '  <base href="/">\n' : '',
    self: file === '404.html' ? '404.html' : '',
    seo,
    preload: meta.preload ? `  ${meta.preload}\n` : '',
    scripts: (meta.scripts || []).map((name) => `  <script type="module" src="js/${name}.js"></script>\n`).join(''),
    nav: links('nav-link'),
    footerNav: links('inline-flex min-h-10 items-center text-white/80 hover:underline'),
    content: fill(body, blocks),
    year: String(new Date().getFullYear()),
  }));
}

let robots = 'User-agent: *\nAllow: /\n';
if (siteUrl) {
  const urls = [...NAV, ['credits.html']].map(([href]) => `  <url><loc>${siteUrl}/${href === 'index.html' ? '' : href}</loc></url>`).join('\n');
  writeFileSync(root + 'dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  robots += `Sitemap: ${siteUrl}/sitemap.xml\n`;
}
writeFileSync(root + 'dist/robots.txt', robots);

execFileSync(process.execPath, [root + 'node_modules/tailwindcss/lib/cli.js', '-c', 'tailwind.config.js', '-i', 'src/styles.css', '-o', 'dist/assets/styles.css', '--minify'], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] });
console.log(`Зібрано ${pages.length} сторінок у dist/${siteUrl ? ` для ${siteUrl}` : ' (SITE_URL не задано: без canonical і sitemap)'}`);
