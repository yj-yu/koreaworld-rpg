// Tower numbers and the 36th floor lounge follow the plan from GS E&C.
// The western pair have duplicate east-side numbers in the source map.
// Keep the KR centre, height and roof height separate. See jeju-city.md.
const prefix = 'yeosu-ungcheon-';
const surveyed = [
  // Old IDs, map centre, map height, building, roof, storeys, door, elevation.
  ['rise-a', 61559, 313001, 155, 103, 135.4, 42, 8, 2.85],
  ['rise-b', 61537, 313066, 145, 104, 133, 40, 12, 2.7],
  ['101',    61475, 313049, 145, 101, 125.5, 36, 13, 3.9],
  ['102',    61500, 312979, 155, 102, 125.7, 39, 2, 3.3],
];

const sites = surveyed.map(([key, x, z, encoded, number, top, floors, entry, dem]) => ({
  id: prefix + key, x, z, encoded, number, top, floors, entry, dem,
  gu: '전남 여수시', form: 'ungcheon',
  name: '웅천자이 더스위트 ' + number + '동',
  title: 'Ungcheon Xi The Suite ' + number,
  assetName: 'Waterfront suite tower ' + number + ', Ungcheon, Yeosu',
}));

export const east = sites.slice(0, 2);
export const west = sites.slice(2);
