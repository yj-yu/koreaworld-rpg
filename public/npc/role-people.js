// 자리에 서서 일하는 사람들 (번들 밖 모듈): 버스킹 연주자, 동네 영웅, 공사장 신호수와 음주단속 경찰관.
// 신호수와 경찰관은 여기서 옷차림(WEAR)만 정하고, 길 위에서는 차에 치이는 사람으로 traffic-ext/road-crew.js가 세운다.
// 멀리서는 부르는 쪽의 단순한 모양을 두고, IN m 안에 들어오면 거리 시민과 같은 아바타(npc/citizen-double.js)로 바꾼다.
//   얼굴, 눈, 머리, 안경, 체형은 시민과 같은 규칙으로 자리마다 고르고 옷과 도구만 맡은 일에 맞춘다. 옷차림은 추정.
// 두 팔은 매 걸음 손목 목표로 다시 푼다(기타, 신호봉, 빗자루). 가까운 사람만 매 화면 움직이고, 먼 사람은 세 화면에 한 번 움직인다.
import { plainView } from '../lib/plain-view.js';
import { loadPerson, releaseCitizen, policeWear, keepDoing } from './citizen-double.js';
import { createBubble } from './speech-bubble.js';
import { RUN } from './street-reacts.js';
import { casualties as CA } from '../life/casualties.js';
import { reachable, stagger } from '../life/blow.js';

// 실사풍 인물(people/stage.js)은 거리마다 모양을 스스로 고르므로 단순한 모양이 보이는 거리까지 대신 서고, 손과 도구는 people/gestures.js가 맡는다.
const FAR = 340, ACT = { busker: 'guitar', flagger: 'baton', police: 'baton', gardener: 'broom' };
const realistic = () => { const n = G().npc; return !!(typeof n === 'function' ? n() : n)?.nearAv?.ownShade; };

export const IN = 110, IN_LOW = 45, HOLD = 15, CLOSE = 45, DETAIL = 8, WAVE_R = 9;
const { sin, cos, hypot, min, max, sqrt, atan2, PI } = Math;
const G = () => globalThis.__game || {};
const lib = () => globalThis.__koopLib.THREE;

