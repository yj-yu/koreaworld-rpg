import { tableWeekday } from '../lib/kr-holidays.js';
import { areas } from './connection-index.js';
import { categories, tourCategories, tourLabels, connections, filterConnections, hubTypes, nearestArea, serviceDay, targets, acceptsPack } from './connection-core.js';
import { element, button, select, checkbox, openDirectory, navigation, tr } from './directory-controls.js';
import { englishSite, provinceLoader } from './heritage-directory-core.js';

const PAGE = 4;
const display = s => window.__i18n?.on ? englishSite(s,window.__i18n) : s;
const label = (field,text) => field.setAttribute('aria-label',tr(text));

function routeCard(item,dialog,options,{pair,routes,reverse},filters,kinds) {
  let back = filters.back;
  function render(list) {
    item.replaceChildren();
    const {terminal,site} = pair;
    const [from,to] = back ? [site,terminal] : [terminal,site];
    element('strong',item,from.label+' → '+to.label);
    element('small',item,[terminal.county,tr(kinds[site.type]),
      terminal.exit ? tr('역 출구 기준') : tr(hubTypes[terminal.type])+' '+(terminal.distance/1000).toFixed(1)+' km'].join(' / '));
    const bar = element('div',item,null,'md-bar');
    const route = select(bar,list.map(({line},i)=>[i,tr('노선 번호')+' '+line.label]));
    label(route,'노선 선택');
    bar.style.flexWrap = 'wrap';
    route.style.flex = '1 1 8rem';
    if (reverse) button(bar,tr('반대 방향 보기'),()=>{
      back = 1-back;
      // A line number in the query can differ on the way back.
      render(back===filters.back ? routes : filterConnections([pair],{...filters,back,query:''})[0].routes);
    });
    const details = element('div',item);
    function describe() {
      details.replaceChildren();
      const leg = list[Number(route.value)];
      const {board,alight,next,count,line,first,last} = leg;
      element('div',details,tr('승차 정류장')+' '+board.label+' → '+tr('하차 정류장')+' '+alight.label);
      element('small',details,tr('다음 정류장')+' '+next.label+' / '+tr('정류장 수')+' '+count);
      element('small',details,from.label+' → '+board.label+' '+first+' m / '+alight.label+' → '+to.label+' '+last+' m');
      const flags = [];
      if (line.est & 1) flags.push(tr('정류장 순서 추정'));
      if (line.est & 6) flags.push(tr('운행 횟수나 시각 일부 추정'));
      if (flags.length) element('small',details,flags.join(' / '));
      if (site.type==='ferry') element('small',details,tr('선착장은 물 위에 있어 가까운 버스 정류장으로 안내합니다.'));
      const points = targets(pair,leg,back);
      const target = select(details,points.map(([name,p],i)=>[i,tr(name)+' / '+p.label]));
      label(target,'지도에서 볼 곳');
      const actions = element('div',details);
      function choose() {
        actions.replaceChildren();
        const [,p] = points[Number(target.value)];
        navigation(dialog,actions,p,p.label,options);
      }
      target.onchange = choose;
      choose();
    }
    route.onchange = describe;
    describe();
  }
  render(routes);
}

