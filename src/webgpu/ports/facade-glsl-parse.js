// Reads the GLSL the game already ships, so one shader source feeds both renderers.
// Preprocessor, tokens and a syntax tree. facade-glsl.js turns the tree into nodes.
import { ShaderChunk } from 'three/src/renderers/shaders/ShaderChunk.js';

const TOKEN = /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|((?:\d+\.\d*|\.\d+|\d+)(?:[eE][+-]?\d+)?[fF]?|0[xX][\da-fA-F]+[uU]?)([uU]?)|([A-Za-z_]\w*)|(<<=|>>=|\+\+|--|<<|>>|<=|>=|==|!=|&&|\|\||\^\^|[-+*/%&|^]=|[^\s\w])/y;
const HEX = /0[xX][\da-fA-F]+[uU]?/y;

function tokens(text) {
  const out = [];
  for (let i = 0; i < text.length;) {
    HEX.lastIndex = TOKEN.lastIndex = i;
    const hex = HEX.exec(text);
    if (hex) { out.push({ num: hex[0].replace(/u$/i, ''), uint: /u$/i.test(hex[0]) }); i = HEX.lastIndex; continue; }
    const m = TOKEN.exec(text);
    if (!m) throw new Error('GLSL: cannot read ' + text.slice(i, i + 30));
    i = TOKEN.lastIndex;
    if (m[1]) out.push({ num: m[1], uint: !!m[2] });
    else if (m[3]) out.push({ id: m[3] });
    else if (m[4]) out.push({ op: m[4] });
  }
  return out;
}

const sourceOf = list => list.map(t => t.num ?? t.id ?? t.op).join(' ');

// Object and function macros, on tokens, the way the GLSL compiler does it.
function expand(list, macros, busy = []) {
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const t = list[i], m = t.id && !busy.includes(t.id) && macros.get(t.id);
    if (!m) { out.push(t); continue; }
    if (!m.args) { out.push(...expand(m.body, macros, [...busy, t.id])); continue; }
    if (list[i + 1]?.op !== '(') { out.push(t); continue; }
    const args = [[]];
    let depth = 0, j = i + 1;
    for (; ; j++) {
      const a = list[j];
      if (a.op === '(' && depth++ === 0) continue;
      if (a.op === ')' && --depth === 0) break;
      if (a.op === ',' && depth === 1) args.push([]);
      else args.at(-1).push(a);
    }
    const body = m.body.flatMap(b => { const k = m.args.indexOf(b.id); return k < 0 ? [b] : args[k]; });
    out.push(...expand(body, macros, [...busy, t.id]));
    i = j;
  }
  return out;
}

function condition(text, macros) {
  const js = sourceOf(expand(tokens(text.replace(/defined\s*\(?\s*(\w+)\s*\)?/g, (_, n) => macros.has(n) ? '1' : '0')), macros));
  // Only numbers and operators remain. An unknown name counts as 0.
  const plain = js.replace(/[A-Za-z_]\w*/g, '0');
  if (!/^[\d\s.()!<>=&|+*/-]*$/.test(plain)) throw new Error('GLSL: #if ' + text);
  return !!Function('return (' + plain + ')')();
}

// Resolves #include, #if and #define. An include named in skip is left as a marker statement: that part of
// the material is built by Three's own nodes.
export function preprocess(text, defines, skip) {
  const macros = new Map(), out = [], when = [];
  const define = (name, args, body) => macros.set(name, { args, body: tokens(body) });
  for (const [k, v] of Object.entries(defines)) if (v !== false && v != null) define(k, null, v === true ? '' : String(v));
  const flush = lines => { if (lines.length) out.push(...expand(tokens(lines.join('\n')), macros)); lines.length = 0; };
  const pending = [];
  const read = source => {
    // Directives can carry a comment or a line continuation.
    for (const line of source.replace(/\\\r?\n/g, ' ').split('\n')) {
      const live = when.every(w => w.on), d = /^\s*#\s*(\w+)\s*(.*?)\s*(?:\/\/.*)?$/.exec(line);
      if (!d) { if (live) pending.push(line); continue; }
      const [, name, rest] = d;
      if (name === 'ifdef' || name === 'ifndef' || name === 'if') {
        flush(pending);
        const on = live && (name === 'if' ? condition(rest, macros) : macros.has(rest.match(/\w+/)[0]) === (name === 'ifdef'));
        when.push({ on, done: on, live });
      } else if (name === 'elif' || name === 'else') {
        flush(pending);
        const w = when.at(-1);
        w.on = w.live && !w.done && (name === 'else' || condition(rest, macros));
        w.done ||= w.on;
      } else if (name === 'endif') { flush(pending); when.pop(); }
      else if (!live) continue;
      else if (name === 'define') {
        flush(pending);
        const m = /^(\w+)(?:\(([^)]*)\))?\s*([\s\S]*)$/.exec(rest);
        define(m[1], m[2] == null ? null : m[2].split(',').map(s => s.trim()), m[3]);
      } else if (name === 'undef') { flush(pending); macros.delete(rest.match(/\w+/)[0]); }
      else if (name === 'include') {
        const chunk = /<\s*([\w\d./]+)\s*>/.exec(rest)[1];
        if (skip(chunk)) pending.push(`__part_${chunk};`);
        else if (ShaderChunk[chunk] === undefined) throw new Error('GLSL: no chunk ' + chunk);
        else read(ShaderChunk[chunk]);
      }
    }
  };
  read(text);
  flush(pending);
  return out;
}

