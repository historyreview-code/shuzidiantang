(function (root) {
  'use strict';
  const VERSION = 'guandan-single-v1';
  const SUITS = ['S', 'H', 'C', 'D'];
  const SYMBOLS = {S:'♠',H:'♥',C:'♣',D:'♦',J:'★'};
  const RANKS = {11:'J',12:'Q',13:'K',14:'A',16:'小王',17:'大王'};
  const TYPES = {single:'单张',pair:'对子',triple:'三张',full:'三带二',straight:'顺子',pairs:'三连对',triples:'钢板',bomb:'炸弹',flush:'同花顺',kings:'四王炸'};
  const clone = x => JSON.parse(JSON.stringify(x));
  const rankName = r => RANKS[r] || String(r);
  const name = c => c.r >= 16 ? rankName(c.r) : SYMBOLS[c.s]+rankName(c.r);
  const wild = (c,l) => c.s==='H' && c.r===l;
  const power = (r,l) => r>=16?r:r===l?15:r;
  function deck() {
    const d=[];
    for(let copy=0;copy<2;copy++) {
      for(const s of SUITS) for(let r=2;r<=14;r++) d.push({id:`${copy}${s}${r}`,r,s});
      for(const r of [16,17]) d.push({id:`${copy}J${r}`,r,s:'J'});
    }
    return d;
  }
  const DECK = deck(), INDEX = Object.fromEntries(DECK.map(c=>[c.id,c]));
  const sort = (cards,l) => [...cards].sort((a,b)=>power(b.r,l)-power(a.r,l)||SUITS.indexOf(a.s)-SUITS.indexOf(b.s)||a.id.localeCompare(b.id));
  function random(seed) {
    let x=2166136261;
    for(const c of String(seed)) x=Math.imul(x^c.charCodeAt(0),16777619);
    return () => {x+=0x6D2B79F5;let t=x;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};
  }
  function deal(seed,level=2,lead=0) {
    const d=deck(),rng=random(seed);
    for(let i=d.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[d[i],d[j]]=[d[j],d[i]];}
    return makeStart(Array.from({length:4},(_,p)=>sort(d.slice(p*27,p*27+27),level)),level,lead,seed,'full');
  }
  function makeStart(hands,level=2,lead=0,seed='scenario',kind='scenario') {
    if(!['full','scenario'].includes(kind)) throw Error('未知牌局类型');
    if(!Number.isInteger(level)||level<2||level>14) throw Error('级牌必须在 2 到 A 之间');
    if(!Number.isInteger(lead)||lead<0||lead>3) throw Error('首发座位无效');
    if(!Array.isArray(hands)||hands.length!==4||hands.some(h=>!Array.isArray(h)||h.length<1||h.length>27)) throw Error('四家起手牌需要各有 1～27 张');
    const all=hands.flat();
    if(new Set(all.map(c=>c.id)).size!==all.length) throw Error('存在重复牌张');
    if(all.some(c=>!INDEX[c.id]||INDEX[c.id].r!==c.r||INDEX[c.id].s!==c.s)) throw Error('牌张编号或属性不合法');
    if(kind==='full'&&(all.length!==108||hands.some(h=>h.length!==27))) throw Error('完整牌局必须每家 27 张');
    return {rules:VERSION,playRules:2,kind,seed:String(seed).slice(0,80),level,lead,hands:clone(hands)};
  }
  function initial(start) {
    const valid=makeStart(start.hands,start.level,start.lead,start.seed,start.kind);
    return {level:valid.level,hands:valid.hands,turn:valid.lead,trick:null,passed:[],finish:[],over:false,result:null,step:0,played:[],lastActions:[null,null,null,null],history:[],leadReason:'练习首发'};
  }
  // 可选：带进贡/还贡的开局。旧口径 initial(start) 保持不变。
  // prevFinish 为上局名次 [头游,二游,三游,末游]；backPick 可注入还贡策略。
  function initialWithTribute(start, prevFinish, backPick) {
    const T = root.GuandanTribute;
    if (!T) throw Error('缺少贡还模块');
    const base = initial(start);
    const res = T.resolve(base.hands.map(h => h.map(c => ({...c}))), base.level, prevFinish, backPick);
    base.hands = res.hands.map(h => h.map(c => G_copy(c)));
    base.turn = res.lead;
    base.tribute = res.anti ? [{kind: 'anti', seats: res.anti}] : [...(res.gives || []), ...res.records];
    base.leadReason = res.anti ? '抗贡成功，头游先出' : '进贡还贡完成';
    return base;
  }
  function G_copy(c) { return {id: c.id, r: c.r, s: c.s}; }
  function sequences(length) {
    const out=[[14,...Array.from({length:length-1},(_,i)=>i+2)]];
    for(let r=2;r<=15-length;r++) out.push(Array.from({length},(_,i)=>r+i));
    return out;
  }
  function move(type,cards,p,assign=[],main=null) {
    const ids=cards.map(c=>c.id).sort();
    return {type,ids,power:p,main,assign,key:`${type}:${p}:${ids.join(',')}`};
  }
  // Pattern matching uses card identities, not all 2^27 subsets. AI enumeration
  // keeps one suit selection per pattern; classify() still accepts every valid selection.
  function enumerate(hand,level,exact=false) {
    const out=[],seen=new Set(),ws=hand.filter(c=>wild(c,level)),naturals=hand.filter(c=>!wild(c,level));
    const add=m=>{if(exact&&(m.ids.length!==hand.length||m.ids.some(id=>!hand.some(c=>c.id===id))))return;if(!seen.has(m.key)){seen.add(m.key);out.push(m);}};
    if(!exact||hand.length===1) for(const c of hand)add(move('single',[c],power(c.r,level),[],c.r));
    function pattern(type,requirements,p,main) {
      const total=requirements.reduce((s,g)=>s+g.n,0);
      if(total>hand.length||(exact&&total!==hand.length))return;
      function fill(i,chosen,usedWild,assign) {
        if(i===requirements.length){add(move(type,chosen,p,assign,main));return;}
        const g=requirements[i],pool=naturals.filter(c=>c.r===g.r&&(!g.s||c.s===g.s));
        const min=Math.max(0,g.n-pool.length),max=g.r>=16?0:Math.min(g.n,ws.length-usedWild);
        for(let use=min;use<=max;use++) {
          const take=g.n-use;
          if(pool.length<take)continue;
          const chosenWild=ws.slice(usedWild,usedWild+use);
          fill(i+1,[...chosen,...pool.slice(0,take),...chosenWild],usedWild+use,[...assign,...chosenWild.map(c=>({id:c.id,r:g.r,s:g.s||c.s}))]);
        }
      }
      fill(0,[],0,[]);
    }
    for(let r=2;r<=17;r++) {
      if(r===15)continue;
      pattern('pair',[{r,n:2}],power(r,level),r);
      if(r<=14) {
        pattern('triple',[{r,n:3}],power(r,level),r);
        for(let n=4;n<=10;n++)pattern('bomb',[{r,n}],power(r,level),r);
        if(!exact||hand.length===5)for(let q=2;q<=17;q++)if(q!==15&&q!==r)pattern('full',[{r,n:3},{r:q,n:2}],power(r,level),r);
      }
    }
    for(const seq of sequences(5)) {
      const p=seq[seq.length-1];
      pattern('straight',seq.map(r=>({r,n:1})),p,p);
      for(const s of SUITS)pattern('flush',seq.map(r=>({r,n:1,s})),p,p);
    }
    for(const seq of sequences(3))pattern('pairs',seq.map(r=>({r,n:2})),seq[2],seq[2]);
    for(const seq of sequences(2))pattern('triples',seq.map(r=>({r,n:3})),seq[1],seq[1]);
    const kings=hand.filter(c=>c.r>=16);
    if(kings.length===4)add(move('kings',kings,99,[],17));
    return out;
  }
  // One minimum-substitution selection per suit and five-rank window.
  function findStraightFlushes(hand,level,table=null){
    const result=[],ws=hand.filter(c=>wild(c,level)).sort((a,b)=>a.id.localeCompare(b.id));
    for(const suit of SUITS)for(const ranks of sequences(5)){
      const chosen=[],missing=[];
      for(const r of ranks){const card=hand.filter(c=>c.s===suit&&c.r===r).sort((a,b)=>a.id.localeCompare(b.id))[0];if(card)chosen.push(card);else missing.push(r);}
      const available=ws.filter(c=>!chosen.some(n=>n.id===c.id));
      if(missing.length>available.length)continue;
      chosen.push(...available.slice(0,missing.length));
      const candidate=enumerate(chosen,level,true).find(m=>m.type==='flush'&&m.main===ranks.at(-1));
      if(!candidate)continue;
      const replacements=candidate.assign.filter(a=>a.r!==INDEX[a.id].r||a.s!==INDEX[a.id].s);
      result.push({suit,ranks,move:candidate,replacements,natural:replacements.length===0,playable:beats(candidate,table)});
    }
    return result.sort((a,b)=>a.replacements.length-b.replacements.length||b.move.power-a.move.power||SUITS.indexOf(a.suit)-SUITS.indexOf(b.suit));
  }
  // 桌面展示顺序：按牌型分组（顺子按顺序、三带二三张在前、对子成对、配牌放到替代位置）
  function displayIds(m,level) {
    if(!m||!Array.isArray(m.ids))return [];
    const eff=id=>{
      const a=(m.assign||[]).find(x=>x.id===id);
      const c=INDEX[id];
      return a?{r:a.r,s:a.s||c.s,id}:{r:c.r,s:c.s,id};
    };
    const cards=m.ids.map(eff);
    const byRankSuit=(a,b)=>a.r-b.r||SUITS.indexOf(a.s)-SUITS.indexOf(b.s);
    if(m.type==='straight'||m.type==='flush')return cards.sort(byRankSuit).map(c=>c.id);
    if(m.type==='full'){
      const tripleRank=m.main;
      const tri=cards.filter(c=>c.r===tripleRank),pair=cards.filter(c=>c.r!==tripleRank);
      return [...tri.sort(byRankSuit),...pair.sort(byRankSuit)].map(c=>c.id);
    }
    if(m.type==='pairs'||m.type==='triples'){
      const groups={};
      for(const c of cards)(groups[c.r]=groups[c.r]||[]).push(c);
      return Object.keys(groups).map(Number).sort((a,b)=>a-b).flatMap(r=>groups[r].sort(byRankSuit)).map(c=>c.id);
    }
    return cards.sort(byRankSuit).map(c=>c.id);
  }
  const classify=(cards,level)=>enumerate(cards,level,true);
  const bombTier=m=>m.type==='kings'?10000:m.type==='flush'?550:m.type==='bomb'?(m.ids.length>=6?600+m.ids.length*30:m.ids.length===5?500:400)+m.power:0;
  // 民间口径的“大牌”：单/对/三张只有级牌与大小王算；三带二 10 以上算；同花顺与炸弹算；K 及以下不算大牌
  const bigRank=(r,level)=>r===level||r>=16;
  const bigPlay=(m,level)=>{
    if(!m)return false;
    if(bombTier(m)>0)return true;
    if(m.type==='full')return m.power>=10;
    if(['single','pair','triple'].includes(m.type))return m.ids.every(id=>bigRank(INDEX[id].r,level));
    return false;
  };
  function beats(a,b) {
    if(!b)return true;
    const ta=bombTier(a),tb=bombTier(b);
    if(ta||tb)return ta>tb||(ta===tb&&a.type==='flush'&&b.type==='flush'&&a.power>b.power);
    return a.type===b.type&&a.ids.length===b.ids.length&&a.power>b.power;
  }
  function describe(m) {
    if(!m)return '过牌';
    const label=TYPES[m.type];
    if(m.type==='kings')return label;
    if(m.type==='bomb')return `${m.ids.length} 张 ${rankName(m.main)} 炸弹`;
    if(['straight','flush','pairs','triples'].includes(m.type))return `${label} · ${rankName(m.main)} 收尾`;
    return `${label} · ${rankName(m.main)}`;
  }
  function nextActive(s,from) {for(let d=1;d<=4;d++){const p=(from+d)%4;if(s.hands[p].length)return p;}return -1;}
  // 实战共用同一条限制。旧牌谱中的历史动作仍可按原规则重放。
  function legalMove(m,handSize,level,table=null){
    return !!m && beats(m,table) &&
      !(handSize>1 && m.type==='single' && wild(INDEX[m.ids[0]],level));
  }
  function responses(hand,level,table=null){
    return enumerate(hand,level).filter(m=>legalMove(m,hand.length,level,table));
  }
  function apply(state,action){return transition(state,action,false);}
  function transition(state,action,legacyReplay) {
    if(state.over)throw Error('本副已经结束');
    const s=clone(state),p=s.turn;
    if(action.seat!==undefined&&action.seat!==p)throw Error('行动顺序不正确');
    s.step++;
    if(action.kind==='pass') {
      if(!s.trick)throw Error('领出时不能过牌');
      s.passed.push(p);s.lastActions[p]={kind:'pass',step:s.step};(s.history=s.history||[]).push({seat:p,kind:'pass'});
      const pending=s.hands.map((h,i)=>h.length&&i!==s.trick.seat&&!s.passed.includes(i)).some(Boolean);
      if(!pending) {
        const owner=s.trick.seat,partner=(owner+2)%4;
        s.turn=s.hands[owner].length?owner:s.hands[partner].length?partner:nextActive(s,owner);
        s.leadReason=s.turn===owner?'上轮最大者领出':s.turn===partner?'搭档出完，本轮无人再压，借风领出':'转交仍在场玩家';
        s.trick=null;s.passed=[];
      } else s.turn=nextActive(s,p);
      return s;
    }
    if(action.kind!=='play'||!action.move||!Array.isArray(action.move.ids))throw Error('无效动作');
    const ids=action.move.ids;
    if(new Set(ids).size!==ids.length)throw Error('同一张牌不能重复使用');
    const cards=ids.map(id=>s.hands[p].find(c=>c.id===id));
    if(cards.some(c=>!c))throw Error('所选牌不在当前手中');
    const legal=classify(cards,s.level).find(m=>m.type===action.move.type&&m.power===action.move.power&&beats(m,s.trick?.move));
    if(!legal)throw Error('牌型不合法，或不能压过桌面的牌');
    if(!legacyReplay&&!legalMove(legal,s.hands[p].length,s.level,s.trick?.move))throw Error('红心级牌只能在最后一张时单出');
    s.hands[p]=s.hands[p].filter(c=>!ids.includes(c.id));
    s.played.push(...cards);s.trick={seat:p,move:legal};s.passed=[];
    s.lastActions[p]={kind:'play',move:legal,step:s.step};(s.history=s.history||[]).push({seat:p,kind:'play',type:legal.type,size:legal.ids.length,power:legal.power});
    if(!s.hands[p].length)s.finish.push(p);
    if(s.finish.length>=2&&s.finish[0]%2===s.finish[1]%2) {
      s.over=true;s.result={team:s.finish[0]%2,upgrade:3,doubleDown:true};
    } else if(s.finish.length===3) {
      s.finish.push(s.hands.findIndex(h=>h.length));s.over=true;
      s.result={team:s.finish[0]%2,upgrade:s.finish.indexOf((s.finish[0]+2)%4)===2?2:1,doubleDown:false};
    }
    if(!s.over)s.turn=nextActive(s,p);
    return s;
  }
  function observe(s,seat=s.turn) {
    return {level:s.level,seat,hand:clone(s.hands[seat]),counts:s.hands.map(h=>h.length),trick:clone(s.trick),finish:[...s.finish],played:clone(s.played),history:(s.history||[]).slice(),step:s.step};
  }
  function structure(hand,level) {
    const counts={};for(const c of hand)if(!wild(c,level))counts[c.r]=(counts[c.r]||0)+1;
    return {singles:Object.entries(counts).filter(([,n])=>n===1).map(([r])=>+r),pairs:Object.values(counts).filter(n=>n===2).length,triples:Object.values(counts).filter(n=>n===3).length,bombs:Object.values(counts).filter(n=>n>=4).length,wilds:hand.filter(c=>wild(c,level)).length,counts};
  }
  const STRATEGY_VERSION='team-plan-v9.2';
  // V9.0 按双方剩余牌数比较先走、接力、留大牌护送与借风。
  // V8.9 残局先找连续出清路线，再比较当轮拦截和下一次接手。
  // V8.8 留出互不重叠的炸弹，比较直接跟牌、争权后领副牌和过牌。
  // V8.7 按本轮行动顺序选择暂缓用炸、同型跟牌和短残局交棒。
  // V8.6 用本局公开出牌推测各席的牌型，比较抢牌权、留炸和交棒。
  // V8.5 对同一组手牌重新计算可并存的炸弹，结合出牌次序保护搭档的收尾机会。
  // V8.4 跟中档牌时仍优先低成本接牌，允许比较抢回牌权与过牌。
  // 残局不再强制先领大组，先核对能否整手保留炸弹或一次出完余牌。
  // team-plan-v8.2: 2026-11-07 修复 2026-10-27 引入的回归——打分里的结构/炸弹惩罚
  // (拆炸弹/拆组/炸弹消耗/拆同花顺) 因分号截断从未生效；修复后 1200 副新种子 δ=+0.085
  // (CI [0.029,0.137], |δ|>MDE)，heldout δ=+0.194、confirm δ=+0.173，方向一致。
  // team-plan-v8.1: 2026-11-06 组牌原则修复——残局「先走小单张」不再拆同点数对子/三张/炸弹，
  // 也不再拆炸弹/同花顺或烧配牌；只走真·散单张。原始打分（三张7 218 vs 单7 49）不变，仅去掉误伤。
  // Hand-set weights, exposed so tuning can be measured instead of guessed.
  // Every value equals the pre-tuning constant; `analyse()` without arguments is unchanged.
  // team-plan-v7: adds 牌权/顺牌经济学 (takeLead=50, shedLead=50): following a trick to shed and
  // leading weak/mid cards early are goals; verified dev validation +0.375, heldout swap +0.163,
  // confirm swap +0.175 (CI [+0.004,+0.331]), duel +0.254.
  // team-plan-v6: adds 大牌经济学 (control singles are currency, not ordinary cards) and keeps
  // the v5 weights. Evidence: dev search +0.275, dev[20,40) +0.275, heldout 120 swap +0.079 /
  // duel +0.163, confirm 120 swap +0.046 / duel +0.133 - positive in six independent holds,
  // but confirm CIs cross zero, so this is "no worse + fixes a visible flaw", not a proven gain.
  // team-plan-v5 weights. Eight values were tuned with lab-js/search-weights.mjs on
  // gb-bench-v3 dev[0,20) and accepted only after reproducing on dev[20,40), heldout 120
  // and confirm 120 (swap +0.28, duel +0.40 team points per deal, both CIs above zero).
  const WEIGHTS=Object.freeze({routeSearch:1,reverseRead:1,turns:36,cards:1.5,power:.35,wild:3,breakBomb:10.5,breakGroup:4,bombUse:9.5,breakFlush:16,
    lostReserve:14,strongestDrop:14,controlExit:75,bombSupport:18,bombQuiet:8,bombSupportDanger:24,
    leadSingleDanger:19,leadPairDanger:22,follow:5,teamLead:90,saveControl:8,oneTurn:38,followDanger:14,
    singleDangerPower:4,leadSingleDangerBonus:28,pairDangerPower:2,vulnerableBomb:95,vulnerablePlay:145,
    vulnerablePower:4,feed:100,feedPower:2,partnerDoneSteal:40,finish:10000,passTeamLead:75,passDanger:-35,
    plannerBudget:1100,planExit:1,duel:1,cooperate:1,bombPlan:1,bombTiming:1,
    readThreshold:17,readWeight:2,protectReserve:1,compareBombs:1,readCounter:1,readPartner:1,
    waitBomb:5,plainReply:1,interrupt:1,exitMargin:10,leadLong:10,teamRelay:1,
    sidePlan:1,sideAttack:1,clearLine:1,backstop:1,closeBlock:1,teamFinish:1,pairSearch:1,pairGuard:1,
    // team-plan-v6 candidate: 口诀-inspired, opponent-remaining-count preferences (defaults off).
    threatPair5:0,threatTriple6:0,threatBomb567:0,threatNoBomb48:0,threatSingle9:0,threatPair10:0,
    // team-plan-v6 candidate: control-card (大牌) economics, defaults off.
    ctrlLeadPenalty:160,ctrlFollowPenalty:8,ctrlRedundantFactor:.4,ctrlShortHand:8,ctrlShortFactor:.5,
    takeLead:80,interceptBonus:0,shedLead:50,partnerTakeover:0,handoffToMe:0,probeNext:0,shedAlong:0,
    // team-plan-v8 candidates: per-objective multipliers (neutral defaults)
    objHeadTurns:1,objHeadFeed:0,objHeadSteal:0,objLossTurns:1,objLossBomb:1,
    // v8 role action items (default 0 = off)
    objHeadEscortBomb:0,objHeadYield:0,objLossRush:0,objLossBlock:0,duBlock:0,duBreak:0,duHold:0,duEscort:0,duTarget:0,markAvoidType:0,markBaitType:0,cardsEarlyMul:1,powerEarlyMul:1,controlRiskK:0,structureBlend:0,partnerHold:1,antiRunout:1,jokerHold:1,carryCost:6,escortLead:22,reserveBomb:1,reserveWild:1,reserveLevel:1,levelCost:30,flushUpgrade:9,freeRide:1,bombSave:3.2,patience:6,flushHold:1,smallLeft:7,endgameHold:0,levelPairHold:1,flushCounter:1,shedSmallLead:1,bombLeadHold:1,patientPass:1,patientPassNoForce:1,retakeBonus:14,flushDominance:1,urgentBeat:1,followPowerMul:1.2,
    // v9 candidates: opponent bomb/joker risk from the public unseen pool (default off)
    bombRiskPenalty:0,bombProvenBonus:0,kingLeadRisk:0,bombRiskK:30,
    // 2026-11-07 回归修复开关：1 = 复刻 2026-10-27~11-07 的 bug（结构/炸弹惩罚不生效），仅供对照
    legacyDeadPenalties:0});
  // The pre-tuning table, kept so old runs stay reproducible and new work has a control.
  const LEGACY_WEIGHTS_V4=Object.freeze({turns:18,cards:1.5,power:.35,wild:3,breakBomb:15,breakGroup:4,bombUse:19,breakFlush:16,
    lostReserve:20,strongestDrop:14,controlExit:75,bombSupport:18,bombQuiet:8,bombSupportDanger:24,
    leadSingleDanger:38,leadPairDanger:22,follow:5,teamLead:90,saveControl:8,oneTurn:38,followDanger:28,
    singleDangerPower:4,leadSingleDangerBonus:28,pairDangerPower:2,vulnerableBomb:95,vulnerablePlay:145,
    vulnerablePower:4,feed:50,feedPower:2,partnerDoneSteal:40,finish:10000,passTeamLead:75,passDanger:-35,
    plannerBudget:550,threatPair5:0,threatTriple6:0,threatBomb567:0,threatNoBomb48:0,threatSingle9:0,threatPair10:0,
    ctrlLeadPenalty:0,ctrlFollowPenalty:0,ctrlRedundantFactor:.4,ctrlShortHand:8,ctrlShortFactor:.5,
    takeLead:0,interceptBonus:0,shedLead:0,partnerTakeover:0,handoffToMe:0,probeNext:0,shedAlong:0,
    objHeadTurns:1,objHeadFeed:0,objHeadSteal:0,objLossTurns:1,objLossBomb:1,
    // v8 role action items (default 0 = off)
    objHeadEscortBomb:0,objHeadYield:0,objLossRush:0,objLossBlock:0,duBlock:0,duBreak:0,duHold:0,duEscort:0,duTarget:0,markAvoidType:0,markBaitType:0,cardsEarlyMul:1,powerEarlyMul:1,controlRiskK:0,structureBlend:0,partnerHold:1,antiRunout:1,jokerHold:1,
    // v9 candidates: opponent bomb/joker risk from the public unseen pool (default off)
    bombRiskPenalty:0,bombProvenBonus:0,kingLeadRisk:0,bombRiskK:30});
  function planner(hand,moves,budget=WEIGHTS.plannerBudget) {
    const index=new Map(hand.map((c,i)=>[c.id,i])),full=(1<<hand.length)-1;
    const masks=[...new Set(moves.map(m=>m.ids.reduce((bits,id)=>bits|(1<<index.get(id)),0)))].sort((a,b)=>pop(b)-pop(a)||a-b);
    const byCard=hand.map((_,i)=>masks.filter(m=>m&(1<<i))),memo=new Map([[0,0]]);let left=budget;
    function pop(n){let count=0;while(n){n&=n-1;count++;}return count;}
    function greedy(mask){let count=0;for(const m of masks)if((mask&m)===m){mask^=m;count++;if(!mask)return count;}return count+pop(mask);}
    function turns(mask){if(memo.has(mask))return memo.get(mask);let best=greedy(mask);if(best<=1||left--<=0)return best;
      const bit=31-Math.clz32(mask&-mask),options=byCard[bit].filter(m=>(mask&m)===m);
      for(const m of options){if(pop(m)===pop(mask)){best=1;break;}best=Math.min(best,1+turns(mask^m));if(best===2)break;}
      memo.set(mask,best);return best;
    }
    return {full,mask:m=>m.ids.reduce((bits,id)=>bits|(1<<index.get(id)),0),turns};
  }
  // 炸弹可能争用同一张配牌，普通顺子、同花顺和同点炸也会互相占牌。
  // 每次只在同一手牌里缓存，按实体牌位掩码试排互不重叠的组合。
  function bombPlanner(options){
    const seen=new Set(),list=[];
    let covered=0;
    for(const x of options){
      if(seen.has(x.mask))continue;
      seen.add(x.mask);
      const tier=bombTier(x.move);
      const value=tier===10000?180:tier>600?150:tier===550?134:tier>=500?118:100;
      list.push({...x,tier,value:value+x.move.power*.28-x.wilds*3});
      covered|=x.mask;
    }
    const none={count:0,strongest:0,value:0,used:0,chosen:[],combinations:[]};
    const memo=new Map([[0,none]]);
    let budget=650;
    function find(mask){
      mask&=covered;
      if(memo.has(mask))return memo.get(mask);
      let strongest=0,selected=null;
      // 只展开有限个不同余牌状态，超出预算后沿已有顺序选一条合法线路。
      const expand=budget>0;
      budget--;
      for(const x of list){
        if((mask&x.mask)!==x.mask)continue;
        strongest=Math.max(strongest,x.tier);
        if(!expand&&selected)continue;
        const tail=find(mask^x.mask);
        const value=x.value+tail.value;
        if(!selected||value>selected.value){
          selected={count:1+tail.count,value,used:x.mask|tail.used,chosen:[x.move,...tail.chosen]};
        }
      }
      const result=selected?{...selected,strongest,combinations:selected.chosen.map(describe)}:none;
      memo.set(mask,result);
      return result;
    }
    return find;
  }
  // 每次从公开动作重建。牌谱回退、换座和分叉都不会继承别局的推断。
  function readTable(o){
    const seats=o.counts.map((count,seat)=>({seat,count,big:0,small:0,wilds:0,long:0,bombs:0,
      rank:Array(18).fill(0),passes:{},playedTypes:{},quiet:0,run:0,high:0,passKing:0,passHigh:0,passedBomb:0,major:0,letRun:0}));
    const history=o.history||[],used=history.reduce((n,e)=>n+(e.kind==='play'?e.size:0),0);
    let cursor=o.played.length-used,previous=null;
    // 旧记录可能只保留最后若干步。按出牌张数从末尾对齐，缺失记录不按座位猜牌。
    if(cursor>=0)for(const e of history){
      const who=seats[e.seat];
      if(e.kind==='pass'){
        if(previous&&previous.seat%2!==e.seat%2){
          if(previous.type==='single'&&previous.power===16)who.passKing++;
          if(previous.type==='single'&&previous.power>=13&&previous.power<16)who.passHigh++;
          if(previous.run)who.letRun++;
          if(previous.bomb){who.quiet++;if(previous.type==='bomb'&&previous.size===4)who.passedBomb++;}
          else if(previous.easy){
            const type=previous.type;
            who.passes[type]=Math.min(3,(who.passes[type]||0)+1);
          }
        }
        continue;
      }
      if(e.kind!=='play')continue;
      const cards=o.played.slice(cursor,cursor+e.size);
      cursor+=e.size;
      const bomb=['bomb','flush','kings'].includes(e.type);
      if(bomb){
        who.bombs++;
        if(e.type!=='bomb'||e.size>=5)who.major++;
        who.passedBomb=0;
      }
      if(['straight','pairs','triples','flush'].includes(e.type))who.letRun=0;
      if(e.size>=5)who.long++;
      if(['straight','flush','pairs','triples'].includes(e.type))who.run++;
      who.playedTypes[e.type]=(who.playedTypes[e.type]||0)+1;
      who.passes[e.type]=0;
      if(bomb)who.quiet=0;
      for(const c of cards){
        who.rank[c.r]++;
        if(c.r===17){who.big++;who.passKing=0;}
        if(power(c.r,o.level)>=14)who.passHigh=0;
        if(c.r===16)who.small++;
        if(wild(c,o.level))who.wilds++;
        if(power(c.r,o.level)>=14)who.high++;
      }
      const easy=cards.length>0&&cards.every(c=>power(c.r,o.level)<=12);
      previous={seat:e.seat,bomb,type:e.type,easy,size:e.size,run:['straight','pairs','triples'].includes(e.type),power:e.type==='single'&&cards.length?power(cards[0].r,o.level):0};
    }
    const known=new Set([...o.played,...o.hand].map(c=>c.id));
    const unseen=DECK.filter(c=>!known.has(c.id));
    const pile=structure(unseen,o.level),ranks=pile.counts,ws=pile.wilds;
    const next=seats[(o.seat+1)%4],prior=seats[(o.seat+3)%4],mate=seats[(o.seat+2)%4];
    const enemies=[next,prior].filter(p=>p.count>0);
    const active=enemies.map(p=>p.count),cap=Math.max(...active,0);
    const gone=[];
    for(let r=2;r<=14;r++){
      if(!ranks[r])gone.push(r);
    }
    const suits=Object.fromEntries(SUITS.map(s=>[s,Array(15).fill(0)]));
    for(const c of unseen)if(c.r<16&&!wild(c,o.level))suits[c.s][c.r]++;
    const big=ranks[17]||0,small=ranks[16]||0;
    // 王的点数不可由配牌替代。未知池还包括搭档，不能把全部未知王算给两名对手。
    return {seats,next,prior,mate,enemies,cap,min:Math.min(...active,28),big,small,ws,
      unknown:unseen.length,suits,ranks,gone};
  }
  // 只用未见牌的总量和花色。多个窗口可以共用同一张候选牌，下面只作难易指标。
  function potential(read){
    const {ws,ranks,suits}=read;
    const n=r=>ranks[r]||0;
    let pairs=0,triples=0,four=0,five=0,flush=0,runs=0,full=false,highest=0;
    for(let r=2;r<=17;r++){
      if(r===15)continue;
      const size=n(r)+(r<16?ws:0);
      if(size>=2)pairs+=size*(size-1)/2;
      if(r>14)continue;
      highest=Math.max(highest,size);
      if(size>=3){
        triples+=size*(size-1)*(size-2)/6;
        const spare=ws-Math.max(0,3-n(r));
        for(let q=2;!full&&q<=17;q++)if(q!==15&&q!==r&&n(q)+(q>=16?0:spare)>=2)full=true;
      }
      if(size>=4)four+=size*(size-1)*(size-2)*(size-3)/24;
      if(size>=5)five+=size*(size-1)*(size-2)*(size-3)*(size-4)/120;
    }
    let straight=false,linked=false;
    for(const [len,copies] of [[5,1],[3,2],[2,3]])for(const seq of sequences(len)){
      if(seq.reduce((v,r)=>v+Math.max(0,copies-n(r)),0)<=ws){
        runs++;
        if(len===5)straight=true;else linked=true;
      }
      if(len===5)for(const suit of SUITS){
        if(seq.reduce((v,r)=>v+(suits[suit][r]?0:1),0)<=ws)flush++;
      }
    }
    return {pairs,triples,four,five,flush,runs,full,straight,linked,highest,kings:read.big+read.small===4};
  }
  function signals(read,p,a){
    const c=p.count,u=read.unknown,t=p.playedTypes;
    const log=Math.log1p;
    const frac=c/Math.max(1,u);
    return [
      c,log(c),Math.max(0,c-8),Math.min(1,frac),log(u),read.big,read.small,read.ws,
      log(a.pairs),log(a.triples),log(a.four),log(a.five),log(a.flush),log(a.runs),a.highest,
      p.big,p.small,p.wilds,p.high,p.long,p.bombs,p.major,p.run,t.single||0,t.pair||0,t.full||0,
      Math.min(3,p.passKing),Math.min(3,p.passHigh),Math.min(3,p.quiet),Math.min(3,p.passedBomb),
      Math.min(3,p.letRun),p.passes.single||0,p.passes.pair||0,p.passes.full||0,p.passes.triple||0,
      p.passes.straight||0,Math.min(4,p.rank.filter(v=>v>=3).length)
    ];
  }
  // 在本机模拟对局上拟合的七个逻辑回归模型。首项是截距，其余依次对应 signals。
  // 估计该席能否组成某一类牌。各类可以共用同一张牌，不能相加或当成必有牌。
  const seatWeights={
    big:[-1.673315,0.022755,0.160541,-0.05924,2.279967,-0.068719,0.946384,-0.077293,-0.014208,-0.050483,-0.007652,-0.042823,0.065812,0.022589,-0.052418,-0.008186,-1.47908,0.007899,0.013164,-0.00872,-0.131158,-0.273546,0.153398,0.050181,0.173669,0.005634,0.019509,-3.553682,-2.857347,-0.020988,0.088504,-0.040627,-1.106893,0.07646,0.000131,-0.007479,0.010717,0.006437],
    small:[-1.337798,-0.006279,0.196689,-0.034306,2.020401,-0.074194,-0.048488,0.810616,0.018865,-0.040075,0.007328,-0.062736,0.112042,0.006733,-0.039694,-0.036424,-0.505203,-1.623447,0.110785,-0.028526,-0.37558,-0.164437,0.284649,0.376723,0.07781,0.057003,0.36584,-0.0608,-3.250093,0.010374,0.073228,-0.010642,-1.104512,0.043349,-0.011859,-0.06684,0.135355,-0.070709],
    full:[-10.763154,0.073948,2.79888,0.111684,3.403298,-1.026014,-0.116505,-0.138357,-0.319375,2.094397,0.621942,-0.421144,0.312225,-0.025198,-0.59939,-0.338014,0.036947,-0.089017,0.140243,-0.037862,0.153549,0.095517,-0.085701,0.020817,0.11513,0.049479,-0.028514,0.069187,0.006049,0.113845,-0.156942,-0.013929,-0.04745,-0.490976,-0.377702,-0.294076,0.338649,0.045996],
    bomb:[-11.344419,0.001377,2.962243,-0.117747,3.950803,0.964345,-0.107071,-0.124004,-0.006347,-1.726928,1.607336,0.633684,-0.346901,0.178799,-0.128946,-0.078876,-0.029421,-0.180145,-0.026799,0.044516,0.378365,-0.167902,-0.609512,-0.592928,0.204229,0.15835,-0.514818,-0.26429,-0.215445,-0.16666,-0.369663,0.027557,0.470858,0.388905,0.113415,0.086629,0.139745,-0.067511],
    major:[-10.037632,0.027608,2.206368,-0.111081,4.667391,-0.607873,-0.038915,-0.061507,0.011529,-0.123174,0.498868,0.410168,0.006308,0.252925,0.182067,-0.04623,-0.040813,-0.097122,-0.071353,0.018837,0.471991,0.06052,-0.828449,-0.463912,0.095519,0.052368,-0.376205,-0.025793,0.066262,-0.308757,-0.369206,-0.027439,0.27679,0.404413,0.10349,0.028528,0.073388,-0.130762],
    run:[-2.121204,0.446367,-0.322912,-0.102166,2.388893,-0.703454,-0.051626,-0.043786,-0.003191,-1.049012,0.186268,0.109717,-0.024328,0.245859,0.981583,0.069766,0.157904,0.106698,0.021652,0.060576,0.339096,-0.018025,-0.219418,-0.358991,-0.00566,-0.04584,-0.456727,0.014275,0.307386,0.058512,0.04577,-0.128944,0.856703,0.299392,0.146129,0.199841,-0.097516,-0.014065],
    pair:[-4.21711,0.303128,1.933025,-0.002835,2.656629,-1.974319,-0.139507,-0.148777,-0.739532,2.427957,-0.205814,0.060131,0.065781,0.094104,-0.347674,-0.19438,0.040206,-0.035481,0.211492,-0.074971,0.953522,0.139079,-0.751609,-0.595865,0.137598,0.008936,-0.734628,0.3136,0.075321,0.159341,-0.007975,-0.096159,0.196173,-0.878985,0.079913,-0.091705,0.2895,-0.032459]
  };
  function readSeats(o){
    const read=readTable(o),a=potential(read);
    const others=read.seats.filter(p=>p.seat!==o.seat&&p.count>0);
    for(const p of read.seats){
      const n=p.count;
      const feasible={
        big:read.big>0,small:read.small>0,full:n>=5&&a.full,
        bomb:n>=4&&(a.four>0||a.kings||n>=5&&a.flush>0),
        major:n>=4&&(a.kings||n>=5&&(a.five>0||a.flush>0)),
        run:n>=5&&(a.straight||n>=6&&a.linked),pair:n>=2&&a.pairs>0
      };
      const x=signals(read,p,a),odds={};
      for(const key of Object.keys(feasible)){
        if(!n||p.seat===o.seat||!feasible[key]){odds[key]=0;continue;}
        if(n===read.unknown){odds[key]=1;continue;}
        const w=seatWeights[key];
        let z=w[0];
        for(let i=0;i<x.length;i++)z+=x[i]*w[i+1];
        odds[key]=Math.min(.99,Math.max(.01,1/(1+Math.exp(-z))));
      }
      odds.major=Math.min(odds.major,odds.bomb);
      p.odds=odds;
    }
    // 只剩一张某种王时，在仍持牌的三席之间分摊。两张王可以同在一席。
    for(const key of ['big','small'])if(read[key]&&others.length){
      const sum=others.reduce((v,p)=>v+p.odds[key],0);
      const scale=Math.min(read[key],Math.max(1,sum))/sum;
      for(const p of others)p.odds[key]=p.count>read.unknown-read[key]?1:Math.min(1,p.odds[key]*scale);
    }
    return read;
  }
  function analyse(o,W=WEIGHTS,duelPool=null) {
    // Two deterministic physical selections per pattern preserve more suit structures.
    const pool=duelPool||[...new Map([...enumerate(o.hand,o.level),...enumerate([...o.hand].reverse(),o.level)].map(m=>[m.key,m])).values()];
    const moves=pool.filter(m=>legalMove(m,o.hand.length,o.level,o.trick?.move));
    const before=structure(o.hand,o.level),partner=(o.seat+2)%4,teamLead=!!o.trick&&o.trick.seat%2===o.seat%2;
    const opponents=o.counts.map((count,seat)=>({count,seat})).filter(x=>x.seat%2!==o.seat%2&&x.count>0);
    const lowestOpp=opponents.length?Math.min(...opponents.map(x=>x.count)):27;
    const oppBoth=opponents.length?Math.max(...opponents.map(x=>x.count)):27;
    // 防双上风险（公开信息）：对手两家都接近走完时风险陡升
    const duRisk=1-Math.exp(-Math.max(0,12-oppBoth)/6);
    const ourSomeoneOut=o.finish.some(s=>s%2===o.seat%2);
    // 双上危机时的“放强阻弱”：允许最接近走完的对手先走，把资源压在最难挡的那一家身上，
    // 目标是不让对方包揽前二（我方争二游）。仅公开信息，默认关闭。
    let allowedSeat=-1, blockSeat=-1;
    if(opponents.length===2&&W.duTarget){
      const sorted=[...opponents].sort((a,b)=>a.count-b.count);
      allowedSeat=sorted[0].seat; blockSeat=sorted[1].seat;
    }
    // 读人（公开历史）：每个对手出过哪些牌型、我方领出某型后他压过/放过多少
    const profile={0:{types:{},beat:0,pass:0},1:{types:{},beat:0,pass:0},2:{types:{},beat:0,pass:0},3:{types:{},beat:0,pass:0}};
    for(let i=0;i<o.history.length;i++){
      const ev=o.history[i];
      if(ev.kind!=='play')continue;
      profile[ev.seat].types[ev.type]=(profile[ev.seat].types[ev.type]||0)+1;
      const prev=o.history[i-1];
      if(prev&&prev.seat%2!==ev.seat%2&&prev.kind==='play')profile[ev.seat].beat++;
    }
    for(const ev of o.history)if(ev.kind==='pass'&&ev.seat%2!==o.seat%2)profile[ev.seat].pass++;
    // 能压概率的粗估：未见池里该型原料占比 × 对手余牌容量
    const beatProb=m=>{
      if(!m||!o.trick)return 0;
      const need=m.ids.length,cap=Math.max(...opponents.map(x=>x.count),0);
      const raw=(unseenCounts.counts[m.main]||0)+wildCount;
      return Math.min(1,Math.max(0,raw/6)*Math.min(1,cap/need));
    };
    const objNow=objectiveOf(o);
    const singleDanger=opponents.some(x=>x.count===1),pairDanger=opponents.some(x=>x.count===2),danger=singleDanger||pairDanger;
    const known=new Set([...o.hand,...o.played].map(c=>c.id)),unseen=DECK.filter(c=>!known.has(c.id));
    const unseenCounts=structure(unseen,o.level),wildCount=unseenCounts.wilds;
    const higherCount=m=>unseen.filter(c=>power(c.r,o.level)>m.power).length;
    const sameTypeSafe=m=>m.type==='single'?higherCount(m)===0:m.type==='pair'?!Object.entries(unseenCounts.counts).some(([r,n])=>power(+r,o.level)>m.power&&n+(+r<16?wildCount:0)>=2):false;
    const canAssemble=req=>req.reduce((missing,[r,n,suit])=>missing+Math.max(0,n-(suit?unseen.filter(c=>!wild(c,o.level)&&c.r===r&&c.s===suit).length:(unseenCounts.counts[r]||0))),0)<=wildCount&&req.every(([r,n])=>r<16||(unseenCounts.counts[r]||0)>=n);
    const ordinarySafe=m=>{
      if(['single','pair'].includes(m.type))return sameTypeSafe(m);
      if(['triple','full'].includes(m.type))return !Array.from({length:13},(_,i)=>i+2).some(r=>power(r,o.level)>m.power&&(m.type==='triple'?canAssemble([[r,3]]):Array.from({length:16},(_,i)=>i+2).filter(q=>q!==15&&q!==r).some(q=>canAssemble([[r,3],[q,2]]))));
      const seq=m.type==='straight'?[5,1]:m.type==='pairs'?[3,2]:m.type==='triples'?[2,3]:null;
      return seq?!sequences(seq[0]).some(rs=>rs.at(-1)>m.power&&canAssemble(rs.map(r=>[r,seq[1]]))):false;
    };
    const enemyCapacity=Math.max(0,...opponents.map(x=>x.count));let unseenBombTier=0,unseenFlushPower=0;
    if(enemyCapacity>=4){
      for(let r=2;r<=14;r++){const n=Math.min(enemyCapacity,(unseenCounts.counts[r]||0)+wildCount);if(n>=4)unseenBombTier=Math.max(unseenBombTier,bombTier({type:'bomb',ids:Array(n),power:power(r,o.level)}));}
      if(enemyCapacity>=5)for(const suit of SUITS)for(const rs of sequences(5))if(canAssemble(rs.map(r=>[r,1,suit]))){unseenBombTier=Math.max(unseenBombTier,550);unseenFlushPower=Math.max(unseenFlushPower,rs.at(-1));}
      if(unseen.filter(c=>c.r>=16).length===4)unseenBombTier=10000;
    }
    // 对手炸弹/大王威胁估计（只用公开未见牌池，不做手牌推断）：
    //   bombRanks = 未见牌里能凑成 4 张以上炸弹的点数个数
    //   unseenJokers = 未见的大小王张数；unseenBig = 未见大王张数
    let bombRanks=0;
    for(let r=2;r<=14;r++){if((unseenCounts.counts[r]||0)+wildCount>=4)bombRanks++;}
    const unseenJokers=(unseenCounts.counts[16]||0)+(unseenCounts.counts[17]||0),unseenBig=(unseenCounts.counts[17]||0);
    // 概率化炸弹风险：未见池里能拼成 4 张以上的同点牌越多，对手有炸弹的可能性越高。
    // 指数映射到 [0,1)，仅用公开信息；不是严格超几何概率，但单调可比。
    let bombMaterial=0;
    for(let r=2;r<=14;r++){const n=(unseenCounts.counts[r]||0)+wildCount;if(n>=4)bombMaterial+=n-3;}
    const bombRisk=1-Math.exp(-bombMaterial/30);
    const phase=opponents.some(x=>x.count<=5)||o.hand.length<=8||o.counts[partner]<=5?'残局':'中前盘';
    const teamObjective=!o.finish.length?'争取头游并兼顾搭档':o.finish[0]%2===o.seat%2?'己方已获头游，争双上或三游':'对方已获头游，争二三游，避免被双下';
    const support=o.counts[partner]>0&&o.counts[partner]<=5&&o.hand.length>o.counts[partner]+3;
    const tableVulnerable=teamLead&&((o.trick.move.type==='single'&&singleDanger)||(o.trick.move.type==='pair'&&pairDanger))&&!sameTypeSafe(o.trick.move);
    const plan=planner(o.hand,pool,W.plannerBudget),beforeTurns=plan.turns(plan.full),flushes=pool.filter(m=>m.type==='flush');
    // Top-K 战略结构：快速出完型 vs 保控型（不作炸弹/同花顺拆用）的余手数差
    const poolKeep=pool.filter(m=>bombTier(m)===0);
    const planKeep=planner(o.hand,poolKeep,W.plannerBudget);
    const bombOptions=pool.filter(m=>bombTier(m)>0).map(m=>({move:m,mask:plan.mask(m),wilds:m.ids.filter(id=>wild(INDEX[id],o.level)).length})).sort((a,b)=>a.wilds-b.wilds||bombTier(b.move)-bombTier(a.move));
    const reserves=new Map();
    const reserve=W.bombPlan?bombPlanner(bombOptions):mask=>{if(reserves.has(mask))return reserves.get(mask);let left=mask;const chosen=[];let strongest=0;
      for(const x of bombOptions)if((mask&x.mask)===x.mask)strongest=Math.max(strongest,bombTier(x.move));
      for(const x of bombOptions)if((left&x.mask)===x.mask){chosen.push(x.move);left^=x.mask;}
      const result={count:chosen.length,strongest,combinations:chosen.slice(0,3).map(describe)};reserves.set(mask,result);return result;
    };
    const beforeReserve=reserve(plan.full);
    // Control singles (大牌) are currency for regaining the lead, not ordinary cards.
    const ctrlSingles=o.hand.filter(c=>!wild(c,o.level)&&power(c.r,o.level)>=14);
    const ctrlCount=ctrlSingles.length;
    const ctrlIsControl=m=>{
      if(!m||m.type!=='single')return false;
      const c=INDEX[m.ids[0]];
      return !wild(c,o.level)&&bigRank(c.r,o.level);
    };
    const scored=moves.map(m=>{
      const remaining=o.hand.filter(c=>!m.ids.includes(c.id)),after=structure(remaining,o.level),finish=!remaining.length;
      const isBomb=bombTier(m)>0,usedWild=m.ids.filter(id=>wild(INDEX[id],o.level)).length;
      let breakBomb=0,breakGroup=0;
      for(const [r,n]of Object.entries(before.counts)){const left=after.counts[r]||0;if(n>=4&&left>0&&left<n)breakBomb++;if(n>=2&&left===1)breakGroup++;}
      const remainingMask=plan.full^plan.mask(m),remainingTurns=plan.turns(remainingMask),safe=ordinarySafe(m),afterReserve=reserve(remainingMask);
      const threat=opponents.length?Math.min(...opponents.map(x=>x.count)):27;
      const provenControl=isBomb?bombTier(m)>=unseenBombTier&&(m.type!=='flush'||m.power>=unseenFlushPower):safe&&unseenBombTier===0;
      const jokerCount=o.hand.filter(c=>c.r>=16).length;
      const wildCountHand=o.hand.filter(c=>wild(c,o.level)).length;
      // 自己手上控牌多（≥2 组炸弹，或 1 组炸弹+2 王，或 ≥3 张王/配牌资源）→ 前期花大牌不心疼
      const richControl=beforeReserve.count>=2||(beforeReserve.count>=1&&jokerCount>=2)||jokerCount>=3||(jokerCount>=1&&wildCountHand>=1&&beforeReserve.count>=1);
      const lostReserve=Math.max(0,beforeReserve.count-afterReserve.count-(isBomb?1:0)),controlExit=remainingTurns===1&&provenControl;
      const breakFlush=flushes.some(f=>f.ids.some(id=>m.ids.includes(id)))&&!isBomb&&!flushes.some(f=>f.ids.every(id=>!m.ids.includes(id)));
      // 炸弹/同花顺要留：对手还没接近走完时，动用炸弹级牌型的代价成倍放大
      let bombMul=1;
      if(W.bombSave&&!richControl&&o.trick&&bombTier(o.trick.move)===0&&!finish&&threat>10){
        bombMul=1+W.bombSave*Math.min(1,(threat-10)/10);
      }
      const opportunity=W.bombTiming&&isBomb&&o.trick&&!teamLead&&
        (o.hand.length<=14||o.counts[o.trick.seat]<=8);
      const exposure=opportunity?Math.min(W.bombRiskK,o.hand.length<=14?9:8):W.bombRiskK;
      const effBombUse=W.bombUse*bombMul*(1+exposure*(provenControl?0:bombRisk));
      // 三带二：带的“二”应尽量小；带王/大牌额外扣分（保留战力）
      let carryPen = 0;
      if(m.type === 'full'){
        const ranks = m.ids.map(id => INDEX[id].r);
        const cnt = {}; for(const r of ranks) cnt[r] = (cnt[r] || 0) + 1;
        let pairIds = m.ids.filter(id => cnt[INDEX[id].r] === 2);
        if(!pairIds.length) pairIds = m.ids.filter(id => INDEX[id].r !== m.main);
        for(const id of pairIds){
          const r = INDEX[id].r;
          carryPen += Math.max(0, (r >= 16 ? r + 4 : power(r, o.level)) - 8);
        }
        carryPen *= W.carryCost;
      }
      const early = phase === '中前盘';
      const cardsW = W.cards * (early ? W.cardsEarlyMul : 1);
      // 概率化控制牌风险（v8 同款机制）：单张牌力成本随“外面有更大单张”的可能性上浮
      const biggerUnseen = m.type === 'single' ? unseen.filter(c => power(c.r, o.level) > m.power).length : 0;
      const controlRisk = m.type === 'single' ? Math.min(1, biggerUnseen / Math.max(1, unseen.length) * 6) : 0;
      let powerW = W.power * (early ? W.powerEarlyMul : 1) * (1 + W.controlRiskK * controlRisk);
      // 顺牌原则：从小的开始出；只有需要阻击下一家（对手≤2）时才动用大牌
      if(W.followPowerMul && o.trick && bombTier(o.trick.move)===0){
        const nextOppC=o.counts[(o.seat+1)%4];
        const urgent=nextOppC<=2;
        if(!urgent) powerW *= W.followPowerMul;
      }
      let score=W.turns*(beforeTurns-remainingTurns)+m.ids.length*cardsW-m.power*powerW-carryPen;
      // 级牌分级代价：顺子/同花顺用级牌划算，钢板最亏，三带二/三连对居中
      if(W.reserveLevel && m.type!=='bomb' && m.type!=='flush' && m.type!=='kings'){
        const usedLv=m.ids.filter(id=>INDEX[id].r===o.level).length;
        const factor=m.type==='triples'?2.2:m.type==='full'?1.4:m.type==='pairs'?0.9:m.type==='straight'?0.35:0.6;
        score-=usedLv*W.levelCost*factor;
      }
      // 拆炸弹组同花顺去压对手的炸弹/同花顺：值得，额外加分
      if(o.trick && bombTier(o.trick.move)>0 && m.type==='flush' && bombTier(m)>bombTier(o.trick.move)) score+=W.flushUpgrade;
      // 2026-10-27 的编辑事故把下面这组惩罚变成了“只计算不赋值”，此处恢复（legacyDeadPenalties=1 可复刻 bug 做对照）
      if(!W.legacyDeadPenalties) score-=usedWild*W.wild+breakBomb*W.breakBomb+breakGroup*W.breakGroup+(isBomb?effBombUse:0)+(breakFlush?W.breakFlush:0);
      // 隐忍：对手都还远，自己不急着抢牌权时，不为普通牌型消耗 K/A/级牌/王 或拆结构
      if(W.patience&&o.trick&&bombTier(o.trick.move)===0&&!finish&&threat>10&&o.hand.length>9){
        const spend=m.ids.filter(id=>power(INDEX[id].r,o.level)>=13).length;
        score-=W.patience*spend*(richControl?0.4:1);
        if(breakBomb)score-=W.patience*2;
        if(breakFlush)score-=W.patience*2;
      }
      // 小单牌尽量前期出掉：领出时，留下的小单张越多扣分越多
      if(W.smallLeft&&!o.trick&&!finish&&o.hand.length>10){
        const cntAfter={};for(const c of remaining)cntAfter[c.r]=(cntAfter[c.r]||0)+1;
        const smallAfter=Object.entries(cntAfter).filter(([r,n])=>+r<=6&&n===1).length;
        score-=W.smallLeft*smallAfter;
      }
      // 回收牌权能力：出了小牌以后，余牌里是否还留有能重新抢回领出权的大牌（级牌/王/炸弹/大对子）
      if(W.retakeBonus && !isBomb && !finish && m.power<=10 && o.hand.length>4){
        const rc={}; for(const c of remaining) rc[c.r]=(rc[c.r]||0)+1;
        const bigSingles=remaining.filter(c=>bigRank(c.r,o.level)).length;
        const jokersRem=remaining.filter(c=>c.r>=16).length;
        const levelRem=remaining.filter(c=>c.r===o.level).length;
        const reclaim=Math.min(2,afterReserve.count)+Math.min(2,bigSingles)+Math.min(2,jokersRem)+Math.min(2,levelRem);
        if(reclaim>0)score+=W.retakeBonus*Math.min(3,reclaim);
      }
      score-=lostReserve*W.lostReserve;
      if(!isBomb&&beforeReserve.strongest>=600&&afterReserve.strongest<600)score-=W.strongestDrop;
      if(controlExit)score+=W.controlExit;
      if(!finish&&isBomb&&!danger&&!controlExit)score-=support?W.bombSupport:W.bombQuiet;
      if(support&&!teamLead&&o.trick&&isBomb&&danger)score+=W.bombSupportDanger;
      if(!o.trick&&singleDanger&&m.type==='single'&&!controlExit&&!finish)score-=W.leadSingleDanger;
      if(!o.trick&&pairDanger&&m.type==='pair'&&!controlExit&&!finish)score-=W.leadPairDanger;
      if(o.trick)score+=W.follow;
      if(teamLead){
        // 搭档控牌时的四种情形（默认全部 0＝维持“让牌”，不改变上线行为）：
        // ① 交给队友：搭档出的牌很小（像是有意放小牌）且我打完能立刻收尾/只剩一手
        //    → 用大牌上位拿回领出权，好让我领自己的优势牌型；
        // ② 考验下家：我手里是顶级单张（power>=14），接过来逼下家（唯一的对手）用大牌，
        //    等于把对方的控制牌“钓”出来；
        // ③ 顺牌跑牌：用廉价中档牌顺一手跑掉，交给下家去顶；
        // ④ 其余情况继续让牌（原 −90）。
        let take=0;
        if(W.partnerTakeover){
          if(provenControl&&(remainingTurns<=2||o.hand.length<=W.ctrlShortHand))take=W.partnerTakeover;
          else if(threat<=2&&provenControl)take=W.partnerTakeover*.5;
        }
        const partnerCardLow=o.trick&&o.trick.move&&o.trick.move.power<=10;
        if(W.handoffToMe&&partnerCardLow&&(remainingTurns<=2||finish))take+=W.handoffToMe;
        if(W.probeNext&&ctrlIsControl(m)&&o.counts[(o.seat+1)%4]>0)take+=W.probeNext;
        if(W.shedAlong&&!isBomb&&m.power<=10)take+=W.shedAlong;
        score-=Math.max(0,W.teamLead-take);
      }
      if(!o.trick&&safe)score-=W.saveControl; // Save a control card until it can release a weak remainder.
      if(remainingTurns===1&&safe)score+=W.oneTurn;
      if(danger&&!teamLead&&o.trick)score+=W.followDanger;
      if(singleDanger){if(m.type==='single')score+=m.power*W.singleDangerPower;else if(!o.trick)score+=W.leadSingleDangerBonus;}
      if(pairDanger&&m.type==='pair')score+=m.power*W.pairDangerPower;
      if(tableVulnerable){score+=isBomb?W.vulnerableBomb:W.vulnerablePlay;if(m.type==='single'||m.type==='pair')score+=m.power*W.vulnerablePower;}
      const feed=!o.trick&&!danger&&o.counts[partner]===m.ids.length&&['single','pair'].includes(m.type)&&m.power<=10;
      if(feed)score+=W.feed-m.power*W.feedPower;
      if(teamLead&&o.counts[partner]===0&&!finish)score-=W.partnerDoneSteal;
      if(finish)score+=W.finish;
      // 大牌经济学：领出用单张大牌是"付款"。只有收尾、护栏（对手报单报双）、
      // 手牌已短、或手里还有冗余大牌时才允许；跟牌时只在拦截/收尾时才该用。
      if(ctrlIsControl(m)&&!finish&&W.ctrlLeadPenalty){
        let f=1;
        if(ctrlCount>=2)f*=W.ctrlRedundantFactor;
        if(threat<=2)f=0;
        if(remainingTurns<=1)f=0;
        if(o.hand.length<=W.ctrlShortHand)f*=W.ctrlShortFactor;
        if(!o.trick)score-=W.ctrlLeadPenalty*f;
        else if(W.ctrlFollowPenalty){
          let g=1;
          if(threat<=2)g=0;
          if(teamLead)g*=0.5;
          score-=W.ctrlFollowPenalty*g;
        }
      }
      // 牌权与顺牌经济学（v7）：跟牌把牌顺走本身有价值；用大牌抢回牌权是策略；
      // 没有出过牌时，先把弱牌/中档牌走掉也是目标。全部默认 0，可关。
      if(o.trick&&o.trick.seat%2!==o.seat%2){
        score+=W.takeLead;
        if(ctrlIsControl(m))score+=W.interceptBonus;
      }
      if(!o.trick&&!isBomb&&m.power<=10){
        score+=W.shedLead*(m.ids.length>=2?1.5:1);
      }
      // 炸弹时机 × 对手威胁（v9）：对手可能还有更大的炸弹时，非绝对大的炸弹更贵；
      // 自己握着"外面压不过"的炸弹时，开炸更安全。单张小王领出而大王未见时更危险。
      if(isBomb){
        if(W.bombRiskPenalty&&!provenControl&&(bombRanks>0||unseenJokers>0))score-=W.bombRiskPenalty;
        if(W.bombProvenBonus&&provenControl)score+=W.bombProvenBonus;
      }
      if(W.kingLeadRisk&&!o.trick&&m.type==='single'&&INDEX[m.ids[0]].r===16&&unseenBig>0)score-=W.kingLeadRisk;
      // 读人动作项（默认 0）：①避开对手历史少压的牌型；②主动送对手爱压的牌型消耗其大牌。
      if(!o.trick&&W.markAvoidType&&opponents.length){
        const worst=opponents.reduce((a,b)=>((profile[b.seat].beat||0)>(profile[a.seat].beat||0)?b:a));
        if(m.type==='single'||m.type==='pair')score+=W.markAvoidType*((profile[worst.seat].beat||0)<=2?1:-.5);
      }
      if(o.trick&&W.markBaitType&&o.trick.seat%2!==o.seat%2){
        const owner=profile[o.trick.seat];
        if((owner.beat||0)>=4)score+=W.markBaitType*.5;
      }
      // 放强阻弱：桌面被“目标对手”控制时重罚不够、要抢；被“允许先走”的一家控制时不浪费资源。
      if(W.duTarget&&o.trick&&o.trick.seat%2!==o.seat%2&&oppBoth<=5){
        if(o.trick.seat===blockSeat)score+=W.duTarget*duRisk*(isBomb?1.6:1);
        else if(o.trick.seat===allowedSeat)score-=W.duTarget*.6;
      }
      // 防双上次目标（v9）：威胁加权抢权/炸开/护送搭档/按住不抢。
      if(W.duBlock&&o.trick&&o.trick.seat%2!==o.seat%2&&lowestOpp<=5&&!isBomb)score+=W.duBlock*duRisk;
      if(W.duBreak&&o.trick&&o.trick.seat%2!==o.seat%2&&lowestOpp<=5&&isBomb)score+=W.duBreak*duRisk;
      if(W.duEscort&&ourSomeoneOut&&o.counts[partner]>0&&o.counts[partner]<=3&&!o.trick&&['single','pair'].includes(m.type))score+=W.duEscort;
      // 角色动作项（v8）：争双上=护送搭档先走；免双下=抢先走/必须拦。默认 0。
      if(objNow==='afterHead'){
        if(W.objHeadEscortBomb&&isBomb&&o.counts[partner]>0&&o.counts[partner]<=2)score+=W.objHeadEscortBomb;
        if(W.objHeadYield&&!o.trick&&o.counts[partner]>0&&o.counts[partner]<o.hand.length-remaining.length)score-=W.objHeadYield*.5;
      }else if(objNow==='afterTheirHead'){
        if(W.objLossRush&&remainingTurns<=1)score+=W.objLossRush;
        if(W.objLossBlock&&lowestOpp<=5&&o.trick)score+=W.objLossBlock;
      }
      // Opponent-remaining-count preferences. These encode folk mnemonics (五要炸/六必治/
      // 七炸八不炸/九张出单/十张出对/枪不打四) as learnable weights; all default to 0,
      // so the shipped policy is unchanged until the benchmark proves a value.
      if(!o.trick){
        if(threat===5){score+=m.type==='pair'?W.threatPair5:(m.type==='single'?-W.threatPair5*.5:0);}
        else if(threat===6){score+=['triple','full'].includes(m.type)?W.threatTriple6:(['single','pair'].includes(m.type)?-W.threatTriple6*.5:0);}
        else if(threat===9&&m.type==='single')score+=W.threatSingle9;
        else if(threat===10){score+=m.type==='pair'?W.threatPair10:(m.type==='full'?-W.threatPair10:0);}
      }
      if(isBomb){
        if(threat===5||threat===6||threat===7)score+=W.threatBomb567;
        if(threat===4||threat===8)score-=W.threatNoBomb48;
      }
      const facts=[`打出 ${m.ids.length} 张，剩 ${remaining.length} 张。`],reasons=[];
      if(finish)reasons.push('这手可以立即出完自己的牌，优先兑现名次。');
      if(tableVulnerable&&!finish)reasons.push('搭档虽暂时最大，但对手报单或报双，当前牌型可能被接走；接管大牌是在保护队伍。');
      else if(teamLead&&!finish)reasons.push(o.counts[partner]===0?'搭档已走完，若全员过牌可借风给你；避免无谓接管。':'搭档正在控牌，通常让其继续领出，除非你能直接走完或有明确拦截需要。');
      if(feed)reasons.push(`搭档只剩 ${o.counts[partner]} 张，低${m.type==='single'?'单张':'对子'}可试着交棒；其具体牌点${m.type==='pair'?'和是否成对':''}仍未知。`);
      if(singleDanger&&m.type==='single'&&!finish)reasons.push('对手报单，单张跟牌优先提高拦截强度，避免继续放出小单。');
      if(safe)reasons.push('按已见牌，未见牌中没有更大的同型组合；仍可能被炸弹压制。');
      if(!finish)reasons.push(`按当前候选组合估算，余牌约可分 ${remainingTurns} 手；这是有限结构搜索，不保证最少手数，也不保证能连续出完。`);
      if(breakBomb||breakFlush)reasons.push(`会拆开${breakBomb?'同点炸弹':''}${breakBomb&&breakFlush?'或':''}${breakFlush?'同花顺':''}结构，需要用控牌或收尾收益补偿。`);
      if(lostReserve&&!breakBomb&&!breakFlush)reasons.push('这手会占用组炸弹所需的配牌或牌张，降低后续控牌储备。');
      if(controlExit)reasons.push('按已知牌保守检查，对手无法压过本手，且余牌有一手出完的组合；优先比较这条收尾路线。');
      if(opportunity&&!finish&&!controlExit)reasons.push(remainingTurns<=3?'用炸后预计只剩 '+remainingTurns+' 手，争取先拿牌权。':!o.counts[o.trick.seat]?'对手刚出完，可以尝试截断借风。':o.counts[o.trick.seat]<=8?'对方已接近走完，趁有机会打断本轮。':'手牌渐少，可以提前争夺牌权。');
      else if(!finish&&isBomb&&!danger&&!controlExit)reasons.push('当前没有紧急拦截或明确收尾收益，交出炸弹会损失一次跨牌型夺权机会。');
      if(usedWild)reasons.push(`使用 ${usedWild} 张配牌，减少后续调整余地。`);
      const finishBomb=remainingTurns===1&&afterReserve.count?bombOptions.find(x=>x.mask===remainingMask)?.move:null;
      const lastMove=finishBomb||(remainingTurns===1?pool.find(x=>plan.mask(x)===remainingMask):null);
      const strategy={phase,role:teamObjective+(support?'；优先护送搭档':''),turnsBefore:beforeTurns,turnsAfter:remainingTurns,turnsSaved:beforeTurns-remainingTurns,bombsBefore:beforeReserve.count,bombsAfter:afterReserve.count,bombPlan:afterReserve.combinations,bombValue:afterReserve.value,onlyBombs:!!remainingMask&&afterReserve.used===remainingMask,strongestBombBefore:beforeReserve.strongest,strongestBombAfter:afterReserve.strongest,lostBombReserve:lostReserve,breakBomb,breakFlush,usedWild,provenControl,controlExit,finishBomb:!!finishBomb,finishMove:lastMove?describe(lastMove):null,
        opponentThreat:opponents.filter(x=>x.count<=5),opponentBombRanks:bombRanks,unseenJokers,unseenBig,teamPlan:teamLead?'搭档控牌时让牌；只有收尾或明确拦截风险才接管。':feed?'先以低点同型牌试着交棒，搭档的具体牌型和点数仍未知。':support?'自己保留拦截牌，优先保护搭档先走。':'比较自己收尾路线与队友接手机会，不只看本手出牌张数。',
        nextPlan:lastMove?`余牌可出${describe(lastMove)}；${provenControl?'本手对对手有保守控牌依据。':'须先重新取得出牌权，不能假定连续领出。'}`:`余牌约 ${remainingTurns} 手，保留 ${afterReserve.count} 组互不占牌的炸弹类组合，按公开行动重新评估。`};
      return {move:m,score,facts,reasons,bombGroups:afterReserve.chosen,remaining:remaining.length,finish,breakBomb,breakFlush,usedWild,remainingTurns,turnsKeep:(typeof turnsKeep!=='undefined'?turnsKeep:remainingTurns),strategy};
    });
    if(o.trick)scored.push({move:null,score:teamLead?(tableVulnerable?0:W.passTeamLead):danger?W.passDanger:0,facts:['本次不出牌，保留全部手牌。'],reasons:[tableVulnerable?'搭档当前最大，但对手报单或报双，过牌可能让其接走；比较你是否有合适的拦截牌。':teamLead?(o.counts[partner]===0?'搭档已走完，让本轮自然结束可争取借风领出。':'搭档控牌时优先让牌，保留自己的高牌与组合。'):danger?'对手接近走完，放行可能失去最后的拦截机会。':'没有迫切拦截需要时，可保留控制牌；同时承担对手继续领出的风险。'],remaining:o.hand.length,finish:false,breakBomb:0,usedWild:0,remainingTurns:beforeTurns});
    const pass=scored.find(x=>!x.move);
    if(pass){
      if(W.duHold&&ourSomeoneOut&&o.counts[partner]>0)pass.score+=W.duHold;
      if(objNow==='afterHead'&&W.objHeadYield&&o.counts[partner]>0&&o.counts[partner]<=o.hand.length)pass.score+=W.objHeadYield;
      if(objNow==='afterTheirHead'&&W.objLossBlock&&lowestOpp<=5)pass.score-=W.objLossBlock;
    }
    if(pass)pass.strategy={tableVulnerable,phase,role:teamObjective+(support?'；优先护送搭档':''),turnsBefore:beforeTurns,turnsAfter:beforeTurns,turnsSaved:0,bombsBefore:beforeReserve.count,bombsAfter:beforeReserve.count,bombPlan:beforeReserve.combinations,lostBombReserve:0,opponentThreat:opponents.filter(x=>x.count<=5),teamPlan:teamLead?'保留组合，等待搭档继续领出或借风。':'保留控制牌，但承担对手继续领出的风险。',nextPlan:'过牌不保证之后拿回牌权；继续根据公开行动和对手张数调整。'};
    return scored.sort((a,b)=>b.score-a.score||(a.move?.key||'').localeCompare(b.move?.key||''));
  }
  // 两家已出完且 108 张牌能对账时，唯一对手的剩牌可由公开出牌和自己的手牌确定。
  // 跳过第二家刚走、尚未结算借风的那一轮。短残局逐个核对实体牌，避免漏掉保同花顺的选法。
  function duelOpponent(o){
    if(o.finish.length!==2||o.hand.length>7||(o.trick&&!o.counts[o.trick.seat]))return null;
    const other=o.counts.findIndex((n,i)=>n>0&&i%2!==o.seat%2);
    if(other<0||o.counts[other]>7||o.hand.length+o.played.length+o.counts[other]!==DECK.length)return null;
    const known=new Set([...o.hand,...o.played].map(c=>c.id));
    const rest=DECK.filter(c=>!known.has(c.id));
    return rest.length===o.counts[other]?rest:null;
  }
  function duelMoves(hand,level){
    const moves=[];
    for(let mask=1;mask<1<<hand.length;mask++){
      const cards=hand.filter((_,i)=>mask&(1<<i));
      for(const m of classify(cards,level))moves.push(m);
    }
    return moves;
  }
  // 两人残局中放过后由对手重新领出。只在原选择无法确保先走、另有可验证路线时改牌。
  function solveDuel(o,other,ownMoves,rows,preferred){
    const hands=[o.hand,other],full=hands.map(h=>(1<<h.length)-1);
    const bit=Object.fromEntries(hands.flatMap(h=>h.map((c,i)=>[c.id,1<<i])));
    const mask=m=>m.ids.reduce((bits,id)=>bits|bit[id],0);
    const moves=[ownMoves,duelMoves(other,o.level)].map(list=>list.map(m=>({m,bits:mask(m)}))
      .sort((a,b)=>b.m.ids.length-a.m.ids.length||b.m.power-a.m.power));
    const sizes=[0];
    for(let n=1;n<=Math.max(...full);n++)sizes[n]=sizes[n>>1]+(n&1);
    const memo=new Map();
    let budget=12000;
    function wins(p,mine,theirs,table){
      const key=[p,mine,theirs,table?.type,table?.power,table?.ids.length].join('/');
      if(memo.has(key))return memo.get(key);
      if(--budget<0)return null;
      const size=sizes[mine];
      for(const {m,bits} of moves[p]){
        if((mine&bits)!==bits||!legalMove(m,size,o.level,table))continue;
        const reply=mine===bits?false:wins(1-p,theirs,mine^bits,m);
        if(reply===null)return null;
        if(!reply){memo.set(key,true);return true;}
      }
      const pass=table?wins(1-p,theirs,mine,null):true;
      if(pass===null)return null;
      memo.set(key,!pass);
      return !pass;
    }
    for(const row of [preferred,...rows.filter(r=>r!==preferred)]){
      const m=row.move;
      const reply=wins(1,full[1],m?full[0]^mask(m):full[0],m);
      if(reply===null)return null;
      if(!reply)return row;
    }
    return null;
  }
  // 局面目标（只用公开信息）：
  //   head             无人走完      → 争头游
  //   afterHead        己方已头游    → 争双上（搭档已出完，自己争二游）
  //   afterTheirHead   对方已头游    → 免双下（争二游，其次三游）
  function objectiveOf(o){
    if(!o.finish.length)return 'head';
    return o.finish[0]%2===o.seat%2?'afterHead':'afterTheirHead';
  }
  function weightsFor(o,W=WEIGHTS){
    const obj=objectiveOf(o);
    if(obj==='afterHead'&&W.objHeadTurns===1&&W.objHeadFeed===0&&W.objHeadSteal===0)return W;
    if(obj==='afterTheirHead'&&W.objLossTurns===1&&W.objLossBomb===1)return W;
    if(obj==='afterHead')return {...W,turns:W.turns*W.objHeadTurns,feed:W.feed+W.objHeadFeed,partnerDoneSteal:W.partnerDoneSteal+W.objHeadSteal};
    if(obj==='afterTheirHead')return {...W,turns:W.turns*W.objLossTurns,bombUse:W.bombUse*W.objLossBomb};
    return W;
  }
  // 只改变风险接近的路线。出完、已证实的收尾和搭档正在控牌的情况由上层处理。
  function adaptPlay(o,W,ranked,first){
    const tier=r=>r.move?bombTier(r.move):0;
    const stock=r=>r.strategy.bombsAfter;
    const options=ranked.filter(tier);
    const mateCount=o.counts[(o.seat+2)%4];
    const canFeed=W.readPartner&&!o.trick&&(mateCount===5||mateCount===2)&&first.remainingTurns>=2;
    if(!canFeed&&!options.length)return;
    // 自组残局可能缺牌，此时无法把未见牌归入其他三家的余张。
    if(o.counts.reduce((s,c)=>s+c,0)+o.played.length!==DECK.length)return;
    const read=readSeats(o),ally=read.mate,p=o.trick&&read.seats[o.trick.seat];
    const danger=Math.max(0,...read.enemies.map(s=>s.odds.major));
    const pct=v=>Math.round(100*v)+'%';
    const shape=mateCount===2?'pair':'full';
    if(canFeed&&ally.odds[shape]>.46&&!read.enemies.some(s=>s.count===mateCount)&&read.next.odds[shape]<ally.odds[shape]){
      // 搭档只差这一手。不能推断具体点数，限低点且不耗配牌、不多拆炸。
      const send=ranked.find(r=>r.move?.type===shape&&r.move.power<=8&&!r.usedWild&&!r.breakBomb&&!r.breakFlush&&
        r.remainingTurns<=first.remainingTurns&&stock(r)>=stock(first));
      if(send&&send!==first)return {best:send,rule:'feedShape',reason:'搭档剩 '+mateCount+' 张，估计能组成'+TYPES[shape]+'的机会约 '+pct(ally.odds[shape])+'。先领低点'+describe(send.move)+'试着交棒，具体点数未知。'};
    }
    if(!options.length)return;
    let best=first,rule,reason;
    const safe=r=>!(best.strategy.provenControl&&!r.strategy.provenControl&&read.min<=4);
    // 对方持牌时，权衡收尾速度、已经露过的王、近期过牌、搭档接手可能和出炸成本。
    if(!best.move&&p&&p.count>0&&W.readThreshold){
      const b=chooseBomb(ranked,options[0],false);
      const shown=read.enemies.reduce((s,x)=>s+x.big+x.small,0);
      const shortage=Object.values(p.passes).some(v=>v>=2);
      const fast=p.count<=10?6:p.count<=13?2:p.count>=18?-3:0;
      const bank=stock(b)>=3?29:stock(b)>=2?5:-2;
      const mark=(p.high>=2?2:-3)+(shown>=2?3:0)+(read.small<2?4:-6)+(p.long>=2?2:0)+(shortage?2:0)
        -(read.enemies.some(s=>s.quiet)?8:0);
      const cost=b.move.power>=13?20:b.move.power<=7?-6:b.move.power<=10?-1:2;
      const help=ally.count>=1&&ally.count<=3?-4:0;
      const odds=p.odds,enemyShape=Math.max(odds.full,odds.run);
      const risk=(p.count<=11?enemyShape*4:0)+(ally.odds.major-danger)*4+(ally.odds.big-odds.big)*3+
        (odds.small<.25?1:0)-(ally.count&&ally.count<=6&&ally.odds.full>.55?3:0);
      const value=fast+bank+mark-cost+help+(read.cap<=10?-3:0)+(o.hand.length-read.min>14?6:0)+risk*W.readWeight;
      if(value>=W.readThreshold){
        best=b;rule='readAttack';
        reason='领牌对手剩 '+p.count+' 张，估计有大王的机会约 '+pct(odds.big)+'，能组成三带二约 '+pct(odds.full)+'。用'+describe(b.move)+'争牌权，手里还能留 '+stock(b)+' 组炸。';
      }
    }
    // 只为多留一次拦截机会接受多走一手，且不破坏已经确定的控牌路线。
    if(W.protectReserve&&best.move&&!tier(best)&&best.remainingTurns>=2&&best.strategy.lostBombReserve>=2){
      const better=r=>r.move&&stock(r)>stock(best)&&r.remainingTurns<=best.remainingTurns+1&&safe(r);
      const keep=ranked.find(r=>better(r)&&!tier(r)&&!(!o.trick&&(
        r.move.type==='single'&&(read.min===1||o.step===0&&r.move.power>=16)||
        r.move.type==='pair'&&read.enemies.some(s=>s.count===2))));
      const alt=o.trick?options.find(better)||keep:keep;
      if(alt){
        reason='出'+describe(best.move)+'会占掉多组炸的关键牌。改用'+describe(alt.move)+'，还能留 '+stock(alt)+' 组互不占牌的炸。';
        best=alt;rule='preserve';
      }
    }
    if(W.compareBombs&&tier(best)&&options.length>1&&best.remainingTurns>=2){
      const extra=options.find(r=>stock(r)>stock(best)&&r.remainingTurns<=best.remainingTurns+1&&safe(r));
      if(extra){
        reason='改用'+describe(extra.move)+'，余牌预计还要 '+extra.remainingTurns+' 手，能比'+describe(best.move)+'多留 '+(stock(extra)-stock(best))+' 组炸。';
        best=extra;rule='reserveExtra';
      }
      if(best.breakBomb){
        const whole=options.find(r=>r.move.type==='bomb'&&r.move.main===best.move.main&&stock(r)>=stock(best)&&
          r.usedWild<=best.usedWild&&r.move.ids.length>best.move.ids.length&&r.remainingTurns<=best.remainingTurns);
        if(whole){
          best=whole;rule='whole';reason='整组出'+describe(best.move)+'，避免拆小后留下散牌，也没有多用配牌或少留炸弹。';
        }
      }
      // 对方可能有大炸时，优先留后手。没有更经济的方案时沿用原选择。
      const reserve=r=>Math.max(0,...r.bombGroups.map(bombTier));
      if(W.readCounter&&danger>.30&&reserve(best)<500&&!best.strategy.provenControl&&stock(best)){
        const alt=options.find(r=>tier(r)<tier(best)&&reserve(r)>=500&&stock(r)>=stock(best)&&
          r.remainingTurns<=best.remainingTurns&&r.usedWild<=best.usedWild&&!r.breakBomb&&!r.breakFlush);
        if(alt){
          best=alt;rule='keepMajor';reason='两名对手中较高的大炸估计约 '+pct(danger)+'。先用'+describe(alt.move)+'，保留五炸或更强的组合应对反压。';
        }
      }
    }
    if(best!==first)return {best,rule,reason};
  }

  // 决策只接受本席观察信息。同一批候选同时服务出牌和复盘说明。
  function choose(s,seat=s.turn,W=WEIGHTS){
    return decide(observe(s,seat),W).action;
  }
  // 能收尾的线路已在上层处理。比较其余合法炸法时，优先保住余牌手数，
  // 再权衡下一次拦截能力、消耗的配牌和本轮是否确实需要高一档的炸弹。
  function chooseBomb(rows,current,urgent){
    const grade=r=>{
      const tier=bombTier(r.move),s=r.strategy;
      return s.bombValue*.40-r.remainingTurns*30-r.usedWild*5-s.lostBombReserve*18
        +(s.provenControl?15:0)+r.move.ids.length*1.8-Math.min(tier,1000)*.08-r.move.power*.52;
    };
    let pick=current;
    for(const r of rows){
      if(!r.move||!bombTier(r.move)||r.remainingTurns>current.remainingTurns)continue;
      if(urgent&&current.strategy.provenControl&&!r.strategy.provenControl)continue;
      if(grade(r)>grade(pick))pick=r;
    }
    return pick;
  }
  function cooperate(o,ranked,best){
    const partner=(o.seat+2)%4,next=(o.seat+1)%4;
    if(o.trick?.seat!==partner)return null;
    const play=o.trick.move,left=o.counts[partner],nextLeft=o.counts[next];
    // 只拦仍会行动的一家。另一位对手已经过牌或出完，不能把零张当成报单。
    const risk=nextLeft===1&&play.type==='single'||nextLeft===2&&play.type==='pair';
    const pass=ranked.find(r=>!r.move);
    if(risk&&pass.strategy.tableVulnerable){
      const covers=ranked.filter(r=>r.move?.type===play.type&&!r.breakBomb&&!r.breakFlush);
      const cover=covers.sort((a,b)=>b.move.power-a.move.power)[0];
      // 报双未必是对子。只为报单补炸，避免用最后的炸弹防一个猜测。
      const block=cover||(nextLeft===1&&ranked.find(r=>r.move&&bombTier(r.move)));
      if(block&&(!best.move||!bombTier(best.move)&&block.move.power>best.move.power)){
        return {row:block,rule:'coverMate'};
      }
    }
    if(!risk&&left<=3&&best.move)return {row:pass,rule:'yieldMate'};
    return null;
  }
  // 末几手的相对接牌能力，只用于比较候选，不把有牌型等同于有更大的牌。
  // 单张结合未见高点与两种王。成组牌还要考虑该席的余张和可压点数范围。
  function replyStrength(read,p,move,level){
    const n=p.count,v=move.power,q=p.odds;
    if(n<move.ids.length)return 0;
    switch(move.type){
      case 'single':{
        const jokers=v>=17?0:v===16?q.big:Math.min(1,q.big+q.small*.8);
        let higher=0;
        for(let r=2;r<=14;r++)if(power(r,level)>v)higher+=read.ranks[r]||0;
        return jokers+(1-jokers)*(1-Math.pow(1-higher/read.unknown,n));
      }
      case 'pair':return v>=17?0:q.pair*Math.min(1,Math.max(.05,(16-v)/12)*Math.sqrt(n/2));
      case 'full':return v>=15?0:q.full*Math.min(1,Math.max(.03,(15-v)/11)*Math.sqrt(n/5));
      case 'triple':return v>=15?0:(q.full*.6+q.pair*.1)*Math.min(1,Math.max(.05,(15-v)/11)*Math.sqrt(n/3));
      default:return q.run*(move.type==='straight'?1:.3)*Math.min(1,(14-v)/6);
    }
  }
  function compareExits(o,read,row){
    const m=row.move;
    let control=1,finishRisk=0;
    for(const p of read.enemies){
      const response=replyStrength(read,p,m,o.level);
      if(p.count===m.ids.length)finishRisk+=response;
      control*=(1-response)*(1-p.odds.bomb);
    }
    // 下家先于搭档行动，能拦截时折减送牌收益。搭档也必须能一次走完。
    const mate=read.mate;
    const feed=mate.count===m.ids.length?replyStrength(read,mate,m,o.level)*
      (1-.55*replyStrength(read,read.next,m,o.level)):0;
    const weight=row.remainingTurns===1?30:9;
    return control*weight-finishRisk*32+feed*18-28*row.remainingTurns-m.power*.48+.65*m.ids.length-row.usedWild*3;
  }

  // V8.7 把同一轮里还能行动的座位和刚刚过牌的座位分开。
  // 本席过牌后，依次走到桌面最大者为止。有人重新压牌时另起一轮判断。
  function replyWindow(o,read){
    const pending=[];
    for(let i=1;i<4;i++){
      const p=read.seats[(o.seat+i)%4];
      if(p.seat===o.trick.seat)break;
      if(p.count)pending.push(p);
    }
    return pending;
  }

  function mayGoOut(p,move){
    if(!p.count||p.count!==move.ids.length)return false;
    switch(move.type){
      case 'single':return move.power<17;
      case 'pair':return move.power<17&&p.odds.pair>.15;
      case 'full':return move.power<15&&p.odds.full>.15;
      case 'triple':return move.power<15;
      case 'pairs':case 'triples':case 'straight':return move.power<14&&p.odds.run>.20;
      default:return false;
    }
  }

  // 临近收尾时，先检查该不该争这一手，再比较同型跟、出炸和过牌。
  // 只在合法候选间重排，沿用保底的收尾、借风、护送和两人残局求解。
  function tempo(o,W,rows,current,rule){
    if(rows.length<2||current.finish||o.finish.length>=2||
       ['saveExit','takeExit','twoStep','keepChain','coverMate'].includes(rule)||
       o.counts.reduce((s,c)=>s+c,0)+o.played.length!==DECK.length)return;
    const tier=r=>r.move?bombTier(r.move):0;
    const stock=r=>r.strategy.bombsAfter;
    const intact=r=>r.move&&!tier(r)&&!r.breakBomb&&!r.breakFlush&&!r.strategy.lostBombReserve;
    const pct=v=>Math.round(v*100)+'%';
    const pick=(row,rule,reason,teamPlan,nextPlan)=>{
      const strategy={...row.strategy,teamPlan,nextPlan};
      return {best:{...row,strategy},rule,reason};
    };
    const seat=o.seat,mateSeat=(seat+2)%4,mateLeft=o.counts[mateSeat],size=o.hand.length;
    const table=o.trick?.move,owner=o.trick?.seat,ownerLeft=o.counts[owner];
    // 无炸可留的短残局，先比较能否接回牌权，再决定先出哪一组。
    if(rule!=='feedShape'&&W.exitMargin&&size<=10&&current.remainingTurns>=1&&current.remainingTurns<=3&&
       (!table||owner!==mateSeat&&current.remainingTurns>1)&&current.move&&!tier(current)&&!stock(current)){
      const options=rows.filter(r=>intact(r)&&r.remainingTurns<=current.remainingTurns);
      if(options.length>1){
        const read=readSeats(o);
        const base=compareExits(o,read,current);
        let best=current,high=base;
        for(const r of options){
          if(!table&&read.min===1&&r.move.type==='single'&&current.move.type!=='single')continue;
          if(!table&&read.enemies.some(p=>mayGoOut(p,r.move))&&!read.enemies.some(p=>mayGoOut(p,current.move)))continue;
          const grade=compareExits(o,read,r);
          if(grade>high){high=grade;best=r;}
        }
        if(high>=base+W.exitMargin&&best!==current){
          const m=best.move,feed=mateLeft===m.ids.length&&replyStrength(read,read.mate,m,o.level)>.3;
          const protect=read.enemies.some(p=>mayGoOut(p,current.move))&&!read.enemies.some(p=>mayGoOut(p,m));
          const aim=protect?'避开对手可能一手接走的牌型。':feed?'搭档剩 '+mateLeft+' 张，有机会同型接完。':
            best.remainingTurns<current.remainingTurns?'这样可减少余牌手数。':'手里没有留炸，优先争取下一轮牌权。';
          return pick(best,'route',
            '比较'+describe(current.move)+'和'+describe(m)+'，选'+describe(m)+'。'+aim,
            feed?'搭档点数仍未知，下家也有可能拦截。':'避免让对手直接接完，同时给搭档保留接手机会。',
            best.strategy.finishMove?'若拿到牌权，可以用'+best.strategy.finishMove+'一次走完。':
              '余牌约 '+best.remainingTurns+' 手，对手跟牌后再比较接回和让牌的成本。');
        }
      }
    }

    if(table&&owner!==mateSeat&&tier(current)){
      if(current.remainingTurns<2||!ownerLeft||!W.waitBomb&&!W.plainReply)return;
      const read=readSeats(o),enemy=read.seats[owner],mate=read.mate;
      const other=enemy===read.next?read.prior:read.next;
      const pending=replyWindow(o,read);
      const canFinish=pending.includes(other)&&mayGoOut(other,table);
      if(canFinish)return;
      // 用低成本同型牌争取这一轮，避免烧掉一次跨牌型接管的机会。
      if(W.plainReply&&ownerLeft>2){
        const plain=rows.find(r=>intact(r)&&stock(r)>stock(current)&&!r.usedWild&&
          r.remainingTurns<=current.remainingTurns+1&&!read.enemies.some(p=>mayGoOut(p,r.move)));
        if(plain)return pick(plain,'holdLast',
          '先跟'+describe(plain.move)+'，不用配牌，手里还能留 '+stock(plain)+' 组炸。直接出'+describe(current.move)+'只能留 '+stock(current)+' 组。',
          '用同型牌给搭档保留接手机会，暂缓动用炸弹。',
          '若对方再压，按最新余张重算威胁。余牌预计还有 '+plain.remainingTurns+' 手。');
      }
      if(!W.waitBomb||ownerLeft<6||read.min<=1)return;
      // 已有明确的抢权信号，手中小四炸成本低，且大王更可能在搭档手里。
      if(rule==='readAttack'&&tier(current)<=407&&mate.odds.big>enemy.odds.big+.25)return;
      const canHelp=pending.includes(mate)&&(
        table.type==='single'&&table.power<=16&&mate.odds.big>.30||
        table.type==='pair'&&table.power<=11&&mate.odds.pair>.74||
        table.type==='full'&&table.power<=10&&mate.odds.full>.68);
      // 余张多时允许等一次。另一家逼近收尾、搭档能接，或需要动用级牌炸，
      // 都增加保留拦截牌的价值。对方有长牌收尾迹象或我方快走时相反。
      const last=!stock(current),counter=other.odds.major>.56&&last;
      const value=(ownerLeft>=17?2:0)-(ownerLeft<=8&&enemy.odds.run>.45?2:0)+
        (current.move.power>=15?3:0)+(current.remainingTurns>=6?1:0)+(last?1:0)+
        (table.type==='full'?2:table.type==='bomb'?1:0)+(other.count>=4&&other.count<=9?2:0)+
        (canHelp?2:0)+(counter?1:0)-(mateLeft&&mateLeft<=3?2:0)-(current.remainingTurns<=2?2:0);
      if(value<W.waitBomb)return;
      const outlook=canHelp?'搭档本轮还有接牌机会。':counter?'另一家对手有大炸的估计约 '+pct(other.odds.major)+'。':
        other.count>=4&&other.count<=9?'另一家对手只余 '+other.count+' 张，要留一次拦截机会。':'现在出炸后预计还需 '+current.remainingTurns+' 手。';
      return pick(rows.find(r=>!r.move),'waitBomb',
        '桌面领先的对手还有 '+ownerLeft+' 张。'+outlook+'先过，留住'+describe(current.move)+'。',
        canHelp?'留给搭档接手，若下家改用炸弹再重新判断。':'本轮可能让出牌权，保留下一次跨牌型拦截的机会。',
        '对方接近一手走完，或我方炸完能收尾时，再考虑出炸。');
    }
    if(table&&owner!==mateSeat&&!current.move&&W.interrupt&&ownerLeft>=3&&ownerLeft<=6){
      const bomb=rows.find(tier);
      if(!bomb||bomb.remainingTurns>5&&!stock(bomb))return;
      const read=readSeats(o),odds=read.seats[owner].odds;
      const five=ownerLeft===5&&Math.max(odds.full,odds.run)>.14;
      const six=ownerLeft===6&&odds.run>.27;
      if(five||six||ownerLeft===3&&stock(bomb)){
        const clue=five&&odds.full>=odds.run?'三带二':five||six?'连续牌':'三张';
        return pick(bomb,'cutOff',
          '对方剩 '+ownerLeft+' 张，若再领出有用'+clue+'收尾的风险，先用'+describe(bomb.move)+'拦下。',
          '避免把下一轮首出直接交给临近收尾的对手。',
          '若保住牌权，余牌预计还要 '+bomb.remainingTurns+' 手，先检查搭档能否接走。');
      }
    }
    if(table&&owner===mateSeat&&W.teamRelay&&mateLeft>=3&&!current.move&&size<=9){
      const reply=rows.find(r=>intact(r)&&r.remainingTurns===1&&r.strategy.finishMove);
      if(!reply)return;
      const read=readSeats(o);
      if(read.enemies.some(p=>mayGoOut(p,reply.move)))return;
      if(mateLeft>=6||read.mate.odds.pair<.5)return pick(reply,'relay',
        '搭档还剩 '+mateLeft+' 张。本席接'+describe(reply.move)+'，余牌可用'+reply.strategy.finishMove+'一次走完。',
        '接手后只剩一手，保留搭档后续回收牌权的机会。',
        '若拿到牌权，直接领出'+reply.strategy.finishMove+'。若被反压，等同型牌接走。');
    }
    if(table||rule==='feedShape'||tier(current)||current.remainingTurns<2||size>14)return;
    // 下家已走完，领牌直接轮到报单或报双的搭档，优先沿用交棒方案。
    if(mateLeft&&mateLeft<=2&&!o.counts[(seat+1)%4])return;
    const good=rows.filter(r=>intact(r)&&r.remainingTurns<=current.remainingTurns);
    const read=readSeats(o);
    const safeLead=r=>!read.enemies.some(p=>mayGoOut(p,r.move));
    if(W.leadLong&&size<=W.leadLong){
      const straight=good.find(r=>r.move.type==='straight'&&(!r.usedWild||r.remainingTurns<current.remainingTurns)&&safeLead(r));
      if(straight&&straight!==current)return pick(straight,'longLead',
        '先领完整的'+describe(straight.move)+'，一次走五张，余牌预计 '+straight.remainingTurns+' 手。',
        '比较过两家余张和连续牌迹象，避免直接送到对手的收尾牌型。',
        straight.strategy.finishMove?'若保住牌权，可用'+straight.strategy.finishMove+'收尾。':'优先保住余牌里的接手牌，再争下一轮。');
    }
    if(W.leadLong&&size<=W.leadLong){
      const cut=good.find(r=>r.move.ids.length>=3&&r.remainingTurns<current.remainingTurns&&
        (!r.usedWild||r.remainingTurns===1)&&safeLead(r));
      if(cut)return pick(cut,'cutTurns',
        '用'+describe(cut.move)+'把余牌从预计 '+current.remainingTurns+' 手减至 '+cut.remainingTurns+' 手。',
        '避开对手可能一手跟完的牌型，保留后手拦截机会。',cut.strategy.nextPlan);
    }
    if(W.teamRelay&&W.readPartner&&mateLeft>=1&&mateLeft<=5&&mateLeft!==read.next.count&&mateLeft!==read.prior.count){
      const mate=read.mate,next=read.next;
      const type=mateLeft===1?'single':mateLeft===2&&mate.odds.pair>.35?'pair':
        mateLeft===5&&mate.odds.full>.30?'full':null;
      const send=good.filter(r=>r.move.type===type&&!r.usedWild&&r.move.power<=9)
        .sort((a,b)=>a.move.power-b.move.power)[0];
      if(send&&send!==current&&replyStrength(read,mate,send.move,o.level)>.22&&
         (next.count<mateLeft||replyStrength(read,next,send.move,o.level)<.50)){
        return pick(send,'feed',
          '搭档剩 '+mateLeft+' 张，试着用低点'+describe(send.move)+'交棒，自己不多拆一手。',
          '下家先行动，结合估计的接牌能力选择送牌时机。',send.strategy.nextPlan);
      }
    }
  }

  // 扣除本手和计划保留的互不占牌的炸弹，单独给副牌排手数。
  function sidePlan(o,row,read){
    const used=new Set(row.move.ids);
    for(const group of row.bombGroups)for(const id of group.ids)used.add(id);
    const side=o.hand.filter(c=>!used.has(c.id));
    const weak=side.filter(c=>power(c.r,o.level)<=10).length;
    if(!side.length)return {size:0,turns:0,weak,lead:null};
    const moves=enumerate(side,o.level).filter(m=>!bombTier(m));
    const plan=planner(side,moves,220);
    const turns=plan.turns(plan.full);
    let lead=null,value=-Infinity;
    for(const m of moves){
      if(!legalMove(m,row.remaining,o.level)||
         read.enemies.some(p=>mayGoOut(p,m))||plan.turns(plan.full^plan.mask(m))>=turns)continue;
      const cost=m.ids.reduce((v,id)=>v+(wild(INDEX[id],o.level)?8:power(INDEX[id].r,o.level)>=15?4:0),0);
      const gain=m.ids.length*4-m.power-cost;
      if(gain>value){lead=m;value=gain;}
    }
    return {size:side.length,turns,weak,lead};
  }
  // 只模拟“余下各席均过”的一个分支。只补入自己的出牌和假设的过牌，
  // 未见牌始终不分配到具体席位。空桌领牌不会再次进入跟牌推演。
  function leadAfterBomb(o,W,bomb){
    const {seat}=o,ids=bomb.move.ids,counts=o.counts.slice();
    const hand=o.hand.filter(c=>!ids.includes(c.id));
    counts[seat]=hand.length;
    const events=[{kind:'play',seat,type:bomb.move.type,size:ids.length}];
    for(let i=1;i<=3;i++){
      const p=(seat+i)%4;
      if(counts[p])events.push({kind:'pass',seat:p});
    }
    const next={...o,hand,counts,trick:null,step:o.step+events.length,
      played:o.played.concat(ids.map(id=>INDEX[id])),history:(o.history||[]).concat(events)};
    return decideCore(next,W).row;
  }
  function describeSide(move){
    if(move.type!=='full')return describe(move);
    const pair=move.ids.find(id=>((move.assign||[]).find(a=>a.id===id)?.r??INDEX[id].r)!==move.main);
    const rank=(move.assign||[]).find(a=>a.id===pair)?.r??INDEX[pair]?.r;
    return rank?'三张 '+rankName(move.main)+' 带一对 '+rankName(rank):describe(move);
  }
  // 比较跟牌、用炸和让牌。仅调整中盘争权，不打断借风、护送和短残局。
  function manageSide(o,W,rows,current,rule){
    const bank=current.strategy.bombsBefore,table=o.trick?.move;
    if(!table||bank<3||current.finish||o.finish.length>=2||rows.length<2||
       ['twoStep','saveExit','takeExit','keepChain','coverMate','feedShape','feed','cutOff'].includes(rule)||
       o.trick.seat%2===o.seat%2||o.counts[o.trick.seat]<=6||
       o.counts.reduce((s,n)=>s+n,0)+o.played.length!==DECK.length)return;
    const read=readSeats(o),owner=read.seats[o.trick.seat];
    if(read.min<=5||read.mate.count>0&&read.mate.count<=3)return;
    const tier=r=>r.move?bombTier(r.move):0,stock=r=>r.strategy.bombsAfter;
    const first=tier(current);
    const natural=rows.filter(r=>r.move&&!tier(r)&&!r.usedWild&&stock(r)>=bank);
    const pick=(row,rule,reason,plan=sidePlan(o,row,read))=>{
      const teamPlan='预留 '+stock(row)+' 组炸。搭档接手时，优先保护搭档的牌权。';
      const nextPlan=!plan.size?'余牌已全能组成炸弹，后面按对手的出牌再选大小。':
        '另有 '+plan.size+' 张副牌，预计 '+plan.turns+' 手。'+
        (plan.lead?'若拿到牌权，可领'+describeSide(plan.lead)+'，届时按新牌面重算。':'先保留整组炸弹，再按桌面决定如何处理副牌。');
      const strategy={...row.strategy,teamPlan,nextPlan};
      return {best:{...row,strategy},rule,reason};
    };
    if(current.move&&!first&&stock(current)>=bank){
      if(rule==='normal'&&natural.includes(current)&&!current.breakBomb&&!current.breakFlush&&
         rows.some(r=>tier(r)&&stock(r)<bank))
        return pick(current,'sideFollow','用'+describeSide(current.move)+' 就能跟牌，不用红心级牌，仍可保留 '+stock(current)+' 组炸。');
      return;
    }
    // 同点牌不同花色可能影响同花顺。按打完后真正能留下的组合比较。
    if(natural.length){
      if(current.move&&table.type!=='single'&&!current.strategy.provenControl){
        const keep=natural.find(r=>r.remainingTurns<=current.remainingTurns+(first?1:0)&&r.move.power<=15&&
          (first||r.move.type==='pair'||r.move.power===current.move.power)&&
          !read.enemies.some(p=>mayGoOut(p,r.move)));
        if(keep&&stock(keep)>stock(current))return pick(keep,'playSide','出'+describeSide(current.move)+' 只留 '+stock(current)+' 组炸。换成'+describeSide(keep.move)+' 也能压住，留 '+stock(keep)+' 组炸。');
      }
      return;
    }
    if(first||!['full','straight','pair'].includes(table.type))return;
    // 只考虑不耗配牌、不拆更大同点炸、且至少还留两组的天然小四炸。
    const bomb=rows.filter(r=>r.move?.type==='bomb'&&r.move.ids.length===4&&r.move.power<=10&&
      !r.usedWild&&!r.breakBomb&&stock(r)>=bank-1).sort((a,b)=>tier(a)-tier(b))[0];
    if(!bomb)return;
    const spare=sidePlan(o,bomb,read);
    if(!spare.lead)return;
    // 在“能组成一手”之外，还要检查拿权后实际会领什么。
    const tryTake=(kind,reason)=>{
      const next=leadAfterBomb(o,W,bomb);
      const breaks=tier(next)||stock(next)<stock(bomb)||next.usedWild;
      const costly=next.move.ids.length<2||next.move.power>11;
      if(breaks||costly){
        if(current.move||rule!=='normal')return;
        const lead=describeSide(next.move);
        const why=tier(next)?'还要再出炸':stock(next)<stock(bomb)?'又会少一组炸':
          next.usedWild?'还要用红心级牌':next.move.ids.length<2?'只走掉一张':'要先动用高点牌';
        const nextPlan='让对手先领，找能直接跟掉副牌的机会。保留 '+bank+' 组炸应对后续。';
        return {best:{...current,strategy:{...current.strategy,nextPlan}},rule:'sideWait',
          reason:'若用'+describe(bomb.move)+'拿权，按当前牌面会先领'+lead+'，'+why+'。这轮先过。'};
      }
      return pick(bomb,kind,reason,{...spare,lead:next.move});
    };

    if(current.move){
      if(current.strategy.provenControl||current.remainingTurns<=2||spare.lead.ids.length<2||
         current.move.ids.length<5&&stock(current)>=bank-1)return;
      if(stock(bomb)>=stock(current)&&spare.turns<=sidePlan(o,current,read).turns+2)
        return tryTake('saveShape','跟'+describeSide(current.move)+' 会少 '+(bank-stock(current))+' 组炸。用'+describe(bomb.move)+'争牌权，另留 '+stock(bomb)+' 组炸。');
      return;
    }
    if(!W.sideAttack||owner.count>22||!spare.weak)return;
    const costly=rows.some(r=>r.move&&!tier(r)&&stock(r)<bank);
    const safe=spare.lead.power<=11&&spare.lead.ids.length>=2;
    const risk=read.enemies.some(p=>p.odds.major>.8);
    if(safe&&spare.turns>=5&&!risk&&(rule!=='waitBomb'||costly)){
      const cost=costly?'同型跟牌会减少留炸，或需要动用配牌。':'缺少能直接接住的天然副牌。';
      return tryTake('sideAttack',cost+'用'+describe(bomb.move)+'争一次领牌，争取把成组的副牌先送走，还留 '+stock(bomb)+' 组炸。');
    }
    if(rule==='normal'&&spare.turns<=4){
      const nextPlan='先留 '+bank+' 组炸，对方余张减少或搭档需要保护时再决定是否拦截。';
      const reason='即使用'+describe(bomb.move)+'抢回牌权，副牌也只剩约 '+spare.turns+' 手。对方还有 '+owner.count+' 张，先过。';
      return {best:{...current,strategy:{...current.strategy,nextPlan}},rule:'sideWait',reason};
    }
  }

  // 未见牌连同搭档一起放入同一个池。即使把能压的牌全给同一人，
  // 也压不住的牌才能用来连续领出。末手只要能合法出完即可。
  function clearLine(o,rows,current){
    const size=o.hand.length;
    if(size<3||size>10||DECK.length-o.played.length-size>19||
       !rows.some(r=>r.move&&r.strategy.provenControl))return;
    const known=new Set([...o.played,...o.hand].map(c=>c.id));
    const unseen=DECK.filter(c=>!known.has(c.id));
    const cap=Math.max(...o.counts.filter((_,p)=>p!==o.seat));
    const possible=enumerate(unseen,o.level).filter(m=>m.ids.length<=cap);
    const stops=new Map();
    for(const m of possible){
      const key=bombTier(m)?'bomb':m.type;
      if(!stops.has(key)||beats(m,stops.get(key)))stops.set(key,m);
    }
    function holds(m){
      const b=stops.get('bomb'),p=stops.get(m.type);
      return !(b&&beats(b,m)||p&&beats(p,m));
    }
    const bit=new Map(o.hand.map((c,i)=>[c.id,1<<i])),full=(1<<size)-1;
    const mask=m=>m.ids.reduce((v,id)=>v|bit.get(id),0);
    const options=o.trick?[...enumerate(o.hand,o.level),...enumerate([...o.hand].reverse(),o.level)]:
      rows.filter(r=>r.move).map(r=>r.move);
    const tails=new Map(),safe=new Map(),memo=new Map([[0,[]]]);
    for(const m of options){
      const bits=mask(m);
      tails.set(bits,m);
      if(holds(m)&&legalMove(m,size,o.level))safe.set(bits,m);
    }
    let budget=1200;
    function path(left){
      if(memo.has(left))return memo.get(left);
      if(tails.has(left))return [tails.get(left)];
      let best=null;
      for(const [bits,m] of safe){
        if((bits&left)!==bits)continue;
        if(--budget<0)break;
        const tail=path(left^bits);
        if(tail&&(!best||tail.length+1<best.length))best=[m,...tail];
        if(best?.length===2)break;
      }
      memo.set(left,best);return best;
    }
    let best;
    for(const r of [current,...rows.filter(r=>r!==current)]){
      if(!r.move||!holds(r.move))continue;
      const tail=path(full^mask(r.move));
      if(!tail||!tail.length)continue;
      if(!best||tail.length<best.tail.length)best={row:r,tail};
      if(tail.length===1)break;
    }
    return best;
  }
  // 报单时比较本轮拦截和下一次接回的价值。未见牌只按点数计数。
  function planFinish(o,W,rows,current,rule){
    if(o.finish.length>=2||current.finish||rows.length<2||
       ['coverMate','feedShape','feed','relay','cutOff'].includes(rule)||
       o.counts.reduce((s,n)=>s+n,0)+o.played.length!==DECK.length)return;
    const table=o.trick?.move,seat=o.seat,size=o.hand.length;
    if(table&&o.trick.seat%2===seat%2)return;
    const choose=(row,rule,reason,teamPlan,nextPlan)=>{
      const strategy={...row.strategy,teamPlan,nextPlan};
      return {best:{...row,strategy},rule,reason};
    };
    // 搭档只剩一两张时，给原来的一手交棒决策留出优先权。
    const mateLeft=o.counts[(seat+2)%4];
    if(W.clearLine&&(!mateLeft||mateLeft>2)){
      const line=clearLine(o,rows,current);
      if(line){
        const {row,tail}=line;
        // 已有两手方案时，不为了避开搭档可能的接手而延长路线。
        if(current.remainingTurns===1&&tail.length>1)return;
        if(row!==current||rule==='normal'&&tail.length>=2){
          const route=[row.move,...tail].map(describe).join(' → ');
          return choose(row,'clearLine','按本席和已出牌核算，前 '+tail.length+' 手没有可压的未见组合，最后一手可以直接走完。',
            '争取先出完，给搭档保留借风机会。','预计 '+(tail.length+1)+' 手出清。'+route+'。');
        }
        return;
      }
    }
    if(W.closeBlock&&table&&!current.move&&rule==='normal'&&size<=18){
      const owner=o.trick.seat,left=o.counts[owner];
      if(left!==5&&left!==6||o.counts[(seat+2)%4]<=3)return;
      const read=readSeats(o),p=read.seats[owner];
      if(read.min<4||p.odds.run<=.15||replyWindow(o,read).length||
         read.enemies.some(p=>p.odds.bomb>.45))return;
      const bomb=rows.find(r=>r.move?.type==='bomb'&&!r.usedWild&&!r.breakBomb&&r.move.ids.length===4);
      if(!bomb)return;
      const lead=leadAfterBomb(o,W,bomb);
      if(!lead.move||bombTier(lead.move)||lead.usedWild||lead.strategy.lostBombReserve||
         lead.move.power>=13||read.enemies.some(p=>mayGoOut(p,lead.move)))return;
      return choose(bomb,'closeBlock','对方剩 '+left+' 张，若继续领连续牌，可能直接走完或只留一张。搭档已过，用'+describe(bomb.move)+'打断。',
        '按公开牌估计，对手尚有炸弹的机会不高，但仍可能反压。','拿权后可先走'+describeSide(lead.move)+'，后续按余牌调整。');
    }
    if(!W.backstop||table||size<3||size>10||rule!=='normal'||
       current.move?.type!=='single'||current.remainingTurns<2||
       !o.counts.some((n,p)=>n===1&&p%2!==seat%2)||
       rows.some(r=>r.move&&r.move.type!=='single'))return;
    const singles=rows.filter(r=>r.move&&!r.usedWild).sort((a,b)=>b.move.power-a.move.power);
    const [high,second]=singles;
    if(!second||high!==current||second.remainingTurns>high.remainingTurns)return;
    const read=readSeats(o),top=high.move.power;
    const unseen=rank=>read.ranks[rank]||0;
    const higher=v=>{
      let n=v<15?read.ws:0;
      for(let r=2;r<=17;r++)if(r!==15&&power(r,o.level)>v)n+=unseen(r);
      return n;
    };
    const gap=higher(second.move.power)-higher(top);
    // 没有额外可压牌时，可留最大的牌等回手。三张残局也比较先挡再接的路线。
    if(size>3&&gap&&read.next.count===1)return;
    if(size===3&&gap>0&&read.next.count===1&&gap*2>read.unknown)return;
    const pressure=higher(top);
    const guard=rankName(high.move.main),now=rankName(second.move.main);
    const defense=gap?'报单对手仍可能接走，留一张更高的牌准备下一次拦截。':'未见牌中，能压这两张单牌的点数相同。';
    const note=pressure?'外面还有 '+pressure+' 张比 '+guard+' 大的牌，归属仍不确定。':'外面已没有更大的单张，仍要留意炸弹。';
    const low=singles.at(-1);
    const plan=size===3?'等单张机会用 '+guard+' 接回，最后走 '+rankName(low.move.main)+'。':
      '留 '+guard+' 保护小牌。若更高牌已出，争取在单张上接回，再领低张。';
    return choose(second,'backstop','先出 '+now+'，保留 '+guard+'。'+defense,note,note+plan);
  }

  // 每副假设牌只在本次决策中存在。对一手假设牌，双方都以本队名次为目标。
  // 过牌按座次结算，含头游出完后仍被压、搭档借风和跳过空座。
  function teamSearch(o,options,read){
    const {seat,level,counts}=o,known=new Set(o.hand.concat(o.played).map(c=>c.id));
    const unseen=DECK.filter(c=>!known.has(c.id)),total=o.hand.length+unseen.length;
    if(unseen.length!==read.unknown||unseen.length+known.size!==DECK.length)return;
    const rng=random(o.played.map(c=>c.id).join('.')+'-'+level+'-'+seat);
    const seats=[1,2,3].map(d=>(seat+d)%4).filter(p=>counts[p]);
    const cache=new Map(),unit=p=>p%2===seat%2?1:-1;
    function list(hand){
      const id=hand.map(c=>c.id).join();
      if(cache.has(id))return cache.get(id);
      const bit=Object.fromEntries(hand.map((c,i)=>[c.id,1<<i]));
      const moves=duelMoves(hand,level).map(m=>({m,bits:m.ids.reduce((n,c)=>n|bit[c],0),
        last:m.type==='single'&&wild(INDEX[m.ids[0]],level)}));
      moves.sort((x,y)=>y.m.ids.length-x.m.ids.length||y.m.power-x.m.power);
      cache.set(id,moves);return moves;
    }
    const full=counts.map(n=>(1<<n)-1),pool=counts.map(()=>[]);
    pool[seat]=list(o.hand);
    const roots=options.map(r=>r.move?pool[seat].find(x=>x.m.key===r.move.key):null);
    if(roots.includes(undefined))return;
    const limit=total<=9?24:total<=11?14:8;
    const seen=new Set(),stats=options.map(()=>({value:0,head:0,double:0,loss:0}));
    let mass=0,completed=0,budget=48000;
    const exhausted={};
    function solve(){
      const mask=full.slice(),memo=new Map();
      // 头游收益加权，双上再加一档。已拿头游时按二、三、末游区分。
      function play(p,x,first,second,alpha,beta){
        mask[p]^=x.bits;
        let value;
        if(!mask[p]){
          if(first<0)first=p;
          else if(second<0){
            if(unit(first)===unit(p))value=unit(first)*4.5;
            else second=p;
          }else value=unit(first)*(unit(first)===unit(p)?3:2);
        }
        if(value===undefined){
          let next=(p+1)%4;
          while(!mask[next])next=(next+1)%4;
          value=search(next,p,x.m,first,second,alpha,beta);
        }
        mask[p]^=x.bits;
        return value;
      }
      function pass(p,owner,table,first,second,alpha,beta){
        let next=(p+1)%4;
        while(next!==owner&&!mask[next])next=(next+1)%4;
        if(next!==owner)return search(next,owner,table,first,second,alpha,beta);
        if(!mask[next]){
          next=(owner+2)%4;
          if(!mask[next]){
            next=(owner+1)%4;
            while(!mask[next])next=(next+1)%4;
          }
        }
        return search(next,-1,null,first,second,alpha,beta);
      }
      function search(p,owner,table,first,second,alpha,beta){
        if(--budget<0)throw exhausted;
        const hands=mask[0]|mask[1]<<5|mask[2]<<10|mask[3]<<15;
        const key=((((hands*4+p)*5+first+1)*5+second+1)*5+owner+1)*2048+
          (table?typeId[table.type]*160+table.ids.length*18+table.power:0);
        if(memo.has(key))return memo.get(key);
        const max=unit(p)>0,lo=alpha,hi=beta;
        let v=max?-5:5;
        for(const x of pool[p]){
          if((x.bits&mask[p])!==x.bits||x.last&&mask[p]!==x.bits||!beats(x.m,table))continue;
          const score=play(p,x,first,second,alpha,beta);
          if(max){v=Math.max(v,score);alpha=Math.max(alpha,v);}
          else {v=Math.min(v,score);beta=Math.min(beta,v);}
          if(alpha>=beta)return v;
        }
        if(table){
          const skip=pass(p,owner,table,first,second,alpha,beta);
          v=max?Math.max(v,skip):Math.min(v,skip);
        }
        if(lo<v&&v<hi)memo.set(key,v);
        return v;
      }
      return roots.map(x=>x?play(seat,x,o.finish[0]??-1,-1,-5,5):
        pass(seat,o.trick.seat,o.trick.move,o.finish[0]??-1,-1,-5,5));
    }
    const typeId=Object.fromEntries(Object.keys(TYPES).map((t,i)=>[t,i]));
    // 用同一批假设比较每个合法开局，不能只给某一条路线抽到容易的牌。
    const ids=unseen.map((_,i)=>i);
    for(let k=0;k<limit*3&&seen.size<limit;k++){
      for(let i=ids.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}
      let offset=0;
      const deal=seats.map(p=>ids.slice(offset,offset+=counts[p]).sort((a,b)=>a-b));
      const key=deal.join('/');
      if(seen.has(key))continue;
      seen.add(key);
      let w=1;
      for(let j=0;j<seats.length;j++){
        const p=seats[j],hand=deal[j].map(i=>unseen[i]),q=read.seats[p];
        pool[p]=list(hand);
        // 只调整权重，过牌可能是主动让牌，不能确定没有相应牌型。
        if(hand.some(c=>c.r===17))w*=Math.max(.25,Math.min(2,q.odds.big*unseen.length/hand.length));
        if(hand.length===2&&pool[p].some(x=>x.m.type==='pair'))w*=.65+q.odds.pair;
        if(q.passes.single&&hand.length===1&&power(hand[0].r,level)>=14)w*=.45;
      }
      let scores;
      try{scores=solve();}catch(e){if(e===exhausted)break;throw e;}
      mass+=w;completed++;
      scores.forEach((value,i)=>{
        const s=stats[i];
        s.value+=w*value;s.head+=w*(value>0);s.double+=w*(value===4.5);s.loss+=w*(value===-4.5);
      });
    }
    if(!mass||completed<Math.min(4,seen.size))return;
    const base=stats[0],old=options[0].move;
    // 下家有机会立刻报完时，避免为了可能的二游让出本来能挡住的单张。
    const block=counts[(seat+1)%4]===1&&old&&old.type==='single';
    let best=0;
    for(let i=1;i<stats.length;i++){
      const t=stats[i],move=options[i].move;
      if(block&&(!move||move.type==='single'&&move.power<old.power)&&
         unseen.some(c=>power(c.r,level)>(move||o.trick.move).power&&power(c.r,level)<=old.power))continue;
      if(t.head<base.head-.03*mass||t.loss>base.loss+.05*mass)continue;
      if(t.value<=base.value+.13*mass||t.value<=stats[best].value)continue;
      best=i;
    }
    if(best)return {row:options[best],completed,more:stats[best].double>base.double,first:stats[best].head>base.head+.01*mass};
  }
  function teamFinish(o,W,rows,current,rule){
    if(o.finish.length>=2||o.hand.length<2||rows.length<2||current.finish||
       ['coverMate','twoStep','clearLine','backstop','closeBlock','cutOff'].includes(rule)||
       o.counts.reduce((s,n)=>s+n,0)+o.played.length!==DECK.length)return;
    const mate=(o.seat+2)%4,left=o.counts[mate],owner=o.trick?.seat,table=o.trick?.move;
    const pick=(row,rule,reason,teamPlan,nextPlan)=>{
      const strategy={...row.strategy,teamPlan,nextPlan};
      return {best:{...row,strategy},rule,reason};
    };
    const total=DECK.length-o.played.length;
    if(W.pairSearch&&total<=12&&Math.max(...o.counts)<=5){
      const same=(a,b)=>a.move?.key===b.move?.key;
      const options=[current,...rows.filter(r=>!same(r,current))];
      const line=teamSearch(o,options,readSeats(o));
      if(!line)return;
      const {row}=line,m=row.move;
      const wind=!left,behind=left&&o.finish.length>0;
      const goal=wind?'搭档已是头游，抢二游争双上。':behind?'对手已拿头游，争取二游避免双下。':
        line.first?'先争取本队头游。':'兼顾本队头游和搭档的第二个名次。';
      const aim=wind||behind?'':!m&&owner===mate?'让搭档继续控牌。':!m?'保留接手牌，暂不争这一轮。':
        m.ids.length===left&&line.more?'搭档余 '+left+' 张，有机会直接接走。':'本席先争牌权。';
      const text='用 '+line.completed+' 种可能的余牌分布比较，选'+describe(m)+'。'+aim+goal;
      const plan=m?row.strategy.finishMove?'若拿住牌权，余下'+row.strategy.finishMove+'可一手走完。':
        '预计余下 '+row.remainingTurns+' 手，重新比较回手和交棒时机。':
        '本轮先让过，牌权归属仍取决于余下座位的行动。';
      const tag=wind?'secondSeat':behind?'stopSweep':!m?'letMate':m.ids.length===left&&line.more?'pairRelay':'takeLead';
      return pick(row,tag,text,'比较不同的未见牌分布，搭档和对手的实际手牌仍未知。',plan);
    }
    if(!W.pairGuard||!left||left>6||!table||owner===mate||o.finish.length||
       rule!=='normal'||!current.move||current.remainingTurns<2||o.hand.length>15)return;
    const read=readSeats(o),pass=rows.find(r=>!r.move),after=replyWindow(o,read);
    if(!pass||after.some(p=>p!==read.mate&&mayGoOut(p,table)))return;
    const pending=after.includes(read.mate);
    if(bombTier(current.move)&&current.strategy.bombsBefore===1&&o.counts[owner]>=7&&
       (pending||current.remainingTurns>=3)&&read.min>=3){
      const why=pending?'本轮还会轮到搭档。':'搭档已过，本轮可能让出牌权。';
      return pick(pass,'keepGuard','对方还剩 '+o.counts[owner]+' 张，炸完自己仍要约 '+current.remainingTurns+' 手。'+why+'先留最后的'+describe(current.move)+'。',
        '搭档还剩 '+left+' 张，保留一次跨牌型拦截机会。',
        '对手逼近出完，或搭档被截需要接回时，再评估是否出炸。');
    }
    // 报单可以直接接完。报双则要有拆散的迹象，且本席只余这一张
    // 最高单牌保护低张。搭档还剩三张时不凭张数让出牌权。
    const split=left===2&&read.mate.odds.pair<.40&&!current.strategy.bombsBefore&&
      !current.strategy.provenControl&&o.hand.some(c=>power(c.r,o.level)<=9);
    if((left===1||split)&&pending&&read.min>=3&&table.type==='single'&&current.move.type==='single'&&
       current.move.power>=14&&!o.hand.some(c=>power(c.r,o.level)>current.move.power)&&
       replyStrength(read,read.mate,table,o.level)>.24){
      const why=left===1?'搭档报单，仍有机会跟完。':'搭档剩两张，估计更可能是散牌，本席低张还需要保护。';
      return pick(pass,'keepHigh',why+'先过，留住'+describe(current.move)+'。',
        '下家先行动，搭档未必能接走。','若下家抬高单张、搭档未接，考虑再用大牌接回。');
    }
  }

  function decideCore(o,W=WEIGHTS,rankedInput=null) {
    const duel=W.duel&&duelOpponent(o),duelPool=duel?duelMoves(o.hand,o.level):null;
    const seat=o.seat, ranked=rankedInput||analyse(o,weightsFor(o,W),duelPool);
    let rows=ranked;
    const oppActive=o.counts.filter((c,i)=>i%2!==o.seat%2&&c>0);
    const oppMinAll=oppActive.length?Math.min(...oppActive):27;
    // 硬规则：整局第一手（空桌面）不允许单出王。除非手里只有王这一种合法出牌。
    if(o.step===0&&!o.trick&&rows.length){
      const isJoker=m=>m&&m.type==='single'&&INDEX[m.ids[0]].r>=16;
      const filtered=rows.filter(r=>!isJoker(r.move));
      if(filtered.length) rows=filtered;
    }
    // 合作规则：桌面由搭档控制时，通常不压搭档的牌；但对手快走完（≤1 张）时必须抢回牌权拦截。
    if(W.partnerHold&&o.trick&&o.trick.seat%2===o.seat%2){
      const oppMin=Math.min(...o.counts.filter((c,i)=>i%2!==o.seat%2));
      const partnerLeft=o.counts[(o.seat+2)%4];
      const partnerPlay=o.trick.move;
      // 让牌给搭档：搭档的牌够大（A 及以上）或搭档快走完时，不抢他的牌权
      const partnerStrong=partnerPlay&&(partnerPlay.power>=14||bombTier(partnerPlay)>0);
      // 搭档“送牌”：他出小牌、我手里只剩少量牌且能同型接走 → 应该接过来自己冲
      const canTakeFeed=o.hand.length<=8&&partnerPlay&&partnerPlay.power<=8&&bombTier(partnerPlay)===0
        &&rows.some(r=>r.move&&r.move.type===partnerPlay.type&&r.move.power>partnerPlay.power&&bombTier(r.move)===0&&!r.move.ids.some(id=>wild(INDEX[id],o.level)));
      // 搭档出小牌时，用中档牌“顺走一轮”也划算：敌人压不起我们就接管，压得起就消耗对手
      const partnerLeft2=o.counts[(o.seat+2)%4];
      const allowShed=o.hand.length<=12&&partnerLeft2>=3&&partnerPlay&&partnerPlay.power<=10
        &&rows.some(r=>r.move&&bombTier(r.move)===0&&!r.finish&&r.move.power>=9&&r.move.power<=13&&!r.move.ids.some(id=>wild(INDEX[id],o.level)));
      const letPartner=!canTakeFeed&&!allowShed&&(oppMin>1||partnerStrong);   // 对手只剩 1 张时，只有搭档出的牌足够大才让牌
      if(allowShed){
        // 顺走一轮：优先出中档牌（9~13），不拆炸弹/同花顺、不烧配牌
        const shedRows=rows.filter(r=>r.move&&bombTier(r.move)===0&&!r.finish&&r.move.power>=9&&r.move.power<=13
          &&!(r.breakBomb>0)&&!(r.breakFlush)&&!r.move.ids.some(id=>wild(INDEX[id],o.level)));
        // 顺走时出“刚好能压住”的最小中档牌，保留更大的牌
        if(shedRows.length)rows=shedRows.slice().sort((a,b)=>a.move.power-b.move.power);
      }
      if(canTakeFeed){
        // 接搭档的送牌：直接选同型更大的牌（不再考虑过牌）
        const beatRows=rows.filter(r=>r.move&&r.move.type===partnerPlay.type&&r.move.power>partnerPlay.power&&!r.move.ids.some(id=>wild(INDEX[id],o.level)));
        if(beatRows.length)rows=beatRows;
      }
      if(letPartner){
        const keep=rows.filter(r=>!r.move||r.finish);
        if(keep.length)rows=keep;
      }
    }
    // 防跑牌：领出时若对手只剩 1 张，避免送出单张（除非只剩单张可选）。
    if(W.antiRunout&&!o.trick&&rows.length&&oppActive.length){
      const minOpp=oppMinAll;
      if(minOpp<=1){
        const nonSingle=rows.filter(r=>r.move&&r.move.type!=='single');
        if(nonSingle.length)rows=nonSingle;
        else {
          // 只剩单张可领时：对手只剩 1 张，必须领最大的单张去堵
          const singles=rows.filter(r=>r.move&&r.move.type==='single');
          if(singles.length===rows.length)rows=singles.sort((a,b)=>b.move.power-a.move.power);
        }
      }
    }
    // 尾牌阻击二：下家对手只剩 1 张时，跟单张要尽量出大牌盖住桌面，
    // 让下家无法用他最后一张单牌抢走牌权（必要时压搭档的单张也算合理）。
    if(W.antiRunout&&o.trick&&o.trick.move.type==='single'){
      const nextOpp=o.counts[(o.seat+1)%4];
      if(nextOpp===1){
        const singles=rows.filter(r=>r.move&&r.move.type==='single');
        if(singles.length){
          // 提高阻击成功率：按“点数 - 王的额外成本”排序；王仍可用，只是不鼓励
          const key=r=>{
            const isJoker=r.move.ids.some(id=>INDEX[id].r>=16);
            return r.move.power-(isJoker?6:0)-(isJoker?0.5:0);
          };
          rows=singles.slice().sort((a,b)=>key(b)-key(a));
        }
      }
    }
    // 大牌经济：开局/中盘不为了赢一手小牌甩王（能走完或对手快走完时除外）。
    if(W.jokerHold&&rows.length>1&&o.trick&&bombTier(o.trick.move)===0&&o.trick.move.power<=8&&o.hand.length>3){
      // 对方出小牌（≤8）时，不用王去压；留着王做控制/收尾
      const isJoker=r=>r.move&&r.move.type==='single'&&INDEX[r.move.ids[0]].r>=16;
      const keep=rows.filter(r=>!isJoker(r)||r.finish);
      if(keep.length)rows=keep;
    }
    // 三带二带王：有替代解释时不出（除非能直接走完）
    if(rows.length>1){
      const carryJoker=r=>{
        if(!r.move||r.move.type!=='full'||r.finish)return false;
        const cnt={}; for(const id of r.move.ids){const k=INDEX[id].r;cnt[k]=(cnt[k]||0)+1;}
        return r.move.ids.some(id=>{const rk=INDEX[id].r;return rk>=16 && cnt[rk]===2;});
      };
      const keep=rows.filter(r=>!carryJoker(r));
      if(keep.length)rows=keep;
    }
    // 3) 搭档快走完时：领出优先小单张/小对子喂牌
    // 新版保留评分中的低点交棒奖励，不强行拆牌去配合尚不确定的尾牌。
    if(W.escortLead && !W.cooperate && !o.trick && rows.length>1){
      const partner=o.counts[(o.seat+2)%4];
      const partnerSeat=(o.seat+2)%4;
      // 搭档出过对子，说明他手里可能有对子结构
      const partnerPlayedPair=(o.history||[]).some(h=>h.kind==='play'&&h.seat===partnerSeat&&h.type==='pair');
      // 喂牌规则：剩 1 张喂单张；剩 2 张喂对子；剩 3 张以单张为主（他接不了三张/三带二），有对子迹象时可喂小对子
      let want=[];
      if(partner===1) want=['single'];
      else if(partner===2) want=['pair'];
      else if(partner===3) want=partnerPlayedPair?['pair','single']:['single'];
      if(want.length){
        const feedRows=rows.filter(r=>r.move&&want.includes(r.move.type)&&r.move.power<=8);
        if(feedRows.length)rows=feedRows.concat(rows.filter(r=>!feedRows.includes(r)));
      }
    }
    // 拆炸弹去压小牌：不划算（除非对手快走完、自己能走完、或这一手本身就是炸弹/同花顺）
    if(W.reserveBomb && o.trick && bombTier(o.trick.move)===0 && o.trick.move.power<=8 && rows.length>1){
      // 无论对手剩几张，都不拆炸弹去凑别的牌型；要拦就直接把炸弹当炸弹打
      const rc={}; for(const c of o.hand) rc[c.r]=(rc[c.r]||0)+1;
      const bombRanks=new Set(Object.keys(rc).filter(r=>rc[r]>=4&&+r<16).map(Number));
      const splits=r=>r.move&&bombTier(r.move)===0&&!r.finish&&r.move.ids.some(id=>bombRanks.has(INDEX[id].r));
      const keep=rows.filter(r=>!splits(r));
      if(keep.length)rows=keep;
    }
    // 领出时也不拆炸弹：手里牌还多、对手不急时，不把同点数≥4张拆成钢板/三带二/连对等普通牌型。
    // 2026-12-06 修：机器领出时会把 4~5 张 2 拆出一个钢板/三带二（如 AAA+222），白送炸弹。
    if(W.reserveBomb && !o.trick && rows.length>1 && !rows.some(r=>r.finish) && o.hand.length>6){
      const oppMinL=Math.min(...o.counts.filter((c,i)=>i%2!==o.seat%2&&c>0),99);
      if(oppMinL>2){
        const nat={},all={};
        for(const c of o.hand){all[c.r]=(all[c.r]||0)+1;if(!wild(c,o.level))nat[c.r]=(nat[c.r]||0)+1;}
        const bombRanks=new Set();
        for(const k of Object.keys(all)){
          const rr=+k;if(rr>=16)continue;
          const n=all[rr]||0,natN=nat[rr]||0;
          if(rr===o.level){ if(natN>=3&&n>=4)bombRanks.add(rr); }
          else if(n>=4)bombRanks.add(rr);
        }
        const splitsBomb=r=>r.move&&bombTier(r.move)===0&&!r.finish&&r.move.ids.some(id=>bombRanks.has(INDEX[id].r));
        const keep=rows.filter(r=>!splitsBomb(r));
        if(keep.length)rows=keep;
      }
    }
    // 用配牌去压对方小牌：浪费（除非能走完、对手快走完、或组成炸弹/同花顺）
    if(W.reserveWild && o.trick && bombTier(o.trick.move)===0 && o.trick.move.power<=8 && rows.length>1){
      const oppMinW=Math.min(...o.counts.filter((c,i)=>i%2!==o.seat%2));
      if(oppMinW>2){
        const burnsWild=r=>r.move&&bombTier(r.move)===0&&!r.finish&&r.move.ids.some(id=>wild(INDEX[id],o.level));
        const keep=rows.filter(r=>!burnsWild(r));
        if(keep.length)rows=keep;
      }
    }
    // 开局（手牌多、对手不急）跟对手的小牌：先顺走中小牌，不急着用大牌抢牌权
    if(W.freeRide && o.trick && bombTier(o.trick.move)===0 && o.trick.move.power<=8 && o.hand.length>10){
      const oppMinF=Math.min(...o.counts.filter((c,i)=>i%2!==o.seat%2));
      if(oppMinF>3 && rows.length>1){
        const cheap=rows.filter(r=>r.move && bombTier(r.move)===0 && !r.finish && r.move.power<=10 && !r.move.ids.some(id=>wild(INDEX[id],o.level)));
        if(cheap.length)rows=cheap;
      }
    }
    // 对手（非搭档）快走完且桌面在他手上：能压就必须压，不允许“看着对手走完”
    if(W.urgentBeat && o.trick && o.trick.seat%2!==o.seat%2 && o.counts[o.trick.seat]<=2){
      const canBeat=rows.filter(r=>r.move);
      if(canBeat.length)rows=canBeat;
    }
    // 顺牌从小的开始：非紧急时不用 A 及以上/王/级牌去压小牌（留着阻击）
    if(W.controlSave && o.trick && bombTier(o.trick.move)===0 && rows.length>1){
      const nextOppC2=o.counts[(o.seat+1)%4];
      if(nextOppC2>2){
        const safeRows=rows.filter(r=>r.move&&!r.finish&&bombTier(r.move)===0&&r.move.ids.every(id=>power(INDEX[id].r,o.level)<14));
        if(safeRows.length&&safeRows.length<rows.length)rows=safeRows.concat(rows.filter(r=>!safeRows.includes(r)));
      }
    }
    const jokersHand=o.hand.filter(c=>c.r>=16).length;
    const wildsHand=o.hand.filter(c=>wild(c,o.level)).length;
    let bombGroups=0;{const rc={};for(const c of o.hand)rc[c.r]=(rc[c.r]||0)+1;bombGroups=Object.values(rc).filter(n=>n>=4).length;}
    const richControlFlag=bombGroups>=2||(bombGroups>=1&&jokersHand>=2)||jokersHand>=3||(bombGroups>=1&&jokersHand>=1&&wildsHand>=1);
    // 同花顺/炸弹级牌型保留：中前期、对手都还远、自己牌还多时，不拿它们去压普通牌
    if(W.flushHold && o.trick && bombTier(o.trick.move)===0 && rows.length>1){
      const oppMinH=Math.min(...o.counts.filter((c,i)=>i%2!==o.seat%2));
      if(!richControlFlag && oppMinH>10 && o.hand.length>=10 && o.trick.move.power<=10){
        const plain=rows.filter(r=>r.move&&bombTier(r.move)===0);
        if(plain.length)rows=plain;
      }
    }
    // 配牌同时可做普通顺子与同花顺且用同一批牌：永远选同花顺（同花顺严格更强，不额外消耗牌）
    if(W.flushDominance && rows.length>1){
      const flushSets=new Set(rows.filter(r=>r.move&&r.move.type==='flush').map(r=>r.move.ids.slice().sort().join(',')));
      if(flushSets.size){
        const keep=rows.filter(r=>{
          if(!r.move||r.move.type!=='straight')return true;
          return !flushSets.has(r.move.ids.slice().sort().join(','));
        });
        if(keep.length)rows=keep;
      }
    }
    // 残局领出：手里只剩几手牌时，先用“大一点的多张组”保持牌权，而不是先甩小单张把牌权送人
    if(W.endgameHold && !o.trick && o.hand.length<=6 && !rows.some(r=>r.finish)){
      const strong=rows.filter(r=>r.move&&r.move.ids.length>=2&&r.move.power>=10&&!(r.move.type==='bomb'&&r.move.ids.length<4)&&r.move.ids.filter(id=>INDEX[id].r===o.level).length<2&&!r.move.ids.some(id=>wild(INDEX[id],o.level)));
      if(strong.length){
        const keep=strong.filter(r=>r.move.ids.length>=2);
        if(keep.length)rows=keep;
      }
    }
    // 级牌对/三张是回收牌权的关键：手牌还多、又不能一把走完时，不领出两张以上级牌
    if(W.levelPairHold && !o.trick && !rows.some(r=>r.finish) && o.hand.length>=5){
      const spends=r=>r.move&&bombTier(r.move)===0&&r.move.ids.filter(id=>INDEX[id].r===o.level).length>=2;
      const keep=rows.filter(r=>!spends(r));
      if(keep.length)rows=keep;
    }
    // 对方同花顺：用“够用且不浪费”的炸弹回应——优先少张数、不烧配牌、不用级牌
    if(W.flushCounter && o.trick && o.trick.move.type==='flush' && rows.length>1){
      const cost=r=>{
        if(!r.move)return 1e9;
        const wildUsed=r.move.ids.filter(id=>wild(INDEX[id],o.level)).length;
        const levelUsed=r.move.ids.filter(id=>INDEX[id].r===o.level).length;
        return r.move.ids.length + wildUsed*6 + levelUsed*2;
      };
      const candidates=rows.filter(r=>r.move);
      if(candidates.length>1){
        candidates.sort((a,b)=>(a.finish?-999:0)+(cost(a))-((b.finish?-999:0)+cost(b)));
        rows=candidates;
      }
    }
    // 配牌要省着用：领出时不用配牌去凑对子/三张/三带二（除非能走完或搭档快出完）
    if(W.reserveWild && !o.trick && !rows.some(r=>r.finish) && o.hand.length>4 && o.counts[(o.seat+2)%4]>3 && rows.length>1){
      const burnsWild=r=>r.move&&bombTier(r.move)===0&&['pair','triple','full'].includes(r.move.type)&&r.move.ids.some(id=>wild(INDEX[id],o.level));
      const keep=rows.filter(r=>!burnsWild(r));
      if(keep.length)rows=keep;
    }
    // 手里有控制牌（级牌/王/配牌）且只剩几手时：先把小单张走掉，留着控制牌回收
    // 组牌原则：同点数的对子/三张/炸弹默认作为一个单元，只有真正散在外面的单张才先走。
    // 要拆组必须先有充分理由（这一手能直接走完、对手马上跑掉等）；本规则不提供这种理由，所以一律不拆。
    if(W.shedSmallLead && !o.trick && !rows.some(r=>r.finish) && o.hand.length<=8){
      const oppMinS=Math.min(...o.counts.filter((c,i)=>i%2!==o.seat%2&&c>0),99);
      const handCounts={};for(const c of o.hand)handCounts[c.r]=(handCounts[c.r]||0)+1;
      const hasControl=o.hand.some(c=>c.r>=16||c.r===o.level||wild(c,o.level))||Object.values(handCounts).some(n=>n>=4);
      if(hasControl&&oppMinS>2){
        const lowSingles=rows.filter(r=>r.move&&r.move.type==='single'&&r.move.power<=8
          &&r.move.ids.every(id=>handCounts[INDEX[id].r]===1)
          &&!(r.breakBomb>0)&&!(r.breakFlush)&&!r.usedWild);
        if(lowSingles.length)rows=lowSingles;
      }
    }
    // 炸弹留着关键局：手里还有不少牌、对手不急着走时，领出优先普通牌（先把散牌处理掉）
    if(W.bombLeadHold && !o.trick && !rows.some(r=>r.finish) && o.hand.length>5 && rows.length>1){
      const oppMinB2=Math.min(...o.counts.filter((c,i)=>i%2!==o.seat%2&&c>0),99);
      if(oppMinB2>3){
        const plain=rows.filter(r=>r.move&&bombTier(r.move)===0);
        if(plain.length)rows=plain;
      }
    }
    // 隐忍过牌：对手出中档牌型、局面不急时，不为了压住而过度消耗大牌/拆结构，让对手先出
    // 变体开关（默认 0 = 线上行为不变）：
    //   patientPassNoForce=1  只优先便宜接牌，不因为“没有便宜牌”而强制过牌
    //   patientPassMinHand=N  要求手牌数 > N（默认 8）
    //   patientPassMaxPower=N 桌面牌力上限（默认 13，可降到 12 以排除 K）
    if(W.patientPass && o.trick && o.trick.seat%2!==o.seat%2 && bombTier(o.trick.move)===0 && o.trick.move.power>=10 && o.trick.move.power<=(W.patientPassMaxPower||13) && o.hand.length>(W.patientPassMinHand??8) && !rows.some(r=>r.finish)){
      const oppMinP=Math.min(...o.counts.filter((c,i)=>i%2!==o.seat%2&&c>0),99);
      if(oppMinP>5){
        const beats=rows.filter(r=>r.move&&bombTier(r.move)===0);
        const cheap=beats.filter(r=>!bigPlay(r.move,o.level)&&!(r.breakBomb>0)&&!(r.breakFlush));
        if(cheap.length){
          rows=cheap.concat(rows.filter(r=>!cheap.includes(r)));
        }else if(beats.length&&!W.patientPassNoForce){
          const passRow=rows.find(r=>!r.move);
          if(passRow)rows=[passRow];
        }
      }
    }
    let best=rows[0],rule='normal';
    if(!best)throw Error('没有可用动作');
    // 喂牌、护炸和过牌偏好只能调整顺序，不能吞掉收尾路线。
    if(W.finishPlan!==false && o.hand.length<=10){
      const finish=ranked.filter(r=>r.finish);
      if(finish.length){
        if(!best.finish)best=finish.sort((a,b)=>bombTier(b.move)-bombTier(a.move)||b.move.power-a.move.power)[0];
        rule='finish';
      }else if(W.twoStep!==false && o.hand.length>=2){
        const capacity=Math.max(0,...oppActive);
        const exits=ranked.filter(r=>r.move&&r.remainingTurns===1&&r.strategy.finishMove&&
          (r.strategy.controlExit||(capacity<4&&capacity<r.move.ids.length)));
        if(exits.length){
          if(!exits.includes(best))best=exits[0];
          rule='twoStep';
        }
      }
    }
    // 已验证的直出、控牌两手收尾优先。搭档占先时，仍交给配合规则判断。
    if(W.planExit&&rule==='normal'&&!best.finish&&(!o.trick||o.trick.seat%2!==seat%2)&&o.hand.length<=16){
      const feedsRival=r=>r.move.type==='single'&&oppActive.includes(1)||
        r.move.type==='pair'&&oppActive.includes(2);
      const exits=ranked.filter(r=>r.move&&r.remainingTurns===1&&r.strategy.finishMove);
      // 只认余下整手恰好能组成一副炸弹、同花顺或四王，不能只看手里是否含炸。
      const reserve=exits.find(r=>!(o.step===0&&r.move.type==='single'&&r.move.power>=16)&&!bombTier(r.move)&&r.strategy.finishBomb&&!feedsRival(r));
      if(reserve&&best!==reserve){
        best=reserve;rule='saveExit';
      }else if(!reserve&&o.trick&&(!best.move||best.remainingTurns>1)){
        const take=exits.find(r=>!feedsRival(r)||r.move.power>=14);
        if(take){best=take;rule='takeExit';}
      }
    }
    if(!duel&&!best.finish&&rule!=='twoStep'){
      if(W.cooperate&&rule==='normal'){
        const team=cooperate(o,ranked,best);
        if(team){best=team.row;rule=team.rule;}
      }
      if(W.bombPlan&&rule==='normal'&&!best.strategy.finishMove&&(!o.trick||o.trick.seat%2!==seat%2)&&best.strategy.bombsBefore>=2){
        const setup=ranked.find(r=>r.move&&!bombTier(r.move)&&r.strategy.onlyBombs&&r.strategy.bombsAfter>=2&&r.remainingTurns<=best.remainingTurns&&
          !(r.move.type==='single'&&(oppActive.includes(1)||o.step===0&&r.move.power>=16))&&
          !(r.move.type==='pair'&&oppActive.includes(2)));
        if(setup&&setup!==best){best=setup;rule='keepChain';}
      }
      if(W.bombPlan&&best.move&&bombTier(best.move)){
        const choice=chooseBomb(ranked,best,oppMinAll<=3);
        if(choice!==best){
          best=choice;
          if(rule!=='coverMate')rule='balanceBomb';
        }
      }
    }
    let adaptive;
    if(!duel&&!best.finish&&!['twoStep','saveExit','takeExit','coverMate'].includes(rule)&&(!o.trick||o.trick.seat%2!==seat%2)){
      adaptive=adaptPlay(o,W,ranked,best);
      if(adaptive){best=adaptive.best;rule=adaptive.rule;}
    }
    if(!duel){
      const shift=tempo(o,W,ranked,best,rule);
      if(shift){best=shift.best;rule=shift.rule;adaptive=shift;}
    }
    if(!duel&&W.sidePlan&&best.strategy.bombsBefore>=3){
      const side=manageSide(o,W,ranked,best,rule);
      if(side){best=side.best;rule=side.rule;adaptive=side;}
    }
    if(!duel&&(W.clearLine||W.backstop||W.closeBlock)&&!best.finish&&o.hand.length<=18){
      const exit=planFinish(o,W,ranked,best,rule);
      if(exit){best=exit.best;rule=exit.rule;adaptive=exit;}
    }
    if(!duel&&W.teamFinish&&!best.finish){
      const team=teamFinish(o,W,ranked,best,rule);
      if(team){best=team.best;rule=team.rule;adaptive=team;}
    }
    if(duel&&!best.finish&&rule!=='twoStep'&&ranked.length>1){
      const solved=solveDuel(o,duel,duelPool,ranked,best);
      if(solved&&solved!==best){best=solved;rule='duel';}
    }
    const action=best.move?{seat,kind:'play',move:best.move}:{seat,kind:'pass'};
    let reason=adaptive?.reason||best.reasons.slice(0,2).join('');
    if(rule==='yieldMate')reason=o.counts[(seat+2)%4]===0?'搭档刚走完，若无人再压就可借风领出，先留住手里的牌。':'搭档只剩 '+o.counts[(seat+2)%4]+' 张，先让搭档争取继续领出。';
    if(rule==='coverMate')reason='下家只剩 '+o.counts[(seat+1)%4]+' 张，可能接走搭档这手牌，用'+describe(best.move)+'拦截。';
    if(rule==='keepChain')reason='先出'+describe(best.move)+'，余牌还可分成 '+best.strategy.bombsAfter+' 组不重叠的炸弹类组合。';
    if(rule==='balanceBomb'){
      const reserve=best.strategy.bombPlan;
      reason='比较了能出的炸弹，选'+describe(best.move)+'。'+(reserve.length?'还能保留'+reserve.join('、')+'。':best.strategy.finishMove?'余牌可用'+best.strategy.finishMove+'收尾。':'余牌预计还要 '+best.remainingTurns+' 手，兼顾配牌消耗和接下来的牌权。');
    }
    if(rule==='saveExit')reason='先出'+describe(best.move)+'，留下完整的'+best.strategy.finishMove+'，下次有机会压牌就能走完。';
    if(rule==='takeExit')reason='跟出'+describe(best.move)+'后只剩'+best.strategy.finishMove+'，争取下次一手走完。';
    if(rule==='duel')reason='场上只剩两人。根据已出的牌逐手推演，'+describe(best.move)+'可以争取先走完。';
    if(rule==='twoStep')reason='按已亮的牌和对手余张，先出'+describe(best.move)+'争取保住牌权，余下'+best.strategy.finishMove+'可一次出完。';
    if(rule==='finish')reason='用'+describe(best.move)+'直接出完，先拿名次。';
    if(!best.move&&ranked.length===1){rule='noReply';reason='手里没有能压过桌面的合法组合，只能过牌。';}
    else if(rule==='normal'&&!best.move&&o.trick?.seat===(seat+2)%4)rule='partnerPass';
    return {action,rule,reason,row:best};
  }
  // 9.1. Only public state enters this search. A rollout player receives its own
  // hand, public counts and the current trick. It never sees the other hands.
  // 9.2. Reconstruct pressure and the last few opportunities to reply from
  // public plays. No persistent belief state: undo and replay rebuild it too.
  function routeHistory(o){
    const seats=Array.from({length:4},()=>({events:[],played:Array(18).fill(0),last:null}));
    const events=o.history.slice(-24),counts=o.counts.slice();
    let at=o.played.length;
    for(const a of events)if(a.kind==='play'){at-=a.size;counts[a.seat]+=a.size}
    if(at<0)return null;
    let top=null,passes=0;
    for(const a of events){
      const r=seats[a.seat];
      if(a.kind==='pass'){
        if(top&&top.seat%2!==a.seat%2)r.events.push({move:top.move,short:counts[top.seat]<=2});
        if(++passes>=3)top=null;
        continue;
      }
      const cards=o.played.slice(at,at+=a.size);counts[a.seat]-=a.size;
      for(const c of cards)r.played[c.r]++;
      const m=Number.isInteger(a.power)?{ids:cards.map(c=>c.id),power:a.power,type:a.type}:
        classify(cards,o.level).find(x=>x.type===a.type);
      r.last=m?{move:m,cards,lead:!top,remain:counts[a.seat]}:null;
      top=m?{seat:a.seat,move:m}:null;passes=0;
    }
    return seats;
  }
  // One feature vector for a whole possible layout of the unseen cards.
  // Train against shuffled layouts of the same public observation.
  function routeFeatures(o,history,hands){
    const v=Array(34).fill(0);
    for(let p=0;p<4;p++){
      if(p===o.seat)continue;
      const r=history[p],h=hands[p],n=h.n,done=h.finish&&n>=2;
      let big=false,small=false,pair=false,triple=false,long=false,high=false;
      for(const {m} of h.opts){
        if(m.type==='pair')pair=true;
        if(m.type==='triple')triple=true;
        if(m.ids.length>=5)long=true;
        if(m.type==='single'){
          if(m.power===17)big=true;
          if(m.power===16)small=true;
          if(m.power>=14)high=true;
        }
      }
      v[0]+=+pair;v[1]+=+triple;v[2]+=+(h.bomb>0);v[3]+=+long;
      v[4]+=+done;v[5]+=+(n<=2&&high);v[6]+=+(n<=3&&big);
      v[7]+=+(n<=3&&small);v[8]+=+(n<=3&&pair);v[9]+=+(n<=4&&triple);
      for(const c of h.cards)if(r.played[c.r])v[10]+=1;
      const last=r.last;
      if(last){
        const m=last.move;
        v[11]+=+(done&&last.lead);v[12]+=+(done&&m.ids.length>=4);
        v[13]+=+(done&&!!bombTier(m));v[14]+=+(done&&m.power>=14);
        v[15]+=+(!!h.bomb&&!!bombTier(m));
        v[16]+=+(done&&o.trick?.seat===p);
        v[17]+=+(n===1&&high&&m.power>=14);
        if(m.type==='single'&&last.lead){
          const smaller=h.opts.some(x=>x.m.type==='single'&&x.m.power<m.power);
          v[18]+=+smaller;v[19]+=+(smaller&&!pair);
        }
      }
      for(const e of r.events){
        const b=e.move;
        let normal=false,bomb=false,out=false;
        for(const x of h.opts)if(beats(x.m,b)){
          if(x.tier)bomb=true;else normal=true;
          if(x.m.ids.length===n)out=true;
        }
        v[20]+=+normal;v[21]+=+bomb;v[22]+=+out;
        v[23]+=+(e.short&&normal);v[24]+=+(e.short&&bomb);
        v[25]+=+(normal&&b.type==='single'&&b.power>=13);
        v[26]+=+(big&&b.type==='single'&&b.power===16);
        v[27]+=+(bomb&&!!bombTier(b));
        v[28]+=+(normal&&b.type==='pair');
        v[29]+=+(normal&&b.ids.length>=3);
        v[30]+=+(n<=3&&normal);
        v[31]+=+(normal&&n===1);
        v[32]+=+(big&&b.type==='single');
        v[33]+=+(normal&&b.type==='single'&&b.power<10);
      }
    }
    return v;
  }
  const layoutWeights=[0.725756, 0.337128, 1.647255, 1.614514, 0.732446, 0.363091, 0.143521, 0.325538, 0.222113, 0.700275, -0.831456, -0.724642, 0.214619, -0.727577, 0.413234, -0.066711, -0.204336, 0.776797, -2.303663, 0.462272, -2.674112, -0.74427, -0.443473, -1.908656, -1.789496, -0.098479, -0.801673, -0.394107, 0.212594, 1.402053, -0.978988, 1.181561, -0.309431, -0.743798];
  function routeEvidence(o,history,hands){
    const v=routeFeatures(o,history,hands);
    let score=0;for(let i=0;i<v.length;i++)score+=layoutWeights[i]*v[i];
    return score;
  }
  function routeWeights(samples){
    const best=Math.max(...samples.map(s=>s.evidence));
    const raw=samples.map(x=>Math.exp(Math.max(-6,.85*(x.evidence-best))));
    const mass=raw.reduce((a,b)=>a+b,0),ess=mass*mass/raw.reduce((a,b)=>a+b*b,0);
    // A single lucky draw should not dominate all other plausible layouts.
    const alpha=Math.min(.9,ess/5);
    return raw.map(x=>1-alpha+alpha*x*raw.length/mass);
  }


  function routePool(o){
    if(o.finish.length||o.hand.length<2||o.counts.some(n=>!n))return;
    const total=108-o.played.length;
    if(total<13||total>22||total!==o.counts.reduce((n,x)=>n+x,0))return;
    const seen=new Set([...o.played,...o.hand].map(c=>c.id));
    const pool=DECK.filter(c=>!seen.has(c.id));
    if(pool.length+o.hand.length!==total)return;
    return pool;
  }
  function routeDraw(o,pool){
    const rng=random('routes/'+o.level+'/'+o.seat+'/'+o.played.map(c=>c.id).join('.')+'/'+o.hand.map(c=>c.id).sort().join('.'));
    return ()=>{
      const d=pool.slice();
      for(let j=d.length-1;j;j--){const x=Math.floor(rng()*(j+1));[d[x],d[j]]=[d[j],d[x]]}
      let at=0;
      return o.counts.map((n,p)=>p===o.seat?o.hand:sort(d.slice(at,at+=n),o.level));
    };
  }
  // Cache subhands within this decision only. Enumerate again after removing
  // cards: two decks and wilds mean a formerly unavailable suit may become relevant.
  function routeHands(level){
    const cache=new Map();
    function prepare(cards){
      const key=cards.map(c=>c.id).join('.');
      if(cache.has(key))return cache.get(key);
      const moves=enumerate(cards,level);
      const h={cards,n:cards.length,opts:[],bomb:0,finish:false};
      for(const m of moves){
        if(!legalMove(m,h.n,level))continue;
        const tier=bombTier(m);
        h.bomb=Math.max(h.bomb,tier);
        if(m.ids.length===h.n)h.finish=true;
        h.opts.push({m,tier});
      }
      cache.set(key,h);return h;
    }
    return {prepare};
  }
  // Simulated players use the ordinary policy with nested searches disabled.
  // Forced moves do not require another complete ranking.
  const rollPolicy={...WEIGHTS,routeSearch:0,reverseRead:0,pairSearch:0,duel:0,sidePlan:0,clearLine:0,backstop:0};
  function routePlay(o,root,hands,ctx){
    const hs=hands.slice(),counts=o.counts.slice(),history=o.history.slice(),played=o.played.slice(),finish=[];
    let p=o.seat,owner=o.trick?.seat,table=o.trick?.move||null;
    const sign=q=>q%2===o.seat%2?1:-1;
    for(let turn=0;turn<92;turn++){
      const h=hs[p];
      let m=null;
      if(!turn)m=root;
      else {
        let eligible=0;
        for(const x of h.opts)if(!table||beats(x.m,table)){
          if(x.m.ids.length===h.n){m=x.m;eligible=1;break;}
          m=x.m;eligible++;
        }
        if(eligible>1||eligible===1&&table&&m.ids.length!==h.n){
          const t={hand:h.cards,level:o.level,seat:p,counts,trick:table?{seat:owner,move:table}:null,step:o.step+turn,history,played,finish};
          m=decideCore(t,rollPolicy).action.move;
        }
      }
      if(m){
        table=m;owner=p;
        hs[p]=ctx.prepare(h.cards.filter(c=>!m.ids.includes(c.id)));counts[p]=hs[p].n;
        played.push(...m.ids.map(id=>INDEX[id]));history.push({kind:'play',seat:p,type:m.type,size:m.ids.length,power:m.power});
        if(!counts[p]){
          finish.push(p);
          if(finish.length===2&&sign(finish[0])===sign(p))return sign(p)*3;
          if(finish.length===3)return sign(finish[0])*2;
        }
        do{p=(p+1)%4}while(!counts[p]);
      }else{
        if(!table)return null;
        history.push({kind:'pass',seat:p});
        do{p=(p+1)%4}while(p!==owner&&!counts[p]);
        if(p===owner){
          if(!counts[p]){
            const mate=(p+2)%4;
            if(counts[mate])p=mate;
            else do{p=(p+1)%4}while(!counts[p]);
          }
          table=null;owner=-1;
        }
      }
    }
    return null;
  }

  function routeCandidate(o,rows,d){
    const m=d.action.move;
    if(m&&o.trick)return rows.find(x=>!x.move);
    return rows.find(x=>x.move&&(!m||x.move.type!==m.type||x.move.power!==m.power||x.move.ids.length!==m.ids.length));
  }
  // Last to reply after an opponent leads. If their possible remaining
  // hands fit a small exact enumeration, replay their choice from their own
  // perspective. Mismatches keep some weight for different playing styles.
  function routeGate(o,pool,history){
    const owner=o.trick?.seat;
    if(owner!==(o.seat+1)%4||!history[owner].last?.lead)return null;
    const n=o.counts[owner],m=o.trick.move,record=o.history;
    if(n<2||n>5||n+m.ids.length>10||record.length<3||record.at(-3).seat!==owner||
       record.at(-3).kind!=='play'||record.at(-2).kind!=='pass'||record.at(-1).kind!=='pass')return null;
    let size=1;
    for(let i=1;i<=n;i++)size=size*(pool.length-i+1)/i;
    if(size>100)return null;
    const offered=m.ids.map(id=>INDEX[id]),counts=o.counts.slice();
    counts[owner]+=offered.length;
    const before={level:o.level,seat:owner,counts,finish:[],trick:null,step:o.step-3,played:o.played.slice(0,-offered.length),history:record.slice(0,-3)};
    const key=move=>[move.type,move.power,...move.ids.map(id=>name(INDEX[id])).sort()].join('/');
    const actual=key(m),keep=[];
    let total=0,ready=0,fits=0,readyFits=0;
    function walk(i){
      if(keep.length===n){
        const can=classify(keep,o.level).length>0;
        const predicted=decideCore({...before,hand:sort(keep.concat(offered),o.level)},rollPolicy).action.move;
        const fit=predicted&&key(predicted)===actual;
        total++;ready+=+can;fits+=+fit;readyFits+=+(fit&&can);return;
      }
      for(let j=i;j<=pool.length-(n-keep.length);j++){
        keep.push(pool[j]);walk(j+1);keep.pop();
      }
    }
    walk(0);
    if(fits<2||!readyFits)return null;
    // Shrink the likelihood towards the prior. Avoid forcing a block on
    // the basis of one improbable combination alone.
    return {total,ready,fits,readyFits,risk:(readyFits+.1*(ready-readyFits))/(fits+.1*(total-fits))};
  }
  function routeForecast(o){
    const pool=routePool(o);
    if(!pool)return null;
    const history=routeHistory(o);
    if(!history)return null;
    const ctx=routeHands(o.level),draw=routeDraw(o,pool),samples=[];
    for(let k=0;k<64;k++){
      const hands=draw().map(ctx.prepare);
      samples.push({hands,evidence:routeEvidence(o,history,hands)});
    }
    const weight=routeWeights(samples);
    return o.counts.map((n,p)=>{
      if(p===o.seat)return null;
      let out=0,flat=0;
      for(let k=0;k<samples.length;k++){
        if(samples[k].hands[p].finish){out+=weight[k];flat++}
      }
      return {out:out/weight.length,unweighted:flat/weight.length};
    });
  }


  function routeDecision(o,W,d,rows,pool){
    const alt=routeCandidate(o,rows,d);
    if(!alt||alt.finish)return d;
    const roots=[d.action.move,alt.move],draw=routeDraw(o,pool),ctx=routeHands(o.level);
    const samples=[],limit=12;
    const history=W.reverseRead?routeHistory(o):null;
    for(let k=0;k<limit;k++){
      const cards=draw(),hands=cards.map(ctx.prepare);
      const evidence=history?routeEvidence(o,history,hands):0;
      const scores=roots.map(m=>routePlay(o,m,hands,ctx));
      if(scores.includes(null))return d;
      samples.push({evidence,scores});
    }
    const weights=history?routeWeights(samples):samples.map(()=>1);
    function tally(ws){
      const stats=roots.map(()=>({head:0,win:0,loss:0,value:0}));
      samples.forEach(({scores},k)=>scores.forEach((v,j)=>{
        const w=ws?ws[k]:1,t=stats[j];t.head+=w*(v>0);t.win+=w*(v===3);t.loss+=w*(v===-3);t.value+=w*v;
      }));
      return stats;
    }
    const plain=tally(),stats=history?tally(weights):plain;
    const [a,b]=stats;
    const base=plain[1].head-plain[0].head>=limit/6&&plain[1].value-plain[0].value>=limit/3;
    let prefer=base,why='',read=false;
    let gate=null;
    if(history){
      // Only override paired rollouts when there is a material change of evidence.
      const dh=b.head-a.head,dv=b.value-a.value,shift=dh-(plain[1].head-plain[0].head);
      if(base&&shift<=-1.5&&(dv<=0||dh<.5)){prefer=false;read=true;why='结合此前的出牌和让牌重新估计，备选路线的优势不足，保留原打法。'}
      if(!base&&shift>=1.5&&dh>=2.5&&dv>=8&&b.loss<=a.loss+1){
        prefer=true;read=true;why='此前各家的应牌记录更支持第二条路线。'
      }
      if(!o.trick&&d.row.remainingTurns===1&&alt.remainingTurns===1&&
        !bombTier(roots[0])&&!bombTier(roots[1])){
        // Both orders empty in two actions. With similar head estimates, lead
        // the group protected against every same-type reply instead of a loose single.
        const p=roots.findIndex(m=>m.type==='pair'),q=roots.findIndex(m=>m.type==='single');
        if(p>=0&&q>=0&&roots[q].power<roots[p].power&&o.counts[(o.seat+2)%4]>1&&
            stats[p].head>=stats[q].head-.25&&stats[p].value>=stats[q].value-.5&&
            !enumerate(pool,o.level).some(m=>m.type==='pair'&&beats(m,roots[p]))){
          prefer=p===1;read=true;why='未见牌凑不出更大的对子。先争取连续领出，最后再出单张，同时防对方出炸。';
        }
      }
      if(o.trick&&!roots[prefer?1:0]){
        gate=routeGate(o,pool,history);
        if(gate&&gate.risk>=.24&&gate.readyFits>=2){
          prefer=!!roots[1];read=true;
          why='把对方刚出的牌放回去重算，'+gate.fits+' 种余牌能复现这次领牌，其中 '+gate.readyFits+' 种能一手出完。现在是最后的拦截机会。';
        }
      }
    }
    const picked=prefer?alt:d.row;
    const trace={sample:limit,prefer,weighted:!!history,base,stats,plain,choices:roots.map(describe),gate,read};
    if(!prefer&&!read)return {...d,comparison:trace};
    const rule=read?'reversePlan':'routePlan';
    const reason='全桌余 '+(108-o.played.length)+' 张。比较'+describe(roots[0])+'和'+describe(roots[1])+'，选'+describe(picked.move)+'。'+why;
    const teamPlan='在 '+limit+' 次抽样中，我方分别拿到 '+plain[0].head+' 次和 '+plain[1].head+' 次头游。'+(gate&&gate.risk>=.24&&gate.readyFits>=2?'抽样可能漏掉对方能直接走完的分配，优先采用逐种反推的拦截判断。':history?'按历史重新加权后约为 '+Math.round(100*a.head/limit)+'% 和 '+Math.round(100*b.head/limit)+'%。':'')+'仅用于比较本手。';
    const nextPlan=picked.move?(picked.strategy?.finishMove?'若拿到牌权，可用'+picked.strategy.finishMove+'收尾。':'预计余下约 '+picked.remainingTurns+' 手，根据下一轮应牌再决定是否接力。'):'暂时不接，留住控制牌，观察下一家能否接走。';
    return {action:picked.move?{kind:'play',move:picked.move,seat:o.seat}:{kind:'pass',seat:o.seat},comparison:trace,rule,reason,row:{...picked,strategy:{...picked.strategy,teamPlan,nextPlan}}};
  }

  function decide(o,W=WEIGHTS){
    const pool=W.routeSearch&&W.teamLead>0&&W.feed>0&&routePool(o);
    if(!pool)return decideCore(o,W);
    const rows=analyse(o,weightsFor(o,W)),d=decideCore(o,W,rows);
    if(rows.length<2||d.row.finish||['finish','twoStep','clearLine','coverMate','closeBlock','backstop','cutOff'].includes(d.rule))return d;
    return routeDecision(o,W,d,rows,pool);
  }


  function explainChoice(before,action) {
    const o=observe(before,action.seat??before.turn),all=analyse(o);
    const chosen=action.kind==='pass'?all.find(x=>!x.move):all.find(x=>x.move?.key===action.move.key);
    let detail=chosen;
    if(!detail&&action.kind==='play') {
      const cs=action.move.ids.map(id=>o.hand.find(c=>c.id===id));
      detail={facts:[`打出 ${cs.length} 张，剩 ${o.hand.length-cs.length} 张。`],reasons:['这是合法选择。当前教练仅枚举部分同点牌的花色组合，不将未枚举方案判为错误。']};
    }
    const missedFinish=all.some(x=>x.finish)&&!(action.kind==='play'&&action.move.ids.length===o.hand.length);
    return {facts:detail?.facts||[],reasons:detail?.reasons||[],alternatives:all.slice(0,5),strategy:detail?.strategy||null,missedFinish,tag:missedFinish?'留意出完机会':before.trick?.seat%2===o.seat%2?'搭档配合':all.some(x=>x.breakBomb)?'结构与控制':'出牌结构'};
  }
  function replay(start,events) {
    const states=[initial(start)];
    for(const action of events)states.push(transition(states.at(-1),action,start.playRules!==2));
    return states;
  }
  function decisionTrace(raw){
    if(!raw||!['minimax','local','rules'].includes(raw.source))return null;
    const trace={source:raw.source,cached:raw.cached===true};
    for(const key of ['model','reason','teamwork','nextPlan','failure','version','rule'])if(typeof raw[key]==='string')trace[key]=raw[key].slice(0,key==='model'||key==='version'?80:200);
    return trace;
  }
  function importRecord(raw) {
    if(!raw||raw.format!=='guandan-lab-record-v1'||raw.start?.rules!==VERSION)throw Error('不是本程序支持的牌谱版本');
    if(!Array.isArray(raw.events)||raw.events.length>800)throw Error('动作记录不合法或过长');
    const start=makeStart(raw.start.hands,raw.start.level,raw.start.lead,raw.start.seed,raw.start.kind);
    if(raw.start.playRules!==2)start.playRules=1;
    const events=raw.events.map(a=>{
      if(!a||!['play','pass'].includes(a.kind))throw Error('记录含未知动作');
      if(!Number.isInteger(a.seat)||a.seat<0||a.seat>3)throw Error('记录缺少合法行动座位');
      const action=a.kind==='pass'?{kind:'pass',seat:a.seat}:{kind:'play',seat:a.seat,move:{ids:a.move?.ids,type:a.move?.type,power:a.move?.power,key:a.move?.key}};
      if(['human','bot','lesson'].includes(a.origin))action.origin=a.origin;
      if(a.assisted===true&&a.origin==='human')action.assisted=true;
      if(a.origin==='bot'&&decisionTrace(a.decision))action.decision=decisionTrace(a.decision);
      return action;
    });
    const states=replay(start,events);
    // Rebuild declared move details from the rules engine; never trust imported prose.
    for(let i=0;i<events.length;i++)if(events[i].kind==='play')events[i].move=states[i+1].lastActions[events[i].seat].move;
    const notes={};
    if(raw.notes&&typeof raw.notes==='object')for(const [key,value] of Object.entries(raw.notes)){
      if(/^\d+$/.test(key)&&+key<events.length&&typeof value==='string')notes[key]=value.slice(0,1000);
    }
    const record={id:typeof raw.id==='string'?raw.id.slice(0,100):`import-${Date.now()}`,created:typeof raw.created==='string'?raw.created.slice(0,50):new Date().toISOString(),format:'guandan-lab-record-v1',start,events,title:typeof raw.title==='string'?raw.title.slice(0,80):'导入牌局',branchOf:typeof raw.branchOf==='string'?raw.branchOf.slice(0,100):null,lessonId:typeof raw.lessonId==='string'?raw.lessonId.slice(0,60):null,notes};
    if(raw.perspective!==undefined){
      const p=raw.perspective;
      if(!p||!record.branchOf||typeof p.rootId!=='string'||!p.rootId||![0,1,2,3].includes(p.offset)||!Number.isInteger(p.atStep)||p.atStep<0||p.atStep>events.length)throw Error('换座记录的来源或接手步骤不合法');
      record.perspective={rootId:p.rootId.slice(0,100),offset:p.offset,atStep:p.atStep};
    }
    return record;
  }
  // Rotate coordinates, never swap individual cards or change action order.
  function rotateStart(start,seat){
    const rotated=makeStart([0,1,2,3].map(p=>start.hands[(p+seat)%4]),start.level,(start.lead-seat+4)%4,start.seed,start.kind);
    rotated.playRules=start.playRules===2?2:1;
    return rotated;
  }
  function sourceStart(record){return rotateStart(record.start,(4-(record.perspective?.offset||0))%4);}
  function rotateRecord(raw,seat,step,id){
    const parent=importRecord(raw);
    if(![0,1,2,3].includes(seat)||!Number.isInteger(step)||step<0||step>parent.events.length||typeof id!=='string'||!id||id===parent.id)throw Error('请选择有效座位和复盘步骤');
    const state=replay(parent.start,parent.events.slice(0,step)).at(-1);
    if(state.over||!state.hands[seat].length)throw Error('这个位置已结束，请改为从头重打');
    const events=clone(parent.events.slice(0,step));
    for(const action of events){
      action.seat=(action.seat-seat+4)%4;
      // Old model prose uses the old coordinates; the original remains in its archive.
      if(seat&&action.decision){delete action.decision.teamwork;delete action.decision.nextPlan;action.decision.reason='沿用原局动作；原方位的说明请返回原局查看。';}
    }
    return importRecord({...parent,id,created:new Date().toISOString(),start:rotateStart(parent.start,seat),events,notes:{},branchOf:parent.id,
      perspective:{rootId:parent.perspective?.rootId||parent.id,offset:((parent.perspective?.offset||0)+seat)%4,atStep:step}});
  }
  const API={routeForecast,readSeats,VERSION,STRATEGY_VERSION,WEIGHTS,LEGACY_WEIGHTS_V4,objectiveOf,weightsFor,initialWithTribute,displayIds,SUITS,SYMBOLS,RANKS,TYPES,INDEX,deck,random,deal,makeStart,initial,sort,wild,power,name,rankName,enumerate,findStraightFlushes,classify,beats,legalMove,responses,bombTier,describe,apply,observe,structure,analyse,decide,choose,explainChoice,replay,importRecord,decisionTrace,clone,rotateRecord,sourceStart};
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
  root.Guandan=API;
})(typeof globalThis!=='undefined'?globalThis:this);
