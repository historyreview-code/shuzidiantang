// Playback belongs to this browser, independently of the player's passport.
const button=document.getElementById('soundtrack');
const preference='tide-atlas.v1.soundtrack';
let enabled=false;
try { enabled=localStorage.getItem(preference)==='on'; } catch {}
let unlocked=false,preview=false,away=false;
let context,decoded,source,gain;
let offset=0,started=0,revision=0;

function display(state){
  const labels={off:'播放配乐',waiting:'播放配乐',loading:'载入配乐…',playing:'暂停配乐',held:'配乐已暂歇',error:'重试配乐'};
  button.dataset.state=state;
  button.querySelector('span:last-child').textContent=labels[state];
  button.setAttribute('aria-pressed',String(enabled && unlocked));
  button.title=(state==='error'?'载入失败，点击重试':state==='held'?'试听或离开页面时自动暂停，点击可关闭配乐':'海龟群岛 · 潮间漫步');
}

function pause(){
  if(!source)return;
  const now=context.currentTime;
  offset=(offset+now-started)%source.buffer.duration;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setTargetAtTime(0,now,.008);
  source.stop(now+.045);
  source=null;
}

async function sync(){
  const turn=++revision;
  if(!enabled || !unlocked || preview || away || document.hidden){
    pause();
    display(!enabled?'off':!unlocked?'waiting':'held');
    return;
  }
  try{
    if(!context){
      const Audio=window.AudioContext || window.webkitAudioContext;
      context=new Audio();
      context.onstatechange=()=>{
        if(source && enabled)display(context.state==='running'?'playing':'waiting');
      };
    }
    if(source && context.state==='running'){display('playing');return;}
    display('loading');
    // resume() executes inside the gesture; decoding may finish later.
    const ready=context.state==='running'?Promise.resolve():context.resume();
    if(!decoded){
      decoded=fetch(new URL('./turtle-tide.mp3',import.meta.url))
        .then(response=>{if(!response.ok)throw Error('music');return response.arrayBuffer();})
        .then(bytes=>context.decodeAudioData(bytes))
        .catch(error=>{decoded=null;throw error;});
    }
    const [buffer]=await Promise.all([decoded,ready]);
    if(turn!==revision)return;
    if(!source){
      source=context.createBufferSource();
      gain=context.createGain();
      source.buffer=buffer;source.loop=true;
      source.connect(gain);gain.connect(context.destination);
      const voice=source,level=gain;
      voice.onended=()=>{voice.disconnect();level.disconnect();};
      started=context.currentTime;
      gain.gain.setValueAtTime(0,started);gain.gain.linearRampToValueAtTime(.80,started+.09);
      source.start(started,offset);
    }
    display('playing');
  }catch(error){
    if(turn!==revision)return;
    pause();unlocked=false;
    display(error?.name==='NotAllowedError'?'waiting':'error');
  }
}

function remember(value){
  enabled=value;
  try{localStorage.setItem(preference,enabled?'on':'off');}catch{}
}

button.addEventListener('click',()=>{
  if(!unlocked || button.dataset.state==='waiting'){remember(true);unlocked=true;}
  else remember(!enabled);
  sync();
});
function restore(event){
  if(!enabled || document.hidden || button.contains(event.target) || button.dataset.state==='error')return;
  if(!unlocked || context && source && context.state!=='running'){unlocked=true;sync();}
}
document.addEventListener('click',restore,true);
document.addEventListener('keydown',restore,true);
document.addEventListener('visibilitychange',sync);
window.addEventListener('pagehide',()=>{away=true;sync();});
window.addEventListener('pageshow',()=>{away=false;sync();});

export function setAuditionActive(active){
  if(preview===active)return;
  preview=active;sync();
}
display(enabled?'waiting':'off');
