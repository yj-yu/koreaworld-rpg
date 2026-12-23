#!/usr/bin/env node
// 시작 화면의 시민 후보 묶음 (public/who/<n>.json)과 얼굴 사진 (public/who/f/<id>.webp). 읽는 곳: public/npc/who-deck.js
//   node scripts/build-who-deck.mjs            사람을 다시 뽑는다 (몇 초)
//   node scripts/build-who-deck.mjs --check    저장된 묶음이 지금 인구 자료와 맞는지, 모두 얼굴이 있는지만 본다
//   node scripts/build-who-deck.mjs --faces [--part=0/4] [--all] [--ids=a,b]   없는 얼굴을 그린다. 얼굴, 머리, 옷이 바뀌면 --all
// 인구 표본(public/population-v1)의 20세 이상을 동네, 나이 순서로 세워 같은 간격으로 뽑으므로 지역과 나이의 비율이 표본과 같다.
// 서울 몫에는 관계와 이야기가 있는 이름 있는 시민(spawn-pool.json)을 먼저 넣는다. 묶음의 첫째와 일곱째는 서울 사람이다:
// 아무것도 고르지 않고 시작하는 사람은 가장 자세히 지은 도시에서 시작한다.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { censusRow, clock, decodeTile, tileKey } from '../public/npc/population-clock.js';
import { censusCitizen } from '../public/npc/npc-sim.js';
import { fromNpc } from '../public/npc/psyche.js';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/who'), FACES = path.join(OUT, 'f'), PACKS = 200, EACH = 12, HALF = EACH / 2;
const read = f => fs.readFileSync(path.join(ROOT, f)), json = f => JSON.parse(read(f)), arg = k => process.argv.find(a => a.startsWith('--' + k + '='))?.slice(k.length + 3);
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); return (h ^ (h >>> 13)) >>> 0; };
const SIDO = { 서울특별시: '서울', 부산광역시: '부산', 대구광역시: '대구', 인천광역시: '인천', 광주광역시: '광주', 대전광역시: '대전', 울산광역시: '울산', 세종특별자치시: '세종', 경기도: '경기', 강원특별자치도: '강원', 충청북도: '충북', 충청남도: '충남', 전북특별자치도: '전북', 전라북도: '전북', 전라남도: '전남', 경상북도: '경북', 경상남도: '경남', 제주특별자치도: '제주' };
const SIDO_EN = { 서울: 'Seoul', 부산: 'Busan', 대구: 'Daegu', 인천: 'Incheon', 광주: 'Gwangju', 대전: 'Daejeon', 울산: 'Ulsan', 세종: 'Sejong', 경기: 'Gyeonggi', 강원: 'Gangwon', 충북: 'Chungbuk', 충남: 'Chungnam', 전북: 'Jeonbuk', 전남: 'Jeonnam', 경북: 'Gyeongbuk', 경남: 'Gyeongnam', 제주: 'Jeju' };
const plain = s => s.replaceAll(String.fromCharCode(0xb7), ', ');

async function translator() {
  const dict = json('public/i18n/en.json'), win = { __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
  const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'ko', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} }, URL, fetch: () => win.__i18nDict });
  vm.runInContext(read('public/i18n/i18n.js').toString(), ctx); await win.__i18n.enable();
  const jobs = json('data/who-jobs-en.json'), missing = new Set(), { tr, place } = win.__i18n;
  const job = ko => {
    if (!ko || ko === '무직') return 'Local resident';
    const was = /^전직 (.+), 현재 구직중$/.exec(ko); if (was) return 'Former ' + job(was[1]).replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase()) + ', job hunting';
    if (jobs[ko]) return jobs[ko];
    const en = dict[ko] ? tr(ko) : ''; if (!en) missing.add(ko); return en || ko;
  };
  // '수진2동'은 수진동의 둘째 구역이다: Sujin 2-dong
  const spot = ko => { const [sido, ...rest] = ko.split(' '); return [...rest.map(w => { if (/[^\d]\.|\d\.\D/.test(w)) return w.split('.').map(x => spot('x ' + (/동$/.test(x) ? x : x + '동')).replace(/, $/, '')).join(' and '); const m = /^(.+?)([\d.]+)(가?)([동가리])$/.exec(w); return m ? place(m[1] + m[4]).replace(/-(\w+)$/, ` ${m[2]}${m[3] && '-ga'}-$1`) : place(w); }).reverse(), SIDO_EN[sido] || ''].join(', '); };
  return { job, spot, missing };
}

