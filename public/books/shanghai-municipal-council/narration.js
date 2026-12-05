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
  function clearPlayback() {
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
      const promise = fetch('/api/shanghai/speech?' + new URLSearchParams({block:id,voice:voice.value,v:'20261205a'}), {signal: controller.signal})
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
      const data = await prepare(segments.value);
      if (id !== epoch) return;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(data);
      audio.src = url; start.disabled = false; start.textContent = '暂停';
      try {await audio.play()} catch {if(id===epoch){start.textContent='继续';status.textContent='配音已就绪，点“继续”播放。'}return}
      if (id !== epoch) return;
      status.textContent = name + ' · 第 ' + (i+1) + ' / ' + segments.length + ' 段';
      if (segments.options[i+1]) prepare(segments.options[i+1].value).catch(()=>{});
    } catch {if(id===epoch){clearPlayback();start.textContent='重试';status.textContent='配音暂时无法取得，请点“重试”。'}}
  }
  window.setShanghaiNarration = function(label, blocks) {
    clearPlayback(); name=label;
    segments.replaceChildren(...blocks.map((b,i) => new Option((i+1)+' · '+b.title,b.id)));
    start.disabled = !blocks.length;
  };
  start.onclick = () => {if(!active)play(segments.selectedIndex);else if(!audio.paused)audio.pause();else audio.play().catch(()=>{status.textContent='请使用音频控件播放。'})};
  stop.onclick = clearPlayback;voice.onchange = clearPlayback;segments.onchange = () => {const resume=active;clearPlayback();if(resume)play(segments.selectedIndex)};
  audio.onpause = () => {if(active && !audio.ended)start.textContent='继续'};
  audio.onplay = () => {start.textContent='暂停'};
  audio.onended = () => {const next=segments.selectedIndex+1;if(active&&next<segments.length)play(next);else {clearPlayback();segments.selectedIndex=0;status.textContent='本节朗读完毕。'}};
  window.addEventListener('pagehide',clearPlayback);
})();
