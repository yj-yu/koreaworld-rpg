// 번들 밖 모듈(public/app-ext/fleet.js가 부름): 로켓 추진 장치가 달린 차의 날개, 팬, 분사구 움직임
// names: 움직일 부품 이름(streamer-shaders ui.fltN)
const { min: Mn, max: Mx, abs: Ma, sign: Ms, PI } = Math, clamp = v => (v < 0 ? 0 : v > 1 ? 1 : v), thrustRigs = new WeakMap();

export function thrust(root, lift, boost, dt, names) {
  if (!root) return;
  let r = thrustRigs.get(root);
  if (!r) {
    const [assembly, wing, boosters, links, rotors, seal] = names.split(',').map(n => root.getObjectByName(n));
    if (!assembly) return;
    r = { assembly, boosters, wing, links, rotors, seal, wy: wing?.position.y || 0, wz: wing?.position.z || 0, ft: 0, ang: 0, dep: 0, last: performance.now() };
    thrustRigs.set(root, r);
  }
  const now = performance.now(), el = dt ?? Mn(.1, (now - r.last) / 1e3), tgt = lift > 0 ? 1 : 0; r.last = now;
  if (r.wing && (tgt || r.ft)) {
    const ch = Mx(0, Mn(el, .1));
    r.ft += Ms(tgt - r.ft) * Mn(Ma(tgt - r.ft), ch * 2.75);
    const f = r.ft * r.ft * (3 - 2 * r.ft);
    r.wing.position.y = r.wy + .27 * f; r.wing.position.z = r.wz - .034 * f; r.wing.rotation.x = -.085 * f;
    if (r.links) { r.links.visible = f > .012; r.links.scale.y = Mx(.015, f); }
    if (r.seal) { r.seal.visible = f > .012; r.seal.scale.y = f; }
    r.ang = (r.ang + ch * 36 * f) % (PI * 2);
    r.rotors?.children.forEach((it, i) => { it.rotation.z = (i & 1 ? 1 : -1) * r.ang; });
  }
  r.dep = clamp(r.dep + Ms(tgt - r.dep) * Mn(Ma(tgt - r.dep), el * 3.4));
  r.assembly.visible = r.dep > 0;
  for (const bell of r.assembly.children) {
    bell.rotation.z = bell.userData.side * (-1.47 + 1.82 * r.dep);
    const j = bell.children[0]; j.visible = lift > 0 && r.dep > .15; j.scale.y = (.3 + .85 * lift) * r.dep;
  }
  if (r.boosters) for (const bell of r.boosters.children) { const j = bell.children[0]; j.visible = boost; j.scale.y = 1.75; }
}
