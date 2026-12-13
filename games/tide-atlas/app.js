import {suggestions,destination,localVoyage,grouped,newsCard,islandPanel} from './voyage.js';
import {visibleChart,chartName,terrainNames,DAILY_INK,BEACON_GOAL} from './charts.js';
import {checkText,charCount} from './wording.js';
import {setupMail} from './mail.js';
import {setupCrew} from './crew.js';
import {openStudio,openGallery,openExhibit,stopMusic} from './studio.js';
import {openBuild,openProperty,openMarket,openRanking,professions} from './harbor.js';
import {blueprints,rewards,disciplines} from './crafts.js';
import {renderMap,landscape,point,escapeHTML as esc} from './map.js';

const $ = s=>document.getElementById(s);
const numberLabel=n=>n?'#'+String(n).padStart(5,'0'):'';
const badge=n=>n?'<span class="badge-no" aria-label="护照编号 '+n+'">'+numberLabel(n)+'</span>':'';
function formText(field,input){
  const result=checkText(field,input.value);
  if(result.error){$('form-error').textContent=result.error;input.focus();}
  return result;
}
const api='/api/tide-atlas/world', prefix='tide-atlas.v1.';
const randomHex = ()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
let storage;
try { storage=window.localStorage; storage.setItem(prefix+'probe','1'); storage.removeItem(prefix+'probe'); } catch { storage=null; }
let key=storage?.getItem(prefix+'key');
if (!key || !/^[a-f0-9]{32}$/.test(key)) { key=randomHex(); storage?.setItem(prefix+'key',key); }
const guestName = '绘图员'+randomHex().slice(0,4).toUpperCase();
const getName=()=>storage?.getItem(prefix+'name') || guestName;
const loadPending=()=>{
  try { return local.read('pending')||JSON.parse(storage?.getItem(prefix+'pending') || 'null'); } catch { return null; }
};
let local=localVoyage(storage,key);
const url=new URL(location.href);
const shared=url.searchParams.get('tile');
const resumeAt=shared||url.searchParams.has('volume')?null:local.read('last');
let guided=!shared&&!resumeAt&&!local.read('free'),started=false,noticeTimer,travel=0;
let volume=url.searchParams.has('volume') ? Number(url.searchParams.get('volume')) : resumeAt?.volume??null;
let selected=url.searchParams.get('tile') || 'F04', state=null, busy=false, serial=0, expanded=false, connected=false;
let selectedEvent=url.searchParams.get('event');
let world3d=null,mapZoom=false;
let pending=loadPending();
let companions=[], courseState=null;
const narrow=matchMedia('(max-width:680px)');
function fitHeader(){
  const wallet=document.querySelector('.purse');
  if(narrow.matches)document.querySelector('.map-head').prepend(wallet);
  else document.querySelector('.intro').append(wallet);
}
fitHeader();narrow.addEventListener('change',fitHeader);
function tileTitle(id){
  if(!state)return '';
  const t=visibleChart(state).find(x=>x.id===id);
  return t?(state.places[id]?.title || t.event?.title || t.beacon || terrainNames[t.terrain]):'';
}
function markCrew(positions){
  companions=positions;
  const groups=new Map(positions.map(p=>[p.tile,p.count]));
  world3d?.visitors(groups);
  const layer=$('flat-crew');
  if(layer && state){
    layer.innerHTML=visibleChart(state).filter(t=>groups.has(t.id)).map(t=>{
      const {x,y}=point(t);
      return '<g data-crew-tile="'+t.id+'" role="button" tabindex="0" aria-label="联系 '+t.id+' 的 '+groups.get(t.id)+' 位岛友" transform="translate('+(x+15)+' '+(y-14)+')"><circle class="pin-hit" r="17"/><circle r="9"/><text y="3.7">'+groups.get(t.id)+'</text></g>';
    }).join('');
  }
  const here=groups.get(selected) || 0;
  $('crew-here').textContent=here?'联系这里的 '+here+' 位岛友 ›':'';
  $('crew-here').hidden=!here;
}
function updateCourse(tiles){
  const select=$('course');
  if(courseState!==state){
    const groups=['灯塔和潮岛','已命名地标','无主地块'].map(label=>Object.assign(document.createElement('optgroup'),{label}));
    for(const t of tiles){
      const owned=state.places[t.id]?.title,group=t.event || t.beacon?0:owned?1:2;
      groups[group].append(new Option(t.id+' · '+(t.event?.title||t.beacon||owned||terrainNames[t.terrain]),t.id));
    }
    select.replaceChildren(...groups.filter(g=>g.childElementCount));courseState=state;
  }
  select.value=selected;select.disabled=false;
}
$('course').onchange=e=>focusTile(e.target.value);
const currentCrew=()=>state && connected?{key,volume:state.volume,tile:selected,badge:state.me.badge}:null;
const mail=setupMail({current:currentCrew,request,open:openDialog,badge,randomHex});
const crewChanged=setupCrew({
  page:randomHex(),current:currentCrew,mail,
  request,open:openDialog,badge,title:tileTitle,mark:markCrew,
  go:id=>{if(!tileTitle(id))return;modal.close();focusTile(id);$('map-stage').scrollIntoView({block:'center'});}
});
$('crew-here').onclick=()=>mail.atTile(selected);
$('map-stage').addEventListener('click',e=>{
  const pin=e.target.closest('[data-crew-tile]');if(pin)mail.atTile(pin.dataset.crewTile);
});
$('map-stage').addEventListener('flat-map',()=>{world3d=null;$('reset-view').hidden=true;mapZoom=false;$('zoom').textContent='放大海图';});
import('./world3d.js').then(({createWorld})=>{
  try{
    world3d=createWorld($('map-stage'),id=>focusTile(id));
    $('map-stage').querySelector('.map-pin').hidden=false;$('reset-view').hidden=false;
    if(state){world3d.update(state,selected);markCrew(companions);}
  }catch{world3d=null;$('map-stage').classList.remove('live-3d');}
}).catch(()=>{});
const modal=$('modal');
function notice(message='',retry=false) {
  clearTimeout(noticeTimer);
  if(message&&!retry&&connected)noticeTimer=setTimeout(()=>notice(),3600);
  const box=$('status');box.classList.toggle('retry',retry);box.textContent=message;box.hidden=!message;
  if (retry) {box.append(' ');const b=document.createElement('button');b.className='tool';b.textContent='重试上次行动';b.onclick=()=>commit(pending);box.append(b);}
}
function stableNotice(){
  if(pending) notice('有一条行动尚待服务器确认。',true);
  else if(!storage) notice('浏览器未允许本地存储。首次行动后，请在航海护照中保存密钥。');
}
function openDialog(tag,body) {
  stopMusic();
  $('modal-tag').textContent=tag;$('modal-body').innerHTML=body;
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
}
$('close').onclick=()=>modal.close();
modal.addEventListener('close',stopMusic);
modal.onclick=e=>{if(e.target===modal && (e.clientX<modal.getBoundingClientRect().left || e.clientX>modal.getBoundingClientRect().right || e.clientY<modal.getBoundingClientRect().top || e.clientY>modal.getBoundingClientRect().bottom))modal.close();};
async function request(volumeValue,cred=key,action=null,query={}) {
  const endpoint=new URL(api,location.origin);
  if(volumeValue!=null) endpoint.searchParams.set('volume',volumeValue);
  for(const [name,value] of Object.entries(query))if(value!=null)endpoint.searchParams.set(name,value);
  const headers={Authorization:'Bearer '+cred};
  const opts={headers,method:action?'POST':'GET',cache:'no-store',signal:AbortSignal.timeout(13000)};
  if(action){headers['Content-Type']='application/json';opts.body=JSON.stringify(action);}
  let res,data;
  try {res=await fetch(endpoint,opts);data=await res.json();} catch {throw Error('海图暂时无法连接，请检查网络后重试。');}
  if(!res.ok){const error=Error(data.error || '海图请求失败。');error.status=res.status;throw error;}
  return data;
}
function syncUrl() {
  const u=new URL(location.href);u.searchParams.set('volume',state.volume);u.searchParams.set('tile',selected);
  selectedEvent=state.tides?.events.find(i=>i.tile===selected)?.id || null;
  if(selectedEvent)u.searchParams.set('event',selectedEvent);else u.searchParams.delete('event');
  history.replaceState(null,'',u);
  local.write('last',{tile:selected,volume:state.volume,event:selectedEvent});
}
function focusTile(id,move=false) {
  if(!state || !visibleChart(state).some(t=>t.id===id))return;
  guided=false;$('receipt').hidden=true;
  selected=id;paint();syncUrl();
  if(move) $('chart').querySelector('[tabindex="0"]')?.focus({preventScroll:true});
  if($('map-wrap').classList.contains('zoomed')) centerSelection();
}
function centerSelection(){
  const tile=visibleChart(state).find(t=>t.id===selected),wrapper=$('map-wrap');
  if(tile)wrapper.scrollLeft=point(tile).x/788*$('chart').getBoundingClientRect().width-wrapper.clientWidth/2;
}
function paint(){
  if(!state)return;
  const tiles=visibleChart(state);
  const tide=state.tides;
  if(tide){
    $('tide-strip').hidden=false;
    $('tide-strip').innerHTML='<strong>'+esc(tide.label)+'</strong><span>'+esc(tide.description)+'</span>'+
      (tide.events.length?tide.events.map(i=>'<button data-jump="'+esc(i.tile)+'">'+esc(i.title)+' · 登岛</button>').join(''):'<span>下次周末潮岛 · '+esc(tide.nextWeekend.slice(5))+'</span>');
  }
  let t=tiles.find(x=>x.id===selected);
  if(!t){t=tiles.find(x=>!x.beacon && !state.places[x.id]?.title) || tiles[0];selected=t.id;}
  const info=state.places[selected] || {}, claimed=Object.values(state.places).filter(p=>p.title).length;
  $('volume').textContent='海图卷 '+String(state.volume).padStart(2,'0');$('chart-name').textContent=chartName(state.volume);
  document.querySelector('.mobile-brand').textContent=chartName(state.volume);
  $('previous').hidden=state.volume===1;$('next').hidden=state.volume>=state.latest;
  $('previous').disabled=busy;$('next').disabled=busy;
  $('survey').textContent=claimed+' / '+state.capacity+' 地块已命名';
  $('drops').innerHTML='◆ '.repeat(state.me.ink)+'<span class="empty">'+'◇ '.repeat(DAILY_INK-state.me.ink)+'</span>';
  $('ink-count').textContent=state.me.ink+' / '+DAILY_INK+' 滴 · 零点补满';
  const hadFocus=$('chart').contains(document.activeElement);
  renderMap($('chart'),state,selected);
  world3d?.update(state,selected);
  markCrew(companions);updateCourse(tiles);crewChanged();
  if(hadFocus)$('chart').querySelector('[tabindex="0"]')?.focus({preventScroll:true});
  $('landscape').innerHTML=landscape(t.terrain);$('coord').textContent=t.id;
  $('place-title').textContent=t.event?.title || info.title || t.beacon || ('无名'+terrainNames[t.terrain]);
  let action='claim', label='圈地并命名', help='这块'+terrainNames[t.terrain]+'还没有名字。圈地消耗 1 滴墨。';
  if(t.event){
    const i=t.event;
    action=i.mine?'':'land';label=i.mine?'纪念章已收入护照':'登岛领取'+i.stamp;
    help=i.start.slice(5)+' 至 '+i.end.slice(5)+' 开放（北京时间），已有 '+i.visitors+' 位绘图员登岛。'+(i.stage==='market'?'潮汐集市已开张。':i.stage==='camp'?'营地已搭起，再来 '+(6-i.visitors)+' 人开市。':'再来 '+(3-i.visitors)+' 人搭起营地。');
  }else if(t.beacon){
    action='light';label='为灯塔添灯';help=(info.visits || 0)+' / '+BEACON_GOAL+' 位绘图员已添灯，添灯不耗墨。';
    if((info.visits||0)>=BEACON_GOAL){action='';label='灯塔已经点亮';}
    else if(info.visited){action='';label='你已添灯，等待同行者';}
  } else if(info.title){
    action='stamp';label='留下到访印章';help=terrainNames[t.terrain]+' · '+info.owner+' '+numberLabel(info.badge)+' 命名 · '+(info.visits||0)+' 枚到访章';
    if(info.mine){action='';label='我的领地';}else if(info.visited){action='';label='你已在此盖章';}
  } else if(!state.me.ink){action='';label='今日墨水已用完';}
  const building=state.buildings?.[selected];
  const exhibit=state.exhibits?.[selected];
  const names=state.relay?.[selected]||[];
  const n=info.visits||0;
  $('relay').hidden=!t.beacon;
  if(t.beacon){
    $('relay').innerHTML='<div class="light-steps" aria-label="已添灯 '+n+' / 3">'+[1,2,3].map(i=>'<i class="'+(n>=i?'on':'')+'"></i>').join('')+'</div>'+
      (names.length?'<div class="keepers">'+names.map(x=>'<span>'+esc(x.name)+badge(x.badge)+'</span>').join('')+'</div>':'');
    help=n===BEACON_GOAL?'三人已点亮这座灯塔。':info.visited?'你已添灯，再邀 '+(3-n)+' 位岛友接力。':'还差 '+(3-n)+' 人点亮，不耗墨。';
    if(n===2&&action)$('place-title').textContent=t.beacon+'，只差你这一盏';
  }
  if(action==='claim')label='圈地命名 · 1 滴墨　+8 金币';
  if(action==='light')label=(n===2?'添上最后一盏灯':'为灯塔添灯')+'　+4 金币';
  if(action==='land'||action==='stamp')label+='　+'+rewards[action]+' 金币';
  if(!action){
    if(t.event){action='swap';label='已领纪念章 · 去下一站';}
    else if(building){action='build';label=building.mine?'管理我的建筑':'查看这栋建筑';}
    else if(info.mine&&state.economy.mine.balance>=blueprints.cottage.cost){action='build';label='建海岸小屋 · 6 金币';}
    else if(t.beacon&&n<BEACON_GOAL){action='share';label='邀请岛友来添灯';}
    else if(exhibit){action='exhibit';label=({poem:'读',music:'听',art:'看'})[exhibit.kind]+'《'+exhibit.title+'》';}
    else if(info.notes){action='book';label='翻看这里的题签 · '+info.notes;}
    else if(!t.beacon&&!info.title&&!state.me.ink){action='swap';help='今日墨水用完，零点补满。';label='去看看不耗墨的航点';}
    else {action='studio';label='在这里留下第一件作品';}
  }
  if(!connected)label='等待重新连接';
  $('mission').hidden=false;
  $('mission').textContent=(state.latest>1?'卷 '+state.volume+' / ':'')+selected+' · '+(t.beacon?'守灯接力 '+n+'/3':t.event?'限时潮岛':info.mine?'我的领地':info.visited?'已盖章':info.title?'拜访岛友':'无主地')+(guided?'　今日推荐':'');
  $('choose').hidden=!guided;

  $('local-art').hidden=!exhibit;
  $('local-art').textContent=exhibit?.count===1?({poem:'读诗',music:'听曲',art:'看画'})[exhibit.kind]:'此处作品 · '+(exhibit?.count||0);
  if(action==='exhibit'&&exhibit?.count===1)$('local-art').hidden=true;
  $('share').textContent=info.mine?'邀请朋友盖章':t.beacon&&n<3?'邀请添灯':'邀请岛友';
  const important=state.me.claims||state.economy.mine.transfers?.length;
  $('backup').hidden=!important||!!local.read('backed');
  $('home').disabled=busy||!connected;
  paintNews();
  if(building)help+=' · '+blueprints[building.style].name+'（业主 '+building.owner+'）';
  if(info.fenced)help+=' · 已筑篱';
  $('balance').textContent=state.economy?.mine.balance ?? 0;
  for(const id of ['wealth','property-market','gallery','studio','build'])$(id).disabled=!state.economy || busy || !connected;
  $('build').textContent=building?(building.mine?'管理建筑':'查看建筑'):'建筑工坊';
  $('fence').hidden=!info.mine;$('fence').disabled=!!info.fenced || busy || !connected || !!pending || (state.economy?.mine.balance??0)<rewards.fence;
  $('fence').textContent=info.fenced?'篱笆已围好':'筑起木篱 · '+rewards.fence+' 金币';
  $('place-info').textContent=help;$('action').textContent=label;$('action').dataset.action=action;
  $('action').disabled=!action || busy || !connected || !!pending;$('share').hidden=false;
  $('share').hidden=action==='share';
  $('notebook').hidden=!!t.event||action==='book'||(!t.beacon&&!info.title);
  $('notebook').textContent=t.beacon||info.title?'地标题签 · '+(info.notes || 0):'去灯塔写题签';
  const towers=tiles.filter(x=>x.beacon);
  const lit=towers.filter(x=>(state.places[x.id]?.visits || 0)>=BEACON_GOAL).length;
  $('lit').textContent=lit+' / '+towers.length;
  $('beacons').innerHTML=towers.map(x=>{const n=state.places[x.id]?.visits || 0;return '<button data-jump="'+x.id+'" class="'+(n>=BEACON_GOAL?'done':'')+'" title="'+esc(x.beacon)+'">'+esc(x.beacon.slice(0,2))+' '+n+'/3</button>';}).join('');
  const list=expanded?state.feed:state.feed.slice(0,3);
  $('events').innerHTML=list.length?list.map(e=>{
    const date=new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Shanghai'}).format(e.at);
    const action={workBuy:'收藏了作品 · ',build:'建成了房屋 · ',offer:'挂牌出售建筑 · ',withdraw:'撤下建筑挂牌 · ',buy:'购入了建筑 · ',fence:'筑起篱笆 · ',poem:'发表诗作 · ',music:'发表乐曲 · ',art:'展出画作 · ',claim:'命名了',stamp:'到访了',light:'为灯塔添灯 · ',note:'在此题签 · '}[e.kind];
    const work=e.work||(Object.hasOwn(disciplines,e.kind)?e.seq:null);
    return '<button class="event" '+(work?'data-work="'+work+'" ':'')+(e.kind==='note'?'data-note="'+e.seq+'" ':'')+(['buy','build','offer','withdraw'].includes(e.kind)?'data-building="1" ':'')+(e.kind==='note'?'data-book="true" ':'')+'data-jump="'+esc(e.tile)+'"><small>'+esc(date)+' · '+esc(e.tile)+'</small><span>'+esc(e.name)+badge(e.badge)+' '+esc(action+' '+e.title)+'</span></button>';
  }).join(''):'<p class="empty-log">本卷还没有航行记录。选一块无主地，留下第一笔。</p>';
  if(state.feed.length>3)$('events').insertAdjacentHTML('beforeend','<button class="more-log" id="more-log">'+(expanded?'收起记录':'查看最近 '+state.feed.length+' 条记录')+'</button>');
}
async function refresh(target=volume,manual=false) {
  if(busy)return;
  const ticket=++serial;
  try {
    const result=await request(target);
    if(ticket!==serial || busy)return;
    const previousTide=selectedEvent;
    const recovered=!connected;connected=true;state=result;volume=result.volume;
    const receded=previousTide && !result.tides?.events.some(i=>i.tile===selected && i.id===previousTide);
    if(!started){
      selected=destination(state,shared,resumeAt);
      started=true;
    }
    if(receded || !visibleChart(state).some(t=>t.id===selected)){
      selected=suggestions(state)[0];guided=true;
    }
    if(manual)$('receipt').hidden=true;
    if(manual || recovered)notice(manual?'海图已刷新。':'');stableNotice();paint();syncUrl();
    if(receded)notice('这一期潮岛已经退潮。领取过的纪念章仍在航海护照中。');
  } catch(e){
    if(ticket!==serial || busy)return;
    if(e.status===404 && target!==null){volume=null;selected='F04';await refresh(null);notice('这个海图卷尚未开启，已打开当前海图。');return;}
    connected=false;paint();notice(e.message+(state?' 当前显示上次读到的海图。':''),!!pending);
  }
}
$('chart').addEventListener('click',e=>{const id=e.target.closest('[data-tile]')?.dataset.tile;if(id)focusTile(id);});
$('chart').addEventListener('keydown',e=>{
  const pin=e.target.closest('[data-crew-tile]');
  if(pin && ['Enter',' '].includes(e.key)){e.preventDefault();mail.atTile(pin.dataset.crewTile);return;}
  if(!state || !['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter',' '].includes(e.key))return;
  e.preventDefault();
  if(['Enter',' '].includes(e.key)){if(!$('action').disabled)$('action').focus();return;}
  const tiles=visibleChart(state),origin=point(tiles.find(t=>t.id===selected));
  const [dx,dy]=({ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]})[e.key];
  const next=tiles.map(t=>{const p=point(t),x=p.x-origin.x,y=p.y-origin.y;return {t,forward:x*dx+y*dy,cross:Math.abs(x*dy-y*dx)};})
    .filter(c=>c.forward>1 && c.cross<=c.forward).sort((a,b)=>(a.forward+a.cross*2)-(b.forward+b.cross*2))[0];
  if(next)focusTile(next.t.id,true);
});
document.addEventListener('click',e=>{const jump=e.target.closest('[data-jump]');if(jump)goTo({volume,tile:jump.dataset.jump,work:Number(jump.dataset.work),note:Number(jump.dataset.note),building:jump.dataset.building});
  if(e.target.id==='more-log'){expanded=!expanded;paint();}});
