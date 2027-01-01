// Builds TSL nodes from the game's GLSL. Hand copies of the 40 kB wall shader would drift from the source, so
// the shipped text stays the only one and this file walks its syntax tree.
import * as TSL from 'three/tsl';
import { DataArrayTexture, DataTexture, Matrix3, Matrix4, UniformArrayNode, Vector2, Vector3, Vector4 } from 'three/webgpu';
import { pixelStep } from '../light/pixel.js';
import { walk } from './facade-glsl-parse.js';
import { asksMaterial } from '../still.js';
import { noise, NOISE } from './noise-table.js';

const { Fn, If, Loop, Break, Continue, Discard, attribute, float, int, uint, bool, renderGroup, property, select, texture, textureSize, uniform, varyingProperty } = TSL;

const SIZE = { bool: 1, int: 1, uint: 1, float: 1, vec2: 2, vec3: 3, vec4: 4, ivec2: 2, ivec3: 3, ivec4: 4, uvec2: 2, uvec3: 3, uvec4: 4, bvec2: 2, bvec3: 3, bvec4: 4, mat2: 2, mat3: 3, mat4: 4 };
const isMat = t => /^mat/.test(t), isSampler = t => /sampler/.test(t);
const baseOf = t => t.startsWith('i') ? 'int' : t.startsWith('u') ? 'uint' : t.startsWith('b') ? 'bool' : 'float';
const vecOf = (base, n) => n === 1 ? base : ({ int: 'i', uint: 'u', bool: 'b', float: '' })[base] + 'vec' + n;
const scalar = { float, int, uint, bool };

// A value is { t: GLSL type, n: node }. lit holds a number known now, f the fields of a struct.
const lit = (t, v) => ({ t, lit: v });
const N = v => v.n ||= scalar[v.t]?.(v.lit) ?? missing(v.t);
const missing = type => { throw Error('GLSL: a ' + type + ' without a value'); };
const as = (v, t) => {
  if (v.t === t) return v;
  if (v.t === 'one') return lit(baseOf(t), 1);
  if (v.lit !== undefined && SIZE[t] === 1) return lit(t, t === 'bool' ? !!v.lit : t === 'float' ? +v.lit : Math.trunc(+v.lit));
  return { t, n: TSL[t](N(v)) };
};
const wide = (v, t) => SIZE[v.t] === 1 && SIZE[t] > 1 ? { t, n: TSL[t](N(v)) } : v;

const OPS = { '+': 'add', '-': 'sub', '*': 'mul', '/': 'div', '%': 'mod', '==': 'equal', '!=': 'notEqual', '<': 'lessThan', '>': 'greaterThan', '<=': 'lessThanEqual', '>=': 'greaterThanEqual', '&&': 'and', '||': 'or', '^^': 'xor', '&': 'bitAnd', '|': 'bitOr', '^': 'bitXor', '<<': 'shiftLeft', '>>': 'shiftRight' };
const FOLD = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b };
const BOOL = new Set(['==', '!=', '<', '>', '<=', '>=', '&&', '||', '^^']);

function binary(op, a, b) {
  if (b.t === 'one') b = lit(baseOf(a.t), 1);
  if (a.lit !== undefined && b.lit !== undefined && a.t === 'float' && FOLD[op]) return lit('float', FOLD[op](a.lit, b.lit));
  const call = t => ({ t, n: N(a)[OPS[op]](N(b)) });
  if (BOOL.has(op)) {
    if (SIZE[a.t] === 1) return call('bool');
    // GLSL compares whole vectors with == and !=.
    const same = TSL.all(N(a).equal(N(b)));
    return { t: 'bool', n: op === '==' ? same : same.not() };
  }
  if (isMat(a.t) || isMat(b.t)) return call(op === '*' && isMat(a.t) !== isMat(b.t) && SIZE[a.t] > 1 && SIZE[b.t] > 1 ? 'vec' + SIZE[isMat(a.t) ? a.t : b.t] : isMat(a.t) ? a.t : b.t);
  const t = SIZE[a.t] >= SIZE[b.t] ? a.t : b.t;
  return call(t);
}

