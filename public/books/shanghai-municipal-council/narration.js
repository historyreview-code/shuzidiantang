(() => {
  const player = document.querySelector('[data-narrator]');
  if (!player) return;
  const audio = player.querySelector('audio');
  const segments = player.querySelector('[data-segments]');
  const voice = player.querySelector('[data-voice]');
  const start = player.querySelector('[data-start]');
  const status = player.querySelector('[role="status"]');
  const stop = player.querySelector('[data-stop]');
  let active = false, epoch = 0, url = '', name = '';
  let pending = new Map();
  let deviceMode=false, deviceSession=0, deviceText, devicePaused=false;
  const available=()=>('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window);
  function cancelDevice(){++deviceSession;deviceMode=false;devicePaused=false;if(available())window.speechSynthesis.cancel();audio.hidden=false;audio.style.display=''}
  async function speakOnDevice(i,token){
    if(!available())throw Error('no local voice');
    if(!deviceText)deviceText=fetch('/books/shanghai-municipal-council/narration-text.json?v=road-sihang').then(r=>{if(!r.ok)throw Error('text');return r.json()}).catch(e=>{deviceText=null;throw e});
    const text=(await deviceText)[segments.options[i].value];if(token!==epoch)return;
    const parts=(text.match(/[^。！？；，、\n]+[。！？；，、\n]*/g)||[text]).flatMap(s=>s.match(/[\s\S]{1,75}/g)||[]);
    const sc=++deviceSession;deviceMode=true;devicePaused=false;audio.style.display='none';start.disabled=false;start.textContent='暂停';stop.disabled=false;
    status.textContent='设备普通话 · 第 '+(i+1)+' / '+segments.length+' 段';
    const synthesizer=window.speechSynthesis, chinese=synthesizer.getVoices().find(v=>/^zh[-_]CN/i.test(v.lang))||synthesizer.getVoices().find(v=>/^zh/i.test(v.lang));
    function sayPart(k){if(sc!==deviceSession||token!==epoch)return;if(k>=parts.length){if(i+1<segments.length)play(i+1);else{clearPlayback();segments.selectedIndex=0;status.textContent='本节朗读完毕。'}return}
      const u=new SpeechSynthesisUtterance(parts[k]);u.lang='zh-CN';u.rate=.98;if(chinese)u.voice=chinese;
      u.onend=()=>sayPart(k+1);u.onerror=()=>{if(sc!==deviceSession)return;clearPlayback();status.textContent='当前设备未能启用普通话。可切换云端声线再试。'};synthesizer.speak(u)}
    sayPart(0);
  }

  function clearPlayback() {
    cancelDevice();
    ++epoch;
    active = false;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    if (url) URL.revokeObjectURL(url);
    url = '';
    for (const entry of pending.values()) entry.controller.abort();
    pending = new Map();
    start.textContent = '开始朗读';
    start.disabled = false;
    stop.disabled = true;
    status.textContent = '';
  }
  function prepare(id) {
    const key = voice.value + '/' + id;
    if (!pending.has(key)) {
      const controller = new AbortController();
      const fixed = voice.value === 'default' && ["intro-01","map-01-1"].includes(id);
      const url = fixed ? 'https://cdn.jsdelivr.net/gh/historyreview-code/shuzidiantang@37e2e89d7b60cc6ea2f1c68d6d937d1d2c0ab3d0/public/books/shanghai-municipal-council/samples/' + id + '.mp3' : '/api/shanghai/speech?' + new URLSearchParams({block:id,voice:voice.value,v:'20261205b-road-sihang'});
      const promise = fetch(url, {signal: controller.signal})
        .then(resp => {if (!resp.ok || !resp.headers.get('content-type')?.includes('audio')) throw Error('audio');return resp.blob()});
      pending.set(key, {controller, promise});
      promise.catch(() => {if (pending.get(key)?.controller === controller) pending.delete(key)});
    }
    return pending.get(key).promise;
  }
  async function play(i) {
    const id = ++epoch;
    active = true; start.disabled = true; stop.disabled = false; segments.selectedIndex = i;
    status.textContent = '正在准备第 ' + (i+1) + ' 段…';
    try {
      if(deviceMode||voice.value==="device"){await speakOnDevice(i,id);return}
      const data = await prepare(segments.value);
      if (id !== epoch) return;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(data);
      audio.src = url; start.disabled = false; start.textContent = '暂停';
      try {await audio.play()} catch {if(id===epoch){start.textContent='继续';status.textContent='配音已就绪，点“继续”播放。'}return}
      if (id !== epoch) return;
      status.textContent = name + ' · 第 ' + (i+1) + ' / ' + segments.length + ' 段';
      if (segments.options[i+1]) prepare(segments.options[i+1].value).catch(()=>{});
    } catch {if(id===epoch){try{await speakOnDevice(i,id)}catch{clearPlayback();start.textContent='重试';status.textContent='云端配音暂不可用，此设备也未能启动普通话朗读。'}}}
  }
  window.setShanghaiNarration = function(label, blocks) {
    clearPlayback(); name=label;
    segments.replaceChildren(...blocks.map((b,i) => new Option((i+1)+' · '+b.title,b.id)));
    start.disabled = !blocks.length;
  };
  start.onclick = () => {if(!active)play(segments.selectedIndex);else if(deviceMode){devicePaused=!devicePaused;if(devicePaused)window.speechSynthesis.pause();else window.speechSynthesis.resume();start.textContent=devicePaused?'继续':'暂停'}else if(!audio.paused)audio.pause();else audio.play().catch(()=>{status.textContent='请使用音频控件播放。'})};
  stop.onclick = clearPlayback;voice.onchange = clearPlayback;segments.onchange = () => {const resume=active;clearPlayback();if(resume)play(segments.selectedIndex)};
  audio.onpause = () => {if(active && !audio.ended)start.textContent='继续'};
  audio.onplay = () => {start.textContent='暂停'};
  audio.onended = () => {const next=segments.selectedIndex+1;if(active&&next<segments.length)play(next);else {clearPlayback();segments.selectedIndex=0;status.textContent='本节朗读完毕。'}};
  window.addEventListener('pagehide',clearPlayback);
})();
