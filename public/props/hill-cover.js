// Procedural understory. Regional DEM tiles use their full land cover.
// In Seoul, use only wooded or rocky slopes above lowland parks.
// Forest floor (cover 1): multi-stem shrubs and thin saplings under the canopy,
// rounded granite boulders in groups, fallen boughs, only a little grass. Species
// and counts are estimates for a Seoul oak and pine wood, not a survey.
// Fallen oak leaves lie round the player under the trees: flat patches with a few curled leaves on top. Leaf size, colour and
// density are estimates. They end 38 m from the camera, where the ground texture alone carries the look.
// One instanced batch per kind, without colliders or shadows. Only the instances in view are drawn (hill-view.js).
import { restCanvas } from '../lib/canvas-rest.js';
import { onlyInView } from './hill-view.js';
import { isRun } from '../lib/ski-ground.js';
export const STEP = 5, CL = 36, SLOPE0 = 0.3, PATH_CLR = 0.8, R_HI = 380, R_LO = 260, ROCK_R = 380, TUFT_R = 200, C0 = 500, SAP_R = 170, LOG_R = 120, PATCHES = 1800, LITTER = 2600, LITTER_R = 56, LITTER_FADE = [28, 38];
export const MAX = [10000, 4000, 14000, 5000, 1200];
// 덮개별 [덤불, 바위 바탕, 풀 포기] 밀도(STEP 칸 하나에 나올 확률, 무리 잡음,기울기 곱하기 전)
export const DENS = { 1: [0.55, 0.03, 0.35], 2: [0.08, 0.02, 0.55], 6: [0.05, 0.22, 0.15], 12: [0.06, 0.12, 0.3] };
// Stone forecourts at N Seoul Tower, OSM ways 1214950315 and 1214950319
// (ODbL). Local x,z in metres from the game anchor at 37.5512,126.9882.
// The Blender generator shares these rings and checks the projected origin.
export const NAMSAN_PAVING = {
  x:900.021, z:1697.535,
  east: [[33.6,-13.6], [34.1,-11], [37.6,9.3], [58.6,4.1],
               [58.3,3.3], [55,-10.4], [53.2,-18.3]],
  north: [
    [-41.6,-69.5], [-40.4,-67], [-41.8,-63.1], [-44.5,-61], [-50.5,-59.3],
    [-57.8,-56.3], [-57.1,-50.4], [-54.7,-44.1], [-49.4,-42.6], [-43.9,-44.1],
    [-33.6,-45.4], [-28.5,-44.7], [-25.2,-34.1], [-21.4,-35.1], [7.5,-42.8],
    [13.6,-44.4], [9.3,-45.3], [7,-48.3], [7.3,-52.6], [10.4,-54.8], [36,-59.8],
    [38.2,-61.7], [41.3,-64.5], [41.8,-67.3], [51.6,-65.1], [54.5,-65.6],
    [56.6,-68.4], [56.8,-73.2], [55.6,-76.6], [51.9,-79.5], [47,-80.3],
    [47.6,-84.2], [46.9,-84.4], [40,-85.7], [41.1,-90.5], [1.3,-95.3],
    [-3.3,-94.1], [-17.9,-79.8], [-37.4,-73.3],
  ],
};
// Tree clearings can still grow short grass. Some sites supply their own
// planted beds and hard surfaces. Use their fitted outlines just like a
// campus, including for shoots offset from a clump outside the boundary.
export function groundExclusions(manifest, districts) {
  const areas = (manifest?.zones || []).map(z => z.poly).filter(p => p?.length >= 6);
  if (!manifest?.origin || !districts) return areas;
  const { lat, lon, kx, kz } = manifest.origin;
  const toX = v => (v - lon) * kx, toZ = v => (lat - v) * kz;
  for (const site of districts.SEOUL_HERO_LANDMARKS) {
    if (site.excludeUnderstory && site.exclusionPoly)
      areas.push(districts.heroLandmarkExclusion(site, toX, toZ).poly);
  }
  return areas;
}

