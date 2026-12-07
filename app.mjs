if(window.self!==window.top)document.documentElement.classList.add('embedded-view');
import {startOverview} from './overview-ui.mjs?v=0.6';
import {startGround} from './ground-ui.mjs?v=0.6';
import {startSimulation} from './simulation-ui.mjs?v=0.6';
import {startSpatial} from './spatial.mjs?v=0.6';
import {assess,SOURCES,parseZones} from './engine.mjs?v=0.6';
const $=id=>document.getElementById(id);
const fields=['name','terrain','mode','work','gust','rain3','rain12','slope','elevation','people','distance','speed','capacity','delay','lat','lon','dataSource','observedAt'];
const labels={coastal:'해안·매립지',slope:'산지·사면',urban:'도심·평지',river:'하천 인접'};
const statuses={action:'우선 확인',review:'추가 확인',missing:'자료 필요'};
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Data acquisition proposals: candidate counterparts, not confirmed custodians.
const DATA_NEEDS = [
 {id:'ground',title:'지형·지반',data:'지반조사·토질·지하수·침하 및 시공 단계별 계측자료',purpose:'전문가의 침하·사면 검토에 필요한 입력과 자료 공개 범위 확인',candidate:'사업시행자·설계/시공 주체·관련 전문기관'},
 {id:'water',title:'침수·해안',data:'조위·하천수위·표고 수직기준·배수시설·과거 침수 이력',purpose:'수위와 표고 기준을 맞추고 배수·침수 시나리오 검토 준비',candidate:'국립해양조사원·홍수통제소·지자체·시설관리 주체'},
 {id:'weather',title:'기상·강풍',data:'현장 순간풍속·누적강우·예보/관측 구분·기준시각',purpose:'측정 위치·높이와 기상 기준의 적용 가능성 확인',candidate:'기상청·현장 안전관리 주체'},
 {id:'escape',title:'대피·접근',data:'실제 대피경로·출구 수와 폭·인원·교통약자 조건·훈련 기록',purpose:'경로 단절과 접근성 확인, 단순 계산과 실제 훈련 차이 평가',candidate:'지자체·시설관리 주체·지역 소방기관'},
 {id:'governance',title:'운영·책임',data:'자료 책임부서·갱신 주기·이용조건·오류 신고 및 정정 절차',purpose:'자료 출처를 추적하고 오래되거나 잘못된 정보의 처리 체계 검토',candidate:'원천자료 보유기관·사업시행자·운영 주체'}
];
const PRIORITIES={coastal:['ground','water'],slope:['ground','weather'],urban:['water','escape'],river:['water','escape']};
const priorityText={coastal:'지반조사·침하 계측자료\n조위·표고 기준·배수시설 자료',slope:'토질·지하수·사면 계측자료\n강우·배수·균열 조사 기록',urban:'지하공간·배수·침수 이력\n보행·교통약자 대피경로 자료',river:'하천수위·범람·침수 이력\n경로 단절·대피시설 접근 자료'};
function renderPolicy(x){
 $('briefRegion').textContent=x.name;
 $('briefTerrain').textContent=labels[x.terrain]+' / '+(x.mode==='demo'?'교육용 가정':'사용자 제공값 · 미검증');
 $('priorityData').textContent=priorityText[x.terrain];
 const priorities=PRIORITIES[x.terrain];
 const ordered=[...DATA_NEEDS].sort((a,b)=>Number(priorities.includes(b.id))-Number(priorities.includes(a.id)));
 $('dataNeeds').innerHTML=ordered.map(d=>`<tr class="${priorities.includes(d.id)?'priority-row':''}"><td><strong>${escape(d.title)}</strong>${priorities.includes(d.id)?'<small>선택 지형 우선 확인</small>':''}</td><td>${escape(d.data)}</td><td>${escape(d.purpose)}</td><td>${escape(d.candidate)}</td><td><span class="data-state">${d.id==='weather'?'모델예보 별도 조회':'미연계'}</span></td></tr>`).join('');
}
let current,baseline=null,zones=[],spatial=null;const ground=startGround();startOverview();const construction=startSimulation();
const common={work:'towerInstall',mode:'demo',people:50,distance:250,speed:0.7,capacity:0.8,delay:2};
const presets={
 coastal:{...common,name:'가덕도 해안 가상 현장',terrain:'coastal',gust:12,rain3:65,rain12:100,slope:5,elevation:3},
 slope:{...common,name:'서부경남 사면 가상 현장',terrain:'slope',work:'general',gust:6,rain3:90,rain12:185,slope:32,elevation:85},
 urban:{...common,name:'진주 도심 가상 현장',terrain:'urban',work:'towerOperate',gust:8,rain3:20,rain12:40,slope:2,elevation:20},
 river:{...common,name:'울산 하천변 가상 현장',terrain:'river',work:'general',gust:7,rain3:65,rain12:115,slope:1,elevation:8}
};
function input(){return Object.fromEntries(fields.map(k=>[k,k==='observedAt'&&$(k).value?new Date($(k).value).toISOString():$(k).value]));}
function fill(x){for(const k of fields){const val=x[k]??'';$(k).value=k==='observedAt'&&val?new Date(new Date(val).getTime()-new Date(val).getTimezoneOffset()*60000).toISOString().slice(0,16):val;}render();}
function render(){
 try{current=assess(input());$('error').textContent='';}catch(e){current=null;$('error').textContent=e.message;$('regionTitle').textContent='입력 오류 — 결과 보류';$('briefRegion').textContent='입력값 확인 필요';$('briefTerrain').textContent='결과 보류';$('priorityData').textContent='지역·지형과 숫자 입력을 수정해 주세요.';$('dataNeeds').innerHTML='<tr><td colspan="5">입력 오류로 지형별 제안을 보류합니다.</td></tr>';$('attention').textContent='—';$('gaps').textContent='—';$('cards').innerHTML='<article class="risk-card"><h3>입력값을 수정하세요</h3><p>이전 조건의 점검 결과를 표시하지 않습니다.</p></article>';$('evacuation').textContent='입력 오류로 계산을 보류합니다.';$('aiText').textContent='';return;}
 $('aiText').textContent='';$('aiStatus').textContent='AI 미사용 · 현재 판정은 공개 규칙과 교육용 가정에 기반합니다.';
 const {input:x,cards,evacuation:e}=current;renderPolicy(x);spatial?.sync(x,zones);
 $('dataBadge').textContent=x.mode==='demo'?'점검 입력 · 가상 조건':'점검 입력 · 사용자값';$('regionTitle').textContent=x.name;
  const age=x.observedAt?(Date.now()-Date.parse(x.observedAt))/60000:null;
  $('provenance').textContent=`자료 출처: ${x.dataSource} / 기준시각: ${x.observedAt?new Date(x.observedAt).toLocaleString('ko-KR'):'미입력'} / ${x.mode==='demo'?'가상 자료':age===null?'최신성 미확인':age<0?'미래시각 입력, 예보·관측 구분 확인':age>120?'2시간 초과 자료, 최신성 재확인 (교육용 표시 기준)':'최근 입력시각, 원천 진위는 미검증'}`;
 $('updateTime').textContent='계산 '+new Date().toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'});
 $('attention').textContent=String(current.attention).padStart(2,'0');$('gaps').textContent=String(current.gaps).padStart(2,'0');
 $('cards').innerHTML=cards.map(c=>`<article class="risk-card"><div class="card-head"><h3>${escape(c.title)}</h3><span class="status ${c.status}">${statuses[c.status]}</span></div><h4>${escape(c.summary)}</h4><ul class="findings">${c.reasons.map(r=>`<li>${escape(r)}</li>`).join('')}</ul><div class="next"><ul>${c.actions.map(a=>`<li>${escape(a)}</li>`).join('')}</ul></div><a href="#evidence" class="source-chip">근거 ${c.sources.map(escape).join(', ')}</a></article>`).join('');
 const slope=x.terrain==='slope';const coastal=x.terrain==='coastal'||x.terrain==='river';
 $('landscape').innerHTML=`<svg viewBox="0 0 550 180" role="img" aria-label="${escape(labels[x.terrain])} 가상 개념도"><rect width="550" height="180" fill="#eef5f0"/><circle cx="440" cy="34" r="18" fill="#e6dba5"/><path d="M0 115 Q120 95 240 110 T550 109 V180 H0Z" fill="#d8e5d7"/><path d="${slope?'M0 140 L90 130 L220 55 L370 108 L550 125 V180 H0Z':coastal?'M0 118 L150 112 L250 126 L550 126 V180 H0Z':'M0 130 L550 130 V180 H0Z'}" fill="#91b2a0"/>${coastal?'<path d="M0 143 Q60 135 130 145 T280 144 V180 H0Z" fill="#78acb9"/>':''}<path d="M280 113 L325 113 L325 78 L306 65 L280 78Z" fill="#fff"/><path d="M330 128 L450 128" stroke="#fff" stroke-width="3" stroke-dasharray="8 5"/><text x="18" y="26" fill="#45675e" font-size="12">${escape(labels[x.terrain])} · 가상 단면</text><text x="350" y="153" fill="#274f42" font-size="11">대피경로 개념</text></svg>`;
 $('terrainQuestions').innerHTML=`<p><strong>${escape(labels[x.terrain])}에서 더 확인할 것</strong></p><p>${slope?'토질과 지하수, 강우 후 배수, 균열과 인접 작업의 영향을 확인합니다.':coastal?'조위 또는 하천수위와 현장 표고의 기준을 일치시키고, 배수시설과 지반조사 자료를 확인합니다.':'주변 지하공간과 배수 연결, 인접 건물과 보행자의 이동 경로를 확인합니다.'}</p>`;
 $('evacuation').innerHTML=e?`<div class="big">${e.total.toFixed(1)}<small>분 · 단순 계산 예시</small></div>${[['준비 지연',x.delay],['이동',e.travel],['출구 통과',e.queue]].map(([t,n])=>`<div class="bar-row"><span>${t}</span><div class="bar"><span style="width:${e.total===0?0:Math.max(0,n/e.total*100)}%"></span></div><span>${n.toFixed(1)}분</span></div>`).join('')}<p class="help">${escape(e.formula)}<br>${escape(e.assumption)}</p>`:'<p class="help">대피 입력값을 보완하면 가정별 소요시간을 비교할 수 있습니다.</p>';
 if(baseline){$('comparison').textContent=e?`저장 기준 ${baseline.total.toFixed(1)}분 → 현재 ${e.total.toFixed(1)}분 / 차이 ${(e.total-baseline.total).toFixed(1)}분. 단순 계산값의 비교입니다.`:'현재 대피 입력 부족으로 비교할 수 없습니다.';}
}
function validCurrent(){render();if(!current)throw new Error('입력값을 먼저 수정하세요.');return current;}
function drawZones(){spatial?.sync(current?.input??{},zones);
 $('zoneRows').innerHTML=zones.length?zones.map((x,i)=>{const a=assess(x);return `<tr><td>${escape(x.name)}</td><td>${labels[x.terrain]}</td><td>${escape(a.cards[0].summary)}</td><td>${escape(a.cards[1].summary)}</td><td>전문자료 필요</td><td><button class="quiet" data-zone="${i}">불러오기</button></td></tr>`;}).join(''):'<tr><td colspan="6">등록된 구역이 없습니다. 현재 조건을 추가해 보세요.</td></tr>';
 const points=zones.map((x,i)=>({...x,i})).filter(x=>x.lat!==null&&x.lat!==undefined&&x.lon!==null&&x.lon!==undefined);
 if(!points.length){$('zoneMap').innerHTML='<p class="help">좌표를 입력한 구역을 추가하면 위치 비교도를 표시합니다. 배경지도나 위험지도는 자동 조회하지 않습니다.</p>';return;}
 const lons=points.map(x=>x.lon),lats=points.map(x=>x.lat);let minX=Math.min(...lons),maxX=Math.max(...lons),minY=Math.min(...lats),maxY=Math.max(...lats);
 if(minX===maxX){minX-=0.01;maxX+=0.01;}if(minY===maxY){minY-=0.01;maxY+=0.01;}
 $('zoneMap').innerHTML=`<svg viewBox="0 0 800 240" role="img" aria-label="구역 좌표 비교도"><rect x="0" y="0" width="800" height="240" fill="#eef4f0"/>${[1,2,3,4].map(n=>`<path d="M${n*160} 25 V210 M35 ${n*44} H765" stroke="#dce7df" stroke-dasharray="4 5"/>`).join('')}<text x="25" y="22" font-size="11" fill="#577268">북 ↑ · 경위도 선형 비교 · 배경지도 없음</text>${points.map(x=>{const px=45+(x.lon-minX)/(maxX-minX)*690,py=195-(x.lat-minY)/(maxY-minY)*140;return `<circle cx="${px}" cy="${py}" r="9" fill="#267e71"/><text x="${Math.min(px+14,630)}" y="${py+4}" font-size="12" fill="#244d40">${escape(x.name.slice(0,16))}</text>`;}).join('')}<text x="25" y="230" font-size="10" fill="#5c7868">범위 ${minY.toFixed(3)}~${maxY.toFixed(3)}°N / ${minX.toFixed(3)}~${maxX.toFixed(3)}°E · 지형·위험도 미추정</text></svg>`;
}
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),500);}
function handler(fn){return async(...args)=>{try{await fn(...args);}catch(e){$('error').textContent=e.message;}};}
$('controls').addEventListener('submit',e=>{e.preventDefault();render();});
$('controls').addEventListener('input',render);$('controls').addEventListener('change',render);
document.querySelectorAll('[data-preset]').forEach(b=>b.addEventListener('click',()=>fill(presets[b.dataset.preset])));
$('saveBaseline').onclick=handler(()=>{const a=validCurrent();if(!a.evacuation)throw new Error('대피 가정 입력을 채워 주세요.');baseline={...a.evacuation};render();});
$('addZone').onclick=handler(()=>{const a=validCurrent();if(zones.length>=100)throw new Error('최대 100개 구역까지 추가할 수 있습니다.');zones.push({...a.input});drawZones();});
$('sample').onclick=()=>{zones=[presets.coastal,presets.slope,presets.urban].map(x=>({...x}));drawZones();};
$('clearZones').onclick=()=>{zones=[];drawZones();};
$('zoneRows').onclick=e=>{const b=e.target.closest('[data-zone]');if(b){fill(zones[Number(b.dataset.zone)]);$('overview').scrollIntoView();}};
$('import').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>500000)throw new Error('JSON 파일은 500KB 이하만 가능합니다.');zones=parseZones(await f.text());$('zoneError').textContent='';drawZones();}catch(err){$('zoneError').textContent=err.message;}finally{e.target.value='';}};
$('exportJson').onclick=handler(()=>{const a=validCurrent();download('safety-atlas-report.json',JSON.stringify({generatedAt:new Date().toISOString(),...a,weatherContext:spatial?.getForecast()??null,constructionScenario:construction.getSnapshot(),groundComparison:ground.snapshot(),sources:SOURCES,zones:zones.map(assess)},null,2),'application/json');});
function csvCell(s){let t=String(s??'');if(/^[=+\-@\t\r]/.test(t))t="'"+t;return '"'+t.replaceAll('"','""')+'"';}
$('exportCsv').onclick=handler(()=>{const a=validCurrent();const xs=zones.length?zones:[a.input];const rows=[['구역','지형','강풍','호우','자료 필요 영역','구분'],...xs.map(x=>{const y=assess(x);return [x.name,labels[x.terrain],y.cards[0].summary,y.cards[1].summary,y.gaps,x.mode==='demo'?'가상':'사용자 입력 미검증'];})];download('safety-atlas-zones.csv','\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8');});
$('print').onclick=()=>window.print();
$('exportBrief').onclick=handler(()=>{const a=validCurrent(),x=a.input;const memo=[
 '안전.net / 국회 검토 메모 (협의 전 초안)',
 '생성시각: '+new Date().toLocaleString('ko-KR'),
 '선택 지역: '+x.name+' / '+labels[x.terrain],
 '자료 구분: '+(x.mode==='demo'?'교육용 가정':'사용자 제공값·미검증'),
 '배경지도·모델예보 조회 가능 / 현장 계측 미확보 / 전문가 검증 미실시',
 '', '검토 제안: 자료 공개 범위·갱신 체계 확인 / 전문가 검토 / 주민 사용성 평가',
 '', '선택 지형 우선 자료:',priorityText[x.terrain],
 '', '자료 연계 검토 목록:',...DATA_NEEDS.map(d=>d.title+' — '+d.data+'\n활용 검토: '+d.purpose+'\n협의 후보: '+d.candidate+' (보유·권한·공개 여부 미확인)'),
 '', '현재 규칙 기반 결과:',...a.cards.map(c=>c.title+': '+c.summary),
 '', '실제 현장 안전검사·지반 안정성 판정이 아닙니다. 기본값은 가상 자료입니다.',
 '미연계는 정부에 자료나 연구가 없다는 의미가 아닙니다.',
 '기관 협력·예산·실증 일정은 미확정이며 전문가 검토와 주민 평가가 필요한 제안입니다.'
 ];download('safety-atlas-policy-brief.txt',memo.join('\n'),'text/plain;charset=utf-8');});