// ---- 옷차림: look.js(시민 겉모습)로 고른 사람에게 일에 맞는 옷을 입힌다 ----
const person = (look, uuid, age, arch, over = {}, colors = {}) => {
  const p = look.archAvatar({ uuid, age }, arch);
  delete p.trim;
  return Object.assign(p, over, { colors: { ...p.colors, ...colors } });
};
const cold = look => look.seasonOf(new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1) !== 's';
const sexOf = (look, id) => look.hashOf(id) & 256 ? 'f' : 'm';
const css = c => '#' + (c >>> 0).toString(16).padStart(6, '0');
export const WEAR = {
  busker(look, id) {
    const f = sexOf(look, id) === 'f', k = look.hashOf(id) >>> 9, top = ['#7c4a35', '#3f5f7a', '#4d5a3c', '#6b3140'][k % 4];
    const p = f ? person(look, id, 25, 'kr-youth-f', { hair: 'f-layer' }, { top, bottom: '#2b2f3a', shoes: '#ece7dc' })
      : person(look, id, 26, 'kr-youth-m', { hair: ['m-wolf', 'm-volume'][k >> 2 & 1] }, { top, bottom: '#2b2f3a', shoes: '#ece7dc' });
    return { profile: p, opts: { gear: { hat: k >> 3 & 1 ? ['beanie', '#2c2b30'] : null, chest: [['strap', '#3a2a20']], sleeve: cold(look) && top } } };
  },
  flagger(look, id) {
    const f = sexOf(look, id) === 'f', shirt = '#2a3140';
    const p = person(look, id, 34 + look.hashOf(id) % 28, f ? 'kr-office-f' : 'kr-office-m', f ? { top: 'f-worker-top', legs: 'f-worker-legs', feet: 'f-worker-feet' }
      : { hair: 'm-crop', top: 'm-worker-top', legs: 'm-worker-legs', feet: 'm-worker-feet' }, { top: shirt, bottom: '#2a2f38', shoes: '#2b2622' });
    return { profile: p, opts: { gear: { hat: ['helmet', '#f1f2ee'], sleeve: cold(look) && shirt, chest: ['name'],
      dye: { top: { [f ? 'White' : 'LightBrown']: shirt, Worker_Vest: '#b4d61e', Worker_Yellow: '#dfe5e8' }, legs: { Brown: '#2a2f38', Brown_02: '#2a2f38', Brown2: '#1d2128' } } } } };
  },
  police(look, id) {
    const p = person(look, id, 24 + look.hashOf(id) % 32, 'kr-office-' + sexOf(look, id));
    return { profile: p, opts: policeWear(p, look) };
  },
  // 포구 어부: 가슴까지 오는 방수 바지와 장화, 털모자
  fisher(look, id, color) {
    const wader = css(color >> 1 & 0x7f7f7f), knit = '#5a5f66'; // 재질이 밝게 그려져 반으로 어둡게
    const p = person(look, id, 69, 'kr-senior-m', { hair: 'm-crop', top: 'm-farmer-top', legs: 'm-farmer-legs', feet: 'm-farmer-feet' }, { top: knit, bottom: wader, shoes: '#20242b' });
    return { profile: p, opts: { gear: { hat: ['beanie', '#30343c'], sleeve: knit, dye: { top: { LightBlue: wader, Brown: knit, Beige: '#c9ced4' }, legs: { LightBlue: wader }, feet: { Brown: '#20242b', Brown2: '#15181d' } } } } };
  },
  // 시장 할머니: 짧은 파마 머리, 누빔 윗옷, 앞치마
  vendor(look, id, color) {
    const top = look.hashOf(id) & 1 ? '#a58a9c' : '#c2a878';
    const p = person(look, id, 71, 'kr-senior-f', { hair: 'f-curl', ...(cold(look) && { trim: 'puffer' }) }, { top, bottom: '#4a4450', shoes: '#5b3f4a', hair: look.HAIR[look.hashOf(id) & 1 ? 'white' : 'gray'] });
    return { profile: p, opts: { gear: { chest: [['apron', css(color)]], sleeve: cold(look) && top, dye: { feet: { Skin: '#d8d2c8' } } }, scarf: cold(look) ? '#6f5a78' : null } };
  },
  // 택시 기사: 단정한 겉옷과 이름표
  driver(look, id) {
    const p = person(look, id, 57, 'kr-office-m', { hair: 'm-crop' }, look.hashOf(id) >>> 5 & 1 ? { top: '#2f3a4f', bottom: '#33363d' } : { top: '#4b4238', bottom: '#2c2d33' });
    return { profile: p, opts: { gear: { chest: [['name', '#e8c23a']] } } };
  },
  gardener(look, id, color) {
    const shirt = '#8f8468';
    const p = person(look, id, 58, 'kr-office-m', { hair: 'm-crop', top: 'm-worker-top', legs: 'm-worker-legs', feet: 'm-worker-feet' }, { top: shirt, bottom: '#5c5340', shoes: '#3a2f26' });
    return { profile: p, opts: { gear: { hat: ['straw', '#d9bd7c'], sleeve: shirt, dye: { top: { LightBrown: shirt, Worker_Vest: css(color), Worker_Yellow: '#c9c39a' }, legs: { Brown: '#5c5340', Brown2: '#40382c' } } } } };
  },
};