const LIKE_FIRST = new Set('radians degrees sin cos tan asin acos atan sinh cosh tanh exp log exp2 log2 sqrt abs sign floor ceil round trunc fract normalize dFdx dFdy fwidth min max clamp mix step smoothstep pow mod reflect refract cross'.split(' '));
const RENAME = { inversesqrt: 'inverseSqrt', dFdxCoarse: 'dFdx', texture2D: 'texture', textureLodEXT: 'textureLod', texture2DLodEXT: 'textureLod', textureGradEXT: 'textureGrad', texture2DGradEXT: 'textureGrad' };
// Steps from pixel to pixel are measured in finished pixels, see light/pixel.js. The name cannot stand in GLSL text.
const SLOPE = /^(dFd[xy]|fwidth)/, STEP = 'pixel step';
const COMPARE = new Set(['lessThan', 'lessThanEqual', 'greaterThan', 'greaterThanEqual', 'equal', 'notEqual']);
const TEXTURE = new Set(['texture', 'textureLod', 'textureGrad', 'textureSize', 'texelFetch']);

function builtin(name, a) {
  name = RENAME[name] || name;
  if (TEXTURE.has(name)) return sample(name, a);
  if (name === 'inverseSqrt') return { t: a[0].t, n: TSL.inverseSqrt(N(a[0])) };
  if (name === 'floatBitsToInt') return { t: 'int', n: TSL.floatBitsToInt(N(a[0])) };
  if (LIKE_FIRST.has(name)) {
    const t = a.reduce((t, v) => SIZE[v.t] > SIZE[t] ? v.t : t, a[0].t);
    // WGSL rejects a constant range that runs backwards. GLSL drivers simply compute it.
    if (name === 'smoothstep' && a[0].lit >= a[1].lit) {
      const u = N(wide(a[2], t)).sub(a[0].lit).div(a[1].lit - a[0].lit).clamp(0, 1).toConst();
      return { t, n: u.mul(u).mul(float(3).sub(u.mul(2))) };
    }
    return { t, n: TSL[name](...a.map((v, i) => name === 'refract' && i === 2 ? N(v) : N(wide(v, t)))) };
  }
  if (name === 'dot' || name === 'length' || name === 'distance' || name === 'determinant') return { t: 'float', n: TSL[name](...a.map(N)) };
  if (name === 'transpose' || name === 'inverse') return { t: a[0].t, n: TSL[name](N(a[0])) };
  if (COMPARE.has(name)) return { t: 'bvec' + SIZE[a[0].t], n: N(a[0])[name](N(a[1])) };
  if (name === 'any' || name === 'all') return { t: 'bool', n: TSL[name](N(a[0])) };
  if (name === 'not') return { t: a[0].t, n: N(a[0]).not() };
  if (name === 'matrixCompMult') throw new Error('GLSL: matrixCompMult');
  return null;
}

function sample(name, [s, uv, x, y]) {
  if (name === 'textureSize') return { t: 'ivec2', n: TSL.ivec2(textureSize(s.n, N(uv))) };
  // A depth texture gives one number.
  if (name === 'texelFetch') { const n = s.n.load(N(uv)).level(N(x)); return { t: 'vec4', n: s.n.value?.isDepthTexture ? TSL.vec4(n, 0, 0, 1) : n }; }
  const layered = s.t === 'sampler2DArray', at = layered ? N(uv).toConst() : N(uv);
  let n = s.n.sample(layered ? at.xy : at);
  n.updateMatrix = false; // the GLSL has already applied the repeat of the texture
  if (layered) n = n.depth(int(at.z.add(.5)));
  if (name === 'textureLod') n = n.level(N(as(x, 'float')));
  else if (name === 'textureGrad') n = n.grad(N(x), N(y));
  else if (x) n = n.bias(N(x));
  return { t: 'vec4', n };
}

