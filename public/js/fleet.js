/* Автопарк: фільтр, сортування, обрані авто, слайдер Swiper і галерея Fancybox. */
import { animateLayout, pop } from './lib/motion.js';

const SWIPER = 'https://cdn.jsdelivr.net/npm/swiper@11.1.14/swiper-bundle.min';
const FANCYBOX = 'https://cdn.jsdelivr.net/npm/@fancyapps/ui@5.0.36/dist/fancybox/fancybox';
const STORAGE_KEY = 'retro-favorites';

/* ---------- Фільтр, сортування, обрані ---------- */
const catalog = document.getElementById('catalog');
const cards = [...catalog.querySelectorAll('[data-car]')];
const filterButtons = [...document.querySelectorAll('[data-filter]')];
const sortSelect = document.getElementById('sort');
const count = document.getElementById('resultCount');
const known = new Set(cards.map((card) => card.dataset.car));
let activeFilter = 'all';

function readFavorites() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return new Set(Array.isArray(stored) ? stored.filter((id) => known.has(id)) : []);
  } catch {
    return new Set();
  }
}
const favorites = readFavorites();

const COMPARE = {
  order: (a, b) => a.dataset.order - b.dataset.order,
  'price-up': (a, b) => a.dataset.rate - b.dataset.rate,
  'price-down': (a, b) => b.dataset.rate - a.dataset.rate,
  year: (a, b) => a.dataset.year - b.dataset.year,
};

function update() {
  catalog.append(...[...cards].sort(COMPARE[sortSelect.value]));
  let shown = 0;
  for (const card of cards) {
    const visible = activeFilter === 'all'
      || (activeFilter === 'favorites' ? favorites.has(card.dataset.car) : card.dataset.tags.split(' ').includes(activeFilter));
    card.hidden = !visible;
    if (visible) shown += 1;
  }
  filterButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === activeFilter)));
  if (shown > 0) count.textContent = `Показано авто: ${shown} із ${cards.length}`;
  else if (activeFilter === 'favorites') count.textContent = 'Обраних авто ще немає. Натисніть «В обране» на картці.';
  else count.textContent = 'За цим фільтром авто немає.';
}

/** Той самий перерахунок, але картки плавно переїжджають на нові місця. */
const render = () => animateLayout(cards, update);

filterButtons.forEach((button) => button.addEventListener('click', () => {
  activeFilter = button.dataset.filter;
  render();
}));
sortSelect.addEventListener('change', render);

catalog.querySelectorAll('[data-favorite]').forEach((button) => {
  const id = button.dataset.favorite;
  const paint = () => {
    const saved = favorites.has(id);
    button.setAttribute('aria-pressed', String(saved));
    button.querySelector('[data-favorite-label]').textContent = saved ? 'В обраному' : 'В обране';
  };
  button.addEventListener('click', () => {
    if (!favorites.delete(id)) favorites.add(id);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...favorites])); } catch { /* без сховища вибір діє до перезавантаження */ }
    paint();
    pop(button);
    if (activeFilter === 'favorites') render();
  });
  paint();
  button.classList.remove('invisible');
});

document.getElementById('catalogControls').classList.remove('invisible');
update();

/* ---------- Сторонні бібліотеки: сторінка працює й без них ---------- */
function loadStyle(href) {
  return new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.onload = resolve;
    link.onerror = () => reject(new Error(`Не завантажився ${href}`));
    // Перед власними стилями, щоб наші правила залишалися головними
    document.head.insertBefore(link, document.querySelector('link[href="assets/styles.css"]'));
  });
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Не завантажився ${src}`));
    document.head.append(script);
  });
}

async function startSlider() {
  // Запуск без стилів бібліотеки на мить ламав слайдер і зсував усю сторінку
  await Promise.all([loadStyle(`${SWIPER}.css`), loadScript(`${SWIPER}.js`)]);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const swiper = new window.Swiper('#fleetSwiper', {
    loop: true,
    speed: calm ? 0 : 700,
    spaceBetween: 16,
    slidesPerView: 1,
    grabCursor: true,
    autoplay: calm ? false : { delay: 4500, disableOnInteraction: false, pauseOnMouseEnter: true },
    pagination: { el: '.swiper-pagination', clickable: true },
    navigation: { nextEl: '.swiper-button-next', prevEl: '.swiper-button-prev' },
    keyboard: { enabled: true, onlyInViewport: true },
    a11y: { enabled: true, paginationBulletMessage: 'Перейти до фото {{index}}' },
    breakpoints: { 640: { slidesPerView: 2, spaceBetween: 20 }, 1024: { slidesPerView: 3, spaceBetween: 24 }, 1536: { slidesPerView: 4, spaceBetween: 24 }, 2200: { slidesPerView: 5, spaceBetween: 24 } },
  });
  if (calm) return;
  const pause = document.getElementById('sliderPause');
  pause.classList.remove('invisible');
  pause.addEventListener('click', () => {
    const stop = pause.getAttribute('aria-pressed') !== 'true';
    pause.setAttribute('aria-pressed', String(stop));
    pause.textContent = stop ? 'Запустити автопрокрутку' : 'Зупинити автопрокрутку';
    if (stop) swiper.autoplay.stop();
    else swiper.autoplay.start();
  });
}

async function startGallery() {
  await Promise.all([loadStyle(`${FANCYBOX}.css`), loadScript(`${FANCYBOX}.umd.js`)]);
  window.Fancybox.bind('[data-fancybox="catalog"]', { Hash: false, Thumbs: { type: 'classic' } });
}

// Без бібліотек фото гортаються як стрічка, а посилання відкривають зображення напряму
startSlider().catch((error) => console.warn(error.message));
startGallery().catch((error) => console.warn(error.message));
