// Detailed street trees near the viewer: ginkgo, zelkova, plane, cherry and pine with real branches, photographed twigs and leaves, and their own bark.
//   One skeleton per species is grown at four levels (tree-grow.js). The pooled crowns and trunks of the streamer take the coarse
//   level; within 60 m the streamer's shader folds them away (treeNear) and this module draws the same trees with real branches,
//   closer than 24 m with every twig. The outline is the same at each level, so nothing changes shape on approach.
//   Near trees cast the shadow of their own branches, down to thin twigs. The pooled trees cast the rest, and keep the knock-down poses (treeFalls) and the collisions: rows are read from their buffers.
//   Leaves follow src/season.js: summer green, autumn colour, bare twigs from December. A few zelkova leaves stay on in winter, pines stay green.
//   Only the trees in view are drawn, behind them in the buffer come those whose shadow falls into view, then the rest (inView).
//   A shadow is drawn only where it can be seen (casts). globalThis.__koopTreeCast = 0 draws them all again for an A/B.
//   Cost: at most 2 draw calls per species in view. Phones on the low tier use one level (street) only, within 36 m.
//   Bare trees grow from their own levels (BARE in tree-grow.js), where every twig card stands on a drawn branch, and planes are pruned to
//   their heads. Bark and bare twigs get no leaf light, which had turned them yellow.
//   Species, heights and the exact branching are estimates, as is that every plane is pruned hard; the city's street tree grid only gives the genus.
import { treeWork } from './street-tree-work.js';
import { steady } from '../props/hill-view.js';

// species that share a crown material in the streamer
const CROWNS = [['gink', 'zelk', 'plan', 'chry'], ['pine']], SPECIES = CROWNS.flat();
const BARK = { gink: 'gink', zelk: 'zelk', plan: 'plan', chry: 'zelk', pine: 'pine' }, CLOSE = 24, FAR = 60, FAR_LOW = 36, CAP = [32, 128], CAP_LOW = 40, RIVER = 22;
const RED_BARK = [1.5, .95, .7], NEEDLES = [.95, .95, .95]; // by eye
// Winter tones over the pictures, by eye: low sun and leaf light made bare wood far too yellow. Twigs with little yellow in them also
// stay under the threshold of the leaf light in the pooled crowns.
export const BARE_TWIG = [.84, .98, 1.27], BARE_WOOD = { gink: [.9, .97, 1.13], zelk: [.95, .98, 1.04], plan: [.8, .81, .84], chry: [.95, .98, 1.04] }, POOL_WOOD = { plan: [.8, .8, .78] };
const THICKER = .022; // metres added to the radius of the wood in the shadow map
// In a wood the trunks in front hide the rest: above 80 trees of a species within reach fewer get all their branches, down to the nearest 48,
// and every twig only within 16 m. The outline is the same at each level. A row along a street never comes to 80.
export const woodRoom = n => n > 80 ? Math.max(48, 160 - n) : CAP[1], woodClose = n => Math.min(CLOSE, Math.max(16, CLOSE - (n - 80) / 4));
// A phone with the High setting (budget 1.5 million triangles) counts the trees of all species within 24 m, since farther ones of a wood are
// not in the pools there (PHONE in tree-shadows.js). A street has at most 20 so near. From 43 on it is the nearest 24, every twig within 8 m.
export const PHONE_NEAR = 24, phoneRoom = m => m > 20 ? Math.max(24, 160 - 6 * (m - 20)) : Infinity, phoneClose = m => Math.min(CLOSE, Math.max(8, CLOSE - (m - 20) * .7));
// Among the trees of riverside parks and estate yards every twig shows only within 10 m. On the way there the distance shrinks with the radius.
export const parkClose = radius => Math.min(CLOSE, Math.max(10, 10 + radius - RIVER));
// The groves of Gyeongbokgung (scripts/palaces/read-palace-green.py) are such a park: metres to the palace walls, 0 within. x0, z0, x1, z1 of the walls
// The Secret Garden and the hill of Changgyeonggung behind its halls are a full wood: only a phone treats them so
const GROVES = [[-352, -1858, 128, -1042]], WOODS = [[1003, -2331, 1632, -1540]];
export const groveNear = (x, z, phone) => Math.min(...(phone ? [...GROVES, ...WOODS] : GROVES).map(([a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - d))));
// On a phone the branches there show within 14 m and every twig within 7 m, else its groves go past the budget. Both grow to those of a park over the
// first 8 m outside the walls.
export const groveLeast = (phone, grove) => phone && grove < 8 ? [14 + grove, 7 + grove * .375] : [RIVER, CLOSE];
export const woodLeast = d => { const t = Math.max(0, d - 6) / 8; return [11 + t * (RIVER - 11), 4.5 + t * (10 - 4.5)]; };
const STEP = 3; // metres the viewer moves before the trees are sorted again
const base = new URL('../', import.meta.url).href;

// Which atlas cell a spray shows. order is 0 to 255, fixed per spray.
export function sprayCell(season, species, leaf, bare, order, inner = false) {
  if (leaf === 23) return 11; // pine needles, all year
  // a few dry leaves hold on through the winter, mostly on the shaded inner twigs
  if (season.k === 'bare' && order > { zelk: inner ? 226 : 251, plan: inner ? 205 : 246 }[species]) return (species === 'plan' ? 14 : 12) + order % 2;
  const has = season.k !== 'bare' && (season.k !== 'autumn' || order > season.a * 70);
  return has ? { 13: 3, 14: 4, 19: 5, 20: 6, 21: 7, 5: 8, 6: 9, 7: 10 }[leaf] ?? 6 : { 0: 0, 1: 1, 4: 2 }[bare] ?? 1;
}

