// 목격담 (docs/STORY.md '시민이 당신을 알아채는 순간'): 스카이 슈트로 낮게 날면 거리 시민이 멈춰 올려다보고 사진을 찍는다(npc.js 원래 반응, a.fr).
// 이 모듈은 그 반응을 센다(먼 군중의 이름 없는 행인도 같은 비율로). 한 번 나는 동안 5명 넘게 보면 그 동네 소식에 목격담이 하나 오르고(구마다 하루 한 번),
// 본 시민은 그날 폰 피드에 짧은 글을 쓴다. 하늘을 나는 것은 놀이(신의 권능)이고, 목격담도 그 놀이의 일부다.
// 번들 밖 모듈. 처음 하늘 걸음(G, 날기 단추)을 쓸 때 불러온다. 1초에 한 번 모드만 보고, 날고 있을 때만 둘레 시민을 센다.
// 저장: window.__god.s.sg[uuid] = [날짜, 동, 구, 사진 찍음 1/0], s.sgn = { [날짜|구]: 1 } (소식 올린 구)
const D = globalThis.document;
const G = () => globalThis.__game, god = () => globalThis.__god || { s: {}, sv() {} };
const L = s => globalThis.__i18n?.tr?.(s) ?? s;
import { kday as gday } from '../lib/streak.js';
const kday = () => gday(); // 31차: 게임 날짜 (lib/game-day.js, 시계를 밤에서 아침으로 넘기면 다음 날)
export const NEWS_AT = 5, KEEP = 120;

/** 한 번의 비행에서 본 사람 수로 소식을 올릴지 (구마다 하루 한 번) */
export const shouldPost = (seen, posted) => seen >= NEWS_AT && !posted;
/** 소식 제목 (한국어 원문, 영어는 en.json의 {0}, {1} 틀) */
export const headline = (dong, n) => `${dong} 하늘에 사람이 날아다닌다는 목격담 ${n}건`;

let tm = 0, fl = null;
export function start() {
  if (tm) return;
  tm = setInterval(() => {
    const g = G(); if (!g?.st || D.hidden) return;
    if (g.st.mode !== 'fly') { if (fl) end(); return; }
    const [dong, gu] = g.place?.() || [];
    if (fl && gu && fl.place?.[1] && gu !== fl.place[1]) end(); // 구가 바뀌면 그 구의 목격담은 따로 센다
    fl ||= { seen: new Map(), last: new Map(), anon: new Set(), place: null };
    if (dong) fl.place = [dong, gu];
    for (const a of g.npc?.active || []) {
      const n = a.npc; if (!n?.uuid || a.isCrowd || +n.age < 13 || n.uuid === g.npc?.life?.n?.uuid) continue;
      // 시민이 올려다본 순간 npc.js가 a.fr(그 시민의 시계)을 새로 적는다. 바뀐 것만 센다
      if (a.fr != null && fl.last.get(n.uuid) !== a.fr) { fl.last.set(n.uuid, a.fr); if (!fl.seen.has(n.uuid)) fl.seen.set(n.uuid, [fl.place?.[0] || '', fl.place?.[1] || '', a.ph ? 1 : 0, a.x, a.z]); }
    }
    // 먼 군중(이름 없는 행인, ambient-crowd.js)도 본다: 45 m 안, 낮게(지면 4~60 m) 날 때, 가까운 시민과 같은 비율(10명 중 4명)로 올려다본다고 센다
    const A = g.npc?.ambient?.sim, P = g.st.pos, gy = g.heightAt?.(P.x, P.z), alt = P.y - (Number.isFinite(gy) ? gy : P.y);
    if (A && alt > 4 && alt < 60) for (let i = 0; i < A.N; i++) if (A.ch[i] && A.seed[i] % 10 < 4 && Math.hypot(A.x[i] - P.x, A.z[i] - P.z) < 45) fl.anon.add(A.seed[i]);
    if (fl.seen.size + fl.anon.size >= NEWS_AT) post();
  }, 1000);
}

function end() { save(); fl = null; }
function save() {
  if (!fl?.seen.size) return;
  const s = god().s, sg = s.sg ||= {}, dy = kday();
  for (const [u, v] of fl.seen) { delete sg[u]; sg[u] = [dy, v[0], v[1], v[2]]; }
  const k = Object.keys(sg); for (const x of k.slice(0, Math.max(0, k.length - KEEP))) delete sg[x];
  god().sv();
}
async function post() {
  const s = god().s, dy = kday(), gu = fl.place?.[1] || '', key = dy + '|' + gu;
  const all = fl.seen.size + fl.anon.size; if (!shouldPost(all, (s.sgn ||= {})[key])) return;
  s.sgn[key] = 1; for (const k of Object.keys(s.sgn)) if (!k.startsWith(dy)) delete s.sgn[k];
  save();
  const g = G(), news = g.news || await g.ensureNews?.().catch(() => null) || g.news;
  const ph = [...fl.seen.values()].filter(v => v[2]).length;
  news?.post?.({ id: 'sighting:' + key, e: '👀', n: L(headline(fl.place?.[0] || gu, all)), b: [L('동네 목격담'), L(gu), ph ? L(`사진 ${ph}장`) : ''].filter(Boolean).join(', '), dur: 40 * 6e4 }); // 자리(x, z)를 주지 않는다: '여기 있어요' 카드가 아니라 소식 띠와 기록으로만 (내가 낸 소식이 내 자리에 뜨면 어색하고 역 안내와 겹친다)
}
