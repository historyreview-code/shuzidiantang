// node --test scripts/guandan/verify-bomb-team.mjs
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';
const require=createRequire(import.meta.url);
const G=require('../../public/games/guandan/engine.js');
const cards=s=>s.split(' ').map(id=>G.INDEX[id]);
function position(ids,level,table=null,seat=3,others=[12,16,14]){
  const hand=cards(ids);
  const trick=table?{seat,move:G.classify(cards(table),level)[0]}:null;
  return {seat:0,hand,level,step:35,counts:[hand.length,...others],finish:[],history:[],trick,played:table?cards(table):[]};
}
function check(o,row){
  const groups=row.bombGroups;
  assert.equal(groups.length,row.strategy.bombsAfter);
  const ids=groups.flatMap(m=>m.ids);
  assert.equal(new Set(ids).size,ids.length);
  for(const id of ids){
    assert(!row.move.ids.includes(id));
    assert(o.hand.some(c=>c.id===id));
  }
  for(const m of groups){
    assert(G.bombTier(m)>0);
    assert(G.classify(m.ids.map(id=>G.INDEX[id]),o.level).some(x=>x.key===m.key));
  }
}
test('搭档还剩三张时让牌，自己能直接走完时优先兑现',()=>{
  const o=position('0H11 1H4',7,'1C5',2,[4,3,7]);
  const d=G.decide(o);
  assert.equal(d.rule,'yieldMate');
  assert.equal(d.action.kind,'pass');
  assert.equal(G.decide(position('0H11',7,'1C5',2,[4,3,7])).rule,'finish');
});
test('下家报单且可接走搭档的 A 时，用级牌补位',()=>{
  const o=position('1C13 0D13 1D11',13,'0C14',2,[1,12,8]);
  const d=G.decide(o);
  assert.equal(d.rule,'coverMate');
  assert.equal(d.action.move.power,15);
  assert.equal(G.decide({...o,counts:[3,0,12,8],finish:[1]}).action.kind,'pass');
});
test('两手已是四炸和五炸时先出四炸，不能多拆一手单牌',()=>{
  const o=position('0S8 1S8 0H8 1H8 0D8 0S7 0H7 0C7 1D7',2);
  const d=G.decide(o);
  assert.equal(d.action.move.type,'bomb');
  assert.equal(d.action.move.ids.length,4);
  assert.equal(d.row.remainingTurns,1);
  assert.equal(d.row.bombGroups[0].ids.length,5);
  check(o,d.row);
});
test('同样一手牌，四炸能接时保留配牌同花顺，面对五炸时改用同花顺',()=>{
  const hand='1H14 0S13 1S12 0S10 1S9 1D9 0S8 1H8 0C8 1D8';
  const low=position(hand,14,'0C7 1C7 1D7 1S7',3,[14,6,7]);
  const high=position(hand,14,'0C9 1C9 0D9 0H9 1H9',3,[14,6,7]);
  const d=G.decide(low),b=G.decide(high);
  assert.equal(d.action.move.type,'bomb');
  assert.equal(d.row.bombGroups[0].type,'flush');
  assert.equal(b.action.move.type,'flush');
  assert.equal(b.row.bombGroups[0].type,'bomb');
  check(low,d.row);check(high,b.row);
});
test('两组三张共用一张红心 2 只能补一炸，第二张配牌可独立补另一炸',()=>{
  for(const n of [1,2]){
    const o=position('0H2 '+(n===2?'1H2 ':'')+'0S8 1S8 1H8 0S7 0H7 0C7 0H12',2);
    const r=G.analyse(o).find(r=>r.move?.ids.length===1&&r.move.ids[0]==='0H12');
    assert.equal(r.bombGroups.length,n);
    check(o,r);
  }
});
test('同花顺占用两组天然四炸的牌时，能找到互不冲突的两炸',()=>{
  const o=position('0S3 0S4 0S5 0S6 0S7 0D4 0C4 1H4 0D6 0C6 1H6 0H12',2);
  const r=G.analyse(o).find(r=>r.move?.type==='single'&&r.move.ids[0]==='0H12');
  check(o,r);
  assert.deepEqual(r.bombGroups.map(m=>m.main).sort(),[4,6]);
});
test('对手出小单时走掉大王，余牌恰好是两组炸弹',()=>{
  const o=position('0J17 0S8 1S8 1C8 0D8 1D8 0S5 1S5 0H5 0D5',6,'0H3',3,[22,16,15]);
  const d=G.decide(o);
  assert.equal(d.rule,'keepChain');
  assert.equal(d.action.move.power,17);
  check(o,d.row);assert.equal(d.row.bombGroups.length,2);
});
test('手里只剩三手余牌时主动接大王，搭档出大王时不抢',()=>{
  const ids='0J17 0J16 1J16 0S2 0C2 0S7 0H7 0C7 1C7';
  const o=position(ids,2,'1J17',3,[21,26,20]);
  assert.equal(G.decide(o,{...G.WEIGHTS,bombTiming:0}).action.kind,'pass');
  const r=G.decide(o).row;
  assert.equal(r.move.type,'bomb');assert.equal(r.remainingTurns,3);
  assert.equal(G.decide(position(ids,2,'1J17',2,[21,26,20])).action.kind,'pass');
});
