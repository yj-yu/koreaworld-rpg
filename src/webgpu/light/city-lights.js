// The game adds two lights that are not what their class says, see public/app-ext/street-glow.js and far-shadow.js.
// Keep the formula equal to patchGlow there: tests/webgpu-parity.mjs compares the two.
// street-glow: a map of all lamp light around the viewer, laid flat over the ground and marked by a negative decay.
// far-shadow: a black sun that only carries a second, wide shadow map. SunCascades already reaches further.
//
// On WebGPU the street near the viewer is lit by the lamps themselves instead (clusters.js, lamp-sources.js), each from its
// own place, with its own colour and highlight. There the map only stands for the light that the street gives back.
// Keep SPREAD, EVEN, POOL, CORE and STRENGTH equal to the map, so that nothing shows where one hands over to the other.
// The WebGL 2 backend has no storage buffers and keeps the map alone.
import { DirectionalLight, DirectionalLightNode, PointLight, PointLightNode, StorageBufferAttribute, Vector3, Vector4 } from 'three/webgpu';
import { Break, Fn, If, Loop, cameraPosition, cameraViewMatrix, cross, exp, float, int, max, mix, normalView, normalWorld, normalize, positionWorld, renderGroup, smoothstep, storage, texture, uniform, uint, vec2, vec3, vec4 } from 'three/tsl';
import { CELL, HALF, LAMP, MOST, MOVING, PANEL, ROW, SIDE, STILL, createClusters } from './clusters.js';
import { cloudShare } from './cloud-shade.js';
import { CORE, MAST, POOL, SPREAD, WANTED, drivingCars, movingLamps, screens, stillLamps } from './lamp-sources.js';

const UP = 1000; // metres from the glow light to the ground under the viewer, as in street-glow.js
const WALK = 16, SIGHT = 165, FADE = 35; // metres: walk before still lamps are sorted again, reach of single lamps, hand-over to the map
const BOUNCE = .6, RISE = 25; // as in street-glow.js
const STRENGTH = 4.5; // as in street-glow.js: the light of one street lamp on the pavement below it
const STORAGE = 3; // AttributeType.STORAGE of Three, which it does not export

const grid = createClusters();
const lampData = new StorageBufferAttribute(grid.lamps, 4), cellData = new StorageBufferAttribute(new Uint32Array(grid.cells.buffer), 1);
// All in the group that every object shares, so that still.js can go on skipping objects.
const lampRows = storage(lampData, 'vec4', lampData.count).toReadOnly().setGroup(renderGroup).setName('cityLamps');
const cellRows = storage(cellData, 'uint', cellData.count).toReadOnly().setGroup(renderGroup).setName('cityCells');
const middle = uniform(new Vector3()).setGroup(renderGroup);
// x: how far single lamps reach, y: brightness of still lamps, z: of moving ones
const reach = uniform(new Vector4()).setGroup(renderGroup);

// Direction to a lamp and what arrives from it. p: the point from the middle of the grid.
function arriving(id, p) {
  const row = id.mul(ROW / 4), a = lampRows.element(row).toVar(), b = lampRows.element(row.add(1)).toVar(), c = lampRows.element(row.add(2)).toVar();
  const to = a.xyz.sub(p).toVar(), far = to.dot(to).toVar(), way = to.div(far.sqrt().max(.01)).toVar(), light = float(0).toVar();
  const near = far.div(a.w.mul(a.w)).toVar();
  If(near.lessThan(1), () => {
    If(b.w.equal(LAMP), () => {
      // Street optics throw light sideways to even out the road. On flat ground this gives the falloff of the map.
      const down = way.y;
      // The core below a mast: (r / h) squared is 1 / down squared - 1. The cube makes up for distance and slant.
      const steep = down.max(.1), core = c.w.sub(MAST).abs().lessThan(.01).select(exp(float(1).sub(steep.mul(steep).reciprocal()).div(CORE * CORE)).mul(POOL).div(steep.mul(steep).mul(steep)), 0);
      light.assign(c.w.mul(c.w).div(far.max(4)).mul(down.mul(down).mul(1 - SPREAD).add(SPREAD).pow(-1.5).add(core)).mul(down.smoothstep(.1, .24)));
      // The optics of a mast face the road. The house side gets less, or every wall behind a mast would glare.
      const front = way.xz.dot(c.xz).negate();
      light.mulAssign(mix(float(.4), 1, front.smoothstep(-.45, .05)));
      // Not on a road that passes underneath.
      light.mulAssign(smoothstep(2.5, 6, to.y.sub(c.w)).oneMinus());
    }).ElseIf(b.w.equal(PANEL), () => {
      // The size keeps a wall right beside a sign from outshining the sign.
      light.assign(mix(c.xz.dot(way.xz).negate().max(0), float(1), c.w).div(far.add(c.y)));
    }).Else(() => {
      const v = to.negate(), ahead = v.dot(c.xyz).toVar();
      If(ahead.greaterThan(.05), () => {
        const right = normalize(cross(c.xyz, vec3(0, 1, 0))), side = v.dot(right).toVar();
        const across = side.abs().sub(c.w).max(0).div(ahead).toVar(), over = v.y.sub(c.y.mul(ahead)).div(ahead).toVar();
        // The cut-off is level, and rises towards the kerb on the right. A little stray light goes above it.
        const line = side.div(ahead).clamp(0, .2).mul(.24).sub(.008);
        const under = over.sub(line).toVar(), hot = under.add(.018).div(.05);
        const shape = mix(float(.13), 1, exp(hot.mul(hot).negate())).mul(under.smoothstep(-.012, .008).oneMinus()).add(.006);
        light.assign(shape.mul(exp(across.mul(across).mul(-5))).div(far.add(60)));
        way.assign(normalize(to.add(right.mul(side.clamp(c.w.negate(), c.w)))));
      });
    });
    light.mulAssign(near.mul(near).oneMinus().mul(near.mul(near).oneMinus()));
  });
  return { way, color: b.rgb.mul(light) };
}

