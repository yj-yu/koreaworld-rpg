#!/usr/bin/env node
// Collects every Korean string the game can show and checks it against public/i18n/en.json.
// Sources: string and template literals in src/**/*.js, public/**/*.js, index.html and public/**/*.html
// (concatenations and template slots become {0}, {1}; HTML is split into text pieces), plus Korean
// values in the UI data files listed in DATA below.
// Usage:
//   node scripts/i18n-extract.mjs            prints counts
//   node scripts/i18n-extract.mjs --missing  writes the untranslated pieces to /tmp/i18n-missing.json
//   node scripts/i18n-extract.mjs --check    exits 1 when a piece has no English (used by tests/i18n-coverage.mjs)
// A piece counts as translated when the runtime translator (public/i18n/i18n.js) turns it into text
// without Hangul, or when it is listed in public/i18n/keep-ko.json (proper names kept in Korean on purpose).
import fs from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { parseAst } from 'rolldown/parseAst';

const SCRIPT = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(SCRIPT), '..');
const HAN = /[가-힣]/;
const PLACE = /^(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)$|(?:특별시|광역시|특별자치도|특별자치시|[가-힣]{2}도|시|군|구|동|읍|면|리|로|길|역|궁|문|산|천|강|섬|봉|공원|광장|시장)$/;
const SKIP_DIRS = new Set(['node_modules', 'lib', 'chunks', 'korea', 'models', 'textures', 'i18n', 'llm', 'rooms', 'countryside', 'grounds']); // rooms: public/interact/rooms draws only 3D writing inside shops, countryside: public/countryside only 3D signs and data keys. Both stay Korean
const DRAWN = /(?:markets[\\/](?:kit[\\/][a-z-]+|[a-z]+-signs)|beaches[\\/]shapes[\\/][a-z]+|places[\\/][a-z-]+-(?:art|shapes)|visit[\\/]west[\\/][a-z]+[\\/]build|retreats[\\/](?:forest|camp|spring)[\\/][a-z]+|(?:workshops-kr|stages)[\\/]board|temples[\\/]pieces[\\/][a-z]+|fivedays[\\/](?:stalls[\\/][a-z]+|regions)|visit[\\/]reserve[\\/](?:hall|range|screen)-build|sites[\\/]namdaemun-words|visit[\\/]naksan-signs|(?:markets|structs)[\\/]garak-(?:row|fascia|dock))\.js$/; // the same for the drawn signs of public/places, the reserve training rooms, public/beaches/shapes, public/visit/west, public/retreats and public/fivedays, whose regions.js is lists of counties: words for the screen belong in the other files
// Data files whose Korean strings reach the screen (menus, apps, quests, rooms, dialogue, news).
export const DATA = [
  'public/phone', 'public/interact', 'public/quests', 'public/racing', 'public/life', 'public/news', 'public/god', 'public/places',
  'public/data/npc', 'public/data/god', 'public/data/news', 'public/data/gov', 'public/data/economy', 'public/data/twin',
  'public/data/social/seoul-social.json', 'public/data/social/korea-social.json',
  'public/data/phone.json', 'public/data/phone-feed.json', 'public/data/city-interact.json', 'public/data/quests-catalog.json', 'public/data/world-static.json',
  'public/data/life.json', 'public/data/life-ui.json', 'public/data/demography.json', 'public/data/korea-demography.json',
  'public/data/community.json', 'public/data/racing-meta.json', 'public/data/racing-circuits.json', 'public/data/avatar-meta.json',
  'public/data/landmarks-meta.json', 'public/data/subway-meta.json', 'public/data/fleet-meta.json',
];
// Keys whose values are never shown: ids, paths, regexes, provenance notes, persona details that only feed the dialogue model
// (citizen names are romanized at runtime).
const HIDDEN_KEY = /^(professional_persona|sports_persona|arts_persona|travel_persona|culinary_persona|family_persona|cultural_background|skills_and_expertise|hobbies_and_interests|career_goals_and_ambitions|displayName|src|url|file|path|glb|id|uuid|note|notes|provenance|method|generator|license|source|sources|re|rx|regex|kw|match|schemaVersion)$/i;
// Particle placeholders from npc-story.js: {k|이에요} becomes "{k}이에요" or "{k}예요" depending on the last syllable.
const JO = { 이에요: '예요', 이야: '야', 을: '를', 이랑: '랑', 이: '가', 은: '는', 으로: '로' };
const looksRegex = s => /\||\\[sdwb]|\(\?|\[\^/.test(s) && !/\{\w+\|/.test(s);

function walk(dir, ext, out = []) {
  let ents;
  try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of ents) {
    const p = path.join(dir, e.name);
    if (DRAWN.test(p)) continue;
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(p, ext, out); }
    else if (ext.some(x => e.name.endsWith(x))) out.push(p);
  }
  return out;
}

const sq = s => s.replace(/\s+/g, ' ').trim();
// Split a string that may hold HTML into the text pieces a browser shows, plus title/placeholder/aria-label values.
function pieces(s) {
  const out = [];
  s.replace(/\b(?:title|placeholder|aria-label)=["']([^"']*)["']/g, (_, v) => { out.push(v); return ''; });
  for (const t of s.replace(/<!--[\s\S]*?-->/g, '').split(/<[^>]*>/)) out.push(t.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'));
  return out.map(sq).filter(t => HAN.test(t));
}

// Flatten a + chain or a template into text with {0} slots.
function flat(n) {
  if (!n) return null;
  if (n.type === 'Literal' && typeof n.value === 'string') return { s: n.value, k: 0 };
  if (n.type === 'TemplateLiteral') {
    let s = '';
    n.quasis.forEach((q, i) => { s += q.value.cooked ?? q.value.raw; if (i < n.expressions.length) s += '\u0000'; });
    return { s, k: n.expressions.length };
  }
  if (n.type === 'BinaryExpression' && n.operator === '+') {
    const a = flat(n.left) || { s: '\u0000', k: 1 }, b = flat(n.right) || { s: '\u0000', k: 1 };
    return { s: a.s + b.s, k: a.k + b.k };
  }
  return null;
}
const slots = s => { let i = 0; return s.replace(/\u0000+/g, () => '{' + i++ + '}'); };

function fromJs(code, file, add) {
  let ast;
  try { ast = parseAst(code, { sourceType: 'module', lang: 'js' }, file); }
  catch { try { ast = parseAst(code, { sourceType: 'script', lang: 'js' }, file); } catch (e) { console.warn('skip', path.relative(ROOT, file), e.message.split('\n')[0]); return; } }
  const seen = new Set();
  // the slot expressions of a + chain (not its own literal and template pieces, taken whole above)
  const inChain = n => {
    if (n.type === 'BinaryExpression' && n.operator === '+') { inChain(n.left); inChain(n.right); }
    else if (n.type === 'TemplateLiteral') visit(n.expressions, n);
    else if (!(n.type === 'Literal' && typeof n.value === 'string')) visit(n, null);
  };
  const visit = (n, parent) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { for (const x of n) visit(x, parent); return; }
    if (typeof n.type !== 'string') return;
    // Skip console messages, import paths, object keys and regexes.
    if (n.type === 'CallExpression' && n.callee?.type === 'MemberExpression' && n.callee.object?.name === 'console') return;
    if (n.type === 'ImportDeclaration' || n.type === 'ImportExpression') return;
    const isTop = (n.type === 'BinaryExpression' && n.operator === '+') && !(parent?.type === 'BinaryExpression' && parent.operator === '+');
    if (isTop || n.type === 'TemplateLiteral' || (n.type === 'Literal' && typeof n.value === 'string')) {
      if (!(parent?.type === 'Property' && parent.key === n && !parent.computed) && !seen.has(n.start)) {
        const f = flat(n);
        if (f && HAN.test(f.s)) {
          seen.add(n.start);
          for (const p of pieces(f.s)) add(slots(p), file);
          // pieces of the chain were taken whole; still look inside its slots (a nested template such as `<span>도장 ${a}/${b}</span>`)
          if (n.type !== 'TemplateLiteral' && n.type !== 'Literal') return void inChain(n);
        }
      }
    }
    for (const k in n) { if (k !== 'type' && k !== 'start' && k !== 'end') { const v = n[k]; if (v && typeof v === 'object') visit(v, n); } }
  };
  visit(ast.program ?? ast, null);
}

function fromHtml(code, file, add) {
  const scripts = [];
  // 이미 한국어와 영어를 같이 적은 정적 페이지(개인정보 처리방침 등)는 <!-- i18n:skip --> ... <!-- /i18n:skip --> 로 감싸 뺀다
  const html = code.replace(/<!-- i18n:skip -->[\s\S]*?<!-- \/i18n:skip -->/g, ' ').replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gi, (_, js) => { scripts.push(js); return ' '; }).replace(/<style\b[\s\S]*?<\/style>/gi, ' ');
  for (const p of pieces(html)) add(p, file);
  for (const js of scripts) fromJs(js, file, add);
}

