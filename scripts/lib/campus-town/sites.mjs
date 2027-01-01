// The first five pins already exist. Preserve their IDs, locations and
// terrain radii. The KR heights identify the incoming tile features.
// See audit/regional-landmarks/campus-town.md for the individual plans.
const original = 'songdo-campustown-rise-';
const street = 'songdo-campustown-';
const town = 'songdo-american-town-';
const homes = [
  // tower, centre X and Z, KR height, roof, floors and street entrance
  [101, -27606, 19690, 185, 207, 55, 4],
  [102, -27555, 19728, 170, 184, 49, 8],
  [103, -27504, 19764, 165, 177, 47, 4],
  [104, -27641, 19735, 145, 184, 49, 3],
  [105, -27540, 19808, 165, 177, 47, 4],
  [106, -27574, 19854, 160, 173, 46, 3],
  [201, -27718, 19856, 170, 177, 47, 0],
  [202, -27645, 19911, 165, 173, 46, 1],
  [301, -27850, 19993, 250, 248, 70, 6],
  [302, -27741, 20054, 170, 172, 47, 6],
  [401, -27914, 20084, 170, 169, 49, 7],
  [402, -27791, 20139, 170, 169, 49, 7],
  [403, -27869, 20146, 170, 169, 49, 2],
].map(([key,x,z,encoded,top,floors,entry]) => ({key,number:key,x,z,encoded,top,floors,entry}));
const block = (id, keys, label, title, description, radius) => {
  const units = keys.map(key => homes.find(site => site.key === key));
  return {
    ...units[0], id, units, radius,
    dem: ({201:2.77,301:1.86})[keys[0]] ?? 2.6, form: 'campus', gu: '인천 연수구',
    name: '송도 ' + label, title: 'Songdo ' + title,
    assetName: description + ', Songdo, Incheon',
  };
};
function residence(keys, letter, radius) {
  const numbers = keys.join(', ');
  const name = keys[0] < 200 ? ['롯데캐슬 캠퍼스타운', 'Lotte Castle Campus Town'] :
    ['캠퍼스타운 스카이', 'Campus Town Sky'];
  return block(letter ? original + letter : street + keys.join('-'), keys,
    name[0] + ' ' + numbers + '동', name[1] + ' ' + numbers,
    'Campus district residential ' + (keys.length === 2 ? 'towers ' : 'tower ') + numbers, radius);
}

export const oldPins = [
  residence([101], 'a', 21), residence([104], 'b', 22), residence([201], 'c', 50),
  block(original + 'd', [301], '아메리칸타운 더샵 201동', 'American Town The Sharp 201',
    'Seventy-storey tower at Campus Town Station', 40),
  block(original + 'e', [401], '아메리칸타운 아이파크 서측동', 'American Town I Park West',
    'West residential tower on the American Town square', 38),
];
export const newPins = [
  residence([102, 103]), residence([105, 106]), residence([202]),
  block(town + 'sharp-202', [302], '아메리칸타운 더샵 202동', 'American Town The Sharp 202',
    'Officetel tower with rooftop landing deck'),
  block(town + 'ipark-east', [402], '아메리칸타운 아이파크 동측동', 'American Town I Park East',
    'East residential tower on the American Town square'),
  block(town + 'ipark-south', [403], '아메리칸타운 아이파크 남측동', 'American Town I Park South',
    'South residential tower on the American Town square'),
];