function construct(t, a) {
  if (SIZE[t] === 1) return a[0].t === t ? a[0] : SIZE[a[0].t] > 1 ? as({ t: baseOf(a[0].t), n: N(a[0]).x }, t) : as(a[0], t);
  if (isMat(t)) {
    const n = SIZE[t];
    if (a.length === 1 && isMat(a[0].t)) return { t, n: a[0].t === t ? N(a[0]) : TSL[t](N(a[0])) };
    if (a.length === 1) return construct(t, Array.from({ length: n * n }, (_, i) => i % (n + 1) ? lit('float', 0) : a[0]));
    // GLSL lists columns. TSL reads bare numbers by row, so always pass column vectors.
    const cols = a.length === n ? a.map(N) : Array.from({ length: n }, (_, c) => N(construct('vec' + n, a.slice(c * n, c * n + n))));
    return { t, n: TSL[t](...cols) };
  }
  const base = baseOf(t);
  if (a.length === 1) {
    if (a[0].t === t) return a[0];
    if (SIZE[a[0].t] > SIZE[t]) return as({ t: vecOf(baseOf(a[0].t), SIZE[t]), n: N(a[0])['xyzw'.slice(0, SIZE[t])] }, t);
  }
  return { t, n: TSL[t](...a.map(v => N(SIZE[v.t] === 1 ? as(v, base) : as(v, vecOf(base, SIZE[v.t]))))) };
}

const field = (v, f) => {
  if (v.f) return v.f[f];
  const s = f.replace(/[rgba]/g, c => 'xyzw'['rgba'.indexOf(c)]).replace(/[stpq]/g, c => 'xyzw'['stpq'.indexOf(c)]);
  return { t: vecOf(baseOf(v.t), s.length), n: N(v)[s] };
};

// ---- Uniforms ----
// Uniform objects of the game stay live: the node asks them again on every render. One node per object, so all
// tiles and materials share one upload.
const live = new WeakMap(), empty2D = new DataTexture(new Uint8Array(4), 1, 1), emptyArray = new DataArrayTexture(new Uint8Array(4), 1, 1, 1);
empty2D.needsUpdate = emptyArray.needsUpdate = true;
const HOLD = { vec2: Vector2, vec3: Vector3, vec4: Vector4, mat3: Matrix3, mat4: Matrix4 };
function copyInto(h, v) {
  if (v == null) return h;
  if (h.isMatrix3 || h.isMatrix4) h.isMatrix3 && v.isMatrix4 ? h.setFromMatrix4(v) : v.elements ? h.copy(v) : h.fromArray(v);
  else if (v.isColor) h.set(v.r, v.g, v.b);
  else if (v.isQuaternion) h.set(v.x, v.y, v.z, v.w);
  else if (v.length >= 0) h.fromArray(v);
  else h.copy(v);
  return h;
}
const flat = v => v?.toArray ? v.toArray() : v;
// source is { value }. A size makes it an array.
export function uniformValue(t, source, size) {
  let made = live.get(source);
  if (!made) live.set(source, made = {});
  const key = t + (size || '');
  return made[key] ||= makeUniform(t, () => source.value, size, true);
}
// Two materials with one program but uniforms of their own, such as merged landmark parts, share the built
// shader. read(material) then asks the material being drawn, once per object.
export const uniformOf = (t, material, read, size) => makeUniform(t, frame => read(frame?.material || material), size, false);

function makeUniform(t, read, size, shared) {
  const on = (n, f) => shared ? n.onRenderUpdate(f) : asksMaterial(n.onObjectUpdate(f), m => isSampler(t) ? f({ material: m }) : read({ material: m })), group = n => shared ? n.setGroup(renderGroup) : n;
  if (isSampler(t)) {
    // A stand-in of its own: Three takes two nodes that hold the same texture for one uniform, also later.
    const none = (t === 'sampler2DArray' ? emptyArray : empty2D).clone(), get = frame => { const v = read(frame); return v?.isTexture ? v : none; };
    return { t, n: on(texture(get()), get) };
  }
  if (size) {
    // A matrix takes one vec4 per column, because array elements are padded to four numbers.
    const cols = isMat(t) ? SIZE[t] : 1, width = SIZE[t], cells = Array.from({ length: size * cols }, () => new Vector4());
    const fill = frame => {
      const v = read(frame) || [], nested = typeof v[0] !== 'number';
      for (let i = 0; i < size; i++) {
        const own = nested ? flat(v[i]) : null;
        for (let c = 0; c < cols; c++) for (let k = 0; k < width; k++) {
          const at = c * width + k;
          cells[i * cols + c].setComponent(k, (nested ? typeof own === 'number' ? own : own?.[at] : v[i * cols * width + at]) || 0);
        }
      }
    };
    fill();
    const n = on(group(new UniformArrayNode(cells, isMat(t) ? 'vec4' : vecOf(baseOf(t), 4))), fill), part = 'xyzw'.slice(0, width);
    return { t, size, item: i => {
      const cell = c => { const v = n.element(cols === 1 ? N(i) : N(i).mul(cols).add(c)); return width === 4 ? v : v[part]; };
      return { t, n: cols > 1 ? TSL[t](...Array.from({ length: cols }, (_, c) => cell(c))) : cell(0) };
    } };
  }
  if (HOLD[t]) {
    const hold = copyInto(new HOLD[t](), read());
    return { t, n: on(group(uniform(hold, t)), frame => copyInto(hold, read(frame))) };
  }
  const n = on(group(uniform(+read() || 0, 'float')), frame => +read(frame) || 0);
  return t === 'float' ? { t, n } : { t, n: t === 'bool' ? n.greaterThan(.5) : TSL[t](n) };
}

