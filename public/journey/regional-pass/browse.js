import { createPlanner } from './planner.js';
import { extend,supportsMore } from './catalog.js';

const field = 'box-sizing:border-box;min-width:0;min-height:44px;font:16px system-ui;color:white;background:#21464b;border:1px solid #58918c;border-radius:9px;padding:5px 8px';
const flex = 'display:flex;gap:6px;align-items:center';
export function browse({ui,key,data,pass,book,ctx,detail,showHeader,signal}) {
  const {t,en,body,el,button,d} = ui;
  const delivery = key==='delivery';
  const state = {query:'',filter:'',order:'',page:0};
  let expanded = false;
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
      detail(key,r,data,render);
    },results);
    b.dataset.route = r.id;
    const info = [km.toFixed(1)+' km'];
    if (start!==null) info.push(t('출발점까지','To start')+' '+start.toFixed(1)+' km');
    if (delivery && today) info.push(t('오늘 장날','Market today'));
    el('small',info.join('  /  '),'display:block;color:#bde4dd;overflow-wrap:anywhere',b);
    if (lastFocus===r.id) b.focus({preventScroll:true});
  }

  function draw() {
    results.replaceChildren();
    const page = planner.select(state);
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

  async function expand() {
    if (pending || expanded) return;
    pending = true;
    more.disabled = true;
    more.textContent = t('불러오는 중','Loading');
    error.hidden = true;
    try {
      const extra = await extend(key,signal);
      if (signal.aborted) return;
      if (!extra.length) throw Error('empty pack');
      compile(data.routes.concat(extra));
      expanded = true;
      if (body.contains(more)) {
        more.remove();
        update();
      }
    } catch {
      if (signal.aborted) return;
      error.hidden = false;
      more.textContent = t('다시 시도','Retry');
      more.disabled = false;
    } finally {
      pending = false;
    }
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
