// Waiting for the sun with other people. The clock of the game runs through the last minutes of the night in half a minute, so what
// comes up is the real sun of today at its real place on the horizon (sun-core.js, environment.js). A wish can be made as it rises.
import { byHand } from './kit.js';
import { RISE, riseClock, riseBearing, waitTill } from './core.js';
import { sunTimes, kstDate, hhmm } from '../sun-core.js';
const { sin, cos, PI, min, max, atan2 } = Math, pick = a => a[Math.random() * a.length | 0];
const WAIT = ['조금만 있으면 뜨겠다', '아우 추워, 손 시려', '저기 하늘 색 좀 봐', '핫팩 하나 줄까?', '새벽에 나오길 잘했다'], UP = ['뜬다, 뜬다!', '와, 올라온다!', '너무 예쁘다!', '올해도 건강하게 해 주세요', '사진 찍어, 빨리!'], GREY = ['구름에 가렸네', '그래도 하늘은 밝아졌다', '다음에 또 오자'];

export function createSunrise(kit, site, ll) {
  const { G, P, st } = kit, at = { x: 0, z: 0 }, [y, m, dd] = kstDate(), T = sunTimes(ll[0], ll[1], y, m, dd), day = (Date.UTC(y, m - 1, dd) - Date.UTC(y, 0, 1)) / 864e5 + 1, b = riseBearing(ll[0], day) * PI / 180, yaw = atan2(sin(b), -cos(b)), cam = -b; let on = null;
  [at.x, at.z] = kit.toXZ(ll[0], ll[1]); const x0 = at.x, z0 = at.z;
  const spot = () => at.y != null ? at : (o => Object.assign(at, o && (kit.place(o.x, o.z, 1, 9) || kit.place(x0, z0, 1)) || {}))(kit.lookout(x0, z0, b));
  const clear = () => !['rain', 'snow'].includes(G.weather?.mode);
  async function crowd(run) {
    const seats = [[-2.6, .6], [2.4, .9], [-4.3, -1.2], [4.4, -.7]]; for (const [s, f] of seats) {
      if (on !== run) return; const x = P.x + cos(yaw) * -s + sin(yaw) * f, z = P.z + sin(yaw) * s + cos(yaw) * f, q = kit.place(x, z, .4, 3); if (!q || Math.abs(q.y - P.y) > 2.5) continue; const A = await kit.person({ ...q, yaw }); if (!A) continue; if (on !== run) { kit.send(A); return; }
      A.face = { yaw }; A.home = q; run.people.push(A); kit.act(A, 'warm', { key: 'wait', seconds: 1e9 });
    }
  }
  const current = run => run.here() && kit.afoot() && st.seat === run.seat && kit.away(at) < 9 && G.online?.hour == null;
  function begin() {
    if (on || G.online?.hour != null) { if (!on) kit.say('🌅 함께하기에서는 시간이 실제와 같이 흘러 기다리기를 할 수 없어요'); return; }
    if (st.seat || !kit.afoot() || kit.away(at) >= 9) return;
    const run = on = { here: kit.here(), u: 0, people: [], up: false, wish: false, talk: 1.5, set: 0 }; const left = waitTill(T.rise, G.clockH?.() ?? 5); kit.say(left > 30 && left < 1380 ? `🌅 새벽까지 기다렸어요. 오늘 해는 ${hhmm(T.rise)}에 떠요` : `🌅 곧 해가 떠요. 오늘 해는 ${hhmm(T.rise)}에 떠요`);
    G.setClockH?.(riseClock(T.rise, 0)); G.env.applyTod(3); G.setClockH?.(riseClock(T.rise, 0)); G.env.applyTod(3); void crowd(run); let y0 = st.camYaw, p0 = st.camPitch, k = 0; run.set = 0;
    const free = kit.hold(dt => { if (kit.moving() && run.u > .02) { stop(); return false; } kit.turn(yaw, dt, 3); return on === run; }); run.free = free; run.seat = st.seat;
    kit.loop(dt => {
      if (on !== run) return false;
      if (!current(run)) { stop(); return false; }
      run.u = min(1.25, run.u + dt / RISE.seconds); k = min(1, k + dt / 2.5); const e = k * k * (3 - 2 * k), dy = atan2(sin(cam - y0), cos(cam - y0)); if (k < 1) { st.camYaw = y0 + dy * e; st.camPitch = p0 + (.02 - p0) * e; }
      if (run.u <= 1 && (run.set -= dt) <= 0) { run.set = .25; G.setClockH?.(riseClock(T.rise, run.u)); if ((run.sky = (run.sky || 0) + 1) % 8 === 0) G.env.applyTod(3); }
      if ((run.talk -= dt) <= 0 && run.people.length) { run.talk = run.up ? 2.2 : 4.6; kit.speak(pick(run.people), pick(!run.up ? WAIT : clear() ? UP : GREY)); }
      if (!run.up && run.u > .68) { run.up = true; run.talk = .1; kit.cue('ripple_chime', .4); run.people.forEach((A, i) => { kit.stopAct(A, 'warm'); setTimeout(() => A.d && kit.act(A, ['photo', 'cheer', 'point', 'clap'][i % 4], { seconds: i % 4 ? 3 : 9 }), 300 + i * 500); }); if (!clear()) kit.say('☁️ 구름이 많아 해는 안 보이지만 날이 밝았어요'); else kit.say(byHand('🌅 해가 올라와요. F를 눌러 소원을 빌어요', '🌅 해가 올라와요. 단추를 눌러 소원을 빌어요')); }
      if (run.wish && (run.wishT -= dt) <= 0) finish(run); else if (run.u >= 1.25) finish(run);
    });
  }
  function wish() { const run = on; if (!run?.up || run.wish || !current(run)) return; run.wish = true; run.wishT = 4.2; run.free(); run.free = kit.hold(dt => { kit.turn(yaw, dt, 3); return on === run && !(kit.moving() && run.wishT < 3.4); }); run.seat = st.seat; st.seat.doing = { do: 'wish', still: true, over: false, fresh: true }; kit.cue('temple_bell', .12); }
  function finish(run) {
    kit.fun();
    const w = run.wish, first = kit.done('sun:' + site.id, 40, 1500); if (w) kit.done('wish:' + site.id, 10, 0); kit.say(`🌅 ${site.name} 해돋이를 봤어요${w ? '. 소원도 빌었어요' : ''}!${first ? ' +40 XP, 1,500원' : ''}`); kit.cue('reward', .4); stop();
  }
  function stop() { const run = on; if (!run) return; on = null; run.free?.(); for (const A of run.people) { kit.stopAct(A); setTimeout(() => A.d && kit.send(A), 3000 + Math.random() * 6000); } }
  return {
    id: 'sunrise', icon: '🌅', name: '해돋이 기다리기', hint: `오늘 해 뜨는 시각 ${T ? hhmm(T.rise) : ''}`, at, start: begin,
    step() { if (at.y == null) { const q = spot(); if (q.y != null && !at.on) { at.on = kit.props.add({ id: 'sun-' + site.id, kind: 'board', redo() { if (on) return false; kit.props.remove(this); at.y = null; at.on = null; }, x: q.x + sin(yaw + 1.75) * 3.6, y: 0, z: q.z + cos(yaw + 1.75) * 3.6, yaw: yaw + PI, text: ['해돋이 자리', `오늘 해 뜸 ${hhmm(T.rise)}`] }); at.on.y = G.surfaceAt(at.on.x, at.on.z, q.y + 2, 2.8); } } },
    near(out) { if (on) { if (on.up && !on.wish) out.push({ kind: 'visit', x: P.x, z: P.z, d: -1, r: 2, low: -2, icon: '🙏', label: '소원 빌기', run: wish }); return; } const d = kit.away(at); if (at.y != null && d < 7) out.push({ kind: 'visit', x: at.x, z: at.z, d, r: 7, icon: '🌅', label: '해돋이 기다리기', run: begin }); },
    info: () => on && { u: +on.u.toFixed(2), people: on.people.length, up: on.up }, dispose() { stop(); },
  };
}
