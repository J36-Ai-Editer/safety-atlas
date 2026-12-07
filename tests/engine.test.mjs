import test from 'node:test';
import assert from 'node:assert/strict';
import {assess,parseZones} from '../engine.mjs';
const base={name:'test',mode:'demo',terrain:'coastal',work:'towerInstall',gust:10,rain3:0,rain12:0,slope:5,elevation:3,people:50,distance:250,speed:0.7,capacity:0.8,delay:2};
test('법령 초과 경계 및 작업 종류를 구분한다',()=>{
 assert.equal(assess(base).cards[0].status,'review');
 assert.equal(assess({...base,gust:10.01}).cards[0].status,'action');
 assert.equal(assess({...base,work:'towerOperate',gust:15}).cards[0].status,'review');
 assert.equal(assess({...base,work:'towerOperate',gust:15.01}).cards[0].status,'action');
 assert.equal(assess({...base,work:'general',gust:40}).cards[0].status,'review');
});
test('호우는 어느 한 기간의 경계 충족으로도 확인한다',()=>{
 assert.match(assess({...base,rain3:60}).cards[1].summary,/주의보/);
 assert.match(assess({...base,rain12:180}).cards[1].summary,/경보/);
 assert.match(assess({...base,rain3:null,rain12:110}).cards[1].summary,/주의보/);
});
test('누락은 0이 되지 않으며 지반과 침수는 판정하지 않는다',()=>{
 const a=assess({...base,gust:'',rain3:'',rain12:'',distance:''});
 assert.equal(a.input.gust,null);assert.equal(a.cards[0].status,'missing');assert.equal(a.cards[1].status,'missing');assert.equal(a.evacuation,null);
 for(const t of ['coastal','slope','river','urban']){const a=assess({...base,terrain:t});assert.equal(a.cards[2].status,'missing');assert.equal(a.cards[3].status,'missing');assert.equal(a.cards.some(c=>c.status==='safe'),false);}
});
test('不正입력, 0 속도, 음수와 과도한 구역 수를 거부한다',()=>{
 for(const x of [{speed:0},{gust:-1},{gust:Infinity},{capacity:0},{people:1.5},{terrain:'unknown'},{gust:true}])assert.throws(()=>assess({...base,...x}));
 assert.throws(()=>parseZones(JSON.stringify(Array(101).fill(base))));assert.throws(()=>parseZones('{}'));
});
test('대피는 공개 산식과 가정을 포함하고 입력 변화가 반영된다',()=>{
 const a=assess(base);assert.ok(Math.abs(a.evacuation.total-(2+250/0.7/60+50/0.8/60))<1e-10);
 assert.ok(assess({...base,people:100}).evacuation.total>a.evacuation.total);assert.equal(a.ai,'not-used');
});
test('Point GeoJSON의 좌표 범위와 날짜 형식을 검사한다',()=>{
 const data={type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Point',coordinates:[128.83,35.02]},properties:base}]};
 const [x]=parseZones(JSON.stringify(data));assert.equal(x.lon,128.83);assert.equal(x.lat,35.02);
 data.features[0].geometry.coordinates[0]=181;assert.throws(()=>parseZones(JSON.stringify(data)));
 assert.throws(()=>assess({...base,observedAt:'2026-12-07T12:00'}));
 assert.equal(assess({...base,observedAt:'2026-12-07T12:00:00+09:00'}).input.observedAt,'2026-12-07T12:00:00+09:00');
});
