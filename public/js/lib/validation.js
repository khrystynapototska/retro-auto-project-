/* Перевірка форми бронювання та маска телефону. Без DOM, тому тестується в Node.js. */

// Літери будь-якої мови, пробіл, апостроф і дефіс; починається з літери; 2–50 символів
export const REGEX_NAME = /^\p{L}[\p{L}' ’ʼ-]{1,49}$/u;
export const REGEX_EMAIL = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
// Після прибирання пробілів: +380 і рівно 9 цифр
export const REGEX_PHONE = /^\+380\d{9}$/;

/**
 * Маска телефону: перетворює будь-яке введення на вигляд «+380 XX XXX XX XX».
 * Приймає 0501234567, 380501234567, +380 (50) 123-45-67.
 */
export function maskPhone(raw) {
  const text = String(raw ?? '');
  let digits = text.replace(/\D/g, '');
  if (digits === '') return text.startsWith('+') ? '+' : '';
  if (digits.startsWith('380')) digits = digits.slice(3);
  else if (text.startsWith('+') && '380'.startsWith(digits)) return `+${digits}`; // префікс ще набирають або стирають
  else if (digits.startsWith('80')) digits = digits.slice(2);
  else if (digits.startsWith('0')) digits = digits.slice(1);
  digits = digits.slice(0, 9);
  const groups = [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)].filter(Boolean);
  return ['+380', ...groups].join(' ');
}

/** Дата у форматі РРРР-ММ-ДД за місцевим часом (toISOString дав би дату за Гринвічем). */
export function localDate(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const CHECKS = {
  name: (v) => (REGEX_NAME.test(v.name.trim()) ? '' : 'Введіть ім’я: щонайменше 2 літери, без цифр.'),
  phone: (v) => (REGEX_PHONE.test(v.phone.replace(/\s/g, '')) ? '' : 'Введіть номер повністю: +380 XX XXX XX XX.'),
  email: (v) => (REGEX_EMAIL.test(v.email.trim()) ? '' : 'Введіть пошту на зразок name@example.com.'),
  date: (v, today) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date)) return 'Оберіть дату оренди.';
    return v.date >= today ? '' : 'Дата не може бути в минулому.';
  },
  time: (v) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v.time) ? '' : 'Вкажіть час початку.'),
  message: (v) => (v.message.length <= 1000 ? '' : 'Не більше 1000 символів.'),
  consent: (v) => (v.consent ? '' : 'Потрібна згода на обробку даних.')
};

export const FIELD_NAMES = Object.keys(CHECKS);

export function validateField(field, values, today = localDate()) {
  return CHECKS[field](values, today);
}

/** Повертає лише поля з помилками. Порожній об'єкт означає, що заявка правильна. */
export function validateBooking(values, today = localDate()) {
  const errors = {};
  for (const field of FIELD_NAMES) {
    const message = validateField(field, values, today);
    if (message) errors[field] = message;
  }
  return errors;
}
