// The square between the Bank of Korea museum, the Seoul central post office and the Shinsegae main store: the big curved screen on the
// store, its evening show, the places to watch it from and a picture to take at the right second.
//   Screen, hours and sources: shinsegae-square-show.js. Myeongdong Cathedral, 600 m to the east, is a site of its own (shinsegae-square-cathedral.js).
//   Draws: the screen and one mesh for everything else.
// The fountain: installed in 1978, taken down in late September 2026 for the East Gate Plaza of Dream Forest; the site is levelled into a
//   temporary plaza by the end of 2026 and holds 7,000 people instead of 2,300 (https://biz.heraldcorp.com/article/10888756,
//   https://www.koreatimes.co.kr/lifestyle/people-events/20260916/seoul-to-replace-historic-bank-of-korea-fountain-with-7000-capacity-plaza).
//   Here the plaza is level already, as planned for the end of the year; a plate tells the story of the fountain.
// Estimates (추정): where benches, boards, the photo spot and the light tree stand, and how many people watch.
import { along, audience, createScreen, HIGH, LINE, LONG, MID, PEAKS, SHOWS, screenAt, seasonOf, shutter } from './shinsegae-square-show.js';
import { gatherPeople, slices, today } from './shinsegae-square-people.js';
const { min, max, sin, cos, hypot, PI, floor } = Math;
const LOW = 5.7, STORE = [37.560957, 126.981156, -.066];
const PHOTO = [331, 566], TREE = [249, 580], PLATE = [257.6, 575.6], BENCH = [[262.5, 579.2], [270, 579.6]], BOARDS = [[327.6, 559.8, .9], [277.5, 555.4, .3]];
// Melodies as [half tones over middle C, beats]: Silent Night (F. X. Gruber, 1818) in winter, the folk song Arirang otherwise. Both are free of rights.
const NIGHT = [7, 1.5, 9, .5, 7, 1, 4, 3, 7, 1.5, 9, .5, 7, 1, 4, 3, 14, 2, 14, 1, 11, 3, 12, 2, 12, 1, 7, 3, 9, 2, 9, 1, 12, 1.5, 11, .5, 9, 1, 7, 1.5, 9, .5, 7, 1, 4, 3, 9, 2, 9, 1, 12, 1.5, 11, .5, 9, 1, 7, 1.5, 9, .5, 7, 1, 4, 3, 14, 2, 14, 1, 17, 1.5, 14, .5, 11, 1, 12, 3, 16, 3, 12, 1.5, 7, .5, 4, 1, 7, 1.5, 5, .5, 2, 1, 0, 6];
const ARI = [0, 1.5, 2, .5, 0, .5, 2, .5, 5, 1.5, 7, .5, 5, .5, 7, .5, 9, 1, 7, .5, 9, .5, 5, .5, 2, .5, 0, 1.5, 2, .5, 0, .5, 2, .5, 5, 1.5, 7, .5, 5, .5, 7, .5, 9, .5, 7, .5, 5, .5, 2, .5, 0, .5, 2, .5, 5, 1.5, 7, .5, 5, 1, 5, 3, 12, 2, 12, 1, 12, 1, 9, 1, 7, 1, 9, 1, 7, .5, 9, .5, 5, .5, 2, .5, 0, 1.5, 2, .5, 0, .5, 2, .5, 5, 1.5, 7, .5, 5, .5, 7, .5, 9, .5, 7, .5, 5, .5, 2, .5, 0, .5, 2, .5, 5, 1.5, 7, .5, 5, 4];
/** when each note of the show sounds: [second of the show, rate of a sample tuned to middle C] */
export function score(season, beat = season === 'winter' ? .62 : .7) {
  const out = [], tune = season === 'winter' ? NIGHT : ARI; let t = 6;
  while (t < 90) for (let i = 0; i < tune.length && t < 94; i += 2) { out.push([t, 2 ** (tune[i] / 12)]); t += tune[i + 1] * beat; }
  return out;
}
export const albumCount = a => Object.values(a || {}).reduce((s, r) => s + r.filter(g => g >= 2).length, 0);

