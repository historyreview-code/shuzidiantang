import {palette,beats,noteNames,voices,artSize,workData,disciplines,workRoyalty} from './crafts.js';
import {checkText} from './wording.js';
import {escapeHTML as esc} from './map.js';
import {setAuditionActive} from './soundtrack.js';
const $=id=>document.getElementById(id);
let audio=null,stopTimer=0;
export function stopMusic(){clearTimeout(stopTimer);if(audio){const old=audio;audio=null;old.close().catch(()=>{});setAuditionActive(false);}}
export async function playMusic(score){
  stopMusic();
  const Audio=window.AudioContext || window.webkitAudioContext;if(!Audio)throw Error('此浏览器无法播放合成音频。');
  const ctx=new Audio();audio=ctx;setAuditionActive(true);
  try { await ctx.resume(); }
  catch(error){if(audio===ctx)stopMusic();throw error;}
  if(audio!==ctx)return;
  const dt=60/score.tempo/2,whole=ctx.currentTime+.035,hz=[261.63,293.66,329.63,349.23,392,440,493.88,523.25];
  const master=ctx.createGain();master.gain.value=.28;master.connect(ctx.destination);
  score.steps.forEach((pitch,i)=>{
    if(pitch<0)return;const start=whole+i*dt,duration=score.voice==='bell'?dt*1.55:dt*.88;
    const osc=ctx.createOscillator(),env=ctx.createGain();osc.type=score.voice==='reed'?'triangle':'sine';osc.frequency.value=hz[pitch];
    env.gain.setValueAtTime(.001,start);env.gain.exponentialRampToValueAtTime(.66,start+(score.voice==='flute'?.047:.012));
    env.gain.exponentialRampToValueAtTime(.001,start+duration);osc.connect(env);env.connect(master);osc.start(start);osc.stop(start+duration+.01);
    if(score.voice==='bell'){const overtone=ctx.createOscillator(),gain=ctx.createGain();overtone.frequency.value=hz[pitch]*2.99;gain.gain.value=.16;overtone.connect(gain);gain.connect(env);overtone.start(start);overtone.stop(start+duration);}
  });
  stopTimer=setTimeout(()=>{if(audio===ctx)stopMusic();},(score.steps.length+2)*dt*1000+150);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMusic();});
