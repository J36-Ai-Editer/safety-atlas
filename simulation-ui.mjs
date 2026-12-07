import {SIM_DEFAULTS,SIM_SOURCES,validateSimulation,simulateDay,simulationSeries} from './simulation-model.mjs?v=0.6';
const $=id=>document.getElementById(id), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const keys=Object.keys(SIM_DEFAULTS), id=k=>'sim'+k[0].toUpperCase()+k.slice(1);
const fmt=(n,d=1)=>Number(n).toLocaleString('ko-KR',{minimumFractionDigits:d,maximumFractionDigits:d});
const phases=['준비','배수 경계조건 설정','단계 성토','압밀 관찰'];
export function startSimulation(){
 let p={...SIM_DEFAULTS},day=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,baseline=null,series=simulationSeries(p),baselineSeries=null,last=0,drawTime=0,valid=true;
 function read(){return validateSimulation(Object.fromEntries(keys.map(k=>[k,$(id(k)).value])));}
 function button(){ $('simPlay').textContent=playing?'일시정지':day>=p.horizon?'다시 재생':'재생';$('simPlay').setAttribute('aria-pressed',String(playing)); }
 function chart(){
  const all=[...series,...(baselineSeries??[])],maxY=Math.max(0.001,...all.map(r=>r.settlement))*1.15;
  const xx=t=>64+t/p.horizon*820,yy=s=>205-s/maxY*150;
  const path=rows=>rows.filter(r=>r.day<=p.horizon).map((r,i)=>`${i?'L':'M'}${xx(r.day).toFixed(2)} ${yy(r.settlement).toFixed(2)}`).join(' ');
  $('simChart').innerHTML=`<svg viewBox="0 0 940 265" role="img" aria-label="시간에 따른 이론 압밀침하 계산 곡선"><rect width="940" height="265" fill="#f8faff"/>${[0,1,2,3,4].map(i=>`<path d="M64 ${55+i*37.5}H884" stroke="#dfe7f2"/><text x="54" y="${59+i*37.5}" text-anchor="end" font-size="11" fill="#60738b">${fmt(maxY*(1-i/4)*1000,0)}</text><text x="${xx(p.horizon*i/4)}" y="228" text-anchor="middle" font-size="11" fill="#60738b">${fmt(p.horizon*i/4,0)}</text>`).join('')}<text x="14" y="23" font-size="12" fill="#466382">침하 mm · 이론값</text><text x="815" y="251" font-size="12" fill="#466382">경과일</text>${baselineSeries?`<path d="${path(baselineSeries)}" fill="none" stroke="#9e6d47" stroke-width="2.5" stroke-dasharray="6 5"/>`:''}<path d="${path(series)}" fill="none" stroke="#1672df" stroke-width="3"/><line id="simCursor" x1="64" x2="64" y1="45" y2="205" stroke="#139a9d" stroke-dasharray="4 3"/><circle id="simPoint" cx="64" cy="205" r="5" fill="#139a9d"/><text x="620" y="24" fill="#1672df" font-size="12">━━ 현재 조건</text>${baselineSeries?'<text x="760" y="24" fill="#9e6d47" font-size="12">┅ 비교 기준</text>':''}</svg>`;
  return {xx,yy};
 }
 let axes=chart();
 function scene(r){
  const scale=6,move=Math.min(80,r.settlement*scale*8),surface=190+move,fillHeight=r.fill*scale;
  const active=r.phase===2,graderX=active?120+(day%45)/45*460:650;
  const drains=r.phase>=1;
  $('simScene').innerHTML=`<svg viewBox="0 0 860 350" role="img" aria-label="${phases[r.phase]} · 성토 ${fmt(r.fill)}미터 · 이론 침하 ${fmt(r.settlement*1000)}밀리미터"><defs><pattern id="simClayPattern" patternUnits="userSpaceOnUse" width="18" height="12"><path d="M0 10h10" stroke="#b7a491" stroke-width="1"/></pattern></defs><rect width="860" height="350" fill="#f2f7ff"/><path d="M0 100 75 63 130 120 200 128V190H0Z" fill="#c5d4df"/><rect y="190" width="860" height="120" fill="#ddccb5"/><rect y="190" width="860" height="120" fill="url(#simClayPattern)"/><rect y="310" width="860" height="40" fill="#8193aa"/><path d="M0 190H860" stroke="#82b9d7" stroke-dasharray="9 5" stroke-width="2"/><rect x="70" y="${surface}" width="690" height="${Math.max(1,310-surface)}" fill="#dbc7ac" opacity=".75"/>${drains?Array.from({length:13},(_,i)=>`<path d="M${110+i*50} ${surface+4}V296" stroke="#409ba7" stroke-width="2" stroke-dasharray="5 5"/>`).join(''):''}${r.steps.filter(s=>s.applied).map((s,i)=>`<rect x="80" y="${surface-(i+1)*p.fill/p.lifts*scale}" width="650" height="${p.fill/p.lifts*scale}" fill="${i%2?'#d2b488':'#e2c69c'}" stroke="#b7986d" stroke-width=".7"/>`).join('')}<path d="M80 ${surface-fillHeight}H730" stroke="#b1844a" stroke-width="3"/>${r.phase>=1?`<rect x="80" y="${surface}" width="650" height="5" fill="#a7b7c6"/>`:''}<path d="M0 190H66 M760 190H860" stroke="#77aeca" stroke-width="14" opacity=".4"/><g transform="translate(${graderX} ${surface-fillHeight-24})"><rect x="0" y="8" width="45" height="16" rx="3" fill="#db982d"/><rect x="20" y="-5" width="20" height="18" rx="3" fill="#e5b14a"/><rect x="24" y="-2" width="12" height="10" fill="#c6e1ed"/><circle cx="10" cy="24" r="6" fill="#344e68"/><circle cx="36" cy="24" r="6" fill="#344e68"/></g><path d="M770 ${surface-fillHeight}h18V${surface}h-18" stroke="#4a6783" fill="none"/><text x="795" y="${surface-fillHeight/2+4}" font-size="12" fill="#365571">${fmt(r.fill)}m</text><text x="22" y="25" font-size="13" fill="#214b77">시공 개념 단면 · 비례 없음</text><text x="22" y="46" font-size="11" fill="#677d94">변위 표시: 8배 확대 · 도식 이동 최대 80px</text><text x="22" y="210" font-size="12" fill="#316f91">기준 수면(도식)</text><text x="22" y="278" font-size="13" fill="#6e5746">점성토 두께 조건 H=${fmt(p.clay,0)}m</text><text x="22" y="332" font-size="12" fill="white">기반층(가정)</text><text x="495" y="331" font-size="11" fill="white">점선: 배수 개념 · PBD 효과 계산 아님</text></svg>`;
 }
 function render(){
  if(!valid)return;const r=simulateDay(p,day);
  $('simDay').value=String(Math.floor(day));$('simDayLabel').textContent=`D+${fmt(day,0)} / ${p.horizon}일`;
  $('simPhase').textContent=phases[r.phase];
  [...$('simPhases').children].forEach((li,i)=>{li.classList.toggle('current',i===r.phase);li.classList.toggle('done',i<r.phase);});
  scene(r);
  $('simKpis').innerHTML=[['현재 성토 높이',fmt(r.fill)+' m','최종 가정 '+fmt(p.fill)+' m'],['누적 성토체적',fmt(r.volume,0)+' m³','가상 면적 × 성토 높이'],['적용 하중',fmt(r.stress)+' kPa','γ × 현재 성토 높이'],['1차 압밀침하',fmt(r.settlement*1000)+' mm','단계별 이론값 합계'],['현재 성토분 잔류침하',fmt(r.remaining*1000)+' mm','미적용 성토분 제외'],['하중 가중 압밀도',r.degree===null?'—':fmt(r.degree*100)+' %','안전·공정 완료율 아님']].map(([t,v,n])=>`<div><span>${t}</span><strong>${v}</strong><small>${n}</small></div>`).join('');
  $('simCursor').setAttribute('x1',axes.xx(day));$('simCursor').setAttribute('x2',axes.xx(day));$('simPoint').setAttribute('cx',axes.xx(day));$('simPoint').setAttribute('cy',axes.yy(r.settlement));
  $('simLedger').innerHTML=r.steps.map(s=>`<tr><td>${s.index}</td><td>D+${s.day}</td><td>${fmt(s.height)} m</td><td>${fmt(s.stress)} kPa</td><td>${s.applied?fmt(s.elapsed,0):'미적용'}</td><td>${s.applied?fmt(s.u*100)+' %':'—'}</td><td>${fmt(s.settlement*1000)} mm</td></tr>`).join('');
  const head=`배수거리 ${fmt(r.drainagePath)}m / 최종 성토분 이론 1차 침하 ${fmt(r.finalUltimate*1000)}mm / 단일 순간하중 t90 ${fmt(r.t90SingleLoadDays,0)}일`;
  $('simComparison').textContent=baseline?head+` / 동일 경과일 비교: 기준 ${fmt(simulateDay(baseline,Math.min(day,baseline.horizon)).settlement*1000)}mm, 현재 ${fmt(r.settlement*1000)}mm` : head+' / 비교 기준: 미설정';
  button();
  document.dispatchEvent(new CustomEvent('simulation-frame',{detail:{p:{...p},day}}));
 }
 function configure(){
  try{p=read();valid=true;$('simError').textContent='';$('simScene').hidden=false;day=Math.min(day,p.horizon);$('simDay').max=String(p.horizon);series=simulationSeries(p);axes=chart();render();}
  catch(error){document.dispatchEvent(new CustomEvent('simulation-invalid'));valid=false;playing=false;button();$('simError').textContent=error.message;$('simScene').hidden=true;$('simKpis').innerHTML='';$('simChart').innerHTML='<p class="help">입력 오류 · 계산 보류</p>';$('simLedger').innerHTML='';$('simComparison').textContent='입력 수정 필요';$('simPhase').textContent='입력 오류';}
 }
 $('simControls').addEventListener('input',configure);$('simControls').addEventListener('change',configure);$('simControls').onsubmit=e=>{e.preventDefault();configure();};
 $('simPlay').onclick=()=>{if(!valid)return;if(day>=p.horizon)day=0;playing=!playing;last=0;render();};
 $('simReset').onclick=()=>{day=0;playing=false;last=0;render();};
 $('simDay').oninput=()=>{playing=false;day=Number($('simDay').value);render();};
 $('simBaseline').onclick=()=>{if(!valid)return;baseline={...p};baselineSeries=simulationSeries(baseline);axes=chart();render();};
 $('simClearBaseline').onclick=()=>{if(!valid)return;baseline=null;baselineSeries=null;axes=chart();render();};
 const download=(name,data,type)=>{const u=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
 $('simExport').onclick=()=>{if(valid)download('safety-net-construction-scenario.json',JSON.stringify({version:'0.5.0',generatedAt:new Date().toISOString(),input:p,current:simulateDay(p,day),comparison:baseline,series,sources:SIM_SOURCES,scope:'공개 두께 범위 참조 + 가정 물성 / 실제 현장 예측·안전 판정 아님'},null,2),'application/json');};
 $('simCsv').onclick=()=>{if(!valid)return;const cols=['day','phase','fill','stress','volume','settlement','remaining','degree'];download('safety-net-consolidation-series.csv','\uFEFF'+['day,phase,fill_m,stress_kPa,volume_m3,settlement_m,remaining_m,degree_0to1',...series.map(r=>cols.map(k=>r[k]===null?'':r[k]).join(','))].join('\n'),'text/csv;charset=utf-8');};
 $('simSources').innerHTML=SIM_SOURCES.map(s=>`<article><a href="${s.url}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a><p>${esc(s.scope)}</p></article>`).join('');
 document.addEventListener('visibilitychange',()=>{if(document.hidden){playing=false;button();}});
 function tick(now){if(playing&&valid){if(last){day=Math.min(p.horizon,day+Math.min(.2,(now-last)/1000)*Number($('simSpeed').value));if(now-drawTime>=100){render();drawTime=now;}if(day>=p.horizon){playing=false;render();}}last=now;}else last=0;requestAnimationFrame(tick);}
 render();requestAnimationFrame(tick);
 return {getSnapshot:()=>valid?{input:{...p},current:simulateDay(p,day),sources:SIM_SOURCES}:null};
}
