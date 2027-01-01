import { lines, places } from './network.js';
import { neighbors } from './neighbors.js';
import { clock } from './nights.js';

export const words = {
  mail: ['아침 우편함', 'Morning mail'],
  review: ['귀가 정산', 'Trip review'],
  stops: ['정류장 수첩', 'Stop notebook'],
  desk: ['새벽 분실물 센터', 'Dawn lost and found'],
  compare: ['길 비교하기', 'Compare routes'],
  retry: ['다시 열어 주세요.', 'Please reopen to retry.'],
  choose: ['오늘 밤을 고르세요', 'Choose a night'],
  fiction: ['홍대에서 막차를 놓쳤어요. 가상의 시간표와 별도 지갑을 쓰는 이야기예요.',
    'You missed the last train in Hongdae. This story has its own timetable and wallet.'],
  go: ['이 밤 시작', 'Start night'],
  resume: ['이어서 보기', 'Resume'],
  back: ['놀이 목록', 'Back to games'],
  nights: ['다른 밤', 'Other nights'],
  undo: ['야간 이동 취소', 'Undo move'],
  restart: ['처음부터', 'Restart'],
  log: ['이동 기록', 'Trip log'],
  continue: ['판으로 돌아가기', 'Return to board'],
  here: ['지금 할 일', 'At this stop'],
  walk: ['걸어가기', 'Walk'],
  rides: ['차 타기', 'Rides'],
  errands: ['이웃 돕기', 'Neighbors'],
  leave: ['출발', 'Departs'],
  arrive: ['도착', 'Arrives'],
  until: ['귀가 시한', 'Be home by'],
  task: ['부탁 시한', 'Deliver by'],
  take: ['맡기', 'Accept'],
  give: ['전달하기', 'Deliver'],
  return: ['부탁 돌려보내기', 'Return parcel'],
  bath: ['목욕탕에서 쉬기', 'Bathhouse break'],
  alarm: ['첫 전철 10분 전까지 자기', 'Sleep until ten minutes before the train'],
  taxi: ['택시 합승', 'Share a taxi'],
  umbrella: ['우산 사기', 'Buy an umbrella'],
  eat: ['간식 먹기', 'Eat snack'],
  rest: ['벤치에서 쉬기', 'Bench break'],
  soup: ['따뜻한 국밥 한 그릇', 'A bowl of hot soup'],
  wait: ['잠깐 기다리기', 'Wait a little'],
  waiting: ['첫차 대기', 'Wait'],
  wet: ['빗속 걷기', 'Walk in rain'],
  rain: ['비 예보', 'Rain forecast'],
  success: ['첫 햇살이 방 안으로 들어와요', 'Sunlight reaches your room'],
  home: ['집에 왔지만 과제가 남았어요', 'Home with an unfinished challenge'],
  late: ['귀가 시간이 지났어요', 'Out of time'],
  cash: ['잔액', 'Balance'],
  cost: ['요금', 'Cost'],
  spent: ['쓴 돈', 'Spent'],
  energy: ['체력', 'Energy'],
  minute: ['분', ' min'],
  won: ['원', ' won'],
  discount: ['환승 할인 적용', 'Transfer discount included'],
  danger: ['이대로 가면 부탁을 놓쳐요', 'This will forfeit the errand'],
  completed: ['전달 완료', 'Delivered'],
  missed: ['돌려보냄', 'Returned'],
  best: ['가장 빠른 성공', 'Fastest success'],
  ticket: ['다른 노선 환승 할인 만료', 'Change lines for a discount by'],
  temporary: ['이 기기에서 저장할 수 없어 지금만 진행돼요.',
    'Storage unavailable. Progress lasts for this session.'],
  unreadable: ['기존 기록을 읽지 못했어요. 덮어쓰지 않고 연습해요.',
    'Unreadable record. Practice without overwriting it.'],
  changed: ['다른 창의 기록을 보호하려고 저장을 멈췄어요.',
    'Saving paused to protect changes in another tab.'],
  full: ['잔액이나 체력 또는 남은 시간이 부족한 선택은 제외했어요.',
    'Options that exceed your budget, energy or deadline are hidden.'],
  carry: ['전달할 곳', 'Recipient'],
  earned: ['받은 선물', 'Gift'],
  tea: ['보리차', 'Barley tea'],
  snack: ['간식', 'Snack'],
  parasol: ['우산', 'Umbrella'],
  rewind: ['여기서 다시', 'Resume here'],
  confirm: ['이후 선택을 지우고 여기서 다시 할까요?', 'Discard later moves and continue here?'],
  yes: ['다시 하기', 'Replay'],
  no: ['유지하기', 'Keep moves']
};

export function labels(en) {
  const tr = pair => pair[en ? 1 : 0];
  const w = key => tr(words[key]);
  const place = id => tr(places[id]);
  const money = value => value.toLocaleString('en-US') + w('won');
  const duration = value => value + w('minute');
  function title(action) {
    if (action.line) {
      const service = lines.find(r => r.id === action.line);
      return tr(service.name) + ' → ' + place(action.to);
    }
    if (action.item) return tr(neighbors[action.item].title);
    if (action.kind === 'walk' || action.kind === 'taxi') {
      return w(action.kind) + ' → ' + place(action.to);
    }
    return w(action.kind);
  }
  function details(s, action) {
    const parts = [];
    if (action.item) {
      const item = neighbors[action.item];
      if (action.kind === 'take') parts.push(tr(item.ask));
      parts.push(place(item.to), w('task') + ' ' + clock(item.due));
    }
    if (action.wait) parts.push(w('waiting') + ' ' + duration(action.wait));
    if (action.departure != null) parts.push(w('leave') + ' ' + clock(action.departure));
    if (action.wet) parts.push(w('wet') + ' ' + duration(action.wet));
    if (action.cost) parts.push(w('cost') + ' ' + money(action.cost));
    if (action.discount) parts.push(w('discount'));
    if (action.energy) parts.push(w('energy') + ' ' + (action.energy > 0 ? '+' : '') + action.energy);
    parts.push(duration(action.minutes), clock(s.minute + action.minutes));
    if (action.loses) parts.push(w('danger'));
    return parts.join(' / ');
  }
  return { tr, w, place, money, duration, title, details };
}