function pixelsCanvas(canvas,pixels,grid=false,cursor=null){
  const ctx=canvas.getContext('2d');const s=canvas.width/artSize;
  for(let i=0;i<pixels.length;i++){ctx.fillStyle=palette[Number(pixels[i])];ctx.fillRect(i%artSize*s,Math.floor(i/artSize)*s,s,s);}
  if(grid){ctx.strokeStyle='rgba(45,58,56,.12)';ctx.lineWidth=1;ctx.beginPath();for(let i=1;i<artSize;i++){ctx.moveTo(i*s,0);ctx.lineTo(i*s,canvas.height);ctx.moveTo(0,i*s);ctx.lineTo(canvas.width,i*s);}ctx.stroke();}
  if(cursor!==null){ctx.strokeStyle='#172e43';ctx.lineWidth=3;ctx.strokeRect(cursor%artSize*s+2,Math.floor(cursor/artSize)*s+2,s-4,s-4);}
}
export function openStudio(ctx,resume){
  let kind='poem',ink=2,cursor=0,undo=[],beatPage=0;
  const drafts={poem:{text:''},music:{steps:Array(beats).fill(-1),tempo:96,voice:'bell'},art:{pixels:Array(artSize*artSize).fill('0')}};
  const titles={poem:'',music:'',art:''};
  const clean=structuredClone(drafts);
  const saved=ctx.local.list().filter(d=>d.volume===ctx.volume&&d.tile===ctx.tile);
  const revisions={};
  for(const d of saved){
    if(d.kind==='poem'?typeof d.data.text!=='string':d.kind==='music'?!Array.isArray(d.data.steps)||d.data.steps.length!==beats:!Array.isArray(d.data.pixels)||d.data.pixels.length!==artSize*artSize)continue;
    drafts[d.kind]=d.data;titles[d.kind]=d.title;revisions[d.kind]=d.revision;
  }
  kind=resume||saved[0]?.kind||kind;
  let author=ctx.askName()&&saved[0]?.author||ctx.name();
  const ref=()=>({volume:ctx.volume,tile:ctx.tile,kind});
  function save(){
    const revision=ctx.randomHex();
    const ok=ctx.local.save({...ref(),revision,title:titles[kind],author,data:drafts[kind]});
    if(ok)revisions[kind]=revision;
    $('draft-info').textContent=ok?'已暂存到本机':'暂存失败，关闭前请保留副本';
    $('discard').hidden=false;
  }
  function render(){
    stopMusic();const data=drafts[kind];
    ctx.open('海图卷 '+ctx.volume+' · '+ctx.tile,'<h2>群岛创作室</h2><div class="mode-tabs">'+Object.entries(disciplines).map(([k,v])=>'<button type="button" data-mode="'+k+'" aria-pressed="'+(kind===k)+'">'+v+'</button>').join('')+'</div>'+
      '<div class="draft-line"><small id="draft-info">'+(revisions[kind]?'已恢复本机草稿':'仅在本机暂存')+'</small><button class="quiet" id="discard" '+(revisions[kind]?'':'hidden')+'>丢弃草稿</button></div>'+
      '<form id="work-form"><label for="work-title">作品名</label><input id="work-title" required placeholder="给作品起个名字" value="'+esc(titles[kind])+'"><div id="work-editor"></div>'+ctx.askName()+
      '<p>每天首件诗、曲、画各得 6 金币。发表后可在「我的收藏」中挂牌。</p><div role="alert" id="work-error" class="error"></div><button class="primary">发表'+disciplines[kind]+'</button></form>');
    $('discard').onclick=()=>{
      if(!confirm('要丢弃此处的'+disciplines[kind]+'草稿吗？'))return;
      if(!ctx.local.clear(ref(),revisions[kind])){$('draft-info').textContent='草稿已变化，请重新打开';return;}
      delete revisions[kind];titles[kind]='';drafts[kind]=structuredClone(clean[kind]);
      if(kind==='art')undo=[];render();
    };
    const editor=$('work-editor'),err=$('work-error');$('work-title').oninput=e=>{titles[kind]=e.target.value;save();};
    if($('nickname')){$('nickname').value=author;$('nickname').oninput=e=>{author=e.target.value;save();};}
    for(const b of $('modal-body').querySelectorAll('[data-mode]'))b.onclick=()=>{kind=b.dataset.mode;render();};
    if(kind==='poem'){
      editor.innerHTML='<label for="poem-text">诗文</label><textarea id="poem-text" rows="5" placeholder="写一首留给下一位过客的诗，最多 120 字。" required></textarea>';
      $('poem-text').value=data.text;$('poem-text').oninput=e=>{data.text=e.target.value;save();};
    }else if(kind==='music'){
      editor.innerHTML='<label>十二拍旋律</label><div class="beat-pages mode-tabs"><button type="button" data-page="0">第 1–6 拍</button><button type="button" data-page="1">第 7–12 拍</button></div><div class="piano-grid" id="piano"></div><div class="score-settings"><label>音色 <select id="voice">'+Object.entries(voices).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label><label>速度 <select id="tempo">'+[72,96,120].map(x=>'<option>'+x+'</option>').join('')+'</select></label><button id="audition" type="button" class="tool">试听</button></div>';
      for(let pitch=7;pitch>=0;pitch--){const name=document.createElement('small');name.textContent=['1','2','3','4','5','6','7','1′'][pitch];$('piano').append(name);
        for(let step=0;step<beats;step++){const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','第 '+(step+1)+' 拍 '+noteNames[pitch]);b.dataset.pitch=pitch;b.dataset.step=step;b.dataset.half=Math.floor(step/6);$('piano').append(b);}
      }
      const showPage=()=>{ $('piano').dataset.page=beatPage;
        for(const b of editor.querySelectorAll('.beat-pages button')){
          b.setAttribute('aria-pressed',Number(b.dataset.page)===beatPage);
          b.onclick=()=>{beatPage=Number(b.dataset.page);showPage();};
        }
      };showPage();
      const sync=()=>{for(const b of $('piano').querySelectorAll('button'))b.setAttribute('aria-pressed',data.steps[b.dataset.step]===+b.dataset.pitch);};
      $('piano').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.step,n=+b.dataset.pitch;data.steps[i]=data.steps[i]===n?-1:n;sync();save();};sync();
      $('voice').value=data.voice;$('tempo').value=data.tempo;$('voice').onchange=e=>{data.voice=e.target.value;save();};$('tempo').onchange=e=>{data.tempo=+e.target.value;save();};
      $('audition').onclick=async()=>{try{await playMusic(workData('music',data));err.textContent='';}catch(e){err.textContent=e.message;}};
    }else{
      editor.innerHTML='<label>十二格像素画布</label><div class="paint-tools"><div id="pigments"></div><button type="button" class="tool" id="undo-art">撤销一笔</button></div><canvas id="paint-canvas" width="288" height="288" tabindex="0" aria-label="像素画布，方向键移动，空格着色"></canvas>';
      const cv=$('paint-canvas'),names=['纸白','墨蓝','海青','草绿','金黄','赤陶','莓红','雾蓝','靛紫'];
      const redraw=(keyboard=false)=>{pixelsCanvas(cv,data.pixels,true,keyboard?cursor:null);$('undo-art').disabled=!undo.length;};
      $('pigments').innerHTML=palette.map((c,i)=>'<button type="button" aria-label="'+names[i]+'" aria-pressed="'+(ink===i)+'" data-color="'+i+'" style="--pigment:'+c+'"></button>').join('');
      $('pigments').onclick=e=>{const b=e.target.closest('[data-color]');if(b){ink=+b.dataset.color;for(const p of $('pigments').children)p.setAttribute('aria-pressed',p===b);}};
      const backup=()=>{undo.push(data.pixels.slice());if(undo.length>40)undo.shift();};
      const cell=e=>{const rect=cv.getBoundingClientRect();return [Math.max(0,Math.min(11,Math.floor((e.clientX-rect.left)/rect.width*12))),Math.max(0,Math.min(11,Math.floor((e.clientY-rect.top)/rect.height*12)))];};
      let last=null;
      function stroke(x,y){const [a,b]=last||[x,y],dist=Math.max(1,Math.abs(a-x),Math.abs(b-y));for(let j=0;j<=dist;j++){const i=Math.round(a+(x-a)*j/dist)+12*Math.round(b+(y-b)*j/dist);data.pixels[i]=String(ink);}last=[x,y];redraw();save();}
      cv.onpointerdown=e=>{backup();cv.setPointerCapture(e.pointerId);stroke(...cell(e));};cv.onpointermove=e=>{if(last)stroke(...cell(e));};cv.onpointerup=cv.onpointercancel=()=>{last=null;};
      cv.onkeydown=e=>{const delta={ArrowRight:1,ArrowLeft:-1,ArrowUp:-12,ArrowDown:12};if(e.key===' '){e.preventDefault();backup();data.pixels[cursor]=String(ink);save();}else if(e.key in delta){e.preventDefault();cursor=Math.max(0,Math.min(143,cursor+delta[e.key]));}else return;redraw(true);};
      $('undo-art').onclick=()=>{if(undo.length)data.pixels=undo.pop();redraw();save();};redraw();
    }
    $('work-form').onsubmit=e=>{e.preventDefault();try{
      const title=checkText('workTitle',titles[kind]),name=checkText('name',author);if(title.error||name.error)throw Error(title.error||name.error);
      const payload=workData(kind,kind==='art'?{pixels:data.pixels.join('')}:data);
      ctx.publish({draftRevision:revisions[kind],kind,volume:ctx.volume,tile:ctx.tile,title:title.text,name:name.text,data:payload});
    }catch(error){err.textContent=error.message;}};
  }
  render();
}
function exhibit(ctx,w){
  const card=document.createElement('article');
  card.className='exhibit';
  card.innerHTML='<small>'+disciplines[w.kind]+' · 卷 '+w.volume+' / '+esc(w.tile)+'</small><h3>'+esc(w.title)+'</h3><div class="work-content"></div>'+
    '<div class="work-by"><span>原作者 '+esc(w.name)+ctx.badge(w.badge)+'</span><button class="report" data-report="'+w.seq+'">举报</button></div>'+
    '<div class="work-by"><span>藏家 '+esc(w.owner)+ctx.badge(w.ownerBadge)+'</span></div>';
  const body=card.querySelector('.work-content');
  if(w.kind==='poem')body.textContent=w.data.text;
  else if(w.kind==='music'){
    const button=document.createElement('button');
    button.className='tool';button.textContent='播放 · '+voices[w.data.voice]+' · '+w.data.tempo+' BPM';
    button.onclick=()=>playMusic(w.data).catch(error=>{if($('gallery-info'))$('gallery-info').textContent=error.message;});
    body.append(button);
  }else{
    const canvas=document.createElement('canvas');
    canvas.width=144;canvas.height=144;canvas.setAttribute('aria-label',w.title);
    body.append(canvas);pixelsCanvas(canvas,w.data.pixels);
  }
  return card;
}

