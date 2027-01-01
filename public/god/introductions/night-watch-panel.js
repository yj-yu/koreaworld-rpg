import { delayedBoard,disruptions,watchPlanner } from './night-watch.js';
import { resumeWatch,watchBook,watchCode,reviewWatch } from './night-watch-book.js';
import { editRoster } from './night-desk.js';
import { roster,nightDispatch } from './night-plan.js';
import { nightChart } from './night-chart.js';
import { platformClock } from './platform-log.js';

const queue = a => a.map(id => '#'+id).join(' → ') || '-';

export async function watchPanel(env,file,title,label) {
  const { ui,root,live,seconds,station,person,line,guideName } = env;
  const { add,tr } = ui;
  const { trip } = file;
  if (!file.watch) {
    const planner = watchPlanner(trip);
    if (!await planner.prepare(live) || !live()) return;
    const book = file.pendingDuel ? resumeWatch(planner,file.pendingDuel) : null;
    if (file.pendingDuel && !book) env.journal.rejectDuel();
    file.watch = { planner,book };
    file.pendingDuel = null;
  }
  const desk = file.watch;
  desk.book?.cover();
  let preview,invalid = false,selected = null,quitting = false;
  function button(parent,id,text,run,disabled = false) {
    const node = add(parent,'button',text);
    node.dataset.key = id;
    node.type = 'button';
    node.disabled = disabled;
    node.onclick = () => {
      if (!live() || !root.contains(node) || node.disabled) return;
      run();
      paint(id);
    };
    return node;
  }
  function field(parent,id,text,value) {
    const node = add(parent,'input');
    node.setAttribute('aria-label',text);
    node.style.cssText = 'box-sizing:border-box;width:100%;font-size:16px';
    node.dataset.key = id;
    if (value) {
      node.value = value;
      node.readOnly = true;
      node.onclick = () => node.select();
    } else {
      node.maxLength = 97;
      node.placeholder = 'WATCH1/…';
    }
    return node;
  }
  const incident = (board,i) => {
    const { rider,ticks } = disruptions(board)[i];
    return '#'+rider+' +'+seconds(ticks);
  };
  function assignments(parent,text) {
    const { groups,help } = roster(text);
    for (const [g,q] of groups.entries()) add(parent,'div',guideName(g)+' / '+queue(q));
    if (help) add(parent,'div',tr('지인 동행 #1','Contact escorts #1'));
  }
  function start(paired) {
    desk.book = watchBook(desk.planner,paired);
    preview = null;
    invalid = quitting = false;
    selected = null;
  }
  function lobby() {
    const card = add(root,'article');
    add(card,'p',tr('매 역에서 먼저 안내 순서를 확정합니다. 그 뒤 세 승객 중 한 명이 늦습니다. #0의 열차가 기다린 시간은 다음 역의 도착 지연이 됩니다.',
      'Lock the guide queues before learning which one of three riders is late. Train holds for #0 become arrival delays at the next hub.'));
    add(card,'p',tr('운영자는 세 역의 총 대기 시간을 줄이고, 상대는 늘립니다. 운영자는 지인을 한 번만 부를 수 있습니다. 시간표와 상황은 가상입니다.',
      'Dispatch minimizes total holds over three hubs. The caller tries to increase them. Dispatch can call one contact per game. Times and incidents are fictional.'));
    add(card,'strong',tr('운영자 목표 / 총 대기 ','Dispatch target / total holds ')+seconds(desk.planner.optimum().cap)+tr(' 이하',' or less'));
    add(card,'small',tr('컴퓨터는 남은 역까지 계산해 가장 불리한 지연을 고릅니다. 두 사람은 한 기기를 번갈아 사용합니다.',
      'The computer picks a worst-case delay including later stops. Two players pass one device.'));
    const nav = add(card,'nav');
    button(nav,'watchSolo',tr('컴퓨터와 대결','Play computer'),() => start(false));
    button(nav,'watchPair',tr('두 사람 대결','Two players'),() => start(true));
    const box = add(root,'article');
    const input = field(box,'watchInput',tr('같은 노선과 조건의 대결 코드','Match code for this route and service'));
    button(box,'watchLoad',tr('같은 노선과 조건으로 복기','Review same route and service'),() => {
      preview = reviewWatch(trip,desk.planner,input.value);
      invalid = !preview;
    });
    if (invalid) add(box,'p',tr('선택한 근무 조건으로 재현할 수 없습니다.',
      'This record does not match the selected service.')).dataset.key = 'watchInvalid';
    if (preview) {
      report(preview);
      button(root,'watchCloseReview',tr('복기 닫기','Close review'),() => { preview = null; });
    }
  }
  function planning(v,book,board,card) {
    const { revision,text } = v;
    const choices = disruptions(board);
    add(card,'strong',tr('배정 중 / 현재 대기 ','Planning / holds so far ')+seconds(v.hold))
      .dataset.key = 'watchPlanning';
    add(card,'small',tr('한 명만 늦습니다. 아래 배정안은 표시한 상황에서 이번 역 대기가 짧은 순서를 제안합니다.',
      'Only one rider will be late. Each proposal favors short local holds in the indicated cases.'));
    const nav = add(card,'nav');
    function choose(next) {
      if (book.select(revision,next)) selected = null;
    }
    for (const [i,offer] of v.offers.entries()) {
      button(nav,'watchOffer'+i,offer.incidents.map(j => incident(board,j)).join(' / ')+
        (offer.help ? tr(' / 지인',' / Contact') : ''),() => choose(offer.text))
        .setAttribute('aria-pressed',String(text === offer.text));
    }
    assignments(card,text);
    const riders = add(card,'nav');
    for (const [id,job] of board.jobs.entries()) {
      const title = '#'+id+' '+line(board.hub.platforms[job.from].line)+' → '+line(board.hub.platforms[job.to].line);
      button(riders,'watchRider'+id,title,() => { selected = selected === id ? null : id; })
        .setAttribute('aria-pressed',String(selected === id));
    }
    if (selected != null) {
      const job = board.jobs[selected];
      const clock = t => platformClock(board.offset+t);
      add(card,'p',person(job.rider)+' / '+clock(job.ready+(selected === 0 ? v.delay : 0))+' → '+clock(job.due)+
        (job.stepFree ? tr(' / 계단 없이',' / Step-free') : ''));
      const targets = add(card,'nav');
      function target(g,pos,label) {
        const next = editRoster(text,selected,g,pos,v.available);
        if (next) button(targets,'watchMove'+g+'_'+pos,label,() => choose(next));
      }
      for (const [g,q] of roster(text).groups.entries()) {
        const rest = q.filter(n => n !== selected);
        for (let i = 0; i <= rest.length; i++) target(g,i,guideName(g)+' / '+
          (i === rest.length ? tr('맨 뒤','Last') : tr('앞 #','Before #')+rest[i]));
      }
      target(2,0,tr('지인에게 부탁','Call contact'));
    }
    const forecast = add(card,'article');
    add(forecast,'strong',tr('상황별 예상 / 이번 역 대기 / #0 지연','Forecast / local hold / #0 delay'));
    for (const [i] of choices.entries()) {
      const f = v.forecast[i];
      add(forecast,'div',incident(board,i)+' / '+seconds(f.hold)+' / '+seconds(f.carry));
    }
    if (!v.paired) {
      if (v.hint) {
        button(card,'watchUse',tr('추천안 적용 / 남은 대기 상한 ','Use advice / remaining cap ')+
          seconds(v.hint.cap),() => choose(v.hint.text));
      } else button(card,'watchHint',tr('남은 역까지 계산','Plan through the last hub'),() => {
        book.advice(revision);
      });
    }
    button(card,'watchLock',tr('배정 확정','Lock queues'),() => {
      book.lock(revision);
      selected = null;
    });
  }
  function response(v,book,board,card) {
    add(card,'p',tr('상대가 확정한 순서입니다. 이번 역에서 늦을 승객을 고르세요.',
      'Dispatch has locked these queues. Choose the late arrival at this hub.'));
    assignments(card,v.text);
    for (const [i,job] of board.jobs.entries()) {
      const ready = job.ready+(i ? 0 : v.delay);
      add(card,'div','#'+i+' / '+platformClock(board.offset+ready)+' → '+platformClock(board.offset+job.due));
    }
    const nav = add(card,'nav');
    disruptions(board).forEach((_,i) => {
      button(nav,'watchDelay'+i,incident(board,i),() => book.respond(v.revision,i));
    });
    button(card,'watchCover',tr('다시 가리기','Cover again'),() => book.cover());
  }
  function receipt(v,book,board,card) {
    const actual = delayedBoard(board,v.incident);
    add(card,'strong',incident(board,v.incident)+tr(' / 이번 역 대기 ',' / Local hold ')+seconds(v.paid))
      .dataset.key = 'watchReceipt';
    add(card,'div',tr('누적 대기 ','Total holds ')+seconds(v.hold)+' / #0 +'+seconds(v.carry));
    const outcome = nightDispatch(actual,v.delay,v.text);
    nightChart(card,tr,actual,outcome);
    add(card,'small',tr('○ 도착 / 초록은 동행 / 금색은 마감 / 빨강은 대기','○ arrival / green escort / gold deadline / red hold'));
    for (const leg of outcome.legs) add(card,'div','#'+leg.id+' / '+
      platformClock(board.offset+leg.time)+' / '+seconds(leg.hold));
    button(card,'watchNext',v.done ? tr('결과 보기','Results') : tr('다음 역으로','Next hub'),() => book.next(v.revision));
  }
  function report(v) {
    const { record,target } = v;
    const box = add(root,'article');
    add(box,'strong',record.hold <= target ? tr('운영자 승리','Dispatch wins') :
      tr('지연 선택자 승리','Caller wins')).dataset.key = 'watchWinner';
    add(box,'p',tr('누적 대기 ','Total holds ')+seconds(record.hold)+tr(' / 목표 ',' / Target ')+seconds(target));
    add(box,'small',tr('운영자가 최선의 배정을 놓치면 대기 상한이 올라가고, 상대가 가장 불리한 지연을 놓치면 내려갑니다.',
      'The guaranteed cap rises when dispatch misses a better plan. It falls when the caller misses a worse delay.'));
    add(box,'div',seconds(target)+' + '+seconds(record.missed)+' − '+seconds(record.spared)+' = '+seconds(record.hold));
    if (v.hints != null && !v.paired) add(box,'small',tr('도움 ','Hints ')+v.hints);
    for (const h of record.history) {
      const board = trip.boards[h.stage];
      const part = add(box,'details');
      add(part,'summary',station(board.hub.station)+' / +'+seconds(h.loss)+' / −'+seconds(h.mercy));
      add(part,'strong',tr('확정한 배정','Played queues'));
      assignments(part,h.card.text);
      if (h.card.text !== h.best.text) {
        add(part,'strong',tr('상한을 최소화한 배정','Minimum-cap queues'));
        assignments(part,h.best.text);
      }
      add(part,'small',tr('상황 / 이번 역 대기 / 남은 역 포함 상한','Incident / local hold / cap including later hubs'));
      for (const [i,outcome] of h.card.outcomes.entries()) {
        add(part,'div',(h.incident === i ? '✓ ' : '')+incident(board,i)+' / '+seconds(outcome.hold)+' / '+seconds(outcome.cost));
      }
    }
  }
  function paint(focus) {
    if (!live()) return;
    env.capture();
    root.replaceChildren();
    const heading = add(root,'h3',tr('돌발 지연 대결','Delay showdown'));
    heading.tabIndex = -1;
    add(root,'small',title+' / '+label);
    const book = desk.book;
    if (!book) lobby();
    else {
      const v = book.view();
      if (v.phase === 'end') {
        report(v);
        field(root,'watchCode',tr('대결 복기 코드','Match code'),watchCode(trip,v));
        button(root,'watchLobby',tr('대결 목록','Showdown lobby'),() => { desk.book = null; });
      } else if (quitting) {
        button(root,'watchQuit',tr('대결 포기 확정','Confirm forfeit'),() => { desk.book = null; quitting = false; });
        button(root,'watchStay',tr('계속하기','Continue'),() => { quitting = false; });
      } else {
        const board = trip.boards[v.phase === 'receipt' ? v.stage-1 : v.stage];
        const card = add(root,'article');
        add(card,'strong',station(board.hub.station));
        if (v.phase === 'plan') planning(v,book,board,card);
        if (v.phase === 'pass') button(card,'watchReveal',tr('상대에게 기기를 건네고 열기','Pass device to caller and open'),
          () => book.reveal(v.revision));
        if (v.phase === 'call') response(v,book,board,card);
        if (v.phase === 'receipt') receipt(v,book,board,card);
        button(root,'watchStop',tr('대결 포기','Forfeit'),() => { book.cover(); quitting = true; });
      }
    }
    if (focus) {
      const next = root.querySelector('[data-key="'+focus+'"]') ?? heading;
      next.focus({preventScroll:true});
      if (next === heading) heading.scrollIntoView({block:'nearest'});
    }
  }
  paint();
}
