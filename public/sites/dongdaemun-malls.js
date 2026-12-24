// The fashion malls along Jangchungdan-ro, opposite the DDP: Migliore, Hello apM, Doota Mall, Good Morning City and, behind them,
//   Hyundai City Outlets. The buildings themselves stand in the map (outlines and heights of Overture, chunk 5_-1, and the
//   models doota-mall and goodmorning-city); this file hangs on their walls what makes them malls: screens, signs, lit lines,
//   doors with canopies, shop windows, the stage in front of Migliore. Heights in the map: Doota 156.2 m (34 floors), Migliore
//   90.6, Hello apM 63.2, Good Morning City 56, Hyundai 99.6. Sizes and places of signs and screens are estimates (추정).
// Draws: one mesh for all that stands still, one unlit mesh for the screens, the running
//   lights and their shine on the paving; it only adds light, so the screens lie on dark frames. The two dancers are people of the
//   avatar module, there only while there is a show and somebody near; those who watch are street guests of npc.js.
// To do: shopping on real floors with haggling (what is bought is worn), a stamp round, the style of the day, a cover dance.
import { MALLS, FOODS, THEMES, isOpen, nightOf, signs, racks, haggle, dressed, themeOf, judge, showOn, beatAt, press, danceScore, hash, LEAD, CALLS, DANCE } from './dongdaemun-malls-rules.js';
import { paint } from './dongdaemun-malls-art.js';
import { kstDate } from '../lib/kr-holidays.js';
import { TOPS, LEGS, FEET, readProfile } from '../people/wardrobe.js';
const { cos, sin, atan2, hypot, floor, min, max, random } = Math;

