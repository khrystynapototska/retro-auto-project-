/* Перетворення відповіді Open-Meteo на текст. Коди погоди за стандартом WMO. */
const GROUPS = [
  [[0], 'ясно'],
  [[1, 2], 'мінлива хмарність'],
  [[3], 'хмарно'],
  [[45, 48], 'туман'],
  [[51, 53, 55, 56, 57], 'мряка'],
  [[61, 63, 65, 66, 67, 80, 81, 82], 'дощ'],
  [[71, 73, 75, 77, 85, 86], 'сніг'],
  [[95, 96, 99], 'гроза'],
];

export function describeWeather(json) {
  const current = json?.current;
  if (!Number.isFinite(current?.temperature_2m)) throw new Error('Неочікувана відповідь сервера');
  const sky = GROUPS.find(([codes]) => codes.includes(current.weather_code))?.[1] || 'без уточнення';
  const wind = Number.isFinite(current.wind_speed_10m) ? `, вітер ${Math.round(current.wind_speed_10m)} км/год` : '';
  return `Зараз ${Math.round(current.temperature_2m)} °C, ${sky}${wind}.`;
}
