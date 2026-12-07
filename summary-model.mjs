import {SIM_DEFAULTS,simulateDay} from './simulation-model.mjs?v=0.6';
import {PBD_EXAMPLE,pbdDay,dcmGeometry} from './improvement-model.mjs?v=0.6';
export function scenarioSummary(input=SIM_DEFAULTS){
 const at=input.horizon,vertical=simulateDay(input,at),pbd=pbdDay(input,PBD_EXAMPLE,at);
 return {day:at,input:{...input},vertical,pbd,dcm:dcmGeometry(1,2),scope:'공개 두께 범위 참조 · 가정 물성·시공 조건 · 실제 현장 안전성 판정 아님'};
}