function fromJson(v, file, add, key) {
  if (typeof v === 'string') {
    // A role tag such as 'w|' or 'f1|' (npc-story.js) is not a regex: strip it before the regex test (22차 비평: tagged lines were skipped, so 36 story lines had no English)
    const a = v.replace(/^[a-zN0-9]+\|(?=\S)/, '');
    if (!HAN.test(v) || HIDDEN_KEY.test(key || '') || looksRegex(a)) return;
    const forms = new Set([a.replace(/\{(\w+)\|([^}]*)\}/g, '{$1}$2'), a.replace(/\{(\w+)\|([^}]*)\}/g, (_, k, j) => '{' + k + '}' + (JO[j] ?? j))]);
    for (const f of forms) for (const p of pieces(f)) add(p.replace(/\{(\w+)\}/g, '{$1}'), file);
    return;
  }
  // [name, lat, lon] or [lat, lon, name] rows are facility and place names: romanized at runtime.
  if (Array.isArray(v)) { const nameRow = v.length >= 3 && v.length <= 6 && v.filter(x => typeof x === 'number').length >= 2; v.forEach(x => { if (!(nameRow && typeof x === 'string')) fromJson(x, file, add, key); }); return; }
  if (v && typeof v === 'object') for (const k in v) fromJson(v[k], file, add, k);
}