async function deck() {
  const gz = k => { const b = zlib.gunzipSync(read('public/population-v1/' + k + '.bin')); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  const meta = JSON.parse(new TextDecoder().decode(gz('index'))), codes = new Uint8Array(gz('clock')), sim = clock(codes), en = await translator();
  sim.advance({ day: 4, slot: 40, weekend: false, vacation: false }); // 마음 모형에는 평일 하루의 근무와 통근 시간을 넣는다
  const adults = [];
  for (const cell of meta.tiles) {
    const t = decodeTile(gz(cell));
    for (let i = 0; i < t.id.length; i++) if ((t.sexage[i] & 127) >= 20 && tileKey(t.x[i] / 500, t.z[i] / 500) === cell) adults.push([meta.dong[t.dong[i]], t.sexage[i] & 127, t.id[i], cell, t, i]);
  }
  adults.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1] || a[2] - b[2]));
  const total = PACKS * EACH, step = adults.length / total, drawn = Array.from({ length: total }, (_, i) => adults[Math.floor((i + (hash('who' + i) % 1000) / 1100) * step)]);
  const place = ko => { const [sido, ...rest] = ko.split(' '); return [SIDO[sido], ...rest].join(' ').replaceAll(String.fromCharCode(0xb7), '.').replace(/시(?=\S+구( |$))/, '시 '); };
  const resident = ([dong, age, id, cell, t, i]) => {
    const n = censusCitizen(censusRow(t, meta, sim, i)), d = fromNpc(n), at = ({ lat, lon }) => [+lat.toFixed(5), +lon.toFixed(5)], p = place(dong), j = t.index[i];
    return { u: 'census:' + id, nm: n.displayName, a: age, s: +(n.sex === '여자'), o: plain(n.occupation), oe: en.job(plain(n.occupation)), p, pe: en.spot(p), f: t.unit[i] & 7, d: brief(d), c: cell, k: [codes[j], codes[meta.count + j]], h: at(n.anchors.home), ...(t.work[i] ? { w: at(n.anchors.work) } : {}) };
  };
  const brief = d => [d.fz, d.emp ? 1 : 0, Math.round(d.inc), +d.workH.toFixed(2), +d.commH.toFixed(2), d.ties];
  const pool = json('public/data/npc/spawn-pool.json'), pick = json('public/data/npc/who-pick.json'), cards = new Map(pick.c.map(c => [c[0], c])), cast = new Map(json('public/data/npc/seoul-citizens.json').citizens.map(n => [n.uuid, n]));
  const named = pool.c.map(([u, blocks]) => {
    const n = cast.get(u), [, acts, d, job] = cards.get(u), o = plain(job || n.occupation), p = '서울 ' + n.districtShort;
    return { u, nm: n.displayName, a: n.age, s: +/여/.test(n.sex), o, oe: en.job(o), p, pe: en.spot(p), f: d[0], d, b: blocks.map(([from, to, e], i) => { const [lat, lon, hd, stn] = pool.exits[e]; return [from, to, lat, lon, hd, stn, pick.act[acts[i]]]; }) };
  });
  const mixed = list => list.map(x => [hash('mix' + (x.u || x[2])), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const inSeoul = a => a[0].startsWith('서울'), seoul = mixed([...named, ...mixed(drawn.filter(inSeoul)).slice(named.length).map(resident)]), others = mixed(drawn.filter(a => !inSeoul(a)).map(resident));
  const packs = Array.from({ length: PACKS }, () => Array(EACH));
  for (const at of [0, HALF]) for (const p of packs) p[at] = seoul.shift();
  const rest = mixed([...seoul, ...others]);
  for (const p of packs) for (let i = 0; i < EACH; i++) p[i] ||= rest.pop();
  if (rest.length || packs.flat().some(p => !p)) throw Error('The packs do not add up');
  if (new Set(packs.flat().map(p => p.u)).size !== total) throw Error('Somebody was drawn twice');
  if (en.missing.size) { console.error([...en.missing].join('\n')); throw Error(en.missing.size + ' jobs have no English: add them to data/who-jobs-en.json'); }
  return packs;
}

const name = u => u.replace(/^census:/, '') + '.webp';
async function faces(packs) {
  fs.mkdirSync(FACES, { recursive: true });
  const [part, parts] = (arg('part') || '0/1').split('/').map(Number), ids = arg('ids')?.split(','), all = process.argv.includes('--all');
  const list = packs.flat().filter((p, i) => i % parts === part && (ids ? ids.includes(p.u) : all || !fs.existsSync(path.join(FACES, name(p.u))))), cast = new Map(json('public/data/npc/seoul-citizens.json').citizens.map(n => [n.uuid, n]));
  const { chromium } = createRequire(import.meta.url)(path.join(process.env.NODE_PATH || path.join(path.dirname(process.execPath), '..', 'lib', 'node_modules'), 'playwright')), TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' };
  const server = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><script type=importmap>{"imports":{"three":"/three/build/three.module.js"}}</script>'); }
    fs.readFile(path.join(ROOT, u.startsWith('/three/') ? 'node_modules' : 'public', u), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); });
  }).listen(0, '127.0.0.1'); await new Promise(ok => server.once('listening', ok));
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    for (let at = 0; at < list.length; at += 60) { // 새 쪽마다 묵은 그림과 모양을 비운다
      const page = await browser.newPage(); page.on('pageerror', e => console.error(e.message)); await page.goto(`http://127.0.0.1:${server.address().port}/`);
      await page.evaluate(async () => {
        const T = await import('three'); globalThis.__koopLib = { THREE: T, getSh: () => ({}), lruG: (m, k) => m.get(k), ldJ: (k, d) => d, mkEl: t => document.createElement(t), makeGeo: () => new T.BufferGeometry() };
        const [{ createPeople }, { createProps }, { createSolo }, { createPoser }, { lookFrom }, { loadMotion }, { photograph }, { citizenAvatar }, { pickCitizenArchetype, setNpcTemplates }] = await Promise.all(['/people/people.js', '/people/props.js', '/people/actor.js', '/people/poser.js', '/people/wardrobe.js', '/avatar/motion-clips.js', '/ui/people-photo.js', '/npc/citizen-avatar.js', '/npc/core.js'].map(f => import(f)));
        setNpcTemplates(await (await fetch('/data/npc/templates.json')).json());
        const COVER = /hat|cap|beanie|beret|helmet|straw|mask/, bank = await loadMotion('/avatar-assets/motion.bin'), stage = { THREE: T, bank, people: createPeople({ THREE: T, base: '/people-packs/' }), props: createProps({ THREE: T }) }, renderer = new T.WebGLRenderer(), c = document.createElement('canvas'); c.width = 120; c.height = 150;
        // 게임에서 그 사람에게 깃들었을 때와 같은 얼굴, 머리, 안경 (people/player.js lookOf). 옷은 봄가을 차림
        // 증명사진처럼 모자와 마스크는 벗는다. 앞의 몇 사람을 남겨 두면 셰이더를 사람마다 다시 만들지 않는다
        const kept = [];
        globalThis.shoot = async n => {
          const look = lookFrom(citizenAvatar(n), { id: n.uuid, age: +n.age, season: 'm', temp: 15, job: pickCitizenArchetype(n).split('-')[1] }); look.props = (look.props || []).filter(p => !COVER.test(p.name));
          const s = await createSolo(stage, look, n.uuid);
          createPoser(bank, s.person).apply({ clip: 'stand', phase: 0 }, []); s.person.face.set({ smile: .3, ...s.look.mood }); s.person.settle(0);
          await photograph(T, renderer, s, c, { view: 'face', yaw: -.1, background: 0xb9c1c6 }); kept.push(s); if (kept.length > 6) kept.shift().dispose(); return c.toDataURL('image/webp', .8).split(',')[1];
        };
      });
      for (const p of list.slice(at, at + 60)) fs.writeFileSync(path.join(FACES, name(p.u)), Buffer.from(await page.evaluate(n => shoot(n), cast.get(p.u) || { uuid: p.u, age: p.a, sex: p.s ? '여자' : '남자', occupation: p.o, displayName: p.nm }), 'base64'));
      await page.close(); console.log(`faces ${Math.min(at + 60, list.length)} / ${list.length}`);
    }
  } finally { await browser.close(); server.close(); }
}

