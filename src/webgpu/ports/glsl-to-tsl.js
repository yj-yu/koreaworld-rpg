// Turns the GLSL that the game patches into Three's built-in materials into TSL nodes while the material is built.
// The shader text stays the only source, so the current renderer and this one cannot drift apart.
// Supported: the GLSL ES 3 subset the game uses. Anything else throws with the offending text.
// Traps handled here so that patches need no edits:
// - A TSL function with a layout is cached as text and may not read uniforms or varyings. Only functions without
//   any are emitted as real functions. The others are expanded where they are called.
// - An early return cannot be expanded in place, so the rest of the body moves into the other branch.
// - Every local and every argument becomes a variable of its own, because a node is evaluated where it is first used.
import { pixelStep } from '../light/pixel.js';
import { noise, NOISE, ROOM } from './noise-table.js';
import * as TSL from 'three/tsl';
import { Color, DataArrayTexture, DataTexture, DepthTexture, Matrix3, Matrix4, Vector2, Vector3, Vector4 } from 'three/webgpu';

const { Fn, If, Loop, Break, Continue, Discard, select, uniform, buffer, texture } = TSL;

// ---- text to tokens ----
const TOKEN = /\s*(0[xX][\da-fA-F]+[uU]?|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?[fFuU]?|[A-Za-z_]\w*|<<=|>>=|\+\+|--|<=|>=|==|!=|&&|\|\||\^\^|<<|>>|[-+*/%&|^]=|[-+*/%<>=!~&|^?:;,.(){}[\]])/y;
function tokens(text) {
  const out = []; TOKEN.lastIndex = 0;
  const end = text.trimEnd().length;
  while (TOKEN.lastIndex < end) {
    const at = TOKEN.lastIndex, m = TOKEN.exec(text);
    if (!m) throw Error('GLSL: unexpected text ' + text.slice(at, at + 60));
    out.push(m[1]);
  }
  return out;
}
const stripComments = s => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, '');
// #if, #ifdef and #define. macros holds names already defined by Three or the material, and grows.
function preprocess(source, macros) {
  const out = [], live = [];
  const on = () => live.every(l => l.on);
  const expand = (list, busy) => list.flatMap(t => macros.has(t) && !busy.has(t) ? expand(macros.get(t), new Set(busy).add(t)) : t);
  const test = text => {
    const js = expand(tokens(text.replace(/defined\s*\(?\s*(\w+)\s*\)?/g, (_, k) => +macros.has(k))), new Set()).map(t => /^[A-Za-z_]/.test(t) ? '0' : t);
    return !!condition(js);
  };
  for (const line of stripComments(source).replace(/\\\n/g, ' ').split('\n')) {
    const m = /^\s*#\s*(\w+)\s*(.*)$/.exec(line);
    if (!m) { if (on()) out.push(...expand(tokens(line), new Set())); continue; }
    const [, word, rest] = m, top = live.at(-1);
    if (word === 'ifdef' || word === 'ifndef') { const v = macros.has(rest.trim()) === (word === 'ifdef'); live.push({ on: v, done: v }); }
    else if (word === 'if') { const v = on() && test(rest); live.push({ on: v, done: v }); }
    else if (word === 'elif') { const v = !top.done && test(rest); top.on = v; top.done ||= v; }
    else if (word === 'else') { top.on = !top.done; top.done = true; }
    else if (word === 'endif') live.pop();
    else if (word === 'define' && on()) { const d = /^(\w+)\s*(.*)$/.exec(rest); macros.set(d[1], tokens(d[2])); }
    else if (word === 'undef' && on()) macros.delete(rest.trim());
  }
  return out;
}
// Constant arithmetic of an #if line.
function condition(list) {
  const p = new Parser(list), run = e => {
    if (e.k === 'num') return e.v;
    if (e.k === 'unary') return e.op === '!' ? !run(e.a) : e.op === '-' ? -run(e.a) : +run(e.a);
    const a = run(e.a), b = () => run(e.b);
    switch (e.op) {
      case '&&': return a && b(); case '||': return a || b(); case '>': return a > b(); case '<': return a < b();
      case '>=': return a >= b(); case '<=': return a <= b(); case '==': return +a === +b(); case '!=': return +a !== +b();
      case '+': return a + b(); case '-': return a - b(); case '*': return a * b();
      default: throw Error('GLSL: #if ' + e.op);
    }
  };
  return run(p.expression());
}