function openWorkTrade(ctx,w,back){
  const byAuthor=w.badge===w.ownerBadge;
  const after=w.price===null?null:ctx.balance-w.price+(w.badge&&w.badge===ctx.myBadge?workRoyalty(w.price,byAuthor):0);
  const command=(kind,price)=>ctx.send({kind,volume:w.volume,tile:w.tile,work:w.seq,version:w.version,price});
  const share=price=>{
    const royalty=workRoyalty(price,byAuthor);
    return byAuthor?'原作者收取全部 '+price+' 金币。':'藏家收取 '+(price-royalty)+' 金币，原作者分得 '+royalty+' 金币。';
  };
  ctx.open('作品交易','<h2>'+ (w.mine?'管理我的收藏':'购买收藏')+'</h2><div id="trade-work"></div>'+
    (w.mine?'<form id="work-offer"><label for="work-price">挂牌售价（金币）</label><input id="work-price" type="number" min="1" max="99999" step="1" value="'+(w.price??6)+'" required><p id="work-split" aria-live="polite"></p><button class="primary">'+(w.price===null?'确认挂牌':'更新报价')+'</button></form>'+
      (w.price===null?'':'<button id="work-withdraw" class="tool property-secondary">撤下挂牌</button>'):
      '<p>售价 <b>'+w.price+' 金币</b>，我的余额 '+ctx.balance+' 金币。'+(ctx.balance>=w.price?'购买后余额 '+after+' 金币。':'')+share(w.price)+'</p><button id="work-buy" class="primary" '+(ctx.balance<w.price?'disabled':'')+'>'+(ctx.balance<w.price?'还差 '+(w.price-ctx.balance)+' 金币':'确认以 '+w.price+' 金币收藏')+'</button>')+
    '<p>每件作品仅有一份收藏，原作者永久署名。藏家转售时，原作者分得成交价的 10%，向下取整。</p>'+
    '<button id="work-back" class="tool">返回列表</button><p id="gallery-info" role="status"></p>');
  $('trade-work').append(exhibit(ctx,w));$('work-back').onclick=back;
  if(w.mine){
    const price=$('work-price');
    const preview=()=>{$('work-split').textContent=price.validity.valid?share(price.valueAsNumber):'';};
    price.oninput=preview;preview();
    $('work-offer').onsubmit=e=>{e.preventDefault();command('workOffer',price.valueAsNumber);};
    if($('work-withdraw'))$('work-withdraw').onclick=()=>command('workWithdraw');
  }else $('work-buy').onclick=()=>command('workBuy',w.price);
}

