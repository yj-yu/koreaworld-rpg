// One optional guide page; retain only the nearest matching rows.
import { read } from './lookup.js';
import { compact, initialKey, initialPrefix, MAX_ROWS, PAGE_BYTES } from './indexing.js';

const url = new URL('../regional-ports.json', import.meta.url);
const years = new Map([[2017, '2017년 조사'], [2020, '2020년 조사'], [2022, '2022년 자료']]);
const namePattern = /^[가-힣0-9 ()]{1,40}$/;
const districtPattern = /^[가-힣]{2,5} [가-힣]{2,10}$/;
const limit = 14;

function validate(row, areas) {
  if (!Array.isArray(row) || row.length !== 5) throw Error('Invalid port record');
  const [name, x, z, id, year] = row;
  if (typeof name !== 'string' || !namePattern.test(name) || !/[가-힣]/.test(name) ||
      !Number.isInteger(x) || Math.abs(x) > 450000 || !Number.isInteger(z) || Math.abs(z) > 510000 ||
      !Number.isInteger(id) || id < 0 || id >= areas.length || !years.has(year)) throw Error('Invalid port');
}

export function findPorts(page, text, { pos, romanize }) {
  if (!Array.isArray(page?.areas) || page.areas.length > 100 ||
      !page.areas.every(s => typeof s === 'string' && districtPattern.test(s)) ||
      !Array.isArray(page.rows) || page.rows.length > MAX_ROWS ||
      !Number.isFinite(pos?.x) || !Number.isFinite(pos?.z)) throw Error('Invalid port page');

  const terms = text.trim().split(/\s+/).filter(Boolean).map(word => {
    const initial = initialPrefix(word);
    return { initial, raw: compact(word), english: /[a-z]/i.test(word) };
  });
  const matches = [];
  for (const row of page.rows) {
    validate(row, page.areas);
    const [name, x, z, area] = row;
    if (terms.length) {
      const district = page.areas[area];
      if (!terms.every(({ initial, raw, english }) => {
        if (initial) return initialKey(name).startsWith(initial);
        if (!raw) return false;
        if (english) return romanize && (compact(romanize(name)).startsWith(raw) ||
          compact(romanize(district)).includes(raw));
        return compact(name).startsWith(raw) || compact(district).includes(raw) ||
          (name.includes(' ') && name.split(' ').some(part => compact(part).startsWith(raw)));
      })) continue;
    }
    const distance = (x - pos.x) ** 2 + (z - pos.z) ** 2;
    let i = matches.length;
    while (i && matches[i - 1].distance > distance) i--;
    if (i >= limit) continue;
    if (matches.length === limit) matches.pop();
    matches.splice(i, 0, { distance, row });
  }
  return matches.map(({ row: [name, x, z, area, year] }) =>
    [name, ['어항 인근', page.areas[area], years.get(year)].join(', '), 'p', x, z]);
}

export async function portGuide(text, options) {
  const { signal } = options;
  const page = await read(url, signal, PAGE_BYTES);
  signal.throwIfAborted();
  const rows = findPorts(page, text, options);
  let head = '<nav class=kr><button data-region=close>뒤로</button><button data-region=menu>종류 선택</button>';
  if (rows.length) head += '<button data-region="access:choose">주변 둘러보기</button>';
  head += '</nav>';
  head += rows.length ? '<p>‘어항 가진항’처럼 검색하세요. 가까운 순으로 최대 14곳입니다. 조사 지점에서 150m 이내의 게임 도로이며 실제 승선 위치와 다릅니다.</p>' :
    '<p>일치하는 어항이 없습니다. 어항 뒤에 지역이나 항구 이름을 입력하세요.</p>';
  return { head, rows };
}
