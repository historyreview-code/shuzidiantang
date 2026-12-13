(function(){
 'use strict';
 const html=document.documentElement;
 const get=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 const season=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)};
 const apply=on=>{
   html.classList.toggle('gd-winter',on);
   const meta=document.querySelector('meta[name=theme-color]');
   if(meta)meta.content=on?'#092522':'#070d1c';
 };
 function loadTheme(){
   const month=season();
   const choice=get('gdTableTheme');
   apply(choice===month+'-on'||(choice!==month+'-off'&&month.endsWith('-12')));
 }
 loadTheme();
 let voice=get('gdTableVoice')==='f'?'f':'m';
 const name=()=>voice==='f'?'女声':'男声';
 const clip=key=>'voice/g31-'+voice+'-'+key+'.mp3';
 const options=()=>`<div class="gd-options">
   <div class="gd-voice"><label for="gd-sound">报牌音色</label>
   <select id="gd-sound"><option value="m" ${voice==='m'?'selected':''}>男声</option><option value="f" ${voice==='f'?'selected':''}>女声</option></select>
   <button type="button" id="gd-sample" aria-label="试听报牌音色">试听</button></div>
   <label class="gd-choose"><span>圣诞牌桌</span><input type="checkbox" id="gd-theme" ${html.classList.contains('gd-winter')?'checked':''}></label>
   <small class="gd-error" role="status" hidden></small>
 </div>`;
 const sample=new Audio();sample.preload='none';sample.playsInline=true;
 let playing=false,ticket=0;
 function stopSample(){
   ticket++;playing=false;sample.onended=sample.onerror=null;sample.pause();
   const b=document.getElementById('gd-sample');if(b)b.textContent='试听';
 }
 document.addEventListener('change',e=>{
   if(e.target.id==='gd-theme'){
     apply(e.target.checked);put('gdTableTheme',season()+(e.target.checked?'-on':'-off'));
   }
   if(e.target.id==='gd-sound'){
     stopSample();voice=e.target.value==='f'?'f':'m';put('gdTableVoice',voice);
     document.dispatchEvent(new Event('gd-voice-change'));
   }
 });
 document.addEventListener('click',e=>{
   const b=e.target.closest?.('#gd-sample');
   if(!b){if(playing&&!e.target.closest?.('.gd-options'))stopSample();return}
   if(playing){stopSample();return}
   const msg=b.closest('.gd-options').querySelector('.gd-error');
   msg.hidden=true;
   document.dispatchEvent(new Event('gd-voice-preview'));
   const id=++ticket;playing=true;b.textContent='停止';
   sample.src=clip('sample');
   const fail=()=>{if(id===ticket){stopSample();msg.textContent='试听未成功，请检查网络后重试';msg.hidden=false}};
   sample.onerror=fail;sample.onended=()=>{if(id===ticket)stopSample()};
   try{sample.play()?.catch(fail)}catch{fail()}
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSample();else loadTheme()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')stopSample()});
 window.addEventListener('pagehide',stopSample);
 window.GuandanLook={options,clip,name,stopSample,get voice(){return voice},get playing(){return playing}};
})();
