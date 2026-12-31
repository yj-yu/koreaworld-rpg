// Rain, snow and falling leaves that the GPU moves itself. Every drop, flake and leaf keeps its place and speed in a
// storage buffer. One compute step a frame lets it fall, pushes it with gusts and stops it on what is below:
// roofs, awnings, trees, cars or the road. A drop then splashes there, a flake melts into the snow, a leaf lies until a gust
// or a car takes it along. Under a bridge or a canopy it stays dry.
//
// How hard it rains, the wind, the lamps and the colour of the air stay in public/app-ext/precip.js, the one source for both
// renderers. While this runs, its meshes are only kept off the picture through their layers.
// Amounts, sizes and fall speeds are tuned by eye (estimated).
import { CanvasTexture, DataTexture, DirectionalLight, DoubleSide, FloatType, InstancedBufferGeometry, Layers, Matrix4, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, NearestFilter, PlaneGeometry, RedFormat, SRGBColorSpace, Vector2, Vector3, Vector4 } from 'three/webgpu';
import { Discard, Fn, If, Loop, abs, cameraProjectionMatrix, cameraViewMatrix, cameraWorldMatrix, cos, cross, dot, exp, float, floor, fract, hash, instanceIndex, instancedArray, int, ivec2, length, max, min, mix, mrt, normalize, output, pow, renderGroup, select, sin, smoothstep, sqrt, step, texture, textureLoad, uniform, uniformArray, uv, varying, vec2, vec3, vec4, vertexStage } from 'three/tsl';
import { SunCascades } from '../light/sun-cascades.js';

export const LAMPS = 8, TREES = 24, CARS = 8;
const CELL = 3, GRID = 32, ANCHOR = 32, REACH = 40, OVERLAP = 6;
// Three boxes around the viewer, by the last three bits of the number of a drop, so that weak rain thins all of them alike.
// The last holds sheets, each with many far drops on it. They only fall, single hits cannot be seen from there.
const BOXES = [[5, 8], [15, 14], [60, 44]], NEAR = 3, MID = 7; // half width and height in metres, first number of the next box
const KINDS = {
  rain: { mesh: 'precip-rain', fall: 7.2, blow: .72, end: .32, quick: 7, gust: .5 },
  snow: { mesh: 'precip-snow', fall: 1.2, blow: .45, end: 1.4, quick: 2.2, gust: .75 },
  leaves: { fall: 1.15, blow: .55, end: 40, quick: 2.6, gust: 1.1 },
};
// The most that move, for each tier of light/tiers.js.
export const MOST = {
  top: { rain: 60000, snow: 48000, leaves: 900 }, high: { rain: 40000, snow: 32000, leaves: 700 },
  medium: { rain: 24000, snow: 20000, leaves: 400 }, hand: { rain: 18000, snow: 15000, leaves: 300 },
  phone: { rain: 12000, snow: 10000, leaves: 200 },
};
const wrap = (v, m) => ((v % m) + m) % m;

// One value for the compute step and one for the picture. The picture's copy sits in the group that all objects share.
const both = (value, type) => {
  const step = uniform(value, type), draw = uniform(value, type).setGroup(renderGroup);
  return { step, draw, set(v) { step.value = v; draw.value = v; } };
};