// ---- Program ----
const returns = list => list.some(s => { let r = false; walk(s, x => { r ||= x.k === 'return'; }); return r; });
// True when every path through the list ends in a return.
const leaves = list => { const s = list.at(-1); return !!s && (s.k === 'return' || s.k === 'block' && leaves(s.body) || s.k === 'if' && s.b.length > 0 && leaves(s.a) && leaves(s.b)); };
// Names of functions and counters come from their text. With a running number the same wall got another shader text, and with it
// another shader, each time it was built.
const named = new WeakMap();
function nameOf(node, text) {
  let n = named.get(node);
  if (n === undefined) {
    let a = 0x811c9dc5, b = 0x1505;
    for (const c of JSON.stringify(text)) { const k = c.charCodeAt(0); a = Math.imul(a ^ k, 0x01000193); b = Math.imul(b, 33) + k | 0; }
    named.set(node, n = (a >>> 0).toString(36) + (b >>> 0).toString(36));
  }
  return n;
}

// A shader may read 16 pictures, and those for shadows, sky and light come on top of its own. The wall names 10. With more there
// is no room for the table of the noise.
export const MOST = 10;
export class Program {
  // names(name) supplies what the renderer owns: attributes, matrices, varyings, material values.
  // gather: whether the card can read four texels at once (WebGPU, not WebGL 2).
  constructor(tree, names, gather = false) {
    this.tree = tree;
    this.names = names;
    this.root = new Map([[STEP, { t: 'float', n: pixelStep }]]);
    this.vars = new Map(tree.globals.map(g => [g.n, g]));
    this.functions = new Map(); // compiled ones
    this.table = gather && this.pictures().size <= MOST;
  }

  // The names of the pictures that main() reads, also through the functions it calls.
  pictures() {
    const { functions } = this.tree, found = new Set(), seen = new Set(['main']);
    for (const n of seen) for (const f of functions.get(n) || []) walk(f.body, x => {
      if (x.k === 'call') seen.add(x.n);
      if (x.k === 'id' && isSampler(this.vars.get(x.n)?.t || '')) found.add(x.n);
    });
    return found;
  }

  // ---- names ----
  global(n) {
    if (this.root.has(n)) return this.root.get(n);
    const g = this.vars.get(n);
    let v = g?.kind === 'global' ? null : this.names(n, g);
    if (!v && g) {
      if (g.kind === 'varying' && g.array) v = this.varyings(g);
      else if (g.kind === 'varying') v = { t: g.t, n: varyingProperty(g.t, 'kg_' + n), set: true };
      else if (g.kind === 'attribute') v = { t: g.t, n: attribute(g.n, g.t) };
      else if (g.kind === 'global') v = { t: g.t, n: property(g.t, 'kgv_' + n), plain: true };
      else if (g.kind === 'const') v = g.array ? this.list(g) : as(this.value(g.init, this.root), g.t);
      else throw new Error(`GLSL: no value for ${g.kind} ${n}`);
    }
    if (!v) throw new Error('GLSL: unknown name ' + n);
    this.root.set(n, v);
    return v;
  }
  find(scope, n) {
    for (let s = scope; s; s = s.up) if (s.has(n)) return s.get(n);
    return this.global(n);
  }
  scope(up) { const s = new Map(); s.up = up; return s; }

