// What happens on the summits while a player is there: noting the climb, the prompts of the E key (name stone, a hiker's greeting, the board at a park gate),
//   the hiker who rests there, the sea of clouds. Made by index.js when a summit or a gate is near and thrown away afterwards. No panel: toasts only.
import { makeKit } from '../visit/kit.js';
import { visitor } from '../lib/visitor.js';
import { peaksNear } from './nearby.js';
import { guideAction, guideRange } from './summit-guide.js';
import { metres, xz } from './peaks.js';
import { gentle } from '../nature/hill-tops.js';
import { summit, loaded } from './tops.js';
import { GATES, reading } from './gates.js';
import { climb, onTop, next, LISTED } from './record.js';
import { told } from './facts.js';
import { resting, cloudSea, cloudMorning, cloudTop } from './season.js';
import { today, hour, wind, tempAt } from './state.js';
import { createHiker } from './hiker.js';
import { createClouds } from './clouds.js';
const { hypot, min } = Math, FAMOUS = new Set(['seorak', 'jiri', 'deogyu', 'taebaek', 'sobaek', 'mudeung', 'wolchul', 'chiak', 'hwangmae', 'sinbul']);
const gates = GATES.map(g => { const [x, z] = xz(g.lat, g.lon); return { ...g, x, z }; }), HELLO = ['수고하셨어요. 정상이에요!', '안녕하세요. 여기 앉아 쉬다 가세요.', '반갑습니다. 조심히 내려가세요.'];

// Repeat the painted distances in a readable toast, including every branch
// at a junction. The course file stores arrow distances in tenths of a km.
function courseText(site) {
  if (site.boards) {
    const ways = site.boards.map(([name, d]) => name + ' ' + (d / 10).toFixed(1) + 'km');
    if (site.tag) ways.unshift(site.tag);
    return ways.join(', ');
  }
  return site.rows.map(c => c.start + ' - ' + c.end + ' ' + (c.len / 1000).toFixed(1) + 'km').join(', ');
}

const markerRange = (m, x, y, z) => Math.abs(m.y - y) < 6 ? hypot(m.x - x, m.z - z) : Infinity;

