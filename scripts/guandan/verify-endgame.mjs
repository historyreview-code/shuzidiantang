// Run with node --test scripts/guandan/verify-endgame.mjs
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';
const require=createRequire(import.meta.url);
const G=require('../../public/games/guandan/engine.js');
const cards=ids=>ids.split(' ').map(id=>G.INDEX[id]);
function position(hands,level,lead=0){
  const s=G.initial(G.makeStart(hands.map(cards),level,lead));
  const held=new Set(s.hands.flat().map(c=>c.id));
  s.played=G.deck().filter(c=>!held.has(c.id));
  return s;
}
const move=(s,ids)=>({seat:s.turn,kind:'play',move:G.classify(cards(ids),s.level)[0]});
test('先出完再借风，喂牌不能拆掉红心 J 配成的三张 5',()=>{
  let s=position(['0H11 0D5 1D5','0S11 0C7 1C7','1S8','0S12 0D12'],11);
  const pick=G.decide(G.observe(s));
  assert.equal(pick.rule,'finish');
  assert.equal(pick.action.move.type,'triple');
  s=G.apply(s,pick.action);
  for(let i=0;i<3;i++)s=G.apply(s,{kind:'pass',seat:s.turn});
  assert.equal(s.turn,2);
  assert.equal(G.apply(s,G.choose(s)).result.upgrade,3);
});
test('四张 6 直接拿头游，跟牌也能一次走完',()=>{
  for(const lead of [0,3]){
    let s=position(['0S6 1S6 0C6 0D6','1S7 0S7','1C5 0C5','0D3 0D7'],9,lead);
    if(lead===3)s=G.apply(s,move(s,'0D3'));
    const a=G.choose(s);
    assert.equal(a.move.type,'bomb');
    assert.equal(G.apply(s,a).finish[0],0);
  }
});
test('先用四张 4 控牌，留下单张 9，调换另外三家的暗牌不改变选择',()=>{
  const s=position(['0S9 0S4 1S4 1H4 1C4','0C7 0D7 0S5 0C5','0H3 1D3 0D8','0H12 0S11'],8);
  s.history.push({seat:2,kind:'play',type:'pair',size:2});s.step=1;
  const d=G.decide(G.observe(s));
  assert.equal(d.rule,'twoStep');assert.equal(d.action.move.type,'bomb');
  assert.equal(d.row.strategy.finishMove,'单张 · 9');
  const q=G.clone(s);[q.hands[1][0],q.hands[2][0]]=[q.hands[2][0],q.hands[1][0]];
  assert.deepEqual(G.choose(q),d.action);
});
test('红心级牌不能提前单出，最后一张例外，旧牌谱仍能回放',()=>{
  const start=G.makeStart(['0H5 0C3','0D4','1D6','1H9'].map(cards),5);
  const s=G.initial(start),a=move(s,'0H5');
  assert.throws(()=>G.apply(s,a),/红心/);
  assert.throws(()=>G.replay(start,[a]),/红心/);
  const old=G.clone(start);delete old.playRules;
  const r=G.importRecord({format:'guandan-lab-record-v1',start:old,events:[a]});
  assert.equal(G.replay(r.start,r.events).at(-1).hands[0].length,1);
  assert.equal(G.rotateRecord(r,1,1,'rotated').start.playRules,1);
  const last=position(['0H5','0D4','1D6','1H9'],5);
  assert.deepEqual(G.apply(last,G.choose(last)).finish,[0]);
});
test('过牌解释对应真实动作，炸弹可用时保留玩家决定权',()=>{
  let s=position(['0H5 0D4','0S8','1C5','0S12 0D7'],5,3);
  s=G.apply(s,move(s,'0S12'));
  const d=G.decide(G.observe(s));
  assert.equal(d.action.kind,'pass');assert.equal(d.row.move,null);assert.equal(d.rule,'noReply');
  assert.equal(G.responses(s.hands[0],5,s.trick.move).length,0);
  assert(G.responses(cards('0S6 1S6 0H6 1H6'),5,s.trick.move).some(m=>m.type==='bomb'));
});