// Colours and picture cells of a grown tree. The PC converter (tools/pc/world/tree-art.mjs) uses the same ones.
export function sprayUv(part, season, species) {
  const uv = new Float32Array(part.uv.length);
  for (let i = 0; i < part.order.length; i++) {
    const c = sprayCell(season, species, part.leaf[i], part.bare[i], part.order[i], !!part.inner[i]);
    // inside the cell by 2 texels
    uv[i * 2] = (c % 4 + .004 + part.uv[i * 2] * .992) / 4;
    uv[i * 2 + 1] = (3 - (c >> 2) + .004 + part.uv[i * 2 + 1] * .992) / 4;
  }
  return uv;
}
const grey = (shade, tint) => {
  const c = new Float32Array(shade.length * 3);
  for (let i = 0; i < c.length; i++) c[i] = (.3 + .7 * shade[i / 3 | 0] / 255) * tint[i % 3];
  return c;
};
export const times = (a, b) => b ? a.map((v, i) => v * b[i]) : a;
// needles are darker and bluer than the broadleaf greens around them
export const leafColor = (sprays, species, tint) => grey(sprays.shade, species === 'pine' ? tint.map((v, i) => v * NEEDLES[i]) : tint);
// Red pine: grey plates at the foot, orange red bark from about a third of the height upwards.
export const woodColor = (wood, high, species, tint) => {
  const c = grey(wood.shade, tint);
  if (species === 'pine') for (let i = 0; i < wood.shade.length; i++) {
    const k = Math.min(1, Math.max(0, (wood.position[i * 3 + 1] / high - .18) / .3));
    for (let j = 0; j < 3; j++) c[i * 3 + j] *= 1 + (RED_BARK[j] - 1) * k;
  }
  return c;
};

