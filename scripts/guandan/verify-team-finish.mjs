// node --test scripts/guandan/verify-team-finish.mjs
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';
const G=createRequire(import.meta.url)('../../public/games/guandan/engine.js');
// 固定公开行动，测试的起点不依赖下一版策略。
const logs={
  "1": [
    "pilot90-16",
    5,
    0,
    "triple:3:0D3,0S3,1H3|triple:7:0H7,1D7,1H7|triple:8:0D8,0H8,1D8|triple:10:0C10,0H10,0S10|triple:14:0D14,0S14,1H14|||triple:15:0S5,1C5,1S5||||full:2:0C2,0D2,0H2,0H4,1D4|full:8:0S8,1C8,1D9,1H8,1S9|full:14:0C6,0H6,1C14,1D14,1S14||||single:3:1S3|single:4:0S4|single:7:0S7|single:10:1C10|single:11:1C11|single:14:0H14|single:16:0J16|||single:17:0J17||||full:3:0C3,0C7,0D7,1C3,1D3|full:6:1C6,1C7,1H6,1S6,1S7|||full:11:0D9,0H11,0S11,1C9,1H11|full:12:0H5,0H9,0S9,1D12,1S12|bomb:4:0C4,0D4,1C4,1H4,1S4||||pair:6:0D6,1D6|pair:9:0C9,1H9|pair:10:1D10,1S10||pair:11:0C11,0D11|pair:12:0C12,0H12|||pair:13:0D13,1H13|bomb:2:0S2,1C2,1H2,1S2"
  ],
  "4": [
    "pilot90-35",
    11,
    3,
    "full:3:0D3,0S2,1D3,1H2,1S3|full:9:0D9,0S9,1C7,1D9,1S7|full:10:0C9,0H9,0S10,1C10,1H10|full:12:0C12,0C3,1C12,1H12,1H3|||full:14:0D14,0S3,1C3,1D14,1H14||||straight:9:0D7,0S8,1C5,1C9,1S6||||full:4:0H4,1C6,1D4,1H4,1H6|full:8:0C8,0D5,0H5,0H8,1D8||||triples:2:0C14,0C2,0D2,0H14,1C2,1S14||||pair:6:0D6,0S6|pair:9:1H9,1S9|pair:14:0S14,1C14|pair:15:0D11,0S11|||bomb:10:0C10,0D10,1H11,1S10|||bomb:13:0C13,0D13,0S13,1H13||||pair:8:0D8,1C8|pair:12:0D12,1D12||||straight:6:0D4,0H2,0H3,0S5,1D6||||single:2:1S2|single:7:1D7|single:10:0H10|single:12:0H12|single:17:1J17||||single:4:0S4|single:10:1D10|single:16:0J16"
  ],
  "6": [
    "pilot90-129",
    14,
    1,
    "full:5:0D2,0S2,0S5,1D5,1H5|full:9:0C9,0D7,0S7,1D9,1S9|full:13:0D5,0S13,1H13,1S13,1S5||||triples:4:0S3,0S4,1C3,1C4,1D3,1D4||||pair:2:1D2,1H2|pair:4:0D4,1H4|pair:7:1C7,1D7|pair:12:0S12,1D12|||pair:13:0C13,1C13|||pair:15:0S14,1C14||||full:7:0C8,0H7,1H7,1S7,1S8||||pair:2:1C2,1S2|pair:3:0D3,0H3|pair:4:0C4,0H4|pair:10:1H10,1S10|pair:12:0C12,0H12|pair:15:0D14,1D14|||bomb:10:0C10,0D10,0S10,1C10,1D10||||single:3:1S3|single:4:1S4|single:6:1D6|single:7:0C7|single:9:0S9|single:10:0H10|single:11:1C11|single:12:1C12|single:16:0J16|single:17:1J17||||pairs:13:0D11,0D12,0S11,1D13,1H12,1H14|bomb:8:0D8,0H8,0S8,1C8,1H8||||pair:5:0C5,1C5|pair:11:1D11,1S11|||pair:13:0D13,0H13"
  ],
  "9": [
    "pilot90-112",
    10,
    0,
    "triples:4:0H4,0S3,0S4,1C4,1D3,1H3|||triples:8:0C7,0D8,0H7,1C7,1D8,1S8||||single:6:0D6|single:8:1C8|single:9:0C9|single:16:0J16|single:17:0J17||||single:3:0H3|single:7:0S7|single:8:0H8|single:9:1H9|single:11:0D11|single:14:1H14|single:16:1J16||||single:7:0D7|single:8:0S8|single:9:1S9|single:12:0C12|single:14:0D14|single:15:0D10|single:17:1J17|bomb:5:0C5,1C5,1H5,1S5||||single:2:0H2|single:9:1D9|single:13:1H13|single:14:0S14|single:15:1D10|bomb:2:0S2,1C2,1H2,1S2|||bomb:9:0D9,0H10,0H9,0S9|flush:12:0C11,0C8,1C10,1C12,1C9||||pair:4:1D4,1S4|pair:6:0S6,1H6||pair:13:0H13,0S13|bomb:6:0C6,0H6,1C6,1S6|bomb:11:0H11,0S11,1H11,1S11||||single:5:0H5|single:15:0C10|||bomb:12:0H12,0S12,1H12,1S12||||straight:8:0D4,0D5,1D6,1H8,1S7|straight:14:0C13,0D12,0S10,1C14,1D11||||pairs:4:0C2,0C3,0C4,0D2,1H4,1S3||||pair:5:0S5,1D5|pair:7:1D7,1H7|pair:13:0D13,1D13|pair:14:0C14,0H14|||pair:3:0D3,1C3||"
  ],
  "18": [
    "pilot90-70",
    7,
    2,
    "straight:8:0S5,1D7,1S4,1S6,1S8|||straight:13:0C10,0S12,1D9,1H11,1H13|bomb:9:0C9,0D9,0S9,1S9||||pair:4:1D4,1H4|pair:9:0H9,1H9|pair:10:0D10,0S10|pair:12:0H12,0H7|pair:14:0D14,1C14|pair:15:1C7,1S7|||bomb:10:0H10,1D10,1H10,1S10||||pair:5:0D5,1C5|pair:13:0C13,1S13|pair:14:0C14,0H14||||triples:3:0H2,0H3,0S2,1C2,1D3,1S3||||straight:8:0C5,0C7,0H4,0S6,1D8|straight:14:0C11,1C10,1C12,1D13,1S14||||pairs:5:0C4,0S3,0S4,1C3,1D5,1H5|bomb:11:0D11,0H11,1C11,1D11|||bomb:8:0D8,0H8,0S8,1C8,1H7||||single:2:1H2|single:8:0C8|single:9:1C9"
  ],
  "22": [
    "pilot90-540",
    9,
    0,
    "pair:8:1H8,1S8|pair:10:0H10,1H10|||pair:12:0D12,1D12|pair:14:0S14,1C14||||pair:7:1C7,1S7|pair:8:1C8,1D8|pair:10:0D10,1D10|pair:14:0C14,0D14|pair:15:0C9,1C9|pair:17:0J17,1J17|bomb:2:0C2,0D2,0H2,0S2,1C2,1D2,1H2||||pair:3:0D3,1S3|pair:4:0D4,1D4|pair:6:0S6,1H6|pair:10:1C10,1S10|pair:12:1C12,1H12|||pair:15:1D9,1S9||||full:5:0C3,0S3,0S5,1D5,1S5|full:6:0C6,0D5,0D6,1H5,1S6|||bomb:4:0C4,0H4,1H4,1S4|bomb:11:0H9,1C11,1H11,1H9|||bomb:13:0D13,0S13,1C13,1S13|||flush:12:0S10,0S11,0S12,0S8,0S9||||pair:8:0C8,0H8||pair:13:0H13,1H13|bomb:11:0C11,0D11,0H11,1D11||||pair:3:1C3,1H3|pair:4:0S4,1C4|||pair:5:0C5,0H5||||single:6:0H6|single:12:1S12|single:14:0H14|||single:16:0J16||||pair:3:0H3,1D3||||single:2:1S2|single:6:1C6|single:7:0C7|single:13:0C13"
  ],
  "29": [
    "pilot90-372",
    10,
    0,
    "full:7:0C7,0H3,1D3,1H7,1S7|full:14:0C3,0D14,0D3,0S14,1S14|bomb:2:0C2,0D2,0H2,1C2||||full:9:0C9,0H9,1C3,1C9,1S3|full:14:0C14,0D4,0H14,1C4,1D14||||triples:6:0C6,0D5,0H5,0H6,1C6,1H5||||full:8:0C8,0D8,0S3,0S8,1H3|||full:12:0H4,1D12,1H12,1S12,1S4|full:13:0C13,0D9,0S13,0S9,1S13|bomb:12:0D12,0H12,0S12,1C12||||full:8:1C5,1C8,1D8,1S5,1S8||||single:4:1D4|single:5:0C5|single:6:1S6|single:7:0D7|single:9:1H9|single:17:1J17||||straight:9:0H8,0S5,1C7,1D6,1D9|||bomb:6:0D6,0H10,0S6,1H6|bomb:11:0D11,0H11,0S11,1C11,1H11||||full:2:0H13,0S2,1D13,1D2,1S2|bomb:15:0C10,0S10,1D10,1S10||||single:5:1D5|single:11:0C11|single:14:1H14|single:15:0D10|single:16:1J16|single:17:0J17|||bomb:7:0H7,0S7,1D7,1H10||||single:8:1H8|single:13:1C13|single:16:0J16|||"
  ],
  "32": [
    "pilot90-97",
    8,
    1,
    "triples:10:0D9,0H9,0S10,0S9,1C10,1S10|||triples:12:0C12,1C11,1C12,1D12,1H11,1S11||||pair:10:0C10,1H10|pair:11:0H11,0S11|pair:12:0H12,1H12|pair:13:0D13,1H13|pair:14:0D14,1S14|pair:17:0J17,1J17|bomb:3:0C3,0D3,0H3,0S3,1S3||||full:2:0C4,0S4,1C2,1H2,1S2|full:5:0C5,0D7,1C5,1D5,1H7|full:9:0D4,1C4,1C9,1H9,1S9|||full:12:0C11,0D11,0D12,0S12,1S12|||full:14:0D10,0H14,1C14,1D10,1H14||||single:5:1H5|single:9:0C9|single:13:1S13|single:14:0S14|single:16:1J16|bomb:2:0D2,0H2,0S2,1D2|bomb:6:0C6,0D6,0H6,0S6|flush:8:0S5,0S8,1S4,1S6,1S7||||pair:3:1C3,1D3|bomb:13:0H13,0S13,1C13,1D13|bomb:15:0C8,0H8,1C8,1D8||||single:3:1H3|single:7:0S7|single:13:0C13|||single:16:0J16|bomb:7:0C7,0H7,1C7,1D7||||pair:4:0H4,1H4|pair:11:1D11,1H8|pair:14:0C14,1D14"
  ],
  "39": [
    "pilot90-514",
    9,
    2,
    "pair:7:1C7,1D7|pair:10:1H10,1S10|pair:11:0D11,1H11|pair:12:0C12,0D12|pair:13:0C13,1H9|pair:14:0C14,0S14|||pair:16:0J16,1J16||||single:2:1H2|single:7:1H7|single:15:1C9||||triples:2:0H14,0S2,1C14,1D14,1D2,1S2|triples:7:0C6,0C7,0H6,0H7,1S6,1S7||||full:8:0C3,0H3,1D8,1H8,1S8|full:12:0C4,0H12,0S12,1D4,1S12|bomb:3:0S3,1D3,1H3,1S3||||pairs:6:0C5,0H4,0S5,1D6,1H6,1S4|bomb:5:0H5,1C5,1D5,1S5||||full:4:0D4,0D7,0S4,0S7,1H4|full:11:0H10,0H11,0S11,1C11,1D10|bomb:8:0D8,0H8,0S8,1C8||||pair:5:0D5,1H5|pair:11:0C11,1S11|pair:13:0S13,1C13|pair:14:1H14,1S14|bomb:10:0C10,0D10,0S10,1C10|bomb:15:0C9,0D9,0H9,0S9||||pair:2:0C2,1C2|pair:6:0D6,1C6|pair:15:1D9,1S9||||single:2:0H2|single:3:0D3|single:8:0C8|single:12:1H12|single:13:0D13|single:14:0D14||||single:2:0D2|single:13:0H13|||single:17:0J17||||single:11:1D11|single:12:1C12"
  ],
  "42": [
    "pilot90-483",
    4,
    3,
    "full:8:0H2,0H8,1C8,1H2,1S8|full:10:0D10,0D7,0H10,1C7,1D10|full:12:0C12,0C7,1D7,1H12,1S12|||full:14:0C14,0D14,0D9,1D14,1S9||||single:6:0C6|single:9:0S9|single:10:0S10|single:14:0H14|single:17:0J17||||single:8:0D8|single:9:1C9|single:11:1H11|single:12:0D12|single:13:1C13|single:14:1H14|single:16:0J16|||single:17:1J17||||single:6:0S6|single:9:1D9|single:12:0H12|single:14:1S14|||single:15:0C4|bomb:2:0C2,0D2,1D2,1S2|bomb:3:0C3,0D3,0S3,1C3|||bomb:5:0C5,0D5,0S5,1D5|flush:9:0H7,0H9,1H5,1H6,1H8||||single:2:0S2|single:6:0D6|single:9:0C9|single:11:0C11|single:15:1D4|single:16:1J16|bomb:11:0H4,0S11,1D11,1S11||||pair:6:1C6,1D6||pair:13:0D13,1H13|pair:14:0S14,1C14|pair:15:0S4,1S4||||pair:10:1H10,1S10|||pair:11:0D11,1C11|bomb:13:0C13,0H13,0S13,1D13||||single:3:1D3|single:12:1D12|single:13:1S13|single:15:1C4||||pairs:8:0C8,0H6,0S7,1D8,1S6,1S7||||full:5:0H3,0H5,1C5,1S3,1S5||||pair:10:0C10,1C10|||"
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
// 从完全相同的公开行动分叉，只改变争权的这一步。
function run(key,old=false){
  let s=at(key);
  const seat=s.turn,side=seat%2,path=[];
  while(!s.over){
    const w=(s.turn%2!==side||old&&!path.length)?{teamFinish:0}:{};
    const a=pick(s,w).action;
    path.push(a);s=G.apply(s,a);
    assert(path.length<150);
  }
  return {path,seat,finish:s.finish,score:s.result.upgrade*(s.result.team===side?1:-1)};
}
test('先领对 Q，单张 2 收尾，搭档第二个走完',()=>{
  const s=at(42),d=pick(s);
  assert.equal(d.rule,'pairRelay');assert.equal(d.action.move.type,'pair');
  assert.equal(pick(s,{teamFinish:0}).action.move.main,2);
  assert.deepEqual(run(42).finish,[s.turn,(s.turn+2)%4]);
  assert.equal(run(42,true).score,2);
});
test('搭档报单，先保护自己的两对，避免下家抢单后直接领三张',()=>{
  const s=at(29),d=pick(s);
  assert.equal(d.rule,'takeLead');assert.equal(d.action.move.type,'pair');assert.equal(d.action.move.main,11);
  assert.equal(run(29).finish[0],s.turn);assert.equal(run(29,true).score,-1);
});
test('给搭档接 K 的机会，A 留到下一次回手',()=>{
  const s=at(22),d=pick(s);
  assert.equal(d.rule,'keepHigh');assert.equal(d.action.kind,'pass');
  assert.equal(pick(s,{pairGuard:0}).action.move.main,14);
  const q=run(22);
  assert.equal(q.path[105-78].move.main,14);
  assert.deepEqual(q.finish,[(s.turn+2)%4,s.turn]);
});
test('保留最后一组 K 炸，搭档先走后再截，对 6 收尾',()=>{
  const s=at(1),d=pick(s),early=pick(s,{pairGuard:0}).action;
  assert.equal(d.rule,'keepGuard');assert.equal(d.action.kind,'pass');
  assert.equal(early.move.type,'bomb');assert.equal(early.move.main,13);
  const q=run(1);
  assert.equal(q.path[68-51].move.key,early.move.key);assert.equal(q.score,3);
  assert.equal(run(1,true).score,2);
});
test('搭档小王走完后被大王盖住，四个 9 立即接回',()=>{
  const q=run(6);
  assert.equal(q.path[0].kind,'pass');
  assert.equal(q.path[69-63].move.main,16);
  assert.equal(q.path[70-63].move.main,17);
  assert.equal(q.path[71-63].move.type,'bomb');assert.equal(q.path[71-63].move.main,9);
  assert.equal(q.score,3);
});
test('搭档已头游，K 足以争权，留大王接回争双上',()=>{
  const s=at(39),d=pick(s);
  assert.equal(d.rule,'secondSeat');assert.equal(d.action.move.main,13);
  assert.equal(run(39).score,3);assert.equal(run(39,true).score,1);
});
test('对手已拿头游时仍争二游，保留 A 接 K',()=>{
  const s=at(9),d=pick(s);
  assert.equal(d.rule,'stopSweep');assert.equal(d.action.move.main,2);
  assert.equal(run(9).score,-1);assert.equal(run(9,true).score,-3);
});
test('短残局可让对手的对 A 过，留住级牌对 8',()=>{
  const s=at(32),d=pick(s);
  assert.equal(d.rule,'letMate');assert.equal(d.action.kind,'pass');
  assert.equal(pick(s,{pairSearch:0}).action.move.main,8);
});
test('看不到的牌重新分配，不影响出牌、说明和计划，公开信息缺失时回退',()=>{
  for(const key of Object.keys(logs)){
    const s=at(key),q=G.clone(s),pool=q.hands.filter((_,i)=>i!==q.turn).flat().reverse();
    q.hands.forEach((h,i)=>{if(i!==q.turn)q.hands[i]=pool.splice(0,h.length)});
    assert.deepEqual(pick(s),pick(q));assert.deepEqual(pick(s),pick(s));
    q.played.pop();assert.deepEqual(pick(q),pick(q,{teamFinish:0}));
  }
});
test('搭档还剩三张时不再直接过牌等接，保留小王并用 A 跟单',()=>{
  const s=at(18),d=pick(s),o=G.observe(s);
  assert.equal(o.counts[(s.turn+2)%4],3);
  assert.equal(d.action.move.type,'single');assert.equal(d.action.move.main,14);
  assert(o.hand.some(c=>c.r===16));assert.equal(run(18).score,3);
});