// ---- tokens to a tree ----
const QUALIFIER = new Set(['const', 'highp', 'mediump', 'lowp', 'in', 'out', 'inout', 'flat', 'smooth', 'uniform', 'varying', 'attribute']);
const TYPES = new Set(['void', 'float', 'int', 'uint', 'bool', 'vec2', 'vec3', 'vec4', 'ivec2', 'ivec3', 'ivec4', 'uvec2', 'uvec3', 'uvec4', 'bvec2', 'bvec3', 'bvec4', 'mat2', 'mat3', 'mat4', 'sampler2D', 'sampler2DArray', 'samplerCube']);
const LEVEL = { '||': 1, '^^': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 };
const ASSIGN = new Set(['=', '+=', '-=', '*=', '/=']);
class Parser {
  constructor(list, types = TYPES) { this.t = list; this.i = 0; this.types = types; }
  get next() { return this.t[this.i]; }
  is(x) { if (this.t[this.i] !== x) return false; this.i++; return true; }
  need(x) { if (!this.is(x)) throw Error(`GLSL: expected ${x} at ${this.t.slice(this.i - 8, this.i + 8).join(' ')}`); }
  name() { return this.t[this.i++]; }
  expression() { let a = this.assignment(); while (this.is(',')) a = { k: 'comma', a, b: this.assignment() }; return a; }
  assignment() {
    const a = this.binary(0);
    if (this.is('?')) { const b = this.assignment(); this.need(':'); return { k: 'if', c: a, a: b, b: this.assignment() }; }
    if (ASSIGN.has(this.next)) { const op = this.name(); return { k: 'set', op, a, b: this.assignment() }; }
    return a;
  }
  binary(min) {
    let a = this.unary();
    for (let op = this.next; LEVEL[op] > min; op = this.next) { this.i++; a = { k: 'binary', op, a, b: this.binary(LEVEL[op]) }; }
    return a;
  }
  unary() {
    const op = this.next;
    if (op === '-' || op === '!' || op === '+' || op === '++' || op === '--') { this.i++; return { k: 'unary', op, a: this.unary() }; }
    let a = this.primary();
    for (;;) {
      if (this.is('.')) a = { k: 'dot', a, f: this.name() };
      else if (this.is('[')) { a = { k: 'index', a, b: this.expression() }; this.need(']'); }
      else if (this.next === '++' || this.next === '--') a = { k: 'unary', op: this.name(), a };
      else return a;
    }
  }
  primary() {
    const t = this.name();
    if (t === '(') { const a = this.expression(); this.need(')'); return a; }
    if (/^[\d.]/.test(t)) return { k: 'num', v: parseFloat(t) || (/^0x/i.test(t) ? parseInt(t) : 0), t: /^0x/i.test(t) ? 'int' : /[uU]$/.test(t) ? 'uint' : /[.eEfF]/.test(t) ? 'float' : 'int' };
    if (t === 'true' || t === 'false') return { k: 'bool', v: t === 'true' };
    if (!/^[A-Za-z_]/.test(t ?? '')) throw Error(`GLSL: unexpected ${t} at ${this.t.slice(this.i - 8, this.i + 8).join(' ')}`);
    if (!this.is('(')) return { k: 'name', v: t };
    const args = [];
    if (!this.is(')')) { if (this.next === 'void') this.i++; else do args.push(this.assignment()); while (this.is(',')); this.need(')'); }
    return { k: 'call', f: t, args };
  }
  qualifiers() { const q = new Set(); while (QUALIFIER.has(this.next)) q.add(this.name()); return q; }
  declarators(type) {
    const list = [];
    do {
      const d = { name: this.name(), size: null, init: null };
      if (this.is('[')) { d.size = this.expression(); this.need(']'); }
      if (this.is('=')) d.init = this.assignment();
      list.push(d);
    } while (this.is(','));
    this.need(';');
    return { k: 'declare', type, list };
  }
  block() { const out = []; while (!this.is('}')) out.push(this.statement()); return { k: 'block', list: out }; }
  statement() {
    if (this.is('{')) return this.block();
    if (this.is(';')) return { k: 'block', list: [] };
    if (this.is('if')) { this.need('('); const c = this.expression(); this.need(')'); const a = this.statement(); return { k: 'when', c, a, b: this.is('else') ? this.statement() : null }; }
    if (this.is('for')) {
      this.need('('); this.qualifiers(); const type = this.name(), v = this.name(); this.need('='); const from = this.expression(); this.need(';');
      const c = this.expression(); this.need(';'); const step = this.expression(); this.need(')');
      if (c.k !== 'binary' || c.a.v !== v || step.k !== 'unary') throw Error('GLSL: only counting loops are supported');
      return { k: 'for', type, v, from, op: c.op, to: c.b, down: step.op === '--', body: this.statement() };
    }
    for (const word of ['break', 'continue', 'discard']) if (this.is(word)) { this.need(';'); return { k: word }; }
    if (this.is('return')) { const a = this.next === ';' ? null : this.expression(); this.need(';'); return { k: 'return', a }; }
    if (QUALIFIER.has(this.next) || this.types.has(this.next) && this.t[this.i + 1] !== '(') { this.qualifiers(); return this.declarators(this.name()); }
    const e = this.expression(); this.need(';'); return { k: 'do', e };
  }
  statements() { const out = []; while (this.i < this.t.length) out.push(this.statement()); return out; }
  // Everything before main(): uniforms, varyings, constants, structs and functions.
  globals() {
    const g = { uniforms: new Map(), varyings: new Map(), consts: [], structs: new Map(), functions: new Map() };
    while (this.i < this.t.length) {
      if (this.is(';')) continue;
      if (this.is('precision')) { while (!this.is(';')) this.i++; continue; }
      if (this.is('struct')) {
        const name = this.name(), fields = []; this.need('{');
        while (!this.is('}')) { this.qualifiers(); const type = this.name(); for (const d of this.declarators(type).list) fields.push([d.name, type]); }
        this.need(';'); g.structs.set(name, fields); this.types = new Set(this.types).add(name); continue;
      }
      const q = this.qualifiers(), type = this.name();
      if (this.t[this.i + 1] === '(') {
        const name = this.name(), params = []; this.need('(');
        if (!this.is(')')) { do { const pq = this.qualifiers(); if (this.is('void')) break; params.push({ type: this.name(), name: this.name(), out: pq.has('inout') || pq.has('out') }); } while (this.is(',')); this.need(')'); }
        if (this.is(';')) continue; // a prototype, defined further down
        this.need('{'); const f = { name, type, params, body: this.block().list };
        const same = g.functions.get(name) || g.functions.set(name, []).get(name);
        same.push(f); continue;
      }
      const d = this.declarators(type);
      if (q.has('uniform')) for (const v of d.list) g.uniforms.set(v.name, { type, size: v.size && v.size.v });
      else if (q.has('varying') || q.has('in') || q.has('out') || q.has('attribute')) for (const v of d.list) g.varyings.set(v.name, { type, size: v.size && v.size.v, attribute: q.has('attribute') });
      else g.consts.push(d);
    }
    return g;
  }
}
const walk = (n, f) => { if (Array.isArray(n)) for (const x of n) walk(x, f); else if (n && typeof n === 'object') { if (n.k) f(n); for (const k in n) if (k !== 'k') walk(n[k], f); } };
const returns = n => { let r = false; walk(n, x => { r ||= x.k === 'return'; }); return r; };
const leaves = s => !!s && (s.k === 'return' || s.k === 'discard' || s.k === 'block' && s.list.some(leaves) || s.k === 'when' && leaves(s.a) && leaves(s.b));

