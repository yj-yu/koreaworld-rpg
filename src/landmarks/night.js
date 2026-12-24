import * as THREE from '../three-ns.js';
import { facade, officeNight, windowRates } from '../surface-highlights.js';
import { modelModule } from '../model-module.js';

// Night look of a few landmark GLBs, loaded with them. No lights are added: the floodlighting
// is worked out in the shader from height and facing, and office rooms follow the hour like
// the ordinary buildings do. Lamp places, strengths and colours are estimates.
const HOOK = '#include <emissivemap_fragment>', BEGIN = '#include <begin_vertex>', COLOR = '#include <color_fragment>';

// Lamps stand at the foot of the wall and point up. k: strength, h: height in metres where
// the light has dropped to about a third, s: lamp spacing, c: linear lamp colour, y: ground.
const FLOOD = {
  'myeongdong-cathedral': { name: /^(Brickwork|Night_Glow_Brick_Wash)$/, k: 2.1, h: 10, s: 4.2, y: 0, c: [1, .82, .58] },
};
// These already carry painted lamp pools, but the masonry under the light was left out,
// so the blocks looked like plaster. The value is about 1 / the mean albedo.
const STONE = {
  sungnyemun: ['Granite facade', 2.3], heunginjimun: ['Granite facade', 2.3], gwanghwamun: ['Granite facade', 2.3],
};

function flood(m, o, f) {
  m.emissive.setRGB(...f.c);
  m.emissiveIntensity = 1;
  m.emissiveMap = null; // painted lamp pools are too narrow for stone: buttresses shone like bronze
  m.userData.receiveShadow = true;
  const at = { value: o.matrixWorld.clone() }, lamps = { value: [f.k, f.h, f.s, f.y] };
  m.customProgramCacheKey = () => 'lm-flood';
  m.onBeforeCompile = shader => {
    shader.uniforms.uFloodAt = at;
    shader.uniforms.uFlood = lamps;
    shader.vertexShader = 'uniform mat4 uFloodAt;\nvarying vec3 vFloodP, vFloodN;\n' + shader.vertexShader.replace(BEGIN, BEGIN +
      '\nvFloodP = (uFloodAt * vec4(position, 1.)).xyz; vFloodN = mat3(uFloodAt) * normal;');
    shader.fragmentShader = 'uniform vec4 uFlood;\nvarying vec3 vFloodP, vFloodN;\n' + shader.fragmentShader.replace(HOOK, HOOK + /* glsl */ `
  {
    vec3 n = normalize(vFloodN);
    float up = max(0., vFloodP.y - uFlood.w);
    // Along the wall, whichever way it faces.
    float u = abs(n.x) > abs(n.z) + .02 ? vFloodP.z : vFloodP.x;
    float pool = .5 + .5 * cos(u * 6.2832 / uFlood.z);
    float near = exp(-up / 5.);
    float wash = (.10 + .90 * exp(-up / uFlood.y)) * mix(1., .35 + 1.3 * pool * pool, near);
    // Ground lamps miss roofs and ledges and catch the underside of arches.
    wash *= (1. - smoothstep(-.15, .75, n.y)) * smoothstep(-.2, 1.1, up);
    totalEmissiveRadiance *= diffuseColor.rgb * uFlood.x * wash;
  }`);
  };
}

