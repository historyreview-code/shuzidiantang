(function(){
  'use strict';
  const G=window.Guandan,S=window.GuandanSpeech,H=window.GuandanLayout,KEY='guandan-lab-v1';
  const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  (function injectFx(){
    if(document.getElementById('gd-fx-style'))return;
    const st=document.createElement('style'); st.id='gd-fx-style';
    st.textContent=`.lead-badge{position:absolute;top:-10px;left:50%;transform:translateX(-50%);background:#e6c979;color:#231a05;font-size:10px;font-weight:700;padding:1px 7px;border-radius:999px;box-shadow:0 2px 6px #0007;z-index:2}.modal{position:relative}.modal-x{position:absolute;top:6px;right:8px;width:30px;height:30px;border-radius:50%;border:1px solid #35516d;background:#12233a;color:#cfe0f0;font-size:18px;line-height:1;display:grid;place-items:center;cursor:pointer;z-index:2}.modal-x:hover{background:#1b3350}.menu-cards{display:flex;flex-direction:column;gap:8px;margin:10px 0 12px}.menu-card{text-align:left;display:flex;flex-direction:column;gap:3px;padding:12px 14px;border-radius:14px;border:1px solid #35516d;background:#10233a;color:#e9eefb;font-size:15px}.menu-card b{font-size:15px;color:#fff}.menu-card span{font-size:11px;color:#9fb4c7;line-height:1.5}.menu-card.gold{border-color:#e6c97977;background:#2a2415}.menu-card.primary{border-color:#4fae86;background:#122a22}.seat-pop{position:fixed;left:0;top:0;width:280px;max-height:290px;overflow:auto;background:#0c1826f7;border:1px solid #3d5f7d;border-radius:12px;padding:8px;box-shadow:0 12px 28px #000c;z-index:70;text-align:left;cursor:default}.seat-pop-head{font-size:12px;color:#9fc3dd;margin:2px 4px 6px}.seat-pop-row{display:flex;align-items:center;gap:6px;padding:3px 4px;border-top:1px solid #ffffff12}.seat-pop-row .no{color:#6f8ba3;font-size:10px;min-width:14px}.seat-pop-row b{font-size:12px;color:#e9eefb}.mini-cards{display:inline-flex;gap:1px;margin-left:auto}.mini-cards .card{width:22px;height:30px}.seat-pop-empty{font-size:12px;color:#9fb4c7;padding:6px}@media(max-width:520px){.flat-hand.stacked{max-width:100%}.flat-hand.stacked .hand-card-unit{width:40px;flex:0 0 40px}.flat-hand.stacked .hand-card-unit+.hand-card-unit{margin-left:-28px}.flat-hand.stacked .card .rank{font-size:11px;letter-spacing:-.6px}.flat-hand.stacked .card .suit{font-size:9px}.flat-hand.stacked .card{padding:3px 0 0 2px}}.flat-hand.stacked{display:flex;flex-wrap:wrap;align-items:flex-end;padding:8px 6px 8px;overflow:visible;gap:12px 0;column-gap:0;row-gap:12px}.hand-group{display:flex;align-items:flex-end;position:relative;padding:0;border-radius:8px;box-shadow:0 3px 7px #0006}.hand-group.single{box-shadow:none}.flat-hand.full{display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px 6px;padding:8px 6px 16px;overflow:visible}.flat-hand.full .hand-card-unit{width:52px;flex:0 0 52px}@media(max-width:520px){.flat-hand.full .hand-card-unit{width:44px;flex:0 0 44px}}.flat-hand.stacked .hand-card-unit{width:52px;flex:0 0 52px;position:relative}.flat-hand.stacked .card{justify-content:flex-start;align-items:flex-start;padding:4px 0 0 5px;box-shadow:0 2px 6px #0006}.flat-hand.stacked .card .rank{font-size:20px;line-height:1}.flat-hand.stacked .card .suit{font-size:15px;line-height:1;margin-top:-1px;align-self:flex-start}.flat-hand .card.selected{transform:translateY(-16px);box-shadow:0 8px 16px #0008;filter:brightness(1.06)}.header-actions .button{white-space:nowrap}.hint-short{display:none}@media(max-width:520px){.hint-long{display:none}.hint-short{display:inline}.flush-top{display:none}}.brandmark{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:linear-gradient(180deg,#f0d98d,#d9b662);color:#12202e;font-size:20px;line-height:1;box-shadow:0 2px 8px #0005}.brand b{font-size:17px;letter-spacing:.5px}.topbar .header-actions{gap:6px}.topbar .header-actions .button{padding:7px 12px;font-size:13px}.shell{padding-bottom:env(safe-area-inset-bottom)}@media(max-width:430px){.brand b{font-size:15px}.topbar .header-actions .button{padding:6px 9px;font-size:12px}.flat-hand .card .rank{font-size:21px}.flat-hand .card .suit{font-size:24px}}.flat-hand{perspective:900px}.flat-hand .card .rank{font-size:23px}.flat-hand .card .suit{font-size:27px;line-height:1}.flat-hand .card.s-C .suit{color:#1d7a4d}.flat-hand .card.s-S .suit{color:#101c28}.flat-hand .card.s-H .suit,.flat-hand .card.s-D .suit{color:#c3362c}.table-cards .card .suit,.event-cards .card .suit,.seat-cards .card .suit{font-size:21px;line-height:1}.flat-hand .hand-card-unit{transform-style:preserve-3d;transition:transform .12s ease,filter .12s ease}.flat-hand .hand-card-unit:hover{transform:translateY(-6px) rotateX(7deg) scale(1.04);filter:brightness(1.08)}.table-status{flex-wrap:wrap;gap:8px}.topbar{flex-wrap:wrap;gap:10px;height:auto;padding:10px 0}.seat .action-label{min-height:16px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lobby-screen{display:flex;justify-content:center;padding:8vh 16px}.lobby-hero{max-width:520px;text-align:center}.lobby-hero .big-suit{font-size:64px;color:#e6c979}.lobby-actions{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:18px}.gd-win{position:fixed;inset:0;pointer-events:none;z-index:80;overflow:hidden}.gd-win i{position:absolute;top:-10vh;width:10px;height:16px;animation:gdFall linear forwards}.gd-win .banner{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);font:800 42px/1.2 Georgia,serif;color:#ffe38a;text-shadow:0 6px 24px #000a;animation:gdPop .8s ease-out both}@keyframes gdFall{to{transform:translateY(120vh) rotate(540deg)}}@keyframes gdPop{0%{transform:translate(-50%,-50%) scale(.6);opacity:0}100%{transform:translate(-50%,-50%) scale(1);opacity:1}}`;
    document.head.appendChild(st);
  })();
  function celebrateWin(){ if(document.querySelector('.gd-win'))return; const wrap=document.createElement('div');wrap.className='gd-win';const banner=document.createElement('div');banner.className='banner';banner.textContent='胜利';wrap.appendChild(banner);const colors=['#e6c979','#7fd1a5','#71b7ff','#ff9f7a','#f4f0c8'];for(let i=0;i<80;i++){const p=document.createElement('i');p.style.left=Math.random()*100+'vw';p.style.background=colors[i%colors.length];p.style.animationDuration=(1.6+Math.random()*1.6)+'s';p.style.animationDelay=(Math.random()*0.5)+'s';wrap.appendChild(p);}document.body.appendChild(wrap);setTimeout(()=>wrap.remove(),4200); }
  const seats=['你','下家','搭档','上家'];
  let db={current:null,records:[],attempts:[],reviewed:[]},storageOK=true;
  try{const data=JSON.parse(localStorage.getItem(KEY)||'null');if(data&&typeof data==='object')db={...db,...data,records:Array.isArray(data.records)?data.records:[],attempts:Array.isArray(data.attempts)?data.attempts:[],reviewed:Array.isArray(data.reviewed)?data.reviewed:[]};}catch{storageOK=false;}
  let toolsOpen=false,hintSeen=false,speechUnlocked=false,arrangeMode=false,arrangeSelected=[],dealWaiting=false,layoutUndo=[],dragState=null,suppressLayoutClick=0;
  let botMode='local'; // 智能出牌已下线，始终本地策略
  const difficulty='expert'; // 难度固定为最高（专家/高手），不提供切换
  let handMode=H.modes.includes(db.handMode)?db.handMode:'groups';
  db.handOrders=db.handOrders&&typeof db.handOrders==='object'&&!Array.isArray(db.handOrders)?db.handOrders:{};
  db.handLayouts=db.handLayouts&&typeof db.handLayouts==='object'&&!Array.isArray(db.handLayouts)?db.handLayouts:{};
  const compact=window.matchMedia('(max-width: 600px), (orientation:landscape) and (max-width:920px) and (max-height:540px)');
  // 手机首次使用平铺。桌面叠牌的选择与手机分别保存。
  const useStack=()=>compact.matches?db.phoneStack===true:db.stackDisplay!==false;
  let suggestions=null, skippedPass=null;
  let seatPop=null;
  // 旧版把搭档接管写进了存档。实战永远由电脑负责搭档，试打设置只保留到本次复盘结束。
  const oldPartnerControl=db.takePartner===true;
  delete db.takePartner;
  let reviewTeam=false;
  let record,states,view='practice',undoCount=0,cursor=0,review=false,selected=[],declarationKey='',showHint=false,showAll=false,paused=false,autoHero=false,delay=db.fastPlay?90:180,playDelay=db.fastPlay?400:1000,timer=null,lastToastTimer;
  const freshSeed=()=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0].toString(36).toUpperCase();};
  const newId=()=>`g-${Date.now().toString(36)}-${freshSeed()}`;
  function createRecord(start,events=[],lessonId=null){return {format:'guandan-lab-record-v1',id:newId(),created:new Date().toISOString(),title:`实战 · 打 ${G.rankName(start.level)}`,start,events:events.map(a=>a.origin?a:{...a,origin:'lesson'}),lessonId,branchOf:null,notes:{}};}
  try{record=db.current?G.importRecord(db.current):createRecord(G.deal(freshSeed(),2));}catch{record=createRecord(G.deal(freshSeed(),2));}
  states=G.replay(record.start,record.events);cursor=record.events.length;
  dealWaiting=!states.at(-1).over&&(db.waitingRecord===record.id||(record.start.kind==='full'&&!record.events.length&&db.readyRecord!==record.id));
  const wasArrangingPartner=oldPartnerControl&&record.events.length>0&&states.at(-1).turn===2;
  arrangeMode=!states.at(-1).over&&(dealWaiting||(db.arranging===record.id&&!wasArrangingPartner));
  const narrator=(location.protocol==='file:'?S.create:S.createRemote)({onChange:updateSpeechUI,onIdle:schedule});
  narrator.setRate(db.speechRate||1);
  narrator.enable(db.speechEnabled!==false);
  function toast(t){$('#toast').textContent=String(t).replace(/minimax(?:[-\s]+M\d+(?:\.\d+)*(?:[-\s]+Flash)?)?/gi,'AI分析');$('#toast').classList.add('visible');clearTimeout(lastToastTimer);lastToastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3500);}
  function save(){db.botMode=botMode;db.playModeVersion=2;db.current=record;db.waitingRecord=dealWaiting?record.id:null;if(!dealWaiting)db.readyRecord=record.id;db.arranging=arrangeMode?record.id:null;db.handMode=handMode;db.handOrders=Object.fromEntries(Object.entries(db.handOrders).filter(([id])=>id===record.id||id.startsWith(record.id+':')||db.records.some(r=>r.id===id||id.startsWith(r.id+':'))));db.handLayouts=Object.fromEntries(Object.entries(db.handLayouts).filter(([id])=>id===record.id||db.records.some(r=>r.id===id)));try{localStorage.setItem(KEY,JSON.stringify(db));storageOK=true;}catch{storageOK=false;toast('浏览器存储不可用或空间不足，请导出牌谱保存。');}}
  function archive(r=record,force=false){if(!r.events.length&&!force)return;const copy=G.clone(r),i=db.records.findIndex(x=>x.id===r.id);if(i>=0)db.records[i]=copy;else db.records.unshift(copy);db.records=db.records.slice(0,20);save();}
  const current=()=>states[cursor];
  const atLive=()=>!review&&cursor===record.events.length;
  const myTurn=()=>!arrangeMode&&!dealWaiting&&atLive()&&!current().over&&current().turn===0&&!autoHero;
  function stop(){clearTimeout(timer);timer=null;cancelJob();}
  function setRecord(r,isReview=false,waitForStart=false){stop();battle.cancel();ai.stopReading();narrator.cancel();record=r;states=G.replay(r.start,r.events);cursor=isReview?0:r.events.length;review=isReview;reviewTeam=false;dealWaiting=!isReview&&!states.at(-1).over&&(waitForStart||(r.start.kind==='full'&&!r.events.length));arrangeMode=dealWaiting;layoutUndo=[];arrangeSelected=[];selected=[];declarationKey='';showHint=false;hintSeen=false;showAll=false;paused=false;autoHero=false;view='practice';toolsOpen=isReview;save();announce(isReview?'进入复盘。'+S.turnText(current()):'开始练习，打'+S.rank(current().level)+'。'+S.turnText(current()));render();}
  function cardHTML(c,opts={}){
    const l=current()?.level||2,w=G.wild(c,l),sel=(arrangeMode?arrangeSelected:selected).includes(c.id),red=c.s==='H'||c.s==='D'||c.r===17;
    const cls=['card','s-'+c.s,red?'red':'',w?'wild':'',c.r>=16?'joker':'',opts.mini?'mini':'',opts.selectable?'selectable':'',opts.selectable&&sel?'selected':''].filter(Boolean).join(' ');
    const body=`<span class="rank">${esc(G.rankName(c.r))}</span><span class="suit">${G.SYMBOLS[c.s]}</span>${w?'<span class="wild-mark">配</span>':''}`;
    return opts.selectable?`<button class="${cls}" data-action="card" data-id="${c.id}" aria-label="${esc(G.name(c))}${w?'，配牌':''}" aria-pressed="${sel}" ${opts.draggable?'data-drag-card="true" title="点选或滑选，理牌模式下可拖动换位"':''} ${!opts.draggable&&!myTurn()&&!arrangeMode?'disabled':''}>${body}</button>`:`<span class="${cls}" title="${esc(G.name(c))}">${body}</span>`;
  }
  function selectedMoves(){const s=current(),cards=selected.map(id=>s.hands[0].find(c=>c.id===id)).filter(Boolean);if(!cards.length)return [];const ms=G.classify(cards,s.level).filter(m=>G.legalMove(m,s.hands[0].length,s.level,s.trick?.move));return ms.sort((a,b)=>G.bombTier(b)-G.bombTier(a)||b.power-a.power);}
  function lobbyPage(){
    return `<div class="lobby-screen"><div class="lobby-hero"><div class="big-suit">♠</div><h1>已退出本局</h1><p class="subtle">当前这局已放弃，牌谱已保存到历史记录，可随时复盘。</p><div class="lobby-actions"><button class="button primary" data-action="new">新开一局</button><button class="button" data-action="nav" data-view="archive">历史牌局</button><a class="button ghost" href="/games/">回游戏大厅</a></div></div></div>`;
  }
  function exitConfirm(){
    if(!record.events.length){exitHand();return;}
    openModal(`<h2>退出本局？</h2><p class="subtle">当前这局会放弃，牌谱会保存到历史记录，可随时复盘。</p><div class="actions"><button class="button ghost" data-action="closeModal">继续打</button><button class="button primary" data-action="exitHand">确认退出</button></div>`);
  }
  function exitHand(){try{archive();}catch(e){}stop();battle.cancel();review=false;reviewTeam=false;cursor=0;selected=[];declarationKey='';arrangeMode=false;arrangeSelected=[];view='lobby';save();render();window.scrollTo({top:0});toast('已退出本局，牌谱已保存');}
  function titleHTML(){const titles={archive:['历史牌局','选择一副牌，回看真实的每一步。'],tools:['分析与辅助','按需查看，不打断牌桌。']};if(view==='practice'||view==='lobby')return '';const t=titles[view]||['',''];return `<section class="intro"><div><h1>${t[0]}</h1><p>${t[1]}</p></div></section>`;}
  function seatHTML(p,place,s){const finished=s.finish.indexOf(p);let label='';const last=s.lastActions[p];if(last)label=last.kind==='pass'?'过牌':G.describe(last.move);return `<div class="seat ${p%2===0?'ally':'opponent'} ${place} ${!s.over&&s.turn===p?'active':''}" data-action="seatHistory" data-seat="${p}" role="button" tabindex="0" title="查看${p===0?'我':seats[p]}的出牌记录">${(!s.over&&s.step===0&&s.turn===p)?'<div class="lead-badge">首出</div>':''}<div class="avatar">${p===0?'我':p===2?'友':'对'}</div><div class="seat-name">${p===2?'搭档':seats[p]}<span>${!s.over&&s.turn===p?'轮到出牌':p%2===0?'我方':'对手'}</span></div><div class="count">${finished>=0?`<strong class="finish-place">${['头游','二游','三游','末游'][finished]}</strong>${s.hands[p].length?`<small>余 ${s.hands[p].length} 张</small>`:''}`:`剩 <b>${s.hands[p].length}</b> 张`}</div>${!s.hands[p].length?'':`<div class="cardback-stack" aria-hidden="true">${'<i></i>'.repeat(5)}</div>`}<div class="action-label">${esc(label)}</div></div>`;}
  function renderSeatPop(){
    let layer=document.getElementById('seat-pop-layer');
    if(seatPop===null||seatPop===undefined){ if(layer)layer.remove(); return; }
    const seat=document.querySelector('.seat[data-seat="'+seatPop+'"]');
    if(!seat){ if(layer)layer.remove(); return; }
    if(!layer){ layer=document.createElement('div'); layer.id='seat-pop-layer'; document.body.appendChild(layer); }
    layer.className='seat-pop'; layer.innerHTML=seatHistoryHTML(seatPop);
    const r=seat.getBoundingClientRect(), w=Math.min(300,window.innerWidth-16);
    let left=r.left+r.width/2-w/2;
    left=Math.max(8,Math.min(window.innerWidth-w-8,left));
    let top=r.bottom+8;
    const h=layer.offsetHeight||240;
    if(top+h>window.innerHeight-8 && r.top-h-8>8) top=r.top-h-8;
    top=Math.max(8,top);
    layer.style.width=w+'px'; layer.style.left=left+'px'; layer.style.top=top+'px';
  }
  function seatHistoryHTML(p){
    const evs=record.events.map((a,i)=>({a,i})).filter(x=>x.a.seat===p).slice(-40);
    return `<div class="seat-pop-head">${p===0?'我':seats[p]} · 出牌记录</div>${evs.map(({a,i})=>`<div class="seat-pop-row"><span class="no">${String(i+1).padStart(2,'0')}</span>${a.kind==='pass'?'<b>过牌</b>':`<b>${esc(G.describe(a.move))}</b><span class="mini-cards">${G.displayIds(a.move,current().level).map(id=>cardHTML(G.INDEX[id],{mini:true})).join('')}</span>`}</div>`).join('')||'<div class="seat-pop-empty">还没有出过牌</div>'}`;
  }
  function trickHTML(s){if(s.over)return `<div class="table-empty"><div class="big-suit">${s.result.team===0?'♠':'♣'}</div><b>${s.result.team===0?'你和搭档获胜':'对方组合获胜'}</b><p>${s.result.doubleDown?(s.result.team===0?'你和搭档包揽头游、二游 · 双上':'对方包揽头游、二游 · 我方双下'):`名次：${s.finish.map(p=>seats[p]).join(' → ')}`}</p><button class="button gold small" data-action="summary">查看本副复盘</button></div>`;if(!s.trick)return `<div class="table-empty"><div class="big-suit">♠</div><b>${s.turn===0?'轮到你领出':`${seats[s.turn]}领出`}</b><p>${esc(s.leadReason)}</p></div>`;return `<div class="trick-caption">${seats[s.trick.seat]} 的出牌</div><div class="table-cards">${G.displayIds(s.trick.move,s.level).map(id=>cardHTML(G.INDEX[id],{mini:true})).join('')}</div><div class="table-note">${G.describe(s.trick.move)}</div>${s.trick.move.assign.some(a=>a.r!==s.level||a.s!=='H')?`<div class="disclosure">${s.trick.move.assign.map(a=>`${G.name(G.INDEX[a.id])} → ${G.SYMBOLS[a.s]}${G.rankName(a.r)}`).join('，')}</div>`:''}`;}
  const canArrangeHand=()=>atLive()&&!current().over&&current().hands[0].length>0;
  const displayedHand=()=>H.orderedCards(current().hands[0],current().level,handMode,db.handOrders[record.id],db.handLayouts[record.id]);
  const displayedOrder=()=>displayedHand().map(c=>c.id);

  function commitOrder(order){
    layoutUndo.push({mode:handMode,order:displayedOrder()});layoutUndo=layoutUndo.slice(-20);
    db.handOrders[record.id]=H.normaliseOrder(order,current().hands[0]);handMode='groups';db.handMode='groups';save();render();
  }
  function tapCard(id){
    if(arrangeMode){arrangeSelected=arrangeSelected.includes(id)?arrangeSelected.filter(x=>x!==id):[...arrangeSelected,id];render();return;}
    if(!myTurn())return;selected=selected.includes(id)?selected.filter(x=>x!==id):[...selected,id];render();
  }
  function finishArranging(){if(dealWaiting)window.GuandanMetrics.track('started',record);arrangeMode=false;dealWaiting=false;arrangeSelected=[];selected=[];declarationKey='';save();announce(S.turnText(current()));render();}
  function handHTML(){const s=current(),canArrange=canArrangeHand(),mode=handMode;
    const stacked=!arrangeMode&&useStack();
    const trialControl=review&&record.events.length
      ?`<label class="review-team"><input type="checkbox" id="review-team" ${reviewTeam?'checked':''}>试打时控制搭档</label>`:'';
    const controls=arrangeMode?`<label class="sr-only" for="hand-sort">手牌顺序</label>
      <select id="hand-sort">${[['rank','点数'],['suit','花色'],['groups','自由']].map(([key,label])=>`<option value="${key}" ${mode===key?'selected':''}>${label}</option>`).join('')}</select>
      ${layoutUndo.length?'<button class="text-control" data-action="undoLayout">撤销理牌</button>':''}`:
      `${myTurn()?`<button class="hand-action assist" data-action="trial">${s.trick?'能接的牌':'试选'}</button>
      <button class="hand-action" data-action="clear" ${!selected.length?'disabled':''}>清空</button>`:''}
      <button class="hand-action" data-action="toggleStack" aria-label="${stacked?'切换到平铺':'切换到叠牌'}">${stacked?'平铺':'叠牌'}</button>`;
    const toolbar=`<div class="hand-order-toolbar"><strong>我的手牌 <b>${s.hands[0].length}</b> 张</strong>${trialControl}${controls}</div>`;
    const cards=displayedHand();
    const unitHTML=(c,idx)=>`<div class="hand-card-unit" data-layout-card="${c.id}" data-rank="${c.r}" style="z-index:${idx}">${cardHTML(c,{selectable:!review&&!s.over,draggable:canArrange&&(myTurn()||arrangeMode)})}</div>`;
    let idx=0;
    const body=stacked?H.groupCards(cards,s.level).map((g,gi)=>`<div class="hand-group${g.length<2?' single':''}" data-group="${gi}">${g.map(c=>unitHTML(c,idx++)).join('')}</div>`).join(''):cards.map(unitHTML).join('');
    return toolbar+`<div class="flat-hand ${stacked?'stacked':'full'} ${arrangeMode?'sorting':'playing'}" aria-label="${arrangeMode?'理牌，按住拖动换位':'手牌，点选或滑选'}">${body||'<p class="subtle">你已走完，继续观察搭档。</p>'}</div>`;
  }
  // 预选和高亮都不提交动作。可接的组合包含炸弹，保留不同的配牌声明。
  function optionsFor(s){
    if(suggestions?.state===s)return suggestions;
    const hand=s.hands[s.turn],table=s.trick?.move;
    const choices=G.responses(hand,s.level,table);
    suggestions={state:s,choices,onlyBomb:choices.length>0&&choices.every(m=>G.bombTier(m)>0)};
    return suggestions;
  }
  function trial(){
    if(!myTurn())return;
    const s=current(),opt=optionsFor(s);
    if(!opt.choices.length){toast('没有牌能接，可以过牌。');return;}
    if(!opt.list){
      const o=G.observe(s),first=G.decide(o).action.move;
      const seen=new Set();
      const other=G.analyse(o).filter(r=>r.move).sort((a,b)=>Number(!!G.bombTier(a.move))-Number(!!G.bombTier(b.move))).map(r=>r.move);
      opt.list=[first,...other].filter(m=>{
        if(!m)return false;
        const key=[m.type,m.power,m.ids.length,m.ids.map(id=>G.INDEX[id].r).sort().join(',')].join(':');
        if(seen.has(key))return false;
        seen.add(key);return true;
      });
    }
    const i=opt.list.findIndex(m=>m.key===declarationKey);
    const m=opt.list[(i+1)%opt.list.length];
    selected=[...m.ids];declarationKey=m.key;hintSeen=true;render();
  }
  function canAutoPass(s){
    return db.autoPass===true&&s!==skippedPass&&myTurn()&&s.turn===0&&!!s.trick&&!optionsFor(s).choices.length;
  }
  function warningFor(s,move){
    if(!selected.length)return '';
    const hand=s.hands[s.turn];
    if(!move){
      if(selected.length===1&&hand.length>1&&G.wild(G.INDEX[selected[0]],s.level))return '红心级牌只剩最后一张时才能单出';
      return s.trick?'需压过'+G.describe(s.trick.move)+'，或用更大的炸弹类牌':'这几张组不成牌型，再选一次';
    }
    if(G.bombTier(move)||move.ids.length===hand.length)return '';
    const counts=G.structure(hand,s.level).counts;
    const rank=move.ids.map(id=>G.INDEX[id].r).find(r=>counts[r]>=4);
    return rank?'会拆掉 '+counts[rank]+' 张 '+G.rankName(rank)+' 的炸弹':'';
  }
  function turnGuide(s){
    if(!s.trick)return '你领出 · 点选或滑选手牌';
    if(!optionsFor(s).choices.length)return canAutoPass(s)?
      '无牌可接，即将过牌 <button class="cancel-pass" data-action="cancelPass">取消</button>':'无牌可接 · 请过牌';
    if(optionsFor(s).onlyBomb)return '只有炸弹类牌可接，请自行决定';
    return (s.trick.seat===2?'搭档当前最大 · ':'需压过 ')+G.describe(s.trick.move);
  }
  function actionDockHTML(s,moves){
    if(review)return `<div class="play-dock replay-dock">${retryButton()}${progActive()?'<button class="button primary" data-action="nextRound">继续升级赛</button>':''}<button class="button" data-action="rotateSeat">换座重打</button><button class="button" data-action="branch" ${branchStep()<0?'disabled':''}>原位重试</button><button class="button" data-action="reveal">${showAll?'收起全牌':'查看全牌'}</button></div>`;
    if(s.over)return '<div class="play-dock">'+(progActive()?'<button class="button primary" data-action="nextRoundGo">继续升级</button>':'')+'<button class="button" data-action="freeDeal">自由打牌</button><button class="button" data-action="reviewStart">复盘本局</button><button class="button" data-action="rotateSeat">换座</button><button class="button ghost" data-action="exitHand">退出</button></div>';
    if(arrangeMode||dealWaiting){
      const order=displayedOrder(),picked=order.filter(id=>arrangeSelected.includes(id));
      return `<div class="play-dock arranging" aria-label="理牌与出牌切换">
        <div class="arrange-selection">${picked.length?`<span>已选 ${picked.length} 张</span>
          <button class="text-control" data-action="nudgeCard" data-dir="-1" ${picked[0]===order[0]?'disabled':''}>前移</button>
          <button class="text-control" data-action="nudgeCard" data-dir="1" ${picked.at(-1)===order.at(-1)?'disabled':''}>后移</button>
          <button class="text-control" data-action="clearArrange">清空</button>`:'按住拖动换位，点选多张可整组移动'}</div>
        <button class="button" data-action="flushHelper">同花顺助手</button>
        <button class="button primary finish-arranging" data-action="arrangeDone">${dealWaiting?(record.perspective?'开始接手':'开始出牌'):'完成理牌'}</button>
      </div>`;
    }
    const undo=`<button class="button ghost" data-action="undoStep" ${!record.events.some(a=>a.seat===0)?'disabled':''} aria-label="撤销上一手">撤销</button>`;
    if(!myTurn())return `<div class="play-dock waiting" aria-label="等待对手"><span>${s.turn===0?'电脑正在代打':seats[s.turn]+'的回合'}</span>
        <button class="button" data-action="hurry" ${!canHurry()?'disabled':''}>催促出牌</button>${undo}</div>`;
    const chosen=moves.find(m=>m.key===declarationKey);
    const assignment=chosen?.assign?.filter(a=>a.r!==s.level||a.s!=='H').map(a=>`${G.name(G.INDEX[a.id])} 作 ${G.rankName(a.r)}`).join('，');
    const label=moves.length>1?`<select id="declaration" aria-label="配牌方式">${moves.map(m=>`<option value="${esc(m.key)}" ${m.key===declarationKey?'selected':''}>${G.describe(m)}</option>`).join('')}</select>`:chosen?`<b>${G.describe(chosen)}</b>`:'';
    const warn=warningFor(s,chosen);
    return `<div class="play-dock" aria-label="出牌操作">
      <div class="declaration" aria-live="polite">${selected.length?`${label}${assignment?`<span>${esc(assignment)}</span>`:''}${warn?`<span class="card-warning">${esc(warn)}</span>`:''}`:turnGuide(s)}</div>
      <div class="play-buttons"><button class="button primary" data-action="play" ${!chosen?'disabled':''}>${selected.length?'出牌 · '+selected.length+' 张':'出牌'}</button>
        <button class="button" data-action="pass" ${!s.trick?'disabled':''}>过牌</button>
        <button class="button" data-action="arrangeStart">理牌</button>${undo}</div>
      </div>`;
  }
  function gameHTML(){const s=current(),moves=selectedMoves();if(!moves.some(m=>m.key===declarationKey))declarationKey=moves[0]?.key||'';return `<div class="panel game-panel">${perspectiveHTML()}${review?`<div class="replay-badge"><span>回放 ${cursor} / ${record.events.length} 步</span><button class="button small" data-action="live">返回牌桌</button></div>`:''}<div class="table-status"><b>打 ${G.rankName(s.level)}</b>${progHUD()}${review?`<span class="mode-label">复盘</span>`:``}<span data-battle-status>${esc(battleStatus())}</span><span class="today-line" data-today-line></span></div><div class="felt">${seatHTML(2,'north',s)}${seatHTML(3,'west',s)}${seatHTML(1,'east',s)}<div class="table-center">${trickHTML(s)}</div>${seatHTML(0,'south',s)}</div><div class="sr-only">${speechHTML()}</div><div class="hand-area">${handHTML()}</div>${actionDockHTML(s,moves)}${showAll?`<div class="reveal-hands"><div class="subtle">${review?'明牌仅用于事后复盘。':'明牌仅用于研究牌局。'}</div>${[1,2,3].map(p=>`<div class="row"><span>${seats[p]}</span><div class="cards">${G.sort(s.hands[p],s.level).map(c=>cardHTML(c,{mini:true})).join('')||'已走完'}</div></div>`).join('')}</div>`:''}</div>`;}
  let readOpen=false;
  const forecastCache=new WeakMap();
  function readPanel(){
    const o=G.observe(current(),0);
    if(!G.readSeats||o.counts.reduce((v,c)=>v+c,0)+o.played.length!==108)return '';
    let forecast=forecastCache.get(current());
    if(forecast===undefined){forecast=G.routeForecast?.(o)||null;forecastCache.set(current(),forecast)}
    const r=G.readSeats(o),before=cursor?G.readSeats(G.observe(states[cursor-1],0)):null;
    const others=r.seats.slice(1),last=record.events[cursor-1];
    const lines={big:'大王',small:'小王',full:'三带二',run:'连续牌',pair:'对子',bomb:'任意炸',major:'大炸'};
    const cells=fn=>others.map(fn).join('');
    const pct=v=>v===0?'无':v===1?'有':Math.max(1,Math.min(99,Math.round(v*100)))+'%';
    const change=(p,k)=>{
      const q=p.odds[k],delta=before?Math.round((q-before.seats[p.seat].odds[k])*100):0;
      const arrow=Math.abs(delta)>=3?(delta>0?'↑':'↓'):'';
      return `<td class="${arrow?(delta>0?'rises':'falls'):''}">${p.count?pct(q)+arrow:'—'}</td>`;
    };
    const rows=Object.entries(lines).map(([k,label])=>`<tr><th scope="row">${label}</th>${cells(p=>change(p,k))}</tr>`).join('');
    let note='';
    if(last){
      const p=r.seats[last.seat],old=before.seats[p.seat];
      const t=states[cursor-1].trick?.move;
      note=seats[last.seat]+(last.move?'打出'+G.describe(last.move):'过牌')+'。';
      if(last.move&&old.passes[last.move.type])note+='此前放过这种牌，已撤销这条短缺线索。';
      else if(!last.move&&t&&(p.passes[t.type]||0)>(old.passes[t.type]||0))note+='记下一次放过低点'+G.TYPES[t.type]+'，也可能在留牌。';
      else if(!last.move&&p.passKing>old.passKing)note+='没有压对手的小王，仍可能留着大王。';
      else if(!last.move&&p.quiet>old.quiet)note+='放过对手的炸弹，也可能在等机会。';
    }
    return `<details class="seat-read" ${readOpen?'open':''}><summary>读牌推测 <span>第 ${cursor} 步 · 未见大王 ${r.big}，小王 ${r.small}</span></summary>
      <div class="read-detail"><div class="read-note">${esc(note||'开局只知道自己的手牌和各家张数。')}</div>
      <table><thead><tr><th>可能持有</th>${cells(p=>`<th scope="col">${seats[p.seat]}<small>${p.count?'余 '+p.count+' 张':'已出完'}</small></th>`)}</tr></thead>
      <tbody>${rows}${forecast?'<tr><th scope="row">一手可走</th>'+cells(p=>'<td>'+(p.count===1?'可领出':Math.min(99,Math.max(1,Math.round(100*forecast[p.seat].out)))+'%')+'</td>')+'</tr>':''}</tbody></table>
      ${forecast?'<small>「一手可走」按 64 次未见牌分配和各家公开应牌估计，假设该家拿到领牌权，不表示一定能接过桌上的牌。</small>':''}
      <div class="read-shown">${cells(p=>`<div><b>${seats[p.seat]}已出</b> 大王 ${p.big} · 小王 ${p.small} · 长牌 ${p.long} 手 · 大炸 ${p.major} 手</div>`)}</div>
      <small>以你的手牌和截至此步的公开记录估计。箭头表示比上一步变化至少 3 个百分点。过牌未必缺牌。连续牌含顺子、同花顺、三连对和钢板。长牌指一手至少五张，大炸含五张及以上同点炸、同花顺和四王。</small></div></details>`;
  }
  document.addEventListener('toggle',e=>{if(e.target.matches?.('.seat-read')&&e.target.isConnected)readOpen=e.target.open;},true);
  // 只在本副结束后回看后续行动，不把将来的结果或他人的底牌传给出牌策略。
  function tempoReview(){
    if(!review||!states.at(-1)?.over)return '';
    const labels={reversePlan:'反向读牌',routePlan:'路线推演',secondSeat:'抢二游',stopSweep:'防双下',letMate:'留牌让手',pairRelay:'搭档接力',takeLead:'主动争头游',keepGuard:'留炸护送',keepHigh:'留大护送',backstop:'留大接回',clearLine:'连续出清',closeBlock:'防守长牌',sideFollow:'副牌跟进',playSide:'换牌保炸',saveShape:'整炸护牌',sideAttack:'小炸争权',sideWait:'留炸等机会',holdLast:'跟牌留炸',waitBomb:'暂缓出炸',cutOff:'提前拦截',relay:'接手收尾',
      feed:'低牌交棒',route:'残局控牌',longLead:'长牌先走',cutTurns:'缩短残局'};
    const actions=record.events;
    const points=[];
    actions.forEach((a,i)=>{
      if(i<(record.perspective?.atStep||0))return;
      if(a.decision&&Object.hasOwn(labels,a.decision.rule))points.push(i+1);
    });
    if(!points.length)return '';
    const jump=(step,label)=>`<button class="button small" data-action="goto" data-step="${step}" aria-pressed="${cursor===step}">${label}</button>`;
    let detail='';
    if(points.includes(cursor)){
      const a=actions[cursor-1],d=a.decision;
      const handover=states.findIndex((s,i)=>i>=cursor&&!s.trick&&!s.over);
      const later=actions.findIndex((v,i)=>i>=cursor&&v.seat===a.seat&&v.move&&G.bombTier(v.move)>0);
      const link=handover>0?jump(handover,'下一轮由'+seats[states[handover].turn]+'领出'):'本副结束前没有新一轮领出';
      const use=['keepGuard','waitBomb','holdLast','sideFollow','playSide','sideWait'].includes(d.rule)?
        later<0?'本席后来未再出炸':jump(later+1,'第 '+(later+1)+' 步本席出'+G.describe(actions[later].move)):'';
      const joint=['reversePlan','routePlan','secondSeat','stopSweep','letMate','pairRelay','takeLead','keepGuard','keepHigh'].includes(d.rule);
      const partner=(a.seat+2)%4,end=states.at(-1),place=p=>['未出完','头游','二游','三游','末游'][end.finish.indexOf(p)+1];
      const result=joint?'<p>本席'+place(a.seat)+' · 搭档'+place(partner)+(end.result.upgrade===3?(end.result.team===a.seat%2?' · 本队双上':' · 本队双下'):'')+'</p>':'';
      const team=joint?actions.flatMap((v,i)=>i>=cursor&&v.seat===partner&&v.move?[jump(i+1,'第 '+(i+1)+' 步 '+G.describe(v.move))]:[]):[];
      const other=joint?'<p>搭档后续出牌</p><div class="tempo-links">'+(team.slice(0,5).join('')||'此后没有再出牌')+'</div>'+result:'';
      const future=actions.flatMap((v,i)=>i>=cursor&&v.seat===a.seat&&v.move?[jump(i+1,'第 '+(i+1)+' 步 '+G.describe(v.move))]:[]);
      const route=joint||['backstop','clearLine','closeBlock'].includes(d.rule)?
        '<p>本席后续出牌</p><div class="tempo-links">'+(future.slice(0,5).join('')||'此后没有再出牌')+'</div>':'';
      detail=`<div class="tempo-detail"><b>${seats[a.seat]} · 当时的打算</b><p>${esc(d.reason||'')}</p>
        ${['routePlan','reversePlan'].includes(d.rule)&&d.teamwork?'<p>'+esc(d.teamwork)+'</p>':''}
        ${d.nextPlan?`<p>${esc(d.nextPlan)}</p>`:''}
        <div class="tempo-links">${retryButton()}${jump(cursor-1,'看出牌前')}${link}${use}</div>${route}${other}</div>`;
    }
    return `<section class="tempo-review"><b>关键手回看</b><span> · 选一手，看后来谁拿到牌权</span>
      <div class="tempo-links">${points.map(i=>jump(i,'第 '+i+' 步 '+labels[actions[i-1].decision.rule])).join('')}</div>${detail}</section>`;
  }
  function retryButton(){
    const step=Math.max(0,cursor-1),a=record.events[step];
    if(!a)return '';
    return `<button class="button primary retry-trigger" data-action="retryMove" data-step="${step}">改打第 ${step+1} 手 · ${seats[a.seat]}</button>`;
  }
  function retryMove(step){
    if(!review||!record.events[step])return;
    stop();narrator.cancel();battle.cancel();ai.stopReading();
    GuandanRetry.open({states,events:record.events,step,hero:0,team:reviewTeam,onClose:mode=>{
      if(!review||mode==='all')return;
      reviewTeam=mode==='team';
      const toggle=$('#review-team');if(toggle)toggle.checked=reviewTeam;
    }});
  }
  function timelineHTML(){return `<section class="panel timeline"><div class="panel-header"><h2>行动时间线 <span class="subtle">${record.events.length} 步已记录</span></h2>${retryButton()}</div><div class="timeline-controls"><button class="button small" data-action="prev" ${cursor===0?'disabled':''}>← 上一步</button><input aria-label="回放进度" id="timeline-range" type="range" min="0" max="${Math.max(1,record.events.length)}" value="${cursor}" ${!record.events.length?'disabled':''}><span class="position">${cursor} / ${record.events.length}</span><button class="button small" data-action="next" ${cursor===record.events.length?'disabled':''}>下一步 →</button></div>${tempoReview()}${readPanel()}<div class="event-list">${record.events.length?record.events.map((a,i)=>`<button class="event-row ${cursor===i+1?'active':''} ${a.seat===0?'hero':''}" data-action="goto" data-step="${i+1}"><span class="event-no">${String(i+1).padStart(2,'0')}</span><b>${seats[a.seat]}</b><span class="event-text">${a.kind==='pass'?'过牌':G.describe(a.move)}</span><span class="event-cards">${a.kind==='play'?G.displayIds(a.move,current().level).map(id=>G.name(G.INDEX[id])).join(' '):''}</span>${a.seat===0?`<span class="tag">${originLabel(a,i)}</span>`:''}</button>`).join(''):'<div class="empty">出第一手牌，时间线就从这里开始。</div>'}</div></section>`;}
  function speechHTML(){const v=narrator.snapshot();return `<section class="speech-panel" aria-label="自动语音播报"><span class="signal-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="speech-caption">${esc(!v.enabled?v.status:(v.text||'语音已就绪 · 首次点击后自动播报'))}</span><span class="speech-status">${v.busy?(v.status==='正在播报…'?'LIVE':'WAIT'):v.enabled?'AUTO':'MUTE'}</span></section>`;}
  function updateSpeechUI(){const v=narrator.snapshot();if($('.speech-status'))$('.speech-status').textContent=v.busy?(v.status==='正在播报…'?'LIVE':'WAIT'):v.enabled?'AUTO':'MUTE';if($('.speech-caption'))$('.speech-caption').textContent=!v.enabled?v.status:(v.text||'语音已就绪 · 首次点击后自动播报');const checkbox=$('#speech-enabled');if(checkbox)checkbox.checked=v.enabled;}
  function announcement(){return cursor>0?S.actionText(record.events[cursor-1],current(),review):(review?'初始局面。':'')+S.turnText(current());}
  function announce(text){stop();if(speechUnlocked)narrator.say(text);}
  function originLabel(a,index=-1){if(record.perspective&&index>=0&&index<record.perspective.atStep)return '原局记录';return a.origin==='bot'?(a.decision?.source==='minimax'?'AI分析':a.decision?.failure?'本地接替':a.decision?.source==='rules'?'确定性收尾':'本地电脑'):a.origin==='human'?(a.assisted?'参考过提示':'自主选择'):a.origin==='lesson'?'题目预设':'来源未记录';}
  function decisionAt(){if(review&&cursor>0)return cursor-1;for(let i=record.events.length-1;i>=0;i--)if(record.events[i].seat===0)return i;return -1;}
  function coachHTML(){const s=current(),o=G.observe(s,0),d=decisionAt();let body='';
    if(review&&cursor>0){const a=record.events[d],feedback=G.explainChoice(states[d],a);body=`<div class="coach-label">DECISION REVIEW / 决策拆解</div><h3>第 ${d+1} 步，${seats[a.seat]}${a.kind==='pass'?'选择过牌':`打出${G.describe(a.move)}`}</h3><span class="tag">当时信息视角 · ${originLabel(a,d)}</span>${feedback.facts.map(x=>`<p><b>可验证事实：</b>${esc(x)}</p>`).join('')}${feedback.reasons.map(x=>`<p>${esc(x)}</p>`).join('')}<div class="notice">${feedback.missedFinish?'当时存在一手出完的合法选择，可回到该节点比较。':'这一解释依据公开行动、剩余张数和该玩家自己的手牌，不使用其他玩家的隐藏牌。'}</div><h3 style="font-size:14px">当时的可讨论方案</h3>${feedback.alternatives.slice(0,3).map((x,i)=>hintHTML(x,i,false)).join('')}<button class="button primary" data-action="branch" ${branchStep()<0?'disabled':''}>另开分支，亲自试一遍</button>`;}
    else if(s.over){const own=record.events.map((a,i)=>({a,i})).filter(x=>x.a.seat===0),flags=own.map(x=>G.explainChoice(states[x.i],x.a));body=`<div class="coach-label">SESSION REVIEW / 本副小结</div><h3>结果之外，回看你的选择。</h3><p>你的位置共 ${own.length} 次行动，其中 ${own.filter(x=>x.a.origin==='human'&&x.i>=(record.perspective?.atStep||0)).length} 次由你操作。${s.result.team===0?'本副你和搭档获胜。':'本副对方组合获胜。'}胜负同时受到牌序和其他玩家策略影响。</p><div class="checklist"><div class="check-row"><em>01</em><div>搭档配合<small>找一手搭档控牌时的选择</small></div></div><div class="check-row"><em>02</em><div>出完机会<small>${flags.filter(f=>f.missedFinish).length} 次有可直接走完的方案未采用</small></div></div><div class="check-row"><em>03</em><div>换条路线<small>从同一节点分支，不覆盖原局</small></div></div></div><button class="button primary" data-action="reviewStart">开始逐步复盘</button><div class="notice">电脑可使用 AI分析进行协作决策；每步来源和简短理由写入牌谱。战胜它不能直接证明达到真实牌桌的某个水平。</div>`;}
    else if(showHint&&myTurn()){const candidates=G.analyse(o).slice(0,3);body=`<div class="coach-label">THINKING / 当前思路</div><h3>先看结构，再决定控制权。</h3><p>这几种方案来自本地结构评分。排序用于启发思考，不代表胜率或最优解。</p>${candidates.map((x,i)=>hintHTML(x,i,true)).join('')}<button class="button small ghost" data-action="hideHint">收起提示，自己想一想</button><div class="notice">只使用你的手牌、公开出牌和各家剩余张数。配牌组合与部分花色选择并未穷尽。</div>`;}

    if(review&&d>=0&&record.events[d].decision){const trace=record.events[d].decision;body+=`<details class="secondary-details ai-decision" open><summary>${esc(originLabel(record.events[d],d))} · 当时的决策说明</summary><p>${esc(trace.reason)}</p>${trace.teamwork?`<p><b>搭档配合：</b>${esc(trace.teamwork)}</p>`:''}${trace.nextPlan?`<p><b>后续计划：</b>${esc(trace.nextPlan)}</p>`:''}${trace.failure?`<p>${esc(String(trace.failure).replace(/minimax(?:[-\s]+M\d+(?:\.\d+)*(?:[-\s]+Flash)?)?/gi,'AI分析'))}</p>`:''}<small>${esc(originLabel(record.events[d],d))}${trace.cached?' · 读取同局面缓存':''} · 随牌谱保留的简短说明，不代表完整思考过程；导入记录中的说明未经独立核实。</small></details>`;}
    if(review&&d>=0)body+=`<div class="reflection"><label for="decision-note">第 ${d+1} 步 · 我的复盘笔记</label><textarea id="decision-note" maxlength="1000" rows="4" data-step="${d}" placeholder="当时想保留什么？另一种选择适合什么条件？">${esc(record.notes?.[d]||'')}</textarea><small>输入即保存，随牌谱一起导出。这里记录的是事后反思。</small></div>`;
    return `<details class="panel practice-tools" ${toolsOpen?'open':''}><summary>复盘与辅助工具 <span>读牌推测 · 同花顺助手 · 决策拆解</span></summary><div class="coach"><div class="coach-body">${readPanel()}${ai.html()}${flushHTML()}${!review&&!s.over&&!showHint?`<button class="button" data-action="hint" ${!myTurn()?'disabled':''}>查看候选思路</button>`:''}${body}</div></div></details>`;
  }
  function flushHTML(){
    const s=current(),found=G.findStraightFlushes(s.hands[0],s.level,s.trick?.move);
    return `<details class="flush-helper secondary-details" data-tool="flush"><summary>♠ 同花顺发现助手 <span>展开检查你的手牌</span></summary><p>只看你在当前时刻的手牌。同花色五张相连，A 可接 2 或作最高牌；不能首尾绕接。</p>${found.length?`<p><b>发现 ${found.length} 种组合</b> · ${found.filter(x=>x.natural).length} 种天然 · ${found.filter(x=>x.playable).length} 种可领出或压过桌面</p>${found.map((x,i)=>`<div class="flush-option"><div class="head"><strong>${G.SYMBOLS[x.suit]} ${x.ranks.map(G.rankName).join(' · ')}</strong><span class="tag ${x.natural?'':'gold'}">${x.natural?'天然同花顺':`配牌补 ${x.replacements.length} 张`}</span></div><div class="flush-cards">${G.displayIds(x.move,current().level).map(id=>cardHTML(G.INDEX[id],{mini:true})).join('')}</div><p>${x.replacements.length?x.replacements.map(a=>`${G.name(G.INDEX[a.id])} 当作 ${G.SYMBOLS[a.s]}${G.rankName(a.r)}`).join('；'):'五张原牌即可组成，无需替代点数或花色。'}</p><button class="button small" data-action="pickFlush" data-index="${i}" ${(!arrangeMode&&!myTurn())||(!arrangeMode&&!x.playable)?'disabled':''}>${arrangeMode?'将这几张排在一起':!x.playable?'本轮无法压过':review?'复盘中仅查看':myTurn()?'选中这组同花顺':'等待轮到你'}</button></div>`).join('')}`:'<div class="flush-empty">当前没有可组成的同花顺，已把红桃级牌的补位方式一起检查。</div>'}<p class="subtle">同花顺大于五张炸弹、小于六张炸弹。同花色与点数相同的两副牌只展示一组；选中后仍需确认出牌。</p></details>`;
  }
  function hintHTML(x,i,interactive){return `<div class="hint-card"><div class="head"><strong>${x.move?G.describe(x.move):'过牌，保留手牌'}</strong><span class="index">0${i+1}</span></div><p>${esc(x.facts[0])}</p><p>${esc(x.reasons[0])}</p>${interactive?`<button class="button small" data-action="pickHint" data-index="${i}">${x.move?'选中这组牌':'选择过牌'}</button>`:''}</div>`;}
  function archivePage(){return `<div class="inline-note">最近 20 副记录保存在当前浏览器。跨设备使用前请导出 JSON 牌谱；导入会重新检查每一步是否合法。分支保留父局编号，不能把不同分支的胜负当成稳定胜率。</div><div class="archive-grid">${db.records.map(r=>{let end;try{end=G.replay(r.start,r.events).at(-1);}catch{return '';}return `<article class="panel archive-card"><div class="archive-icon">${r.lessonId?'◈':'♠'}</div><div class="archive-info"><h2>${esc(r.title)} ${r.branchOf?'<span class="tag gold">分支</span>':''}</h2><p>${esc(new Date(r.created).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}))} · ${r.events.length} 步 · ${end.over?(end.result.team===0?'你方胜':'对方胜'):'尚未结束'}<br>发牌编号 ${esc(r.start.seed)} · ${r.start.kind==='full'?'完整 108 张发牌':'精选教学局面'}</p></div><div class="archive-actions"><button class="button primary small" data-action="openRecord" data-id="${esc(r.id)}">逐步复盘</button><details class="archive-more"><summary>更多</summary><button class="button small" data-action="exportRecord" data-id="${esc(r.id)}">导出牌谱</button></details></div></article>`;}).join('')||'<div class="panel empty"><div class="suit-watermark">♧</div>完成一副或另开分支后，记录会出现在这里。<br>当前进度会自动保存。</div>'}</div>`;}
  function fitHand(){
    const el=$('.flat-hand.stacked');if(!el)return;
    // 每行独立排版，行首不用负边距。组内步长与组间步长区分相邻的牌型。
    const units=[...el.querySelectorAll('.hand-card-unit')];if(!units.length)return;
    const groupIds=units.map(u=>u.closest('.hand-group').dataset.group);
    const width=el.clientWidth-12,cw=compact.matches?42:52,step=compact.matches?28:26;
    let line,group,used=0;
    const fragment=document.createDocumentFragment();
    units.forEach((u,i)=>{
      const same=i>0&&groupIds[i]===groupIds[i-1];
      const advance=same?step:step+8;
      if(!line||used+advance>width){
        line=document.createElement('div');line.className='hand-line';fragment.append(line);used=0;
      }
      if(!used||!same){
        group=document.createElement('div');group.className='hand-group';group.dataset.group=groupIds[i];line.append(group);
      }
      u.style.width=cw+'px';u.style.flex='0 0 '+cw+'px';
      u.style.marginLeft=(used?advance-cw:0)+'px';
      group.append(u);used+=used?advance:cw;
    });
    el.replaceChildren(fragment);
  }
  function render(){const scrollEvent=$('.event-list')?.scrollTop||0;$('#app').innerHTML=`<div class="shell ${view==='practice'?'practice-view':''}"><header class="topbar"><a class="brand" href="#" data-action="home"><span class="brandmark" aria-hidden="true">♠</span><span><b>掼蛋大师 3.0</b></span></a><div class="header-actions">${view==='practice'&&!review&&!current().over?'<button class="button small" data-action="exitConfirm">退出</button>':''}<button class="button small" data-action="multiplayer" aria-label="好友联机" title="好友联机">👥 联机</button><button class="button small reveal-btn" data-action="reveal"><span class="hint-long">${showAll?'收起全牌':'展开全牌'}</span><span class="hint-short">${showAll?'收牌':'明牌'}</span></button>${view!=='practice'||review?'<button class="button small" data-action="home">回牌桌</button>':''}<button class="button small menu-button" data-action="settings" aria-label="游戏菜单">菜单</button></div></header>${titleHTML()}<main>${view==='practice'?`<div class="workspace"><div>${gameHTML()}</div>${review?timelineHTML():''}</div>`:view==='tools'?coachHTML():view==='lobby'?lobbyPage():archivePage()}</main>${view==='practice'&&!review?'':`<footer class="footer">掼蛋大师 3.0 · 每一步可复盘</footer>`}</div>`;if($('.event-list'))$('.event-list').scrollTop=scrollEvent;try{fitHand();}catch(e){}try{renderSeatPop();}catch(e){}schedule();try{window.GuandanMetrics.refresh();}catch(e){}}
  const battleKey=()=>`${record.id}:${record.events.length}:${current().turn}:${botMode}`;
  function battleStatus(){if(dealWaiting)return record.perspective?'接手准备中 · 先熟悉手牌':'发牌整理中 · 尚未开打';if(review)return '复盘模式';if(current().over)return '本副完成';if(paused)return '可催促重试';if(current().turn===0&&!autoHero)return '';return botMode==='minimax'?`${seats[current().turn]}${battle.pending(battleKey())?'思考 · '+(turnClock.remaining()??30)+'秒':'准备出牌'}`:`${seats[current().turn]}出牌中`;}
  function updateBattleStatus(){const el=$('[data-battle-status]');if(el)el.textContent=battleStatus();}
  function canAdvance(){return view==='practice'&&!review&&!paused&&!arrangeMode&&!dealWaiting&&!dragState&&!document.hidden&&!$('#modal-root').children.length&&!narrator.snapshot().busy&&!current().over&&cursor===record.events.length&&(current().turn!==0||autoHero);}
  function canHurry(){return view==='practice'&&!review&&!arrangeMode&&!dealWaiting&&!current().over&&atLive()&&(current().turn!==0||autoHero);}
  // Queue only the current seat's observation. A changed hand, undo, review
  // or manual hurry invalidates both pending work and its delayed response.
  let routeWorker=null, workerDisabled=false, workerJob=null, workerSerial=0;
  function cancelJob(){
    if(workerJob)clearTimeout(workerJob.timeout);
    workerJob=null;
  }
  function localBot(key){
    const s=current(),left=108-s.played.length;
    const valid=()=>s===current()&&battleKey()===key&&canAdvance();
    const deliver=choice=>{
      if(!valid())return;
      try{
        const r=localDecision(false,choice);
        paceAction(r.action,()=>{if(valid())takeAction(r.action,false,r)});
      }catch(err){paused=true;toast(err.message);render()}
    };
    if(workerDisabled||typeof Worker==='undefined'||s.finish.length||left<13||left>22||s.hands[s.turn].length<2){
      deliver();return;
    }
    const fail=()=>{
      routeWorker?.terminate();routeWorker=null;workerDisabled=true;
      const pending=workerJob;cancelJob();pending?.deliver();
    };
    const id=++workerSerial;
    workerJob={id,deliver,timeout:setTimeout(fail,2200)};
    try{
      if(!routeWorker){
        const tag=document.getElementById('gd-engine-js');
        const init=tag.src?'importScripts('+JSON.stringify(tag.src)+');':tag.textContent;
        const handler='self.onmessage=({data})=>{try{const {id,o,w}=data;const result=self.Guandan.decide(o,w);self.postMessage({id,result,version:self.Guandan.STRATEGY_VERSION})}catch(e){self.postMessage({id:data.id,error:true})}}';
        const url=URL.createObjectURL(new Blob([init,'\n',handler],{type:'text/javascript'}));
        try{routeWorker=new Worker(url)}finally{URL.revokeObjectURL(url)}
        routeWorker.onerror=e=>{e.preventDefault();fail()};
        routeWorker.onmessageerror=fail;
        routeWorker.onmessage=({data})=>{
          const pending=workerJob;
          if(!pending||pending.id!==data.id)return;
          if(data.error||data.version!==G.STRATEGY_VERSION){fail();return}
          cancelJob();pending.deliver(data.result);
        };
      }
      const D=window.GuandanDifficulty;
      routeWorker.postMessage({id,o:G.observe(s),w:D.weightsForPolicy(G,D.resolveTier(difficulty).policyId)});
    }catch{fail()}
  }

  function localDecision(manual=false,prepared=null){
    const D=window.GuandanDifficulty,tier=D.resolveTier(difficulty);
    const choice=prepared||G.decide(G.observe(current()),D.weightsForPolicy(G,tier.policyId));
    const strategy=choice.row.strategy;
    return {action:choice.action,rule:choice.rule,source:'local',model:'本地策略·'+tier.name,version:G.STRATEGY_VERSION,
      reason:(manual==='timeout'?'等待达到30秒，自动接替。':manual?'手动催促。':'')+choice.reason,
      teamwork:choice.rule==='finish'?'先锁定名次，本轮无人再压时搭档可借风。':strategy?.teamPlan,
      nextPlan:choice.rule==='finish'?'本席已出完。':strategy?.nextPlan};
  }
  function hurry(reason=true){if(!canHurry())return;stop();battle.cancel();narrator.cancel();paused=false;const result=localDecision(reason);takeAction(result.action,false,result);}
  function syncTurnClock(){turnClock.sync(battleKey(),canHurry()&&!document.hidden&&!$('#modal-root').children.length);turnClock.tick(()=>{hurry('timeout');toast('等待已满30秒，本步已由本地策略出牌。');});}
  // 过牌短停，打出牌留出辨认时间。
  const heroFinished=()=>{try{return current().finish.includes(0)&&!current().over;}catch(e){return false;}};
  function paceAction(a,run){const fast=heroFinished();const wait=a.kind==='play'?(fast?90:Math.max(0,playDelay-delay)):0;if(wait>0){timer=setTimeout(run,wait);}else run();}
  function readyToPass(s){
    return view==='practice'&&!document.hidden&&!dragState&&!selected.length&&!paused&&seatPop===null&&
      !$('#modal-root').children.length&&!narrator.snapshot().busy&&s===current()&&canAutoPass(s);
  }
  function schedule(){
    stop();syncTurnClock();
    const pending=current();
    if(readyToPass(pending)){
      timer=setTimeout(()=>{
        if(readyToPass(pending))takeAction({seat:0,kind:'pass'},false,
          {source:'rules',rule:'noReply',reason:'没有可以接的牌，已按设置自动过牌。',version:G.STRATEGY_VERSION});
      },1500);
      return;
    }
    if(!canAdvance())return;const key=battleKey();if(botMode==='minimax'&&battle.pending(key))return;timer=setTimeout(()=>{
    if(!canAdvance()||key!==battleKey())return;
    try{
      if(botMode==='local'){localBot(key);return;}
      const result=battle.ready(key);
      if(result){let action=result.action;try{G.apply(current(),action);}catch{action=G.choose(current());Object.assign(result,{source:'local',model:'本地策略',reason:'AI 返回动作未通过规则校验，本步由本地策略接替。',teamwork:'按本地队友配合规则选择。',nextPlan:'下一步继续尝试 AI 对战。',failure:'AI 动作已被规则引擎拦截。'});}if(result.failure)toast(result.failure+' 本步由本地策略接替。');paceAction(action,()=>takeAction(action,false,result));}
      else {const snapshot=G.clone(current());battle.request(key,record,()=>G.choose(snapshot));}
    }catch(e){paused=true;toast(e.message);render();}
  },heroFinished()?60:delay);}
  function takeAction(a,human=true,decision=null){if(!atLive()||(human&&current().turn!==0))return;if(human)window.GuandanMetrics.track('started',record);const before=states.at(-1);let next;try{next=G.apply(before,a);}catch(err){try{window.GuandanMetrics.error('play',err.message,{stack:err.stack});}catch(e){}throw err;}const stored=a.kind==='play'?{seat:before.turn,kind:'play',move:next.lastActions[before.turn].move}:{seat:before.turn,kind:'pass'};stored.origin=human?'human':'bot';if(!human&&decision)stored.decision=G.decisionTrace(decision);battle.cancel();if(human&&hintSeen)stored.assisted=true;hintSeen=false;record.events.push(stored);states.push(next);cursor=record.events.length;selected=[];declarationKey='';showHint=false;try{if(next.over&&next.result&&next.result.team===0)celebrateWin();}catch(e){}
    if(next.over){autoHero=false;archive();window.GuandanMetrics.track('finished',record);try{uploadRecord(record);}catch(e){}try{window.GuandanMetrics.result(record,{win:next.result?.team===0,dbl:!!next.result?.doubleDown,undo:undoCount});}catch(e){}}save();
    const keyEvent=next.over||next.turn===0||next.leadReason?.includes('借风')&&!next.trick||
      (stored.move&&(G.bombTier(stored.move)>0||next.hands[stored.seat].length<=2));
    if(!db.keyVoice||keyEvent)announce(S.actionText(stored,next));
    render();if(window.GuandanEffects.shouldCelebrate(before,next,!review))window.GuandanEffects.celebrate();}
  function doPlay(){if(!myTurn())return;const m=selectedMoves().find(x=>x.key===declarationKey);if(!m){toast('请选择合法牌型后再出牌。');return;}
  // 红心级牌不能单出（手里还有其它牌时）
  if(m.type==='single'&&current().hands[0].length>1){const c=G.INDEX[m.ids[0]];if(c.s==='H'&&c.r===current().level){toast('红心级牌不能单出：它可以当任意牌配成对子/顺子/炸弹');return;}}
  takeAction({seat:current().turn,kind:'play',move:m});}
  function goto(step){view='practice';toolsOpen=true;stop();battle.cancel();arrangeMode=false;arrangeSelected=[];review=true;cursor=Math.max(0,Math.min(record.events.length,step));selected=[];showHint=false;autoHero=false;if(record.events.length&&!db.reviewed.includes(record.id)){db.reviewed.push(record.id);save();}announce(announcement());render();}
  function perspectiveHTML(){
    const p=record.perspective;if(!p)return '';
    const rootNames=['自己','下家','搭档','上家'],parent=db.records.some(r=>r.id===record.branchOf);
    return `<div class="perspective-bar"><span>换座练习 · 接手原局${rootNames[p.offset]}<small>${p.atStep?'第 '+p.atStep+' 步后接手；此前为原局记录':'同一副初始牌，从头重打'}</small></span>${parent?'<button class="text-control" data-action="returnParent">返回来源局</button>':''}</div>`;
  }
  function rotateModal(){
    openModal(`<div class="eyebrow">SAME DEAL / 换位思考</div><h2>换座重打</h2><p>接手另一家的手牌，体验他的取舍。四家牌张、搭档关系和原来的行动顺序不变；你始终显示在下方。</p><fieldset class="seat-picker"><legend>接手当前牌桌的哪个位置？</legend>${[2,1,3,0].map(p=>`<label><input type="radio" name="rotate-seat" value="${p}" ${p===2?'checked':''}><span><b>${p===0?'自己':seats[p]}</b><small>${p%2===0?'原来的我方':'原来的对方'}</small></span></label>`).join('')}</fieldset><p id="rotate-context" aria-live="polite"></p><div class="rotate-actions"><button class="button primary" data-action="confirmRotate" data-from="start">从头重打</button><button class="button" data-action="confirmRotate" data-from="cursor">从第 ${cursor} 步后接手</button></div><p class="subtle">先理牌，再点“开始接手”。接手后的其他三家重新决策，结果可能改变。原局保留在本机历史牌局中；这是已知牌局的练习，不计为新的实战局数。</p><button class="button ghost" data-action="closeModal">返回复盘</button>`);
    updateRotateChoice();
  }
  function updateRotateChoice(){
    const seat=Number($('[name="rotate-seat"]:checked')?.value??2),s=current(),can=!s.over&&s.hands[seat].length>0;
    const rootNames=['自己','下家','搭档','上家'],offset=record.perspective?.offset||0;
    $('#rotate-context').textContent=`接手原局${rootNames[(seat+offset)%4]}，新的搭档是原局${rootNames[(seat+offset+2)%4]}。`+(can?`当前剩 ${s.hands[seat].length} 张牌。`:s.over?'这一副已结束，请从头重打。':'这个位置已经走完，请从头重打。');
    $('[data-from="cursor"]').disabled=!can||cursor===0;
  }
  function startRotated(from){
    const seat=Number($('[name="rotate-seat"]:checked')?.value),step=from==='start'?0:cursor;
    const next=G.rotateRecord(record,seat,step,newId());
    next.title=`换座 · 原局${['自己','下家','搭档','上家'][next.perspective.offset]} · 打 ${G.rankName(next.start.level)}`;
    archive(record,true);closeModal();setRecord(next,false,true);window.scrollTo({top:0});
    toast('原局已保留。先熟悉这手牌，再点“开始接手”。');
  }
  function branchStep(){if(current().turn===0&&!current().over)return cursor;for(let i=cursor-1;i>=0;i--)if(states[i].turn===0&&!states[i].over)return i;return -1;}
  function branch(step){if(step<0)return;const parent=record.id;archive();const r=createRecord(G.clone(record.start),G.clone(record.events.slice(0,step)),record.lessonId);r.notes=Object.fromEntries(Object.entries(record.notes||{}).filter(([k])=>+k<step));r.branchOf=parent;if(record.perspective)r.perspective={...record.perspective,atStep:Math.min(step,record.perspective.atStep)};r.title=record.title+' · 分支';setRecord(r);toast(`已从第 ${step} 步后另开分支，原局保留在档案中。`);}
  function uploadRecord(r){
    try{
      if(!r||!r.start||r.start.kind!=='full'||r.branchOf)return;
      if(location.protocol==='file:'||db.recordUpload===false)return;
      let uploaded=[];try{uploaded=JSON.parse(localStorage.getItem('gdUploaded')||'[]');}catch(e){}
      if(uploaded.includes(r.id))return;
      let device='';try{device=localStorage.getItem('gdFeedbackDevice')||'';if(!device){device=crypto.randomUUID();localStorage.setItem('gdFeedbackDevice',device);}}catch(e){return;}
      const base=document.querySelector('meta[name=guandan-api-base]')?.content||'/api';
      const payload={id:r.id,start:{level:r.start.level,lead:r.start.lead,hands:r.start.hands.map(h=>h.map(c=>({id:c.id})))},events:(r.events||[]).map(e=>e.kind==='pass'?{kind:'pass',seat:e.seat}:{kind:'play',seat:e.seat,move:{ids:e.move.ids}})};
      fetch(base+'/records',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({device,record:payload})}).then(res=>{if(res.ok){uploaded.push(r.id);localStorage.setItem('gdUploaded',JSON.stringify(uploaded.slice(-80)));}}).catch(()=>{});
    }catch(e){}
  }
  function copyRecord(r){
    const text=JSON.stringify(r);
    const done=ok=>{openModal(`<h2>牌谱数据</h2><p>${ok?'已复制到剪贴板，可直接粘贴发送。':'自动复制受限，请长按下面文本框全选复制。'}</p><textarea readonly style="width:100%;height:180px;font:12px/1.4 monospace;background:#0b1626;color:#e9eefb;border:1px solid #35516d;border-radius:10px;padding:8px">${esc(text)}</textarea><div class="actions"><button class="button primary" data-action="closeModal">关闭</button></div>`);};
    const fallback=()=>{try{const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.focus();ta.select();const ok=document.execCommand('copy');ta.remove();done(ok);}catch(e){done(false);}};
    if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(text).then(()=>done(true)).catch(fallback);}else fallback();
  }
  // 分享：复制带来源标记的游戏链接（新设备首触归到 ?from=wx，方便看朋友圈带来的量）。
  function shareGame(){
    const url='https://shuzidiantang.com/games/guandan/?from=wx';
    const text='掼蛋大师 3.0，电脑搭档会记牌、留炸、争双上。来练一局，或开个好友房一起打。 '+url;
    const done=ok=>toast(ok?'链接已复制，粘到朋友圈或群里即可。':'复制受限，请手动复制：'+url);
    const fallback=()=>{try{const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.focus();ta.select();const ok=document.execCommand('copy');ta.remove();done(ok);}catch(e){done(false);}};
    if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(text).then(()=>done(true)).catch(fallback);}else fallback();
  }
  function exportRecord(r){const blob=new Blob([JSON.stringify(r,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`掼蛋牌谱-${r.start.seed}-${r.id}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('牌谱已导出，可在此程序中重新导入。');}
  function openModal(content){stop();ai.stopReading();narrator.cancel();$('#modal-root').innerHTML=`<div class="modal-shade"><div class="modal" role="dialog" aria-modal="true"><button class="modal-x" data-action="closeModal" aria-label="关闭">×</button>${content}</div></div>`;$('#modal-root button, #modal-root input')?.focus();}
  function closeModal(){window.GuandanLook.stopSample();ai.stopReading();narrator.cancel();$('#modal-root').innerHTML='';if(view==='practice'&&!paused)announce(announcement());schedule();}
  document.addEventListener('gd-voice-change',()=>{narrator.cancel();ai.stopReading()});
  document.addEventListener('gd-voice-preview',()=>{narrator.cancel();ai.stopReading()});
  function settingsModal(){
    const v=narrator.snapshot();
    openModal(`<div class="eyebrow"><span class="gd-normal-title">MAIN MENU</span><span class="gd-holiday-title">圣诞快乐</span></div><h2>掼蛋大师 3.0</h2><p class="subtle">电脑搭档会看各家余牌，判断何时自己抢头游，何时留炸帮你接回牌权。</p>
    <div class="menu-cards">
      <button class="menu-card" data-action="new"><b>单人练习</b><span>与三位电脑玩家对局，可随时复盘</span></button>
      <button class="menu-card gold" data-action="multiplayer"><b>好友联机</b><span>${location.protocol==='file:'?'前往线上好友房，沿用线上版本':'创建房间，把邀请链接发到牌友群，点开就能进'}</span></button>
      <button class="menu-card" data-action="share"><b>分享给朋友</b><span>复制游戏链接，发到朋友圈或群里</span></button>
      <button class="menu-card" data-action="reviewStart"><b>复盘</b><span>点选任意一手改打，对比不同出牌次序</span></button>
    </div>
    ${window.GuandanLook.options()}
    <details class="secondary-details release-notes"><summary>3.0 有哪些改进？</summary>
      <p><b>记牌与配合</b>　电脑根据已出牌、过牌和余张推测王、对子和炸弹的分布，比较先走、让搭档接牌和留炸反压的机会。</p>
      <p><b>残局与复盘</b>　搭档拿到头游后，电脑会推演怎样抢二游。打完一局，可以点选任意一步改打。选择「我和搭档」可以练习两人接力，也能逐家手动试打，再和原局比较。</p>
      <p><b>手机操作</b>　滑动选牌时可以退回修正。可选无牌自动过牌，有炸弹能接时仍由你决定。</p>
    </details>
    <div class="usage-card" data-usage-card><p class="subtle">正在读取牌桌数据…</p></div>
    <details class="secondary-details"><summary>记录与设置</summary>
      <label class="setting-row"><span>无牌可接时自动过牌<small>留 1.5 秒取消，有炸弹可接时等你决定</small></span><input id="auto-pass" type="checkbox" ${db.autoPass?'checked':''}></label>
      <label class="setting-row"><span>电脑快速出牌<small>有语音时仍等播报结束</small></span><input id="fast-play" type="checkbox" ${db.fastPlay?'checked':''}></label>
      <label class="setting-row"><span>只播关键牌<small>轮到你、炸弹、报单报双、借风和结算</small></span><input id="key-voice" type="checkbox" ${db.keyVoice?'checked':''}></label>
      <label class="setting-row"><span>语音播报</span><input id="speech-enabled" type="checkbox" aria-label="语音播报" ${v.enabled?'checked':''}></label>
      <label class="setting-row" ${location.protocol==='file:'?'hidden':''}><span>匿名牌谱回传（仅发牌与出牌序列）</span><input id="record-upload" type="checkbox" ${db.recordUpload!==false?'checked':''}></label><button class="button small" data-action="nav" data-view="archive">历史牌局</button>
      <button class="button small" data-action="exitHand">退出本局</button>
      <div class="menu-actions"><button class="button small" data-action="export">导出当前牌谱</button><button class="button small" data-action="copyRecord">复制牌谱到剪贴板</button><button class="button small" data-action="import">导入牌谱</button></div>
      <p class="subtle" data-app-version>掼蛋大师 3.0 · 电脑策略 ${G.STRATEGY_VERSION}</p>
    </details>
    <div class="menu-actions"><button class="button" data-action="feedback" ${location.protocol==='file:'?'hidden':''}>意见反馈</button><button class="button primary" data-action="closeModal">返回牌桌</button></div>`);
    try{window.GuandanMetrics.refresh();}catch(e){}
  }
  const luckyLead=(seed,level)=>{
    const probe=G.deal(seed,level,0);
    const seat=probe.hands.findIndex(h=>h.some(c=>c.id==='0S3'));
    return seat>=0?seat:0;
  };
  function newModal(){openModal(`<div class="eyebrow">SINGLE PLAYER</div><h2>升级赛</h2><p class="subtle">从打 2 开始，按名次升级；打到 A 后可继续下一圈。</p><label class="setting-row"><span>进贡还贡</span><input id="prog-tribute-toggle" type="checkbox" ${db.progress&&db.progress.tribute?'checked':''}></label><div class="menu-actions"><button class="button" data-action="closeModal">取消</button><button class="button primary" data-action="startProgression">开始升级赛</button></div>`);}

    // ==== 升级赛（简单规则：头游 +2，双上 +3，输不升；打到 A 并赢下即通关）====
  const A_LEVEL=14;
  const progActive=()=>!!(db.progress&&db.progress.active&&!db.progress.finished);
  const progLevel=()=>db.progress?db.progress.level:2;
  function progDelta(){const st2=states.at(-1);if(!st2.over||!st2.result)return 0;const f=st2.finish;if(f[0]%2!==0)return 0;return f[1]%2===0?3:2;}
  function progHUD(){if(!progActive())return '';const laps=(db.progress&&db.progress.laps)||0;return `<span class="mode-label">升级赛 · 打 ${G.rankName(progLevel())}${laps?` · 第 ${laps+1} 圈`:''}</span>`;}
  function startProgression(){const tr=$('#prog-tribute-toggle');const useTribute=tr?!!tr.checked:false;const startLevel=2;
    archive();closeModal();db.progress={active:true,level:startLevel,played:0,wins:0,badges:[],finished:false,tribute:useTribute};save();
    const seed=freshSeed();const lead=luckyLead(seed,startLevel);
    setRecord(createRecord(G.deal(seed,startLevel,lead)));toast(`幸运牌 ♠3（通用最小牌）在${seats[lead]}手里，由 TA 先领出；升级赛从打 2 开始${useTribute?'，进贡还贡已开启':'，不进贡'}。`);}
  function nextProgressionRound(){const st2=states.at(-1);const delta=progDelta();const f=st2.finish;const from=progLevel();
    let level=from,laps=(db.progress&&db.progress.laps)||0,passedA=false;
    if(delta>0){
      if(from+delta<=A_LEVEL)level=from+delta;
      else if(from<A_LEVEL)level=A_LEVEL;                       // 先升到 A，不越级
      else{laps++;passedA=true;level=((from+delta-A_LEVEL-1)%13)+2;}  // 已在 A：溢出步数进入下一圈（A 后回到 2）
    }
    if(delta>0){db.progress.wins=(db.progress.wins||0)+1;
      const marks=[[3,'初出茅庐'],[6,'牌桌熟手'],[9,'掼蛋老练'],[A_LEVEL,'登顶 A 级']];
      for(const [lv,name] of marks){if(from<lv&&(from+delta)>=lv&&!(db.progress.badges||[]).includes(name))db.progress.badges=[...(db.progress.badges||[]),name];}}
    db.progress.level=level;db.progress.laps=laps;db.progress.played=(db.progress.played||0)+1;db.progress.finished=false;save();closeModal();archive();
    if(passedA){try{toast(`打完 A！进入第 ${laps+1} 圈，从 ${G.rankName(level)} 继续升级`);}catch(e){}}
    let start;const seed=freshSeed();
    try{const base=G.deal(seed,level,0);const T=window.GuandanTribute;const use=T&&db.progress.tribute!==false&&st2.over;
      let fin4=Array.isArray(f)?f.slice():[];
      if(use&&fin4.length<4){
        const prevSt=states.at(-1);
        const rest=[0,1,2,3].filter(x=>!fin4.includes(x)).sort((a,b)=>prevSt.hands[a].length-prevSt.hands[b].length);
        fin4=fin4.concat(rest);
      }
      const res=use?T.resolve(base.hands.map(h=>h.map(c=>({...c}))),level,fin4):null;
      const lead=res?res.lead:f[0];
      start=res?G.makeStart(res.hands,level,lead,seed,'full'):G.deal(seed,level,lead);
      if(res)start.tribute=[...(res.gives||[]),...(res.records||[])];}catch(e){start=G.deal(seed,level,0);}
    setRecord(createRecord(start));
    let tnote='';
    try{
      const tr=record.start.tribute||[];
      const gives=tr.filter(x=>!x.kind),backs=tr.filter(x=>x.kind==='back');
      if(gives.length)tnote='；进贡 '+gives.map(g=>`${seats[g.giver]}→${seats[g.receiver]} ${G.name(g.card)}`).join('，');
      if(backs.length)tnote+=(tnote?'；':'；')+'还贡 '+backs.map(r=>`${seats[r.from]}→${seats[r.to]} ${G.name(r.card)}`).join('，');
    }catch(e){}
    toast((delta?'升级到打 '+G.rankName(level):'本局未升级，仍在打 '+G.rankName(level))+(tnote||'。'));}
  function nextRoundChooser(){const st2=states.at(-1);const delta=progDelta();const f=st2.finish;const from=progLevel();const to=Math.min(A_LEVEL,from+delta);
    openModal(`<div class="eyebrow">NEXT ROUND</div><h2>下一局怎么开始？</h2><p class="subtle">本局 ${delta?'升 '+delta+' 级':'未升级'}：打 ${G.rankName(from)} → 打 ${G.rankName(to)}</p><div class="actions" style="display:grid;gap:8px"><button class="button primary" data-action="nextRoundGo">继续本轮升级赛（打 ${G.rankName(to)}）</button><button class="button" data-action="nextRoundRestart">重开新一轮（重新选起始关）</button><button class="button ghost" data-action="closeModal">先复盘本局</button></div>`);}
  function summaryModal(){const s=states.at(-1),own=record.events.map((a,i)=>({a,i})).filter(x=>x.a.seat===0);openModal(`<div class="result-hero"><div class="medal">♠</div><h3>${s.result?.team===0?'你和搭档赢下这一副':'这一副，对方组合获胜'}</h3><p>${s.result?.doubleDown?(s.result.team===0?'你和搭档包揽头游、二游，双上结束。':'对方包揽头游、二游，我方双下。'):s.finish.map((p,i)=>`${i+1} 游：${seats[p]}`).join(' · ')}</p></div><div class="summary-box">本副 ${record.events.length} 次行动，你的位置行动 ${own.length} 次，其中自主操作 ${own.filter(x=>x.a.origin==='human'&&x.i>=(record.perspective?.atStep||0)).length} 次。<br>先挑一手搭档配合，再挑一手拆组取舍。用当时的信息解释自己的判断，然后另开分支试一次。</div><p>单副胜负不代表长期水平；复盘中可查看每一步实际由 AI分析、本地策略或确定性规则决定。</p>${progActive()?`<div class="summary-box">升级赛 · 当前打 ${G.rankName(progLevel())} · 本局${progDelta()?'可升 '+progDelta()+' 级':'不升级'}</div>`:''}<div class="actions"><button class="button primary" data-action="nextRoundGo" ${progActive()?'':'hidden'}>继续升级（贡还）</button><button class="button" data-action="freeDeal">自由打牌</button><button class="button" data-action="summaryReview">复盘本局</button><button class="button" data-action="rotateSeat">换座</button><button class="button ghost" data-action="exitHand">退出</button></div>`);}
  function paintSwipe(drag,targetId){
    const end=drag.order.indexOf(targetId);
    if(end<0)return;
    const begin=drag.order.indexOf(drag.id), range=drag.order.slice(Math.min(begin,end),Math.max(begin,end)+1);
    const result=new Set(drag.initial);
    for(const id of range){if(drag.initial.includes(drag.id))result.delete(id);else result.add(id);}
    drag.preview=[...result];
    for(const el of document.querySelectorAll('.flat-hand [data-id]')){
      const on=result.has(el.dataset.id);
      el.classList.toggle('selected',on);
      el.setAttribute('aria-pressed',String(on));
    }
  }
  function cancelDrag(){
    const swipe=dragState?.selecting;
    if(!dragState)return;
    clearDrag();
    if(swipe)render();
  }
  function clearDrag(){document.querySelectorAll('.insert-before,.insert-after,.layout-drag-source').forEach(el=>el.classList.remove('insert-before','insert-after','layout-drag-source'));$('#layout-drag-ghost')?.remove();dragState=null;schedule();}
  function insertionAt(x,y){
    const hand=$('.flat-hand');if(!hand||!dragState)return null;const area=hand.getBoundingClientRect();
    if(x<area.left-14||x>area.right+14||y<area.top-18||y>area.bottom+24)return null;
    const cards=[...hand.querySelectorAll('[data-layout-card]')].filter(el=>!dragState.ids.includes(el.dataset.layoutCard));
    let target=null,distance=Infinity;
    for(const el of cards){const r=el.getBoundingClientRect(),dx=Math.max(r.left-x,0,x-r.right),dy=Math.max(r.top-y,0,y-r.bottom),d=dx*dx+dy*dy+(Math.abs(x-(r.left+r.right)/2)+Math.abs(y-(r.top+r.bottom)/2))*.01;if(d<distance){distance=d;target=el;}}
    if(!target)return null;const r=target.getBoundingClientRect();return {element:target,id:target.dataset.layoutCard,after:y>r.bottom?true:y<r.top?false:x>(r.left+r.right)/2};
  }
  document.addEventListener('pointerdown',e=>{
    const card=e.target.closest('[data-drag-card]');if(!card||!canArrangeHand()||e.button!==0||dragState)return;
    if(!arrangeMode&&!myTurn())return;
    e.preventDefault();stop();
    if(!arrangeMode){
      if(canAutoPass(current()))skippedPass=current();
      dragState={selecting:true,initial:[...selected],order:displayedOrder(),id:card.dataset.id,
        recordId:record.id,step:cursor,pointerId:e.pointerId,x:e.clientX,y:e.clientY,element:card};
      card.setPointerCapture?.(e.pointerId);
      paintSwipe(dragState,card.dataset.id);
      return;
    }
    const unit=card.closest('.hand-card-unit'),fold=unit&&unit.dataset.fold;const id=card.dataset.id,base=fold?fold.split(','):[id];const ids=arrangeMode&&arrangeSelected.includes(id)?displayedOrder().filter(x=>arrangeSelected.includes(x)||base.includes(x)):base;dragState={id,ids,recordId:record.id,pointerId:e.pointerId,x:e.clientX,y:e.clientY,moved:false,element:card};card.setPointerCapture?.(e.pointerId);
  });
  document.addEventListener('pointermove',e=>{
    if(!dragState||e.pointerId!==dragState.pointerId)return;if(!dragState.moved&&Math.hypot(e.clientX-dragState.x,e.clientY-dragState.y)<7)return;
    e.preventDefault();
    if(dragState.selecting){
      const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('.flat-hand [data-id]');
      if(el)paintSwipe(dragState,el.dataset.id);
      return;
    }
    dragState.moved=true;document.querySelectorAll('[data-drag-card]').forEach(card=>card.classList.toggle('layout-drag-source',dragState.ids.includes(card.dataset.id)));
    let ghost=$('#layout-drag-ghost');if(!ghost){ghost=document.createElement('div');ghost.id='layout-drag-ghost';ghost.textContent=dragState.ids.length>1?dragState.ids.length+' 张牌一起移动':G.name(G.INDEX[dragState.id]);document.body.append(ghost);}ghost.style.left=(e.clientX+12)+'px';ghost.style.top=(e.clientY-45)+'px';
    document.querySelectorAll('.insert-before,.insert-after').forEach(el=>el.classList.remove('insert-before','insert-after'));const target=insertionAt(e.clientX,e.clientY);target?.element.classList.add(target.after?'insert-after':'insert-before');
    if(e.clientY<70)window.scrollBy(0,-12);else if(e.clientY>innerHeight-55)window.scrollBy(0,12);
  },{passive:false});
  document.addEventListener('pointerup',e=>{
    if(!dragState||e.pointerId!==dragState.pointerId)return;
    const drag=dragState;
    suppressLayoutClick=Date.now()+400;
    if(drag.selecting){
      if(drag.recordId===record.id&&drag.step===cursor&&myTurn()){
        selected=drag.preview;declarationKey='';
      }
      clearDrag();render();return;
    }
    const target=insertionAt(e.clientX,e.clientY);clearDrag();
    if(drag.recordId!==record.id||!canArrangeHand())return;
    if(!drag.moved){tapCard(drag.id);return;}
    if(target)commitOrder(H.insertCards(displayedOrder(),drag.ids,target.id,target.after,current().hands[0]));
  });
  document.addEventListener('pointercancel',e=>{if(e.pointerId===dragState?.pointerId)cancelDrag();});
  document.addEventListener('lostpointercapture',e=>{if(e.pointerId===dragState?.pointerId)cancelDrag();});
  window.addEventListener('blur',cancelDrag);
  compact.addEventListener('change',()=>{cancelDrag();render();});
  document.addEventListener('click',e=>{if(e.target.classList&&e.target.classList.contains('modal-shade')){closeModal();return;}if(!e.target.closest('[data-action]')&&!e.target.closest('.hand-card-unit')&&!e.target.closest('#modal-root')&&!e.target.closest('.topbar')&&!e.target.closest('.seat-pop')){if(seatPop!==null){seatPop=null;try{renderSeatPop();}catch(err){}render();return;}if(arrangeMode&&arrangeSelected.length){arrangeSelected=[];render();return;}if(selected.length&&!arrangeMode&&!review){selected=[];declarationKey='';render();return;}}const b=e.target.closest('[data-action]');if(!b||b.disabled)return;e.preventDefault();const action=b.dataset.action;if(action==='card'&&e.detail&&Date.now()<suppressLayoutClick)return;try{switch(action){
    case 'nav':closeModal();stop();ai.stopReading();narrator.cancel();view=b.dataset.view;arrangeMode=false;arrangeSelected=[];selected=[];save();render();window.scrollTo({top:0});break;
    case 'card':{const unit=b.closest('.hand-card-unit'),fold=unit&&unit.dataset.fold;if(fold){const ids=fold.split(',');const all=ids.every(x=>selected.includes(x));selected=all?selected.filter(x=>!ids.includes(x)):[...new Set([...selected,...ids])];render();}else tapCard(b.dataset.id);}break;
    case 'unfold':{expandedFolds.add(b.dataset.foldkey||b.dataset.fold);render();break;}
    case 'arrangeStart':if(canArrangeHand()){stop();arrangeMode=true;arrangeSelected=[];selected=[];showHint=false;save();render();}break;
    case 'arrangeDone':finishArranging();break;
    case 'toggleStack':db[compact.matches?'phoneStack':'stackDisplay']=!useStack();save();render();break;
    case 'trial':trial();break;
    case 'cancelPass':skippedPass=current();stop();render();break;
    case 'undoLayout':if(canArrangeHand()&&layoutUndo.length){const previous=layoutUndo.pop();db.handOrders[record.id]=H.normaliseOrder(previous.order,current().hands[0]);handMode=previous.mode;save();render();}break;
    case 'nudgeCard':if(canArrangeHand()&&arrangeSelected.length){const order=displayedOrder(),picked=order.filter(id=>arrangeSelected.includes(id)),after=Number(b.dataset.dir)>0,target=order[order.indexOf(after?picked.at(-1):picked[0])+(after?1:-1)];if(target)commitOrder(H.insertCards(order,picked,target,after,current().hands[0]));}break;
    case 'clearArrange':arrangeSelected=[];render();break;
    case 'clear':selected=[];declarationKey='';render();break;
    case 'play':doPlay();break;
    case 'pass':if(myTurn())takeAction({seat:current().turn,kind:'pass'});break;
    case 'seatHistory':{if(e.target.closest('.seat-pop'))break;const p=+b.dataset.seat;seatPop=seatPop===p?null:p;render();break;}
    case 'seatHistoryOld':{openModal(`<div class="eyebrow">SEAT HISTORY</div><h2>${esc(p===0?'我':seats[p])} 的出牌记录</h2><p class="subtle">共 ${evs.length} 手 · 当前余 ${s2.hands[p].length} 张</p><div class="event-list seat-history">${evs.map(({a,i})=>`<div class="event-row"><span class="event-no">${String(i+1).padStart(2,'0')}</span><b>${a.kind==='pass'?'过牌':esc(G.describe(a.move))}</b>${a.kind==='play'?`<span class="event-cards seat-cards">${G.displayIds(a.move,current().level).map(id=>cardHTML(G.INDEX[id],{mini:true})).join('')}</span>`:''}</div>`).join('')||'<div class="empty">该坐席还没有出过牌。</div>'}</div><button class="button primary" data-action="closeModal">关闭</button>`);break;}
    case 'undoStep':{if(review||!atLive()){toast('当前状态不能撤销。');break;}let i=record.events.length-1;while(i>=0&&record.events[i].seat!==0)i--;if(i<0){toast('还没有你的出牌可以撤销。');break;}record.events.splice(i);states=G.replay(record.start,record.events);cursor=record.events.length;skippedPass=current();selected=[];declarationKey='';showHint=false;arrangeMode=false;battle.cancel();stop();save();undoCount++;toast('已撤销你上一手出牌，可重新选择。');render();break;}
    case 'flushHelper':{closeModal();const s3=current();const hand=s3.hands[0];const before=G.structure(hand,s3.level);const found=G.findStraightFlushes(hand,s3.level,s3.trick?.move);const costOf=x=>{const after=G.structure(hand.filter(c=>!x.move.ids.includes(c.id)),s3.level);const parts=[`用牌 ${x.move.ids.length} 张${x.replacements.length?`（配牌 ${x.replacements.length} 张）`:''}`,`剩余 ${hand.length-x.move.ids.length} 张`];if(before.singles.length!==after.singles.length)parts.push(`单张 ${before.singles.length}→${after.singles.length}`);if(before.bombs>after.bombs)parts.push(`拆炸弹 ${before.bombs-after.bombs}`);if(before.pairs!==after.pairs)parts.push(`对子 ${before.pairs}→${after.pairs}`);return parts.join('；');};openModal(`<div class="eyebrow">STRAIGHT FLUSH</div><h2>同花顺助手</h2><p class="subtle">共 ${found.length} 组。可先「试排」看这一组的代价，再打开助手换另一组对比。</p><div class="flush-list">${found.map((x,i)=>`<article class="flush-card"><strong>${G.displayIds(x.move,current().level).map(id=>esc(G.name(G.INDEX[id]))).join(' ')}</strong><p class="subtle">${esc(G.describe(x.move))}</p><p class="subtle">${x.natural?'天然同花顺':`需配牌替代 ${x.replacements.length} 张`} · ${costOf(x)}</p><div class="flush-actions"><button class="button small primary" data-action="acceptFlush" data-index="${i}">试排这一组</button><button class="button small" data-action="pickFlush" data-index="${i}" ${!myTurn()?'disabled':''}>选中这组直接出</button></div></article>`).join('')||'<div class="empty">当前手牌组不出同花顺。</div>'}</div><button class="button" data-action="closeModal">放弃</button>`);break;}
    case 'acceptFlush':{const found2=G.findStraightFlushes(current().hands[0],current().level,current().trick?.move);const x=found2[+b.dataset.index];closeModal();if(!x)break;const ids=G.displayIds(x.move,current().level);commitOrder([...ids,[...displayedOrder()].filter(id=>!ids.includes(id))]);toast('已按建议把同花顺排在前面。');break;}
    case 'hint':if(myTurn()){view='tools';toolsOpen=true;hintSeen=true;showHint=true;render();$('.coach')?.scrollIntoView({behavior:'smooth',block:'nearest'});}break;
    case 'hideHint':showHint=false;render();break;
    case 'pickFlush':{const x=G.findStraightFlushes(current().hands[0],current().level,current().trick?.move)[+b.dataset.index];if(!x)break;const sortedIds=G.displayIds(x.move,current().level);if(arrangeMode){hintSeen=true;const ids=sortedIds;commitOrder([...ids,...displayedOrder().filter(id=>!ids.includes(id))]);toast('这几张已排在一起，仍可拖动调整。');break;}if(!myTurn()||!x.playable)break;view='practice';hintSeen=true;selected=[...sortedIds];declarationKey=x.move.key;render();toast('已选中同花顺，请核对牌型后确认出牌。');}break;
    case 'pickHint':{const x=G.analyse(G.observe(current(),0))[+b.dataset.index];if(!x||!myTurn())break;view='practice';if(!x.move)takeAction({seat:0,kind:'pass'});else{selected=[...x.move.ids];declarationKey=x.move.key;render();}}break;

    case 'autoplay':dealWaiting=false;arrangeMode=false;arrangeSelected=[];save();closeModal();autoHero=!autoHero;paused=false;selected=[];render();toast(autoHero?'电脑现在代打你的位置，可再次点击停止观摩。':'已停止观摩，下次轮到你时自行出牌。');break;
    case 'settings':settingsModal();break;
    case 'mode':{const nextMode=b.dataset.mode==='minimax'&&location.protocol!=='file:'?'minimax':'local';if(nextMode===botMode)break;botMode=nextMode;stop();battle.cancel();paused=false;save();render();}break;
    case 'hurry':hurry();break;
    case 'home':closeModal();view='practice';review=false;reviewTeam=false;cursor=record.events.length;showAll=false;showHint=false;render();window.scrollTo({top:0});break;
    case 'tools':closeModal();view='tools';toolsOpen=true;render();window.scrollTo({top:0});break;
    case 'speechToggle':if(narrator.snapshot().enabled)narrator.enable(false);else{narrator.enable(true);announce('语音播报已开启。'+announcement());}render();break;
    case 'speechTest':narrator.enable(true);announce('语音试听。你在下方，搭档在对面，下家在右侧，上家在左侧。'+S.turnText(current()));render();break;
    case 'speechRepeat':announce(announcement());render();break;
    case 'new':newModal();break;
    case 'confirmNew':{const level=+$('#new-level').value,lead=+$('#new-lead').value,seed=(($('#new-seed')&&$('#new-seed').value.trim())||freshSeed());archive();closeModal();setRecord(createRecord(G.deal(seed,level,lead)));}break;
    case 'feedback':openModal(`<div class="eyebrow">FEEDBACK</div><h2>意见反馈</h2><p class="subtle">遇到 bug、觉得哪里不好用，或者想要什么功能，都可以写在这里。</p><textarea id="feedback-text" maxlength="300" rows="4" style="width:100%;min-height:96px;background:#0b1626;color:#e9eefb;border:1px solid #35516d;border-radius:10px;padding:8px;font-size:13px" placeholder="例如：出牌记录浮层挡住了手牌；希望增加 XX 功能…"></textarea><p class="subtle" id="feedback-count">0 / 300</p><input id="feedback-contact" maxlength="60" placeholder="可选：微信/邮箱，方便回复你" style="width:100%;margin-top:6px;background:#0b1626;color:#e9eefb;border:1px solid #35516d;border-radius:10px;padding:8px;font-size:13px"><div class="menu-actions" style="margin-top:10px"><button class="button" data-action="closeModal">取消</button><button class="button primary" data-action="sendFeedback">提交反馈</button></div>`);break;
    case 'sendFeedback':{const text=($('#feedback-text')?.value||'').trim();if(text.length<5){toast('请至少写 5 个字，方便我们理解问题。');break;}const contact=($('#feedback-contact')?.value||'').trim();const btn=$('#modal-root [data-action="sendFeedback"]');if(btn)btn.disabled=true;
      let id;try{id=localStorage.getItem('gdFeedbackDevice');if(!id){id=crypto.randomUUID();localStorage.setItem('gdFeedbackDevice',id);}}catch(e){id='00000000-0000-4000-8000-000000000000';}
      const base=document.querySelector('meta[name=guandan-api-base]')?.content||'/api';
      fetch(base+'/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({device:id,text,contact})}).then(async r=>{const x=await r.json().catch(()=>({}));if(r.ok){closeModal();toast('反馈已收到，谢谢！');}else{if(btn)btn.disabled=false;toast(x.error||'提交失败，请稍后再试。');}}).catch(()=>{if(btn)btn.disabled=false;toast('网络异常，请稍后再试。');});break;}
    case 'closeModal':closeModal();break;
    case 'export':exportRecord(record);break;
    case 'copyRecord':copyRecord(record);break;
    case 'exportRecord':{const r=db.records.find(x=>x.id===b.dataset.id);if(r)exportRecord(r);}break;
    case 'import':$('#import-file').click();break;
    case 'goto':goto(+b.dataset.step);break;
    case 'prev':goto(cursor-1);break;
    case 'next':goto(cursor+1);break;
    case 'reviewStart':closeModal();view='practice';goto(0);break;
    case 'live':toolsOpen=false;review=false;reviewTeam=false;cursor=record.events.length;showAll=false;selected=[];announce(announcement());render();break;
    case 'reveal':showAll=!showAll;render();break;
    case 'exitHand':exitHand();break;
    case 'exitConfirm':exitConfirm();break;
    case 'retryMove':retryMove(+b.dataset.step);break;
    case 'branch':branch(branchStep());break;
    case 'rotateSeat':rotateModal();break;
    case 'confirmRotate':startRotated(b.dataset.from);break;
    case 'returnParent':{const parent=db.records.find(r=>r.id===record.branchOf);if(parent){const step=record.perspective?.atStep||0;archive();setRecord(G.importRecord(G.clone(parent)),true);goto(Math.min(step,parent.events.length));}}break;
    case 'undo':{closeModal();let i=record.events.length-1;while(i>=0&&record.events[i].seat!==0)i--;if(i>=0)branch(i);}break;
    case 'openRecord':{const r=db.records.find(x=>x.id===b.dataset.id);if(r){archive();setRecord(G.importRecord(G.clone(r)),true);if(!db.reviewed.includes(r.id)){db.reviewed.push(r.id);save();}render();window.scrollTo({top:0});}}break;
    case 'summary':summaryModal();break;
    case 'startProgression':startProgression();break;
    case 'multiplayer':window.open('https://room.shuzidiantang.com/','_blank','noopener');break;
    case 'share':shareGame();break;
    case 'freeDeal':closeModal();archive();setRecord(createRecord(G.deal(freshSeed(),2,0)));toast('开始自由练习（打 2）');break;
    case 'nextRound':nextRoundChooser();break;
    case 'nextRoundGo':nextProgressionRound();break;
    case 'nextRoundRestart':startProgression();break;
    case 'summaryReview':closeModal();goto(0);break;
  }}catch(err){toast(err.message||'操作未完成，请检查选择。');}});
  document.addEventListener('change',e=>{
    if(e.target.id==='review-team'){if(review)reviewTeam=e.target.checked;return}
    if(e.target.name==='rotate-seat')updateRotateChoice();if(e.target.id==='hand-sort'&&H.modes.includes(e.target.value)){handMode=e.target.value;save();render();}if(e.target.id==='bot-mode'){botMode='local';battle.cancel();save();render();}if(['auto-pass','fast-play','key-voice','speech-enabled'].includes(e.target.id)){
      const key={'auto-pass':'autoPass','fast-play':'fastPlay','key-voice':'keyVoice','speech-enabled':'speechEnabled'}[e.target.id];
      db[key]=e.target.checked;
      if(key==='speechEnabled')narrator.enable(db.speechEnabled);
      if(key==='fastPlay'){delay=db.fastPlay?90:180;playDelay=db.fastPlay?400:1000;}
      if(key==='autoPass')skippedPass=null;
      save();render();
    }if(e.target.id==='record-upload'){db.recordUpload=!!e.target.checked;save();}if(e.target.id==='feedback-text'){const c=$('#feedback-count');if(c)c.textContent=(e.target.value||'').length+' / 300';}if(e.target.id==='speech-rate'){narrator.setRate(+e.target.value);db.speechRate=narrator.snapshot().rate;save();render();settingsModal();}if(e.target.id==='declaration'){declarationKey=e.target.value;render();}if(e.target.id==='speed'){delay=+e.target.value;render();}if(e.target.id==='timeline-range')goto(+e.target.value);});
  document.addEventListener('toggle',e=>{if(e.target.matches?.('.practice-tools')&&e.target.isConnected)toolsOpen=e.target.open;if(e.target.matches?.('[data-tool=flush]')&&e.target.open&&myTurn())hintSeen=true;},true);
  document.addEventListener('input',e=>{if(e.target.id==='decision-note'){record.notes=record.notes||{};record.notes[e.target.dataset.step]=e.target.value.slice(0,1000);const saved=db.records.find(r=>r.id===record.id);if(saved)saved.notes=G.clone(record.notes);save();}});
  $('#import-file').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>2*1024*1024)throw Error('牌谱文件上限为 2 MB');const r=G.importRecord(JSON.parse(await file.text()));archive();closeModal();setRecord(r,true);archive();toast('牌谱校验通过，已进入逐步回放。');}catch(err){toast(`导入失败：${err.message}`);}finally{e.target.value='';}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('#modal-root').children.length)closeModal();else{selected=[];arrangeSelected=[];render();}}if($('#modal-root').children.length)return;if(['INPUT','SELECT','TEXTAREA','BUTTON'].includes(document.activeElement?.tagName))return;if(view==='practice'&&review&&e.key==='ArrowLeft'){e.preventDefault();goto(cursor-1);}if(view==='practice'&&review&&e.key==='ArrowRight'){e.preventDefault();goto(cursor+1);}if(view==='practice'&&myTurn()&&e.key==='Enter'){e.preventDefault();doPlay();}});
  setInterval(()=>{syncTurnClock();updateBattleStatus();},250);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();ai.stopReading();narrator.cancel();}else schedule();});
  function unlockSpeech(){if(speechUnlocked)return;speechUnlocked=true;narrator.unlock?.();ai.unlockSpeech();if(narrator.snapshot().enabled){
    const welcome=location.protocol!=='file:'&&!db.keyVoice&&localStorage.getItem('gdWelcomed3')!=='1';
    if(welcome){narrator.say('欢迎来到掼蛋大师。',{kind:'welcome'});localStorage.setItem('gdWelcomed3','1')}
    else announce(S.turnText(current()));
  }document.removeEventListener('pointerdown',unlockSpeech,true);document.removeEventListener('click',unlockSpeech,true);document.removeEventListener('keydown',unlockSpeech,true);}
  document.addEventListener('pointerdown',unlockSpeech,true);
  document.addEventListener('click',unlockSpeech,true);
  document.addEventListener('keydown',unlockSpeech,true);
  // A transient browser error must not turn the user's saved sound preference off.
  function recoverSpeech(){if(speechUnlocked&&db.speechEnabled!==false&&!narrator.snapshot().enabled&&narrator.snapshot().supported&&!$('#modal-root').children.length){narrator.enable(true);narrator.unlock?.();announce(announcement());}}
  document.addEventListener('pointerdown',recoverSpeech,true);
  document.addEventListener('keydown',recoverSpeech,true);
  window.addEventListener('pagehide',()=>{stop();ai.stopReading();narrator.cancel();});
  window.addEventListener('resize',()=>{try{fitHand();}catch(e){}});
  const memory=window.GuandanExperience.createStore(localStorage);
  const turnClock=window.GuandanBattle.createTurnClock();
  const battle=window.GuandanBattle.create({experiences:()=>memory.packet(),onChange:status=>{updateBattleStatus();if(status==='ready')schedule();}});
  const ai=window.GuandanAI.create({memory,getRecord:()=>record,getCursor:()=>cursor,getStates:()=>states,isReview:()=>review,openModal,closeModal,toast,goto,esc,speechPreferences:()=>({enabled:db.speechEnabled!==false,rate:db.speechRate||1}),beforeReading:()=>{stop();narrator.cancel();}});
  save();render();
})();