// ---- live inputs ----
// One node per uniform object, shared by all materials, refreshed once per render.
const live = new WeakMap(), blank = {};
const sharedNode = (u, key, make) => { let m = live.get(u); if (!m) live.set(u, m = new Map()); if (!m.has(key)) m.set(key, make()); return m.get(key); };
export const blankTexture = array => blank[array] ||= Object.assign(array ? new DataArrayTexture(new Uint8Array(4), 1, 1, 1) : new DataTexture(new Uint8Array(4), 1, 1), { needsUpdate: true, name: 'not loaded' });
// A shader that was built to read a depth picture takes nothing else. WebGPU throws the whole frame away over one such object.
let blankDepth = null;
const noDepth = () => blankDepth ||= Object.assign(new DepthTexture(1, 1), { name: 'no depth yet' });
const ZERO = { float: () => 0, int: () => 0, bool: () => false, vec2: () => new Vector2(), vec3: () => new Vector3(), vec4: () => new Vector4(), mat3: () => new Matrix3(), mat4: () => new Matrix4() };
export function textureNode(u, array = false) {
  return sharedNode(u, 'texture' + array, () => {
    const node = texture(blankTexture(array));
    // Textures arrive after the first draw, and some go again. A getter keeps the node on the current one.
    let deep = false;
    Object.defineProperty(node, 'value', { get: () => { const t = u.value; if (t) deep = t.isDepthTexture === true; return t || (deep ? noDepth() : blankTexture(array)); }, set() {} });
    return node;
  });
}
export function uniformNode(u, type) {
  return sharedNode(u, type, () => {
    let v = u.value ?? ZERO[type]();
    if (Array.isArray(v) || ArrayBuffer.isView(v)) {
      const copy = ZERO[type]();
      return uniform(copy.fromArray(v), type).setGroup(TSL.renderGroup).onRenderUpdate(() => copy.fromArray(u.value));
    }
    return uniform(v, v.isColor ? 'color' : type).setGroup(TSL.renderGroup).onRenderUpdate(() => u.value);
  });
}