$('largeText').onclick=()=>{const on=document.body.classList.toggle('large-text');$('largeText').setAttribute('aria-pressed',String(on));$('largeText').textContent=on?'기본 글씨':'큰 글씨';};
$('sources').innerHTML='<p id="provenance" class="provenance"></p>'+SOURCES.map(s=>`<article><span class="source-chip">${s.id} / ${s.kind} / 확인 ${s.checked}</span><h3>${s.url?`<a href="${s.url}" target="_blank" rel="noopener noreferrer">${escape(s.name)}</a>`:escape(s.name)}</h3><p>${escape(s.scope)}</p></article>`).join('')+'<p class="help">실제 위치의 정보는 <a href="https://www.safemap.go.kr/" target="_blank" rel="noopener noreferrer">생활안전지도</a>와 <a href="https://www.safekorea.go.kr/" target="_blank" rel="noopener noreferrer">국민안전24</a>에서 별도 확인하세요.</p>';
$('ai').onclick=async()=>{const b=$('ai');try{const a=validCurrent();b.disabled=true;$('aiStatus').textContent='로컬 AI 연결 확인 중…';const snapshot=JSON.stringify(a.input);const res=await fetch('/api/explain',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(a.input)});const data=await res.json();if(!res.ok)throw new Error(data.error||'AI 서버 연결 실패');if(snapshot!==JSON.stringify(assess(input()).input))throw new Error('입력이 변경되어 이전 AI 설명을 표시하지 않았습니다. 다시 요청하세요.');$('aiText').textContent=data.text;$('aiStatus').textContent=`로컬 AI ${data.model} · 미검증 설명, 위 규칙 판정이 우선합니다.`;}catch(e){$('aiStatus').textContent='AI 미사용: '+e.message;}finally{b.disabled=false;}};
const coordinates=document.createElement('details');coordinates.innerHTML='<summary>좌표와 자료 이력 입력</summary><div class="row"><label>위도<input id="lat" type="number" min="-90" max="90" step="0.00001" placeholder="선택"></label><label>경도<input id="lon" type="number" min="-180" max="180" step="0.00001" placeholder="선택"></label></div><label>자료 출처<input id="dataSource" maxlength="240" placeholder="예: 현장 측정 기록 / 교육 가정"></label><label>자료 기준시각<input id="observedAt" type="datetime-local"></label><p class="help">좌표는 위치 비교에만 사용합니다. 실제 지형이나 위험도를 자동 추출하지 않습니다.</p>';
$('controls').insertBefore(coordinates,$('controls').querySelector('.help'));
presets.coastal.name='가덕도동 참고점';presets.coastal.lat=35.0523784;presets.coastal.lon=128.8325071;presets.urban.lat=35.18;presets.urban.lon=128.1;presets.slope.lat=35.08;presets.slope.lon=128.03;
if(location.hostname.endsWith('github.io')){$('ai').disabled=true;$('ai').title='GitHub Pages는 정적 데모입니다. 로컬 Node 서버에서 사용하세요.';}
spatial=startSpatial({onLocation:location=>{const x=input();const measured=x.mode==='user'?{gust:'',rain3:'',rain12:'',slope:'',elevation:'',dataSource:'',observedAt:''}:{dataSource:'지명·지도 참고점 / 점검 수치는 가상 가정',observedAt:''};fill({...x,...location,...measured});}});fill(presets.coastal);drawZones();spatial.openMap();
