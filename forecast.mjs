// Open-Meteo forecasts are model output. Never treat them as site measurements.
export function parseForecast(data, requested, now = Date.now()) {
  const h = data?.hourly, units = data?.hourly_units;
  if (!h || !Array.isArray(h.time) || units?.temperature_2m !== '°C' || units?.wind_gusts_10m !== 'm/s' || units?.precipitation !== 'mm' || units?.time !== 'unixtime') {
    throw new Error('예보 응답의 시간·단위를 확인할 수 없습니다.');
  }
  const start = h.time.findIndex(t => Number.isFinite(t) && t * 1000 > now);
  if (start < 0 || h.time.length - start < 12) throw new Error('현재 시각 이후 12시간 예보가 부족합니다.');
  const value = (key, i) => typeof h[key]?.[i] === 'number' && Number.isFinite(h[key][i]) ? h[key][i] : null;
  const rows = Array.from({ length: 12 }, (_, n) => {
    const i = start + n;
    if (!Number.isFinite(h.time[i]) || (n > 0 && h.time[i] - h.time[i - 1] !== 3600)) throw new Error('예보 시간 간격이 올바르지 않습니다.');
    const precipitation = value('precipitation', i), gust = value('wind_gusts_10m', i);
    if ((precipitation !== null && precipitation < 0) || (gust !== null && gust < 0)) throw new Error('예보 수치 범위를 확인할 수 없습니다.');
    return { time: h.time[i] * 1000, temperature: value('temperature_2m', i), precipitation, gust };
  });
  const sum = n => rows.slice(0, n).some(r => r.precipitation === null) ? null : rows.slice(0, n).reduce((a, r) => a + r.precipitation, 0);
  return { provider: 'Open-Meteo', kind: 'model-forecast', retrievedAt: new Date(now).toISOString(), requested, grid: { lat: data.latitude, lon: data.longitude, elevation: data.elevation ?? null }, rows, rain3: sum(3), rain12: sum(12), temperature: rows[0].temperature, gust: rows[0].gust, source: 'https://open-meteo.com/en/docs' };
}
export function forecastURL(lat, lon) {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) throw new Error('유효한 좌표를 선택하세요.');
  const u = new URL('https://api.open-meteo.com/v1/forecast');
  u.search = new URLSearchParams({ latitude: String(lat), longitude: String(lon), hourly: 'temperature_2m,precipitation,wind_gusts_10m', wind_speed_unit: 'ms', timezone: 'Asia/Seoul', forecast_days: '3', timeformat: 'unixtime' });
  return u.href;
}
