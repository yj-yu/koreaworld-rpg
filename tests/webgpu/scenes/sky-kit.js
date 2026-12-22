// Reads the options of a ShaderMaterial out of the game source, so that a test always compares with the shipped text.
export async function shaderOf(path, marker, names = {}) {
  const code = await (await fetch(path)).text();
  for (let from = 0; ;) {
    const at = code.indexOf('ShaderMaterial(', from); if (at < 0) throw new Error(`${path}: no ShaderMaterial with ${marker}`);
    let i = from = at + 15, depth = 1, quote = '';
    for (; depth; i++) {
      const c = code[i];
      if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; } else if ('\'"`'.includes(c)) quote = c;
      else if (c === '/' && code[i + 1] === '/') i = code.indexOf('\n', i);
      else if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) depth--;
    }
    const text = code.slice(at + 15, i - 1);
    if (text.includes(marker)) return new Function(...Object.keys(names), `return (${text})`)(...Object.values(names));
  }
}
// The shipped material on the GLSL side, the class the new renderer puts in its place on the node side.
export async function material(T, gl, options) {
  return gl ? new T.ShaderMaterial(options) : new (await import('/src/webgpu/glsl-material.js')).GlslMaterial(options);
}
