import { busAreas } from './rail-transfer-stations.js';
import { element,button,select,tr,openDirectory,navigation } from './directory-controls.js';
import { planTransfer,duration } from './rail-transfer-core.js';
import { replanIndex,nextTarget,readPlan,savePlan } from './rail-transfer-pin.js';
import { stationPicker,chooseStation,displayStation } from './rail-transfer-picker.js';
import { planOvernight,readNightChoice,saveNightChoice } from './rail-night-core.js';

const time = seconds=>duration(seconds,window.__i18n?.on);
function segment(root,leg,index,total,target) {
  const row = element('article',root);
  const from = displayStation(leg.from), to = displayStation(leg.to);
  element('strong',row,(index+1)+' / '+total+'  '+from+' → '+to);
  element('div',row,tr(leg.line.name)+' / '+time(leg.seconds));
  element('small',row,tr('다음 역')+' '+displayStation(leg.next)+' / '+
    tr(index+1===total?'도착역':'환승역')+' '+to);
  if (index+1===target) row.setAttribute('aria-current','step');
  const stops = Math.abs(leg.b-leg.a)-1;
  if (!stops) return;
  const details = element('details',row);
  const summary = element('summary',details,tr('중간 정차역')+' ('+stops+')');
  summary.style.cssText = 'cursor:pointer;padding:12px 0';
  details.ontoggle = ()=>{
    if (!details.open || details.children.length>1) return;
    const list = element('ol',details);
    for (let i=leg.a+leg.step;i!==leg.b;i+=leg.step) {
      element('li',list,displayStation(leg.line.st[i]));
    }
  };
}

// Open the province pack only after a tap. The trip may change while an
// import is in flight. A disconnected button must not resurrect that trip.
function onwardButton(root,view,options,exit) {
  const area = busAreas[exit.name];
  if (!area) return;
  const launch = button(root,tr('도착역에서 버스 찾기'),async()=>{
    launch.disabled = true;
    try {
      const [{openBusDirectory},{fromExit,railSources}] = await Promise.all([
        import('./connection-directory.js'), import('./connection-onward-core.js'),
      ]);
      if (!launch.isConnected || !view.dialog.open) return;
      const leave = fn=>fn && ((...args)=>{ view.dialog.close(); fn(...args); });
      await openBusDirectory({mark:leave(options.mark),travel:leave(options.travel)}, {
        area,sources:railSources,name:displayStation(exit),signal:view.controller.signal,
        resolve:(data,id,display)=>fromExit(data,id,exit,display),
      });
    } catch {
      if (launch.isConnected) launch.textContent = tr('버스 안내를 열지 못했습니다. 다시 시도하세요.');
    } finally { launch.disabled = false; }
  });
  launch.className = 'rail-onward';
}

function hh(minutes) {
  const m=((Math.round(minutes)%1440)+1440)%1440;
  return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
}
function mountNight(root,route,options) {
  const hour=Number.isFinite(options?.hour) ? options.hour : Number.isFinite(globalThis.__game?.hour) ? globalThis.__game.hour : 12;
  const day=options?.weekday ?? globalThis.__game?.weekday ?? 'wd';
  const plan=planOvernight(route,{hour,day,transferMinutes:8});
  if (!plan) return;
  const box=element('section',root,null,'rail-night');
  const title=element('strong',box,tr('막차 연결·대체 일정'));
  title.tabIndex=0;
  const note=element('small',box,tr(plan.missed ? '현재 열차를 놓쳐 다음 서비스일로 넘깁니다.' : '환승 여유시간을 반영한 다음 열차입니다.'));
  note.style.display='block';
  const choices=element('div',box,null,'md-filters');
  const saved=readNightChoice();
  const same=saved?.from===route.start.name && saved?.to===route.end.name;
  const initial=plan.options.find(x=>same && x.key===saved.key) || plan.options[0];
  plan.selected=initial;
  const render=()=>{
    choices.replaceChildren();
    for (const option of plan.options) {
      const pick=button(choices,option.label,()=>{
        plan.selected=option;
        saveNightChoice(plan);
        render();
      });
      pick.type='button';
      pick.setAttribute('aria-pressed',String(plan.selected===option));
      const wait=option.waits?.reduce((a,b)=>a+b,0) || 0;
      const detail=option.kind==='bus' ? tr('철도 운행 공백 시 지방 버스 대안') :
        (option.kind==='tomorrow' ? tr('다음 서비스일')+' '+hh(option.firstDeparture) :
          hh(option.firstDeparture)+' / '+tr('총 대기')+' '+Math.round(wait)+'분');
      element('small',pick,detail);
    }
  };
  render();
  return {plan,box};
}

