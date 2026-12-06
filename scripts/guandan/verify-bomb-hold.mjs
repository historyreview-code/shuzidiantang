// 回归测试：机器领出时不得把同点数 ≥4 张的炸弹拆成普通牌型（钢板/三带二/连对等）。
// 背景：2026-12-06 线上反馈“手里有5个2，机器却出三个A和三个2”，root cause 是 reserveBomb 只在跟牌时生效。
// 用法：node scripts/guandan/verify-bomb-hold.mjs
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const G=require('../../public/games/guandan/engine.js');
const deck=G.deck();
const byRank=r=>deck.filter(c=>c.r===r);
function buildHand(twos){
  const used=new Set(), hand=[];
  const take=pred=>{const c=deck.find(x=>!used.has(x.id)&&pred(x));used.add(c.id);hand.push(c);return c;};
  for(let i=0;i<3;i++)take(c=>c.r===14);            // AAA
  for(let i=0;i<twos;i++)take(c=>c.r===2&&!(c.s==='H'&&c.r===6)); // 2 的张数（避开级牌红桃6）
  for(const c of deck){if(hand.length>=27)break;if(!used.has(c.id)&&c.r!==2&&c.r!==14){used.add(c.id);hand.push(c);}}
  return hand;
}
function deals(twos){
  const seat0=buildHand(twos), used=new Set(seat0.map(c=>c.id));
  const rest=deck.filter(c=>!used.has(c.id));
  const hands=[seat0,rest.slice(0,27),rest.slice(27,54),rest.slice(54,81)];
  return hands;
}
function splitsBomb(s,seat,action){
  if(!action||action.kind!=='play')return false;
  const hand=s.hands[seat], all={};
  for(const c of hand)all[c.r]=(all[c.r]||0)+1;
  const used={};
  for(const id of action.move.ids){const r=G.INDEX[id].r;used[r]=(used[r]||0)+1;}
  for(const [r,u] of Object.entries(used)){
    const n=all[r]||0, rr=+r;
    if(rr>=16||n<4)continue;
    if(rr===s.level){const natN=hand.filter(c=>c.r===rr&&!(c.s==='H'&&c.r===s.level)).length;if(natN<3)continue;}
    if(u>0&&u<4&&n-u>0)return true;
  }
  return false;
}
let failed=0;
for(const twos of [4,5,6]){
  const start=G.makeStart(deals(twos),6,0,'bomb-hold-check','full');
  const s=G.initial(start);
  const action=G.choose(s,0);
  const bad=splitsBomb(s,0,action);
  const desc=action.kind==='pass'?'过牌':G.describe(action.move);
  console.log(`手上 ${twos} 张 2 → 机器选择：${desc} ${bad?'❌ 拆了炸弹':'✅ 未拆炸弹'}`);
  if(bad)failed++;
}
// 规则口径不变：AAA222 仍是合法钢板（A 可作 1）
const ids=['0S14','1H14','1S14','0S2','1H2','1S2'].map(id=>G.INDEX[id]);
const legal=G.classify(ids,6).map(m=>m.type);
console.log('AAA222 分类 =',legal.join(',')||'非法',legal.includes('triples')?'✅':'❌');
if(!legal.includes('triples'))failed++;
if(failed){console.error('FAIL',failed);process.exit(1);}
console.log('PASS');
