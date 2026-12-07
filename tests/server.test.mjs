import test from 'node:test';
import assert from 'node:assert/strict';
import {server} from '../server.mjs';
test('정적 파일 허용 목록과 AI의 명시적 비활성 상태',async()=>{
 delete process.env.OLLAMA_MODEL;
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=`http://127.0.0.1:${server.address().port}`;
 try{
  assert.equal((await fetch(base+'/')).status,200);
  assert.match((await fetch(base+'/engine.mjs')).headers.get('content-type'),/javascript/);
  assert.equal((await fetch(base+'/.env')).status,404);
  assert.equal((await fetch(base+'/server.mjs')).status,404);
  assert.equal((await fetch(base+'/api/explain',{method:'POST'})).status,403);
  const r=await fetch(base+'/api/explain',{method:'POST',headers:{Origin:base}});
  assert.equal(r.status,503);assert.match((await r.json()).error,/미설정/);
 }finally{await new Promise(r=>server.close(r));}
});
