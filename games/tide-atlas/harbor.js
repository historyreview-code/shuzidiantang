import {blueprints,roofs,rewards} from './crafts.js';
import {escapeHTML as esc} from './map.js';
const $=id=>document.getElementById(id);
function sketch(style,roof,angle){
  const paint=roofs[roof][1],mirror=angle%2?'translate(192 0) scale(-1 1)':'';
  const building=style==='lookout'?
    '<path d="m85 78 4-39 17-2 8 36-12 10z" fill="#efd5a5"/><path d="m103 80 3-43 8 36z" fill="#b69c76"/><path d="M85 41V24m23 15V23m-11 19V25" stroke="#725f49" stroke-width="3"/><path d="m80 24 18-13 17 11-16 8z" fill="'+paint+'"/>':
    '<path d="m62 54 37 10 33-14v26L99 90 62 77z" fill="#edd6aa"/><path d="m99 64 33-14v26L99 90z" fill="#bba681"/><path d="m55 54 21-27 36 9-13 30z" fill="'+paint+'"/><path d="m99 66 13-30 27 14-7 3-18-10-9 21z" fill="#6c6656"/><path d="m68 61 9 2v10l-9-3zm14 3 8 2v15l-8-2z" fill="#5f706a"/>'+
    (style==='atelier'?'<path d="m72 46 7-10 19 5-6 10z" fill="#b3d5ce" stroke="#577c83"/>':style==='hall'?'<path d="m54 66 35 9 8-5-36-9z" fill="'+paint+'"/><path d="M56 67v12m30-6v13" stroke="#7b644e" stroke-width="3"/>':'<path d="m85 34 1-12 6 1 1 13z" fill="#ad876a"/>');
  return '<svg aria-hidden="true" viewBox="0 0 192 104"><rect width="192" height="104" fill="#edf0df"/><path d="m30 74 69-27 64 21-69 29z" fill="#b1c9a2"/><path d="m30 74 64 23 69-29v5l-69 29-64-23z" fill="#91ab8d"/><g transform="'+mirror+'">'+building+'</g></svg>';
}
export function openBuild(ctx){
  ctx.open('建筑师工坊 · '+ctx.tile,'<h2>建造一栋建筑</h2><form id="build-form"><div id="blueprint-preview" class="blueprint"></div><label for="style">建筑图样</label><select id="style">'+Object.entries(blueprints).map(([k,v])=>'<option value="'+k+'">'+v.name+' · '+v.cost+' 金币</option>').join('')+'</select><div class="build-settings"><label>屋顶 <select id="roof">'+Object.entries(roofs).map(([k,v])=>'<option value="'+k+'">'+v[0]+'</option>').join('')+'</select></label><label>朝向 <select id="angle">'+['北','东北','东南','南','西南','西北'].map((x,i)=>'<option value="'+i+'">'+x+'</option>').join('')+'</select></label></div><p>这块地可容纳一栋建筑。建成后可以挂牌出售。</p><button class="primary" id="construct"></button></form>');
  const sync=()=>{const plan=blueprints[$('style').value],enough=ctx.balance>=plan.cost;$('blueprint-preview').innerHTML=sketch($('style').value,$('roof').value,+$('angle').value);
    $('construct').textContent=enough?'支付 '+plan.cost+' 金币建造':'还差 '+(plan.cost-ctx.balance)+' 金币';$('construct').disabled=!enough;};
  $('style').onchange=$('roof').onchange=$('angle').onchange=sync;sync();
  $('build-form').onsubmit=e=>{e.preventDefault();ctx.send({kind:'build',volume:ctx.volume,tile:ctx.tile,style:$('style').value,roof:$('roof').value,angle:+$('angle').value});};
}
export function openProperty(ctx,b){
  const plan=blueprints[b.style];
  ctx.open('产权登记 · 卷 '+b.volume+' / '+b.tile,'<h2>'+plan.name+'</h2><div class="blueprint">'+sketch(b.style,b.roof,b.angle)+'</div><p>建筑师 '+esc(b.architect)+ctx.badge(b.architectBadge)+'<br>当前业主 '+esc(b.owner)+ctx.badge(b.ownerBadge)+'</p>'+
    (b.mine?'<form id="offer-form"><label for="price">挂牌售价（金币）</label><input type="number" min="1" max="99999" step="1" id="price" value="'+(b.price??plan.cost)+'" required><button class="primary">'+(b.price===null?'确认挂牌':'更新报价')+'</button></form>'+(b.price!==null?'<button id="withdraw" class="tool property-secondary">撤下挂牌</button>':''):
    b.price!==null?'<p>成交价 <b>'+b.price+' 金币</b>，你的余额为 '+ctx.balance+' 金币。交易只转移建筑产权。'+(ctx.balance>=b.price?'购买后余额 '+(ctx.balance-b.price)+' 金币。':'')+'</p><button id="purchase" class="primary" '+(ctx.balance<b.price?'disabled':'')+'>'+(ctx.balance<b.price?'金币不足':'确认以 '+b.price+' 金币购买')+'</button>':'<p>业主尚未挂牌。</p>'));
  const command=(kind,extra={})=>ctx.send({kind,tile:b.tile,volume:b.volume,version:b.version,...extra});
  if($('offer-form'))$('offer-form').onsubmit=e=>{e.preventDefault();command('offer',{price:+$('price').value});};
  if($('withdraw'))$('withdraw').onclick=()=>command('withdraw');
  if($('purchase'))$('purchase').onclick=()=>command('buy',{price:b.price});
}
export function openMarket(ctx){
  let scope='listed',requestId=0;
  function panel(){
    const ticket=++requestId;
    ctx.open('金币交易','<h2>群岛集市</h2><div class="mode-tabs"><button id="works-tab">作品</button><button aria-pressed="true">建筑</button></div><div class="mode-tabs"><button id="listed" aria-pressed="'+(scope==='listed')+'">在售建筑</button><button id="owned" aria-pressed="'+(scope==='owned')+'">我的建筑</button></div><div id="properties"></div><p id="market-message" role="status"></p><button id="next-properties" class="tool" hidden>查看更多</button>');
    $('works-tab').onclick=ctx.workMarket;
    for(const filter of ['listed','owned'])$(filter).onclick=()=>{scope=filter;panel();};
    let before=null;
    async function load(){
      const target=$('properties'),more=$('next-properties');more.disabled=true;
      try{const page=await ctx.query({view:'market',scope,before});if(ticket!==requestId||target!==$('properties'))return;
        for(const b of page.items){const btn=document.createElement('button');btn.className='property-card';
          btn.innerHTML='<span class="mini-house">'+sketch(b.style,b.roof,b.angle)+'</span><span><b>'+blueprints[b.style].name+'</b><small>卷 '+b.volume+' · '+b.tile+' · '+esc(b.owner)+ctx.badge(b.ownerBadge)+'</small></span><strong>'+(b.price===null?'未挂牌':b.price+' 金币')+'</strong>';
          btn.onclick=()=>openProperty(ctx,b);target.append(btn);}
        $('market-message').textContent=target.childElementCount?'':scope==='listed'?'目前没有在售建筑。领地主人建成房屋后可以在这里挂牌。':'你还没有建筑。先圈一块地建造，或购买一栋挂牌建筑。';
        before=page.next;more.hidden=!before;more.disabled=false;
      }catch(e){if(target===$('properties')){$('market-message').textContent=e.message;more.hidden=false;more.textContent='重新读取';more.disabled=false;}}
    }
    $('next-properties').onclick=load;load();
  }
  panel();
}
export function professions(counts){
  return [[counts.poem+counts.note>=3,'群岛文学家'],[counts.music>=3,'群岛作曲家'],[counts.art>=3,'群岛画家'],[counts.build>=1,'群岛建筑师']].filter(([earned])=>earned).map(([,label])=>label);
}
function transferLine(ctx,t){
  const other=esc(t.counterparty || '')+ctx.badge(t.otherBadge);
  let label;
  if(t.kind==='workBuy'){
    const who=t.role==='author'?'原作者分成':t.role==='buyer'?'购自 '+other:'售出给 '+other;
    label='《'+esc(t.workTitle)+'》 · '+who;
    if(t.royalty && t.role==='buyer' && t.isAuthor)label+='（原价 '+t.price+'，收回分成 '+t.royalty+'）';
  }else label=t.kind==='build'?'建造':t.amount>0?'建筑售出给 '+other:'建筑购自 '+other;
  return '<li>卷 '+t.volume+' / '+esc(t.tile)+' · '+label+' · '+(t.amount>0?'+':'')+t.amount+' 金币</li>';
}
export function openRanking(ctx,economy){
  const m=economy.mine,c=m.counts,careers=professions(c);
  ctx.open('群岛金库','<h2>财富排行榜</h2><p>我的余额 <b>'+m.balance+' 金币</b> · '+(m.rank?'第 '+m.rank+' 名':'等待首次行动')+'</p>'+
    (economy.board.length?'<ol class="rankings">'+economy.board.map(r=>'<li><span>'+String(r.rank).padStart(2,'0')+'</span><b>'+esc(r.name)+ctx.badge(r.badge)+'</b><strong>'+r.balance+' 金币</strong></li>').join('')+'</ol>':'<p>群岛尚未产生金币。</p>')+
    '<details><summary>如何赚取金币与称号</summary><p>圈地 +'+rewards.claim+'，到访盖章 +'+rewards.stamp+'，添灯 +'+rewards.light+'，题签 +'+rewards.note+'，当期登岛 +'+rewards.land+'。每天首次发表诗、曲、画各 +'+rewards.creation+'。筑篱花 '+rewards.fence+' 金币，建筑买卖全额在双方之间结算。</p><p>公开题签与诗作累计 3 件获得文学家称号；3 首曲子或 3 幅画分别获得作曲家或画家称号。建成首栋建筑即可成为建筑师。</p></details>'+
    (m.transfers.length?'<details><summary>最近交易收支</summary><ul class="souvenirs">'+m.transfers.map(t=>transferLine(ctx,t)).join('')+'</ul></details>':'')+
    (careers.length?'<p>我的称号 · '+careers.join('、')+'</p>':''));
}