export async function create(kit) {
  const breathe = slices(), { THREE, st } = kit, now = () => Date.now() / 1000, day = today(), season = globalThis.__koopSeason || seasonOf(day.m, day.d), show = SHOWS[season];
  const [sx, sz] = kit.xz(STORE[0], STORE[1]), sy = globalThis.__game?.landmarks?.entries?.find?.(e => e.id === 'shinsegae-main')?.y ?? 47.11, c = cos(STORE[2]), s = sin(STORE[2]);
  const world = (x, z) => [sx + x * c + z * s, sz - x * s + z * c], [ex, ez] = world(...along(MID));
  const screen = await createScreen(kit, { x: sx, y: sy, z: sz, ry: STORE[2] }, season, LOW, breathe); await breathe(); kit.scene.add(screen.mesh);

  // ---- everything that stands still, in metres from the middle of the square ----
  const X0 = 280, Z0 = 575, Y0 = kit.ground(X0, Z0), g = (x, z) => kit.ground(x, z) - Y0, B = new kit.Shape(THREE, { w: 512, h: 512 }), solids = [];
  const text = (q, px, w = 700) => { q.font = `${w} ${px}px "Noto Sans KR","Noto Sans CJK KR",sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; };
  const dim = c => (q, w, h) => { q.fillStyle = c; q.fillRect(0, 0, w, h); }; // a little light of its own, for what stands in the glow of the screen
  const steel = B.cell(60, 60, (q, w, h) => { q.fillStyle = '#6d7278'; q.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { q.fillStyle = `rgba(${i % 2 ? 255 : 0},${i % 2 ? 255 : 0},${i % 2 ? 255 : 0},.05)`; q.fillRect(0, i, w, 1); } }, dim('#1b1d20'));
  const wood = B.cell(120, 60, (q, w, h) => { for (let y = 0; y < h; y += 15) { q.fillStyle = ['#8a5f3c', '#7d5435', '#94683f', '#805838'][y / 15]; q.fillRect(0, y, w, 13); q.fillStyle = '#2f2118'; q.fillRect(0, y + 13, w, 2); for (let i = 0; i < 6; i++) { q.fillStyle = 'rgba(50,28,14,.25)'; q.fillRect((i * 37 + y * 5) % w, y + i * 2, 30, 1); } } }, dim('#1f150d'));
  const spot = B.cell(200, 200, (q, w) => {
    q.fillStyle = '#c9c4b8'; q.fillRect(0, 0, w, w); q.translate(100, 100); q.fillStyle = '#20283f'; q.beginPath(); q.arc(0, 0, 98, 0, 7); q.fill(); q.strokeStyle = '#f2c868'; q.lineWidth = 5; q.beginPath(); q.arc(0, 0, 88, 0, 7); q.stroke();
    q.fillStyle = '#f7f3e6'; for (const i of [-1, 1]) { q.beginPath(); q.ellipse(i * 17, 18, 10, 22, i * .14, 0, 7); q.fill(); q.beginPath(); q.ellipse(i * 15, 51, 8, 10, 0, 0, 7); q.fill(); } text(q, 30); q.fillText('포토존', 0, -38);
  }, (q) => { q.translate(100, 100); q.strokeStyle = '#ffcf70'; q.lineWidth = 5; q.beginPath(); q.arc(0, 0, 88, 0, 7); q.stroke(); });
  const board = (lit) => (q, w, h) => {
    q.fillStyle = lit ? '#0b1226' : '#141c34'; q.fillRect(0, 0, w, h); q.fillStyle = '#ffd98a'; text(q, 21); q.fillText('빛의 공연', w / 2, 24); text(q, 14, 500); q.fillStyle = '#fff'; q.fillText(show.name, w / 2, 50);
    q.fillStyle = 'rgba(255,217,138,.6)'; q.fillRect(14, 66, w - 28, 2); q.fillStyle = '#dfe8ff'; text(q, 26); q.fillText('17:00 ~ 24:00', w / 2, 90); text(q, 13, 500); q.fillText('2분마다 시작', w / 2, 114); q.fillStyle = '#9fb2e0'; q.fillText('차도로 내려서지 마세요', w / 2, 142);
  };
  const info = B.cell(170, 160, board(false), board(true));
  const lights = B.cell(150, 150, (q, w, h) => { q.fillStyle = '#123327'; q.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { q.fillStyle = ['#1c4a37', '#0d271e', '#25583f'][i % 3]; q.fillRect((i * 47) % w, (i * 29) % h, 9, 3); } }, (q, w, h) => { q.fillStyle = '#04120c'; q.fillRect(0, 0, w, h); const r1 = i => { const v = sin(i * 91.7) * 43758.5; return v - floor(v); }; for (let i = 0; i < 150; i++) { const x = 4 + r1(i) * (w - 8), y = 9 + r1(i + 500) * (h - 18); q.fillStyle = 'rgba(255,170,70,.28)'; q.beginPath(); q.ellipse(x, y, 2.6, 8, 0, 0, 7); q.fill(); q.fillStyle = i % 6 ? '#ffe0a0' : '#ffffff'; q.beginPath(); q.ellipse(x, y, 1.1, 3.4, 0, 0, 7); q.fill(); } });
  const spark = B.cell(20, 20, dim('#ffd35c'), dim('#ffd98a'));
  const plate = B.cell(160, 100, (q, w, h) => { q.fillStyle = '#7c6240'; q.fillRect(0, 0, w, h); q.strokeStyle = '#c4a36c'; q.lineWidth = 3; q.strokeRect(6, 6, w - 12, h - 12); q.fillStyle = '#f0ddb4'; text(q, 20); q.fillText('분수대 자리', w / 2, 30); text(q, 13, 500); q.fillText('1978 ~ 2026', w / 2, 54); text(q, 11, 500); q.fillText('북서울꿈의숲으로 옮겨 감', w / 2, 77); }, dim('#3a2e1c'));

  await breathe();
  // frame of the screen: a lip round the picture, a lid above, a soffit below and closed ends, back to the wall
  { const DARK = 0x1a1c22, V = LINE.map(([, x, z], i) => { const p = LINE[max(0, i - 1)], q = LINE[min(LINE.length - 1, i + 1)], l = hypot(q[1] - p[1], q[2] - p[2]), nx = -(q[2] - p[2]) / l, nz = (q[1] - p[1]) / l; return [x, z, nx, nz]; });
    const at = (v, o, y) => { const [x, z] = world(v[0] + v[2] * o, v[1] + v[3] * o); return [x - X0, sy + y - Y0, z - Z0]; }, o = { cell: steel, color: DARK };
    for (let i = 0; i + 1 < V.length; i++) { const a = V[i], b = V[i + 1];
      for (const [y0, y1] of [[LOW - .3, LOW], [LOW + HIGH, LOW + HIGH + .3]]) B.quad(at(a, .06, y0), at(b, .06, y0), at(b, .06, y1), at(a, .06, y1), o);
      B.quad(at(a, .06, LOW + HIGH + .3), at(b, .06, LOW + HIGH + .3), at(b, -1.9, LOW + HIGH + .3), at(a, -1.9, LOW + HIGH + .3), o); B.quad(at(a, -1.9, LOW - .3), at(b, -1.9, LOW - .3), at(b, .06, LOW - .3), at(a, .06, LOW - .3), o); }
    const a = V[0], b = V.at(-1); B.quad(at(a, -1.9, LOW - .3), at(a, .06, LOW - .3), at(a, .06, LOW + HIGH + .3), at(a, -1.9, LOW + HIGH + .3), o); B.quad(at(b, .06, LOW - .3), at(b, -1.9, LOW - .3), at(b, -1.9, LOW + HIGH + .3), at(b, .06, LOW + HIGH + .3), o); }
  const disc = (x, z, r, cell) => { const y = max(g(x, z), g(x + r, z), g(x - r, z), g(x, z + r), g(x, z - r)) + .02, n = 20, u = (cell[0] + cell[2]) / 2, v = (cell[1] + cell[3]) / 2, turn = kit.face(x, z, ex, ez), q = new THREE.CircleGeometry(r, n); q.rotateX(-PI / 2); q.rotateY(turn + PI); B.add(q, [x - X0, y, z - Z0], { cell }); q.dispose(); };
  disc(...PHOTO, 1.5, spot);
  for (const [x, z, yaw] of BOARDS) { const y = g(x, z), px = x - X0, pz = z - Z0; B.box(px, y, pz, .7, .08, .5, { cell: steel, yaw }); B.box(px, y + .08, pz, .12, .8, .1, { cell: steel, yaw, color: 0x9aa0a8 }); B.box(px, y + .85, pz, 1.06, 1.06, .09, { cell: steel, yaw, color: 0x3a4050 }); const k = .05, fx = sin(yaw), fz = cos(yaw), rx = cos(yaw) * .48, rz = -sin(yaw) * .48; for (const d of [1, -1]) B.quad([px + fx * k * d - rx * d, y + .9, pz + fz * k * d - rz * d], [px + fx * k * d + rx * d, y + .9, pz + fz * k * d + rz * d], [px + fx * k * d + rx * d, y + 1.86, pz + fz * k * d + rz * d], [px + fx * k * d - rx * d, y + 1.86, pz + fz * k * d - rz * d], { cell: info }); solids.push({ x, z, w: 1.1, d: .3, yaw, y0: Y0 + y - .3, y1: Y0 + y + 1.95 }); }
  { const [x, z] = PLATE, y = g(x, z), px = x - X0, pz = z - Z0; B.box(px, y - .1, pz, 1.2, .72, .5, { cell: steel, color: 0xb8b0a2 }); B.quad([px - .55, y + .625, pz + .24], [px + .55, y + .625, pz + .24], [px + .55, y + .625, pz - .24], [px - .55, y + .625, pz - .24], { cell: plate }); solids.push({ x, z, w: 1.2, d: .5, y0: Y0 + y - .3, y1: Y0 + y + .62 }); }
  const seats = BENCH.map(([x, z]) => { const y = g(x, z), px = x - X0, pz = z - Z0; for (const k of [-1.4, 1.4]) B.box(px + k, y - .1, pz, .12, .5, .46, { cell: steel, color: 0x555a62 }); B.box(px, y + .4, pz, 3.6, .07, .52, { cell: wood }); solids.push({ x, z, w: 3.6, d: .5, y0: Y0 + y - .2, y1: Y0 + y + .47 }); return [x, z, Y0 + y]; });
  await breathe();
  if (season === 'winter') {
    const [x, z] = TREE, y = g(x, z), px = x - X0, pz = z - Z0; B.box(px, y - .2, pz, 2.2, .75, 2.2, { cell: wood }); solids.push({ x, z, w: 2.2, d: 2.2, y0: Y0 + y - .3, y1: Y0 + y + 6 });
    for (let k = 0; k < 4; k++) { const r = 1.95 - k * .43, q = new THREE.CylinderGeometry(k === 3 ? .03 : r * .42, r, 1.9, 16, 1, true); B.add(q, [px, y + 1.45 + k * 1.4, pz, k * .4], { cell: lights }); q.dispose(); }
    const star = new THREE.SphereGeometry(.34, 5, 2); B.add(star, [px, y + 6.75, pz, .4], { cell: spark }); star.dispose();
  }
  await breathe();
  const mesh = B.mesh({ roughness: .7 }); mesh.name = 'shinsegae-square'; mesh.position.set(X0, Y0, Z0); mesh.updateMatrix(); kit.scene.add(mesh);
  const unglow = kit.glow(mesh.material, 1.5), unsolid = kit.solid(solids);

  // ---- light of the screen on the ground: weak wide lamps in two rows before it ----
  const rows = []; for (const [out, every, k, r] of [[6, 7, 1.5, 4.4], [15, 11, 1.3, 5.4]]) for (let q = every / 2; q < LONG; q += every) { const [x, z] = along(q), [x1, z1] = along(min(LONG, q + .5)), l = hypot(x1 - x, z1 - z) || 1, nx = -(z1 - z) / l, nz = (x1 - x) / l, [wx, wz] = world(x + nx * out, z + nz * out); rows.push([wx, wz, kit.ground(wx, wz) + 2.9, '', 0, nx * c + nz * s, nz * c - nx * s, 1, k, r, 1]); }
  let spill = false; const light = on => { const l = globalThis.__game?.streetlights; if (!l || on === spill) return; spill = on; if (on) (l.areaFronts ||= new Map()).set(kit.id, rows); else l.areaFronts?.delete(kit.id); };

  // ---- the crowd: a fan on the post office side and the edge of the square towards the store ----
  const spots = []; for (let i = 0; spots.length < 60 && i < 400; i++) {
    const a = (i * .61803) % 1, b = (i * .41421 + .3) % 1, west = i % 3 === 0, x = west ? 259 + a * 26 : 323.5 + a * 13, z = west ? 576.5 + b * 6 : 556 + b * 24;
    if (hypot(x - PHOTO[0], z - PHOTO[1]) < 2.4 || solids.some(o => hypot(o.x - x, o.z - z) < 1.5) || spots.some(o => hypot(o.x - x, o.z - z) < 1.25)) continue;
    spots.push({ i: 'ss:' + i, x, z, y: kit.face(x, z, ex, ez) + (b - .5) * .4, q: (i * 131) % 997, ph: i % 5 < 2, ac: 'social_chat', rd: 1 });
  }
  // The plaza is no pavement of a street in the data, so these places are marked as checked (rd) and tested here once, when its walls are loaded.
  let checked = null; const freeSpots = () => checked ||= spots.filter(o => !kit.coll.push({ x: o.x, z: o.z }, .45) && !(kit.coll.roofAt?.(o.x, o.z, 1 / 0) > -1e8));
  const wet = () => /rain|snow/.test(globalThis.__game?.weather?.mode || ''), eve = () => { const d = today(); return d.m === 1 && d.d === 1; };
  const state = () => screenAt(kit.hour(), now(), eve());
  const people = gatherPeople((x, z) => { if (hypot(x - ex, z - ez) > 200) return null; const d = today(), n = audience(kit.hour(), season, d.week === 0 || d.week === 6, d.m, d.d, /rain/.test(globalThis.__game?.weather?.mode || '')); return hypot(x - PHOTO[0], z - PHOTO[1]) < 90 || checked ? freeSpots().slice(0, n) : null; });

  // ---- what one can do ----
  let armed = null, shotAt = -9, watching = null, watched = 0, notes = score(season), next = 0, lastT = 0;
  const album = () => kit.note('album') || {};
  function snap() {
    const v = state(); if (now() - shotAt < .7) return; shotAt = now(); if (v.mode !== 'show') { armed = null; return kit.toast('공연이 끝났어요. {n}초 뒤에 다시 시작해요.', { n: Math.ceil(v.next) }); }
    globalThis.__koopSfx?.cue?.('shutter', .7); kit.act('flash', '📸'); const r = shutter(v.t), moment = kit.tr(show.peaks[r.which]);
    if (r.grade >= 2) {
      const a = album(), row = a[season] ||= [0, 0, 0]; row[r.which] = max(row[r.which], r.grade); kit.note('album', a);
      kit.toast(r.grade === 3 ? '찰칵! 딱 그 순간이에요: {moment}' : '찰칵! 거의 완벽해요: {moment}', { moment }); kit.once('peak-' + season + r.which, 20);
      if (r.grade === 3) kit.sfx('chime'); if (wet() && globalThis.__game?.weather?.mode === 'snow') kit.once('real-snow', 30).then(first => first && setTimeout(() => kit.toast('화면 속 눈과 진짜 눈이 한 장에 담겼어요!'), 2600));
      if (row.every(q => q === 3)) kit.once('perfect-' + season, 40).then(first => first && setTimeout(() => kit.toast('이 계절의 세 장면을 모두 완벽하게 담았어요!'), 2600));
    } else if (r.grade === 1) kit.toast(r.early > 0 ? '조금 빨랐어요. {n}초만 더 기다려 보세요.' : '조금 늦었어요. {n}초 전이 절정이었어요.', { n: Math.abs(r.early).toFixed(1) });
    else { const p = PEAKS.find(q => q > v.t); if (p) kit.toast('찰칵! 다음 절정은 {n}초쯤 뒤예요.', { n: Math.round(p - v.t) }); else kit.toast('찰칵! 이번 공연의 절정은 모두 지나갔어요.'); }
  }
  const look = () => { const yaw = kit.face(st.pos.x, st.pos.z, ex, ez); st.yaw = yaw; st.camYaw = yaw + PI; return yaw; };
  function watch(seat) {
    const yaw = kit.face(seat?.[0] ?? st.pos.x, seat?.[1] ?? st.pos.z, ex, ez), p = { x: seat?.[0] ?? st.pos.x, y: seat ? seat[2] : st.pos.y, z: seat?.[1] ?? st.pos.z, yaw }; look(); st.camYaw = yaw + PI; watched = 0;
    watching = kit.ride({ at: (t, dt) => { if (state().mode === 'show') watched += dt; return p; }, sit: seat ? .46 : 0, leave: true, done: () => { watching = null; } });
  }
  function open(seat) {
    const v = state(), a = album(), rowsOf = []; const sub = [];
    if (v.mode === 'show') sub.push(kit.fill('지금 상영 중: {name}', { name: kit.tr(show.name) })); else if (v.mode === 'rest') sub.push(kit.fill('다음 상영: {name}, {n}초 뒤', { name: kit.tr(show.name), n: Math.ceil(v.next) })); else sub.push(kit.fill('{name}, 매일 17:00부터 24:00까지', { name: kit.tr(show.name) }));
    sub.push(kit.fill('절정 사진 {n}/12장. 계절이 바뀌면 새 공연이 걸려요.', { n: albumCount(a) }));
    if (today().m === 12) sub.push('12월 31일 자정에는 이 화면에서 새해 카운트다운을 해요.');
    if (v.mode === 'show' || v.mode === 'rest') { rowsOf.push(['📸 절정의 순간 찍기', '세 번의 기회', () => { look(); armed = [st.pos.x, st.pos.z]; kit.toast('절정이 오면 E를 누르세요. 빛이 모여드는 때를 보세요.'); }], [seat ? '벤치에 앉아서 보기' : '사람들 틈에서 보기', null, () => watch(seat)]); }
    else rowsOf.push([seat ? '벤치에 앉기' : '화면 바라보기', null, () => watch(seat)]);
    kit.menu('🎞️ ' + kit.tr('신세계 앞 빛의 공연'), sub, rowsOf);
  }

  // The model has a red curtain painted on the wall behind the screen that shines at night; it shows as a red rim round the picture.
  const quiet = new Map(), hush = () => { if (!quiet.size) kit.scene.getObjectByName('lm-near-shinsegae-main')?.traverse(o => { for (const m of [o.material].flat()) if (/^Square(Stone|Glass)$/.test(m?.name) && m.emissive && !quiet.has(m)) { quiet.set(m, m.emissive.clone()); m.emissive.setScalar(0); } }); };

  let wait = 0;
  return {
    screen, open, snap, state, spots: () => checked?.length,
    near(x, z, out) {
      if (armed) { if (hypot(x - armed[0], z - armed[1]) < 6) return kit.point(out, x, z, { x, z, r: 3, low: -2, icon: '📸', label: '셔터 누르기', run: snap }); armed = null; }
      kit.point(out, x, z, { x: PHOTO[0], z: PHOTO[1], r: 3, icon: '📸', label: '포토존에 서기', run: () => open() });
      for (const b of BOARDS) kit.point(out, x, z, { x: b[0], z: b[1], r: 2, icon: '🎞️', label: '공연 시간표 보기', run: () => open() });
      for (const b of seats) kit.point(out, x, z, { x: b[0], z: b[1], r: 2.1, icon: '🪑', label: '벤치에서 공연 보기', run: () => open(b) });
      kit.point(out, x, z, { x: PLATE[0], z: PLATE[1], r: 1.9, icon: '⛲', label: '분수대 이야기 읽기', run: () => kit.menu('⛲ ' + kit.tr('분수대 이야기'), ['1978년부터 2026년 가을까지 이 자리에 분수가 있었어요.', '2026년 가을에 북서울꿈의숲으로 옮기기 시작했고, 이 자리는 7,000명이 설 수 있는 광장이 돼요.', '분수는 고쳐서 2027년 상반기에 그곳에 다시 세울 계획이에요.'], [['고개 끄덕이기', null, () => { kit.once('fountain', 10); }]]) });
    },
    step(dt) {
      const far = hypot(st.pos.x - ex, st.pos.z - ez), v = state(), h = kit.hour(), t = v.t;
      const d31 = h > 23.98 && today().m === 12 && today().d === 31;
      screen.step(dt, now(), v, far, 1.7, d31 ? (24 - h) * 3600 : null);
      if ((wait -= dt) <= 0) { wait = .5; people.hook(); hush(); light(v.mode !== 'off' && kit.night() > .3); if (armed && v.mode === 'rest' && v.next > 19) { armed = null; kit.toast('막이 내렸어요. 다음 공연에서 다시 만나요.'); } }
      if (watching && watched > 55) { watched = -1e9; kit.once('watched-' + season, 30).then(first => kit.toast(first ? '옆 사람과 함께 탄성을 질렀어요. 오래 기억날 밤이에요.' : '몇 번을 봐도 좋네요.')); }
      if (v.mode !== 'show') { next = 0; lastT = t; return; }
      if (t < lastT || t - lastT > 3) { next = 0; while (next < notes.length && notes[next][0] < t) next++; } lastT = t;
      if (far < 130) { const S = globalThis.__koopSfx; while (next < notes.length && notes[next][0] <= t) { S?.cue?.('note', .55, ex, ez, { own: true, rate: notes[next][1] }); next++; } if (t > 84 && t - dt <= 84) S?.cue?.('firework', .35, ex, ez); }
    },
    dispose() { for (const [m, e] of quiet) m.emissive.copy(e); watching?.stop?.(); people.dispose(); light(false); unglow(); unsolid(); screen.dispose(); B.dispose(); },
  };
}
