import { guideTo, tourStops } from './tour.js';

export function craftTrip(K, place, context, ui, home) {
  const { el, row, body, note, reset, button, handle } = ui;
  const { L, kept } = K;
  const { places, moment } = context();
  const stops = tourStops(places, place, K.G().st.pos, moment, kept);
  const complete = stops.filter(s => s.done).length;
  reset(L('공예 여행') + '  ' + complete + '/' + stops.length);
  note(L(complete === stops.length ? '모든 공방 체험을 마쳤어요.' : '아직 마치지 않은 체험과 지금 열린 공방을 먼저 보여줘요.'));
  button(body, L('공방으로'), home);
  for (const stop of stops) {
    const line = row(body);
    line.style.cssText += ';min-height:78px;border-top:1px solid #d7cbb6;margin-top:6px';
    const details = el(line, 'div', '', 'flex:1;min-width:0');
    el(details, 'strong', L(stop.name));
    el(details, 'div', L(stop.title) + ' / ' + L(stop.done ? '체험 완료' : '미완료'));
    if (stop.blocked) {
      el(details, 'small', L('이곳에 작업대를 놓을 자리가 없어요.'));
      continue;
    }
    const info = stop.here ? L('현재 공방') : L(stop.open ? '지금 개관 중' : '지금 휴관 중');
    const distance = stop.distance < 1000 ? Math.round(stop.distance) + ' m' : (stop.distance / 1000).toFixed(1) + ' km';
    el(details, 'small', stop.here ? info : info + ' / ' + L('직선거리') + ' ' + distance);
    if (!stop.here) button(line, L('목적지 선택'), () => confirm(stop));
  }

  function confirm(stop) {
    reset(L(stop.name));
    note(L(stop.title));
    note(L('체험 장소 부근으로 안내해요. 도착할 때는 문을 닫았을 수도 있어요.'));
    note(L('기존 길안내와 약속이 취소될 수 있어요.'));
    const status = note('');
    status.setAttribute('aria-live', 'polite');
    const go = button(body, L('이곳으로 길안내'), async () => {
      if (go.disabled) return;
      go.disabled = true;
      status.textContent = L('길안내 준비 중');
      const current = () => handle.active() && body.contains(go);
      try {
        if (await guideTo(K, stop, current)) {
          handle.close();
          return;
        }
      } catch {
        // A failed phone import leaves the list and the player's work intact.
      }
      if (current()) {
        status.textContent = L('길안내를 시작하지 못했어요.');
        go.disabled = false;
      }
    }, true);
    button(body, L('목록으로'), () => craftTrip(K, place, context, ui, home), true);
  }
}
