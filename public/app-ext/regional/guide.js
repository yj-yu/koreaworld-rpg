import { loadIndex, lookup } from './lookup.js';
import { serviceAreas, districtSearch, nameSearch } from './district/query.js';

import { labels, toRow } from './place.js';
export { labels, toRow };

const button = (key, label, active) =>
  '<button data-region="' + key + '" aria-pressed="' + active + '">' + label + '</button>';

function controls(kind, query) {
  let html = '<nav class=kr><button data-region=close>뒤로</button><button data-region="district:open">시군구별 찾기</button>';
  if (query) html += button('names', '이름 앞부분으로 찾기', !kind);
  html += '<b>게임 위치 주변</b>';
  for (const [key, label] of Object.entries(labels)) html += button(key, label, key === kind);
  return html + '</nav>';
}

export async function regionalGuide(action, options) {
  if (action.startsWith('district:')) {
    const { districtGuide } = await import('./district/guide.js');
    return districtGuide(action, { ...options, labels });
  }
  if (action.startsWith('access:')) {
    const { accessGuide } = await import('./access/guide.js');
    return accessGuide(action, { ...options, labels });
  }
  const { query, signal } = options;
  const kind = Object.hasOwn(labels, action) ? action : null;
  const head = action === 'menu' || (!kind && !query) ? controls(kind, query) :
    '<nav class=kr><button data-region=close>뒤로</button><button data-region=menu>종류 선택</button><b>' +
    (kind ? labels[kind] : '이름 앞부분으로 찾기') + '</b></nav>';
  if (action === 'menu' || (!kind && !query)) return {
    head: head + '<p>종류를 고르면 현재 게임 위치에서 가까운 순으로 보여 줍니다. 전국에서 찾으려면 검색창에 이름 앞부분을 입력하세요.</p>',
    rows: []
  };
  const index = await loadIndex(signal);
  const choices = !kind && !query?.includes('/') && serviceAreas(index, query, options.romanize);
  const pick = /^scope:(0|[1-9]\d*)$/.exec(action);
  const selection = pick ? choices?.[+pick[1]] : choices?.length === 1 && choices[0];
  if (action.startsWith('scope:') && !selection) throw Error('Unknown regional choice');
  const title = ({ name, kind }) => {
    if (!/^[가-힣 ]+$/.test(name)) throw Error('Invalid region name');
    return (options.enN ? options.enN(name) : name) + ' ' + labels[kind];
  };
  const choicesNav = choices?.length > 1 ? choices.map((area, i) =>
    button('scope:' + i, title(area), area === selection)).join('') : '';
  const caption = selection ? title(selection) : choicesNav ? '시군구별 찾기' : '';
  const heading = caption ? head.replace('이름 앞부분으로 찾기', caption).replace('</nav>', choicesNav + '</nav>') : head;
  const result = selection ? await districtSearch(index, selection, options) :
    kind || choicesNav ? await lookup(index, { ...options, kind }) : await nameSearch(index, options);
  const rows = result.rows.map(row => toRow(row, index.sources, index.areas));
  let note = '';
  if (!rows.length && (selection || !choicesNav)) note = '<p>일치하는 장소가 없습니다. 한글이나 로마자로 이름 앞부분을 입력하세요.</p>';
  if (result.partial) note += '<p>일부 지역의 결과입니다.</p>';
  if (rows.length) note += '<p>지도상의 대표 위치입니다. 간판과 정류장 위치는 추정값입니다.</p>';
  const nav = rows.length ? heading.replace('</nav>', '<button data-region="access:choose">주변 둘러보기</button></nav>') : heading;
  return { head: nav + note, rows };
}