  // ---- expressions ----
  value(e, scope) {
    switch (e.k) {
      case 'num': return e.t === 'one' ? { t: 'one', lit: 1 } : lit(e.t, e.v);
      case 'id': return this.find(scope, e.n);
      case 'dot': return field(this.value(e.o, scope), e.f);
      case 'at': return this.item(this.value(e.o, scope), this.value(e.i, scope));
      case 'un': {
        const a = this.value(e.a, scope);
        if (e.op === '!') return { t: a.t, n: N(a).not() };
        if (e.op === '~') return { t: a.t, n: N(a).bitNot() };
        return a.lit !== undefined ? lit(a.t, -a.lit) : { t: a.t, n: N(a).negate() };
      }
      case 'bin': return binary(e.op, this.value(e.a, scope), this.value(e.b, scope));
      case 'comma': this.value(e.a, scope); return this.value(e.b, scope);
      case 'set': return this.assign(e, scope);
      case 'array': return this.list({ t: e.t, init: e }, scope);
      case 'pick': return this.pick(e, scope);
      case 'call': return this.call(e, scope);
    }
    throw new Error('GLSL: expression ' + e.k);
  }
  item(v, i) {
    if (v.item) return v.item(i);
    if (isMat(v.t)) return { t: 'vec' + SIZE[v.t], n: N(v).element(N(i)) };
    if (i.lit !== undefined) return field(v, 'xyzw'[i.lit]);
    return { t: baseOf(v.t), n: N(v).element(N(i)) };
  }
  // A constant table, read by halving: one test per entry would nest deeper than WGSL allows.
  list(g, scope = this.root) {
    const items = g.init.args.map(a => this.value(a, scope));
    const find = (i, from, to) => {
      if (to - from === 1) return N(items[from]);
      const mid = (from + to) >> 1;
      return select(i.lessThan(mid), find(i, from, mid), find(i, mid, to));
    };
    return { t: g.t, size: items.length, item: i => i.lit !== undefined ? items[i.lit] : { t: g.t, n: find(N(i), 0, items.length) } };
  }
  // GLSL evaluates one side only. Sides that need statements of their own become a real branch.
  pick(e, scope) {
    let busy = false;
    walk([e.a, e.b], x => { busy ||= x.k === 'call' && (TEXTURE.has(RENAME[x.n] || x.n) || this.inlined(x.n)); });
    const c = this.value(e.c, scope);
    if (c.lit !== undefined) return this.value(c.lit ? e.a : e.b, scope);
    if (!busy) {
      // A lookup written as a?1:b?2:... can be hundreds long. WGSL allows 127 nested blocks, so long ones are
      // read from the last answer to the first.
      const chain = [];
      let end = e;
      for (; end.k === 'pick'; end = end.b) chain.push(end);
      if (chain.length > 8) {
        const out = this.fresh(this.typeOf(e, scope), this.value(end, scope));
        for (const s of chain.reverse()) If(N(this.value(s.c, scope)), () => { out.n.assign(N(this.value(s.a, scope))); });
        return out;
      }
      const a = this.value(e.a, scope), b = this.value(e.b, scope);
      return { t: a.t, n: select(N(c), N(a), N(b)) };
    }
    const t = this.typeOf(e.a, scope), out = this.fresh(t);
    If(N(c), () => { out.n.assign(N(this.value(e.a, scope))); }).Else(() => { out.n.assign(N(this.value(e.b, scope))); });
    return out;
  }
  typeOf(e, scope) {
    if (e.k === 'pick') return this.typeOf(e.a, scope);
    if (e.k === 'call' && this.tree.functions.has(e.n)) return this.tree.functions.get(e.n)[0].t;
    if (e.k === 'call' && SIZE[e.n]) return e.n;
    if (e.k === 'dot') { const o = this.typeOf(e.o, scope); return this.tree.structs.has(o) ? this.tree.structs.get(o).find(([n]) => n === e.f)[1] : vecOf(baseOf(o), e.f.length); }
    if (e.k === 'bin') { const a = this.typeOf(e.a, scope), b = this.typeOf(e.b, scope); return SIZE[a] >= SIZE[b] ? a : b; }
    if (e.k === 'call' && TEXTURE.has(RENAME[e.n] || e.n)) return 'vec4';
    if (e.k === 'call') return e.args.map(a => this.typeOf(a, scope)).reduce((t, x) => SIZE[x] > SIZE[t] ? x : t);
    return this.value(e, scope).t;
  }
  assign(e, scope) {
    const l = this.value(e.l, scope);
    let r = this.value(e.r, scope);
    const before = e.post ? { t: l.t, n: N(l).toConst() } : null;
    if (e.op) r = binary(e.op, l, r);
    if (l.f) { for (const k in l.f) l.f[k].n.assign(N(r.f[k])); return l; }
    if (l.drop) return l;
    l.n.assign(N(wide(as2(r, l.t), l.t)));
    return before || l;
  }
  fresh(t, v) {
    if (this.tree.structs.has(t)) return { t, f: Object.fromEntries(this.tree.structs.get(t).map(([n, ft]) => [n, this.fresh(ft, v?.f[n])])) };
    const start = v ? N(wide(as2(v, t), t)) : isMat(t) ? N(construct(t, [lit('float', 0)])) : SIZE[t] === 1 ? scalar[t](0) : TSL[t](0);
    return { t, n: start.toVar() };
  }

