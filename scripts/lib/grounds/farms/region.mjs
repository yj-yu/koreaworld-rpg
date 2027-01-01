// The county of a farm and what it is known for. MEASURED: borders of the counties (public/data/nature/farm-districts.bin). ESTIMATED: every share.
//   Known greenhouse crops: melons of Seongju (../../../../public/countryside/roadside/crops.js names the source), strawberries of Nonsan, Sancheong, Damyang, Jinju and
//   Miryang as there; the others are common knowledge: watermelons of Haman, tomatoes of Buyeo and Chuncheon, cucumbers of Gurye, perilla of Geumsan and Miryang,
//   peppers of Changwon and Gimhae, lettuce near the capital, flowers of Goyang and Gimhae.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { hash } from '../../../../public/nature/kit.js';
import { regionAt } from '../../../../public/nature/farmland-plan.js';
import { readFarmDistricts } from '../../../../public/nature/farm-districts.js';
import { dairyShare } from '../../../../public/countryside/animals/sheds.js';
import { CROPS } from '../../../../public/grounds/farms/format.js';

const DATA = new URL('../../../../public/data/nature/', import.meta.url);
const data = JSON.parse(readFileSync(new URL('farmland.json', DATA)));
const bytes = inflateSync(readFileSync(new URL('farm-districts.bin', DATA)));
const districtAt = readFarmDistricts(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), data);

const KNOWN = {
  melon: '성주군 고령군 칠곡군 달성군',
  strawberry: '논산시 산청군 담양군 진주시 밀양시 하동군 고령군 완주군 홍성군 거창군 합천군',
  watermelon: '함안군 의령군 고창군 부여군 음성군 진천군 창녕군',
  tomato: '부여군 춘천시 화천군 철원군 광주시 김해시 장수군',
  cucumber: '구례군 상주시 천안시 순천시 고흥군 공주시 홍천군',
  perilla: '금산군 밀양시',
  pepper: '창원시 김해시 광양시 진주시 남원시 인제군',
  lettuce: '하남시 남양주시 용인시 이천시 익산시 고양시 양평군 포천시',
  flowers: '고양시 김해시 구미시 과천시 태안군 파주시',
};
const COUNTIES = {};
for (const [crop, names] of Object.entries(KNOWN)) for (const n of names.split(' ')) (COUNTIES[n] ||= []).push(crop);
/** What is grown everywhere, by its share */
const USUAL = [['strawberry', .2], ['tomato', .13], ['lettuce', .2], ['cucumber', .1], ['pepper', .13], ['watermelon', .05], ['flowers', .05], ['seedlings', .06], ['none', .08]];
const SPECIAL = .62; // share of the farms of a county that grow what it is known for

export const regionOf = (x, z) => regionAt(data, x, z, districtAt);
/** Number of the crop of a greenhouse park */
export function cropOf(county, seed) {
  const own = COUNTIES[county];
  let name;
  if (own && hash(seed, 1, 501) < SPECIAL) name = own[Math.floor(hash(seed, 2, 501) * own.length)];
  else {
    let q = hash(seed, 3, 501) * USUAL.reduce((s, u) => s + u[1], 0);
    name = USUAL.find(u => (q -= u[1]) < 0)?.[0] || 'lettuce';
  }
  return CROPS.indexOf(name);
}

/** What a farmyard lives on: 'cattle', 'dairy', 'pigs', 'poultry' or 'fields'. long: it has long narrow buildings already */
export function trade(x, z, seed, long) {
  const region = regionOf(x, z);
  const q = hash(seed, 1, 502);
  if (long) return q < .4 ? 'poultry' : q < .68 ? 'pigs' : 'cattle';
  if (q < .34 + (region?.cattle || .05) * 1.6) return hash(seed, 2, 502) < dairyShare(region?.name) ? 'dairy' : 'cattle';
  return q > .93 ? 'pigs' : q > .86 ? 'poultry' : 'fields';
}
