// Bulguksa: the golden pig in the yard of Geungnakjeon that visitors stroke for luck (put there in 2007, another small one hides behind
// the name board of the hall), and walking round the two pagodas with the palms together, three times clockwise.
import './moves.js';
import { ROUND, turned } from './core.js';
const { sin, cos, PI, hypot } = Math;

export function createPig(kit, site, ll) {
  const { G } = kit, at = { x: 0, z: 0 }; [at.x, at.z] = kit.toXZ(...ll); let closed = false, busy = null;
  function step() { if (at.y != null) return; const q = kit.place(at.x, at.z, 1.1, 12); if (!q) return; Object.assign(at, q); at.yaw = 0; at.prop = kit.props.add({ id: 'pig', kind: 'pig', redo() { if (busy) return false; kit.props.remove(this); at.y = null; }, x: q.x, y: q.y, z: q.z, yaw: at.yaw, text: ['복돼지', '쓰다듬고 복 받으세요'], back: '#5a2d1a', ink: '#f7e3a8' }); }
  async function stroke() {
    if (closed || busy?.() || at.y == null || !kit.afoot() || kit.away(at) >= 9) return;
    const here = kit.here(), current = () => !closed && here() && kit.afoot() && kit.away(at) < 9;
    const active = () => busy === current && current();
    busy = current;
    let t = 0, hit = false;
    const a = sin(at.yaw), b = cos(at.yaw), w = (x, y, z) => ({ x: at.x + x * b + z * a, y: at.y + y, z: at.z - x * a + z * b });
    const side = b * (kit.P.x - at.x) - a * (kit.P.z - at.z) < 0 ? -1 : 1, s = w(side * .62, 0, .12);
    const back = () => w(side * .03, .868, -.02 + .13 * sin(t * 4));
    function touch() {
      if (hit || !active() || kit.away(at) > 1.4 || Math.abs(kit.P.y - at.y) > 1.2) return;
      hit = true;
      kit.cue('ripple_chime', .35);
      kit.fun();
      const first = kit.done('pig', 20, 300);
      kit.say(first ? '🐷 복돼지를 쓰다듬었어요. 올해는 복이 오겠어요. +20 XP, 300원' : '🐷 복돼지를 또 쓰다듬었어요. 복은 많을수록 좋죠');
      if (first) setTimeout(() => current() && kit.say('🐗 극락전 현판 뒤에도 작은 돼지가 숨어 있대요'), 4200);
    }
    try {
      await G.hands?.do?.('use_at', back, { stand: s, facing: { x: at.x, z: at.z }, valid: active,
        palm: [0, -1, 0], fingers: [-.1, -.2, 1], hand: 'flat', hold: 2.6, move: (_, k) => { t = k; }, touch });
    } catch (error) {
      if (active()) console.warn('[visit] pig', error);
    } finally {
      if (!hit && active()) kit.say('🐷 조금 더 가까이 가서 쓰다듬어요');
      if (busy === current) busy = null;
    }
  }
  return {
    id: 'pig', icon: '🐷', name: '복돼지 쓰다듬기', hint: '무료', at, step, start: stroke,
    near(out) { if (closed || busy?.() || at.y == null) return; const d = kit.away(at); if (d < 2.6) out.push({ kind: 'visit', x: at.x, z: at.z, d, r: 2.6, icon: '🐷', label: '복돼지 쓰다듬기', run: stroke }); }, info: () => ({ x: at.x, y: at.y, z: at.z, busy: !!busy?.() }),
    dispose() { closed = true; busy = null; },
  };
}

