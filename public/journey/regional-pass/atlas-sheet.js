import { loadAtlas,makeDirectory,nearestStarts } from './atlas-index.js';
import { extend } from './catalog.js';

const field = 'box-sizing:border-box;width:100%;min-width:0;min-height:44px;padding:6px 9px;border:1px solid #58918c;border-radius:9px;background:#21464b;color:#fff;font:16px system-ui';
const row = 'display:flex;gap:6px;margin:6px 0;align-items:center';

function picker(ui,parent,label,items,current,change) {
  const select = ui.el('select','',field+';flex:1',parent);
  select.setAttribute('aria-label',label);
  for (const [value,name] of items) {
    const opt = ui.el('option',name,'',select);
    opt.value = value;
  }
  select.value = current;
  select.onchange = ()=>change(select.value);
  return select;
}

export async function atlas({ui,ctx,pass,book,sections,detail,reset,home,signal}) {
  const {t,en,body,button,action,el,note,d} = ui;
  const areas = await loadAtlas(signal);
  if (signal.aborted || !d.open) return;
  let directory;
  const state = {filter:'',province:'',page:0,query:'',near:false};
  const title = t('지역별 도장','Regional stamps');
  const locale = en?1:0;
  let results,status;

  function heading() {
    reset();
    action(t('‹ 여행 목록','‹ Journeys'),home);
    el('strong',title,'font-size:17px',body);
    note(t('출발지 기준으로 모은 완주 도장입니다.','Stamps are grouped by starting area.'));
  }

  function index() {
    cancel();
    directory = makeDirectory(areas,{
      done:pass.done,favorites:book.favorites,position:ctx.position?.(),toXZ:ctx.toXZ
    });
    heading();
    note(t('방문 지역','Areas visited')+'  '+directory.started+' / '+directory.count+
      '   '+t('모두 완주','Fully stamped')+'  '+directory.finished);

    const search = el('input','',field,body);
    search.type = 'search';
    search.placeholder = t('지역 검색','Find an area');
    search.setAttribute('aria-label',search.placeholder);
    search.autocomplete = 'off';
    search.maxLength = 64;
    search.value = state.query;
    search.oninput = ()=>update('query',search.value);

    action(t('경유지나 여행 이름으로 찾기','Find by checkpoint or journey'),()=>checkpoints(state.query));
    const filters = el('div','',row,body);
    const provinces = new Map();
    for (const a of areas) {
      const english = a.en.split(', ').at(-1);
      if (!provinces.has(a.province)) provinces.set(a.province,en?english:a.province);
    }
    picker(ui,filters,t('시도','Province'),[
      ['',t('모든 지역','All areas')],...provinces
    ],state.province,value=>update('province',value));
    picker(ui,filters,t('도장 필터','Stamp filter'),[
      ['',t('전체','All')],
      ['empty',t('첫 방문','Unvisited')],
      ['started',t('진행 중','In progress')],
      ['finished',t('모두 완주','Fully stamped')],
      ['multi',t('여러 종류','Multiple themes')],
      ['saved',t('즐겨찾기','Saved')]
    ],state.filter,value=>update('filter',value));

    if (directory.near) {
      const sort = action('',()=>{
        update('near',!state.near);
        paint();
      });
      function paint() {
        sort.textContent = (state.near?'✓ ':'')+t('가까운 출발점','Nearest start');
        sort.setAttribute('aria-pressed',String(state.near));
      }
      paint();
    }
    status = el('small','','color:#bde4dd',body);
    status.setAttribute('role','status');
    results = el('div','','',body);
    draw();
  }

  function update(key,value) {
    state[key] = value;
    state.page = 0;
    draw();
  }

  function turn(offset) {
    state.page += offset;
    draw();
    results.querySelector('button')?.focus({preventScroll:true});
    results.scrollIntoView({block:'start'});
  }

  function draw() {
    results.replaceChildren();
    const page = directory.find(state);
    state.page = page.index;
    status.textContent = t('검색 결과','Results')+'  '+page.total;
    if (!page.total) {
      button(t('검색 조건 초기화','Clear filters'),()=>{
        Object.assign(state,{query:'',filter:'',province:'',page:0});
        index();
      },results);
      return;
    }
    for (const {area,progress:p,km} of page.items) {
      const label = (p.finished?'✓  ':'')+(en?area.en:area.area);
      const b = button(label,()=>county(area),results);
      const items = [t('완주','Completed')+' '+p.completed+'/'+p.total];
      if (p.types>1) items.push(t('종류','Themes')+' '+p.visited+'/'+p.types);
      if (km!==null) items.push(km.toFixed(1)+' km');
      el('small',items.join('  /  '),'display:block;color:#bde4dd',b);
      b.dataset.area = area.area;
    }
    if (page.pages>1) {
      const nav = el('div','',row,results);
      const previous = button(t('이전','Previous'),()=>turn(-1),nav);
      previous.disabled = page.index===0;
      el('span',(page.index+1)+' / '+page.pages,'white-space:nowrap',nav);
      const next = button(t('다음','Next'),()=>turn(1),nav);
      next.disabled = page.index+1===page.pages;
      for (const b of [previous,next]) if (b.disabled) b.style.opacity='.45';
    }
  }

  async function checkpoints(query,ready=new Map(last ? [[last.key,last.routes]] : [])) {
    cancel();
    reset();
    const controller = new AbortController();
    pending = {controller};
    action('‹ '+title,index);
    const loading = note(t('여행 경유지 불러오는 중','Loading checkpoints'));
    const current = ()=>!controller.signal.aborted && !signal.aborted && d.open;
    try {
      const {checkpointIndex,showCheckpoints} = await import('./checkpoint-search.js');
      if (!current()) return;
      const catalog = await checkpointIndex(areas,sections,controller.signal,extend,ready);
      if (!current()) return;
      pending = null;
      // Keep only complete route arrays across retries, never the previous
      // search index. Returning to the district list releases this map.
      ready.clear();
      if (catalog.missing.size) {
        for (const item of catalog.rows) if (item.routes) ready.set(item.category,item.routes);
      }
      const retry = value=>checkpoints(value,ready);
      showCheckpoints({ui,ctx,pass,book,sections,detail,reset,back:index,retry,field,row},catalog,query);
    } catch {
      if (!current()) return;
      loading.textContent = t('경유지를 불러오지 못했어요','Could not load checkpoints');
      action(t('다시 시도','Retry'),()=>checkpoints(query,ready));
    }
  }

  function county(area,offset=0) {
    cancel();
    reset();
    action('‹ '+title,index);
    el('strong',en?area.en:area.area,'font-size:18px',body);
    const starts = nearestStarts(area,ctx.position?.(),ctx.toXZ);
    const visible = starts.slice(offset,offset+6);
    const stamps = starts.filter(r=>pass.done.has(r.id)).length;
    note(t('완주 도장','Completed')+'  '+stamps+' / '+starts.length);
    if (stamps===starts.length) note(t('이 지역을 모두 완주했어요','All journeys here are complete'));
    const groups = new Map();
    for (const ref of visible) {
      const category = sections.get(ref.category);
      const buttons = groups.get(ref.category)??[];
      const label = category[locale]+(ref.ko?' / '+(en?ref.en:ref.ko):'');
      const b = action(label,()=>openRoute(area,ref,offset,b));
      b.dataset.choice = ref.id;
      decorate(b,label,ref);
      buttons.push({b,ref});
      groups.set(ref.category,buttons);
    }
    if (offset>0) action(t('이전','Previous'),()=>county(area,offset-6));
    if (offset+6<starts.length) action(t('다음','Next'),()=>county(area,offset+6));
    // Base sections are already part of the game. Let users select a theme
    // before requesting any extra pack. Repeated choices share this view's data.
    const categories = [...groups.keys()];
    for (const key of categories) {
      const buttons = groups.get(key);
      const cached = last?.key===key ? last.routes : null;
      if (cached) fill(cached,buttons);
    }
  }

  function decorate(b,name,ref) {
    b.textContent = (pass.done.has(ref.id)?'✓  ':'')+(book.favorites.has(ref.id)?'★  ':'')+name;
    if (ref.km!==null) {
      el('small',t('출발점까지','To start')+' '+ref.km.toFixed(1)+' km','display:block;color:#bde4dd',b);
    }
  }

  function fill(routes,buttons) {
    for (const {b,ref} of buttons) {
      const route = routes.find(r=>r.id===ref.id);
      if (route) decorate(b,en?route.en:route.name,ref);
    }
  }

  // Share one in-flight pack, but only the latest tap may open a route.
  let last, choice, pending;
  function cancel() {
    choice = null;
    pending?.controller.abort();
    pending = null;
  }
  signal.addEventListener('abort',cancel,{once:true});
  async function openRoute(area,ref,offset,b) {
    if (b.disabled) return;
    const {category:key,id} = ref;
    choice?.reset();
    if (pending && pending.key!==key) cancel();
    b.querySelector('[data-retry]')?.remove();
    const prev = [...b.childNodes];
    const tap = choice = {reset() {
      b.disabled = false;
      b.replaceChildren(...prev);
    }};
    const current = () => choice===tap && body.contains(b) && !signal.aborted && d.open;
    b.disabled = true;
    b.textContent = t('불러오는 중','Loading');
    try {
      const data = await sections.get(key)[2]();
      if (!current()) return;
      let routes = last?.key===key ? last.routes : data.routes;
      if (!routes.some(r=>r.id===id)) {
        if (!pending) {
          const controller = new AbortController();
          pending = {key,controller,extra:extend(key,controller.signal)};
        }
        const extra = await pending.extra;
        if (!current()) return;
        routes = data.routes.concat(extra);
      }
      const route = routes.find(r=>r.id===id);
      if (!route) throw Error('Unknown route');
      last = {key,routes};
      detail(key,route,data,()=>county(area,offset),routes===data.routes ? undefined : routes);
      cancel();
    } catch {
      if (!current()) return;
      tap.reset();
      cancel();
      el('span',' / '+t('다시 시도','Retry'),'',b).dataset.retry = '';
    }
  }
  index();
}
