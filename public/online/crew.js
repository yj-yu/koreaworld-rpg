// 친구들의 차 안 (번들 밖 모듈): 운전하는 친구, 같이 탄 친구, 친구 차에 탄 나, 내 차에 탄 친구를 좌석에 앉혀 밖에서도 보이게 한다.
// 자세와 유리는 carjack/occupants.js, 스쿠터 자세는 carjack.js의 것을 그대로 쓴다.
// 서버는 누구 차에 탔는지 보내지 않아, 같이 타는 중(p)인 사람은 탈 때 가장 가까운 운전자의 차에 탄 것으로 본다(추정).
const NEAR = 60, JOIN = 12, LEAVE = 60;

export function createCrew({ THREE, st, peers, getPerson, myId, riding }) {
  const cars = new Map(), people = new Map(), G = () => globalThis.__game || {};
  let oc = null, asked = false, me = null, meShown = false;
  function load() {
    if (asked) return; asked = true;
    import(new URL('../carjack/occupants.js', import.meta.url).href).then(m => { oc = m; }).catch(() => { asked = false; });
  }
  const avatarOf = p => p?.children.find(o => o.visible && o.name === 'seoul-quaternius-avatar');
  const modelOf = root => root?.children.find(o => o.userData.fleetId);
  // 오토바이는 앞이 운전자, 뒤가 같이 탄 사람이다. 뒷사람 손은 앞사람 허리께에 온다
  function mount(n, model, i) {
    const w = n.d.obj, cj = G().cj; if (!cj?.fitRider || n.d.acts || i > 1) return false;
    if (n.moto?.w !== w) { n.fit?.clear(); n.fit = undefined; n.d.step(0, 0); n.moto = cj.fitRider(w) || null; saddle(n.moto); n.d.still?.(); }
    if (n.moto) oc.placeAt(THREE, n.o, model, 0, i ? .03 : 0, i ? -.44 : 0);
    return !!n.moto;
  }
  function saddle(pose) { for (const { b, q, p } of pose?.joints || []) { if (p) { b.position.copy(p); b.matrixAutoUpdate = true; } b.quaternion.copy(q); } }
  function free(n) {
    n.fit?.clear(); for (const { b, q0, p0 } of n.moto?.joints || []) { b.quaternion.copy(q0); b.position.copy(p0); }
    if (n.atWheel) n.d?.acts?.stop?.('drive');
    n.fit = n.moto = undefined; n.atWheel = null;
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
  function leave() { if (!me) return; free(me); me = null; if (meShown) { const p = getPerson?.(); if (p && riding()) p.visible = false; } meShown = false; }

  /** 친구들 자리를 옮긴 뒤 매 프레임 부른다. cam: 카메라 자리 */
  function step(dt, cam) {
    const seen = new Set(), sat = new Set(), F = G().fleet, specs = F?.specs || {};
    let meSat = false;
    if (peers.size && cam && [...peers.values()].some(e => e.mode === 'd' || e.mode === 'a' || e.mode === 'p')) load();
    if (oc && cam) {
      // 차마다 탄 사람: 운전자, 그다음 같이 탄 사람(누가 보아도 같은 차례가 되도록 id 순서)
      const drivers = [...peers.values()].filter(e => (e.mode === 'd' || e.mode === 'a') && e.has), mine = st.mode === 'drive' && !F?.phoneTaxi ? { id: 'me', x: st.car.pos.x, z: st.car.pos.z, mine: true } : null;
      const aboard = new Map(), board = (car, id, e) => { (aboard.get(car) || aboard.set(car, []).get(car)).push([id, e]); };
      for (const e of peers.values()) {
        if (e.mode !== 'p') { e.aboard = null; continue; }
        const all = mine ? [...drivers, mine] : drivers, far = c => Math.hypot(c.x - e.x, c.z - e.z);
        let c = all.find(c => c.id === e.aboard);
        if (!c || far(c) > LEAVE) c = all.filter(c => far(c) < JOIN).sort((a, b) => far(a) - far(b))[0];
        e.aboard = c?.id ?? null; if (c) board(c.id, e.id, e);
      }
      const ridden = riding(); if (ridden && peers.get(ridden)) board(ridden, myId() || 'me', null);
      const order = id => (aboard.get(id) || []).sort((a, b) => (a[0] < b[0] ? -1 : 1));
      for (const e of drivers) {
        const model = modelOf(e.car), id = model?.userData.fleetId, sp = specs[id];
        if (!model || !sp || !e.car.visible || !e.root.visible || Math.hypot(e.root.position.x - cam.x, e.root.position.y - cam.y, e.root.position.z - cam.z) > NEAR) continue;
        const spec = { ...sp, id };
        let some = place(e.id, e, model, spec, 0, dt); if (some) sat.add(e.id);
        order(e.id).forEach(([who, p], k) => {
          if (p) { if (place(who, p, model, spec, k + 1, dt)) { some = true; sat.add(who); } }
          else if (sitMe(model, spec, k + 1, dt)) some = meSat = true;
        });
        if (some && sp.kind !== 'moto') { let g = cars.get(e.id); if (!g) cars.set(e.id, g = oc.createPanes(THREE)); g.show(model, id); seen.add(e.id); }
      }
      if (mine && aboard.has('me') && !G().cj?.fp && !G().cj?.busy) {
        const model = modelOf(F.root), sp = F.currentSpec;
        if (model && sp && cam.distanceTo(st.car.pos) < NEAR) order('me').forEach(([id, p], k) => { if (place(id, p, model, { ...sp, id: F.currentId }, k + 1, dt)) sat.add(id); });
      }
    }
    for (const id of people.keys()) if (!sat.has(id)) { const n = people.get(id), e = peers.get(id); hop(id); if (e?.av === n.d && e.mode !== 'w' && e.mode !== 'f') n.o.visible = false; }
    for (const [id, g] of cars) if (!seen.has(id)) { g.hide(); cars.delete(id); }
    if (!meSat) leave();
  }
  // 친구 차에 탄 나: 걷는 자세 위에 앉은 자세를 매 프레임 덮어쓴다
  function sitMe(model, sp, i, dt) {
    const p = getPerson?.(), w = avatarOf(p); if (!w || w.userData.sits) return false;
    if (me && (me.d.obj !== w || me.model !== model)) leave();
    if (!me) { const d = { obj: w, step() {}, still: () => w.userData.settle?.() }; me = { o: p, d, model }; }
    const cabin = sp.kind !== 'moto' && oc.cabinOf(sp.id, model, sp), at = sp.kind === 'moto' ? 0 : cabin && cabin.seats[seatFor(cabin, i)]?.[0];
    if (sp.kind === 'moto') { if (!mount(me, model, i)) return false; saddle(me.moto); }
    else {
      if (at == null) return false;
      const s = seatFor(cabin, i); if (me.fit && me.fit.i !== s) { me.fit.clear(); me.fit = undefined; }
      if (me.fit === undefined) me.fit = oc.fitSeat(THREE, w, cabin, s, false) || null;
      if (!me.fit) return false;
      me.fit.apply(); oc.placeAt(THREE, p, model, at);
    }
    w.userData.settle?.(); me.fit?.pack();
    p.position.sub(w.position.clone().applyQuaternion(p.quaternion)); return p.visible = meShown = true;
  }
  return { step, get seated() { return [...people.keys()]; }, get me() { return !!me; } };
}