// The nave roof is one flat colour in the GLB. Lay slate courses on every dark sloping face.
function slate(m, o) {
  m.roughness = Math.max(m.roughness, .92); // a low sun made the slopes flip between pale and black
  const at = { value: o.matrixWorld.clone() };
  m.customProgramCacheKey = () => 'lm-slate';
  m.onBeforeCompile = shader => {
    facade(shader);
    shader.uniforms.uFloodAt = at;
    shader.vertexShader = 'uniform mat4 uFloodAt;\nvarying vec3 vFloodP, vFloodN;\n' + shader.vertexShader.replace(BEGIN, BEGIN +
      '\nvFloodP = (uFloodAt * vec4(position, 1.)).xyz; vFloodN = mat3(uFloodAt) * normal;');
    shader.fragmentShader = 'varying vec3 vFloodP, vFloodN;\n' + shader.fragmentShader.replace(COLOR, COLOR + /* glsl */ `
  {
    vec3 n = normalize(vFloodN);
    float roof = step(.35, n.y) * step(n.y, .97) * step(max(diffuseColor.r, diffuseColor.b), .11);
    float along = abs(n.x) > abs(n.z) ? vFloodP.z : vFloodP.x;
    vec2 g = vec2(along / .30, vFloodP.y / (.24 * max(.2, length(n.xz))));
    float row = floor(g.y), wide = max(fwidth(g.x), fwidth(g.y));
    g.x += .5 * mod(row, 2.);
    float slateTone = fract(sin(dot(vec2(floor(g.x), row), vec2(12.9898, 78.233))) * 43758.5453);
    vec2 f = fract(g);
    float gap = min(step(.05, f.x), smoothstep(0., .16, f.y));
    float near = 1. - smoothstep(.35, 1.1, wide);
    // Far away only the slow drift between batches of slate is left.
    float batch = fract(sin(dot(floor(g / vec2(9., 7.)), vec2(39.3, 11.1))) * 24634.63);
    diffuseColor.rgb *= mix(1., (1.12 + .24 * batch) * mix(1., (.80 + .40 * slateTone) * (.45 + .55 * gap), near), roof);
  }`);
  };
}

// Light that the lit walls throw on the pavement, handed to the ground light map of the street
// lamps (public/app-ext/street-glow.js) as one weak lamp per 6 m of wall.
export function wallFeet(meshes) {
  const cells = new Map(), v = [0, 1, 2].map(() => new THREE.Vector3()), e = new THREE.Vector3(), n = new THREE.Vector3();
  for (const o of meshes) {
    const p = o.geometry.attributes.position, ix = o.geometry.index;
    for (let i = 0; i < ix.count; i += 3) {
      v.forEach((c, k) => c.fromBufferAttribute(p, ix.getX(i + k)).applyMatrix4(o.matrixWorld));
      if (Math.min(v[0].y, v[1].y, v[2].y) > 1.5 || Math.max(v[0].y, v[1].y, v[2].y) < 2) continue;
      n.subVectors(v[1], v[0]).cross(e.subVectors(v[2], v[0]));
      const l = n.length();
      if (l < .4 || Math.abs(n.y) > .35 * l) continue;
      const flat = Math.hypot(n.x, n.z), nx = n.x / flat, nz = n.z / flat;
      // Long walls are single triangles: walk along them.
      const u = v.map(c => c.x * -nz + c.z * nx), a = Math.min(...u), b = Math.max(...u), d = v[0].x * nx + v[0].z * nz;
      for (let s = Math.floor(a / 6); s <= Math.floor((b - .5) / 6); s++) {
        const t = Math.min(b, Math.max(a, s * 6 + 3)), x = nx * d - nz * t, z = nz * d + nx * t, key = Math.round(x / 7) + ',' + Math.round(z / 7);
        if (!cells.has(key)) cells.set(key, { x, z, nx, nz });
      }
    }
  }
  return [...cells.values()];
}

function spill(meshes, e) {
  const feet = wallFeet(meshes), c = Math.cos(e.ry || 0), s = Math.sin(e.ry || 0);
  const rows = feet.map(f => [e.x + f.x * c + f.z * s, e.z - f.x * s + f.z * c, e.y + 2.9, '', 0, f.nx * c + f.nz * s, f.nz * c - f.nx * s, 1, .55, 2.6]);
  let lights = null;
  e.lampFeet = meshes[0].onBeforeRender = () => {
    const now = globalThis.__game?.streetlights;
    if (now && now !== lights) { lights = now; (now.areaFronts ||= new Map()).set('lm-' + e.id, rows); }
  };
}

