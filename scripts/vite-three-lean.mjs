// three.js 직렬화(toJSON) 제거: 게임은 장면,재질,형상을 JSON으로 내보내지 않는다(src에서 호출 0건, ObjectLoader 미사용).
// three/src 클래스의 toJSON(meta) 본문을 uuid,type만 돌려주는 한 줄로 바꿔 번들에서 뺀다. 렌더 동작은 같다.
const STUB = '\ttoJSON() {\n\n\t\treturn { uuid: this.uuid, type: this.type };\n\n\t}';
export function threeLeanPlugin() {
  return {
    name: 'seoul-three-lean',
    apply: 'build',
    transform(code, id) {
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
