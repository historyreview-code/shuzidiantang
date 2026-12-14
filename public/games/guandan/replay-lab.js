/* 复盘只在本机推演。每次从所选动作之前的快照开始，禁止沿用原局后续的行动。 */
(function (root) {
  'use strict';
  const G=root.Guandan;
  const esc=x=>String(x).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
  const css=`
  *{box-sizing:border-box}
  dialog{color:#ecf4ff;background:#0b172b;border:1px solid #34516a;border-radius:20px;padding:0;width:min(660px,96vw);max-width:none;max-height:96vh;max-height:96dvh;overflow:auto;font:14px/1.5 system-ui,"PingFang SC",sans-serif;overscroll-behavior:contain;box-shadow:0 12px 60px #0007}
  dialog::backdrop{background:#020917d9;backdrop-filter:blur(4px)}
  button,select{font:inherit;border-radius:9px;padding:8px 10px;color:#dce8f9;border:1px solid #36526d;background:#172c45;min-width:0;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;min-height:38px}
  button:disabled{opacity:.42;cursor:default}button:focus-visible,select:focus-visible{outline:2px solid #ffe7af;outline-offset:1px}
  .main{padding:0 17px 14px}header,.flex,.ops,.status,.handTitle,.undo{display:flex;align-items:center;justify-content:space-between;gap:8px}
  header{padding:13px 0;position:sticky;top:0;background:#0b172b;z-index:3}
  header b{font-size:19px;color:#d0faee}header small{color:#d6bd84;font-size:12px;margin-left:9px}
  .jump{width:100%;display:flex;gap:6px;margin-bottom:10px}.jump select{flex:1;width:0;font-weight:500;color:#ffde99}.jump button{white-space:nowrap}
  .original{background:#14243a;padding:9px 12px;font-size:13px;line-height:1.65;border-radius:11px;margin:6px 0 10px;color:#b9cbde}
  .original b{color:#f5daad}.original span{color:#d6e5f5}
  .board{border:1px solid #336663;border-radius:14px;padding:12px;background:radial-gradient(ellipse at center,#174e50,#10333d);text-align:center;color:#d1efe9}
  .counts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-bottom:12px}
  .counts span{background:#092538ab;padding:5px 0;border-radius:8px;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#ffddc3;border:1px solid transparent}
  .counts .ally{color:#a4eedb}.counts .turn{border-color:#f3d491;background:#173a3d}
  .board strong{display:block;font-size:16px;line-height:1.6}.board .faces{font-size:15px;letter-spacing:1px;color:#ffedc4;overflow-wrap:anywhere}
  .handTitle{margin:8px 0}
  .control{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:10px 0 2px;background:#071220;border-radius:12px;padding:3px}
  .control button{color:#bbccdd;font-size:13px;line-height:1.35;border:1px solid transparent;background:transparent;padding:6px 2px}
  .control button[aria-pressed=true]{background:#185448;color:#dcfff4;border-color:#65dabc;font-weight:650}
  @media(max-width:350px),(orientation:landscape) and (max-height:510px){.control{margin:5px 0}.control button{min-height:33px;font-size:12px}}
  .hand{touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:9px 5px;margin-bottom:10px}
  .card{height:clamp(46px,7.5dvh,67px);padding:0;min-width:0;border-radius:6px;border:1px solid #dee7f0;background:#f8fbff;box-shadow:0 2px #86a4bc;color:#192d42;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;font:700 clamp(17px,5.5vw,24px)/1 Georgia,serif;touch-action:none}
  .red{color:#c51839}.wild{background:#ffecb6}.wild:after{content:'配';position:absolute;top:0;right:0;font:9px/1.2 system-ui;background:#eadbff;color:#593989}
  .card i{font:normal .87em/1 Georgia,serif;margin-top:2px}.joker b{font:700 14px/1.12 system-ui;writing-mode:vertical-rl;letter-spacing:1px}
  .card[aria-pressed=true]{background:#abefdb;transform:translateY(-5px);border-color:#94efda;box-shadow:0 2px #308c81,inset 0 0 0 2px #44ad9c}
  .status{color:#bde8e2;font-size:13px;min-height:36px;justify-content:center;text-align:center;margin:5px 0}
  .status select{max-width:63%;min-height:34px;padding:4px}
  .ops,.undo{gap:6px}.ops button{flex:1;min-height:44px;font-size:15px}
  .ops .primary{flex:1.5}.primary{color:#0b302e;background:#98ecd4;border-color:#9bf2d6;font-weight:700}
  .undo{margin:9px 0}.undo button{padding:6px 3px;flex:1;font-size:13px;min-height:36px}
  .gold{color:#ffdd94;border-color:#816b43;background:#312d26}
  .trail{margin:11px 0 2px;max-height:170px;overflow:auto}
  .trail div{padding:6px 0;border-top:1px solid #243b51;color:#c1d8ea;font-size:13px}
  .trail div.mine{color:#a2f3d6}.trail .old{color:#93a8bf;font-size:12px}
  .fine{font-size:12px;color:#9cb3ca;margin-top:8px}.result{font-size:16px;font-weight:700;margin:12px 0;color:#ffe2a3}
  @media(max-width:570px){.main{padding:0 10px 10px}header{padding:9px 0}header b{font-size:17px}dialog{font-size:13px;width:100%;max-height:100dvh;border-radius:14px}button,select{padding:7px 8px}.hand{gap:9px 3px}.counts{gap:3px}.counts span{font-size:12px}.board{padding:9px 6px}.original{font-size:12px}.ops button{font-size:14px}.undo button{font-size:12px}}
  @media(max-width:350px){header small{display:none}.jump button{padding:5px}.hand{gap:7px 2px}.card{height:43px}.ops button{padding:5px}.board strong{font-size:14px}.counts span{font-size:11px}.counts{margin-bottom:4px}.handTitle{margin-top:6px}.original{margin:4px 0;padding:5px 8px}.status{margin:2px 0}}
  @media(orientation:landscape) and (max-height:510px){dialog{width:min(100vw,990px);max-height:100dvh}.main{padding:0 10px 10px;display:grid;grid-template-columns:34% minmax(0,1fr);column-gap:12px}header{grid-column:1/-1;padding:5px 0}.board{padding:6px 4px}.counts{gap:2px;margin-bottom:5px}.counts span{font-size:10px}.handTitle{margin:3px 0 10px}.jump{flex-wrap:wrap}.jump select{flex-basis:100%}.jump button{flex:1;font-size:12px}.card{height:40px;font-size:17px}.hand{gap:7px 3px;margin-bottom:4px}.ops button,.undo button{min-height:34px;font-size:12px;padding:4px}.status{min-height:25px;margin:2px 0}.trail,.fine{grid-column:1/-1}.undo{margin:5px 0}}
  `;

  const short = a => a.kind==='pass'?'过牌':G.describe(a.move);
  const faces = (m,level) => m?G.displayIds(m,level).map(id=>G.name(G.INDEX[id])).join(' '):'';
  function label(a,level){
    return esc(short(a)+(a.move?'　'+faces(a.move,level):''));
  }
  function open({states,events,step=0,hero=0,team=false,onClose}){
    if(!events.length||!states[step]||states[step].over||!events[step])return false;
    const host=document.createElement('div');host.id='gd-retry';
    const shadow=host.attachShadow({mode:'open'});
    shadow.innerHTML=`<style>${css}</style><dialog aria-label="复盘试打"><div class="main"></div></dialog>`;
    document.body.append(host);
    const $=s=>shadow.querySelector(s), panel=$('dialog'), content=$('.main');
    const name=p=>['你','下家','搭档','上家'][(p-hero+4)%4];
    const previousOverflow=document.documentElement.style.overflow;
    document.documentElement.style.overflow='hidden';
    let snaps=[],line=[],at=0,choice='',selected=new Set(),control=team?'team':'seat',drag=null,done=false;
    const state=()=>snaps[at];
    const desc=s=>!s.over?'尚未结束':(s.result.team===hero%2?'我方胜':'对方胜')+(s.result.doubleDown?' · 双上':'')+' · 头游是'+name(s.finish[0]);
    function start(i){
      step=i;snaps=[states[i]];line=[];at=0;
      clear();render();
    }
    function clear(){drag=null;selected.clear();choice=''}
    function play(a,byHand){
      const s=state(),next=G.apply(s,a);
      snaps.length=at+1;line.length=at;
      snaps.push(next);
      line.push({seat:s.turn,kind:a.kind,...(a.kind==='play'?{move:next.lastActions[s.turn].move}:{}),byHand});
      at++;clear();
    }
    // 每条线路都从指定的原局动作开始。之后，按真实座位奇偶确定搭档，跳过已出完的座位。
    const controlled=p=>control==='all'||(control==='team'?p%2===hero%2:p===events[step].seat);
    function advance(full=false){
      while(!state().over && (full||!controlled(state().turn))){
        const s=state();
        play(G.choose(s),false);
      }
      render();
    }
    function moveAt(offset){
      if(offset<0&&at===0||offset>0&&at===line.length)return;
      // 切换控制范围后也能回到新接管的座位，不依赖当时是谁出的牌。
      do {at+=offset} while(at>0&&at<line.length&&!controlled(state().turn));
      clear();render();
    }
    function card(c,s){
      return `<button class="card ${['H','D'].includes(c.s)||c.r===17?'red':''} ${G.wild(c,s.level)?'wild':''} ${c.r>=16?'joker':''}" data-id="${c.id}" aria-label="${G.name(c)}" aria-pressed="false"><b>${G.rankName(c.r)}</b>${c.r<16?'<i>'+G.SYMBOLS[c.s]+'</i>':''}</button>`;
    }
    function legal(){
      const s=state();
      if(!selected.size||s.over)return [];
      return G.classify([...selected].map(id=>G.INDEX[id]),s.level)
        .filter(m=>G.legalMove(m,s.hands[s.turn].length,s.level,s.trick?.move))
        .sort((a,b)=>G.bombTier(b)-G.bombTier(a)||b.power-a.power);
    }
    function paint(){
      const s=state();if(s.over)return;
      shadow.querySelectorAll('.card').forEach(b=>b.setAttribute('aria-pressed',String(selected.has(b.dataset.id))));
      const moves=legal(),m=moves.find(m=>m.key===choice)||moves[0];
      choice=m?.key||'';
      const assign=m?.assign?.map(x=>G.rankName(x.r)).join('、');
      const d=$('#decl');d.hidden=moves.length<2;
      if(!d.hidden){
        d.innerHTML=moves.map(x=>`<option value="${x.key}">${G.describe(x)}</option>`).join('');
        d.value=choice;
      }
      const msg=!selected.size?(s.trick?'可跟牌、出炸或过牌':'轮到'+name(s.turn)+'领出，点选或滑选手牌'):
        !m?(selected.size===1&&G.wild(G.INDEX[[...selected][0]],s.level)&&s.hands[s.turn].length>1?'红心级牌只有最后一张能单出':'这手牌不能出，请重新选牌'):
        (d.hidden?G.describe(m)+' · ':'')+(assign?'配作 '+assign:selected.size+' 张');
      $('#note').textContent=msg;
      $('#play').disabled=!m;$('#clear').disabled=!selected.size;
      $('#finish').disabled=selected.size>0&&!m;
      $('#finish').title=selected.size?'先打出所选的牌，再由电脑推演余下步骤':'从当前局面让电脑推演至结算';
    }
    function render(){
      const s=state(),first=events[step],lv=s.level,who=s.turn;
      const prev=events.slice(0,step+1).findLastIndex(a=>a.seat===hero);
      const mine=prev<0?events.findIndex(a=>a.seat===hero):prev;
      const options=events.map((a,i)=>`<option value="${i}" ${i===step?'selected':''}>第 ${i+1} 手 · ${name(a.seat)} · ${esc(short(a))}</option>`).join('');
      content.innerHTML=`<header><div><b>复盘试打</b><small>打 ${G.rankName(lv)} · 仅本机</small></div><button id="back">返回原局</button></header>
        <div><div class="jump"><select id="jump" aria-label="选择要改打的原局步骤">${options}</select><button id="mine" ${mine<0||mine===step?'disabled':''}>我的出牌</button></div>
        <div class="original"><b>原局第 ${step+1} 手 · ${name(first.seat)}</b><br><span>${label(first,lv)}</span>${at?'<br><b>试打</b>　'+label(line[0],lv):''}</div>
        <div class="board"><div class="counts">${[0,1,2,3].map(k=>{
          const p=(hero+k)%4;
          return `<span class="${k%2?'':'ally'} ${who===p&&!s.over?'turn':''}">${name(p)} ${s.hands[p].length||'已出完'}</span>`;
        }).join('')}</div>
        ${s.over?`<strong>试打 · ${desc(s)}</strong><div>原局 · ${desc(states.at(-1))}</div>`:s.trick?`<strong>${name(s.trick.seat)}出了${G.describe(s.trick.move)}</strong><div class="faces">${faces(s.trick.move,lv)}</div>`:`<strong>${name(who)}领出</strong>`}</div></div>
        <div>${!s.over?`<div class="control" role="group" aria-label="试打控制座位">
          <button data-control="seat" aria-pressed="${control==='seat'}">${first.seat===hero?'只控自己':'只控'+name(first.seat)}</button>
          <button data-control="team" id="team" aria-pressed="${control==='team'}">我和搭档</button>
          <button data-control="all" id="manual" aria-pressed="${control==='all'}">逐家手动</button>
        </div>
        <div class="handTitle" aria-live="polite"><b>${name(who)}的手牌 · ${s.hands[who].length} 张</b></div>
        <div class="hand">${G.sort(s.hands[who],lv).map(c=>card(c,s)).join('')}</div>
        <div class="status"><select id="decl" aria-label="选择配牌方式" hidden></select><span id="note" aria-live="polite"></span></div>
        <div class="ops"><button id="clear">清空</button><button id="hint">试出</button><button id="pass" ${s.trick?'':'disabled'}>过牌</button><button id="play" class="primary" disabled>出牌</button></div>`:
        `<div class="result">试打结束</div><div>试打名次　${s.finish.map(name).join(' → ')}</div><div>原局名次　${states.at(-1).finish.map(name).join(' → ')||'未完局'}</div>`}
        <div class="undo"><button id="undo" ${at?'':'disabled'}>上一步</button><button id="redo" ${at<line.length?'':'disabled'}>下一步</button><button id="reset">重试本手</button>${!s.over?'<button class="gold" id="finish">推演到底</button>':''}</div></div>
        <div class="fine">${control==='all'?'按牌桌顺序为每家选牌。':control==='team'?(!at&&first.seat%2!==hero%2?'先改打所选对手这手牌，之后由你控制自己和搭档。':'你控制自己和搭档，电脑负责两位对手。'):'你负责'+(first.seat===hero?'自己的牌':name(first.seat)+'的牌')+'，其余座位由电脑重新应对。'}试打不改原局与战绩。</div>
        ${at?`<div class="trail">${line.slice(0,at).map((a,i)=>`<div class="${a.byHand?'mine':''}">${step+i+1}　${name(a.seat)}　${label(a,lv)}</div>`).join('')}</div>`:''}`;
      if($('.trail'))$('.trail').scrollTop=$('.trail').scrollHeight;
      $('#jump').onchange=e=>start(Number(e.target.value));
      $('#mine').onclick=()=>start(mine);
      $('#back').onclick=()=>panel.close();
      $('#reset').onclick=()=>start(step);
      $('#undo').onclick=()=>moveAt(-1);
      $('#redo').onclick=()=>moveAt(1);
      if(s.over)return;
      shadow.querySelectorAll('[data-control]').forEach(b=>b.onclick=()=>{
        if(control===b.dataset.control)return;
        control=b.dataset.control;
        // 跳转选中的第一手始终由用户改打。切走当前座位时，绝不提交未确认的选牌。
        if(at>0&&!controlled(who)){clear();advance()}
        else render();
        $('[data-control="'+control+'"]')?.focus({preventScroll:true});
      });
      $('#decl').onchange=e=>{choice=e.target.value;paint()};
      $('#clear').onclick=()=>{clear();paint()};
      $('#hint').onclick=()=>{
        const opts=G.responses(s.hands[who],lv,s.trick?.move);
        if(!opts.length){$('#note').textContent='无牌能接，可以过牌';return}
        const first=G.choose(s).move;
        const list=first?[first,...opts.filter(x=>x.key!==first.key)]:opts;
        const m=list[(list.findIndex(x=>x.key===choice)+1)%list.length];
        selected=new Set(m.ids);choice=m.key;paint();
      };
      $('#play').onclick=()=>{
        const m=legal().find(m=>m.key===choice);
        if(m){play({kind:'play',seat:who,move:m},true);advance()}
      };
      $('#pass').onclick=()=>{play({kind:'pass',seat:who},true);advance()};
      $('#finish').onclick=()=>{
        if(selected.size){
          const move=legal().find(m=>m.key===choice);
          if(!move)return;
          play({kind:'play',seat:who,move},true);
        }
        advance(true);
      };
      const hand=$('.hand'),order=[...hand.querySelectorAll('button')].map(b=>b.dataset.id);
      function slide(to){
        if(!drag||drag.to===to||to<0)return;
        drag.to=to;selected=new Set(drag.initial);
        for(const id of order.slice(Math.min(to,drag.from),Math.max(to,drag.from)+1)){
          if(drag.erase)selected.delete(id);else selected.add(id);
        }
        paint();
      }
      hand.onpointerdown=e=>{
        const b=e.target.closest('.card');if(drag||!b||!e.isPrimary||e.button!==0)return;
        e.preventDefault();hand.setPointerCapture(e.pointerId);
        drag={id:e.pointerId,initial:new Set(selected),erase:selected.has(b.dataset.id),from:order.indexOf(b.dataset.id)};
        slide(drag.from);
      };
      hand.onpointermove=e=>{
        if(drag?.id!==e.pointerId)return;
        const b=shadow.elementFromPoint(e.clientX,e.clientY)?.closest('.card');
        if(b)slide(order.indexOf(b.dataset.id));
      };
      hand.onpointerup=e=>{if(drag?.id===e.pointerId){hand.onpointermove(e);drag=null}};
      hand.onlostpointercapture=hand.onpointercancel=e=>{if(drag?.id===e.pointerId){selected=drag.initial;drag=null;paint()}};
      hand.onclick=e=>{
        const id=e.target.closest('.card')?.dataset.id;
        if(!id||e.detail)return;
        if(selected.has(id))selected.delete(id);else selected.add(id);paint();
      };
      paint();
    }
    panel.addEventListener('close',()=>{
      if(done)return;
      done=true;document.documentElement.style.overflow=previousOverflow;host.remove();onClose?.(control);
    });
    for(const type of ['click','change','pointerdown','pointermove','pointerup','keydown'])panel.addEventListener(type,e=>e.stopPropagation());
    try{start(step);panel.showModal();return true}
    catch(e){document.documentElement.style.overflow=previousOverflow;host.remove();throw e}
  }
  root.GuandanRetry={open};
})(window);
