// Everything the people of the street hold or have put down beside them, in two draws: one for solid things and one for clear
// ones (iced cups). Shapes and grips come from props.js; here they are only collected and placed.
import { propMaterial } from './props.js';
import { lamps } from './materials.js';
import { jointsOf, measure } from './poser.js';
import { Store, dataTexture } from './batch.js';

const KEEP = 20; // seconds a shape nobody holds stays in the store

// At night a bag, a phone or an umbrella takes the street lamps and the light of the city as the coat beside it does (batch.js
// does the same for what is worn): a canvas tote or a tan handbag stayed a fifth to a third darker than it should beside the sleeve above it and
// than a bag of the same leather worn across the chest. The lamps are counted where the thing is, and that is in its matrix,
// not in its points.
export function lit(m) {
  const build = m.onBeforeCompile, name = m.name; m.defines = { ...m.defines, GLOW_BODY: '' }; m.customProgramCacheKey = () => 'people-held-' + name;
  m.onBeforeCompile = (sh, r) => { build?.call(m, sh, r); lamps(sh); sh.vertexShader = sh.vertexShader.replace('vec4 lw=vec4(transformed,1.);', 'vec4 lw=batchingMatrix*vec4(transformed,1.);'); };
  return m;
}

export function createHeld({ THREE, props, group, renderer, people = 224, vertices = 6e3 }) {
  const owners = new Set(), rel = new THREE.Matrix4(), body = new THREE.Matrix4(), at = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), box = new THREE.Box3();
  // one draw: the shapes in one store, and a matrix for every thing that is out
  function sheet(material, first, name) {
    let store = null, room = first, used = 0; const shapes = new Map(), out = [], wide = 16, matrices = dataTexture(THREE, new Float32Array(Math.ceil(people / wide) * wide * 16), wide * 4, Math.ceil(people / wide));
    const arrays = g => { const a = { index: g.index.array, solid: g.index.count }; for (const k in g.attributes) a[k] = g.attributes[k].array; return a; };
    // a bigger store, or a fresh one, with what is still in use
    const renew = like => {
      const old = store; if (old) { old.mesh.removeFromParent(); old.mesh._matricesTexture = dataTexture(THREE, new Float32Array(4), 1, 1); old.dispose(); }
      store = new Store(THREE, Object.fromEntries(Object.entries(like.attributes).map(([k, x]) => [k, [x.array.constructor, x.itemSize, x.normalized ? 1 : 0]])), room, room * 4, people, material); const m = store.mesh; m._matricesTexture.dispose(); m._matricesTexture = matrices;
      // Store.put appends to the indices too. Keep them writable between new props.
      m.geometry.index.setUsage(THREE.DynamicDrawUsage);
      m.name = name; m.castShadow = name === 'held'; if (name !== 'held') m.renderOrder = 4; for (const o of group.children) m.layers.mask |= o.layers.mask; group.add(m); for (const [k, s] of shapes) if (clock - s.seen > KEEP) shapes.delete(k); else s.range = store.put(arrays(s.g));
    };
    const shape = g => {
      let s = shapes.get(g.uuid); if (s) { s.seen = clock; return s; } if (!store) renew(g); s = { g, seen: clock, range: store.put(arrays(g)) }; shapes.set(g.uuid, s);
      while (!s.range) { let live = 0; for (const x of shapes.values()) if (clock - x.seen <= KEEP) live += x.g.attributes.position.count; if (live > room * .8) room = Math.ceil(live * 1.4); renew(g); if (!s.range) room = Math.ceil(room * 1.4); }
      return s;
    };
    // Ask for the same program as Store before anyone has picked up a
    // cup or a bag. PlaneGeometry supplies position and normal like the props.
    // This sample is never added to a scene or drawn.
    let sample;
    return {
      get sample() {
        return store?.mesh || (sample ||= Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(), material),
          { isBatchedMesh: true, _colorsTexture: null }));
      },
      get mesh() { return store?.mesh || null; }, get used() { return used; }, begin() { used = 0; },
      put(g, m) { if (used >= people) return; out[used * 2] = shape(g); out[used * 2 + 1] = used; m.toArray(matrices.image.data, used++ * 16); },
      end() {
        if (!store) return;
        for (let i = 0; i < used; i++) out[i * 2] = out[i * 2].range;
        store.show(out, used * 2);
        store.mesh.visible = used > 0;
        if (!used) return;
        if (renderer?.isWebGLRenderer) {
          // Every frame rewrites the prefix. Even if a mesh was hidden
          // for a while only its current rows can be read by this draw.
          const rows = Math.ceil(used / wide);
          matrices.clearUpdateRanges();
          if (rows < matrices.image.height && rows <= 4) {
            for (let y = 0; y < rows; y++) matrices.addUpdateRange(y * wide * 16, Math.min(wide, used - y * wide) * 16);
          }
        }
        matrices.needsUpdate = true;
      },
      dispose() { sample?.geometry.dispose(); store?.mesh.removeFromParent(); store?.dispose(); matrices.dispose(); material.dispose(); },
    };
  }
  let clock = 0; const solid = sheet(lit(propMaterial(THREE)), vertices, 'held'), clear = sheet(Object.assign(lit(propMaterial(THREE, true)), { opacity: .2 }), vertices / 8, 'held-clear');
  const queue = []; let waiting = 0;
  const draw = (object, m) => { solid.put(object.geometry, m); for (const o of object.children) clear.put(o.geometry, m); };

  return {
    get samples() { return [solid.sample, clear.sample]; },
    // once a frame around the poses
    begin(dt = 0) { clock += dt; solid.begin(); clear.begin(); }, end() { for (let i = 0; i < waiting; i++) { const q = queue[i]; rel.fromArray(q.m); rel.elements[12] -= group.position.x; rel.elements[13] -= group.position.y; rel.elements[14] -= group.position.z; solid.put(q.g, rel); q.g = null; } waiting = 0; solid.end(); clear.end(); }, get count() { return solid.used; }, get meshes() { return [solid.mesh, clear.mesh].filter(Boolean); },
    // a shape at a matrix (16 numbers) in the world, drawn with the next end(): far-things.js
    later(g, matrix) { const q = queue[waiting] ||= { g: null, m: new Float32Array(16) }; waiting++; q.g = g; q.m.set(matrix); },
    // One person. body: { bones, list, marks } as poser.js takes them, in the units of the modelled person.
    owner(b) {
      const bind = jointsOf(b), who = { bones: b.bones, bind, marks: b.marks || measure(bind) }, hands = new Map(), down = new Map(); let gone = false;
      const sync = (map, want) => { for (const [k, h] of map) if (!want.has(k)) { h.dispose(); map.delete(k); } for (const [k, x] of want) { let h = map.get(k); if (!h) map.set(k, h = props.hold(who, x.name, { ...x, parent: null })); h.to = x; if (x.to) h.aim(x.to); } };
      const o = {
        // needs: of createActor(). parked: of habits.js. position and yaw as the body has them, scale: from the modelled person to metres.
        show(needs, parked, position, yaw, scale, dt = 0) {
          if (gone) return; sync(hands, new Map(needs.map(x => [`${x.name}.${x.name === 'umbrella' && x.to?.axis ? 'shaft' : x.side}.${x.colour || ''}`, x]))); sync(down, new Map(parked.map(x => [`${x[0]}.${x[1]}`, { name: x[0], colour: x[1], side: 'R', at: x }])));
          at.copy(position).sub(group.position); body.compose(at, turn.setFromAxisAngle(up, yaw), size.setScalar(scale));
          for (const h of hands.values()) {
            const p = h.object, f = h.to.fold || 0, grip = h.to.to;
            if (f >= .995) continue;
            if (h.name === 'umbrella' && grip?.axis) {
              // The pole stays in one place as the two hands swap
              // above and below the handle. The cloth keeps its size.
              const { dx, dy, dz } = grip.axis;
              p.position.fromArray(grip.point);
              p.quaternion.setFromUnitVectors(up, size.set(dx, dy, dz));
              p.scale.setScalar(grip.unit);
            } else h.update(dt);
            const k = (1 - .86 * f) * (h.to.wide || 1);
            if (k !== 1) { p.scale.x *= k; p.scale.z *= k; }
            p.updateMatrix(); draw(p, rel.multiplyMatrices(body, p.matrix));
          }
          for (const h of down.values()) { const p = h.object, [, , x, z, a, y] = h.to.at, low = h.low ??= box.copy(p.geometry.boundingBox || (p.geometry.computeBoundingBox(), p.geometry.boundingBox)).min.y; at.set(position.x + Math.cos(yaw) * x + Math.sin(yaw) * z, position.y + y - low, position.z - Math.sin(yaw) * x + Math.cos(yaw) * z).sub(group.position); draw(p, rel.compose(at, turn.setFromAxisAngle(up, yaw + a), size.setScalar(1))); }
        },
        dispose() { if (gone) return; gone = true; for (const m of [hands, down]) { for (const h of m.values()) h.dispose(); m.clear(); } owners.delete(o); }, get names() { return [...hands.values()].map(h => h.name); },
      };
      owners.add(o); return o;
    },
    dispose() { for (const o of [...owners]) o.dispose(); solid.dispose(); clear.dispose(); },
  };
}