  // The stages pass no arrays. Each entry travels on its own, so the index has to be a number known now.
  varyings(g) {
    const items = Array.from({ length: this.value(g.size, this.root).lit }, (_, i) => ({ t: g.t, n: varyingProperty(g.t, `kg_${g.n}_${i}`), set: true }));
    return { t: g.t, size: items.length, entries: true, item: i => { if (i.lit === undefined) throw new Error('GLSL: index of varying ' + g.n); return items[i.lit]; } };
  }
  // Globals that start with a value get it at the top of main().
  begin() {
    for (const g of this.tree.globals) if (g.kind === 'global' && g.init) { const v = this.global(g.n); v.n.assign(N(wide(as2(this.value(g.init, this.root), g.t), g.t))); }
  }

  // ---- functions ----
  // A function that reads a texture, writes a parameter, global or varying, or returns a struct is expanded where it is called:
  // what it uses travels as parameters, and WGSL lets none be written.
  inlined(n, busy = new Set()) {
    const all = this.tree.functions.get(n);
    if (!all || busy.has(n)) return false;
    if (this.table && NOISE.has(n)) return true;
    return all.some(f => f.inline ??= f.t === 'void' || this.tree.structs.has(f.t) || f.params.some(p => p.out || isSampler(p.t) || this.tree.structs.has(p.t))
      || this.uses(f).some(g => g.size || isSampler(g.v.t) || g.v.plain && reassigned(f.body).has(g.n) || g.v.set && writes(f.body).has(g.n)) || this.calls(f).some(c => TEXTURE.has(RENAME[c] || c) || this.inlined(c, new Set([...busy, n]))));
  }
  calls(f) { const s = new Set(); walk(f.body, x => { if (x.k === 'call') s.add(x.n); }); return [...s]; }
  // Uniforms and varyings a function reads, also through the functions it calls.
  uses(f) {
    if (f.uses) return f.uses;
    f.uses = [];
    const own = new Set(f.params.map(p => p.n)), found = new Map();
    walk(f.body, x => { if (x.k === 'let') for (const v of x.vars) own.add(v.n); });
    walk(f.body, x => {
      if (x.k === 'id' && !own.has(x.n)) { const v = this.global(x.n); if (v.lit === undefined && this.vars.get(x.n)?.kind !== 'const') found.set(x.n, { n: x.n, v, size: v.size }); }
      if (x.k === 'call' && SLOPE.test(x.n)) found.set(STEP, { n: STEP, v: this.root.get(STEP) });
      if (x.k === 'call') for (const g of this.tree.functions.get(x.n) || []) if (g !== f) for (const u of this.uses(g)) found.set(u.n, u);
    });
    return f.uses = [...found.values()];
  }
  call(e, scope) {
    const args = e.args.map(a => this.value(a, scope));
    if (this.tree.structs.has(e.n)) return { t: e.n, f: Object.fromEntries(this.tree.structs.get(e.n).map(([n, t], i) => [n, wide(as2(args[i], t), t)])) };
    if (SIZE[e.n]) return construct(e.n, args);
    const all = this.tree.functions.get(e.n);
    if (!all) { const v = builtin(e.n, args) || this.names(e.n + '()', null, args); if (v) return SLOPE.test(e.n) ? { t: v.t, n: v.n.mul(N(this.find(scope, STEP))) } : v; throw new Error('GLSL: unknown function ' + e.n); }
    if (this.table && NOISE.has(e.n)) return { t: 'float', n: noise(N(wide(as2(args[0], 'vec2'), 'vec2'))).toVar() };
    const f = all.find(g => g.params.length === args.length && g.params.every((p, i) => p.t === args[i].t)) || all.find(g => g.params.length === args.length);
    if (this.inlined(e.n)) return this.expand(f, args);
    const make = f.made ||= this.compile(f);
    return { t: f.t, n: make(...f.params.map((p, i) => N(wide(as2(args[i], p.t), p.t))), ...this.uses(f).map(g => N(this.find(scope, g.n)))) };
  }
  // The text of a shared function is cached, so its uniforms and varyings travel as extra parameters.
  compile(f) {
    const extra = this.uses(f), changed = reassigned(f.body);
    return Fn(([...list]) => {
      const top = this.scope(null);
      f.params.forEach((p, i) => top.set(p.n, changed.has(p.n) ? { t: p.t, n: list[i].toVar() } : { t: p.t, n: list[i] }));
      extra.forEach((g, i) => top.set(g.n, { t: g.v.t, n: list[f.params.length + i] }));
      return N(this.body(f, top));
    }, { name: `kg_${f.n}_${nameOf(f, [f.t, f.params, f.body])}`, type: f.t, inputs: [...f.params.map((p, i) => ({ name: 'p' + i, type: p.t })), ...extra.map((g, i) => ({ name: 'g' + i, type: g.v.t }))] });
  }
  expand(f, args) {
    const top = this.scope(null), changed = reassigned(f.body);
    f.params.forEach((p, i) => {
      const v = args[i];
      top.set(p.n, p.out || isSampler(p.t) || v.lit !== undefined && v.t === p.t && !changed.has(p.n) ? v : v.f ? v : changed.has(p.n) ? this.fresh(p.t, v) : { t: p.t, n: N(wide(as2(v, p.t), p.t)).toConst() });
    });
    return this.body(f, top);
  }
  body(f, scope) {
    const last = f.body.at(-1);
    if (last?.k === 'return' && !returns(f.body.slice(0, -1))) {
      this.run(f.body.slice(0, -1), scope);
      const v = wide(as2(this.value(last.v, scope), f.t), f.t);
      return v;
    }
    const out = f.t === 'void' ? null : this.fresh(f.t);
    this.run(f.body, scope, { out, t: f.t });
    return out || { t: 'void' };
  }

