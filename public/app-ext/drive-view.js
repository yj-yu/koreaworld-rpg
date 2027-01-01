// 번들 밖 모듈(public/app-ext/fleet.js 가 부름): 차 뒤 카메라의 몸짓. src/main.js updateCamera 가 fleet.view 를 읽는다.
// 밟으면 차가 앞서 나가고 세우면 다가오며, 도는 쪽을 미리 보고, 빠르거나 거친 길에서는 조금 떨린다. 크기는 모두 추정이며 어지럽지 않게 작게 둔다.
const { abs, min, max, sin, exp } = Math, clamp = (v, a, b) => max(a, min(b, v));
export function createDriveView() {
  let bump = 0, t = 0, calm = null, sx = 0, sy = 0;
  const V = {
    yaw: 0, rate: 3.2, pull: 0, fov: 65, roll: 0,
    /** 부딪힌 세기(m/s)만큼 흔들린다 */
    hit(imp) { if (imp > 1.5) bump = min(1, max(bump, imp / 16)); },
    reset() { V.pull = V.roll = bump = 0; },
    /** S: fleet-drive.js 의 상태, rough: 거친 땅 0..1 */
    step(dt, c, S, rough = 0) {
      const v = abs(c.speed || 0), k = min(1, dt * 3.4), live = !c.ai;
      calm ??= !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      V.yaw = c.yaw - (c.drift || 0) * .42 + (live ? clamp(S.r * .13, -.2, .2) * min(1, v / 8) * (c.speed < 0 ? 0 : 1) : 0);
      V.rate = 3.2 + min(1.6, v * .04);
      V.pull += ((live ? clamp(S.ax * .1, -.75, 1) : 0) + min(1.1, v * .025) - V.pull) * k;
      V.fov = 65 + clamp((v * 3.6 - 45) / 125, 0, 1) * 15 + (c.boosting ? 5 : 0);
      V.roll += ((live && !calm ? clamp(-S.ay * .0028, -.03, .03) : 0) - V.roll) * k;
      bump *= exp(-dt * 5.5); t += dt;
      const a = calm ? 0 : .012 * clamp((v - 24) / 26, 0, 1) + .03 * rough * min(1, v / 12) + .22 * bump;
      sx = a * (sin(t * 61) * .6 + sin(t * 37.3) * .4); sy = a * (sin(t * 53.7 + 1) * .6 + sin(t * 29.1) * .4);
    },
    /** 자리와 방향을 정한 카메라에 떨림과 기울기를 더한다 */
    apply(camera) {
      if (sx || sy) { camera.translateX(sx); camera.translateY(sy); }
      if (V.roll) camera.rotateZ(V.roll);
    },
  };
  return V;
}
