import { upgraded } from '../regional-apartments/sites.mjs';
import { oldPins } from '../campus-town/sites.mjs';
import { east } from '../ungcheon/sites.mjs';
import { existing } from '../unjeong/sites.mjs';

// KR tile centres and heights are kept separate from the architectural
// tops. The four returns of each plan use OpenStreetMap coordinates
// (contributors, ODbL), metres from the original tile centre. Way numbers
// and the CVU height table are in audit/regional-landmarks/ilsan-ochang.md.
const goyang = 'goyang-baekseok';
const ochang = 'cheongju-ochang';
// Heights at the entrance are sampled on the game terrain, rounded to
// centimetres. The two map profiles differ by 5 cm at 101.
const yCity = [
  { number: 101, x: -16339, z: -8611, encoded: 185, top: 214, floors: 55, dem: 15.13, entry: 13,
    plan: [[-13.8,9.4],[-16.5,1.2],[-28.4,-5.4],[-22.1,-16.9],[-9.9,-10.2],[3.3,-14.1],[8.8,-25],[18.7,-20.1],[12.6,-8],[16.5,-0.1],[27.7,5.8],[20.8,18.8],[12.9,14.6],[-0.5,17.8],[-7,28.7],[-20.5,20.7]] },
  { number: 102, x: -16290, z: -8532, encoded: 195, top: 225, floors: 58, dem: 15.36, entry: 13,
    plan: [[-13.2,10.3],[-16.5,2.3],[-28.8,-3.4],[-23.3,-15.3],[-10.7,-9.5],[2.2,-14.3],[6.9,-25.6],[17.1,-21.4],[11.9,-8.8],[16.4,-1.2],[27.9,3.9],[21.9,17.3],[13.7,13.7],[0.6,17.8],[-5.1,29.1],[-19.2,22.1]] },
  { number: 103, x: -16261, z: -8441, encoded: 200, top: 230, floors: 59, dem: 12.96, entry: 13,
    plan: [[-15.3,7.7],[-17.3,-0.7],[-28.7,-8.1],[-21.5,-19.1],[-9.8,-11.5],[3.7,-14.5],[10,-24.9],[19.5,-19.2],[12.4,-7.6],[15.7,0.6],[26.4,7.3],[18.5,19.7],[10.9,14.9],[-2.7,17.1],[-10,27.5],[-22.9,18.5]] },
  { number: 104, x: -16239, z: -8348, encoded: 225, top: 225, floors: 58, dem: 11.75, entry: 0,
    plan: [[-11.3,8.3],[-13.2,-2],[-26.1,-11.5],[-18.8,-21.2],[-8.7,-13.7],[5.8,-15.3],[11.4,-24.4],[20,-19.1],[14.1,-9.5],[16.7,3.8],[26.3,10.7],[19.3,20.4],[10.8,14.3],[-5.3,16.9],[-11.4,24.4],[-19.3,18.1]] },
  { number: 105, x: -16350, z: -8368, encoded: 205, top: 230, floors: 59, dem: 13.57, entry: 6,
    plan: [[-15.9,5.4],[-15.3,-1.4],[-27.5,-12.1],[-18.5,-22.3],[-8,-13],[6.2,-13.4],[17.9,-24.2],[28.1,-13.3],[15.5,-1.7],[15.7,5],[24.7,14],[14.3,24.5],[6.7,17],[-6.7,17.6],[-13.3,25],[-24.6,15]] },
  { number: 106, x: -16356, z: -8462, encoded: 195, top: 221, floors: 57, dem: 14.94, entry: 6,
    plan: [[-17.2,-0.5],[-14.4,-6.7],[-22.2,-20.9],[-10.3,-27.4],[-3.5,-15.2],[10,-10.7],[24.7,-16.9],[30.5,-3.3],[14.7,3.5],[12.6,9.8],[18.1,21.3],[4.6,27.6],[0,18.1],[-12.7,14.1],[-21.5,18.8],[-28.2,5.4]] },
];

function ilsan(row) {
  const { number } = row;
  return {
    ...row, form: 'ilsan', gu: '경기 고양시',
    name: '일산 요진와이시티 ' + number + '동',
    title: 'Ilsan Yojin Y City ' + number,
    assetName: 'Residential tower ' + number + ' in Baekseok, Goyang',
  };
}

// Existing IDs keep their original location in saved visits. Apartment
// numbers follow the map, independent of the order in the game.
const updates = new Map(existing.concat(east, oldPins, upgraded).map(site => [site.id, site]));
for (const [suffix, number] of [['a', 105], ['b', 104]]) {
  updates.set(goyang + '-rise-' + suffix, ilsan(yCity.find(row => row.number === number)));
}
for (const [index, number] of [107, 106, 101, 105, 102, 103, 104].entries()) {
  updates.set(ochang + '-rise-' + String.fromCharCode(97 + index), {
    number, form: 'ochang', top: 157, floors: 49,
    dem: [65.39, 68.16, 67.90, 70.10, 68.36, 68.61, 71.12][index],
    name: '오창 한신더휴센트럴파크 ' + number + '동',
    title: 'Ochang Hanshin The Hue Central Park ' + number,
    assetName: 'Residential tower ' + number + ' near Ochang Lake Park, Cheongju',
  });
}

export function identify(site) {
  const info = updates.get(site.id);
  if (!info) return site;
  if (info.x != null && (info.x !== site.x || info.z !== site.z || info.encoded !== site.top))
    throw Error('Inconsistent survey for ' + site.id);
  return { ...site, encoded: site.top, ...info, oldName: site.name };
}

export const neighbours = yCity.filter(row => ![104, 105].includes(row.number))
  .map(row => ({ ...ilsan(row), id: 'goyang-y-city-' + row.number }));
