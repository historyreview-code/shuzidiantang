// node --test scripts/guandan/verify-clear.mjs
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';
const G=createRequire(import.meta.url)('../../public/games/guandan/engine.js');
// 固定公开行动，测试的起点不依赖下一版策略。
const logs={
  "case08": [
    "demo88-36",
    12,
    0,
    "full:4:0C4,0C7,0D4,0S7,1H4|||full:6:0C6,0D8,0S6,0S8,1S6|full:14:0C13,0D14,1C14,1H13,1S14||||single:2:1H2|single:10:1C10|single:13:0H13|single:14:0H14|||single:17:1J17||||straight:6:0H4,0H5,0H6,0S3,1S2||||pair:2:0C2,0H2|pair:10:0C10,1D10|||pair:14:0C14,1H14|pair:16:0J16,1J16||||straight:5:0S14,0S2,0S4,1D3,1D5|straight:9:0C5,0C8,1C6,1C7,1H9|bomb:5:0D5,0S5,1H5,1S5||||pair:3:0H3,1S3|pair:8:0H8,1H8|pair:11:0C11,1H11|bomb:3:0C3,0D3,1C3,1H3|bomb:7:0D7,0H7,1D7,1H7|bomb:9:0C9,0D9,0S9,1D9||||pair:10:0D10,0S10|pair:11:0H12,1S11|||pair:15:0S12,1S12||||straight:8:1C5,1H12,1H6,1S7,1S8|||bomb:11:0D11,0H11,0S11,1C11||||pair:4:1C4,1S4||pair:15:0D12,1C12||||pair:2:1C2,1D2||pair:13:0D13,0S13||||single:15:1D12|||"
  ],
  "deal413": [
    "routeTest89-413",
    12,
    1,
    "full:6:0C6,0C8,0D6,0S8,1S6|full:7:0C2,0H2,0H7,1H7,1S7|||full:9:0C9,0H9,1C10,1C9,1H10|full:10:0D10,0H10,0S10,0S9,1D9||||straight:6:0C3,0C5,1D2,1D4,1H6|straight:10:0S6,1C7,1H8,1S10,1S9|straight:13:0C10,0S13,1D12,1H11,1H12||||full:3:0C4,0D3,1C4,1D3,1H3||full:8:0D8,0H14,1D8,1H14,1S8|||bomb:2:0D2,1C2,1H2,1S2|bomb:11:0H11,1C11,1D11,1S11|bomb:15:0D12,0H12,0S12,1C12||||pairs:7:0D5,0D7,0H6,1C6,1D7,1S5|bomb:5:0S5,1C5,1D5,1H5||||straight:10:0C7,0H8,1D10,1D6,1H9||||single:2:0S2|single:5:0H5|single:13:1S13|single:17:1J17|bomb:14:0C14,0S14,1C14,1D14||||single:7:0S7|single:11:0C11|single:17:0J17||||single:14:1S14|||single:16:0J16|||pair:4:1H4,1S4|pair:13:0D13,1D13|||full:4:0D4,0H3,0H4,0S4,1C3|||single:8:1C8|single:13:0H13|single:16:1J16||"
  ],
  "deal94": [
    "routeTest89-94",
    5,
    2,
    "triples:4:0D4,0H3,0S3,1D3,1D4,1S4||||pair:8:0C8,0S8|pair:10:0C10,1H10|pair:13:0H5,1C13|pair:14:0D14,1C14|pair:16:0J16,1J16|||bomb:9:0C9,0H9,0S9,1C9,1H9||||pair:3:0D3,1H3|pair:10:0H10,1C10|pair:14:0H14,1S14|pair:15:0D5,1C5||||triples:2:0C14,0D2,0S14,1C2,1H14,1S2|||triples:3:0C2,0C3,1C3,1D2,1H2,1S3|triples:8:0H7,0H8,0S7,1C8,1D7,1S8||||full:4:0C6,0H4,0S4,0S6,1H4|bomb:12:0H12,0S12,1D12,1S12||||single:2:0S2|single:7:1C7|single:8:0D8|single:15:0S5|bomb:11:0H11,0S11,1D11,1H11,1S11|flush:14:0D11,0D12,1D10,1D13,1D14||||single:2:0H2|single:6:1C6|single:10:0D10|single:13:0H13|single:17:1J17||||single:11:0C11|single:17:0J17|||bomb:6:0H6,1D6,1H6,1S6|bomb:13:0D13,1H13,1H5,1S13||||pair:9:0D9,1S9|pair:10:0S10,1S10|||pair:15:1D5,1S5||||pair:7:0C7,1H7|pair:12:0C12,1C12||||single:12:1H12|"
  ],
  "deal106": [
    "routeTest89-106",
    4,
    2,
    "full:2:0H7,0S2,1H2,1S2,1S7|full:5:0C3,0D5,0H5,1C3,1S5|full:7:0D2,0D7,0S7,1D2,1H7|full:8:0C2,0H2,0S8,1D8,1H8||||single:10:0H10|single:11:0D11|single:12:1D12|single:13:1H13|single:16:0J16|single:17:0J17||||full:8:0C8,0D8,1C8,1D3,1S3|full:10:0D10,0H8,1H10,1S10,1S8|||full:12:0C12,0H12,0S12,1C6,1S6|full:13:0H13,0S13,0S14,1D13,1H14|||bomb:5:0C5,1D5,1H4,1H5|bomb:11:0C11,0H4,0S11,1S11|bomb:9:0H9,0S9,1C9,1D9,1S9||||single:3:0H3|single:9:0D9|single:16:1J16||||straight:13:0C13,1C12,1D10,1H11,1H9|||straight:14:0D12,0D13,1C10,1C11,1C14|||full:3:0C7,0D3,0S3,1C7,1H3|||triple:6:0C6,0S6,1D6|triple:15:0S4,1C4,1D4|||single:2:1C2|single:14:0D14|single:15:0C4||single:17:1J17|||pair:5:0S5,1C5|pair:13:1C13,1S13||pair:15:0D4,1S4||"
  ],
  "deal146": [
    "routeTest89-146",
    5,
    2,
    "straight:10:0C10,0D6,0H9,0S7,1C8|straight:12:0C11,0D10,0D9,1D8,1S12|straight:13:0C9,0S10,0S13,1C12,1H11|bomb:3:0C3,0D3,0S3,1S3||||full:6:0C6,0C8,0H8,0S6,1H6|||full:13:0C7,0D13,1D7,1H13,1S13||||full:4:0D8,0H4,1C4,1S4,1S8|full:9:0H10,0S9,1D9,1H9,1S10|full:11:0H11,0S11,1C11,1C3,1D3||||full:2:0C2,0H2,1H2,1H7,1S7|||bomb:12:0C12,0D12,1D12,1H12|||bomb:14:0D14,0H14,1D14,1H14,1S14|||flush:9:0H5,0S8,1S5,1S6,1S9||||straight:8:0C4,0H6,0H7,0S5,1H8|||straight:14:0C14,0H12,1D10,1D11,1D13||||full:4:0S4,1C5,1D4,1D5,1H4|bomb:2:0D2,0S2,1C2,1S2||||single:3:1H3|single:9:1C9|single:14:0S14|||single:16:0J16|||single:17:0J17||||single:4:0D4|single:10:1C10|single:16:1J16|||"
  ],
  "deal21": [
    "routeTest89-21",
    10,
    1,
    "pairs:5:0H4,1C5,1D4,1H3,1S3,1S5|pairs:6:0D4,0D5,0S5,0S6,1H4,1H6|pairs:8:0D6,1D6,1D7,1D8,1S7,1S8|pairs:13:0C11,0C12,0H12,0H13,0S11,1S13|pairs:14:0D12,0D13,0H10,0S12,1D14,1H13||||full:2:0C2,0C6,0H6,1H2,1S2|full:7:0C7,0H7,0S9,1C7,1C9|full:14:0H3,0S14,1C14,1C3,1S14||||straight:6:0C5,0S3,1D2,1S4,1S6|bomb:9:0C9,0D9,1H9,1S9||||full:4:0C4,0D3,0S4,1C4,1D3||||single:2:0D2|single:7:0S7|single:13:0C13|single:15:1D10|single:16:0J16|single:17:0J17|bomb:8:0C8,0H8,1C8,1H8||||single:2:1C2|single:9:0H9|single:12:1D12|||single:13:0S13|single:14:0H14||||single:6:1C6|single:7:1H7|single:14:0C14|||single:15:1S10|single:17:1J17|||bomb:11:0D11,0H11,1D11,1S11||||single:8:0D8|single:14:0D14||single:16:1J16||||pair:15:0C10,0S10||||single:13:1C13|||"
  ]
};
function at(key,step){
  const [seed,level,lead,record]=logs[key];
  let s=G.initial(G.deal(seed,level,lead));
  for(const token of record.split('|').slice(0,step)){
    if(!token){s=G.apply(s,{kind:'pass'});continue;}
    const [type,power,ids]=token.split(':');
    const move=G.classify(ids.split(',').map(id=>G.INDEX[id]),level).find(m=>m.type===type&&m.power===+power);
    assert(move);s=G.apply(s,{kind:'play',move});
  }
  return s;
}
const pick=(s,w={})=>G.decide(G.observe(s),{...G.WEIGHTS,...w});
test('案例 08 第 78 步，K 与 A 面对同样的未见高牌，先挡 K',()=>{
  const s=at('case08'),o=G.observe(s),known=new Set(o.hand.concat(o.played).map(c=>c.id));
  const unseen=G.deck().filter(c=>!known.has(c.id));
  assert.equal(s.step,77);assert.equal(s.level,12);assert.equal(o.counts[(s.turn+1)%4],1);
  assert.deepEqual(unseen.filter(c=>G.power(c.r,s.level)>13).map(G.name).sort(),['大王','♣Q'].sort());
  const d=pick(s);
  assert.equal(d.rule,'backstop');assert.equal(d.action.move.main,13);
  assert.equal(pick(s,{backstop:0}).action.move.main,14);
  assert.match(d.row.strategy.nextPlan,/留 A/);
});
test('案例 08 第 54 步，末席打断对手的六张长牌收尾',()=>{
  const s=at('case08',53),d=pick(s);
  assert.equal(d.rule,'closeBlock');assert.equal(d.action.move.type,'bomb');
  assert.equal(d.action.move.main,11);assert.equal(d.action.move.ids.length,4);
  assert.equal(pick(s,{closeBlock:0}).action.kind,'pass');
  assert.match(d.row.strategy.nextPlan,/单张 · 2/);
});
test('只剩 A、8、7，先出 8，留 A 接回，7 收尾',()=>{
  const s=at('deal21'),d=pick(s);
  assert.equal(d.rule,'backstop');assert.equal(d.action.move.main,8);
  assert.equal(pick(s,{backstop:0}).action.move.main,14);
  assert.match(d.row.strategy.nextPlan,/A.*7/);
});
function execute(key,types){
  let q=at(key);const seat=q.turn,steps=[];
  assert.equal(pick(q).rule,'clearLine');
  while(!q.over&&q.hands[seat].length){
    assert.equal(q.turn,seat);
    const a=G.choose(q);assert(a.move);
    steps.push(a.move.type+'-'+a.move.main);
    q=G.apply(q,a);
    if(!q.hands[seat].length)break;
    for(let p=0;p<4;p++)if(p!==seat)assert.equal(G.responses(q.hands[p],q.level,a.move).length,0);
    while(q.trick)q=G.apply(q,{kind:'pass',seat:q.turn});
  }
  assert.deepEqual(steps,types);assert.equal(q.hands[seat].length,0);
}
test('三连对先出，A 保牌权，对 6 走完',()=>execute('deal106',['pairs-12','single-14','pair-6']));
test('保住顺子，先走 K 再走五张，最后一张 7',()=>execute('deal94',['single-13','straight-9','single-7']));
test('配牌只用一次，先凑对 7，连续走完四手',()=>execute('deal146',['pair-7','pair-13','pair-11','single-5']));
test('余两手时继续用大对子控牌，不先把对 3 送掉',()=>execute('deal413',['single-14','pair-13','pair-12','pair-3']));
test('未知牌重新分配，三类残局选择与解释完全相同',()=>{
  for(const s of [at('case08'),at('case08',53),at('deal21'),at('deal106'),at('deal94'),at('deal146')]){
    const q=G.clone(s),pool=q.hands.filter((_,i)=>i!==s.turn).flat().reverse();
    q.hands.forEach((h,i)=>{if(i!==s.turn)q.hands[i]=pool.splice(0,h.length)});
    assert.deepEqual(pick(s),pick(q));
  }
});
test('报单者就在下家、降档暴露过大时仍用最高单张',()=>{
  const h=['0S14 0C4 0D3','0H13','0H8 0S7 0S6','1S9 1C10 0C11'].map(x=>x.split(' ').map(id=>G.INDEX[id]));
  const s=G.initial(G.makeStart(h,2,0)),ids=new Set(s.hands.flat().map(c=>c.id));
  s.played=G.deck().filter(c=>!ids.has(c.id));
  assert.equal(pick(s).action.move.main,14);
});
