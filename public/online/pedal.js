// 다른 플레이어가 탄 따릉이 (번들 밖 모듈, univ-online.js가 처음 볼 때 한 번 받는다).
// 자전거와 타는 자세는 휴대폰으로 빌린 내 자전거(phone/phone.js)와 같은 원본이다. 바퀴와 페달은 지나온 거리만큼 돈다.
import { FIT, bikeGeometry, bikeMaterial, bikesShaped, detailed } from '../traffic-ext/bicycle.js';
import { fitCyclist } from '../traffic-ext/cycle-rider.js';

const F = FIT.share, TURN = 2 * Math.PI;
export function createPedals({ THREE, scene }) {
  let shape = null; const ready = (async () => { const level = detailed(scene) ? 'detail' : 'plain'; await bikesShaped('share', level); shape = bikeGeometry(THREE, 'share', level); })().catch(e => console.warn('[bike]', e));
  function off(e) {
    const b = e.bike; if (!b) return; e.bike = null;
    b.pose?.release(); b.mesh.removeFromParent(); b.mesh.material.dispose();
  }
  return {
    ready, off,
    /** Call after the body has been stepped. far: metres ridden since the last frame */
    step(e, far) {
      if (!shape) return; let b = e.bike;
      if (!b) { const turn = { value: [0, 0] }; b = e.bike = { turn, rolled: 0, w: null, pose: null, mesh: new THREE.Mesh(shape, bikeMaterial(THREE, 'share', turn)) }; e.root.add(b.mesh); }
      b.mesh.rotation.y = e.yaw; b.rolled = (b.rolled + Math.min(far, 3) / F.R) % (TURN * F.ratio); b.turn.value[0] = b.rolled; b.turn.value[1] = b.rolled / F.ratio;
      const w = e.av?.obj; if (b.w !== w) { b.pose?.release(); b.w = w; b.pose = w && fitCyclist(THREE, w, F) || null; }
      if (b.pose) { e.av.still?.(); b.pose(b.turn.value[1]); w.userData.settle?.(); }
    },
  };
}
