/* Анімації. Усі вони вимикаються, якщо людина просила зменшити рух. */
export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

/** Прибирає класи появи, щоб вони не заважали іншим анімаціям і ефекту наведення. */
function settle(item) {
  item.classList.remove('reveal', 'is-visible');
  item.style.transitionDelay = '';
}

/** Блоки з'являються, коли доходять до екрана; ті, що прийшли разом, — по черзі. */
export function startReveal(items) {
  if (calm() || !('IntersectionObserver' in window)) {
    items.forEach(settle);
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach((entry, index) => {
      const item = entry.target;
      const delay = Math.min(index, 5) * 90;
      item.style.transitionDelay = `${delay}ms`;
      item.classList.add('is-visible');
      observer.unobserve(item);
      setTimeout(() => settle(item), delay + 700);
    });
  }, { rootMargin: '0px 0px -40px 0px' });
  items.forEach((item) => observer.observe(item));
}

/**
 * Прийом FLIP: запам'ятовуємо старі місця елементів, змінюємо сторінку,
 * а потім «везем» кожен елемент зі старого місця на нове.
 * Елементи, яких раніше не було видно, плавно виростають.
 */
export function animateLayout(items, change) {
  if (calm() || !Element.prototype.animate) {
    change();
    items.forEach(settle);
    return;
  }
  const before = new Map(items.filter((item) => !item.hidden).map((item) => [item, item.getBoundingClientRect()]));
  items.forEach((item) => {
    item.getAnimations().forEach((animation) => animation.cancel());
    settle(item);
  });
  change();

  let appearing = 0;
  for (const item of items) {
    if (item.hidden) continue;
    const from = before.get(item);
    if (!from) {
      item.animate(
        [{ opacity: 0, transform: 'scale(0.85)' }, { opacity: 1, transform: 'none' }],
        { duration: 450, delay: Math.min(appearing, 8) * 50, easing: EASE, fill: 'backwards' },
      );
      appearing += 1;
      continue;
    }
    const to = item.getBoundingClientRect();
    const x = from.left - to.left;
    const y = from.top - to.top;
    if (x || y) item.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], { duration: 600, easing: EASE });
  }
}

/** Короткий «стрибок» кнопки. */
export function pop(element) {
  if (calm()) return;
  element.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 300, easing: EASE });
}

const counters = new WeakMap();

/** Плавно змінює число в елементі. value === null показує прочерк. */
export function countTo(element, value, format) {
  const state = counters.get(element) ?? { shown: 0, frame: 0, target: undefined };
  counters.set(element, state);
  if (state.target === value) return;
  state.target = value;
  cancelAnimationFrame(state.frame);
  if (value === null) {
    element.textContent = '—';
    return;
  }
  const start = state.shown;
  // У прихованій вкладці кадри не малюються, тому там одразу ставимо результат
  if (calm() || document.hidden) {
    state.shown = value;
    element.textContent = format(value);
    return;
  }
  const began = performance.now();
  const step = (now) => {
    const progress = Math.min(1, Math.max(0, (now - began) / 500));
    state.shown = start + (value - start) * (1 - (1 - progress) ** 3);
    element.textContent = format(state.shown);
    if (progress < 1) state.frame = requestAnimationFrame(step);
  };
  state.frame = requestAnimationFrame(step);
}
