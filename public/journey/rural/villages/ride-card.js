export { load } from './ride-data.js';

export function transport(card, {stop, rides}, ui, en, place, navigate, here) {
  const { line, row, add, button } = ui;
  function mark(actions, pin, caption) {
    button(actions, caption, () => {
      if (here()) navigate(pin[1] / 1e6, pin[2] / 1e6, place(pin[0]));
    });
  }
  if (stop) {
    line(card, (en ? 'Registered stop only' : '등록 정류장만 표시') + ' / ' + place(stop[0]) + ' / ' + stop[3] + ' m');
    mark(row(card), stop, en ? 'Show stop' : '정류장 표시');
    return;
  }
  const panel = add(card, 'div');
  function show(i) {
    const [back, days, estimate, hub, no, from, next, to, count] = rides[i];
    panel.replaceChildren();
    const toward = back ? (en ? 'From village' : '마을 출발') : (en ? 'To village' : '마을 도착');
    line(panel, toward + ' / ' + place(hub) + ' / ' + place(no), true);
    const labels = en ? ['Weekdays', 'Sat', 'Sun'] : ['평일', '토', '일'];
    const service = labels.filter((_, bit) => days & (1 << bit)).join(', ');
    line(panel, service + (estimate ? (en ? ' (estimated)' : ' (추정)') : ''));
    line(panel, place(from[0]) + ' → ' + place(to[0]) + ' / ' + count + (en ? ' stops' : '정거장'));
    line(panel, (en ? 'Next stop' : '다음 정류장') + ' / ' + place(next));
    line(panel, (en ? 'From village' : '마을과의 거리') + ' ' + (back ? from : to)[3] + ' m');
    const actions = row(panel);
    mark(actions, from, en ? 'Board here' : '승차 위치');
    mark(actions, to, en ? 'Get off here' : '하차 위치');
    if (rides.length > 1) {
      const label = (en ? 'Next option' : '다른 노선 보기') + ' (' + (i + 1) + '/' + rides.length + ')';
      button(row(panel), label, () => { if (here()) show((i + 1) % rides.length); });
    }
  }
  show(0);
}
