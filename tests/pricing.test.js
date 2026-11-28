import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { calculate, formatMoney, orderFromQuery, orderToQuery, parseWhole, startingPrice } from '../public/js/lib/pricing.js';

const data = JSON.parse(readFileSync(new URL('../public/data/cars.json', import.meta.url), 'utf8'));
const order = (changes = {}) => ({ car: 'gaz21', hours: '2', km: '', driver: false, decor: false, promo: '', ...changes });

test('мінімальна оренда: тариф і сервісний збір', () => {
  const result = calculate(order(), data);
  assert.equal(result.ok, true);
  assert.equal(result.total, 5145); // 2 × 2450 = 4900, плюс 5 %
});

test('водій, оформлення та кілометри додаються окремими позиціями', () => {
  const result = calculate(order({ km: '10', driver: true, decor: true }), data);
  assert.equal(result.total, Math.round((4900 + 1000 + 1200 + 250) * 1.05));
  assert.equal(result.lines.length, 5);
});

test('знижка за тривалість діє з 6-ї години', () => {
  assert.equal(calculate(order({ hours: '5' }), data).saved, 0);
  assert.equal(calculate(order({ hours: '6' }), data).saved, 1470);
});

test('знижки додаються, збір рахується після них', () => {
  const result = calculate(order({ hours: '6', promo: ' retro10 ' }), data);
  assert.equal(result.promoApplied, true);
  assert.equal(result.total, Math.round(14700 * 0.8 * 1.05));
});

test('неправильний промокод не змінює суму', () => {
  const result = calculate(order({ promo: 'FREE' }), data);
  assert.deepEqual([result.total, result.promoApplied, result.promoEntered], [5145, false, true]);
});

test('сума рядків дорівнює підсумку', () => {
  const result = calculate(order({ hours: '7', km: '33', driver: true, promo: 'RETRO10' }), data);
  const sum = result.lines.reduce((total, line) => total + line.value, 0);
  assert.ok(Math.abs(sum - result.total) < 1);
});

test('некоректне введення повертає помилки, а не NaN', () => {
  for (const hours of ['', 'abc', '2.5', '2,5', '1e3', 'Infinity', '1', '25', '-3']) {
    const result = calculate(order({ hours }), data);
    assert.equal(result.ok, false, `години «${hours}»`);
    assert.ok(result.errors.hours);
  }
  for (const km of ['-1', '501', 'десять']) assert.ok(calculate(order({ km }), data).errors.km, `км «${km}»`);
  assert.ok(calculate(order({ car: 'tank' }), data).errors.car);
});

test('межі включно', () => {
  assert.equal(calculate(order({ hours: '2', km: '0' }), data).ok, true);
  assert.equal(calculate(order({ hours: '24', km: '500' }), data).ok, true);
  assert.deepEqual(parseWhole(' 7 ', { min: 1, max: 9, label: 'число' }), { ok: true, value: 7 });
});

test('стартова ціна на картці збігається з калькулятором', () => {
  for (const car of data.cars) assert.equal(startingPrice(car.id, data), calculate(order({ car: car.id }), data).total);
});

test('гроші форматуються з нерозривним пробілом і мінусом', () => {
  assert.equal(formatMoney(1234567.4), '1\u00a0234\u00a0567\u00a0грн');
  assert.equal(formatMoney(-490), '−490\u00a0грн');
  assert.equal(formatMoney(-0.2), '0\u00a0грн');
});

test('вибір переживає передавання через адресу', () => {
  const source = order({ hours: 6, km: 12, driver: true, decor: true, promo: 'RETRO10' });
  assert.deepEqual(orderFromQuery(orderToQuery(source), data), source);
});

test('з адреси приймаються лише відомі значення', () => {
  assert.deepEqual(orderFromQuery('?car=<script>&hours=999&km=-5&driver=yes&promo=HACK&total=1', data), {});
});

test('дані цілісні: пакети й теги посилаються на наявні записи', () => {
  const ids = new Set(data.cars.map((car) => car.id));
  const categories = new Set(data.categories.map((category) => category.id));
  assert.equal(ids.size, data.cars.length);
  for (const car of data.cars) for (const tag of car.tags) assert.ok(categories.has(tag), `${car.id}: ${tag}`);
  for (const pack of data.packages) {
    assert.ok(ids.has(pack.car));
    assert.equal(calculate(pack, data).ok, true);
    const car = data.cars.find((item) => item.id === pack.car);
    assert.ok(car.tags.includes(pack.id), `пакет ${pack.id} пропонує авто без такої події`);
  }
});

test('кожне авто має чотири розміри фото, автора, ліцензію та джерело', () => {
  for (const car of data.cars) {
    for (const suffix of ['', '-240', '-480', '-768']) {
      assert.ok(existsSync(new URL(`../public/assets/images/${car.image}${suffix}.webp`, import.meta.url)), `${car.image}${suffix}`);
    }
  }
  for (const photo of [data.heroPhoto, ...data.cars.map((car) => car.photo)]) {
    assert.ok(photo.author && photo.license);
    assert.match(photo.source, /^https:\/\/commons\.wikimedia\.org\//);
    if (!/CC0|Public domain/.test(photo.license)) assert.match(photo.licenseUrl, /^https:\/\/creativecommons\.org\//);
  }
});
