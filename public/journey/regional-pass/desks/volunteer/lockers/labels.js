import { dimensions, ledger } from './floor.js';
import { clock } from './shifts.js';

const bagNames = {
  pack:['배낭','Backpack'],
  case:['여행 가방','Suitcase'],
  crate:['수평 상자','Flat crate'],
  skis:['긴 장비','Skis'],
  pram:['유모차','Stroller'],
  tube:['세로 통','Upright tube']
};

export function bagLabel(t,bag,turn=false) {
  const size = dimensions(bag.kind,turn);
  return bag.id+' '+t(...bagNames[bag.kind])+' '+size.w+'×'+size.h;
}

export function windowLabel(state,first,last) {
  const start = clock(state.offset,first);
  return first === last ? start : start+' ~ '+clock(state.offset,last);
}

export function floorNotes({t,note},state) {
  for (const row of ledger(state)) {
    const labels = row.map(({key,occupant}) => {
      if (occupant === 'X') return key+' '+t('고장','closed');
      return key+' '+(occupant || t('빈칸','free'));
    });
    note(labels.join(' / '));
  }
}

export function reservation({t,note},state,bag) {
  const heading = bagLabel(t,bag,bag.pose?.turn);
  const intake = t('접수 ','Intake ')+windowLabel(state,bag.arrival,bag.last);
  const claim = t('반환 ','Pickup ')+windowLabel(state,bag.collect,bag.due);
  const label = bag.express ? t('급행','Express')+' / '+heading : heading;
  if (bag.refused) return note(label+' / '+t('접수 마감 지남','Missed intake'));
  if (bag.late) return note(label+' / '+t('보관 중, 인계 지연','Stored, pickup overdue'));
  if (bag.handed != null) return note(label+' / '+t('반환 완료 ','Returned ')+clock(state.offset,bag.handed));
  if (bag.pose) return note(label+' / '+t('짐표 ','Tag ')+bag.seal+' / '+claim);
  note(label+' / '+intake+' / '+claim);
}

const messages = {
  store:['접수 완료','Stored'],
  move:['자리 이동 완료','Moved'],
  wait:['기다림','Waited'],
  mismatch:['짐표 불일치로 반환을 멈췄습니다.','Receipt mismatch. Handoff stopped.'],
  claim:['짐표 확인 후 반환 완료','Receipt checked and bag returned'],
  refused:['접수 시간을 놓쳤습니다.','Intake deadline missed.'],
  late:['반환이 늦어져 짐이 남았습니다.','Pickup missed. Bag still stored.']
};

export function eventLabel(t,event) {
  return (event.id ? event.id+' ' : '')+t(...messages[event.type]);
}

export function scheduleNotes(ui,state) {
  const { t,note } = ui;
  if (state.offset == null) note(t('등록 시간이 짧거나 없어 경과 시간으로 표시합니다.',
    'Hours unavailable or too short. Showing elapsed time.'));
  else note(t('등록 개장 시각부터 시작하는 모의 일정입니다.',
    'Practice schedule starting at the listed opening time.'));
  for (const guest of state.bags) reservation(ui,state,guest);
}

export function instructions({ t,note }) {
  note(t('시간은 행동할 때만 갑니다. 접수, 이동, 반환과 기다리기는 각각 5분입니다.',
    'Time advances only on a decision. Intake, relocation, pickup and waiting each take five minutes.'));
  note(t('시각은 시작 기준입니다. 마감 시각에 시작해도 됩니다.',
    'Times refer to the start of an action. Starting at the deadline counts.'));
  note(t('A열이 입구입니다. 같은 번호의 앞칸이 비어야 안쪽 짐이 통과합니다. 고장 난 칸으로는 지날 수 없습니다.',
    'Row A faces the aisle. A bag needs a clear path along every column it occupies. Closed cells block passage.'));
  note(t('크기는 가로와 깊이입니다. 여행 가방과 긴 장비만 돌릴 수 있습니다.',
    'Dimensions show width and depth. Only suitcases and skis can rotate.'));
  note(t('짐표가 다르면 반환을 멈추고 5분과 1점을 잃습니다. 늦은 짐은 남아서 계속 자리를 차지합니다.',
    'A wrong receipt stops the return and costs five minutes and one point. Overdue bags stay in the room.'));
  note(t('접수 1점, 반환 3점입니다. 급행은 두 배입니다. 세 근무의 합계를 100점으로 환산합니다.',
    'Earn one point for intake and three for handoff. Express is worth double. Three shifts are scaled to 100.'));
}
