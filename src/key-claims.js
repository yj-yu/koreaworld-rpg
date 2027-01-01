// 잠시 맡은 키: 여정 모듈이 어떤 자리에서만 쓰는 키(예: 물가의 Shift+K 물수제비)를 여기 등록하면 본 게임 키 처리기(main.js)가 그 키를 건너뜀.
// 모듈 쪽 capture 처리기의 stopImmediatePropagation 만으로는 window 에 바로 보낸 키를 막지 못했음: 같은 대상(window)에서는 먼저 등록된
// main.js 처리기가 먼저 불릴 수 있어 Shift+K 가 아바타 꾸미기 창도 열었음(gpu-a shots-1213-n 3절). 이 표는 등록 순서와 상관없음.
// 쓰는 쪽(public/journey 등)은 import 없이 같은 전역 Set 을 씀: (globalThis.__keyClaims ||= new Set()).add(e => ...)
export const keyClaims = () => (globalThis.__keyClaims ||= new Set());
export const claimKey = fn => {
  if (typeof fn !== 'function') return () => {};
  const set = keyClaims();
  set.add(fn);
  return () => { set.delete(fn); };
};
export const releaseKey = fn => { keyClaims().delete(fn); };
export const clearKeyClaims = () => { keyClaims().clear(); };
export const claimed = e => {
  if (!e) return false;
  for (const f of keyClaims()) { if (typeof f === 'function') { try { if (f(e)) return true; } catch {} } }
  return false;
};
