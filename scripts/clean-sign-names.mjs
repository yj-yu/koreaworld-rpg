// 상가 간판 상호에서 붙여 쓴 지점명 빼기 (예: 카공족대방역점 -> 카공족, 파리바게뜨신길성애점은 런타임 프랜차이즈 표기로)
// 띄어 쓴 지점명(스타벅스 서울대입구역점)과 프랜차이즈 표기(씨유 -> CU)는 scripts/lib/sign-names.mjs cleanSignName으로 같이 정리하고, 상호가 남지 않는 항목은 뺍니다.
// 지명 어간: 서울 법정동, 자치구, 지하철역, 서울시 교차로명(public/data/seoul-intersections-raw.json)에서 뽑습니다.
// 사용: node scripts/clean-sign-names.mjs [--dry]  (public/chunks/s_*.json 의 이름 칸만 고쳐 씀)
import fs from 'node:fs';
import path from 'node:path';
import { cleanSignName } from './lib/sign-names.mjs';

const DRY = process.argv.includes('--dry');
const D = 'public/chunks';
const stems = new Set();
const addStem = n => {
  const s = String(n || '').replace(/\([^)]*\)/g, '').replace(/\s+/g, '').replace(/(역|동|구|사거리|삼거리|오거리|입구|시장|\d+가|\d+동|로터리|교차로)$/, '').replace(/\d+$/, '');
  if (s.length >= 2 && s.length <= 6 && /^[가-힣]+$/.test(s)) stems.add(s);
};
for (const d of JSON.parse(fs.readFileSync('public/data/seoul-dongs.json', 'utf8'))) { addStem(d.name); addStem(d.gu); }
for (const s of JSON.parse(fs.readFileSync('public/data/subway-stations.json', 'utf8')).stations) addStem(s.name);
if (fs.existsSync('public/data/seoul-intersections-raw.json')) for (const r of JSON.parse(fs.readFileSync('public/data/seoul-intersections-raw.json', 'utf8')).rows) { if (/(역|동|사거리|삼거리|오거리|입구|시장)$/.test(r[0])) addStem(r[0]); }

const KEEP = /(반점|주점|정육점|편의점|백화점|할인점|문구점|서점|매점|상점|철물점|양품점|전문점)$/;
const SUF = /(역지점|지점|역점|입구점|사거리점|삼거리점|오거리점|시장점|구청점|직영점|본점|\d*호점|점)$/;
export function stripGluedBranch(name) {
  const n = String(name || '');
  if (n.includes(' ') || KEEP.test(n) || !SUF.test(n)) return n;
  const m = n.match(SUF), head = n.slice(0, n.length - m[0].length);
  if (/^(직영점|본점|\d*호점)$/.test(m[0])) return head.length >= 2 ? head : n;
  // 가장 긴 지명 어간이 끝에 붙어 있으면 그 앞까지만
  // (두 지명이 붙은 신길대방점,홍대연남점은 두 번까지)
  let h = head, cut = 0;
  for (let round = 0; round < 2; round++) {
    let hit = 0;
    for (let k = Math.min(6, h.length - 2); k >= 2 && !hit; k--) if (stems.has(h.slice(-k))) { h = h.slice(0, -k); hit = 1; cut++; }
    if (!hit) break;
  }
  if (cut) return h;
  // 역점,입구점,사거리점처럼 지명이 분명한 꼬리인데 어간을 모르면 그대로 둠(추측 금지)
  return n;
}

let files = 0, changed = 0, total = 0;
const samples = [];
for (const f of fs.readdirSync(D)) {
  if (!/^s_-?\d+_-?\d+\.json$/.test(f)) continue;
  const p = path.join(D, f), all = JSON.parse(fs.readFileSync(p, 'utf8')), arr = all.filter(s => cleanSignName(stripGluedBranch(s[4])));
  let dirty = arr.length !== all.length;
  for (const s of arr) {
    total++;
    const c = cleanSignName(stripGluedBranch(cleanSignName(stripGluedBranch(s[4])))); // 두 번 적용해야 한 번에 고정점
    if (c !== s[4]) { if (samples.length < 30 && Math.random() < .05) samples.push(`${s[4]} -> ${c}`); s[4] = c; changed++; dirty = true; }
  }
  if (dirty) { files++; if (!DRY) fs.writeFileSync(p, JSON.stringify(arr)); }
}
console.log(`stems ${stems.size}, signs ${total}, renamed ${changed} in ${files} chunks${DRY ? ' (dry run)' : ''}`);
console.log(samples.join('\n'));
