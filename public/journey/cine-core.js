// 광역시 첫 방문 장면: 처음 걸어서 도착하면 4초 동안 카메라가 높이 올라 도심(도시 중심) 쪽을 훑고 도시 이름 카드.
// 카메라는 src/main.js 의 3인칭 카메라 값(st.camYaw, camPitch, camDist)만 움직이고 끝나면(건너뛰어도) 처음 값으로 되돌림. 번들 밖
// 아무 키, 마우스 단추, 휠로 건너뜀. level()이 'all'일 때만(toast-level.js sceneLevel). 움직임 줄이기(prefers-reduced-motion)면 카메라는 그대로, 이름 카드만
// 도시마다 한 번(saved.cine[id] = 시각), 걷는 중이고 사진 모드,창이 없을 때만 시작(못 하면 다음 도착 때)
export const CINE_S = 4, EASE_S = 1.2, SWEEP = 1.6, HIGH_PITCH = 0.42, HIGH_DIST = 85, CARD_S = 3.2;
export const isMetro = c => /광역시$/.test(c?.full || '');
const smooth = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// 도심이 60 m 안이면 지금 yaw 를 가운데로. 플레이어(px, pz)에서 도심(dx, dz)을 보는 카메라 yaw(src/main.js: 카메라는 (sin yaw, cos yaw) 쪽 뒤에서 앞으로 봄)
export const yawToward = (px, pz, dx, dz) => Math.atan2(-(dx - px), -(dz - pz));
// t 초의 카메라: 처음,끝 EASE_S 동안 원래 값과 섞고, 가운데는 도심 쪽 yaw0 를 가운데 두고 SWEEP 만큼 훑음
export function cinePose(t, base, yaw0) {
  const w = Math.min(smooth(t / EASE_S), smooth((CINE_S - t) / EASE_S));
  const oy = yaw0 - SWEEP / 2 + SWEEP * smooth(t / CINE_S);
  return {
    yaw: base.yaw + wrap(oy - base.yaw) * w,
    pitch: base.pitch + (HIGH_PITCH - base.pitch) * w,
    dist: base.dist + (HIGH_DIST - base.dist) * w,
  };
}

// G: 게임(st), raf/caf/now: 프레임, saved: 저장(cine), level(): 알림 정도, reduced(): 움직임 줄이기, card(city, on): 이름 카드, canStart(): 창,사진 모드 없음
export function createCinema({ G, saved, raf, caf, now, level, reduced, card, canStart = () => true, onEnd = () => {} }) {
  if (!saved.cine || typeof saved.cine !== 'object' || Array.isArray(saved.cine)) saved.cine = {};
  const S = saved.cine;
  let cur = null;
  function stop(skipped = false) {
    if (!cur) return null;
    const c = cur; cur = null;
    if (c.fid != null) caf(c.fid);
    if (c.base) { const st = G.st; st.camYaw = c.base.yaw; st.camPitch = c.base.pitch; st.camDist = c.base.dist; }
    card(c.city, false);
    onEnd(c.city, skipped);
    return { city: c.city.id, skipped };
  }
  function frame() {
    if (!cur) return;
    const t = (now() - cur.t0) / 1000;
    if (t >= (cur.base ? CINE_S : CARD_S)) { stop(false); return; }
    if (cur.base) { const p = cinePose(t, cur.base, cur.yaw0), st = G.st; st.camYaw = p.yaw; st.camPitch = p.pitch; st.camDist = p.dist; }
    cur.fid = raf(frame);
  }
  // 도착: 이번에 보여 줄지 고르고 시작. 돌려줌: 'play' | 'card' | 이유
  function arrive(city, dx, dz) {
    if (!isMetro(city)) return 'not-metro';
    if (S[city.id]) return 'seen';
    if (cur) return 'busy';
    if (level() !== 'all') return 'toasts';
    const st = G?.st;
    if (!st || st.mode !== 'walk' || !canStart()) return 'later';
    S[city.id] = now() || 1;
    const calm = !!reduced();
    cur = { city, t0: now(), fid: null, base: calm ? null : { yaw: st.camYaw, pitch: st.camPitch, dist: st.camDist }, yaw0: Math.hypot(dx - st.pos.x, dz - st.pos.z) > 60 ? yawToward(st.pos.x, st.pos.z, dx, dz) : st.camYaw };
    card(city, true);
    cur.fid = raf(frame);
    return calm ? 'card' : 'play';
  }
  return { arrive, skip: () => stop(true), stop, get active() { return cur; }, get saved() { return S; } };
}
