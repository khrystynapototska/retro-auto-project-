/* Спільне для всіх сторінок: тема, мобільне меню, поява блоків, відкладене відео та карта. */
import { calm, startReveal } from './lib/motion.js';

const root = document.documentElement;

/* ---------- Темна тема ---------- */
const themeToggle = document.getElementById('themeToggle');

function syncThemeButton() {
  const dark = root.classList.contains('dark');
  themeToggle.setAttribute('aria-pressed', String(dark));
  themeToggle.title = dark ? 'Увімкнути світлу тему' : 'Увімкнути темну тему';
}

themeToggle.addEventListener('click', () => {
  const dark = root.classList.toggle('dark');
  try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch { /* сховище вимкнене: тема діє до перезавантаження */ }
  syncThemeButton();
});
syncThemeButton();

/* ---------- Мобільне меню ---------- */
const menuToggle = document.getElementById('menuToggle');
const mainNav = document.getElementById('mainNav');

function setMenu(open) {
  menuToggle.setAttribute('aria-expanded', String(open));
  mainNav.classList.toggle('hidden', !open);
}

menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menuToggle.focus();
  }
});

/* ---------- Поява блоків під час прокручування ---------- */
// У списках [data-stagger] картки з'являються по черзі
document.querySelectorAll('[data-stagger] > *').forEach((item) => item.classList.add('reveal'));
startReveal(document.querySelectorAll('.reveal'));

/* ---------- Кнопка «Вгору» для довгих сторінок ---------- */
const toTop = document.getElementById('toTop');
const syncToTop = () => toTop.classList.toggle('is-shown', window.scrollY > 700);
window.addEventListener('scroll', syncToTop, { passive: true });
syncToTop();
toTop.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
  document.getElementById('main').focus({ preventScroll: true });
});

/* ---------- Відео й карта: сторонній сайт отримує запит лише після натискання ---------- */
document.querySelectorAll('[data-embed]').forEach((box) => {
  box.querySelector('[data-embed-load]').addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.src = box.dataset.embed;
    frame.title = box.dataset.embedTitle;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    // YouTube не відтворює відео без заголовка Referer (помилка 153)
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    box.replaceChildren(frame);
    frame.focus();
  });
});
