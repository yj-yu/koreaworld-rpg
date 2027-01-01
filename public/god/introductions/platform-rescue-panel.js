import { alerts, relocate, reschedule } from './platform-alert.js';
import { platformClock as clock } from './platform-log.js';
import { stationMap } from './platform-map.js';
import { compareRecoveries, rescue, rescueCode } from './platform-rescue.js';

export function exercise(board,moves,index = 0,peer = null) {
  const entries = alerts(board,moves);
  const game = rescue(board,moves,index);
  if (!game) return null;
  return { moves:moves.slice(),entries,index,games:new Map([[index,game]]),peer,peerIndex:index };
}

export function rescuePanel(env,desk) {
  const { root,ui,action,pick,route,place,guideName,seconds,person,station } = env;
  const { add,tr } = ui;
  const { board,drill } = desk;
  const { index,entries,games,moves } = drill;
  const game = games.get(index);
  const view = game.status();
  const { scene,original } = game;
  const { event,fixed } = scene;
  const ticket = board.jobs[event.id];
  const incident = label => '#'+(label.id+1)+' / '+clock(label.tick)+' → '+clock(label.ready);
  const header = add(root,'article');
  add(header,'strong',station(board.hub.station)+' / '+tr('막차 지연 대응','Delay desk'));
  add(header,'small',tr('도착 열차가 늦어졌습니다. 이 모드의 시각과 대기 요청은 게임용입니다. 원래 근무표는 바뀌지 않습니다.',
    'An inbound train is late. Times and holds are fictional. Your original shift stays intact.'));
  const nav = add(header,'nav');
  pick(nav,'alertSelect',tr('지연 상황','Incident'),entries.map((e,i) =>
    (games.get(i)?.status().done ? '✓ ' : '')+(i+1)+' / '+incident(e)),index,i => {
    if (!games.has(i)) games.set(i,rescue(board,moves,i));
    drill.index = i;
    drill.selected = drill.tip = null;
  });
  action(nav,'alertBack',tr('원래 근무표','Back to shift'),() => { desk.inDrill = false; });
  add(header,'p',clock(event.tick)+' / '+person(ticket.rider)+' #'+(event.id+1)+' / '+route(ticket));
  add(header,'strong',tr('도착 변경 ','New arrival ')+clock(ticket.ready)+' → '+clock(event.ready)+
    tr(' / 환승 마감 ',' / Due ')+clock(ticket.due));
  add(header,'small',tr('이미 마중을 시작한 배정은 고정됩니다. 늦은 승객은 각자 다른 열차를 타며, 30초마다 대기 요청 한 칸을 씁니다.',
    'Assignments already under way are locked. Each late rider needs a different train held in 30-second units.'));
  for (const [g,legs] of fixed.entries()) {
    const start = scene.starts[g];
    add(header,'div',guideName(g)+' / '+person(board.volunteers[g])+' / '+place(start.at)+' '+clock(start.time));
    add(header,'small',tr('고정 ','Locked ')+(legs.map(l => '#'+(l.id+1)).join(' → ') || '-'));
  }
  const status = add(root,'article');
  add(status,'strong',tr('배정 유지 시 총 대기 ','Original holds ')+seconds(original.hold));
  const atVote = view.phase === 'vote';
  const current = atVote ? original : view.state;
  const queues = atVote ? scene.queues : view.queues;
  function review(container,state) {
    for (const [g,guide] of state.guides.entries()) {
      const row = add(container,'article');
      add(row,'strong',guideName(g));
      const open = guide.legs.slice(fixed[g].length);
      if (!open.length) add(row,'small',tr('남은 배정 없음','Queue empty'));
      for (const leg of open) {
        const job = scene.board.jobs[leg.id];
        add(row,'div','#'+(leg.id+1)+' '+route(job)+(job.stepFree ? tr(' / 계단 없이',' / Step-free') : ''));
        add(row,'small',tr('도착 ','Ready ')+clock(job.ready)+tr(' / 마감 ',' / Due ')+clock(job.due));
        add(row,'small',tr('안내 완료 ','Handoff ')+clock(leg.time)+(leg.slack < 0 ?
          tr(' / 대기 ',' / Hold ')+seconds(-leg.slack) : tr(' / 정시',' / On time')));
        if (job.familiar.length) add(row,'small',tr('지인 ','Known ')+job.familiar.map(guideName).join(', '));
      }
    }
  }
  if (atVote) {
    add(status,'p',tr('순서를 바꾸거나 다른 안내원에게 넘기면 총 대기 시간을 줄일 수 있을까요?',
      'Could resequencing or switching guides reduce the total hold time?'));
    review(status,original);
    const answers = add(status,'nav');
    action(answers,'alertKeep',tr('지금이 최소','Already minimal'),() => game.decide(false));
    action(answers,'alertChange',tr('줄일 수 있음','Can reduce'),() => game.decide(true));
  } else {
    const verdict = (view.correct ? tr('판단 적중','Correct') : tr('다시 살펴보세요','Check again'))+' / '+
      (view.needsChange ? tr('재배정으로 절약 가능','Reassignment helps') : tr('유지해도 최소 대기','Original holds are minimal'));
    add(status,'strong',verdict).dataset.key = 'alertVerdict';
    add(status,'p',tr('현재 대기 ','Total hold ')+seconds(current.hold)+tr(' / 목표 ',' / Target ')+seconds(view.budget))
      .dataset.key = 'alertBudget';
    add(status,'small',tr('대기 요청 ','Holds ')+current.late+tr(' / 담당 변경 ',' / Reassigned ')+current.changes+
      tr(' / 종료 ',' / Finish ')+clock(current.finish));
    if (!view.done) {
      const controls = add(status,'nav');
      function clear() { drill.selected = drill.tip = null; }
      const step = delta => () => { if (game.seek(view.version,delta)) clear(); };
      action(controls,'alertUndo',tr('되돌리기','Undo'),step(-1),!view.undo);
      action(controls,'alertRedo',tr('다시 실행','Redo'),step(1),!view.redo);
      action(controls,'alertHelp',tr('배정 힌트 ','Hint ')+view.hints,() => {
        drill.tip = game.hint(view.version);
        if (drill.tip) drill.selected = drill.tip.id;
      },view.perfect);
      action(controls,'alertConfirm',tr('대기 요청 확정','Confirm holds'),() => {
        if (game.confirm(view.version)) clear();
      },current.hold > view.budget);
      add(status,'small',tr('승객을 선택하고 넣을 위치를 고르세요. 같은 대기 시간이면 대기 열차 수, 담당 변경 수, 종료 시각 순으로 겨룹니다.',
        'Select a passenger and insert them in a queue. Ties favor fewer held trains, fewer reassignments, then an earlier finish.'));
      const select = add(status,'nav');
      for (const id of scene.open) {
        action(select,'alertPick'+id,'#'+(id+1)+' '+route(scene.board.jobs[id]),() => {
          drill.selected = id;
          drill.tip = null;
        }).setAttribute('aria-pressed',String(drill.selected === id));
      }
      if (drill.selected != null) {
        const id = drill.selected;
        const box = add(status,'article');
        add(box,'strong','#'+(id+1)+' / '+person(scene.board.jobs[id].rider));
        for (const [g,q] of queues.entries()) {
          const targets = add(box,'nav');
          const rest = q.filter(n => n !== id);
          for (let i = 0; i <= rest.length; i++) {
            const test = relocate(queues,id,g,i);
            if (!test) continue;
            const score = reschedule(scene,test);
            const after = i === rest.length ? tr('맨 뒤','Last') : tr('앞 #','Before #')+(rest[i]+1);
            const hint = drill.tip?.guide === g && drill.tip.index === i;
            const b = action(targets,'alertTo'+g+'_'+i,(hint ? '★ ' : '')+guideName(g)+' / '+after+
              tr(' / 총 대기 ',' / Holds ')+seconds(score.hold),() => {
              if (game.move(view.version,id,g,i)) clear();
            });
            if (hint) b.dataset.rescueHint = 'yes';
          }
        }
      }
    } else {
      add(status,'strong',tr('대응 완료 / 절약 ','Recovered / Saved ')+seconds(original.hold-current.hold))
        .dataset.key = 'alertDone';
      if (view.perfect) add(status,'small',tr('모든 동점 기준도 최적입니다.','Optimal on every tie break.'));
      const code = add(status,'input');
      code.type = 'text';
      code.readOnly = true;
      code.dataset.key = 'alertCode';
      code.setAttribute('aria-label',tr('지연 대응 도전장','Delay challenge'));
      code.style.cssText = 'width:100%;box-sizing:border-box;font-size:16px';
      code.value = rescueCode(game);
      code.onclick = () => code.select();
      add(status,'small',tr('원래 근무표 아래 입력칸에서 열 수 있습니다. 다른 사람은 같은 문제를 푼 뒤 두 배정을 비교합니다.',
        'Open this code below the original roster. A friend solves the incident before comparing both plans.'));
      if (index === drill.peerIndex && drill.peer) {
        const report = add(status,'article');
        add(report,'strong',tr('내 안내원과 대기 / 상대 안내원과 대기','My guide and hold / Their guide and hold'))
          .dataset.key = 'alertCompare';
        for (const { id,mine,peer } of compareRecoveries(scene,queues,drill.peer)) {
          add(report,'div','#'+(id+1)+' / '+guideName(mine.guide)+' '+seconds(mine.hold)+
            ' / '+guideName(peer.guide)+' '+seconds(peer.hold));
        }
      }
    }
    review(status,current);
  }
  const map = add(root,'article');
  stationMap(ui,map,scene.board,current,place);
}