export function renderArea(root,dialog,options,data,pinned,touring=false,menus={},signKinds) {
  const kinds = data.school ? {school:'학교 인근 정류장'} : signKinds ?? (touring ? tourCategories : categories);
  const form = element('form',root,null,'md-filters');
  form.onsubmit = e=>e.preventDefault();
  const query = element('input',form,null,'md-search');
  query.type = 'search';
  const hint = signKinds ? '읍면 이름, 간판, 정류장 또는 노선 번호' : pinned ? '목적지, 정류장 또는 노선 번호' : '역, 터미널, 정류장 또는 목적지';
  query.placeholder = tr(hint);
  label(query,hint);
  const hub = select(form,[['',tr('모든 환승 유형')],...Object.entries(hubTypes)
    .filter(([type])=>data.terms.some(t=>t.type===type)).map(([type,name])=>[type,tr(name)])]);
  const terminal = menus.terminal ??= select(form,[['',tr('모든 환승 지점')]]);
  if (!terminal.parentNode) form.appendChild(terminal);
  if (pinned) { hub.remove(); terminal.remove(); }
  const category = select(form,[['',tr('모든 목적지')]]);
  const direction = select(form,data.school
    ? [[0,tr('학교 방면')],[1,tr('환승지 방면')]]
    : [[0,tr('환승 지점에서 출발')],[1,tr('환승 지점으로 복귀')]]);
  const day = select(form,[[1,tr('평일')],[2,tr('토요일')],[4,tr('일요일과 공휴일')]]);
  const currentDay = ()=>String(serviceDay(window.__game?.weekday ?? tableWeekday()));
  day.value = currentDay();
  const both = checkbox(form,tr('왕복 노선만'));
  // All township links already require a verified stop order.
  const exact = checkbox(form,tr(signKinds ? '운행 횟수와 시각이 확인된 노선만' : '정류장 순서 추정 노선 제외'));
  if (signKinds) category.style.gridColumn = direction.style.gridColumn = '1 / -1';
  if (touring) exact.checked = exact.defaultChecked = exact.disabled = true;
  button(form,tr('검색 초기화'),()=>{ form.reset(); day.value=currentDay(); reviseHubs(); });
  const nav = element('div',root,null,'md-bar');
  if (data.library || data.school) {
    category.remove();
    exact.parentElement.remove();
  }
  const prev = button(nav,tr('이전'),()=>{ page--; draw(); });
  const count = element('output',nav);
  count.setAttribute('aria-live','polite');
  const next = button(nav,tr('다음'),()=>{ page++; draw(); });
  const list = element('div',root);
  let page, matches, filters, simple, ids;
  function refresh() {
    // Terminal indices in each pack can differ even for identical menus.
    const id = ids[terminal.selectedIndex-1];
    filters = {query:query.value,hub:hub.value,terminal:id==null ? '' : String(id),category:category.value,
      back:Number(direction.value),day:Number(day.value),both:both.checked,exact:signKinds ? true : exact.checked,timed:!!signKinds && exact.checked};
    // Without a search or additional filters, count pairs by departure
    // day only. Group directions and line numbers just for visible cards.
    simple = !pinned && !filters.query && !filters.hub && !filters.terminal &&
      !filters.category && !filters.both && (!filters.exact || touring);
    if (simple) {
      const runs = leg=>leg.line.days & filters.day;
      matches = data.pairs.filter(pair=>pair.legs[filters.back].some(runs));
    } else matches = filterConnections(data.pairs,filters);
    if (pinned) {
      const walk = row=>row.routes[0].first + row.routes[0].last;
      matches.sort((a,b)=>walk(a)-walk(b));
    }
    page = 0;
    draw();
  }
  function draw() {
    list.replaceChildren();
    const start = page*PAGE;
    prev.disabled = !page;
    next.disabled = start+PAGE>=matches.length;
    count.textContent = matches.length ? (start+1)+' - '+Math.min(matches.length,start+PAGE)+' / '+matches.length : '0';
    if (!matches.length) element('p',list,tr('조건에 맞는 버스가 없습니다.'));
    const visible = matches.slice(start,start+PAGE);
    for (const row of simple ? filterConnections(visible,filters) : visible) {
      routeCard(element('article',list),dialog,options,row,filters,touring ? tourLabels : kinds);
    }
  }
  function reviseHubs() {
    const names = [];
    ids = [];
    const destinations = [new Option(tr('모든 목적지'),'')];
    for (const t of data.terms) if (!hub.value || hub.value===t.type) {
      names.push(t.label+' / '+t.county);
      ids.push(t.id);
    }
    for (const [type,name] of Object.entries(kinds)) {
      if (data.pairs.some(p=>(!hub.value || hub.value===p.terminal.type) && p.site.type===type)) {
        destinations.push(new Option(tr(name),type));
      }
    }
    if (menus.names?.length!==names.length || names.some((name,i)=>name!==menus.names[i])) {
      terminal.replaceChildren(new Option(tr('모든 환승 지점'),''), ...names.map((name,i)=>new Option(name,i)));
      menus.names = names;
    }
    terminal.selectedIndex = 0;
    category.replaceChildren(...destinations);
    refresh();
  }
  hub.onchange = reviseHubs;
  query.oninput = refresh;
  for (const field of [terminal,category,direction,day,both,exact]) field.onchange = refresh;
  reviseHubs();
}

// The quest launcher passes the city API as its second argument.
export function openConnectionDirectory(options) {
  return openBusDirectory(options);
}

