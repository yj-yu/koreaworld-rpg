// Head and tail lamps of the traffic (public/traffic-ext/headlamps.js): beams on the road, lenses of near cars and the far streams.
import { W, H } from '../kit.js';

async function headlamps(T, gl) {
  const lib = await import('/public/traffic-ext/headlamps.js'), THREE = gl ? T : { ...T, ShaderMaterial: (await import('/src/webgpu/glsl-material.js')).GlslMaterial };
  const scene = new T.Scene(), night = { value: 1 }, lens = { car: [.7, .65, 2.2, 6, .73, .86, -2.26, 1] };
  scene.background = new T.Color(.03, .04, .06);
  const edge = (id, x, dir) => ({ id, c: 2, L: 1400, mx: x, mz: -700, x, dir, ys: null });
  const road = {
    edges: [edge(0, -5, 1), edge(1, 5, -1)], eachNear: (x, z, f) => { if (!x && !z) { f(0); f(1); } }, surfY: () => 0, laneCount: () => 3, laneOffset: (e, l) => l * 3 * -e.dir,
    signal: e => (e.id ? null : [700, 42, 14.5, 0]), // one road waits at red halfway down
    sampleEdgeAt: (e, [s], out) => { out[0] = e.x; out[1] = e.dir > 0 ? s - 1400 : -s; out[2] = 0; out[3] = e.dir; },
  };
  const set = lib.headlamps(THREE, scene, false, night, lens, T.InstancedBufferAttribute, road), im = { name: 'car', count: 6, sigA: new Float32Array([0, 1, 2, 3, 4, 7]), instanceMatrix: { array: new Float32Array(96) } }, o = new T.Object3D();
  const agents = Array.from({ length: 6 }, (_, i) => {
    const x = i % 2 ? 6 : -6, z = -12 - i * 34, yaw = i % 2 ? Math.PI : 0;
    o.position.set(x, 0, z); o.rotation.y = yaw; o.updateMatrix(); im.instanceMatrix.array.set(o.matrix.elements, i * 16);
    return { active: true, im, slot: i, wid: 1.8, len: 4.6, motion: [0, 5, 0, 0, x, 0, z, Math.sin(yaw), Math.cos(yaw), yaw, 0] };
  });
  for (let i = 0; i < 60; i++) set.update(agents, 0, 0, 1 / 30, .6);
  const eye = (...a) => { const c = new T.PerspectiveCamera(50, W / H, .1, 4000); c.position.set(a[0], a[1], a[2]); c.lookAt(a[3], a[4], a[5]); c.updateMatrixWorld(); return c; };
  return { scene, views: [['street', eye(0, 3, 6, 0, 1, -60)], ['down the avenue', eye(0, 12, 0, 0, 0, -500)], ['from the air', eye(0, 200, 120, 0, 0, -350)], ['haze', eye(0, 200, 120, 0, 0, -350), () => { scene.fog = new T.Fog(0x9aa4ad, 100, 900); }]] };
}
// Shadows under a street lamp (public/npc/lamp-shade.js): a body of joints, whose points cross the stages as lists, a plain figure and a car.
async function lampShadows(T, gl) {
  const { lampShade } = await import('/public/npc/lamp-shade.js'), THREE = gl ? T : { ...T, ShaderMaterial: (await import('/src/webgpu/glsl-material.js')).GlslMaterial };
  const scene = new T.Scene(), floor = new T.Mesh(new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xb0a898 }));
  scene.background = new T.Color(.03, .04, .06); scene.add(floor);
  const POSE = { Root: [0, 0, 0], Head: [0, 1.6, 0], Neck: [0, 1.5, 0], Hips: [0, .95, 0], 'UpperArm.L': [.17, 1.42, 0], 'LowerArm.L': [.4, 1.3, .1], 'Wrist.L': [.62, 1.4, .2],
    'UpperArm.R': [-.17, 1.42, 0], 'LowerArm.R': [-.2, 1.14, -.1], 'Wrist.R': [-.21, .88, -.2], 'UpperLeg.L': [.09, .92, 0], 'LowerLeg.L': [.09, .5, .3], 'Foot.L': [.09, .08, .3],
    'UpperLeg.R': [-.09, .92, 0], 'LowerLeg.R': [-.09, .5, -.1], 'Foot.R': [-.09, .08, -.3] };
  const group = new T.Group(), body = { visible: true, mesh: {}, own: true, size: 1, position: new T.Vector3(4, 0, 0), joint: (name, m) => { const j = POSE[name]; return m.set(1, 0, 0, 4 + j[0], 0, 1, 0, j[1], 0, 0, 1, j[2], 0, 0, 0, 1); } };
  scene.add(group);
  const im = { instanceMatrix: { array: new Float32Array(new T.Matrix4().makeRotationY(1).setPosition(-5, 0, 1).elements) } };
  const lamp = { hx: 0, hz: 0, x: 0, z: 0, y: 0 }, traffic = { agents: [{ active: true, im, slot: 0, wid: 1.8, len: 4.4, kind: 'sedan' }], parked: [] };
  const S = lampShade(THREE, scene); S.update({ lamps: [lamp], lowLamps: [[], []], glow: 1, version: 1 }, { x: 0, y: 0, z: 4 }, true, true, { heightAt: () => 0, traffic }, null, { group, people: new Map([['a', body]]) });
  if (S.stats.bodies !== 1 || S.stats.walkers !== 2 || S.stats.cars !== 1) throw Error('lamp shadows ' + JSON.stringify(S.stats));
  const eye = (...a) => { const c = new T.PerspectiveCamera(50, W / H, .1, 400); c.position.set(a[0], a[1], a[2]); c.lookAt(a[3], a[4], a[5]); c.updateMatrixWorld(); return c; };
  return { scene, views: [['all three', eye(0, 14, 9, 0, 0, 1)], ['body of joints', eye(5, 4, 2, 5, 0, 0)]] };
}
export default { headlamps, lampShadows };
