import { element, button, select, openDirectory, navigation, tr } from './directory-controls.js';
import { englishSite } from './heritage-directory-core.js';
import { albumEnglish, albumLocations, findAlbumLocations, lastPhotoDate } from './album-directory-core.js';

const PAGE_SIZE = 6;
const distance = metres => metres < 1000 ? Math.round(metres) + ' m' : (metres / 1000).toFixed(1) + ' km';

function mount({ dialog, status }, options, cd) {
  const lang = window.__i18n;
  const en = value => englishSite(value, lang);
  const rows = albumLocations(cd, options.position);
  const provinces = [...new Set(rows.map(row => row.province))].sort();
  const filters = element('form', dialog, null, 'md-filters');
  filters.onsubmit = event => event.preventDefault();
  const query = element('input', filters, null, 'md-search');
  query.type = 'search';
  query.placeholder = tr('명소 또는 시군');
  query.setAttribute('aria-label', query.placeholder);
  const province = select(filters, [['', tr('모든 지역')], ...provinces.map(p => [p, lang?.on ? en(p) : p])]);
  const collected = select(filters, [['', tr('도장 전체')], ['no', tr('도장 없음')], ['yes', tr('도장 있음')]]);
  collected.setAttribute('aria-label', tr('촬영 상태'));
  const radius = select(filters, [[0, tr('거리 제한 없음')], ...[5000, 15000, 30000].map(m => [m, distance(m)])]);
  const sort = select(filters, [['near', tr('직선거리순')], ['recent', tr('최근 촬영순')]]);
  sort.setAttribute('aria-label', tr('직선거리순') + ' / ' + tr('최근 촬영순'));
  element('small', dialog, tr('도장 있음') + ' ' + rows.filter(row => row.stamped).length + ' / ' + rows.length);
  const paging = element('div', dialog, null, 'md-bar');
  const previous = button(paging, tr('이전'), () => { page--; render(); });
  const count = element('output', paging);
  count.setAttribute('aria-live', 'polite');
  const next = button(paging, tr('다음'), () => { page++; render(); });
  const list = element('div', dialog);
  let page = 0, matches = rows;
  function refresh() {
    page = 0;
    matches = findAlbumLocations(rows, {
      query: query.value, province: province.value, status: collected.value,
      radius: Number(radius.value), recent: sort.value === 'recent',
    }, en);
    render();
  }
  function render() {
    list.replaceChildren();
    const start = page * PAGE_SIZE;
    previous.disabled = !page;
    next.disabled = start + PAGE_SIZE >= matches.length;
    count.textContent = matches.length ? (start + 1) + ' - ' + Math.min(start + PAGE_SIZE, matches.length) + ' / ' + matches.length : '0';
    if (!matches.length) {
      element('p', list, tr('조건에 맞는 사진 명소가 없습니다.'));
      button(list, tr('검색 초기화'), () => {
        filters.reset();
        refresh();
        query.focus();
      });
    }
    for (const row of matches.slice(start, start + PAGE_SIZE)) {
      const item = element('article', list);
      const { name, city } = lang?.on ? albumEnglish(row, en) : row;
      element('strong', item, name);
      element('div', item, city + ' / ' + distance(row.distance));
      const details = [tr(row.metro ? '광역시 사진 도장' : '지방 엽서'), tr(row.stamped ? '도장 있음' : '도장 없음')];
      if (row.last) details.push(lastPhotoDate(row));
      element('small', item, details.join(' / '));
      navigation(dialog, item, row, name + ' ' + city, options);
    }
  }
  filters.oninput = refresh;
  render();
  status.remove();
}

export function openAlbumDirectory(options, cd) {
  const view = openDirectory('album-directory', '사진 명소 찾기', '사진 명소를 불러오는 중');
  if (!view) return;
  try { mount(view, options, cd); }
  catch (error) {
    view.dialog.close();
    throw error;
  }
}
