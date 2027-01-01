// 근무 중에 플레이어가 한자리에 서서 손으로 일하는 동안(번들 밖): 걷기를 멈추고 몸이 일을 하게 한다. 경찰의 제압과 견인, 응급조치가 함께 쓴다.
import { lock } from '../life/carried.js';
const { sin, cos, atan2, min } = Math, G = () => globalThis.__game;
/** face 쪽을 보고 선다. to: 조금 옮겨 설 자리 [x, z]. now(): 흐른 시간(초). free()를 부를 때까지, 또는 다른 것이 몸을 가져갈 때까지(st.seat !== seat) */
export function hold(st, now, face, to = null) {
  const P = st.pos, y = P.y, x0 = P.x, z0 = P.z, [x, z] = to || [x0, z0], yaw = atan2(face.x - x, face.z - z), t0 = now();
  const seat = () => { const u = to ? min(1, (now() - t0) / .4) : 1; P.set(x0 + (x - x0) * u, y, z0 + (z - z0) * u); st.yaw = yaw; st.vy = 0; st.onGround = true; G()?.velVec?.set(0, 0, 0); const b = G()?.getPerson?.(); if (b) { b.position.copy(P); b.rotation.set(0, yaw, 0); b.visible = true; } return true; };
  st.seat = seat; lock('subdue');
  return { seat, yaw, x, z, at: (r = .68) => [x + sin(yaw) * r, z + cos(yaw) * r], do(name, arg) { seat.doing = name ? { do: name, still: true, arg } : null; }, free() { if (st.seat === seat) st.seat = null; lock('subdue', false); } };
}
