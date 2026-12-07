import {validateSimulation,liftSchedule,degreeOfConsolidation} from './simulation-model.mjs?v=0.6';
export const PBD_EXAMPLE=Object.freeze({spacing:1.5,ch:10,width:.1,thickness:.004,smear:2,well:0,pattern:'triangle'});
export function validatePbd(raw){
 const out={};
 for(const [k,min,max] of [['spacing',.5,5],['ch',.1,100],['width',.05,.3],['thickness',.001,.02],['smear',0,20],['well',0,20]]){
  const x=raw?.[k];if(x===''||x===null||x===undefined||typeof x==='boolean'||!Number.isFinite(Number(x))||Number(x)<min||Number(x)>max)throw Error(`${k}: ${min}~${max} 필요`);out[k]=Number(x);
 }
 if(!['triangle','square'].includes(raw.pattern))throw Error('배치 확인 필요');out.pattern=raw.pattern;
 out.de=(out.pattern==='triangle'?1.05:1.13)*out.spacing;out.dw=2*(out.width+out.thickness)/Math.PI;
 if(out.de/out.dw<10)throw Error('간격 근사식: De/dw ≥ 10 필요');
 out.factor=Math.log(out.de/out.dw)-.75+out.smear+out.well;
 return out;
}
export function radialDegree(raw,days){
 const a=validatePbd(raw);if(!Number.isFinite(days)||days<0)throw Error('경과일 확인 필요');
 return -Math.expm1(-8*a.ch*(days/365.25)/(a.de*a.de*a.factor));
}
export function pbdDay(raw,drain,day){
 const p=validateSimulation(raw),a=validatePbd(drain);if(!Number.isFinite(day)||day<0||day>p.horizon)throw Error('경과일 확인 필요');
 const hdr=p.drainage==='double'?p.clay/2:p.clay;
 const steps=liftSchedule(p).filter(s=>day>=s.day).map(s=>{
  const t=day-s.day,uv=degreeOfConsolidation(p.cv*(t/365.25)/(hdr*hdr)),ur=radialDegree(a,t),u=1-(1-uv)*(1-ur);
  return {...s,uv,ur,u,settlement:s.ultimate*u};
 });
 const ultimate=steps.reduce((n,s)=>n+s.ultimate,0),settlement=steps.reduce((n,s)=>n+s.settlement,0);
 return {day,settlement,remaining:Math.max(0,ultimate-settlement),degree:ultimate?settlement/ultimate:null,finalUltimate:p.mv*p.gamma*p.fill*p.clay,steps,scope:'PBD 가정 민감도 · 현장 보정 전'};
}
export function dcmGeometry(diameter,spacing){
 if(!Number.isFinite(diameter)||!Number.isFinite(spacing)||diameter<=0||spacing<=0||diameter>spacing)throw Error('독립 원형 개량체: 0 < 직경 ≤ 간격 필요');
 return {replacementRatio:Math.PI*diameter*diameter/(4*spacing*spacing),settlement:null,strength:null,scope:'정방형 독립 원형 개량체 기하학 · 중첩·벽체 배치 제외'};
}
