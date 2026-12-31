import { gameNow } from '../../lib/game-day.js';
import { fromPlayer, legs, matcher } from './planner.js';
import { extend,supportsMore } from './catalog.js';

// Keep filtering, sorting and Korean initial search on the route list only.
function normalize(text) {
  return text.normalize('NFC').toLowerCase().replace(/[\s'’.-]+/gu,'');
}

function keywords(route) {
  const fields = [route.name,route.en,route.area,route.areaEn,route.theme,route.themeEn,route.region];
  for (const [ko,en] of route.stops) fields.push(ko,en);
  return normalize(fields.filter(Boolean).join('|'));
}

function marketDigit(now) {
  const date = new Date(+now+9*3600000).getUTCDate();
  return (date-1)%5+1;
}

export function isMarketDay(digit,now) {
  return marketDigit(now) === digit;
}

const pageSize = 6;
export function createPlanner(routes,{position,toXZ,now,favorites,done}) {
  const rows = routes.map(route => ({
    route,
    km:legs(route).reduce((sum,length)=>sum+length,0),
    start:fromPlayer(route.stops[0],position,toXZ),
    key:null
  }));
  const near = rows.some(row=>row.start !== null);
  const orders = {
    nearest:(a,b)=>(a.start??Infinity)-(b.start??Infinity),
    shortest:(a,b)=>a.km-b.km
  };
  const filters = {
    todo:r=>!done.has(r.route.id),
    stamped:r=>done.has(r.route.id),
    saved:r=>favorites.has(r.route.id),
    today:(r,day)=>r.route.stops[0][4] === day
  };
  // The route metrics belong to this position snapshot. Keep just the
  // active order, never a filtered list of changing bookmarks or stamps.
  let ranked, comparator, lastQuery, tokens, hits;
  function select({query='',order,filter,page=0}) {
    const input = query.slice(0,80).trim();
    // A sheet can remain open over Korean midnight. Use a single clock
    // reading for the filter and badges, including after returning from detail.
    const day = marketDigit(now === undefined ? gameNow() : now);
    const accept = Object.hasOwn(filters,filter) ? filters[filter] : null;
    const compare = Object.hasOwn(orders,order) ? orders[order] : null;
    if (compare && comparator !== compare) {
      ranked = rows.slice().sort(compare);
      comparator = compare;
    }
    const source = compare ? ranked : rows;
    // Reuse just the last text search for paging. Filters always run
    // against current stamps, bookmarks and the current market day.
    if (input !== lastQuery) {
      tokens = input.split(/\s+/u).map(normalize).filter(Boolean).map(token => matcher(token));
      lastQuery = input;
      hits = null;
    }
    let matches;
    if (hits?.source === source) {
      matches = accept ? hits.rows.filter(row => accept(row,day)) : hits.rows;
    } else {
      const candidates = accept ? source.filter(row => accept(row,day)) : source;
      matches = tokens.length ? candidates.filter(row =>
        tokens.every(test => test(row.key ??= keywords(row.route)))) : candidates;
      if (!accept) hits = {source,rows:matches};
    }
    const pages = Math.ceil(matches.length/pageSize);
    const index = Math.max(0,Math.min(pages-1,Math.floor(page)||0));
    return {
      pages,index,count:matches.length,
      items:matches.slice(index*pageSize,(index+1)*pageSize).map(row => ({
        ...row,today:row.route.stops[0][4] === day
      }))
    };
  }
  return {near,select};
}

const field = 'box-sizing:border-box;min-width:0;min-height:44px;font:16px system-ui;color:white;background:#21464b;border:1px solid #58918c;border-radius:9px;padding:5px 8px';
const flex = 'display:flex;gap:6px;align-items:center';
export function browse({ui,key,data,pass,book,ctx,detail,showHeader,signal}) {
  const {t,en,body,el,button,d} = ui;
  const delivery = key==='delivery';
  const state = {query:'',filter:'',order:'',page:0};
  // In default order the 51 expeditions follow all regular walks.
  // Hold only complete routes. Never pass a partial list to the planner sheet.
  const summitCount = 51;
  let expanded, walks;
  let planner;
  let pending = false;
  let lastFocus;
  let results,summary,search,filter,sort,more,error;

  function compile(routes) {
    planner = createPlanner(routes,{
      position:ctx.position?.(),toXZ:ctx.toXZ,
      favorites:book.favorites,done:pass.done
    });
  }

  function select(parent,label,entries,name) {
    const picker = el('select','',field+';flex:1;width:48%',parent);
    picker.setAttribute('aria-label',label);
    for (const [value,text] of entries) {
      const option = el('option',text,'',picker);
      option.value = value;
    }
    picker.value = state[name];
    picker.onchange = () => {
      state[name] = picker.value;
      update();
    };
    return picker;
  }

  function update() {
    state.page = 0;
    draw();
  }

  function clear() {
    state.query = search.value = '';
    state.filter = filter.value = '';
    state.order = sort.value = '';
    update();
    search.focus();
  }

  function turn(delta) {
    state.page += delta;
    draw();
    results.querySelector('button')?.focus({preventScroll:true});
    results.scrollIntoView({block:'start'});
  }

  function pager(parent,page) {
    if (page.pages<=1) return;
    const row = el('div','',flex+';justify-content:space-between',parent);
    const back = button(t('이전','Previous'),()=>turn(-1),row);
    el('span',(page.index+1)+' / '+page.pages,'white-space:nowrap',row);
    const next = button(t('다음','Next'),()=>turn(1),row);
    for (const [b,disabled] of [[back,page.index===0],[next,page.index+1===page.pages]]) {
      b.style.width = 'auto';
      b.disabled = disabled;
      if (disabled) b.style.opacity = '.45';
    }
  }

  function card({route:r,km,start,today}) {
    const name = (pass.done.has(r.id)?'✓  ':'')+(book.favorites.has(r.id)?'★  ':'')+(en?r.en:r.name);
    const b = button(name,()=>{
      lastFocus = r.id;
      detail(key,r,data,render,expanded);
    },results);
    b.dataset.route = r.id;
    const info = [km.toFixed(1)+' km'];
    if (start!==null) info.push(t('출발점까지','To start')+' '+start.toFixed(1)+' km');
    if (delivery && today) info.push(t('오늘 장날','Market today'));
    el('small',info.join('  /  '),'display:block;color:#bde4dd;overflow-wrap:anywhere',b);
    if (lastFocus===r.id) b.focus({preventScroll:true});
  }

  function needsSummits() {
    return walks && (state.query.trim() || state.order || state.filter ||
      (state.page+1)*pageSize>walks.length);
  }

  function prepare() {
    // Use the interval before the first keystroke without moving focus.
    if (walks) expand(true);
  }

  function draw() {
    results.replaceChildren();
    if (needsSummits()) {
      summary.textContent = t('불러오는 중','Loading');
      expand();
      return;
    }
    const page = planner.select(state);
    if (walks) {
      page.count += summitCount;
      page.pages = Math.ceil(page.count/pageSize);
      if (!pending) {
        more.style.display = 'none';
        error.hidden = true;
      }
    }
    state.page = page.index;
    summary.textContent = t('검색 결과','Results')+'  '+page.count;
    if (!page.count) {
      el('p',t('조건에 맞는 여행이 없어요','No matching journeys'),'',results);
      button(t('검색 조건 초기화','Clear filters'),clear,results);
    }
    for (const row of page.items) card(row);
    lastFocus = undefined;
    pager(results,page);
  }

  async function expand(prefetch=false) {
    if (pending || expanded || signal.aborted) return;
    const quiet = prefetch===true;
    if (!quiet) more.style.display = 'block';
    pending = true;
    more.disabled = true;
    more.textContent = t('불러오는 중','Loading');
    error.hidden = true;
    try {
      let extra;
      if (key!=='trails') extra = await extend(key,signal);
      else if (walks) {
        const {expeditions} = await import('./summits.js');
        if (signal.aborted) return;
        extra = await expeditions(signal);
        if (extra.length!==summitCount) throw Error('Incomplete expeditions');
      } else {
        const {extraRoutes} = await import('./heritage-extra.js');
        extra = await extraRoutes(key,{signal});
      }
      if (signal.aborted) return;
      if (!extra.length) throw Error('empty pack');
      const routes = (walks || data.routes).concat(extra);
      compile(routes);
      if (quiet && !needsSummits()) {
        expanded = routes;
        walks = null;
        more.remove();
        return;
      }
      if (key==='trails' && !walks) walks = routes;
      else {
        expanded = routes;
        walks = null;
      }
    } catch {
      if (signal.aborted) return;
      if (quiet && !needsSummits()) return;
      more.style.display = 'block';
      if (walks) summary.textContent = '';
      error.hidden = false;
      more.textContent = t('다시 시도','Retry');
      more.disabled = false;
      return;
    } finally {
      pending = false;
    }
    if (!body.contains(more)) return;
    if (expanded) more.remove();
    if (key==='trails') draw();
    else update();
  }

  function render() {
    showHeader();
    const label = t('지역이나 방문지 검색','Search areas or stops');
    search = el('input','',field+';width:100%;margin:4px 0 6px',body);
    search.type = 'search';
    search.placeholder = label;
    search.setAttribute('aria-label',label);
    search.autocomplete = 'off';
    search.maxLength = 80;
    search.value = state.query;
    search.oninput = () => {
      state.query = search.value;
      update();
    };
    const row = el('div','',flex,body);
    const options = [
      ['',t('모든 여행','All routes')],
      ['todo',t('미완주','Unfinished')],
      ['stamped',t('완주','Completed')],
      ['saved',t('즐겨찾기','Saved')]
    ];
    if (delivery) options.push(['today',t('오늘 장날','Market today')]);
    filter = select(row,t('여행 필터','Filter'),options,'filter');
    const orders = [
      ['',t('기본 순서','Default')],
      ['shortest',t('짧은 순','Shortest')]
    ];
    if (planner.near) orders.push(['nearest',t('가까운 출발점','Nearest start')]);
    sort = select(row,t('정렬','Sort'),orders,'order');
    if (key==='trails') search.onfocus = sort.onfocus = filter.onfocus = prepare;
    if (supportsMore(key) && !expanded) {
      more = button(pending?t('불러오는 중','Loading'):t('더 많은 지역 보기','Load more areas'),expand,body);
      more.disabled = pending;
      error = el('div',t('추가 지역을 불러오지 못했어요','Could not load more areas'),'color:#ffd5b4',body);
      error.setAttribute('role','alert');
      error.hidden = true;
    }
    summary = el('small','','display:block;margin-top:8px;color:#bde4dd',body);
    summary.setAttribute('role','status');
    results = el('div','','',body);
    draw();
    if (results.contains(document.activeElement)) document.activeElement.scrollIntoView({block:'nearest'});
    else d.scrollTop = 0;
  }
  compile(data.routes);
  render();
  if (supportsMore(key)) expand();
}
