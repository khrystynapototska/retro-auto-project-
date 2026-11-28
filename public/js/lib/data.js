/* Завантаження даних автопарку й тарифів. */
export async function loadData() {
  const response = await fetch('data/cars.json');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}
