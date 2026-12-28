import { districtStamps, stampBook } from './outings-stamps.js';
import { provinces, loadProvince } from './outings-data.js';

const themes = [
  ['', '모든 주제', 'All themes'],
  ['history', '역사 유적', 'History'],
  ['culture', '문화 예술', 'Arts and culture'],
  ['green', '자연과 공원', 'Nature and parks'],
  ['market', '전통시장', 'Markets'],
  ['link', '이웃 시군', 'Across districts'],
  ['local', '동네 탐방', 'Local sights'],
];
const pageSize = 5;
const field = 'box-sizing:border-box;min-width:0;width:100%;min-height:44px;padding:8px 10px;border:1px solid #66928c;border-radius:9px;font:16px system-ui;color:#f2fcfa;background:#173b40';
const row = 'display:flex;align-items:center;gap:6px;margin-top:6px';
const normalize = text => text.normalize('NFC').toLowerCase().replace(/[\s-]/g, '');

export function showOutings({en,body,el,action,note,reset,home,pass,detail,valid,loads,scrollTop}, load = loadProvince) {
  const text = (ko,english) => en ? english : ko;
  const label = p => en ? p.en : p.ko;
  function button(parent,title,click) {
    const b = el('button',title,field+';cursor:pointer;background:#21464b;overflow-wrap:anywhere',parent);
    b.type = 'button';
    b.onclick = click;
    return b;
  }

  function choose() {
    loads.cancel();
    reset();
    action(text('‹ 여행 목록','‹ Journeys'),home);
    note(text('여행할 권역을 고르세요.','Choose a region to explore.'));
    const grid = el('div','','display:grid;grid-template-columns:repeat(auto-fit,minmax(min(104px,100%),1fr));gap:6px',body);
    for (const p of provinces) button(grid,label(p),()=>open(p));
  }

  async function open(p) {
    const token = reset();
    action(text('‹ 권역 선택','‹ Regions'),choose);
    const status = note(label(p)+text(' 불러오는 중',' loading'));
    status.setAttribute('role','status');
    const signal = loads.begin();
    let data;
    try {
      data = await load(p.id,signal);
    } catch {
      if (signal.aborted || !valid(token)) return;
      status.textContent = text('코스를 불러오지 못했어요.','Could not load routes.');
      action(text('다시 시도','Retry'),()=>open(p),true);
      return;
    }
    if (signal.aborted || !valid(token)) return;

    // Keep only this region's index while its list or detail is open.
    const entries = data.routes.map(r => ({r}));
    function eligible(r) {
      if (state.district && !r.towns.includes(state.district)) return false;
      if (state.unfinished && pass.done.has(r.id)) return false;
      if (state.theme && state.theme !== r.theme) return false;
      return true;
    }
    function searchText(entry) {
      const {r} = entry;
      if (entry.search === undefined) {
        let text = r.name+'|'+r.en+'|'+r.towns.join('|')+'|'+r.townsEn.join('|');
        for (const stop of r.stops) text += '|'+stop[0]+'|'+stop[1];
        entry.search = normalize(text);
      }
      return entry.search;
    }
    // Use one idle period between focus and the first keystroke. Immediate
    // pastes and browsers with no idle time still use the regular filter.
    let idle;
    function cancelIndex() {
      if (idle === undefined) return;
      signal.removeEventListener('abort',cancelIndex);
      cancelIdleCallback(idle);
      idle = undefined;
    }
    function prepareSearch() {
      if (signal.aborted || idle !== undefined || !globalThis.requestIdleCallback) return;
      signal.addEventListener('abort',cancelIndex,{once:true});
      idle = requestIdleCallback(deadline=>{
        signal.removeEventListener('abort',cancelIndex);
        idle = undefined;
        for (const entry of entries) {
          if (entry.search !== undefined || !eligible(entry.r)) continue;
          if (signal.aborted || deadline.timeRemaining() <= 1) break;
          searchText(entry);
        }
      });
    }
    const state = {district:'', query:'', theme:'', unfinished:false, page:0};
    function list() {
      reset();
      action(text('‹ 권역 선택','‹ Regions'),choose);
      const completed = entries.filter(({r}) => pass.done.has(r.id)).length;
      el('strong',label(p)+'  '+text('완주 도장','Stamps')+' '+completed+'/'+entries.length,
        'display:block;margin:8px 0;overflow-wrap:anywhere',body);
      const search = el('input','',field,body);
      search.type = 'search';
      search.onfocus = prepareSearch;
      search.onblur = cancelIndex;
      search.value = state.query;
      search.placeholder = text('시군, 코스, 방문지 찾기','District, route or stop');
      search.setAttribute('aria-label',search.placeholder);
      const controls = el('div','',row,body);
      const theme = el('select','',field+';flex:1',controls);
      theme.setAttribute('aria-label',text('주제','Theme'));
      for (const [key,ko,english] of themes) {
        if (!key || entries.some(({r})=>r.theme===key))
          el('option',text(ko,english),'',theme).value = key;
      }
      theme.value = state.theme;
      const unfinished = el('label','','display:flex;align-items:center;min-height:44px;cursor:pointer',controls);
      const box = el('input','','width:18px;height:18px;margin-right:5px',unfinished);
      box.type = 'checkbox';
      box.checked = state.unfinished;
      el('span',text('미완주','Unfinished'),'',unfinished);
      const towns = districtStamps(data.routes,pass.done);
      const district = towns.find(t=>t.key===state.district);
      const complete = towns.filter(t=>t.done===t.count).length;
      const title = district
        ? (en?district.en:district.key)+'  '+district.done+'/'+district.count
        : text('시군별 도장','District stamps')+'  '+complete+'/'+towns.length;
      if (towns.length) {
        const bar = el('div','',row,body);
        button(bar,title+'  ›',()=>stampBook({
          towns,en,body,el,action,note,reset,button,back:list,
          select:selectDistrict,current:state.district,province:label(p),
        }));
        if (district) {
          const clear = button(bar,'×',()=>selectDistrict(''));
          clear.style.flex = '0 0 44px';
          clear.setAttribute('aria-label',text('시군 필터 해제','Clear district filter'));
        }
      }
      function selectDistrict(key) {
        state.district = key;
        state.page = 0;
        list();
      }
      const summary = note('');
      summary.setAttribute('role','status');
      const rows = el('div','','display:grid;gap:6px;grid-template-columns:minmax(0,1fr)',body);
      function draw() {
        const query = normalize(state.query);
        const hits = entries.filter(entry=>eligible(entry.r) && (!query || searchText(entry).includes(query)));
        const pages = Math.ceil(hits.length/pageSize);
        state.page = Math.max(0,Math.min(state.page,pages-1));
        rows.replaceChildren();
        if (!hits.length) {
          summary.textContent = text('조건에 맞는 코스가 없어요.','No matching routes.');
          button(rows,text('필터 초기화','Clear filters'),()=>{
            if (state.district) {
              Object.assign(state,{query:'',theme:'',unfinished:false});
              selectDistrict('');
              return;
            }
            search.value = theme.value = '';
            box.checked = false;
            filter();
            search.focus();
          });
          return;
        }
        summary.textContent = text('코스 '+hits.length+'개',hits.length+' '+(hits.length===1?'route':'routes'))+
          (pages>1?'   '+(state.page+1)+'/'+pages:'');
        const offset = state.page*pageSize;
        for (const {r} of hits.slice(offset,offset+pageSize)) {
          const active = pass.active?.route.id === r.id;
          const name = (pass.done.has(r.id)?'✓ ':'')+(en?r.en:r.name);
          const b = button(rows,name,()=>detail('outings',r,data,list));
          b.style.textAlign = 'left';
          const districtNames = (en?r.townsEn:r.towns).join(' → ');
          const info = name.includes(districtNames) ? [] : [districtNames];
          const kind = themes.find(t=>t[0]===r.theme);
          if (kind) info.push(kind[en?2:1]);
          info.push(active ? text('진행 중 ','In progress ')+pass.active.index+'/'+r.stops.length :
            text(r.stops.length+'곳',r.stops.length+' stops'));
          el('small',info.join(' / '),'display:block;color:#b8d8d5;margin-top:3px',b);
        }
        if (pages>1) {
          const nav = el('div','',row,rows);
          for (const step of [-1,1]) {
            const title = step<0 ? text('‹ 이전','‹ Previous') : text('다음 ›','Next ›');
            const b = button(nav,title,()=>{
              state.page += step;
              draw();
              scrollTop();
            });
            b.disabled = state.page+step<0 || state.page+step>=pages;
            if (b.disabled) b.style.opacity = '0.5';
          }
        }
      }
      function filter() {
        cancelIndex();
        state.query = search.value;
        state.theme = theme.value;
        state.unfinished = box.checked;
        state.page = 0;
        draw();
      }
      search.oninput = theme.onchange = box.onchange = filter;
      draw();
    }
    list();
  }
  choose();
}