// ---- tree to nodes ----
const SIZE = { float: 1, int: 1, uint: 1, bool: 1 };
// A list as long as the shader says. The game may start with a shorter one (uPad of the ground), which WebGL fills up with zeros. WebGPU
// throws the whole picture away instead.
export const roomy = (u, n) => { const v = u.value; if (!v || v.length < n) (u.value = new (v ? v.constructor : Float32Array)(n)).set(v || []); return u.value; };
const size = t => SIZE[t] || +t.at(-1), isMat = t => t.startsWith('mat');
const base = t => /^i/.test(t) ? 'int' : /^u/.test(t) ? 'uint' : /^b/.test(t) ? 'bool' : 'float';
const vecOf = (b, n) => n === 1 ? b : (b === 'float' ? '' : b[0]) + 'vec' + n;
const val = (n, t, c) => ({ n, t, c });
const num = (c, t = 'float') => val(TSL[t](c), t, c);
const wide = args => args.reduce((a, b) => size(b.t) > size(a.t) ? b : a).t;
const SAME = { sin: 0, cos: 0, tan: 0, asin: 0, acos: 0, exp: 0, exp2: 0, log: 0, log2: 0, sqrt: 0, abs: 0, sign: 0, floor: 0, ceil: 0, fract: 0, round: 0, normalize: 0, pow: 0, min: 0, max: 0, mod: 0, mix: 0, step: 0, smoothstep: 0, clamp: 0, reflect: 0, refract: 0, dFdx: 0, dFdy: 0, fwidth: 0, radians: 0, cross: 0, atan: 0 };
const COMPARE = { lessThan: 'lessThan', lessThanEqual: 'lessThanEqual', greaterThan: 'greaterThan', greaterThanEqual: 'greaterThanEqual', equal: 'equal', notEqual: 'notEqual' };
const OPS = { '+': 'add', '-': 'sub', '*': 'mul', '/': 'div', '%': 'modInt', '&': 'bitAnd', '|': 'bitOr', '^': 'bitXor', '<<': 'shiftLeft', '>>': 'shiftRight', '<': 'lessThan', '>': 'greaterThan', '<=': 'lessThanEqual', '>=': 'greaterThanEqual', '==': 'equal', '!=': 'notEqual', '&&': 'and', '||': 'or' };
const SET = { '=': 'assign', '+=': 'addAssign', '-=': 'subAssign', '*=': 'mulAssign', '/=': 'divAssign' };
const READS_SCREEN = /^(dFd|fwidth|texture|texel|BRDF)/;

