/* ========== 状态 ========== */
const LS_KEY = 'cockpit.v2';
let DB = loadState();
function loadState(){
  try{
    const raw = localStorage.getItem(LS_KEY);
    if(raw){
      const saved = JSON.parse(raw);
      let pool = Array.isArray(saved.pool)? saved.pool : JSON.parse(JSON.stringify(BASELINE.pool));
      // 基准池新增标的自动并入（本机旧数据不丢：持仓/日志/打勾保留）
      const have = new Set(pool.map(s=>s.code));
      const fresh = BASELINE.pool.filter(s=>!have.has(s.code));
      if(fresh.length){
        const order = BASELINE.pool.map(s=>s.code);
        pool = pool.concat(fresh).sort((a,b)=>order.indexOf(a.code)-order.indexOf(b.code));
      }
      return { ...BASELINE, ...saved, rules:{...BASELINE.rules,...(saved.rules||{})},
        timing:{...BASELINE.timing,...(saved.timing||{})},
        state:{...BASELINE.state,...(saved.state||{})},
        pool, checklist: BASELINE.checklist };
    }
  }catch(e){ console.warn('state reset', e); }
  return JSON.parse(JSON.stringify(BASELINE));
}
let S = DB.state, RULES = DB.rules, TIMING = DB.timing;
function save(){ DB.state=S; DB.rules=RULES; DB.timing=TIMING; localStorage.setItem(LS_KEY, JSON.stringify(DB)); }

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const fmt = (n,d=1) => n==null||isNaN(n)? '—' : Number(n).toFixed(d);
const pct = (n,d=1) => n==null||isNaN(n)? '—' : (n*100).toFixed(d)+'%';
const poolOf = code => DB.pool.find(p=>p.code===code);
// 公开版脱敏开关：true 时隐藏持仓/挂单/复盘/管理，以及所有金额（总资产、市值、现金、挂单额度）。
const PUBLIC_REDACTED = true;
document.body.classList.toggle('pub', PUBLIC_REDACTED);
const BUCKET_TAG = {'左侧-猪':'b-猪','左侧-光伏':'b-光伏','压舱石':'b-压','右侧-景气':'b-右','稳定复利':'b-稳','稳定复利-类债券':'b-类','观察仓':'b-观'};

function totals(){
  let mv=0, cost=0;
  const bk = {};
  for(const [code,lot] of Object.entries(S.lots)){
    if(!lot || lot.mv<=0) continue;
    mv += lot.mv; cost += lot.cost;
    const p = poolOf(code); if(!p) continue;
    bk[p.bucket] = (bk[p.bucket]||0) + lot.mv;
  }
  const total = S.cash + mv;
  return { total, mv, cost, bk, cashPct:S.cash/total, equityPct:mv/total };
}
function navDD(t){ return t.total/S.navHigh - 1; }