$('previous').onclick=()=>refresh(state.volume-1,true);$('next').onclick=()=>refresh(state.volume+1,true);
$('reset-view').onclick=()=>{mapZoom=false;world3d?.reset();$('zoom').textContent='放大海图';$('zoom').setAttribute('aria-pressed','false');};
$('zoom').onclick=()=>{if(world3d){mapZoom=!mapZoom;world3d.zoom(mapZoom);$('zoom').textContent=mapZoom?'缩小海图':'放大海图';$('zoom').setAttribute('aria-pressed',String(mapZoom));return;}const enabled=$('map-wrap').classList.toggle('zoomed');$('zoom').textContent=enabled?'缩小海图':'放大海图';$('zoom').setAttribute('aria-pressed',String(enabled));if(enabled&&state)centerSelection();};
$('refresh').onclick=()=>refresh(volume,true);
$('guide').onclick=()=>openDialog('航海手册','<h2>下一位航海者会看见你</h2><ul><li><b>圈地。</b>点选一块无主地，花一滴墨给它命名。每位绘图员每天三滴墨，北京时间零点补满。</li><li><b>拜访。</b>在别人的地标上盖章，每人每处一次，不耗墨。点「邀请朋友盖章」把这个航点发给同学，大家可以在不同时间来访。这是一张公开海图，请勿写入私人信息。</li><li><b>题签。</b>每本护照可给每个地标留一张署名题签，写别名、到访、祝福或个人观点，不耗墨。点「地标题签」可以翻看或修改自己的留言，署名旁的编号用于区分同名护照。</li><li><b>守灯。</b>三个人在同一座古灯塔各添一盏灯，灯塔即永久点亮。点「群岛守灯人」中的灯塔名可以定位。</li><li><b>金币。</b>参与圈地、盖章、添灯和登岛即可积累金币，点「金币」查看余额排名及交易收支。</li><li><b>创作与建设。</b>在常设地块发表诗、曲、画，或在自己的领地上筑篱、建房。建筑和作品都可到群岛集市挂牌、买入和转售。作品永久保留原作者署名。</li><li><b>新海图。</b>所有无主地命名后，下一卷自动开启。旧卷仍可拜访、盖章和添灯。</li><li><b>潮岛。</b>群岛随四季换景；周末和节日有临时浮岛。在开放期登岛即可获当期纪念章，三位不同绘图员登岛会扎起营地，六位开集市。退潮后可在护照中翻看纪念章。</li><li><b>换设备。</b>打开航海护照保存密钥，在另一台设备恢复。已发表作品和来信会同步，未发表的草稿只保存在原浏览器里。拿到密钥的人可使用这本护照。</li></ul>');
function askName(){
  return state.me.known?'':'<label for="nickname">绘图员署名</label><input id="nickname" placeholder="最多 16 字，可重名" value="'+esc(getName())+'" required autocomplete="off">';
}
function openAction(){
  const kind=$('action').dataset.action;if(!kind || busy || pending)return;
  const more={build:()=>$('build').click(),share:()=>$('share').click(),studio:()=>$('studio').click(),book:()=>openNotebook(),
    swap:nextStop,exhibit:()=>openExhibit(lifeContext(),state.exhibits[selected].seq)};
  if(more[kind])return more[kind]();
  const modalTitle={land:'在潮岛留下足迹',claim:'给这片土地起名',light:'为古灯塔添灯',stamp:'在这里盖个章'}[kind];
  const island=state.tides?.events.find(i=>i.tile===selected);
  const subtitle=kind==='land'?'登陆'+island.title+'，将当期的'+island.stamp+'收入航海护照。':kind==='claim'?'地名会永久写进这卷海图，消耗 1 滴墨。':'你的署名会出现在这卷海图的航行记录里。';
  const target=selected,atVolume=volume;
  openDialog('海图卷 '+String(volume).padStart(2,'0')+' · '+target,'<h2>'+modalTitle+'</h2><p>'+subtitle+'</p><form id="act-form">'+(kind==='claim'?'<label for="landname">地标名</label><input id="landname" placeholder="最多 32 字，可含逗号、冒号" required autocomplete="off">':'')+askName()+'<div role="alert" id="form-error" class="error"></div><button class="primary" type="submit">'+({land:'确认登岛',claim:'确认圈地 · 1 滴墨',stamp:'确认盖章',light:'确认添灯'}[kind])+'</button></form>');
  $('act-form').onsubmit=e=>{e.preventDefault();
    const place=kind==='claim'?formText('place',$('landname')):{text:''};
    if(place.error)return;
    const author=$('nickname')?formText('name',$('nickname')):{text:state.me.name};
    if(author.error)return;
    try{storage?.setItem(prefix+'name',author.text);}catch{}
    commit({volume:atVolume,tile:target,kind,title:place.text,name:author.text,event:island?.id,request:randomHex()});};
  ($('landname') || $('nickname') || $('act-form').querySelector('button')).focus();
}
$('action').onclick=openAction;
async function commit(command){
  if(busy || !command)return;
  busy=true;++serial;pending=command;local.write('pending',command);
  modal.close();$('receipt').hidden=true;notice('正在将行动写入海图…');paint();
  try{
    const {draftRevision,...payload}=command;
    const result=await request(null,key,payload);
    state=result;volume=result.volume;selected=command.tile;connected=true;pending=null;
    let message={workOffer:'作品已挂牌。',workWithdraw:'作品已撤牌，仍在你的收藏中。',workBuy:'成交。作品已收入「我的收藏」。',build:'建筑已竣工。点「管理建筑」可以挂牌。',offer:'建筑已挂牌，其他玩家可以在集市购买。',withdraw:'建筑已撤牌。',buy:'成交。金币已付给卖家，建筑已登记在你的名下。',fence:'木篱已筑好，相邻的同主围地会连成一片。',poem:'诗作已发表到群岛作品集。',music:'乐曲已发表，访客可以试听。',art:'画作已在群岛作品集展出。',edit:'修改已保存。其他玩家会看到新版题签。',land:'登岛成功，本期纪念章已收入航海护照。',claim:'地标已命名。复制航点，可以邀请朋友来盖第一枚章。',stamp:'到访印章已留下，地标主人下次上线就能看到。',light:'添灯成功，守灯进度已更新。',note:'题签已挂上。下一位来到这个地标的人可以翻到你的署名。'}[command.kind];
    if(command.kind==='light' && state.places[selected]?.visits===BEACON_GOAL)message='第三盏灯已送达，这座古灯塔亮起来了！';
    if(result.latest>command.volume && command.kind==='claim')message+=' 新一卷海图已开启。';
    if(draftRevision)local.clear(command,draftRevision);
    guided=false;
    const delta=result.delta;
    const intro={claim:'命名成功',stamp:'到访章已留下',land:'已领取纪念章',build:'建筑已竣工',light:state.places[selected]?.visits===3?'第三盏灯亮了！':'添灯成功',poem:'诗作已发表',art:'画作已展出',music:'乐曲已发表'};
    const money=(delta?'　'+(delta>0?'+':'')+delta+' 金币':'')+' · 余额 '+result.economy.mine.balance;
    $('receipt').textContent=(intro[command.kind]||message)+money;
    $('receipt').hidden=false;notice();syncUrl();bringIntoView($('receipt'));
  }catch(e){
    if(e.status>=400 && e.status<500){
      pending=null;busy=false;await refresh(command.volume);notice(e.message);
      if(e.status===412 && command.kind==='edit'){
        try{
          const latest=await request(command.volume,key,null,{tile:command.tile});
          if(latest.own)writeNote(command.tile,command.volume,latest.own,command.title);
        }catch{openDialog('未保存的草稿','<h2>你的修改</h2><p>请先复制草稿，重新连接后可再编辑。</p><div class="draft-compare">'+esc(command.title)+'</div>');}
      }
    }
    else {connected=false;notice('尚未确认行动是否写入。网络恢复后可安全重试。',true);}
  }finally{busy=false;if(!pending){if(local.read('pending')?.request===command.request)local.write('pending',null);try{storage?.removeItem(prefix+'pending');}catch{}}paint();}
}
async function copyOrReveal(value,description){
  try{await navigator.clipboard.writeText(value);return true;}catch{
    openDialog('复制', '<h2>'+esc(description)+'</h2><p>选中下方文字并复制。</p><code>'+esc(value)+'</code>');return false;
  }
}
$('share').onclick=async()=>{if(!state)return;const u=new URL(location.pathname,location.origin);u.searchParams.set('volume',volume);u.searchParams.set('tile',selected);
  if(selectedEvent)u.searchParams.set('event',selectedEvent);
  if(navigator.share){
    try{await navigator.share({title:'海龟群岛 · '+tileTitle(selected),text:'我在 '+selected+'「'+tileTitle(selected)+'」，一起来海龟群岛吧！',url:u.href});return;}
    catch(e){if(e.name==='AbortError')return;}
  }
  if(await copyOrReveal(u.href,'航点链接'))notice('航点链接已复制。朋友打开后会看到你选中的地块。');};
