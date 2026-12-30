import { element, button, tr } from './directory-controls.js';

const normalize = v=>v.toLowerCase().normalize('NFC').replace(/[\s()'\-]/g,'');
const english = (lang,text)=>lang?.en?.(text) || text;
export const displayStation = (station,lang=window.__i18n) => lang?.on ?
  english(lang,station.name) : station.name.replace(/역?$/,'역');

// The province rail station labels already have bilingual entries. Keep
// references to the live station objects, and build English keys only for
// a Latin query. Identically named lines do not merge station identities.
export function stationPicker(stations,position,lang) {
  const keys = new Map();
  function lineKey(line,latin) {
    let pair = keys.get(line);
    if (!pair) keys.set(line,pair={ko:normalize(line.name)});
    return latin ? pair.en ??= normalize(english(lang,line.name)) : pair.ko;
  }
  const rows = stations.map(station=>({station,ko:normalize(station.name.replace(/역?$/,'역')),
    distance:0}));
  let lastX, lastZ;
  // The planner can stay open while a train is moving. Take a snapshot
  // on a new lookup, leaving the current page stable between user actions.
  // Reuse the same rows, including translations cached by earlier queries.
  function locate() {
    const {x,z} = position;
    if (x===lastX && z===lastZ) return;
    lastX=x;
    lastZ=z;
    for (const row of rows) row.distance=Math.hypot(row.station.x-x,row.station.z-z);
    rows.sort((a,b)=>a.distance-b.distance || a.station.i-b.station.i);
  }
  function find(query) {
    locate();
    const text = normalize(query).replace(/station$/,'');
    if (!text) return rows;
    const latin = /[a-z]/.test(text) && !/[가-힣]/.test(text), exact=[], prefix=[], other=[];
    for (const row of rows) {
      const station = row.station;
      const name = latin ? row.en ??= normalize(english(lang,station.name)).replace(/station$/,'') : row.ko;
      if (name===text || !latin && name===text+'역') exact.push(row);
      else if (name.startsWith(text)) prefix.push(row);
      else if (name.includes(text) || station.lines.some(l=>lineKey(l,latin).includes(text))) other.push(row);
    }
    return exact.concat(prefix,other);
  }
  return {find,get nearest() { locate(); return rows[0].station; }};
}

// Only mount six results at a time. A long native picker is expensive on
// a phone and makes it difficult to distinguish stations on different lines.
export function chooseStation(root,picker,caption,select,cancel) {
  root.replaceChildren();
  const form = element('form',root,null,'md-filters');
  const search = element('input',form,null,'md-search');
  search.type = 'search';
  search.placeholder = tr(caption)+' / '+tr('역 이름 또는 노선명');
  search.setAttribute('aria-label',search.placeholder);
  const paging = element('div',root,null,'md-bar');
  const prev = button(paging,tr('이전'),()=>{ page--; render(); });
  const status = element('output',paging);
  status.setAttribute('aria-live','polite');
  const next = button(paging,tr('다음'),()=>{ page++; render(); });
  const choices = element('div',root,null,'md-filters');
  if (cancel) button(root,tr('경로로 돌아가기'),cancel);
  let rows, page;
  function render() {
    const first = page*6;
    prev.disabled = !page;
    next.disabled = first+6>=rows.length;
    status.textContent = rows.length ? (first+1)+' - '+Math.min(rows.length,first+6)+' / '+rows.length : tr('검색 결과 없음');
    choices.replaceChildren();
    for (const {station,distance} of rows.slice(first,first+6)) {
      const item = button(choices,displayStation(station),()=>select(station));
      element('small',item,tr(station.lines[0].name)+' / '+(distance/1000).toFixed(1)+' km');
    }
  }
  function update() { rows = picker.find(search.value); page=0; render(); }
  search.oninput = update;
  form.onsubmit = e=>{
    e.preventDefault();
    if (rows[page*6]) select(rows[page*6].station);
  };
  update();
}
