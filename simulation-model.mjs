import {GROUND_REFERENCES} from './gadeok-data.mjs?v=0.5';
// Educational small-strain 1D consolidation; not a calibrated project model.
export const SIM_DEFAULTS = Object.freeze({clay:26.95,cv:10,mv:0.0003,fill:6,gamma:18,area:10000,lifts:6,interval:45,prep:60,delay:0,horizon:1800,drainage:'double'});
export const SIM_SOURCES = [
 ...GROUND_REFERENCES,
 {title:'가덕도신공항건설공단 · 공항시설',url:'https://www.g-airport.or.kr/kor/content.do?key=2509260002',scope:'공개 시설계획: 활주로 3,500m × 45m, 1본. 모형의 지반·성토 입력값 출처가 아님.'},
 {title:'공단 · 해상 PBD 시공성 조사 착수 (2026-07-29)',url:'https://www.g-airport.or.kr/kor/bbsctt/view.do?bbscttSn=2607290001&key=2409020035',scope:'조사 추진 사실 참고. 현장 Cv·mv·시공계측 자료는 본 시제품에 미입력.'},
 {title:'Carneiro et al. (2023), Soils and Rocks',url:'https://www.scielo.br/j/soiroc/a/XgT3T7LnbByFQMgyFZfTmTJ/?lang=en',scope:'1차원 압밀의 시간계수·평균 압밀도·시간별 하중 개념 참고. 논문의 실증 결과를 본 시제품 성능으로 사용하지 않음.'}
];
const ranges={clay:[2,60],cv:[0.1,100],mv:[0.00001,0.001],fill:[0.5,15],gamma:[14,24],area:[100,1000000],lifts:[2,12],interval:[5,180],prep:[10,180],delay:[0,365],horizon:[365,3650]};
export function validateSimulation(raw){
 const out={};
 for(const [key,[min,max]] of Object.entries(ranges)){
  const v=raw?.[key];if(v===null||v===undefined||v===''||typeof v==='boolean')throw new Error(`${key}: 입력값 필요`);
  const n=Number(v);if(!Number.isFinite(n)||n<min||n>max)throw new Error(`${key}: ${min}~${max} 범위 필요`);
  if(['lifts','interval','prep','delay','horizon'].includes(key)&&!Number.isInteger(n))throw new Error(`${key}: 정수 필요`);out[key]=n;
 }
 if(!['single','double'].includes(raw.drainage))throw new Error('배수 경계조건 확인 필요');out.drainage=raw.drainage;
 const last=out.prep+(out.lifts-1)*out.interval+out.delay;
 if(last>=out.horizon)throw new Error(`관찰기간은 마지막 성토일(${last}일) 이후로 설정`);
 return out;
}
export function degreeOfConsolidation(tv){
 if(!Number.isFinite(tv)||tv<0)throw new Error('시간계수 범위 오류');if(tv===0)return 0;
 if(tv<0.001)return Math.sqrt(4*tv/Math.PI);
 let remainder=0;for(let n=0;n<100;n++){const m=2*n+1;remainder+=8/(Math.PI*Math.PI*m*m)*Math.exp(-m*m*Math.PI*Math.PI*tv/4);}
 return Math.min(1,Math.max(0,1-remainder));
}
export function liftSchedule(p){
 return Array.from({length:p.lifts},(_,i)=>({index:i+1,day:p.prep+i*p.interval+(i>=Math.ceil(p.lifts/2)?p.delay:0),height:p.fill/p.lifts,stress:p.gamma*p.fill/p.lifts,ultimate:p.mv*p.gamma*p.fill/p.lifts*p.clay}));
}
export function simulateDay(raw,day){
 const p=validateSimulation(raw);
 if(!Number.isFinite(day)||day<0||day>p.horizon)throw new Error('경과일 범위 오류');
 const path=p.drainage==='double'?p.clay/2:p.clay;
 const steps=liftSchedule(p).map(s=>{const applied=day>=s.day,elapsed=applied?day-s.day:0;const tv=p.cv*(elapsed/365.25)/(path*path),u=applied?degreeOfConsolidation(tv):0;return {...s,applied,elapsed,tv,u,settlement:s.ultimate*u};});
 const applied=steps.filter(s=>s.applied),fill=applied.reduce((a,s)=>a+s.height,0),ultimate=applied.reduce((a,s)=>a+s.ultimate,0),settlement=steps.reduce((a,s)=>a+s.settlement,0);
 const last=steps.at(-1).day;
 const phase=day<p.prep/2?0:day<p.prep?1:day<=last?2:3;
 return {day,phase,steps,fill,stress:p.gamma*fill,volume:p.area*fill,settlement,remaining:Math.max(0,ultimate-settlement),ultimate,finalUltimate:p.mv*p.gamma*p.fill*p.clay,degree:ultimate>0?settlement/ultimate:null,drainagePath:path,t90SingleLoadDays:0.848*path*path/p.cv*365.25,lastFillDay:last,scope:'공개 두께 범위 참조 + 가정 물성의 1차원 수직 압밀 · 현장 예측 아님'};
}
export function simulationSeries(raw,count=121){
 const p=validateSimulation(raw);if(!Number.isInteger(count)||count<2||count>1000)throw new Error('표본 수 범위 오류');
 // Include each loading instant so chart corners preserve the step schedule.
 const days=[...new Set([...Array.from({length:count},(_,i)=>i/(count-1)*p.horizon),...liftSchedule(p).map(s=>s.day)])].sort((a,b)=>a-b);
 return days.map(t=>simulateDay(p,t));
}