  // ---- statements ----
  // Returns inside a branch become nested branches, because an expanded function cannot leave the shader.
  run(list, scope, ret = null) {
    for (let i = 0; i < list.length; i++) {
      const s = list[i], rest = list.slice(i + 1);
      switch (s.k) {
        case 'let': for (const v of s.vars) this.declare(s, v, scope); break;
        case 'do': this.value(s.e, scope); break;
        case 'block':
          if (ret && returns(s.body)) { this.run([...s.body, ...rest], this.scope(scope), ret); return; }
          this.run(s.body, this.scope(scope), ret); break;
        case 'if': {
          const c = this.value(s.c, scope), leave = ret && returns([s]);
          if (!leave) {
            if (c.lit !== undefined) { this.run(c.lit ? s.a : s.b, this.scope(scope), ret); break; }
            const made = If(N(c), () => this.run(s.a, this.scope(scope), ret));
            if (s.b.length) made.Else(() => this.run(s.b, this.scope(scope), ret));
            break;
          }
          if (leaves(s.a) || leaves(s.b) || !rest.length) {
            const a = leaves(s.a) ? s.a : [...s.a, ...rest], b = leaves(s.b) ? s.b : [...s.b, ...rest];
            const made = If(N(c), () => this.run(a, this.scope(scope), ret));
            if (b.length) made.Else(() => this.run(b, this.scope(scope), ret));
            return;
          }
          const done = ret.done || this.fresh('bool'), inner = { ...ret, done };
          If(N(c), () => this.run(s.a, this.scope(scope), inner)).Else(() => this.run(s.b, this.scope(scope), inner));
          If(done.n.not(), () => this.run(rest, this.scope(scope), inner));
          return;
        }
        case 'for': {
          if (ret && returns(s.body)) {
            const done = ret.done || this.fresh('bool');
            this.loop(s, scope, { ...ret, done, loop: true });
            If(done.n.not(), () => this.run(rest, this.scope(scope), { ...ret, done }));
            return;
          }
          this.loop(s, scope, null); break;
        }
        case 'return':
          if (s.v) { const v = this.value(s.v, scope); if (ret.out.f) for (const k in ret.out.f) ret.out.f[k].n.assign(N(v.f[k])); else ret.out.n.assign(N(wide(as2(v, ret.t), ret.t))); }
          ret?.done?.n.assign(true);
          if (ret?.loop) Break();
          return;
        case 'discard': Discard(); break;
        case 'break': Break(); return;
        case 'continue': Continue(); return;
        case 'part': break;
        default: throw new Error('GLSL: statement ' + s.k);
      }
    }
  }
  declare(s, v, scope) {
    if (v.array) { scope.set(v.n, this.list({ t: s.t, init: v.init }, scope)); return; }
    const init = v.init && this.value(v.init, scope);
    if (s.constant && init.lit !== undefined) { scope.set(v.n, as(init, s.t)); return; }
    scope.set(v.n, this.fresh(s.t, init));
  }
  loop(s, scope, ret) {
    const top = this.scope(scope), i = s.init?.k === 'let' && s.init.vars.length === 1 && s.init.vars[0], c = s.c, step = s.step;
    const simple = i && c?.k === 'bin' && c.a.k === 'id' && c.a.n === i.n && step?.k === 'set' && step.l.n === i.n && (step.op === '+' || step.op === '-') && !reassigned(s.body).has(i.n);
    // Entries of a varying array can only be reached by number: write such a loop out.
    if (simple && c.op === '<' && step.op === '+') {
      let listed = false;
      walk(s.body, x => { listed ||= x.k === 'at' && x.o.k === 'id' && this.vars.get(x.o.n)?.kind === 'varying'; });
      const from = this.value(i.init, scope).lit, to = this.value(c.b, scope).lit;
      if (listed && from !== undefined && to !== undefined) {
        for (let k = from; k < to; k++) { const turn = this.scope(top); turn.set(i.n, lit(s.init.t, k)); this.run(s.body, this.scope(turn), ret); }
        return;
      }
    }
    if (simple) {
      const read = e => N(as2(this.value(e, scope), s.init.t)), by = this.value(step.r, scope), name = 'kg_i' + nameOf(s, s);
      Loop({ name, type: s.init.t, start: read(i.init), end: read(c.b), condition: c.op, update: `${step.op}= ${by.t === 'one' ? 1 : by.lit}${s.init.t === 'uint' ? 'u' : s.init.t === 'float' ? '.' : ''}` }, inputs => {
        top.set(i.n, { t: s.init.t, n: inputs[name] });
        this.run(s.body, this.scope(top), ret);
      });
      return;
    }
    if (s.init) this.run([s.init], top);
    // In GLSL the step also runs after a continue, so it stands at the start of every round but the first.
    let jumps = false;
    walk(s.body, x => { jumps ||= x.k === 'continue'; });
    const later = jumps && step && bool(false).toVar();
    Loop(() => {
      if (later) { If(later, () => { this.value(step, top); }); later.assign(true); }
      if (c) If(N(this.value(c, top)).not(), () => Break());
      this.run(s.body, this.scope(top), ret);
      if (step && !later) this.value(step, top);
    });
  }
}
// GLSL ES has no implicit conversion, but material code written for desktop drivers sometimes relies on it.
const as2 = (v, t) => v.t === t || v.f ? v : SIZE[v.t] === 1 && SIZE[t] === 1 ? as(v, t) : SIZE[v.t] === 1 ? as(v, baseOf(t)) : v.t === 'one' ? lit(baseOf(t), 1) : v;
const writes = list => { const s = new Set(); walk(list, x => { if (x.k === 'set') { let l = x.l; while (l.o) l = l.o; s.add(l.n); } }); return s; };
function reassigned(list) {
  const s = new Set();
  walk(list, x => { if (x.k === 'set') { let l = x.l; while (l.o) l = l.o; s.add(l.n); } if (x.k === 'call' && !SIZE[x.n] && !/^(mat\d|sin$|cos$)/.test(x.n)) for (const a of x.args) if (a.k === 'id') s.add(a.n); });
  return s;
}
