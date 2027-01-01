// The view from inside: the camera takes the place of the eyes in a cabin or on a cart and still looks where the player turns it.
// It is the hook of the main camera that the airliner and the Namsan cable car use (st.airView).
const { sin, cos, atan2, min } = Math;

/** eye: { x, y, z } kept by the ride. shelter: a roof keeps rain and snow away from the picture */
export function createSeat(G, eye, shelter = true) {
  const st = G().st, wet = () => ['rain', 'snow'].includes(G().weather?.mode);
  let turn = null, pitch0 = 0;
  const view = {
    model: null, roof: shelter, get inside() { return shelter && wet(); }, next() {}, act: () => false, step() {}, dispose() {},
    apply(cam, tgt, dt = .016) {
      if (turn) { const a = min(1, dt * 2.6), d = turn.yaw - st.camYaw; st.camYaw += atan2(sin(d), cos(d)) * a; st.camPitch += (turn.pitch - st.camPitch) * a; if ((turn.t += dt) > 1.6) turn = null; }
      cam.position.set(eye.x, eye.y, eye.z); const c = cos(st.camPitch); tgt.set(eye.x - sin(st.camYaw) * c, eye.y - sin(st.camPitch), eye.z - cos(st.camYaw) * c);
    },
  };
  return {
    /** yaw: the way to look at first */
    on(yaw, pitch = .1) { pitch0 = st.camPitch; st.airView = view; turn = { yaw: yaw + Math.PI, pitch, t: 0 }; },
    look(yaw, pitch) { turn = { yaw: yaw + Math.PI, pitch, t: 0 }; },
    get facing() { return st.camYaw + Math.PI; },
    off() { if (st.airView === view) { st.airView = null; st.camPitch = Math.max(.12, pitch0); } },
  };
}
