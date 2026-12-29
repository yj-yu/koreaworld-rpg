import { button, element, navigation, openDirectory, select, tr } from './directory-controls.js';
import { englishSite, provinceLoader } from './heritage-directory-core.js';
import { initialArea, libraryAreas, libraryFile } from './reading-areas.js';
import { libraryRows, selectLibraries } from './reading-catalog.js';

const pageSize = 5;
const digits = n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');

function filters(root,dialog,rows,options,en) {
  const form = element('form',root,null,'md-filters');
  form.onsubmit = e=>e.preventDefault();
  const query = element('input',form,null,'md-search');
  query.type = 'search';
  query.maxLength = 100;
  // Give a Latin search a head start while the keyboard opens. A quick
  // paste can still match every row synchronously. Do not keep warming
  // removed provinces or a dialog that has already been dismissed.
  let cursor = 0, pending = false;
  function warm() {
    pending = false;
    if (!dialog.open || !query.isConnected || document.activeElement!==query) return;
    const until = performance.now()+2;
    while (cursor<rows.length) {
      const row = rows[cursor++];
      void row.area.search;
      void row.search;
      if (performance.now()>=until) break;
    }
    if (cursor<rows.length) schedule();
  }
  function schedule() {
    if (pending) return;
    pending = true;
    if (globalThis.scheduler?.postTask) globalThis.scheduler.postTask(warm,{priority:'background'});
    else setTimeout(warm,0);
  }
  query.onfocus = ()=>{
    if (cursor<rows.length) schedule();
  };
  query.placeholder = en?'Library or district':'도서관 이름 또는 시군구';
  query.setAttribute('aria-label',query.placeholder);
  const areas = new Map(rows.map(r=>[r.area.name,en?r.area.en:r.area.name]));
  const districts = [...areas].sort((a,b)=>a[1].localeCompare(b[1],en?'en':'ko'));
  const district = select(form,[['',en?'All districts':'모든 시군구'],...districts]);
  const order = select(form,[['near',tr('가까운 순')],['books',en?'Most books':'장서 많은 순'],
    ['seats',en?'Most seats':'열람석 많은 순']]);
  order.setAttribute('aria-label',en?'Sort by':'정렬 기준');
  const seats = select(form,[[0,en?'All seat counts':'열람석 전체'],[50,en?'50+ seats':'50석 이상'],
    [100,en?'100+ seats':'100석 이상'],[200,en?'200+ seats':'200석 이상']]);
  const books = select(form,[[0,en?'All book counts':'장서 전체'],[10000,en?'10,000+ books':'1만 권 이상'],
    [50000,en?'50,000+ books':'5만 권 이상'],[100000,en?'100,000+ books':'10만 권 이상']]);
  button(form,tr('검색 초기화'),()=>{form.reset();update();}).className = 'md-wide';
  const nav = element('div',root,null,'md-bar');
  const prev = button(nav,tr('이전'),()=>{page--;draw();});
  const count = element('output',nav);
  count.setAttribute('aria-live','polite');
  const next = button(nav,tr('다음'),()=>{page++;draw();});
  const list = element('div',root);
  let page = 0, matches = rows;
  function draw() {
    const start = page*pageSize, end = Math.min(start+pageSize,matches.length);
    list.replaceChildren();
    prev.disabled = start===0;
    next.disabled = end===matches.length;
    count.textContent = end ? (start+1)+' - '+end+' / '+matches.length : '0';
    if (!end) element('p',list,en?'No matching libraries.':'조건에 맞는 도서관이 없습니다.');
    for (let i=start;i<end;i++) {
      const row = matches[i];
      const item = element('article',list);
      const name = en?row.en:row.name;
      element('strong',item,name);
      element('div',item,(en?row.area.en:row.area.name)+' / '+(row.distance/1000).toFixed(1)+' km');
      const inventory = [];
      if (row.seats) inventory.push(digits(row.seats)+(en?' seats':'석'));
      if (row.books) inventory.push(digits(row.books)+(en?' books':'권'));
      element('small',item,[...inventory,row.date].join(' / '));
      navigation(dialog,item,row,name,options);
    }
  }
  function update() {
    matches = selectLibraries(rows,{query:query.value,district:district.value,
      seats:Number(seats.value),books:Number(books.value),order:order.value});
    page = 0;
    draw();
  }
  query.oninput = district.onchange = order.onchange = seats.onchange = books.onchange = update;
  draw();
}

export function openReadingDirectory(options,cd) {
  const view = openDirectory('reading-directory','공공도서관 장서와 열람석','등록 자료 불러오는 중');
  if (!view) return;
  const {dialog,status,controller} = view;
  const en = !!window.__i18n?.on;
  const bar = element('div',dialog,null,'md-bar');
  const province = select(bar,libraryAreas.map(([name,label])=>[name,en?label:name]));
  province.setAttribute('aria-label',tr('모든 지역'));
  province.value = initialArea(options,cd?.core?.cityAt);
  element('small',bar,'data.go.kr 15013109');
  element('small',dialog,en
    ? 'Counts are from the date shown. Current availability and opening hours are unknown.'
    : '열람석과 장서 수는 표시된 기준일의 등록 자료입니다. 현재 빈자리와 대출, 개방 여부는 알 수 없습니다.');
  const root = element('div',dialog);
  const load = provinceLoader(controller.signal,libraryFile,libraryAreas);
  function change() {
    root.replaceChildren();
    status.hidden = false;
    status.textContent = tr('등록 자료 불러오는 중');
    const key = province.value;
    return load(key,page=>{
      if (!dialog.open) return;
      const rows = libraryRows(page,key,options.position,s=>englishSite(s,window.__i18n));
      filters(root,dialog,rows,options,en);
      status.hidden = true;
    },()=>{
      if (!dialog.open) return;
      root.replaceChildren();
      status.textContent = tr('등록 자료를 불러오지 못했습니다.');
      button(root,tr('다시 시도'),change);
    });
  }
  province.onchange = change;
  return change();
}