export function createRound(kit, site, two) {
  // The pagodas stand 18.5 m apart in the model, on the line between their places on the map
  const { G, P } = kit, [a, b] = two.map(l => kit.toXZ(...l)), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = hypot(b[0] - a[0], b[1] - a[1]), T = [-1, 1].map((s, i) => ({ x: m[0] + s * 9.25 * (b[0] - a[0]) / l, z: m[1] + s * 9.25 * (b[1] - a[1]) / l, name: ['석가탑', '다보탑'][i] })), at = { x: m[0], z: m[1] }; let on = null, prayer = null;
  const close = () => T.reduce((q, t) => kit.away(t) < kit.away(q) ? t : q);
  function begin() {
    const t = close();
    if (on || !kit.afoot() || kit.st.seat || kit.away(t) > ROUND.out) return;
    const run = on = { here: kit.here(), t, sum: 0, n: 0, x: P.x - t.x, z: P.z - t.z, away: 0, told: 0, idle: 0 }; G.hands?.carry?.('palms'); kit.cue('temple_bell', .14); kit.say(`🙏 ${t.name}을 오른쪽에 두고 세 바퀴 돌아요`);
    kit.loop(dt => {
      if (on !== run) return false;
      if (!run.here() || kit.st.seat) { stop(); return false; }
      const x = P.x - t.x, z = P.z - t.z, r = hypot(x, z), d = turned(run.x, run.z, x, z); run.x = x; run.z = z; run.told -= dt; run.idle = Math.abs(d) < 1e-4 ? run.idle + dt : 0;
      if (!kit.afoot() || r > ROUND.out || run.idle > 40) { if ((run.away += dt) > 2 || !kit.afoot()) { stop(); kit.say('🙏 탑에서 멀어져 탑돌이를 마쳤어요'); return false; } return; } run.away = 0; if (r < ROUND.in || Math.abs(d) > .5) return;
      run.sum = Math.max(run.n * 2 * PI - .6, run.sum + d); if (d < 0 && run.sum <= run.n * 2 * PI - .59 && run.told <= 0) { run.told = 8; kit.say('🙏 반대쪽이에요. 탑이 오른쪽에 오게 돌아요'); }
      if (run.sum >= (run.n + 1) * 2 * PI) { run.n++; kit.cue('temple_bell', .12 + .04 * run.n); if (run.n < ROUND.turns) kit.say(run.n === 1 ? '🙏 한 바퀴 돌았어요. 두 바퀴 남았어요' : '🙏 두 바퀴 돌았어요. 한 바퀴 남았어요'); else { finish(run); return false; } }
    });
  }
  function finish(run) {
    stop();
    kit.fun();
    const first = kit.done('round:' + (run.t.name === '석가탑' ? 'seokga' : 'dabo'), ROUND.xp, ROUND.won), yaw = Math.atan2(run.t.x - P.x, run.t.z - P.z);
    let left = 3.2;
    const free = prayer = kit.hold(dt => { if (!run.here()) return false; kit.turn(yaw, dt, 5); return (left -= dt) > 0 && !(kit.moving() && left < 2.4); }); if (kit.st.seat) kit.st.seat.doing = { do: 'wish', still: true, over: false, fresh: true };
    setTimeout(() => {
      if (prayer !== free) return;
      prayer = null; free();
      if (run.here()) kit.say(`🙏 ${run.t.name} 탑돌이 세 바퀴를 마치고 소원을 빌었어요${first ? `. +${ROUND.xp} XP` : ''}`);
    }, 3200);
  }
  function stop() {
    prayer?.(); prayer = null;
    if (!on) return;
    on = null; G.hands?.carry?.(null);
  }
  return {
    id: 'round', icon: '🙏', name: '탑돌이', hint: '석가탑, 다보탑', at, start: begin,
    near(out) { if (on) return; const t = close(), d = kit.away(t); if (d < 7.5) out.push({ kind: 'visit', x: t.x, z: t.z, d, r: 7.5, low: 1, icon: '🙏', label: '탑돌이 하기', run: begin }); }, info: () => on && { name: on.t.name, n: on.n, turn: +(on.sum / 2 / PI).toFixed(2) }, towers: T, dispose: stop,
  };
}
