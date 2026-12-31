// A visitor in the dome: stands beside the telescope, looks about, bends down to the eyepiece and asks for the next thing. Walking off first leaves the eyepiece, then
//   the room, and puts the player back where the stairs began. The place, the sky and the telescope belong to site.js.
import { visitor } from '../lib/visitor.js';
import { createEyepiece } from './eyepiece.js';

const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
const EYES = 1.55;
const STALE = 10 * 60e3; // ms of the sky after which the view is painted again
const { PI, sin, cos, min, max, hypot } = Math;

let file = null;
function catalogue() {
  file ||= fetch(new URL('../data/stars-bsc5.json', import.meta.url)).then(r => { if (!r.ok) throw new Error(`stars-bsc5.json ${r.status}`); return r.json(); }).then(d => d.s);
  file.catch(() => { file = null; });
  return file;
}

/** room: { at: [x, y, z] middle of the floor, r, mount: turn of the telescope }, view(): { target, night, dome, t, ready } , left(): once when it is over */
export function enter(K, room, view, left) {
  const G = K.G();
  const { st } = G;
  const from = st.pos.clone(), sameTrip = visitor(K);
  const small = !!G.mobile?.lowSpecActive || G.env?.quality === 'low';
  const eyepiece = createEyepiece(K.THREE, K.scene, small);
  const ahead = [sin(room.mount), cos(room.mount)];
  // behind the telescope and a step to its side
  const off = room.r * .58;
  const stand = [room.at[0] - ahead[0] * off + ahead[1] * .7, room.at[1], room.at[2] - ahead[1] * off - ahead[0] * .7];
  let stars = null;
  let looking = false;
  let painted = '';
  let paintedAt = 0;
  let t = 0;
  let free = 1;
  let over = false;

  catalogue().then(s => { stars = s; }, () => { stars = []; });
  st.camYaw = room.mount - PI;
  st.camPitch = -.35;

  // Returning to the same hill can move by less than the room's radius.
  // A replacement seat or a different visitor also owns the camera now.
  const inRoom = () => st.seat === hold && sameTrip() && st.mode === 'walk' &&
    hypot(st.pos.x - stand[0], st.pos.z - stand[2]) <= 40;
  function end(back = true) {
    if (over) return;
    const returnToStairs = back && inRoom();
    over = true;
    eyepiece.dispose();
    if (st.seat === hold) st.seat = null;
    if (returnToStairs) { st.pos.copy(from); st.vy = 0; st.onGround = true; }
    left(returnToStairs);
  }
  function hold(dt) {
    if (over) return false;
    if (!inRoom()) { end(false); return false; }
    t += dt;
    if (t > free && MOVE.some(k => G.keys?.has(k))) {
      if (!looking) { end(); return false; }
      looking = false;
      eyepiece.hide();
      painted = '';
      free = t + .8;
    }
    st.pos.set(...stand);
    st.yaw = room.mount;
    st.vy = 0;
    st.onGround = true;
    G.velVec?.set(0, 0, 0);
    const body = G.getPerson?.();
    if (body) { body.position.copy(st.pos); body.rotation.set(0, st.yaw, 0); }
    return true;
  }
  hold.jump = true;
  hold.focusY = EYES;
  hold.doing = { do: 'hands_lap', still: true };
  G.hands?.stop?.();
  st.pos.set(...stand);
  st.seat = hold;

  return {
    get looking() { return looking; },
    get over() { return over; },
    eyepiece,
    look() { looking = true; painted = ''; },
    /** the telescope goes to something else: up from the eyepiece until it is there */
    wait() { eyepiece.hide(); painted = ''; },
    step(dt) {
      if (over) return;
      if (!inRoom()) return end(false);
      const { camera } = G;
      // the room is too small for a camera behind the back: look through the visitor's own eyes
      st.camPitch = min(.9, max(-1.35, st.camPitch));
      const [a, p] = [-st.camYaw, st.camPitch];
      const face = [sin(a) * cos(p), -sin(p), -cos(a) * cos(p)];
      camera.position.set(stand[0] + sin(a) * .35, stand[1] + EYES, stand[2] - cos(a) * .35);
      camera.lookAt(camera.position.x + face[0], camera.position.y + face[1], camera.position.z + face[2]);
      camera.updateMatrixWorld();
      if (!looking) return;
      const v = view();
      if (!v.target || !v.ready) { if (painted) this.wait(); return; }
      if (stars && !eyepiece.busy && (painted !== v.target.id || Math.abs(v.t - paintedAt) > STALE)) {
        painted = v.target.id;
        paintedAt = v.t;
        eyepiece.show(v.target, v.night, v.dome, v.t, stars);
      }
      eyepiece.step(dt, camera);
    },
    end,
  };
}
