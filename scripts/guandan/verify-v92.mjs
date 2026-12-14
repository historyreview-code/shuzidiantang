import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import G from '../../cloud-functions/_guandan/engine.mjs';
import {handleBattle} from '../../cloud-functions/_guandan/battle-service.mjs';

const url='https://shuzidiantang.com/api/guandan/battle';
const env={MINIMAX_API_KEY:'test-only'};
const post=(record,origin=new URL(url).origin)=>new Request(url,{
  method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify({record})
});
const version='guandan-battle-v9.2-local';

test('正式站和云函数使用同一版引擎，查询版本时不需要 Blob',async()=>{
  const read=path=>readFileSync(new URL('../../'+path,import.meta.url));
  assert.deepEqual(read('public/games/guandan/engine.js'),read('cloud-functions/_guandan/engine-runtime.js'));
  const r=await handleBattle(new Request(url),env);
  assert.equal(r.status,200);
  assert.deepEqual(await r.json(),{configured:true,source:'rules',model:'本地策略 team-plan-v9.2',version});
});

test('V9.2 规则对战不依赖 Blob 或模型，逐手复现联机第 56 和 60 手',async()=>{
  const record={format:'guandan-lab-record-v1',start:G.deal('launch-v92-10',2,0),events:[]};
  let state=G.initial(record.start);
  for(let i=1;i<=60;i++){
    const d=G.decide(G.observe(state));
    if(i===56||i===60){
      const r=await handleBattle(post(record),env);
      assert.equal(r.status,200);
      const result=await r.json();
      assert.equal(result.version,version);
      assert.equal(result.source,'rules');
      assert.equal(result.cached,false);
      assert.equal(result.step,i-1);
      assert.equal(result.rule,i===56?'routePlan':'reversePlan');
      assert.equal(result.action.kind,i===56?'pass':'play');
      if(i===60)assert.equal(result.action.move.main,14);
      assert.deepEqual(result.action,JSON.parse(JSON.stringify(d.action)));
      assert.match(result.teamwork,/重新加权/);
    }
    state=G.apply(state,d.action);
    record.events.push(d.action);
  }
});

test('继续拒绝跨源、未配置、畸形和超限请求',async()=>{
  assert.equal((await handleBattle(post({},'https://example.org'),env)).status,403);
  assert.equal((await handleBattle(post({}),{})).status,503);
  assert.equal((await handleBattle(post({}),env)).status,400);
  assert.equal((await handleBattle(post({pad:'@'.repeat(350001)}),env)).status,413);
});
