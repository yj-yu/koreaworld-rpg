// Protected old trees and the natural monuments among trees, as rows for the game.
import { pointGrid, toWorld } from './ground.mjs';

// Species of the register gathered into the forms the game draws (public/heritage-kr/trees/species.js).
const FORM = [
  ['pine', /(소나무|반송|금송|잣나무|적송|처진소나무)/], ['blackpine', /(곰솔|해송)/], ['ginkgo', /은행/], ['zelkova', /느티/], ['hackberry', /(팽나무|푸조)/], ['willow', /(버들|버드|수양)/],
  ['pagodatree', /(회화|주엽|아까시)/], ['juniper', /(향나무|측백|주목|비자|노간주|전나무|편백)/], ['evergreen', /(동백|후박|녹나무|생달|구실잣밤|가시|참식|담팔수|조록|먼나무|탱자)/],
  ['oak', /(참나무|상수리|갈참|굴참|졸참|떡갈|신갈|밤나무|서어|박달)/], ['elm', /(느릅|시무|비술|음나무|물푸레|말채|이팝|들메|층층|피나무|멀구슬|오동|참죽|가죽)/], ['blossom', /(배롱|벚|매화|매실|살구|돌배|산돌배|모과|감나무|고욤|산수유|복자기|단풍)/],
];
export const FORMS = FORM.map(([k]) => k);
const formOf = species => { const i = FORM.findIndex(([, re]) => re.test(species)); return i < 0 ? FORMS.indexOf('elm') : i; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// Typical size where the register is empty or holds a slip of the pen (a girth in millimetres, a height of 180 m).
const TYPICAL = { height: 15, girth: 380, age: 200 };

// The thickest zelkovas of the country measure about 10 m round. Some counties wrote another measure into the column (the middle value of
// Boseong is 18 m): their girths count as unknown, and so does a girth over 10 m on a tree younger than 500 years.
const THICKEST = 1000, ANCIENT = 500;
function otherMeasure(register) {
  const girths = new Map();
  for (const r of register) if (+r.girth_cm) { if (!girths.has(r.county)) girths.set(r.county, []); girths.get(r.county).push(+r.girth_cm); }
  return new Set([...girths].filter(([, g]) => g.sort((a, b) => a - b)[g.length >> 1] > THICKEST).map(([county]) => county));
}

export function oldTrees(register, natural, models) {
  const grid = pointGrid(), rows = [], left = { modelled: 0, twice: 0, nowhere: 0 }, odd = otherMeasure(register);
  const add = row => {
    if (models.covers(row.x, row.z, row.label)) { left.modelled++; return; }
    if (grid.near(row.x, row.z, 9).length) { left.twice++; return; }
    grid.add(row.x, row.z, row); rows.push(row);
  };
  // Trees with a class of their own go first: the register of protected trees may hold the same one.
  for (const n of natural) add({ x: n.x, z: n.z, form: formOf(n.name), species: n.name.match(/[가-힣]+(나무|솔|송|버들)/)?.[0] || '느티나무', height: 0, girth: 0, age: 0, count: 1, label: n.name, rank: n.rank });
  for (const r of register) {
    const lat = +r.lat, lon = +r.lon;
    if (!(lat > 33 && lat < 38.7 && lon > 124 && lon < 132)) { left.nowhere++; continue; }
    const [x, z] = toWorld(lat, lon), h = +r.height_m, age = +r.age || 0, g = +r.girth_cm, girth = odd.has(r.county) || g > THICKEST && age < ANCIENT ? 0 : g;
    add({
      x, z, form: formOf(r.species), species: r.species, height: h > 2 && h < 45 ? h : 0, girth: girth > 40 ? clamp(girth, 60, 1450) : 0, age,
      count: clamp(+r.count || 1, 1, 9), label: [r.county, r.town, r.village].filter(Boolean).join(' '), use: r.use, rank: -1,
    });
  }
  return { rows, left, typical: TYPICAL };
}
