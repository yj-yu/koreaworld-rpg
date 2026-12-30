import { circuit,resolvePlan } from './circuit.js';
export { planStore } from './circuit.js';

function all(key,data,ids,extend,signal) {
  const base = data.routes;
  if (ids.every(id=>base.some(r=>r.id===id))) return Promise.resolve(base);
  return extend(key,signal).then(extra=>base.concat(extra));
}

export async function showPlan(ctx,key,starting,signal) {
  const {ui,pass,book,store,sections,home,detail,extend,reset} = ctx;
  const {t,en,button,body,action,el,d,note} = ui;
  const data = await sections.get(key)[2]();
  // Only a fully expanded list can seed a new plan. Saved lists may
  // have loaded the base routes alone and still need the other pack.
  const routes = ctx.routes ?? await all(key,data,starting?['*']:store.ids,extend,signal);
  if (signal.aborted || !d.open) return;
  const cargo = key==='delivery';
  const planDeliveries = cargo && starting
    ? (await import('./market-itinerary.js')).planDeliveries
    : null;
  if (signal.aborted || !d.open) return;
  let count = 3;
  let limit = 40;
  let budget = 200;
  let days = 21;
  let draft = Boolean(starting);
  let selection = store.ids;
  let windows;
  let confirmed = false;

  function choose() {
    const common = {startId:starting.id,done:pass.done};
    windows = null;
    if (cargo) {
      const plan = planDeliveries(routes,{
        ...common,trips:count,transferKm:limit,totalKm:budget,days
      });
      windows = plan.legs;
      selection = plan.legs.map(leg=>leg.route.id);
    } else {
      const plan = circuit(routes,{
        ...common,count,maxGap:limit,budget,favorites:book.favorites
      });
      selection = plan.map(route=>route.id);
    }
  }

  function picker(parent,name,options,value,set) {
    const label = el('label',name,'display:block;flex:1;min-width:0;color:#bde4dd;font-size:13px',parent);
    const box = el('select','','width:100%;display:block;min-height:44px;background:#21464b;border:1px solid #58918c;border-radius:8px;color:white;font:16px system-ui',label);
    box.setAttribute('aria-label',name);
    for (const [number,text] of options) {
      const opt = el('option',text,'',box);
      opt.value = String(number);
    }
    box.value = String(value);
    box.onchange = ()=>{
      set(Number(box.value));
      confirmed = false;
      choose();
      renderResults();
    };
  }

  const flex = 'display:flex;gap:8px;margin:7px 0';
  function controls() {
    const row = el('div','',flex,body);
    picker(row,t('코스 수','Routes'),[2,3,4,5].map(n=>[n,n]),count,n=>count=n);
    const distances = ns=>ns.map(n=>[n,n+' km']);
    picker(row,t('코스 간 거리','Max gap'),distances([10,25,40,60]),limit,n=>limit=n);
    const second = el('div','',flex,body);
    picker(second,t('전체 거리 제한','Distance limit'),distances([50,100,200,400,600]),budget,n=>budget=n);
    if (cargo) picker(second,t('계획 일수','Days'),[7,14,21,31].map(n=>[n,n]),days,n=>days=n);
  }

  let results;
  function copy(text) {
    return el('p',text,'margin:8px 0;color:#bde4dd;overflow-wrap:anywhere',results);
  }

  function savedActions(item,index) {
    const row = el('div','',flex,results);
    const remove = button(t('목록에서 삭제','Remove'),()=>{
      store.finish(key,item.id);
      if (store.ids.length) render();
      else home();
    },row);
    remove.style.margin = '0';
    if (index>0 && !cargo) {
      const up = button(t('위로 이동','Move up'),()=>{
        store.move(key,item.id,-1);
        render();
      },row);
      up.style.margin = '0';
    }
  }

  function renderItem(item,index) {
    const prefix = String(index+1)+'. ';
    if (item.missing) {
      copy(prefix+t('종료된 코스','Retired route'));
    } else {
      const r = item.route;
      const title = prefix+(pass.done.has(r.id)?'✓ ':'')+(en?r.en:r.name);
      const leg = windows?.[index];
      const b = button(title,()=>detail(key,r,data,render,routes===data.routes ? undefined : routes,undefined,leg),results);
      const km = [item.km.toFixed(1)+' km'];
      if (index) km.push(t('앞 코스에서','From previous')+' '+item.approach.toFixed(1)+' km');
      el('small',km.join(' / '),'display:block;color:#bde4dd',b);
      if (leg) el('small',leg.pickupDate+' → '+leg.deliveryDate,'display:block;color:#a2edc8',b);
    }
    if (!draft) savedActions(item,index);
  }

  function savePlan() {
    if (store.ids.length && !confirmed) {
      confirmed = true;
      renderResults();
      results.lastElementChild.focus();
      return;
    }
    store.replace(key,selection);
    draft = false;
    render();
  }

  function renderResults() {
    results.replaceChildren();
    if (!selection.length) {
      copy(t('현재 조건에 맞는 코스가 없어요','No route fits these limits'));
      return;
    }
    const resolved = resolvePlan(selection,routes);
    if (resolved.complete) {
      copy(t('구간 직선거리 합계','Straight-line total')+'  '+resolved.total.toFixed(1)+' km');
    }
    if (draft && selection.length<count) {
      copy(t('일부 코스만 연결했어요. 거리 제한을 늘려 보세요.',
        'Only a partial trip fits. Try a larger distance limit.'));
    }
    resolved.rows.forEach(renderItem);
    if (draft) {
      if (selection.length<2) return;
      if (confirmed) copy(t('기존 목록을 덮어씁니다. 진행 중인 여행은 유지됩니다.',
        'This replaces the saved list. The active journey will continue.'));
      button(confirmed?t('목록 바꾸기','Replace list'):t('일정 저장','Save plan'),savePlan,results,true);
    }
  }

  function render() {
    reset();
    action(t('‹ 여행 목록','‹ Journeys'),home);
    el('strong',draft?t('연결 코스 추천','Plan onward'):t('저장한 일정','Saved plan'),'font-size:17px',body);
    if (draft) {
      note(t('선택한 코스부터 이어지는 직선거리 기준 추천입니다. 실제 이동 경로와 다릅니다.',
        'Suggestions use straight-line gaps from the chosen route. Actual travel may differ.'));
      if (cargo) note(t('장날 기준 추천입니다. 실제 영업 여부는 확인해 주세요.',
        'Uses regular market days. Check actual opening dates.'));
      controls();
    } else {
      selection = store.ids;
      windows = null;
      note(t('각 코스를 눌러 출발하세요. 완주하면 목록에서 빠집니다.',
        'Select a route to start. Completed routes leave this list.'));
    }
    results = el('div','','',body);
    results.setAttribute('aria-live','polite');
    renderResults();
  }
  if (draft) choose();
  render();
}
