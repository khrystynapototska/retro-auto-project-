/* Поточна погода у Львові з Open-Meteo (без ключа). */
import { describeWeather } from './lib/weather.js';

const URL_WEATHER = 'https://api.open-meteo.com/v1/forecast?latitude=49.84&longitude=24.03&current=temperature_2m,weather_code,wind_speed_10m&timezone=Europe%2FKyiv';
const button = document.getElementById('weatherButton');
const result = document.getElementById('weatherResult');

button.addEventListener('click', async () => {
  button.disabled = true;
  result.textContent = 'Завантажуємо…';
  try {
    const response = await fetch(URL_WEATHER, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    result.textContent = describeWeather(await response.json());
    button.textContent = 'Оновити';
  } catch (error) {
    console.warn('Погода недоступна:', error.message);
    result.textContent = 'Не вдалося отримати погоду. Спробуйте пізніше.';
  } finally {
    button.disabled = false;
  }
});
