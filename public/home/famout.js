// 집 밖의 가족 (번들 밖 모듈): 깃든 몸의 가족을 거리 시민 체계에 '진짜 시민'으로 넣고(public/god/family.js),
//   집을 나서고 돌아오는 집 앞 길은 여기서 직접 걷게 한다.
//   - 가족 시민은 실제 시민 일과를 빌려 회사, 학교, 학원, 동네에 있다. 플레이어가 그곳에 가면 npc.js가 다른 시민처럼 세운다.
//   - 집 안(home.js)과 같은 일과를 읽어서, 집에 있는 동안은 거리에 나오지 않고(npc.hide) 집 안에 있다.
//   - 나서는 때(집에 있는 시간대의 끝)와 돌아오는 때(시작)에, 집 300m 안에 있으면 그다음(그 전) 일과 장소 쪽으로 nav.js 길을 따라
//     집에서 200m까지 걷는다. 게임 시계는 1시간이 90초라 끝까지 걸으면 시간이 맞지 않는다 (단순화). 길은 필요할 때 한 번만 찾는다.
//   - 깃들었던 몸의 가족은 몸을 떠난 뒤에도 거리 시민으로 남는다 (최근 12명 몸, 저장 없이 같은 자료에서 다시 만든다).
//   - 마주치면(3m) 한마디와 함께 친구 욕구가 조금 찬다(길마다 한 번).
const D = document, U = p => new URL(p, D.baseURI).href;
const { hypot, min, max, atan2, floor } = Math;
const SEE = 300, WALK = 200, KR_SCHOOL = 5000; // country school districts are wide: 5 km is an estimate
let started = false;