export function createStreetTrees({ THREE }, scene) {
  const { BufferAttribute, BufferGeometry, InstancedMesh, DynamicDrawUsage } = THREE;
  const G = () => globalThis.__game, group = new THREE.Group();
  group.name = 'street-trees';
  let dead = 0, kit = null, near = null, cx = NaN, cz = NaN;
  const pools = {}, seen = {};
  const pending = [], owned = new Set(), swaps = new Map();
  // The streamer owns the pools. Undo our swaps when it replaces a pool or the scene goes away.
  function replace(key, object, name, value) {
    swaps.get(key)?.();
    const original = object[name];
    object[name] = value;
    swaps.set(key, () => { if (object[name] === value) object[name] = original; });
  }

  const attribute = (array, size, normalized) => new BufferAttribute(array, size, normalized);
  // positions as fractions of the tree height, as the pool matrices expect
  const place = (part, high) => attribute(part.position.map(v => v / high), 3);

  // The crown material multiplies by a season colour made for the old cards. The photographs carry the season, so take it out.
  const unTint = color => ['r', 'g', 'b'].map(k => 1 / Math.max(.05, color[k]));

  function coarse(part, high, uv, color) {
    const g = new BufferGeometry();
    g.setAttribute('position', place(part, high));
    g.setAttribute('normal', attribute(part.normal, 4, true));
    g.setAttribute('uv', attribute(uv, 2));
    g.setAttribute('color', attribute(color, 3));
    g.setAttribute('aNear', attribute(new Uint8Array(uv.length / 2), 1));
    g.setIndex(attribute(part.index, 1));
    g.computeBoundingSphere();
    owned.add(g); return g;
  }
  function detailed({ wood, sprays }, high, season, species, tint, bare) {
    const n = wood.position.length / 3, m = sprays.position.length / 3, join = (Type, a, b) => { const o = new Type(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
    const g = new BufferGeometry();
    g.setAttribute('position', attribute(join(Float32Array, wood.position, sprays.position).map(v => v / high), 3));
    g.setAttribute('normal', attribute(join(Int8Array, wood.normal, sprays.normal), 4, true));
    g.setAttribute('uv', attribute(join(Float32Array, wood.uv, sprayUv(sprays, season, species)), 2));
    g.setAttribute('color', attribute(join(Float32Array, woodColor(wood, high, species, times(tint, bare && BARE_WOOD[species])), leafColor(sprays, species, bare && species !== 'pine' ? times(tint, BARE_TWIG) : tint)), 3));
    // Half extents about the centre of ball(), including the strongest gust
    // in SWAY_GLSL (.16 times the squared bend height, with 6% to spare).
    const xyz = g.attributes.position.array;
    let x = 0, y = 0, z = 0;
    for (let i = 0; i < xyz.length; i += 3) {
      const bend = .17 * Math.max(0, xyz[i + 1] - .3) ** 2;
      x = Math.max(x, Math.abs(xyz[i]) + bend);
      y = Math.max(y, Math.abs(xyz[i + 1] - .5));
      z = Math.max(z, Math.abs(xyz[i + 2]) + bend);
    }
    g.userData.treeBox = { x, y, z };
    g.setAttribute('aBark', attribute(new Uint8Array(n + m).fill(1, 0, n), 1));
    g.setIndex(attribute(join(n + m > 65535 ? Uint32Array : Uint16Array, wood.index, sprays.index.map(i => i + n)), 1));
    owned.add(g); return g;
  }

  // Bark and bare twigs let no sun through. With the leaf light of the crown material they turned yellow.
  const noGlow = (shader, bare) => shader.replace('float thin=', `float thin=${bare ? '0.' : '(wood?0.:1.)'}*`).replace('diffuseColor.rgb*vec3(.09,.13,.06)', `diffuseColor.rgb*(${bare ? 'true' : 'wood'}?vec3(.09,.1,.1):vec3(.09,.13,.06))`);

  // The pooled pines: a card is a metre wide and 20 pixels on the screen from about 22 m, where its needles and the gaps between them melt into
  // one round pad that reads as a giant leaf. The streamer fills the small mips up on top of that (shrunk), which saves crowns a kilometre off.
  // Here a sharper mip is read, the gaps stay open, and the fill is weaker: the crown covers about as much sky as the detailed one beside it.
  // Needles are also not lit from behind like a broad leaf, which had turned them light green.
  const plain = new WeakMap(); // crown: [hook, key] before this change
  function needles(crown) {
    if (plain.has(crown)) return;
    const hook = crown.onBeforeCompile, key = crown.customProgramCacheKey();
    plain.set(crown, [hook, key]);
    replace('pineShader', crown, 'onBeforeCompile', (s, renderer) => {
      hook.call(crown, s, renderer);
      s.fragmentShader = s.fragmentShader
        .replace('#include <map_fragment>', 'vec4 sampledDiffuseColor=texture2D(map,vMapUv,-1.5);sampledDiffuseColor.a=clamp((sampledDiffuseColor.a-.15)*1.3,0.,1.);diffuseColor*=sampledDiffuseColor;')
        .replace('1.+.42*smoothstep(.002,.022,shrunk)+2.2*', '1.+')
        .replace('float thin=', 'float thin=.2*').replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directSpecular*=.12;');
    });
    replace('pineKey', crown, 'customProgramCacheKey', () => key + '-pool-needles');
    crown.needsUpdate = true;
  }

  // needles: thin needles melt into blobs in the smaller mips, so read a sharper one and keep only what is well covered
  function bark(crown, map, normals, needles, bare) {
    const m = crown.clone(), [before, key] = plain.get(crown) || [crown.onBeforeCompile, crown.customProgramCacheKey()];
    m.emissive = crown.emissive; // the night fill (environment.js) is set on the crown for each time of day; a copy would keep the hour it was made
    m.onBeforeCompile = (s, renderer) => {
      before.call(m, s, renderer);
      s.uniforms.tBark = { value: map }; s.uniforms.tBarkN = { value: normals };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aBark;varying float vBark;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBark=aBark;');
      // a needle lets far less sun through than a leaf, and a round one shows no broad glare against the sun
      if (needles) s.fragmentShader = s.fragmentShader.replace('float thin=', 'float thin=.2*').replace('#include <aomap_fragment>', '#include <aomap_fragment>\nif(vBark<.5)reflectedLight.directSpecular*=.12;');
      // Snow on wood: on what faces up and in the forks, broken by the bark, and a thin strip on the north-west side, where winter wind comes from.
      // The rest is damp and dark. The widths are estimates.
      s.fragmentShader = s.fragmentShader.replace('diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.45*min(1.,1.5*snA)', `if(wood){
vec3 out3=(vec4(normalize(vNormal),0.)*viewMatrix).xyz;float rough=dot(barkColor.rgb,vec3(.5))-.2+.35*(snN-.5);
snG=0.;snC=max(smoothstep(.5-.22*snA,.66-.22*snA,out3.y+rough*.45),.75*smoothstep(.86,1.02,dot(out3.xz,vec2(-.707))+rough*.3))*min(1.,2.5*snA);}
diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.45*min(1.,1.5*snA)`)
      // the card rules of bare twigs (src/streamer.js) do not count for branches
      s.fragmentShader = s.fragmentShader.replace('float away=', 'float away=wood?0.:').replace('float facing=', 'float facing=wood?1.:')
        .replace('#include <common>', '#include <common>\nvarying float vBark;uniform sampler2D tBark,tBarkN;')
        .replace('#include <map_fragment>', `vec4 sampledDiffuseColor=${needles ? 'texture2D(map,vMapUv,-1.);sampledDiffuseColor.a=clamp((sampledDiffuseColor.a-.42)*1.5,0.,1.)' : 'texture2D(map,vMapUv)'};vec4 barkColor=texture2D(tBark,vMapUv);
bool wood=vBark>.5;if(wood)sampledDiffuseColor=vec4(barkColor.rgb,1.);
diffuseColor*=sampledDiffuseColor;vec3 photo=diffuseColor.rgb*vColor.rgb;`)
        // Bark relief without tangents, from the screen derivatives of the position and the uv.
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
if(wood)roughnessFactor=.9;
${s.fragmentShader.includes('vCh') ? `// Cherry colours are flat, made for painted cards. Keep them off the wood and let the light and shade of the photograph through.
if(uBloom+uAut>0.&&vCh<=uChShare){
float leafy=wood?0.:smoothstep(.02,.09,max(photo.r,photo.g)-photo.b);
diffuseColor.rgb=mix(photo,diffuseColor.rgb*clamp(.35+1.5*dot(photo,vec3(.4,.55,.05)),.35,1.25),leafy);}` : ''}`)
        .replace('#include <emissivemap_fragment>', `if(wood){
vec3 barkN=texture2D(tBarkN,vMapUv).xyz*2.-1.;
vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 tx=dFdx(vMapUv),ty=dFdy(vMapUv);
vec3 bn=normalize(vNormal),cx=cross(py,bn),cy=cross(bn,px),tu=cx*tx.x+cy*ty.x,tv=cx*tx.y+cy*ty.y;
float ts=max(dot(tu,tu),dot(tv,tv));
normal=ts>0.?normalize((tu*barkN.x+tv*barkN.y)*inversesqrt(ts)*1.25+bn*barkN.z):bn;}
#include <emissivemap_fragment>
if(wood)totalEmissiveRadiance*=clamp(diffuseColor.rgb/.1,.25,1.5);`);
      s.fragmentShader = noGlow(s.fragmentShader, bare && !needles);
    };
    m.customProgramCacheKey = () => key + '-street-tree' + (needles ? '-needles' : bare ? '-bare' : '');
    return m;
  }

  // The shadow of the wood alone. A twig is thinner than a texel of the sun's map and would leave holes, so the wood is drawn a little
  // thicker, which also stands in for the soft edge of the real sun. The leaves of the pooled crown add theirs.
  function woodShadow(mesh, count, high) {
    if (!THREE.MeshDepthMaterial) return;
    const m = new THREE.MeshDepthMaterial(), g = mesh.geometry;
    // Only the trunk radius changes between species. Keep the same six-decimal
    // offset as the old shader literal without linking a new program per height.
    const radius = Number((THICKER / high).toFixed(6));
    m.onBeforeCompile = s => {
      s.uniforms.uWoodRadius = { value: radius };
      s.vertexShader = 'uniform float uWoodRadius;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=normal*uWoodRadius;');
      s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '').replace('#include <alphatest_fragment>', '');
    };
    m.customProgramCacheKey = () => 'street-tree-shadow';
    mesh.customDepthMaterial = m; owned.add(m);
    mesh.castShadow = true;
    let drawn = 0;
    mesh.onBeforeShadow = () => { g.setDrawRange(0, count); drawn = mesh.count; mesh.count = (castAll ? mesh.userData.all : mesh.userData.cast) ?? drawn; };
    mesh.onAfterShadow = () => { g.setDrawRange(0, Infinity); mesh.count = drawn; };
  }

  // Pictures arrive as flipped bitmaps, so an upload is a plain copy, and the bitmap goes once it is on the GPU. The atlas is too large to
  // copy within a frame (16 MB) and goes up one cell at a time. If the browser takes the GPU context away, everything is fetched again.
  const work = treeWork(), refill = new Map(), file = name => base + 'textures/' + name + '.webp';
  const breathe = () => new Promise(r => setTimeout(r, 16));
  let surface = null, turn = 0;
  const again = () => {
    turn++;
    for (const fill of refill.values()) fill().catch(() => {});
  };
  const listen = () => { if (!surface) (surface = G()?.renderer?.domElement)?.addEventListener('webglcontextrestored', again); };

  // A restore during decoding can use the pictures already on their way.
  async function watch(t, fill) {
    let loading;
    const start = () => loading ||= fill().finally(() => { loading = null; });
    refill.set(t, start); listen();
    try { await start(); return t; }
    catch (e) { if (refill.delete(t)) t.dispose(); throw e; }
  }
  function texture(name, srgb) {
    const t = new THREE.CanvasTexture();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8; t.flipY = false;
    return watch(t, async () => {
      if (t.onUpdate) return; // still waiting for its first visible frame
      const img = await work.run('picture', file(name));
      if (dead) { img.close(); return; }
      t.dispose(); // after a lost context three made an empty one from the closed bitmap
      t.image = img; t.needsUpdate = true;
      t.onUpdate = () => { t.onUpdate = null; img.close(); };
    });
  }
  function twigAtlas(season) {
    const t = Object.assign(new THREE.DataTexture(null, 2048, 2048, THREE.RGBAFormat), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8, flipY: false,
      magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
    t.source.dataReady = false; t.needsUpdate = true;
    // A cell goes up in four strips of 128 rows, one per pause: a whole 512 px cell held a phone frame for up to 15 ms.
    const STRIP = 128, cut = (img, y) => globalThis.createImageBitmap ? createImageBitmap(img, 0, y, 512, STRIP, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).catch(() => null) : null;
    async function upload(cells, renderer, mine) {
      const at = new THREE.Vector2();
      t.generateMipmaps = true;
      renderer.initTexture(t); // empty, with room for the small mips
      for (const [i, img] of cells.entries()) {
        for (let y = 0; y < 512; y += STRIP) {
          if (dead || mine !== turn) return;
          const part = await cut(img, y), whole = !part;
          if (dead || mine !== turn) { part?.close(); return; }
          const cell = new THREE.CanvasTexture(part || img);
          try {
            cell.colorSpace = t.colorSpace; cell.flipY = false; cell.generateMipmaps = false;
            t.generateMipmaps = i === 15 && (whole || y + STRIP >= 512);
            renderer.copyTextureToTexture(cell, t, null, at.set(i % 4 * 512, (3 - (i >> 2)) * 512 + (whole ? 0 : y)));
          } finally { cell.dispose(); part?.close(); }
          await breathe();
          if (whole) break;
        }
        img.close(); cells[i] = null;
      }
    }
    return watch(t, async () => {
      while (!dead) {
        const cells = await work.run('cells', file('street_twigs'), season), mine = turn, renderer = G()?.renderer;
        try {
          if (!dead && renderer) await upload(cells, renderer, mine);
        } finally {
          for (const img of cells) img?.close();
        }
        if (mine !== turn) continue; // restart an interrupted copy after releasing the old cells
        if (!dead) renderer?.texPack?.sheet?.(t).catch(e => console.warn('Twigs not packed', e));
        return;
      }
    });
  }

  // The streamer's pools appear with the first tile that holds a tree.
  function findPools() {
    const root = scene.children.find(o => o.name === 'chunk-streamer');
    for (const im of root?.children || []) if (im.treeSlot) pools[im.treeSlot] = im;
    if (pools.pineC) needles(pools.pineC.material);
  }
  const crownOf = list => list.map(s => pools[s + 'T'] && pools[s + 'C']).find(Boolean)?.material;

  async function load(trunk) {
    const season = trunk.userData.season();
    const bare = season.k === 'bare', [heads, atlas] = await Promise.all([work.run('open', base + 'models/street-trees.bin'), twigAtlas(season)]);
    if (dead) return;
    const low = lowSpec(), barks = {};
    // In winter the planes stand pruned to their heads, lower than their crown in leaf (.86, an estimate).
    const form = species => bare && heads.some(h => h.name === species + '-cut') ? species + '-cut' : species;
    const headOf = species => { const h = heads.find(h => h.name === form(species)); return form(species) === species ? h : { ...h, high: h.high / .86 }; };
    // Pools that share a crown material change together: every species gets its coarse level before the new atlas goes in.
    const dress = async list => {
      const crown = crownOf(list), tint = unTint(crown.color), made = {};
      for (const species of list) {
        const head = headOf(species), block = await work.run('grow', form(species), 'block', bare);
        if (dead) return;
        made[species] = { crown, tint,
          C: coarse(block.sprays, head.high, sprayUv(block.sprays, season, species), leafColor(block.sprays, species, bare && species !== 'pine' ? times(tint, BARE_TWIG) : tint)),
          T: coarse(block.wood, head.high, block.wood.uv.map(v => v / 2.4), woodColor(block.wood, head.high, species, bare && species !== 'pine' ? POOL_WOOD[species] || [.46, .45, .43] : [.5, .46, .4])),
        };
        await breathe();
        if (dead) return;
      }
      replace(crown, crown, 'map', atlas);
      Object.assign(kit, made);
    };
    // Twigs and bark of a species come when its first tree stands in the loaded streets.
    grow = async species => {
      if (!kit[species]) await dress(CROWNS.find(list => list.includes(species)));
      if (dead) return;
      const head = headOf(species);
      const grown = await Promise.all((low ? [null, 'street'] : ['close', 'avenue']).map(level => level && work.run('grow', form(species), level, bare)));
      if (dead) return;
      const [skin, relief] = await (barks[BARK[species]] ||= Promise.all([texture('bark_' + BARK[species], true), texture('bark_' + BARK[species] + '_n')]));
      if (dead) return;
      const { C, T, crown, tint } = kit[species], m = bark(crown, skin, relief, species === 'pine', season.k === 'bare');
      m.map = atlas; m.shadowSide = 1; owned.add(m); // back faces, or the thicker wood would shade its own bark
      const meshes = [];
      for (const [l, parts] of grown.entries()) {
        if (!parts) { meshes.push(null); continue; }
        await breathe();
        if (dead) return;
        const im = new InstancedMesh(detailed(parts, head.high, season, species, tint, bare), m, CAP[l]);
        im.instanceMatrix.setUsage(DynamicDrawUsage);
        im.count = 0; im.visible = false; im.frustumCulled = false; im.receiveShadow = true;
        woodShadow(im, parts.wood.index.length, head.high);
        im.name = 'street-tree-' + species + '-' + ['close', 'street'][l];
        group.add(im); meshes.push(im); owned.add(im);
      }
      kit[species].meshes = meshes;
      // Both detailed levels share one material. The add hook may have
      // prepared it on the canvas, before the HDR target was bound.
      pending.push(meshes[1]);
      for (const g of [C, T]) { g.attributes.aNear.array.fill(1); g.attributes.aNear.needsUpdate = true; }
    };
    kit = {}; growing = true;
    for (const list of CROWNS) if (crownOf(list)) await dress(list);
    growing = false;
    if (!dead) scene.add(group);
  }
  // one species at a time; one that fails to load keeps the pooled look
  let grow = null, growing = false;
  const asked = new Set();
  function growNext() {
    const species = !growing && SPECIES.find(s => pools[s + 'C'] && pools[s + 'T'] && !asked.has(s));
    if (!species) return;
    asked.add(species); growing = true;
    grow(species).catch(e => { if (!dead) console.warn('street trees', species, e); }).then(() => { growing = false; cx = NaN; });
  }
  const lowSpec = () => !!G()?.mobile?.lowSpecActive || new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';

  function sort({ x, z }) {
    const rows = [], reach = lowSpec() ? FAR_LOW : FAR, phone = !!G()?.mobile?.enabled;
    // Riverside parks: branches in full only within RIVER metres. The radius shrinks step by step on the way there.
    // Inside the planted woods of public/nature (lake-woods.js, park-woods.js) the trunks in front hide the rest: branches in full within 11 m, every
    // twig within 4.5 m, and both grow to those of a park between 6 and 14 m from
    // the nearest of their trees.
    const grove = groveNear(x, z, phone), wood = scene.userData.lakeTree?.(x, z) ?? Infinity, [least, twig] = wood < 14 ? woodLeast(wood) : groveLeast(phone, grove);
    let radius = Math.min(reach, Math.max(least, Math.min(scene.userData.riverTree?.(x, z) ?? Infinity, wood < 14 ? 0 : wood, grove)));
    const park = Math.min(twig, parkClose(radius));
    for (const species of SPECIES) {
      if (!kit[species]?.meshes) continue;
      const im = pools[species + 'C'], a = im?.instanceMatrix.array, list = [];
      for (let i = 0; im && i < im.count * 16; i += 16) {
        const d = Math.hypot(a[i + 12] - x, a[i + 14] - z);
        if (d < reach) list.push([d, i]);
      }
      list.sort((p, q) => p[0] - q[0]);
      const room = lowSpec() ? CAP_LOW : woodRoom(list.length); // a dense wood: stop at the first tree there is no room for
      if (list.length > room) radius = Math.min(radius, list[room][0]);
      rows.push([species, a, list]);
    }
    const all = phone ? rows.flatMap(r => r[2]).map(t => t[0]).sort((p, q) => p - q) : [], thick = all.filter(d => d < PHONE_NEAR).length, most = phoneRoom(thick);
    if (all.length > most) radius = Math.min(radius, all[most]);
    for (const [species, a, list] of rows) {
      const [close, street] = kit[species].meshes;
      const twigs = Math.min(phone ? phoneClose(thick) : woodClose(list.length), park);
      let c = 0, s = 0;
      for (const [d, i] of list) {
        if (d >= radius) break;
        const full = close && d < twigs && c < CAP[0] && !scene.userData.prunedTree?.(species, a[i + 12], a[i + 14]);
        const [im, at] = full ? [close, c++] : [street, s++];
        for (let k = 0; k < 16; k++) im.instanceMatrix.array[at * 16 + k] = a[i + k];
      }
      for (const [im, n] of [[close, c], [street, s]]) if (im) {
        im.count = im.userData.all = im.userData.cast = im.userData.seen = n; im.visible = n > 0;
        im.instanceMatrix.clearUpdateRanges();
        if (n) { im.instanceMatrix.addUpdateRange(0, n * 16); im.instanceMatrix.needsUpdate = true; }
      }
    }
    near.value[0] = cx = x; near.value[1] = cz = z; near.value[2] = radius;
  }

  // The trees that the camera sees go to the front of the buffer. A fallen tree lies along its own up axis, so the sphere follows that.
  // Any other camera (a mirror, a picture for the phone) gets all of them.
  const V = new Float64Array(20), row = new Float32Array(16);
  const ball = (a, i, out) => { out.push(a[i + 12] + a[i + 4] / 2, a[i + 13] + a[i + 5] / 2, a[i + 14] + a[i + 6] / 2, -.85 * Math.hypot(a[i + 4], a[i + 5], a[i + 6]) - 2); };
  function inFront(b, n) {
    const x = b[n], y = b[n + 1], z = b[n + 2], r = b[n + 3];
    for (let k = 0; k < 20; k += 4) if (V[k] * x + V[k + 1] * y + V[k + 2] * z + V[k + 3] < r) return false;
    return true;
  }
  const length2 = (a, i) => a[i] ** 2 + a[i + 1] ** 2 + a[i + 2] ** 2;
  const span = (a, i, x, y, z) => Math.abs(x * a[i] + y * a[i + 1] + z * a[i + 2]);
  // Only trim the picture. The original sphere still decides which trees cast.
  function detailInView(a, i, box) {
    // Wind is projected onto both axes but divided by the length of X.
    // Keep the sphere alone if Z is more than 5% longer.
    if (length2(a, i + 8) > 1.1025 * length2(a, i)) return true;
    for (let k = 0; k < 20; k += 4) {
      const x = V[k], y = V[k + 1], z = V[k + 2];
      const d = x * one[0] + y * one[1] + z * one[2] + V[k + 3] + 2;
      if (d >= 0) continue;
      if (d + span(a, i, x, y, z) * box.x + span(a, i + 4, x, y, z) * box.y + span(a, i + 8, x, y, z) * box.z < 0) return false;
    }
    return true;
  }
  const count = key => { for (const s of SPECIES) for (const im of kit?.[s]?.meshes || []) if (im) im.count = im.userData[key] || 0; };
  const one = [], seenBy = new Float64Array(32);
  let turned = true, away = true;

  // A tree out of view still casts when the ball round it, moved along the sun's rays as far as they run above the ground, may come into view.
  // The way is followed over the terrain for REACH metres. Behind a ridge the rays come out again: the hill itself is not in the
  // shadow map, so the last place counts. A ball is under a slope of up to 40 degrees once its centre is 1.3 radii down; 3 metres more for hollows.
  const REACH = 320, PACE = 16, ways = new Map(), ray = new Float64Array(3), along = new Float64Array(5);
  let sun = null, sunMoved = false, castAll = true, borrowed = -1e9, looks = 0; // looks counts the turns of the camera and the moves of the sun
  function followSun() {
    if (!sun?.parent) sun = scene.children.find(o => o.isDirectionalLight && o.castShadow && o.name !== 'far-shadow') || null;
    sunMoved = false;
    if (!sun) return;
    const p = sun.position, t = sun.target.position, l = Math.hypot(p.x - t.x, p.y - t.y, p.z - t.z) || 1;
    const x = (t.x - p.x) / l, y = (t.y - p.y) / l, z = (t.z - p.z) / l;
    if (Math.hypot(x - ray[0], y - ray[1], z - ray[2]) < .003) return; // a shadow of 100 m moves by 30 cm, well inside the ball
    ray[0] = x; ray[1] = y; ray[2] = z; sunMoved = true; ways.clear();
  }
  function way(b, n) { // metres along the ray, Infinity where the ground is not met
    const x = b[n], y = b[n + 1], z = b[n + 2], key = Math.round(x * 16) * 0x4000000 + Math.round(z * 16), had = ways.get(key);
    if (had?.y === y) return had.t;
    const ground = G()?.heightAt, flat = Math.hypot(ray[0], ray[2]);
    let t = Infinity;
    if (ground && ray[1] < -.1) {
      const step = PACE / Math.max(flat, .3), top = y - b[n + 3] * 1.3 + 3, end = REACH / Math.max(flat, .3);
      let before = 0, over = 0; // metres above the ground, at the last place and here
      t = 0;
      for (let s = 0; s < end; s += step, before = over) {
        over = top + ray[1] * s - ground(x + ray[0] * s, z + ray[2] * s);
        if (over > 0) t = Infinity; else if (before > 0) t = s - step * over / (over - before) + 4;
      }
    }
    if (ways.size > 6000) ways.clear();
    ways.set(key, { y, t });
    return t;
  }
  function casts(b, n) {
    const x = b[n], y = b[n + 1], z = b[n + 2], r = b[n + 3];
    let need = 0; // metres to go before the ball is on the inner side of every plane it is behind
    for (let k = 0, i = 0; k < 20; k += 4, i++) {
      const d = V[k] * x + V[k + 1] * y + V[k + 2] * z + V[k + 3];
      if (d >= r) continue;
      if (along[i] <= 0) return false;
      need = Math.max(need, (r - d) / along[i]);
    }
    return !need || way(b, n) >= need;
  }
  function inView(camera, sorted, everyCasts) {
    const p = steady(camera), w = camera.matrixWorldInverse.elements;
    turned = false;
    for (let i = 0; i < 16; i++) { if (seenBy[i] !== p[i] || seenBy[i + 16] !== w[i]) turned = true; seenBy[i] = p[i]; seenBy[i + 16] = w[i]; }
    followSun();
    if (turned || sunMoved) looks++;
    if (!turned && !sorted && !away && (!sunMoved || everyCasts)) { count('seen'); return; }
    away = false;
    // the four side planes and the one the camera looks out of: w + x, w - x, w + y, w - y, w, unit length
    for (let k = 0; k < 5; k++) {
      const sign = k > 3 ? 0 : k & 1 ? -1 : 1, c = k >> 1 & 1, q = k * 4;
      for (let j = 0; j < 4; j++) { V[q + j] = 0; for (let i = 0; i < 4; i++) V[q + j] += (p[i * 4 + 3] + sign * p[i * 4 + c]) * w[j * 4 + i]; }
      const l = Math.hypot(V[q], V[q + 1], V[q + 2]) || 1; for (let j = 0; j < 4; j++) V[q + j] /= l;
      along[k] = V[q] * ray[0] + V[q + 1] * ray[1] + V[q + 2] * ray[2];
    }
    for (const s of SPECIES) for (const im of kit[s]?.meshes || []) {
      const all = im?.userData.all; if (!all) continue;
      const a = im.instanceMatrix.array; let n = 0, from = all, to = 0;
      const front = i => { // to place n, in exchange
        if (i !== n) { row.set(a.subarray(i * 16, i * 16 + 16)); a.copyWithin(i * 16, n * 16, n * 16 + 16); a.set(row, n * 16); from = Math.min(from, n); to = Math.max(to, i + 1); }
        n++;
      };
      const look = i => { one.length = 0; ball(a, i * 16, one); };
      for (let i = 0; i < all; i++) { look(i); if (inFront(one, 0) && detailInView(a, i * 16, im.geometry.userData.treeBox)) front(i); }
      im.count = im.userData.seen = n;
      if (!everyCasts) for (let i = n; i < all; i++) { look(i); if (casts(one, 0)) front(i); }
      im.userData.cast = n;
      if (!to) continue;
      // The WebGPU renderer reads a small list without its ranges, so nothing there takes them away.
      if (im.instanceMatrix.updateRanges.length > 8) { im.instanceMatrix.clearUpdateRanges(); from = 0; to = all; }
      im.instanceMatrix.addUpdateRange(from * 16, (to - from) * 16); im.instanceMatrix.needsUpdate = true;
    }
  }

  // The pooled trees near the camera: their buffer also serves the shadow and the collisions, so it stays as it is. The picture is drawn from
  // a second, small buffer, which holds the trees in view that no detailed tree stands in for. Same mesh, same material, still one draw.
  // A third buffer holds the pooled trees that cast into view. Its mesh is on the layer of the sun's own camera, so no picture shows it.
  const views = {}, plans = {}, shades = {}, SUN = 29;
  const own = new Map(); // what a pool does before its shadow, as the streamer set it
  function twin(im, size) {
    const m = new InstancedMesh(im.geometry, im.material, size);
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    m.pool = im; m.frustumCulled = false; m.raycast = () => {};
    group.add(m);
    return m;
  }
  function fill(mesh, a, rows) {
    const m = mesh.instanceMatrix, b = m.array;
    for (let n = 0; n < rows.length; n++) for (let k = 0, i = rows[n]; k < 16; k++) b[n * 16 + k] = a[i + k];
    m.clearUpdateRanges();
    if (rows.length) { m.addUpdateRange(0, rows.length * 16); m.needsUpdate = true; }
  }
  function pooledInView(least) {
    const [cx, cz, reach] = near.value;
    for (const species of SPECIES) for (const half of ['C', 'T']) {
      const slot = species + half, im = pools[slot];
      if (!im || !kit[species]) continue;
      let view = views[slot], shade = shades[slot]; if (view) view.visible = false; if (shade) shade.visible = false;
      if (!im.count || !im.visible) { if (plans[slot]) plans[slot].version = -1; continue; }
      const a = im.instanceMatrix.array, all = im.count, fold = kit[species].meshes ? reach - .01 : 0;
      const p = plans[slot] ||= { rows: [] }, stale = p.im !== im || p.version !== im.instanceMatrix.version || p.all !== all || p.cx !== cx || p.cz !== cz || p.fold !== fold;
      if (stale) { // what can be drawn at all, as spheres
        Object.assign(p, { im, version: im.instanceMatrix.version, all, cx, cz, fold, at: [], ball: [], under: null });
        for (let i = 0; i < all * 16; i += 16) if (!(Math.hypot(a[i + 12] - cx, a[i + 14] - cz) < fold)) { p.at.push(i); ball(a, i, p.ball); }
      }
      if (stale || turned) { p.was = p.rows; p.rows = p.at.filter((_, n) => inFront(p.ball, n * 4)); }
      const { rows } = p, same = !stale && (!turned || rows.length === p.was.length && rows.every((i, n) => i === p.was[n]));
      if (!view || view.pool !== im || view.instanceMatrix.count < rows.length) {
        view?.removeFromParent(); view?.dispose();
        view = views[slot] = twin(im, Math.max(least, rows.length * 1.5 | 0));
        view.name = 'street-tree-pool-' + slot;
        let kept = 0;
        replace(slot + 'before', im, 'onBeforeRender', () => { kept = im.count; if (views[slot].visible) im.count = 0; });
        replace(slot + 'after', im, 'onAfterRender', () => { im.count = kept; });
      }
      if (!(same && view.filled)) fill(view, a, rows);
      view.filled = true;
      view.geometry = im.geometry; view.material = im.material; view.receiveShadow = im.receiveShadow; view.renderOrder = im.renderOrder;
      view.count = rows.length; view.visible = true;

      if (castAll || !im.castShadow || !im.onBeforeShadow) continue;
      if (!own.has(im)) {
        const all = im.onBeforeShadow; own.set(im, all);
        im.onBeforeShadow = (...args) => { all.apply(im, args); if (shades[slot]?.visible && shades[slot].pool === im) im.count = 0; };
      }
      if (!p.under) { // the streamer keeps the trees within 96 m in front and draws the shadow of those
        own.get(im).call(im); const n = im.count; im.onAfterShadow();
        Object.assign(p, { under: [], round: [], shaded: [], fresh: true });
        for (let i = 0; i < n * 16; i += 16) { p.under.push(i); ball(a, i, p.round); }
      }
      let moved = false;
      if (p.looks !== looks || p.fresh) {
        const next = p.under.filter((_, n) => casts(p.round, n * 4));
        moved = p.fresh || next.length !== p.shaded.length || next.some((i, n) => i !== p.shaded[n]);
        p.shaded = next; p.looks = looks; p.fresh = false;
      }
      const list = p.shaded;
      if (!shade || shade.pool !== im || shade.instanceMatrix.count < list.length) {
        shade?.removeFromParent(); shade?.dispose();
        shade = shades[slot] = twin(im, Math.max(64, list.length * 1.5 | 0));
        shade.name = 'street-tree-shade-' + slot; shade.castShadow = true; shade.layers.set(SUN);
        moved = true;
      }
      if (moved) fill(shade, a, list);
      shade.geometry = im.geometry; shade.material = im.material; shade.customDepthMaterial = im.customDepthMaterial;
      shade.count = list.length; shade.visible = true;
    }
  }

  const before = scene.onBeforeRender;
  function prepare(renderer, target, camera, ...rest) {
    before?.call(this, renderer, target, camera, ...rest);
    if (dead) return;
    if (camera !== G()?.camera) away = true; // the counts are for another camera until inView has run again
    if (camera !== G()?.camera) count('all');
    for (const slot in views) views[slot].visible = false;
    for (const slot in shades) shades[slot].visible = false;
    // The mirror of glass fronts (skyline-light.js) looks around with the shadow map of the last picture. While it does, every tree casts.
    const shadowMap = renderer?.shadowMap, now = performance.now();
    if (camera !== G()?.camera && shadowMap?.autoUpdate === false && !shadowMap.needsUpdate) borrowed = now;
    if (!kit || camera !== G()?.camera) { castAll = true; return; }
    const output = pending.length && renderer?.isWebGLRenderer && renderer.worldPass && renderer.getRenderTarget();
    if (output && !output.isXRRenderTarget && renderer.extensions.has('KHR_parallel_shader_compile')) {
      // Queue one species per world frame, with the real lights and output
      // colour space, even if culling currently hides all of its instances.
      const mesh = pending.shift();
      try { renderer.compile(mesh, camera, scene); }
      catch (error) { console.warn('Street tree warmup skipped', error); }
    }
    listen();
    // Keep the high detail tree list centred on the pilot in flight.
    // A turn or zoom moves the eye around the same trees. Repack when
    // the pilot moves, but still cull the view and the shadow each turn.
    const st = G()?.st, focus = st?.mode === 'fly' && st.pos || camera.position;
    let changed = !(Math.hypot(focus.x - cx, focus.z - cz) < STEP);
    findPools(); growNext();
    for (const species of SPECIES) for (const half of ['C', 'T']) {
      const slot = species + half, im = pools[slot];
      if (!im || !kit[species]) continue;
      if (im.geometry !== kit[species][half]) replace(slot, im, 'geometry', kit[species][half]);
      if (half === 'C' && seen[slot] !== im.instanceMatrix.version) { seen[slot] = im.instanceMatrix.version; changed = true; }
    }
    if (changed) sort(focus);
    const gpu = renderer?.drawsLists !== undefined;
    inView(camera, changed, gpu);
    castAll = gpu || !sun || !(sun.shadow.camera.layers.mask & 1 << SUN) || now - borrowed < 1000 || globalThis.__koopTreeCast === 0;
    // A list of up to 1024 has a shader of its own there, longer ones share that of the pool.
    if (group.parent) pooledInView(gpu ? 1025 : 64);
  }
  // The WebGPU renderer (it alone has drawsLists) does not ask for the shadow's own count, and draws the shadows before the picture.
  // Between two pictures the lists are therefore whole, and every tree casts.
  const after = scene.onAfterRender;
  function restore(renderer, ...rest) {
    after?.call(this, renderer, ...rest);
    if (dead) return;
    if (renderer?.drawsLists === undefined) return;
    count('all');
    for (const slot in views) views[slot].visible = false;
  }
  scene.onBeforeRender = prepare; scene.onAfterRender = restore;

  const start = setInterval(() => {
    findPools();
    if (!CROWNS.some(crownOf)) return;
    clearInterval(start);
    const trunk = SPECIES.map(s => pools[s + 'T']).find(Boolean).material;
    near = trunk.userData.near;
    if (near) load(trunk).catch(e => {
      if (dead) return;
      trees.dispose(); // the other half of a failed book / picture pair can still be in flight
      console.warn('street trees', e);
    });
  }, 1000);

  const trees = {
    get stats() { return kit && Object.fromEntries(SPECIES.filter(s => kit[s]?.meshes).map(s => [s, kit[s].meshes.map(m => m?.userData.all || 0)])); },
    dispose() {
      if (dead) return;
      dead = 1; pending.length = 0; clearInterval(start); work.close();
      surface?.removeEventListener('webglcontextrestored', again);
      if (near) near.value[2] = 0;
      if (scene.onBeforeRender === prepare) scene.onBeforeRender = before;
      if (scene.onAfterRender === restore) scene.onAfterRender = after;
      group.removeFromParent();
      for (const slot in views) views[slot].dispose();
      for (const [im, f] of own) im.onBeforeShadow = f;
      for (const slot in shades) shades[slot].dispose();
      for (const undo of swaps.values()) undo();
      if (pools.pineC) pools.pineC.material.needsUpdate = true;
      for (const resource of owned) resource.dispose();
      for (const t of refill.keys()) { t.onUpdate?.(); t.dispose(); }
      swaps.clear(); owned.clear(); refill.clear(); own.clear();
      for (const list of [plans, views, shades, pools]) for (const slot in list) delete list[slot];
      group.clear(); kit = grow = null;
    },
  };
  return trees;
}
