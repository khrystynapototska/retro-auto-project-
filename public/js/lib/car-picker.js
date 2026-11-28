/*
 * Вибір авто у вигляді таблиці з фото. Звичайний <select> залишається на сторінці
 * (схований) і зберігає значення форми: якщо цей скрипт не запуститься, працює він.
 * Клавіатура: стрілки, Home, End, перші літери назви, Enter, пробіл, Escape.
 */
import { calm } from './motion.js';
import { formatMoney } from './pricing.js';

const photo = (car, size = '') => `assets/images/${car.image}${size}.webp`;
const years = (car) => String(car.years ?? car.year);

/** Створює елемент із класом і текстом (textContent, а не innerHTML). */
function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function img(className, width, height) {
  const node = el('img', className);
  Object.assign(node, { alt: '', width, height, loading: 'lazy', decoding: 'async' });
  return node;
}

export function createCarPicker(select, cars) {
  const label = document.querySelector(`label[for="${select.id}"]`);
  label.id = 'carLabel';

  /* ---------- Кнопка з вибраним авто ---------- */
  const button = el('button', 'field picker-button');
  button.type = 'button';
  button.id = 'carButton';
  button.setAttribute('role', 'combobox');
  button.setAttribute('aria-haspopup', 'listbox');
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', 'carList');
  button.setAttribute('aria-labelledby', 'carLabel');
  button.setAttribute('aria-describedby', 'carError');
  const buttonImage = img('picker-thumb', 64, 48);
  buttonImage.loading = 'eager';
  const buttonName = el('span', 'picker-button-name');
  const buttonRate = el('span', 'picker-button-rate');
  const arrow = el('span', 'picker-arrow');
  arrow.setAttribute('aria-hidden', 'true');
  button.append(buttonImage, buttonName, buttonRate, arrow);

  /* ---------- Таблиця ---------- */
  const panel = el('div', 'picker-panel');
  panel.hidden = true;
  const table = el('div', 'min-w-0');
  const head = el('div', 'picker-row picker-head');
  head.setAttribute('aria-hidden', 'true');
  head.append(el('span'), el('span', '', 'Автомобіль'), el('span', 'picker-extra', 'Рік'), el('span', 'picker-extra', 'Місць'), el('span', 'text-right', 'За год.'));
  const list = el('ul', 'picker-list');
  list.id = 'carList';
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-labelledby', 'carLabel');

  const options = cars.map((car) => {
    const option = el('li', 'picker-row picker-option');
    option.id = `carOption-${car.id}`;
    option.dataset.id = car.id;
    option.setAttribute('role', 'option');
    const thumb = img('picker-thumb', 64, 48);
    thumb.src = photo(car, '-240');
    const name = el('span', 'min-w-0');
    name.append(el('span', 'picker-name', car.name), el('span', 'picker-sub', car.bodyName));
    option.append(thumb, name, el('span', 'picker-extra', years(car)), el('span', 'picker-extra', String(car.seats)), el('span', 'picker-rate', formatMoney(car.rate)));
    list.append(option);
    return option;
  });
  table.append(head, list);

  /* ---------- Велике фото авто під курсором ---------- */
  const preview = el('figure', 'picker-preview');
  preview.setAttribute('aria-hidden', 'true');
  const previewImage = img('picker-preview-image', 480, 360);
  const previewName = el('span', 'h3 block');
  const previewMeta = el('span', 'mt-1 block text-sm text-muted');
  const previewText = el('span', 'mt-2 block text-sm');
  const previewRate = el('strong', 'mt-3 block text-2xl text-brand');
  const previewCredit = el('span', 'mt-2 block text-xs text-muted');
  const caption = el('figcaption', 'p-4');
  caption.append(previewName, previewMeta, previewText, previewRate, previewCredit);
  preview.append(previewImage, caption);
  panel.append(table, preview);

  const wrapper = el('div', 'picker');
  wrapper.append(button, panel);
  select.after(wrapper);
  select.hidden = true;

  let active = 0;
  let typed = '';
  let typedTimer = 0;
  const isOpen = () => !panel.hidden;
  const selectedIndex = () => Math.max(0, cars.findIndex((car) => car.id === select.value));

  function showPreview(car) {
    if (previewImage.dataset.id === car.id) return;
    previewImage.dataset.id = car.id;
    previewImage.src = photo(car, '-768');
    previewName.textContent = car.name;
    previewMeta.textContent = `${years(car)} · ${car.bodyName} · місць: ${car.seats} · ${car.gearbox}`;
    previewText.textContent = car.short;
    previewRate.textContent = `${formatMoney(car.rate)} за годину`;
    previewCredit.textContent = `Фото: ${car.photo.author}, ${car.photo.license}`;
    if (!calm()) previewImage.animate([{ opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'ease-out' });
  }

  /** Позначає рядок під курсором або обраний стрілками. scroll — лише для клавіатури. */
  function setActive(index, scroll = false) {
    options[active].classList.remove('is-active');
    active = Math.min(cars.length - 1, Math.max(0, index));
    const option = options[active];
    option.classList.add('is-active');
    button.setAttribute('aria-activedescendant', option.id);
    showPreview(cars[active]);
    if (!scroll) return;
    // Гортаємо лише список, щоб не смикати всю сторінку
    const top = option.offsetTop;
    const bottom = top + option.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  }

  function open() {
    if (isOpen()) return;
    panel.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    setActive(selectedIndex(), true);
    panel.scrollIntoView({ block: 'nearest' });
  }

  function close() {
    if (!isOpen()) return;
    panel.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    button.removeAttribute('aria-activedescendant');
  }

  /** Показує в кнопці й таблиці те, що зараз записано у <select>. */
  function sync() {
    const index = selectedIndex();
    const car = cars[index];
    buttonImage.src = photo(car, '-240');
    buttonName.textContent = car.name;
    buttonRate.textContent = `${formatMoney(car.rate)}/год`;
    button.setAttribute('aria-invalid', select.getAttribute('aria-invalid') ?? 'false');
    options.forEach((option, i) => option.setAttribute('aria-selected', String(i === index)));
  }

  function choose(index) {
    close();
    if (select.value === cars[index].id) return;
    select.value = cars[index].id;
    sync();
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function findByLetters(letter) {
    clearTimeout(typedTimer);
    typedTimer = setTimeout(() => { typed = ''; }, 700);
    typed += letter.toLowerCase();
    const found = cars.findIndex((car) => car.name.toLowerCase().startsWith(typed));
    if (found >= 0) setActive(found, true);
  }

  button.addEventListener('click', () => (isOpen() ? close() : open()));
  label.addEventListener('click', (event) => {
    event.preventDefault();
    button.focus();
  });

  button.addEventListener('keydown', (event) => {
    const { key } = event;
    const letter = key.length === 1 && key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey;
    if (!isOpen()) {
      if (key === 'ArrowDown' || key === 'ArrowUp' || letter) {
        event.preventDefault();
        open();
        if (letter) findByLetters(key);
      }
      return;
    }
    if (letter) { findByLetters(key); return; }
    const moves = { ArrowDown: active + 1, ArrowUp: active - 1, PageDown: active + 5, PageUp: active - 5, Home: 0, End: cars.length - 1 };
    if (key in moves) {
      event.preventDefault();
      setActive(moves[key], true);
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      choose(active);
    } else if (key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (key === 'Tab') {
      close();
    }
  });

  options.forEach((option, index) => {
    option.addEventListener('pointermove', () => setActive(index));
    option.addEventListener('click', () => {
      choose(index);
      button.focus({ preventScroll: true });
    });
  });
  // Натискання всередині таблиці не повинно забирати фокус із кнопки
  panel.addEventListener('mousedown', (event) => event.preventDefault());
  document.addEventListener('pointerdown', (event) => {
    if (!wrapper.contains(event.target)) close();
  });

  sync();
  return { sync };
}
