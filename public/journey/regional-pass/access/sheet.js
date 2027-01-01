import { englishSite } from '../../heritage-directory-core.js';
import { kinds } from './packs.js';
import { atStop, metres, heading } from './ranking.js';
import { direction, displayKm } from '../wayfinding.js';

const dates = {
  parking:'2026-11-20',
  toilet:'2017-01-01 ~ 2020-06-02',
  library:'2019-09-17 ~ 2026-11-26',
  info:'2021-10-26 ~ 2026-11-26'
};

export function showAccess({ui,route,index,pass,ctx,reset,signal,leave,rows,byStop,culture}) {
  const {en,t,el,body,action,note,d} = ui;
  if (signal.aborted || !d.open) return;
  const labels = culture?.labels ?? {
    parking:t('주차장','Parking'),toilet:t('공중화장실','Public toilet'),
    library:t('도서관','Library'),info:t('관광안내소','Tourist information')
  };
  const title = text=>el('strong',text,'display:block;margin:12px 0;overflow-wrap:anywhere',body);
  const facility = value => en ? englishSite(value, globalThis.__i18n) : value;
  const name = i=>route.stops[i][en?1:0];
  const distance = metres=>displayKm(metres/1000).replace(' ','\u00a0');
  const selectStyle = 'display:block;width:100%;min-height:44px;border-radius:10px;'+
    'padding:8px;border:0;color:#f2fcfa;background:#21464b;font:inherit;margin:8px 0';
  // The selector has a single route with fixed stops. Only cache
  // visited positions and discard them with the current facility view.
  const lists = [];
  function groups(i) {
    return culture ? culture.groups[i] : (lists[i] ??= atStop(byStop?.[i] ?? rows,route.stops[i]));
  }
  function summary() {
    const best = [];
    route.stops.forEach((_,i)=>groups(i).forEach(([item],k)=>{
      if (!best[k] || item.score<best[k][0].score) best[k]=[{...item,at:i}];
    }));
    return best;
  }
  function openPoint({currentTarget:b}) {
    if (!signal.aborted && b.parentNode===body) details(b.point,b.stop);
  }
  let selected = index;
  async function explore() {
    reset();
    const local = new AbortController();
    const cancel = ()=>local.abort();
    signal.addEventListener('abort',cancel,{once:true});
    action(t('‹ 주변 시설','‹ Facilities'),()=>{
      cancel();
      if (d.open && !signal.aborted) choices();
    });
    const line = note(t('문화 명소 검색 중','Finding cultural places'));
    try {
      const {findCulture} = await import('./culture.js');
      const result = await findCulture(route,local.signal,t);
      if (local.signal.aborted || !d.open || line.parentNode!==body) return;
      if (!result.groups.length) {
        line.textContent = t('이 코스의 정류장 2km 안에 확인된 문화 명소가 없어요.',
          'No verified cultural places within 2 km of these stops.');
        return;
      }
      // Start with a route summary even if the current stop has no results.
      showAccess({ui,route,index:-1,pass,ctx,reset,signal,leave:choices,culture:result});
    } catch {
      if (!local.signal.aborted && d.open && line.parentNode===body) {
        line.textContent = t('문화 명소를 불러오지 못했어요.','Could not load cultural places.');
        action(t('다시 시도','Retry'),explore);
      }
    } finally {
      signal.removeEventListener('abort',cancel);
    }
  }

  async function desks(item, at, leaveDesk) {
    reset();
    const request = new AbortController();
    const cancel = () => request.abort();
    signal.addEventListener('abort', cancel, { once:true });
    const back = () => {
      cancel();
      signal.removeEventListener('abort', cancel);
      if (!signal.aborted && d.open) leaveDesk();
    };
    const pending = action(t('‹ 돌아가기','‹ Back'), back);
    note(t('불러오는 중','Loading'));
    try {
      const { showDesks } = await import('../desks/view.js');
      if (request.signal.aborted || !d.open || pending.parentNode !== body) return;
      await showDesks({ ui, route, selected:at, pass, ctx, reset, signal:request.signal, back, item });
    } catch {
      if (request.signal.aborted || !d.open || signal.aborted) return;
      reset();
      action(t('‹ 돌아가기','‹ Back'), back);
      note(t('관광안내소 자료를 불러오지 못했어요.','Could not load the information centre register.'));
      action(t('다시 시도','Retry'), () => {
        cancel();
        signal.removeEventListener('abort', cancel);
        desks(item, at, leaveDesk);
      });
    }
  }

  function choices() {
    reset();
    action(culture ? t('‹ 주변 시설','‹ Facilities') : t('‹ 돌아가기','‹ Back'),leave);
    title(culture ? t('코스 주변 문화 명소','Culture along route') : t('코스 주변 시설','Facilities along route'));
    if (!culture) action(t('박물관, 전통시장, 국가유산 찾기','Find museums, markets and heritage'),explore);
    if (!culture) action(t('관광안내소 언어와 운영 시간 찾기','Find tourist information by language and hours'),
      () => desks(null,selected,choices));
    const select = el('select','',selectStyle,body);
    select.setAttribute('aria-label',t('경유지 선택','Choose stop'));
    el('option',t('코스 전체 - 종류별 최단거리','Closest per type on route'),'',select).value = '-1';
    route.stops.forEach((_,i)=>{
      el('option',(i+1)+'. '+name(i),'',select).value = String(i);
    });
    select.value = String(selected);
    note(t('정류장 반경 2km - 같은 시군 - 직선거리','Within 2 km of the stop - same district - straight line'));
    const nodes = [];
    select.onchange = ()=>{
      if (!d.open || signal.aborted || select.parentNode !== body) return;
      selected = Number(select.value);
      // Keep focus, the options and the district notice across stop changes.
      renderResults(nodes);
    };
    renderResults(nodes);
  }

  function renderResults(nodes) {
    const results = selected<0 ? (lists[route.stops.length] ??= summary()) : groups(selected);
    let pos = 0;
    function reuse(type, text, make) {
      let node = nodes[pos];
      if (node && node.localName !== type) {
        node.remove();
        node = null;
      }
      if (!node) {
        node = make(text,openPoint);
        if (nodes[pos+1]) body.insertBefore(node,nodes[pos+1]);
        nodes[pos] = node;
      } else if (node.textContent !== text) node.textContent = text;
      pos++;
      return node;
    }
    if (!results.length) reuse('p',culture
      ? t('이 정류장 주변에 확인된 문화 명소가 없어요.','No verified cultural places near this stop.')
      : t('주변에 등록된 시설이 없어요','No listed facilities nearby'), note);
    results.forEach((group,k)=>{
      const kind = (culture?.kinds ?? kinds)[k];
      reuse('strong', labels[kind], title);
      for (const item of group) {
        const text = item.label ??= facility(item.row[2])+' - '+distance(metres(item.score));
        const button = reuse('button',text,action);
        button.point = item;
        button.stop = item.at ?? selected;
        button.setAttribute('data-facility',kind);
      }
    });
    while (nodes.length > pos) nodes.pop().remove();
  }

  function details(item,at) {
    const [,kind,nameKO,lat,lon] = item.row;
    const label = facility(nameKO);
    const stop = route.stops[at];
    const degrees = item.score ? heading(stop[2],stop[3],lat,lon) : 0;
    reset();
    action(culture ? t('‹ 문화 명소','‹ Cultural places') : t('‹ 시설 목록','‹ Facilities'),choices);
    title(labels[kind]+' - '+label);
    note((at+1)+'. '+name(at));
    const bearing = direction(Math.round(degrees/45)%8,en);
    note(t('정류장에서 ','From stop ')+bearing+'  '+distance(metres(item.score)));
    note(t('공공데이터 기준일 ','Public data dates ')+(culture?.dates ?? dates)[kind]);
    note(t('게임 지도용 참고 위치입니다. 운영 여부나 실제 출입 경로는 확인되지 않았습니다.',
      'Game map reference only. Opening status and access paths are unverified.'));
    if (pass.active) note(t('여행 수첩에서 원래 목적지를 다시 표시할 수 있습니다.',
      'Return to your route using Show next stop in Journeys.'));
    if (!culture && kind === 'info') action(t('등록 언어와 운영 시간','Listed languages and hours'),
      () => desks(item,at,() => details(item,at)));
    const mark = action(culture ? t('명소 위치 표시','Mark place') : t('시설 위치 표시','Mark facility'),()=>{
      if (signal.aborted || !d.open || mark.parentNode!==body) return;
      if (!pass.detour(lat,lon,label)) {
        note(t('지도를 사용할 수 없어요','Map unavailable'));
        return;
      }
      d.close();
      ctx.toast?.('→ '+label);
    },true);
  }
  choices();
}
