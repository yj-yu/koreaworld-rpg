#!/usr/bin/env node
// 강원 농어촌 시군의 버스가 지나는 마을: 한국어 위키백과 버스 문서(CC BY-SA 4.0)의 노선 표. 아래 판(revision)을 그대로 읽는다
// 받기: node scripts/bus/cities/gangwon-wiki.mjs get (raw/bus/gangwon-wiki.json에 한 번에 받는다). 보기: node scripts/bus/cities/gangwon-wiki.mjs [시군]
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FILE = fileURLToPath(new URL('../../../raw/bus/gangwon-wiki.json', import.meta.url));
/** 시군 → [문서 이름, 판 번호, 판 날짜] */
export const PAGES = {
  donghae: ['동해시의 시내버스', 42373091, '2026-08-24'], samcheok: ['삼척시의 시내버스', 42698060, '2026-10-24'], taebaek: ['태백시의 시내버스', 42135470, '2026-07-17'],
  sokcho: ['속초시의 시내버스', 42974781, '2026-12-11'], yangyang: ['양양군의 농어촌버스', 42700942, '2026-10-24'], inje: ['인제군의 농어촌버스', 42974852, '2026-12-11'],
  yanggu: ['양구군의 농어촌버스', 42521385, '2026-09-19'], hwacheon: ['화천군의 농어촌버스', 41317326, '2026-02-09'], cheorwon: ['철원군의 농어촌버스', 40279687, '2025-07-15'],
  hongcheon: ['홍천군의 농어촌버스', 39207770, '2025-04-13'], hoengseong: ['횡성군의 농어촌버스', 42148140, '2026-07-20'], yeongwol: ['영월군의 농어촌버스', 40229415, '2025-07-07'],
  goseong: ['강원 고성군의 농어촌버스', 42818538, '2026-11-12'],
  jeongseon: ['정선군의 농어촌버스', 42502987, '2026-09-16'],
};
export const plain = s => s.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>|<!--[\s\S]*?-->/g, '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '').replace(/\{\{[^{}]*\}\}/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[https?:\S+\s*([^\]]*)\]/g, '$1').replace(/'{2,}/g, '').replace(/&nbsp;/g, ' ').trim();

/** 위키 표 하나 → 병합된 칸을 풀어 놓은 줄들 */
// Only accept a complete breakdown for one group of route numbers.
// Notes about holidays, directions and individual departures are not totals.
export function routeRuns(ids, total, note) {
  if (ids.length < 2 || !note || new Set(ids).size !== ids.length) return;
  const counts = new Map();
  let sum = 0;
  for (const term of note.split('+')) {
    const match = /^\s*(\d+(?:-\d+)?번(?:\s*,\s*\d+(?:-\d+)?번)*)\s*(각)?\s*(\d+)회\s*$/.exec(term);
    if (!match) return;
    const numbers = match[1].split(',').map(x => x.trim().slice(0, -1));
    if (numbers.length > 1 && !match[2]) return;
    const runs = Number(match[3]);
    if (!Number.isSafeInteger(runs) || !runs) return;
    for (const no of numbers) {
      if (!ids.includes(no) || counts.has(no)) return;
      counts.set(no, runs);
      sum += runs;
    }
  }
  if (sum === total && counts.size === ids.length) return counts;
}

