'use strict';
const byId = id => document.getElementById(id);
const node = (tag, text) => {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  return el;
};
const catalog = byId('issues');
let key;
let edition;
let request = 0;

async function readFile(name) {
  const response = await fetch('./' + name + '.bin', {cache:'no-cache', referrerPolicy:'no-referrer'});
  if (!response.ok) throw Error('unavailable');
  const data = new Uint8Array(await response.arrayBuffer());
  return crypto.subtle.decrypt({name:'AES-GCM', iv:data.subarray(0,12)}, key, data.subarray(12));
}
async function readJSON(name) {
  return JSON.parse(new TextDecoder().decode(await readFile(name)));
}
function makeTable(rows) {
  const table = node('table');
  const header = table.createTHead().insertRow();
  for (const title of rows[0]) {
    const cell = node('th',title); cell.scope = 'col'; header.append(cell);
  }
  const body = table.createTBody();
  for (const values of rows.slice(1)) {
    const row = body.insertRow();
    values.forEach((value,i) => {
      const cell = node(i ? 'td' : 'th',value);
      if (i) cell.dataset.heading = rows[0][i];
      else cell.scope = 'row';
      row.append(cell);
    });
  }
  return table;
}
function showSection(index) {
  const section = edition.sections[index];
  const pane = byId('content');
  pane.replaceChildren(node('h2',index ? section.title : '本期要点'));
  for (const block of section.blocks) {
    if (block.type === 'table') pane.append(makeTable(block.rows));
    else if (block.type === 'links') {
      const p = node('p'); p.className = 'sources';
      for (const source of block.links) {
        const a = node('a',source.label);
        a.href = source.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        p.append(a);
      }
      pane.append(p);
    } else pane.append(node(block.type === 'heading' ? 'h3':'p',block.text));
  }
  [...byId('chapters').children].forEach((b,i) => b.setAttribute('aria-pressed',String(i===index)));
}
async function chooseEdition(day) {
  const ticket = ++request;
  const next = await readJSON(day+'-report');
  if (ticket !== request) return;
  if (next.date !== day || !next.sections.length) throw Error('invalid');
  edition = next; catalog.value = day;
  const [yyyy,mm,dd] = day.split('-');
  byId('date').textContent = yyyy+'年'+Number(mm)+'月'+Number(dd)+'日';
  byId('chapters').replaceChildren();
  const labels = ['本期要点','入围物业','待核物业','抵押债权','续建重整'];
  edition.sections.forEach((s,i) => {
    const button = node('button',edition.sections.length === 5 ? labels[i] : s.title);
    button.type = 'button';
    button.addEventListener('click',() => showSection(i)); byId('chapters').append(button);
  });
  showSection(0); byId('status').hidden = true; byId('reader').hidden = false;
  document.title = byId('reader').querySelector('h1').textContent+' · '+day+' · 数字殿堂';
}
const types = {pdf:'application/pdf',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
async function download(kind) {
  const button = byId(kind);
  const day = edition.date;
  button.disabled = true; byId('notice').textContent = '';
  try {
    const bytes = await readFile(day+'-'+kind);
    const url = URL.createObjectURL(new Blob([bytes],{type:types[kind]}));
    const a = node('a'); a.href = url; a.download = day+'-'+byId('reader').querySelector('h1').textContent+'.'+kind;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url),60000);
  } catch {
    byId('notice').textContent = '附件暂未加载，请重试。';
  } finally { button.disabled = false; }
}
async function start() {
  const token = new URLSearchParams(location.hash.slice(1)).get('k');
  if (!token || !/^[\w-]{43}$/.test(token)) {
    byId('status').textContent = '请使用完整的栏目专属链接打开日报。'; return;
  }
  try {
    const bytes = Uint8Array.from(atob(token.replace(/-/g,'+').replace(/_/g,'/')+'='),c => c.charCodeAt(0));
    key = await crypto.subtle.importKey('raw',bytes,{name:'AES-GCM'},false,['decrypt']);
    const days = await readJSON('editions');
    if (!days.length || !days.every(day => /^\d{4}-\d{2}-\d{2}$/.test(day))) throw Error('invalid');
    for (const day of days) catalog.add(new Option(day,day));
    const selected = new URL(location.href).searchParams.get('date');
    await chooseEdition(days.includes(selected) ? selected : days[0]);
    catalog.addEventListener('change',async () => {
      try {
        const day = catalog.value;
        await chooseEdition(day);
        if (edition.date === day) {
          const url = new URL(location.href); url.searchParams.set('date',day);
          history.replaceState(null,'',url); byId('notice').textContent = '';
        }
      } catch {
        catalog.value = edition.date; byId('notice').textContent = '所选日报暂未加载，请重试。';
      }
    });
    for (const kind of Object.keys(types)) byId(kind).addEventListener('click',() => download(kind));
  } catch { byId('status').textContent = '未能打开日报。请核对专属链接，或稍后重试。'; }
}
window.addEventListener('hashchange', () => location.reload());
start();
