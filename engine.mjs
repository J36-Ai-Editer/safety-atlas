export const VERSION = '0.3.0';
export const SOURCES = [
  {id:'law37',name:'산업안전보건기준에 관한 규칙 제37조',url:'https://law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1011851029',kind:'법령 참고',checked:'2026-12-07',scope:'타워크레인에 한정. 순간풍속 10m/s 초과는 설치·수리·점검·해체, 15m/s 초과는 운전작업 중지. 일반 크레인·고소작업에 같은 수치를 적용하지 않음. 기준 이하도 안전 승인이 아님.'},
  {id:'kma',name:'기상청 기상특보 기준',url:'https://www.weather.go.kr/wgis-nuri/html/map.html',kind:'특보 기준 참고',checked:'2026-12-07',scope:'호우 주의보는 3시간 60mm 또는 12시간 110mm 이상 예상, 경보는 3시간 90mm 또는 12시간 180mm 이상 예상. 이 화면은 사용자가 입력한 누적량 비교이며 공식 특보 발령·현장 작업 기준이 아님.'},
  {id:'scenario',name:'안전.net 교육 시나리오 v0.1',url:null,kind:'가정·체크리스트',checked:'2026-12-07',scope:'지형별 질문과 단순 대피 계산은 교육용 가정이다. 침수·붕괴·지반침하 확률이나 안전등급을 산정하지 않음. 전문가 검토 전.'}
];
const ranges={gust:[0,100],rain3:[0,1500],rain12:[0,3000],slope:[0,90],elevation:[-500,9000],people:[1,100000],distance:[0,100000],speed:[0.05,5],capacity:[0.01,1000],delay:[0,1440],lat:[-90,90],lon:[-180,180]};
export const TERRAINS=['coastal','slope','urban','river'];
export function validate(raw){
  if(!raw || typeof raw!=='object' || Array.isArray(raw)) throw new Error('입력은 객체여야 합니다.');
  const out={name:String(raw.name||'이름 없는 구역').slice(0,120),terrain:raw.terrain,work:raw.work,mode:raw.mode==='user'?'user':'demo'};
  out.dataSource=String(raw.dataSource|| (out.mode==='demo'?'교육용 가상 조건':'출처 미기재')).slice(0,240);
  out.observedAt=raw.observedAt?String(raw.observedAt):null;
  if(out.observedAt && (!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(out.observedAt)||!Number.isFinite(Date.parse(out.observedAt))))throw new Error('자료 기준시각은 시간대를 포함한 ISO 날짜여야 합니다.');
  if(!TERRAINS.includes(out.terrain))throw new Error('지원하지 않는 지형입니다.');
  if(!['towerInstall','towerOperate','general'].includes(out.work))throw new Error('작업 종류를 확인하세요.');
  for(const [k,[min,max]] of Object.entries(ranges)){
    if(raw[k]===''||raw[k]===null||raw[k]===undefined){out[k]=null;continue;}
    if(typeof raw[k]!=='number' && typeof raw[k]!=='string')throw new Error(`${k}: 숫자를 입력하세요.`);
    const n=Number(raw[k]);if(!Number.isFinite(n)||n<min||n>max)throw new Error(`${k}: ${min}~${max} 범위의 숫자여야 합니다.`);
    if(k==='people'&&!Number.isInteger(n))throw new Error('인원은 정수여야 합니다.');out[k]=n;
  }
  return out;
}
const item=(id,title,status,summary,reasons,actions,sources)=>({id,title,status,summary,reasons,actions,sources});
export function assess(raw){
  const x=validate(raw);const cards=[];
  if(x.work==='general')cards.push(item('wind','강풍과 작업','review','작업별 기준 확인',['일반 작업에 타워크레인 풍속 기준을 전용하지 않습니다.'],['장비 제조사 기준, 작업계획과 현장 풍속계 측정값을 확인하세요.'],['law37']));
  else if(x.gust===null)cards.push(item('wind','강풍과 작업','missing','순간풍속 자료 필요',['평균풍속으로 대신할 수 없습니다.'],['작업 높이의 순간풍속과 측정시각을 확인하세요.'],['law37']));
  else {
    const limit=x.work==='towerInstall'?10:15;const exceed=x.gust>limit;
    cards.push(item('wind','강풍과 작업',exceed?'action':'review',exceed?'작업중지 기준 초과':'수치 외 위험요인 확인',[`입력 순간풍속 ${x.gust}m/s · 해당 작업의 법령 참고값 ${limit}m/s 초과 여부 비교.`,exceed?'입력값 기준으로 중지 요건에 해당합니다.':'경계값과 기준 이하는 작업 허용 또는 안전 확인을 뜻하지 않습니다.'],['현장 책임자가 악천후·장비 조건·다른 적용 기준을 함께 확인해야 합니다.'],['law37']));
  }
  const heavy=(x.rain3!==null&&x.rain3>=90)||(x.rain12!==null&&x.rain12>=180);
  const watch=(x.rain3!==null&&x.rain3>=60)||(x.rain12!==null&&x.rain12>=110);
  cards.push(item('rain','호우와 기상',heavy||watch?'action':(x.rain3===null||x.rain12===null?'missing':'review'),heavy?'호우 경보 참고량 도달':watch?'호우 주의보 참고량 도달':x.rain3===null||x.rain12===null?'누적강우 자료 보완':'공식 예보 별도 확인',[
    `3시간 ${x.rain3??'미입력'}mm / 12시간 ${x.rain12??'미입력'}mm.`, '특보 기준은 예상 누적량을 사용합니다. 입력량이 관측인지 예보인지 사용자가 확인해야 합니다. 공식 특보 발령 여부는 조회하지 않았습니다.'
  ],['기상청 공식 특보·현장 배수 상태·작업계획을 확인하세요.'],['kma']));
  const flood=x.terrain==='coastal'||x.terrain==='river';
  cards.push(item('water','침수와 해안','missing',flood?'수위·배수 자료 우선 확보':'침수자료 확인 필요',[
    flood?'해안 또는 하천 인접 조건을 사용자가 선택했습니다. 실제 위치의 위험을 확인한 결과가 아닙니다.':'도시·사면에서도 유역과 배수 조건에 따라 침수가 발생할 수 있습니다.',
    `입력 표고 ${x.elevation??'미입력'}m. 표고만으로 침수 여부를 판정하지 않습니다.`
  ],['조위·하천수위, 폭풍해일, 방재시설, 배수용량과 과거 침수 이력을 확보하세요.'],['scenario']));
  cards.push(item('ground','지형과 지반','missing',x.terrain==='slope'?'사면·배수 현장조사 필요':x.terrain==='coastal'?'연약지반·침하 자료 필요':'지반·주변 구조물 확인',[
    `입력 경사 ${x.slope??'미입력'}°. 경사 수치로 붕괴 확률을 계산하지 않습니다.`,
    '토질·지하수·층서·시공 단계와 계측자료가 없어 안정성 해석을 수행하지 않습니다.'
  ],[x.terrain==='slope'?'전문가가 사면 형상과 토질, 배수·균열을 확인해야 합니다.':'전문가가 지반조사 및 구조물·시공계획을 확인해야 합니다.'],['scenario']));
  const need=['people','distance','speed','capacity','delay'];let evacuation=null;
  if(need.every(k=>x[k]!==null)){
    const travel=x.distance/x.speed/60,queue=x.people/x.capacity/60;
    evacuation={travel,queue,total:x.delay+travel+queue,formula:'준비 지연 + 경로거리 / 보행속도 / 60 + 인원 / 출구처리량 / 60',assumption:'출구 1개에 모든 인원이 직렬로 이동하는 단순 보수적 예시. 합류·추월·군중행동·재난 도달시간 미반영. 보장된 대피시간·허용시간이 아님.'};
  }
  cards.push(item('escape','대피와 접근',evacuation?'review':'missing',evacuation?'가정별 소요시간 비교':'대피 입력자료 필요',[evacuation?`단순 예시 계산 ${evacuation.total.toFixed(1)}분. 실제 대피 가능 여부를 판정하지 않습니다.`:'인원, 경로거리, 속도, 출구처리량과 준비 지연이 필요합니다.'],['교통약자 지원, 실제 경로 단절, 출구 수와 현장 훈련 결과를 확인하세요.'],['scenario']));
  return {version:VERSION,input:x,cards,evacuation,attention:cards.filter(c=>c.status==='action').length,gaps:cards.filter(c=>c.status==='missing').length,scope:'교육·시나리오 사전점검 / 실제 안전검사·공학적 안전성 판정 아님',ai:'not-used'};
}
export function parseZones(text){
  const data=JSON.parse(text);
  const xs=data?.type==='FeatureCollection'?data.features?.map(f=>{
    if(f?.geometry?.type!=='Point'||!Array.isArray(f.geometry.coordinates)||f.geometry.coordinates.length<2)throw new Error('GeoJSON은 Point 구역만 지원합니다.');
    if(f.geometry.coordinates.slice(0,2).some(n=>typeof n!=='number'||!Number.isFinite(n)))throw new Error('GeoJSON 좌표는 유효한 숫자여야 합니다.');
    return {...f.properties,lon:f.geometry.coordinates[0],lat:f.geometry.coordinates[1]};
  }):data;
  if(!Array.isArray(xs)||xs.length<1||xs.length>100)throw new Error('구역은 1~100개 배열 또는 Point FeatureCollection으로 입력하세요.');return xs.map(validate);
}
