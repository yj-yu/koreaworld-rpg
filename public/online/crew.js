// 다른 플레이어들의 차 안 (번들 밖 모듈): 운전하는 사람, 같이 탄 사람, 내 차에 탄 사람을 좌석에 앉혀 밖에서도 보이게 한다.
// 자리와 유리는 carjack/occupants.js, 스쿠터 자세는 carjack.js의 것을 그대로 쓴다.
// 같이 타는 중(p)인 사람은 누구 차인지(e.with, 운전자 표시)를 함께 보낸다. 그 표시가 없는 예전 화면이면 탈 때 가장 가까운 운전자의 차로 본다(추정).
const NEAR = 60, JOIN = 12, LEAVE = 60;

export function createCrew({ THREE, st, peers, getPerson, myId, riding, tagOf = String }) {
  const cars = new Map(), people = new Map(), G = () => globalThis.__game || {};
  let oc = null, asked = false;
  function load() {
    if (asked) return; asked = true;
    import(new URL('../carjack/occupants.js', import.meta.url).href).then(m => { oc = m; }).catch(() => { asked = false; });
  }
  // 같이 타는 동안 내 몸도 그 자리에 앉는다. 나 말고 다른 사람만 보이면 내 자리가 빈 의자로 남는다
  let own = null;
  function self() {
    const mgr = G().avatar, o = own; if (o || !mgr?.makeDouble) return o?.av ? o : null;
    const n = own = { av: null };
    mgr.makeDouble().then(d => { if (!d) { if (own === n) own = null; } else if (own !== n) d.dispose(); else { n.av = d; d.obj.visible = false; G().scene.add(d.obj); } }).catch(() => {});
    return null;
  }
  function stand() { const d = own?.av; own = null; if (d) { d.obj.removeFromParent(); d.dispose(); } }
  // A taxi or a police car somebody is carried in has its own driver: a citizen, the same one on every device
  const helms = new Map();
  function helm(e) {
    const h = helms.get(e.id), mgr = G().avatar; if (h || !mgr?.makeDouble) return h?.av ? h : null;
    const n = { av: null }; helms.set(e.id, n);
    import(new URL('../avatar/collection.js', import.meta.url).href).then(m => mgr.makeDouble(m.collection[parseInt(tagOf(e.id), 36) % m.collection.length || 0]))
      .then(d => { if (!d) { if (helms.get(e.id) === n) helms.delete(e.id); } else if (helms.get(e.id) !== n) d.dispose(); else { n.av = d; d.obj.visible = false; G().scene.add(d.obj); } }).catch(() => {});
    return null;
  }
  function dismiss(id) { const d = helms.get(id)?.av; helms.delete(id); if (d) { hop(id + '/helm'); d.obj.removeFromParent(); d.dispose(); } }
  const modelOf = root => root?.children.find(o => o.userData.fleetId);
  // 오토바이는 앞이 운전자, 뒤가 같이 탄 사람이다. 뒷사람 손은 앞사람 허리께에 온다
  function mount(n, model, i) {
    const w = n.d.obj, cj = G().cj; if (!cj?.fitRider || i > 1) return false;
    if (n.moto?.w !== w) { n.d.step(0, 0); n.moto = cj.fitRider(w) || null; saddle(n.moto); n.d.still?.(); }
    if (n.moto) oc.placeAt(THREE, n.o, model, 0, i ? .03 : 0, i ? -.44 : 0);
    return !!n.moto;
  }
  function saddle(pose) { for (const { b, q, p } of pose?.joints || []) { if (p) { b.position.copy(p); b.matrixAutoUpdate = true; } b.quaternion.copy(q); } }
  function free(n) {
    for (const { b, q0, p0 } of n.moto?.joints || []) { b.quaternion.copy(q0); b.position.copy(p0); }
    if (n.atWheel) n.d.acts.stop('drive');
    n.moto = undefined; n.atWheel = null;
  }
  function hop(id) { const n = people.get(id); if (n) { free(n); people.delete(id); } }
  function place(id, e, model, sp, i, dt) {
    const d = e.av; if (!d) return false;
    let n = people.get(id); if (n && n.d !== d) { people.delete(id); n = null; }
    if (!n) people.set(id, n = { o: d.obj, d });
    const cabin = sp.kind !== 'moto' && oc.cabinOf(sp.id, model, sp);
    return d.obj.visible = sp.kind === 'moto' ? mount(n, model, i) : !!cabin && oc.sitIn(THREE, n, model, cabin, seatFor(cabin, i), i === 0, dt);
  }
  // 운전석, 조수석, 오른쪽 뒤, 왼쪽 뒤. 넷을 넘으면 그 뒤 차례대로
  const seatFor = (cabin, i) => (i < 2 || cabin.seats.length < 4 || i > 3 ? i : 5 - i);

  /** 다른 플레이어들 자리를 옮긴 뒤 매 프레임 부른다. cam: 카메라 자리 */
  function step(dt, cam) {
    const seen = new Set(), sat = new Set(), F = G().fleet, specs = F?.specs || {};
    if (peers.size && cam && [...peers.values()].some(e => e.mode === 'd' || e.mode === 'a' || e.mode === 'p')) load();
    if (oc && cam) {
      // 차마다 탄 사람: 운전자, 그다음 같이 탄 사람(누가 보아도 같은 차례가 되도록 id 순서)
      const drivers = [...peers.values()].filter(e => (e.mode === 'd' || e.mode === 'a') && e.has), mine = st.mode === 'drive' && !F?.phoneTaxi ? { id: 'me', x: st.car.pos.x, z: st.car.pos.z, mine: true } : null;
      const aboard = new Map(), board = (car, id, e) => { (aboard.get(car) || aboard.set(car, []).get(car)).push([id, e]); };
      for (const e of peers.values()) {
        if (e.mode !== 'p') { e.aboard = null; continue; }
        const all = mine ? [...drivers, mine] : drivers, far = c => Math.hypot(c.x - e.x, c.z - e.z);
        let c = e.with ? all.find(c => tagOf(c.mine ? myId() : c.id) === e.with) : all.find(c => c.id === e.aboard);
        if (!e.with && (!c || far(c) > LEAVE)) c = all.filter(c => far(c) < JOIN).sort((a, b) => far(a) - far(b))[0];
        e.aboard = c?.id ?? null; if (c) board(c.id, e.id, e);
      }
      const ridden = riding(); if (ridden && peers.get(ridden)) board(ridden, myId() || 'me', null);
      const order = id => (aboard.get(id) || []).sort((a, b) => (a[0] < b[0] ? -1 : 1));
      for (const e of drivers) {
        const model = modelOf(e.car), id = model?.userData.fleetId, sp = specs[id];
        if (!model || !sp || !e.car.visible || !e.root.visible || Math.hypot(e.root.position.x - cam.x, e.root.position.y - cam.y, e.root.position.z - cam.z) > NEAR) continue;
        const spec = { ...sp, id };
        let some = place(e.id, e, model, spec, e.led ? 2 : 0, dt); if (some) sat.add(e.id);
        if (e.led) { const h = helm(e); if (h && place(e.id + '/helm', h, model, spec, 0, dt)) sat.add(e.id + '/helm'); }
        order(e.id).forEach(([who, p], k) => {
          p ||= cam.distanceTo(e.root.position) > 2.6 && self(); // 내 자리. 눈이 차 안에 있으면 그리지 않는다
          if (p && place(who, p, model, spec, e.led && k ? k + 2 : k + 1, dt)) { some = true; sat.add(who); }
        });
        if (some && sp.kind !== 'moto') { let g = cars.get(e.id); if (!g) cars.set(e.id, g = oc.createPanes(THREE)); g.show(model, id); seen.add(e.id); }
      }
      if (mine && aboard.has('me') && !G().cj?.fp && !G().cj?.busy) {
        const model = modelOf(F.root), sp = F.currentSpec;
        if (model && sp && cam.distanceTo(st.car.pos) < NEAR) order('me').forEach(([id, p], k) => { if (place(id, p, model, { ...sp, id: F.currentId }, k + 1, dt)) sat.add(id); });
      }
    }
    for (const id of people.keys()) if (!sat.has(id)) { const n = people.get(id), e = peers.get(id); hop(id); if (own?.av === n.d || id.endsWith?.('/helm')) n.o.visible = false; else if (e?.av === n.d && e.mode !== 'w' && e.mode !== 'f') n.o.visible = false; }
    if (own && !riding()) stand();
    for (const id of helms.keys()) if (!peers.get(id)?.led) dismiss(id);
    for (const [id, g] of cars) if (!seen.has(id)) { g.hide(); cars.delete(id); }
  }
  /** 그 사람 차에 남은 자리. 좌석을 모르는 차는 운전석과 옆자리 하나로 본다(추정) */
  function free(e, spec) {
    const model = modelOf(e.car), id = model?.userData.fleetId; let used = e.led ? 2 : 1; for (const p of peers.values()) if (p.mode === 'p' && (p.with ? p.with === tagOf(e.id) : p.aboard === e.id)) used++;
    return (spec?.seats || model?.userData.seats?.length || oc?.cabinOf(id, model, spec || {})?.seats.length || 2) - used;
  }
  return { step, free, get seated() { return [...people.keys()]; } };
}
