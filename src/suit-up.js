// 스카이 슈트 변신 시네마틱(약 2초): 다리, 팔, 몸통, 바이저 순서로 슈트 부품이 사방에서 날아와 몸에 철컥 붙고, 카메라가 가까이서 돌며, 끝나면 이륙.
// 아무 키나 클릭으로 건너뛴다. 부품은 슈트 모델의 기존 메시를 그대로 움직이므로 새 지오메트리나 draw call이 없다.
const { min: Mn, random: Rn, sin: Ms, cos: Mc, PI } = Math;
const DUR = 2.1;

export function createSuitUp() {
  let on = false, t = 0, suit = null, host = null, done = null, parts = [], ac = null;
  const clink = k => {
    const AC = window.AudioContext; if (!AC) return;
    try {
      const c = ac ||= globalThis.__koopAC ||= new AC(); if (c.state !== 'running') return void c.resume?.();
      const o = c.createOscillator(), g = c.createGain(), n = c.currentTime;
      o.type = 'square'; o.frequency.setValueAtTime(1400 + k * 160, n); o.frequency.exponentialRampToValueAtTime(380, n + .09);
      g.gain.setValueAtTime(.09, n); g.gain.exponentialRampToValueAtTime(.001, n + .14); o.connect(g).connect(c.destination); o.start(n); o.stop(n + .15);
    } catch {}
  };
  function finish() {
    for (const p of parts) { p.o.position.copy(p.p); p.o.quaternion.copy(p.q); p.o.visible = true; }
    on = false; host.visible = true; const f = done; done = null; f?.(); // 이어서 main의 suitUp(true)가 사람 모델을 장면에서 뺀다
  }
  return {
    get on() { return on; },
    // s: 슈트 그룹, h: 지금 사람 모델, P, yaw: 서 있는 자리, cb: 끝나면 이륙
    start(s, h, scene, P, yaw, cb) {
      suit = s; host = h; done = cb; on = true; t = 0;
      const u = s.userData; for (const l of [u.la, u.ra, u.ll, u.rl]) l.rotation.set(0, 0, 0);
      suit.position.copy(P); suit.rotation.set(0, yaw, 0); suit.visible = true; scene.add(suit);
      // 날아오는 순서: 다리 둘, 팔 둘, 몸통(머리 포함), 발광 바이저
      const ord = [u.ll, u.rl, u.la, u.ra, suit.children[0], suit.children[1]];
      parts = ord.map((o, i) => {
        const a = Rn() * PI * 2, d = 5 + Rn() * 3, up = i > 3 ? 2.5 : (Rn() - .3) * 3;
        return { o, p: o.position.clone(), q: o.quaternion.clone(), t0: .15 + i * .24, s: [Mc(a) * d, up, Ms(a) * d], r: [Rn() * 6, Rn() * 6, Rn() * 6], hit: false };
      });
      for (const p of parts) p.o.visible = false;
      for (const f of u.flames) f.visible = false;
    },
    skip() { if (on) finish(); },
    // 매 프레임(실제 시간 dt). 카메라 인자 st: camYaw, camPitch, camDist를 직접 돌린다.
    update(dt, st) {
      if (!on) return;
      t += dt;
      st.camDist += (3.6 - st.camDist) * Mn(1, dt * 4); st.camPitch += (.08 - st.camPitch) * Mn(1, dt * 3); st.camYaw += dt * 1.7;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i], k = (t - p.t0) / .42;
        if (k <= 0) continue;
        p.o.visible = true;
        if (k >= 1) { if (!p.hit) { p.hit = true; p.o.position.copy(p.p); p.o.quaternion.copy(p.q); clink(i); } continue; }
        const e = 1 - k * k * k, s = p.s; // 처음엔 빠르게 끌려오다 마지막에 꽂히듯
        p.o.position.set(p.p.x + s[0] * e, p.p.y + s[1] * e, p.p.z + s[2] * e);
        p.o.rotation.set(p.r[0] * e, p.r[1] * e, p.r[2] * e);
      }
      if (t > 1.55) host.visible = false;
      if (t >= DUR) finish();
    },
  };
}
