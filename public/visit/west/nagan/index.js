// Naganeupseong, a walled village where people live: from October to December the roofs get new straw. Each day another house near the south gate: two weave
// on the ground, one carries, two lay the mats row by row from the eaves up, as far as the hour. The player weaves a mat, a handful at every press of E, and
// hands it up. In the other months the same place teaches straw rope. Rules and sources: rules.js, shapes: build.js.
import * as R from './rules.js';
import { BOARDS, build } from './build.js';
import { createPlace } from '../kit/place.js';

export function create(K) {
  let roof = null, side = 1, top = 0, spots = null, mat = null, own = 0, lift = null, clock = 0, made = false, shown = -1;
  // A mat in progress belongs to the roof on which it was started.
  const built = K.kst(), builtDay = Math.floor(+built / 864e5);
  const house = R.houseOf(built), G = K.G;
  const month = () => built.getUTCMonth() + 1, season = () => R.inSeason(month()), working = () => season() && K.hour() >= R.WORK[0] && K.hour() < R.WORK[1];
  const open = () => { const [a, b] = R.openHours(month()), h = K.hour(); return h >= a && h < b; }, now = () => performance.now() / 1000;

  /** the building of the streamed map over this footprint: its eaves carry the roof */
  function find() {
    roof ||= R.roofOf(R.HOUSES[house]); const c = G().streamer?.collider, list = c?.byChunk?.get(`${Math.floor(roof.x / 500)},${Math.floor(roof.z / 500)}`) || []; const b = list.find(q => q.k === 2 && roof.x > q.x0 && roof.x < q.x1 && roof.z > q.z0 && roof.z < q.z1); if (!b) return false;
    top = b.top + .02; const free = s => { const [x, z] = R.over(roof, 0, s * (roof.B + 1.9)); return list.every(q => q === b || x < q.x0 - 2 || x > q.x1 + 2 || z < q.z0 - 2 || z > q.z1 + 2); }; side = free(1) ? 1 : -1; return true;
  }
  function crew(c) {
    const { people } = c, on = working(), want = on ? 5 : open() ? 1 : 0; if (people.list.length === want) return; people.clear(); if (!want) return;
    const [mx, mz] = spots.mat, face = roof.yaw + (side > 0 ? Math.PI : 0), along = u => [mx + Math.cos(roof.yaw) * u, mz - Math.sin(roof.yaw) * u];
    const sit = (id, u, age, sex) => { const [x, z] = along(u); return people.add({ id, x, z, yaw: face, age, sex, seat: .14, task: 'prep', taskY: .28, level: spots.y + .03 }); }; sit('nagan-a', -1.05, 71, '남자'); if (!on) return;
    sit('nagan-b', 1.35, 66, '여자'); const up = (id, u, v, age) => { const [x, z] = R.over(roof, u, side * v); return people.add({ id, x, z, yaw: face, age, sex: '남자', task: 'prep', taskY: .55, level: top + R.roofHeight(roof, u, v) + .14 }); };
    const v = Math.max(.7, roof.B * (1 - (rows() + .8) / R.ROWS)); up('nagan-c', -1.4, v, 58); up('nagan-d', 1.3, v, 63); const [hx, hz] = spots.heap, porter = people.add({ id: 'nagan-e', x: hx, z: hz, yaw: face, age: 52, sex: '남자' }), [lx, lz] = spots.ladder, away = side * 1.1;
    const s = Math.sin(roof.yaw), k = Math.cos(roof.yaw), there = [lx + s * away, lz + k * away], back = [hx + s * away * 1.6, hz + k * away * 1.6], round = to => people.walk(porter, [to], () => { porter.pause = 3; porter.next = to === there ? back : there; }); porter.round = round; round(there);
  }
  const rows = () => (season() ? Math.min(R.ROWS, R.rowsAt(K.hour()) + own) : 0);
  function lay(c) { const n = rows(); if (n === shown) return; shown = n; for (let i = 0; i < R.ROWS; i++) if (i < n) c.stage.put('row' + i, roof.x, top, roof.z, roof.yaw); else c.stage.hide('row' + i); c.people.clear(); crew(c); }
  const place = u => [spots.mat[0] + Math.cos(roof.yaw) * u, spots.mat[1] - Math.sin(roof.yaw) * u];

  function handful(c) {
    if (!mat) { mat = R.createMat(); G().hands?.react('pick_up', { seconds: .8 }); }
    const got = mat.add(now()), [x, z] = place(0); if (got === 'soon') { K.say('짚을 새끼로 묶고 나서 다음 줌을 대세요'); return; } c.sounds.straw(x, z); if (mat.n > 1) G().hands?.react('prep', { seconds: .4, arg: { height: .5 } });
    if (got !== 'done') { if (mat.n === 1) K.say(season() ? '볏짚 한 줌을 댔어요. 고르게 열두 줌을 이으면 이엉 한 장이에요' : '짚 한 줌을 비볐어요. 고르게 이으면 새끼줄이 돼요'); return; }
    const g = R.grade(mat.tight); made = season(); c.sounds.thud(x, z, .2); c.acts.done('mats', 50, 8 + g * 6); K.say(season() ? ['이엉이 조금 성글어요. 그래도 비는 막겠으니 올려 주세요', '이엉 한 장을 엮었어요. 지붕으로 올려 주세요', '촘촘한 이엉이에요! 지붕으로 올려 주세요'][g] : '새끼줄 한 발을 꼬았어요'); mat = null; if (!made) c.stage.hide('mat');
  }
  const send = c => c.acts.only(async () => { const [x, z] = place(0); if (!await c.acts.touch({ x, y: spots.y + .3, z }, { name: 'pick_up', hold: .4 })) return; made = false; c.stage.hide('roll'); lift = { t: 0, from: [x, spots.y + 1.2, z] }; });
  function flying(c, dt) {
    if (!lift) return; lift.t += dt / 1.1; const t = Math.min(1, lift.t), v = Math.max(.6, roof.B * (1 - (rows() + .5) / R.ROWS)), [x, z] = R.over(roof, 0, side * v), y = top + R.roofHeight(roof, 0, v) + .3, a = lift.from;
    c.stage.put('lift', a[0] + (x - a[0]) * t, a[1] + (y - a[1]) * t + 1.3 * Math.sin(Math.PI * t), a[2] + (z - a[2]) * t, roof.yaw, t * 5); if (t < 1) return;
    lift = null; c.stage.hide('lift'); c.sounds.straw(x, z, .3); own++; lay(c); c.acts.done('rows', 60, 15); const who = c.people.list.find(q => q.id === 'nagan-c'); if (who) c.people.tell(who, K.L('고맙소! 이 줄은 자네 이엉이네.'), 4); else K.say('이엉 한 줄이 지붕에 올라갔어요');
  }
  const visit = createPlace(K, 'nagan', {
    boards: BOARDS, centre: () => [R.roofOf(R.HOUSES[house]).x, R.roofOf(R.HOUSES[house]).z], ready: find,
    build(c) { spots = c.spots = build(c, roof, side, top); Object.assign(c, { roof, top, side }); },
    slow(c) { lay(c); crew(c); if (mat && c.acts.away({ x: spots.mat[0], z: spots.mat[1] }, 4)) { mat = null; c.stage.hide('mat'); } },
    step(c, dt) {
      clock += dt; flying(c, dt); for (const q of c.people.list) if (q.pause > 0 && (q.pause -= dt) <= 0) q.round(q.next);
      const [x, z] = place(-.55); if (mat) c.stage.put('mat', x, spots.y + .03, z, roof.yaw, 0, 0, [mat.n / R.HANDFULS * 1.7, 1, 1]); else if (made) { c.stage.hide('mat'); const [a, b] = place(.2); c.stage.put('roll', a, spots.y + .26, b, roof.yaw); }
      if (working()) { const [a, b] = place(-1.5); c.stage.put('mat2', a, spots.y + .03, b + .02, roof.yaw, 0, 0, [.15 + clock / 40 % 1 * .8, 1, 1]); } else c.stage.hide('mat2');
    },
    target() { return { x: spots.mat[0], z: spots.mat[1] }; },
    near(c, x, z, out) {
      if (!K.onFoot() || lift) return; const spot = { x: spots.mat[0], z: spots.mat[1] };
      if (made) c.acts.offer(out, x, z, 'send', spot, '🌾', '엮은 이엉 지붕으로 올리기', send(c), { r: 2.4 });
      else if (open()) c.acts.offer(out, x, z, 'weave', spot, '🌾', mat ? '볏짚 한 줌 잇기 {n}/{m}' : season() ? '이엉 엮어 보기' : '새끼 꼬아 보기', () => handful(c), { r: 2.4, slots: { n: mat?.n ?? 0, m: R.HANDFULS } });
      else c.acts.offer(out, x, z, 'shut', spot, '🌾', '이엉 엮는 곳', () => K.say('오늘 일은 끝났어요. {h}시부터 볼 수 있어요', { h: R.openHours(month())[0] === 9 ? '9' : '8:30' }), { r: 2.4 });
    },
  });
  visit.needsRefresh = () => !visit.c.acts.busy && !mat && !made && !lift && Math.floor(+K.kst() / 864e5) !== builtDay;
  return visit;
}
