import { loadIndex, lookup } from './lookup.js';
import { serviceAreas, joinedKey, joinedServices, districtSearch, browseNames } from './district/query.js';

import { initialPrefix, initialQuery } from './indexing.js';
import { labels, toRow } from './place.js';
export { labels, toRow };

const button = (key, label, active) =>
  '<button data-region="' + key + '" aria-pressed="' + active + '">' + label + '</button>';

function controls(kind, query) {
  let html = '<nav class=kr><button data-region=close>뒤로</button><button data-region="district:open">시군구별 찾기</button><button data-region="access:current">현재 위치에서 반경 검색</button>';
  if (query) html += button('names', '이름 앞부분으로 찾기', !kind);
  else html += '<button data-region=ports>어항 찾기</button>';
  html += '<b>게임 위치 주변</b>';
  for (const [key, label] of Object.entries(labels)) html += button(key, label, key === kind);
  return html + '</nav>';
}

// Name search can try the full spelling and a suffix after up to three
// area words. Keep the literal path for both 강진군도서관 and 전남 강진군도서관.
function hasLiteral(table, query) {
  if (!table) return true;
  if (!/\s/.test(query)) return table.includes(',' + joinedKey(query) + ',');
  const words = query.trim().split(/\s+/);
  for (let i = 0; i < words.length && i <= 3; i++) {
    if (table.includes(',' + joinedKey(words.slice(i).join('')) + ',')) return true;
  }
  return false;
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
  // Do not load the coastal survey for an ordinary name or district query.
  const port = action === 'names' && query?.length <= 100 &&
    /^(?:어항|fishing +port)(?:\s+|$)/i.exec(query);
  if (action === 'ports' || port) {
    const { portGuide } = await import('./ports.js');
    return portGuide(port ? query.slice(port[0].length) : '', options);
  }
  if (!query && action.startsWith('scope:')) throw Error('Stale service search');
  const kind = Object.prototype.hasOwnProperty.call(labels, action) ? action : null;
  const head = action === 'menu' || (!kind && !query) ? controls(kind, query) :
    '<nav class=kr><button data-region=close>뒤로</button><button data-region=menu>종류 선택</button><b>' +
    (kind ? labels[kind] : '이름 앞부분으로 찾기') + '</b></nav>';
  if (action === 'menu' || (!kind && !query)) return {
    head: head + '<p>종류를 고르면 현재 게임 위치에서 가까운 순으로 보여 줍니다. 전국에서 찾으려면 이름 앞부분이나 초성(예: ㄷㄷㅂㅁㄱ)을 입력하세요.</p>',
    rows: []
  };
  const search = kind ? query : initialQuery(query);
  const initials = !kind && initialPrefix(search);
  const saved = action.startsWith('scope:') && /:(next|prev)$/.test(action) &&
    options.previous?.pager?.service;
  const index = saved ? saved.index : await loadIndex(signal, initials);
  // Only the area parser needs a separator. Keep the raw input as the page key.
  if (initials) options = { ...options, initials, initialArea: search };
  const canResolve = !initials && !kind && !query?.includes('/');
  const joined = !saved && canResolve && joinedServices(index, query);
  const choices = saved ? saved.choices : joined || (canResolve && serviceAreas(index, query, options.romanize));
  const pick = /^scope:(0|[1-9]\d*)(?::(next|prev))?$/.exec(action);
  // A district with no literal name overlap needs neither a nationwide
  // name request nor a second tap. Keep both options for real names.
  const literal = joined && hasLiteral(index.joined, query);
  const selection = pick ? choices?.[+pick[1]] : !literal && choices?.length === 1 && choices[0];
  if (action.startsWith('scope:') && !selection) throw Error('Unknown regional choice');
  const title = ({ name, kind }) => {
    if (!/^[가-힣 ]+$/.test(name)) throw Error('Invalid region name');
    return (options.enN ? options.enN(name) : name) + ' ' + labels[kind];
  };
  const choicesNav = choices?.length > 1 || (joined && !selection) ? choices.map((area, i) =>
    button('scope:' + i, title(area), area === selection)).join('') : '';
  const caption = selection ? title(selection) : choicesNav ? '시군구별 찾기' : '';
  const heading = caption ? head.replace('이름 앞부분으로 찾기', caption).replace('</nav>', choicesNav + '</nav>') : head;
  const scope = selection ? 'scope:' + (pick?.[1] ?? '0') : 'names';
  const result = selection ? await districtSearch(index, selection, { ...options, choices, scope, direction: pick?.[2] }) :
    kind || (choicesNav && !joined) ? await lookup(index, { ...options, kind }) : await browseNames(index, action, options);
  const rows = result.rows.map(row => toRow(row, index.sources, index.areas));
  let note = '';
  const pager = result.pager;
  if (pager) {
    const prev = pager.history.length ? button(scope + ':prev', '이전', false) : '';
    const next = pager.next ? button(scope + ':next', '다음', false) : '';
    const start = pager.current.start;
    const range = pager.service && rows.length
      ? ' (' + (start + 1) + '-' + (start + rows.length) + '/' + pager.service.total + ')' : '';
    note = '<nav class=kr>' + prev + '<b role=status>' + (pager.history.length + 1) + '쪽<span>' + range + '</span></b>' + next + '</nav>';
    if (!rows.length) note += '<p>이 페이지에 일치하는 장소가 없습니다.</p>';
  }
  if (!pager && !rows.length && (selection || !choicesNav)) note = '<p>일치하는 장소가 없습니다. 한글, 초성, 로마자로 이름 앞부분을 입력하세요.</p>';
  if (result.partial) note += '<p>일부 지역의 결과입니다.</p>';
  if (rows.length) note += '<p>지도상의 대표 위치입니다. 간판과 정류장 위치는 추정값입니다.</p>';
  const nav = rows.length ? heading.replace('</nav>', '<button data-region="access:choose">주변 둘러보기</button></nav>') : heading;
  return pager ? { head: nav + note, rows, pager } : { head: nav + note, rows };
}