export class Shader {
  // globals: result of parse(). inputs: name -> value for everything the text reads but does not declare.
  // gather: whether the card can read four texels at once (WebGPU, not WebGL 2).
  constructor(globals, uniforms, inputs = {}, gather = false) {
    this.g = globals; this.uniforms = uniforms; this.inputs = inputs;
    this.root = { vars: new Map(), up: null };
    this.fns = new Map(); this.pure = new Map(); this.loops = 0;
    this.table = gather && [...globals.uniforms.values()].filter(u => u.type.startsWith('sampler')).length < ROOM;
    for (const d of globals.consts) this.statement(d, this.root);
  }
  scope() { return { vars: new Map(), up: this.root }; }
  child(up) { return { vars: new Map(), up }; }
  // A value under a GLSL name, for the text that follows.
  define(scope, name, node, type) { scope.vars.set(name, val(node, type)); }
  run(list, scope) { for (const s of list) this.statement(s, scope); }

  lookup(name, scope) {
    for (let s = scope; s; s = s.up) if (s.vars.has(name)) return s.vars.get(name);
    const u = this.g.uniforms.get(name);
    if (u) {
      const o = this.uniforms[name] ||= { value: null };
      let v;
      if (u.type.startsWith('sampler')) v = val(textureNode(o, u.type === 'sampler2DArray'), u.type);
      else if (u.size) v = { t: u.type + '[]', of: u.type, n: sharedNode(o, 'array', () => buffer(roomy(o, u.size * size(u.type)), u.type, u.size)) };
      else v = val(uniformNode(o, u.type), u.type);
      this.root.vars.set(name, v); return v;
    }
    const input = this.inputs[name];
    if (!input) throw Error('GLSL: unknown name ' + name);
    const v = typeof input === 'function' ? input() : input;
    this.root.vars.set(name, v); return v;
  }
  // Copies a value into a variable, field by field for a struct.
  store(v, type = v.t) {
    if (v.f) return { t: v.t, f: Object.fromEntries(Object.entries(v.f).map(([k, x]) => [k, this.store(x)])) };
    return val(this.cast(v, type).n.toVar(), type);
  }
  cast(v, type) {
    if (v.t === type) return v.c !== undefined ? v : val(TSL[type](v.n), type);
    if (v.c !== undefined && SIZE[type]) return num(type === 'int' || type === 'uint' ? Math.trunc(v.c) : +v.c, type);
    return val(TSL[type](v.n), type);
  }
  zero(type) {
    const s = this.g.structs.get(type);
    if (s) return { t: type, f: Object.fromEntries(s.map(([k, t]) => [k, this.zero(t)])) };
    return type === 'bool' ? val(TSL.bool(false), type) : isMat(type) ? val(TSL[type](TSL.float(0)), type) : val(TSL[type](TSL.float(0)), type);
  }