$('passport').onclick=()=>{
  if(!state){notice('接通海图后即可使用航海护照。');return;}
  const known=state.me.known;
  openDialog('航海护照','<h2>'+esc(known?state.me.name:getName())+badge(state.me.badge)+'</h2><p>'+state.me.claims+' 块领地 · '+state.me.stamps+' 次盖章和添灯</p><p>署名允许重复，旁边的编号由系统分配。此浏览器会记住护照；在其他设备恢复密钥后，也可以修改自己的留言。</p>'+
    (state.economy?'<p>金币 '+state.economy.mine.balance+' · '+(professions(state.economy.mine.counts).join('、') || '群岛新人')+'</p>':'')+
    (state.economy?'<button id="passport-collection" class="tool">我的收藏</button>':'')+
    (state.me.souvenirs?.length?'<details><summary>潮岛纪念章 · '+state.me.souvenirs.length+'</summary><ul class="souvenirs">'+state.me.souvenirs.map(i=>'<li>'+esc(i.stamp+' · '+i.title+' · '+i.event.slice(-10))+'</li>').join('')+'</ul></details>':'')+
    ('<details><summary>查看我的航海密钥</summary><p>请私下保存。持有密钥的人可以使用这本护照。</p><code>'+key.match(/.{4}/g).join('-')+'</code><button class="tool" id="copy-key">复制密钥</button></details>')+
    '<details><summary>恢复已有护照</summary><form id="restore"><label for="recovery">另一台设备的航海密钥</label><input id="recovery" autocapitalize="off" autocomplete="off" spellcheck="false" type="password" required><p>'+(known?'恢复后本机将切换护照，请先保存当前密钥。':'输入已在其他设备生效的密钥。')+'</p><div class="error" id="restore-error" role="alert"></div><button class="primary" type="submit">恢复护照</button></form></details>');
  if($('passport-collection'))$('passport-collection').onclick=()=>openGallery(lifeContext(),'owned');
  if($('copy-key'))$('copy-key').onclick=async()=>{if(await copyOrReveal(key.match(/.{4}/g).join('-'),'航海密钥')){$('copy-key').textContent='已复制';local.write('backed',true);$('backup').hidden=true;}};
  $('restore').onsubmit=async e=>{e.preventDefault();if(busy||pending){$('restore-error').textContent='请先完成上一次行动。';return;}
    const recovered=$('recovery').value.trim().toLowerCase().replace(/[\s-]/g,'');
    if(!/^[0-9a-f]{32}$/.test(recovered)){$('restore-error').textContent='请输入完整的 32 位密钥。';return;}
    const button=e.currentTarget.querySelector('button');button.disabled=true;
    try{const result=await request(volume,recovered);if(!result.me.known && !result.me.canRecover)throw Error('没有找到这本护照，请核对密钥。');
      ++serial;key=recovered;storage?.setItem(prefix+'key',key);storage?.setItem(prefix+'name',result.me.name);state=result;connected=true;
      local=localVoyage(storage,key);guided=false;$('receipt').hidden=true;
      modal.close();paint();syncUrl();if(result.news?.length){bringIntoView($('returning'));notice();}else notice(result.me.name?'护照已恢复，欢迎回来，'+result.me.name+'。':'护照已恢复，可以打开航海信箱了。');}
    catch(err){if($('restore-error'))$('restore-error').textContent=err.message;}
    finally{button.disabled=false;}
  };
};
document.addEventListener('visibilitychange',()=>{if(!document.hidden && !modal.open)refresh();});
window.addEventListener('online',()=>refresh());
window.addEventListener('storage',e=>{if(e.key===prefix+'key' && e.newValue!==key)location.reload();});
setInterval(()=>{if(!document.hidden && !modal.open)refresh();},45000);
refresh();