function mount(view,options,rail) {
  const {dialog,status,controller} = view;
  dialog.style.overflowWrap = 'anywhere';
  dialog.style.wordBreak = 'keep-all';
  status.style.margin = '8px 0 2px';
  const picker = stationPicker(rail.stations,options.position,window.__i18n);
  const saved = readPlan(rail);
  let start = saved?.route.start || picker.nearest, end = saved?.route.end;
  let fast = !!saved?.route.fast;
  const access = element('div',dialog,null,'rail-access');
  const distance = element('strong',access);
  element('small',access,tr('도보와 배편 등 역까지의 이동 시간은 제외됩니다.'));
  function updateDistance() {
    const metres = Math.hypot(start.x-options.position.x,start.z-options.position.z);
    const units = metres<1000 ? Math.round(metres)+' m' : (metres/1000).toFixed(1)+' km';
    const text = tr('출발역까지 직선거리')+' '+units;
    if (distance.textContent!==text) distance.textContent=text;
  }
  // A player may be moving in a vehicle while planning. Only the open
  // dialog reads live coordinates, never a global update or simulation tick.
  const timer = setInterval(()=>{ if (dialog.open && !document.hidden) updateDistance(); },1000);
  controller.signal.addEventListener('abort',()=>clearInterval(timer),{once:true});
  const controls = element('div',dialog,null,'md-filters');
  const origin = button(controls,'',()=>choose(true));
  const destination = button(controls,'',()=>choose(false));
  const mode = select(controls,[[0,tr('환승 적게')],[1,tr('예상 시간 우선')]]);
  mode.value = fast?'1':'0';
  mode.setAttribute('aria-label',tr('경로 선택 기준'));
  mode.onchange = ()=>{ fast=mode.value==='1'; plan(); };
  const swap = button(controls,tr('출발역과 도착역 바꾸기'),()=>{
    [start,end] = [end,start];
    plan();
  });
  button(controls,tr('가장 가까운 역에서 출발'),()=>{
    start = picker.nearest;
    if (end===start) end=null;
    plan();
  });
  const clear = button(controls,tr('경로 지우기'),()=>{
    start = picker.nearest;
    end = null;
    plan();
  });
  const body = element('div',dialog);
  element('small',dialog,tr('게임 내 추정 시간입니다. 실제 열차 시간표나 승차권 정보가 아닙니다.'));
  function endpoints() {
    origin.textContent = tr('출발역');
    element('small',origin,displayStation(start));
    destination.textContent = tr('도착역');
    element('small',destination,end ? displayStation(end) : tr('역 선택'));
    updateDistance();
    swap.disabled = clear.disabled = !end;
  }
  function choose(from) {
    status.textContent = tr('현재 위치에서 가까운 순');
    chooseStation(body,picker,from?'출발역':'도착역',station=>{
      if (from) start=station;
      else end=station;
      if (start===end) {
        end=null;
        plan();
        status.textContent = tr('출발역과 다른 역을 선택하세요.');
      } else plan();
    },end ? ()=>restore() : from ? ()=>choose(false) : null);
  }
  let active, cursor=0, visibleTarget, stored;
  function restore() {
    if (active) show(active,cursor);
  }
  function plan() {
    endpoints();
    if (!end) {
      active=null;
      savePlan(null);
      choose(false);
      return;
    }
    // Reconfirming a station mid-trip must not send the player back to the
    // origin. A completed trip can still be planned again from the start.
    if (active && active.start===start && active.end===end &&
        active.fast===fast && cursor<=active.legs.length) return restore();
    const route = planTransfer(rail,start,end,fast);
    if (!route) {
      savePlan(null);
      active=null;
      body.replaceChildren();
      status.textContent = tr('연결되는 철도 노선이 없습니다.');
      return;
    }
    show(route,replanIndex(active,cursor,route));
  }
  function show(route,index) {
    active = route;
    const next = nextTarget(route,index,options.position);
    const saved = savePlan(route,next.index);
    // A preference change can yield the same remaining trip. Keep the
    // mounted steps and any expanded stop lists while saving the new mode.
    if (index>0 && index===cursor && next.index===cursor &&
        visibleTarget?.isConnected && stored===saved) return;
    stored = saved;
    cursor = next.index;
    const transfers = route.legs.length-1;
    status.textContent = (transfers ? tr('환승')+' '+transfers : tr('직통'))+' / '+tr('철도 예상 시간')+' '+time(route.seconds);
    body.replaceChildren();
    mountNight(body,route,options);
    element('small',body,tr('첫 탑승 준비')+' '+time(route.access)+
      (transfers?' / '+tr('환승 대기')+' '+time(route.transfer)+' × '+transfers:''));
    const target = visibleTarget = element('article',body);
    if (next.stop) {
      const name = displayStation(next.stop);
      const role = !cursor?'출발역':cursor===route.legs.length?'도착역':'환승역';
      element('strong',target,tr('다음 목적지')+' / '+tr(role)+' '+name);
      navigation(dialog,target,next.stop,name,options);
      element('small',target,tr('바로 이동은 순간이동입니다. 역에 도착한 뒤 이 창을 다시 열면 다음 구간을 안내합니다.'));
    } else element('strong',target,tr('도착역에 도착했습니다.'));
    if (!saved) element('small',target,tr('이 탭에 경로를 저장하지 못했습니다.'));
    else element('small',target,tr('이 탭에 경로가 저장되었습니다.'));
    onwardButton(target,view,options,route.end);
    route.legs.forEach((leg,i)=>segment(body,leg,i,route.legs.length,cursor));
  }
  endpoints();
  if (saved) show(saved.route,saved.index);
  else choose(false);
}

export function openRailPlanner(options,cd) {
  const view = openDirectory('rail-transfer-directory','철도 환승 길찾기','');
  if (!view) return;
  try { mount(view,options,cd.rail); }
  catch (error) {
    view.dialog.close();
    throw error;
  }
}
