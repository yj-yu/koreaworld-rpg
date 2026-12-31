import { checkAbort } from './abort.js';
// One optional guide page; retain only the nearest matching rows.
import { read } from './lookup.js';
import { compact, initialPrefix, MAX_ROWS, PAGE_BYTES } from './indexing.js';

const url = new URL('../regional-ports.json', import.meta.url);
const namePattern = /^[0-9 ()]*[가-힣][가-힣0-9 ()]*$/;
const districtPattern = /^[가-힣]{2,5} [가-힣]{2,10}$/;
const limit = 14;

export function findPorts(page, text, { pos, romanize }) {
  const areas = page?.areas;
  if (!Array.isArray(areas) || areas.length > 100 ||
      !areas.every(s => typeof s === 'string' && districtPattern.test(s)) ||
      !Array.isArray(page.rows) || page.rows.length > MAX_ROWS ||
      !Number.isFinite(pos?.x) || !Number.isFinite(pos?.z)) throw Error('Invalid port page');

  const districts = [], latin = [];
  const terms = text.match(/\S+/g)?.map(word => {
    const initial = initialPrefix(word);
    if (initial) return name => {
      let n = 0;
      for (let i = 0; n < initial.length && i < name.length; i++) {
        const code = name.charCodeAt(i) - 0xac00;
        if (code >= 0 && Math.floor(code / 588) + 97 !== initial.charCodeAt(n++)) return false;
      }
      return n === initial.length;
    };
    const raw = compact(word);
    if (!raw) return () => false;
    if (/[a-z]/i.test(word)) return (name, id) => romanize &&
      ((latin[id] ??= compact(romanize(areas[id]))).includes(raw) || compact(romanize(name)).startsWith(raw));
    return (name, id) => (districts[id] ??= compact(areas[id])).includes(raw) || compact(name).startsWith(raw) ||
      (name.includes(' ') && name.split(' ').some(part => compact(part).startsWith(raw)));
  });
  const matches = [];
  rows: for (const row of page.rows) {
    if (!Array.isArray(row) || row.length !== 5) throw Error('Invalid port record');
    const name = row[0], x = row[1], z = row[2], id = row[3], year = row[4];
    if (typeof name !== 'string' || name.length > 40 || !namePattern.test(name) ||
        !Number.isInteger(x) || Math.abs(x) > 450000 || !Number.isInteger(z) || Math.abs(z) > 510000 ||
        !Number.isInteger(id) || id < 0 || id >= areas.length ||
        (year !== 2017 && year !== 2020 && year !== 2022)) throw Error('Invalid port');

    const distance = (x - pos.x) ** 2 + (z - pos.z) ** 2;
    if (matches.length === limit && distance >= matches[limit - 1].distance) continue;
    if (terms) for (let j = 0; j < terms.length; j++) if (!terms[j](name, id)) continue rows;
    let i = matches.length;
    while (i && matches[i - 1].distance > distance) i--;
    if (matches.length === limit) matches.pop();
    matches.splice(i, 0, { distance, row });
  }
  return matches.map(({ row: [name, x, z, id, year] }) =>
    [name, ['어항 인근', areas[id], year === 2022 ? '2022년 자료' : year + '년 조사'].join(', '), 'p', x, z]);
}

export async function portGuide(text, options) {
  const { signal } = options;
  const page = await read(url, signal, PAGE_BYTES);
  checkAbort(signal);
  const rows = findPorts(page, text, options);
  let head = '<nav class=kr><button data-region=close>뒤로</button><button data-region=menu>종류 선택</button>';
  if (rows.length) head += '<button data-region="access:choose">주변 둘러보기</button>';
  head += '</nav>';
  head += rows.length ? '<p>‘어항 가진항’처럼 검색하세요. 가까운 순으로 최대 14곳입니다. 조사 지점에서 150m 이내의 게임 도로이며 실제 승선 위치와 다릅니다.</p>' :
    '<p>일치하는 어항이 없습니다. 어항 뒤에 지역이나 항구 이름을 입력하세요.</p>';
  return { head, rows };
}
