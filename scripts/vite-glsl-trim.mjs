// [BLDG-A2] 빌드 전용 GLSL 공백·주석 제거 플러그인 — 번들 여유 확보(동작 동일).
// JS 최소화기는 템플릿 리터럴 내용(GLSL)을 건드리지 않으므로, GLSL로 판정된 템플릿 리터럴만:
//   · // 및 /* */ 주석 제거 (GLSL에는 문자열 리터럴이 없어 단순 스캔이 정확함)
//   · 각 줄 앞뒤 공백 제거, 빈 줄 제거 — 줄바꿈은 유지(#define/#include/#ifdef 전처리 지시문 안전)
//   · 줄 내부 공백은 그대로 → `.replace('#include <x>', …)` 같은 셰이더 패치 대상 문자열이 그대로 일치
// ${} 보간 경계는 줄 시작/끝이 아니면 다듬지 않고, 보간을 가로지르는 주석·역슬래시가 있는 조각은 원문 유지.
// 다른 담당 영역(streamer 셰이더·랜드마크·특화 구역·fleet·한강)은 변환 제외.
import { parseAst } from 'rolldown/parseAst';

const GLSL_RE = /void\s+main\s*\(|gl_Position|gl_FragColor|#include\s*<|\b(?:uniform|varying|attribute)\s+\w+\s+\w+\s*[;[]/;
const EXCLUDE_RE = /[\\/]src[\\/](?:streamer\.js|zones[^\\/]*\.js|landmarks[\\/]|fleet[\\/]|hanriver\.js)/;
const INCLUDE_RE = /[\\/]node_modules[\\/]three[\\/]|[\\/]src[\\/]/;

// 주석 제거. 조각 안에서 끝나지 않는 주석이 있으면 null(원문 유지)
function stripComments(s, isLast) {
  let out = '';
  for (let i = 0; i < s.length;) {
    if (s[i] === '/' && s[i + 1] === '*') {
      const e = s.indexOf('*/', i + 2);
      if (e < 0) return null;
      out += ' ';
      i = e + 2;
    } else if (s[i] === '/' && s[i + 1] === '/') {
      const e = s.indexOf('\n', i + 2);
      if (e < 0) { if (!isLast) return null; break; }
      i = e;
    } else out += s[i++];
  }
  return out;
}

export function trimGlslQuasi(raw, isFirst, isLast) {
  if (raw.includes('\\')) return raw; // 이스케이프가 있으면 줄 구조가 원문과 달라질 수 있어 건너뜀
  const s = stripComments(raw, isLast);
  if (s === null) return raw;
  const lines = s.split('\n'), n = lines.length, kept = [];
  for (let i = 0; i < n; i++) {
    const head = i > 0 || isFirst, tail = i < n - 1 || isLast;
    let l = lines[i];
    if (head) l = l.replace(/^[ \t\r]+/, '');
    if (tail) l = l.replace(/[ \t\r]+$/, '');
    if (l === '' && head && tail) continue;
    kept.push(l);
  }
  return kept.join('\n');
}

export function trimGlslInCode(code) {
  if (!code.includes('`')) return null;
  let ast;
  try { ast = parseAst(code); } catch { return null; }
  const edits = [];
  const walk = node => {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'TemplateLiteral' && node.quasis.length) {
      const q = node.quasis;
      if (GLSL_RE.test(q.map(e => e.value.cooked ?? e.value.raw).join(' '))) {
        q.forEach((e, i) => {
          const raw = code.slice(e.start, e.end);
          const t = trimGlslQuasi(raw, i === 0, i === q.length - 1);
          if (t !== raw) edits.push([e.start, e.end, t]);
        });
      }
    }
    for (const k in node) {
      const v = node[k];
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v.type === 'string') walk(v);
    }
  };
  walk(ast);
  if (!edits.length) return null;
  edits.sort((a, b) => b[0] - a[0]);
  let out = code;
  for (const [s, e, t] of edits) out = out.slice(0, s) + t + out.slice(e);
  return out;
}

export default function glslTrim() {
  return {
    name: 'seoul-glsl-trim',
    apply: 'build',
    transform(code, id) {
      if (!/\.[cm]?js$/.test(id.split('?')[0]) || !INCLUDE_RE.test(id) || EXCLUDE_RE.test(id)) return null;
      const out = trimGlslInCode(code);
      return out === null ? null : { code: out, map: null };
    },
  };
}
