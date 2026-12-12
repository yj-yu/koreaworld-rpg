// 집 밖의 가족 (번들 밖 모듈): 깃든 몸의 가족을 거리 시민 체계에 '진짜 시민'으로 넣고(public/god/family.js),
//   집을 나서고 돌아오는 집 앞 길은 여기서 직접 걷게 한다.
//   - 가족 시민은 실제 시민 일과를 빌려 회사, 학교, 학원, 동네에 있다. 플레이어가 그곳에 가면 npc.js가 다른 시민처럼 세운다.
//   - 집 안(home.js)과 같은 일과를 읽어서, 집에 있는 동안은 거리에 나오지 않고(npc.hide) 집 안에 있다.
//   - 나서는 때(집에 있는 시간대의 끝)와 돌아오는 때(시작)에, 집 300m 안에 있으면 그다음(그 전) 일과 장소 쪽으로 nav.js 길을 따라
//     집에서 200m까지 걷는다. 게임 시계는 1시간이 90초라 끝까지 걸으면 시간이 맞지 않는다 (단순화). 길은 필요할 때 한 번만 찾는다.
//   - 마주치면(3m) 한마디와 함께 친구 욕구가 조금 찬다(길마다 한 번).
const D = document, U = p => new URL(p, D.baseURI).href;
const { hypot, min, max, atan2, floor } = Math;
const SEE = 300, WALK = 200;
let started = false;

