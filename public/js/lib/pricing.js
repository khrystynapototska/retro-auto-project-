/* Чиста логіка розрахунку вартості: без DOM, тому працює і в браузері, і в тестах.
   Тарифи не записані в коді: вони приходять із data/cars.json. */

/** Розбирає ціле число з рядка. Повертає { ok, value } або { ok: false, error }. */
export function parseWhole(raw, { min, max, label, emptyValue }) {
  const text = String(raw ?? '').trim();
  if (text === '') {
    return emptyValue === undefined ? { ok: false, error: `Вкажіть ${label}.` } : { ok: true, value: emptyValue };
  }
  // Лише цифри з необов'язковим мінусом: «2,5», «1e3» та «Infinity» не проходять
  if (!/^-?\d+$/.test(text)) return { ok: false, error: 'Потрібне ціле число без літер і символів.' };
  const value = Number(text);
  if (value < min) return { ok: false, error: `Мінімум: ${min}.` };
  if (value > max) return { ok: false, error: `Максимум: ${max}.` };
  return { ok: true, value };
}

/**
 * order: { car, hours, km, driver, decor, promo }
 * data:  вміст data/cars.json
 * Знижки додаються (10 % + 10 %), сервісний збір нараховується після знижок.
 */
export function calculate(order, data) {
  const rules = data.pricing;
  const car = data.cars.find((item) => item.id === order.car);
  const hours = parseWhole(order.hours, { min: rules.hoursMin, max: rules.hoursMax, label: 'кількість годин' });
  const km = parseWhole(order.km, { min: 0, max: rules.kmMax, label: 'відстань', emptyValue: 0 });

  const errors = {};
  if (!car) errors.car = 'Оберіть автомобіль зі списку.';
  if (!hours.ok) errors.hours = hours.error;
  if (!km.ok) errors.km = km.error;
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const lines = [{ label: `${car.name}: ${hours.value} год × ${formatMoney(car.rate)}`, value: car.rate * hours.value }];
  if (order.driver) lines.push({ label: `Водій: ${hours.value} год × ${formatMoney(rules.driverPerHour)}`, value: rules.driverPerHour * hours.value });
  if (order.decor) lines.push({ label: 'Святкове оформлення', value: rules.decor });
  if (km.value > 0) lines.push({ label: `За містом: ${km.value} км × ${formatMoney(rules.kmRate)}`, value: km.value * rules.kmRate });
  const subtotal = lines.reduce((sum, line) => sum + line.value, 0);

  const promo = String(order.promo ?? '').trim().toUpperCase();
  const promoApplied = promo === rules.promoCode;
  let discountRate = 0;
  if (hours.value >= rules.longRentalFrom) {
    discountRate += rules.longRentalDiscount;
    lines.push({ label: `Знижка за ${rules.longRentalFrom}+ годин`, value: -subtotal * rules.longRentalDiscount });
  }
  if (promoApplied) {
    discountRate += rules.promoDiscount;
    lines.push({ label: `Промокод ${rules.promoCode}`, value: -subtotal * rules.promoDiscount });
  }

  const discounted = subtotal * (1 - discountRate);
  const fee = discounted * rules.serviceFee;
  lines.push({ label: `Сервісний збір ${Math.round(rules.serviceFee * 100)} %`, value: fee });

  return {
    ok: true,
    car,
    hours: hours.value,
    km: km.value,
    lines,
    total: Math.max(0, Math.round(discounted + fee)),
    saved: Math.round(subtotal * discountRate),
    promoApplied,
    promoEntered: promo !== ''
  };
}

/** Мінімальна ціна авто: найкоротша оренда без водія та додатків. Її показують на картках. */
export function startingPrice(carId, data) {
  return calculate({ car: carId, hours: data.pricing.hoursMin, km: 0 }, data).total;
}

export function formatMoney(value) {
  const rounded = Math.round(Math.abs(value));
  const grouped = String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  return `${value < 0 && rounded > 0 ? '−' : ''}${grouped}\u00a0грн`;
}

/* ---------- Передавання вибору між сторінками через адресу ---------- */

export function orderToQuery(order) {
  const query = new URLSearchParams({ car: order.car, hours: String(order.hours), km: String(order.km || 0) });
  if (order.driver) query.set('driver', '1');
  if (order.decor) query.set('decor', '1');
  if (String(order.promo ?? '').trim()) query.set('promo', String(order.promo).trim().toUpperCase());
  return query.toString();
}

/** Приймає лише відомі значення: усе, чого немає в даних, відкидається. */
export function orderFromQuery(search, data) {
  const query = new URLSearchParams(search);
  const order = {};
  const car = query.get('car');
  if (data.cars.some((item) => item.id === car)) order.car = car;
  const { hoursMin, hoursMax, kmMax, promoCode } = data.pricing;
  const hours = parseWhole(query.get('hours'), { min: hoursMin, max: hoursMax, label: 'години' });
  if (hours.ok) order.hours = hours.value;
  const km = parseWhole(query.get('km'), { min: 0, max: kmMax, label: 'відстань' });
  if (km.ok) order.km = km.value;
  if (query.get('driver') === '1') order.driver = true;
  if (query.get('decor') === '1') order.decor = true;
  if (query.get('promo') === promoCode) order.promo = promoCode;
  return order;
}