export function createLife({ THREE, env, scene }) {
  const K = makeKit({ THREE, scene, place: { id: 'peaks' } }), G = K.G, clouds = createClouds(THREE, scene); let here = null, reached = null, hiker = null, valley = 0, fog = 0, stood = 0;
  /** the summit within r of the player, on its ground of now */
  const top = (P, r) => { let b = null, bd = r; for (const p of peaksNear(P.x, P.z, r + 260)) { const d = hypot(p.x - P.x, p.z - P.z); if (d < bd + 260 && loaded(p.x, p.z, 60)) { const t = summit(p, env.H), e = hypot(t.x - P.x, t.z - P.z); if (e < bd) { bd = e; b = { p, id: p.id, i: p.i, x: t.x, y: t.y, z: t.z }; } } } return b; };
  // Course stones follow mapped routes. The terrain maximum can be over
  // 100 m away. Match height and locality too (two peaks are called 비로봉).
  function stoneAt(t) {
    if (t.p.marked && env.markers) for (const m of env.markers.values()) {
      if (m.stone === t.p.top && Math.abs(m.elevation - t.p.ele) < 12 &&
          hypot(m.x - t.p.x, m.z - t.p.z) < 400) return m;
    }
    return t;
  }
  // A summit can stay in range through a body change or a round trip.
  // Only consecutive samples from the same visitor count towards the stay.
  let staying = null, startedDay;
  const leave = () => { staying = reached = null; stood = 0; hiker?.dispose(); hiker = here = null; };
  const name = p => p.mountain === p.top ? p.top : `${p.mountain} ${p.top}`;
  function reach(p, day) {
    reached = staying;
    const r = climb(K.kept, p.id, day); if (!r) return; K.save(); K.fun(); if (!r.first) { K.say('{name}에 다시 올랐어요. {n}번째예요.', { name: name(p), n: r.times }); return; }
    K.say(p.listed ? '{name} {m} 정상! 100대 명산 가운데 {k}곳째예요. ({k}/{all})' : '{name} {m} 정상!', { name: name(p), m: metres(p), k: r.got, all: LISTED }); K.reward(p.ele > 1000 ? 60 : 40);
    if (r.all) { K.say('섬과 서울 밖의 100대 명산을 모두 올랐어요!'); K.reward(500); }
  }
  function read(p) {
    const f = told(p), first = `${name(p)} ${metres(p)}`; K.say(first);
    if (f) return K.say(f);
    const q = next(K.kept, p.x, p.z);
    if (q) K.say('다음 산은 직선으로 {d}km예요. 지도에서 “명산 {name}”을 검색해 보세요.', { name: name(q), d: (hypot(q.x - p.x, q.z - p.z) / 1000).toFixed(1) });
  }
  return {
    get here() { return here; }, clouds, get hiker() { return hiker; }, get fog() { return fog; },
    /** twice a second */
    tick(P) {
      const t = top(P, 420); if (t?.id !== here?.id) { leave(); here = t; if (t) { valley = min(...[0, 1, 2, 3, 4, 5, 6, 7].map(i => env.H(t.x + 1800 * Math.sin(i * .785), t.z + 1800 * Math.cos(i * .785)))); if (!t.p.parts.bare) hiker = createHiker(K, t, gentle(env.H, t.x, t.z), env.free); } }
      else if (t) here = t; if (!here) { fog = 0; return; }
      const d = today(), h = hour(), W = G().weather, far = hypot(here.x - P.x, here.z - P.z), rest = resting({ hour: h, month: d.m, weekend: d.week % 6 === 0, mode: W?.mode, temp: tempAt(here.y), fame: FAMOUS.has(here.id) ? 1.2 : .7 });
      hiker?.want(rest && !env.low, d.no, far); // on low settings one person is half a millisecond a frame: the top stays empty
      if (!K.onFoot() || !onTop(P, stoneAt(here))) {
        staying = null;
        stood = 0;
      } else {
        // Restart an unfinished stay across midnight. Once credited, waiting
        // in place through a clock change must not grant another climb.
        if (!staying?.() || (stood < 4 && startedDay !== d.no)) {
          staying = visitor(K);
          startedDay = d.no;
          stood = 0;
        }
        if (stood < 4 && ++stood === 4) reach(here.p, d.no);
      }
      fog = P.y > here.y - 150 && cloudMorning(d.no, here.i, d.m) ? cloudSea({ hour: h, month: d.m, clear: (W?.mode || 'clear') === 'clear', wind: wind().ms, wet: W?.wet || 0, top: here.y }) : 0;
    },
    /** every frame while something here moves */
    step(dt) { const P = G().st.pos; hiker?.step(dt, P); if (here) clouds.step(dt, fog, P.x, cloudTop(here.y, valley), P.z, wind().to, scene.fog?.color, G().sunDir || G().env?.sunDir); else if (clouds.on) clouds.step(dt, 0, P.x, P.y - 200, P.z, [1, 0]); },
    get moving() { return !!hiker?.who || fog > 0 || clouds.on; },
    /** what the E key offers at (x, z) */
    near(x, z, out) {
      if (!K.onFoot()) return; const put = (at, d, r, icon, label, run) => out.push({ kind: 'visit', s: at, x: at.x, z: at.z, d, r, low: -1, icon, label: K.L(label), run });
      const A = hiker?.who, away = A ? hypot(A.x - x, A.z - z) : 9; if (away < 3) return put(A, away, 3, '👋', '인사하기', () => { A.meet = .01; K.say(HELLO[(A.home.age + here.i) % HELLO.length]); });
      if (here) {
        const t = here, at = stoneAt(t), d = hypot(at.x - x, at.z - z);
        if (d < 9 && Math.abs(at.y - G().st.pos.y) < 6)
          return put(at, d, 9, '⛰️', '정상석 읽기', () => read(t.p));
        // Once this visit has counted, leave the reference pin quiet.
        if (guideRange(t.p, at, x, z) && !reached?.()) {
          const ref = d < 30 ? at : t.p;
          put(ref, hypot(ref.x - x, ref.z - z), 30, '🧭', '등정 지점 안내',
            guideAction(K, t.p, () => !reached?.() && here?.p === t.p && stoneAt(here)));
        }
      }
      if (env.markers) for (const [key, m] of env.markers) {
        const y = G().st.pos.y;
        let at = m, d = markerRange(m, x, y, z);
        if (m.gate && d < 9) put(m, d, 9, '📋', '입산 안내판 보기', () => K.say(...reading(today(), hour())));
        if (!m.course) continue;
        if (d >= 6 && m.start) { at = m.start; d = markerRange(at, x, y, z); }
        if (d < 6) put(at, d, 6, at.trailMap ? '🗺️' : '🪧', at.trailMap ? '등산로 안내도' : '안내판 읽기', () => {
          const p = G().st.pos;
          if (K.onFoot() && env.markers.get(key) === m && markerRange(at, p.x, p.y, p.z) < 6) K.say(courseText(m.course));
        });
      }
    },
    dispose() { leave(); clouds.dispose(); K.clear(); },
  };
}
/** Some course boards are kilometres away from the nearest summit or park entrance. */
export function worth(x, z, r, markers) {
  if (markers) for (const m of markers.values()) {
    if (m.course && Math.abs(m.x - x) < 25 && Math.abs(m.z - z) < 25) return true;
  }
  return peaksNear(x, z, r).length > 0 || gates.some(g => hypot(g.x - x, g.z - z) < g.off + 90);
}