// A black light adds nothing, so leave its gloss and scatter out for every pixel. Whatever is worked out in here stays in
// here: Three writes a value again when a later light needs it outside of these braces.
function unlessBlack(color, builder, light) {
  const { reflectedLight } = builder.context;
  reflectedLight.directDiffuse.toStack();
  reflectedLight.directSpecular.toStack();
  Fn(() => { If(color.greaterThan(0).any(), light); }, 'void')();
}

// The lamp of the palace halls (src/hall.js) is part of every material outdoors too, and black there.
class HallLightNode extends PointLightNode {
  static get type() { return 'HallLightNode'; }
  setup(builder) {
    if (this.light.castShadow || this.shadowNode) return super.setup(builder);
    unlessBlack(this.colorNode, builder, () => { super.setup(builder); });
  }
}

export class CityLightNode extends DirectionalLightNode {
  static get type() { return 'CityLightNode'; }
  setup(builder) {
    if (this.light.name === 'far-shadow') return;
    if (!(this.light.decay < 0)) return super.setup(builder);
    unlessBlack(this.colorNode, builder, () => {
      const map = this.setupDirect(builder);
      If(map.lightColor.greaterThan(0).any(), () => { builder.lightsNode.setupDirectLight(builder, this, map); });
    });
    if (WANTED && builder.renderer.backend.isWebGPUBackend) this.setupLamps(builder);
  }
  // 1 where single lamps light the street, 0 where the map does.
  nearShare() { return smoothstep(reach.x.sub(FADE), reach.x, positionWorld.distance(cameraPosition)).oneMinus(); }
  setupLamps(builder) {
    const { reflectedLight } = builder.context;
    reflectedLight.directDiffuse.toStack();
    reflectedLight.directSpecular.toStack();
    Fn(() => {
      const share = this.nearShare().toVar();
      If(share.greaterThan(0).and(reach.y.add(reach.z).greaterThan(.001)), () => {
        const p = positionWorld.sub(middle).toVar(), n = normalView.toVar();
        const cell = p.xz.add(HALF).div(CELL).floor().clamp(0, SIDE - 1).toVar();
        const first = uint(cell.y).mul(SIDE).add(uint(cell.x)).mul(MOST / 2).toVar();
        Loop({ start: int(0), end: int(2), type: 'int', name: 'layer' }, ({ layer }) => {
          const power = layer.equal(0).select(reach.y, reach.z).mul(share).toVar();
          If(power.greaterThan(.001), () => {
            Loop({ start: uint(0), end: uint(MOST), type: 'uint', name: 'k' }, ({ k }) => {
              const pair = cellRows.element(first.add(uint(layer).mul(SIDE * SIDE * MOST / 2)).add(k.shiftRight(1)));
              const id = k.bitAnd(1).equal(1).select(pair.shiftRight(16), pair.bitAnd(0xffff)).toVar();
              If(id.equal(0), () => { Break(); });
              const { way, color } = arriving(id.sub(1), p), light = color.mul(power).toVar(), to = cameraViewMatrix.transformDirection(way).toVar();
              // Most lamps in a list are behind the surface or too weak to see. Leaves let a little through from behind.
              If(max(light.r, light.g, light.b).greaterThan(.004).and(n.dot(to).greaterThan(-.35)), () => {
                builder.lightsNode.setupDirectLight(builder, this, { lightDirection: to, lightColor: light });
              });
            });
          });
        });
      });
    }, 'void')();
  }
  setupDirect(builder) {
    const { light } = this;
    if (!(light.decay < 0)) {
      const sun = super.setupDirect(builder), contact = light.castShadow ? builder.context.getSunContact?.(builder) : null;
      let { lightColor } = sun;
      if (contact) lightColor = lightColor.mul(contact);
      // Only the sun of the street has shadow boxes. The clouds are over the street.
      if (light.shadow?.shadowNode && builder.renderer.backend.isWebGPUBackend) lightColor = lightColor.mul(cloudShare());
      return { ...sun, lightColor };
    }
    this.toMap ??= uniform(light.shadow.matrix).setGroup(renderGroup);
    this.level ??= uniform(0).setGroup(renderGroup).onRenderUpdate(() => light.position.y);
    const at = this.toMap.mul(vec4(positionWorld, 1)).xy.toVar();
    const inside = at.sub(.5).abs().lessThan(.5).all();
    const seen = vec3(0).toVar();
    If(inside, () => {
      // A drawn texture starts at the top here, at the bottom in the GLSL original.
      const spot = texture(light.map, vec2(at.x, at.y.oneMinus())).level(0).toVar();
      const sum = max(spot.r, 1e-5).toVar();
      const over = float(UP).sub(this.level.sub(positionWorld.y)).sub(spot.a.div(sum)).toVar();
      const above = smoothstep(-6, -2.5, over).toVar();
      // Above the lamp heads the street shines back on the walls, BOUNCE and RISE of street-glow.js. Roofs get none.
      const lit = max(smoothstep(6, 13, over).oneMinus(), max(over, 0).div(-RISE).exp().mul(BOUNCE).mul(smoothstep(.2, .6, normalWorld.y).oneMinus())).mul(above);
      const all = mix(float(.3), 1, smoothstep(-.5, 1, normalWorld.y));
      // Lit pavement and walls shine back on each other. Walls and undersides get most of it (estimate).
      const back = mix(float(.24), .07, smoothstep(-.2, 1, normalWorld.y));
      const share = WANTED && builder.renderer.backend.isWebGPUBackend ? mix(all, back, this.nearShare()) : all;
      seen.assign(spot.rgb.mul(lit).div(sum.mul(.3).add(1)).mul(share));
    });
    const up = cameraViewMatrix.transformDirection(vec3(0, 1, 0));
    return { lightDirection: normalize(up.mul(1.2).add(normalView)), lightColor: this.colorNode.mul(seen).toVar() };
  }
}
export const useCityLights = () => { DirectionalLight.registerNode(CityLightNode); PointLight.registerNode(HallLightNode); };

