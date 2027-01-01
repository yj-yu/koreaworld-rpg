import { routesByLibrary } from './reading-routes.js';
import { button, element, navigation, openDirectory, select, tr } from './directory-controls.js';
import { englishSite, provinceLoader } from './heritage-directory-core.js';
import { initialArea, libraryAreas, libraryFile } from './reading-areas.js';
import { collectionRows as libraryRows, selectCollections as selectLibraries } from './reading-catalog.js';

const pageSize = 5;
const digits = n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');

function filters(root,dialog,rows,options,en,region) {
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
  const areas = new Map();
  for (const {area} of rows) areas.set(area.name,en?area.en:area.name);
  const districts = [...areas].sort((a,b)=>a[1].localeCompare(b[1],en?'en':'ko'));
  const district = select(form,[['',en?'All districts':'모든 시군구'],...districts]);
  const order = select(form,[['near',tr('가까운 순')],['books',en?'Most books':'장서 많은 순'],
    ['seats',en?'Most seats':'열람석 많은 순']]);
  order.setAttribute('aria-label',en?'Sort by':'정렬 기준');
  const seats = select(form,[[0,en?'All seat counts':'열람석 전체'],[50,en?'50+ seats':'50석 이상'],
    [100,en?'100+ seats':'100석 이상'],[200,en?'200+ seats':'200석 이상']]);
  const books = select(form,[[0,en?'All book counts':'장서 전체'],[10000,en?'10,000+ books':'1만 권 이상'],
    [50000,en?'50,000+ books':'5만 권 이상'],[100000,en?'100,000+ books':'10만 권 이상']]);
  const lastTrip = {};
  let busPins, byBus = false, revision = 0;
  const busLabel = en?'Libraries with connecting buses':'연계 버스가 있는 도서관';
  const buses = button(form,busLabel,async()=>{
    if (!dialog.open || !dialog.contains(form) || buses.disabled) return;
    const current = ++revision;
    buses.disabled = true;
    try {
      if (!busPins) {
        const { pins } = await import('./reading-bus-pins.js');
        if (revision!==current || !dialog.open || !dialog.contains(form)) return;
        busPins = routesByLibrary(pins(region));
      }
      buses.textContent = busLabel;
      setBusFilter(!byBus);
    } catch {
      if (revision===current) buses.textContent = tr('다시 시도')+' / '+busLabel;
    } finally {
      if (revision===current) buses.disabled = false;
    }
  });
  buses.className = 'md-wide';
  buses.setAttribute('aria-label',busLabel);
  buses.setAttribute('aria-pressed','false');
  function setBusFilter(value) {
    byBus = value;
    if (!value) lastTrip.data = lastTrip.row = null;
    buses.setAttribute('aria-pressed',String(value));
    buses.textContent = value ? (en?'Show all libraries':'모든 도서관 보기') : busLabel;
    update();
  }
  button(form,tr('검색 초기화'),()=>{revision++;buses.disabled=false;form.reset();setBusFilter(false);}).className = 'md-wide';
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
    if (!end && byBus) {
      element('p',list,en
        ? 'No matching library has a bus link in this guide. Other services may exist.'
        : '조건에 맞는 도서관의 연계 버스 자료가 없습니다. 실제 운행 여부는 별도로 확인하세요.');
    } else if (!end) element('p',list,en?'No matching libraries.':'조건에 맞는 도서관이 없습니다.');
    for (let i=start;i<end;i++) {
      const row = matches[i];
      const item = element('article',list);
      const name = en?row.en:row.name;
      element('strong',item,name);
      if (row.yearbook) {
        element('div',item,en?row.area.en:row.area.name);
        element('small',item,[tr('열람석')+' '+digits(row.seats),tr('인쇄 도서')+' '+digits(row.books)].join(' / '));
        element('small',item,tr('문화체육관광부 전국 문화기반시설 총람')+' / '+row.date);
        element('small',item,tr('위치는 이 자료에서 확인할 수 없습니다.'));
        continue;
      }
      if (row.alias) {
        element('small',item,tr('2026년 문화기반시설 총람 명칭')+' / '+(en?row.alias.en:row.alias.name));
      }
      element('div',item,(en?row.area.en:row.area.name)+' / '+(row.distance/1000).toFixed(1)+' km');
      const inventory = [];
      if (row.seats) inventory.push(digits(row.seats)+(en?' seats':'석'));
      if (row.books) inventory.push(digits(row.books)+(en?' books':'권'));
      element('small',item,[...inventory,row.date].join(' / '));
      navigation(dialog,item,row,name,options);
      if (byBus) {
        const bus = button(item,tr('공공도서관 가는 버스'),async()=>{
          bus.disabled = true;
          try {
            const { showLibraryBus } = await import('./reading-bus.js');
            if (!dialog.open || !dialog.contains(bus)) return;
            bus.textContent = tr('공공도서관 가는 버스');
            showLibraryBus(dialog,options,row,busPins(row),en,lastTrip);
          } catch {
            bus.textContent = tr('다시 시도')+' / '+tr('공공도서관 가는 버스');
          } finally {
            bus.disabled = false;
          }
        });
        bus.style.marginTop = '8px';
      }
    }
  }
  function update() {
    lastQuery = query.value;
    matches = selectLibraries(rows,{region,query:query.value,district:district.value,
      seats:Number(seats.value),books:Number(books.value),order:order.value});
    if (byBus) matches = matches.filter(r=>busPins(r)!==undefined);
    page = 0;
    draw();
  }
  // Keep the current cards during IME composition. Browsers can also
  // send an input event immediately after the committed text.
  let lastQuery = '';
  function search() {
    if (lastQuery !== query.value) update();
  }
  query.addEventListener('compositionend',search);
  query.oninput = event=>{ if (!event.isComposing) search(); };
  district.onchange = order.onchange = seats.onchange = books.onchange = update;
  draw();
  return ()=>{
    revision++;
    query.onfocus = null;
    query.removeEventListener('compositionend',search);
    for (const control of form.querySelectorAll('select,input')) control.onchange = control.oninput = null;
    busPins = null;
    lastTrip.data = lastTrip.row = null;
    list.replaceChildren();
  };
}