let notebookVersion=0;
function writeNote(target,atVolume,own=null,unsaved=null){
  const prompts={'起别名':'我叫这里「」','留个纪念':'到此一游。','送祝福':'愿世界和平。','聊个股':'我最近关注'};
  const header=own?'修改我的题签':'把一句话留在这里';
  const compare=unsaved===null?'':'<p class="error">另一台设备已保存新版。下方输入框保留了你的草稿，请核对后再保存。</p><div class="draft-compare"><b>另一台设备保存的文字</b><br>'+esc(own.text)+'</div>';
  openDialog('地标题签 · '+target,'<h2>'+header+'</h2>'+compare+
    '<div class="prompts">'+Object.keys(prompts).map(x=>'<button class="tool" data-prompt="'+x+'">'+x+'</button>').join('')+'</div>'+
    '<form id="note-form"><label for="note-text">我的留言</label><textarea id="note-text" rows="4" placeholder="我叫这里「等风来的地方」" required></textarea>'+
    '<div class="note-help"><span>支持标点、换行和表情</span><output id="note-count"></output></div>'+askName()+
    '<div id="form-error" class="error" role="alert"></div><button class="primary">'+(own?'保存修改':'挂上题签')+'</button></form>');
  const field=$('note-text');
  field.value=unsaved ?? own?.text ?? '';
  const count=()=>$('note-count').textContent=charCount(field.value.normalize('NFC').trim())+' / 120';
  field.oninput=count;count();
  for(const b of modal.querySelectorAll('[data-prompt]'))b.onclick=()=>{
    const phrase=prompts[b.dataset.prompt];
    if(field.value && !Object.values(prompts).includes(field.value)){field.focus();return;}
    field.value=phrase;count();field.focus();const caret=phrase.endsWith('」')?phrase.length-1:phrase.length;field.setSelectionRange(caret,caret);
  };
  $('note-form').onsubmit=e=>{
    e.preventDefault();
    const note=formText('note',field);if(note.error)return;
    const author=$('nickname')?formText('name',$('nickname')):{text:state.me.name};
    if(author.error)return;
    try{storage?.setItem(prefix+'name',author.text);}catch{}
    commit({kind:own?'edit':'note',seq:own?.seq,revision:own?.revision,volume:atVolume,tile:target,request:randomHex(),name:author.text,title:note.text});
  };
  field.focus();
}
async function openNotebook(note){
  if(!state)return;
  const target=selected,atVolume=state.volume,info=state.places[target]||{};
  const tile=visibleChart(state).find(t=>t.id===target);
  const title=info.title || tile.beacon;if(!title)return;
  const version=++notebookVersion;
  openDialog('地标题签 · '+target,'<h2>'+esc(title)+'</h2><p>同一处地标，各人眼里的名字和故事。</p><button id="write-note" class="primary" disabled>读取题签中…</button><div id="note-list" aria-live="polite"></div><button id="older-notes" class="tool" hidden>翻看更早的题签</button><p id="book-message" role="status"></p>'+
    (info.claimSeq?'<button class="report" data-report="'+info.claimSeq+'">举报地标名</button>':''));
  let own=null;
  $('write-note').onclick=()=>writeNote(target,atVolume,own);
  let before=null;
  async function load(){
    const more=$('older-notes');if(!more)return;more.disabled=true;
    try{
      const result=await request(atVolume,key,null,{tile:target,before});
      if(version!==notebookVersion || !modal.open || !$('note-list'))return;
      if(!before){
        own=result.own;
        const hidden=info.noted && !own;
        $('write-note').textContent=own?'修改我的题签':hidden?'你的题签已隐藏':'写我的题签';
        $('write-note').disabled=hidden || busy || !!pending || !connected;
      }
      if(!result.notes.length && !before)$('note-list').textContent='这里还没有题签。';
      for(const n of result.notes)$('note-list').insertAdjacentHTML('beforeend','<article class="note'+(note===n.seq?' from-news':'')+'"><p>'+esc(n.text)+'</p><div><small>'+esc(n.name)+badge(n.badge)+' · '+esc(new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric',timeZone:'Asia/Shanghai'}).format(n.at))+(n.revision?' · 已编辑':'')+'</small>'+
        (n.mine?'':('<button class="report" data-revision="'+n.revision+'" data-report="'+n.seq+'" '+(n.reported?'disabled':'')+'>'+(n.reported?'已举报':'举报')+'</button>'))+'</div></article>');
      if(note&&!before&&result.next&&!result.notes.some(n=>n.seq===note)){
        before=note+1;$('note-list').replaceChildren();return load();
      }
      if(note)document.querySelector('.from-news')?.scrollIntoView({block:'nearest'});
      before=result.next;more.hidden=!before;more.disabled=false;note=0;
      return true;
    }catch(e){if(version===notebookVersion && $('book-message')){$('book-message').textContent=e.message;more.hidden=false;more.disabled=false;more.textContent='重新读取题签';}}
  }
  $('older-notes').onclick=load;
  return load();
}
$('notebook').onclick=()=>{
  if(!state)return;
  const here=visibleChart(state).find(t=>t.id===selected);
  if(!here.beacon && !state.places[selected]?.title)focusTile(visibleChart(state).find(t=>t.beacon).id);
  openNotebook();
};
modal.addEventListener('click',async e=>{
  const button=e.target.closest('[data-report]');if(!button)return;
  button.disabled=true;
  try{
    await request(null,key,{kind:'report',seq:Number(button.dataset.report),revision:Number(button.dataset.revision || 0)});
    button.textContent='已举报';const msg=$('book-message') || $('gallery-info');if(msg)msg.textContent='已交给站点管理员复核。';
  }catch(err){button.disabled=false;const msg=$('book-message') || $('gallery-info');if(msg)msg.textContent=err.message;}
});

function lifeContext(){
  const at=volume,here=selected,permanent=!state.tides?.events.some(i=>i.tile===here);
  const send=command=>{if(busy||pending||!connected){notice('请先确认上次行动，并连接海图。',!!pending);return;}commit({...command,request:randomHex(),name:command.name || state.me.name || getName()});};
  return {local,randomHex,myBadge:state.me.badge,volume:at,tile:here,permanent,open:openDialog,badge,askName,name:()=>state.me.name || getName(),balance:state.economy.mine.balance,
    buildingMarket:()=>openMarket(lifeContext()),workMarket:()=>openGallery(lifeContext(),'listed'),
    send,publish:send,query:params=>request(at,key,null,params)};
}
$('wealth').onclick=()=>openRanking(lifeContext(),state.economy);
$('gallery').onclick=()=>openGallery(lifeContext());
$('property-market').onclick=()=>openGallery(lifeContext(),'listed');
$('studio').onclick=()=>{
  if(state.tides?.events.some(i=>i.tile===selected)){
    const beacon=visibleChart(state).find(t=>t.beacon);
    openDialog('群岛创作室','<h2>选一处常设展场</h2><p>退潮后，作品还会留在常设岛上。</p><button class="primary" id="open-beacon-studio">在'+esc(beacon.beacon)+'创作</button>');
    $('open-beacon-studio').onclick=()=>{focusTile(beacon.id);openStudio(lifeContext());};return;
  }
  openStudio(lifeContext());
};
$('build').onclick=()=>{
  const ctx=lifeContext(),building=state.buildings?.[selected];
  if(building){openProperty(ctx,building);return;}
  if(state.places[selected]?.mine){openBuild(ctx);return;}
  const free=visibleChart(state).find(t=>!t.event && !t.beacon && !state.places[t.id]?.title);
  openDialog('建筑师工坊','<h2>在自己的土地上建造</h2><p>圈地可赚 8 金币。第一栋海岸小屋造价 6 金币，建成后可以挂牌卖给其他玩家。</p>'+
    (free?'<button class="primary" id="seek-land">选一块无主地</button>':'')+'<button class="tool property-secondary" id="see-market">去建筑集市</button>');
  if($('seek-land'))$('seek-land').onclick=()=>{modal.close();focusTile(free.id);};$('see-market').onclick=()=>openMarket(ctx);
};
$('fence').onclick=()=>{const ctx=lifeContext();openDialog('领地建设 · '+selected,'<h2>筑起木篱</h2><p>沿地界建造木篱，花费 '+rewards.fence+' 金币。相邻的同主围地会自动相连。</p><button class="primary" id="confirm-fence">确认筑篱</button>');$('confirm-fence').onclick=()=>ctx.send({kind:'fence',volume:ctx.volume,tile:ctx.tile});};

function bringIntoView(node){
  requestAnimationFrame(()=>{
    if(!node.isConnected||node.hidden||modal.open)return;
    const r=node.getBoundingClientRect();
    if(r.top<0||r.bottom>innerHeight)node.scrollIntoView({block:'center'});
  });
}
function nextStop(){
  const list=suggestions(state),i=list.indexOf(selected);
  const next=list.length===1&&i===0?visibleChart(state).find(t=>t.beacon&&t.id!==selected)?.id:list[(i+1)%list.length];
  if(next===selected){$('course').focus();notice('试试选择海图上的其他航点。');return;}
  focusTile(next);guided=true;paint();bringIntoView($('action'));
}
$('swap').onclick=nextStop;
$('skip').onclick=()=>{
  guided=false;local.write('free',true);paint();
  const free=visibleChart(state).find(t=>!t.beacon&&!t.event&&!state.places[t.id]?.title);
  if(free&&state.me.ink)focusTile(free.id);
  notice('点选地图或从「航点」列表自由选地。');
};
$('backup').onclick=()=>$('passport').click();
$('local-art').onclick=()=>{
  const w=state.exhibits?.[selected];
  if(w?.count===1)openExhibit(lifeContext(),w.seq);else openGallery(lifeContext(),'tile');
};
function paintNews(){
  const draft=local.list()[0];
  const body=newsCard(state.news)||(draft?'<button class="isle-row" data-home="resume"><span>继续'+disciplines[draft.kind]+' · '+esc(draft.title||'未命名')+'</span><small>本机草稿 ›</small></button>':
    state.me.known?'<button class="isle-row" data-home="open"><span>回到我的岛</span><small>'+state.me.claims+' 块领地 · 作品与收藏 ›</small></button>':'');
  $('home-dot').hidden=!state.news?.length;
  $('home').setAttribute('aria-label',state.news?.length?'我的岛，'+state.news.length+' 条新动态':'我的岛');
  const node=$('returning');node.hidden=!body;
  if(node.innerHTML!==body)node.innerHTML=body;
}
async function goTo(item){
  if(busy||!state||!item)return false;
  const ticket=++travel,oldKey=key;
  if(modal.open)modal.close();
  if(item.volume!==volume){
    await refresh(item.volume);
    if(ticket!==travel||oldKey!==key||item.volume!==volume||!connected)return false;
  }
  if(!visibleChart(state).some(t=>t.id===item.tile)){notice('这个航点已退潮，试试当前航点。');return false;}
  focusTile(item.tile);
  if(item.tag==='draft'){openStudio(lifeContext(),item.kind);return true;}
  if(item.hidden){$('wealth').click();return true;}
  if(item.work)return openExhibit(lifeContext(),item.work);
  if(item.note||item.kind==='note')return openNotebook(item.note||item.seq);
  if(item.building||item.tag==='building'||item.kind==='buy'){$('build').click();return true;}
  document.querySelector('.focus-card').scrollIntoView({block:'center'});return true;
}
async function openHome(){
  if(!state||busy)return;
  const mine=key;
  openDialog('航海护照 · '+(state.me.badge?numberLabel(state.me.badge):'初次登岛'),'<h2>我的岛</h2><div id="island-panel">正在整理你的航程…</div>');
  const panel=$('island-panel');
  try{
    const data=await request(null,mine,null,{view:'island'});
    if(!panel.isConnected||!modal.open||mine!==key)return;
    state.news=data.news;paintNews();
    const {body,links}=islandPanel(data,local.list());
    panel.innerHTML='<div class="isle-menu"><button class="tool" id="to-wallet">'+state.economy.mine.balance+' 金币 · 收支</button><button class="tool" id="to-pass">航海护照</button></div>'+body;
    $('to-wallet').onclick=()=>$('wealth').click();$('to-pass').onclick=()=>$('passport').click();
    panel.onclick=e=>{const b=e.target.closest('[data-link]');if(b)goTo(links[Number(b.dataset.link)]);};
  }catch(e){panel.textContent=e.message;}
}
$('home').onclick=openHome;
document.addEventListener('click',async event=>{
  const b=event.target.closest('[data-news],[data-home]');if(!b||busy)return;
  const op=b.dataset.home;
  if(op==='open')return openHome();
  if(op==='resume')return goTo({...local.list()[0],tag:'draft'});
  if(op==='explore'){modal.close();nextStop();return;}
  const mine=key,group=grouped(state.news).find(g=>g.seq===Number(b.dataset.news));
  const ids=op==='seen'?state.news.map(e=>e.seq):group?.ids;
  if(!ids?.length)return;
  b.disabled=true;
  try{
    if(group&&!await goTo(group))return;
    if(key!==mine)return;
    const result=await request(null,mine,{kind:'islandSeen',ids});
    if(mine!==key)return;
    state.news=result.news;paintNews();
    if(op==='seen'&&modal.open&&$('island-panel'))openHome();
  }catch{
    const msg='查看进度未同步，联网后可再试。';
    if(modal.open)$('modal-body').insertAdjacentHTML('beforeend','<p role="status">'+msg+'</p>');else notice(msg);
  }finally{b.disabled=false;}
});