// Shadows are drawn from the far sides of things, which would put the roof of a house on its floor. Seen in a mirror, the
// same materials keep the near sides instead.
const flip = new Matrix4().set(-1, 0, 0, .5, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
class FromAbove extends SunCascades {
  static get type() { return 'FromAbove'; }
  constructor(light) { super(light); this.keeps = false; }
  aim(box, half) {
    super.aim(box, half);
    const cam = box.camera;
    cam.left = half; cam.right = -half; cam.updateProjectionMatrix();
    box.toMap.premultiply(flip);
  }
}

export function createWeather(renderer) {
  const flocks = new Map(), hidden = new Map(), away = new Layers();
  away.disableAll();
  const anchor = new Vector3(NaN), eye = new Vector3(), last = new Vector3(NaN), shift = new Vector3(), velocity = new Vector3(), move = new Vector3();
  const U = {
    eye: both(new Vector3()), shift: uniform(shift), dt: uniform(0), wind: uniform(new Vector3()), time: both(0), view: uniform(velocity).setGroup(renderGroup),
    toMap: uniform(new Matrix4()), plane: uniform(new Vector4()), size: uniform(new Vector2()), floor: uniform(0), ready: uniform(0),
    pixel: uniform(.002).setGroup(renderGroup), under: uniform(0).setGroup(renderGroup), cover: uniform(0).setGroup(renderGroup), dry: uniform(1), rate: uniform(0), brown: uniform(1).setGroup(renderGroup),
  };
  const lamps = uniformArray(Array.from({ length: LAMPS }, () => new Vector4())).setGroup(renderGroup);
  const trees = uniformArray(Array.from({ length: TREES }, () => new Vector4(0, -1e5, 0, 0))), cars = uniformArray(Array.from({ length: CARS }, () => new Vector4()));
  const treeCount = uniform(0, 'int');

  // What is below: a depth picture from straight above, and the height of the open ground from the game, because roads and
  // paving throw no shadow and are not in that picture.
  const down = new DirectionalLight();
  down.shadow.camera.layers.set(0);
  const above = new FromAbove(down), aboveTier = { cascades: [REACH], shadowMap: 512, shadowEvery: [10] };
  const heights = new Float32Array(GRID * GRID).fill(-1e5), cells = new Int32Array(GRID * GRID * 2).fill(1 << 30);
  const ground = new DataTexture(heights, GRID, GRID, RedFormat, FloatType);
  ground.minFilter = ground.magFilter = NearestFilter; ground.needsUpdate = true;
  let cursor = 0, clock = 0, gustClock = 0, stepped = 0;
  const gustAt = uniform(0);

  function measureGround(budget) {
    const at = globalThis.__game?.surfaceAt;
    if (!at) return;
    const cx = Math.floor(eye.x / CELL), cz = Math.floor(eye.z / CELL);
    let changed = false;
    for (let tried = 0; tried < 400 && budget > 0; tried++) {
      const i = cursor = (cursor + 389) % (GRID * GRID), gx = i % GRID, gz = (i / GRID) | 0;
      const x = cx + wrap(gx - cx + GRID / 2, GRID) - GRID / 2, z = cz + wrap(gz - cz + GRID / 2, GRID) - GRID / 2;
      if (cells[i * 2] === x && cells[i * 2 + 1] === z && tried > 1) continue;
      budget--;
      const y = at(x * CELL, z * CELL, eye.y - .3);
      cells[i * 2] = x; cells[i * 2 + 1] = z;
      heights[i] = Number.isFinite(y) && y > -1e4 ? y : -1e5;
      changed = true;
    }
    if (changed) ground.needsUpdate = true;
  }

  // Height of the first thing below, in the shifted coordinates of the step. A leaf starts inside the crown of its tree and
  // may drift below an awning, so what is well above it does not count for it.
  const topAt = (place, inside = false) => {
    const g = place.xz.add(U.plane.xz).div(CELL).toVar(), base = floor(g).toVar(), f = g.sub(base).toVar();
    const read = (dx, dz) => { const c = ivec2(base.add(vec2(dx, dz))), n = int(GRID); return textureLoad(ground, c.mod(n).add(n).mod(n)).r; };
    const flat = mix(mix(read(0, 0), read(1, 0), f.x), mix(read(0, 1), read(1, 1), f.x), f.y).sub(U.floor).toVar();
    const m = U.toMap.mul(vec4(place, 1)).xy.mul(U.size).toVar(), end = aboveTier.shadowMap - 5; // in texels of the one box
    const seen = m.x.greaterThan(5).and(m.x.lessThan(end)).and(m.y.greaterThan(5)).and(m.y.lessThan(end)).and(U.ready.greaterThan(.5));
    If(seen, () => {
      const z = textureLoad(above.shadowMap.depthTexture, ivec2(m)).x;
      const top = U.plane.y.sub(z.mul(U.plane.w)).toVar();
      If(inside ? z.lessThan(.9999).and(top.lessThan(place.y.add(.4))) : z.lessThan(.9999), () => { flat.assign(max(flat, top)); });
    });
    return flat;
  };

  const boxOf = i => { const k = i.mod(8).toVar(); return select(k.lessThan(NEAR), vec2(...BOXES[0]), select(k.lessThan(MID), vec2(...BOXES[1]), vec2(...BOXES[2]))); };
  // Slow swirls that travel with the wind. The same field for all three, so leaves and snow turn together.
  const swirl = (p, t) => vec3(
    sin(p.x.mul(.31).add(t.mul(.9))).add(sin(p.z.mul(.73).sub(t.mul(1.7)).add(p.y.mul(.5)))),
    sin(p.x.mul(.57).add(p.z.mul(.41)).add(t.mul(1.3))).mul(.55),
    cos(p.z.mul(.37).sub(t.mul(1.1))).add(sin(p.x.mul(.81).add(t.mul(1.9)).add(p.y.mul(.4))))).mul(.5);

  function createFlock(kind, count) {
    const K = KINDS[kind], leaf = kind === 'leaves';
    // xyz place, w state: 0 falling, below 0 lying or splashing until it reaches 0, above 0 waiting unseen
    const place = instancedArray(count, 'vec4'), speed = instancedArray(count, 'vec4');
    const begin = Fn(() => {
      place.element(instanceIndex).assign(vec4(0, 0, 0, leaf ? hash(instanceIndex.add(77)).mul(6).add(.01) : 2));
      speed.element(instanceIndex).assign(vec4(0, 0, 0, hash(instanceIndex.add(13))));
    })().compute(count);
    begin.name = 'weather.' + kind + '.begin';

    const advance = Fn(() => {
      const A = place.element(instanceIndex), B = speed.element(instanceIndex), p = A.xyz.sub(U.shift).toVar(), state = A.w.toVar(), v = B.xyz.toVar(), seed = B.w.toVar(), own = fract(seed).toVar();
      const dt = U.dt, at = U.eye.step, box = boxOf(instanceIndex).toVar(), r = n => hash(instanceIndex.add(floor(fract(U.time.step.mul(.137)).mul(65521)).toUint().mul(17)).add(n * 7919)); // new numbers every frame
      const card = leaf ? 0 : step(MID, float(instanceIndex.mod(8))), k = own.mul(.5).add(.75), reborn = float(0).toVar();
      If(state.lessThan(0), () => {
        // Splash, melting flake or lying leaf.
        state.addAssign(dt.div(K.end).mul(leaf ? mix(.6, 1.6, own) : 1));
        If(state.greaterThanEqual(0), () => { reborn.assign(1); });
        if (leaf) {
          const push = U.wind.xz.mul(.35).add(swirl(p, U.time.step).xz.mul(length(U.wind).mul(.3))).toVar();
          Loop({ start: int(0), end: int(CARS), type: 'int', condition: '<' }, ({ i }) => {
            const c = cars.element(i), d = p.xz.sub(c.xy).toVar();
            push.addAssign(d.div(max(length(d), .3)).add(c.zw.mul(.12)).mul(length(c.zw)).mul(.55).mul(exp(dot(d, d).mul(-.16))));
          });
          const force = length(push).toVar();
          // Dry leaves let go of the ground above about 1.6 m/s, wet ones hardly move.
          const loose = smoothstep(1.4, 3.2, force).mul(U.dry);
          v.xz.assign(mix(v.xz, push.mul(loose).mul(mix(.35, .8, own)), min(1, dt.mul(3))));
          p.x.addAssign(v.x.mul(dt)); p.z.addAssign(v.z.mul(dt));
          p.y.assign(topAt(p, true));
          If(force.mul(U.dry).greaterThan(mix(4.5, 9, own)), () => { state.assign(0); v.y.assign(force.mul(.32)); p.y.addAssign(.05); });
          If(length(p.xz.sub(at.xz)).greaterThan(70), () => { reborn.assign(1); });
        }
      }).ElseIf(state.greaterThan(1.5).or(leaf ? state.greaterThan(0) : state.greaterThan(1.5)), () => {
        if (leaf) { state.subAssign(dt.mul(U.rate).min(state)); If(state.lessThanEqual(0), () => { reborn.assign(1); }); }
        else reborn.assign(1);
      }).Else(() => {
        const wind = U.wind.mul(K.blow), turn = swirl(p, U.time.step).mul(K.gust).mul(length(U.wind).mul(leaf ? .45 : .22).add(leaf ? .5 : .35)).toVar();
        const goal = vec3(wind.x.add(turn.x), turn.y.mul(kind === 'rain' ? .3 : .6).sub(k.mul(K.fall)), wind.z.add(turn.z)).toVar();
        if (leaf) {
          // Swings from side to side and drops fastest in the middle of a swing.
          const a = U.time.step.mul(mix(2.1, 4.3, own)).add(own.mul(91)), h = own.mul(57);
          goal.x.addAssign(cos(h).mul(sin(a)).mul(1.1)); goal.z.addAssign(sin(h).mul(sin(a)).mul(1.1)); goal.y.addAssign(cos(a.mul(2)).mul(-.45));
        }
        v.assign(mix(v, goal, min(1, dt.mul(K.quick))));
        const was = p.y.toVar();
        p.addAssign(v.mul(dt));
        const moved = float(0).toVar();
        if (leaf) If(length(p.xz.sub(at.xz)).greaterThan(70).or(p.y.lessThan(at.y.sub(60))), () => { reborn.assign(1); });
        else {
          const rel = p.xz.sub(at.xz).toVar(), turns = floor(rel.div(box.x.mul(2)).add(.5)).toVar();
          p.x.subAssign(turns.x.mul(box.x).mul(2)); p.z.subAssign(turns.y.mul(box.x).mul(2));
          const high = at.y.add(box.y.mul(.62));
          If(p.y.greaterThan(high), () => { p.y.subAssign(box.y); moved.assign(1); });
          If(abs(turns.x).add(abs(turns.y)).greaterThan(0), () => { moved.assign(1); });
        }
        const top = float(-1e6).toVar();
        If(float(card).lessThan(.5), () => { top.assign(topAt(p, leaf)); });
        If(p.y.lessThan(top), () => {
          // Carried to another side of the box, or a car drove up from the side: it never was in the open there.
          If(moved.lessThan(.5).and(was.greaterThan(top.sub(.35))), () => { p.y.assign(top); state.assign(-1); v.assign(vec3(0)); }).Else(() => { reborn.assign(1); });
        });
        if (!leaf) If(p.y.lessThan(at.y.sub(box.y.mul(.42))), () => { reborn.assign(1); });
      });
      If(reborn.greaterThan(.5), () => {
        if (leaf) {
          state.assign(r(5).mul(5).add(.5));
          If(treeCount.greaterThan(0), () => {
            const t = trees.element(int(r(1).mul(float(treeCount))).min(treeCount.sub(1))), a = r(2).mul(6.2832), d = sqrt(r(3)).mul(2.4);
            p.assign(vec3(t.x.add(cos(a).mul(d)), t.y.add(r(4).mul(4)).add(3.2), t.z.add(sin(a).mul(d))));
            // Which tree it came from rides in the whole part of the speed's fourth number.
            v.assign(vec3(0)); state.assign(0); seed.assign(fract(seed).add(t.w));
          });
        } else {
          // Anywhere on the top at first and after a jump, so a new shower does not come down as one sheet.
          const fresh = state.greaterThan(1.5), up = select(fresh, r(3), r(3).mul(.08).add(.92));
          p.assign(vec3(at.x.add(r(1).mul(2).sub(1).mul(box.x)), at.y.add(box.y.mul(up.sub(.4))), at.z.add(r(2).mul(2).sub(1).mul(box.x))));
          v.assign(U.wind.mul(K.blow).sub(vec3(0, k.mul(K.fall), 0)));
          state.assign(select(float(card).greaterThan(.5).or(p.y.greaterThan(topAt(p))), float(0), float(2)));
        }
      });
      A.assign(vec4(p, state)); B.assign(vec4(v, seed));
    })().compute(count);
    advance.name = 'weather.' + kind;

    const meshes = leaf ? [leafMesh(place, speed, count)] : [fallMesh(kind, place, speed, count), ...(kind === 'rain' ? [splashMesh(place, speed, count)] : [])];
    return { kind, count, meshes, begin, advance, ready: false, gone: false, frames: 0, place, dispose() { this.gone = true; for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } begin.dispose(); advance.dispose(); place.value.dispose?.(); speed.value.dispose?.(); } };
  }

  // Light on a drop: the air behind it, and any street lamp close by.
  const look = { bright: uniform(1).setGroup(renderGroup), white: uniform(1).setGroup(renderGroup), glow: uniform(0).setGroup(renderGroup), city: uniform(0).setGroup(renderGroup), dense: uniform(1).setGroup(renderGroup), amount: { rain: uniform(0).setGroup(renderGroup), snow: uniform(0).setGroup(renderGroup) }, air: uniform(new Vector3(.6, .62, .65)).setGroup(renderGroup) };
  const lampLight = rel => {
    const sum = float(0).toVar();
    Loop({ start: int(0), end: int(LAMPS), type: 'int', condition: '<' }, ({ i }) => { const l = lamps.element(i), d = l.xyz.sub(rel).toVar(); sum.addAssign(l.w.mul(smoothstep(-1.5, 1.5, d.y)).div(dot(d, d).mul(.06).add(1))); });
    return vec3(1, .82, .6).mul(sum.mul(3).add(look.city)).mul(look.glow);
  };
  const random = n => fract(sin(n).mul(43758.547));
  const turned = v => cameraViewMatrix.mul(vec4(v, 0)).xyz;
  const gone = vec4(0, 0, 2, 1);
  function unlit(name, own = float(1)) {
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide, fog: false });
    m.name = name;
    // A streak lasts one picture. A place off screen tells the temporal pass that there is no older one to mix in. That also takes
    // the smooth edges from what is behind, so only a drop that shows says it, and never the wide, all but clear sheets.
    m.keepsMotion = true;
    m.mrtNode = mrt({ motion: vec4(vec2(select(output.a.mul(own).greaterThan(.15), 4, -4)), 0, 1) });
    return m;
  }
  function quads(name, material, count, order = 4, halves = 1) {
    const plane = new PlaneGeometry(2, 1, halves).translate(0, .5, 0), g = new InstancedBufferGeometry();
    g.index = plane.index; g.setAttribute('position', plane.attributes.position); g.setAttribute('uv', plane.attributes.uv); g.setAttribute('normal', plane.attributes.normal);
    g.instanceCount = count;
    const mesh = new Mesh(g, material);
    mesh.name = name; mesh.frustumCulled = false; mesh.renderOrder = order; mesh.matrixAutoUpdate = false; mesh.raycast = () => {};
    return mesh;
  }

  function fallMesh(kind, place, speed, count) {
    const shown = varying(float(0), 'wxAlpha'), light = varying(vec3(0), 'wxLight'), shape = varying(vec3(0), 'wxShape'), sheet = varying(vec3(0), 'wxSheet'), rain = kind === 'rain', m = unlit('weather.' + kind, sheet.x.oneMinus());
    const tile = rain ? found.rain.material.uniforms.uSheet.value : null;
    m.vertexNode = Fn(() => {
      const A = place.element(instanceIndex).toVar(), B = speed.element(instanceIndex).toVar(), box = boxOf(instanceIndex).toVar(), seed = B.w, rnd = fract(seed.mul(57.31)).toVar();
      const p = A.xyz.sub(U.eye.draw).toVar(), v = B.xyz.sub(U.view).toVar(), pace = max(length(v), .001).toVar(), q = uv();
      const long = min(pace.mul(rain ? 1 / 60 : 1 / 220), 2.2), a = turned(p).toVar(), t = turned(v.div(pace).mul(long)).toVar(), mid = a.sub(t.mul(.5)).toVar(), z = max(mid.z.negate(), .05).toVar();
      const far = length(p).toVar(), side = float(1).sub(smoothstep(.72, 1, length(p.xz).div(box.x)));
      const card = step(MID, float(instanceIndex.mod(8))).toVar(), seen = mix(1, smoothstep(9, 16, far), U.cover), open = smoothstep(box.x.mul(.16), box.x.mul(.3), far).mul(look.dense).mul(seen);
      const at = vec3(0).toVar(), alpha = float(0).toVar(), corner = q.x.mul(2).sub(1);
      if (rain) {
        If(card.greaterThan(.5), () => { t.assign(turned(v.div(pace)).mul(box.y).mul(mix(.12, .2, rnd))); mid.assign(a.sub(t.mul(.5))); });
        const across = cross(t, mid).toVar(), al = length(across), sheetWide = box.y.mul(mix(.07, .11, rnd)), real = mix(.0007, .0016, rnd).mul(seed.mul(.5).add(.85));
        const w = max(real.add(max(0, float(1.2).sub(z)).mul(.0011)), U.pixel.mul(z).mul(.62)).toVar();
        const drawn = mix(w, sheetWide, card);
        at.assign(a.sub(t.mul(q.y)).add(across.div(max(al, 1e-4)).mul(drawn).mul(corner)));
        const streak = pace.mul(1 / 60);
        alpha.assign(smoothstep(.35, .8, z).mul(mix(.3, .7, rnd)).mul(pow(min(1, real.div(w)), .5)));
        alpha.assign(mix(alpha, open.mul(smoothstep(.25, .6, al.div(max(length(t).mul(length(mid)), 1e-4)))).mul(.48), card).div(sqrt(max(1, streak.div(.16)))));
        // Same metres per repeat and exposure as the shared rain texture in precip.js.
        const acrossUV = corner.mul(sheetWide).mul(.21).add(seed);
        const downUV = q.y.sub(.5).mul(length(t)).mul(.040).div(streak.clamp(.085, .54)).add(rnd);
        shape.assign(vec3(0)); sheet.assign(vec3(card, acrossUV, downUV));
      } else {
        If(card.greaterThan(.5), () => { t.assign(t.mul(.001)); mid.assign(a); });
        const real = mix(.0028, .0115, rnd.mul(rnd).mul(rnd)).mul(seed.mul(.2).add(1)), blur = max(0, float(1.7).sub(z)).mul(.0042), sheetWide = box.y.mul(mix(.07, .12, rnd)), w = mix(max(real.add(blur), U.pixel.mul(z).mul(.72)), sheetWide, card).toVar();
        const view = normalize(mid).toVar(), along = t.sub(view.mul(dot(t, view))).toVar(), al = length(along).toVar();
        along.assign(select(al.greaterThan(.0005), along.div(max(al, 1e-5)), normalize(cross(view, vec3(1, 0, 0)))));
        const h = al.mul(.5).div(w).toVar(), y = q.y.mul(2).sub(1).mul(h.add(1)).toVar();
        at.assign(mid.add(cross(along, view).mul(w).mul(corner)).add(along.mul(w).mul(y)));
        // A flake that has landed sinks into the white.
        alpha.assign(smoothstep(.25, .6, z).mul(pow(min(1, real.div(w)), .9)).mul(1.25).div(h.mul(.55).add(1)).min(.95).mul(select(A.w.lessThan(0), A.w.negate(), float(1))));
        // Same metre spacing as the WebGL snow sheets. Fade subpixel flakes
        // without changing the coordinates of any surviving flake.
        const fine = float(1).sub(smoothstep(.041, .108, U.pixel.mul(z)));
        alpha.assign(mix(alpha, open.mul(.58).mul(fine), card));
        sheet.assign(vec3(card, sheetWide.mul(8), seed.mul(91.7).add(rnd.mul(13))));
        shape.assign(vec3(h, mix(.75, .1, max(smoothstep(0, .004, blur), smoothstep(.4, 2.5, h))), seed.mul(91.7)));
      }
      alpha.mulAssign(side.mul(look.amount[kind]));
      shown.assign(alpha);
      const shade = float(1).sub(U.under.mul(smoothstep(.05, .5, p.y.div(max(far, .1)))).mul(rain ? 0 : 1));
      const pos = rain ? mix(p, cameraWorldMatrix.mul(vec4(at, 0)).xyz, card) : p;
      light.assign(look.air.mul(look.bright).mul(shade).add(lampLight(pos).mul(look.white).mul(rain ? mix(1, .58, card) : 1)));
      const live = rain ? A.w.greaterThanEqual(0).and(A.w.lessThan(1.5)) : A.w.lessThan(1.5);
      return select(live.and(max(a.z, a.z.sub(t.z)).lessThan(-.2)).and(alpha.greaterThan(.004)), cameraProjectionMatrix.mul(vec4(at, 1)), gone);
    })();
    const q = uv(), x = q.x.mul(2).sub(1);
    m.colorNode = Fn(() => {
      const a = float(0).toVar();
      if (rain) {
        a.assign(float(1).sub(x.mul(x)).mul(smoothstep(0, .22, q.y)).mul(float(1).sub(smoothstep(.55, 1, q.y))));
        // Reuse the game's mipmapped sheet. Sample before selection so
        // implicit texture gradients are valid across the whole fragment quad.
        const rainMask = texture(tile, sheet.yz).g;
        const rim = float(1).sub(x.mul(x)).mul(smoothstep(0, .25, q.y)).mul(float(1).sub(smoothstep(.75, 1, q.y)));
        a.assign(mix(a, rim.mul(rainMask), sheet.x));
      } else {
        const yy = q.y.mul(2).sub(1).mul(shape.x.add(1)), y = max(abs(yy).sub(shape.x), 0).mul(yy.sign()).toVar();
        const d = length(vec2(x, y)).add(shape.y.mul(.266).mul(sin(x.mul(4.6).add(shape.z))).mul(sin(y.mul(5.3).add(shape.z.mul(2.3)))));
        a.assign(float(1).sub(smoothstep(shape.y.mul(.6), 1, d)));
        If(sheet.x.greaterThan(.5), () => {
          const sum = float(0).toVar(), v = q.y.mul(2).sub(1);
          // Two tilted grids of flakes in different sizes, so no rows can be seen.
          for (const o of [0, 1]) {
            const g = vec2(x.mul(.8).add(v.mul(.6 - o)), v.mul(.8).sub(x.mul(.6 - o))).mul(sheet.y).mul(o ? .29 : .5).add(40).add(sheet.z).toVar(), id = floor(g).toVar();
            const h = random(id.x.mul(7.13).add(id.y.mul(31.7)).add(sheet.z)).toVar(), k = random(id.x.mul(13.7).add(id.y.mul(5.31)).add(sheet.z.mul(1.3)).add(o)).toVar();
            const d = fract(g).sub(vec2(h.mul(.56).add(.22), k.mul(.56).add(.22)));
            sum.addAssign(max(0, float(1).sub(length(d).mul(mix(4.6, 9, fract(h.mul(7.7)))))).mul(step(.38, fract(k.mul(9.1)))).mul(mix(.35, 1, fract(h.mul(23)))));
          }
          a.assign(sum.mul(float(1).sub(smoothstep(.6, 1, length(vec2(x, v))))));
        });
      }
      a.mulAssign(shown);
      Discard(a.lessThan(.004));
      return vec4(light, min(a, 1));
    })();
    return quads('weather-' + kind, m, count);
  }

  // The same drops, a moment later: a small crown and five droplets where each one hit. Not for the sheets.
  function splashMesh(place, speed, count) {
    const m = unlit('weather.splash'), shown = varying(vec3(0), 'wxSplash'), light = varying(vec3(0), 'wxLight');
    m.vertexNode = Fn(() => {
      const i = instanceIndex.div(MID).mul(8).add(instanceIndex.mod(MID)).toVar(), A = place.element(i).toVar(), seed = speed.element(i).w, q = uv();
      const p = A.xyz.sub(U.eye.draw).toVar(), far = length(p).toVar(), h = fract(seed.mul(71.3)), size = max(mix(.016, .042, h.mul(h)), U.pixel.mul(far).mul(1.6)).toVar();
      const c = turned(p).toVar(), up = turned(vec3(0, 1, 0)).toVar(), side = normalize(cross(up, c));
      const at = c.add(side.mul(size).mul(1.5).mul(q.x.mul(2).sub(1))).add(up.mul(size).mul(2).mul(q.y));
      const alpha = look.amount.rain.mul(float(1).sub(smoothstep(10, 15, far))).mul(smoothstep(.5, 1.1, far)).mul(.6);
      shown.assign(vec3(alpha, A.w.add(1), seed.mul(40)));
      light.assign(look.air.mul(1.1).add(lampLight(p)));
      return select(A.w.lessThan(0).and(c.z.lessThan(-.2)).and(alpha.greaterThan(.004)), cameraProjectionMatrix.mul(vec4(at, 1)), gone);
    })();
    const q = uv(), x = q.x.mul(2).sub(1).toVar(), y = q.y;
    m.colorNode = Fn(() => {
      const t = shown.y, a = float(0).toVar();
      Loop({ start: int(0), end: int(5), type: 'int', condition: '<' }, ({ i }) => {
        const h = random(float(i).mul(5.3).add(shown.z)).toVar(), g = random(float(i).mul(9.7).add(shown.z.mul(1.9))).toVar();
        const d = vec2(x.sub(h.sub(.5).mul(1.7).mul(t.add(.35))).mul(.75), y.sub(g.mul(.7).add(.25).mul(3.8).mul(t).mul(float(1).sub(t))));
        a.addAssign(max(0, float(1).sub(length(d).mul(mix(8, 15, h)))));
      });
      const r = t.mul(.5).add(.18), wall = float(1).sub(t).mul(.3).max(.001), ax = abs(x);
      a.addAssign(float(1).sub(t).mul(.55).mul(float(1).sub(smoothstep(r.mul(.8), r, ax))).mul(float(1).sub(smoothstep(0, wall, y))).mul(smoothstep(r.mul(.4), r, ax).mul(.65).add(.35)));
      a.mulAssign(shown.x);
      Discard(a.lessThan(.004));
      return vec4(light, min(a, 1));
    })();
    return quads('weather-splash', m, Math.floor(count / 8) * MID);
  }

  let leafKit = null;
  function leafMesh(place, speed, count) {
    // The photographed leaves of the litter on the ground, eight on one sheet and two of each species.
    const { LEAF, sheet } = leafKit, map = new CanvasTexture(sheet);
    map.colorSpace = SRGBColorSpace; map.anisotropy = 4;
    const m = new MeshStandardNodeMaterial({ side: DoubleSide, roughness: .85, metalness: 0, alphaTest: .5 });
    m.name = 'weather.leaves';
    const list = key => uniformArray(LEAF.map(l => new Vector3(...l[key])), 'vec3').setGroup(renderGroup), fresh = list('fresh'), dry = list('dry'), wide = uniformArray(LEAF.map(l => new Vector4(l.w[0], l.w[1], 0, 0))).setGroup(renderGroup);
    const tint = varying(vec3(0), 'wxTint'), slot = varying(float(0), 'wxSlot'), facing = varying(vec3(0, 1, 0), 'wxNormal'), air = varying(float(0), 'wxAir');
    m.airborneNode = air;
    m.positionNode = Fn(() => {
      const A = place.element(instanceIndex).toVar(), mark = speed.element(instanceIndex).w, seed = fract(mark).toVar(), q = uv(), k = int(floor(mark)).toVar(), s = wide.element(k), w = mix(s.x, s.y, fract(seed.mul(19.1)));
      const falling = step(-.0001, A.w), a = U.time.draw.mul(mix(2.1, 4.3, seed)).add(seed.mul(91)).toVar();
      // Swings with the same beat that carries it sideways, and lies nearly flat once down.
      const roll = mix(fract(seed.mul(7.7)).sub(.5).mul(.5), sin(a).mul(1.15), falling).toVar(), pitch = mix(fract(seed.mul(3.3)).sub(.5).mul(.4), cos(a.mul(.7)).mul(.8), falling).toVar(), yaw = seed.mul(57).add(falling.mul(a).mul(.6)).toVar();
      const spin = v0 => { const v1 = vec3(v0.x.mul(cos(roll)).sub(v0.y.mul(sin(roll))), v0.x.mul(sin(roll)).add(v0.y.mul(cos(roll))), v0.z).toVar(), v2 = vec3(v1.x, v1.y.mul(cos(pitch)).sub(v1.z.mul(sin(pitch))), v1.y.mul(sin(pitch)).add(v1.z.mul(cos(pitch)))).toVar(); return vec3(v2.x.mul(cos(yaw)).add(v2.z.mul(sin(yaw))), v2.y, v2.z.mul(cos(yaw)).sub(v2.x.mul(sin(yaw)))); };
      const half = q.x.sub(.5), fold = fract(seed.mul(37)).mul(.3).add(.1); // the two halves rise from the midrib
      air.assign(falling);
      facing.assign(spin(vec3(half.sign().negate().mul(fold).mul(2), 1, 0)));
      slot.assign(float(k.mul(2)).add(step(.5, fract(seed.mul(23.3)))));
      tint.assign(mix(fresh.element(k), dry.element(k), min(1, max(0, U.brown.add(fract(seed.mul(5.1)).sub(.5).mul(.5))))).mul(fract(seed.mul(11.9)).mul(.35).add(.8)));
      const at = A.xyz.add(vec3(0, w.mul(.12).add(.008), 0)).add(spin(vec3(half, abs(half).mul(2).mul(fold), float(.5).sub(q.y)).mul(w)));
      // The mesh stands at the anchor, so the numbers stay small far from the origin and a lying leaf counts as still.
      return select(A.w.lessThanEqual(0), at, vec3(0, -1e4, 0));
    })();
    m.normalNode = Fn(() => normalize(cameraViewMatrix.mul(vec4(facing, 0)).xyz))();
    const sample = texture(map, vec2(uv().x.add(slot.add(.5).floor()).div(8), uv().y));
    m.colorNode = vec4(tint.mul(sample.rgb), 1);
    m.opacityNode = sample.a;
    const mesh = quads('weather-leaves', m, count, 0, 2);
    mesh.receiveShadow = true;
    mesh.userData.map = map;
    return mesh;
  }

  const hide = o => { if (!hidden.has(o)) { hidden.set(o, o.layers); o.layers = away; } };
  const showAll = () => { for (const [o, l] of hidden) o.layers = l; hidden.clear(); };

  let found = { rain: null, snow: null, splash: null }, look2 = 0, off = false, tier = null, leafLoad = null, treeTurn = 0, litter = 0;
  function find(scene) {
    if (look2-- > 0) return;
    look2 = 10;
    for (const k of ['rain', 'snow', 'splash']) if (!found[k]?.parent) found[k] = null;
    // They stand in a group of the weather, right below the scene, once it has rained or snowed for the first time.
    for (const group of scene.children) for (const o of group.children) if (o.name.startsWith('precip-')) found[o.name.slice(7)] = o;
  }
  // How much of the full number falls now, from the mesh that WebGL would draw.
  const share = o => o?.visible ? Math.min(1, o.geometry.drawRange.count / o.geometry.index.count) : 0;

  function seasonLeaves(seconds) {
    const game = globalThis.__game, list = game?.streamer?.boulevardTrees;
    if (!list) return 0;
    if (!leafLoad) {
      const sheet = new Image(); sheet.src = new URL('textures/fallen_leaves.webp', document.baseURI).href;
      leafLoad = Promise.all([import(/* @vite-ignore */ new URL('props-ext/fallen-leaves.js', document.baseURI).href), sheet.decode()]).then(([m]) => { leafKit = { ...m, sheet }; }, () => {});
    }
    if (!leafKit) return 0;
    if ((treeTurn -= seconds) <= 0) {
      treeTurn = 1.5;
      const peak = new URLSearchParams(location.search).get('leaves'), now = peak ? Date.UTC(2026, 10, 20) : game.news?.now?.() ?? Date.now();
      litter = (game.weather?.lying || 0) > .25 ? 0 : leafKit.litterAt(now);
      U.brown.value = leafKit.brownAt(now);
      const near = [];
      if (litter > .02) for (const t of list) { const d = (t.x - eye.x) ** 2 + (t.z - eye.z) ** 2; if (t.k !== 2 && d < 60 * 60) near.push([d, t]); }
      near.sort((a, b) => a[0] - b[0]);
      treeCount.value = Math.min(TREES, near.length);
      treeList = near.slice(0, TREES).map(n => ({ ...n[1], species: leafKit.speciesOf(n[1].k) }));
    }
    treeList.forEach((t, i) => trees.array[i].set(t.x - anchor.x, t.y - anchor.y, t.z - anchor.z, t.species));
    return treeCount.value ? litter : 0;
  }
  let treeList = [];
  function nearCars() {
    const list = globalThis.__game?.traffic?.agents || [];
    let n = 0;
    for (const a of list) {
      const m = a.im?.instanceMatrix?.array, o = a.slot * 16;
      if (!m || n >= CARS) break;
      const x = m[o + 12] - eye.x, z = m[o + 14] - eye.z;
      if (x * x + z * z > 1600) continue;
      const was = seenCars.get(a), dt = U.dt.value, vx = was && dt ? (m[o + 12] - was[0]) / dt : 0, vz = was && dt ? (m[o + 14] - was[1]) / dt : 0;
      seenCars.set(a, [m[o + 12], m[o + 14]]);
      if (Math.hypot(vx, vz) > 60) continue;
      cars.array[n++].set(m[o + 12] - anchor.x, m[o + 14] - anchor.z, vx, vz);
    }
    while (n < CARS) cars.array[n++].set(1e4, 1e4, 0, 0);
  }
  const seenCars = new WeakMap();

  const toWorld = new Matrix4();
  function lookDown(scene, camera) {
    down.position.set(eye.x, eye.y + 100, eye.z); down.target.position.copy(eye);
    down.updateMatrixWorld(); down.target.updateMatrixWorld();
    above.follow(camera, aboveTier); above.draw(renderer, scene);
    const box = above.boxes[0], cam = box.camera;
    U.toMap.value.multiplyMatrices(box.toMap, toWorld.makeTranslation(anchor.x, anchor.y, anchor.z));
    // Depth runs evenly from the near to the far plane of this camera.
    U.plane.value.set(wrap(anchor.x, CELL * GRID), cam.position.y - cam.near - anchor.y, wrap(anchor.z, CELL * GRID), cam.far - cam.near);
    U.size.value.copy(above.shadow.mapSize); U.floor.value = anchor.y; U.ready.value = 1;
  }

  function run(scene, camera, seconds, t) {
    if (tier !== t) { for (const f of flocks.values()) f.dispose(); flocks.clear(); tier = t; }
    find(scene);
    camera.getWorldPosition(eye);
    const dt = Math.min(.1, Math.max(0, seconds)), jump = !(last.distanceTo(eye) < Math.max(3, seconds * 400));
    if (!jump && seconds > 1e-4) velocity.lerp(move.copy(eye).sub(last).multiplyScalar(1 / seconds), Math.min(1, seconds * 12)); else velocity.set(0, 0, 0);
    last.copy(eye);
    shift.set(0, 0, 0);
    if (!(anchor.distanceTo(eye) < ANCHOR * 2)) {
      const next = move.copy(eye).divideScalar(ANCHOR).round().multiplyScalar(ANCHOR);
      if (Number.isFinite(anchor.x)) shift.copy(next).sub(anchor);
      anchor.copy(next);
    }
    const amount = { rain: share(found.rain), snow: share(found.snow), leaves: MOST[t].leaves ? seasonLeaves(seconds) : 0 };
    const active = Object.keys(KINDS).filter(k => amount[k] > 0);
    for (const [k, f] of flocks) if (!active.includes(k)) { f.dispose(); flocks.delete(k); }
    if (!active.length) { showAll(); clock = 0; return; }

    clock += dt; gustClock += dt;
    U.time.set(wrap(gustClock, 4096)); U.dt.value = dt;
    U.eye.step.value.copy(eye).sub(anchor); U.eye.draw.value.copy(U.eye.step.value);
    const rt = renderer.domElement;
    U.pixel.value = 2 / (camera.projectionMatrix.elements[5] * Math.max(1, rt.height));
    const from = (found.rain?.visible ? found.rain : found.snow)?.material.uniforms;
    if (from) {
      look.air.value.set(from.uSky.value.r, from.uSky.value.g, from.uSky.value.b);
      look.bright.value = from.uBright.value; look.white.value = from.uWhite?.value ?? 1; look.glow.value = from.uGlow.value; look.city.value = from.uCity.value; U.under.value = from.uUnder?.value ?? 0; U.cover.value = from.uCover.value; look.dense.value = from.uDense.value;
      for (let i = 0; i < LAMPS; i++) lamps.array[i].fromArray(from.uLamp.value, i * 4);
      for (const k of ['rain', 'snow']) look.amount[k].value = found[k]?.material.uniforms.uAmt.value ?? 0;
      const kind = found.rain?.visible ? 'rain' : 'snow', v = from.uVel.value;
      U.wind.value.set(v.x / KINDS[kind].blow, 0, v.z / KINDS[kind].blow);
    } else {
      const w = globalThis.__game?.weather?.getWindVector?.(eye.x, eye.y, eye.z, move);
      if (w) U.wind.value.set(w.x, 0, w.z);
    }
    U.dry.value = 1 - .92 * Math.min(1, globalThis.__game?.weather?.groundWet || 0); U.rate.value = amount.leaves;
    measureGround(12);
    lookDown(scene, camera);
    if (amount.leaves) nearCars();
    for (const k of active) {
      let f = flocks.get(k);
      if (!f) {
        // Shaders are made beside the running game. Until then the rain of the game goes on.
        const made = createFlock(k, MOST[t][k]);
        flocks.set(k, f = made);
        renderer.compileComputeAsync([made.begin, made.advance]).then(() => {
          if (made.gone) return;
          renderer.compute(made.begin); made.ready = true;
          for (const m of made.meshes) scene.add(m);
        }).catch(fail);
      }
      if (!f.ready) continue;
      f.frames++;
      renderer.compute(f.advance);
      const n = Math.max(1, Math.round(f.count * (k === 'leaves' ? 1 : amount[k])));
      f.meshes.forEach((m, i) => { m.geometry.instanceCount = i ? Math.floor(n / 8) * MID : n; if (k === 'leaves') { m.position.copy(anchor); m.updateMatrix(); m.updateMatrixWorld(true); } });
    }
    // New objects may have to wait a few frames for their turn, see build-pace.js.
    for (const k of ['rain', 'snow', 'splash']) if (found[k] && flocks.get(k === 'splash' ? 'rain' : k)?.frames > OVERLAP) hide(found[k]);
  }

  const fail = e => { if (off) return; off = true; console.error('[webgpu] weather off', e); try { dispose(); } catch {} };
  const dispose = () => { showAll(); for (const f of flocks.values()) f.dispose(); flocks.clear(); above.dispose(); ground.dispose(); };
  return {
    flocks, above,
    get off() { return off; },
    step(scene, camera, tierName) {
      if (off) return;
      const now = performance.now(), seconds = (now - stepped) / 1000; stepped = now;
      try { run(scene, camera, seconds, tierName); }
      catch (e) { fail(e); }
    },
    dispose() { off = true; dispose(); },
  };
}