// ---- 도구: 색을 칠한 한 형상으로 모은다 ----
function kit() {
  const T = lib(), P = [], N = [], C = [], m = new T.Matrix4(), v = new T.Vector3(), nm = new T.Matrix3(), col = new T.Color();
  const add = (g, x, y, z, hex, rx = 0, ry = 0, rz = 0) => {
    m.compose(v.set(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(1, 1, 1)); nm.getNormalMatrix(m); col.set(hex);
    const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = q.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(col.r, col.g, col.b);
    }
    if (q !== g) q.dispose(); g.dispose();
  };
  return {
    box: (w, h, d, ...a) => add(new T.BoxGeometry(w, h, d), ...a),
    cyl: (r0, r1, h, s, ...a) => add(new T.CylinderGeometry(r0, r1, h, s), ...a),
    add,
    mesh(material) {
      const g = new T.BufferGeometry();
      for (const [k, a] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
      return Object.assign(new T.Mesh(g, material || new T.MeshStandardMaterial({ vertexColors: true, roughness: .7 })), { name: 'role-prop' });
    },
  };
}
// 통기타: 허리가 들어간 몸통 외곽선을 앞뒤 판과 옆판으로 잇는다. +x가 목 쪽, +z가 줄 쪽, 원점은 몸통 가운데
const BODY = [[-.25, .06], [-.225, .145], [-.15, .19], [-.06, .172], [.02, .13], [.1, .128], [.17, .14], [.225, .105], [.245, .04]];
function guitar() {
  const T = lib(), k = kit(), t = .048, ring = [...BODY, ...BODY.slice().reverse().map(([a, b]) => [a, -b])], pos = [], n = ring.length;
  const face = (z, side) => { for (let i = 1; i < n - 1; i++) { const [a, b, c] = side > 0 ? [0, i + 1, i] : [0, i, i + 1]; for (const j of [a, b, c]) pos.push(...ring[j], z); } };
  const part = (hex, fill) => { pos.length = 0; fill(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos.slice(), 3)); g.computeVertexNormals(); k.add(g, 0, 0, 0, hex); };
  part('#c98b4a', () => face(t, 1));
  part('#6e3d22', () => { face(-t, -1); for (let i = 0; i < n; i++) { const [a, b] = ring[i], [c, d] = ring[(i + 1) % n]; pos.push(a, b, t, c, d, t, c, d, -t, a, b, t, c, d, -t, a, b, -t); } });
  k.cyl(.048, .048, .004, 14, .07, 0, t + .001, '#1c1410', PI / 2);
  k.box(.03, .15, .012, -.12, 0, t + .005, '#3a2418');
  k.box(.47, .052, .024, .44, 0, t - .004, '#4a3222'); k.box(.14, .078, .018, .74, 0, t - .014, '#3a2418');
  for (const y of [-.016, 0, .016]) k.box(.79, .0025, .002, .285, y, t + .014, '#d8d4c8');
  for (const s of [-1, 1]) for (const x of [.7, .74, .78]) k.box(.016, .03, .012, x, s * .052, t - .014, '#c8ccd2');
  return k.mesh();
}
// 마이크대, 뚜껑을 연 기타 가방과 동전, 작은 앰프. +z가 듣는 쪽
function buskSet() {
  const k = kit(), dark = '#1d1e22', red = '#7a2236';
  for (const a of [0, 2.09, 4.19]) k.box(.3, .018, .022, sin(a) * .14, .03, .62 + cos(a) * .14, dark, 0, a - PI / 2, -.12);
  k.cyl(.011, .013, 1.3, 6, 0, .67, .62, dark); k.cyl(.009, .009, .36, 6, 0, 1.385, .47, dark, -1.15);
  k.cyl(.026, .018, .1, 8, 0, 1.47, .29, '#3c3f45', -1.25);
  k.box(.44, .03, 1.02, .78, .02, .72, dark, 0, .25); k.box(.38, .012, .94, .78, .042, .72, red, 0, .25);
  for (const s of [-1, 1]) k.box(.03, .11, 1.02, .78 + s * .205 * cos(.25), .06, .72 - s * .205 * sin(.25), dark, 0, .25);
  for (const s of [-1, 1]) k.box(.44, .11, .03, .78 + s * .5 * sin(.25), .06, .72 + s * .5 * cos(.25), dark, 0, .25);
  k.box(.04, .42, 1.02, .78 + .27 * cos(.25), .24, .72 - .27 * sin(.25), dark, 0, .25, -.2); // 열어 둔 뚜껑
  for (const [x, z, c] of [[.72, .6, '#d8b45a'], [.84, .66, '#c9ced4'], [.76, .84, '#c9ced4'], [.8, .5, '#d8b45a']]) k.cyl(.013, .013, .005, 8, x, .052, z, c);
  k.box(.15, .003, .07, .8, .051, .96, '#8fae7a', 0, .7); k.box(.15, .003, .07, .7, .051, .74, '#c99a6a', 0, -.3);
  k.box(.36, .34, .22, -.72, .18, .1, '#26272c', 0, -.3); k.box(.31, .22, .01, -.75, .15, .208, '#55585f', 0, -.3); k.box(.31, .035, .01, -.75, .31, .208, '#c9b27a', 0, -.3);
  return k.mesh();
}
function broom() {
  const k = kit();
  k.cyl(.013, .013, 1.25, 6, 0, .87, 0, '#b48a55'); k.cyl(.03, .02, .1, 7, 0, .3, 0, '#7a2f28'); k.cyl(.035, .14, .3, 8, 0, .15, 0, '#c4a05e');
  return k.mesh();
}
function baton() {
  const T = lib(), k = kit();
  k.cyl(.019, .017, .16, 8, 0, 0, 0, '#17181b'); k.cyl(.024, .024, .03, 8, 0, .09, 0, '#e8e8e8');
  const o = new T.Group(), tube = new T.Mesh(new T.CylinderGeometry(.021, .023, .4, 8), new T.MeshStandardMaterial({ color: 0xff2a1c, emissive: 0xff2010, emissiveIntensity: .55, roughness: .4 }));
  tube.position.y = .305; tube.name = 'role-prop';
  o.add(k.mesh(), tube); o.userData.tube = tube.material;
  return o;
}

