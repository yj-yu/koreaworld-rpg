// three.js 내부 경고,오류 문장(warn, error, warnOnce 첫 인자 문자열)을 앞의 클래스 이름("WebGLRenderer:")이나 앞 18자만 남기고 줄인다.
// 경고 자체와 뒤따르는 값은 그대로 나오므로 디버깅 단서는 남고, 번들 gzip은 줄어든다 (400KB JS 가드 여유 확보).
const RE = /\b(warn|error|warnOnce)\(\s*(['`])([A-Za-z0-9_.]+:|[^'`\\$]{18})[^'`\\$]{12,}\2/g;
export function threeQuietPlugin() {
  return {
    name: 'seoul-three-quiet',
    apply: 'build',
    transform(code, id) {
      if (!/[\\/]node_modules[\\/]three[\\/]/.test(id) || !/\b(warn|error|warnOnce)\(/.test(code)) return null;
      const out = code.replace(RE, (m, f, q, head) => `${f}(${q}${head}${q}`);
      return out === code ? null : { code: out, map: null };
    },
  };
}
