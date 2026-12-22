// 한 메시의 멀리(0), 일반(1), 디테일(2) 모양을 함께 묶는다. 일반이 원본이고 나머지는 처음 필요할 때 한 번 만든다.
const kin = new WeakMap(); // 일반 버전 → [멀리, 일반, 디테일]
export const baseOf = mesh => mesh.geometry.userData.base || mesh.geometry;

/** tier 의 모양으로 바꾼다. make(base) 가 null 이면 일반을 그대로 쓴다. 어느 버전을 dispose 해도 세 버전이 함께 놓인다 */
export function show(mesh, tier, make) {
  const base = baseOf(mesh);
  let set = kin.get(base);
  if (!set) {
    kin.set(base, set = [null, base, null]);
    base.addEventListener('dispose', () => { for (const k of [0, 2]) { const g = set[k]; set[k] = null; g?.dispose(); } });
  }
  if (!set[tier]) {
    const g = make(base);
    if (!g) tier = 1;
    else {
      set[tier] = g; g.userData.base = base;
      g.addEventListener('dispose', () => { if (set[tier] === g) { set[tier] = null; base.dispose(); } });
    }
  }
  if (mesh.geometry !== set[tier]) mesh.geometry = set[tier];
  return set[tier];
}
