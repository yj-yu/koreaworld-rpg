// 스카이 슈트 변신 시네마틱(약 2초): 다리, 팔, 몸통, 바이저 순서로 슈트 부품이 사방에서 날아와 몸에 철컥 붙고, 카메라가 가까이서 돌며, 끝나면 이륙.
// 아무 키나 클릭으로 건너뛴다. 부품은 슈트 모델의 기존 메시를 그대로 움직이므로 새 지오메트리나 draw call이 없다.
const { min: Mn, sin: Ms, cos: Mc, atan2 } = Math;
const DUR = 2.1;
const smooth = x => x * x * (3 - 2 * x);
// 시작 시간, 좌우, 높이, 앞뒤, 선회각. 장갑은 제 쪽 어깨와 발목으로,
// 추진기는 등 뒤에서 접근한다. 조명 메시에는 흉갑과 등 표시등도 함께 들어 있다.
const tracks = [
  [0, -3.4, 1.05, -2, -.55], [.14, 3.4, 1.05, -2, .55],
  [.43, -3.9, 1.7, .6, .78], [.57, 3.9, 1.7, .6, -.78],
  [.94, 0, 1.85, -3.3, 0],
];

// public/avatar/look.js의 기준 키와 체형 표. 첫 비행 때 꾸미기 모듈을 불러오지 않는다.
const widths = [.88, .94, 1, 1.08, 1.18];
const step = k => Number.isInteger(k) && Math.abs(k) <= 2 ? k : 0;

export function createSuitUp(profile) {
  // 기본 남성은 원래 모델 그대로. 장갑과 헬멧 여유를 유지하고 아주 작거나 큰
  // 시민은 조종 시야와 지면 간격을 감안해 외형만 제한한다. 발바닥이 그룹의 원점이다.
  function fit(s) {
    const p = profile?.(), h = p?.heightM;
    const height = Number.isFinite(h) && h >= .8 && h <= 2.3 ? h
      : (p?.body === 'f' ? 1.61 : 1.74) * (1 + step(p?.ht) * .04);
    const y = Math.max(.78, Mn(1.2, height / 1.74));
    const w = Math.max(.75, Mn(1.32, y * widths[step(p?.bw) + 2]));
    s.scale.set(w, y, w);
  }
  let on = false, t = 0, suit = null, host = null, done = null, parts = [];
  let view, facing, lamps, pull = 1, nearDist;
  const clink = k => {
    if (globalThis.__koopSfx?.cue?.('suit_clink', k < 4 ? .3 : .6, undefined, undefined, { own: true, rate: 1 + k * .04 })) return; // 녹음(public/sfx), 없으면 아래 합성음
    if (window.AudioContext) import(/* @vite-ignore */ new URL('lib/clink.js', document.baseURI).href).then(m => m.clink(k)).catch(() => {});
  };
  function finish() {
    for (const p of parts) { p.o.position.copy(p.p); p.o.quaternion.copy(p.q); p.o.visible = true; }
    lamps.visible = true; on = false; host.visible = true; const f = done; done = null; f?.(); // 이어서 main의 suitUp(true)가 사람 모델을 장면에서 뺀다
  }
  return {
    fit,
    get focusY() {
      if (!on && pull >= 1) return 1.6;
      const h = 1.03 * suit.scale.y;
      return on ? h : h + (1.6 - h) * smooth(pull);
    },
    // 이륙할 때 바로 원거리 시점으로 튀지 않도록 실제 카메라만 뒤로 당긴다.
    launch(dist) { pull = 0; nearDist = dist; },
    distance(st, dt) {
      if (st.mode !== 'fly') pull = 1;
      if (pull >= 1) return st.camDist;
      pull = Mn(1, pull + dt / .46);
      return nearDist + (st.camDist - nearDist) * smooth(pull);
    },
    get on() { return on; },
    // s: 슈트 그룹, h: 지금 사람 모델, P, yaw: 서 있는 자리, cb: 끝나면 이륙
    start(s, h, scene, P, yaw, cb) {
      fit(s);
      suit = s; host = h; done = cb; on = true; t = 0;
      const u = s.userData; for (const l of [u.la, u.ra, u.ll, u.rl]) l.rotation.set(0, 0, 0);
      suit.position.copy(P); suit.rotation.set(0, yaw, 0); suit.visible = true; scene.add(suit);
      view = null; facing = yaw;
      lamps = suit.children[1]; lamps.visible = false;
      parts = [u.ll, u.rl, u.la, u.ra, suit.children[0]].map((o, i) => ({
        o, p: o.position.clone(), q: o.quaternion.clone(), track: tracks[i], hit: false,
      }));
      for (const p of parts) p.o.visible = false;
      for (const f of u.flames) f.visible = false;
      u.light.intensity = 0; // 직전 비행의 점광원이 조립 전에 켜지지 않도록 한다.
    },
    skip() { if (on) finish(); },
    // 매 프레임(실제 시간 dt). 카메라 인자 st: camYaw, camPitch, camDist를 직접 돌린다.
    update(dt, st) {
      if (!on) return;
      t += dt;
      if (!view) {
        const d = facing - st.camYaw;
        view = { yaw: st.camYaw, turn: atan2(Ms(d), Mc(d)), pitch: st.camPitch, dist: st.camDist };
      }
      // 프레임 속도와 관계없이 얼굴 쪽으로 돌아와 잠금 순간에 멈춘다.
      const a = smooth(Mn(1, t / 1.8)), b = smooth(Mn(1, t / 1.55));
      st.camYaw = view.yaw + (view.turn - Math.sign(view.turn || 1) * .34) * a;
      st.camPitch = view.pitch * (1 - b) + .035 * b;
      st.camDist = view.dist * (1 - b) + b * (2.65 * suit.scale.y + .42 * (1 - a));
      // 달리던 자세와 옷의 폭이 달라도 살이 비치지 않게 양옆에서 대기했다가
      // 몸통을 잠그는 마지막 0.16초 동안 네 부품을 함께 닫는다.
      const open = 1 - smooth(Mn(1, Math.max(0, (t - 1.4) / .16)));
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i], [start, x, y, z, twist] = p.track, k = (t - start) / .62;
        if (k <= 0) continue;
        const side = Math.sign(x), gap = side * open * (i < 2 ? .32 : .34);
        p.o.visible = true;
        if (k >= 1) {
          if (!p.hit) {
            p.hit = true; p.o.position.copy(p.p); p.o.quaternion.copy(p.q); clink(i);
          }
          p.o.position.x = p.p.x + gap;
          if (i === 4 && host !== suit) host.visible = false;
          continue;
        }
        // 큰 원호로 감속한 뒤 마지막 12cm는 회전 없이 곧게 체결한다.
        const u = 1 - Mn(1, k / .8), approach = u * u;
        const latch = 1 - smooth(Math.max(0, (k - .8) * 5));
        const arc = 4 * u * (1 - u);
        p.o.position.set(p.p.x + gap + x * approach + side * .12 * latch,
          p.p.y + y * approach + .24 * arc,
          p.p.z + z * approach + (side ? .46 * arc : -.12 * latch));
        p.o.rotation.set(-.32 * approach, twist * approach, side * .42 * approach);
      }
      if (t >= 1.72 && !lamps.visible) { lamps.visible = true; clink(5); }
      if (t >= DUR) finish();
    },
  };
}
