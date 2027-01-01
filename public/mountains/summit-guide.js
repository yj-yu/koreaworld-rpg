// The map shows a surveyed peak or an approximate reference, not the
// eventual location of the terrain mesh or the stone of a marked course.
import { visitor } from '../lib/visitor.js';

const directions = ['북쪽', '북동쪽', '동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽'];
const distance = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);

// At the reference pin, or at the point where the phone considers the
// destination reached, show the final walking distance to the actual summit.
export function guideRange(p, at, x, z) {
  if (!p.listed) return false;
  const d = Math.hypot(x - at.x, z - at.z);
  return d >= 14 && (d < 30 || Math.hypot(x - p.x, z - p.z) < 30);
}

export function guideAction(K, p, current) {
  const valid = visitor(K);
  function locate() {
    if (!valid() || !K.onFoot()) return null;
    const pos = K.G().st.pos, at = current();
    if (!at || !guideRange(p, at, pos.x, pos.z)) return null;
    return { pos, at, d: distance(pos, at) };
  }
  return async () => {
    const start = locate();
    if (!start) return;
    const { pos, at, d } = start;
    const angle = Math.atan2(at.x - pos.x, pos.z - at.z);
    const direction = K.L(directions[(Math.round(angle * 4 / Math.PI) + 8) % 8]);
    K.say('등정 지점까지 {direction} 직선 {d}m예요. 걸어서 정상에 2초간 머무세요.', {
      direction, d: Math.round(d),
    });
    if (d < 25) return;
    // Loading the phone is optional. It may finish after a body change,
    // a different trip, leaving the reference point, or a recent call.
    let phone;
    try { phone = await K.G().phone?.(); } catch { return; }
    const next = locate();
    if (!next || next.d < 25 || !phone?.setNav || phone.nav || phone.trip) return;
    phone.setNav({ name: K.L('명산 등정 지점'), x: next.at.x, z: next.at.z });
  };
}
