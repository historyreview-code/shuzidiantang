import {visibleChart,chartName,noise,terrainNames,BEACON_GOAL} from './charts.mjs';

const palettes = {meadow:['#bcc997','#c9cf9f','#c5ce9e'],grove:['#a9bf91','#b4c69a','#afc49a'],rock:['#c1c1a7','#c8c7ad','#c1c5aa'],dune:['#e0cda0','#dfd0a7','#e2d2a6'],tower:['#dec994','#d6c592','#dbc496']};
const seasons={
  spring:{sea:['#d2e5c4','#bddcc3','#a9cfc0'],grass:['#c9d99e','#b6d3a3'],mark:'<g fill="#eaa9b5"><circle cx="-15" cy="7" r="2"/><circle cx="-12" cy="5" r="2"/><circle cx="-12" cy="9" r="2"/></g>'},
  summer:{sea:['#c1e9cf','#9ed5c5','#85c6b9'],grass:['#abc88c','#97bc8e'],mark:'<path d="M-20 13q4-2 9-1t8 0" stroke="#eaf1ce" fill="none" stroke-width="1.8"/>'},
  autumn:{sea:['#dde2c4','#c7d7bf','#b4ccbc'],grass:['#d7c385','#bdb87c'],mark:'<path d="M-17 10q-3-6 5-8 2 7-5 8" fill="#c4824d"/>'},
  winter:{sea:['#d5e7e2','#bed9d6','#a6c9cc'],grass:['#c4ceae','#b7c8b0'],mark:'<path d="M-15 3v8m-3.5-6 7 4m-7 0 7-4" stroke="#f8fff3" stroke-width="1.7"/>'}
};
export const point = t=>({x:65+Math.sqrt(3)*30*(t.col+(t.row%2)/2),y:37+45*t.row});
const corners = r=>Array.from({length:6},(_,i)=>{const a=(i*60-90)*Math.PI/180;return (r*Math.cos(a)).toFixed(2)+','+(r*Math.sin(a)).toFixed(2);}).join(' ');
const poly = corners(30);
export const escapeHTML = v=>String(v ?? '').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const glyphs = {
  camp:'<path d="M-10 6 0-8 10 6z" fill="#c88954" stroke="#6e674c"/><path d="m-3 6 3-6 3 6z" fill="#6e674c"/>',
  market:'<path d="M-8 8V-2m16 0V8M-10 8h20" fill="none" stroke="#78593e" stroke-width="2"/><path d="M-11-2-7-8H7l4 6z" fill="#eeb569" stroke="#896a4d"/><path d="M-5-7-7-2m8-5 1 5" stroke="#a2523d" stroke-width="3"/>',
  shell:'<path d="M-4 10Q-23-3-12-11q4-4 7-1 5-7 10-1 6-4 9 3 8 7-9 20z" fill="#f3d5ae" stroke="#956749" stroke-width="1.6"/><path d="M0 9l-12-17M1 8l-6-19M2 8l2-21M3 9l10-18" fill="none" stroke="#b88064"/>',
  star:'<path d="m0-16 4 11 12 2-9 7 3 12-10-6-10 6 3-12-9-7 12-2z" fill="#efca78" stroke="#987335"/>',
  moon:'<path d="M6-15a15 15 0 1 0 8 25A16 16 0 0 1 6-15" fill="#e9c368" stroke="#917344"/><circle cx="8" cy="-2" r="2" fill="#ffe39b"/>',
  lantern:'<path d="M0-19v5m0 25v6m-3-3v5m6-5v5" stroke="#ad6c39" stroke-width="2"/><rect x="-13" y="-12" width="26" height="22" rx="9" fill="#c66746" stroke="#92503e"/><path d="M-7-13H7M-7 11H7m-8-22Q-7 0-1 9m3-20Q8 0 2 9" fill="none" stroke="#ebbb6e" stroke-width="2"/>',
  sail:'<path d="M0-18v25m-16 1q15 6 31-1l-5 8h-18z" fill="#af7456" stroke="#755b43"/><path d="m-2-16-12 20h12zm4 2L14 4H2z" fill="#e0ae54" stroke="#87683e"/>',
  pine:'<path d="M0 3v7" stroke="#4e6952" stroke-width="2"/><path d="M0-13l-6 10h3l-5 7q7 4 16 0l-5-7h3z" fill="#688667" stroke="#506e58" stroke-width=".9"/><path d="M0-11l-1 13-5 2" fill="none" stroke="#aab894" stroke-width="1"/>',
  grove:'<use href="#pine" transform="translate(-8 1) scale(.78)"/><use href="#pine" transform="translate(8 0) scale(.89)"/><use href="#pine" transform="translate(0 5)"/>',
  meadow:'<path d="M-14 7q9 2 15 0m3-4 9 .6" fill="none" stroke="#9eae7b"/><path d="m-9 4-2-4m2 4 1-7m0 7 3-4m10 0 1-4m0 4 3-2" fill="none" stroke="#81986b" stroke-width="1.2"/><circle cx="-10.5" cy="-1" r="1.6" fill="#e4c775"/><circle cx="7" cy="-5" r="1.6" fill="#eee3ab"/>',
  rock:'<path d="m-20 9 12-15 6 7 9-16L22 9z" fill="#a5ab98" stroke="#798879" stroke-width="1.2"/><path d="m7-15 3 13 4-1 8 12H4l-6-8z" fill="#87968a"/><path d="m7-15-7 12 4-3 3 2 3-3 3 2z" fill="#e5e1c9"/><path d="m-8-6-5 7 4-2 3 2 1-3z" fill="#e3ddc3"/>',
  dune:'<path d="M-18 6q9-8 19-1t16-2M-12 10q7-4 12-1" fill="none" stroke="#bfa771"/><path d="m3 1 2-8m-2 8 6-5m-6 5-2-5" fill="none" stroke="#968c5e"/><path d="m-14-3 2-1m1 2 1-1m15 10 2-1" stroke="#b89e6b"/>',
  tower:'<ellipse cx="1" cy="13" rx="17" ry="4" fill="#9e9a76"/><path d="M-8 12l3-23h10l4 23z" fill="#f1e7c5" stroke="#5d695b" stroke-width="1.3"/><path d="m-6-2 12-3 1 5-14 4z" fill="#b66548"/><path d="M-3 12V7q3-4 6 0v5" fill="#5b685b"/><path d="M-6-12v-7h12v7m-14 1h16" fill="#e4ca84" stroke="#4b6259" stroke-width="1.5"/><path d="m-9-19 9-7 9 7z" fill="#916348" stroke="#526457" stroke-width="1.2"/><path d="M0-24v-4M0-18v6" stroke="#566658" stroke-width="1.4"/>',
  flag:'<path d="M0 9v-18" stroke="#514e3d" stroke-width="2"/><path d="M1-9q4-3 11 0l-3 3 3 2q-5-2-11 0z" fill="currentColor" stroke="#675b41" stroke-width="1"/>',
  boat:'<path d="M-19 5q17 4 35-1l-7 7h-19z" fill="#9c7354" stroke="#5b756c" stroke-width="1.3"/><path d="M0 5v-26" stroke="#63776b" stroke-width="1.4"/><path d="m-2-20-12 22 12-2z" fill="#f2e9c7" stroke="#9b9a7f"/><path d="M2-16 12 0 2-1z" fill="#d6b78b" stroke="#9b9279"/><path d="M-23 14q12 3 20 0m10-1q9 1 15-2" fill="none" stroke="#7fa99e"/>'
};
export const defs = () => Object.entries(glyphs).map(([key,s])=>'<g id="'+key+'">'+s+'</g>').join('');
function compass(x,y) {
  return `<g transform="translate(${x} ${y})" fill="none" stroke="#537c70"><circle r="24" stroke-width=".8"/><circle r="20" stroke-dasharray="1 4" opacity=".7"/>
  <path d="M0-32 5-5 29 0 5 5 0 32-5 5-29 0-5-5z" fill="#dfdfbb" stroke-width=".8"/>
  <path d="M0-32v32l-5-5zM29 0H0l5-5zM0 32V0l5 5zM-29 0H0l-5 5z" fill="#608376" stroke="none"/>
  <circle r="3" fill="#f0e5be"/><text y="-39" fill="#52786c" stroke="none" font-size="13" text-anchor="middle" font-family="Georgia">N</text></g>`;
}
function towerLight(x,y) {
  return `<g transform="translate(${x} ${y-15})" fill="#ffdc75"><circle r="11" opacity=".5"/><path d="M-11-2-26-5v6zM11-2l15-3v6z" opacity=".8"/></g>`;
}
const texture = Array.from({length:150},(_,i)=>{
  const x=Math.round(noise(i+421)*788), y=Math.round(noise(i+931)*436);
  return `<path d="M${x} ${y}q4-2 8 0t8 0" />`;
}).join('');
export function renderMap(svg,state,selected) {
  const tiles=visibleChart(state), land=[],shore=[],art=[];
  const season=seasons[state.tides?.season] || seasons.spring;
  for (const t of tiles) {
    const {x,y}=point(t), g='translate('+x.toFixed(2)+' '+y+')';
    const info=state.places[t.id] || {};
    shore.push(`<polygon transform="${g}" points="${poly}"/>`);
    const colors=palettes[t.terrain];
    let color=colors?colors[Math.floor(noise(t.seed+11)*3)]:'#ead6a1';
    if(t.terrain==='grove')color=season.grass[1];
    if(t.terrain==='meadow')color=season.grass[0];
    const title=t.event?.title || info.title || t.beacon || terrainNames[t.terrain];
    land.push(`<g class="hex" data-tile="${t.id}" tabindex="${t.id===selected?'0':'-1'}" role="button" aria-pressed="${t.id===selected}" aria-label="${escapeHTML(t.id+' '+title)}" transform="${g}"><title>${escapeHTML(t.id+' · '+title)}</title><polygon class="face" points="${poly}" fill="${info.title ? (info.mine?'#cad5a3':'#e5c797') : color}"/><use href="#${t.terrain}" transform="scale(${t.beacon?1.08:.9})"/>${t.event ? '<circle r="24" fill="none" stroke="#a77735" stroke-dasharray="3 3"/>' : (t.terrain==='meadow' || t.terrain==='grove' ? season.mark : '')}${info.title ? '<use href="#flag" transform="translate(11 -7) scale(.68)" color="'+(info.mine?'#226958':'#b26744')+'"/>' : ''}</g>`);
    if(info.fenced)art.push('<polygon transform="'+g+'" points="'+corners(25)+'" fill="none" stroke="#87582e" stroke-width="3.5" stroke-dasharray="6 2"/>');
    const building=state.buildings?.[t.id];
    if(building)art.push('<g transform="'+g+'"><path d="m-12 0 12-9 13 8v12L0 16l-12-5z" fill="#e9ce9c" stroke="#755e46"/><path d="m-15 0 8-11 12-1 11 10L1 5z" fill="'+({slate:'#375d76',terra:'#b85436',sage:'#648864'}[building.roof]||'#b85436')+'"/><path d="M1 5v10" stroke="#9c825e"/></g>');
    if(t.event && t.event.stage!=='shore')art.push('<use href="#'+t.event.stage+'" transform="translate('+(x+12)+' '+(y+12)+')"/>');
    if(t.beacon && info.visits>=BEACON_GOAL) art.push(towerLight(x,y));
    if(t.id===selected) art.push(`<g transform="${g}" class="selected-hex"><polygon points="${corners(28)}" fill="none" stroke="#1c574b" stroke-width="3.5"/><polygon points="${corners(24.8)}" fill="none" stroke="#f6f0c8" stroke-width="1.4" stroke-dasharray="3 4"/><circle cy="-27" r="4" fill="#f1d58c" stroke="#275c4d" stroke-width="2"/></g>`);
  }
  svg.innerHTML=`<title>${chartName(state.volume)}互动海图</title><defs>${defs()}<g id="coasts">${shore.join('')}</g>
  <radialGradient id="sea"><stop stop-color="${season.sea[0]}"/><stop offset=".72" stop-color="${season.sea[1]}"/><stop offset="1" stop-color="${season.sea[2]}"/></radialGradient>
  <pattern id="sea-grid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0v48" fill="none" stroke="#608e7c" stroke-width=".6" opacity=".21"/><path d="M0 3V0h3" fill="none" stroke="#6d9985" opacity=".5"/></pattern></defs>
  <rect width="788" height="436" fill="url(#sea)"/><rect width="788" height="436" fill="url(#sea-grid)"/>
  <g fill="none" stroke="#6fa595" stroke-width=".9" opacity=".48">${texture}</g>
  <g fill="none" stroke="#729b8d" stroke-width="1" opacity=".38"><path d="M41 400 690 27M80 65l572 304M84 64l315 338" stroke-dasharray="5 7"/></g>
  ${compass(76,80)}
  <path d="M61 281C145 256 101 177 170 177M389 142Q434 166 490 99M572 265Q660 310 669 360" fill="none" stroke="#618d7d" stroke-dasharray="3 6" stroke-linecap="round" opacity=".75"/>
  <g stroke-linejoin="round" fill="#d4e4ce"><use href="#coasts" stroke="#93bfad" stroke-width="25"/><use href="#coasts" stroke="#c2dfc9" stroke-width="21"/><use href="#coasts" stroke="#e3ead1" stroke-width="13"/><use href="#coasts" stroke="#8ba18a" stroke-width="5.8"/><use href="#coasts" stroke="#eee1b8" stroke-width="3.2"/></g>
  ${land.join('')}<g pointer-events="none">${art.join('')}</g>
  <g class="sea-label" pointer-events="none"><text x="268" y="30">北 岬</text><text x="697" y="242">白 帆 湾</text><text x="66" y="372">西 锚 地</text><text x="547" y="411">南 星 海</text></g>
  <use href="#boat" transform="translate(121 223) scale(.95)"/><use href="#boat" transform="translate(626 323) scale(.65)"/>
  <g transform="translate(45 407)" fill="none" stroke="#557c6c" stroke-width="1.1"><path d="M0-3v6m0-3h48m-24-3v6m24-6v6"/><path d="M0 0h24" stroke-width="3"/></g>
  <text x="104" y="410" class="map-small">2 海里</text><g id="flat-crew" aria-hidden="true" pointer-events="none"></g>`;
}
export function landscape(terrain) {
  // This separate miniature uses the symbols defined in the live chart.
  const icon=terrain || 'meadow';
  return `<svg viewBox="0 0 260 78" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="260" height="78" fill="#ece9ce"/>
  <circle cx="193" cy="23" r="12" fill="#dec994"/><path d="M0 45q35-16 68 0t61-4 65-1 66-7v45H0" fill="#c6d1ae"/>
  <path d="M0 57q34-10 76 1t76-6 73-2 35 3v27H0" fill="#a9c2a2"/>
  <path d="M0 66q59-12 86 0t67-1 107-4v17H0" fill="#d5ddbb"/>
  <g opacity=".5" fill="none" stroke="#8fa68b"><path d="M5 68q32-9 65-2m90 4q42-7 69-4m-48 7 20-2"/></g>
  <use href="#${icon}" transform="translate(135 48) scale(${icon==='tower'?1.35:1.45})"/>${icon==='grove'?'<use href="#pine" transform="translate(106 52) scale(.9)"/>':''}
  <path d="m41 20 4-2 4 2m5-5 3-1 4 1m111 19 4-2 3 1" fill="none" stroke="#859782" stroke-width="1.4"/></svg>`;
}