export function start(G = window.__game) {
  if (started) return; started = true;
  const FP = import(U('god/family.js')), NAVP = import(U('nav/nav.js'));
  const LUP = fetch(U('data/life-ui.json')).then(r => r.json()).catch(() => null);
  const SZP = fetch(U('data/school-zones.json')).then(r => r.json()).catch(() => null);
  const npc = () => (typeof G.npc === 'function' ? G.npc() : G.npc);
  const tr = s => window.__i18n?.tr?.(s) ?? s;
  let F, LU, SZ, body = null, mine = [], raf = 0, hello = new Set();

  // 가족 시민은 깃들었던 몸(body.js가 기억하는 최근 12명)마다 남는다. 자료는 저장하지 않고 그 시민의 자료에서 늘 같게 다시 만든다
  //   (가구당 3명까지라 최대 36명, 실제 시민 125명 옆에 더해도 가볍다). 원래 시민의 관계(rel)에도 가족을 잇는다 (몸을 떠난 뒤 함께 걷기)
  const made = new Map(); let geo = null, synced = 0;
  function geoOf() {
    const O = G.manifest?.origin; if (!O) return null;
    return geo ||= { xz: (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz], ll: (x, z) => ({ lat: O.lat - z / O.kz, lon: O.lon + x / O.kx }) };
  }
  // Once a family is made its student anchors hold the result. Keep only
  // pending lookups, including regional parents outside N.citizens.
  const waiting = new Map();
  function build(n, N) {
    const g = geoOf(), hm = n.anchors?.home; if (!g || !hm) return [];
    let sc = null;
    if (F.needsSchool(n)) {
      const [hx, hz] = g.xz(hm.lat, hm.lon), job = waiting.get(n.uuid);
      if (job && job.x === hx && job.z === hz) {
        if (!job.ready) return null;
        sc = job.school;
      } else {
        let bd = 1500;
        for (const a of SZ || []) {
          const d = hypot(a[0] - hx, a[1] - hz);
          if (d < bd) { bd = d; sc = a; }
        }
        const chunks = G.manifest.chunks;
        if (!sc && chunks && !chunks[floor(hx / 500) + ',' + floor(hz / 500)]) {
          const token = Symbol();
          waiting.set(n.uuid, { n, token, x: hx, z: hz });
          seekSchool(n.uuid, token, hx, hz);
          return null;
        }
      }
    }
    return F.famCitizens(n, N.citizens, { rest: N.rest, school: sc && { ...g.ll(sc[0], sc[1]), label: '학교' } });
  }
  // The nationwide point gives no school level. Sharing it across ages is an estimate.
  function seekSchool(u, token, hx, hz) {
    const got = p => {
      const job = waiting.get(u);
      if (job?.token !== token) return; // forgotten, or a later visit owns the lookup
      job.ready = true;
      job.school = p && [p.x, p.z];
      // Let the normal clock rebuild the active body and its visibility
      // together. It may switch again before the next tick.
      if (body?.n?.uuid === u) { unhide(body); body = null; synced = 0; }
      else sync(npc()?.life?.n || null);
    };
    import(U('lib/civic-kr.js')).then(m => m.nearestOf('school', hx, hz, KR_SCHOOL)).then(got, () => got(null));
  }
  function kept() { try { return Object.keys(JSON.parse(localStorage['seoulworld-rpg.body.v1'] || '{}').by || {}).filter(k => k !== 'me'); } catch { return []; } }
  function sync(cur) {
    const N = npc(); if (!N?.citizens) return;
    const want = new Set(kept()); if (cur) want.add(cur.uuid);
    for (const u of waiting.keys()) if (!want.has(u)) waiting.delete(u);
    for (const [u, L] of made) if (!want.has(u)) { /* 오래되어 잊힌 몸의 가족은 뺀다 */
      for (const c of L) { const i = N.citizens.indexOf(c); if (i >= 0) N.citizens.splice(i, 1); N.hide?.delete(c.uuid); }
      const n = N.citizens.find(c => c.uuid === u); if (n?.rel) n.rel = n.rel.filter(r => !String(r[0]).includes(':fam:'));
      made.delete(u);
    }
    for (const u of want) {
      if (made.has(u)) continue;
      const n = cur?.uuid === u ? cur : N.citizens.find(c => c.uuid === u) || waiting.get(u)?.n;
      if (!n || String(u).includes(':fam:')) continue;
      const L = build(n, N);
      if (!L) continue;
      waiting.delete(u); made.set(u, L); N.citizens.push(...L);
      n.rel = [...(n.rel || []).filter(r => !String(r[0]).includes(':fam:')), ...L.map(c => [c.uuid, 'f', 0.9])];
    }
  }
  function setup(n) {
    const N = npc(), g = geoOf(), hm = n.anchors?.home; sync(n);
    if (!N?.citizens || !g || !hm) return { n, none: 1 };
    const [hx, hz] = g.xz(hm.lat, hm.lon);
    return { n, rest: N.rest, dk: F.dayKey(), home: { x: hx, z: hz }, xz: g.xz, people: (made.get(n.uuid) || []).map(c => ({ c, w: F.homeWins(c), ways: {} })) };
  }
  function unhide(b) { const N = npc(); for (const p of b?.people || []) N?.hide?.delete(p.c.uuid); }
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
    const dk = F.dayKey(); if (N.rest !== body.rest || dk !== body.dk) { body.rest = N.rest; body.dk = dk; for (const p of body.people) { p.c.plan = N.rest ? F.restPlan(p.c) : F.weekPlan(p.c); p.w = F.homeWins(p.c); } } /* 쉬는 날이나 날짜가 바뀌면 일과도 (npc.js restSync가 plan을 바꿨다. 평일 휴무는 work-day.js offDay) */
    const room = G.home?.room;
    const near = !room && !N.guestOnly && hypot(p0.x - body.home.x, p0.z - body.home.z) <= SEE;
    let changed = false, list;
    for (const p of body.people) {
      const o = near ? onWay(p, h) : null, home = F.famHomeAt(p.c, h);
      const way = o && o.ak && o.ak !== 'home' ? wayTo(p, o.ak) : null, c = way && at(way, min(o.s, way[way.length - 1][2]));
      (home || c ? N.hide.add(p.c.uuid) : N.hide.delete(p.c.uuid));
      // Indoors this runs on the existing one-second family clock. Pass the
      // street actors to their own home only when someone comes or goes.
      if (room && !room.visit && N.ready && p.indoors !== home) { p.indoors = home; changed = true; }
      if (!c) continue;
      const q = p.q ||= { npc: p.c, id: p.c.uuid, x: 0, y: 0, z: 0, yaw: 0, mode: 'walk', p: 0 };
      q.x = c[0]; q.z = c[1]; q.y = G.heightAt?.(c[0], c[1]) ?? p0.y; if (G.surfaceAt) { const y = G.surfaceAt(c[0], c[1], q.y + .6, 1.2); if (Math.abs(y - q.y) < .6) q.y = y; } /* 그려진 바닥 위에 선다 */ q.yaw = o.out ? c[2] : c[2] + Math.PI;
      (list ||= []).push(q);
      const key = q.id + (o.out ? 'o' : 'b') + floor(h);
      if (!hello.has(key) && hypot(p0.x - q.x, p0.z - q.z) < 3) { hello.add(key); say(p.c, o.out); }
    }
    if (changed) G.home.syncFamily?.(n, body.people.filter(p => p.indoors).map(p => p.c));
    if (!room && !N.guestOnly && (list || mine.length)) N.guests = mine = list || [];
    if (list) raf = requestAnimationFrame(frame);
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
      if (!n) { if (body) { unhide(body); body = null; sync(null); } else if (!synced) { synced = 1; sync(null); } return clear(); } /* 신으로 돌아와도 가족은 세계에 남는다 */
      if (body?.n?.uuid !== n.uuid) { unhide(body); hello.clear(); body = setup(n); }
      if (!raf) frame();
    }, 1000);
  });
}