// Surveyed palace gates and halls (palace-detail.js) replace the models above on high quality
// and carry no night light of their own. Same floodlighting as a shader term, on with the street
// lamps. Only places lit on ordinary evenings, the others stay dark. [strength, height]
const PALACE = {
  gwanghwamun: [1.5, 15], donhwamun: [1.3, 11], daehanmun: [1.5, 10], honghwamun: [1.3, 10], myeongjeongjeon: [1.1, 9],
  junghwamun: [1.3, 10], junghwajeon: [1.3, 14], seokjojeon: [1.1, 14],
};
export function lightPalace(name, model, owner = () => null) {
  const f = PALACE[name];
  if (!f) return 0;
  const lamps = { value: [f[0], f[1], 0] }, done = new Set();
  model.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material;
    o.onBeforeRender = () => {
      const glow = globalThis.__game?.streetlights?.glow || 0;
      o.material.emissiveIntensity = glow * glow; // WebGPU swaps the material
      lamps.value[2] = (model.parent || model).matrixWorld.elements[13];
      owner()?.lampFeet?.();
    };
    if (done.has(m)) return;
    done.add(m);
    m.emissive.setRGB(1, .80, .55);
    m.emissiveIntensity = 0;
    m.customProgramCacheKey = () => 'lm-palace';
    m.onBeforeCompile = shader => {
      shader.uniforms.uFlood = lamps;
      shader.vertexShader = 'varying vec3 vFloodP, vFloodN;\n' + shader.vertexShader.replace(BEGIN, BEGIN +
        '\nvFloodP = (modelMatrix * vec4(position, 1.)).xyz; vFloodN = mat3(modelMatrix) * normal;');
      shader.fragmentShader = 'uniform vec3 uFlood;\nvarying vec3 vFloodP, vFloodN;\n' + shader.fragmentShader.replace(HOOK, HOOK + /* glsl */ `
  if (totalEmissiveRadiance.r > 0.) {
    vec3 n = normalize(vFloodN);
    float up = max(0., vFloodP.y - uFlood.z);
    float u = abs(n.x) > abs(n.z) + .02 ? vFloodP.z : vFloodP.x;
    float pool = .5 + .5 * cos(u * 6.2832 / 4.);
    float wash = (.2 + .8 * exp(-up / uFlood.y)) * mix(1., .55 + .9 * pool * pool, exp(-up / 5.));
    // Lamps point up: eaves and brackets catch the most, tiles and terraces nothing.
    wash *= (1. - smoothstep(-.1, .6, n.y)) * (1. + 1.2 * smoothstep(.2, .8, -n.y)) * smoothstep(-.3, 1., up);
    totalEmissiveRadiance *= diffuseColor.rgb * uFlood.x * wash;
  }`);
    };
  });
  return done.size;
}

function stone(m, k) {
  m.customProgramCacheKey = () => 'lm-stone-' + k;
  m.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(HOOK, HOOK + `\n  totalEmissiveRadiance *= min(diffuseColor.rgb * ${k.toFixed(2)}, vec3(1.6));`);
  };
}

// Tower rooms. The GLB has one quad per run of glazed bays; which of them glow was painted in.
// Every room quad moves into one mesh whose shader decides by the hour who is still in.
// hotel: centre and radius (m) of the hotel in the group, bay: window width in metres.
const TOWERS = {
  'ifc-parc1': { bay: 1.62, hotel: [101, 3, 32] },
  parc1: { bay: 1.62, hotel: [46, 53, 60] },
};
const GLASS = /^(InsulatedGlass|OfficeGlow|LobbyGlow)$/;

