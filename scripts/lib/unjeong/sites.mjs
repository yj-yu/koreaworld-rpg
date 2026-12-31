// Individual KR footprints are read from the tiles. The public site
// plan supplies the numbers and the approximate outline of the shops.
// No opening or pavement is shared by the collision solids.
// Sources and assumptions in audit/regional-landmarks/unjeong.md.
const list = [
  // number, x, z, map height, roof, floors, entrance elevation and edge
  // The apartment wing has lower floor heights than the officetels.
  [101, -18815, -18046, 135, 133, 41, 9.32, 5],
  [102, -18750, -18034, 145, 145, 44, 7.7, 6],
  [103, -18673, -18039, 155, 157, 49, 9.29, 7],
  [104, -18711, -17950, 170, 172, 49, 6.28, 0],
  [105, -18733, -17887, 175, 172, 49, 7.5, 0],
  [106, -18757, -17819, 175, 172, 49, 7.9, 0],
  [107, -18863, -17838, 170, 172, 49, 7.9, 0],
  [108, -18818, -17698, 175, 172, 49, 7.67, 0],
  [109, -18854, -17650, 175, 172, 49, 7.9, 0],
  [110, -18889, -17586, 170, 172, 49, 8.75, 1],
  [111, -18933, -17521, 165, 167, 48, 9.64, 0],
  [112, -18943, -17610, 170, 172, 49, 8.95, 5],
  [113, -18919, -17674, 170, 172, 49, 8.18, 5],
];

export const village = [
  [-18778, -17986], [-18768, -17977], [-18773, -17956], [-18782, -17953],
  [-18824, -17841], [-18836, -17834], [-18842, -17838], [-18840, -17857],
  [-18854, -17867], [-18864, -17873], [-18876, -17876], [-18866, -17909],
  [-18857, -17984], [-18854, -18002], [-18843, -18007], [-18798, -17992],
];

const district = 'paju-unjeong-';
const towers = new Map(list.map(([number, x, z, encoded, top, floors, dem, entry]) =>
  [number, { number, x, z, encoded, top, floors, dem, entry }]));

function block(key, first, ...rest) {
  const units = [first, ...rest].map(n => towers.get(n));
  const low = Math.min(first, ...rest), high = Math.max(first, ...rest);
  const label = high > low ? low + '-' + high : String(first);
  const shops = first === 107;
  const name = '힐스테이트 더 운정 ' + label + '동';
  const title = 'Hillstate The Unjeong ' + label;
  return {
    ...units[0], id: district + key, gu: '경기 파주시', form: 'unjeong', units, shops,
    name: name + (shops ? ' 및 스타필드 빌리지 운정' : ''),
    title: title + (shops ? ' and Starfield Village Unjeong' : ''),
    assetName: 'Unjeong residential block ' + label + (shops ? ' and shopping centre, Paju' : ', Paju'),
  };
}

// The first three sites retain their IDs and terrain correction. The
// five additions use the existing relief. Groups share textures and
// one draw call in the landmark manager, including the retail centre.
export const existing = [block('rise-a', 105), block('rise-b', 106), block('rise-c', 108)];
export const additions = [
  block('north', 102, 101, 103), block('104', 104), block('village', 107),
  block('stream', 110, 109, 111), block('west', 113, 112),
];
