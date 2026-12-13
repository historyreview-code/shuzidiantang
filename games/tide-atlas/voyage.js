import {visibleChart,BEACON_GOAL,chart} from './charts.js';
import {disciplines,blueprints} from './crafts.js';
import {escapeHTML as esc} from './map.js';

export function suggestions(state){
  const list=visibleChart(state).map(t=>{
    const p=state.places[t.id]||{};
    const n=p.visits||0;
    if(t.beacon)return [p.visited||n>=BEACON_GOAL?9:n===BEACON_GOAL-1?0:4,t.id];
    if(t.event)return [t.event.mine?9:1,t.id];
    if(p.title)return [p.mine||p.visited?9:2,t.id];
    return [state.me.ink?3:9,t.id];
  });
  const options=list.filter(([rank])=>rank<9).sort(([a],[b])=>a-b).map(([,id])=>id);
  return options.length?options:chart(state.volume).filter(t=>t.beacon).map(t=>t.id);
}
export function destination(state,link,last){
  const valid=id=>visibleChart(state).some(t=>t.id===id);
  if(link&&valid(link))return link;
  if(last?.volume===state.volume&&valid(last.tile)&&(!last.event||state.tides?.events.some(e=>e.id===last.event&&e.tile===last.tile)))return last.tile;
  return suggestions(state)[0];
}

// The key is used only inside browser storage. URLs and events never carry it.
export function localVoyage(store,key){
  const scope='tide-atlas.v1.local.'+key+'.',base=scope+'draft.';
  const read=k=>{try{return JSON.parse(store?.getItem(k)||'null');}catch{return null;}};
  function write(k,data){
    try{if(!store)return false;store.setItem(k,JSON.stringify(data));return true;}catch{return false;}
  }
  function list(){
    const result=[];
    try{
      for(let i=0;i<store.length;i++){
        const k=store.key(i);if(!k?.startsWith(base))continue;
        const d=read(k);
        if(d && Object.hasOwn(disciplines,d.kind) && Number.isSafeInteger(d.volume) && typeof d.tile==='string' &&
          typeof d.title==='string' && d.data && k===id(d))result.push(d);
      }
    }catch{}
    return result.sort((a,b)=>b.at-a.at);
  }
  const id=d=>base+[d.volume,d.tile,d.kind].join('.');
  return {list,read:name=>read(scope+name),write:(name,data)=>write(scope+name,data),
    save:d=>write(id(d),{...d,at:Date.now()}),
    clear:(d,revision)=>{
      try{
        if(revision && read(id(d))?.revision!==revision)return false;
        store?.removeItem(id(d));return true;
      }catch{return false;}
    }};
}

export function grouped(news=[]){
  const groups=new Map();
  for(const e of news){
    // Keep different destinations separate even when they share a coordinate.
    const id=[e.volume,e.tile,e.kind,e.work,e.royalty].join('/');
    if(!groups.has(id))groups.set(id,{...e,ids:[],total:0});
    const g=groups.get(id);g.ids.push(e.seq);g.total+=e.amount||0;
  }
  return [...groups.values()];
}
function changeRow(g){
  const who=g.name+(g.ids.length>1?'等 '+g.ids.length+' 人':'');
  const site=g.place||chart(g.volume).find(t=>t.id===g.tile)?.beacon||g.tile;
  const label={stamp:who+' 来「'+site+'」盖章',note:who+' 在「'+site+'」留下题签',
    light:who+' 和你一起点亮了'+site,buy:site+' 的建筑已售出',
    workBuy:'《'+g.title+'》'+(g.royalty?'转售分成':'已售出')}[g.kind];
  const detail='卷 '+g.volume+' · '+g.tile+(g.total?'　+'+g.total+' 金币':'');
  return '<button class="isle-row" data-news="'+g.seq+'"><span>'+esc(label)+'</span><small>'+esc(detail)+' ›</small></button>';
}
export function newsCard(news,all=false){
  const rows=grouped(news);
  if(!rows.length)return '';
  return '<section class="news"><div><strong>你离开后</strong><button class="quiet" data-home="'+(all?'seen':'open')+'">'+(all?'本页已看完':'我的岛 · '+news.length+' 条 ›')+'</button></div>'+
    rows.slice(0,all?rows.length:3).map(changeRow).join('')+'</section>';
}
export function islandPanel(data,drafts){
  const links=[];
  function rows(items,label,tag,describe){
    if(!items.length)return '';
    return '<h3>'+label+' · '+items.length+'</h3>'+items.map(d=>{
      const index=links.push({...d,tag})-1;
      return '<button class="isle-row" data-link="'+index+'"><span>'+esc(describe(d))+'</span><small>卷 '+d.volume+' · '+esc(d.tile)+' ›</small></button>';
    }).join('');
  }
  const work=d=>disciplines[d.kind]+'《'+d.title+'》'+(d.owned&&d.price?' · 挂牌 '+d.price+' 金币':'');
  const assets=rows(drafts,'本机草稿','draft',d=>disciplines[d.kind]+' · '+(d.title||'未命名'))+
    rows(data.lands,'我的地块','land',d=>d.title+' · '+d.visits+' 枚章')+
    rows(data.buildings,'我的建筑','building',d=>blueprints[d.style].name+(d.price?' · 挂牌 '+d.price+' 金币':''))+
    rows(data.works.filter(d=>d.created),'我的作品','work',d=>work(d)+(d.owned?'':' · 已售出'))+
    rows(data.works.filter(d=>d.owned),'我的收藏','work',work);
  return {links,body:newsCard(data.news,true)+(assets||'<p>你的岛屿故事从这里开始。给一块空地命名，或留下一首诗吧。</p><button class="primary" data-home="explore">去海图看看</button>')};
}
