// Math.hypot와 비트 단위로 같은 값(V8 내장과 같은 순서의 Kahan 합)을 할당 없이 낸다. 내장은 호출마다 배열을 잡아 GC를 부르고 3~4배 느리다
// 숫자 두 개가 아닌 호출(인자 셋 이상, 문자열 등)은 내장으로 넘긴다. public/lib/hyp.js와 같은 코드
const MH = Math.hypot;
export function hypot(a, b, c) {
  const n = arguments.length;
  if (n !== 2 || typeof a !== 'number' || typeof b !== 'number') return n === 3 ? MH(a, b, c) : MH.apply(Math, arguments);
  a = a < 0 ? -a : a; b = b < 0 ? -b : b;
  const an = a !== a, bn = b !== b;
  let m = 0; if (!an && a > m) m = a; if (!bn && b > m) m = b;
  if (m === Infinity) return Infinity; if (an || bn) return NaN; if (m === 0) return 0;
  let s = 0, k = 0, q = a / m, y = q * q - k, p = s + y; k = (p - s) - y; s = p;
  q = b / m; y = q * q - k; p = s + y;
  return Math.sqrt(p) * m;
}
