// 틀 글 채우기: {f}를, {c}가, {f}와, {w}로, {f}랑 처럼 쓰면 이름 끝 글자의 받침에 맞게 조사를 바꾼다. 영어 화면이면 틀 글을 먼저 사전으로 바꾼다
const JO = { '를': ['를', '을'], '을': ['를', '을'], '가': ['가', '이'], '이': ['가', '이'], '와': ['와', '과'], '과': ['와', '과'], '는': ['는', '은'], '은': ['는', '은'], '로': ['로', '으로'], '랑': ['랑', '이랑'] };
// 영어 화면에서 탈것({tr}: 지하철, 버스)은 문장 가운데면 소문자로 (A packed bus)
export const fill = (s, v) => String(globalThis.__i18n?.tr?.(s) ?? s).replace(/\{(\w+)\}(를|을|가|이|와|과|는|은|로|랑)?/g, (_, k, j, at) => {
  let x = String(v[k] ?? ''); const I = globalThis.__i18n; if (I?.on && x) { x = I.tr(x); if (k === 'tr' && at > 0) x = x.toLowerCase(); } if (!j) return x;
  const q = x.charCodeAt(x.length - 1) - 0xAC00, bat = q >= 0 && q < 11172 ? q % 28 : 0;
  return x + JO[j][bat && !(j === '로' && bat === 8) ? 1 : 0];
});
