// three.js 직렬화(toJSON) 제거: 게임은 장면,재질,형상을 JSON으로 내보내지 않는다(src에서 호출 0건, ObjectLoader 미사용).
// three/src 클래스의 toJSON(meta) 본문을 uuid,type만 돌려주는 한 줄로 바꿔 번들에서 뺀다. 렌더 동작은 같다.
const STUB = '\ttoJSON() {\n\n\t\treturn { uuid: this.uuid, type: this.type };\n\n\t}';
// WebGLRenderer의 픽셀 읽기,텍스처 복사는 src에서 호출 0건(2026-12-10)이라 경고만 하는 빈 함수로 바꾼다. compileAsync는 늦게 불러오는 GLB 셰이더 예열(zero-hitch warmObj)에 쓰므로 남긴다.
const RENDERER_DROP = ['copyFramebufferToTexture', 'copyTextureToTexture', 'readRenderTargetPixels', 'readRenderTargetPixelsAsync'];
function stubRenderer(code) {
  for (const name of RENDERER_DROP) {
    const m = new RegExp(`\\n\\t\\tthis\\.${name} = (async )?function \\(`).exec(code);
    if (!m) continue;
    const open = code.indexOf('{', m.index + m[0].length);
    let depth = 0, j = open;
    for (; j < code.length; j++) { const c = code[j]; if (c === '{') depth++; else if (c === '}' && !--depth) break; }
    code = code.slice(0, m.index) + `\n\t\tthis.${name} = function () { console.warn('${name} is stripped from this build (scripts/vite-three-lean.mjs)'); }` + code.slice(j + 1);
  }
  return code;
}
export function threeLeanPlugin() {
  return {
    name: 'seoul-three-lean',
    apply: 'build',
    transform(code, id) {
      if (/three[\\/]src[\\/]renderers[\\/]WebGLRenderer\.js$/.test(id)) return { code: stubRenderer(code), map: null };
      if (!/three[\\/]src[\\/]/.test(id) || /[\\/]nodes[\\/]/.test(id) || !code.includes('\ttoJSON(')) return;
      let out = '', i = 0, n = 0;
      for (;;) {
        const k = code.indexOf('\n\ttoJSON(', i);
        if (k < 0) break;
        const open = code.indexOf('{', k);
        let depth = 0, j = open;
        for (; j < code.length; j++) { const c = code[j]; if (c === '{') depth++; else if (c === '}' && !--depth) break; }
        out += code.slice(i, k + 1) + STUB; i = j + 1; n++;
      }
      if (!n) return;
      return { code: out + code.slice(i), map: null };
    },
  };
}
