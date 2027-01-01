// Footprints on the tidal flats: they fill with water and are gone once the tide has been over them. One instanced mesh, one draw, only while there are any.
//   ESTIMATED: length of a step 0.62 m, size of a print, how long it keeps its edge.
const { hypot, sin, cos } = Math;
export const MOST = 180;
export const STEP = .62;
const KEEP = 9e5; // ms

/** Prints in a ring: the oldest makes room. A print: [x, y, z, yaw, softness, time] */
export function track() {
  const list = [];
  let last = null;
  let side = 1;
  return {
    list,
    /** Adds a print when the walker has gone a step on. Returns whether it did */
    walk(x, y, z, foot, now) {
      if (!foot || foot.depth > .05) {
        last = null;
        return false;
      }
      const d = last ? hypot(x - last[0], z - last[1]) : 0;
      if (last && d < STEP) return false;
      if (last && d < 3) {
        const yaw = Math.atan2(x - last[0], z - last[1]);
        side = -side;
        if (list.length >= MOST) list.shift();
        list.push([x + cos(yaw) * .11 * side, y, z - sin(yaw) * .11 * side, yaw, foot.soft, now]);
      }
      last = [x, z];
      return d < 3 && d > 0;
    },
    /** Drops old prints and those the water has reached. Returns whether any went */
    wash(wet, now) {
      const n = list.length;
      for (let k = n - 1; k >= 0; k--) if (now - list[k][5] > KEEP || wet(list[k][0], list[k][2])) list.splice(k, 1);
      return list.length !== n;
    },
  };
}

const PAINT = `
varying vec2 vMp; varying vec2 vMpK;
void mpPaint(inout vec4 c) {
  vec2 p = vMp; float heel = length((p - vec2(0., -.55)) / vec2(.46, .36)), ball = length((p - vec2(.05, .36)) / vec2(.62, .54)), arch = length((p - vec2(.06, -.12)) / vec2(.36, .5)), d = min(heel, min(ball, arch));
  float hole = 1. - smoothstep(.82, 1., d), rim = (1. - smoothstep(1., 1.32, d)) * (1. - hole); vec3 wet = mix(vec3(.028, .026, .023), vec3(.17, .20, .22), smoothstep(.75, .2, d) * vMpK.x);
  c.rgb = mix(vec3(.15, .138, .115), wet, hole); c.a = max(hole * .8, rim * .4) * vMpK.y;
}
`;

export function createMudPrints(env, scene) {
  const { THREE } = env;
  const prints = track();
  let mesh = null;
  let dirty = false;

  function build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    g.setAttribute('aMp', new THREE.InstancedBufferAttribute(new Float32Array(MOST * 2), 2));
    g.setIndex([0, 2, 1, 0, 3, 2]);
    const m = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    m.onBeforeCompile = s => {
      s.vertexShader = 'attribute vec2 aMp; varying vec2 vMp; varying vec2 vMpK;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMp = position.xz; vMpK = aMp;');
      s.fragmentShader = PAINT + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nmpPaint(diffuseColor);');
    };
    m.customProgramCacheKey = () => 'mud-prints-1';
    mesh = new THREE.InstancedMesh(g, m, MOST);
    mesh.name = 'mud-prints';
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = false;
  }
  function draw() {
    dirty = false;
    const { list } = prints;
    if (!list.length) {
      mesh?.removeFromParent();
      return;
    }
    if (!mesh) build();
    const [ox, oy, oz] = list[0];
    const look = mesh.geometry.attributes.aMp;
    list.forEach(([x, y, z, yaw, soft], k) => {
      const c = cos(yaw);
      const s = sin(yaw);
      mesh.instanceMatrix.array.set([c * .075, 0, -s * .075, 0, 0, 1, 0, 0, s * .155, 0, c * .155, 0, x - ox, y - oy + .012, z - oz, 1], k * 16);
      look.array.set([soft, .35 + .65 * soft], k * 2);
    });
    mesh.count = list.length;
    mesh.position.set(ox, oy, oz);
    mesh.updateMatrixWorld();
    mesh.instanceMatrix.needsUpdate = look.needsUpdate = true;
    if (!mesh.parent) scene.add(mesh);
  }
  return {
    prints,
    get mesh() { return mesh; },
    /** Every frame on foot */
    walk(x, y, z, foot) {
      if (prints.walk(x, y, z, foot, performance.now())) draw();
    },
    /** Now and then. wet(x, z): whether the water stands over a point */
    tick(wet) {
      if (prints.list.length && prints.wash(wet, performance.now())) dirty = true;
      if (dirty) draw();
    },
    dispose() {
      if (!mesh) return;
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
    },
  };
}
