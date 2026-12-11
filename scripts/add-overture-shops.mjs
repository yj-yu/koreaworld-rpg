// 상가정보 간판 자료(public/chunks/s_*.json) 보충: Overture Maps places(raw/overture/places.json, scripts/fetch-overture-places.py)
// 상가정보 빌드가 같은 좌표 가게를 4개까지만 남겨(--per-cell=4) 큰 상가 건물 전면이 비던 곳을 실제 상호로 채웁니다.
// - 이미 있는 청크 파일에만, 청크당 1200개 상한 안에서, 상가정보 상호와 겹치지 않는(같거나 서로 포함) 한글 상호만, 상가정보 뒤에 붙임(배치 우선순위 낮음)
// - 업종은 Overture basic_category를 간판 업종 6가지로 옮김(종교,학교,공공,공원,사무실 등은 뺌). 방향(yaw)은 40m 안 가장 가까운 상가정보 항목 것을 씀
// 출처: Overture Maps Foundation(CDLA Permissive 2.0, 일부 ODbL). 사용: node scripts/add-overture-shops.mjs [--dry]
// 다음에 scripts/clean-sign-names.mjs, scripts/audit-conflicts.mjs --fix 를 돌립니다
import fs from 'node:fs';
import { cleanSignName } from './lib/sign-names.mjs';
import { CHUNK_SIZE } from '../src/chunk-format.js';

const DRY = process.argv.includes('--dry');
const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin;
const CAT = {
  0: 'restaurant cafe coffee_shop casual_eatery bar fast_food_restaurant non_alcoholic_beverage_venue lounge food_and_drink food_and_beverage_store bakery',
  1: 'fashion_and_apparel_store convenience_store shopping personal_care_and_beauty_store flowers_and_gifts_store sporting_goods_store electronics_store books_music_and_video_store hardware_home_and_garden_store arts_crafts_and_hobby_store eyewear_store',
  2: 'hospital dental_clinic specialized_health_care surgery pharmacy_and_drug_store diagnostics_imaging_or_lab_service complementary_and_alternative_medicine health_care outpatient_care_facility',
  3: 'specialty_school education',
  4: 'personal_or_beauty_service gym fitness_studio real_estate_service wellness_service animal_or_pet_service travel_service laundry_service',
  5: 'hotel lodging bank_or_credit_union movie_theater music_venue',
};
const catOf = new Map();
for (const [k, v] of Object.entries(CAT)) for (const c of v.split(' ')) catOf.set(c, +k);

// --buildings: raw/overture/building-names.json(scripts/fetch-overture-building-names.py) 건물 이름을 업종 6(건물 이름판, 벽 간판 없이 꼭대기 간판만)으로
const BLD = process.argv.includes('--buildings');
const P = BLD ? (j => ({ release: j.release, rows: j.rows.map(([la, lo, nm]) => [la, lo, '_bld', nm]) }))(JSON.parse(fs.readFileSync('raw/overture/building-names.json', 'utf8')))
  : JSON.parse(fs.readFileSync('raw/overture/places.json', 'utf8'));
if (BLD) catOf.set('_bld', 6);
const byChunk = new Map();
for (const [lat, lon, c, raw] of P.rows) {
  const cat = catOf.get(c);
  if (cat === undefined || !/[가-힣]/.test(raw) || raw.length > 16) continue;
  const name = BLD ? raw.replace(/\s+/g, '') : cleanSignName(raw);
  if (!name || !/[가-힣]/.test(name)) continue;
  const x = (lon - O.lon) * O.kx, z = -(lat - O.lat) * O.kz, k = `${Math.floor(x / CHUNK_SIZE)}_${Math.floor(z / CHUNK_SIZE)}`;
  (byChunk.get(k) || byChunk.set(k, []).get(k)).push([x, z, cat, name]);
}

let added = 0, files = 0, full = 0;
for (const [k, cand] of byChunk) {
  const p = `public/chunks/s_${k}.json`;
  if (!fs.existsSync(p)) continue;
  const arr = JSON.parse(fs.readFileSync(p, 'utf8')), names = arr.map(s => s[4]), n0 = arr.length;
  const known = n => names.some(m => m === n || (n.length >= 3 && m.includes(n)) || (m.length >= 3 && n.includes(m)));
  for (const [x, z, cat, name] of cand) {
    if (arr.length >= (BLD ? 1260 : 1200)) { full++; break; }
    if (BLD ? names.includes(name) : known(name)) continue;
    let best = null, bd = 1600;
    for (const s of arr) { const d = (s[0] - x) ** 2 + (s[1] - z) ** 2; if (d < bd) { bd = d; best = s; } }
    if (!best && !BLD) continue;
    arr.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10, best ? best[2] : 0, cat, name]);
    names.push(name);
  }
  if (arr.length > n0) { added += arr.length - n0; files++; if (!DRY) fs.writeFileSync(p, JSON.stringify(arr)); }
}
console.log(`overture ${P.release}: added ${added} shops in ${files} chunks (${full} chunks hit the 1200 cap)${DRY ? ' (dry run)' : ''}`);
