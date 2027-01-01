// [JS-DIET] Vite/Rolldown plugin: minify GLSL source embedded in JS string/template literals of output chunks.
// Only literals that look like multi-line GLSL are touched. JS code itself is never rewritten.
// Rules (semantics-preserving for GLSL ES 3.0, GLSL has no string literals):
//   - remove comments and blank lines, preserving line boundaries between code
//     and at fragment joins (preprocessor directives are line based)
//   - preprocessor lines (#...) are only trimmed
//   - other lines: drop spaces around operators/punctuation, unless that would create a new
//     `--` / `++` token (e.g. `a - -b`), in which case the trimmed original line is kept
//   - template literals: ${...} expressions are swapped for placeholders first; if minifying would
//     drop a placeholder (expression inside a comment), the literal is left untouched
import { parseAst } from 'rolldown/parseAst';

const GLSL_HINT = /(#include\s*<|#ifdef|#ifndef|#define|#endif|void main|uniform |varying |gl_FragColor|gl_Position|precision (?:high|medium|low)p|\b(?:vec[234]|mat[234]|float) [A-Za-z_]\w*\s*[=;,])/;
const PH = i => `\u0001${i}\u0001`;
const PH_RE = /\u0001(\d+)\u0001/g;

const cnt = (s, t) => s.split(t).length - 1;
function tighten(l) {
  const tight = l.replace(/[ \t]*([=+\-*/<>!&|^%,;:?(){}[\]])[ \t]*/g, '$1');
  if (cnt(tight, '--') !== cnt(l, '--') || cnt(tight, '++') !== cnt(l, '++')) return l;
  return tight;
}

function minifyLine(l) {
  l = l.replace(/^[ \t]+|[ \t]+$/g, '').replace(/[ \t]{2,}/g, ' ');
  if (!l) return l;
  if (l[0] !== '#') return tighten(l);
  // preprocessor: #if/#elif expressions are plain token streams → safe to tighten
  let m = /^#[ \t]*(if|elif)[ \t]+(.*)$/.exec(l);
  if (m) return `#${m[1]} ${tighten(m[2])}`;
  // #define NAME[(params)] body, keep name, keep "no space before (" for function-like macros,
  // keep exactly one space before the body (object-like vs function-like meaning preserved)
  m = /^#[ \t]*define[ \t]+([A-Za-z_]\w*)(\([^)]*\))?(?:[ \t]+(.*))?$/.exec(l);
  if (m) return `#define ${m[1]}${m[2] ? tighten(m[2]) : ''}${m[3] ? ' ' + tighten(m[3]) : ''}`;
  return l;
}

// text uses real '\n' newlines (template quasis) or the two-char escape "\n" (quoted strings)
// Standalone shader assets have explicit separators in their packers.
// Embedded JS fragments may instead supply their own boundary newlines.
export function minifyGLSL(text, escapedNL, fragment = false) {
  const NL = escapedNL ? '\\n' : '\n';
  let s = escapedNL ? text.replace(/\\t/g, '\t') : text;
  s = s.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  const lines = s.split(NL);
  for (let i = 0; i < lines.length; i++) {
    let l = lines[i];
    const c = l.indexOf('//');
    if (c >= 0) l = l.slice(0, c);
    l = minifyLine(l);
    // A material patch can precede "#define STANDARD" or follow a
    // directive. Preserve one line break at either such fragment boundary.
    if (l || (fragment && (i === 0 || i === lines.length - 1))) out.push(l);
  }
  return out.join(NL);
}

function collectLiterals(node, acc) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) { for (const n of node) collectLiterals(n, acc); return; }
  if (node.type === 'TemplateLiteral') acc.push(node);
  else if (node.type === 'Literal' && typeof node.value === 'string') acc.push(node);
  for (const k in node) {
    if (k === 'loc' || k === 'range' || k === 'parent') continue;
    const v = node[k];
    if (v && typeof v === 'object') collectLiterals(v, acc);
  }
}

export function minifyGLSLInCode(code) {
  let ast;
  try { ast = parseAst(code); } catch { return null; }
  const lits = [];
  collectLiterals(ast, lits);
  const edits = [];
  for (const n of lits) {
    const raw = code.slice(n.start, n.end);
    if (raw.length < 48 || !GLSL_HINT.test(raw)) continue;
    if (n.type === 'TemplateLiteral') {
      if (!raw.includes('\n')) continue;
      // rebuild body with placeholders for ${...} expressions, using exact source slices
      let body = '';
      const exprs = [];
      n.quasis.forEach((q, i) => {
        body += code.slice(q.start, q.end);
        if (i < n.expressions.length) {
          const e = n.expressions[i];
          // the "${" ... "}" wrapper spans from quasi end to next quasi start
          exprs.push(code.slice(q.end, n.quasis[i + 1].start));
          body += PH(i);
          void e;
        }
      });
      const min = minifyGLSL(body, false, true);
      const seen = new Set([...min.matchAll(PH_RE)].map(m => +m[1]));
      if (seen.size !== exprs.length) continue;
      const rebuilt = '`' + min.replace(PH_RE, (_, i) => exprs[+i]) + '`';
      if (rebuilt.length < raw.length) edits.push([n.start, n.end, rebuilt]);
    } else {
      const q = raw[0];
      if (q !== '"' && q !== "'") continue;
      const inner = raw.slice(1, -1);
      if (!inner.includes('\\n')) continue;
      const rebuilt = q + minifyGLSL(inner, true, true) + q;
      if (rebuilt.length < raw.length) edits.push([n.start, n.end, rebuilt]);
    }
  }
  if (!edits.length) return null;
  edits.sort((a, b) => b[0] - a[0]);
  let out = code;
  for (const [s, e, t] of edits) out = out.slice(0, s) + t + out.slice(e);
  return out;
}

export function glslMinifyPlugin() {
  return {
    name: 'seoul-glsl-minify',
    apply: 'build',
    renderChunk(code) {
      const out = minifyGLSLInCode(code);
      return out == null ? null : { code: out, map: null };
    },
  };
}
