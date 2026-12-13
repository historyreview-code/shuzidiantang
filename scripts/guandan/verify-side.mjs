// node --test scripts/guandan/verify-side.mjs
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';
const G=createRequire(import.meta.url)('../../public/games/guandan/engine.js');
// 固定公开行动，重放至决策点。包含 V8.7 复盘案例 06。
const logs={
  "0": [
    "blind87-51",
    14,
    3,
    "full:3:0C3,0D3,0H3,1D8,1H8|full:11:0C8,0D11,0S11,0S8,1S11||||single:9:1H9|single:17:1J17||||triples:5:0C4,0C5,0H4,0S5,1D5,1H14||||full:3:0C13,1C3,1D3,1H13,1H3|full:8:0D8,0S2,1C8,1H2,1S8|full:11:0C11,0S9,1D11,1H11,1S9"
  ],
  "11": [
    "demo88-6",
    8,
    2,
    "single:9:0H9|single:10:0S10|single:11:1C11|single:16:1J16||||full:7:0C7,0H4,1D7,1H4,1H7|||full:13:0C13,0D4,0S13,0S4,1C13|full:14:0C14,0D14,0H6,0S6,1H14|bomb:6:0D6,1C6,1D6,1H6||||single:9:1H9|single:10:0H10|single:14:0S14|single:15:0D8|single:16:0J16||||single:10:0C10"
  ],
  "17": [
    "demo88-9",
    11,
    1,
    "straight:9:0C8,0C9,1D5,1D6,1D7|straight:11:0C11,0D9,0S7,1C8,1S10|||straight:13:0D10,0H9,1C12,1C13,1D11||"
  ],
  "22": [
    "demo88-13",
    2,
    1,
    "pair:3:0C3,1H3|pair:4:0H4,1D4|pair:9:0H9,1D9|pair:10:0C10,1C10|pair:12:0S12,1H12|pair:14:1H14,1S14|pair:16:0J16,1J16||||straight:8:0C4,0H5,0H6,0S8,1C7||"
  ],
  "38": [
    "demo88-33",
    9,
    1,
    "full:2:0C4,0D2,0D4,0H2,1C2|full:8:0C8,0S8,1C12,1D8,1S12|||full:10:0D10,0H6,1C6,1D10,1H10|||full:13:0D13,0S2,1D13,1D2,1H13|||full:14:0C14,0D14,0H5,1C14,1S5||||pairs:4:1C3,1D3,1D4,1H2,1H4,1S2||||single:6:0C6|single:10:0C10|single:11:1C11|single:13:0H13|single:17:1J17||||single:8:1H8|single:10:0H10|single:12:0C12|single:14:0H14|bomb:7:0D7,0H7,0S7,1S7||||single:10:1C10|single:12:0D12|single:13:0C13|||single:14:1D14|single:17:0J17||||full:8:0D8,0H8,1C8,1D7,1H7||||single:5:1C5|single:7:1C7|single:11:0H11|single:14:1H14|single:15:0D9|single:16:0J16||||single:10:1S10|single:11:1S11|single:14:1S14||||straight:7:0C7,0H3,0S4,1D5,1D6|bomb:3:0C3,0D3,0S3,1S3"
  ],
  "41": [
    "demo88-36",
    12,
    0,
    "full:4:0C4,0C7,0D4,0S7,1H4|||full:6:0C6,0D8,0S6,0S8,1S6|full:14:0C13,0D14,1C14,1H13,1S14||||single:2:1H2|single:10:1C10|single:13:0H13|single:14:0H14|||single:17:1J17||||straight:6:0H4,0H5,0H6,0S3,1S2||||pair:2:0C2,0H2|pair:10:0C10,1D10|||pair:14:0C14,1H14|pair:16:0J16,1J16||||straight:5:0S14,0S2,0S4,1D3,1D5|straight:9:0C5,0C8,1C6,1C7,1H9"
  ],
  "49": [
    "demo88-50",
    13,
    2,
    "full:3:0C2,0D3,0S3,1H2,1S3|full:9:0C3,0C9,0H3,0H9,1C9|full:14:0C14,0D7,1C7,1D14,1S14||||full:2:0S2,1D2,1D9,1S2,1S9||||single:3:1D3|single:9:1H9|single:11:0D11|single:12:0D12|||single:14:0H14|||single:15:1C13||||full:4:0C4,0C8,1C4,1D8,1S4||||triple:2:0D2,0H2,1C2||||pair:10:0C10,0D10|pair:12:0H12,1D12|pair:14:0S14,1C14|||pair:15:1D13,1S13"
  ],
  "60": [
    "demo88-78",
    2,
    2,
    "full:4:0D5,0H4,0S4,1H4,1S5|full:7:0S6,1C7,1D7,1H6,1S7"
  ],
  "73": [
    "demo88-140",
    12,
    0,
    "full:10:0D4,0H10,1C10,1D4,1S10|full:13:0C13,0C6,0H13,0S6,1H13|bomb:5:0H5,0S5,1C5,1H5||||pair:3:0C3,1H3|pair:4:0C4,1C4|pair:6:0D6,1D6"
  ]
};
function state(i,step){
  const [seed,level,lead,record]=logs[i];
  let s=G.initial(G.deal(seed,level,lead));
  for(const key of record.split('|').slice(0,step)){
    if(!key){s=G.apply(s,{kind:'pass'});continue;}
    const [type,power,ids]=key.split(':');
    const move=G.classify(ids.split(',').map(id=>G.INDEX[id]),level).find(x=>x.type===type&&x.power===+power);
    assert(move);s=G.apply(s,{kind:'play',move});
  }
  return s;
}
const decide=(s,sidePlan=1)=>G.decide(G.observe(s),{...G.WEIGHTS,sidePlan});
test('三组炸能自然跟单张时，留住全部炸弹和配牌',()=>{
  const s=state(11),d=decide(s);
  assert.equal(d.rule,'sideFollow');assert.equal(d.action.move.type,'single');assert.equal(d.action.move.main,11);
  assert.equal(d.row.usedWild,0);assert.equal(d.row.strategy.bombsAfter,3);
});
test('同为三张 Q，比较带哪一对能多留一组炸',()=>{
  const s=state(60),d=decide(s),old=decide(s,0);
  assert.equal(d.rule,'playSide');assert.equal(d.action.move.type,'full');assert.equal(d.action.move.main,12);
  assert.equal(old.row.strategy.bombsAfter,2);assert.equal(d.row.strategy.bombsAfter,3);
  assert.equal(d.action.move.ids.filter(id=>G.INDEX[id].r===14).length,2);
  assert(d.row.remainingTurns<=old.row.remainingTurns);
});
test('对 8 占用方块同花顺时，换成对 A 仍有三组炸',()=>{
  const s=state(73),d=decide(s);
  assert.equal(decide(s,0).action.move.main,8);assert.equal(d.action.move.type,'pair');assert.equal(d.action.move.main,14);
  assert.equal(d.row.strategy.bombsAfter,3);assert(d.row.bombGroups.some(m=>m.type==='flush'));
});
test('副牌四手，对手还有十六张，放过对 K 不急炸',()=>{
  const s=state(49),d=decide(s);
  assert.equal(d.rule,'sideWait');assert.equal(d.action.kind,'pass');assert.equal(d.row.strategy.bombsAfter,3);
  assert(G.responses(s.hands[s.turn],s.level,s.trick.move).some(m=>m.type==='bomb'&&m.main===8));
});
test('案例 06 接三带二要拆炸，先用四张 2 争权，可领对 3',()=>{
  const s=state(0),d=decide(s),m=d.action.move;
  assert.equal(s.step,17);assert.equal(s.level,14);assert.equal(s.trick.move.type,'full');
  assert.equal(decide(s,0).action.kind,'pass');assert.equal(d.rule,'sideAttack');
  assert.equal(m.type,'bomb');assert.equal(m.ids.length,4);assert.equal(m.main,2);assert.equal(d.row.usedWild,0);
  assert.deepEqual(d.row.bombGroups.map(b=>[b.main,b.ids.length]).sort((a,b)=>a[0]-b[0]),[[6,4],[13,5]]);
  assert.match(d.row.strategy.nextPlan,/8 张副牌.*6 手.*对子 · 3/);
  assert(!G.analyse(G.observe(s)).some(r=>r.move?.type==='full'&&r.strategy.bombsAfter===3));
});
test('接顺子会破坏组合时，用完整小炸且仍有两组可用',()=>{
  const s=state(41),d=decide(s);
  assert.equal(decide(s,0).action.move.type,'straight');assert.equal(d.rule,'saveShape');assert.equal(d.action.move.main,5);
  assert.equal(d.row.strategy.bombsAfter,2);assert.equal(d.row.usedWild,0);
});
test('三组炸也不抢搭档的牌，紧急拦截仍按残局处理',()=>{
  const s=state(0,3),q=state(38);
  assert.equal(s.turn%2,s.trick.seat%2);assert.equal(decide(s).action.kind,'pass');
  assert(q.hands[q.trick.seat].length<=5);
  for(const pos of [s,q]){
    assert(decide(pos).row.strategy.bombsBefore>=3);
    assert.deepEqual(decide(pos).action,decide(pos,0).action);
  }
  assert(G.bombTier(decide(q).action.move)>0);
});
test('交换三家暗牌，副牌的决策、计划和留炸均保持一致',()=>{
  for(const i of [0,11,17,49,60,73]){
    const s=state(i),q=G.clone(s),others=q.hands.filter((_,p)=>p!==s.turn).flat().reverse();
    q.hands.forEach((h,p)=>{if(p!==s.turn)q.hands[p]=others.splice(0,h.length)});
    assert.deepEqual(decide(q),decide(s));
  }
});