// ---- 자세: 손목 목표 { at 위치, fingers 손가락 쪽, shaft 엄지 쪽(쥔 자루 방향), out 팔꿈치를 바깥으로, curl 손가락 굽힘 } ----
// 좌표는 그 사람 기준(+x 왼쪽, +y 위, +z 앞), 키 1.74 m 기준 미터
const norm = a => { const l = hypot(...a) || 1; return a.map(v => v / l); };
const NECK = [cos(.3), sin(.3)], GC = [-.09, 1.06, .235];
const POSE = {
  busker(t) {
    const s = sin(t * 9.4) * .045, f = .53 + .045 * sin(t * .8), slow = sin(t * 1.6) * .012;
    return { L: { at: [GC[0] + f * NECK[0], GC[1] + f * NECK[1] - .1, GC[2] + .035], fingers: [0, 1, .15], shaft: [1, .1, 0], out: .5, curl: [.9, 1.1] },
      R: { at: [-.17, 1.17 + s + slow, .345], fingers: [.78, -.6, -.1], shaft: [.6, .78, 0], out: .9, curl: [.45, .5] } };
  },
  // d: 신호봉을 든 쪽(+1 왼손). 봉을 세웠다가 옆으로 눕히는 느린 신호
  flagger(t, d) {
    const k = .5 - .5 * cos(t * 2.1), a = .15 + .95 * k;
    return { [d > 0 ? 'L' : 'R']: { at: [d * (.36 + .1 * k), 1.43 - .1 * k, .27], fingers: [d * .35, .1, 1], shaft: norm([d * sin(a), cos(a), .1]), out: .9, curl: [1.35, 1.3], hold: 1 } };
  },
  gardener: () => ({ R: { at: [-.33, 1.06, .2], fingers: [.25, 0, 1], shaft: [0, 1, 0], out: .5, curl: [1.35, 1.3], hold: 1 } }),
};
POSE.police = POSE.flagger;

