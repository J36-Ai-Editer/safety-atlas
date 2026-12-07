import { parseForecast, forecastURL } from './forecast.mjs';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PLACES = {
  gadeok: { name: '가덕도동 참고점', lat: 35.0523784, lon: 128.8325071, terrain: 'coastal', note: 'OSM 가덕도동 지명 참고점입니다. 공항 부지나 위험구역을 표시한 것이 아닙니다.' },
  busan: { name: '부산 도심 참고점', lat: 35.1796, lon: 129.0756, terrain: 'urban', note: '부산 도심의 탐색 시작점입니다. 개별 시설이나 행정 경계의 측량 좌표가 아닙니다.' },
  jinju: { name: '진주 도심 참고점', lat: 35.1800, lon: 128.1076, terrain: 'urban', note: '진주 도심의 탐색 시작점입니다. 아래 지형 조건은 별도로 확인하세요.' },
  ulsan: { name: '울산 도심 참고점', lat: 35.5384, lon: 129.3114, terrain: 'urban', note: '울산 도심의 탐색 시작점입니다. 하천 범람이나 위험구역 경계를 표시한 것이 아닙니다.' }
};
const number = (n, digits = 1) => n === null || n === undefined || !Number.isFinite(n) ? '자료 없음' : n.toFixed(digits);
const hour = t => new Date(t).toLocaleTimeString('ko-KR', {timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',hour12:false});
export function startSpatial({ onLocation }) {
  let map, selectedMarker, zoneLayer, forecast = null, point = null, lastZones = [], controller, revision = 0;
  function clearWeather(message = '선택 위치의 예보를 조회해 주세요.') {
    controller?.abort(); revision++; forecast = null;
    ['weatherTemp','weatherGust','weatherRain3','weatherRain12','modelElevation'].forEach(id => $(id).textContent = '—');
    $('weatherBadge').textContent = '조회 전'; $('weatherTime').textContent = '조회 버튼을 눌러 주세요';
    $('weatherStatus').textContent = message;
    $('weatherChart').innerHTML = '<p class="help">선택 위치의 예보 조회 후 표시됩니다.</p>';
    $('fetchWeather').disabled = false;
  }
  function drawZones() {
    if (!map) return;
    zoneLayer.clearLayers();
    lastZones.filter(x => Number.isFinite(x.lat) && Number.isFinite(x.lon)).forEach(x => {
      L.circleMarker([x.lat,x.lon],{radius:7,color:'#fff',weight:2,fillColor:'#426bf1',fillOpacity:.85}).bindTooltip(esc(x.name)).addTo(zoneLayer);
    });
  }
  function sync(input, zones = lastZones) {
    lastZones = zones; drawZones();
    const lat = input.lat, lon = input.lon;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      if (point) clearWeather('좌표를 입력하거나 지도에서 위치를 선택해 주세요.');
      point = null; selectedMarker?.remove(); selectedMarker = null;
      $('mapCoords').textContent = '좌표 미입력'; $('mapLocation').textContent = input.name;
      $('externalMap').hidden = true; return;
    }
    $('externalMap').hidden = false;
    document.querySelectorAll('[data-place]').forEach(b=>{const place=PLACES[b.dataset.place];b.classList.toggle('selected',place.lat===lat&&place.lon===lon);});
    const changed = !point || point.lat !== lat || point.lon !== lon;
    point = { lat, lon, name:input.name };
    $('mapLocation').textContent = input.name;
    $('mapCoords').textContent = `${Math.abs(lat).toFixed(5)}°${lat<0?'S':'N'} · ${Math.abs(lon).toFixed(5)}°${lon<0?'W':'E'}`;
    $('externalMap').href = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=12/${lat}/${lon}`;
    if (changed) { clearWeather(); $('locationNote').textContent='선택한 좌표의 참고 위치입니다. 지형·사업 경계·위험도를 추정하지 않습니다.'; }
    if (map && changed) {
      selectedMarker?.remove(); selectedMarker = L.circleMarker([lat,lon],{radius:10,color:'#fff',weight:3,fillColor:'#f16a3a',fillOpacity:1}).addTo(map);
      map.setView([lat,lon],map.getZoom(),{animate:false});
    }
  }
  function openMap() {
    if (map) { $('liveMap').scrollIntoView({block:'center'}); return; }
    if (!globalThis.L) { $('locationNote').textContent='지도 라이브러리를 불러오지 못했습니다. 큰 지도 링크를 이용해 주세요.'; return; }
    $('mapPlaceholder').hidden = true; $('liveMap').classList.add('ready');
    map = L.map('liveMap',{scrollWheelZoom:false,preferCanvas:false}).setView(point?[point.lat,point.lon]:[35.05238,128.83251],11);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'}).on('tileerror',()=>{$('locationNote').textContent='배경지도 일부를 불러오지 못했습니다. 좌표는 유지됩니다. 큰 지도 링크를 이용해 주세요.';}).addTo(map);
    zoneLayer = L.layerGroup().addTo(map); drawZones();
    if (point) selectedMarker = L.circleMarker([point.lat,point.lon],{radius:10,color:'#fff',weight:3,fillColor:'#f16a3a',fillOpacity:1}).addTo(map);
    map.on('click',e => {
      const lat = Number(e.latlng.lat.toFixed(5)), lon = Number(((e.latlng.lng+180)%360+360)%360-180);
      onLocation({name:'지도에서 선택한 위치',lat,lon:Number(lon.toFixed(5))});
      document.querySelectorAll('[data-place]').forEach(b=>b.classList.remove('selected'));
    });
    $('mapToggle').textContent = '선택 위치로 이동';
  }
  $('openMap').onclick = openMap;
  $('mapToggle').onclick = () => { if(!map)openMap();else if(point)map.setView([point.lat,point.lon],11); };
  document.querySelectorAll('[data-place]').forEach(b => b.onclick = () => {
    const place = PLACES[b.dataset.place]; onLocation(place);
    $('locationNote').textContent=place.note;
    document.querySelectorAll('[data-place]').forEach(x=>x.classList.toggle('selected',x===b));
  });
  $('fetchWeather').onclick = async () => {
    if (!point) { $('weatherStatus').textContent='좌표를 먼저 선택해 주세요.';return; }
    clearWeather('기상모델 예보를 조회하고 있습니다…');
    const requestRevision=revision, requested={lat:point.lat,lon:point.lon}; controller=new AbortController();const requestController=controller;
    const timeout=setTimeout(()=>requestController.abort(),18000);
    $('fetchWeather').disabled=true;$('weatherBadge').textContent='조회 중';
    try {
      const response=await fetch(forecastURL(requested.lat,requested.lon),{signal:requestController.signal});
      if(!response.ok)throw new Error(`기상 제공자 응답 오류 (${response.status})`);
      const result=parseForecast(await response.json(),requested);
      if(requestRevision!==revision)return;
      forecast=result;
      $('weatherTemp').textContent=number(result.temperature);$('weatherGust').textContent=number(result.gust);
      $('weatherRain3').textContent=number(result.rain3);$('weatherRain12').textContent=number(result.rain12);$('modelElevation').textContent=number(result.grid.elevation,0);
      $('weatherTime').textContent=`${hour(result.rows[0].time-3600000)}–${hour(result.rows[0].time)} 구간`;
      $('weatherBadge').textContent='모델 예보';
      $('weatherStatus').textContent=`조회 ${new Date(result.retrievedAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})} · 모델 격자 ${number(result.grid.lat,4)}, ${number(result.grid.lon,4)}. 10m 높이의 구간 최대돌풍이며 현장 작업 높이의 측정값이 아닙니다. 점검 입력은 유지됩니다.`;
      const maxRain=Math.max(1,...result.rows.map(r=>r.precipitation??0));
      $('weatherChart').innerHTML='<div class="weather-chart-table"><table><caption>각 시각까지의 1시간 모델 예보</caption><thead><tr><th>종료시각</th>'+result.rows.map(r=>`<th>${hour(r.time)}</th>`).join('')+'</tr></thead><tbody><tr><th>강수 mm</th>'+result.rows.map(r=>`<td><div class="rain-bar" style="height:${r.precipitation===null?0:Math.max(3,r.precipitation/maxRain*56)}px"></div>${number(r.precipitation)}</td>`).join('')+'</tr><tr><th>돌풍 m/s</th>'+result.rows.map(r=>`<td>${number(r.gust)}</td>`).join('')+'</tr><tr><th>기온 °C</th>'+result.rows.map(r=>`<td>${number(r.temperature)}</td>`).join('')+'</tr></tbody></table></div>';
    } catch(error) {
      if(requestRevision!==revision)return;
      $('weatherBadge').textContent='조회 실패';$('weatherStatus').textContent=error.name==='AbortError'?'조회 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요.':error.message+' · 모델 예보를 가져오지 못했습니다.';
    } finally { clearTimeout(timeout);if(requestRevision===revision)$('fetchWeather').disabled=false; }
  };
  return {sync, getForecast:()=>forecast};
}
