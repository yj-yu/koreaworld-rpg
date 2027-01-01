// 고속버스, 시외버스, 공항버스 노선: 한국어 위키백과 터미널 문서(CC BY-SA 4.0)의 노선 표와 행선지 목록. 읽은 판(revision)은 data/bus/coach/pages.tsv
// Coach routes from the terminal pages of Korean Wikipedia: timetabled rows and plain destination lists.
// 받기: node scripts/bus/coach/wiki.mjs get
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { grid, plain } from '../cities/gangwon-wiki.mjs';
import { hhmm } from '../lib.mjs';

const RAW = fileURLToPath(new URL('../../../raw/bus/coach-wiki.json', import.meta.url)), LIST = fileURLToPath(new URL('../../../data/bus/coach/pages.tsv', import.meta.url));
/** 문서 이름 → [판 번호, 본문] */
export const readPages = () => { if (!existsSync(RAW)) throw new Error('먼저 node scripts/bus/coach/wiki.mjs get'); return JSON.parse(readFileSync(RAW, 'utf8')); };
export const pageList = () => readFileSync(LIST, 'utf8').trim().split('\n').map(l => l.split('\t'));

// 링크를 표 풀이 뒤에도 알 수 있게 [[대상|글]]을 글⟦대상⟧로 바꾼다
const mark = s => s.replace(/<s>[\s\S]*?<\/s>|<del>[\s\S]*?<\/del>/g, '').replace(/\[\[(?!파일:|File:)([^\]|]*)(?:\|([^\]]*))?\]\]/g, (_, a, b) => `${b ?? a}\u27e6${a.trim()}\u27e7`).replace(/\u00b7/g, '\u3001');
/** 'A⟦B⟧' → { name: 'A', link: 'B' } */
export const place = v => { const m = /\u27e6([^\u27e7]*)\u27e7/.exec(v), name = v.replace(/\u27e6[^\u27e7]*\u27e7/g, '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/^['"\s]+|['"\s]+$/g, '').replace(/\s+/g, ' ').trim(); return { name, link: m?.[1] || '' }; };
const split = v => { const out = []; let d = 0, s = ''; for (const c of v) { if (/[(\u27e6[]/.test(c)) d++; if (/[)\u27e7\]]/.test(c)) d--; if (d <= 0 && /[,\u3001\n/]/.test(c)) { out.push(s); s = ''; } else s += c; } out.push(s); return out.map(place).filter(p => p.name && p.name.length < 30); };
const OLD = /과거|이전 ?(노선|운행)|폐지|폐선|중단|중지|연혁|없어진|사라진|예전/, CITY = /시내버스|마을버스|농어촌버스|좌석버스|광역버스|간선버스|지선버스|철도|지하철|전철|항공/;

