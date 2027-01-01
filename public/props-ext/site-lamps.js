// Lamps of squares, pedestrian streets, shopping lanes, yards, car parks, parks and sea walls in the street light map
//   (app-ext/street-glow.js). Their layers (public/props) draw the posts, the heads and a painted pool that borrows the paint of
//   the street lamp pools. The light map switched that paint off (uPool in src/props/streetlights.js) and knew the street lamps
//   only, so these posts stood over dark ground: Chungjang-ro, Dongseong-ro, the squares of Dunsan and Yeosu.
//   Here the lamps are read back from the meshes that draw them, so posts and light cannot part, whichever layer placed them.
//   A pool was left out on uneven ground. The light is not.
//   Drawing: nothing, +0 draw calls. Loaded by app-ext/road-models.js, out of the main bundle.
//   Estimates (추정): all strengths and reaches. A street lamp is 1 and stands for about 30 lx at its foot. Low lamps count 1.3 times
//   their number (glowSources). Shopping streets on foot get the most, car parks and yards somewhat less, lanterns only a glimmer.
//   WIDE: these posts stand 20 to 26 m apart and only 4 to 6 m high, so their optics throw the light far to the side.

/** [mesh, strength against a street lamp, what else]. pool: the mesh holds the ground under the lamp, the lamp hangs that high */
export const LAYERS = [
  ['ped-street-light-pools', .8, { pool: 5.5 }],
  ['KP Onsong lamps', .47, { local: true }],
  ['downtown-lamp-heads', .75],
  ['plaza-site-lamps', .75],
  ['station-plaza-lamps', .75],
  ['block-yard-lamp-heads', .7],
  ['open-lamp-heads', .7],
  ['small-park-lamp-heads', .5],
  ['promenade-lamp-heads', .55],
  // aimed at the sand some way off, so its light is where the pool is
  ['promenade-sand-pools', .7, { pool: 9 }],
  ['sea-wall-lamp-heads', .55],
  ['bridge-lamp-heads', .75],
  ['market-arcade-lamps', .5],
  ['hanok-lanterns', .16],
  ['sea-pavilion-lamps', .2],
  ['jinju-fortress-lamps', .2],
  // The mesh of the river parks holds benches and posts too. This is the size of a head (props/river-parks.js), which never lit anything.
  ['river-parks', .5, { only: (w, h) => Math.abs(w - .36) < .01 && Math.abs(h - .12) < .01 }],
  // The same mesh holds lit stair windows, booth glass and the thin lamps under canopies. Heads on posts are neither wide nor flat.
  ['apt-night-glow', .6, { only: (w, h) => w < .5 && h > .1 }],
];
const NAMES = new Set(LAYERS.map(([name]) => name));
export const WIDE = 4.6, REACH = 430, MOST = 1200, LOWEST = 1.2, HIGHEST = 14;

/** Rows for streetlights.siteLamps. find(name): the mesh. ground(x, z, y): what a lamp at height y hangs over */
export function gather(find, ground, px, pz, out = []) {
  out.length = 0;
  for (const [name, dim, { pool = 0, only, local } = {}] of LAYERS) {
    const mesh = find(name), a = mesh?.instanceMatrix?.array;
    if (!a) continue;
    const ox = local ? mesh.position.x : 0, oz = local ? mesh.position.z : 0;
    for (let i = 0, n = mesh.count * 16; i < n; i += 16) {
      const x = ox + a[i + 12], y = a[i + 13], z = oz + a[i + 14], d = Math.hypot(x - px, z - pz);
      if (d > REACH || only && !only(Math.hypot(a[i], a[i + 1], a[i + 2]), a[i + 5])) continue;
      const foot = pool ? y : ground(x, z, y), h = pool || y - foot;
      if (h > LOWEST && h < HIGHEST) out.push({ hx: x, hz: z, y: foot, h, r: h * WIDE, dim, d });
    }
  }
  // The map takes a limited number of lights. The farthest go first.
  if (out.length > MOST) { out.sort((p, q) => p.d - q.d); out.length = MOST; }
  return out;
}

export function createSiteLamps(scene) {
  const G = () => globalThis.__game, meshes = new Map();
  let told = null, sign = '', at = null, sent = 0, dead = false;
  const find = name => { const m = meshes.get(name); return m?.parent === scene ? m : null; };
  const timer = setInterval(() => {
    const g = G(), P = g?.st?.pos, lights = g?.streetlights;
    // The layers fill these meshes at dusk.
    if (dead || !P || !lights?.siteLamps || !g.surfaceAt || !(lights.glow > .01)) return;
    for (const o of scene.children) if (o.isInstancedMesh && NAMES.has(o.name)) meshes.set(o.name, o);
    const now = LAYERS.map(([name]) => { const m = find(name); return m ? m.count + '.' + m.instanceMatrix.version : ''; }).join();
    if (told === lights && now === sign && Math.hypot(P.x - at.x, P.z - at.z) < 60) return;
    const list = gather(find, (x, z, y) => g.surfaceAt(x, z, y - 1, 0), P.x, P.z);
    // A new list draws the light map again. Where no such lamp stands, one empty list is enough.
    if (list.length || sent || told !== lights) lights.siteLamps(list);
    told = lights; sign = now; at = { x: P.x, z: P.z }; sent = list.length;
  }, 700);
  return { dispose() { dead = true; clearInterval(timer); told?.siteLamps?.([]); } };
}