// Splits a glass mesh into room quads (corners in metres, seen from outside: bottom left,
// bottom right, top right, top left) and the index of everything that is not a room.
export function roomQuads(position, color, index, matrix) {
  const n = position.count, up = new Uint32Array(n), P = new Float32Array(n * 3), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { up[i] = i; v.fromBufferAttribute(position, i).applyMatrix4(matrix).toArray(P, i * 3); }
  const find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < index.length; i += 3) { up[find(index[i])] = find(index[i + 1]); up[find(index[i + 2])] = find(index[i + 1]); }
  const parts = new Map(), rooms = new Map();
  for (let i = 0; i < n; i++) { const r = find(i), a = parts.get(r); if (a) a.push(i); else parts.set(r, [i]); }
  for (const [r, a] of parts) {
    if (a.length !== 4) continue;
    a.sort((i, j) => P[i * 3 + 1] - P[j * 3 + 1]);
    const [y0, y1, y2, y3] = a.map(i => P[i * 3 + 1]);
    if (y3 - y0 < 2.6 || y3 - y0 > 3.35 || y1 - y0 > .05 || y3 - y2 > .05) continue;
    // Plant floors are painted much darker at the sill and hold no rooms.
    if (color.getX(a[3]) > color.getX(a[0]) * 1.6) continue;
    rooms.set(r, a);
  }
  const rest = [], out = [], seen = new Set();
  for (let i = 0; i < index.length; i += 3) {
    const r = find(index[i]), q = rooms.get(r);
    if (!q) { rest.push(index[i], index[i + 1], index[i + 2]); continue; }
    if (seen.has(r)) continue;
    seen.add(r);
    const [a, b, c] = [0, 1, 2].map(k => index[i + k] * 3);
    const ax = P[b] - P[a], ay = P[b + 1] - P[a + 1], az = P[b + 2] - P[a + 2], bx = P[c] - P[a], by = P[c + 1] - P[a + 1], bz = P[c + 2] - P[a + 2];
    let nx = ay * bz - az * by, nz = ax * by - ay * bx;
    const l = Math.hypot(nx, nz) || 1;
    nx /= l; nz /= l;
    const side = i => P[i * 3] * nz - P[i * 3 + 2] * nx, order = (i, j) => side(i) - side(j);
    const [b0, b1] = [q[0], q[1]].sort(order), [t0, t1] = [q[2], q[3]].sort(order), at = [b0, b1, t1, t0];
    out.push({ v: at, w: side(b1) - side(b0), n: [nx, 0, nz], p: at.map(i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]) });
  }
  return { rooms: out, rest };
}

export function openRooms(scene, tower) {
  const position = [], normal = [], color = [], room = [], index = [], src = [];
  scene.traverse(o => { if (o.isMesh && GLASS.test(o.material.name) && o.geometry.index) src.push(o); });
  const glass = src.find(o => o.material.name === 'InsulatedGlass');
  if (!glass) return 0;
  // Rooms of one wall share a column and storey grid, so a tenant can cross panes.
  const walls = new Map();
  for (const o of src) {
    const g = o.geometry, q = roomQuads(g.attributes.position, g.attributes.color, g.index.array, o.matrixWorld);
    for (const r of q.rooms) {
      const [x, , z] = r.p[0], key = [r.n[0] * 20, r.n[2] * 20, x * r.n[0] + z * r.n[2]].map(Math.round).join();
      r.color = g.attributes.color;
      r.left = x * r.n[2] - z * r.n[0];
      const w = walls.get(key);
      if (w) w.push(r); else walls.set(key, [r]);
    }
    if (q.rooms.length) g.setIndex(q.rest);
  }
  let who = 0;
  for (const wall of walls.values()) {
    const [x, , z] = wall[0].p[0], hotel = Math.hypot(x - tower.hotel[0], z - tower.hotel[1]) < tower.hotel[2];
    const bay = hotel ? 3.6 : tower.bay, left = Math.min(...wall.map(r => r.left));
    who++;
    let storey = -1, last = 1e9;
    for (const r of wall.sort((a, b) => b.p[2][1] - a.p[2][1])) {
      if (last - r.p[2][1] > 1) { storey++; last = r.p[2][1]; }
      const col = Math.round((r.left - left) / bay), bays = Math.max(1, Math.round(r.w / bay)), at = position.length / 3;
      for (let k = 0; k < 4; k++) {
        position.push(...r.p[k]); normal.push(...r.n); color.push(r.color.getX(r.v[k]), r.color.getY(r.v[k]), r.color.getZ(r.v[k]));
        room.push(k === 1 || k === 2 ? col + bays : col, k > 1 ? 0 : 1, storey, hotel ? -who : who);
      }
      index.push(at, at + 1, at + 2, at, at + 2, at + 3);
    }
  }
  if (!index.length) return 0;
  const g = new THREE.BufferGeometry(), m = glass.material.clone();
  for (const [k, a, n] of [['position', position, 3], ['normal', normal, 3], ['color', color, 3], ['aRoom', room, 4]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n));
  g.setIndex(index);
  m.name = 'OfficeGlow';
  m.emissive.setRGB(1, 1, 1);
  m.emissiveIntensity = 1;
  m.userData.receiveShadow = true;
  m.customProgramCacheKey = () => 'lm-rooms';
  m.onBeforeCompile = shader => {
    facade(shader);
    shader.uniforms.uRoomRates = windowRates;
    shader.vertexShader = 'attribute vec4 aRoom;\nvarying vec4 vRoom;\n' + shader.vertexShader.replace(BEGIN, BEGIN + '\nvRoom = aRoom;');
    shader.fragmentShader = 'uniform vec4 uRoomRates;\nvarying vec4 vRoom;\n' + officeNight + shader.fragmentShader.replace(HOOK, HOOK + /* glsl */ `
  {
    // Storey and wall are whole numbers. Rounding undoes the interpolation.
    float wall = floor(vRoom.w + .5);
    vec2 cell = vec2(floor(vRoom.x), floor(vRoom.z + .5)), soft = max(fwidth(vRoom.xy), .001);
    if (wall > 0.) totalEmissiveRadiance *= officeNight(cell, vec2(fract(vRoom.x), vRoom.y), soft, wall, uRoomRates.z);
    else {
      // Hotel guests: one window each, warm lamps, asleep when the homes are.
      vec3 h = fract(vec3(cell.xyx + wall) * .1031); h += dot(h, h.yzx + 33.33);
      float who = fract((h.x + h.y) * h.z), level = fract((h.x + h.z) * h.y);
      totalEmissiveRadiance *= step(who, uRoomRates.x + .5 * uRoomRates.y) * mix(.45, 1., level) * mix(1., .55, vRoom.y) * vec3(.58, .41, .21);
    }
  }`);
  };
  const o = new THREE.Mesh(g, m);
  o.name = 'OfficeGlow_rooms';
  scene.add(o);
  o.updateMatrixWorld();
  return index.length / 6;
}

