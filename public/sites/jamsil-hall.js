import { angle, base, doors, flights, landings } from './jamsil-plan.js';

// One atlas and one mesh, including the guide lights, railings and signs.
export function buildHall(kit, entry) {
  const b = new kit.Shape(kit.THREE, { w: 512, h: 512 });
  const steel = { color: 0x879395 }, trim = { color: 0xe6ab37 };
  const teal = { color: 0x16625e }, deep = { color: 0x394850 };
  function slab(c, w, h) {
    c.fillStyle = '#c9c6bb'; c.fillRect(0, 0, w, h);
    for (let i = 1; i < w * h / 4; i++) {
      c.fillStyle = i % 2 ? '#433d321a' : '#fffcf222';
      c.fillRect((i * 97) % w, (i * i * 31 + Math.floor(i / w) * 13) % h, 1.3, 1.1);
    }
    c.strokeStyle = '#504c4550'; c.lineWidth = 2; c.strokeRect(0, 0, w, h);
  }
  const concrete = { cell: b.cell(128, 128, slab), color: 0xe7e6e4 };
  const glow = { cell: b.cell(12, 12, null, c => { c.fillStyle = '#fff7db'; c.fillRect(0, 0, 12, 12); }) };
  function sign(name, sub, color) {
    function paint(c, w, h) {
      c.fillStyle = color; c.fillRect(0, 0, w, h);
      c.fillStyle = '#fffef7'; c.textAlign = 'center'; c.font = 'bold 32px sans-serif';
      c.fillText(name, w/2, 37); c.font = 'bold 15px sans-serif'; c.fillText(sub, w/2, 59);
    }
    return { cell: b.cell(310, 68, paint, paint) };
  }
  const enter = sign('↑  관람석 입구', 'ENTRANCE', '#164361');
  const low = sign('↑  하단 관람석', 'LOWER STAND', '#124b76');
  const high = sign('↑  상단 관람석', 'UPPER STAND', '#9e431f');
  const turn = sign('상단 관람석  →', 'UPPER STAND', '#9e431f');
  const exit = sign('↑  나가는 곳', 'EXIT', '#076547');
  // Horizontal signs, with their own reading direction on each side.
  function board(x, y, z, dx, dz, cell, back) {
    const w = Math.abs(dx)*2, d = Math.abs(dz)*2;
    b.box(x, y-.03, z, w+.068, .67, d+.068, { ...deep, skip: '' });
    for (const s of [1,-1]) {
      if (s < 0 && !back) continue;
      const a = x - .04 * s * Math.sign(dz), q = z + .04 * s * Math.sign(dx);
      b.quad([a-dx*s,y,q-dz*s], [a+dx*s,y,q+dz*s], [a+dx*s,y+.61,q+dz*s],
        [a-dx*s,y+.61,q-dz*s], s > 0 ? cell : back);
    }
  }
  b.box(96.65, base - .16, 0, 12.3, .16, 38, { ...concrete, tile: 2, skip: 'bnews' });
  // Inside returns on the four cut-outs in the single-sided facade.
  for (const z of [-16.2, -8.1, 0, 8.1, 16.2]) {
    const outside = Math.abs(z) > 15, x = outside ? 101.7 : 102.35;
    b.box(x, base, z, .47, 3.11, 3.43, { ...concrete, tile: 2.9 });
    b.box(x-.26, base, z, .09, .19, 3.47, deep);
  }
  for (const z of doors) {
    b.box(103.3, base - .13, z, 1.1, .13, 4.4, concrete);
    b.box(103.88, base - .1, z, .06, .1, 4.4, trim);
    b.box(102.04, 2.98, z, .28, .08, 3.75, glow);
    board(101.91, 2.32, z, 0, 1.36, exit, enter);
  }
  // Tiled skirting, painted wayfinding strip and exposed concrete panels.
  function wall(x, z, w, d) {
    b.box(x, base, z, w, 1.09, d, { ...concrete, color: 0x568185, tile: 1.1 });
    b.box(x, 1.27, z, w, .085, d, trim);
    b.box(x, 1.355, z, w, 3.22, d, { ...concrete, tile: 2.8 });
    b.box(x, 4.575, z, w, 16.65, d, { ...concrete, tile: 4.5 });
  }
  wall(96.15, -18.94, 11.7, .17); wall(96.15, 16, 11.7, .17);
  wall(90.4, 0, .2, 5.98);
  wall(90.4, -13.63, .2, 10.67); wall(90.4, 12.12, .2, 7.7);
  b.box(90.4, 3.2, 0, .2, 18, 16.6, { ...concrete, tile: 4 });
  // Follow the underside of the balcony. The west wall must end below
  // the front rows, with clear headroom over the top landing to its east.
  const roof = x => 20.8 + .76 * (x - 90);
  function ceiling(a, u, l, r) {
    b.wall([a,roof(a),l],[u,roof(u),l],[u,roof(u),r],[a,roof(a),r], { ...concrete, tile: 3 });
  }
  ceiling(90.4, 103.7, -19, 5.85);
  ceiling(90.4, 103.7, 9.07, 16);
  ceiling(90.4, 94.5, 5.85, 9.07);
  ceiling(100.1, 103.7, 5.85, 9.07);
  const landing = landings[2][4];
  for (const z of [5.85, 9.07]) {
    b.wall([94.5,roof(94.5),z],[100,roof(100),z],[100,landing+2.18,z],[94.5,landing+2.18,z], concrete);
    b.box(97.25, landing, z, 5.5, 2.17, .1, { ...concrete, tile: 1.85 });
  }
  b.box(97.36, landing+2.15, 7.45, 5.72, .075, 3.22, { ...concrete, skip: '' });
  b.box(100.08, landing+2.15, 7.45, .16, .96, 3.28, { ...concrete, skip: '' });
  board(100.21, landing+2.26, 7.45, 0, -1.36, high);
  b.box(98.36, landing+2.08, 7.45, .15, .08, 1.86, { ...glow, skip: '' });
  // Horizontal spandrels behind the exterior columns and vertical window
  // mullions let daylight through the openings between successive levels.
  for (const z of [-18.92, 15.99]) {
    b.quad([90.4,20.8,z], [103.7,20.8,z], [103.7,roof(103.7),z], [90.4,roof(90.4),z], concrete);
  }
  for (const y of [3.27, 8.9, 14.4, 19.6, 25, 29.5]) {
    const x = y <= 3.27 ? 101.99 : y < 14 ? 102.7 : 103.68;
    b.box(x, y, -1.4, .27, 1.73, 34.5, { ...concrete, tile: 3.4 });
    b.box(x-.13, y+.22, -1.4, .12, .27, 34.5, steel);
    if (y > 29) continue;
    for (let j = -8; j < 7; j++) b.box(x, y+1.7, 2.22*j, .095, 4, .11, deep);
  }
  for (const z of [-5.6, 5.6]) board(90.92, 2.47, z, 0, -1.39, low, exit);
  for (const z of [-12.1, 0, 12.1]) board(90.53, 1.62, z, 0, -1.38, turn);
  board(94, 2.62, -15.3, -1.38, 0, high, exit);
  for (const x of [92.55,95.45]) b.box(x, base, -15.3, .09, 3.06, .09, steel);
  for (const z of [-16.9, -11, -5, 1, 7, 13]) {
    for (const x of [91.43, 99]) {
      b.box(x, 3.11, z, .22, .11, 2.74, deep);
      b.box(x, 3.075, z, .16, .044, 2.64, glow);
    }
  }
  for (const [x,u,z,v,h] of landings) {
    b.box((x+u)/2, h-.23, (z+v)/2, u-x, .23, v-z, { ...concrete, skip: '' });
    if (u < 90) continue;
    const edge = z < 0 ? z : v;
    b.box((x+u)/2, h, edge, u-x, 1, .12, teal);
    b.box((x+u)/2, h+1, edge, u-x, .07, .16, steel);
    b.box(u, h, (z+v)/2, .1, 1, v-z, teal);
    if (z > 5 && z < 10) {
      b.box(97.27, h, z, 5.46, 1, .1, teal);
      board(96.4, h+1.02, z+.07, 1.35, 0, exit);
    } else b.box(x, h, (z+v)/2, .1, 1, v-z, teal);
  }
  for (const f of flights) {
    const { point, width, steps, dx } = f;
    let prev = f.y;
    for (const { a, b: end, y } of steps) {
      const left = point(a, y, -width(a)), right = point(a, y, width(a));
      if (y > prev) {
        const p = point(a, y-.031, -width(a)), q = point(a, y-.031, width(a));
        b.quad(point(a, prev, -width(a)), point(a, prev, width(a)), q, p, { ...concrete, color: 0x989793 });
        b.quad(p, q, right, left, trim);
      }
      const nose = a + .055 / f.len;
      const l = point(nose, y, -width(nose)), r = point(nose, y, width(nose));
      b.quad(left, right, r, l, trim);
      b.quad(l, r, point(end, y, width(end)), point(end, y, -width(end)), concrete);
      prev = y;
    }
    if (dx) {
      // Meet both jambs of the hood at the end of the stairs.
      for (const w of [-1,1]) b.box(72.74, f.top, f.z + w*1.555, 1.08, 2.18, .085, concrete);
      b.box(72.74, f.top+2.14, f.z, 1.11, .48, 3.15, { ...concrete, skip: '' });
    }
    // The stair soffit follows the two slopes and the level rest exactly.
    const breaks = [0, .5 - .8/f.len, .5 + .8/f.len, 1];
    const heights = [f.y, (f.y+f.top)/2, (f.y+f.top)/2, f.top];
    for (let i = 0; i < 3; i++) {
      const t = breaks[i], u = breaks[i+1], y = heights[i], h = heights[i+1];
      const a = (k,w) => point(t,y+k,width(t)*w), d = (k,w) => point(u,h+k,width(u)*w);
      b.quad(a(-.19,-1), a(-.19,1), d(-.19,1), d(-.19,-1), concrete);
      if (dx) b.quad(a(2.56,-1), a(2.56,1), d(2.56,1), d(2.56,-1), concrete);
      for (const w of [-1, 1]) {
        b.quad(a(-.19,w), d(-.19,w), d(.53,w), a(.53,w), teal);
        if (dx) b.quad(a(.53,w), d(.53,w), d(2.56,w), a(2.56,w), concrete);
        const start = point(t,y+1.01,(width(t)-.095)*w);
        const finish = point(u,h+1.01,(width(u)-.095)*w);
        b.bar(start, finish, .042, steel);
        const posts = Math.ceil((u-t)*f.len/1.9);
        for (let k = 0; k <= posts; k++) {
          if (k === 0 && i) continue;
          const v = t + (u-t)*k/posts, j = y + (h-y)*k/posts;
          const at = point(v, j+.45, (width(v)-.095)*w);
          b.box(at[0], at[1], at[2], .045, .57, .045, steel);
        }
      }
    }
    for (const i of [3, Math.floor(steps.length/2), steps.length-4]) {
      const { a, y } = steps[i], [x,,z] = point(a, y, 0);
      if (dx) b.box(x, y+2.24, z, .16, .18, 1.81, { ...glow, skip: '' });
      else b.box(x, y-.46, z, 1.81, .08, .16, glow);
    }
  }
  // Bring the overhead strips down from the beams instead of leaving
  // lights suspended in the open stairwell.
  for (const x of [91.43, 99]) {
    b.box(x, 3.22, -1.7, .38, .28, 34.3, deep);
  }
  const mesh = b.mesh({ side: kit.THREE.DoubleSide, roughness: .8 });
  mesh.name = 'Jamsil east gates';
  mesh.castShadow = false;
  mesh.position.set(entry.x + .5, entry.y, entry.z + 2.5);
  mesh.rotation.y = angle;
  mesh.updateMatrix(); kit.scene.add(mesh);
  const stop = kit.glow(mesh.material, 1.3, .55);
  return () => { stop(); b.dispose(); };
}
