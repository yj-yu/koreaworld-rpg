// 걸어 다니는 길고양이 (이야기 장면용, 번들 밖 모듈). 앉으면 journey/street-animals.js 의 앉은 모양 그대로, 걸으면 선 몸에 다리 넷(그리기 2번).
// 걸음은 고양이의 네 박자 걸음(뒤, 앞, 반대쪽 뒤, 앞)이고 빨라지면 대각선 다리가 함께 나간다. 속도와 보폭은 흔한 집고양이를 어림한 추정이다.
import { catGeometry, legGeometry, coatMat, levelAt, LEG } from '../journey/street-animals.js';
const { sin, cos, atan2, hypot, max, min, PI } = Math;
const HIPS = [[-.027, .078, .25], [.027, .078, .75], [-.03, -.125, 0], [.03, -.125, .5]]; // [옆, 앞뒤, 박자]
export const WALK = .7, RUN = 5;
/** 발 하나: 박자 u(0~1)에서 [앞뒤로 흔든 각, 든 높이]. 디딘 동안은 몸이 가는 만큼 뒤로 밀린다 */
export function foot(u, reach) { const s = u % 1; return s < .6 ? [reach * (1 - s / .3), 0] : [reach * ((s - .6) / .2 - 1), sin((s - .6) / .4 * PI)]; }

export function createCat(T, scene, coat, at, ground, low) {
  const mat = coatMat(T), made = {}, body = new T.Mesh(undefined, mat), legs = new T.InstancedMesh(undefined, mat, 4), O = new T.Object3D();
  body.name = 'story-cat'; legs.name = 'story-cat-legs'; body.castShadow = legs.castShadow = true; legs.frustumCulled = false; O.rotation.order = 'YXZ';
  const c = { x: at.x, y: at.y, z: at.z, yaw: at.yaw || 0, v: 0, pose: 'sit', to: null, speed: WALK, height: .4, body, legs, phase: 0 }; let level = 1;
  const form = (pose, l) => made[pose + l] ||= pose === 'leg' ? legGeometry(T, coat, l) : catGeometry(T, coat, l, pose);
  const dress = () => { body.geometry = form(c.pose, level); legs.visible = c.pose !== 'sit'; if (legs.visible) legs.geometry = form('leg', level ? 1 : 0); };
  body.onBeforeRender = (r, s, cam) => {
    const e = cam.matrixWorld.elements, zoom = cam.projectionMatrix.elements[5] / 1.732 || 1, l = levelAt(hypot(e[12] - c.x, e[13] - c.y - .2, e[14] - c.z) / zoom, low?.(), level);
    if (l !== level) { level = l; dress(); }
  };
  c.go = (x, z, speed = WALK) => { c.to = { x, z }; c.speed = speed; };
  c.set = pose => { if (c.pose !== pose) { c.pose = pose; dress(); } };
  c.step = dt => {
    const q = c.to, d = q ? hypot(q.x - c.x, q.z - c.z) : 0, want = d > .06 ? min(c.speed, max(.25, d * 2.5)) : 0; if (q && !want) c.to = null;
    c.v += max(-9 * dt, min(7 * dt, want - c.v)); if (!want && c.v < .08) c.v = 0;
    const f = want ? q : c.look; if (f && hypot(f.x - c.x, f.z - c.z) > .05) { const w = atan2(f.x - c.x, f.z - c.z) - c.yaw; if (want || c.pose !== 'eat') c.yaw += atan2(sin(w), cos(w)) * min(1, dt * (want ? 7 : 2.5)); }
    if (c.v) { c.set('stand'); const s = min(c.v * dt, d || c.v * dt), a = want ? atan2(q.x - c.x, q.z - c.z) : c.yaw; c.x += sin(a) * s; c.z += cos(a) * s; const g = ground(c.x, c.z, c.y); if (Number.isFinite(g)) c.y += (g - c.y) * min(1, dt * 14); }
    else if (c.pose === 'stand') { if ((c.idle = (c.idle || 0) + dt) > .5) { c.idle = 0; c.set(c.eat ? 'eat' : 'sit'); } } else if (c.pose === 'eat' !== !!c.eat) c.set('stand');
    if (c.v) c.idle = 0;
    const run = min(1, c.v / 3), stride = .3 + .5 * run, reach = .5 * min(1, c.v / .4) * (1 + .5 * run); c.phase += c.v * dt / stride;
    const bob = c.pose === 'eat' ? .004 * sin((c.phase += dt * 2.4) * 7) : c.v ? .006 * sin(c.phase * 4 * PI) : 0;
    body.position.set(c.x, c.y + bob, c.z); body.rotation.y = c.yaw;
    if (legs.visible) {
      const sy = sin(c.yaw), cy = cos(c.yaw), eat = c.pose === 'eat';
      HIPS.forEach(([x, z, u], i) => { const [a, lift] = c.v ? foot(c.phase + u * (1 - run) + (i === 0 || i === 3 ? .5 : 0) * run, reach) : [0, 0], h = eat ? i < 2 ? .175 : .225 : LEG;
        O.position.set(c.x + cy * x + sy * z, c.y + h * .97, c.z - sy * x + cy * z); O.rotation.set(-a, c.yaw, 0); O.scale.set(1, h / LEG * (1 - .22 * lift), 1); O.updateMatrix(); legs.setMatrixAt(i, O.matrix); });
      legs.instanceMatrix.needsUpdate = true;
    }
  };
  c.free = () => { scene.remove(body, legs); for (const k in made) made[k].dispose(); legs.dispose(); mat.dispose(); };
  dress(); scene.add(body, legs); c.step(0); return c;
}
