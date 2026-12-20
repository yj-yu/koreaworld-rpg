// Procedural understory. Regional DEM tiles use their full land cover.
// In Seoul, use only wooded or rocky slopes above lowland parks.
// Keep all three species in the existing instanced batches without colliders.
export const STEP = 5, CL = 36, SLOPE0 = 0.3, PATH_CLR = 0.8, R_HI = 380, R_LO = 260, ROCK_R = 380, TUFT_R = 200, C0 = 500;
export const MAX = [10000, 4000, 14000];
// 덮개별 [덤불, 바위 바탕, 풀 포기] 밀도(STEP 칸 하나에 나올 확률, 무리 잡음,기울기 곱하기 전)
export const DENS = { 1: [0.55, 0.03, 0.35], 2: [0.08, 0.02, 0.55], 6: [0.05, 0.22, 0.15], 12: [0.06, 0.12, 0.3] };
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, hash, run } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, floor: Mfloor, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const SHRUB = [[0.2, 0.3, 0.13], [0.26, 0.33, 0.15], [0.3, 0.34, 0.17], [0.22, 0.27, 0.12]].map(lin);
  const ROCK = [[0.46, 0.45, 0.42], [0.4, 0.38, 0.34], [0.52, 0.5, 0.46], [0.36, 0.34, 0.31]].map(lin);
  const TUFT = [[0.42, 0.46, 0.22], [0.5, 0.48, 0.26], [0.36, 0.42, 0.18], [0.56, 0.52, 0.32]].map(lin);
  const inSeoul = (o, tx, tz) => !!o.manifest?.chunks?.[tx + ',' + tz];
  // 무리 잡음 0 ~ 1
  const noise = (x, z) => {
    const fx = x / CL, fz = z / CL, i = Mfloor(fx), j = Mfloor(fz), u = fx - i, v = fz - j, s = t => t * t * (3 - 2 * t), a = s(u), b = s(v);
    const h = (p, q) => hash(p * 1.7 + 0.3, q * 2.3 + 0.7);
    return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
  };
  // A local Y-up spray. Root colour darkens where stems meet the ground.
  function fan(count, grass) {
    const g = new THREE.PlaneGeometry(), p = [], uv = [], colors = [], ix = [];
    for (let i = 0; i < count; i++) {
      const a = i * 2.4, u = Math.cos(a), v = Math.sin(a);
      const reach = hash(i + 1, 3.1), h = 1 - reach * .45;
      const spread = (grass ? .77 : .86) * reach;
      const root = grass ? .33 * hash(43, i) : 0;
      const width = grass ? .018 + .029 * hash(i, 8) : .39;
      const light = (grass ? 1.38 : 3.3) * (.76 + .56 * hash(i, 5));
      const vertex = (x, y, z, b, s, t) => {
        p.push(u * x - v * (z + root), y, v * x + u * (z + root));
        colors.push(light * b, light * b, light * b * .93);
        uv.push(s, t);
      };
      const j = p.length / 3;
      for (let k = 0; k < 2; k++) {
        const y = k ? h * .62 : -.16, z = k ? spread * .34 : 0;
        const w = k ? width : width * .56;
        vertex(-w, y, z, k ? .96 : .18, 0, k * .62);
        vertex(w, y, z, k ? .96 : .18, 1, k * .62);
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
    g.setIndex(ix);
    for (const [key, a, size] of [['position', p, 3], ['uv', uv, 2], ['color', colors, 3]])
      g.setAttribute(key, new THREE.BufferAttribute(new Float32Array(a), size));
    g.deleteAttribute('normal');
    g.computeVertexNormals();
    return g;
  }

  // Retain the existing instanced fans. Tip brightness is baked into their
  // vertex colours, so the roots stay dark even when sunlit from behind.
  function foliage(map) {
    const mat = new THREE.MeshLambertMaterial({ map, alphaTest: map ? .32 : 0,
      vertexColors: true, side: THREE.DoubleSide });
    mat.onBeforeCompile = shader => {
      const hook = '#include <lights_fragment_end>';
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
  function leafMap() {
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
          c.quadraticCurveTo(l * .46, -l * .38, 0, 0); c.fill(); c.restore();
        }
      }
      c.restore();
    }
    shoot(256, 512, 0, 423, 2);
    return new THREE.CanvasTexture(canvas);
  }

  // Sheared granite ledges with chipped shoulders, a pale rind and buried foot.
  function rockGeo() {
    const g = new THREE.CylinderGeometry(.42, .51, 1, 8, 3).toNonIndexed();
    const p = g.attributes.position, colors = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = p.getY(i) + .5;
      const key = Math.round(x * 100) + Math.round(z * 100) * 101;
      const rim = (.78 + .36 * hash(key, 9)) * (y === 1 ? .78 : 1);
      p.setXYZ(i, x * rim + .17 * y, y * (.98 + .19 * z + .105 * hash(key, 7)), z * rim);
      const c = (.35 + .78 * y) * (.8 + .35 * hash(Math.floor(i / 3), 11));
      colors.push(c, c, c * .98);
    }
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colors), 3));
    g.computeVertexNormals();
    return g;
  }
  function offset(x, z, yaw, j) {
    const a = yaw + j * 2.4, d = .57 + hash(x + j, z) * 1.76;
    return [x + Math.cos(a) * d, z + Math.sin(a) * d, a];
  }
  // 생성기: 5 m 줄마다 yield(공용 프레임 예산 안에서 나눠 돎), placeSteps = 한 번에 다 돌린 결과
  function* placeGen({ tx, tz, H, cover, seoul = false, bAt = () => [], rd = () => false }) {
    const out = [], rec = { shrub: 0, rock: 0, tuft: 0, cells: 0 };
    if (!H || !cover) return (placeGen.last = rec, out);
    const X0 = tx * C0, Z0 = tz * C0;
    const inB = (x, z) => bAt(x, z).some(q => isBldg(q) && pip(x, z, q.pts));
    for (let gz = Z0; gz < Z0 + C0; gz += STEP, yield) for (let gx = X0; gx < X0 + C0; gx += STEP) {
      const x = gx + hash(gx * 0.31 + 1.1, gz * 0.17) * STEP, z = gz + hash(gz * 0.23, gx * 0.41 + 2.9) * STEP;
      const cv = cover(x, z), D = DENS[cv];
      if (!D || (seoul && cv !== 1 && cv !== 6)) continue;
      rec.cells++;
      const y = H(x, z), sl = Mhypot(H(x + 2, z) - H(x - 2, z), H(x, z + 2) - H(x, z - 2)) / 4, steep = Mmin(1, Mmax(0, (sl - SLOPE0) / 0.7));
      if (seoul && (y < 46 || sl < .12)) continue;
      const n = noise(x, z), r = hash(x * 0.93 + 5.1, z * 1.07), k = hash(z * 0.61, x * 0.77 + 3.3);
      // 고르기: 바위(기울기) → 덤불(무리) → 풀(무리 사이), 한 점에 하나
      const pR = D[1] + 0.25 * steep, pS = D[0] * (0.25 + 1.5 * n * n) * (1 - 0.6 * steep), pT = D[2] * (1.4 - n);
      let t = -1;
      if (r < pR) t = 1; else if (r < pR + pS) t = 0; else if (r < pR + pS + pT) t = 2;
      if (seoul && t < 0) t = 2;
      if (t < 0) continue;
      const big = t === 1 ? 0.4 + 1.8 * k * k * (0.6 + 0.4 * steep)
        : t === 0 ? (0.9 + 1.5 * k) * (seoul ? .78 : 1) : 0.45 + 0.5 * k;
      // The shared road index is padded by 30 cm. Probe the rim as well
      // so a grid boundary cannot hide a nearby road or building.
      if (seoul) {
        const pad = big * (t === 0 ? 1.15 : .8) + .65;
        const blocked = (a, b) => rd(a, b, .3, 9) || inB(a, b) || cover(a, b) === 3;
        if (rd(x, z, pad + PATH_CLR, 9) || inB(x, z) || blocked(x-pad,z) || blocked(x+pad,z) ||
            blocked(x,z-pad) || blocked(x,z+pad)) continue;
      } else if (rd(x, z, PATH_CLR + big * 0.5, 7) || inB(x, z)) continue;
      const yaw = hash(x * 1.31, z * 0.57) * 2 * PI, c = Mfloor(hash(x * 0.37 + 9, z * 0.53) * 4) % 4;
      if (t === 0) out.push({ t, x, y: y - 0.1, z, yaw, s: [big * (1.1 + 0.4 * k), big, big * (0.9 + 0.3 * r)], col: SHRUB[c] });
      else if (t === 1) out.push({ t, x, y: y - big * 0.21, z, yaw, tilt: (k - 0.5) * 0.6 + steep * 0.3, s: [big * (1 + 0.5 * r), big * (0.55 + 0.25 * k), big * (0.8 + 0.4 * n)], col: ROCK[c], r: ROCK_R });
      else out.push({ t, x, y, z, yaw, s: [big * 1.2, big, big * 1.2], col: TUFT[c], r: TUFT_R });
      rec[['shrub', 'rock', 'tuft'][t]]++;
      if (seoul) {
        // Cache only five clearance bits per clump. Expand individual grass
        // instances close to the player, never for the whole 500 m tile.
        let mask = 0;
        for (let j = 0; j < 5; j++) {
          const [u, v] = offset(x, z, yaw, j);
          if (cover(u, v) === 1 && !rd(u, v, 1.6, 9) && !inB(u, v)) mask |= 1 << j;
        }
        out[out.length - 1].grass = mask;
      }
    }
    placeGen.last = rec;
    return out;
  }
  const placeSteps = o => { const r = run(placeGen(o)); placeSteps.last = placeGen.last; return r; };
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3(1, 0, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const scene = o.scene, extra = [];
    const mk = (geo, mat, max, name) => { const m = new THREE.InstancedMesh(geo, mat, max); m.name = name; m.count = 0; m.visible = false; m.setColorAt(0, C.setRGB(1, 1, 1)); scene.add(m); extra.push(m); return m; };
    const rock = mk(rockGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), MAX[1], 'hill-rocks');
    const tuft = mk(fan(13, true), foliage(null), MAX[2], 'hill-tufts');
    // Transparent contact patches follow the local tangent of the DEM.
    const patch = new THREE.PlaneGeometry(2, 2, 4, 4);
    const pos = patch.attributes.position, rgba = [];
    for (let i = 0; i < pos.count; i++) {
      const d = pos.getX(i) ** 2 + pos.getY(i) ** 2;
      rgba.push(0, 0, 0, .62 * Mmax(0, 1 - d) ** 2);
    }
    patch.setAttribute('color', new THREE.BufferAttribute(new Float32Array(rgba), 4));
    patch.rotateX(-PI / 2);
    const shade = mk(patch, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 1800, 'hill-contact');
    let all;
    const api = createStreetProps({
      ...o, geometry: fan(9, false),
      material: foliage(leafMap()),
      maxCount: MAX[0] + MAX[1] + MAX[2], radius: [R_HI, R_LO], move: 18, target: 'coll', col: true, shadow: false,
      compute: function* (ctx) { return yield* placeGen({ ...ctx, cover: o.coverAt, seoul: inSeoul(o, ctx.tx, ctx.tz) }); }, write: () => {},
      onRebuild: (placed, px, pz) => {
        let patches = 0;
        const H = o.heightAt;
        const tint = o.streamer.mats?.tree1?.color;
        if (tint) {
          api.mesh.material.color.setRGB(1, 1, 1).lerp(tint, .68);
          tuft.material.color.setRGB(1, 1, 1).lerp(tint, .32);
        }
        const n = [0, 0, 0];
        const fill = it => {
          if (n[it.t] >= MAX[it.t]) return;
          const m = all[it.t], i = n[it.t]++;
          Q.setFromAxisAngle(UP, it.yaw); if (it.tilt) Q.multiply(Q2.setFromAxisAngle(AX, it.tilt));
          m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s)));
          m.setColorAt(i, C.setRGB(...it.col));
          const { x, z } = it;
          if (patches < shade.instanceMatrix.count && (x-px)**2 + (z-pz)**2 < (it.t === 2 ? 36 : 85)**2) {
            const w = it.s[0] * (it.t === 2 ? .82 : 1.03), d = it.s[2];
            const dx = (H(x+w,z) - H(x-w,z)) * .5, dz = (H(x,z+d) - H(x,z-d)) * .5;
            shade.setMatrixAt(patches++, M4.set(w,0,0,x, dx,1,dz,H(x,z)+.029, 0,0,d,z, 0,0,0,1));
          }
        };
        const dense = !o.isLowSpec();
        for (const it of placed) {
          fill(it);
          if (!dense || !it.grass || (it.x - px) ** 2 + (it.z - pz) ** 2 > 74 ** 2) continue;
          for (let j = 0; j < 5; j++) {
            if (!(it.grass & (1 << j))) continue;
            const [x, z, yaw] = offset(it.x, it.z, it.yaw, j);
            const size = .16 + .33 * hash(z, x);
            fill({ t: 2, x, y: H(x, z), z, yaw, s: [size * 1.45, size, size * 1.45],
              col: TUFT[(j + Mfloor(it.yaw)) % 4] });
          }
        }
        shade.count = patches;
        shade.visible = patches > 0;
        shade.instanceMatrix.needsUpdate = true;
        if (patches) shade.computeBoundingSphere();
        all.forEach((m, t) => { m.count = n[t]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (n[t]) m.computeBoundingSphere(); if (t) m.visible = n[t] > 0; });
      },
      onDispose: () => { for (const m of extra) { scene.remove(m); m.dispose(); m.geometry.dispose(); m.material.dispose(); } },
    });
    api.mesh.name = 'hill-shrubs';
    api.meshes = all = [api.mesh, rock, tuft];
    return api;
  };
  return { noise, placeSteps, place: o => placeSteps(o), create };
}