export function openReadingDirectory(options,cd) {
  const view = openDirectory('reading-directory','공공도서관 장서와 열람석','등록 자료 불러오는 중');
  if (!view) return;
  const {dialog,status,controller} = view;
  const en = !!window.__i18n?.on;
  const directory = element('div',dialog);
  const relay = button(directory,en?'Book delivery':'책 배달',async()=>{
    if (!dialog.open || relay.disabled) return;
    relay.disabled = true;
    const scroll = dialog.scrollTop;
    const trip = new AbortController();
    const closeTrip = () => trip.abort();
    controller.signal.addEventListener('abort',closeTrip,{once:true});
    const panel = element('section',dialog,null,'relay-panel');
    panel.setAttribute('translate','no');
    function back() {
      controller.signal.removeEventListener('abort',closeTrip);
      trip.abort();
      panel.remove();
      directory.hidden = false;
      relay.disabled = false;
      relay.focus({preventScroll:true});
      dialog.scrollTop = scroll;
    }
    directory.hidden = true;
    const loading = element('p',panel,tr('등록 자료 불러오는 중'));
    button(panel,en?'Back to directory':'도서관 목록으로',back);
    try {
      const {openRelay} = await import('./library-relay/view.js');
      if (trip.signal.aborted || !dialog.open) return;
      await openRelay({panel,dialog,options,cd,region:province.value,signal:trip.signal,back,en});
    } catch {
      if (trip.signal.aborted || !dialog.open) return;
      panel.replaceChildren(loading);
      loading.textContent = tr('등록 자료를 불러오지 못했습니다.');
      button(panel,en?'Back to directory':'도서관 목록으로',back);
    }
  });
  relay.className = 'relay-open';
  relay.setAttribute('aria-label',relay.textContent);
  const style = element('link',dialog);
  style.rel = 'stylesheet';
  style.href = new URL('./library-relay/relay.css',import.meta.url).href;
  const bar = element('div',directory,null,'md-bar');
  const province = select(bar,libraryAreas.map(([name,label])=>[name,en?label:name]));
  province.setAttribute('aria-label',tr('모든 지역'));
  province.value = initialArea(options,cd?.core?.cityAt);
  element('small',bar,'data.go.kr 15013109');
  element('small',directory,en
    ? 'Counts are from the date shown. Current availability and opening hours are unknown.'
    : '열람석과 장서 수는 표시된 기준일의 등록 자료입니다. 현재 빈자리와 대출, 개방 여부는 알 수 없습니다.');
  const root = element('div',directory);
  const load = provinceLoader(controller.signal,libraryFile,libraryAreas);
  let dispose;
  controller.signal.addEventListener('abort',()=>{ province.onchange = null; dispose?.(); },{once:true});
  function change() {
    dispose?.();
    dispose = null;
    root.replaceChildren();
    status.hidden = false;
    status.textContent = tr('등록 자료 불러오는 중');
    const key = province.value;
    return load(key,page=>{
      if (!dialog.open) return;
      const rows = libraryRows(page,key,options.position,s=>englishSite(s,window.__i18n));
      dispose = filters(root,dialog,rows,options,en,key);
      status.hidden = true;
    },()=>{
      if (!dialog.open) return;
      root.replaceChildren();
      status.textContent = tr('등록 자료를 불러오지 못했습니다.');
      button(root,tr('다시 시도'),change).className = 'reading-retry';
    });
  }
  province.onchange = change;
  return change();
}