let tmp;
function solve(n, goals) {
  const T = lib(), root = n.d.obj;
  const { a, b, c, dir, bend, goal, X, Y, Z, q, pq, m } = tmp ||= { ...Object.fromEntries(['a', 'b', 'c', 'dir', 'bend', 'goal', 'X', 'Y', 'Z'].map(k => [k, new T.Vector3()])), q: new T.Quaternion(), pq: new T.Quaternion(), m: new T.Matrix4() };
  const bones = n.bones ||= Object.fromEntries(['L', 'R'].map(s => [s, { up: root.getObjectByName('UpperArm' + s), el: root.getObjectByName('LowerArm' + s), wr: root.getObjectByName('Wrist' + s),
    fingers: ['Index', 'Middle', 'Ring', 'Pinky'].map(f => [2, 3].map(j => root.getObjectByName(f + j + s))) }]));
  // 몸 너비 배율은 가로와 앞뒤만 늘리므로 푸는 동안 뺀다(회전이 비틀린다)
  const wide = root.scale.x; root.scale.x = root.scale.z = root.scale.y;
  root.updateWorldMatrix(true, true);
  const k = n.height / 1.74, aim = (bone, child, to) => {
    bone.getWorldPosition(a); child.getWorldPosition(b).sub(a).normalize(); c.copy(to).sub(a).normalize();
    q.setFromUnitVectors(b, c); bone.getWorldQuaternion(pq); q.multiply(pq);
    bone.parent.getWorldQuaternion(pq).invert(); bone.quaternion.copy(pq.multiply(q)); bone.updateWorldMatrix(false, true);
  };
  const world = (v, e) => v.set(e[0], e[1], e[2]).applyQuaternion(n.o.quaternion);
  for (const [side, g] of Object.entries(goals)) {
    const { up, el, wr, fingers } = bones[side], s = side === 'L' ? 1 : -1;
    if (!up || !el || !wr) continue;
    world(goal, g.at).multiplyScalar(k).add(n.o.position);
    const hi = up.getWorldPosition(a).distanceTo(el.getWorldPosition(b)), lo = b.distanceTo(wr.getWorldPosition(c)), l = min(hi + lo - .002, max(.05, dir.subVectors(goal, a).length()));
    dir.normalize(); goal.copy(dir).multiplyScalar(l).add(a);
    const along = (hi * hi - lo * lo + l * l) / (2 * l);
    world(bend, [s * g.out, -1, -.35]); bend.addScaledVector(dir, -bend.dot(dir)).normalize().multiplyScalar(sqrt(max(0, hi * hi - along * along))).addScaledVector(dir, along).add(a);
    aim(up, el, bend); aim(el, wr, goal);
    world(Y, g.fingers).normalize(); world(X, g.shaft).multiplyScalar(s); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y);
    q.setFromRotationMatrix(m.makeBasis(X, Y, Z)); wr.parent.getWorldQuaternion(pq).invert(); wr.quaternion.copy(pq.multiply(q));
    for (const f of fingers) f.forEach((j, i) => j?.quaternion.set(sin(-g.curl[i] / 2), 0, 0, cos(g.curl[i] / 2)));
    if (g.hold && n.tool) {
      // 도구는 손바닥 안, 손목에서 손가락 쪽으로 11 cm 자리에 쥔다
      wr.updateWorldMatrix(false, false); wr.getWorldPosition(c).addScaledVector(Y, .105 * k).addScaledVector(Z, (n.role === 'gardener' ? -.02 : -.035) * k).sub(n.o.position);
      q.copy(n.o.quaternion).invert(); c.applyQuaternion(q);
      if (n.role === 'gardener') n.tool.position.set(c.x, 0, c.z);
      else { n.tool.position.copy(c); n.tool.quaternion.copy(q).multiply(pq.setFromUnitVectors(a.set(0, 1, 0), X.multiplyScalar(s))); }
    }
  }
  root.scale.x = root.scale.z = wide;
}

