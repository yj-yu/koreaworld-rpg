import {extend} from './catalog.js';
import {searchWords,normalize,addressToken} from './atlas-index.js';
import {fromPlayer} from './planner.js';

// Keep route objects in this view only. A missing expansion still leaves the
// base journeys searchable. Use the atlas for district attribution and order.
export async function checkpointIndex(areas,sections,signal,more=extend,ready) {
  const groups = await Promise.all([...sections].map(async ([key,section])=>{
    try {
      const data = await section[2]();
      signal.throwIfAborted();
      // A base-only district visit must still request its expansion.
      let routes = ready?.get(key) ?? data.routes;
      if (routes===data.routes) {
        try { routes = routes.concat(await more(key,signal)); }
        catch { signal.throwIfAborted(); }
      }
      return [key,{data,routes,byId:new Map(routes.map(r=>[r.id,r]))}];
    } catch {
      signal.throwIfAborted();
      return [key,null];
    }
  }));
  signal.throwIfAborted();
  const byTheme = new Map(groups), rows = [], missing = new Set();
  for (const area of areas) {
    for (const {id,category} of area.routes) {
      const group = byTheme.get(category);
      const route = group?.byId.get(id);
      if (!route) {
        missing.add(category);
        continue;
      }
      const name = normalize([area.area,area.en,route.name,route.en].join('|'));
      const stops = route.stops.map(([ko,en])=>normalize(ko+'|'+addressToken(ko)+'|'+en));
      rows.push({area,category,route,name,stops,data:group.data,routes:group.routes});
    }
  }
  // A partial theme can open individual details, but onward planning
  // must retry the expansion instead of treating base routes as complete.
  for (const row of rows) if (missing.has(row.category)) row.routes = undefined;
  // Retain only complete themes for a retry. The old search index can be released.
  if (ready) {
    ready.clear();
    if (missing.size) {
      for (const [key,group] of groups) {
        if (group && !missing.has(key)) ready.set(key,group.routes);
      }
    }
  }
  return {rows,missing};
}

export function lookup(rows,query,position,toXZ) {
  const words = searchWords(query);
  const found = [];
  for (const row of rows) {
    const required = words.filter(test=>!test(row.name));
    // Every place word must refer to one checkpoint, even when the trip
    // crosses districts. Prefer a stop that also matches the title words.
    let index = row.stops.findIndex(stop=>words.every(test=>test(stop)));
    if (index<0) index = row.stops.findIndex(stop=>required.every(test=>test(stop)));
    if (index<0) continue;
    const km = fromPlayer(row.route.stops[0],position,toXZ);
    found.push({row,index,km});
  }
  return found.sort((a,b)=>(a.km??Infinity)-(b.km??Infinity));
}

export function showCheckpoints({ui,ctx,pass,book,sections,detail,reset,back,retry,field,row},catalog,query) {
  const {body,el,en,t,action,button,note} = ui;
  const position = ctx.position?.();
  let page = 0;
  function show() {
    reset();
    action(t('‹ 지역별 도장','‹ Regional stamps'),back);
    note(t('경유지를 찾아 여행을 선택하세요. 여행은 첫 지점부터 시작합니다.',
      'Find a checkpoint. Each journey begins at its first stop.'));
    if (catalog.missing.size) {
      const names = [...catalog.missing].map(key=>sections.get(key)[en?1:0]);
      note(t('일부 여행을 읽지 못했어요','Some journeys unavailable')+' / '+names.join(', '));
      action(t('다시 시도','Retry'),()=>retry(query));
    }
    const search = el('input','',field,body);
    search.type = 'search';
    search.maxLength = 64;
    search.placeholder = t('경유지, 여행 이름, 출발 지역','Checkpoint, journey or starting area');
    search.setAttribute('aria-label',search.placeholder);
    search.value = query;
    search.oninput = ()=>{
      query = search.value;
      page = 0;
      draw();
    };
    const status = el('small','','color:#bde4dd',body);
    status.setAttribute('role','status');
    const results = el('div','','',body);
    function draw() {
      results.replaceChildren();
      const hits = lookup(catalog.rows,query,position,ctx.toXZ);
      status.textContent = t('여행 ','Journeys ')+hits.length;
      if (!hits.length) {
        button(t('검색어 지우기','Clear search'),()=>{
          search.value = '';
          search.oninput();
          search.focus();
        },results);
        return;
      }
      for (const {row:item,index,km} of hits.slice(page*6,page*6+6)) {
        const {area,category,route,data,routes} = item;
        const label = (pass.done.has(route.id)?'✓ ':'')+(book.favorites.has(route.id)?'★ ':'')+
          (en?route.en:route.name);
        const b = button(label,()=>detail(category,route,data,show,routes),results);
        b.dataset.choice = route.id;
        const start = (en?area.en:area.area)+(km===null?'':' / '+km.toFixed(1)+' km');
        el('small',t('출발 ','Start ')+start,'display:block;color:#bde4dd',b);
        el('small',(index+1)+' / '+route.stops.length+' / '+route.stops[index][en?1:0],
          'display:block;color:#fff',b);
      }
      if (hits.length<=6) return;
      const nav = el('div','',row,results);
      function turn(delta) {
        page += delta;
        draw();
        results.querySelector('button')?.focus({preventScroll:true});
        results.scrollIntoView({block:'start'});
      }
      button(t('이전','Previous'),()=>turn(-1),nav).disabled = !page;
      el('span',(page+1)+' / '+Math.ceil(hits.length/6),'white-space:nowrap',nav);
      button(t('다음','Next'),()=>turn(1),nav).disabled = (page+1)*6>=hits.length;
    }
    draw();
  }
  show();
}
