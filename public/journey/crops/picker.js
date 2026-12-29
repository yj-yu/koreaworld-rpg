import { button, element, tr } from '../directory-controls.js';

const clean = word => word.normalize('NFKC').toLowerCase().replace(/[\s'-]/g,'');
const perPage = 6;
const asLabel = text => window.__i18n?.on ? window.__i18n.place?.(text) || text : text;
// Names like 배 (pear or ship) must retain their agricultural meaning.
export const cropName = (data, id) => (window.__i18n?.on ? data.english : data.labels)[id];
export const place = label => label.split(' ').map(asLabel).join(' ');

// Keep at most six options mounted, even when an empty query matches every
// crop. Precompute the small list of crop names only when the picker opens.
export function picker(body, data, totals, position, choose) {
  const { labels, rows } = data;
  const inputs = element('div', body, null, 'md-filters');
  const search = element('input', inputs, null, 'md-search');
  search.type = 'search';
  search.placeholder = tr('농산물 또는 시군 검색');
  search.setAttribute('aria-label', search.placeholder);
  search.maxLength = 48;
  const paging = element('div', body, null, 'md-bar');
  const previous = button(paging, tr('이전'), () => draw(-1));
  const summary = element('output', paging);
  summary.setAttribute('aria-live', 'polite');
  const next = button(paging, tr('다음'), () => draw(1));
  const list = element('div', body, null, 'md-filters');
  const terms = labels.map((label,id) => clean(label) + '|' + clean(data.english[id]));
  const districts = rows.map(([area, , x, z, pairs]) => ({
    area, title:area + '|' + (window.__i18n?.on ? place(area) : ''),
    d:Math.hypot(x-position.x,z-position.z), pairs,
  })).sort((a,b) => a.d-b.d);
  let page = 0, options = [];
  const preferred = new Map();
  function update() {
    const query = clean(search.value);
    const seen = new Set();
    options = [];
    preferred.clear();
    for (const { area, title, pairs } of districts) {
      const district = !query || clean(title).includes(query);
      for (let i=0; i<pairs.length; i+=2) {
        const id = pairs[i];
        if (seen.has(id) || (!district && !terms[id].includes(query))) continue;
        if (query && district) preferred.set(id,area);
        seen.add(id);
        options.push(id);
      }
    }
    page = 0;
    draw(0);
  }
  function draw(delta) {
    page += delta;
    list.replaceChildren();
    previous.disabled = page === 0;
    next.disabled = (page+1)*perPage >= options.length;
    summary.textContent = options.length ? (page+1) + ' / ' + Math.ceil(options.length/perPage)
      : tr('검색 결과가 없습니다.');
    for (const id of options.slice(page*perPage, (page+1)*perPage)) {
      const option = button(list, cropName(data,id) + ' (' + totals[id] + ')', () => {
        if (body.contains(option)) choose(id,preferred.get(id));
      });
    }
  }
  search.oninput = e => { if (!e.isComposing) update(); };
  search.oncompositionend = update;
  update();
}
