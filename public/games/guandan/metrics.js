(function(root){
 const KEY='alpha-guandan-metrics-v1',base=document.querySelector('meta[name=guandan-api-base]')?.content||'/api';
 const cleanSrc=v=>String(v||'').toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,24);
 // 来源标签：优先 URL 的 ?from=/?src=（朋友圈/群/站内手记各带一个），其次本地记住的首触来源，再次 referrer。
 function resolveSrc(){
  try{const q=cleanSrc(new URLSearchParams(location.search).get('from')||new URLSearchParams(location.search).get('src'));if(q)return {src:q,explicit:true};}catch{}
  const kept=cleanSrc((()=>{try{return localStorage.getItem(KEY+'-src');}catch{return '';}})());if(kept)return {src:kept,explicit:false};
  let host='';try{host=new URL(document.referrer).hostname.toLowerCase();}catch{}
  if(!host)return {src:'direct',explicit:false};
  const map=[['weixin','wx'],['wechat','wx'],['qzone','qq'],['qq.com','qq'],['xiaohongshu','xhs'],['bilibili','bili'],['douyin','douyin'],['baidu','baidu'],['google','google'],['weibo','weibo'],['zhihu','zhihu']];
  for(const [needle,src] of map) if(host.includes(needle)) return {src,explicit:false};
  if(host.includes('shuzidiantang')) return {src:(()=>{try{return /\/notes\//.test(document.referrer)?'notes':'site';}catch{return 'site';}})(),explicit:false};
  return {src:cleanSrc(host)||'referral',explicit:false};
 }
 let data;try{data=JSON.parse(localStorage.getItem(KEY));}catch{}if(!data?.device)data={device:crypto.randomUUID(),events:{}};
 // 个人战绩：只存本机，用于“你今天第几局 / 胜率 / 双上”，不参与全站统计。
 const dayKey=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
 if(!data.personal||typeof data.personal!=='object')data.personal={day:dayKey(),todayGames:0,todayWins:0,todayDbl:0,games:0,wins:0,dbl:0};
 if(data.personal.day!==dayKey()){data.personal.day=dayKey();data.personal.todayGames=0;data.personal.todayWins=0;data.personal.todayDbl=0;}
 const resolvedSrc=resolveSrc();
 if(!data.src||resolvedSrc.explicit)data.src=resolvedSrc.src;
 const SRC=data.src;
 try{localStorage.setItem(KEY+'-src',SRC);}catch{}
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(data));}catch{}};
 const validGame=g=>/^[A-Za-z0-9_-]{6,80}$/.test(String(g||''));
 async function send(key,event){if(location.protocol==='file:'){data.events[key]={sent:true};data.events=Object.fromEntries(Object.entries(data.events).slice(-200));save();return;}try{const r=await fetch(base+'/metrics',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(event),signal:AbortSignal.timeout(5000)});if(r.ok){data.events[key]={...event,sent:true};data.events=Object.fromEntries(Object.entries(data.events).slice(-200));save();}}catch{}}
 // 只统计完整实战、非分支（与 track 的口径一致），每局只记一次。
 function bumpPersonal(record,info){
  try{
   if(!record||!record.start||record.start.kind!=='full'||record.branchOf)return;
   const p=data.personal,day=dayKey();
   if(p.day!==day){p.day=day;p.todayGames=0;p.todayWins=0;p.todayDbl=0;}
   p.todayGames++;p.games++;
   if(info.win){p.todayWins++;p.wins++;}
   if(info.dbl){p.todayDbl++;p.dbl++;}
   save();
  }catch(e){}
 }
 function track(kind,record){if(record.start.kind!=='full'||record.branchOf)return;const key=kind+':'+record.id;if(data.events[key]?.sent)return;const event={device:data.device,game:record.id,kind,src:SRC};data.events[key]=event;save();send(key,event);}
 function result(record,info={}){
   const game=validGame(record?.id)?record.id:'sess-'+data.device.slice(0,8);
   const key='result:'+game;if(data.events[key]?.sent)return;
   let seconds=0;try{seconds=Math.max(0,Math.round((Date.now()-new Date(record.created).getTime())/1000));}catch{}
   const event={device:data.device,game,kind:'result',win:!!info.win,dbl:!!info.dbl,undo:Math.max(0,Math.min(999,Math.round(+info.undo||0))),seconds,src:SRC};
   bumpPersonal(record,{win:!!info.win,dbl:!!info.dbl});
   data.events[key]=event;save();send(key,event);
 }
 let errorCount=0;const lastErrorAt={};
 function error(tag,message,extra={}){
   try{
     if(errorCount>=5)return;
     const t=String(tag||'client').replace(/[^a-z0-9_-]/gi,'').slice(0,24)||'client';
     const now=Date.now();if(lastErrorAt[t]&&now-lastErrorAt[t]<30000)return;lastErrorAt[t]=now;errorCount++;
     const key='error:'+now;const event={device:data.device,game:'sess-'+data.device.slice(0,8),kind:'error',tag:t,message:String(message||'').slice(0,200),stack:String(extra.stack||'').slice(0,900),url:String(extra.url||location.pathname).slice(0,200),src:SRC};
     save();send(key,event);
   }catch{}
 }
 function installErrorHooks(){
  if(installErrorHooks.done)return;installErrorHooks.done=true;
  window.addEventListener('error',e=>error('js',e.message||'script error',{stack:e.error&&e.error.stack,url:e.filename}));
  window.addEventListener('unhandledrejection',e=>{const r=e.reason;error('promise',(r&&r.message)||String(r||'unhandled rejection'),{stack:r&&r.stack});});
 }
 // ---- 牌桌状态：全站匿名统计（公开接口）+ 本机个人战绩 ----
 const num=v=>Number.isFinite(+v)?+v:0;
 const fmt=v=>num(v).toLocaleString('zh-CN');
 function clockOf(v){try{const d=new Date(v);return Number.isFinite(d.getTime())?String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'):'';}catch{return '';}}
 let statsCache=null,statsAt=0,fetching=null;const STATS_CACHE_MS=5*60*1000;
 function barsHTML(hours){
  const list=Array.isArray(hours)?hours.map(num):[];
  const max=Math.max(1,...list);
  return Array.from({length:24},(_,i)=>{
   const v=list[i]||0;
   const h=v?Math.max(10,Math.round(v/max*100)):4;
   return `<i style="height:${h}%" title="${i} 点 ${v} 局"></i>`;
  }).join('');
 }
 function paint(x){
  const line=document.querySelector('[data-today-line]');
  if(line&&line.isConnected){
   if(x){
    const t=num(x.todayStarted);
    line.textContent=(t>0?`今日 ${fmt(t)} 局 · `:'')+`累计 ${fmt(x.started)} 局`;
    line.title='全站匿名统计（设备数不等于人数），每30分钟生成一次快照';
   }else line.textContent='';
  }
  const card=document.querySelector('[data-usage-card]');
  if(card&&card.isConnected&&x){
   const p=data.personal||{};
   const rate=p.games>0?Math.round(p.wins/p.games*100):0;
   const you=p.games>0?`<div class="usage-you"><span>你</span>${p.todayGames>0?`今天第 ${fmt(p.todayGames)} 局 · `:''}共 ${fmt(p.games)} 局 · 胜率 ${rate}% · 双上 ${fmt(p.dbl)} 次</div>`:'';
   const updated=clockOf(x.asOf);
   const t=num(x.todayStarted);
   const row=t>0
    ?`<div class="usage-row"><b>${fmt(t)}</b><span>今日局数</span><b>${fmt(x.started)}</b><span>累计局数</span><b>${fmt(x.todayPlayers)}</b><span>今日设备</span></div>`
    :`<div class="usage-row"><b>${fmt(x.started)}</b><span>累计局数</span></div>`;
   const rhythm=t>0
    ?`<div class="usage-bars" aria-hidden="true">${barsHTML(x.hourlyFinished)}</div><p class="subtle">今日每小时结束局数 · 设备数不等于真人数 · 每30分钟更新${updated?'（更新于 '+updated+'）':''}</p>`
    :`<p class="subtle">今天还没有对局 · 设备数不等于真人数 · 每30分钟更新${updated?'（更新于 '+updated+'）':''}</p>`;
   card.innerHTML=`<div class="usage-title">牌桌状态</div>
${row}
${rhythm}${you}`;
  }
  const old=document.querySelector('[data-usage-stats]');
  if(old&&old.isConnected&&x){
   const extra=(x.win||x.loss)?` · 胜 ${fmt(x.win)} / 负 ${fmt(x.loss)}${x.doubleUp?` · 双上 ${fmt(x.doubleUp)}`:''}`:'';
   old.textContent=`${x.partial?'至少 ':''}${fmt(x.players)} 个参与设备 · 开始 ${fmt(x.started)} 局 · 完成 ${fmt(x.finished)} 局${extra}。自新版上线起统计，每30分钟更新；设备数不等于真人数。`;
  }
 }
 async function refresh(){
  if(location.protocol==='file:'){
   const p=data.personal,card=document.querySelector('[data-usage-card]');
   if(card)card.innerHTML='<div class="usage-title">本机试玩 · 电脑策略 9.2</div><div class="usage-you">今日 '+num(p.todayGames)+' 局 · 累计 '+num(p.games)+' 局 · 胜 '+num(p.wins)+' 局</div>';
   return;
  }
  for(const [key,event]of Object.entries(data.events).filter(([,x])=>!x.sent).slice(-3))send(key,event);
  if(statsCache)paint(statsCache);
  if(statsCache&&Date.now()-statsAt<STATS_CACHE_MS)return;
  if(fetching)return fetching;
  fetching=(async()=>{
   try{
    const r=await fetch(base+'/metrics',{signal:AbortSignal.timeout(20000)});
    const x=await r.json();
    if(!r.ok||!x||typeof x.started!=='number')throw Error();
    statsCache=x;statsAt=Date.now();paint(x);
   }catch(e){
    const card=document.querySelector('[data-usage-card]');
    if(card&&card.isConnected&&!statsCache)card.innerHTML='<p class="subtle">暂时读不到牌桌数据，打牌不受影响。</p>';
   }finally{fetching=null;}
  })();
  return fetching;
 }
 installErrorHooks();
 root.GuandanMetrics={track,result,error,refresh};
 // 统计只在玩家打开菜单/统计面板时读取（见 app.js 的 settingsModal）；不再轮询。
})(globalThis);