const campus = modelModule('app-ext/campus-draw.js');

const grounds = modelModule('app-ext/campus-ground.js');

// The trees of a campus. Each terrain tile brings its own, together with the height of the ground (public/app-ext/campus-ground.js).
async function plantCampus(e, streamer) {
  if (!e.nearPromise) return; // left again while the model was loading
  const gen = e.nearGen, [G, { plantGroves }] = await Promise.all([grounds(), import('./groves.js')]), tiles = new Map();
  if (gen !== e.nearGen) return;
  const list = e.groves = [];
  const stop = G.onTrees((key, treePts) => {
    if (gen !== e.nearGen) return stop?.();
    for (const g of tiles.get(key) || []) { g.free(); list.splice(list.indexOf(g), 1); }
    const now = plantGroves({ x: 0, z: 0, treePts }, streamer);
    tiles.set(key, now); list.push(...now);
  });
  list.push({ free: stop, bs: [0, 0, 0, 0] });
}

export function prepareNight(e, scene, streamer) {
  const { id } = e, lit = [];
  if (id === 'kaist-campus' && streamer?.addTrees) plantCampus(e, streamer).catch(console.warn);
  if (id === 'kaist-campus') return campus().then(M => M.prepareCampus(THREE, scene));
  if (TOWERS[id]) return openRooms(scene, TOWERS[id]);
  scene.traverse(o => {
    if (!o.isMesh) return;
    if (FLOOD[id]?.name.test(o.material.name)) { flood(o.material, o, FLOOD[id]); lit.push(o); }
    else if (STONE[id]?.[0] === o.material.name) { stone(o.material, STONE[id][1]); lit.push(o); }
    else if (FLOOD[id] && o.material.name === 'Stone_Lead_and_Joinery') slate(o.material, o);
  });
  if (lit.length && e.x != null) spill(lit, e);
  return lit.length;
}
