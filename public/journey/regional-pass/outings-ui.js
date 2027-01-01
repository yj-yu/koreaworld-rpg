import { districtStamps, stampBook } from './outings-stamps.js';
import { provinces, loadProvince, provinceFor } from './outings-data.js';
import { matcher } from './planner.js';

// Keep outing keys distinct from legacy IDs in the shared bookmark store.
// A key can only originate in the province currently open in the dialog.
export function outingKey(region,id) {
  if (!region || provinceFor(id)!==region) return null;
  return 'outing-'+id;
}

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
const queryLimit = 80;
const field = 'box-sizing:border-box;min-width:0;width:100%;min-height:44px;padding:8px 10px;border:1px solid #66928c;border-radius:9px;font:16px system-ui;color:#f2fcfa;background:#173b40';
const row = 'display:flex;align-items:center;gap:6px;margin-top:6px';
const normalize = text => text.normalize('NFC').toLowerCase().replace(/[\s-]/g, '');

// Keep the original spacing-insensitive lookup. Separate terms can also
// match different labels on one route, such as a town and a market.
function routeMatcher(value) {
  const query = normalize(value);
  if (!query) return null;
  const joined = matcher(query);
  const words = value.trim().split(/\s+/).map(normalize).filter(Boolean);
  if (words.length < 2) return joined;
  const tests = words.map(word => matcher(word));
  return key => joined(key) || tests.every(test => test(key));
}

