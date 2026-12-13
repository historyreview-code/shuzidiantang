import {escapeHTML as esc} from './map.js';
import {checkText} from './wording.js';

const $=id=>document.getElementById(id);
const timeLabel=new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});

export function setupMail({current,request,open,badge,randomHex}){
  const button=$('mail-button');
  let revision=0;
  function unread(count,ticket=revision){
    if(ticket!==revision)return;
    button.disabled=!current();
    $('mail-count').hidden=!count;
    $('mail-count').textContent=count || '';
    button.setAttribute('aria-label',count?'航海信箱，'+count+' 封未读来信':'航海信箱');
  }
  function active(element,key){
    return element.isConnected && $('modal').open && current()?.key===key;
  }
  function compose(person){
    const s=current();
    if(!s || !person.address)return;
    open('岛友通信','<h2>给 '+esc(person.name)+badge(person.badge)+'</h2>'+
      '<p>招呼和留言会放进对方的航海信箱。</p><button type="button" id="wave" class="tool">👋 打个招呼</button>'+
      '<form id="letter-form"><label for="letter-text">留句话</label><textarea id="letter-text" rows="3" placeholder="写给这位岛友，最多 120 字"></textarea>'+
      '<button class="primary" type="submit">寄出留言</button></form><p id="send-status" role="status"></p>');
    const form=$('letter-form'),wave=$('wave'),field=$('letter-text'),status=$('send-status');
    let last,requestId,busy=false;
    async function send(kind){
      if(busy || !active(form,s.key))return;
      const message=kind==='letter'?checkText('note',field.value):{text:''};
      if(message.error){status.textContent=message.error;field.focus();return;}
      const content=JSON.stringify([kind,message.text]);
      if(last!==content){last=content;requestId=randomHex();}
      busy=true;wave.disabled=true;form.querySelector('button').disabled=true;field.readOnly=true;
      status.textContent='正在投递…';
      try{
        await request(null,s.key,{kind,to:person.address,text:message.text,request:requestId});
        if(!active(form,s.key))return;
        if(kind==='wave'){wave.textContent='已打招呼';status.textContent='招呼已送达。';}
        else{form.hidden=true;status.textContent='留言已送达，对方下次登岛也能看到。';}
        // A subsequent new letter gets its own request number. A network retry keeps the original one.
        last=null;
      }catch(e){if(active(form,s.key))status.textContent=e.message;}
      finally{
        busy=false;field.readOnly=false;wave.disabled=wave.textContent==='已打招呼';form.querySelector('button').disabled=false;
      }
    }
    wave.onclick=()=>send('wave');
    form.onsubmit=e=>{e.preventDefault();send('letter');};
  }
  async function atTile(tile){
    const s=current();if(!s)return;
    open('地图上的岛友','<h2>'+esc(tile)+' · 岛上玩家</h2><p id="tile-crew-status" role="status">正在查看航点…</p><ul class="crew-list" id="tile-crew"></ul>');
    const list=$('tile-crew'),status=$('tile-crew-status');
    try{
      const {people}=await request(s.volume,s.key,null,{view:'crew',tile});
      if(!active(list,s.key))return;
      if(people.length===1){compose(people[0]);return;}
      status.textContent=people.length?'选一位岛友打招呼或留言。':'这里的岛友已经离开了。';
      for(const person of people){
        const row=document.createElement('li');
        row.innerHTML='<span>'+esc(person.name)+badge(person.badge)+'</span><button class="tool">联系</button>';
        row.querySelector('button').onclick=()=>compose(person);list.append(row);
      }
    }catch(e){if(active(list,s.key))status.textContent=e.message;}
  }
  async function showInbox(){
    const s=current();if(!s)return;
    open('岛友通信','<h2>航海信箱</h2><ul class="crew-list mail-list" id="letters"></ul><p id="inbox-status" role="status"></p>'+
      '<button class="tool" id="mail-older" hidden>更早的来信</button> <button class="tool" id="mail-refresh">刷新信箱</button>');
    const list=$('letters'),status=$('inbox-status'),older=$('mail-older');
    let before;
    async function load(){
      older.disabled=true;status.textContent='正在收信…';
      try{
        const page=await request(null,s.key,null,{view:'mail',before});
        if(!active(list,s.key))return;
        for(const letter of page.letters){
          const row=document.createElement('li');
          row.className='envelope';
          row.innerHTML='<button class="letter-head"><span>'+esc(letter.name)+badge(letter.badge)+'</span><small>'+esc(timeLabel.format(letter.sent))+'</small><b></b></button>'+
            '<div hidden><p></p><button class="tool mark-unread">标为未读</button> <button class="tool reply">回复</button></div>';
          const head=row.querySelector('.letter-head'),body=row.querySelector('div'),reset=row.querySelector('.mark-unread');
          body.querySelector('p').textContent=letter.kind==='wave'?'👋 向你挥了挥手。':letter.text;
          function render(){
            head.setAttribute('aria-expanded',String(!body.hidden));
            head.querySelector('b').textContent=letter.opened===null?'未读':body.hidden?'展开':'收起';
            head.classList.toggle('fresh',letter.opened===null);
          }
          async function mark(isUnread){
            head.disabled=reset.disabled=true;status.textContent='';++revision;
            try{
              const result=await request(null,s.key,{kind:isUnread?'mailUnread':'mailRead',ids:[letter.seq]});
              if(current()?.key!==s.key)return;
              ++revision;unread(result.unread);
              letter.opened=isUnread?null:Date.now();body.hidden=isUnread;
            }catch(e){status.textContent=e.message+' 请再点一次信封。';body.hidden=true;}
            finally{head.disabled=reset.disabled=false;render();}
          }
          head.onclick=()=>{
            if(body.hidden&&letter.opened===null){mark(false);return;}
            body.hidden=!body.hidden;render();
          };
          reset.onclick=()=>mark(true);
          row.querySelector('.reply').onclick=()=>compose(letter);
          render();list.append(row);
        }
        before=page.letters.at(-1)?.seq;
        older.hidden=!page.more;
        status.textContent=list.children.length?'':'还没有来信。点海图上的绿色人数标记，向岛友挥挥手吧。';
      }catch(e){if(active(list,s.key))status.textContent=e.message;}
      finally{older.disabled=false;}
    }
    older.onclick=load;$('mail-refresh').onclick=showInbox;await load();
  }
  button.onclick=showInbox;
  return {unread,compose,atTile,ticket:()=>revision};
}
