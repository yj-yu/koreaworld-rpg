import { element as el, select } from '../directory-controls.js';
import { packRun, planner, startRun, handoff, terminal } from './run.js';
import { nightDesk, nightLog } from './night.js';

function clock(minutes) {
  const m = minutes+18*60;
  return String(Math.floor(m/60)%24).padStart(2,'0') + ':' + String(m%60).padStart(2,'0') +
    (m>=1440 ? ' +1' : '');
}

export function nightBoard({route,start,letters,panel,en,label,page,action,leave,apply,metres}) {
  const desk = nightDesk(route,packRun(route,start));
  const lang = en ? 1 : 0;
  const branch = at => (at+1) + '. ' + label(route.stops[at]);
  const minute = n => n + (en ? ' min' : '분');
  const titles = mask=>letters.flatMap((book,i)=>mask & (1<<i) ? [book.title[lang]] : []).join(', ');
  const time = t=>clock(t) + ' (' + minute(t) + ')';
  const byDistance = planner(route);
  let fast = startRun();
  while (!terminal(route,fast)) {
    const {at,take} = byDistance(fast).move;
    fast = handoff(route,fast,route.stops[at],at,take);
  }
  const baseline = nightLog(route,packRun(route,fast),desk.table);
  function transfer(parent,stop) {
    const {at,ride,arrival,wait,handling,finish,take,arrivals} = stop;
    el('strong',parent,branch(at));
    el('div',parent,clock(arrival) + (en ? ' arrive / ' : ' 도착 / ') +
      clock(arrival+wait) + (en ? ' desk opens / ' : ' 접수 / ') +
      clock(finish) + (en ? ' leave' : ' 출발'));
    el('small',parent,(en ? 'Travel ' : '이동 ') + minute(ride) +
      (en ? ' / Wait ' : ' / 대기 ') + minute(wait) +
      (en ? ' / Handling ' : ' / 인계 ') + minute(handling));
    if (arrivals) el('div',parent,(en ? 'Deliver ' : '전달 ') + titles(arrivals));
    if (take) el('div',parent,(en ? 'Collect ' : '수거 ') + titles(take));
  }
  function timeline(parent,report) {
    const chart = el('div',parent,null,'relay-night');
    chart.setAttribute('aria-hidden','true');
    for (const stop of report.stops) {
      for (const type of ['ride','wait','handling']) {
        if (!stop[type]) continue;
        const band = el('span',chart,null,'night-'+type);
        band.style.flexGrow = String(stop[type]);
      }
    }
    el('small',parent,(en ? 'Blue travel / Gold wait / Green handling' : '파랑 이동 / 노랑 대기 / 초록 인계'));
    el('div',parent,(en ? 'Elapsed ' : '경과 ') + minute(report.time) +
      (en ? ' / Waiting ' : ' / 대기 합계 ') + minute(report.waiting) + ' / ' + metres(report.state.metres));
    const history = el('details',parent);
    el('summary',history,en ? 'Handoff timeline' : '인계 시간표');
    for (const stop of report.stops) transfer(el('article',history),stop);
  }
  function schedule() {
    const box = el('details',panel);
    el('summary',box,en ? 'Counter times and rules' : '접수 시각과 규칙');
    el('p',box,en ?
      'Leave at 18:00. Each leg takes up to 12 game minutes by straight-line distance. Catch the first opening at or after arrival. A handoff takes a minute plus one per book. The return also takes a minute to check in.' :
      '18시에 시작합니다. 직선 거리에 따라 한 구간을 최대 12분 동안 이동합니다. 도착 시각부터 가장 이른 접수 차례를 기다리세요. 인계는 기본 1분에 책 한 권마다 1분이 더 걸립니다. 마지막 복귀 확인도 1분입니다.');
    for (const [at,{period,offset}] of desk.table.entries()) {
      const row = el('article',box);
      el('strong',row,branch(at));
      el('div',row,at ? clock(offset) + (en ? ', every ' : '부터 ') + minute(period) + (en ? '' : ' 간격') :
        (en ? 'Always open' : '상시 접수'));
    }
    el('small',box,en ? 'A plus sign marks the next day. No real library hours are used.' :
      '더하기 기호는 다음 날을 뜻합니다. 실제 도서관 운영 시간과 무관합니다.');
  }
  function show(suggest=false) {
    const report = desk.inspect();
    const {state,done} = report;
    page(en ? 'Night delivery' : '야간 배송');
    action(panel,en ? 'Leave timetable' : '시간표 나가기',leave);
    el('small',panel,en ? 'Fictional timetable. Only confirmed stops advance the game clock.' :
      '가상의 시간표입니다. 인계를 확정할 때만 게임 속 시간이 흐릅니다.');
    el('h3',panel,clock(report.time) + ' / ' + branch(state.at));
    el('div',panel,(en ? 'Earliest return ' : '가장 빠른 복귀 ') + time(desk.target));
    el('small',panel,(en ? 'Shortest route returns at ' : '최단 거리 경로의 복귀 시각 ') +
      clock(baseline.time) + ' / ' + metres(fast.metres));
    if (state.log.length) timeline(panel,report);
    if (done) {
      const gap = report.time-desk.target;
      el('p',panel,gap ? (en ? 'Behind the earliest return by ' : '최속 복귀와의 차이 ') + minute(gap) :
        (en ? 'Earliest return achieved!' : '최속 복귀 달성!'),'relay-note');
      if (apply) action(panel,en ? 'Follow this timetable' : '이 시간표로 안내 받기',()=>apply(desk.plan()),'relay-main');
    } else {
      const moves = desk.options();
      const hint = suggest && desk.hint();
      const picker = select(panel,moves.map(({at,take,finish},i)=>[String(i),
        clock(finish) + ' / ' + branch(at) + ' / ' + (titles(take) || (en ? 'No pickup' : '수거 없음'))]));
      picker.setAttribute('aria-label',en ? 'Next counter and pickups' : '다음 접수처와 수거할 책');
      if (hint) {
        picker.value = String(moves.findIndex(m=>m.at===hint.next.at && m.take===hint.next.take));
        el('div',panel,(en ? 'Suggested move selected. Best return from here ' :
          '추천 인계를 선택했습니다. 여기서 가능한 최속 복귀 ') + clock(hint.time),'relay-note');
      }
      const preview = el('article',panel);
      function update() {
        preview.replaceChildren();
        const move = moves[Number(picker.value)];
        transfer(preview,move);
        action(preview,en ? 'Add to timetable' : '시간표에 넣기',()=>{
          if (desk.move(move.at,move.take)) show();
        },'relay-main');
      }
      picker.onchange = ()=>{
        if (hint) picker.nextElementSibling.hidden = true;
        update();
      };
      update();
      action(panel,en ? 'Suggest next stop' : '다음 접수 추천',()=>show(true));
    }
    if (state.log.length>start.log.length) {
      action(panel,en ? 'Undo stop' : '접수 되돌리기',()=>{desk.undo();show();});
      action(panel,en ? 'Reset timetable' : '시간표 초기화',()=>{desk.reset();show();});
    }
    schedule();
  }
  show();
}