/** 하루 횟수와 시간: { n, first, last, times } (모르는 값은 null) */
export function service(freq, table) {
  const f = plain(freq || ''), t = plain(table || ''), times = [...t.replace(/첫차|막차/g, '').matchAll(/(?<!\d)(\d{1,2}:\d{2})(?!\d)/g)].map(m => hhmm(m[1])).filter(Boolean);
  const n = /(\d+)\s*(?:~\s*(\d+)\s*)?회/.exec(f), gap = /(\d+)\s*(?:~\s*(\d+))?\s*(?:분|$)/.exec(f.replace(/\d+\s*(~\s*\d+)?\s*회/, '')), hour = /(\d+)\s*(?:~\s*(\d+))?\s*시간/.exec(f);
  const first = hhmm(/첫차\s*:?\s*(\d{1,2}:\d{2})/.exec(t)?.[1]), last = hhmm(/막차\s*:?\s*(\d{1,2}:\d{2})/.exec(t)?.[1]);
  const o = { n: n ? Math.round((+n[1] + +(n[2] || n[1])) / 2) : null, first, last, times: null };
  // 시각을 다 적은 칸: 차례로 늘어나는 앞부분만 (뒤에 반대편 출발 시각이 이어지기도 한다)
  if (!first && !last && times.length) { const T = [times[0]]; for (const v of times.slice(1)) { if (v <= T.at(-1)) break; T.push(v); } if (!o.n || Math.abs(T.length - o.n) <= 1) o.times = T; o.first = T[0]; o.last = T.at(-1); }
  if (!o.n && o.times) o.n = o.times.length;
  if (!o.n && (gap || hour)) { const g = gap ? (+gap[1] + +(gap[2] || gap[1])) / 2 : (+hour[1] + +(hour[2] || hour[1])) * 30; const a = o.first || '06:30', b = o.last || '21:00', m = v => +v.slice(0, 2) * 60 + +v.slice(3); if (g >= 5) { o.n = Math.max(2, Math.round((m(b) - m(a) + (m(b) < m(a) ? 1440 : 0)) / g) + 1); o.gap = g; } }
  return o;
}
/** 문서 하나 → { rows: [{ no, a, b, one, via, n, first, last, times, kind }], lists: [{ to, kind, note }] } */
export function parsePage(text) {
  const rows = [], lists = [], H = [];
  for (const part of mark(text).split(/(?=^\{\|)|(?<=^\|\})/m)) {
    if (!part.startsWith('{|')) { for (const m of part.matchAll(/^(=+)\s*(.*?)\s*=+\s*$/gm)) { H.length = m[1].length - 1; H[m[1].length - 1] = plain(m[2]); } continue; }
    const head = H.filter(Boolean).join(' > '); if (OLD.test(head) || CITY.test(head.replace(/\u27e6[^\u27e7]*\u27e7/g, ''))) continue;
    const kind = /공항/.test(head) ? 'airport' : /고속/.test(head) && !/시외/.test(H.at(-1) || '') ? 'highway' : /시외|직행|직통/.test(head) ? 'intercity' : '';
    const g = grid(part.replace(/\n\|\}\s*$/, '')), at = (h, re) => h.findIndex(c => c && re.test(c.v.replace(/\s/g, '')));
    let h = g.find(r => at(r, /운행구간/) >= 0 && at(r, /경유/) >= 0);
    if (h) {
      const im = at(h, /운행구간/), iv = at(h, /경유/), ir = at(h, /배차|횟수/), it = at(h, /시간표|시각/), i0 = at(h, /노선/);
      for (const r of g.slice(g.indexOf(h) + 1)) {
        const c = i => r[i]?.v || '', arrow = c(im + 1); if (!/[↔→←⇄⇔~]/.test(arrow) || iv - im !== 3) continue;
        const a = place(c(im).split('\n')[0]), b = place(c(im + 2).split('\n')[0]); if (!a.name || !b.name) continue;
        const label = plain(c(i0)).replace(/\u27e6[^\u27e7]*\u27e7/g, ''), via = /무정차|직통|논스톱/.test(c(iv)) && c(iv).length < 14 ? [] : split(c(iv).replace(/\s-\s|[~→]/g, ',')).filter(p => !/무정차|직통|경유|없음|^-$/.test(p.name));
        rows.push({ no: /\(?([A-Z]?\d{2,5}(?:-\d+)?)번?\)?\s*$/.exec(label)?.[1] || '', label: label.replace(/\s+/g, ' '), a, b, one: /↔|⇄|⇔|~/.test(arrow) ? 0 : /→/.test(arrow) ? 1 : -1, via, ...service(c(ir), c(it)), kind });
      }
      continue;
    }
    h = g.find(r => at(r, /행선지/) >= 0 && r.length <= 3); if (!h || at(h, /출발홈|승차홈|홈번호/) >= 0) continue;
    for (const r of g.slice(g.indexOf(h) + 1)) for (const p of split(r[at(h, /행선지/)]?.v || '')) lists.push({ to: p, kind });
  }
  return { rows, lists };
}
if (process.argv[2] === 'get') {
  const L = pageList(), out = {};
  for (let i = 0; i < L.length; i += 50) {
    const j = JSON.parse(execFileSync('curl', ['-sS', '--fail', '--retry', '8', '--retry-delay', '20', '--retry-all-errors', '-A', 'koop-bus-routes/1.0', `https://ko.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=ids%7Ccontent&rvslots=main&format=json&formatversion=2&revids=${L.slice(i, i + 50).map(l => l[1]).join('%7C')}`], { encoding: 'utf8', maxBuffer: 1e9 }));
    for (const p of j.query.pages) out[p.title] = [p.revisions[0].revid, p.revisions[0].slots.main.content];
    console.log(Object.keys(out).length + '/' + L.length); if (i + 50 < L.length) execFileSync('sleep', ['5']);
  }
  writeFileSync(RAW, JSON.stringify(out));
}
