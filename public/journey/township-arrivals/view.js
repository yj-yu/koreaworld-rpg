import { tableWeekday } from '../../lib/kr-holidays.js';
import { button, checkbox, element, openDirectory, select, tr } from '../directory-controls.js';
import { nearestArea, serviceDay } from '../connection-core.js';
import { provinceLoader } from '../heritage-directory-core.js';
import { districts } from './districts.js';
import { labels, checkDistrict, search, reference, detail } from './core.js';

export function openArrivals(options, render, back, display, routeCard) {
  const view = openDirectory('township-arrivals','읍면 목적지로 환승 지점 찾기','버스 노선 불러오는 중');
  if (!view) return;
  const {dialog,status,controller} = view;
  const {signal} = controller;
  const load = provinceLoader(signal,fetch,districts);
  button(dialog,tr('환승 지점 목록으로'),()=>{
    dialog.addEventListener('close',()=>back(options),{once:true});
    dialog.close();
  });
  const form = element('div',dialog,null,'md-filters');
  const area = select(form,districts.map(([name])=>[name,display(name)]));
  area.setAttribute('aria-label',tr('목적지 시군구'));
  area.value = nearestArea(districts,options.position);
  const kind = select(form,[['',tr('모든 목적지')],...Object.entries(labels).map(([k,t])=>[k,tr(t)])]);
  const query = element('input',form,null,'md-search');
  query.type = 'search';
  query.maxLength = 80;
  query.placeholder = tr('읍면 이름이나 목적지 초성');
  query.setAttribute('aria-label',query.placeholder);
  const day = select(form,[[1,tr('평일')],[2,tr('토요일')],[4,tr('일요일과 공휴일')]]);
  day.value = String(serviceDay(window.__game?.weekday ?? tableWeekday()));
  const direction = select(form,[[0,tr('환승 지점에서 출발')],[1,tr('환승 지점으로 복귀')]]);
  day.setAttribute('aria-label',tr('운행일'));
  direction.setAttribute('aria-label',tr('운행 방향'));
  const both = checkbox(form,tr('왕복 노선만'));
  element('small',dialog,tr('같은 요일에 양방향 노선이 있어도 당일 귀가는 보장되지 않습니다.'));
  const bar = element('div',dialog,null,'md-bar');
  const prev = button(bar,tr('이전'),()=>{ page--; draw(); });
  const count = element('output',bar);
  count.setAttribute('aria-live','polite');
  const next = button(bar,tr('다음'),()=>{ page++; draw(); });
  const list = element('div',dialog);
  element('small',dialog,tr('간판은 추정 위치입니다. 실제 영업, 보행 경로 및 운행 여부를 확인하세요.'));
  element('small',dialog,'TAGO / SEMAS 2026-09 / SGIS / ESA WorldCover (CC BY 4.0) / data.go.kr / © OpenStreetMap contributors (ODbL)');
  let pack, filters, selected, activeChoice, pending, page = 0, matches = [];
  const size = 4;
  function reset(keep) {
    if (activeChoice && activeChoice!==keep) activeChoice.value = '';
    activeChoice = keep;
    pending?.abort();
    if (selected) {
      for (const el of selected.querySelectorAll('select')) el.onchange = null;
      selected.replaceChildren();
    }
    selected = pending = null;
  }
  signal.addEventListener('abort',()=>{
    pack = null;
    matches = [];
    draw();
    area.onchange = query.oninput = kind.onchange = day.onchange = direction.onchange = both.onchange = null;
  },{once:true});
  async function choose(panel,choice,site,hub) {
    if (!dialog.open || !list.contains(panel)) return;
    reset(choice);
    selected = panel;
    const req = pending = new AbortController();
    panel.textContent = tr('버스 노선 불러오는 중');
    try {
      const url = await reference(site,hub);
      if (req.signal.aborted) return;
      const response = await fetch(url,{signal:req.signal});
      if (!response.ok) throw Error('No service');
      const body = await response.json();
      if (req.signal.aborted || !dialog.open) return;
      if (body?.v!==2 || body.township!==1) window.dispatchEvent(new Event('koop:skew'));
      const result = detail(body,hub,site,filters,options.position,display);
      routeCard(panel,dialog,options,result,filters,labels);
    } catch {
      if (req.signal.aborted || !dialog.open) return;
      panel.textContent = tr('버스 노선을 불러오지 못했습니다.');
      button(panel,tr('다시 시도'),()=>{
        if (!req.signal.aborted) choose(panel,choice,site,hub);
      });
    }
  }
  function draw() {
    reset();
    // Native select controls may outlive a layout pass in a closed card.
    for (const control of list.querySelectorAll('select')) control.onchange = null;
    list.replaceChildren();
    const start = page*size;
    prev.disabled = page===0;
    next.disabled = start+size>=matches.length;
    count.textContent = matches.length ? (start+1)+' - '+Math.min(matches.length,start+size)+' / '+matches.length : '0';
    if (pack && !matches.length) element('p',list,tr('조건에 맞는 버스가 없습니다.'));
    for (const {site,hubs} of matches.slice(start,start+size)) {
      const card = element('article',list);
      element('strong',card,display(site[0]));
      element('small',card,tr(labels[site[3]]));
      const choice = select(card,[['',tr('읍면 버스 환승 지점')],...hubs.map(i=>{
        const [,term] = pack.hubs[i];
        return [i,display(term[0])+' / '+display(term[3])];
      })]);
      choice.style.width = '100%';
      choice.setAttribute('aria-label',tr('읍면 버스 환승 지점')+' '+display(site[0]));
      const panel = element('div',card);
      choice.onchange = ()=>{
        if (!list.contains(card)) return;
        if (!choice.value) return reset();
        choose(panel,choice,site,pack.hubs[choice.value]);
      };
    }
  }
  function filter() {
    filters = {day:Number(day.value),back:Number(direction.value),both:both.checked,
      query:query.value,kind:kind.value};
    matches = pack ? search(pack,filters,display) : [];
    page = 0;
    draw();
  }
  function refresh() {
    pack = null;
    filter();
    status.hidden = false;
    status.textContent = tr('버스 노선 불러오는 중');
    const name = area.value;
    load(name,data=>{
      if (!dialog.open) return;
      if (data?.v!==1) window.dispatchEvent(new Event('koop:skew'));
      pack = checkDistrict(data,name,districts.find(row=>row[0]===name)[1]);
      status.hidden = true;
      filter();
    },()=>{
      status.textContent = tr('버스 노선을 불러오지 못했습니다.');
      button(status,tr('다시 시도'),refresh);
    });
  }
  area.onchange = refresh;
  query.oninput = kind.onchange = day.onchange = direction.onchange = both.onchange = filter;
  refresh();
}
