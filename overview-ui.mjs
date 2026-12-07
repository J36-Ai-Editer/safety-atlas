import {scenarioSummary} from './summary-model.mjs?v=0.6';
import {SIM_DEFAULTS} from './simulation-model.mjs?v=0.6';
const $=id=>document.getElementById(id),n=(x,d=0)=>x.toLocaleString('ko-KR',{maximumFractionDigits:d});
export function startOverview(){
 // Keep one map instance and one set of IDs; move the existing map to the brief.
 $('executiveMap').append(document.querySelector('#mapWorkspace .map-panel'));
 let lastInput='';
 function update(input){
  const key=JSON.stringify(input);if(key===lastInput)return;lastInput=key;
  const r=scenarioSummary(input),a=r.vertical;
  $('executiveNumbers').innerHTML=[['가정 잔류침하',n(a.remaining*1000)+' mm','현재 조건 · 종료일 D+'+r.day],['가정 압밀도',n(a.degree*100,1)+' %','수직 배수 기준 · 안전등급 아님'],['공개 점성토 범위','16.9–37.0 m','해상 대표단면 · 공개자료 p.15']].map(([t,v,c])=>`<article><span>${t}</span><strong>${v}</strong><small>${c}</small></article>`).join('');
  $('resultConditions').textContent=`현재 입력 · H ${input.clay}m / Cv ${input.cv}m²/년 / mv ${input.mv}/kPa / 등가 성토 ${input.fill}m / γ ${input.gamma}kN/m³ / ${input.lifts}단계 / ${input.drainage==='double'?'양면':'일면'} 배수 / D+${r.day}`;
  $('resultNumbers').innerHTML=`<tr><th>수직 배수 기준</th><td>${n(a.settlement*1000,1)} mm</td><td>${n(a.remaining*1000,1)} mm</td><td>${n(a.degree*100,1)} %</td></tr><tr><th>PBD 가정 조건</th><td>${n(r.pbd.settlement*1000,1)} mm</td><td>${r.pbd.remaining*1000<.1?'0.1 mm 미만':n(r.pbd.remaining*1000,1)+' mm'}</td><td>${n(r.pbd.degree*100,1)} %</td></tr>`;
  $('resultInterpretation').textContent=`두 조건의 최종 1차 침하량은 ${n(a.finalUltimate*1000,1)}mm로 동일합니다. PBD 곡선 차이는 배수 촉진을 가정한 시간 차이입니다. 잔류침하가 작아져도 현장 안전·허용 기준 충족을 뜻하지 않습니다.`;
 }
 document.addEventListener('simulation-frame',e=>update(e.detail.p));
 document.addEventListener('simulation-invalid',()=>{lastInput='';$('executiveNumbers').textContent='시공 입력 오류 · 가정 계산 보류';$('resultNumbers').innerHTML='';$('resultConditions').textContent='입력 수정 필요';$('resultInterpretation').textContent='';});
 update(SIM_DEFAULTS);
}
