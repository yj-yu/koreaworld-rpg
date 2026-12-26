// Holes dug in the tidal flats for clams: a wet hollow with the mud heaped on one side. The next tide smooths them over. One instanced mesh, one draw, only while there are any.
const { sin, cos, random, PI } = Math;
export const MOST = 40;
const KEEP = 18e5; // ms

const PAINT = `
varying vec2 vDp; varying vec2 vDpK;
float dpH(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
void dpPaint(inout vec4 c) {
  float a = atan(vDp.y, vDp.x), edge = 1. + .10 * sin(a * 3. + vDpK.x * 9.) + .06 * sin(a * 7. + vDpK.x * 23.), d = length(vDp * vec2(1.6, 1.9)) / edge;
  float hole = 1. - smoothstep(.72, 1., d), heap = (1. - smoothstep(.25, .5, length((vDp - vec2(.0, .62)) * vec2(.62, 1.1)) / edge)) * (1. - hole);
  float clod = dpH(floor(vDp * 11. + vDpK.x * 40.)), lit = smoothstep(.9, .45, d) * .6 + .4;
  vec3 mud = mix(vec3(.075, .070, .062), vec3(.15, .16, .165), smoothstep(.45, .1, d)); // water stands in the bottom
  c.rgb = mix(vec3(.13, .121, .104) * (.72 + .5 * clod), mud * lit, hole);
  c.a = max(hole * .92, heap * step(.18, clod) * .85) * vDpK.y;
}
`;

/** Holes in a ring: the oldest makes room. [x, y, z, yaw, seed, time] */
export function pits() {
  const list = [];
  return {
    list,
    add(x, y, z, now, yaw = random() * PI * 2, seed = random()) {
      if (list.length >= MOST) list.shift();
      list.push([x, y, z, yaw, seed, now]);
    },
    wash(wet, now) {
      const n = list.length;
      for (let k = n - 1; k >= 0; k--) if (now - list[k][5] > KEEP || wet(list[k][0], list[k][2])) list.splice(k, 1);
      return list.length !== n;
    },
  };
}

export function createDigPits(env, scene) {
  const { THREE } = env;
  const all = pits();
  let mesh = null;

  function build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    g.setAttribute('aDp', new THREE.InstancedBufferAttribute(new Float32Array(MOST * 2), 2));
    g.setIndex([0, 2, 1, 0, 3, 2]);
    const m = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -7 });
    m.onBeforeCompile = s => {
      s.vertexShader = 'attribute vec2 aDp; varying vec2 vDp; varying vec2 vDpK;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvDp = position.xz; vDpK = aDp;');
      s.fragmentShader = PAINT + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndpPaint(diffuseColor);');
    };
    m.customProgramCacheKey = () => 'dig-pits-1';
    mesh = new THREE.InstancedMesh(g, m, MOST);
    mesh.name = 'dig-pits';
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = false;
  }
  function draw() {
    const { list } = all;
    if (!list.length) {
      mesh?.removeFromParent();
      return;
    }
    if (!mesh) build();
    const [X, Y, Z] = list[0];
    const look = mesh.geometry.attributes.aDp;
    list.forEach(([x, y, z, yaw, seed], k) => {
      const [c, s] = [cos(yaw) * .3, sin(yaw) * .3];
      mesh.instanceMatrix.array.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x - X, y - Y + .01, z - Z, 1], k * 16);
      look.array.set([seed, 1], k * 2);
    });
    mesh.count = list.length;
    mesh.instanceMatrix.needsUpdate = look.needsUpdate = true;
    mesh.position.set(X, Y, Z);
    mesh.updateMatrixWorld();
    if (!mesh.parent) scene.add(mesh);
  }
  return {
    add(x, z) {
      all.add(x, env.H(x, z), z, performance.now());
      draw();
    },
    tick(wet) {
      if (all.list.length && all.wash(wet, performance.now())) draw();
    },
    dispose() {
      mesh?.removeFromParent();
      mesh?.geometry.dispose();
      mesh?.material.dispose();
      mesh?.dispose();
      mesh = null;
    },
  };
}
