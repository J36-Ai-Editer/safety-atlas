import test from 'node:test';
import assert from 'node:assert/strict';
import {scenarioSummary} from '../summary-model.mjs';
import {SIM_DEFAULTS} from '../simulation-model.mjs';
test('최상단 요약은 현재 입력의 종료일 계산을 사용하고 실제 안전등급을 만들지 않는다',()=>{const r=scenarioSummary();assert.equal(r.day,1800);assert.ok(Math.abs(r.vertical.remaining*1000-386.81146554)<1e-6);assert.equal(r.dcm.strength,null);assert.equal(r.pbd.finalUltimate,r.vertical.finalUltimate);assert.match(r.scope,/가정/);const deeper=scenarioSummary({...SIM_DEFAULTS,clay:37});assert.ok(deeper.vertical.remaining>r.vertical.remaining);assert.throws(()=>scenarioSummary({...SIM_DEFAULTS,clay:''}));});