const packs = await deck(), files = Object.fromEntries([['list.json', { v: 1, packs: PACKS }], ...packs.map((p, i) => [i + '.json', p])].map(([k, v]) => [k, JSON.stringify(v) + '\n']));
if (process.argv.includes('--check')) {
  const stale = Object.entries(files).filter(([k, v]) => { try { return fs.readFileSync(path.join(OUT, k), 'utf8') !== v; } catch { return true; } }), want = new Set(packs.flat().map(p => name(p.u))), have = new Set(fs.readdirSync(FACES));
  if (stale.length) throw Error(`public/who is stale (${stale.length} files): run node scripts/build-who-deck.mjs`);
  for (const f of want) if (!have.delete(f)) throw Error('No face for ' + f + ': run node scripts/build-who-deck.mjs --faces');
  if (have.size) throw Error('Faces of nobody: ' + [...have].slice(0, 5));
  console.log(`who deck ok: ${want.size} citizens`);
} else {
  fs.mkdirSync(OUT, { recursive: true }); for (const [k, v] of Object.entries(files)) fs.writeFileSync(path.join(OUT, k), v);
  console.log(`who deck: ${packs.flat().length} citizens, ${(Object.values(files).reduce((a, v) => a + v.length, 0) / 1024 / PACKS).toFixed(1)} KB a pack`);
  if (process.argv.includes('--faces')) await faces(packs);
}