export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, hash, run } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, floor: Mfloor, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  // Azalea, snowbell and young oak in the shade: dull greens close to each other
  const SHRUB = [[.215, .285, .15], [.25, .305, .165], [.275, .315, .18], [.225, .265, .145]].map(lin);
  const ROCK = [[0.46, 0.45, 0.42], [0.4, 0.38, 0.34], [0.52, 0.5, 0.46], [0.36, 0.34, 0.31]].map(lin);
  const TUFT = [[0.42, 0.46, 0.22], [0.5, 0.48, 0.26], [0.36, 0.42, 0.18], [0.56, 0.52, 0.32]].map(lin);
  // Leafless wood, by the seasonal tint of the street trees
  const TWIG = [[.33, .31, .3], [.29, .27, .25], [.35, .31, .28], [.26, .25, .24]].map(lin);
  const STRAW = [[.46, .39, .27], [.5, .43, .31], [.4, .33, .24], [.52, .46, .35]].map(lin);
  const LOG = [[.42, .37, .31], [.36, .32, .28], [.47, .43, .37], [.33, .29, .24]].map(lin);
  const isBare = c => !!c && c.b > c.g * 1.6;
  const inSeoul = (o, tx, tz) => !!o.manifest?.chunks?.[tx + ',' + tz];
  // 무리 잡음 0 ~ 1
  const noise = (x, z) => {
    const fx = x / CL, fz = z / CL, i = Mfloor(fx), j = Mfloor(fz), u = fx - i, v = fz - j, s = t => t * t * (3 - 2 * t), a = s(u), b = s(v);
    const h = (p, q) => hash(p * 1.7 + 0.3, q * 2.3 + 0.7);
    return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
  };
  // A local Y-up spray. Root colour darkens where stems meet the ground.
  function finish(p, uv, colors, ix) {
    const g = new THREE.PlaneGeometry();
    g.setIndex(ix);
    for (const [key, a, size] of [['position', p, 3], ['uv', uv, 2], ['color', colors, 3]])
      g.setAttribute(key, new THREE.BufferAttribute(new Float32Array(a), size));
    g.deleteAttribute('normal');
    g.computeVertexNormals();
    return g;
  }
  function fan(count, grass, bare) {
    const p = [], uv = [], colors = [], ix = [];
    for (let i = 0; i < count; i++) {
      const a = i * 2.4, u = Math.cos(a), v = Math.sin(a);
      const reach = hash(i + 1, 3.1), h = 1 - reach * .45;
      const spread = (grass ? .77 : .5) * reach;
      const root = grass ? .33 * hash(43, i) : 0;
      const width = grass ? .018 + .029 * hash(i, 8) : .39;
      const light = (grass ? 1.15 : bare ? 2.5 : 1.5) * (.76 + .56 * hash(i, 5));
      const vertex = (x, y, z, b, s, t) => {
        p.push(u * x - v * (z + root), y, v * x + u * (z + root));
        colors.push(light * b, light * b, light * b * .93);
        uv.push(s, t);
      };
      const j = p.length / 3;
      for (let k = 0; k < 2; k++) {
        const y = k ? h * .62 : -.16, z = k ? spread * .34 : 0;
        const w = k ? width : width * .56;
        const b = !k ? .18 : grass || bare ? .96 : .52; // leaves inside the bush stand in the shade of the outer ones
        vertex(-w, y, z, b, 0, k * .62);
        vertex(w, y, z, b, 1, k * .62);
      }
      ix.push(j, j+1, j+2, j+2, j+1, j+3);
      if (grass) {
        vertex(0, h, spread, 1.7, .5, 1);
        ix.push(j+2, j+3, j+4);
      } else {
        vertex(-width, h, spread, 1.52, 0, 1);
        vertex(width, h, spread, 1.52, 1, 1);
        ix.push(j+2, j+3, j+4, j+4, j+3, j+5);
      }
    }
    return grass ? finish(p, uv, colors, ix) : rounded(finish(p, uv, colors, ix), .1);
  }
  // Light a bush as one round body, not card by card.
  function rounded(g, low) {
    const { position: p, normal: n } = g.attributes;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i) - low + .25, z = p.getZ(i), l = Mhypot(x, y, z) || 1;
      n.setXYZ(i, x / l, y / l, z / l);
    }
    return g;
  }

  // Tapered three-sided wood between two points. Its UV stays on the thick
  // stem of the twig cutout, so stems and sprays share one material.
  function limb({ p, uv, colors, ix }, a, b, r0, r1, light = 1, sides = 3, wood = [1, 1, 1]) {
    const j = p.length / 3, d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const u = new THREE.Vector3(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(), v = d.clone().cross(u);
    for (const [q, r, l] of [[a, r0, .7], [b, r1, 1]]) for (let i = 0; i < sides; i++) {
      const t = i / sides * 2 * PI, c = Math.cos(t) * r, e = Math.sin(t) * r;
      p.push(q[0] + u.x * c + v.x * e, q[1] + u.y * c + v.y * e, q[2] + u.z * c + v.z * e);
      uv.push(.5, .04); colors.push(...wood.map(v => v * light * l));
    }
    for (let i = 0; i < sides; i++) {
      const k = (i + 1) % sides;
      ix.push(j + i, j + k, j + sides + i, j + k, j + sides + k, j + sides + i);
    }
  }
  // A young oak or maple: two thin stems from one root with alternate sprays.
  // Height 1.25, so that a scale of 1.6 to 3.9 stands for 2 to 4.9 m.
  function saplingGeo(bare) {
    // The instance colour is leaf green in summer. Undo it on the wood.
    const o = { p: [], uv: [], colors: [], ix: [] }, wood = bare ? undefined : [.8, .4, 1.3];
    for (const [h, lean, turn, n] of [[1.12, .1, 0, 11], [.8, .3, 2.5, 7]]) {
      const at = f => { const k = lean * f * (1.4 - .4 * f); return [Math.cos(turn) * k, f * h - .06, Math.sin(turn) * k]; };
      limb(o, at(0), at(.5), .0125 * h, .0085 * h, 2.2, 3, wood);
      limb(o, at(.5), at(1), .0085 * h, .002, 2.2, 3, wood);
      for (let i = 0; i < n; i++) {
        const f = .3 + .68 * i / (n - 1), a = turn + i * 2.4, [x, y, z] = at(f), l = h * (.27 - .1 * f), w = l * .5;
        const c = Math.cos(a), e = Math.sin(a), rise = .55 + .6 * f, j = o.p.length / 3;
        for (const [side, out] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) {
          o.p.push(x + c * l * out - e * w * side, y + l * rise * out + side * w * .25, z + e * l * out + c * w * side);
          o.uv.push((side + 1) / 2, out);
          const b = bare ? 2.6 * (.8 + .3 * out) * (.8 + .4 * hash(i, 5 * h)) : 1.25 * (.5 + .6 * out) * (.8 + .4 * hash(i, 5 * h));
          o.colors.push(b, b, b * .95);
        }
        o.ix.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
      }
    }
    return rounded(finish(o.p, o.uv, o.colors, o.ix), .45);
  }
  // A fallen bough, 2 m long before scaling, lying along X with broken forks.
  function logGeo() {
    const o = { p: [], uv: [], colors: [], ix: [] };
    limb(o, [-1, .05, 0], [-.1, .06, .05], .062, .05, 1, 6);
    limb(o, [-.1, .06, .05], [1, .05, -.09], .05, .022, 1.1, 6);
    limb(o, [-.35, .07, .03], [.12, .2, .42], .026, .008, 1.1, 4);
    limb(o, [.25, .07, 0], [.72, .11, -.42], .024, .006, 1.15, 4);
    limb(o, [.5, .06, -.04], [.98, .26, .16], .017, .004, 1.2, 4);
    return finish(o.p, o.uv, o.colors, o.ix);
  }

  // Retain the existing instanced fans. Tip brightness is baked into their
  // vertex colours, so the roots stay dark even when sunlit from behind.
  function foliage(map) {
    const mat = new THREE.MeshLambertMaterial({ map, alphaTest: map ? .32 : 0,
      vertexColors: true, side: THREE.DoubleSide });
    mat.onBeforeCompile = shader => {
      const hook = '#include <lights_fragment_end>';
      // The normal of the whole bush holds for both sides of a leaf card.
      if (map) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
      shader.fragmentShader = shader.fragmentShader.replace(hook, hook + `
#if NUM_DIR_LIGHTS > 0
  vec3 sunDir=directionalLights[0].direction;
  vec3 sunPower=directionalLights[0].color;
  float back=max(0.,dot(-normalize(vViewPosition),sunDir));
  float wrap=clamp(.43-.57*dot(normal,sunDir),0.,1.);
  float tip=smoothstep(.014,.095,diffuseColor.g);
  float glow=tip*(.11+.27*wrap+.52*back*back*back);
  reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.04,.94,.56)*glow*sunPower/(1.+.32*sunPower);
#endif
`);
    };
    return mat;
  }

  // Deterministic cutout with woody forks and pairs of tapered leaves.
  function leafMap(bare) {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const c = canvas.getContext('2d');
    let seed = 0;
    const rand = () => hash(++seed, 123);
    function shoot(x, y, angle, length, depth) {
      c.save();
      c.translate(x, y); c.rotate(angle);
      c.strokeStyle = '#b69b86'; c.lineWidth = 1.4 + depth * depth * 1.4;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -length); c.stroke();
      for (let i = 0; i < 9; i++) {
        const f = .24 + .09 * i, dir = i % 2 ? -1 : 1;
        if (depth) shoot(0, -length * f, dir * (.45 + rand() * .72), length * (.25 + .25 * (1 - f)), depth - 1);
        else {
          c.save(); c.translate(0, -length * f); c.rotate(dir * (.45 + rand()));
          const shade = 125 + Math.floor(130 * rand()), l = 13 + 17 * rand();
          c.fillStyle = 'rgb(' + shade + ',' + shade + ',' + shade + ')';
          c.beginPath(); c.moveTo(0, 0);
          c.quadraticCurveTo(-l * .49, -l * .57, 0, -l);
          c.quadraticCurveTo(l * .46, -l * .38, 0, 0); c.fill();
          // The half beyond the midrib is turned from the light
          c.fillStyle = 'rgba(20,24,16,.3)'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .46, -l * .38, 0, -l); c.fill(); c.restore();
        }
      }
      c.restore();
    }
    // A bare twig bends at every bud, forks at uneven distances and ends in thin shoots that turn up to the light.
    function twig(x, y, angle, length, width, depth) {
      const steps = depth ? 11 : 4, l = length / steps;
      let side = rand() > .5 ? 1 : -1;
      for (let i = 0; i < steps; i++) {
        const f = (i + 1) / steps;
        angle += (rand() - .5) * .3 - angle * (depth === 2 ? .12 : .07);
        const u = x + Math.sin(angle) * l, v = y - Math.cos(angle) * l;
        c.strokeStyle = depth === 2 ? '#c2b3a6' : depth ? '#b8a596' : '#ad9684';
        c.lineWidth = Mmax(1.5, width * (1 - .75 * f)); c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke();
        x = u; y = v;
        if (depth && f > .14 && rand() > .06) { twig(x, y, angle + side * (.55 + .5 * rand()), length * (.24 + .3 * rand()) * (1.15 - .5 * f), width * .42, depth - 1); side = rand() > .2 ? -side : side; }
        if (depth < 2 && rand() > .93) { // young oaks hold a few dry leaves all winter
          const shade = 150 + 90 * rand() | 0, m = 15 + 12 * rand();
          c.save(); c.translate(x, y); c.rotate(angle + (rand() - .5) * 2.6 + PI * .8); c.fillStyle = `rgb(${shade},${shade * .68 | 0},${shade * .42 | 0})`;
          c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-m * .5, -m * .6, 0, -m); c.quadraticCurveTo(m * .46, -m * .4, 0, 0); c.fill(); c.restore();
        }
      }
    }
    if (bare) { c.lineCap = 'round'; twig(256, 512, 0, 455, 9, 2); twig(256, 470, -.75, 300, 6, 1); twig(256, 455, .8, 290, 6, 1); }
    else shoot(256, 512, 0, 423, 2);
    return restCanvas(new THREE.CanvasTexture(canvas));
  }

  // Leaves of Mongolian and sawtooth oak on the ground, the size of a hand. The disc of the picture is the flat layer of a patch,
  // its four corners hold one large leaf each for the curled ones.
  function litterMap() {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const c = canvas.getContext('2d');
    let seed = 0;
    const rand = () => hash(++seed, 77);
    const TONES = [[158, 132, 104], [138, 111, 85], [176, 152, 122], [117, 91, 70], [150, 115, 82], [101, 80, 64]];
    function leaf(x, y, angle, l, wide, waves, tone, shade) {
      const edge = [];
      for (let i = 0; i <= 16; i++) {
        const f = i / 16, w = wide * l * Math.sin(PI * f ** (waves > 6 ? .9 : 1.35)) ** .8 * (1 + (waves > 6 ? .05 : .17) * Math.sin(f * waves * 2 * PI));
        edge.push([w, (f - .5) * -l]);
      }
      const path = () => { c.beginPath(); c.moveTo(0, l * .5); for (const [w, h] of edge) c.lineTo(w, h); for (const [w, h] of edge.toReversed()) c.lineTo(-w * .92, h); c.closePath(); };
      c.save(); c.translate(x, y); c.rotate(angle);
      c.save(); c.translate(shade, shade * 1.2); c.fillStyle = '#2b1d13'; path(); c.fill(); c.restore();
      const css = k => `rgb(${tone.map(v => Mmin(255, v * k) | 0)})`;
      const g = c.createLinearGradient(-wide * l, 0, wide * l, 0);
      g.addColorStop(0, css(1.1)); g.addColorStop(.48, css(.9)); g.addColorStop(.52, css(.78)); g.addColorStop(1, css(1));
      c.fillStyle = g; path(); c.fill();
      c.strokeStyle = css(1.32); c.lineWidth = Mmax(.8, l * .025); c.beginPath(); c.moveTo(0, l * .64); c.lineTo(0, -l * .44); c.stroke();
      c.lineWidth *= .5; c.beginPath();
      for (let i = 2; i < 10; i++) for (const side of [-1, 1]) { const y = l * (.5 - i * .095), w = wide * l * .75 * Math.sin(PI * i / 10.5); c.moveTo(0, y); c.lineTo(side * w, y - w * .7); }
      c.stroke(); c.restore();
    }
    // Pine needles in pairs, then the leaves: close together in the middle, single ones at the rim.
    c.strokeStyle = 'rgb(112,80,54)'; c.lineWidth = 1.2;
    for (let i = 0; i < 160; i++) { const a = rand() * 7, d = 235 * rand() ** .6, x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d, b = rand() * 7; c.beginPath(); for (const t of [b, b + .25]) { c.moveTo(x, y); c.lineTo(x + 13 * Math.cos(t), y + 13 * Math.sin(t)); } c.stroke(); }
    for (let i = 0; i < 620; i++) {
      const a = rand() * 2 * PI, d = 240 * rand() ** .72, oak = rand() > .4, l = 15 + 11 * rand(), tone = TONES[Mfloor(rand() * 6)], k = .7 + .4 * rand();
      leaf(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, rand() * 7, l, oak ? .3 : .17, oak ? 4 : 7, tone.map(v => v * k), 1.4);
    }
    [[33, 33], [479, 33], [33, 479], [479, 479]].forEach(([x, y], i) => leaf(x, y, 0, 56, i % 2 ? .19 : .33, i % 2 ? 9 : 5, TONES[i], 0));
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = 'srgb'; map.anisotropy = 4;
    return restCanvas(map);
  }
  // Radius 1 before scaling: an octagon on the ground and 11 leaves of two halves folded at the midrib.
  function litterGeo() {
    const o = { p: [], uv: [], colors: [], ix: [] };
    for (let i = 0; i < 8; i++) { const a = i / 4 * PI, x = Math.cos(a), z = Math.sin(a); o.p.push(x, 0, z); o.uv.push(.5 + x / 2, .5 + z / 2); o.colors.push(1, 1, 1); if (i > 1) o.ix.push(0, i, i - 1); }
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, d = .9 * ((i + .5) / 11) ** .5, x = Math.cos(a) * d, z = Math.sin(a) * d, turn = hash(i, 4) * 7, u = Math.cos(turn), v = Math.sin(turn), j = o.p.length / 3;
      const l = .03 + .012 * hash(i, 9), curl = .01 + .02 * hash(i, 6), lift = .005 + .008 * hash(i, 7), b = .8 + .4 * hash(i, 2), cx = i & 1 ? .936 : .064, cy = i & 2 ? .936 : .064;
      for (const [s, t, h] of [[-1, -1, curl], [-1, 1, curl * .5], [0, -1, 0], [0, 1, curl * .6], [1, -1, curl * .7], [1, 1, curl]]) {
        const e = s * l * .8, f = t * l;
        o.p.push(x + u * e - v * f, lift + h, z + v * e + u * f); o.uv.push(cx + s * .055, cy + t * .06); o.colors.push(b, b, b);
      }
      o.ix.push(j, j + 1, j + 2, j + 2, j + 1, j + 3, j + 2, j + 3, j + 4, j + 4, j + 3, j + 5);
    }
    return finish(o.p, o.uv, o.colors, o.ix);
  }
  function litterMat() {
    const map = litterMap(), mat = new THREE.MeshLambertMaterial({ map, alphaTest: map ? .4 : 0, vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    // A patch shrinks into the ground before the end of the list, so none appears at once.
    mat.onBeforeCompile = shader => { shader.vertexShader = shader.vertexShader?.replace('#include <begin_vertex>', `#include <begin_vertex>
transformed*=1.-smoothstep(${LITTER_FADE.map(v => v.toFixed(1))},distance((modelMatrix*instanceMatrix[3]).xyz,cameraPosition));`); };
    return mat;
  }

  // Weathered granite: a rounded, half buried block. Seoul's hills are massive
  // granite that breaks down along joints, so corners round off and one or two
  // faces stay flat. Darker at the soil line, pale and rough on top.
  function rockGeo() {
    const g = new THREE.SphereGeometry(1, 10, 6), p = g.attributes.position, n = g.attributes.normal, colors = [];
    const v = new THREE.Vector3(), q = new THREE.Vector3(), t = new THREE.Vector3();
    const shape = (d, out) => {
      const k = Mmax(Math.abs(d.x), Math.abs(d.y), Math.abs(d.z)), box = .5 / (.42 + .58 * k);
      const lump = 1 + .09 * Math.sin(3.1 * d.x + 1.3) * Math.sin(2.7 * d.z + .4) + .05 * Math.sin(6.3 * d.y + 4.1 * d.x) - .07 * Math.sin(4.7 * d.z + 2.2 * d.y);
      out.copy(d).multiplyScalar(box * lump);
      out.y = Mmin(out.y * .92 + .12 * out.x, .36 - .1 * out.z) + .3;
      return out;
    };
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      // Smooth normal from the displaced surface itself, without a seam
      q.set(v.y, v.z, -v.x).cross(v).normalize(); t.crossVectors(v, q);
      shape(v, a);
      shape(q.multiplyScalar(.12).add(v).normalize(), b).sub(a);
      shape(t.multiplyScalar(.12).add(v).normalize(), c).sub(a);
      b.cross(c).normalize(); if (b.dot(v) < 0) b.negate();
      p.setXYZ(i, a.x, a.y, a.z); n.setXYZ(i, b.x, b.y, b.z);
      const l = (.42 + .75 * Mmin(1, Mmax(0, a.y * 2))) * (.92 + .16 * hash(Math.round(v.x * 9), Math.round(v.z * 9)));
      colors.push(l, l, l * .98);
    }
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colors), 3));
    return g;
  }
  // Mineral speckle, lichen and rain streaks from the position in the world.
  function granite() {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    mat.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader?.replace('#include <common>', '#include <common>\nvarying vec3 vRock;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRock=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRock;
float rh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float rn(vec3 x){vec3 i=floor(x),f=fract(x);f*=f*(3.-2.*f);
return mix(mix(mix(rh(i),rh(i+vec3(1,0,0)),f.x),mix(rh(i+vec3(0,1,0)),rh(i+vec3(1,1,0)),f.x),f.y),mix(mix(rh(i+vec3(0,0,1)),rh(i+vec3(1,0,1)),f.x),mix(rh(i+vec3(0,1,1)),rh(i+vec3(1)),f.x),f.y),f.z);}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
vec3 rp=mod(vRock,512.);
float ra=rn(rp*2.3),rb=rn(rp*9.),rc=rn(rp*vec3(5.,.7,5.));
diffuseColor.rgb*=(.62+.5*ra)*(.78+.44*rb)*(.8+.3*rc);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.145,.1),.55*smoothstep(.62,.78,rn(rp*3.7+9.)));`);
    };
    return mat;
  }
  function offset(x, z, yaw, j) {
    const a = yaw + j * 2.4, d = .57 + hash(x + j, z) * 1.76;
    return [x + Math.cos(a) * d, z + Math.sin(a) * d, a];
  }
  // 생성기: 5 m 줄마다 yield(공용 프레임 예산 안에서 나눠 돎), placeSteps = 한 번에 다 돌린 결과
  function* placeGen({ tx, tz, H, cover, seoul = false, campuses = [], clear = [], bAt = () => [], rd = () => false }) {
    const out = [], rec = { shrub: 0, rock: 0, tuft: 0, sapling: 0, log: 0, cells: 0 };
    if (!H || !cover) return (placeGen.last = rec, out);
    const X0 = tx * C0, Z0 = tz * C0;
    const inB = (x, z) => bAt(x, z).some(q => isBldg(q) && pip(x, z, q.pts));
    // Modelled campuses bring their own paths and planting, unknown to rd().
    const mine = campuses.filter(p => { for (let i = 0, a = 1e9, b = -1e9, c = 1e9, d = -1e9; ; i += 2) { if (i >= p.length) return a < X0 + C0 && b > X0 && c < Z0 + C0 && d > Z0; a = Mmin(a, p[i]); b = Mmax(b, p[i]); c = Mmin(c, p[i + 1]); d = Mmax(d, p[i + 1]); } });
    // Both rings fit inside a single terrain tile. Use the same exclusion
    // as campus paths for base plants and all their offset shoots.
    const yard = NAMSAN_PAVING;
    if (seoul && tx === Mfloor(yard.x / C0) && tz === Mfloor(yard.z / C0)) {
      for (const ring of [yard.east, yard.north])
        mine.push(ring.flatMap(([x,z]) => [yard.x+x, yard.z+z]));
    }
    // A landmark's mown or paved ground (landmark-tree-clear.json) grows grass at most, in Seoul, where most of it is paved, nothing.
    // A ski run is mown short and lies under prepared snow in winter: nothing there either (the fourth number of its circles).
    const open = clear.filter(c => c[0] > X0 - c[2] && c[0] < X0 + C0 + c[2] && c[1] > Z0 - c[2] && c[1] < Z0 + C0 + c[2]);
    const inCampus = (x, z) => mine.some(p => pip(x, z, p));
    for (let gz = Z0; gz < Z0 + C0; gz += STEP, yield) for (let gx = X0; gx < X0 + C0; gx += STEP) {
      const x = gx + hash(gx * 0.31 + 1.1, gz * 0.17) * STEP, z = gz + hash(gz * 0.23, gx * 0.41 + 2.9) * STEP;
      const cv = cover(x, z), D = DENS[cv];
      if (!D || (seoul && cv !== 1 && cv !== 6) || inCampus(x, z)) continue;
      rec.cells++;
      const y = H(x, z), sl = Mhypot(H(x + 2, z) - H(x - 2, z), H(x, z + 2) - H(x, z - 2)) / 4, steep = Mmin(1, Mmax(0, (sl - SLOPE0) / 0.7));
      if (seoul && (y < 46 || sl < .12)) continue;
      if (!seoul && cv === 6 && sl < .12) continue; // level cells of this kind are paved squares there: nothing grows on them, no boulders
      const n = noise(x, z), r = hash(x * 0.93 + 5.1, z * 1.07), k = hash(z * 0.61, x * 0.77 + 3.3);
      // 고르기: 바위(기울기) → 덤불(무리) → 풀(무리 사이), 한 점에 하나
      // Boulders lie in groups below old outcrops; more of them on Seoul's granite.
      const pR = (D[1] + 0.25 * steep) * (cv === 1 ? (seoul ? 1.5 : 1) * (.35 + 2 * noise(x * 1.7 + 911, z * 1.7) ** 2) : 1), pS = D[0] * (0.25 + 1.5 * n * n) * (1 - 0.6 * steep), pT = D[2] * (1.4 - n);
      let t = -1;
      if (r < pR) t = 1; else if (r < pR + pS) t = 0; else if (r < pR + pS + pT) t = 2;
      if (seoul && t < 0) t = 2;
      // Little grass grows in the shade of a closed canopy.
      if (cv === 1 && t === 2) { const q = hash(x * .71, z * 1.9 + 4.4); if (q > .36) t = q > .92 ? 4 : 3; }
      if (t < 0 || open.some(c => (seoul || t !== 2 || isRun(c)) && (x - c[0]) ** 2 + (z - c[1]) ** 2 < c[2] * c[2])) continue;
      const big = t === 3 ? 1.6 + 2.2 * k * k : t === 4 ? .7 + 1.1 * k : t === 1 ? (0.4 + 1.8 * k * k * (0.6 + 0.4 * steep)) * (cv === 1 ? 1.25 : 1)
        : t === 0 ? (0.9 + 1.5 * k) * (seoul ? .78 : 1) : 0.45 + 0.5 * k;
      // The shared road index is padded by 30 cm. Probe the rim as well
      // so a grid boundary cannot hide a nearby road or building.
      if (seoul) {
        const pad = big * (t === 0 ? 1.15 : t === 3 ? .4 : t === 4 ? 1.1 : .8) + .65;
        const blocked = (a, b) => rd(a, b, .3, 9) || inB(a, b) || cover(a, b) === 3;
        if (rd(x, z, pad + PATH_CLR, 9) || inB(x, z) || blocked(x-pad,z) || blocked(x+pad,z) ||
            blocked(x,z-pad) || blocked(x,z+pad)) continue;
      } else if (rd(x, z, PATH_CLR + big * (t === 3 ? .3 : t === 4 ? 1.1 : 0.5), 7) || inB(x, z)) continue;
      const yaw = hash(x * 1.31, z * 0.57) * 2 * PI, c = Mfloor(hash(x * 0.37 + 9, z * 0.53) * 4) % 4;
      if (t === 3) out.push({ t, x, y, z, yaw, tilt: (r - .5) * .16, s: [big * (.7 + .3 * n), big, big * (.7 + .3 * n)], col: SHRUB[c], r: SAP_R });
      else if (t === 4) {
        const dx = Math.cos(yaw) * big, dz = -Math.sin(yaw) * big;
        out.push({ t, x, y: (H(x + dx, z + dz) + H(x - dx, z - dz)) / 2, z, yaw, pitch: Math.atan2(H(x + dx, z + dz) - H(x - dx, z - dz), 2 * big), s: [big, big, big], col: LOG[c], r: LOG_R });
      } else if (t === 0) out.push({ t, x, y: y - 0.1, z, yaw, s: [big * (1.1 + 0.4 * k), big, big * (0.9 + 0.3 * r)], col: SHRUB[c] });
      else if (t === 1) out.push({ t, x, y: y - big * 0.21, z, yaw, tilt: (k - 0.5) * 0.6 + steep * 0.3, s: [big * (1 + 0.5 * r), big * (0.55 + 0.25 * k), big * (0.8 + 0.4 * n)], col: ROCK[c], r: ROCK_R });
      else out.push({ t, x, y, z, yaw, s: [big * 1.2, big, big * 1.2], col: TUFT[c], r: TUFT_R });
      // Keep small groups on the lee side of high, bare outcrops.
      // The original point already passed the footprint and trail checks.
      // The north face of Baegundae crosses the streamed city boundary.
      // Outside it, check the extra rim against the regional path mask.
      if (cv === 6 && t === 1 && y > 350 && sl > .32 &&
          (seoul || !rd(x, z, PATH_CLR + big + .65, 7))) {
        const rock = out[out.length - 1];
        rock.tilt *= .6;
        rock.y -= big * .048;
        rock.ledge = true;
      }
      if (cv === 1) out[out.length - 1].wood = true;
      rec[['shrub', 'rock', 'tuft', 'sapling', 'log'][t]]++;
      if (seoul) {
        // Cache only five clearance bits per clump. Expand individual grass
        // instances close to the player, never for the whole 500 m tile.
        let mask = 0;
        for (let j = 0; j < 5; j++) {
          const [u, v] = offset(x, z, yaw, j);
          if (cover(u, v) === 1 && !inCampus(u, v) && !rd(u, v, 1.6, 9) && !inB(u, v)) mask |= 1 << j;
        }
        out[out.length - 1].grass = mask;
      }
    }
    placeGen.last = rec;
    return out;
  }
  const placeSteps = o => { const r = run(placeGen(o)); placeSteps.last = placeGen.last; return r; };
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3(1, 0, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), AZ = new THREE.Vector3(0, 0, 1), C = new THREE.Color();
    const campuses = groundExclusions(o.manifest, L.D);
    const scene = o.scene, extra = [];
    const mk = (geo, mat, max, name) => { const m = new THREE.InstancedMesh(geo, mat, max); m.name = name; m.count = 0; m.visible = false; m.setColorAt(0, C.setRGB(1, 1, 1)); scene.add(m); extra.push(m); return m; };
    const bare = isBare(o.streamer.mats?.tree1?.color), leaves = foliage(leafMap(bare));
    const rock = mk(rockGeo(), granite(), MAX[1], 'hill-rocks');
    const tuft = mk(fan(13, true), foliage(null), MAX[2], 'hill-tufts');
    const sapling = mk(saplingGeo(bare), leaves, MAX[3], 'hill-saplings');
    const log = mk(logGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), MAX[4], 'hill-logs');
    // Transparent contact patches follow the local tangent of the DEM.
    const patch = new THREE.PlaneGeometry(2, 2, 4, 4);
    const pos = patch.attributes.position, rgba = [];
    for (let i = 0; i < pos.count; i++) {
      const d = pos.getX(i) ** 2 + pos.getY(i) ** 2;
      rgba.push(0, 0, 0, .5 * Mmax(0, 1 - d) ** 2);
    }
    patch.setAttribute('color', new THREE.BufferAttribute(new Float32Array(rgba), 4));
    patch.rotateX(-PI / 2);
    const shade = mk(patch, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), PATCHES, 'hill-contact');
    const litter = mk(litterGeo(), litterMat(), LITTER, 'hill-litter');
    litter.receiveShadow = true;
    // nothing grows through the quays of the passenger harbours: their ground counts as water
    let quays = null; import('../harbours/ports.js').then(m => { quays = Object.values(m.PORTS).map(p => [...p.at, p.ship ? 110 : 34]); }).catch(() => { quays = []; });
    let view; const crownMat = leaves, green = {}; // inside onRebuild `leaves` is the count of fallen leaves
    // The height hook follows the player onto a tunnel deck. Roots, offshoots,
    // litter and contact patches all belong to the same terrain above the bore.
    const H = o.streamer.terrainHeightAt ?? o.heightAt;
    const api = createStreetProps({
      ...o, heightAt: H, geometry: fan(9, false, bare),
      material: leaves,
      compact: true, maxCount: MAX[0] + MAX[1] + MAX[2], radius: [R_HI, R_LO], move: 18, target: 'land', col: true, shadow: false,
      // Not 'coll': deep forest tiles hold no building, and need their floor most.
      compute: function* (ctx) {
        if (!ctx.ter((ctx.tx + .5) * C0, (ctx.tz + .5) * C0)) return null;
        while (!quays) yield 'wait';
        const near = quays.filter(q => Mhypot(q[0] - (ctx.tx + .5) * C0, q[1] - (ctx.tz + .5) * C0) < C0), cover = near.length ? (x, z) => (near.some(q => Mhypot(q[0] - x, q[1] - z) < q[2]) ? 3 : o.coverAt(x, z)) : o.coverAt;
        return yield* placeGen({ ...ctx, campuses, clear: o.streamer.treeClear, cover, seoul: inSeoul(o, ctx.tx, ctx.tz) });
      }, write: () => {},
      onRebuild: (placed, px, pz) => {
        let patches = 0, leaves = 0, ledges = 0;
        const tint = o.streamer.mats?.tree1?.color;
        if (tint) {
          api.mesh.material.color.setRGB(1, 1, 1).lerp(tint, bare ? 0 : .68);
          tuft.material.color.setRGB(1, 1, 1).lerp(tint, bare ? 0 : .32);
        }
        // Below the oak belt Jeju's woods stay green all year: evergreen oak, camellia, silvery neolitsea
        const twigs = bare && !(pz > 43e4 && H(px, pz) < 600);
        if (bare && twigs === !!green.on) {
          green.on = !twigs;
          green.sets ||= [[api.mesh.geometry, sapling.geometry, crownMat.map], [fan(9, false, false), saplingGeo(false), leafMap(false)]];
          [api.mesh.geometry, sapling.geometry, crownMat.map] = green.sets[+!twigs];
        }
        view.begin();
        // Pale and thick in winter, half rotted under green trees
        const age = twigs || tint && tint.r > tint.g ? 1 : .62;
        const strew = (x, z, yaw, big) => {
          if (leaves >= LITTER || (x - px) ** 2 + (z - pz) ** 2 > LITTER_R ** 2) return;
          const gx = (H(x + 1, z) - H(x - 1, z)) / 2, gz = (H(x, z + 1) - H(x, z - 1)) / 2;
          if (Mhypot(gx, gz) > 1.5) return; // the wall of a cutting, not a slope leaves stay on
          leaves++;
          const u = Math.cos(yaw) * big, v = Math.sin(yaw) * big, up = big / Mhypot(gx, 1, gz), k = age * (.72 + .4 * hash(x * 1.9, z * .8));
          view.push(6, M4.set(u, -gx * up, v, x, gx * u - gz * v, up, gx * v + gz * u, H(x, z) + .025, -v, -gz * up, u, z, 0, 0, 0, 1), C.setRGB(k, k * (.95 + .08 * hash(z, x * .6)), k * .97), 1.1 * big * (1 + Math.abs(gx) + Math.abs(gz)));
        };
        const n = [0, 0, 0, 0, 0], dense = !o.isLowSpec(), reach = dense ? 1e9 : 120;
        const fill = it => {
          if (n[it.t] >= MAX[it.t]) return;
          // Phones spend their triangles on the trees instead.
          if ((it.x - px) ** 2 + (it.z - pz) ** 2 > reach * reach && it.s[1] < 1.6) return;
          // Knee-high stones and scrub are lost among the trunks from afar.
          if (it.s[1] < (it.t === 1 ? .7 : it.t ? 0 : .95) && (it.x - px) ** 2 + (it.z - pz) ** 2 > 130 ** 2) return;
          n[it.t]++;
          Q.setFromAxisAngle(UP, it.yaw); if (it.tilt) Q.multiply(Q2.setFromAxisAngle(AX, it.tilt)); if (it.pitch) Q.multiply(Q2.setFromAxisAngle(AZ, it.pitch));
          view.push(it.t, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s)), C.setRGB(...(twigs && (it.t === 0 || it.t > 1 && it.t < 4) ? (it.t === 2 ? STRAW : TWIG)[Mfloor(it.yaw * 9) % 4] : it.col)));
          const { x, z } = it;
          if (it.t < 3 && patches < PATCHES && (x-px)**2 + (z-pz)**2 < (it.t === 2 ? 36 : 85)**2) {
            const w = it.s[0] * (it.t === 2 ? .82 : 1.03), d = it.s[2];
            const dx = (H(x+w,z) - H(x-w,z)) * .5, dz = (H(x,z+d) - H(x,z-d)) * .5;
            patches++;
            view.push(5, M4.set(w,0,0,x, dx,1,dz,H(x,z)+.029, 0,0,d,z, 0,0,0,1), null, Mhypot(w, d, Math.abs(dx) + Math.abs(dz)));
          }
        };
        for (const it of placed) {
          fill(it);
          if (dense && it.ledge && ledges < 48 && (it.x - px) ** 2 + (it.z - pz) ** 2 < 62 ** 2) {
            // A split slab and a small tuft, both inside the cleared radius.
            // Use the existing rock and grass pools and their hard caps.
            ledges++;
            const rad = it.s[2] * .53;
            for (const sign of [-1, 1]) {
              const angle = it.yaw + sign * .56;
              const x = it.x + Math.sin(angle) * rad, z = it.z + Math.cos(angle) * rad;
              const y = H(x, z), c = Mfloor(it.yaw * 4) % 4;
              if (Math.abs(y - it.y) > rad * 1.2) continue;
              if (sign < 0) fill({ t: 1, x, y: y - .09 * rad, z, yaw: angle, s: [rad, .56 * rad, .68 * rad], col: ROCK[c] });
              else fill({ t: 2, x, y: y - .035, z, yaw: angle, s: [.58, .38, .58], col: TUFT[c] });
            }
          }
          if (it.wood) strew(it.x, it.z, it.yaw * 3, 1.9);
          if (it.grass) for (let j = 0; j < 4; j++) if (it.grass & (1 << j)) { const [x, z, yaw] = offset(it.x, it.z, it.yaw, j); strew(x, z, yaw * 5, 1.5 + .7 * hash(x, z * 2.1)); }
          if (!dense || !it.grass || (it.x - px) ** 2 + (it.z - pz) ** 2 > 74 ** 2) continue;
          for (let j = 0; j < 5; j++) {
            if (!(it.grass & (1 << j))) continue;
            const [x, z, yaw] = offset(it.x, it.z, it.yaw, j);
            const q = hash(z, x), k = hash(x * .7, z * 1.3), y = H(x, z), c = (j + Mfloor(it.yaw)) % 4;
            // Understory: seedlings and low azaleas, dead twigs, stones, some dry grass
            if (q < .4) { const h = 1.6 + 1.5 * k * k; fill({ t: 3, x, y, z, yaw, tilt: (k - .5) * .2, s: [h * .9, h, h * .9], col: SHRUB[c] }); }
            else if (q < .64) { const h = .45 + .75 * k; fill({ t: 0, x, y: y - .05, z, yaw, s: [h * 1.2, h, h * 1.2], col: SHRUB[c] }); }
            else if (q < .73) { const h = .3 + .5 * k; fill({ t: 4, x, y, z, yaw, pitch: Math.atan2(H(x + Math.cos(yaw) * h, z - Math.sin(yaw) * h) - H(x - Math.cos(yaw) * h, z + Math.sin(yaw) * h), 2 * h), s: [h, h, h], col: LOG[c] }); }
            else if (q < .79) { const h = .15 + .4 * k * k; fill({ t: 1, x, y: y - h * .15, z, yaw, s: [h * 1.3, h * .8, h], col: ROCK[c] }); }
            else if (q < .9) { const h = .16 + .3 * k; fill({ t: 2, x, y, z, yaw, s: [h * 1.45, h, h * 1.45], col: TUFT[c] }); }
          }
        }
        view.end();
      },
      onDispose: () => { view?.dispose(); for (const m of extra) { scene.remove(m); m.dispose(); m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } },
    });
    api.mesh.name = 'hill-shrubs';
    api.meshes = [api.mesh, rock, tuft, sapling, log];
    view = api.mesh.userData.view = onlyInView(scene, [...api.meshes, shade, litter], { [litter.name]: LITTER_FADE[1] });
    return api;
  };
  return { noise, leafMap, litterMap, placeSteps, place: o => placeSteps(o), create };
}
