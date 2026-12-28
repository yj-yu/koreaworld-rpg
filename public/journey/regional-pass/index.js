import { createPass, reach } from './progress.js';
const sections = new Map([
  ['tourism',['문화유산','Heritage',() => import('./tourism.js')]],
  ['trails',['자연 탐방','Scenic walks',() => import('./trails.js')]],
  ['bus',['버스와 환승','Bus connections',() => import('./bus.js')]],
  ['ferry',['섬과 항구','Island ferries',() => import('./ferry.js')]],
  ['delivery',['오일장 배송','Market deliveries',() => import('./delivery.js')]],
]);

export async function connect(ctx) {
  const pass = createPass(ctx);
  const trip = ctx.saved.passTrip;
  if (sections.has(trip?.category)) {
    const {routes} = await sections.get(trip.category)[2]();
    const route = routes.find(r => r.id === trip.id);
    if (!pass.start(trip.category,route,trip.index,true)) pass.stop();
  }
  else if (trip) pass.stop();
  let dialog;
  function open() {
    if (dialog?.open) return;
    const en = ctx.english(), t = (ko,english) => en ? english : ko;
    const title = t('지방 여행 수첩','Regional journeys');
    const d = dialog = document.createElement('dialog');
    d.setAttribute('aria-label',title);
    d.style.cssText = 'box-sizing:border-box;width:min(92vw,420px);max-height:82dvh;margin:auto;overflow:auto;overscroll-behavior:contain;background:#102d32;color:#f2fcfa;border:1px solid #44716f;border-radius:18px;padding:18px;font:15px/1.5 system-ui;pointer-events:auto';
    const el = (tag,text,css,parent = d) => {
      const n = document.createElement(tag);
      n.textContent = text;
      n.style.cssText = css;
      parent.append(n);
      return n;
    };
    const head = el('div','','display:flex;align-items:center;justify-content:space-between;gap:6px');
    el('strong',title,'font-size:19px',head);
    const button = (text,fn,parent,primary=false) => {
      const b = el('button',text,'display:block;box-sizing:border-box;min-height:44px;padding:10px 13px;border:0;border-radius:10px;text-align:left;white-space:normal;cursor:pointer;font:inherit;'+
        (primary?'background:#a2edc8;color:#102d32;':'background:#21464b;color:#fff;')+
        (parent===head?'':'margin:7px 0;width:100%'),parent);
      b.onclick = fn;
      return b;
    };
    button(t('닫기','Close'),()=>d.close(),head);
    const body = el('div','','margin-top:12px');
    const note = text => el('p',text,'color:#b8d8d5;margin:10px 0;word-break:keep-all;overflow-wrap:anywhere',body);
    const action = (text,fn,primary) => button(text,fn,body,primary);
    let revision = 0;
    function reset() {
      body.replaceChildren();
      d.scrollTop = 0;
      return ++revision;
    }
    function home() {
      reset();
      const a = pass.active;
      if (a) {
        note((en?a.route.en:a.route.name)+'  '+a.index+'/'+a.route.stops.length);
        action(t('다음 목적지 표시','Show next stop')+'  '+a.stop[en?1:0],()=>{pass.point(true); d.close();},true);
        action(t('여행 그만두기','End journey'),()=>{pass.stop();home();});
      }
      note(t('완주 도장','Completed')+'  '+pass.done.size);
      for (const [key,row] of sections) action(row[en?1:0]+'  ›',()=>list(key));
    }
    async function list(key) {
      const token = reset();
      action(t('‹ 여행 목록','‹ Journeys'),home);
      const loading = note(t('불러오는 중','Loading'));
      try {
        const data = await sections.get(key)[2]();
        if (token !== revision || !d.open) return;
        loading.remove();
        note(t('순서대로 각 지점에서 '+reach+'m 안에 들어오세요. 이동 수단은 자유입니다.',
          'Visit each point in order within '+reach+' m by any means.'));
        if (key==='bus'||key==='ferry') note(t('일부 정류장이나 기항지만 이어요. 실시간 운행 정보는 제공하지 않아요.',
          'Selected stops only. No live service information.'));
        if (key==='trails') note(t('게임에서 경관을 잇는 코스입니다. 공식 탐방로와 다를 수 있어요.',
          'Scenic game checkpoints. Actual trails may differ.'));
        for (const r of data.routes) {
          action((pass.done.has(r.id)?'✓  ':'')+(en?r.en:r.name),()=>detail(key,r,data));
        }
      } catch {
        loading.textContent = t('여행을 불러오지 못했어요','Could not load journeys');
      }
    }
    function detail(key,r,data) {
      reset();
      action('‹ '+sections.get(key)[en?1:0],()=>list(key));
      el('strong',en?r.en:r.name,'font-size:17px',body);
      const cargo = key==='delivery';
      if (cargo) note(t('게임 배송은 장날과 관계없이 가능해요. 표시된 장날은 한국 시간 기준입니다.',
        'Game deliveries run every day. Market dates use Korean time.'));
      let km = 0;
      r.stops.forEach((s,i)=>{
        const p = r.stops[i-1];
        if (p) km += Math.hypot(111*(p[2]-s[2]),111*Math.cos(s[2]*Math.PI/180)*(p[3]-s[3]));
        const prefix = cargo ? (i?t('배송','Deliver'):t('수령','Collect')) : (i+1)+'.';
        const row = note(prefix+'  '+s[en?1:0]);
        if (cargo) {
          const date = data.marketDate(s[4]);
          const time = el('time',date,'display:block;font-variant-numeric:tabular-nums;color:#a2edc8',row);
          time.dateTime = date;
        }
      });
      note(t('구간 직선거리 합계','Straight-line total')+'  '+km.toFixed(1)+' km');
      note(en?r.source.split(' / ').at(-1):r.source);
      const same = pass.active?.route.id===r.id;
      const start = same?t('이어가기','Resume'):pass.active?t('진행 중인 여행을 바꾸고 출발','Replace current journey'):t('지도에 표시하고 출발','Start on map');
      action(start,()=>{
        if (pass.active?.route.id===r.id) pass.point(true);
        else pass.start(key,r);
        d.close();
        ctx.toast?.('→ '+pass.active.stop[en?1:0]);
      },true);
    }
    for (const event of ['keydown','keyup','pointerdown','pointerup','touchstart','wheel','click'])
      d.addEventListener(event,e=>e.stopPropagation());
    d.addEventListener('close',()=>{
      revision++;
      d.remove();
      // A close event can arrive after open() has installed a new dialog.
      if (dialog === d) dialog = null;
      window.__i18n?.releaseDetached?.();
    },{once:true});
    document.body.append(d);
    home();
    d.showModal();
  }
  return {open,step:pass.step,stop:pass.stop,get active(){return pass.active;}};
}
