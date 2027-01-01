import { toRow } from '../place.js';
import { openDirectory } from './directory.js';

function title(text, enN) {
  if (typeof text !== 'string' || !/^[가-힣 ]+$/.test(text)) throw Error('Bad district label');
  return enN ? enN(text) : text;
}

const button = (key, text, n) =>
  '<button data-region="' + key + '">' + text + (n === undefined ? '' : ' (' + n + ')') + '</button>';

export async function districtGuide(action, options, io) {
  if (action.startsWith('district:parkbus:')) {
    const { parkBusGuide } = await import('./park-bus-guide.js');
    return parkBusGuide(action.slice('district:parkbus:'.length), options);
  }
  if (action.startsWith('district:rural:')) {
    const { ruralGuide } = await import('./rural-guide.js');
    return ruralGuide(action.slice('district:rural:'.length),options);
  }
  if (action.startsWith('district:village:')) {
    const { villageGuide } = await import('./village-guide.js');
    return villageGuide(action.slice('district:village:'.length), options);
  }
  const { enN, labels } = options;
  const { index, province, rows, district, category, result, pager } = await openDirectory(action, options, io);
  const cache = { index, province, rows };
  const view = (back, label, buttons, places = [], note = '') => ({
    head: '<nav class=kr>' + button(back, '뒤로') + '<b>' + label + '</b>' + buttons + '</nav>' + note,
    rows: places, district: cache
  });
  if (province === undefined) {
    let buttons = button('district:rural:open','읍면 버스 찾기') +
      button('district:village:open','마을 간 직행버스');
    for (let i=0;i<index.districts.length;i++) {
      const [name, n] = index.districts[i];
      buttons += button('district:' + i, title(name, enN), n);
    }
    return view('menu', '시군구별 찾기', buttons);
  }
  const base = 'district:' + province;
  const region = index.districts[province][0];
  if (!district) {
    return view('district:open', title(region, enN), rows.map(([id, count]) =>
      button(base + ':' + id, title(index.areas[id].replace(region + ' ', ''), enN), count)).join(''));
  }
  const [id, count, categories] = district;
  const name = title(index.areas[id], enN);
  const key = base + ':' + id;
  if (!category) {
    const items = categories.map(([kind, n]) => button(key + ':' + kind, labels[kind], n));
    return view(base, name + ' (' + count + ')', items.join(''));
  }
  const [kind, total] = category;
  const places = result.rows.map(row => toRow(row, index.sources, index.areas));
  const note = result.partial ? '<p>일부 지역의 결과입니다.</p>' : '';
  const { start } = pager.current;
  const range = start ? (start + 1) + '-' + (start + places.length) : places.length;
  const label = name + ', ' + labels[kind] + ' (' + range + '/' + total + ')';
  const buttons = (start ? button('district:prev', '이전') : '') +
    (pager.next ? button('district:next', '다음') : '') +
    (kind === 'park' ? button('district:parkbus:open', '공원 연계 버스') : '') +
    (places.length ? button('access:choose', '주변 둘러보기') : '');
  const guide = { ...view(key, label, buttons, places, note), pager };
  if (kind === 'park') guide.parkDistrict = id;
  return guide;
}
