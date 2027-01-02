// Getting on, the ride itself and getting off. The player holds a seat of the ride (st.seat) and sees through the rider's eyes (st.airView).
import { atSeat, finishRide, releaseSeat, nextSeatView } from '../visit.js';
import { SIT } from '../passengers.js';
const { hypot, sin, cos, atan2, PI, min, max, ceil, abs } = Math;
const EYE = .72; // the rider's eyes above the seat (estimate)

/** @param host { THREE, g, say, park, gateOf, ticket, riders, now(kind), start(kind): a run by the player's own power, pose(kind), seat(kind, i) -> { p, q } } */
export function createSeat({ THREE, g, say, park, gateOf, ticket, riders, now, start, pose, seat, signal, landing }) {
  let ride = null, told = 0;
  const look = new THREE.Vector3(), eye = new THREE.Vector3(), face = new THREE.Vector3(), U = new THREE.Vector3();
  function leave(note) {
    const r = ride; if (!r) return; ride = null;
    releaseSeat(g(), r, landing);
    if (note) say(note);
  }
  async function board(kind, allowed = () => true) {
    const G = g(), st = G.st, current = ticket.rider();
    const free = () => !signal?.aborted && !ride && !st.seat && st.mode === 'walk' && current() && allowed();
    if (!free()) return;
    const busy = state => say('운행 중이에요. {n}초 뒤에 탈 수 있어요.', { n: ceil(state.left) });
    const first = now(kind);
    if (first.on) return busy(first);
    if (!ticket.has() && !await ticket.buy(() => free() && !now(kind).on)) return;
    if (!free()) return;
    let s = now(kind); if (s.shut) { start(kind); s = now(kind); } if (s.on) return busy(s);
    const ends = Date.now() + (s.left + park.LENGTH[kind]) * 1000;
    pose(kind); let i = 0, best = 1e9; // in a train the first free row, for the view; elsewhere the nearest seat
     park.seats[kind].forEach((_, k) => { if (riders.taken(kind, k)) return; const { p } = seat(kind, k), d = park.isWay(kind) ? k : hypot(p.x - st.pos.x, p.z - st.pos.z); if (d < best) { best = d; i = k; } });
    const at = gateOf[kind], r = ride = { kind, i, ends, inside: true, went: false, current, from: [st.pos.x, st.pos.y, st.pos.z], back: atan2(st.pos.x - at.x, st.pos.z - at.z), yaw: null, dist: st.camDist, q: new THREE.Quaternion(), p: new THREE.Vector3() };
    r.view = { model: null, inside: true, act: () => true, step() {}, next() { if (ride === r) nextSeatView(g, r, 9); }, dispose: () => { if (ride === r) leave(); }, apply(cam, tgt) {
      if (ride !== r || !r.inside || !atSeat(st, r)) return; const a = st.camYaw - r.yaw, cp = cos(st.camPitch);
      eye.set(0, EYE, .12).applyQuaternion(r.q).add(r.p); look.set(-sin(a) * cp, -sin(st.camPitch), -cos(a) * cp).applyQuaternion(r.q); cam.position.copy(eye); tgt.copy(eye).addScaledVector(look, 10); cam.up.set(0, 1, 0).applyQuaternion(r.q);
    } };
    st.camPitch = .1;
    r.ctl = () => {
      if (ride !== r) return false;
      if (signal?.aborted || !atSeat(st, r)) { leave(); return false; }
      if (finishRide(r, now(kind), G.keys, leave)) return false;
      step(st); return true;
    };
    // The phone can return to the player's own body without teleporting.
    globalThis.addEventListener?.('koop:body', r.view.dispose);
    r.ctl.reservesKey = true; // Keep F on the ride without allowing a map jump.
    r.ctl.focusY = 1.15; r.ctl.doing = { sit: SIT }; st.seat = r.ctl; st.airView = r.view; step(st); st.camYaw = r.yaw + PI;
    const touch = globalThis.document?.body?.classList?.contains('mb-touch');
    const hint = touch ? '{n}초 뒤에 출발해요. 눈 모양 버튼으로 밖에서 볼 수 있고, 출발 전에 움직이면 내려요.'
      : '{n}초 뒤에 출발해요. C 키로 밖에서 볼 수 있고, 출발 전에 움직이면 내려요.';
    say(told++ ? '{n}초 뒤에 출발해요.' : hint, { n: max(1, ceil(s.left)) });
  }
  function step(st) {
    const r = ride, G = g(); pose(); const { p, q } = seat(r.kind, r.i); r.q.copy(q); r.p.copy(p);
    face.set(0, 0, 1).applyQuaternion(r.q); U.set(0, 1, 0).applyQuaternion(r.q); const yaw = r.yaw != null && (abs(face.y) > .9 || U.y < .1) ? r.yaw : atan2(face.x, face.z); // upside down the heading of before holds
    if (r.yaw != null && r.inside) st.camYaw += atan2(sin(yaw - r.yaw), cos(yaw - r.yaw)); r.yaw = yaw;
    U.multiplyScalar(-SIT); st.pos.copy(r.p).add(U); st.yaw = yaw; st.vy = 0; st.onGround = true; G.velVec?.set(0, 0, 0);
    const who = G.getPerson?.(), av = typeof G.avatar === 'function' ? G.avatar() : G.avatar; if (who) { who.position.copy(st.pos); who.quaternion.copy(r.q); who.visible = !r.inside; } av?.sit?.(SIT);
  }

  return { board, leave, get ride() { return ride; } };
}
