/* Форма заявки: маска телефону, перевірка полів, вікно успіху. Дані нікуди не надсилаються. */
import { loadData } from './lib/data.js';
import { calculate, formatMoney, orderFromQuery, orderToQuery } from './lib/pricing.js';
import { FIELD_NAMES, localDate, maskPhone, validateBooking, validateField } from './lib/validation.js';

const form = document.getElementById('booking');
const dialog = document.getElementById('successDialog');
const submitButton = document.getElementById('submitButton');
const touched = new Set();
let quoteText = '';

const field = (name) => form.elements.namedItem(name);
const readValues = () => Object.fromEntries(FIELD_NAMES.map((name) => [
  name,
  field(name).type === 'checkbox' ? field(name).checked : field(name).value,
]));

function paint(name, message) {
  const input = field(name);
  document.getElementById(`${name}Error`).textContent = message;
  input.setAttribute('aria-invalid', String(Boolean(message)));
  input.toggleAttribute('data-valid', !message && touched.has(name) && input.value.trim() !== '');
}

/** Маска не повинна кидати курсор у кінець, коли виправляють цифру всередині номера. */
function applyMask(input) {
  const { value, selectionStart } = input;
  const atEnd = selectionStart === value.length;
  const digitsBefore = value.slice(0, selectionStart).replace(/\D/g, '').length;
  input.value = maskPhone(value);
  if (atEnd) return;
  let position = 0;
  for (let seen = 0; position < input.value.length && seen < digitsBefore; position += 1) {
    if (/\d/.test(input.value[position])) seen += 1;
  }
  input.setSelectionRange(position, position);
}

field('date').min = localDate();
field('phone').addEventListener('input', (event) => applyMask(event.target));

for (const name of FIELD_NAMES) {
  const input = field(name);
  const check = () => paint(name, validateField(name, readValues()));
  // Помилку показуємо після того, як поле залишили; далі перевіряємо під час введення
  input.addEventListener('blur', () => {
    if (input.value === '' && !touched.has(name)) return;
    touched.add(name);
    check();
  });
  input.addEventListener(input.type === 'checkbox' ? 'change' : 'input', () => {
    if (input.type === 'checkbox') touched.add(name);
    if (touched.has(name)) check();
  });
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const values = readValues();
  const errors = validateBooking(values);
  for (const name of FIELD_NAMES) {
    touched.add(name);
    paint(name, errors[name] || '');
  }
  const firstInvalid = FIELD_NAMES.find((name) => errors[name]);
  if (firstInvalid) {
    field(firstInvalid).focus();
    return;
  }
  const date = values.date.split('-').reverse().join('.');
  // textContent, а не innerHTML: введений текст не стане розміткою
  document.getElementById('successDetails').textContent = `${values.name.trim()}, ${date} о ${values.time}.${quoteText ? ` ${quoteText}` : ''}`;
  dialog.showModal();
  form.reset();
  touched.clear();
  for (const name of FIELD_NAMES) {
    document.getElementById(`${name}Error`)?.replaceChildren();
    field(name).removeAttribute('aria-invalid');
    field(name).removeAttribute('data-valid');
  }
});

submitButton.disabled = false;

/** Якщо прийшли з калькулятора, перераховуємо суму з тарифів: числам з адреси не віримо. */
async function showQuote() {
  if (!new URLSearchParams(location.search).has('car')) return;
  const data = await loadData();
  const order = orderFromQuery(location.search, data);
  const result = calculate(order, data);
  if (!result.ok) return;
  const extras = [order.driver && 'з водієм', order.decor && 'з оформленням', result.km > 0 && `за містом ${result.km} км`].filter(Boolean);
  quoteText = `${result.car.name}, годин: ${result.hours}${extras.length ? `, ${extras.join(', ')}` : ''}. Орієнтовно ${formatMoney(result.total)}.`;
  document.getElementById('quoteText').textContent = quoteText;
  document.getElementById('quoteEdit').href = `calculator.html?${orderToQuery({ ...order, hours: result.hours, km: result.km })}`;
  document.getElementById('quote').hidden = false;
}

showQuote().catch((error) => console.warn('Не вдалося показати розрахунок:', error.message));