export function openGallery(ctx,scope='all'){
  const market=scope==='listed' || scope==='owned';
  const scopes=market?[['listed','在售作品'],['owned','我的收藏']]:[['all','全部群岛'],['tile',ctx.tile+' 的作品'],['owned','我的收藏']];
  function panel(){
    ctx.open(market?'金币交易':'海岛展馆','<h2>'+(market?'群岛集市':'群岛作品集')+'</h2>'+
      (market?'<div class="mode-tabs"><button aria-pressed="true">作品</button><button id="buildings-tab">建筑</button></div>':'')+
      '<div class="mode-tabs">'+scopes.map(([id,title])=>'<button data-scope="'+id+'" aria-pressed="'+(scope===id)+'" '+(id==='tile' && !ctx.permanent?'disabled':'')+'>'+esc(title)+'</button>').join('')+'</div>'+
      '<div id="exhibits"></div><p id="gallery-info" role="status">正在读取作品…</p><button id="more-works" class="tool" hidden>更早的作品</button>');
    if(market)$('buildings-tab').onclick=ctx.buildingMarket;
    for(const button of $('modal-body').querySelectorAll('[data-scope]'))button.onclick=()=>{scope=button.dataset.scope;panel();};
    const target=$('exhibits'),more=$('more-works');
    let before=null;
    async function load(){
      more.disabled=true;
      try{
        const page=await ctx.query({view:'gallery',scope:scope==='tile'?'all':scope,tile:scope==='tile'?ctx.tile:null,before});
        if($('exhibits')!==target)return;
        for(const w of page.works){
          const card=exhibit(ctx,w);
          if(w.mine || w.price!==null){
            const button=document.createElement('button');button.className='tool work-trade';
            button.textContent=w.mine?(w.price===null?'挂牌出售':'管理挂牌 · '+w.price+' 金币'):'购买收藏 · '+w.price+' 金币';
            button.onclick=()=>openWorkTrade(ctx,w,panel);card.append(button);
          }
          target.append(card);
        }
        const empty=scope==='owned'?'收藏架还是空的。发表自己的作品，或在集市买下喜欢的一件。':
          scope==='listed'?'暂时没有在售作品。打开「我的收藏」，可以给自己的作品挂牌。':'这里还没有作品。打开创作室，留下第一件。';
        $('gallery-info').textContent=target.childElementCount?'':empty;
        before=page.next;more.hidden=!before;more.disabled=false;more.textContent='更早的作品';
      }catch(error){
        if($('exhibits')===target){$('gallery-info').textContent=error.message;more.hidden=false;more.disabled=false;more.textContent='重新读取';}
      }
    }
    more.onclick=load;load();
  }
  panel();
}

export async function openExhibit(ctx,seq){
  ctx.open('航点作品','<div id="one-work"></div><p id="gallery-info" role="status">正在读取作品…</p>');
  const target=$('one-work'),msg=$('gallery-info');
  try{
    const page=await ctx.query({view:'gallery',tile:ctx.tile,before:seq+1});
    if(target!==$('one-work')||!$('modal').open)return false;
    const w=page.works.find(x=>x.seq===seq);
    if(!w){msg.textContent='这件作品已不可见。';return true;}
    target.append(exhibit(ctx,w));msg.textContent='';
    if(w.mine||w.price!==null){
      const b=document.createElement('button');b.className='primary';
      b.textContent=w.mine?(w.price===null?'挂牌出售':'管理挂牌'):'购买收藏 · '+w.price+' 金币';
      b.onclick=()=>openWorkTrade(ctx,w,()=>openExhibit(ctx,seq));target.append(b);
    }
    const back=document.createElement('button');back.className='tool';back.textContent='浏览此处全部作品';
    back.onclick=()=>openGallery(ctx,'tile');target.append(back);return true;
  }catch(e){msg.textContent=e.message;return false;}
}
