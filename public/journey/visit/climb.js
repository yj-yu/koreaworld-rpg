// The stairway to see the stars (별 보러 가는 계단) of Gamcheon: 148 steep steps. Those who carried water and loads up here saw stars before
// their eyes at the top, that is one story of the name. The stairs themselves are drawn by props-ext/gamcheon.js; here is the climb and its time.
import { CLIMB, along } from './core.js';
import { STAIRS } from './sites.js';

export function createClimb(kit, site, id) {
  const { G, P } = kit, S = STAIRS[id], at = { x: S.line[0][0], z: S.line[0][1] }; let line = null, on = null;
  // which end is the foot is known once the ground is there
  function step() { if (line) return; const [a, b] = [S.line[0], S.line.at(-1)], h = [G.heightAt(...a), G.heightAt(...b)]; if (!h.every(Number.isFinite) || Math.abs(h[0] - h[1]) < 4) return; line = h[0] < h[1] ? S.line : [...S.line].reverse(); [at.x, at.z] = line[0]; at.y = Math.min(...h); }
  function begin() {
    if (on || !line || !kit.afoot() || kit.away(at) >= 9) return;
    const run = on = { here: kit.here(), t: 0, u: 0, said: 0, off: 0 }; kit.cue('switch', .4); kit.say(`🪜 ${CLIMB.steps}칸이에요. 끝까지 올라가요`);
    kit.loop(dt => {
      if (on !== run) return false;
      if (!run.here() || !kit.afoot()) { on = null; return false; }
      run.t += dt; const q = along(line, P.x, P.z), n = Math.min(CLIMB.steps, Math.round(q.u * CLIMB.steps)); run.u = q.u;
      if (q.d > CLIMB.off || run.t > 600) { if ((run.off += dt) > 1.5 || run.t > 600) { on = null; kit.say('🪜 계단에서 벗어났어요. 아래에서 다시 오를 수 있어요'); return false; } } else run.off = 0;
      for (const m of [50, 100]) if (n >= m && run.said < m) { run.said = m; kit.say(m === 50 ? '🪜 50칸! 숨이 차기 시작해요' : '🪜 100칸! 조금만 더'); }
      if (q.d < 3 && q.u > .985) { finish(run); return false; }
    });
  }
  function finish(run) {
    on = null;
    kit.fun();
    const s = Math.max(1, Math.round(run.t)), first = kit.done('climb:' + id, CLIMB.xp, CLIMB.won), rec = kit.best('climb:' + id, 1000 - s), h = G.clockH?.() ?? 12, dark = h >= 19 || h < 5; kit.cue('ripple_chime', .4);
    kit.say(`${dark ? '🌟' : '💫'} ${CLIMB.steps}칸을 ${s}초에 올랐어요${first ? `. +${CLIMB.xp} XP, ${CLIMB.won}원` : rec ? '. 새 기록!' : ''}`); setTimeout(() => G.hands?.react?.('breathe', { seconds: 3.5 }), 300);
    setTimeout(() => run.here() && kit.say(dark ? '🌟 숨을 고르고 고개를 들면 하늘에 별이 있어요' : '💫 짐을 지고 오르면 눈앞에 별이 보인다고 붙은 이름이래요'), 3600);
  }
  return {
    id: 'climb', icon: '🪜', name: S.name, get hint() { const b = kit.bestOf('climb:' + id); return b ? `최고 기록 ${1000 - b}초` : `${CLIMB.steps}칸`; }, at, step, start: begin,
    near(out) { if (on || at.y == null) return; const d = kit.away(at); if (d < 3.5) out.push({ kind: 'visit', x: at.x, z: at.z, d, r: 3.5, icon: '🪜', label: `계단 ${CLIMB.steps}칸 오르기`, run: begin }); },
    info: () => ({ foot: line?.[0], on: on && { t: +on.t.toFixed(1), u: +on.u.toFixed(3) } }), dispose() { on = null; },
  };
}
