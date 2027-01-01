// Heights of the tiled polygons are lookup keys. The prototypes, roof
// heights and floor counts are documented in regional-apartments.md.
const sites = (district, gu, label, city, survey, blocks) => {
  // Heights at the entrance centre, measured on the source grid. Keep
  // both the upper and lower lobbies of a paired model at the pavement.
  const districtPlans = new Map(survey.map(row => {
    const [number,x,z,encoded,top,floors,entry,dem] = row;
    return [number, {district, number, x, z, encoded, top, floors, entry, dem}];
  }));
  return blocks.map(([id, keys, radius]) => {
    const units = keys.map(key => districtPlans.get(key));
    const numbers = [...keys].sort((a,b) => a-b).join(', ');
    const twin = district === 'ulsan';
    const name = twin ? label : label + ' ' + numbers + '동';
    const title = twin ? city : city + ' ' + numbers;
    const assetName = district[0].toUpperCase() + district.slice(1) +
      (twin ? ' riverside twin towers' : ' residential ' +
        (keys.length === 1 ? 'tower ' : 'towers ') + numbers);
    return { ...units[0], id, units, radius, gu, name, title, assetName, form: 'regional' };
  });
};

// Unit, grid X,Z, tiled height, roof in metres, floor count, door edge,
// elevation of the entrance. The columns in the second array are the
// catalogue ID, list of units, and former relief radius if applicable.
const ocean = sites("sokcho", "강원 속초시", "속초 디오션자이", "Sokcho Di Ocean Xi", [
  [101, 142522, -71516, null, 119, 40, 13, 10.95],
  [102, 142564, -71560, 125, 127, 43, 10, 11.82],
  [103, 142604, -71588, 130, 130, 43, 5, 11.32],
], [
  ["sokcho-dongmyeong-rise-a",[102],31],
  ["sokcho-dongmyeong-101",[101],null],
  ["sokcho-dongmyeong-103",[103],null],
]);

const exllu = sites("daejeon", "대전 대덕구", "대전 금강엑슬루타워", "Daejeon Kumgang Exllu Tower", [
  [101, 38948, 123848, 110, 123, 36, 1, 31.46],
  [102, 38930, 123755, 18.5, 170, 50, 6, 33.95],
  [103, 38914, 123664, 12.5, 170, 50, 6, 35.6],
  [104, 38893, 123570, 110, 123, 36, 6, 35.6],
  [105, 38984, 123557, 160, 170, 50, 10, 35.24],
  [106, 39001, 123649, 160, 170, 50, 10, 35.6],
  [107, 39017, 123740, 160, 170, 50, 10, 34.59],
  [108, 39034, 123832, 160, 170, 50, 10, 32.18],
  [109, 39143, 123811, 110, 123, 36, 1, 32.21],
  [110, 39108, 123721, 135, 170, 50, 2, 33.11],
  [111, 39092, 123629, 12.5, 170, 50, 2, 33.1],
  [112, 39082, 123531, 110, 123, 36, 10, 34.9],
], [
  ["daejeon-seokbong-rise-a",[105],35],
  ["daejeon-seokbong-rise-b",[106],35],
  ["daejeon-seokbong-rise-c",[107],35],
  ["daejeon-seokbong-101-102",[102,101],null],
  ["daejeon-seokbong-103-104",[103,104],null],
  ["daejeon-seokbong-108-109",[108,109],null],
  ["daejeon-seokbong-110-111-112",[111,110,112],null],
]);

const hillstate = sites("gwangju", "광주 광산구", "광주 힐스테이트 리버파크", "Gwangju Hillstate River Park", [
  [101, -10947, 260664, 140, 116, 36, 4, 24.3],
  [102, -10877, 260668, 140, 116, 36, 4, 24.3],
  [103, -10823, 260674, 140, 107, 33, 3, 24.3],
  [104, -10864, 260721, 140, 107, 33, 9, 24.3],
  [105, -10903, 260782, 140, 107, 33, 10, 23.98],
  [106, -10969, 260859, 140, 98, 30, 8, 22.9],
  [107, -11005, 260854, 140, 116, 36, 0, 22.9],
  [108, -10994, 260791, 140, 116, 36, 7, 23.31],
  [109, -10993, 260734, 140, 116, 36, 3, 23.87],
  [110, -11002, 260667, 140, 138, 43, 0, 24.06],
], [
  ["gwangju-cheomdan-rise-a",[110],23],
  ["gwangju-cheomdan-rise-b",[102],29],
  ["gwangju-cheomdan-rise-c",[107],20],
  ["gwangju-cheomdan-101-109",[101,109],null],
  ["gwangju-cheomdan-103-104",[103,104],null],
  ["gwangju-cheomdan-105-106",[105,106],null],
  ["gwangju-cheomdan-108",[108],null],
]);

const zenith = sites("ulsan", "울산 남구", "울산 두산위브더제니스", "Doosan We've The Zenith, Ulsan", [
  [1, 205758, 223913, 180, 182, 48, 2, 11.66],
  [2, 205799, 223900, null, 182, 48, 2, 10.89],
], [
  ["ulsan-taehwa-river-rise-a",[1,2],36],
]);

const all = [...ocean, ...exllu, ...hillstate, ...zenith];
export const upgraded = all.filter(block => block.radius !== null);
export const additions = all.filter(block => block.radius === null);
