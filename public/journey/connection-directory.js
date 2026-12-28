import { areas } from './connection-index.js';
import { categories, connections, filterConnections, hubTypes, nearestArea, serviceDay, targets, version } from './connection-core.js';
import { element, button, select, checkbox, openDirectory, navigation, tr } from './directory-controls.js';
import { englishSite, provinceLoader } from './heritage-directory-core.js';

const PAGE = 4;
const display = s => window.__i18n?.on ? englishSite(s,window.__i18n) : s;
const label = (field,text) => field.setAttribute('aria-label',tr(text));

function routeCard(item,dialog,options,{pair,routes,reverse},filters) {
  let back = filters.back;
  function render(list) {
    item.replaceChildren();
    const {terminal,site} = pair;
    const [from,to] = back ? [site,terminal] : [terminal,site];
    element('strong',item,from.label+' → '+to.label);
    element('small',item,[terminal.county,tr(categories[site.type]),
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

function renderArea(root,dialog,options,data,pinned) {
  const form = element('form',root,null,'md-filters');
  form.onsubmit = e=>e.preventDefault();
  const query = element('input',form,null,'md-search');
  query.type = 'search';
  const hint = pinned ? '목적지, 정류장 또는 노선 번호' : '역, 터미널, 정류장 또는 목적지';
  query.placeholder = tr(hint);
  label(query,hint);
  const hub = select(form,[['',tr('모든 환승 유형')],...Object.entries(hubTypes)
    .filter(([type])=>data.terms.some(t=>t.type===type)).map(([type,name])=>[type,tr(name)])]);
  const terminal = select(form,[['',tr('모든 환승 지점')]]);
  if (pinned) { hub.remove(); terminal.remove(); }
  const category = select(form,[['',tr('모든 목적지')]]);
  const direction = select(form,[[0,tr('환승 지점에서 출발')],[1,tr('환승 지점으로 복귀')]]);
  const day = select(form,[[1,tr('평일')],[2,tr('토요일')],[4,tr('일요일과 공휴일')]]);
  const initial = serviceDay(window.__game?.weekday ?? new Date(Date.now()+32400000).getUTCDay());
  day.value = String(initial);
  const both = checkbox(form,tr('왕복 노선만'));
  const exact = checkbox(form,tr('정류장 순서 추정 노선 제외'));
  button(form,tr('검색 초기화'),()=>{ form.reset(); day.value=String(initial); reviseHubs(); });
  const nav = element('div',root,null,'md-bar');
  const prev = button(nav,tr('이전'),()=>{ page--; draw(); });
  const count = element('output',nav);
  count.setAttribute('aria-live','polite');
  const next = button(nav,tr('다음'),()=>{ page++; draw(); });
  const list = element('div',root);
  let page, matches, filters;
  function refresh() {
    filters = {query:query.value,hub:hub.value,terminal:terminal.value,category:category.value,
      back:Number(direction.value),day:Number(day.value),both:both.checked,exact:exact.checked};
    matches = filterConnections(data.pairs,filters);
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
    for (const row of matches.slice(start,start+PAGE)) routeCard(element('article',list),dialog,options,row,filters);
  }
  function reviseHubs() {
    terminal.replaceChildren();
    category.replaceChildren();
    element('option',terminal,tr('모든 환승 지점')).value = '';
    element('option',category,tr('모든 목적지')).value = '';
    for (const t of data.terms) if (!hub.value || hub.value===t.type) {
      element('option',terminal,t.label+' / '+t.county).value = t.id;
    }
    for (const [type,name] of Object.entries(categories)) {
      if (data.pairs.some(p=>(!hub.value || hub.value===p.terminal.type) && p.site.type===type)) {
        element('option',category,tr(name)).value = type;
      }
    }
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
  dialog.style.overflowWrap = 'anywhere';
  const bar = element('div',dialog,null,'md-bar');
  let province;
  if (onward) {
    onward.signal.addEventListener('abort',()=>dialog.close(),{signal:controller.signal});
    element('strong',bar,onward.name);
    element('small',bar,tr('걷는 거리 짧은 순'));
    element('small',dialog,tr('출구에서 500m 이내의 승하차 정류장만 표시합니다. 철도 예상 시간에는 버스 이동과 대기 시간이 포함되지 않습니다.'));
  } else {
    province = select(bar,areas.map(([key,name])=>[key,display(name)]));
    province.value = nearestArea(areas,options.position);
    label(province,'환승 지점 기준 지역');
    element('small',bar,tr('대표 노선')+' / '+tr('가까운 순'));
  }
  element('small',dialog,tr('정류장 연결은 직선거리 기준 추정입니다. 실제 보행로와 운행 여부는 다를 수 있습니다.'));
  const root = element('div',dialog);
  element('small',dialog,'© OpenStreetMap contributors (ODbL) / TAGO / SEMAS / KHS');
  const load = provinceLoader(controller.signal,fetch,areas);
  function refresh() {
    const area = onward?.area ?? province.value;
    root.replaceChildren();
    status.hidden = false;
    status.textContent = tr('버스 노선 불러오는 중');
    return load(area,data=>{
      if (!dialog.open) return;
      if (data?.v!==version) window.dispatchEvent(new Event('koop:skew'));
      const rows = onward ? onward.resolve(data,area,display) : connections(data,area,options.position,display);
      if (!rows) {
        status.textContent = tr('이 역에 맞는 버스 자료가 없습니다.');
        button(root,tr('다시 시도'),refresh);
        return;
      }
      renderArea(root,dialog,options,rows,!!onward);
      status.hidden = true;
    },()=>{
      root.replaceChildren();
      status.textContent = tr('버스 노선을 불러오지 못했습니다.');
      button(root,tr('다시 시도'),refresh);
    });
  }
  if (province) province.onchange = refresh;
  return refresh();
}
