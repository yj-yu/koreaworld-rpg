// node tests/webgpu-noise-table.mjs
// The noise of the ground, the roads and the walls, read from a table on WebGPU (src/webgpu/ports/noise-table.js), is the noise that the shaders
// of the game work out. If someone changes trN or gdN in one of them, the table has to follow.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { hash, NOISE, ROOM, SIDE } from '../src/webgpu/ports/noise-table.js';
import { MOST, Program } from '../src/webgpu/ports/facade-glsl.js';
import { parse as parseWall, preprocess } from '../src/webgpu/ports/facade-glsl-parse.js';
import { parse, Shader } from '../src/webgpu/ports/glsl-to-tsl.js';

const dir = 'data/shaders/streamer-shaders/', body = (text, name) => {
  const at = text.search(new RegExp(`float ${name}\\(vec2 p\\)\\s*\\{`));
  return at < 0 ? '' : text.slice(text.indexOf('{', at), text.indexOf('}', at) + 1).replace(/[\s\\]/g, '');
};
const found = {};
for (const file of fs.readdirSync(dir)) {
  const text = fs.readFileSync(dir + file, 'utf8');
  for (const name of NOISE) {
    const noise = body(text, name), number = name.replace('N', 'H');
    if (!noise) continue;
    found[name] = (found[name] || 0) + 1;
    assert.equal(noise, '{vec2i=floor(p),f=fract(p);f*=f*(3.-2.*f);vec4c=fract(fract(vec4(i,i+1.)/1024.)*vec4(130150.4,319180.8,130150.4,319180.8)),a=c.xzxz,b=c.yyww,d=a*(a+34.23)+b*(b+34.23);a=fract((a+d)*(b+d));vec2m=mix(a.xz,a.yw,f.x);returnmix(m.x,m.y,f.y);}', `${file}: ${name} is another noise now`);
    assert.equal(body(text, number), `{p=fract(mod(p,${SIDE}.)*vec2(127.1,311.7));p+=dot(p,p+34.23);returnfract(p.x*p.y);}`, `${file}: ${number} gives other numbers now`);
  }
}
assert.deepEqual(Object.keys(found).sort(), [...NOISE].sort());

// The same sums as in the shader. The first product has to be rounded to 32 bits as there, or every number is another one.
// A number close to 0 or 1 may land on the other side, so few may differ.
const f = Math.fround;
let off = 0, sum = 0;
for (let i = 0; i < 20000; i++) {
  const x = i * 7 % SIDE, y = i * 131 % SIDE, part = v => v - Math.floor(v), a = part(f(x * f(127.1))), b = part(f(y * f(311.7))), d = a * (a + 34.23) + b * (b + 34.23), h = hash(x, y);
  assert.ok(h >= 0 && h < 1); sum += h;
  if (Math.abs(h - part((a + d) * (b + d))) > .02) off++;
}
assert.ok(off < 200, `${off} of 20000 numbers differ`);
assert.ok(Math.abs(sum / 20000 - .5) < .02);

// A shader with many pictures of its own has no room for one more.
const shader = (n, gather = true) => new Shader(parse(Array.from({ length: n }, (_, i) => `uniform sampler2D t${i};`).join('') + 'float trN(vec2 p){return p.x;}float trF(vec2 p){return trN(p);}', new Map()), {}, {}, gather);
for (const [n, table] of [[ROOM - 1, true], [ROOM, false]]) {
  const s = shader(n), [f] = s.g.functions.get('trF');
  assert.equal(s.table, table);
  // A function that reads a picture cannot stay one of its own.
  assert.equal(s.isPure(f), !table);
}
// Three's WebGL 2 backend uses the same materials, and it cannot gather.
assert.equal(shader(1, false).table, false);

// The walls go through another converter. It counts only the pictures that main() really reads.
const wall = (n, gather = true) => {
  const reads = Array.from({ length: n }, (_, i) => `c+=texture2D(t${i},vec2(0.)).r;`).join('');
  return new Program(parseWall(preprocess(Array.from({ length: n + 1 }, (_, i) => `uniform sampler2D t${i};`).join('\n') + `\nfloat trN(vec2 p){return p.x;}\nfloat read(){float c=0.;${reads}return c;}\nvoid main(){float a=read()+trN(vec2(0.));}`, {}, () => false)), () => null, gather);
};
for (const [n, table] of [[MOST, true], [MOST + 1, false]]) {
  const p = wall(n);
  assert.equal(p.pictures().size, n);
  assert.equal(p.table, table);
  assert.equal(p.inlined('trN'), table);
}
assert.equal(wall(1, false).table, false);
console.log('webgpu noise table: ok');
