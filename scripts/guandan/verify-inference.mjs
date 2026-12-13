// node --test scripts/guandan/verify-inference.mjs
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';
const G=createRequire(import.meta.url)('../../public/games/guandan/engine.js');
const cards=ids=>ids.split(' ').map(id=>G.INDEX[id]);
const play=(s,ids)=>G.apply(s,{seat:s.turn,kind:'play',move:G.classify(cards(ids),s.level)[0]});
const pass=s=>G.apply(s,{seat:s.turn,kind:'pass'});
const view=(s,seat=0)=>G.readSeats(G.observe(s,seat));

test('大小王分席更新，搭档控牌时过牌不算缺牌',()=>{
  let s=G.initial(G.makeStart(['0C5 0C6','0J16 0C9','0J17 1C6 0D3','1J17 0C4'].map(cards),2,1));
  s=play(s,'0J16');
  const before=view(s);s=pass(s);
  const after=view(s);
  assert.equal(after.seats[1].small,1);
  assert.equal(after.seats[2].passKing,1);
  assert(after.seats[2].odds.big>0&&after.seats[2].odds.big<before.seats[2].odds.big);
  s=pass(s);assert.equal(view(s).seats[3].passKing,0);
  s=pass(s);s=play(s,'0C9');s=play(s,'0J17');
  const r=view(s);
  assert.equal(r.seats[2].passKing,0);
  assert.equal(r.big,1);
  assert(Math.abs(r.seats.slice(1).reduce((sum,p)=>sum+p.odds.big,0)-1)<1e-8);
  assert.equal(view(s,3).big,0);
  assert(view(s,3).seats.every(p=>!p.odds.big));
});
test('放过低点三带二是弱证据，再出同型牌后清除，回退时不继承未来',()=>{
  let s=G.initial(G.makeStart(['0S6 0C6','0S3 0H3 0D3 0C5 0D5 0S4 0H4 0D4 0D7 0C7 0H9',
    '0S9 0C9 0D9 0S8 0H8 1S6 1C6 1D6 1H8 1S8','1H4 1H3'].map(cards),2,1));
  s=play(s,'0S3 0H3 0D3 0C5 0D5');
  const before=view(s);const saved=pass(s),p=view(saved).seats[2];
  assert.equal(p.passes.full,1);assert(p.odds.full>0&&p.odds.full<before.seats[2].odds.full);
  s=pass(pass(saved));s=play(s,'0S4 0H4 0D4 0D7 0C7');
  s=play(s,'0S9 0C9 0D9 0S8 0H8');
  assert.equal(view(s).seats[2].passes.full,0);
  assert.equal(view(s).seats[2].playedTypes.full,1);
  assert.deepEqual(view(saved).seats[2],p);
});
test('仅余四张时只有四王算大炸，余牌不够五张无法凑出三带二或顺子',()=>{
  const hand=cards('0C3 0S4'),o={level:2,seat:0,hand,counts:[2,4,0,0],history:[]};
  const odds=ids=>{
    const remaining=new Set([...hand,...cards(ids)].map(c=>c.id));
    return G.readSeats({...o,played:G.deck().filter(c=>!remaining.has(c.id))}).seats[1].odds;
  };
  const four=odds('0C7 0H7 0D7 0S7');
  assert.equal(four.bomb,1);assert.equal(four.major,0);assert.equal(four.full,0);assert.equal(four.run,0);
  assert.equal(odds('0J16 0J17 1J16 1J17').major,1);
});
test('经过 120 步仍记住已出的大王，旧记录截断时按公开牌尾部对齐',()=>{
  const s=G.initial(G.deal('memory'));
  s.history=[{seat:1,kind:'play',size:1,type:'single'},...Array.from({length:120},()=>({kind:'pass',seat:2})),{seat:3,kind:'play',size:1,type:'single'}];
  s.played=cards('0J17 1J16');
  assert.equal(view(s).seats[1].big,1);
  s.history=s.history.slice(-120);
  assert.equal(view(s).seats[3].small,1);assert.equal(view(s).seats[1].big,0);
});
// 固定公开事件，避免将来的策略版本改动影响回归用例的起始局面。
function replay(i,moves){
  let s=G.initial(G.deal('blind86-'+i,2+i%13,i%4));
  for(const key of moves.split('|')){
    if(!key){s=pass(s);continue;}
    const [type,power,ids]=key.split(':');
    const move=G.classify(ids.split(',').map(id=>G.INDEX[id]),s.level).find(x=>x.type===type&&x.power===+power);
    s=G.apply(s,{kind:'play',move});
  }
  return s;
}
test('同一副牌加入按席推断后从过牌改成出炸，交换未知牌不影响判断',()=>{
  const s=replay(11,'full:7:0C7,0S7,1D8,1H7,1S8|full:8:0C5,0D8,0S8,1C8,1S5|full:14:0D7,0S14,1C14,1C7,1H14||||pair:8:0H8,1H8|pair:9:0D9,1H9|pair:10:0D10,1H10|pair:12:0S12,1H12||||pair:10:0C10,0H10|||pair:12:0D12,0H12|||pair:14:0C14,0D14|pair:15:0C13,1C13||||single:6:0C6|single:7:1D7|single:9:0H9|single:17:0J17||||full:3:0C3,0D3,0D6,0H3,1D6||||full:5:0H2,0H5,1D2,1D5,1H5'),o=G.observe(s),d=G.decide(o);
  assert.equal(d.rule,'readAttack');
  assert.equal(G.decide({...o,history:[]}).action.kind,'pass');
  assert.equal(G.decide(o,{...G.WEIGHTS,readWeight:0}).action.kind,'pass');
  const q=G.clone(s);[q.hands[0][0],q.hands[1][0]]=[q.hands[1][0],q.hands[0][0]];
  assert.deepEqual(view(q,q.turn),view(s,s.turn));assert.deepEqual(G.choose(q),d.action);
});
test('四炸和五炸竞争同一张红心级牌时，预留一组独立的四炸',()=>{
  const d=G.decide(G.observe(replay(32,'pair:3:0D3,1C3|pair:7:0C7,1C7|pair:10:1C10,1S10|pair:11:0S11,1C11|pair:12:1C12,1D12|pair:14:0C14,0S14|||pair:15:0C8,1C8||||pair:9:0C9,1H9|pair:12:1H12,1S12|pair:13:1C13,1S13|pair:14:0D14,1D14||||pairs:3:0H14,0H2,1C14,1D2,1H3,1S3||||pairs:6:0C4,0C5,0D5,0D6,0H6,1S4|||bomb:4:0D4,0S4,1D4,1H4||||pair:5:1C5,1D5|pair:10:0C10,1H10|pair:14:1H14,1S14||||single:5:0S5|single:6:1S6|single:9:1D9|single:10:0H10|single:13:1D13|single:16:1J16|single:17:0J17||||single:2:0C2|single:7:0S7|single:10:0D10|single:11:0H11|single:12:0D12|single:16:0J16|single:17:1J17|bomb:9:0H9,0S9,1C9,1S9')));
  assert.equal(d.rule,'reserveExtra');assert.equal(d.action.move.main,11);
  assert.equal(d.row.bombGroups[0].main,6);
  assert.equal(new Set([...d.row.bombGroups[0].ids,...d.action.move.ids]).size,8);
});
test('对方可能有大炸，改用四张 Q 留住六张 4',()=>{
  const o=G.observe(replay(676,'straight:10:0C10,0D6,0H7,1C9,1S8|straight:12:0C11,0C12,0H2,1D8,1S10||||pairs:8:0S6,0S8,1C7,1D7,1H6,1H8|pairs:10:0C8,0D10,0H8,0H9,1C10,1H9|pairs:11:0D11,0D9,1D10,1D9,1H10,1S11')),d=G.decide(o);
  assert.equal(d.rule,'keepMajor');assert.equal(d.action.move.main,12);
  assert(d.row.bombGroups.some(m=>m.ids.length===6&&m.main===4));
  assert.equal(G.decide(o,{...G.WEIGHTS,readCounter:0}).action.move.ids.length,6);
});
test('搭档剩两张，有机会接对子时用低对尝试交棒',()=>{
  const o=G.observe(replay(782,'full:7:0C7,0D5,0D7,0H5,1C7|full:8:0C8,0D6,1C8,1D8,1H6|full:13:0C13,0S13,1D2,1H13,1H2||||single:10:0C10|single:11:0H11|single:12:0C12|single:14:0C14|single:17:0J17||||pair:6:1C6,1S6|pair:7:0H7,1H7|pair:8:0H8,0S8|pair:9:0S9,1D9|pair:12:0D12,1D12|pair:13:1C13,1S13|pair:14:0S14,1H14|||pair:15:0D4,1S4||||pair:9:0H9,1H9|pair:10:0H10,1H10|pair:12:0S12,1H12|pair:14:0H14,1C14||||straight:12:0S11,1C10,1S12,1S8,1S9|straight:13:0H12,0H4,0S10,1C9,1H11|||bomb:3:0D3,0H3,1C3,1D3,1H3||||single:14:1S14|single:17:1J17||||full:2:0C2,0C6,0D2,0S6,1C2|full:3:0C3,0H2,0S3,1S2,1S3|full:5:0C5,0D10,1D10,1D5,1H5||||single:2:0S2|single:15:0C4|||single:16:1J16||||triple:7:0S7,1D7,1S7||||triple:13:0D13,0H13,1D13||||bomb:11:0C11,0D11,1D11,1S11||||single:8:0D8|single:9:0C9||single:12:1C12|single:16:0J16||')),d=G.decide(o);
  assert.equal(d.rule,'feedShape');assert.equal(d.action.move.type,'pair');
  assert.equal(G.decide(o,{...G.WEIGHTS,readPartner:0}).action.move.type,'single');
});
