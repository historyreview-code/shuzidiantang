// node --test scripts/guandan/verify-strength.mjs
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';
import {callBattle,prepareBattle} from '../../cloud-functions/_guandan/battle-service.mjs';
const require=createRequire(import.meta.url);
const G=require('../../public/games/guandan/engine.js');
const D=require('../../public/games/guandan/difficulty.js');
const cards=ids=>ids.split(' ').map(id=>G.INDEX[id]);
const position=(ids,lv=9,lead=0)=>G.initial(G.makeStart(ids.map(cards),lv,lead));
const play=(s,ids)=>G.apply(s,{kind:'play',seat:s.turn,move:G.classify(cards(ids),s.level)[0]});
const decide=s=>G.decide(G.observe(s),D.weightsForPolicy(G,'deepseek-v8'));
const four='1D13 1S2 1H2 0C2 1D2';
const base=[four,'0S8 0H8 0C8 1D8 0H7','0H9 1D9 0D4 0S12 1S11','0S13 1S13 0S10 1H3 1C5'];
test('先走 K，留下整炸收尾，报单时不送单张',()=>{
  let s=position(base);
  const d=decide(s);
  assert.equal(d.rule,'saveExit');
  assert.deepEqual(d.action.move.ids,['1D13']);
  s=G.apply(s,d.action);
  assert(G.classify(s.hands[0],s.level).some(m=>m.type==='bomb'));
  assert.equal(d.row.strategy.finishBomb,true);
  const danger=position([four,'0J17',...base.slice(2)]);
  assert.notEqual(decide(danger).action.move.type,'single');
});
test('剩同花顺可收尾，出三张 8 时不拆顺',()=>{
  const d=decide(position(['0C10 0C11 0C12 0C13 0C14 0S8 1S8 0D8','0S2 0H2 1C2 1D2 0H7','0S4 1S4 0D4 0H4','0S13 1S13 0S10 1H3 1C5']));
  assert.equal(d.action.move.type,'triple');
  assert.equal(d.row.strategy.finishBomb,true);
  assert.match(d.row.strategy.finishMove,/同花顺/);
});
test('面对对手 K，四张 2 压住后能整手出钢板',()=>{
  const ids=['0C11 1C11 1D11 1S12 1H12 1C12 0S2 0H2 1C2 1D2','1H11 1H13 1D12 1H6','0J17 1J17 1S11 0H11 0D11 1D14','0D13 0S13 0H13 0C13 1C13 0D12'];
  const s=play(position(ids,11,3),'0D13');
  const d=decide(s);
  assert.equal(d.rule,'takeExit');
  assert.equal(d.action.move.type,'bomb');
  assert(G.classify(G.apply(s,d.action).hands[0],11).some(m=>m.type==='triples'));
  const q=G.clone(s);
  [q.hands[1][0],q.hands[2][1]]=[q.hands[2][1],q.hands[1][0]];
  assert.deepEqual(decide(q).action,d.action);
});
test('搭档最大时不因余牌能成组而炸搭档',()=>{
  const s=play(position([four,base[1],base[2]+' 0J17',base[3]],9,2),'0J17');
  const d=decide(G.apply(s,{seat:3,kind:'pass'}));
  assert.equal(d.action.kind,'pass');
});
test('最后两家以公开牌推算。牌池缺张时回退到普通决策',()=>{
  let s=position(['0S14 1D14 1D13 0D10 1D10','0S5 1H14 0C8 0H7 1S4 0C4 1C4 1D4','1H9','1D9'],6,1);
  s.hands[2]=[];s.hands[3]=[];s.finish=[2,3];
  const held=new Set(s.hands.flat().map(c=>c.id));
  s.played=G.deck().filter(c=>!held.has(c.id));
  s=play(s,'0S5');
  const d=decide(s);
  assert.equal(d.rule,'duel');
  assert.equal(d.action.move.power,14);
  assert.equal(G.decide(G.observe(s),{...G.WEIGHTS,duel:0}).action.move.power,13);
  s.played.shift();
  assert.notEqual(decide(s).rule,'duel');
});
test('陪练、高手档和本机对战接口使用相同动作与出牌说明',async()=>{
  const start=G.makeStart(base.map(cards),9,0);
  const record={format:'guandan-lab-record-v1',start,events:[]};
  const prepared=prepareBattle({record}),d=decide(prepared.state);
  const remote=await callBattle(prepared,{},()=>assert.fail('不应请求外部服务'));
  assert.deepEqual(G.choose(prepared.state),d.action);
  assert.deepEqual(remote.action,d.action);
  assert.equal(remote.reason,d.reason);
  assert.equal(remote.rule,d.rule);
});
