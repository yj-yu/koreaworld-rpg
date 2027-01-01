import { nightJournal,nightKey as key } from './night-journal.js';
import { journalPanel } from './night-journal-panel.js';
import { nightRoutes,nightTrip } from './night-network.js';
import { nightDesk,nightCode,readNight,editRoster } from './night-desk.js';
import { roster,rankNight,nightDispatch } from './night-plan.js';
import { platformClock } from './platform-log.js';
import { nightChart } from './night-chart.js';

let routes, origin, selected, variant = 0, preview, invalid = false;
const journal = nightJournal();
const files = new Map();
const bests = new Map();
const arrow = ' → ';
const stops = r => r.stations.map(h => h.station);
const queue = values => values.map(n => '#'+n).join(arrow) || '-';

export function nightPanel(env) {
  const { ui,root,index,hubs,graph,area,station,line,guideName,person,seconds,action,pick,leave } = env;
  const { add,tr } = ui;
  routes ??= nightRoutes(index,hubs);
  const restored = journal.open(graph,routes);
  if (restored) {
    for (const [id,b] of restored.bests) bests.set(id,b);
    const saved = journal.get(restored.current);
    selected = routes.find(r => r.stamp === saved.route);
    variant = saved.variant;
    origin = selected.stations[0];
  }
  const title = route => stops(route).map(station).join(arrow);
  const hubName = h => station(h.station);
  const origins = hubs.filter(h => routes.some(r => r.stations[0] === h));
  if (!origins.length) return action(root,'nightExit',tr('근무표로','Back to roster'),leave);
  origin ??= origins.includes(hubs[area]) ? hubs[area] : origins[0];
  const choices = routes.filter(r => r.stations[0] === origin);
  selected ??= choices[0];
  const labels = [tr('평일 밤','Weeknight'),tr('늦은 출발','Late start'),tr('계단 없이','Step-free')];
  const id = key(selected,variant);
  const personal = bests.get(id);
  const heading = add(root,'h2',tr('세 역 야간 근무','Three-hub night shift'));
  heading.tabIndex = -1;
  const nav = add(root,'nav');
  action(nav,'nightExit',tr('근무표로','Back to roster'),leave);
  function chooseRoute(r,n) {
    selected = r;
    variant = n;
    preview = null;
    invalid = false;
  }
  pick(nav,'nightOrigin',tr('출발역','Origin'),origins.map(hubName),origins.indexOf(origin),i => {
    origin = origins[i];
    chooseRoute(routes.find(r => r.stations[0] === origin),variant);
  });
  pick(nav,'nightLine',tr('경유와 도착','Via and destination'),choices.map(r =>
    (bests.has(key(r,variant)) ? '✓ ' : '')+stops(r).slice(1).map(station).join(arrow)+
    ' / '+r.legs.map(l => line(l.line)).join(arrow)),choices.indexOf(selected),i => chooseRoute(choices[i],variant));
  pick(nav,'nightKind',tr('운행 조건','Service'),labels,variant,i => chooseRoute(selected,i));
  const remember = (trip,saved = null) => {
    const book = saved ? nightDesk(trip,saved.draft.orders,saved.draft) : nightDesk(trip);
    files.set(id,{ trip,book,rider:null,watch:files.get(id)?.watch,
      pendingDuel:saved?.duel ?? files.get(id)?.pendingDuel,watching:!!saved?.watching });
    return files.get(id);
  };
  if (!files.has(id)) {
    const trip = nightTrip(graph,selected,variant);
    if (!trip) return add(root,'p',tr('이 구간의 안내원을 찾지 못했습니다.','Guides unavailable for this service.'));
    remember(trip,journal.get(id));
  }
  const file = files.get(id);
  const { trip,book } = file;
  action(nav,'nightWatch',file.watching ? tr('기본 근무','Standard shift') : tr('돌발 지연 대결','Delay showdown'),() => {
    file.watching = !file.watching;
  });
  const shelf = add(root,'section');
  const capture = () => {
    journal.capture(file,bests.get(id));
    journalPanel(env,shelf,journal,routes,id,title,labels,(route,v) => {
      origin = route.stations[0];
      chooseRoute(route,v);
    });
  };
  capture();
  if (file.watching) {
    const target = add(root,'div',tr('지연 대응 계산 중','Planning delay responses'));
    target.setAttribute('role','region');
    target.setAttribute('aria-label',tr('돌발 지연 대결','Delay showdown'));
    const live = () => target.isConnected && !ui.signal.aborted;
    import('./night-watch-panel.js').then(({ watchPanel }) => {
      if (live()) return watchPanel({ ...env,root:target,live,capture,journal },file,title(selected),labels[variant]);
    }).catch(() => {
      if (live()) target.textContent = tr('다시 열어 주세요.','Please reopen this tab.');
    });
    return;
  }
  const view = book.view();
  const { state,path,cursor,revision } = view;
  const through = trip.boards[0].jobs[0].rider;
  const top = add(root,'article');
  add(top,'strong',title(selected));
  add(top,'small',tr('완주 ','Completed ')+bests.size+' / '+routes.length*3+
    tr(' / 총 대기 ',' / Total holds ')+seconds(state.hold)+tr(' / 도움 요청 ',' / Relief ')+
    (state.available ? tr('가능','available') : tr('사용함','used'))).dataset.key = 'nightProgress';
  add(top,'p','#0 '+person(through)+tr('의 열차가 늦어지면 다음 역 도착도 늦어집니다. 세 역에서 열차를 기다리게 한 시간의 합을 줄이세요.',
    ' carries each train delay to the next interchange. Minimize total time trains are held across all three stops.'));
  add(top,'small',tr('각 역에 안내원이 두 명씩 있습니다. 세 역 중 한 곳에서만 지인이 #1을 맡을 수 있습니다. 시간과 통로는 게임용입니다.',
    'Each hub has two guides. A contact can take #1 at only one hub. Timings and corridors are fictional.'));
  const routeMap = add(top,'details');
  add(routeMap,'summary',tr('경유 노선과 모든 역 보기','Show lines and every stop'));
  for (const leg of selected.legs) {
    add(routeMap,'strong',line(leg.line)+' / '+seconds((leg.stops.length-1)*3));
    add(routeMap,'div',leg.stops.map(k => station(index.stations.get(k))).join(arrow));
  }
  if (personal) add(top,'small',tr('내 최소 대기 ','Personal best ')+seconds(personal.hold));
  const history = add(top,'nav');
  function seek(i) {
    if (book.seek(revision,i)) file.rider = null;
  }
  for (let i = 0; i < cursor; i++) {
    action(history,'nightRewind'+i,hubName(selected.stations[i])+' / '+seconds(state.legs[i].hold),() => seek(i));
  }
  if (view.redo) action(history,'nightRedo',tr('다시 실행','Redo'),() => seek(cursor+1));
  function describe(el,row) {
    const { groups } = roster(row.text);
    add(el,'div',guideName(0)+' '+queue(groups[0])+' / '+guideName(1)+' '+queue(groups[1]));
    if (row.help) add(el,'div',tr('지인 동행 #1','Contact escorts #1'));
  }
  function summary(row) {
    return tr('대기 ','Hold ')+seconds(row.hold)+' / #0 '+seconds(row.carry)+(row.help ? ' / +' : '');
  }
  function chart(el,board,row) {
    nightChart(el,tr,board,row);
    add(el,'small',tr('○ 승객 도착 / 초록은 동행 / 금색 선은 출발 마감 / 붉은색은 열차 대기 / 오른쪽은 담당자',
      '○ arrival / green escort / gold departure deadline / red hold / guide on right'));
    const clock = t => platformClock(board.offset+t);
    for (const [i,job] of board.jobs.entries()) {
      const leg = row.legs[i];
      const ready = job.ready+(i ? 0 : row.delay);
      const services = [job.from,job.to].map(n => line(board.hub.platforms[n].line)).join(arrow);
      const d = add(el,'details');
      add(d,'summary','#'+i+' '+services+' / '+clock(ready)+arrow+clock(leg.time)+' / '+seconds(leg.hold));
      add(d,'div',person(job.rider)+(job.stepFree ? tr(' / 계단 없이',' / Step-free') : ''));
      add(d,'div',station(index.stations.get(job.origin))+arrow+hubName(board.hub)+arrow+station(index.stations.get(job.dest)));
      const escort = leg.guide === 2 ? board.helper : board.volunteers[leg.guide];
      add(d,'div',tr('담당 ','Guide ')+person(escort)+tr(' / 만남 ',' / Meet ')+clock(leg.meet)+
        tr(' / 마감 ',' / Due ')+clock(job.due));
    }
  }
  if (!state.done) {
    const board = trip.boards[cursor];
    const row = view.candidate;
    const card = add(root,'article');
    add(card,'strong',(cursor+1)+' / '+hubName(board.hub)+tr(' / 진입 지연 ',' / Incoming delay ')+seconds(state.delay))
      .dataset.key = 'nightStage';
    add(card,'small',tr('배정안을 고르거나 직접 순서를 바꾸세요. + 표시는 지인 동행입니다.',
      'Select a proposal or edit queues below. + uses the contact.'));
    const options = add(card,'nav');
    function choose(text) {
      if (book.propose(revision,text)) file.rider = null;
    }
    for (const [i,option] of view.choices.entries()) {
      action(options,'nightChoice'+i,summary(option),() => choose(option.text))
        .setAttribute('aria-pressed',String(row.text === option.text));
    }
    add(card,'strong',summary(row)).dataset.key = 'nightPlan';
    describe(card,row);
    const edit = add(card,'nav');
    for (let i = 0; i < 4; i++) {
      action(edit,'nightRider'+i,tr('이동 #','Move #')+i,() => { file.rider = file.rider === i ? null : i; })
        .setAttribute('aria-pressed',String(file.rider === i));
    }
    if (file.rider != null) {
      const n = file.rider;
      const { groups } = roster(row.text);
      const offers = add(card,'nav');
      function insert(g,pos,label) {
        const next = editRoster(row.text,n,g,pos,state.available);
        if (!next) return;
        const forecast = nightDispatch(board,state.delay,next);
        action(offers,'nightMove'+g+'_'+pos,label+' / '+summary(forecast),() => choose(next));
      }
      for (const [g,list] of groups.entries()) {
        const rest = list.filter(i => i !== n);
        for (let i = 0; i <= rest.length; i++) {
          const where = i === rest.length ? tr('맨 뒤','Last') : tr('앞 #','Before #')+rest[i];
          insert(g,i,guideName(g)+' / '+where);
        }
      }
      if (n === 1) insert(2,0,tr('지인에게 부탁','Call contact'));
    }
    const controls = add(card,'nav');
    action(controls,'nightHelp',tr('남은 역까지 계산 ','Plan ahead ')+view.hints,() => book.hint(revision),!!view.advice);
    if (view.advice) {
      action(controls,'nightAdvice',tr('최적안 미리 보기 / 최종 대기 ','Preview best / final holds ')+
        seconds(view.advice.hold),() => choose(view.advice.text));
    }
    if (view.redo) add(card,'small',tr('확정하면 이후 역의 배정이 교체됩니다.',
      'Confirming replaces later assignments.'));
    action(controls,'nightDispatch',tr('이 역 확정','Dispatch here'),() => {
      if (!book.commit(revision)) return;
      file.rider = null;
      const next = book.view().state;
      if (next.done && (!personal || rankNight(next,personal) < 0)) {
        bests.set(id,{ hold:next.hold,late:next.late,carry:next.carry,help:next.help,orders:book.view().path });
      }
    });
    chart(card,board,row);
  } else {
    const report = add(root,'article');
    add(report,'strong',tr('야간 근무 완료','Night shift complete')).dataset.key = 'nightComplete';
    add(report,'p',tr('총 대기 ','Total holds ')+seconds(state.hold)+tr(' / 최소 ',' / Minimum ')+
      seconds(view.review[0].before.hold));
    add(report,'small',tr('동점이면 대기한 열차 수, 마지막 #0의 지연, 지인 호출 횟수가 적은 순입니다.',
      'Ties favor fewer held trains, less final delay for #0 and fewer calls for help.'));
    const code = add(report,'input');
    code.dataset.key = 'nightCode';
    code.style.cssText = 'width:100%;box-sizing:border-box;font-size:16px';
    code.setAttribute('aria-label',tr('야간 근무 코드','Night roster code'));
    code.value = nightCode(trip,path);
    code.readOnly = true;
    code.onclick = () => code.select();
    add(report,'p',tr('추가 대기는 이 역을 확정하기 전과 후의 최적 합계 차이입니다. 뒤의 역은 매번 다시 계산합니다.',
      'Extra hold compares the best totals before and after a decision. Later stops are optimized again.'));
    for (const [i,turn] of view.review.entries()) {
      const detail = add(report,'details');
      add(detail,'summary',hubName(selected.stations[i])+tr(' / 추가 대기 ',' / Extra hold ')+seconds(turn.excess));
      add(detail,'strong',tr('내 배정 ','Played ')+summary(turn.actual));
      describe(detail,turn.actual);
      add(detail,'strong',tr('당시 최적안 ','Best at this step ')+summary(turn.offer));
      describe(detail,turn.offer);
      chart(detail,trip.boards[i],turn.actual);
    }
    action(report,'nightRetry',tr('처음부터 다시','Retry'),() => remember(trip));
  }
  const box = add(root,'article');
  const input = add(box,'input');
  input.setAttribute('aria-label',tr('다른 근무표 붙여넣기','Paste another roster'));
  input.dataset.key = 'nightInput';
  input.style.cssText = 'width:100%;box-sizing:border-box;font-size:16px';
  input.placeholder = 'NIGHT1/…';
  input.maxLength = 121;
  action(box,'nightRead',tr('검증 후 비교','Verify and compare'),() => {
    preview = readNight(graph,routes,input.value);
    invalid = !preview;
  });
  if (invalid) add(box,'p',tr('재현할 수 없는 근무표입니다.','Invalid roster.')).dataset.key = 'nightInvalid';
  if (preview) {
    add(box,'strong',title(preview.trip.route)+' / '+labels[preview.trip.variant]+' / '+seconds(preview.state.hold))
      .dataset.key = 'nightGuest';
    for (const [i,row] of preview.state.legs.entries()) {
      add(box,'div',hubName(preview.trip.boards[i].hub)+' / '+summary(row));
      describe(box,row);
    }
    action(box,'nightVisit',tr('같은 근무 열기','Visit same shift'),() => {
      origin = preview.trip.route.stations[0];
      chooseRoute(preview.trip.route,preview.trip.variant);
    });
    action(box,'nightHide',tr('접기','Hide'),() => { preview = null; });
  }
}
