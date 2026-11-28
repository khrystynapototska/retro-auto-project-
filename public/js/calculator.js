/* Калькулятор: читає поля, передає їх у pricing.js і показує результат. */
import { createCarPicker } from './lib/car-picker.js';
import { loadData } from './lib/data.js';
import { countTo } from './lib/motion.js';
import { calculate, formatMoney, orderFromQuery, orderToQuery } from './lib/pricing.js';

const form = document.getElementById('calcForm');
const output = (id) => document.getElementById(id);
const packageButtons = [...document.querySelectorAll('[data-package]')];
const bookLink = output('bookLink');
const copyButton = output('copyLink');
const PROMO_HINT = output('promoMessage').textContent;
let carPicker;

const readOrder = () => ({
  car: form.elements.car.value,
  hours: form.elements.hours.value,
  km: form.elements.km.value,
  driver: form.elements.driver.checked,
  decor: form.elements.decor.checked,
  promo: form.elements.promo.value,
});

function writeOrder(order) {
  for (const [name, value] of Object.entries(order)) {
    const field = form.elements[name];
    if (!field) continue;
    if (field.type === 'checkbox') field.checked = Boolean(value);
    else field.value = value;
  }
}

function showError(name, message = '') {
  output(`${name}Error`).textContent = message;
  form.elements[name].setAttribute('aria-invalid', String(Boolean(message)));
}

function line({ label, value }) {
  const item = document.createElement('li');
  item.className = 'flex justify-between gap-4 py-2';
  const name = document.createElement('span');
  name.textContent = label;
  const price = document.createElement('span');
  price.className = value < 0 ? 'whitespace-nowrap text-emerald-300' : 'whitespace-nowrap';
  price.textContent = formatMoney(value);
  item.append(name, price);
  return item;
}

function render(data) {
  const result = calculate(readOrder(), data);
  for (const name of ['car', 'hours', 'km']) showError(name, result.ok ? '' : result.errors[name]);
  carPicker.sync(); // авто могли змінити пакет, адреса або кнопка «Скинути»
  const total = output('total');
  const previous = total.textContent;

  copyButton.disabled = !result.ok;
  bookLink.hidden = !result.ok;
  output('copyStatus').textContent = '';

  if (!result.ok) {
    total.textContent = '—';
    countTo(output('totalShown'), null, formatMoney);
    output('summary').textContent = 'Виправте виділені поля, щоб побачити вартість.';
    output('saved').textContent = '';
    output('lines').replaceChildren();
    output('promoMessage').textContent = PROMO_HINT;
    return;
  }

  if (previous !== formatMoney(result.total)) total.textContent = formatMoney(result.total);
  countTo(output('totalShown'), result.total, formatMoney);
  output('summary').textContent = `${result.car.name}, годин: ${result.hours}`;
  output('saved').textContent = result.saved > 0 ? `Ваша знижка: ${formatMoney(result.saved)} (до збору)` : '';
  output('lines').replaceChildren(...result.lines.map(line));
  output('promoMessage').textContent = !result.promoEntered ? PROMO_HINT
    : result.promoApplied ? 'Промокод застосовано.' : 'Такого промокоду немає.';
  const order = { ...readOrder(), hours: result.hours, km: result.km, promo: result.promoApplied ? readOrder().promo : '' };
  bookLink.href = `contacts.html?${orderToQuery(order)}#booking`;
}

function markPackage(id) {
  packageButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.package === id)));
}

async function start() {
  const data = await loadData();
  carPicker = createCarPicker(form.elements.car, data.cars);
  const applyPackage = (id) => {
    const pack = data.packages.find((item) => item.id === id);
    if (!pack) return false;
    writeOrder({ car: pack.car, hours: pack.hours, km: pack.km, driver: pack.driver, decor: pack.decor, promo: '' });
    markPackage(id);
    return true;
  };

  const requested = new URLSearchParams(location.search).get('package');
  if (!applyPackage(requested)) writeOrder(orderFromQuery(location.search, data));

  const update = () => { markPackage(null); render(data); };
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', (event) => event.preventDefault());
  // Подія reset спрацьовує до очищення полів, тому перераховуємо на наступному кроці
  form.addEventListener('reset', () => setTimeout(update));
  packageButtons.forEach((button) => button.addEventListener('click', () => {
    applyPackage(button.dataset.package);
    render(data);
  }));

  copyButton.addEventListener('click', async () => {
    const url = new URL(bookLink.getAttribute('href'), location.href);
    url.pathname = location.pathname;
    url.hash = '';
    try {
      await navigator.clipboard.writeText(url.href);
      output('copyStatus').textContent = 'Посилання на розрахунок скопійовано.';
    } catch {
      output('copyStatus').textContent = `Скопіюйте вручну: ${url.href}`;
    }
  });

  render(data);
}

start().catch((error) => {
  console.warn('Не вдалося завантажити тарифи:', error.message);
  output('calcLoadError').hidden = false;
  copyButton.disabled = true;
  bookLink.hidden = true;
});
