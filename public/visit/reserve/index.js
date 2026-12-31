// A reserve training centre as something to visit: joins the grounds, the rooms, the drone course and the squad exercise, and keeps the day (day.js).
// Every room and the exercise only open and report; the prompts at the doors, the order of the day and the record are made here.
// A plan (grounds/plan.js): { id, name, town, arena, doors: { reception, cpr, screen, range, drone } }, { x, z, yaw } in front of
// each door. drone is an open spot instead: 25 m free ahead (yaw), 6 m to each side.
import * as Day from './day.js';
import { gameDay } from '../../lib/game-day.js';
import { samePlayer, visitor } from '../../lib/visitor.js';
import { speak, bubble } from '../../street/encounters.js';

const { hypot } = Math, REACH = 2.2, NEAR = 95, FAR = 150;
const ROOMS = {
  reception: () => import('./reception.js').then(m => m.openReception),
  cpr: () => import('./cpr.js').then(m => m.openCpr),
  screen: () => import('./screen.js').then(m => m.openScreen),
  range: () => import('./range.js').then(m => m.openRange),
  drone: () => import('./drone.js').then(m => m.openDrone),
};
const GROUNDS = (K, PLAN) => import('./grounds/index.js').then(m => K.signal.aborted ? null : m.createGrounds(K, PLAN));
const EXERCISE = () => import('./miles.js').then(m => m.openMiles);

// parts.walls: () => what stops a laser and a trainee, the solid boxes of the plan [{ pts, low, top }]
export const centre = (PLAN, parts = {}) => ({
  async create(K) {
    const { rooms, exercise, grounds, walls } = { rooms: ROOMS, exercise: EXERCISE, grounds: GROUNDS, walls: () => [], ...parts };
    const ground = await grounds(K, PLAN), { arena, doors } = PLAN, voice = { x: 0, y: 0, z: 0, height: 1.7 };
    let miles = null, asked = false, busy = false, dead = false, retry = 0;
    const kept = () => Day.today(K.kept, gameDay());

    function finish(result) {
      // The room itself tells of a fail. Each later pass counts too: the best score stays, and it is announced the first time only
      const k = kept(), again = Day.passed(k, result?.id); if (!Day.record(k, result)) return;
      if (again) return K.save();
      const s = Day.SUBJECTS.find(q => q.id === result.id), rest = Day.left(k).length;
      K.save();
      K.say(rest ? '{name} 완료. 남은 과목 {n}개' : '{name} 완료. 접수처에서 퇴소할 수 있어요', { name: K.L(s.name), n: rest });
    }
    async function enter(id) {
      const no = Day.blocked(kept(), id); if (no) return K.say(no);
      if (busy) return; busy = true;
      const same = visitor(K), owns = samePlayer(K), door = doors[id];
            try {
        const open = await rooms[id](); if (!same() || !K.onFoot()) return;
        await open({ site: door, name: PLAN.name, exit: door, onDone: r => { if (!dead && owns()) finish({ ...r, id }); } });
      } catch (e) { console.warn('[reserve]', id, e); K.say('지금은 들어갈 수 없어요. 잠시 뒤에 다시 해 보세요'); }
      finally { busy = false; }
    }
    function goHome() {
      const k = kept(), r = Day.checkOut(k); if (!r) return;
      K.save(); K.reward(60 + r.score); K.say('퇴소했어요. 오늘 점수 {n}점, 지금까지 {t}번 마쳤어요', { n: r.score, t: r.times });
    }
    // The exercise is fetched near the mock town only, and given back beyond it
    async function call() {
      asked = true;
      try {
        const open = await exercise(); if (dead || !asked) return;
        const it = await open({ THREE: K.THREE, scene: K.scene, coll: K.G().streamer.collider, arena, walls: walls(), toast: K.say,
          sayAt: (x, y, z, text) => { Object.assign(voice, { x, y, z }); speak(voice, K.L(text), 4); }, onDone: r => { if (!dead) finish(Day.fromMiles(r)); } });
        if (dead || !asked) it?.close?.(); else miles = it;
      } catch (e) { console.warn('[reserve] miles', e); asked = false; retry = performance.now() + 15000; }
    }
    function letGo() { asked = false; const m = miles; miles = null; m?.close?.(); }

    return {
      destination() {
        if (dead || busy || miles?.busy || !K.onFoot()) return null;
        const k = kept(), p = K.G().st.pos;
        if (k.out) return null;
        // Reception first, then the nearest unfinished exercise, in any order.
        let best, d = Infinity;
        for (const s of Day.left(k)) {
          if (Day.blocked(k, s.id)) continue;
          const q = s.id === 'miles' ? arena.desk : doors[s.id];
          if (!q) continue;
          const gap = hypot(q.x - p.x, q.z - p.z);
          if (gap < d) { best = s; d = gap; }
        }
        if (best?.id === 'miles') {
          const { x, z } = arena.desk, out = [];
          miles?.near(x, z, out);
          return { x, z, r: out[0]?.r ?? REACH, label: out[0]?.label ?? K.L('마일즈 장비 받기') };
        }
        const { x, z } = doors[best?.id ?? 'reception'];
        return { x, z, r: REACH, label: K.L(best?.name ?? '퇴소하기') };
      },
      near(x, z, out) {
        const k = kept(), at = (id, q, icon, label, run) => { const d = hypot(q.x - x, q.z - z); if (d < REACH) out.push({ kind: 'visit', s: q, x: q.x, z: q.z, d, r: REACH, low: -1, icon, label: K.L(label), run }); };
        for (const id in rooms) {
          const door = doors[id]; if (!door) continue;
          const s = Day.SUBJECTS.find(q => q.id === id);
          if (id === 'reception' && !k.out && !Day.left(k).length) at(id, door, '🏁', '퇴소하기', goHome);
          else at(id, door, s.icon, Day.blocked(k, id) || s.name, () => enter(id));
        }
        const no = Day.blocked(k, 'miles');
        if (no && !miles?.busy) at('miles', arena.desk, '🏘️', no, () => K.say(no)); else miles?.near?.(x, z, out);
      },
      step(dt) {
        const P = K.G().st.pos, d = hypot(P.x - arena.x, P.z - arena.z);
        if (d < NEAR && !asked && performance.now() >= retry) call(); else if (d > FAR && asked) letGo();
        ground?.step?.(dt); miles?.step?.(dt, P); bubble(voice, dt);
      },
      dispose() { if (dead) return; dead = true; letGo(); voice.el?.remove(); voice.el = null; ground?.dispose?.(); },
    };
  },
});
