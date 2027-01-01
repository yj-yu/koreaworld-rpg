// 방 이동과 재접속 중에도 프레임 적분 없이 한국 표준시를 읽는다.
// 서버에 별도 시각 필드가 없으므로 기기의 UTC 시계를 사용한다.
export function seoulHour(ms = Date.now()) {
  const t = Number.isFinite(ms) ? ms : Date.now();
  return ((((t + 9 * 36e5) % 864e5) + 864e5) % 864e5) / 36e5;
}

// 기본 경계(6.5시, 19.5시)는 해 시각을 모를 때만. phase(h)가 있으면 그 날 그 자리의 실제 해 뜨고 지는 시각(public/lib/sun-times.js
// sunPhase, 혼자 할 때 시민 생활 시계와 같은 기준): 겨울 18시는 밤, 여름 19시는 아직 노을.
export const fixedPhase = nh => nh < 6.5 || nh >= 19.5 ? 'night' : nh < 10 ? 'morning' : nh < 17 ? 'noon' : 'sunset';
export function sessionTime(game, phase = null) {
  let previous, solo, debug;
  // 교통, 상점과 시민이 쓰는 시각. 혼자 할 때만 기존 테스트 시각을 설정할 수 있다.
  Object.defineProperty(game, 'hour', {
    get() { return game.online.hour ?? debug; },
    set(h) {
      if (game.online.hour != null) return;
      if (h == null) debug = undefined;
      else if (Number.isFinite(h)) debug = ((h % 24) + 24) % 24;
    },
  });
  return function sync() {
    const h = game.online.hour;
    if (h == null && previous == null) return;
    if (h != null && !Number.isFinite(h)) return;
    const env = game.env;
    if (h == null) {
      previous = undefined;
      if (env.tod !== solo) env.syncTime(solo);
      return;
    }
    if (previous == null) {
      if (env.pinnedTod) env.pinTod('');
      solo = env.tod;
    }
    const nh = ((h % 24) + 24) % 24;
    // 시민 일과와 같은 네 시간대. 경계를 넘을 때만 환경맵을 새로 만든다.
    let ph = null; try { ph = phase?.(nh); } catch {}
    previous = ph === 'night' || ph === 'morning' || ph === 'noon' || ph === 'sunset' ? ph : fixedPhase(nh);
    if (env.tod !== previous) env.syncTime(previous);
  };
}