// Runs before the world is drawn.
const seen = { version: -1, low: [], signs: 0, open: 1, hours: 0, time: -1e9, looked: -1e9 }, eye = new Vector3(), cars = [];
let list = [], poles = [], avenue = null;
// Keep the sign of the displayed tile until its replacement is on the card.
function* shownSigns(streamer) {
  const tiles = streamer?.relief?.tiles;
  if (tiles) {
    for (const e of tiles.values()) {
      const data = (e.waiting ? e.back : e)?.signMesh?.userData;
      if (data) yield data;
    }
  } else for (const tile of streamer?.root?.children || []) for (const o of tile.children) yield o.userData;
}

// The single lamps also light the board itself. The signInfo rows precede
// blades and roof signs in signNames.lamps. Check the mount before using it.
function scheduled({ info, lit, hours }, open) {
  if (!hours?.size) return { info, lit };
  const fronts = [];
  let boards = lit;
  for (let i = 0; i < info.length; i++) {
    const s = info[i], on = s[7] === 1 && !s[10] ? hours.get(s) : undefined;
    if (typeof on !== 'boolean') { fronts.push(s); continue; }
    if (on) { const row = s.slice(); row[10] = true; fronts.push(row); }
    const b = lit?.[i];
    if (!b || b[5] || b[0] !== s[0] + s[5] * .3 || b[2] !== s[1] + s[6] * .3 || b[3] !== s[5] || b[4] !== s[6]) continue;
    if (on && open === 1) continue;
    if (boards === lit) boards = lit.slice();
    if (!on) { boards[i] = null; continue; }
    // stillLamps multiplies the combined board light by the street's open
    // share (at least .2). This particular shop is known to be open.
    const copy = boards[i] = b.slice();
    for (let j = 6; j <= 8; j++) copy[j] /= open;
  }
  return { info: fronts, lit: boards === lit ? lit : boards.filter(Boolean) };
}
function shopSigns(game) {
  const out = [];
  let count = 0;
  for (const u of shownSigns(game?.streamer)) if (u.signInfo) {
    out.push({ info: u.signInfo, lit: u.signNames?.lamps, hours: u.serviceHours });
    count += u.signInfo.length;
  }
  // Lit fronts of modelled blocks and street modules, the list that the ground map reads.
  const lights = game?.streetlights;
  for (const info of [...lights?.areaFronts?.values() || [], lights?.paintedFronts || []]) { out.push({ info }); for (const s of info) count += s[8] ?? 1.2; }
  return [out, count];
}
// Most shops light their front until about ten, then close one by one, as in street-glow.js.
const openShare = hour => { const h = ((hour ?? 20) + 18) % 24; return h < 16 ? 1 : Math.max(.2, 1 - (h - 16) * .2); };

