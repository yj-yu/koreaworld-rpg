import { districtRows, kinds } from './packs.js';
import { nearby, nearestForRoute } from './near.js';
import { REGIONS } from '../relay/directory.js';
import { direction, displayKm } from '../wayfinding.js';

const dates = {
  parking:'2026-11-20',
  toilet:'2017-01-01 ~ 2020-06-02',
  library:'2019-09-17 ~ 2026-11-26',
  info:'2021-10-26 ~ 2026-11-26'
};

export async function showAccess({ui,route,index,pass,ctx,reset,signal,leave}) {
  const {en,t,el,body,action,note,d} = ui;
  const region = REGIONS.find(r=>r.districts.some(area=>area.id===route.district));
  const rows = await districtRows(region,route.district,{signal});
  if (signal.aborted || !d.open) return;
  const labels = {
    parking:t('주차장','Parking'),toilet:t('공중화장실','Public toilet'),
    library:t('도서관','Library'),info:t('관광안내소','Tourist information')
  };
  const title = text=>el('strong',text,'display:block;margin:12px 0;overflow-wrap:anywhere',body);
  const name = i=>route.stops[i][en?1:0];
  const distance = metres=>displayKm(metres/1000).replace(' ','\u00a0');
  const selectStyle = 'display:block;width:100%;min-height:44px;border-radius:10px;'+
    'padding:8px;border:0;color:#f2fcfa;background:#21464b;font:inherit;margin:8px 0';
  let selected = index;
  function choices() {
    reset();
    action(t('‹ 돌아가기','‹ Back'),leave);
    title(t('코스 주변 시설','Facilities along route'));
    const select = el('select','',selectStyle,body);
    select.setAttribute('aria-label',t('경유지 선택','Choose stop'));
    el('option',t('코스 전체 - 종류별 최단거리','Closest per type on route'),'',select).value = '-1';
    route.stops.forEach((_,i)=>{
      el('option',(i+1)+'. '+name(i),'',select).value = String(i);
    });
    select.value = String(selected);
    select.onchange = ()=>{ selected=Number(select.value); choices(); };
    note(t('정류장 반경 2km - 같은 시군 - 직선거리','Within 2 km of the stop - same district - straight line'));
    const results = selected<0 ? kinds.map(kind=>nearestForRoute(rows,route,kind)).filter(Boolean)
      : nearby(rows,route.district,route.stops[selected][2],route.stops[selected][3]);
    if (!results.length) note(t('주변에 등록된 시설이 없어요','No listed facilities nearby'));
    for (const kind of kinds) {
      const entries = results.filter(row=>row.kind===kind);
      if (!entries.length) continue;
      title(labels[kind]);
      for (const row of entries) {
        const at = selected<0 ? row.index : selected;
        const text = row.name+' - '+distance(row.metres);
        const button = action(text,()=>details(row,at));
        button.setAttribute('data-facility',kind);
      }
    }
  }

  function details(row,at) {
    reset();
    action(t('‹ 시설 목록','‹ Facilities'),choices);
    title(labels[row.kind]+' - '+row.name);
    note((at+1)+'. '+name(at));
    const bearing = direction(Math.round(row.bearing/45)%8,en);
    note(t('정류장에서 ','From stop ')+bearing+'  '+distance(row.metres));
    note(t('공공데이터 기준일 ','Public data dates ')+dates[row.kind]);
    note(t('게임 지도용 참고 위치입니다. 운영 여부나 실제 출입 경로는 확인되지 않았습니다.',
      'Game map reference only. Opening status and access paths are unverified.'));
    if (pass.active) note(t('여행 수첩에서 원래 목적지를 다시 표시할 수 있습니다.',
      'Return to your route using Show next stop in Journeys.'));
    action(t('시설 위치 표시','Mark facility'),()=>{
      if (!pass.detour(row.lat,row.lon,row.name)) {
        note(t('지도를 사용할 수 없어요','Map unavailable'));
        return;
      }
      d.close();
      ctx.toast?.('→ '+row.name);
    },true);
  }
  choices();
}