export async function create(kit) {
  const { THREE: T, st, g } = kit, G = () => globalThis.__game, pause = () => new Promise(r => requestAnimationFrame(r)), tr = kit.tr;
  const s = new kit.Shape(T, { w: 1024, h: 1024, lit: 1 }), { C, wide, tall } = await paint(s, pause); await pause();
  const floorAt = (x, z) => { const y = kit.ground(x, z), t = g.surfaceAt?.(x, z, y + .6, 1.2) ?? G()?.surfaceAt?.(x, z, y + .6, 1.2); return Number.isFinite(t) && Math.abs(t - y) < .6 ? max(t, y) : y; };

  // A wall seen from the street: u metres to the right of its middle, y up from its foot, v out of it.
  const wall = (ox, oz, nx, nz, foot) => { const l = hypot(nx, nz), n = [nx / l, nz / l]; return { at: (u, y, v) => [ox + n[1] * u + n[0] * v, foot + y, oz - n[0] * u + n[1] * v], yaw: atan2(n[0], n[1]), foot }; };
  const between = (a, b, foot) => wall((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[1] - b[1], b[0] - a[0], foot); // a: left end, b: right end
  const mig = between([2703.6, -152.1], [2724.9, -187.5], 28.8), migS = between([2662.7, -161], [2703.6, -152.1], 28.8), apm = between([2665.1, -80.8], [2685, -114.7], 28.7), apmS = between([2640, -95.6], [2665.1, -80.8], 28.7);
  const doota = wall(2705.4, -246.3, cos(.062), -sin(.062), 28.2), gm = between([2604.3, -10.7], [2632.5, -58.4], 27.5), hy = wall(2648.3, -248.5, 1, -.06, 28.1);
  const panel = (F, u, y, v, w, h, cell, o) => s.wall(F.at(u - w / 2, y, v), F.at(u + w / 2, y, v), F.at(u + w / 2, y + h, v), F.at(u - w / 2, y + h, v), { cell, ...o });
  const box = (F, u, y, v, w, h, d, o) => { const [x, Y, z] = F.at(u, y, v); s.box(x, Y, z, w, h, d, { yaw: F.yaw, ...o }); };
  const solids = [], solid = (F, u, y, v, w, h, d, roof) => { const [x, Y, z] = F.at(u, y, v); solids.push({ x, z, w, d, yaw: F.yaw, y0: Y, y1: Y + h, roof }); };

  // ---- the second mesh: pictures that change (kind 0 wide, 1 tall), lines whose light runs (kind 2)
  const P = [], U = [], K = [], I = [], live = [], uv = (i, a, b) => { U[i * 2] = a; U[i * 2 + 1] = b; };
  const quad = (F, u, y, v, w, h, kind, o = {}) => {
    const k = P.length / 3, c = s.col.set(o.color ?? 0xffffff), v1 = o.v1 ?? v; P.push(...F.at(u - w / 2, y, v), ...F.at(u + w / 2, y, v1), ...F.at(u + w / 2, y + h, v1), ...F.at(u - w / 2, y + h, v)); for (let i = 0; i < 4; i++) { K.push(c.r, c.g, c.b); uv(k + i, 0, 0); } I.push(k, k + 1, k + 2, k, k + 2, k + 3);
    live.push({ k, kind, n: o.n ?? live.length, a: o.a ?? 0, b: o.b ?? 1, stage: !!o.stage, at: o.phase ?? live.length * .37 });
  };
  const screen = (F, u, y, v, w, h, kind, o) => { box(F, u, y - .3, v - .2, w + .6, h + .6, .36, { color: 0x0c0d0f, skip: 'bn' }); quad(F, u, y, v, w, h, kind, o); };
  const line = (F, u, y, v, h, color, w = .55) => { box(F, u, y, v - .16, w + .16, h, .3, { color: 0xb9bdc1, skip: 'bn' }); quad(F, u, y, v + .02, w, h, 2, { color }); };
  const band = (F, u, y, v, w, h = .7, color = 0xffffff) => box(F, u, y, v, w, h, .4, { cell: C.led, color, skip: 'bn' });

  // Migliore
  const AMBER = 0xffdca8, WHITE = 0xfff4e0, CYAN = 0x7ce4ff, PINK = 0xff7cc2, BLUE = 0xa8d2ff;
  panel(mig, 0, 5.3, .35, 40.4, 15, C.glaze, { tile: 5 }); for (const u of [-20.4, 20.4]) box(mig, u, 0, .3, .7, 21, .7, { color: 0xd8d2c8, skip: 'bn' }); box(mig, 0, 20.3, .35, 41.4, .8, .7, { color: 0xd8d2c8, skip: 'n' });
  screen(mig, 0, 9.2, .75, 18.6, 10.5, 0); for (const u of [-15, 15]) screen(mig, u, 8.6, .75, 5.6, 11.5, 1);
  for (const u of [-20.2, -6.7, 0, 6.7, 13.4, 20.2]) line(mig, u, 22, .35, 57, AMBER); line(mig, -13.4, 45, .35, 34, AMBER); for (const u of [-13, 0, 13]) line(migS, u, 12, .35, 66, AMBER);
  box(mig, -13.4, 23.5, .3, 5.9, 18.6, .5, { color: 0x4c0f18, skip: 'n' }); panel(mig, -13.4, 23.8, .57, 5.6, 18, C.migV);
  box(mig, 0, 80, .3, 32, 5.4, .5, { color: 0x4c0f18, skip: 'n' }); panel(mig, 0, 80.3, .57, 30, 4.8, C.migE); box(migS, 4, 80, .3, 19, 5.4, .5, { color: 0x4c0f18, skip: 'n' }); panel(migS, 4, 80.3, .57, 18, 4.8, C.migK);
  band(mig, 0, 89.2, .25, 41.4); band(migS, 0, 89.2, .25, 42);
  entrance(mig, -11.8, 15, C.migE, 7.5); panel(mig, 8.2, .35, .3, 23, 2.8, C.show, { tile: 11.5, tileY: 3 }); box(mig, 8.2, 0, .3, 23.4, .35, .5, { cell: C.stone, tile: 2, skip: 'bn' });

  // Hello apM: its shops have their own doors and signs, so the way in is where the row of shops has a gap
  screen(apm, 0, 8.4, .6, 23.4, 13.3, 0); for (const u of [-15.9, 15.9]) screen(apm, u, 8.4, .6, 6.3, 13, 1);
  for (let i = 0; i < 9; i++) line(apm, -18.8 + i * 4.7, 24, .35, 30, i & 1 ? PINK : CYAN); for (let i = 0; i < 6; i++) line(apmS, -13 + i * 5.2, i === 1 ? 32 : 9, .35, i === 1 ? 29 : 52, i & 1 ? CYAN : PINK);
  box(apm, 0, 55, .3, 27.4, 5.4, .5, { color: 0x0c1030, skip: 'n' }); panel(apm, 0, 55.3, .57, 26, 4.9, C.apmE); box(apmS, -7.8, 12, .3, 5.8, 18.4, .5, { color: 0x0c1030, skip: 'n' }); panel(apmS, -7.8, 12.2, .57, 5.6, 17.8, C.apmV);
  band(apm, 0, 61.9, .25, 39.4, .7, CYAN); band(apmS, 0, 61.9, .25, 29, .7, PINK); entrance(apm, 4.3, 4.8, C.apmE, 0, 28, 0);
  await pause();

  // Doota Mall: lines on the corners of the tower, two rings at its crown, pictures beside the glass entrance of the model
  const o8 = [[-23.7, 8.5], [-19.3, 12.95], [19.3, 12.95], [23.7, 8.5], [23.7, -8.5], [19.3, -12.95], [-19.3, -12.95], [-23.7, -8.5]];
  o8.forEach((p, i) => { const q = o8[(i + 1) % 8], a = doota.at(p[0], 0, p[1]), b = doota.at(q[0], 0, q[1]), F = between([a[0], a[2]], [b[0], b[2]], 28.2), w = hypot(a[0] - b[0], a[2] - b[2]) + .3; band(F, 0, 146.6, .1, w, 1.1, BLUE); band(F, 0, 154.6, .1, w, 1.3, WHITE); });
  for (const u of [-18.9, 18.9]) line(doota, u, 36, 12.9, 110, BLUE, .9); for (const u of [-9.5, 0, 9.5]) line(doota, u, 36, 12.9, 110, WHITE, .7);
  for (const k of [-1, 1]) { const a = doota.at(23.7 * k, 0, 0), F = wall(a[0], a[2], a[0] - doota.at(0, 0, 0)[0], a[2] - doota.at(0, 0, 0)[2], 28.2); for (const u of [-8, 0, 8]) line(F, u, 36, .1, 110, u ? BLUE : WHITE, .8); }
  screen(doota, -14.6, 13.4, 13.95, 17, 9.6, 0); screen(doota, 18.6, 9.4, 13.95, 8.4, 17.4, 1); box(doota, -14.6, 25.2, 13.6, 18.2, 3.8, .5, { color: 0x0d2138, skip: 'n' }); panel(doota, -14.6, 25.4, 13.9, 17.6, 3.4, C.dootaE);
  band(doota, 0, 32.4, 13.5, 49, .6, BLUE);

  // Good Morning City: its round corner screen, the poster and the name light up
  const bay = [[4.4, 1], [6, 1.65], [8.5, 2.3], [11, 2.45], [13.5, 2.15], [15.3, 1.4]]; for (let i = 0; i < 5; i++) { const [a, v] = bay[i], [b, w] = bay[i + 1]; s.quad(gm.at(a - 27.7, 21.2, v + .26), gm.at(b - 27.7, 21.2, w + .26), gm.at(b - 27.7, 28.8, w + .26), gm.at(a - 27.7, 28.8, v + .26), { color: 0x0c0d0f }); quad(gm, (a + b) / 2 - 27.7, 21.4, v + .3, b - a, 7.2, 0, { a: (a - 4.4) / 10.9, b: (b - 4.4) / 10.9, v1: w + .3, phase: .2, n: 2 }); }
  screen(gm, 8.5, 11.3, 1.5, 9.9, 20.4, 1); panel(gm, 8.5, 39.4, 1.1, 18.6, 4.96, C.gmK, {}); box(gm, 8.5, 39.2, .85, 19, 5.4, .4, { color: 0x0a3140, skip: 'n' }); band(gm, 0, 54.6, .75, 55, .7, 0x7df2dd); for (const u of [-9.5, 25.8]) line(gm, u, 8, .75, 46, 0x7df2dd);
  // Hyundai City Outlets, a street further back
  box(hy, 0, 88.4, .3, 25, 5.4, .6, { color: 0x1b1813, skip: 'n' }); panel(hy, 0, 88.7, .64, 24, 4.7, C.hyK); band(hy, 0, 98.6, .25, 26, .7, 0xffdf9e); for (const u of [-12.4, 12.4]) line(hy, u, 30, .35, 57, 0xffdf9e);

  /** doors under a canopy on slim posts, two steps up; sign: over the edge of the canopy */
  function entrance(F, u, w, sign, signW, roofW = w + 1.4, posts = 1) {
    const cu = posts ? u : 0, up = posts ? .3 : 0, h = 4;
    if (up) for (const [y, d] of [[0, 3.9], [.15, 3.4]]) { box(F, u, y, d / 2, w + 1.6, .15, d, { cell: C.stone, tile: 1.6, tileY: .15, skip: 'bn', top: C.stone }); solid(F, u, y, d / 2, w + 1.6, .15, d, true); }
    panel(F, u, up, .45, w, h, C.doors, { tile: 10.4, tileY: 5 }); for (const k of [-1, 1]) box(F, u + k * (w / 2 + .2), up, .4, .4, h, .8, { color: 0xc9cdd0, skip: 'bn' }); box(F, u, up + h, .5, w + .8, .3, 1, { color: 0xc9cdd0, skip: 'n' });
    box(F, cu, 4.75, 1.75, roofW, .42, 3.5, { color: 0x3a3f44, skip: 'bn' }); const [a, b, c, d] = [F.at(cu - roofW / 2, 4.75, 0), F.at(cu + roofW / 2, 4.75, 0), F.at(cu + roofW / 2, 4.75, 3.5), F.at(cu - roofW / 2, 4.75, 3.5)]; s.wall(a, b, c, d, { cell: C.spots, tile: 2.4, tileY: 1.4 });
    band(F, cu, 4.68, 3.52, roofW + .1, .16); if (signW) panel(F, cu, 5.16, 3.2, signW, signW * .168, sign); else { panel(F, u, 5.16, 3.2, 7, 1.32, sign); signW = 7; } box(F, signW === 7 ? u : cu, 5.16, 3.08, signW + .3, signW * .19, .18, { color: 0x1b1d22, skip: 'b' });
    if (posts) for (const k of [-1, -.36, .36, 1]) { const q = cu + k * (roofW / 2 - .5); s.bar(F.at(q, 0, 3.15), F.at(q, 4.8, 3.15), .11, { color: 0xb4b9bd, sides: 8 }); solid(F, q, 0, 3.15, .24, 4.7, .24); }
  }

  // ---- the stage in front of Migliore, looking to the road
  const SU = 11.5, SV = 9.5, sy = (() => { const [x, , z] = mig.at(SU, 0, SV); return max(...[-4, 0, 4].map(d => floorAt(...((p) => [p[0], p[2]])(mig.at(SU + d, 0, SV))))) - mig.foot || kit.ground(x, z) - mig.foot; })();
  box(mig, SU, sy - .4, SV, 9, 1.3, 5, { color: 0x2a2b31, top: C.deck, skip: 'b' }); solid(mig, SU, sy, SV, 9, .9, 5, true); quad(mig, SU, sy + .18, SV + 2.53, 8.6, .1, 2, { color: PINK }); quad(mig, SU, sy + .72, SV + 2.53, 8.6, .1, 2, { color: CYAN });
  for (let i = 0; i < 3; i++) { box(mig, SU - 4.5 - .2 - i * .35, sy, SV, .4, .75 - i * .25, 1.6, { color: 0x34353b }); solid(mig, SU - 4.7 - i * .35, sy, SV, .4, .75 - i * .25, 1.6, true); }
  screen(mig, SU, sy + 1.55, SV - 2.1, 6.9, 3.9, 0, { stage: 1 }); solid(mig, SU, sy + .9, SV - 2.3, 7.4, 4.6, .4);
  const truss = (a, b, w = .32) => { const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), L = d.length(), up = Math.abs(d.y) > L * .7 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0), p = d.clone().normalize(), q = up.cross(p).normalize(), r = p.clone().cross(q), pt = (t, i) => { const k = i & 3, e = [[-1, -1], [1, -1], [1, 1], [-1, 1]][k]; return A.clone().addScaledVector(d, t).addScaledVector(q, e[0] * w / 2).addScaledVector(r, e[1] * w / 2).toArray(); }; for (let i = 0; i < 4; i++) s.bar(pt(0, i), pt(1, i), .025, { color: 0xc4c8cc, sides: 4 }); const n = Math.round(L / .5); for (let j = 0; j < n; j++) for (let i = 0; i < 4; i += 1) s.bar(pt(j / n, i + j), pt((j + 1) / n, i + j + 1), .012, { color: 0xaeb3b8, sides: 3 }); };
  for (const k of [-1, 1]) { truss(mig.at(SU + 4.1 * k, sy + .9, SV - 2.2), mig.at(SU + 4.1 * k, sy + 6.3, SV - 2.2)); solid(mig, SU + 4.1 * k, sy + .9, SV - 2.2, .36, 5, .36); box(mig, SU + 4.05 * k, sy + .9, SV + 1.6, .62, 1.5, .55, { color: 0x17181b }); solid(mig, SU + 4.05 * k, sy + .9, SV + 1.6, .62, 1.5, .55); }
  truss(mig.at(SU - 4.3, sy + 6.2, SV - 2.2), mig.at(SU + 4.3, sy + 6.2, SV - 2.2)); [-3, -1.8, -.6, .6, 1.8, 3].forEach((u, i) => { box(mig, SU + u, sy + 5.65, SV - 1.95, .3, .34, .36, { color: 0x1a1b1f }); panel(mig, SU + u, sy + 5.69, SV - 1.76, .22, .24, C.led, { color: [PINK, CYAN, AMBER][i % 3] }); });
  // the light of the screens on the paving: added to what is there, brightest at the wall
  const pool = (F, u0, u1, v0, v1, color, n = 4) => { const A = s.col.clone().set(color), nu = Math.round((u1 - u0) / n), nv = Math.round((v1 - v0) / n), k0 = P.length / 3, y = (u, v) => { const [x, , z] = F.at(u, 0, v); return floorAt(x, z) + .13 - F.foot; };
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu, b = j / nv, u = u0 + (u1 - u0) * a, v = v0 + (v1 - v0) * b, e = (1 - b) ** 1.6 * min(1, 4 * a, 4 * (1 - a)); P.push(...F.at(u, y(u, v), v)); K.push(A.r * e, A.g * e, A.b * e); uv(P.length / 3 - 1, 0, 0); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = k0 + j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, b + 1, a, b + 1, a + 1); } pools.push([k0, P.length / 3]); };
  const pools = []; pool(mig, -26, 26, .6, 15, 0xa8866a, 3); pool(apm, -24, 24, .6, 12, 0x6a7ab8, 3); pool(doota, -30, 26, 18, 44, 0x5a6284); pool(gm, -24, 28, 3, 19, 0x357076);
  // the wall for the style of the day, and boards beside the doors
  const PU = -15.6, PV = 3.4; { const [x, , z] = apm.at(PU, 0, PV), y = floorAt(x, z) - apm.foot; box(apm, PU, y, PV, 4.7, 2.66, .18, { color: 0x34363c }); panel(apm, PU, y + .08, PV + .1, 4.5, 2.4, C.wall); solid(apm, PU, y, PV, 4.7, 2.6, .2); for (const k of [-1, 0, 1]) { s.bar(apm.at(PU + k * 1.6, y + 2.6, PV), apm.at(PU + k * 1.6, y + 2.86, PV + .55), .02, { color: 0x222428, sides: 4 }); box(apm, PU + k * 1.6, y + 2.78, PV + .6, .34, .1, .16, { cell: C.led, skip: '' }); } }
  for (const [F, u, v, cell] of [[mig, -3, 5, C.bStage], [mig, -20.4, 5, C.bFood], [apm, 8.2, 4.4, C.bNight], [doota, 9.5, 20, C.bFood], [mig, 5.4, 11.4, C.bStage]]) { const [x, , z] = F.at(u, 0, v), y = floorAt(x, z) - F.foot; box(F, u, y, v, .96, .06, .5, { color: 0x3a3d42 }); s.bar(F.at(u, y, v - .06), F.at(u, y + 1.9, v - .06), .025, { color: 0x9aa0a5, sides: 5 }); panel(F, u, y + .12, v, .92, 1.7, cell); s.quad(F.at(u + .46, y + .12, v - .02), F.at(u - .46, y + .12, v - .02), F.at(u - .46, y + 1.82, v - .02), F.at(u + .46, y + 1.82, v - .02), { cell: C.stone }); }
  await pause();

  const tris = s.triangles + I.length / 3, mesh = s.mesh({ roughness: .6 }); mesh.name = 'ddm-malls'; mesh.castShadow = false; kit.scene.add(mesh); await pause();
  const geo = new T.BufferGeometry(), map = new T.BufferAttribute(new Float32Array(U), 2); map.setUsage(T.DynamicDrawUsage); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute('uv', map); geo.setAttribute('color', new T.BufferAttribute(new Float32Array(K), 3)); geo.setIndex(I); geo.computeBoundingSphere();
  const glass = new T.MeshBasicMaterial({ map: s.mat.emissiveMap, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), lights = new T.Mesh(geo, glass); lights.name = 'ddm-screens'; lights.matrixAutoUpdate = false; kit.scene.add(lights);
  const unsolid = kit.solid(solids);

  const put = (q, c, a = 0, b = 1, d = 0, e = 1) => { const x0 = c[0] + (c[2] - c[0]) * a, x1 = c[0] + (c[2] - c[0]) * b, y0 = c[1] + (c[3] - c[1]) * d, y1 = c[1] + (c[3] - c[1]) * e, k = q.k; map.setXY(k, x0, y0); map.setXY(k + 1, x1, y0); map.setXY(k + 2, x1, y1); map.setXY(k + 3, x0, y1); };
  let clock = 0, tick = 0, power = -1, count = -1;
  function pictures() {
    const run = clock * .22 % 1 / 3;
    for (const q of live) if (q.kind === 2) put(q, C.run, 0, 1, run, run + 2 / 3); else if (q.stage && count >= 0) put(q, C.count[count]); else { const set = q.kind ? tall : wide, i = floor(clock / 4.5 + q.at) + q.n; put(q, set[i % set.length], q.a, q.b); }
    map.needsUpdate = true;
  }
  function shine() { const h = kit.hour(), n = kit.night(), on = signs(h), p = on * 10 + n; if (Math.abs(p - power) < .01) return; power = p; s.mat.emissiveIntensity = 2.1 * n * on; glass.color.setScalar((.8 + .9 * n) * (.12 + .88 * on)); const c = n > .3 ? C.pool : C.none, x = (c[0] + c[2]) / 2, y = (c[1] + c[3]) / 2; for (const [a, b] of pools) for (let i = a; i < b; i++) map.setXY(i, x, y); map.needsUpdate = true; }

  // ---- what day it is
  const today = () => { const w = G()?.weekday, k = kstDate(Date.now()); return { wd: Number.isInteger(w) ? w : k.wd, day: floor(Date.UTC(k.y, k.m - 1, k.d) / 864e5) }; };
  const wet = () => ['rain', 'snow', 'storm'].includes(g.weather?.()?.mode), won = n => kit.fill('{n}원', { n: n.toLocaleString() });
  const me = () => g.avatar?.()?.profile;
  function look() { // what the player has on, in colours
    const raw = me() || {}, p = readProfile(raw), own = (t, slot) => t[p[slot].slice(0, -slot.length - 1)];
    return { top: p.colors.top || own(TOPS, 'top')?.own || '#8a8d92', bottom: p.colors.bottom || own(LEGS, 'legs')?.[1] || '#333f47', shoes: p.colors.shoes || own(FEET, 'feet')?.[1] || '#3f3f3f', acc: Object.entries(p.acc).filter(([k, v]) => Array.isArray(v) && v[0] && k !== 'mask').map(([k, v]) => [k, v[0], v[1] || '#8a8d92']) };
  }

  // ---- shopping
  const asked = new Map(); let bag = 0;
  function mallMenu(m) {
    const h = kit.hour(), { wd, day } = today();
    if (!isOpen(m, h, wd)) { const on = MALLS.filter(o => isOpen(o, h, wd)).map(o => tr(o.name)).join(', '), off = isOpen(m, 15, wd) ? '지금은 문을 닫았어요.' : '오늘은 쉬는 날이에요.'; kit.sfx('door'); return kit.menu(tr(m.name), [off, on ? kit.fill('지금 문을 연 곳: {names}', { names: on }) : '오전 10시 반이면 하나둘 문을 열어요.'], [['유리문 너머로 구경하기', null, () => { kit.toast('불 꺼진 매장에 마네킹들만 서 있어요. 하나가 방금 움직인 것 같은데요?'); }]]); }
    kit.sfx('door'); const left = m.close - (h < m.close - 24 ? h + 24 : h), sub = [left < 1 ? '곧 문을 닫아요. 마감 흥정을 노려 보세요!' : h >= 22 || h < 5 ? '밤이 깊을수록 더 붐비는 곳이에요.' : '층마다 작은 가게가 빼곡해요.', kit.fill('오늘의 스타일 주제: {theme}', { theme: tr(themeOf(day).name) })];
    kit.menu(tr(m.name), sub, m.floors.map(([name, kind]) => [name, null, () => kind === 'food' ? foodMenu(m, name) : floorMenu(m, name, kind)]));
  }
  function floorMenu(m, name, kind) {
    const { day } = today(), h = kit.hour(), night = nightOf(day, h);
    kit.menu(tr(name), kind === 'acc' ? '작은 것 하나로 옷이 달라져요.' : '마음에 드는 옷은 사서 바로 입을 수 있어요.', [...racks(m, kind, night).map(q => { const id = m.id + q.key + night; return [tr(q.colour) + ' ' + tr(q.name), won(asked.get(id) ?? q.won), () => itemMenu(m, name, kind, q, id)]; }), ['다른 층으로', null, () => mallMenu(m)]]);
  }
  function itemMenu(m, name, kind, q, id) {
    const price = asked.get(id) ?? q.won, title = tr(q.colour) + ' ' + tr(q.name), rows = [['사서 입고 가기', price, () => buy(m, q, price)]];
    if (m.deal && !asked.has(id)) rows.push(['조금만 깎아 주세요', null, () => { const n = haggle(q.won, id, kit.hour()); asked.set(id, n); kit.toast(n === q.won ? '사장님: 이건 정말 남는 게 없어요.' : n < q.won * .72 ? '사장님: 마지막 손님이니까 특별히 {won}에 가져가요!' : '사장님: 그럼 {won}만 주세요.', { won: won(n) }); itemMenu(m, name, kind, q, id); }]);
    rows.push(['거울에 대 보기', null, () => { const p = me(); if (!p) return false; const a = judge(look(), themeOf(today().day)).score, l = dressed(p, q), b = judge(lookOf(l), themeOf(today().day)).score; kit.toast(b > a + 3 ? '오늘 주제에 더 잘 어울려요!' : b < a - 3 ? '예쁘지만 오늘 주제와는 멀어져요.' : '지금 옷과 비슷하게 어울려요.'); return false; }], ['다시 걸어 두기', null, () => floorMenu(m, name, kind)]);
    kit.menu(title, price < q.won ? kit.fill('{old}에서 {now}으로 깎았어요.', { old: won(q.won), now: won(price) }) : '옷걸이에서 꺼내 봤어요.', rows);
  }
  const lookOf = raw => { const p = readProfile(raw), k = look(); return { ...k, top: p.colors.top || k.top, bottom: p.colors.bottom || k.bottom, shoes: p.colors.shoes || k.shoes, acc: Object.entries(p.acc).filter(([n, v]) => Array.isArray(v) && v[0] && n !== 'mask').map(([n, v]) => [n, v[0], v[1]]) }; };
  async function buy(m, q, price) {
    if (!await kit.pay(price, '새 옷을 샀어요')) return false;
    const p = me(), av = g.avatar?.(); kit.sfx('pay'); kit.act('buy', '🛍️'); bag++;
    if (p && av?.apply) av.apply(dressed(p, q)).then(ok => kit.toast(ok ? '{what}, 바로 입었어요!' : '{what}, 쇼핑백에 잘 넣었어요.', { what: tr(q.colour) + ' ' + tr(q.name) })).catch(() => {});
    stamp(m);
  }
  function foodMenu(m, name) {
    const h = kit.hour(), late = h >= 22 || h < 5;
    kit.menu(tr(name), late ? '밤새 걸은 사람들이 국물을 마시고 있어요.' : '쇼핑백을 의자에 걸고 잠깐 쉬어요.', [...FOODS.map(([f, n]) => [f, n, async () => { if (!await kit.pay(n, '따뜻한 한 끼를 시켰어요')) return false; kit.act('eat', '🍜'); kit.toast(late ? '뜨끈하게 비우고 나니 한 층 더 돌 수 있겠어요.' : '든든해요. 이제 다시 골라 볼까요?'); stamp(m); }]), ['다른 층으로', null, () => mallMenu(m)]]);
  }
  /** three malls in one night, after ten: the round of the night shoppers */
  function stamp(m) {
    const h = kit.hour(); if (h < 22 && h >= 5) return; const night = nightOf(today().day, h); let r = kit.note('round'); if (r?.night !== night) r = { night, malls: [] };
    if (r.malls.includes(m.id)) return; r.malls.push(m.id); kit.note('round', r); const n = r.malls.length;
    setTimeout(async () => { if (dead) return; if (n < 3) return kit.toast('심야 쇼핑 도장 {n}/3! 다른 건물도 돌아보세요.', { n }); if (n > 3) return; kit.sfx('song'); kit.toast(await kit.once('round', 50) ? '도장 세 개! 이제 동대문 올빼미예요. 경험치 50을 받았어요.' : '오늘 밤도 세 곳을 다 돌았어요. 역시 올빼미!'); }, 2600);
  }

  // ---- the style of the day
  const GRADES = ['조금 더 골라 볼까요?', '동네 마실 룩', '거리에서 돌아볼 룩', '오늘의 1등 룩'];
  function styleMenu() {
    const { day } = today(), t = themeOf(day), best = kit.note('style'), mine = best?.day === day ? best.score : 0;
    kit.menu(tr('오늘의 스타일'), [kit.fill('주제: {theme}', { theme: tr(t.name) }), t.hint, ...(mine ? [kit.fill('오늘 최고 점수 {n}점', { n: mine })] : [])], [
      ['심사 받기', null, () => {
        const v = judge(look(), t), first = v.score > mine; if (first) kit.note('style', { day, score: v.score }); g.avatar?.()?.gesture?.(v.grade > 1 ? 'v_sign' : 'think'); kit.sfx(v.grade > 1 ? 'song' : 'chime'); if (v.grade > 1) kit.act('flash', '📸');
        kit.menu(kit.fill('{n}점, {grade}', { n: v.score, grade: tr(GRADES[v.grade]) }), v.say, [['옷 갈아입기', null, () => { g.avatar?.()?.toggleWardrobe?.(true); }], ['좋아요', null, () => {}]]);
        if (v.grade > 1) kit.once('style' + THEMES.indexOf(t), 30).then(ok => ok && kit.toast('이 주제를 처음 통과했어요. 경험치 30을 받았어요.'));
      }], ['옷 갈아입기', null, () => { g.avatar?.()?.toggleWardrobe?.(true); }], ['내일 주제 엿보기', null, () => { kit.toast('내일은 {theme}! 미리 골라 두세요.', { theme: tr(themeOf(day + 1).name) }); return false; }]]);
  }

  // ---- the stage
  const spot = (u, v, y = .9) => { const [x, Y, z] = mig.at(SU + u, sy + y, SV + v); return { x, y: Y, z }; }, FACE = mig.yaw;
  let song = null, ac = null, dead = false;
  const beep = (f, len, vol, type = 'sine', to = f) => { try { ac ||= globalThis.__koopAC ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len); } catch {} };
  const TUNE = [57, 64, 62, 60, 55, 62, 60, 59, 53, 60, 64, 65, 55, 59, 62, 67]; // made up for this stage
  function dance() {
    const p = spot(0, .9); song = { t: 0, t0: performance.now(), beat: -99, marks: new Map() }; crew.length || people();
    kit.ride({ at: () => { const t = (performance.now() - song.t0) / 1000; return t < DANCE ? { ...p, yaw: FACE } : null; }, leave: true, done: ok => {
      const m = song.marks; song = null; count = -1; pictures(); if (dead) return; const [x, y, z] = mig.at(SU - 6.4, sy, SV + 3.4); st.pos.set(x, y, z); if (!ok || m.size < 1) { kit.toast('무대에서 내려왔어요.'); return; }
      const n = danceScore(m.values()), best = kit.note('dance') || 0; if (n > best) kit.note('dance', n); kit.sfx('chime'); kit.act('song', '💃'); for (const a of crew) a.d.acts?.start('clap');
      kit.toast(n >= 90 ? '{n}점! 앙코르가 터졌어요!' : n >= 60 ? '{n}점! 사람들이 박수를 보내요.' : '{n}점! 끝까지 춘 게 어디예요. 박수!', { n }); if (n >= 60) kit.once('dance', 40).then(k => k && setTimeout(() => dead || kit.toast('동대문 무대 첫 공연! 경험치 40을 받았어요.'), 2500));
    } });
    kit.toast('화면의 박자에 맞춰 넷째 박마다 E를 누르세요.');
  }
  function hit() { if (!song) return; const h = press((performance.now() - song.t0) / 1000); if (!h || song.marks.has(h.i)) return; song.marks.set(h.i, h.good); beep(h.good === 2 ? 1320 : h.good ? 990 : 300, .16, .1, 'triangle'); if (h.good === 2) g.avatar?.()?.gesture?.('cheer'); song.say = h.good; }
  function singStep() {
    const t = (performance.now() - song.t0) / 1000, b = beatAt(t); if (b === song.beat) return; song.beat = b; if (b >= CALLS * 4) { count = -1; return; }
    const k = (b % 4 + 4) % 4; count = k; pictures(); beep(150, .18, .3, 'sine', 45); if (k & 1) beep(2400, .05, .035, 'square', 1200); const n = TUNE[(b + LEAD) % 16]; beep(440 * 2 ** ((n - 69) / 12), .28, .06, 'triangle'); if (b === -LEAD + 1 || b > 0 && b % 10 === 0) g.avatar?.()?.gesture?.('dance');
  }
  // two dancers and those who watch
  const crew = [], fans = []; let coming = false;
  const COLL = () => G()?.streamer?.collider;
  function people() {
    if (coming || crew.length || dead) return; const av = g.avatar?.() || G()?.avatar; if (!av?.makeDouble) return; coming = true;
    Promise.all([[-2, { body: 'f', top: 'f-casual-top', legs: 'f-casual-legs', feet: 'f-casual-feet', hair: 'f-lowpony', face: 2, colors: { top: '#d8392f', bottom: '#1b1c20', shoes: '#f2f2ef' }, acc: {} }], [2, { body: 'm', top: 'm-casual2-top', legs: 'm-casual2-legs', feet: 'm-casual2-feet', hair: 'm-crop', face: 3, colors: { top: '#f2f2ef', bottom: '#1b1c20', shoes: '#d8392f' }, acc: {} }]].map(([u, look]) => av.makeDouble(look, { stillNeeded: () => !dead && want, lite: true }).then(d => {
      if (!d) return; if (dead || !want) return d.dispose(); const o = new T.Group(), p = spot(u, -.3); o.position.set(p.x, p.y, p.z); o.rotation.y = FACE; o.name = 'ddm-dancer'; o.add(d.obj); kit.scene.add(o); crew.push({ d, o, t: random() * .2 });
    }))).catch(e => console.warn('[malls]', e)).finally(() => { coming = false; });
  }
  function home() { for (const a of crew.splice(0)) { a.o.removeFromParent(); a.d.dispose(); } }
  let want = false, watching = false;
  function audience(on) {
    const c = COLL(); if (!c || on === watching) return; if (!on) { if (c.outdoorVisitors === fans) delete c.outdoorVisitors; watching = false; fans.length = 0; return; }
    if (c.outdoorVisitors) return; for (let i = 0; i < 9; i++) { const r = hash('fan' + i), a = (i / 8 - .5) * 1.9, d = 6.6 + (r % 10) * .16, [x, , z] = mig.at(SU + sin(a) * d, 0, SV - 1 + cos(a) * d), p = spot(0, 0); fans.push({ id: 'ddm-fan-' + i, uid: 'ddm-fan-' + i, age: 17 + r % 34, sex: r & 64 ? '여자' : '남자', x, y: floorAt(x, z), z, yaw: kit.face(x, z, p.x, p.z), mode: 'stand', p: (r % 97) / 97 }); }
    c.outdoorVisitors = fans; watching = true;
  }

  // ---- the places to press E
  const doorsAt = [[MALLS[0], mig, -11.8, 4.6], [MALLS[1], apm, 4.3, 2.4], [MALLS[2], doota, 4, 18.6], [MALLS[3], gm, 21, 2.2]].map(([m, F, u, v]) => { const [x, , z] = F.at(u, 0, v); return { m, x, z }; });
  const [px, , pz] = apm.at(PU, 0, PV + 1.7), stagePoints = [[-6.4, 2.9], [0, 3.8], [0, 1]].map(([u, v]) => { const [x, , z] = mig.at(SU + u, 0, SV + v); return [x, z]; });
  let slow = 0;
  shine(); pictures();
  return {
    triangles: tris, dance, look, get song() { return song; }, get crew() { return crew.length; },
    near(x, z, out) {
      if (song) { const k = song.beat; out.push({ kind: 'site', x, z, d: 0, r: 2, low: -2, icon: k < 0 ? '🎵' : '💃', label: k < 0 ? '곧 시작해요' : '넷째 박에 맞춰 누르기', run: hit }); return; }
      for (const q of doorsAt) kit.point(out, x, z, { x: q.x, z: q.z, r: 3.2, icon: '🛍️', name: q.m.name, label: kit.fill('{mall} 들어가기', { mall: tr(q.m.name) }), run: () => mallMenu(q.m) });
      kit.point(out, x, z, { x: px, z: pz, r: 2.4, icon: '👗', label: '오늘의 스타일 심사', run: styleMenu });
      if (showOn(kit.hour(), wet())) for (const [a, b] of stagePoints) kit.point(out, x, z, { x: a, z: b, r: 2.4, icon: '💃', label: '무대에서 같이 춤추기', run: dance });
      else kit.point(out, x, z, { x: stagePoints[1][0], z: stagePoints[1][1], r: 2.2, low: 1, icon: '🎤', label: '무대 안내 보기', run: () => { kit.toast(wet() ? '비나 눈이 오는 날엔 공연을 쉬어요.' : '공연은 저녁 6시 30분부터 10시까지예요.'); } });
    },
    step(dt, metres) {
      clock += dt; if (song) singStep(); if ((tick += dt) > .1 && metres < 480) { tick = 0; pictures(); }
      if ((slow -= dt) <= 0) { slow = .5; shine(); const d = hypot(st.pos.x - spot(0, 0).x, st.pos.z - spot(0, 0).z), h = kit.hour(); want = !!song || showOn(h, wet()) && d < (crew.length ? 80 : 60) && st.mode === 'walk'; if (want) people(); else if (crew.length) home(); audience(want); }
      for (const a of crew) { if ((a.t -= dt) < 0) { a.t = 4.7; if (!a.d.acts?.playing?.('clap')) a.d.acts?.start('dance'); } a.d.step(dt, 0); }
    },
    keep: () => !!song,
    dispose() { dead = true; audience(false); home(); unsolid(); s.dispose(); lights.removeFromParent(); geo.dispose(); glass.dispose(); },
  };
}
