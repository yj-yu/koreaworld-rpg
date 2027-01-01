// 23차 비평: 철 따라 켜지는 거리 장식(광화문 겨울 장터, 겨울 간식 노점, 나무 전구, 서울광장 스케이트장, 청계천 등불)이
//   저마다 setInterval을 하나씩 돌렸다. 하나의 0.5초 타이머에 모으고, 확인마다 자기 주기(ms)를 지킨다.
//   하나가 던져도 나머지는 계속 돌고, 받는 쪽이 없으면 타이머를 멈춘다. 그리는 결과는 같다
const subs = new Set(), STEP = 500;
let iv = null;
function run() {
  const t = performance.now();
  for (const s of [...subs]) {
    if (t - s.at < s.ms - 60) continue;
    s.at = t;
    try { s.fn(); } catch (e) { console.warn('[season-tick]', e?.message || e); }
  }
}
export function every(ms, fn) {
  const s = { ms, fn, at: -Infinity };
  subs.add(s);
  if (!iv) { iv = setInterval(run, STEP); iv.unref?.(); }
  return () => { subs.delete(s); if (!subs.size && iv) { clearInterval(iv); iv = null; } };
}
export const tickCount = () => subs.size;
