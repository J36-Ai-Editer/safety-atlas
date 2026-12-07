import test from 'node:test';
import assert from 'node:assert/strict';
import {parseForecast,forecastURL} from '../forecast.mjs';
const now=Date.parse('2026-12-07T10:20:00Z');
const fixture=()=>({latitude:35,longitude:128.8,elevation:100,hourly_units:{time:'unixtime',temperature_2m:'°C',wind_gusts_10m:'m/s',precipitation:'mm'},hourly:{time:Array.from({length:16},(_,i)=>Date.parse('2026-12-07T10:00:00Z')/1000+i*3600),temperature_2m:Array(16).fill(9),wind_gusts_10m:Array(16).fill(3),precipitation:Array(16).fill(2)}});
test('모델 강수는 다음 완전한 시간구간의 3·12시간으로 합산하고 자료 종류를 보존한다',()=>{const r=parseForecast(fixture(),{lat:35,lon:128.8},now);assert.equal(r.rain3,6);assert.equal(r.rain12,24);assert.equal(r.rows[0].time,Date.parse('2026-12-07T11:00:00Z'));assert.equal(r.kind,'model-forecast');});
test('모델 결측은 0으로 채우지 않고 단위·시간 간격 오류를 거부한다',()=>{const d=fixture();d.hourly.precipitation[2]=null;assert.equal(parseForecast(d,{},now).rain3,null);d.hourly_units.wind_gusts_10m='km/h';assert.throws(()=>parseForecast(d,{},now));const gap=fixture();gap.hourly.time[3]+=60;assert.throws(()=>parseForecast(gap,{},now));assert.throws(()=>parseForecast(fixture(),{},now+30*3600000));});
test('좌표 범위를 확인하고 명시적 예보 시간·단위를 요청한다',()=>{assert.throws(()=>forecastURL(91,128));const url=new URL(forecastURL(35,128));assert.equal(url.searchParams.get('wind_speed_unit'),'ms');assert.equal(url.searchParams.get('timeformat'),'unixtime');});
