// Which fruit a mapped orchard has. MEASURED where the map names the trees (a few dozen). ESTIMATED for all others: drawn from what the county is known for.
//   Usual fruit of a county: public/data/nature/farmland.json (data/farm/README.md), the table that the game draws its own orchards from.
//   Yuja: hectares by county of the Honam agricultural station (gunsan.go.kr, suitable land for yuja): Namhae 403, Wando 341, Goheung 306, Geoje 223, Jindo 150, Tongyeong 142,
//     Gangjin 107, Haenam 80, Yeosu 80, Jangheung 69, Goseong 56.
//   Chestnut: the growing districts of the forestry outlook of the Korea Rural Economic Institute (krei.re.kr, December 2026): Gongju, Buyeo, Cheongyang, Seocheon, Yesan,
//     Chungju, Geochang, Sancheong, Jinju, Hadong, Hamyang, Gwangyang, Suncheon.
//   ESTIMATED: every share, and as common knowledge plums in Gwangyang and Hadong, jujubes in Boeun, Gyeongsan and Miryang, mulberries in Buan and Gochang, kiwis in Boseong,
//     Sacheon and Goheung.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { fruitOf } from '../../../../public/grounds/orchards/fruits.js';
import { readFarmDistricts } from '../../../../public/nature/farm-districts.js';
import { CELL, regionAt } from '../../../../public/nature/farmland-plan.js';
import { hash } from '../../../../public/nature/kit.js';
import { onJeju } from '../barriers/elsewhere.mjs';

const TAGS = {
  apple_trees: 'apple', pear_trees: 'pear', peach_trees: 'peach', persimmon_trees: 'persimmon', chestnut_trees: 'chestnut', chinese_plum_trees: 'plum', fig_trees: 'fig',
  blueberry_plants: 'berry', blackberry_plants: 'berry',
};
export const TEA = 'tea_plants'; // tea is drawn by public/countryside/dryfield

const SHARES = {
  거제시: { yuja: .5, persimmon: .3, plum: .2 }, 통영시: { yuja: .55, persimmon: .45 }, 남해군: { yuja: .65, persimmon: .25, plum: .1 }, 완도군: { yuja: .85, persimmon: .15 },
  고흥군: { yuja: .7, persimmon: .15, kiwi: .15 }, 진도군: { yuja: .6, persimmon: .4 }, 강진군: { yuja: .5, persimmon: .5 }, 해남군: { yuja: .35, persimmon: .5, fig: .15 },
  여수시: { yuja: .4, persimmon: .6 }, 장흥군: { yuja: .4, persimmon: .6 }, 영암군: { fig: .5, persimmon: .5 },
  공주시: { chestnut: .7, pear: .3 }, 부여군: { chestnut: .8, persimmon: .2 }, 청양군: { chestnut: .8, jujube: .2 }, 서천군: { chestnut: .6, pear: .4 },
  예산군: { apple: .8, chestnut: .2 }, 충주시: { apple: .8, chestnut: .1, peach: .1 }, 거창군: { apple: .8, chestnut: .2 }, 산청군: { persimmon: .55, chestnut: .45 },
  진주시: { persimmon: .55, pear: .3, chestnut: .15 }, 하동군: { chestnut: .3, plum: .35, pear: .35 }, 함양군: { apple: .6, chestnut: .4 },
  광양시: { plum: .6, chestnut: .3, persimmon: .1 }, 순천시: { persimmon: .5, plum: .35, chestnut: .15 },
  보은군: { jujube: .55, apple: .45 }, 경산시: { peach: .55, jujube: .45 }, 밀양시: { apple: .5, jujube: .25, persimmon: .25 }, 구례군: { persimmon: .7, plum: .3 },
  부안군: { mulberry: .7, pear: .3 }, 고창군: { mulberry: .4, berry: .3, pear: .3 }, 정읍시: { berry: .3, pear: .4, persimmon: .3 },
  보성군: { kiwi: .45, persimmon: .4, plum: .15 }, 사천시: { kiwi: .25, persimmon: .6, pear: .15 },
};
const COAST = { yuja: .4, persimmon: .6 }; // Goseong on the south coast, which shares its name with the one in Gangwon
const JEJU = { citrus: .94, kiwi: .06 };
const USUAL = .8; // share of the fruit a county is known for, the rest are persimmons in the south, peaches in the north
const SOUTH = 15e4;
const LARGE = 1e5; // square metres of outlines that hold the orchards of many farms: these have the main fruit of the county

const DATA = new URL('../../../../public/data/nature/', import.meta.url);
const farm = JSON.parse(readFileSync(new URL('farmland.json', DATA)));

function districts() {
  const b = inflateSync(readFileSync(new URL('farm-districts.bin', DATA)));
  return readFarmDistricts(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), farm, CELL);
}
const districtAt = districts();

/** Shares of the fruits at a place: { name: share }, and the county */
export function sharesAt(x, z) {
  if (onJeju(x, z)) return JEJU;
  const region = regionAt(farm, x, z, districtAt);
  if (!region) return { persimmon: 1 };
  if (region.name === '고성군' && z > SOUTH) return COAST;
  if (SHARES[region.name]) return SHARES[region.name];
  const usual = farm.fruits[region.fruit];
  const other = z > SOUTH ? 'persimmon' : 'peach';
  return usual === other ? { [usual]: 1 } : { [usual]: USUAL, [other]: 1 - USUAL };
}

/** { fruit: number of a kind of fruits.js, guessed } */
export function fruitAt({ tags, size = 0 }, x, z, seed) {
  const named = TAGS[tags.trees];
  if (named) return { fruit: fruitOf(named), guessed: false };
  const shares = Object.entries(sharesAt(x, z)).sort((a, b) => b[1] - a[1]);
  let left = size > LARGE ? 0 : hash(seed, 1, 251);
  const [name] = shares.find(([, share]) => (left -= share) < 0) || shares.at(-1);
  return { fruit: fruitOf(name), guessed: true };
}