/* ========== 极光背景 ========== */
(function aurora(){
  const cv = document.getElementById('aurora');
  const fb = document.createElement('div'); fb.className='fallback'; cv.appendChild(fb);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let gl;
  try{ gl = cv.getContext('webgl',{antialias:false,alpha:true}); }catch(e){}
  if(!gl) return;
  const vs='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs=`precision mediump float;uniform vec2 R;uniform float T;uniform vec2 M;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
  void main(){
    vec2 uv=gl_FragCoord.xy/R; vec2 q=uv*vec2(R.x/R.y,1.)*1.6;
    float t=T*.03;
    vec2 m=(M-.5)*.4;
    float w1=fbm(q+t+m);
    float w2=fbm(q*1.4-t*1.3+w1*1.8);
    float f=fbm(q+w2*1.2);
    vec3 c1=vec3(.50,.96,1.);   /* cyan 80f6ff */
    vec3 c2=vec3(.23,.28,.55);  /* deep blue 3b488c */
    vec3 c3=vec3(.53,.31,.96);  /* purple 884ef4 */
    vec3 c4=vec3(.84,.24,.24);  /* red d73c3c */
    vec3 col=mix(c2,c3,smoothstep(.15,.75,w1));
    col=mix(col,c1,smoothstep(.55,.95,w2)*.55);
    col=mix(col,c4,smoothstep(.72,1.,f)*.35);
    float vig=smoothstep(1.25,.35,distance(uv,vec2(.5)));
    gl_FragColor=vec4(col*.16*vig,1.);
  }`;
  function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o;}
  const pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs)); gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));
  gl.linkProgram(pr); gl.useProgram(pr);
  const buf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(pr,'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const uR=gl.getUniformLocation(pr,'R'),uT=gl.getUniformLocation(pr,'T'),uM=gl.getUniformLocation(pr,'M');
  let mx=.5,my=.5;
  addEventListener('pointermove',e=>{mx=e.clientX/innerWidth;my=1-e.clientY/innerHeight;},{passive:true});
  function size(){const d=Math.min(devicePixelRatio,1.5);cv.width=innerWidth*d;cv.height=innerHeight*d;cv.style.width=innerWidth+'px';cv.style.height=innerHeight+'px';gl.viewport(0,0,cv.width,cv.height);}
  size(); addEventListener('resize',size);
  let t0=performance.now();
  function frame(now){
    gl.uniform2f(uR,cv.width,cv.height); gl.uniform1f(uT,(now-t0)/1000); gl.uniform2f(uM,mx,my);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if(!reduced) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

/* ========== LED 状态 ========== */
function ledOf(s){
  if(S.trigHit[s.code]) return 'c';
  const lot = S.lots[s.code];
  if(lot && lot.mv>0){
    const pnl = lot.cost>0 ? lot.mv/lot.cost-1 : 0;
    const lim = (s.bucket==='右侧-景气') ? -RULES.rightSingleLoss/100 : -RULES.leftSingleLoss/100;
    return pnl<=lim ? 'r' : 'g';
  }
  if(s.zone && s.zone[1]!=null && s.ref!=null){
    if(s.ref<=s.zone[1]) return 'c';
    if(s.ref<=s.zone[1]*1.10) return 'a';
  }
  return '';
}
const LED_TIP = {c:'触发区/已命中',a:'接近触发(10%)',g:'持仓正常',r:'离场/复核信号','':'观望'};

/* ========== 渲染：总览 ========== */
function renderOverview(){
  if(PUBLIC_REDACTED){
    const triggered = Object.keys(S.trigHit).length;
    $('#overview').innerHTML = `
      <div class="ovc"><small>触发命中</small><div class="v ${triggered>0?'warn':''}">${triggered}<small> 只</small></div>
        <div class="d">按周度清单逐只核对</div></div>
      <div class="ovc"><small>择时·权益上限</small><div class="v" id="ovEquityCap">—</div>
        <div class="d" id="ovGate">—</div></div>`;
    return;
  }
  const t = totals();
  const pnl = t.mv - t.cost;
  const dd = navDD(t);
  const triggered = Object.keys(S.trigHit).length;
  $('#overview').innerHTML = `
    <div class="ovc"><small>总资产</small><div class="v">${fmt(t.total,0)}<small> 万</small></div>
      <div class="d ${pnl>=0?'pos':'neg'}">持仓浮动 ${pnl>=0?'+':''}${fmt(pnl,0)}万</div></div>
    <div class="ovc"><small>权益仓位</small><div class="v">${pct(t.equityPct,0)}</div>
      <div class="d">现金 ${pct(t.cashPct,0)} = ${fmt(S.cash,0)}万</div></div>
    <div class="ovc"><small>组合回撤(高点)</small><div class="v ${dd<=-RULES.ddCut/100?'neg':(dd<=-RULES.ddFreeze/100?'warn':'pos')}">${pct(dd,1)}</div>
      <div class="d">高点 ${fmt(S.navHigh,0)}万 · 熔断线 -${RULES.ddFreeze}%/-${RULES.ddCut}%</div></div>
    <div class="ovc"><small>触发命中</small><div class="v ${triggered>0?'warn':''}">${triggered}<small> 只</small></div>
      <div class="d">右侧桶 ${fmt(t.bk['右侧-景气']||0,0)}万 / 硬顶${RULES.rightCap}万</div></div>
    <div class="ovc"><small>择时·权益上限</small><div class="v" id="ovEquityCap">—</div>
      <div class="d" id="ovGate">—</div></div>`;
}

/* ========== 渲染：股票池列表 ========== */
function renderPool(){
  const groups = {};
  DB.pool.forEach(s=>{ (groups[s.bucket]=groups[s.bucket]||[]).push(s); });
  const order = ['左侧-猪','左侧-光伏','压舱石','右侧-景气','稳定复利','稳定复利-类债券','观察仓'];
  let html='', n=0;
  for(const b of order){
    const arr = groups[b]; if(!arr) continue;
    const t = totals();
    const bv = t.bk[b]||0;
    html += `<div class="bkt"><span>${b}</span><span>${PUBLIC_REDACTED? `目标${DB.bucketTarget[b]}%` : `${fmt(bv,0)}万 / 目标${DB.bucketTarget[b]}%`}</span></div>`;
    for(const s of arr){
      n++;
      const l = ledOf(s);
      html += `<div class="srow" data-code="${s.code}" title="${s.logic||''}">
        <span class="led ${l}" title="${LED_TIP[l]}"></span>
        <span class="nm"><b>${s.name}</b><small>${s.code} · 上限${s.upper}%</small></span>
        <span class="lm">${s.ref!=null?fmt(s.ref,2):'—'}</span></div>`;
    }
  }
  $('#poolCount').textContent = n;
  $('#poolList').innerHTML = html;
  $$('#poolList .srow').forEach(r=>r.addEventListener('click',()=>{
    $$('#poolList .srow').forEach(x=>x.classList.remove('on')); r.classList.add('on');
    openStockModal(r.dataset.code);
  }));
}

/* ========== 渲染：持仓表 ========== */
function renderPos(){
  const t = totals();
  const rows = [];
  for(const [code,lot] of Object.entries(S.lots)){
    if(!lot||lot.mv<=0) continue;
    const s = poolOf(code); if(!s) continue;
    const pnl = lot.cost>0? lot.mv/lot.cost-1 : 0;
    const w = lot.mv/t.total;
    const cap = s.upper/100;
    let sig = '<span class="tag ok">正常</span>';
    if(s.bucket==='右侧-景气' && pnl<=-RULES.rightSingleLoss/100) sig = `<span class="tag bad">浮亏${RULES.rightSingleLoss}%→减半</span>`;
    else if(s.bucket!=='右侧-景气' && pnl<=-RULES.leftSingleLoss/100) sig = `<span class="tag warn">浮亏${RULES.leftSingleLoss}%→复核证伪</span>`;
    else if(w>cap) sig = `<span class="tag bad">超上限</span>`;
    rows.push(`<tr>
      <td><b>${s.name}</b><br><small style="font-family:var(--mono);color:var(--faint)">${code}</small></td>
      <td><span class="tag ${BUCKET_TAG[s.bucket]}">${s.bucket}</span></td>
      <td class="num"><input class="cell" style="width:74px;text-align:right" data-ref="${code}" type="number" step="0.01" value="${s.ref!=null?s.ref:''}"></td>
      <td class="num"><input class="cell" style="width:78px;text-align:right" data-mv="${code}" type="number" step="0.5" value="${fmt(lot.mv,1)}"></td>
      <td class="num"><input class="cell" style="width:74px;text-align:right" data-cost="${code}" type="number" step="0.5" value="${fmt(lot.cost,1)}"></td>
      <td class="num ${pnl>=0?'pos':'neg'}">${pnl>=0?'+':''}${pct(pnl,1)}</td>
      <td class="num">${pct(w,1)}</td>
      <td class="num">${s.upper}%</td>
      <td>${sig}</td></tr>`);
  }
  $('#posTable tbody').innerHTML = rows.join('') ||
    '<tr><td colspan="9"><div class="empty">暂无持仓 — 在"挂单与触发"页执行首批计划</div></td></tr>';

  $$('#posTable [data-ref]').forEach(i=>i.addEventListener('change',()=>{ const s=poolOf(i.dataset.ref); if(s){ s.ref = i.value===''? null : +i.value; save(); renderAll(); } }));
  $$('#posTable [data-mv]').forEach(i=>i.addEventListener('change',()=>{ S.lots[i.dataset.mv].mv = +i.value||0; save(); renderAll(); }));
  $$('#posTable [data-cost]').forEach(i=>i.addEventListener('change',()=>{ S.lots[i.dataset.cost].cost = +i.value||0; save(); renderAll(); }));

  /* 桶占比条 */
  const order = ['左侧-猪','左侧-光伏','压舱石','右侧-景气','稳定复利','稳定复利-类债券','观察仓'];
  const colors = {'左侧-猪':'#A9D08E','左侧-光伏':'#9DC3E6','压舱石':'#FFD966','右侧-景气':'#F4B084','稳定复利':'#70AD47','稳定复利-类债券':'#548235','观察仓':'#BFBFBF'};
  $('#bucketBars').innerHTML = '<div class="ptitle" style="border:none;padding:4px 0 8px"><span class="led"></span>桶配置 vs 目标</div>' + order.map(b=>{
    const w = (t.bk[b]||0)/t.total*100, tg = DB.bucketTarget[b]||0;
    const col = w>tg+5?'var(--red)':(w>tg?'var(--amber)':colors[b]);
    return `<div class="brow"><div class="bl"><span>${b}</span><span>${fmt(w,1)}% / 目标${tg}%</span></div>
      <div class="bar"><i style="width:${Math.min(w,100)}%;background:${col}"></i><em>▲目标</em></div></div>`;
  }).join('');
}

/* ========== 渲染：挂单与触发 ========== */
function gateClosed(){ return TIMING.index < TIMING.ma200; } /* 右侧闸门：200日线下方只挂不买 */

function renderOrders(){
  const rows = [];
  for(const s of DB.pool){
    const lot = S.lots[s.code];
    if(s.orders && s.orders.length){
      s.orders.forEach((o,idx)=>{
        const hit = s.ref!=null && s.ref<=o.level;
        const filled = lot && lot.cost>= (o.amt*0.99) && idx===0; /* 简化：首批计入后不逐档核对 */
        let st = hit? '<span class="tag ok">已触发</span>' : '<span class="tag">距'+fmt((s.ref!=null?(s.ref/o.level-1)*100:null),1)+'%</span>';
        let act = '';
        if(hit){
          if(s.bucket==='右侧-景气' && gateClosed()) act = '<span class="go">右侧闸门关闭：只挂不买</span>';
          else act = `<span class="go">→ 执行挂单 ${fmt(o.amt,1)}万 @${o.level}</span>`;
        }
        rows.push(`<tr><td><b>${s.name}</b></td><td><span class="tag ${BUCKET_TAG[s.bucket]}">${s.bucket}</span></td>
          <td style="font-family:var(--mono);font-size:11.5px">≤ ${o.level}元</td><td class="num">${fmt(o.amt,1)}</td><td>${st}</td><td>${act}</td></tr>`);
      });
    } else if(s.trigText){
      const hit = !!S.trigHit[s.code];
      const hasPos = lot && lot.mv>0;
      rows.push(`<tr><td><b>${s.name}</b></td><td><span class="tag ${BUCKET_TAG[s.bucket]}">${s.bucket}</span></td>
        <td style="font-family:var(--mono);font-size:11.5px">${s.trigText}</td>
        <td class="num">${fmt(s.trigAmt,0)}</td>
        <td>${hit? '<span class="tag ok">已命中</span>' : '<span class="tag">待触发</span>'}</td>
        <td>${!hasPos? `<button class="hbtn" data-hit="${s.code}">${hit?'撤销命中':'命中'}</button>` : '<span class="tag ok">已建仓</span>'}</td></tr>`);
    }
  }
  $('#orderTable tbody').innerHTML = rows.join('');
  $$('#orderTable [data-hit]').forEach(b=>b.addEventListener('click',()=>{
    const c=b.dataset.hit;
    if(S.trigHit[c]) delete S.trigHit[c]; else S.trigHit[c]={at:new Date().toISOString().slice(0,10)};
    save(); renderAll();
  }));
}

/* ========== 渲染：择时仪表盘 ========== */
function erpCalc(){ return (TIMING.pe>0? 100/TIMING.pe : 0) - TIMING.y10; }

function timingAnalysis(){
  const erp = erpCalc();
  let capNote, capVal;
  if(erp>RULES.erpHigh && TIMING.rateStable){ capVal='85%'; capNote=`ERP ${fmt(erp,2)}%高位且利率企稳→上限85%`; }
  else if(erp>RULES.erpHigh){ capVal='80%'; capNote=`ERP ${fmt(erp,2)}%高位但债券端驱动，等利率企稳→维持80%`; }
  else if(erp>RULES.erpLow){ capVal='80%'; capNote=`ERP ${fmt(erp,2)}%中性→维持80%`; }
  else { capVal='50%'; capNote=`ERP ${fmt(erp,2)}%低位→上限50%，右侧硬顶减半`; }
  const trendDev = TIMING.ma200>0? (TIMING.index/TIMING.ma200-1)*100 : 0;
  const gate = TIMING.index>=TIMING.ma200;
  let pace;
  if(TIMING.volPct>=RULES.volWide) pace=`波动${TIMING.volPct}%分位≥${RULES.volWide}→新挂单档位拉宽至8%`;
  else if(TIMING.volPct<=RULES.volNarrow) pace=`波动${TIMING.volPct}%分位≤${RULES.volNarrow}→档位收窄至3%`;
  else pace='波动中性→档位间距5%';
  let mgn = TIMING.marginPct===''||TIMING.marginPct==null ? '两融分位待查' :
    (+TIMING.marginPct>=85? `两融${TIMING.marginPct}%分位过热→触发单下移5%` :
     +TIMING.marginPct<=15? `两融${TIMING.marginPct}%分位冰点→左侧挂单加密` : `两融${TIMING.marginPct}%分位中性`);
  const regime = gate ? (erp>RULES.erpHigh?'修复·右侧解锁':'均衡') : '防御·右侧关闭';
  return {erp,capVal,capNote,trendDev,gate,pace,mgn,regime};
}

function renderTiming(){
  const a = timingAnalysis();
  const inp = (k,label,val)=>`<div class="row"><label>${label}</label><input class="cell" data-tg="${k}" type="number" step="0.01" value="${val===''||val==null?'':val}"></div>`;
  $('#timingGrid').innerHTML = `
    <div class="tg"><h4>估值层 · ERP<span class="st" style="color:${a.erp>RULES.erpHigh?'var(--mint)':(a.erp>RULES.erpLow?'var(--sub)':'var(--red)')}">${a.erp>RULES.erpHigh?'高位':(a.erp>RULES.erpLow?'中性':'低位')}</span></h4>
      <div class="big">${fmt(a.erp,2)}<span style="font-size:12px;color:var(--sub)"> %</span></div>
      <div class="sub2">1/PE(${fmt(TIMING.pe,1)}) − 10Y(${fmt(TIMING.y10,2)}%)</div>
      ${inp('pe','沪深300 PE',TIMING.pe)}${inp('y10','10Y国债%',TIMING.y10)}
      <div class="row"><label>利率企稳</label><input type="checkbox" data-tgc="rateStable" ${TIMING.rateStable?'checked':''} style="accent-color:var(--cyan);width:16px;height:16px"></div></div>
    <div class="tg"><h4>趋势层 · 200日线<span class="st" style="color:${a.gate?'var(--mint)':'var(--red)'}">${a.gate?'上方':'下方'}</span></h4>
      <div class="big">${fmt(a.trendDev,1)}<span style="font-size:12px;color:var(--sub)"> %</span></div>
      <div class="sub2">沪深300 ${fmt(TIMING.index,0)} / 200日线 ${fmt(TIMING.ma200,0)}</div>
      ${inp('index','指数点位',TIMING.index)}${inp('ma200','200日线',TIMING.ma200)}
      <div class="sub2">下方已${TIMING.belowWeeks}周 · 重上需周线确认2周</div></div>
    <div class="tg"><h4>波动层 · 20日波动率<span class="st" style="color:${TIMING.volPct>=RULES.volWide?'var(--amber)':'var(--sub)'}">${TIMING.volPct>=RULES.volWide?'偏高':'中性'}</span></h4>
      <div class="big">${fmt(TIMING.vol,1)}<span style="font-size:12px;color:var(--sub)"> %</span></div>
      <div class="sub2">近3年分位 ${TIMING.volPct}%</div>
      ${inp('vol','波动率%',TIMING.vol)}${inp('volPct','分位%',TIMING.volPct)}</div>
    <div class="tg"><h4>情绪层 · 两融分位<span class="st" style="color:var(--sub)">${TIMING.marginPct===''||TIMING.marginPct==null?'待查':TIMING.marginPct+'%'}</span></h4>
      <div class="big">${TIMING.marginPct===''||TIMING.marginPct==null?'—':TIMING.marginPct+'%'}</div>
      <div class="sub2">${TIMING.marginNote||''}</div>
      ${inp('marginPct','两融分位%',TIMING.marginPct)}</div>`;
  $('#timingVerdict').innerHTML = `<b>综合判定 · ${a.regime}</b><br>
    ① ${a.capNote}<br>② 右侧闸门：${a.gate? '开——右侧可按触发器开新仓':'关——右侧只减不加（'+fmt(a.trendDev,1)+'%偏离，下方'+TIMING.belowWeeks+'周）'}<br>
    ③ 挂单节奏：${a.pace}<br>④ 情绪：${a.mgn}<br>
    <span style="color:var(--faint);font-size:11px">更新于 ${TIMING.updated} · 规则：ERP>${RULES.erpHigh}且利率企稳→上调；跌破200日线→右侧关闭；波动分位决定档位间距</span>`;
  $$('#timingGrid [data-tg]').forEach(i=>i.addEventListener('change',()=>{ TIMING[i.dataset.tg]= i.value===''? '' : +i.value; TIMING.updated=new Date().toISOString().slice(0,10); save(); renderAll(); }));
  $$('#timingGrid [data-tgc]').forEach(i=>i.addEventListener('change',()=>{ TIMING[i.dataset.tgc]=i.checked; TIMING.updated=new Date().toISOString().slice(0,10); save(); renderAll(); }));
}

/* ========== 纪律检查 + 指令 + 关注（数据构建与渲染分离，今日视图复用） ========== */
function buildChecks(){
  const t = totals(); const out=[];
  const add=(sev,title,body)=>out.push({sev,title,body});
  /* 1 右侧硬顶 */
  const rv = t.bk['右侧-景气']||0;
  if(rv>RULES.rightCap) add('bad',`右侧桶 ${fmt(rv,0)}万 > 硬顶${RULES.rightCap}万`,'立即减回'+RULES.rightSoft+'万，当天执行不讨论');
  else if(rv>RULES.rightSoft) add('warn',`右侧桶 ${fmt(rv,0)}万 超过软顶${RULES.rightSoft}万`,'停止右侧新开仓，等回调或市值回落');
  else add('ok',`右侧桶 ${fmt(rv,0)}万 ≤ ${RULES.rightSoft}万`,'硬顶'+RULES.rightCap+'万，正常');
  /* 2 单票止损线 */
  for(const [code,lot] of Object.entries(S.lots)){
    if(!lot||lot.mv<=0||lot.cost<=0) continue;
    const s=poolOf(code); if(!s) continue;
    const pnl=lot.mv/lot.cost-1;
    if(s.bucket==='右侧-景气' && pnl<=-RULES.rightSingleLoss/100) add('bad',`${s.name} 浮亏${pct(pnl,0)}`,'右侧单标浮亏>'+RULES.rightSingleLoss+'% → 减半，今天执行');
    else if(s.bucket!=='右侧-景气' && pnl<=-RULES.leftSingleLoss/100) add('warn',`${s.name} 浮亏${pct(pnl,0)}`,'左侧单标浮亏>'+RULES.leftSingleLoss+'% → 复核逻辑：证伪即离场不摊平');
    if(lot.mv/t.total > s.upper/100) add('bad',`${s.name} 仓位${pct(lot.mv/t.total,1)}超上限${s.upper}%`,'再平衡时减回');
  }
  /* 3 观察仓 */
  const ov=(t.bk['观察仓']||0);
  if(ov>RULES.observeCap/100*t.total) add('bad','观察仓超限','观察仓合计不得超过'+RULES.observeCap+'%（触发制额度另计）');
  /* 4 稳定复利/类债券硬顶 */
  if((t.bk['稳定复利']||0)>150) add('warn','稳定复利桶超150万','触发建仓暂停，等月度再平衡');
  if((t.bk['稳定复利-类债券']||0)>60) add('warn','类债券超60万','现金桶额度用尽，暂停');
  /* 5 现金阶梯 */
  if(t.cashPct> RULES.cashLadder2/100) add('warn',`现金${pct(t.cashPct,0)} > ${RULES.cashLadder2}%`,'类债券买满+压舱石/稳定复利触发价下移5%加密一档');
  else if(t.cashPct> RULES.cashLadder1/100) add('warn',`现金${pct(t.cashPct,0)} > ${RULES.cashLadder1}%`,'超出部分的50%按股息率排名买类债券（第4周仍超才执行）');
  else add('ok',`现金${pct(t.cashPct,0)}`,'现金阶梯正常（货基/逆回购）');
  /* 6 熔断 */
  const dd=navDD(t);
  if(dd<=-RULES.ddCut/100) add('bad',`组合回撤${pct(dd,1)} ≤ -${RULES.ddCut}%`,'右侧桶强制减半，冻结新仓');
  else if(dd<=-RULES.ddFreeze/100) add('warn',`组合回撤${pct(dd,1)} ≤ -${RULES.ddFreeze}%`,'两周内冻结新仓，挂单保留');
  /* 7 波动档位 */
  if(TIMING.volPct>=RULES.volWide) add('warn',`波动分位${TIMING.volPct}%≥${RULES.volWide}`,'新挂单档位间距拉宽至8%（防半山腰接货）');
  if(TIMING.volPct<=RULES.volNarrow) add('info',`波动分位${TIMING.volPct}%≤${RULES.volNarrow}`,'档位可收窄至3%');
  // 公开版只保留市场侧纪律，凡涉及金额/仓位/回撤的检查项一律不展示
  return PUBLIC_REDACTED ? out.filter(c=>!/万|现金|回撤|仓位|浮亏|桶/.test(c.title)) : out;
}
function buildCmds(){
  if(PUBLIC_REDACTED) return [];   // 公开版不出具任何交易指令（含到价/额度/熔断）
  const t = totals(); const a = timingAnalysis(); const dd=navDD(t); const cmds=[];
  for(const s of DB.pool){
    const lot=S.lots[s.code]; const hasPos=lot&&lot.mv>0;
    if(s.orders){ for(const o of s.orders){ if(s.ref!=null&&s.ref<=o.level){
      if(s.bucket==='右侧-景气'&&gateClosed()) cmds.push({b:s.name,p:`已到价 ${o.level}，但右侧闸门关闭（200日线下方${fmt(a.trendDev,1)}%）——保留挂单，不执行`});
      else if(!hasPos||lot.cost< (s.orders.reduce((x,y)=>x+y.amt,0))*0.9) cmds.push({b:s.name,p:`挂单触发：${fmt(o.amt,1)}万 @${o.level}元，今日执行`});
    }}}
    else if(s.trigText && S.trigHit[s.code] && !hasPos && s.trigAmt>0){
      cmds.push({b:s.name,p:`触发器命中（${s.trigText}）：建仓 ${s.trigAmt}万，占用桶额度`});
    }
  }
  if(t.cashPct>RULES.cashLadder2/100) cmds.push({b:'现金管理',p:`现金${pct(t.cashPct,0)}超${RULES.cashLadder2}%：类债券买满+其余触发价下移5%`});
  else if(t.cashPct>RULES.cashLadder1/100) cmds.push({b:'现金管理',p:`现金${pct(t.cashPct,0)}超${RULES.cashLadder1}%：按股息率排名买类债券（超额50%）`});
  if(dd<=-RULES.ddFreeze/100) cmds.push({b:'熔断',p:`回撤${pct(dd,1)}：冻结新仓${dd<=-RULES.ddCut/100?'，右侧强制减半':''}`});
  return cmds;
}
function buildFocus(){
  const focus=[];
  DB.pool.forEach(s=>{ if(s.track && (s.bucket!=='观察仓'||['300750.SZ','600887.SH','002832.SZ','603345.SH','9885.HK'].includes(s.code)))
    focus.push(`<div class="cmd"><b>${s.name}</b><p>${s.track}</p></div>`); });
  return focus;
}
function renderChecks(){
  const out = buildChecks();
  $('#checkList').innerHTML = out.map(c=>`<div class="chk"><span class="sev ${c.sev}"></span><div><b>${c.title}</b><p>${c.body}</p></div></div>`).join('') || '<div class="chk"><p>全部通过</p></div>';
  const cmds = buildCmds();
  $('#cmdList').innerHTML = cmds.map(c=>`<div class="cmd"><b>${c.b}</b><p>${c.p}</p></div>`).join('') || '<div class="cmd"><p>暂无待执行指令</p></div>';
  const focus = buildFocus();
  $('#focusList').innerHTML = focus.slice(0,10).join('') + (focus.length>10?`<div class="cmd"><p>…等${focus.length}项，详见股票池</p></div>`:'');
}

/* ---- 今日视图（移动首页）：状态 + 指令 + 触发榜 + 提醒 + 研究归档 ---- */
function buildTrigBoard(){
  const rows=[];
  for(const s of DB.pool){
    const hit=!!S.trigHit[s.code];
    let dist=null, label='';
    if(s.orders && s.ref!=null){
      const near = s.orders.filter(o=>s.ref>o.level);
      if(near.length){
        const lvl = Math.max(...near.map(o=>o.level));
        dist=(s.ref-lvl)/lvl*100; label='≤'+lvl+'元';
      }
    }
    if(hit){ dist=dist==null? -1 : dist; label=label||s.trigText||'已命中'; }
    if(dist==null) continue;
    rows.push({s,hit,dist,label});
  }
  rows.sort((x,y)=>((x.hit?0:1)-(y.hit?0:1)) || x.dist-y.dist);
  return rows.slice(0,6);
}
function renderToday(){
  const t=totals(); const a=timingAnalysis(); const dd=navDD(t);
  if(PUBLIC_REDACTED){
    $('#tStatus').innerHTML = `
      <div class="ts-cell"><small>择时状态</small><b style="color:${a.gate?'var(--mint)':'var(--amber)'}">${a.regime}</b></div>
      <div class="ts-cell"><small>权益上限</small><b>${a.capVal}</b></div>
      <div class="ts-cell"><small>数据基准</small><b>${DB.asof}</b></div>`;
  } else {
  $('#tStatus').innerHTML = `
    <div class="ts-cell"><small>择时状态</small><b style="color:${a.gate?'var(--mint)':'var(--amber)'}">${a.regime}</b></div>
    <div class="ts-cell"><small>权益仓位</small><b>${pct(t.mv/t.total,0)}</b></div>
    <div class="ts-cell"><small>现金</small><b>${pct(t.cashPct,0)}</b></div>
    <div class="ts-cell"><small>组合回撤</small><b style="color:${dd<=-RULES.ddFreeze/100?'var(--red)':'inherit'}">${pct(dd,1)}</b></div>`;
  }
  const cmds=buildCmds();
  $('#tCmds').innerHTML = cmds.length? cmds.slice(0,6).map(c=>`<div class="cmd"><b>${c.b}</b><p>${c.p}</p></div>`).join('')
    : '<div class="cmd"><p>今日无待执行指令——持有等待</p></div>';
  const board=buildTrigBoard();
  $('#tBoard').innerHTML = board.length? board.map(r=>{
    const l=ledOf(r.s);
    return `<div class="tb-row" data-go="${r.s.code}">
      <span class="ld ${l}"></span>
      <span class="nm">${r.s.name}</span>
      <span class="tg">${r.label}</span>
      <span class="ds ${r.hit?'hit':(r.dist<=5?'near':'')}">${r.hit?'已命中':'距'+fmt(r.dist,1)+'%'}</span>
    </div>`;}).join('')
    : '<div class="empty">无挂单型标的在跟踪中</div>';
  $$('#tBoard .tb-row').forEach(el=>el.addEventListener('click',()=>{ switchTab('orders'); }));
  const alerts=buildChecks().filter(c=>c.sev!=='ok').slice(0,4);
  $('#tAlerts').innerHTML = alerts.length? alerts.map(c=>`<div class="chk"><span class="sev ${c.sev}"></span><div><b>${c.title}</b></div></div>`).join('')
    : '<div class="chk"><span class="sev ok"></span><div><b>纪律全部通过</b></div></div>';
  const reps=S.reports||[];
  $('#tReports').innerHTML = reps.length? reps.slice(0,6).map((r,i)=>`
    <details class="rep"><summary><span class="dt">${r.date}</span>${(r.summary||'').replace(/</g,'&lt;')}</summary>
    <pre>${(r.full||'').replace(/</g,'&lt;')}</pre></details>`).join('')
    : '<div class="empty">尚无研究归档 — 每周五「生成周报」后点「存入档案」，即形成判断历史</div>';
}
const PRIVATE_TABS = ['pos','orders','logs','manage'];
function switchTab(name){
  if(PUBLIC_REDACTED && PRIVATE_TABS.includes(name)) name='today';
  $$('.tab').forEach(x=>x.classList.toggle('on', x.dataset.tab===name));
  $$('.tabpane').forEach(p=>p.classList.toggle('on', p.id==='pane-'+name));
  window.scrollTo({top:0});
}

/* ========== 渲染：清单 / 日志 / 管理 ========== */
function weekKey(){ const d=new Date(); const onejan=new Date(d.getFullYear(),0,1); return d.getFullYear()+'-W'+Math.ceil((((d-onejan)/86400000)+onejan.getDay()+1)/7); }
function renderTodo(){
  const wk = weekKey();
  $('#todoList').innerHTML = DB.checklist.map(c=>{
    const done = (S.todoDone[c.id]===wk);
    return `<div class="todo ${done?'done':''}" data-id="${c.id}"><span class="box"></span><span class="tx">${c.text}</span><small>${c.freq==='W'?'周':c.freq==='M'?'月':'季'}</small></div>`;
  }).join('');
  $$('#todoList .todo').forEach(el=>el.addEventListener('click',()=>{
    const id=el.dataset.id; if(S.todoDone[id]===wk) delete S.todoDone[id]; else S.todoDone[id]=wk;
    save(); renderTodo();
  }));
}
function renderLogs(){
  $('#logList').innerHTML = S.logs.slice().reverse().map(l=>`<div class="logitem"><div class="dt">${l.at}</div>${l.text.replace(/</g,'&lt;')}</div>`).join('') || '<div class="empty">尚无复盘日志 — 每周五收盘后记录一条</div>';
}
function renderManage(){
  $('#poolTable tbody').innerHTML = DB.pool.map(s=>`<tr>
    <td style="font-family:var(--mono);font-size:11px">${s.code}</td><td><b>${s.name}</b></td>
    <td><span class="tag ${BUCKET_TAG[s.bucket]}">${s.bucket}</span></td>
    <td style="font-size:11.5px">${s.zone? (s.zone[0]!=null? s.zone[0]+'-'+s.zone[1] : '≤'+s.zone[1]) : (s.trigText||'—')}</td>
    <td class="num">${s.upper}%</td>
    <td><button class="hbtn" data-edit="${s.code}">编辑</button> <button class="hbtn" data-del="${s.code}">删除</button></td></tr>`).join('');
  $$('#poolTable [data-edit]').forEach(b=>b.addEventListener('click',()=>openStockModal(b.dataset.edit)));
  $$('#poolTable [data-del]').forEach(b=>b.addEventListener('click',()=>{
    const s=poolOf(b.dataset.del);
    if(confirm(`确认删除 ${s.name}？（导出配置可备份）`)){ DB.pool = DB.pool.filter(x=>x.code!==s.code); delete S.lots[s.code]; save(); renderAll(); }
  }));
}

/* ========== 周报 ========== */
function buildReport(){
  const t=totals(); const a=timingAnalysis(); const wk=weekKey();
  const pnl=t.mv-t.cost, dd=navDD(t);
  const hits=DB.pool.filter(s=>S.trigHit[s.code]).map(s=>s.name);
  const trigOrders=[];
  DB.pool.forEach(s=>{ if(s.orders&&s.ref!=null){ s.orders.forEach(o=>{ if(s.ref<=o.level) trigOrders.push(`${s.name} ≤${o.level}元(${fmt(o.amt,1)}万)`); }); }});
  const checks=$$('#checkList .chk .sev');
  const nBad=checks.filter(c=>c.classList.contains('bad')).length;
  const nWarn=checks.filter(c=>c.classList.contains('warn')).length;
  const logs=S.logs.slice(-2).map(l=>`[${l.at}] ${l.text}`).join('\n');
  const monthItems=DB.checklist.filter(c=>c.freq==='M').map(c=>'· '+c.text);
  return `【复盘周报】${wk}（数据基准 ${DB.asof}）

一、本周总结
${PUBLIC_REDACTED?'· （公开版不含资产与持仓金额）':'· 总资产 '+fmt(t.total,0)+'万 = 持仓 '+fmt(t.mv,0)+'万('+pct(t.equityPct,0)+') + 现金 '+fmt(S.cash,0)+'万('+pct(t.cashPct,0)+')'}
${PUBLIC_REDACTED?'':'· 持仓浮动 '+(pnl>=0?'+':'')+fmt(pnl,0)+'万；组合距高点 '+pct(dd,1)+'（熔断线 -'+RULES.ddFreeze+'%/-'+RULES.ddCut+'%）'}
${PUBLIC_REDACTED?'':'· 桶配置：'+Object.keys(DB.bucketTarget).map(b=>b+fmt((t.bk[b]||0)/t.total*100,0)+'%/'+DB.bucketTarget[b]+'%').join('，')}
· 触发命中：${hits.length? hits.join('、') : '无'}；到价挂单：${trigOrders.length? trigOrders.join('；') : '无'}

二、纪律对照
· 自动检查：${nBad}项违规 / ${nWarn}项提醒（详见驾驶舱右栏）
· 择时判定【${a.regime}】权益上限${a.capVal}｜右侧闸门${a.gate?'开':'关'}｜${a.pace}

三、市场与组合分析
${logs? '· 前两周日志：\n'+logs : '· （本周未写日志，建议补记市场实际 vs 纪律执行）'}

四、下周展望
· 待执行指令见驾驶舱"操作指令"栏，命中当天执行不隔夜
· 月度事项：\n${monthItems.join('\n')}
· 择时跟踪：ERP现${fmt(a.erp,2)}%（>${RULES.erpHigh}且利率企稳才上调上限）；200日线${fmt(TIMING.ma200,0)}点，指数${a.gate?'已站上':'仍低于'}${fmt(Math.abs(a.trendDev),1)}%；波动分位${TIMING.volPct}%；两融分位${TIMING.marginPct===''?'待查':TIMING.marginPct+'%'}
—— 由操盘驾驶舱生成 · 本文件仅纪律辅助，不构成投资建议`;
}

/* ========== 弹层 ========== */
function openModal(id){ $(id).classList.add('on'); }
function closeModals(){ $$('.modal').forEach(m=>m.classList.remove('on')); }
$$('[data-close]').forEach(b=>b.addEventListener('click',closeModals));
$$('.modal').forEach(m=>m.addEventListener('click',e=>{ if(e.target===m) closeModals(); }));
addEventListener('keydown',e=>{ if(e.key==='Escape') closeModals(); });

let editingCode=null;
function openStockModal(code){
  editingCode = code||null;
  const s = code? poolOf(code) : null;
  $('#stockTitle').textContent = s? `EDIT / ${s.name}` : 'NEW / 新增标的';
  $('#fCode').value=s?s.code:''; $('#fName').value=s?s.name:'';
  $('#fBucket').value=s?s.bucket:'观察仓'; $('#fUpper').value=s?s.upper:3;
  $('#fRef').value=s&&s.ref!=null?s.ref:''; $('#fZone').value=s&&s.zone? (s.zone[0]!=null? s.zone[0]+'-'+s.zone[1] : s.zone[1]):'';
  $('#fLogic').value=s?(s.logic||''):''; $('#fAdd').value=s?(s.add||''):''; $('#fExit').value=s?(s.exit||''):''; $('#fTrack').value=s?(s.track||''):'';
  openModal('#mStock');
}
$('#btnAddStock').addEventListener('click',()=>openStockModal(null));
$('#btnStockSave').addEventListener('click',()=>{
  const code=$('#fCode').value.trim(), name=$('#fName').value.trim();
  if(!code||!name){ alert('代码与名称必填'); return; }
  const zt=$('#fZone').value.trim();
  let zone=null;
  if(zt){ const m=zt.match(/^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)$/); if(m) zone=[+m[1],+m[2]]; else { const single=zt.match(/^\d+(?:\.\d+)?$/); zone= single? [null,+single[0]] : null; } }
  const obj={ code,name, bucket:$('#fBucket').value, ref:$('#fRef').value===''?null:+$('#fRef').value,
    zone, upper:+$('#fUpper').value||3, logic:$('#fLogic').value, add:$('#fAdd').value, exit:$('#fExit').value, track:$('#fTrack').value,
    trigText: zone? null : ($('#fLogic').value||'手动触发'), trigAmt:0 };
  if(editingCode){ const i=DB.pool.findIndex(x=>x.code===editingCode); const old=DB.pool[i]; DB.pool[i]={...old,...obj}; }
  else DB.pool.push(obj);
  save(); closeModals(); renderAll();
});

/* ========== 顶栏动作 ========== */
$('#btnExport').addEventListener('click',()=>{
  const blob=new Blob([JSON.stringify(DB,null,2)],{type:'application/json'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob);
  a.download=`驾驶舱配置_${new Date().toISOString().slice(0,10)}.json`; a.click(); URL.revokeObjectURL(a.href);
});
$('#btnImport').addEventListener('click',()=>{ $('#importText').value=''; $('#importMsg').textContent=''; openModal('#mImport'); });
$('#importFile').addEventListener('change',e=>{
  const f=e.target.files[0]; if(!f) return;
  const r=new FileReader(); r.onload=()=>{ $('#importText').value=r.result; }; r.readAsText(f);
});
$('#btnImportGo').addEventListener('click',()=>{
  try{
    const obj=JSON.parse($('#importText').value);
    if(!Array.isArray(obj.pool)) throw new Error('缺少pool');
    DB={...BASELINE,...obj,rules:{...BASELINE.rules,...(obj.rules||{})},timing:{...BASELINE.timing,...(obj.timing||{})},state:{...BASELINE.state,...(obj.state||{})}};
    S=DB.state; RULES=DB.rules; TIMING=DB.timing; save(); closeModals(); renderAll();
    $('#importMsg').textContent='导入成功';
  }catch(e){ $('#importMsg').textContent='导入失败：'+e.message; }
});
$('#btnReset').addEventListener('click',()=>{
  if(confirm('重置为基准池？本机修改将丢失（可先导出备份）')){ localStorage.removeItem(LS_KEY); location.reload(); }
});

/* ---- 行情刷新：仅更新 pool[].ref ---- */
function normCode(raw){
  let c=String(raw).trim().toUpperCase().replace(/^(SH|SZ|BJ)\s*/,'');
  if(/^\d{6}$/.test(c)){
    if(/^(6|9)/.test(c)) return c+'.SH';
    if(/^(0|2|3)/.test(c)) return c+'.SZ';
    return c+'.BJ';
  }
  return c;
}
function parseQuotes(text){
  const out=[]; const t=String(text).trim();
  if(!t) return out;
  if(t[0]==='['){ // JSON数组 [{code,price}] 或 [[code,price]]
    const arr=JSON.parse(t);
    for(const it of arr){
      if(Array.isArray(it)){ const p=parseFloat(it[1]); if(!isNaN(p)) out.push({code:normCode(it[0]),price:p}); }
      else if(it&&it.code!=null){ const p=parseFloat(it.price); if(!isNaN(p)) out.push({code:normCode(it.code),price:p}); }
    }
    return out;
  }
  for(const line of t.split(/\r?\n/)){
    const parts=line.split(/[,\t;，、\s]+/).filter(Boolean);
    if(parts.length<2) continue;
    // 找第一个能当代码的段 + 其后第一个数字段（兼容“名称 代码 价格 涨跌…”等多列粘贴）
    const ci=parts.findIndex(x=>/^\d{6}(\.(SH|SZ|BJ|HK))?$|^\d{4}\.HK$/i.test(x.trim()));
    if(ci<0) continue;
    let price=NaN;
    for(let j=ci+1;j<parts.length;j++){ const p=parseFloat(parts[j]); if(!isNaN(p)){ price=p; break; } }
    if(!isNaN(price)) out.push({code:normCode(parts[ci]),price});
  }
  return out;
}
function applyQuotes(rows){
  if(!rows.length) return {ok:0,miss:0,detail:['未解析到任何「代码,价格」行']};
  let ok=0; const detail=[]; const miss=[];
  const map={}; DB.pool.forEach(s=>map[s.code]=s);
  for(const r of rows){
    const s=map[r.code];
    if(s){ if(s.ref!==r.price){ detail.push(`${s.name} ${s.ref} → ${r.price}`); s.ref=r.price; } ok++; }
    else miss.push(r.code);
  }
  save(); renderAll();
  const lines=[];
  if(detail.length) lines.push('已更新 '+detail.length+' 只：','<span style="color:var(--dim)">'+detail.join('<br>')+'</span>');
  if(ok&&!detail.length) lines.push('已核对 '+ok+' 只，价格均无变化。');
  if(miss.length) lines.push('<span style="color:var(--amber)">未匹配 '+miss.length+' 只：'+miss.join('、')+'（港股或非池内代码，可手工改价）</span>');
  return {ok,miss:miss.length,detail:lines};
}
$('#btnQuotes').addEventListener('click',()=>{ $('#quotesText').value=''; $('#quotesFile').value=''; $('#quotesMsg').innerHTML=''; openModal('#mQuotes'); });
$('#quotesFile').addEventListener('change',e=>{
  const f=e.target.files[0]; if(!f) return;
  const r=new FileReader(); r.onload=()=>{ $('#quotesText').value=r.result; }; r.readAsText(f);
});
$('#btnQuotesGo').addEventListener('click',()=>{
  try{
    const rows=parseQuotes($('#quotesText').value);
    const r=applyQuotes(rows);
    $('#quotesMsg').innerHTML=r.detail.join('<br>');
  }catch(e){ $('#quotesMsg').textContent='解析失败：'+e.message; }
});
$('#btnReport').addEventListener('click',()=>{ $('#reportText').value=buildReport(); openModal('#mReport'); });
// 今日视图快捷入口
$('#btnReport2').addEventListener('click',()=>{ $('#reportText').value=buildReport(); openModal('#mReport'); });
$('#btnGoOrders').addEventListener('click',()=>switchTab('orders'));
$('#btnGoTiming').addEventListener('click',()=>switchTab('timing'));
$('#btnCopyReport').addEventListener('click',()=>{
  const ta=$('#reportText'); ta.select();
  navigator.clipboard?.writeText(ta.value).then(()=>{ $('#btnCopyReport').textContent='已复制'; setTimeout(()=>$('#btnCopyReport').textContent='复制全文',1500); })
  .catch(()=>{ document.execCommand('copy'); });
});
$('#btnLogAdd').addEventListener('click',()=>{
  const v=$('#logInput').value.trim(); if(!v) return;
  S.logs.push({at:new Date().toISOString().slice(0,16).replace('T',' '),text:v});
  if(S.logs.length>200) S.logs=S.logs.slice(-200);
  $('#logInput').value=''; save(); renderLogs();
});
$('#btnTodoReset').addEventListener('click',()=>{ S.todoDone={}; save(); renderTodo(); });

/* ========== 其他渲染 ========== */
function renderTicker(){
  const t=totals(); const a=timingAnalysis();
  const seg=[];
  seg.push(`<b>择时【${a.regime}】</b> ERP ${fmt(a.erp,2)}% · 指数/200日线 ${fmt(a.trendDev,1)}% · 波动分位${TIMING.volPct}%`);
  if(!PUBLIC_REDACTED) seg.push(`总资产 ${fmt(t.total,0)}万 · 权益${pct(t.equityPct,0)} · 现金${pct(t.cashPct,0)} · 回撤${pct(navDD(t),1)}`);
  DB.pool.forEach(s=>{
    if(s.ref==null) return;
    const l=ledOf(s);
    const cls=l==='r'?'dn':(l==='g'?'up':(l==='a'?'wr':''));
    seg.push(`<span class="${cls}">${s.name} ${fmt(s.ref,2)}${l==='c'?' ▶触发':l==='a'?' ○接近':''}</span>`);
  });
  const txt=seg.join('　｜　');
  $('#ticker').innerHTML = txt+'　｜　'+txt;
}
function renderRegime(){
  const a=timingAnalysis();
  $('#regimeTxt').textContent=a.regime+` · 上限${a.capVal}`;
  const oe=$('#ovEquityCap'); if(oe) oe.innerHTML=a.capVal;
  const og=$('#ovGate'); if(og) og.textContent=a.gate?'右侧闸门：开':'右侧闸门：关(200日线下)';
}
let QUOTE_DATE='';
function renderBanner(){
  $('#asofTag').innerHTML = PUBLIC_REDACTED
    ? '数据基准 '+DB.asof+' · 行情每交易日 16:30 自动更新'
      + (QUOTE_DATE? ' · <span style="color:var(--mint)">行情'+QUOTE_DATE+'</span>':'')
      + '<span class="pub-note">公开版 · 不含持仓与资金数据</span>'
    : '数据基准 '+DB.asof+' · 行情/持仓每周五更新'
      + (QUOTE_DATE? ' · <span style="color:var(--mint)">行情'+QUOTE_DATE+'</span>':'');
  $('#planBanner').style.display = S.planMode? 'block':'none';
  if(S.planBanner) return;
  $('#planBanner').innerHTML='当前为<b>周一计划状态</b>（首批218万+挂单482万方案）。实际成交后请在"持仓与盈亏"页更新市值与成本，并写入复盘日志。';
}
function setPlanDone(){
  $('#planBanner').innerHTML='当前为<b>周一计划状态</b>（首批218万+挂单482万方案）。实际成交后请在"持仓与盈亏"页更新市值与成本，并写入复盘日志。<button class="hbtn" style="margin-left:10px" id="btnPlanDone">已执行首批</button>';
  $('#btnPlanDone').addEventListener('click',()=>{ S.planMode=false; save(); renderBanner(); });
}

/* ========== 总渲染 & 启动 ========== */
function renderAll(){
  renderOverview(); renderPool(); renderPos(); renderOrders();
  renderTiming(); renderChecks(); renderTodo(); renderLogs(); renderManage();
  renderTicker(); renderRegime(); renderBanner(); setPlanDone(); renderToday();
}
$$('.tab').forEach(t=>t.addEventListener('click',()=>{ switchTab(t.dataset.tab); }));
renderAll();

/* ---- 启动：公网部署时自动加载 quotes.json（GitHub Actions 每日推送）；本机 file:// 下静默跳过 ---- */
fetch('quotes.json',{cache:'no-store'}).then(r=>{ if(!r.ok) throw 0; return r.json(); }).then(q=>{
  if(!Array.isArray(q)||!q.length) return;
  const rows=q.map(x=>({code:normCode(x.code),price:+x.price})).filter(x=>!isNaN(x.price));
  const r=applyQuotes(rows);
  if(q[0]&&q[0].date){ QUOTE_DATE=q[0].date; renderBanner(); }
  console.log('[quotes] auto-loaded', rows.length, 'stocks', r.miss? 'miss:'+r.miss : '');
}).catch(()=>{});

/* ---- 周报存入档案（研究归档/判断历史） ---- */
$('#btnArchive')?.addEventListener('click',()=>{
  const full=$('#reportText').value.trim(); if(!full) return;
  const m=full.match(/本周总结[\s\S]*?[-•]\s*(.+)/);
  const summary=(m?m[1]:full.split('\n')[0]).slice(0,60);
  S.reports=S.reports||[];
  S.reports.unshift({date:new Date().toISOString().slice(0,10), summary, full});
  if(S.reports.length>24) S.reports=S.reports.slice(0,24);
  save();
  $('#btnArchive').textContent='已存入';
  setTimeout(()=>$('#btnArchive').textContent='存入档案',1500);
  renderToday();
});