export function grid(text) {
  const rows = [], span = []; let row = null;
  const cell = (raw, head) => {
    const m = /^((?:\s*[\w-]+\s*=\s*(?:"[^"]*"|[^\s|"]+))+\s*|\s*)\|(?!\|)/.exec(raw), at = m ? m[1] : '', v = plain(m ? raw.slice(m[0].length) : raw), n = k => +(new RegExp(k + '\\s*=\\s*"?(\\d+)').exec(at)?.[1] || 1);
    const note = /^\s*\d+\s*회\s*<ref>([^<>]+)<\/ref>\s*$/.exec(raw)?.[1];
    let c = 0; while (row[c] !== undefined) c++;
    for (let i = 0; i < n('colspan'); i++) { row[c + i] = { v, head, note, id: raw + rows.length + ':' + c }; if (n('rowspan') > 1) span[c + i] = { cell: row[c + i], left: n('rowspan') - 1 }; }
  };
  const next = () => { row = []; rows.push(row); for (const [i, s] of span.entries()) if (s?.left > 0) { row[i] = s.cell; s.left--; } };
  let buf = null, head = false; const flush = () => { if (buf !== null) { if (!row) next(); for (const c of buf.split(head ? /\|\||!!/ : /\|\|/)) cell(c, head); } buf = null; };
  for (const line of text.split('\n').slice(1)) {
    if (/^\s*\|\+/.test(line)) { flush(); continue; }
    if (/^\s*\|-/.test(line)) { flush(); next(); continue; }
    const m = /^\s*([|!])(?!\})(.*)$/.exec(line); if (m) { flush(); head = m[1] === '!'; buf = m[2].replace(/^\|/, ''); } else if (buf !== null) buf += '\n' + line;
  }
  flush(); return rows.filter(r => r.length);
}
/** 경유지 글 → [이름, 방향, 일부만]. 방향: 2 양쪽, 1 갈 때만, 0 올 때만. "(→ 가, 나 →/← 다 ←)"는 가, 나가 갈 때, 다가 올 때. 화살표 없는 괄호는 일부 차만 지난다 */
function via(s) {
  const out = [], add = (t, dir, some) => { for (const n of t.split(/[,→←]/)) { const w = n.trim(); if (w && !/역순|^일\s*\d회|^내부$/.test(w)) out.push([w, dir, some]); } };
  s = s.replace(/^[^|]*\|(?=[^|]*$)/, '').replace(/\s+/g, ' ').replace(/ -(?= |$)|^- /g, ' , ').replace(/([가-힣\d])\([^()→←]*\)/g, '$1'); // 정선은 " - "로 잇는다. 이름에 붙은 괄호는 설명이다
  for (const t of s.match(/\([^()]*\)?|[^()]+/g) || []) {
    if (t[0] !== '(') { add(t, 2, false); continue; }
    for (const u of t.replace(/[()]/g, '').split('/')) add(u, u.includes('→') ? 1 : u.includes('←') ? 0 : 2, !/[→←]/.test(u));
  }
  return out;
}
/** 시군의 노선: { no, from, to, one(한 방향), via, runs } */
export function wikiRoutes(slug) {
  if (!existsSync(FILE)) throw new Error('먼저 node scripts/bus/cities/gangwon-wiki.mjs get');
  const text = JSON.parse(readFileSync(FILE, 'utf8'))[slug].replace(/\{\{지역 이동[\s\S]*/, ''), out = [];
  let title = '';
  for (const part of text.split(/(?=^\{\|)|(?<=^\|\})/m)) {
    if (!part.startsWith('{|')) { title = [...part.matchAll(/^=+\s*(.*?)\s*=+\s*$/gm)].at(-1)?.[1] || title; if ([...part.matchAll(/^=+\s*(.*?)\s*=+\s*$/gm)].some(m => /타 시|타 지역|다른 지역|폐선/.test(m[1]))) break; continue; }
    const g = grid(part), h = g.find(r => r.some(c => /경유지/.test(c?.v))); if (!h) continue;
    const at = re => h.findIndex(c => c && re.test(c.v.replace(/\s/g, ''))), iv = at(/경유지/), im = at(/운행구간/), ir = at(/횟수|배차/), nos = h.map((c, i) => /노선/.test(c?.v) ? i : -1).filter(i => i >= 0 && i < im);
    for (const r of g.slice(g.indexOf(h) + 1)) {
      const c = i => r[i]?.v || '', names = c(nos.at(-1)).split('\n').map(s => s.trim()).filter(Boolean); if (!names.length || !c(im)) continue;
      const ar = c(im + 1), a = c(im).split('\n')[0].trim(), bs = c(im + 2).split('\n')[0].split(/\u00b7/).map(x => x.trim()), b = bs.pop(), // 가운뎃점으로 이은 곳은 차례로 들른다
        rt = c(ir), n = /([\d.]+)\s*회/.exec(rt), v = [...via(c(iv)), ...bs.map(x => [x, 2, false])];
      const one = ar.includes('→') ? 1 : ar.includes('←') ? -1 : 0;
      // "각 2회"로 여러 번호를 한 줄에 적은 표
      const ids = names.filter(s => /^[\d-]+(?:-\d+)?$/.test(s)), label = names.filter(s => !ids.includes(s) && !/^(좌석|일반|순환)$/.test(s)).join(' ');
      const exact = n && routeRuns(ids, Number(n[1]), r[ir]?.note);
      const share = /각/.test(rt) ? 1 : Math.max(1, ids.length) * g.filter(q => q !== r && q[ir] && q[ir] === r[ir] && q[nos.at(-1)] !== r[nos.at(-1)]).length + Math.max(1, ids.length);
      for (const no of ids.length ? ids : [names.join(' ')]) out.push({ no, label, town: nos.length > 1 ? c(nos[0]).replace(/\s+/g, ' ') : '', title, from: a, to: b, sub: c(im + 2).split('\n')[1] || '', one, via: v, runs: exact?.get(no) ?? (n ? Math.max(1, Math.round(n[1] / share)) : 0) });
    }
  }
  // 갈 때와 올 때의 기점이 달라 두 줄로 적은 노선은 하나로
  const pair = []; for (const r of out) { const p = pair.at(-1); if (p && p.no === r.no && p.one > 0 && r.one < 0) { p.one = 0; p.back = r.from; } else pair.push(r); }
  return pair;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'get') {
    const ids = Object.values(PAGES).map(p => p[1]).join('|');
    const j = JSON.parse(execFileSync('curl', ['-sS', '-m', '40', '-A', 'bus-route-reader/1.0', '-G', 'https://ko.wikipedia.org/w/api.php', '--data-urlencode', 'revids=' + ids, '-d', 'action=query&format=json&formatversion=2&prop=revisions&rvprop=ids|content&rvslots=main'], { maxBuffer: 1e8 }).toString());
    const by = new Map(j.query.pages.flatMap(p => p.revisions.map(r => [r.revid, r.slots.main.content])));
    writeFileSync(FILE, JSON.stringify(Object.fromEntries(Object.entries(PAGES).map(([k, p]) => [k, by.get(p[1])])))); console.log('받음', by.size);
  } else for (const slug of process.argv[2] ? [process.argv[2]] : Object.keys(PAGES)) { const r = wikiRoutes(slug); console.log('==', slug, r.length); if (process.argv[2]) for (const x of r) console.log([x.town, x.no, x.label, x.from + (x.one > 0 ? '→' : x.one < 0 ? '←' : '↔') + x.to + (x.sub && '/' + x.sub), x.via.map(([n, d, o]) => (o ? '(' : '') + ['←', '→', ''][d] + n).join(','), x.runs].join(' | ')); }
}