export function start(G = window.__game) {
  if (started) return; started = true;
  const FP = import(U('god/family.js')), NAVP = import(U('nav/nav.js'));
  const LUP = fetch(U('data/life-ui.json')).then(r => r.json()).catch(() => null);
  const SZP = fetch(U('data/school-zones.json')).then(r => r.json()).catch(() => null);
  const npc = () => (typeof G.npc === 'function' ? G.npc() : G.npc);
  const tr = s => window.__i18n?.tr?.(s) ?? s;
  let F, LU, SZ, body = null, mine = [], raf = 0, hello = new Set();

  // 이 몸의 가족 시민을 만들어 거리 시민 목록에 넣는다 (몸이 바뀌면 앞 몸의 가족은 뺀다)
  function setup(n) {
    const N = npc(), O = G.manifest?.origin, hm = n.anchors?.home; drop();
    if (!N?.citizens || !O || !hm) return { n, none: 1 };
    const xz = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz], ll = (x, z) => ({ lat: O.lat - z / O.kz, lon: O.lon + x / O.kx });
    const [hx, hz] = xz(hm.lat, hm.lon);
    let sc = null, bd = 1500; for (const a of SZ || []) { const d = hypot(a[0] - hx, a[1] - hz); if (d < bd) { bd = d; sc = a; } }
    const rest = N.rest, fc = F.famCitizens(n, N.citizens, { rest, school: sc && { ...ll(sc[0], sc[1]), label: '학교' } });
    N.citizens.push(...fc);
    return { n, rest, home: { x: hx, z: hz }, xz, people: fc.map(c => ({ c, w: F.homeWins(c), ways: {} })) };
  }
  function drop() { const N = npc(); if (!N?.citizens) return; for (let i = N.citizens.length - 1; i >= 0; i--) if (String(N.citizens[i].uuid).includes(':fam:')) { N.hide?.delete(N.citizens[i].uuid); N.citizens.splice(i, 1); } }
  // 그 일과 장소 쪽으로 난 집 앞 길 (한 번 찾으면 둔다)
  function wayTo(p, ak) {
    if (p.ways[ak] !== undefined) return p.ways[ak];
    p.ways[ak] = null; const a = p.c.anchors[ak] || p.c.anchors.shelter, hm = body.home; if (!a) return null;
    const T = body.xz(a.lat, a.lon), d = hypot(T[0] - hm.x, T[1] - hm.z) || 1, k = min(1, (WALK + 30) / d), tx = hm.x + (T[0] - hm.x) * k, tz = hm.z + (T[1] - hm.z) * k;
    NAVP.then(M => M.plan(G, hm.x, hm.z, tx, tz, { budget: 3 })).then(r => cut(r.pts), () => cut([[hm.x, hm.z], [tx, tz]])).then(w => { p.ways[ak] = w || false; });
    return null;
  }
  function cut(pts) { /* 집에서 WALK m까지 자르고 누적 거리를 단다 */
    const out = [[pts[0][0], pts[0][1], 0]];
    for (let i = 1; i < pts.length; i++) {
      const a = out[out.length - 1], b = pts[i], d = hypot(b[0] - a[0], b[1] - a[1]);
      if (a[2] + d >= WALK) { const t = (WALK - a[2]) / d; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, WALK]); break; }
      out.push([b[0], b[1], a[2] + d]);
    }
    return out.length > 1 ? out : null;
  }
  const at = (way, s) => { for (let i = 1; i < way.length; i++) if (s <= way[i][2] || i === way.length - 1) { const a = way[i - 1], b = way[i], t = max(0, min(1, (s - a[2]) / ((b[2] - a[2]) || 1))); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, atan2(b[0] - a[0], b[1] - a[1])]; } return null; };

  // 지금 시각 h에 집 앞 길 위에 있는지: 나서는 길(집에 있는 시간대 끝 b부터), 돌아오는 길(시작 a에 문 앞에 닿게)
  const V = c => (c.age < 13 ? 1.1 : c.age >= 70 ? 1.0 : 1.3), DUR = c => WALK / V(c) / 90;
  function onWay(p, h) {
    const v = V(p.c), dur = DUR(p.c);
    for (const [a, b] of p.w) {
      if (b < 24) { const dh = (h - b + 24) % 24; if (dh < dur) return { s: dh * 90 * v, out: 1, ak: F.planAt(p.c, (b + 0.02) % 24)?.[3] }; }
      if (a > 0) { const s0 = a - dur, dh = (h - s0 + 24) % 24; if (dh < dur) return { s: WALK - dh * 90 * v, out: 0, ak: F.planAt(p.c, (a - 0.02 + 24) % 24)?.[3] }; }
    }
    return null;
  }
  function frame() {
    raf = 0;
    const N = npc(), n = N?.life?.n, h = N?.simH, p0 = G.st?.pos;
    if (!body || body.none || !n || n.uuid !== body.n?.uuid || h == null || !p0) return clear();
    if (N.rest !== body.rest) { body.rest = N.rest; for (const p of body.people) { p.c.plan = N.rest ? p.c.planR || p.c.planW : p.c.planW; p.w = F.homeWins(p.c); } } /* 쉬는 날이 바뀌면 일과도 (npc.js restSync가 plan을 바꿨다) */
    const near = !G.home?.room && !N.guestOnly && hypot(p0.x - body.home.x, p0.z - body.home.z) <= SEE, list = [];
    for (const p of body.people) {
      const o = near ? onWay(p, h) : null, home = F.famHomeAt(p.c, h);
      const way = o && o.ak && o.ak !== 'home' ? wayTo(p, o.ak) : null, c = way && at(way, min(o.s, way[way.length - 1][2]));
      (home || c ? N.hide.add(p.c.uuid) : N.hide.delete(p.c.uuid));
      if (!c) continue;
      const q = p.q ||= { id: p.c.uuid, age: p.c.age, sex: p.c.sex, kid: p.c.age < 13, x: 0, y: 0, z: 0, yaw: 0, mode: 'walk', p: 0 };
      q.x = c[0]; q.z = c[1]; q.y = G.heightAt?.(c[0], c[1]) ?? p0.y; q.yaw = o.out ? c[2] : c[2] + Math.PI; q.p = (o.s * .75) % 1;
      list.push(q);
      const key = q.id + (o.out ? 'o' : 'b') + floor(h);
      if (!hello.has(key) && hypot(p0.x - q.x, p0.z - q.z) < 3) { hello.add(key); say(p.c, o.out); }
    }
    if (!G.home?.room && !N.guestOnly && (list.length || mine.length)) { N.guests = list; mine = list; } /* 집 안, 가게 안(shop-people.js)은 그쪽 손님을 그린다 */
    if (list.length) raf = requestAnimationFrame(frame);
  }
  function clear() { if (mine.length) { const NP = npc(); if (NP && !G.home?.room && !NP.guestOnly) NP.guests = []; mine = []; } }
  function say(c, out) {
    const young = /^(ch|gc|sb)$/.test(c.fam.k), T = LU?.home?.famOut; if (!T) return;
    G.toast?.(`👪 ${tr(c.fam.l)} ${tr(c.displayName)}: ${tr(T[(out ? 'go' : 'back') + (young ? 'Y' : '')])}`);
    dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'talk', icon: '👪', u: c.uuid, n: c.displayName } }));
  }
  // 1초마다: 몸이 바뀌었는지, 집 가까이인지, 길 위에 누가 있는지
  Promise.all([FP, LUP, SZP]).then(([f, lu, sz]) => {
    F = f; LU = lu; SZ = sz;
    setInterval(() => {
      if (D.hidden) return;
      const N = npc(), n = N?.life?.n;
      if (!n) { if (body) { body = null; drop(); } return clear(); }
      if (body?.n?.uuid !== n.uuid) { hello.clear(); body = setup(n); }
      if (!raf) frame();
    }, 1000);
  });
}
