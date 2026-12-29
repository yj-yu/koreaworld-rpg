import { restore,requests,extend } from './catalog.js';
import { bookmarks,legs } from './planner.js';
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
  const book = bookmarks(ctx);
  let disposed = false, dialog, pending;
  function dispose() {
    if (disposed) return;
    disposed = true;
    ctx.signal?.removeEventListener('abort',dispose);
    pending?.cancel();
    if (dialog?.open) dialog.close();
    pass.stop({dispose:true});
  }
  if (ctx.signal?.aborted) dispose();
  else ctx.signal?.addEventListener('abort',dispose,{once:true});

  // Import may reuse the checkpoint object. Capture its values before any await.
  const trip = ctx.saved.passTrip;
  const {category,id,index} = trip ?? {};
  const current = () => !disposed && ctx.saved.passTrip===trip &&
    trip?.category===category && trip?.id===id && trip?.index===index;
  let store;
  if (!disposed && ctx.saved.passPlan) {
    const {planStore} = await import('./circuit.js');
    store = planStore(ctx);
  }
  let ready = true;
  if (current()) {
    if (category==='outings') await restoreOuting(trip,current);
    else ready = await restore(pass,trip,sections,extend,{signal:ctx.signal,valid:current});
  }

  async function restoreOuting(trip,valid,signal=ctx.signal) {
    const {category,id,index} = trip;
    const unchanged = () => valid() && !signal?.aborted && ctx.saved.passTrip===trip &&
      trip.category===category && trip.id===id && trip.index===index;
    try {
      const {provinceFor,loadProvince} = await import('./outings-data.js');
      if (!unchanged()) return;
      const region = provinceFor(id);
      const data = region && await loadProvince(region,signal,id);
      if (!unchanged()) return;
      const route = data?.routes[0];
      if (!route || !pass.start('outings',route,index,true)) pass.stop();
    } catch {
      // A network failure must leave this save recoverable.
    }
  }
  function open() {
    if (disposed || dialog?.open) return;
    const en = ctx.english(), t = (ko,english) => en ? english : ko;
    const title = t('지방 여행 수첩','Regional journeys');
    const d = dialog = document.createElement('dialog');
    d.setAttribute('aria-label',title);
    d.style.cssText = 'box-sizing:border-box;width:min(92vw,420px);max-height:82dvh;margin:auto;overflow:auto;overscroll-behavior:contain;background:#102d32;color:#f2fcfa;border:1px solid #44716f;border-radius:18px;padding:18px;font:15px/1.5 system-ui;pointer-events:auto';
    const el = (tag,text,css,parent = d) => {
      const n = document.createElement(tag);
      n.textContent = text;
      n.setAttribute('style',css);
      parent.append(n);
      return n;
    };
    const head = el('div','','display:flex;align-items:center;justify-content:space-between;gap:6px');
    el('strong',title,'font-size:19px',head);
    const templates = [];
    const button = (text,fn,parent,primary=false) => {
      const kind = parent===head ? 0 : primary ? 1 : 2;
      let b = templates[kind];
      if (b) {
        b = b.cloneNode(false);
        b.textContent = text;
        parent.append(b);
      } else {
        b = el('button',text,'display:block;box-sizing:border-box;min-height:44px;padding:10px 13px;border:0;border-radius:10px;text-align:left;white-space:normal;cursor:pointer;font:inherit;'+
          (primary?'background:#a2edc8;color:#102d32;':'background:#21464b;color:#fff;')+
          (parent===head?'':'margin:7px 0;width:100%'),parent);
        if (kind) templates[kind] = b.cloneNode(false);
      }
      b.onclick = e => { if (!disposed && d.open) return fn(e); };
      return b;
    };
    button(t('닫기','Close'),()=>d.close(),head);
    const body = el('div','','margin-top:12px');
    const note = text => el('p',text,'color:#b8d8d5;margin:10px 0;word-break:keep-all;overflow-wrap:anywhere',body);
    const action = (text,fn,primary) => button(text,fn,body,primary);
    const loads = pending = requests();
    let revision = 0;
    function reset() {
      if (d.open) d.scrollTop = 0;
      body.replaceChildren();
      return ++revision;
    }
    const outingsTitle = t('시군별 나들이','District outings');
    async function outings() {
      loads.cancel();
      const token = reset();
      action(t('‹ 여행 목록','‹ Journeys'),home);
      const loading = note(t('불러오는 중','Loading'));
      const valid = id => id===revision && d.open;
      try {
        const {showOutings} = await import('./outings-ui.js');
        if (valid(token)) showOutings({en,body,el,action,note,reset,home,pass,detail,valid,loads,scrollTop:()=>{d.scrollTop=0;}});
      } catch {
        if (!valid(token)) return;
        loading.textContent = t('여행을 불러오지 못했어요','Could not load journeys');
        action(t('다시 시도','Retry'),outings);
      }
    }
    function home() {
      loads.cancel();
      reset();
      if (!ready && current()) {
        note(t('저장한 여행을 불러오지 못했어요','Could not load saved journey'));
        const retry = action(t('다시 시도','Retry'),async()=>{
          retry.disabled = end.disabled = true;
          const signal = loads.begin();
          const valid = () => current() && d.open;
          const resumed = await restore(pass,trip,sections,extend,{signal,valid});
          if (!signal.aborted && d.open) {
            ready = resumed;
            home();
          }
        });
        const end = action(t('여행 그만두기','End journey'),()=>{
          ready = true;
            if (current()) pass.stop();
          home();
        });
        return;
      }
      const a = pass.active;
      if (a) {
        note((en?a.route.en:a.route.name)+'  '+a.index+'/'+a.route.stops.length);
        action(t('다음 목적지 표시','Show next stop')+'  '+a.stop[en?1:0],()=>{pass.point(true); d.close();},true);
        action(t('남은 여정 보기','Remaining journey'),async()=>{
          const signal = loads.begin();
          try {
            const {directionsSheet} = await import('./directions-sheet.js');
            if (signal.aborted || !d.open) return;
            directionsSheet({t,en,action,body,note,el,d},ctx,pass,home,reset);
          } catch {
            if (!signal.aborted && d.open) note(t('여행을 불러오지 못했어요','Could not load journeys'));
          }
        });
        action(t('코스 주변 시설','Facilities along route'),
          ()=>facilities(a.route,a.index,home));
        action(t('여행 그만두기','End journey'),()=>{pass.stop();home();});
      }
      if (!a && ctx.saved.passTrip?.category==='outings') {
        note(t('저장된 나들이를 불러오지 못했어요.','Could not load your saved outing.'));
        action(t('다시 불러오기','Reload saved outing'),async()=>{
          const token = reset();
          action(t('‹ 여행 목록','‹ Journeys'),home);
          note(t('불러오는 중','Loading'));
          await restoreOuting(ctx.saved.passTrip,()=>token===revision && d.open,loads.begin());
          if (token===revision && d.open) home();
        });
      }
      note(t('완주 도장','Completed')+'  '+pass.done.size);
      if (store?.ids.length && sections.has(store.category)) {
        action(t('저장한 일정','Saved plan')+'  '+store.ids.length,()=>plan(store.category));
      }
      for (const [key,row] of sections) action(row[en?1:0]+'  ›',()=>list(key));
      action(outingsTitle+'  ›',outings);
      action(t('지역별 도장','Regional stamps'),openAtlas);
      action(t('마을 우편 배달','Village mail'),openMail);
    }
    async function facilities(route,index,back) {
      reset();
      const signal = loads.begin();
      const leave = ()=>{ loads.cancel(); back(); };
      action(t('‹ 돌아가기','‹ Back'),leave);
      const line = note(t('불러오는 중','Loading'));
      try {
        // Only on tap, overlap the district request with loading the sheet
        // and its distance helpers. Both belong to this cancellable visit.
        const [mod,rows] = await Promise.all([
          import('./access/sheet.js'),
          import('./access/packs.js').then(m=>m.journeyRows(route,signal)),
            import('./access/ranking.js')
        ]);
        if (signal.aborted || !d.open) return;
        const ui = {t,en,button,body,action,el,d,note};
        mod.showAccess({ui,route,index,pass,ctx,reset,signal,leave,byStop:rows});
      } catch {
        if (signal.aborted || !d.open) return;
        loads.cancel(); // A failed sheet import can leave the pack request in flight.
        line.textContent = t('시설 정보를 불러오지 못했어요','Could not load local facilities');
        action(t('다시 시도','Retry'),()=>facilities(route,index,back));
      }
    }
    async function openMail() {
      reset();
      const signal = loads.begin();
      action(t('‹ 여행 목록','‹ Journeys'),home);
      const message = note(t('불러오는 중','Loading'));
      try {
        const {openDesk} = await import('./relay/sheet.js');
        if (signal.aborted || !d.open) return;
        openDesk({facilities,ui:{t,en,button,body,action,el,d,note},ctx,pass,reset,home,loads});
      } catch {
        if (signal.aborted || !d.open) return;
        message.textContent = t('여행을 불러오지 못했어요','Could not load journeys');
        action(t('다시 시도','Retry'),openMail);
      }
    }
    async function openAtlas() {
      reset();
      const signal = loads.begin();
      action(t('‹ 여행 목록','‹ Journeys'),home);
      const message = note(t('불러오는 중','Loading'));
      try {
        const {atlas} = await import('./atlas-sheet.js');
        if (signal.aborted || !d.open) return;
        const ui = {t,en,button,body,action,el,d,note};
        await atlas({ui,ctx,pass,book,sections,detail,reset,home,signal});
      } catch {
        if (signal.aborted || !d.open) return;
        message.textContent = t('여행을 불러오지 못했어요','Could not load journeys');
        action(t('다시 시도','Retry'),openAtlas);
      }
    }
    async function plan(key,starting,routes) {
      reset();
      const signal = loads.begin();
      action(t('‹ 여행 목록','‹ Journeys'),home);
      const message = note(t('불러오는 중','Loading'));
      try {
        const {showPlan,planStore} = await import('./plan-sheet.js');
        if (signal.aborted || !d.open) return;
        store ??= planStore(ctx);
        const ui = {t,en,button,body,action,el,d,note};
        await showPlan({ui,pass,book,store,sections,home,detail,extend,reset,routes},key,starting,signal);
      } catch {
        if (signal.aborted || !d.open) return;
        message.textContent = t('여행을 불러오지 못했어요','Could not load journeys');
        action(t('다시 시도','Retry'),()=>plan(key,starting,routes));
      }
    }
    async function list(key,more=false) {
      reset();
      const signal = loads.begin();
      action(t('‹ 여행 목록','‹ Journeys'),home);
      // Retain only an imported base module, never a promise, dialog or
      // expanded pack. Reopening it skips the transient loading row.
      const section = sections.get(key);
      const loading = (!section[3] || more) && note(t('불러오는 중','Loading'));
      try {
        const data = section[3] ??= await section[2]();
        if (signal.aborted || !d.open) return;
        function hints() {
          note(t('순서대로 각 지점에서 '+reach+'m 안에 들어오세요. 이동 수단은 자유입니다.',
            'Visit each point in order within '+reach+' m by any means.'));
          if (key==='bus'||key==='ferry') note(t('일부 정류장이나 기항지만 이어요. 실시간 운행 정보는 제공하지 않아요.',
            'Selected stops only. No live service information.'));
          if (key==='trails') note(t('게임에서 경관을 잇는 코스입니다. 공식 탐방로와 다를 수 있어요.',
            'Scenic game checkpoints. Actual trails may differ.'));
        }
        if (!more) {
          if (loading) loading.remove();
          hints();
          action(t('더 많은 지역 보기','Load more areas'),()=>list(key,true),true);
          for (const r of data.routes) {
            const name = (pass.done.has(r.id)?'✓  ':'')+(book.favorites.has(r.id)?'★  ':'')+(en?r.en:r.name);
            const b = action(name,()=>detail(key,r,data,()=>list(key)));
            b.setAttribute('data-route',r.id);
          }
          return;
        }
        function showHeader() {
          body.replaceChildren();
          action('‹ '+sections.get(key)[en?1:0],()=>list(key));
          hints();
        }
        const {browse} = await import('./browse.js');
        if (signal.aborted || !d.open) return;
        browse({ui:{t,en,body,el,button,d},key,data,pass,book,ctx,detail,showHeader,signal});
      } catch {
        if (signal.aborted || !d.open) return;
        (loading || note('')).textContent = t('여행을 불러오지 못했어요','Could not load journeys');
      }
    }
    function detail(key,r,data,back,routes) {
      reset();
      action('‹ '+(key==='outings' ? outingsTitle : sections.get(key)[en?1:0]),back);
      el('strong',en?r.en:r.name,'font-size:17px',body);
      if (key==='outings') note(t('순서대로 각 지점에서 '+reach+'m 안에 들어오세요. 실제 통행 경로와 다를 수 있어요.',
        'Reach each stop in order within '+reach+' m. Game checkpoints may differ from real routes.'));
      const cargo = key==='delivery';
      if (cargo) note(t('게임 배송은 장날과 관계없이 가능해요. 표시된 장날은 한국 시간 기준입니다.',
        'Game deliveries run every day. Market dates use Korean time.'));
      const lengths = legs(r);
      const area = en?r.areaEn:r.area;
      const theme = key==='outings' ? null : en?r.themeEn:r.theme;
      if (area || theme) note([area,theme].filter(Boolean).join(' / '));
      if (key!=='outings') {
        const favorite = action('',()=>{
          if (!book.toggle(r.id)) {
            note(t('즐겨찾기는 100개까지 저장할 수 있어요','Save up to 100 favorites'));
            favorite.disabled = true;
            return;
          }
          paint();
        });
        function paint() {
          const saved = book.favorites.has(r.id);
          favorite.textContent = saved?t('★ 즐겨찾기 해제','★ Remove favorite'):t('☆ 즐겨찾기 추가','☆ Add favorite');
          favorite.setAttribute('aria-pressed',String(saved));
        }
        paint();
        action(t('연결 코스 추천','Plan onward'),()=>plan(key,r,routes));
      }
      r.stops.forEach((s,i)=>{
        const prefix = cargo ? (i?t('배송','Deliver'):t('수령','Collect')) : (i+1)+'.';
        const row = note(prefix+'  '+s[en?1:0]+(i?'  +'+lengths[i].toFixed(1)+' km':''));
        if (pass.active?.route.id===r.id && i<pass.active.index) row.prepend('✓ ');
        if (cargo) {
          const date = data.marketDate(s[4]);
          const time = el('time',date,'display:block;font-variant-numeric:tabular-nums;color:#a2edc8',row);
          time.dateTime = date;
        }
      });
      note(t('구간 직선거리 합계','Straight-line total')+'  '+lengths.reduce((a,b)=>a+b,0).toFixed(1)+' km');
      note(en?r.source.split(' / ').at(-1):r.source);
      const same = pass.active?.route.id===r.id;
      action(t('코스 주변 시설','Facilities along route'),
        // Reopen with the exact directory context, including optional route keys.
        ()=>facilities(r,pass.active?.route.id===r.id?pass.active.index:0,()=>detail(...arguments)));
      const start = same?t('이어가기','Resume'):ctx.saved.passTrip?t('진행 중인 여행을 바꾸고 출발','Replace current journey'):t('지도에 표시하고 출발','Start on map');
      action(start,()=>{
        if (pass.active?.route.id===r.id) pass.point(true);
        else pass.start(key,r);
        d.close();
        ctx.toast?.('→ '+pass.active.stop[en?1:0]);
      },true);
    }
    const stop = e=>e.stopPropagation();
    for (const event of ['keydown','keyup','pointerdown','pointerup','touchstart','wheel','click'])
      d.addEventListener(event,stop);
    d.addEventListener('close',()=>{
      loads.cancel();
      d.remove();
      // A close event can arrive after open() has installed a new dialog.
      if (dialog === d) dialog = pending = null;
      window.__i18n?.releaseDetached?.();
    },{once:true});
    document.body.append(d);
    home();
    d.showModal();
  }
  function step(x,z) {
    const current = pass.active;
    if (!current || !pass.step(x,z)) return false;
    if (!pass.active) store?.finish(current.category,current.route.id);
    return true;
  }
  return {open,step,dispose,stop:()=>pass.stop(),get active(){return pass.active;}};
}
