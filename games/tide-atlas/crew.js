import {escapeHTML as esc} from './map.js';
const $=id=>document.getElementById(id);
const activity={claim:'命名地标',note:'留下题签',edit:'修改题签',stamp:'到访盖章',light:'为灯塔添灯',land:'登陆潮岛',fence:'筑起木篱',poem:'发表诗作',music:'发表乐曲',art:'发表画作',build:'建成建筑',buy:'购买建筑',offer:'挂牌建筑',withdraw:'撤下建筑挂牌',workBuy:'收藏作品'};

export function setupCrew({current,page,request,open,badge,go,title,mark,mail}){
  let online=null,recent=null,tab='online',last=null,pending=false,timer,started=0;
  let recentTicket=0,error='',recentError='';
  const button=$('crew-button');
  const dialogVisible=()=>$('modal').open && !!$('crew-list');
  const identity=s=>s && [s.key,s.volume,s.tile,s.badge].join('/');
  function draw(){
    button.disabled=!current();
    $('crew-count').textContent=online?online.total+' 人在线':error?'连接中断':'查看玩家';

    if(!dialogVisible())return;
    const live=tab==='online',data=live?online:recent,issue=live?error:recentError;
    const list=$('crew-list'),status=$('crew-info');
    const people=data?.[live?'online':'recent'] || [];
    status.textContent=issue || (!data?'正在读取…':live?'本卷 '+data.total+' 人在线，包含你。超过一分钟未连接会移出。':
      data.total?'过去 24 小时，本卷有 '+data.total+' 位玩家留下公开行动。':'过去 24 小时，本卷还没有公开行动。');
    if(data && data.total>people.length)status.textContent+=' 显示最近 '+people.length+' 位。';
    const markup=people.map(p=>{
      const place=title(p.tile);
      const age=live?0:Math.max(0,Math.floor((data.now-p.at)/60000));
      const when=age>=60?Math.floor(age/60)+' 小时前':age?age+' 分钟前':'刚刚';
      const detail=live?'正在看 '+(place || p.tile):when+' · '+(activity[p.kind] || '参与活动');
      return '<li><div><strong>'+esc(p.name)+'</strong>'+badge(p.badge)+(p.mine?' <small>我</small>':'')+
        '<span class="crew-detail">'+esc(detail)+'</span></div>'+(place?'<button class="tool" data-follow="'+esc(p.tile)+'" aria-label="前往 '+esc(p.tile+' '+place)+'">'+esc(p.tile)+' ↗</button>':'<small>航点已退潮</small>')+(!p.mine && p.address?'<button class="tool" data-contact="'+esc(p.address)+'">联系</button>':'')+'</li>';
    }).join('');
    if(list.crewMarkup!==markup){
      const focused=document.activeElement?.dataset.follow;
      list.innerHTML=markup;list.crewMarkup=markup;
      if(focused)Array.from(list.querySelectorAll('button')).find(b=>b.dataset.follow===focused)?.focus({preventScroll:true});
    }
  }
  async function loadRecent(){
    const s=current();if(!s)return;
    const ticket=++recentTicket;
    try{
      const result=await request(s.volume,s.key,null,{view:'crew'});
      if(ticket!==recentTicket || current()?.volume!==s.volume || current()?.key!==s.key)return;
      recent=result;recentError='';
    }catch{if(ticket!==recentTicket)return;recent=null;recentError='活跃记录暂时无法读取。';}
    draw();
  }
  function schedule(delay=0){
    clearTimeout(timer);
    if(current() && !document.hidden)timer=setTimeout(pulse,delay);
  }
  async function pulse(){
    const s=current();
    if(!s || document.hidden || pending)return;
    const ticket=mail.ticket();
    last=s;pending=true;started=Date.now();
    try{
      const result=await request(null,s.key,{kind:'presence',page,volume:s.volume,tile:s.tile});
      if(identity(current())===identity(s) && !document.hidden){
        online=result;mail.unread(result.unread,ticket);error='';mark(result.positions);draw();
      }
    }catch{
      if(identity(current())===identity(s)){online=null;error='在线名单暂时无法读取。';mark([]);draw();}
    }finally{
      pending=false;
      if(dialogVisible() && tab==='recent')loadRecent();
      schedule(identity(current())===identity(s)?15000:Math.max(0,1000-(Date.now()-started)));
    }
  }
  function changed(){
    const s=current();
    if(!s){last=null;clearTimeout(timer);++recentTicket;}
    if(!s || last?.key!==s.key)mail.unread(0);
    if(!s || last?.volume!==s.volume || last?.key!==s.key){
      online=null;recent=null;error='';recentError='';mark([]);draw();
    }
    if(identity(s)!==identity(last))schedule(Math.max(0,1000-(Date.now()-started)));
  }
  function panel(){
    open('群岛航行簿','<h2>岛上玩家</h2><div class="mode-tabs"><button id="crew-online" aria-pressed="'+(tab==='online')+'">同卷在线</button><button id="crew-recent" aria-pressed="'+(tab==='recent')+'">近 24 小时活跃</button></div>'+
      '<p id="crew-info" role="status"></p><ul class="crew-list" id="crew-list"></ul><button class="tool" id="crew-refresh">刷新名单</button>');
    $('crew-online').onclick=()=>{tab='online';panel();};
    $('crew-recent').onclick=()=>{tab='recent';panel();};
    $('crew-list').onclick=e=>{const b=e.target.closest('[data-follow]');if(b)go(b.dataset.follow);
      const address=e.target.closest('[data-contact]')?.dataset.contact;
      const person=address && (tab==='online'?online?.online:recent?.recent)?.find(p=>p.address===address);
      if(person)mail.compose(person);};
    const refresh=()=>{if(tab==='recent')loadRecent();else schedule();};
    $('crew-refresh').onclick=refresh;draw();refresh();
  }
  button.onclick=()=>{tab='online';panel();};
  document.addEventListener('visibilitychange',()=>{
    clearTimeout(timer);
    if(document.hidden){online=null;mark([]);draw();}else schedule();
  });
  window.addEventListener('pageshow',()=>schedule());
  window.addEventListener('pagehide',()=>clearTimeout(timer));
  return changed;
}
