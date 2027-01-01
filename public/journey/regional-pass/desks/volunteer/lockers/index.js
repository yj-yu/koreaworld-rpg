import { tours, clock } from './shifts.js';
import { board, blockers, canLift, footprint, options, shapes } from './floor.js';
import { advance, open, queue, result, score } from './service.js';
import { bagLabel, eventLabel, floorNotes, instructions, scheduleNotes, windowLabel } from './labels.js';

// No real locker availability, payments, claim numbers or saved belongings.
// One session is scoped to the volunteer hub's current centre and visitor.
export function start(ui) {
  const { action, t, title, note, exit, finish, desk, route } = ui;
  let tour, index, history, completed;
  const state = () => history.at(-1);
  const stage = () => tour.stages[index];
  const leave = () => action(t('그만두기','Leave'),exit);
  const back = () => {
    action(t('창구로','Back to counter'),counter);
    leave();
  };
  const header = heading => {
    title(heading);
    note((index+1)+'/'+tour.stages.length+' / '+t(...stage().name)+' / '+clock(state().offset,state().now));
  };
  const guide = () => {
    title(t('짐 보관소','Baggage room'));
    note(desk.name+' / '+t('가상의 보관실에서 짐을 받고 짐표를 대조해 제때 돌려주세요.',
      'Store bags in a fictional room. Match receipts and return each bag in time.'));
    note(t('세 근무를 마치면 결과가 나옵니다. 도중에 그만두면 기록이 남지 않습니다.',
      'Complete three shifts for a score. Leaving early discards the run.'));
    for (const [i,path] of tours.entries()) {
      action((i+1)+'. '+t(...path.name),() => {
        tour = path;
        completed = [];
        index = 0;
        begin();
      },i === 0);
    }
    action(t('보관실 사용법','How storage works'),() => {
      title(t('보관실 사용법','How storage works'));
      instructions(ui);
      action(t('근무 고르기','Choose shifts'),guide);
      leave();
    });
    leave();
  };

  function begin() {
    history = [open(stage(),desk)];
    counter();
  }

  function dispatch(command) {
    const next = advance(state(),command);
    if (next === state()) return;
    history.push(next);
    if (next.done) closing();
    else counter();
  }

  function undo() {
    if (history.length < 2) return;
    history.pop();
    counter();
  }

  function counter() {
    const s = state();
    header(t('짐 보관 창구','Baggage counter'));
    if (s.now === 0) {
      note(t(...stage().story));
      note(t('입구는 A열입니다. 한 번 맡거나 돌려주면 5분이 갑니다.',
        'Enter through row A. Each intake or return takes five minutes.'));
    } else note(s.log.at(-1).events.map(e => eventLabel(t,e)).join(' / '));
    floorNotes(ui,s);
    const tasks = queue(s);
    if (!tasks.length) note(t('지금 기다리는 손님이 없습니다.','No visitors waiting right now.'));
    for (const [i,task] of tasks.entries()) {
      const { bag,type,deadline } = task;
      const priority = bag.express ? t('급행 ','Express ') : '';
      const due = ' / '+t('마감 ','by ')+clock(s.offset,deadline);
      if (type === 'store') {
        action(priority+t('접수 ','Store ')+bagLabel(t,bag)+due,() => place(bag,false),i===0);
      } else {
        action(priority+t('반환 짐표 ','Claim receipt ')+bag.seal+due,() => claim(bag),i===0);
      }
    }
    action(t('예약과 사용법','Bookings and rules'),bookings);
    if (s.bags.some(b => b.pose)) action(t('보관한 짐 옮기기','Relocate a bag'),moves);
    action(t('5분 기다리기','Wait five minutes'),() => dispatch({ type:'wait' }));
    if (history.length > 1) action(t('한 수 되돌리기','Undo last action'),undo);
    leave();
  }

  function bookings() {
    header(t('예약과 사용법','Bookings and rules'));
    scheduleNotes(ui,state());
    note(t(...stage().advice));
    instructions(ui);
    back();
  }

  function moves() {
    const s = state();
    header(t('보관한 짐 옮기기','Relocate a bag'));
    floorNotes(ui,s);
    note(t('빈 자리로 옮기는 데 5분이 듭니다.','Moving a bag to another space takes five minutes.'));
    for (const bag of s.bags.filter(b => b.pose)) {
      const label = bagLabel(t,bag,bag.pose.turn);
      if (!canLift(s,bag)) {
        note(label+' / '+t('앞을 막은 짐 ','Blocked by ')+blockers(board(s),bag.kind,bag.pose).join(', '));
      } else action(label,() => place(bag,bag.pose.turn));
    }
    back();
  }

  function place(bag,turn) {
    const s = state();
    const type = bag.pose ? 'move' : 'store';
    header(bagLabel(t,bag,turn));
    note(t('찾으러 오는 시각 ','Pickup ')+windowLabel(s,bag.collect,bag.due));
    floorNotes(ui,s);
    if (shapes[bag.kind].turns) action(t('90도 돌리기','Rotate 90 degrees'),() => place(bag,!turn));
    const choices = options(s,bag,turn);
    if (!choices.length) note(t('이 방향으로 넣을 자리가 없습니다.','No reachable space in this orientation.'));
    for (const option of choices) {
      let label = option.cells.join(' + ');
      if (option.blocked.length) label += ' / '+t('가림 ','Blocks ')+option.blocked.join(', ');
      action(label,() => {
        if (option.urgent.length) {
          header(t('반환 순서 확인','Check pickup order'));
          note(label);
          note(t('이 짐보다 먼저 나갈 짐이 막힙니다. 나중에 옮기려면 5분이 필요합니다.',
            'A bag due earlier would be blocked. Moving a bag later takes five minutes.'));
          action(t('여기에 넣기','Use this space'),() => dispatch({ type,id:bag.id,pose:option.pose }));
          action(t('다른 자리 찾기','Try another position'),() => place(bag,turn));
          back();
        } else dispatch({ type,id:bag.id,pose:option.pose });
      });
    }
    back();
  }

  function claim(bag) {
    const s = state();
    header(t('반환 짐표 ','Claim receipt ')+bag.seal);
    if (!canLift(s,bag)) {
      note(t('앞을 막은 짐부터 옮기거나 반환하세요.','Move or return the blocking bag first.')+' '+
        blockers(board(s),bag.kind,bag.pose).join(', '));
      action(t('보관한 짐 옮기기','Relocate a bag'),moves);
      back();
      return;
    }
    note(t('두 자리 모두 같은 짐표를 고르세요. 틀리면 5분과 1점을 잃습니다.',
      'Match both digits. A mismatch costs five minutes and one point.'));
    for (const other of s.bags.filter(b => b.pose)) {
      const cells = footprint(other.kind,other.pose,s.room).join(' + ');
      action(other.seal+' / '+bagLabel(t,other,other.pose.turn)+' / '+cells,
        () => dispatch({ type:'claim',id:bag.id,seal:other.seal }));
    }
    back();
  }

  function closing() {
    const s = state();
    const report = result(s);
    const reports = [...completed,report];
    title(t(...stage().name)+' / '+report.points+'/'+report.max);
    note(t('접수 ','Stored ')+report.stored+'/'+s.bags.length+' / '+
      t('반환 ','Returned ')+report.handed+'/'+s.bags.length);
    note(t('자리 이동 ','Moves ')+report.moves+' / '+t('대조 오류 ','Mismatches ')+report.mistakes);
    if (report.handed < s.bags.length) note(t(...stage().advice));
    const stop = route[index%Math.max(1,route.length)];
    if (stop && report.handed) {
      note(t('짐을 받은 손님이 다음 코스로 떠납니다. ','A visitor heads to the next stop. ')+stop);
    }
    if (reports.length === tour.stages.length) {
      action(t('결과 기록 ','Record score ')+score(reports)+'/100',() => finish(score(reports)),true);
    } else {
      action(t('다음 근무','Next shift'),() => {
        completed = reports;
        index++;
        begin();
      },true);
    }
    action(t('한 수 되돌리기','Undo last action'),undo);
    action(t('이 근무 다시 하기','Retry this shift'),begin);
    action(t('인계 기록','Handoff log'),() => {
      title(t('인계 기록','Handoff log'));
      for (const entry of s.log) {
        note(clock(s.offset,entry.now)+' / '+entry.events.map(e => eventLabel(t,e)).join(' / '));
      }
      action(t('근무 결과','Shift result'),closing);
      leave();
    });
    leave();
  }
  guide();
}