export function openBusDirectory(options,onward) {
  const title = onward ? '도착역 연계 버스' : '기차역과 터미널 연계 버스';
  const view = openDirectory('connection-directory',title,'버스 노선 불러오는 중');
  if (!view) return;
  const {dialog,status,controller} = view;
  if (!onward) {
    const choices = element('div',dialog,null,'md-bar');
    choices.style.flexWrap = 'wrap';
    choices.style.alignItems = 'stretch';
    function directory(title,retry,load) {
      const open = button(choices,tr(title),async()=>{
        open.disabled = true;
        try {
          const show = await load();
          if (!dialog.open) return;
          // Let the previous modal release its data and cancel its request.
          dialog.addEventListener('close',()=>show(options,renderArea,openConnectionDirectory,display,routeCard),{once:true});
          dialog.close();
        } catch {
          open.disabled = false;
          open.textContent = tr(retry);
        }
      });
      open.style.flex = '1 1 8rem';
      open.style.wordBreak = 'keep-all';
      return open;
    }
    directory('읍면 목적지로 환승 지점 찾기','목적지 목록 다시 불러오기',
      async()=>(await import('./township-arrivals/view.js')).openArrivals);
    directory('공공도서관 가는 버스','도서관 노선 다시 불러오기',
      async()=>(await import('./library-bus-directory.js')).openLibraries).dataset.libraries = '';
    directory('학교 인근 정류장','학교 인근 노선 다시 불러오기',
      async()=>(await import('./school-bus-directory.js')).openSchools).dataset.schools = '';
  }
  dialog.style.overflowWrap = 'anywhere';
  const bar = element('div',dialog,null,'md-bar');
  let province, touring = false, township = false, villages = false;
  if (onward) {
    onward.signal.addEventListener('abort',()=>dialog.close(),{signal:controller.signal});
    element('strong',bar,onward.name);
    element('small',bar,tr('걷는 거리 짧은 순'));
    element('small',dialog,tr('출구에서 500m 이내의 승하차 정류장만 표시합니다. 철도 예상 시간에는 버스 이동과 대기 시간이 포함되지 않습니다.'));
  } else {
    province = select(bar,areas.map(([key,name])=>[key,display(name)]));
    province.value = nearestArea(areas,options.position);
    label(province,'환승 지점 기준 지역');
    bar.style.flexWrap = 'wrap';
    element('small',bar,tr('대표 노선')+' / '+tr('가까운 순'));
    const toggle = button(bar,tr('관광지와 마을 보기'),()=>{
      touring = !touring;
      signs.hidden = touring;
      toggle.textContent = tr(touring ? '기본 노선 보기' : '관광지와 마을 보기');
      refresh();
    });
    toggle.dataset.tour = '';
    const signs = button(bar,tr('읍면 생활권 버스'),()=>{
      township = !township;
      villages = false;
      signs.textContent = tr(township ? '기본 노선 보기' : '읍면 생활권 버스');
      toggle.hidden = township;
      refresh();
    });
    signs.dataset.townships = '';
  }
  element('small',dialog,tr('정류장 연결은 직선거리 기준 추정입니다. 실제 보행로와 운행 여부는 다를 수 있습니다.'));
  const root = element('div',dialog);
  const credit = element('small',dialog);
  // Regular and tourism packs often have the same terminal labels in
  // different orders. Reuse only this province's labels and select,
  // detaching its event handler before releasing the previous rows.
  let request, labelArea, english;
  const menus = {};
  const hubNames = new Map();
  function hubLabel(name) {
    if (!hubNames.has(name)) hubNames.set(name,display(name));
    return hubNames.get(name);
  }
  controller.signal.addEventListener('abort',()=>request?.abort(),{once:true});
  function unavailable() {
    root.replaceChildren();
    status.textContent = tr('버스 노선을 불러오지 못했습니다.');
    button(root,tr('다시 시도'),refresh);
  }
  async function refresh() {
    request?.abort();
    if (menus.terminal) {
      menus.terminal.onchange = null;
      menus.terminal.remove();
    }
    request = new AbortController();
    const {signal} = request;
    const area = onward?.area ?? province.value;
    if (area!==labelArea || english!==window.__i18n?.on) {
      labelArea = area;
      english = window.__i18n?.on;
      menus.names = menus.terminal = null;
      hubNames.clear();
    }
    root.replaceChildren();
    status.hidden = false;
    status.textContent = tr('버스 노선 불러오는 중');
    credit.textContent = touring ? 'data.go.kr / Wikidata / korean-train-stats (CC BY 4.0) / TAGO / © OpenStreetMap contributors (ODbL)'
      : '© OpenStreetMap contributors (ODbL) / TAGO / SEMAS / KHS';
    if (township) {
      try {
        const { showTownship } = await import('./township-bus.js');
        if (!signal.aborted) await showTownship({
          root, dialog, status, signal, area, credit, display, options, renderArea, villages,
          switchDirectory() {
            if (signal.aborted || !dialog.open) return;
            villages = !villages;
            refresh();
          },
        });
      } catch {
        if (!signal.aborted) unavailable();
      }
      return;
    }
    let sources = onward?.sources ?? areas;
    if (touring) {
      try {
        sources = (await import('./tour-index.js')).tours;
      } catch {
        if (!signal.aborted) unavailable();
        return;
      }
      if (signal.aborted) return;
      if (!sources.some(([id])=>id===area)) {
        status.textContent = tr('이 지역에는 확인된 관광지 연계 버스가 없습니다.');
        return;
      }
    }
    const load = provinceLoader(signal,fetch,sources);
    return load(area,data=>{
      if (!dialog.open) return;
      if (!acceptsPack(data,touring)) {
        window.dispatchEvent(new Event('koop:skew'));
        throw Error('Wrong connection pack');
      }
      const rows = onward ? onward.resolve(data,area,display) : connections(data,area,options.position,display,english ? hubLabel : display);
      if (!rows) {
        status.textContent = tr('이 역에 맞는 버스 자료가 없습니다.');
        button(root,tr('다시 시도'),refresh);
        return;
      }
      const fragment = document.createDocumentFragment();
      renderArea(fragment,dialog,options,rows,!!onward,touring,menus);
      root.replaceChildren(fragment);
      status.hidden = true;
    },unavailable);
  }
  if (province) province.onchange = refresh;
  return refresh();
}
