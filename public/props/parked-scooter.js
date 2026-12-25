// 가게 앞에 세운 배달 오토바이(추정: 일반형, 실제 차종 아님). 미터, +Z 앞, y 0 바닥
//   거리를 달리는 배달 스쿠터와 같은 그림을 옮긴 GLB 세 버전(scripts/gen-parked-scooter.mjs). 상가 앞 층(shop-fronts.js)과 배달 기사(npc/npc-places.js)가 함께 쓴다.
import { glbPart, levels, noModel, patch, tint } from './prop-dress.js';
import { keyOf } from '../interact/knock.js';
/** 플레이어가 타고 간 자리(carjack/street-bikes.js): 세워 둔 층마다 이 자리를 비워 둔다. 자리 이름은 넘어진 물건(knock.js)과 같다 */
export const bikeKey = (x, z) => keyOf(5, x, z), takenBikes = scene => scene.userData.takenBikes ||= new Set();
const REAR = -.66, FRONT = .655;                                        // 앞뒤 바퀴 축

/** 모델을 받기 전 자리만 잡는 빈 모양 */
export const scooterStub = T => new T.BoxGeometry(.001, .001, .001);
/** 도색 면(정점색 1)만 인스턴스 색으로 칠한다. 셰이더를 처음 짜기 전에 부른다 */
const PAINTED = [['color_vertex', tint('step(.985, min(color.r, min(color.g, color.b)))')]];
export const scooterPaint = mat => patch(mat, 'parked-scooter', '', PAINTED);
// 잎 색(초록이 빨강과 파랑보다 뚜렷이 큰 면)은 도장처럼 번쩍이지 않는다: 낮은 겨울 해에 잎이 하얗게 떴다(화분대 관목, ped-streets.js)
const MATT = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (vColor.g > vColor.r * 1.1 && vColor.g > vColor.b * 2.) roughnessFactor = 1.;'); };
/** 길가 소품이 함께 쓰는 도색 재질 하나(장면마다). 재질이 같은 소품은 prop-levels.js가 한 번에 그린다: 세워 둔 오토바이(street-clutter.js), 카페 바깥 자리(cafe-terraces.js), 보행 거리 화분대 관목(ped-streets.js) */
export const sharedPaint = (T, scene, wear) => scene.userData.streetPaint ||= (() => { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .1 }); patch(m, 'street-paint', '', PAINTED, MATT); return wear(m, { amount: .6, rust: false }); })();
/** 메시에 모델을 입힌다. 반환 { dispose } */
export function dressScooter(T, scene, mesh) {
  let L, dead = false, std;
  glbPart('parked-scooter').then(g => { if (dead) return g.dispose(); mesh.geometry.dispose(); mesh.geometry = std = g; mesh.boundingSphere = null; if (mesh.count) mesh.computeBoundingSphere(); L = levels(scene, mesh, () => glbPart('parked-scooter-hi'), () => glbPart('parked-scooter-far')); }).catch(noModel('parked-scooter'));
  return { dispose() { dead = true; L?.dispose(); } };
}
// Park parallel to the pavement, facing across the rider's path to the door.
// A wide height discontinuity is a curb or another level, not a steep driveway.
export function parkingPose(T, path, base, surface) {
  const a = Math.atan2(path[2] - path[0], path[3] - path[1]);
  const dx = Math.sin(a), dz = Math.cos(a);
  const x = path[0] - dx * .9, z = path[1] - dz * .9;
  const pose = new T.Matrix4().makeRotationY(a + Math.PI / 2);
  if (!surface) return pose.setPosition(x, base, z);
  const h = d => surface(x + dz * d, z - dx * d, base, .7);
  const rear = h(REAR), front = h(FRONT);
  if (Math.abs(front - rear) <= .35 && Math.abs(rear - base) < .7) {
    const slope = (front - rear) / (FRONT - REAR);
    pose.multiply(new T.Matrix4().makeRotationX(-Math.atan(slope)));
    return pose.setPosition(x, rear - REAR * slope, z);
  }
  return pose.setPosition(x, base, z);
}