// ---- 무대: 자리를 등록해 두면 다가올 때 데려오고 멀어지면 놓는다 ----
const spots = new Map();
let raf = 0, last = 0, frame = 0;
const ready = () => typeof requestAnimationFrame === 'function' && !!(G().avatar?.makeDouble || G().ensureAvatar) && !!G().scene;
function leave(s) {
  const n = s.n; if (!n) return;
  s.n = null; bubble(s, null); if (s.ca) { const { key } = s.ca; s.ca = null; CA.drop(key); }
  for (const o of n.props || []) o.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); });
  releaseCitizen(n.fitting); releaseCitizen(n);
  if (s.shown) { s.shown = false; s.onShow?.(false); }
}
const worn = (s, lite) => look => { const w = WEAR[s.role](look, s.key, s.color); return { ...w, opts: { ...w.opts, lite } }; };
function refine(s) {
  const n = s.n, m = n.fitting = { o: new (lib().Group)(), own: true }; n.lite = false;
  loadPerson(m, worn(s, false)).then(() => {
    n.fitting = null;
    if (!m.d || n.closed) return releaseCitizen(m); // 못 받으면 일반 버전을 계속 쓴다
    n.d.obj.removeFromParent(); n.d.dispose();
    Object.assign(n, { d: m.d, foot: m.foot, height: m.height, head: m.head, bones: null });
    // Only the body changes. Keep the original person in the street.
    n.o.add(n.d.obj); m.d = null; releaseCitizen(m);
    move(s, 1 / 60, Infinity);
  });
}
function enter(s) {
  const T = lib(), n = s.n = { o: new T.Group(), own: true, role: s.role, t: s.key.length };
  n.o.name = 'role-person'; n.o.position.set(s.x, s.y, s.z); n.o.rotation.y = s.yaw;
  n.lite = !realistic(); // 다가올 때는 일반 버전, 8 m 안쪽에서 디테일 버전으로 바꾼다
  loadPerson(n, worn(s, n.lite)).then(() => {
    if (n.closed) return;
    if (!n.d) { s.failed = true; s.n = null; return; } // 못 받으면 단순한 모양을 그대로 둔다
    const add = o => { (n.props ||= []).push(o); n.o.add(o); return o; };
    if (n.d.acts) { if (ACT[s.role]) n.d.acts.start(ACT[s.role], { side: ACT[s.role] === 'baton' && s.side > 0 ? 'L' : 'R' }); if (s.role === 'busker') add(buskSet()); }
    else if (s.role === 'busker') { const g = add(guitar()), k = n.height / 1.74; g.position.set(...GC.map(v => v * k)); g.rotation.set(-.12, 0, .3); add(buskSet()); }
    if (!n.d.acts && (s.role === 'flagger' || s.role === 'police')) n.tool = add(baton());
    if (!n.d.acts && s.role === 'gardener') n.tool = add(broom());
    move(s, 1 / 60, Infinity);
    G().scene.add(n.o); s.shown = true; s.onShow?.(true);
  });
}
// ---- 플레이어의 주먹(life/fight.js): 비틀거리며 소리치고, 체력이 바닥나면 쓰러져 구급차를 기다린다. 실려 가면 그 자리는 AWAY초 동안 빈다. 경찰관 자리는 도로 통제가 맡는다 ----
const AWAY = 600, bubble = createBubble();
function punched(s, harm, nx, nz) {
  const n = s.n, key = 'role-' + s.key; if (!n?.d || s.ca) return false;
  if (CA.hurt(key, harm) <= 0) {
    s.sayT = 0; bubble(s, null); s.ca = CA.collapse({ who: 'citizen', key, pos: () => ({ x: s.x, y: n.o.position.y, z: s.z, yaw: n.o.rotation.y }), onUp: () => { s.ca = null; busy(s, true); }, onAway: () => { s.ca = null; s.gone = AWAY; s.shown = false; leave(s); /* 멀리서 보이는 단순한 모양도 다시 세우지 않는다 */ } });
    busy(s, false); return 'down';
  }
  stagger(n.d.acts, n.o.rotation.y, harm, nx, nz); if (!(s.sayT > 0)) { s.say = RUN[(s.shouts = (s.shouts || 0) + 1) % RUN.length]; s.sayT = 2.2; } return 'hit';
}
/** 일하던 손을 놓고 눕거나, 다시 일어나 일한다 */
function busy(s, on) {
  const n = s.n, name = ACT[s.role]; if (!n?.d) return; for (const o of n.props || []) o.visible = on;
  if (!n.d.acts) return; if (name) { if (on) n.d.acts.start(name, { side: name === 'baton' && s.side > 0 ? 'L' : 'R' }); else n.d.acts.stop(name); }
}
function lying(s, dt) {
  const n = s.n, bed = s.ca.bed, o = n.o; if (bed) { o.position.set(bed.x, bed.y, bed.z); o.rotation.y = bed.yaw; }
  const real = keepDoing(n, bed ? 'on_stretcher' : 'knocked_down'); if (!real) o.rotation.x = -PI / 2; n.d.step(dt, 0);
}
reachable((add, P) => { for (const s of spots.values()) if (s.role !== 'police' && s.n?.d && s.shown && !s.ca && hypot(s.x - P.x, s.z - P.z) < 4) add({ ref: s, kind: 'citizen', x: s.x, y: s.y, z: s.z, hit: (h, x, z) => punched(s, h, x, z) }); });
function move(s, dt, d) {
  const n = s.n, p = G().st?.pos; n.t += dt;
  if (s.ca) return lying(s, dt); if (n.doing) { keepDoing(n, null); n.o.position.set(s.x, s.y, s.z); n.o.rotation.set(0, s.yaw, 0); }
  if (s.sayT > 0) { s.sayT -= dt; bubble(s, s.sayT > 0 ? { x: s.x, y: s.y + 1.95, z: s.z } : null); }
  if (n.d.acts && G().surfaceAt && !((n.ground = (n.ground ?? 0) - dt) > 0)) { n.ground = 1; const y = G().surfaceAt(s.x, s.z, s.y + .6, 1.2); if (Math.abs(y - s.y) < .6) n.o.position.y = y; } // on the paving that is drawn, not on the ground under it
  // 동네 영웅은 다가온 사람을 돌아보고 한 번 손을 흔든다
  if (s.greet && p) {
    const near = d < WAVE_R, want = near ? atan2(p.x - s.x, p.z - s.z) : s.yaw, r = n.o.rotation;
    r.y += atan2(sin(want - r.y), cos(want - r.y)) * min(1, dt * 4);
    if (near && !n.met) { n.met = true; n.wave = 1.6; } else if (d > WAVE_R * 2) n.met = false;
  }
  if (n.wave > 0 && s.role !== 'gardener') { n.wave -= dt; n.d.step(dt, 0, 'Wave'); } else n.d.step(dt, 0);
  const goals = !n.d.acts && POSE[s.role]?.(n.t, s.side);
  if (goals) solve(n, goals);
  if (n.tool?.userData.tube) n.tool.userData.tube.emissiveIntensity = G().env?.tod === 'night' ? 1.6 : .55;
}
/** 한 화면: 시험에서는 직접 부른다 */
export function tick(dt) {
  const p = G().st?.pos; if (!p) return;
  if (!globalThis.__koopLib) { G().ensureAvatar?.(); return; } // 번들 함수 묶음은 첫 게으른 모듈과 함께 온다
  const R = realistic() ? FAR : G().mobile?.lowSpecActive ? IN_LOW : IN; frame++;
  for (const s of spots.values()) {
    const d = hypot(s.x - p.x, s.z - p.z);
    if (s.gone > 0) { s.gone -= dt; continue; }
    if (!s.n) { if (d < R && !s.failed) enter(s); continue; }
    if (d > R + HOLD) { leave(s); continue; }
    if (!s.n.d) continue;
    if (s.n.lite && s.shown && !s.ca && d < DETAIL && !plainView()) refine(s);
    s.wait = (s.wait || 0) + dt;
    if (d < CLOSE || frame % 3 === 0) { move(s, min(.1, s.wait), d); s.wait = 0; }
  }
}
function loop(now) {
  raf = spots.size ? requestAnimationFrame(loop) : 0;
  tick(min(.1, max(0, (now - last) / 1000))); last = now;
}
/** 자리 { key, role, x, y, z, yaw, side, color, greet, onShow(보임) }를 올린다. 돌려준 함수를 부르면 내린다 */
export function place(spot) {
  if (!ready()) return () => {};
  const old = spots.get(spot.key); if (old) leave(old);
  spots.set(spot.key, spot);
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  return () => { if (spots.get(spot.key) === spot) { leave(spot); spots.delete(spot.key); } };
}
export const people = () => [...spots.values()];