export function showOutings({book,en,body,el,action,note,reset,home,pass,detail,valid,loads,scrollTop}, load = loadProvince) {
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
    action(text('골목 고양이의 하루','An alley cat for a day'),play);
  }

  const records = [];
  async function play() {
    const token = reset();
    const signal = loads.begin();
    action(text('‹ 권역 선택','‹ Regions'),choose);
    const status = note(text('불러오는 중','Loading'));
    try {
      const {alley} = await import('./alley/sheet.js');
      if (signal.aborted || !valid(token)) return;
      alley({t:text,body,action,el,note,reset,valid,back:choose,records});
    } catch {
      if (signal.aborted || !valid(token)) return;
      status.textContent = text('골목을 열지 못했어요.','Could not open the alley.');
      action(text('다시 시도','Retry'),play);
    }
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
    const entries = data.routes, index = [];
    // A detail change returns through list(), so the current view only
    // needs references to bookmarked routes, never a second search index.
    let marked;
    function eligible(r) {
      if (state.saved && !marked?.has(r)) return false;
      if (state.district && !r.towns.includes(state.district)) return false;
      if (state.unfinished && pass.done.has(r.id)) return false;
      if (state.theme && state.theme !== r.theme) return false;
      return true;
    }
    function searchText(r,i) {
      if (index[i] === undefined) {
        let text = r.name+'|'+r.en+'|'+r.towns.join('|')+'|'+r.townsEn.join('|');
        for (const stop of r.stops) text += '|'+stop[0]+'|'+stop[1];
        index[i] = normalize(text);
      }
      return index[i];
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
        for (let i=0;i<entries.length;i++) {
          if (index[i] !== undefined || !eligible(entries[i])) continue;
          if (signal.aborted || deadline.timeRemaining() <= 1) break;
          searchText(entries[i],i);
        }
      });
    }
    const state = {district:'', query:'', theme:'', unfinished:false, saved:false, page:0};
    function list() {
      const revision = reset();
      action(text('‹ 권역 선택','‹ Regions'),choose);
      const completed = entries.reduce((count,r)=>count+Number(pass.done.has(r.id)),0);
      el('strong',label(p)+'  '+text('완주 도장','Stamps')+' '+completed+'/'+entries.length,
        'display:block;margin:8px 0;overflow-wrap:anywhere',body);
      const search = el('input','',field,body);
      search.type = 'search';
      search.maxLength = queryLimit;
      search.onfocus = prepareSearch;
      search.onblur = cancelIndex;
      search.value = state.query;
      search.placeholder = text('시군, 코스, 방문지 찾기','District, route or stop');
      search.setAttribute('aria-label',search.placeholder);
      const controls = el('div','',row,body);
      const theme = el('select','',field+';flex:1',controls);
      theme.setAttribute('aria-label',text('주제','Theme'));
      for (const [key,ko,english] of themes) {
        if (!key || entries.some(r=>r.theme===key))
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
      // Count only IDs from this loaded pack. A stale key or another
      // province's favorite must never create a phantom filter result.
      marked = null;
      if (book?.favorites.size) for (const r of entries) {
        const key = outingKey(p.id,r.id);
        if (key && book.favorites.has(key)) (marked ??= new Set()).add(r);
      }
      const count = marked?.size || 0;
      let summary, saved;
      if (count || state.saved) {
        const bar = el('div','',row+';justify-content:space-between;flex-wrap:wrap',body);
        summary = el('span','','color:#b8d8d5;overflow-wrap:anywhere',bar);
        const label = el('label','','display:flex;align-items:center;min-height:44px;cursor:pointer',bar);
        saved = el('input','','width:18px;height:18px;margin-right:5px',label);
        saved.type = 'checkbox';
        saved.checked = state.saved;
        saved.onchange = filter;
        el('span',text('즐겨찾기만','Favorites only')+' '+count,'',label);
      } else summary = note('');
      summary.setAttribute('role','status');
      const rows = el('div','','display:grid;gap:6px;grid-template-columns:minmax(0,1fr)',body);
      // Hangul composition often changes the query without changing the five
      // displayed routes. Keep those buttons mounted as long as their stamps
      // and the enabled navigation choices are still current.
      let shown, announcedCount;
      function draw() {
        const matches = routeMatcher(state.query);
        const hits = !matches && !state.theme && !state.district && !state.unfinished && !state.saved ? entries
          : entries.filter((r,i)=>eligible(r) && (!matches || matches(searchText(r,i))));
        const pages = Math.ceil(hits.length/pageSize);
        state.page = Math.max(0,Math.min(state.page,pages-1));
        if (!hits.length) {
          if (shown===null) return;
          shown = null;
          rows.replaceChildren();
          summary.textContent = text('조건에 맞는 코스가 없어요.','No matching routes.');
          button(rows,text('필터 초기화','Clear filters'),()=>{
            if (state.district || (saved && !count)) {
              Object.assign(state,{query:'',theme:'',unfinished:false,saved:false});
              selectDistrict('');
              return;
            }
            search.value = theme.value = '';
            box.checked = false;
            if (saved) saved.checked = false;
            filter();
            search.focus();
          });
          return;
        }
        const offset = state.page*pageSize;
        // Replacing an unchanged live-region text node can repeat announcements.
        if (!shown || announcedCount!==hits.length || shown.offset!==offset) {
          announcedCount = hits.length;
          summary.textContent = text('코스 '+hits.length+'개',hits.length+' '+(hits.length===1?'route':'routes'))+
            (pages>1?'   '+(state.page+1)+'/'+pages:'');
        }
        const visible = hits.slice(offset,offset+pageSize);
        const activeId = pass.active?.route.id, progress = pass.active?.index;
        const stamps = visible.reduce((mask,r,i)=>pass.done.has(r.id)?mask|(1<<i):mask,0);
        if (shown && shown.offset===offset && shown.pages===pages && shown.stamps===stamps &&
            shown.activeId===activeId && shown.progress===progress && shown.visible.length===visible.length &&
            visible.every((route,i)=>route===shown.visible[i])) return;
        shown = {offset,pages,visible,stamps,activeId,progress};
        rows.replaceChildren();
        for (const r of visible) {
          const active = pass.active?.route.id === r.id;
          const name = (pass.done.has(r.id)?'✓ ':'')+(marked?.has(r)?'★ ':'')+(en?r.en:r.name);
          const b = button(rows,name,()=>{
            if (valid(revision) && shown?.visible.includes(r))
              detail('outings',r,data,list,undefined,outingKey(p.id,r.id));
          });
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
        state.query = search.value.slice(0,queryLimit);
        state.theme = theme.value;
        state.unfinished = box.checked;
        state.saved = !!saved?.checked;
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
