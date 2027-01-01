// The signboards of the markets: boards(K, [{ x, y, z, yaw, w, h, text, sub, kind, bg, ink, strip, face }]), one mesh, one draw, written with the letter sheet
//   of the shop signs (src/signs.js), so letters stay sharp and cost no memory. World metres, the middle of the board; yaw 0 looks to +z.
//   kind: 'flex' printed board | 'letters' raised metal letters on a fascia | 'lit' box lit from inside | 'round', 'arm', 'hang': read from both sides, yaw along the lane
//   strip: colour of a strip (below, or behind `sub` with 'letters'), face: 1 heavy, 2 round, 3 brush, 4 serif, 5 square, 6 pen, 8 black gothic, 9 bold gothic, 11 myeongjo, 12 fat, 13 calligraphy
//   parts: the sign as it hangs in the real street, written down piece by piece (real-signs.js), in place of all that. Telephone numbers are never copied.
const G = () => globalThis.__game;
export function boards(K, list) {
  const { THREE } = K, scene = K.scene || G().scene; let mesh = null, dead = false, timer = 0;
  function make() {
    if (dead) return;
    if (!globalThis.__signBoards) { timer = setTimeout(make, 300); return; }
    const o = list[0], B = globalThis.__signBoards(list.map(b => [b.x, b.z, Math.sin(b.yaw), Math.cos(b.yaw), b.y, b.w, b.h, b.text || '', b.sub || '', b.kind || 'flex', b.bg || (b.kind === 'letters' ? '' : '#eeece6'), b.ink || '#23262b', b.strip || '', b.face || 9, b.age ?? 12 + (Math.abs(Math.round(b.x * 7 + b.z * 13)) % 50), b.parts]));
    const n = B.v, P = new Float32Array(n * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { P[i * 3] = B.pos[i * 3] - o.x; P[i * 3 + 1] = B.pos[i * 3 + 1] - o.y; P[i * 3 + 2] = B.pos[i * 3 + 2] - o.z; }
    const put = (k, a, m, small) => g.setAttribute(k, new THREE.BufferAttribute(a, m, small)); put('position', P, 3); put('uv', B.uv, 2, true); put('color', B.col, 3); put('aSgEm', B.em, 1);
    if (globalThis.__signTurn) globalThis.__signTurn(g, B.norm); else put('normal', B.norm, 4, true);
    g.setIndex(new THREE.BufferAttribute(B.idx, 1)); g.computeBoundingSphere();
    mesh = new THREE.Mesh(g, globalThis.__signBake.material()); mesh.name = 'market-boards'; mesh.position.set(o.x, o.y, o.z); scene.add(mesh);
  }
  if (list.length) make();
  return { get mesh() { return mesh; }, dispose() { dead = true; clearTimeout(timer); mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null; } };
}
