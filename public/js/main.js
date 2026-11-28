/* Спільне для всіх сторінок: тема, мобільне меню, поява блоків, відкладене відео та карта. */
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
// Клас .reveal ховає блок лише в CSS, тому без спостерігача одразу показуємо все
const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -40px 0px' });
  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add('is-visible'));
}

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