test('小炸拿权后会再拆掉一组炸，保留原本能跟的顺子',()=>{
  const s=state(17),d=decide(s);
  assert.equal(d.action.move.type,'straight');assert.equal(d.action.move.main,14);
  assert.deepEqual(d.action,decide(s,0).action);
});
test('四组炸也要推演下一手，炸后再拆三张 6 的局面先过',()=>{
  const s=state(22),d=decide(s);
  assert.equal(d.rule,'sideWait');assert.equal(d.action.kind,'pass');assert.equal(d.row.strategy.bombsBefore,4);
  assert.match(d.reason,/三张 6 带一对 5.*少一组炸/);
  const move=G.responses(s.hands[s.turn],s.level,s.trick.move).find(m=>m.type==='bomb'&&m.main===3);
  let q=G.apply(s,{kind:'play',move});
  while(q.trick)q=G.apply(q,{kind:'pass'});
  const next=decide(q);assert.equal(next.action.move.main,6);assert.equal(next.row.strategy.bombsAfter,2);
});
test('抢回领牌后，实际首出符合副牌计划，仍留足后手',()=>{
  for(const i of [0,41]){
    const s=state(i),d=decide(s);let q=G.apply(s,d.action);
    while(q.trick)q=G.apply(q,{kind:'pass'});
    assert.equal(q.turn,s.turn);
    const next=decide(q);
    assert.equal(next.action.move.type,'pair');assert.equal(next.action.move.main,3);
    assert.equal(next.row.usedWild,0);assert(next.row.strategy.bombsAfter>=d.row.strategy.bombsAfter);
  }
});