const TYPES = /^(void|bool|int|uint|float|[biu]?vec[234]|mat[234](x[234])?|sampler(2D|3D|Cube|2DArray|2DShadow)|isampler2D|usampler2D)$/;
const QUALIFIER = new Set(['uniform', 'varying', 'attribute', 'const', 'in', 'out', 'inout', 'flat', 'smooth', 'highp', 'mediump', 'lowp', 'centroid']);
const LEVEL = { '||': 1, '^^': 2, '&&': 3, '|': 4, '^': 5, '&': 6, '==': 7, '!=': 7, '<': 8, '>': 8, '<=': 8, '>=': 8, '<<': 9, '>>': 9, '+': 10, '-': 10, '*': 11, '/': 11, '%': 11 };

// The tree is made of plain objects. k names the kind.
export function parse(list) {
  let i = 0;
  const structs = new Map(), functions = new Map(), globals = [];
  const at = op => list[i]?.op === op, name = n => list[i]?.id === n;
  const eat = op => { if (!at(op)) throw new Error(`GLSL: expected ${op} at ${sourceOf(list.slice(Math.max(0, i - 12), i + 6))}`); i++; };
  const take = op => at(op) && !!++i;
  const word = () => { const t = list[i++]; if (!t?.id) throw new Error('GLSL: expected a name at ' + sourceOf(list.slice(Math.max(0, i - 12), i + 6))); return t.id; };
  const isType = t => !!t?.id && (TYPES.test(t.id) || structs.has(t.id));
  const qualifiers = () => { const q = new Set(); while (list[i]?.id && QUALIFIER.has(list[i].id)) q.add(list[i++].id); return q; };

  const args = () => { const a = []; eat('('); if (take(')')) return a; if (name('void') && list[i + 1]?.op === ')') { i += 2; return a; } do a.push(assignment()); while (take(',')); eat(')'); return a; };
  function primary() {
    const t = list[i++];
    let e;
    if (!t) throw new Error('GLSL: early end');
    if (t.num !== undefined) {
      const whole = /^(0x[\da-f]+|\d+)$/i.test(t.num);
      e = { k: 'num', v: Number(t.num.replace(/f$/i, m => /^0x/i.test(t.num) ? m : '')), t: t.uint ? 'uint' : whole ? 'int' : 'float' };
    } else if (t.id === 'true' || t.id === 'false') e = { k: 'num', v: t.id === 'true', t: 'bool' };
    else if (t.op === '(') { e = expression(); eat(')'); }
    else if (t.op === '-' || t.op === '!' || t.op === '~' || t.op === '+') { const a = primary(); return t.op === '+' ? a : { k: 'un', op: t.op, a }; }
    else if (t.op === '++' || t.op === '--') { const l = primary(); return { k: 'set', op: t.op[0], l, r: { k: 'num', v: 1, t: 'one' } }; }
    else if (t.id) {
      if (isType(t) && at('[')) { eat('['); const size = at(']') ? null : expression(); eat(']'); e = { k: 'array', t: t.id, size, args: args() }; }
      else e = at('(') ? { k: 'call', n: t.id, args: args() } : { k: 'id', n: t.id };
    } else throw new Error('GLSL: unexpected ' + t.op + ' near ' + sourceOf(list.slice(Math.max(0, i - 12), i + 6)));
    for (;;) {
      if (take('.')) e = { k: 'dot', o: e, f: word() };
      else if (take('[')) { e = { k: 'at', o: e, i: expression() }; eat(']'); }
      else if (at('++') || at('--')) e = { k: 'set', op: list[i++].op[0], l: e, r: { k: 'num', v: 1, t: 'one' }, post: true };
      else return e;
    }
  }
  function binary(level) {
    let a = primary();
    for (;;) {
      const op = list[i]?.op, l = LEVEL[op];
      if (!l || l < level) return a;
      i++;
      a = { k: 'bin', op, a, b: binary(l + 1) };
    }
  }
  function assignment() {
    const c = binary(1);
    if (take('?')) { const a = assignment(); eat(':'); return { k: 'pick', c, a, b: assignment() }; }
    const op = list[i]?.op;
    if (op === '=' || /^([-+*/%&|^]|<<|>>)=$/.test(op || '')) { i++; return { k: 'set', op: op.slice(0, -1), l: c, r: assignment() }; }
    return c;
  }
  function expression() { let e = assignment(); while (take(',')) e = { k: 'comma', a: e, b: assignment() }; return e; }

  function names(type, constant) {
    const vars = [];
    do {
      const v = { n: word() };
      if (take('[')) { v.size = at(']') ? null : expression(); eat(']'); v.array = true; }
      if (take('=')) v.init = assignment();
      vars.push(v);
    } while (take(','));
    eat(';');
    return { k: 'let', t: type, vars, constant };
  }
  const block = () => { const body = []; eat('{'); while (!take('}')) body.push(statement()); return body; };
  const branch = () => { const s = statement(); return s.k === 'block' ? s.body : [s]; };
  function statement() {
    if (at('{')) return { k: 'block', body: block() };
    if (take(';')) return { k: 'block', body: [] };
    if (name('if')) { i++; eat('('); const c = expression(); eat(')'); const a = branch(); let b = []; if (name('else')) { i++; b = branch(); } return { k: 'if', c, a, b }; }
    if (name('for')) {
      i++; eat('('); const init = statement(), c = at(';') ? null : expression(); eat(';');
      const step = at(')') ? null : expression(); eat(')');
      return { k: 'for', init, c, step, body: branch() };
    }
    if (name('while')) { i++; eat('('); const c = expression(); eat(')'); return { k: 'for', init: null, c, step: null, body: branch() }; }
    if (name('return')) { i++; const v = at(';') ? null : expression(); eat(';'); return { k: 'return', v }; }
    for (const w of ['discard', 'break', 'continue']) if (name(w)) { i++; eat(';'); return { k: w }; }
    const save = i, q = qualifiers();
    if (isType(list[i]) && list[i + 1]?.id) return names(word(), q.has('const'));
    i = save;
    const e = expression(); eat(';');
    if (e.k === 'id' && e.n.startsWith('__part_')) return { k: 'part', n: e.n.slice(7) };
    return { k: 'do', e };
  }

  while (i < list.length) {
    if (take(';')) continue;
    if (name('precision')) { while (!take(';')) i++; continue; }
    if (name('layout')) { i++; args(); continue; }
    if (list[i].id?.startsWith('__part_')) { i++; eat(';'); continue; }
    if (name('struct')) {
      i++; const n = word(), fields = [];
      eat('{');
      while (!take('}')) { qualifiers(); const t = word(); do fields.push([word(), t]); while (take(',')); eat(';'); }
      eat(';'); structs.set(n, fields); continue;
    }
    const q = qualifiers(), type = word();
    if (list[i + 1]?.op === '(') {
      const n = word(), params = [];
      eat('(');
      while (!take(')')) {
        const p = qualifiers();
        if (name('void')) { i++; continue; }
        params.push({ t: word(), n: at(',') || at(')') ? '_' + params.length : word(), out: p.has('out') || p.has('inout') });
        take(',');
      }
      if (take(';')) continue;
      const f = { n, t: type, params, body: block() };
      functions.set(n, [...(functions.get(n) || []), f]);
      continue;
    }
    const d = names(type, q.has('const'));
    const kind = ['uniform', 'varying', 'attribute'].find(k => q.has(k)) || (q.has('const') ? 'const' : 'global');
    for (const v of d.vars) globals.push({ ...v, t: type, kind });
  }
  return { structs, functions, globals };
}

// Every name a tree mentions. Used to pass uniforms into functions and to find reassigned variables.
export function walk(node, visit) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) { for (const n of node) walk(n, visit); return; }
  if (node.k) visit(node);
  for (const key in node) if (typeof node[key] === 'object') walk(node[key], visit);
}