  // Whether the text reads or writes a varying that is a list.
  lists(body) { let found = false; walk(body, x => { found ||= x.k === 'index' && x.a.k === 'name' && !!this.g.varyings.get(x.a.v)?.size; }); return found; }
  statement(s, scope) {
    switch (s.k) {
      case 'declare': for (const d of s.list) scope.vars.set(d.name, this.store(d.init ? this.eval(d.init, scope) : this.zero(s.type), this.g.structs.has(s.type) ? undefined : s.type)); return;
      case 'do': this.eval(s.e, scope); return;
      case 'block': this.run(s.list, this.child(scope)); return;
      case 'when': {
        const chain = If(this.eval(s.c, scope).n, () => { this.statement(s.a, this.child(scope)); });
        if (s.b) chain.Else(() => { this.statement(s.b, this.child(scope)); });
        return;
      }
      case 'for': {
        const from = this.eval(s.from, scope), to = this.eval(s.to, scope);
        // The stages pass no lists. Each entry travels on its own and is reached by number, so such a loop is written out.
        if (s.op === '<' && from.c !== undefined && to.c !== undefined && this.lists(s.body)) {
          for (let k = from.c; k < to.c; k++) { const turn = this.child(scope); turn.vars.set(s.v, num(k, s.type)); this.statement(s.body, turn); }
          return;
        }
        const name = 'k' + this.loops++;
        Loop({ start: from.n, end: to.n, type: s.type, condition: s.op, name }, args => {
          const inner = this.child(scope); inner.vars.set(s.v, val(args[name], s.type)); this.statement(s.body, inner);
        });
        return;
      }
      case 'discard': Discard(); return;
      case 'break': Break(); return;
      case 'continue': Continue(); return;
      default: throw Error('GLSL: statement ' + s.k);
    }
  }
  // Function body. Statements after "if (c) return x;" run in the other branch.
  body(list, scope, out) {
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (s.k === 'return') { if (out && s.a) this.assign(out, this.eval(s.a, scope), '='); return; }
      if (s.k === 'block' && returns(s)) return this.body([...s.list, ...list.slice(i + 1)], scope, out);
      if (s.k === 'when' && returns(s)) {
        const rest = list.slice(i + 1), way = b => [...(b ? [b] : []), ...(leaves(b) ? [] : rest)];
        const no = way(s.b), chain = If(this.eval(s.c, scope).n, () => { this.body(way(s.a), this.child(scope), out); });
        if (no.length) chain.Else(() => { this.body(no, this.child(scope), out); });
        return;
      }
      this.statement(s, scope);
    }
  }
  invoke(f, args, up) {
    const scope = this.child(up);
    const changed = new Set(); walk(f.body, n => { let a = n.k === 'set' ? n.a : null; while (a && a.a) a = a.a; if (a) changed.add(a.v); });
    f.params.forEach((p, i) => scope.vars.set(p.name, p.type.startsWith('sampler') || p.out ? args[i] : up === this.root || changed.has(p.name) ? this.store(args[i], p.type) : args[i]));
    const last = f.body.at(-1);
    if (last?.k === 'return' && !returns(f.body.slice(0, -1))) { this.run(f.body.slice(0, -1), scope); return last.a ? this.eval(last.a, scope) : null; }
    const out = f.type === 'void' ? null : this.store(this.zero(f.type));
    this.body(f.body, scope, out);
    return out;
  }
  // No uniforms, varyings, textures or derivatives, directly or through a call.
  isPure(f) {
    if (this.table && NOISE.has(f.name)) return false;
    if (this.pure.has(f)) return this.pure.get(f);
    this.pure.set(f, false);
    const own = new Set(f.params.map(p => p.name)); let ok = !this.g.structs.has(f.type) && f.type !== 'void' && f.params.every(p => !p.out && !p.type.startsWith('sampler') && !this.g.structs.has(p.type));
    walk(f.body, n => { if (n.k === 'declare') for (const d of n.list) own.add(d.name); if (n.k === 'for') own.add(n.v); });
    walk(f.body, n => {
      if (n.k === 'name' && !own.has(n.v)) ok = false;
      if (n.k === 'call' && (READS_SCREEN.test(n.f) || (this.g.functions.get(n.f) || []).some(x => !this.isPure(x)))) ok = false;
    });
    this.pure.set(f, ok); return ok;
  }
  callUser(f, args) {
    if (this.table && NOISE.has(f.name)) return val(noise(this.cast(args[0], 'vec2').n), 'float');
    if (!this.isPure(f)) return this.invoke(f, args, this.root);
    let fn = this.fns.get(f);
    if (!fn) {
      const pureRoot = { vars: new Map(), up: null };
      fn = Fn(input => { const [...list] = input; return this.invoke(f, f.params.map((p, i) => val(list[i], p.type)), pureRoot).n; })
        .setLayout({ name: 'glsl_' + f.name + (this.g.functions.get(f.name).indexOf(f) || ''), type: f.type, inputs: f.params.map(p => ({ name: p.name + '_', type: p.type })) });
      this.fns.set(f, fn);
    }
    return val(fn(...args.map((a, i) => this.cast(a, f.params[i].type).n)), f.type);
  }

  assign(to, from, op) {
    if (to.f) { for (const k in to.f) this.assign(to.f[k], from.f[k], op); return to; }
    to.n[SET[op]](size(from.t) === 1 && size(to.t) > 1 && op !== '=' ? from.n : isMat(from.t) || isMat(to.t) ? from.n : this.cast(from, to.t).n);
    return val(to.n, to.t);
  }
  eval(e, scope) {
    switch (e.k) {
      case 'num': return num(e.v, e.t);
      case 'bool': return val(TSL.bool(e.v), 'bool');
      case 'name': return this.lookup(e.v, scope);
      case 'set': return this.assign(this.eval(e.a, scope), this.eval(e.b, scope), e.op);
      case 'unary': {
        const a = this.eval(e.a, scope);
        if (e.op === '+') return a;
        if (e.op === '!') return val(a.n.not(), 'bool');
        if (e.op !== '-') { this.assign(a, num(1, a.t), e.op[0] + '='); return a; }
        return a.c !== undefined ? num(-a.c, a.t) : val(a.n.negate(), a.t);
      }
      case 'if': {
        const a = this.eval(e.a, scope), b = this.eval(e.b, scope);
        return val(select(this.eval(e.c, scope).n, a.n, b.n), wide([a, b]));
      }
      case 'dot': {
        const a = this.eval(e.a, scope);
        if (a.f) return a.f[e.f];
        const f = e.f.replace(/[rgba]/g, c => 'xyzw'['rgba'.indexOf(c)]).replace(/[stpq]/g, c => 'xyzw'['stpq'.indexOf(c)]);
        return val(a.n[f], vecOf(base(a.t), f.length));
      }
      case 'index': {
        const a = this.eval(e.a, scope), b = this.eval(e.b, scope);
        if (a.list) return a.list(b.c);
        const t = a.of || (isMat(a.t) ? 'vec' + size(a.t) : base(a.t));
        return val(a.n.element(b.c !== undefined ? TSL.int(b.c) : b.n), t);
      }
      case 'binary': return this.binary(e, scope);
      case 'call': return this.call(e.f, e.args.map(a => this.eval(a, scope)));
      case 'comma': this.eval(e.a, scope); return this.eval(e.b, scope);
      default: throw Error('GLSL: expression ' + e.k);
    }
  }
  binary({ op, a: ea, b: eb }, scope) {
    const a = this.eval(ea, scope), b = this.eval(eb, scope);
    if (a.c !== undefined && b.c !== undefined && a.t === b.t && '+-*/'.includes(op)) {
      const c = op === '+' ? a.c + b.c : op === '-' ? a.c - b.c : op === '*' ? a.c * b.c : a.c / b.c;
      return num(a.t === 'float' ? c : Math.trunc(c), a.t);
    }
    if (op === '^^') return val(a.n.notEqual(b.n), 'bool');
    const n = op === '%' ? TSL.int(a.n).mod(b.n) : a.n[OPS[op]](b.n);
    if (LEVEL[op] <= 2 || LEVEL[op] === 6 || LEVEL[op] === 7) {
      // == on vectors is one answer in GLSL and one per component in WGSL.
      if (size(a.t) > 1) return val(op === '==' ? TSL.all(n) : TSL.any(n), 'bool');
      return val(n, 'bool');
    }
    const t = isMat(a.t) && isMat(b.t) || size(a.t) === 1 && isMat(b.t) ? b.t : isMat(a.t) ? (size(b.t) === 1 ? a.t : b.t) : isMat(b.t) ? a.t : wide([a, b]);
    return val(n, t);
  }
  call(f, args) {
    const own = this.g.functions.get(f);
    if (own) {
      const match = own.find(o => o.params.length === args.length && o.params.every((p, i) => p.type === args[i].t)) || own.find(o => o.params.length === args.length);
      return this.callUser(match, args);
    }
    const struct = this.g.structs.get(f);
    if (struct) return { t: f, f: Object.fromEntries(struct.map(([k, t], i) => [k, this.cast(args[i], t)])) };
    const n = args.map(a => a.n);
    if (TYPES.has(f)) {
      if (args.length === 1) return this.cast(args[0], f);
      if (!isMat(f)) return val(TSL[f](...args.map(a => base(a.t) === base(f) || size(a.t) > 1 ? a.n : this.cast(a, base(f)).n)), f);
      // Numbers alone would be read row by row. Vectors keep GLSL's column order.
      const s = size(f), columns = args.length === s ? n : Array.from({ length: s }, (_, c) => TSL['vec' + s](...n.slice(c * s, c * s + s)));
      return val(TSL[f](...columns), f);
    }
    if (f in SAME) {
      if (f === 'atan' && args.length === 2) return val(TSL.atan(n[0], n[1]), args[0].t);
      const out = TSL[f](...n);
      return val(/^(dFd|fwidth)/.test(f) ? out.mul(pixelStep) : out, wide(args));
    }
    if (f in COMPARE) return val(n[0][COMPARE[f]](n[1]), vecOf('bool', size(args[0].t)));
    switch (f) {
      case 'dot': case 'length': case 'distance': return val(TSL[f](...n), 'float');
      case 'inversesqrt': return val(TSL.inverseSqrt(n[0]), args[0].t);
      case 'any': case 'all': return val(TSL[f](n[0]), 'bool');
      case 'not': return val(n[0].not(), args[0].t);
      case 'saturate': return val(TSL.clamp(n[0], 0, 1), args[0].t);
      case 'transpose': case 'inverse': return val(TSL[f](n[0]), args[0].t);
      case 'BRDF_Lambert': return val(n[0].mul(1 / Math.PI), args[0].t);
      case 'inverseTransformDirection': return val(TSL.normalize(TSL.vec4(n[0], 0).mul(n[1]).xyz), 'vec3');
      case 'texture2D': case 'texture': case 'textureLod': case 'textureGrad': {
        const array = args[0].t === 'sampler2DArray';
        let s = n[0].sample(array ? n[1].xy : n[1]);
        if (array) s = s.depth(TSL.int(TSL.round(n[1].z)));
        if (f === 'textureLod') s = s.level(n[2]);
        if (f === 'textureGrad') s = s.grad(n[2], n[3]);
        return val(s, 'vec4');
      }
      case 'texelFetch': return val(TSL.textureLoad(n[0], n[1], n[2]), 'vec4');
      case 'textureSize': return val(TSL.ivec2(TSL.textureSize(n[0], n[1])), 'ivec2');
      default: throw Error('GLSL: unknown function ' + f);
    }
  }
}
export const parse = (text, macros) => new Parser(preprocess(text, macros)).globals();
export const parseBody = (text, macros, structs) => new Parser(preprocess(text, macros), new Set([...TYPES, ...structs.keys()])).statements();
export { val };
