import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localDate, maskPhone, validateBooking } from '../public/js/lib/validation.js';
import { describeWeather } from '../public/js/lib/weather.js';

const TODAY = '2026-11-28';
const valid = (changes = {}) => ({
  name: 'Мар’яна', phone: '+380 50 123 45 67', email: 'name@example.com',
  date: TODAY, time: '14:30', message: '', consent: true, ...changes,
});

test('правильна заявка не має помилок', () => {
  assert.deepEqual(validateBooking(valid(), TODAY), {});
});

test('порожня заявка: помилки в усіх обов’язкових полях', () => {
  const errors = validateBooking({ name: '', phone: '', email: '', date: '', time: '', message: '', consent: false }, TODAY);
  assert.deepEqual(Object.keys(errors), ['name', 'phone', 'email', 'date', 'time', 'consent']);
});

test('неправильні значення відхиляються', () => {
  const cases = {
    name: ['А', '12345', '<b>Іван</b>'],
    phone: ['+380 50 123 45 6', '0501234567', '+39 050 123 45 67'],
    email: ['name@', 'name@example', 'a b@example.com'],
    date: ['2026-11-27', '27.11.2026'],
    time: ['24:00', '9:00'],
    message: ['а'.repeat(1001)],
  };
  for (const [name, values] of Object.entries(cases)) {
    for (const value of values) assert.ok(validateBooking(valid({ [name]: value }), TODAY)[name], `${name}: ${value.slice(0, 30)}`);
  }
});

test('маска приймає різні способи запису номера', () => {
  for (const raw of ['0501234567', '380501234567', '+380501234567', '80501234567', '+380 (50) 123-45-67']) {
    assert.equal(maskPhone(raw), '+380 50 123 45 67', raw);
  }
  assert.equal(maskPhone('05012345678999'), '+380 50 123 45 67');
});

test('маска не заважає набирати та стирати префікс', () => {
  assert.equal(maskPhone('+'), '+');
  assert.equal(maskPhone('+3'), '+3');
  assert.equal(maskPhone('+380'), '+380');
  assert.equal(maskPhone('+38'), '+38');
  assert.equal(maskPhone(''), '');
  assert.equal(maskPhone('abc'), '');
});

test('повторне застосування маски нічого не змінює', () => {
  const once = maskPhone('067 12');
  assert.equal(maskPhone(once), once);
});

test('дата рахується за місцевим часом', () => {
  assert.equal(localDate(new Date(2026, 0, 5, 0, 30)), '2026-01-05');
});

test('погода: відома та неочікувана відповідь', () => {
  assert.equal(describeWeather({ current: { temperature_2m: 3.6, weather_code: 61, wind_speed_10m: 12.2 } }), 'Зараз 4 °C, дощ, вітер 12 км/год.');
  assert.throws(() => describeWeather({}));
});
