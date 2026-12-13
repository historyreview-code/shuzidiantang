// node --test scripts/guandan/verify-tempo.mjs
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';
const G=createRequire(import.meta.url)('../../public/games/guandan/engine.js');
// 用固定动作回到原决策点，避免引用将来版本可能改变的出牌顺序。
const logs={
  "0": "pairs:5:0H2,0H3,0H4,0S4,1C5,1D3|||pairs:8:0C8,0D7,1C6,1D6,1D8,1S7|pairs:14:0C14,0D12,0H12,0H14,1C13,1H13||||single:9:0C9|single:10:1S10|single:13:0C13|single:14:1S14|single:17:0J17||||single:10:1C10|single:13:0D13|single:14:1C14|single:16:0J16|bomb:8:0H8,0S8,1C8,1S8|bomb:14:0D14,0S14,1D14,1H14||||pair:7:0C7,1C7|pair:9:0S9,1H9|pair:12:1C12,1H12||||triple:4:0C4,1C4,1D4|triple:11:1C11,1D11,1H11|triple:15:0C2,0S2,1S2|bomb:10:0C10,0D10,0H10,0S10||||single:9:1C9|single:13:0S13|||single:16:1J16||||single:8:0D8|single:9:0H9|||single:17:1J17|bomb:5:0D5,0H5,1D5,1S5|||bomb:6:0C6,0H6,1H6,1S6||||single:5:0C5|single:7:0S7|||single:12:0C12|single:15:0D2||||single:3:1S3|||single:12:1S12|single:15:1C2||||single:8:1H8|||single:15:1D2|||bomb:3:0C3,0D3,0S3,1C3|bomb:7:0H7,1D7,1H2,1H7||||single:3:1H3|single:11:0D11|single:12:0S12|single:13:0H13||||triple:4:0D4,1H4,1S4||||straight:13:0D9,0H11,1D10,1D12,1D13",
  "2": "pairs:5:0D4,0D5,0H3,0S5,1D3,1H4|pairs:11:0H11,0S10,0S9,1C11,1D9,1S10|pairs:12:0C11,0D10,0D11,0D12,1H2,1S12||||pair:3:0C3,0D3|pair:4:0C4,1S4|pair:10:0C10,1H10|pair:13:0C13,1C13|pair:14:0D14,1H14||||straight:7:0C5,0C6,0H4,1C7,1S3||||full:8:0C8,0C9,0D8,1C9,1H8|full:9:0C7,0D9,0H9,1D7,1H9|bomb:6:0D6,1D6,1H6,1S6||||single:8:0H8|single:12:0H12|single:14:0S14|kings:99:0J16,0J17,1J16,1J17||||full:6:0H5,0H6,0S6,1C5,1C6|bomb:14:0C14,1C14,1D14,1S14||||single:7:0D7|single:14:0H14|bomb:13:0D13,0H13,0S13,1D13||||single:11:1H11|single:15:0D2||||full:10:0H10,0S3,1C10,1D10,1H3||||pair:11:0S11,1S11",
  "4": "full:6:0S5,0S6,1C5,1C6,1S6|full:10:0D6,0H10,1C10,1D6,1S10|full:11:0C11,0C5,1D11,1H11,1S5||||pair:9:0C9,0H9|pair:10:0D10,1D10|pair:14:0H14,1D14|pair:16:0J16,1J16||||full:3:0D3,0D4,0S3,1H3,1H4|||full:7:0D7,0H3,0S7,1C3,1D7|||bomb:4:0C4,0H4,1D4,1S4||||pair:5:0D5,1D5|pair:9:0S9,1H9|pair:13:0S13,1H13|pair:14:1H14,1S14|||bomb:8:0D8,0S8,1C8,1H8|flush:10:0C10,0C6,0C8,1C7,1C9||||single:4:0S4|single:6:1H6|single:8:1D8|single:11:0D11|single:12:1C12|single:14:0D14|single:15:0D2|single:17:1J17||||single:7:1H7|single:8:1S8|single:9:0D9|single:13:0D13|single:14:0C14|single:15:1S2|single:17:0J17||||single:8:0H8|single:13:0H13|single:14:0S14|||single:15:0S2|||bomb:12:0C12,0S12,1D12,1H12||||single:9:1S9|single:15:0C2|||bomb:7:0C7,0H7,1H2,1S7||||pair:11:0H11,1C11|",
  "24": "straight:5:0C3,0H4,0S5,1C14,1D2|straight:10:0C6,0D10,0S8,1D9,1S7|straight:11:0C10,0D7,0D8,1D11,1S9|||straight:13:0C12,0D11,0D9,1C10,1C13|straight:14:0D14,0H2,0S13,1H10,1S11||||straight:7:0C4,0C7,0H5,0S3,1S6|bomb:4:0D4,1C4,1H4,1S4||||triples:8:0C8,0H8,0S7,1C7,1D7,1D8||||single:5:1D5|single:10:1S10|single:13:0C13|single:14:0H14|single:16:1J16|||single:17:0J17|bomb:3:0H3,1C3,1D3,1H3|bomb:13:0D13,0H13,1D13,1H13||||full:6:0H6,0H7,0S6,1C6,1H7|full:11:0C11,0H11,1C11,1H12,1S12|||full:12:0S11,0S12,1C12,1D12,1H11|full:14:0C14,0C5,0D5,0S14,1H14|||bomb:9:0C9,0H9,0S9,1C9,1H9||||single:4:1D4|single:5:1H5|single:6:0D6|single:15:0D2|||single:16:0J16||||single:5:1C5|single:15:0S2|||single:17:1J17||||full:15:0C2,1C2,1C8,1S2,1S8||||single:6:1D6|single:14:1D14||",
  "39": "triple:8:0D8,0H8,1H8|||triple:13:1C13,1D13,1S13|triple:14:0D14,0S14,1S14|||triple:15:0C2,0D2,0S2||||full:5:0C5,1C4,1C5,1H5,1S4|||full:10:0C9,0S10,1H10,1H9,1S10||||pair:14:0C14,1D14||||single:12:1D12|single:14:1C14|single:15:1S2|single:16:0J16|single:17:0J17||||single:13:0H13|single:14:1H14|||single:16:1J16|bomb:9:0D9,0H9,0S9,1C9|flush:9:0H2,0S7,1H2,1S5,1S9||||single:9:1D9|single:13:0C13|single:17:1J17||||single:5:0D5|single:8:0S8|bomb:12:0S12,1C12,1H12,1S12|bomb:6:0C6,0D6,0H6,1C6,1S6||||straight:6:0D3,0H5,0S6,1C2,1D4|bomb:4:0C4,0D4,0S4,1H4|bomb:7:0D7,0H7,1D7,1H7,1S7|||bomb:11:0D11,0H11,0S11,1C11,1D11,1S11||||single:6:1H6|single:11:0C11|single:13:0D13|bomb:10:0C10,0D10,0H10,1C10||||full:8:0C8,0H3,1C3,1D8,1S8||"
};
function at(i,step){
  let s=G.initial(G.deal('gd87-verify-'+i,2,0));
  for(const key of logs[i].split('|').slice(0,step)){
    if(!key){s=G.apply(s,{kind:'pass'});continue;}
    const [type,value,ids]=key.split(':');
    const move=G.classify(ids.split(',').map(id=>G.INDEX[id]),s.level).find(x=>x.type===type&&x.power===+value);
    s=G.apply(s,{kind:'play',move});
  }
  assert.equal(s.step,step);
  return s;
}
const decide=(s,w={})=>G.decide(G.observe(s),{...G.WEIGHTS,...w});
test('可同型跟牌时保留最后一次拦截机会',()=>{
  const s=at(0,33),d=decide(s);
  assert.equal(d.rule,'holdLast');assert.equal(d.action.move.type,'triple');
  assert.equal(d.row.usedWild,0);assert.equal(d.row.strategy.bombsAfter,1);
  assert.equal(d.row.bombGroups[0].main,3);
  assert(G.bombTier(decide(s,{plainReply:0,waitBomb:0}).action.move)>0);
});
test('对手尚有十七张时留炸，情况改变后同一组实体牌可再出',()=>{
  const s=at(0,43),d=decide(s),now=decide(s,{waitBomb:0}),later=at(0,51);
  assert.equal(s.hands[s.trick.seat].length,17);
  assert.equal(d.rule,'waitBomb');assert.equal(d.action.kind,'pass');
  assert.equal(now.action.move.main,5);assert.equal(s.turn,later.turn);
  assert.equal(decide(later).action.move.key,now.action.move.key);
});
test('出牌次序决定搭档还能否接手，换掉未知底牌不改变决定',()=>{
  const s=at(0,43),d=decide(s),q=G.clone(s);
  assert.match(d.reason,/搭档本轮还有接牌机会/);
  [q.hands[0],q.hands[1]]=[q.hands[0].slice(),q.hands[1].slice()];
  [q.hands[0][0],q.hands[1][0]]=[q.hands[1][0],q.hands[0][0]];
  assert.deepEqual(decide(q),d);
  const late=at(0,45);
  assert.equal(decide(late).rule,'waitBomb');
  assert.doesNotMatch(decide(late).reason,/搭档本轮还有接牌机会/);
});
test('对手剩六张且可能一手走，主动切断下一轮首出',()=>{
  const s=at(39,72),d=decide(s);
  assert.equal(G.readSeats(G.observe(s)).seats[s.trick.seat].count,6);
  assert.equal(d.rule,'cutOff');assert(G.bombTier(d.action.move)>0);
  assert.equal(decide(s,{interrupt:0}).action.kind,'pass');
});
test('搭档领牌时有两手收尾路线可接力',()=>{
  const s=at(4,77),d=decide(s);
  assert.equal(s.turn%2,s.trick.seat%2);assert.equal(d.rule,'relay');
  assert.equal(d.action.move.main,12);assert.equal(d.row.remainingTurns,1);
  assert.equal(decide(s,{teamRelay:0}).action.kind,'pass');
  assert(G.classify(G.apply(s,d.action).hands[s.turn],s.level).some(m=>m.type==='pair'));
});
test('短残局保住自然顺子，先走长牌',()=>{
  const s=at(0,97),d=decide(s);
  assert.equal(d.rule,'longLead');assert.equal(d.action.move.type,'straight');
  assert.equal(decide(s,{leadLong:0}).action.move.type,'single');
});
test('比较控牌和余手，保住下一手结构',()=>{
  const s=at(2,52),d=decide(s),prior=decide(s,{exitMargin:0});
  assert.equal(d.rule,'route');assert(d.row.remainingTurns<prior.row.remainingTurns);
  assert.equal(d.action.move.type,'pair');assert.equal(d.action.move.main,2);
  const end=at(24,70),short=decide(end);
  assert.equal(short.rule,'cutTurns');assert.equal(short.action.move.type,'full');
  assert(short.row.remainingTurns<decide(end,{leadLong:0}).row.remainingTurns);
});