export const cityLamps = {
  grid, reach: reach.value, off: false, // off is for comparing: the ground map alone
  // Test pages hand over what the game would have: { streetlights, traffic, streamer, clockH }.
  follow(renderer, camera, tier, game = globalThis.__game, now = performance.now()) {
    if (!WANTED) return;
    const lights = game?.streetlights, glow = lights?.glow || 0, night = Math.max(glow, game?.env?.dark || 0);
    if (this.off || !renderer.backend.isWebGPUBackend || !tier.lamps || !(night > .02)) { reach.value.set(0, 0, 0, 0); if (lights) lights.own = null; return; }
    camera.getWorldPosition(eye);
    grid.limit = tier.lamps;
    const away = () => Math.hypot(eye.x - middle.value.x, eye.z - middle.value.z);
    const hours = game?.streamer?.relief?.hoursRevision ?? 0, changed = hours !== seen.hours;
    if (changed || now - seen.looked > 3000) {
      seen.looked = now;
      const place = game.scene?.getObjectByName('seoul-hero-landmarks')?.children.find(o => o.name === 'lm-near-gangnam-street'), mesh = place?.getObjectByName('Street_Glow_Emissive') || null;
      if (mesh !== avenue) { avenue = mesh; poles = mesh ? screens(mesh) : []; seen.version = -1; }
      const [found, count] = shopSigns(game), open = openShare(game.clockH?.());
      if (changed || Math.abs(count - seen.signs) > .01 || Math.abs(open - seen.open) > .05) {
        list = found.map(s => scheduled(s, open));
        seen.signs = count; seen.open = open; seen.hours = hours; seen.version = -1;
      }
    }
    const low = lights?.lowLamps || [], other = seen.version !== lights?.version || low[0] !== seen.low[0] || low[1] !== seen.low[1];
    if (changed || (other || away() > WALK) && (now - seen.time > 250 || away() > SIGHT)) {
      grid.center(eye.x, eye.y, eye.z);
      middle.value.set(...grid.middle);
      grid.begin(0);
      stillLamps(grid, { lamps: lights?.lamps, low, signs: list, poles, open: seen.open });
      Object.assign(seen, { version: lights?.version, low: [...low], time: now });
    }
    grid.begin(1);
    movingLamps(grid, drivingCars(game, night * night, cars), eye.x, eye.z);
    // Flying fast leaves the sorted lamps behind. The map takes over until they are sorted again.
    reach.value.set(Math.max(0, Math.min(SIGHT, HALF - 11 - away())), STRENGTH * glow * glow, STRENGTH, 0);
    // Cars and road decals of the game imitate lamps where no real ones reach, see public/traffic-ext/headlamps.js.
    if (lights) lights.own = { x: eye.x, z: eye.z, r: reach.value.x - FADE / 2 };
    for (const [data, still, moving] of [[lampData, STILL * ROW, MOVING * ROW], [cellData, SIDE * SIDE * MOST / 2, SIDE * SIDE * MOST / 2]]) {
      data.clearUpdateRanges();
      if (seen.time === now) data.addUpdateRange(0, still);
      data.addUpdateRange(still, moving);
      data.needsUpdate = true;
      // Objects that did not change ask for no upload, so do it here.
      renderer._attributes.update(data, STORAGE);
    }
  },
};