export function collect() {
  const map = new Map();
  const add = (s, file) => { s = sq(s); if (!HAN.test(s) || s.length > 400) return; const r = path.relative(ROOT, file).split(path.sep).join('/'); if (!map.has(s)) map.set(s, new Set()); map.get(s).add(r); };
  const js = [...walk(path.join(ROOT, 'src'), ['.js']), ...walk(path.join(ROOT, 'public'), ['.js'])];
  for (const f of js) fromJs(fs.readFileSync(f, 'utf8'), f, add);
  for (const f of [path.join(ROOT, 'index.html'), ...walk(path.join(ROOT, 'public'), ['.html'])]) if (fs.existsSync(f)) fromHtml(fs.readFileSync(f, 'utf8'), f, add);
  for (const d of DATA) {
    const p = path.join(ROOT, d);
    const files = fs.existsSync(p) && fs.statSync(p).isDirectory() ? walk(p, ['.json']) : fs.existsSync(p) ? [p] : [];
    for (const f of files) { try { fromJson(JSON.parse(fs.readFileSync(f, 'utf8')), f, add); } catch {} }
  }
  return map;
}

// Load the runtime translator in a sandbox so the check uses exactly the browser's matching rules.
export async function translator() {
  const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/i18n/en.json'), 'utf8'));
  const win = { __i18nStrict: true, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
  const doc = { documentElement: { lang: 'ko', nodeType: 0 }, baseURI: 'http://x/' };
  const ctx = vm.createContext({ window: win, document: doc, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'public/i18n/i18n.js'), 'utf8'), ctx);
  await win.__i18n.enable();
  const keep = fs.existsSync(path.join(ROOT, 'public/i18n/keep-ko.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'public/i18n/keep-ko.json'), 'utf8')) : [];
  const keepSet = new Set(keep.map(sq));
  // A {0} slot stands for runtime text: try it as a number and as a Latin word.
  return s => {
    if (keepSet.has(s)) return true;
    // Single syllables (name parts, unit glue) and grammar endings for the dialogue model are not shown alone.
    if (/^[가-힣]$/.test(s) || /^-[가-힣/ ]+$/.test(s)) return true;
    // Place names (every Korean word ends in an administrative or place suffix) are romanized at runtime.
    const ws = s.match(/[가-힣]+/g);
    if (ws.length <= 4 && ws.every(w => PLACE.test(w))) { win.__i18nStrict = false; const r = win.__i18n.tr(s.replace(/\{\w+\}/g, "1")); win.__i18nStrict = true; if (!HAN.test(r)) return true; }
    for (const fill of ['12', 'x']) {
      const t = s.replace(/\{\w+\}/g, fill);
      if (keepSet.has(t)) return true;
      const r = win.__i18n.tr(t);
      // Leftover place names are romanized at runtime.
      if (!HAN.test(r) || (r.match(/[가-힣]+/g) || []).every(w => PLACE.test(w))) return true;
    }
    return false;
  };
}

if (process.argv[1] && SCRIPT === path.resolve(process.argv[1])) {
  const map = collect();
  const ok = await translator();
  const miss = [...map.keys()].filter(s => !ok(s)).sort();
  const byFile = {};
  for (const s of miss) for (const f of map.get(s)) (byFile[f] ||= []).push(s);
  console.log('Korean pieces', map.size, 'untranslated', miss.length);
  if (process.argv.includes('--missing')) {
    fs.writeFileSync(path.join(tmpdir(), 'i18n-missing.json'), JSON.stringify(Object.fromEntries(miss.map(s => [s, [...map.get(s)].slice(0, 3)])), null, 1));
    console.log(Object.entries(byFile).sort((a, b) => b[1].length - a[1].length).slice(0, 40).map(([f, l]) => l.length + ' ' + f).join('\n'));
  }
  if (process.argv.includes('--check') && miss.length) {
    console.error(miss.slice(0, 30).map(s => '  ' + s + '  (' + [...map.get(s)][0] + ')').join('\n'));
    console.error('Add English for these to public/i18n/en.json (or proper names to public/i18n/keep-ko.json).');
    process.exit(1);
  }
}
