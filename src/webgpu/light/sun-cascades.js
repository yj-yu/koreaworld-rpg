// Sun shadows in several boxes around the player, each about four times wider than the last. All boxes share one
// depth texture, two in a row, because CSMShadowNode binds one texture per box and the wall and ground
// materials already use most of the 16 a shader may read. Far boxes are redrawn less often.
import { AlwaysDepth, DepthTexture, LessEqualCompare, LinearFilter, Matrix4, MeshDepthMaterial, NodeMaterial, OrthographicCamera, PCFShadowMap, PhongLightingModel, PhysicalLightingModel, QuadMesh, RenderTarget, RendererUtils, ShadowNode, Vector3, Vector4, WebGLCoordinateSystem } from 'three/webgpu';
import { Break, Fn, If, Loop, float, int, ivec2, lightTargetDirection, max, mix, normalView, normalWorld, reference, renderGroup, screenCoordinate, shadowPositionWorld, texture, uniform, uniformArray, vec2, vec4 } from 'three/tsl';
import { MAX_CASCADES } from './tiers.js';
import { onlyCasters, projectCasters } from '../cull/casters.js';
import { StillCasters } from '../cull/still-casters.js';

// The two boxes nearest to the player keep the shadows of what stands still in a second map. A box then stays in place until
// the player has gone on by a twelfth of its half width, and only what moves is drawn over a copy of the kept map.
const KEEP = 2, STAY = 1 / 12, WAIT = 9; // pictures before a change among the still things is taken up
// Whether the light formula of a material gives nothing where its surface faces away from the sun. Skin, hair, plates and a
// lacquer with waves of its own (their patches replace direct(), see ports/facade-patch.js) also use the sun behind it.
const endsAtEdge = ({ lightingModel: m }) => !!m && !m.clearcoat && (m.direct === PhysicalLightingModel.prototype.direct || m.direct === PhongLightingModel.prototype.direct);
// The hooks for shadows are told what WebGLRenderer tells them: the view, the camera of this box and a depth material. Three passes
// its own camera of the light, which stays at the origin of the map here, so landmarks far from it left out all of their shadow
// (public/app-ext/lm-shadow.js), and its own node material, by which the shrubs of parks took it that they cast none.
const DEPTH = new MeshDepthMaterial();
const shade = renderer => (o, scene, camera, geometry, material, group, ...rest) => {
  if (o.castShadow !== true) return;
  const told = [renderer, o, camera.viewer || camera, camera, geometry, DEPTH, group];
  o.onBeforeShadow(...told);
  renderer.renderObject(o, scene, camera, geometry, material, group, ...rest);
  o.onAfterShadow(...told);
};
const GRID = 2, UP = new Vector3(0, 1, 0), EDGE = 4;
export class SunCascades extends ShadowNode {
  static get type() { return 'SunCascades'; }
  constructor(light) {
    // A shadow of its own: the game keeps moving and resizing light.shadow for its single box.
    const own = light.shadow.clone();
    super(light, own);
    Object.defineProperties(own, {
      intensity: { get: () => light.shadow.intensity, set() {} },
      radius: { get: () => light.shadow.radius, set() {} },
    });
    this.boxes = Array.from({ length: MAX_CASCADES }, (_, i) => ({
      camera: new OrthographicCamera(-1, 1, 1, -1, 1, 1000), index: i, half: 0, due: 0,
      place: new Vector3(Infinity), from: new Vector3(), moved: false, kept: -1, stamp: -1, seen: new Vector3(Infinity), toMap: new Matrix4().makeTranslation(9, 9, 9),
    }));
    // The render group holds what all objects share. Three writes the other values only for objects that changed.
    this.toMap = uniformArray(this.boxes.map(b => b.toMap)).setGroup(renderGroup);
    // x: metres to push the point off the surface, by box
    this.push = Array.from({ length: MAX_CASCADES }, () => new Vector4());
    this.pushNode = uniformArray(this.push).setGroup(renderGroup);
    this.count = uniform(0, 'int').setGroup(renderGroup);
    this.rows = uniform(GRID).setGroup(renderGroup);
    this.shines = uniform(1).setGroup(renderGroup); // 0 while the sun is black
    this.view = null; this.tier = null; this.tick = 0; this.drawn = 0;
    // A render pass can only clear a whole texture, so one box is cleared with a quad at the far plane.
    this.wipe = new QuadMesh(new NodeMaterial());
    Object.assign(this.wipe.material, { name: 'shadow.wipe', depthNode: float(1), fragmentNode: vec4(0), depthFunc: AlwaysDepth, colorWrite: false, depthWrite: true });
    this.wipe.castShadow = false;
    this.still = this.scene = null; this.keeps = true; this.keptMap = null; this.copy = null;
  }
  // Called once a frame before the world is drawn.
  follow(camera, tier) {
    this.view = camera; this.tick++;
    if (this.tier !== tier) {
      this.tier = tier;
      // One or two boxes need one row, more need two.
      this.shadow.mapSize.set(tier.shadowMap * GRID, tier.shadowMap * Math.ceil(tier.cascades.length / GRID));
      this.rows.value = this.shadow.mapSize.y / tier.shadowMap;
      this.renew();
      for (const b of this.boxes) if (b.index >= tier.cascades.length) b.toMap.makeTranslation(9, 9, 9);
      this.count.value = tier.cascades.length;
    }
  }
  // What the boxes hold is out of date. All of them are drawn next time.
  renew() { for (const b of this.boxes) { b.due = 0; b.half = 0; b.kept = -1; b.seen.setScalar(Infinity); } }
  setupShadowCoord() {
    const inset = EDGE / 1024 / GRID;
    const pick = Fn((_, builder) => {
      // Outside of every box, where Three takes no samples.
      const found = vec4(2, 2, 2, 1).toVar(), shines = this.shines.greaterThan(0);
      If(endsAtEdge(builder.context) ? shines.and(normalView.dot(lightTargetDirection(this.light)).greaterThan(0)) : shines, () => {
        // The nearest box that holds the point is the sharpest.
        Loop({ start: int(0), end: this.count, type: 'int', condition: '<' }, ({ i: k }) => {
          const push = this.pushNode.element(k).toVar();
          const p = this.toMap.element(k).mul(vec4(shadowPositionWorld.add(normalWorld.mul(push.x)), 1)).xyz.toVar();
          // From the middle of the box, a quarter at its edge.
          const away = p.xy.mul(vec2(1, this.rows.mul(.5))).sub(push.yz).abs().toVar(), side = max(away.x, away.y).toVar();
          If(side.lessThan(.25 - inset).and(p.z.lessThan(1)), () => {
            // Only the edge of the widest box fades out. The others hand over to the next box.
            found.assign(vec4(p, k.equal(this.count.sub(1)).select(side.smoothstep(.21, .25 - inset), float(0))));
            Break();
          });
        });
      });
      return found;
    })().toVar();
    this.outside = pick.w;
    return pick.xyz;
  }
  // Match the sun on WebGL. The default pattern turns with the screen
  // pixel. Keep the same four bilinear comparisons in shadow texels.
  getShadowFilterFn(type) {
    if (type !== PCFShadowMap) return super.getShadowFilterFn(type);
    if (this.steady) return this.steady;
    const radius = reference('radius', 'float', this.shadow).setGroup(renderGroup);
    const size = reference('mapSize', 'vec2', this.shadow).setGroup(renderGroup);
    return this.steady = Fn(({ depthTexture, shadowCoord }) => {
      const span = vec2(radius).div(size).toVar();
      const a = span.mul(vec2(.60, .25)).toVar(), b = span.mul(vec2(-.25, .60)).toVar();
      const read = uv => texture(depthTexture, uv).compare(shadowCoord.z);
      return read(shadowCoord.xy.add(a)).add(read(shadowCoord.xy.sub(a)))
        .add(read(shadowCoord.xy.add(b))).add(read(shadowCoord.xy.sub(b))).mul(.25);
    });
  }
  setupShadowFilter(builder, inputs) {
    return mix(super.setupShadowFilter(builder, inputs), float(1), this.outside);
  }
  // Three would draw shadows in the middle of the world pass, when the first lit object needs them.
  // The WebGL 2 backend then keeps the clip rectangle of a box for the rest of the world. Draw them before it.
  updateBefore() {}
  makeMap(renderer) {
    if (this.shadowMap) return;
    const { x, y } = this.shadow.mapSize, depth = new DepthTexture(x, y);
    depth.name = 'sun shadow depth';
    depth.compareFunction = LessEqualCompare;
    depth.minFilter = depth.magFilter = LinearFilter;
    // Depth only. A colour picture of the same size took 16 to 64 MB and nothing ever read it.
    this.shadowMap = new RenderTarget(x, y, { count: 0 });
    this.shadowMap.depthTexture = depth;
    this._currentShadowType = renderer.shadowMap.type; // or ShadowNode throws the map away when it starts
  }
  draw(renderer, scene) {
    this.makeMap(renderer);
    // A black sun throws no shadow. When it is back, nothing in the boxes is of use any more.
    const { light: { color, intensity } } = this, shines = intensity * Math.max(color.r, color.g, color.b) !== 0;
    this.shines.value = +shines;
    if (!shines) { this.renew(); this.drawn = 0; return; }
    // Three keeps the renderer settings of a shadow in one place for all shadows. Another light that draws its own in
    // the middle of this one, a lamp at home, would leave the sun shadow set as the target of everything after it.
    this.kept = RendererUtils.saveRendererAndSceneState(renderer, scene, this.kept);
    this.updateShadow({ renderer, scene, camera: this.view });
    RendererUtils.restoreRendererAndSceneState(renderer, scene, this.kept);
  }
  keepStill(scene, across, m) {
    if (this.keptMap && (this.keptMap.width !== across || this.keptMap.height !== m)) this.dropStill();
    if (!this.keptMap) {
      const depth = new DepthTexture(across, m); depth.name = 'still shadow depth';
      this.keptMap = new RenderTarget(across, m, { count: 0 }); this.keptMap.depthTexture = depth; this.keptMap.scissorTest = true;
      this.copy = new QuadMesh(new NodeMaterial());
      Object.assign(this.copy.material, { name: 'shadow.kept', depthNode: texture(depth).load(ivec2(screenCoordinate.xy)).r, fragmentNode: vec4(0), depthFunc: AlwaysDepth, colorWrite: false, depthWrite: true });
      this.copy.castShadow = false; this.still = new StillCasters();
      }
    if (this.scene !== scene) { this.scene = scene; for (const b of this.boxes) b.kept = -1; }
    this.still.update(scene);
  }
  dropStill() {
    this.keptMap?.depthTexture.dispose(); this.keptMap?.dispose(); this.copy?.material.dispose();
    this.keptMap = this.copy = this.still = this.scene = null;
  }
  // While the city loads, materials are built before the first picture. They get the map that is filled later: one built
  // without it would have no sun shadow.
  setupRenderTarget(shadow, builder) { this.makeMap(builder.renderer); return { shadowMap: this.shadowMap, depthTexture: this.shadowMap.depthTexture }; }
  // Leave a small overlap between altitude bands. Around 29 m a tiny
  // change in ground height otherwise resizes every cascade on each frame.
  scaleAt(height) {
    const n = Math.log1p(height / 60) / Math.log(1.3);
    if (this.band == null || Math.abs(n - this.band) > .62) this.band = Math.round(n);
    return 1.3 ** this.band;
  }
  // Where the middle of a box belongs, before it is moved to whole texels.
  middle() {
    const { light, view } = this, target = light.target.position;
    dir.subVectors(light.position, target).normalize();
    // The game supplies the player's unsnapped anchor. Each cascade has its
    // own texel size. Standalone views orbit no player and follow the eye.
    const anchor = light.userData.shadowAnchor;
    if (anchor) at.copy(anchor);
    else at.set(view.position.x, target.y, view.position.z);
  }
  stays(box, half) {
    this.middle();
    return box.half === half && at.distanceTo(box.place) < half * STAY && dir.distanceToSquared(box.from) < 1e-6;
  }
  // Whether a box that should move on still covers what is near. Asked right after stays().
  serves(box, half) { return box.half === half && at.distanceTo(box.place) < half / 6 && dir.distanceToSquared(box.from) < 1e-4; }
  aim(box, half) {
    const { view } = this, m = this.shadow.mapSize.width / GRID, texel = 2 * half / m, reach = 600 + half, cam = box.camera;
    this.middle();
    box.place.copy(at); box.from.copy(dir);
    turn.lookAt(dir, zero, UP); back.copy(turn).invert();
    // Move in whole texels, or edges crawl while walking.
    at.applyMatrix4(back);
    at.x = Math.round(at.x / texel) * texel; at.y = Math.round(at.y / texel) * texel;
    at.applyMatrix4(turn);
    cam.left = cam.bottom = -half; cam.right = cam.top = half; cam.near = 1; cam.far = reach * 2;
    cam.position.copy(at).addScaledVector(dir, reach);
    cam.quaternion.setFromRotationMatrix(turn);
    cam.updateMatrixWorld();
    cam.updateProjectionMatrix();
    const col = box.index % GRID, row = box.index >> 1, rows = this.rows.value, gl = cam.coordinateSystem === WebGLCoordinateSystem;
    // Offsets grow with the size of a texel, so near contact stays tight and far walls stay clean.
    const lift = (.015 + 1.1 * texel) / (cam.far - cam.near);
    box.toMap.set(.5 / GRID, 0, 0, (.5 + col) / GRID, 0, -.5 / rows, 0, (.5 + row) / rows, 0, 0, gl ? .5 : 1, (gl ? .5 : 0) - lift, 0, 0, 0, 1)
      .multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    this.push[box.index].set(.01 + .8 * texel, col / GRID + .25, row / GRID + .25, 0);
    box.half = half; box.seen.copy(this.light.userData.shadowAnchor ?? view.position);
  }
  renderShadow({ renderer, scene }) {
    const { shadow, shadowMap: map, tier, light, view } = this, m = tier.shadowMap, draw = this.each ||= shade(renderer);
    const { x: across, y: down } = shadow.mapSize;
    if (map.width !== across || map.height !== down) {
      // Three takes the size of a target without colour from its depth picture.
      Object.assign(map.depthTexture.image, { width: across, height: down });
      map.setSize(across, down);
    }
    const name = scene.name, override = scene.overrideMaterial, background = scene.background, clear = renderer.autoClear, hook = scene.onBeforeRender;
    // From the air the near boxes would hold nothing that is seen. Widen in steps, so they do not swim.
    const height = light.userData.shadowAltitude ?? Math.max(0, view.position.y - light.target.position.y);
    const wide = this.scaleAt(height);
    map.scissorTest = true;
    if (this.keeps) this.keepStill(scene, across, m);
    renderer.autoClear = false;
    // The hooks of the game sort cars, props and far blocks for the eye. Run for a shadow box they sorted for the sun,
    // sent the lists again, and the picture had to undo it. WebGLRenderer does not call them for shadows either.
    // Cars are the exception: their places are written there, and a shadow must not trail behind its car.
    scene.onBeforeRender = (r, s, camera, target) => { scene.onSunView?.(camera); if (!apart) scene.onShadowView?.(r, s, camera, target); };
    let drawn = 0, anew = false, apart = false; // the houses are in the kept map
    const pipe = renderer.drawingPipeline, kept = Object.getOwnPropertyDescriptor(pipe, 'project');
    pipe.project = projectCasters;
    try {
      for (let i = 0; i < tier.cascades.length; i++) {
        const box = this.boxes[i], half = tier.cascades[i] * Math.min(wide, i === tier.cascades.length - 1 ? 2.5 : 12);
        const moved = box.seen.distanceTo(light.userData.shadowAnchor ?? view.position) > half * .12 || box.half !== half;
        if (!moved && this.tick < box.due) continue;
        const keep = this.keeps && i < KEEP, stays = keep && this.stays(box, half);
        // Two boxes never fill their kept map in one picture. The farther one goes on with what it has until the next,
        // or is drawn as a whole when that is of no use.
        if (anew && keep && !stays && !box.moved && this.serves(box, half)) continue;
        box.due = this.tick + tier.shadowEvery[i] + (this.tick < 4 ? i : 0);
        box.camera.coordinateSystem = view.coordinateSystem;
        box.camera.layers.mask = light.shadow.camera.layers.mask & ~1 ? light.shadow.camera.layers.mask : view.layers.mask;
        box.camera.viewer = view; // hooks that pick what to draw pick for the view, not for the box
        if (!stays) { this.aim(box, half); box.kept = -1; } else box.seen.copy(this.light.userData.shadowAnchor ?? view.position);
        // A box that moves in every picture, as in flight, is drawn as a whole.
        const whole = !keep || !stays && box.moved || anew && box.kept < 0; box.moved = !stays;
        const x = (i % GRID) * m, y = (i >> 1) * m;
        map.viewport.set(x, y, m, m); map.scissor.set(x, y, m, m);
        const fill = (target, quad, casters) => {
          renderer.setRenderTarget(target);
          renderer.setRenderObjectFunction(null);
          quad.render(renderer);
          renderer.setRenderObjectFunction(draw);
          scene.name = 'sun shadow ' + i; scene.overrideMaterial = override;
          onlyCasters(casters);
          try { renderer.render(scene, box.camera); } finally { onlyCasters(null); }
        };
        if (whole) fill(map, this.wipe, null);
        else {
          const { still } = this;
          if (box.kept < 0 || !anew && box.stamp !== still.stamp && this.tick - box.kept > WAIT) {
            anew = true;
            const { keptMap } = this, before = scene.onBeforeRender;
            keptMap.viewport.set(x, y, m, m); keptMap.scissor.set(x, y, m, m);
            scene.onBeforeRender = (r, s, camera, target) => { if (still.city) scene.onShadowView?.(r, s, camera, target); };
            fill(keptMap, this.wipe, o => still.has(o));
            scene.onBeforeRender = before; box.kept = this.tick; box.stamp = still.stamp;
          }
          // A box may still be waiting for its turn to refill. New casters
          // draw live until that particular copy includes their version.
          apart = still.city && still.cityStamp <= box.stamp;
          try { fill(map, this.copy, o => !still.has(o, box.stamp)); } finally { apart = false; }
        }
        drawn++;
      }
    } finally { scene.onBeforeRender = hook; if (kept) Object.defineProperty(pipe, 'project', kept); else delete pipe.project; }
    this.drawn = drawn;
    scene.name = name; scene.background = background; renderer.autoClear = clear;
  }
}
const dir = new Vector3(), at = new Vector3(), zero = new Vector3(), turn = new Matrix4(), back = new Matrix4();
