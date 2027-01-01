import { REGIONS } from './directory.js';
import { districtMatches, nearby, originFor, koreaDay } from './areas.js';
import { deliveryCount, rounds } from './rounds.js';
import { loadRegion } from './packs.js';
import { orderPack, packProgress, tripStats } from './dispatch.js';
import { routeKm } from './dispatch/distance.js';

const heading = 'display:block;font-size:18px;line-height:1.4;overflow-wrap:anywhere';
const subtitle = 'font-size:13px;line-height:1.55;color:#b8d8d5;overflow-wrap:anywhere';
const PAGE = 6;

export function openDesk({facilities,ui,ctx,pass,reset,home,loads}) {
  const {t,en,button,body,action,el,d,note} = ui;
  const name = row => en ? row.en : row.name;
  const title = text => el('strong',text,heading,body);
  const label = text => el('p',text,subtitle,body);
  const km = n => n.toFixed(1)+' km';
  const back = (text,go) => action('‹ '+text,go);
  const desk = t('마을 우편 배달','Village mail');
  const info = t('행정경계 자료로 구분한 시군 - 실제 정류장을 잇는 게임용 배달 코스',
    'Districts based on map boundaries - Game deliveries between real bus stops');

  function choose() {
    loads.cancel();
    reset();
    back(t('여행 목록','Journeys'),home);
    title(desk);
    label(info);
    const box = el('input','',
      'box-sizing:border-box;width:100%;padding:12px;font:inherit;border-radius:10px;'+
      'color:#f2fcfa;background:#183d45;border:1px solid #5f999d',body);
    box.type = 'search';
    box.maxLength = 40;
    box.placeholder = t('시군 이름 또는 초성','Find a town or county');
    box.setAttribute('aria-label',box.placeholder);
    const matches = el('div','','',body);
    matches.setAttribute('aria-live','polite');
    const detail = el('div','','',body);
    const close = nearby(REGIONS,ctx);
    function matching() {
      const search = box.value.trim();
      matches.replaceChildren();
      const rows = search ? districtMatches(REGIONS,search) : close;
      detail.hidden = !!search;
      if (!rows.length && !search) return;
      const hint = !rows.length ? t('일치하는 시군이 없어요','No matching districts') :
        search ? t('검색 결과','Matches') : t('가까운 시군 - 중심점까지 직선거리','Nearby - straight line to centre');
      el('p',hint,subtitle,matches);
      for (const {region,district,km:distance} of rows) {
        const text = name(region)+' - '+name(district)+(distance==null?'':'  '+km(distance));
        button(text,()=>open(region,district),matches);
      }
    }
    box.oninput = matching;
    matching();
    el('p',t('도별 배달 코스','Routes by province'),subtitle,detail);
    for (const region of REGIONS) button(name(region)+'  -  '+deliveryCount(region)+'  ›',()=>open(region),detail);
  }

  async function open(region,district) {
    reset();
    const signal = loads.begin();
    back(desk,choose);
    title(name(district||region));
    const message = note(t('우편 코스를 불러오는 중','Loading routes'));
    message.setAttribute('role','status');
    try {
      const pack = await loadRegion(region,{signal});
      if (signal.aborted || !d.open) return;
      const extra = rounds(region,pack,district);
      const rows = district ? pack.filter(r=>r.district===district.id) : pack;
      rows.push(...extra);
      directory(region,district,rows);
    } catch {
      if (signal.aborted || !d.open) return;
      message.textContent = t('이 지역의 코스를 불러오지 못했어요','Could not load these routes');
      action(t('다시 시도','Retry'),()=>open(region,district));
    }
  }

  function directory(region,district,routes) {
    const origin = originFor(ctx);
    const day = koreaDay();
    const modes = [
      ['near',t('미완주 우선 - 가까운 출발지','Nearest pickup')],
      ['short',t('짧은 코스','Shortest routes')],
      ['daily',t('오늘의 배달','Today’s deliveries')]
    ];
    let mode = origin ? 'near' : 'short';
    let page = 0;
    let ranked, done, record, stamps;
    let remainingOnly = false;
    function show() {
      // Delivery completion replaces passMail. Only index stamps belonging
      // to this list, and refresh on return from a preview or page change.
      const current = ctx.saved.passMail;
      if (!record || stamps !== current) {
        stamps = current;
        done = new Set();
        if (Array.isArray(stamps) && stamps.length) {
          const local = new Set(routes.map(route=>route.id));
          for (const id of stamps) if (local.has(id)) done.add(id);
        }
        record = packProgress(routes,done);
        ranked = null;
        page = 0;
      }
      ranked ??= orderPack(routes,{origin,day,mode,done});
      reset();
      back(desk,choose);
      title(district ? name(region)+' - '+name(district) : name(region));
      const total = record.completed+' / '+record.total;
      el('p',t('배달 완료 ','Delivered ')+total+'  -  '+km(record.km),'color:#a2edc8',body);
      const select = el('select','',
        'display:block;width:100%;box-sizing:border-box;font:inherit;color:inherit;'+
        'padding:10px;min-height:44px;background:#21464b;border:0;border-radius:10px',body);
      select.setAttribute('aria-label',t('코스 정렬','Route order'));
      for (const [id,text] of modes) {
        if (id==='near' && !origin) continue;
        const item = el('option',text,'',select);
        item.value = id;
      }
      select.value = mode;
      select.onchange = ()=>{ mode=select.value; page=0; ranked=null; show(); };
      if (mode==='daily') label(day+t(' - 한국 시간 기준 추천 순서',' - daily order in Korea'));
      const toggle = action(t('미완주만 보기','Unfinished only')+(remainingOnly?' ✓':''),()=>{
        remainingOnly = !remainingOnly;
        page = 0;
        show();
      });
      toggle.setAttribute('aria-pressed',String(remainingOnly));
      // Every sort puts replays last. A filter change only moves the end
      // of the visible range, including on a partially filled final page.
      const count = remainingOnly ? record.total-record.completed : record.total;
      if (!count) note(t('이 지역의 배달을 모두 마쳤어요','All deliveries here are complete'));
      const end = Math.min(count,(page+1)*PAGE);
      for (let i=page*PAGE; i<end; i++) {
        const row = ranked[i];
        const b = action((done.has(row.id)?'✓  ':'')+name(row)+'  -  '+km(routeKm(row)),
          ()=>preview(row,show));
        b.setAttribute('data-mail',row.id);
      }
      if (count>PAGE) {
        const pages = Math.ceil(count/PAGE);
        label((page+1)+' / '+pages);
        if (page>0) action(t('‹ 이전','‹ Previous'),()=>{page--;show();});
        if (page+1<pages) action(t('다음 ›','Next ›'),()=>{page++;show();});
      }
      if (district) action(t('도 전체 보기','Show province'),()=>open(region));
    }
    show();
  }

  function preview(row,goBack) {
    reset();
    back(t('배달 코스','Delivery routes'),goBack);
    title(name(row));
    const {km:total,legs} = tripStats(row);
    label(t('구간 직선거리 합계 ','Straight-line total ')+km(total));
    const list = el('ol','','padding:0 0 0 24px',body);
    row.stops.forEach((stop,i)=>{
      const role = row.round && i===6 ? t('출발지','Return to start') :
        i===0 || (row.round && i===3) ? t('수거','Pickup') :
        (row.round ? i===2 || i===5 : i===row.stops.length-1) ? t('배달','Drop-off') : t('경유','Via');
      const li = el('li',role+' - '+stop[en?1:0],
        'margin:12px 0;overflow-wrap:anywhere;line-height:1.55',list);
      if (i) el('div','+ '+km(legs[i-1]),subtitle,li);
    });
    action(t('코스 주변 시설','Facilities along route'),()=>facilities(row,0,()=>preview(row,goBack)));
    const same = pass.active?.route.id===row.id;
    const call = same ? t('이어가기','Resume') :
      pass.active ? t('진행 중인 여행을 바꾸고 출발','Replace current journey') :
        t('지도에 표시하고 출발','Start on map');
    action(call,()=>{
      if (pass.active?.route.id===row.id) pass.point(true);
      else if (!pass.start('relay',row)) return;
      d.close();
      ctx.toast?.('→ '+pass.active.stop[en?1:0]);
    },true);
    label(info);
    label(t('정류장 - 국토교통부, 한국교통안전공단, OpenStreetMap 기여자, Overture Maps','Stops - MOLIT, KOTSA, OpenStreetMap contributors, Overture Maps'));
  }
  choose();
}
