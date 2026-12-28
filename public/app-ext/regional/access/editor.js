import { appendStop, MAX_STOPS, measure, units } from './plan.js';
import { additions, moveStop, shorterTrip, snapshot } from './trip.js';
import { button, itinerary } from './view.js';

function select(value, length) {
  if (!/^(0|[1-9]\d*)$/.test(value) || +value >= length) throw Error('Unknown itinerary stop');
  return +value;
}

const show = (html, access) => ({ head: '<nav class=kr>' + html + '</nav>', rows: [], access });

function edit({ base, stops }, draft, { enN }) {
  let html = button('back', '취소') + button('tripapply', '순서 적용');
  html += '<b>장소 순서와 직선거리만 바뀝니다. 교통편은 다시 확인하세요.</b>';
  html += '<b>' + units(measure(draft).sum) + '</b>';
  if (draft.length > 1) html += button('tripreverse', '순서 뒤집기');
  const shorter = shorterTrip(draft);
  if (shorter) html += button('tripshort', '경유지 직선거리 줄이기') + '<b>→ ' + units(measure(shorter).sum) + '</b>';
  draft.forEach((row, i) => {
    html += '<b>' + (i + 1) + '. ' + enN(row[0]) + '<small>' + enN(row[1], true) + '</small></b>';
    if (i) html += button('tripup:' + i, '앞으로');
    if (i + 1 < draft.length) html += button('tripdown:' + i, '뒤로 이동');
    if (draft.length > 1) html += button('tripremove:' + i, '빼기');
  });
  return show(html, { base, stops, draft });
}

function save(base, stops, context) {
  const kept = snapshot(stops);
  return { ...itinerary({ base, stops }, { ...context, kept }), tripUpdate: kept };
}

export function tripGuide(command, value, context) {
  const { kept, previous, enN } = context;
  if (command === 'tripresume') return itinerary({ stops: snapshot(kept) }, context);
  const { base, stops, draft } = previous.access;
  const current = { base, stops };
  if (command === 'tripchoose') {
    const options = additions(kept, base.rows);
    let html = button('results', '검색 결과로') + '<b>보관한 일정 끝에 붙일 장소를 선택하세요.</b>';
    if (!options.length) html += '<b>추가할 수 있는 장소가 없습니다.</b>';
    options.forEach((row, i) => {
      html += button('tripadd:' + i, '<span>' + enN(row[0]) + '<small>' + enN(row[1], true) + '</small></span>');
    });
    return show(html, { base, stops: [], options });
  }
  if (command === 'tripadd') {
    const options = previous.access.options;
    return save(base, appendStop(kept, options[select(value, options.length)]), context);
  }
  if (!stops.length || stops.length > MAX_STOPS) throw Error('Invalid itinerary');
  if (command === 'tripkeep') {
    if (!kept) return save(base, stops, context);
    const warning = '<b>보관한 일정을 현재 목록으로 바꿀까요?</b>';
    return show(warning + button('back', '취소') + button('tripreplace', '바꾸기'), { ...current, replace: true });
  }
  if (command === 'tripreplace' && previous.access.replace) return save(base, stops, context);
  if (command === 'tripclear' && kept) {
    return { ...itinerary(current, { ...context, kept: null }), tripUpdate: null };
  }
  if (command === 'tripedit') return edit(current, snapshot(stops), context);
  if (!draft) throw Error('Open the itinerary editor first');
  if (command === 'tripapply') return itinerary({ base, stops: snapshot(draft) }, context);
  if (command === 'tripreverse') return edit(current, draft.slice().reverse(), context);
  if (command === 'tripshort') return edit(current, shorterTrip(draft) || draft, context);
  const steps = { tripup: -1, tripdown: 1, tripremove: 0 };
  if (!Object.hasOwn(steps, command)) throw Error('Invalid itinerary command');
  return edit(current, moveStop(draft, select(value, draft.length), steps[command]), context);
}
