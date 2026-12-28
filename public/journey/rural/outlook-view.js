import { outlook, rankAreas, seasonBreadth } from './outlook.js';
import { buyers, regions } from './places.js';
import { goods } from './products.js';
import { iso } from './daily.js';
import { km, won } from './view.js';

const orders = {
  near:'가까운 산지', new:'첫 배송 우선', fair:'장날 우선',
  fresh:'제철 생산량', remaining:'남은 배정량', loss:'기상 피해량',
};
const sectors = { field:'농작물', sea:'수산물', cattle:'축산물' };
const entries = (dict, t) => Object.entries(dict).map(([key, name]) => [key, t(name)]);
const kg = n => n.toLocaleString('en-US') + ' kg';

function seasons(ui, root, counts, current, t) {
  ui.line(root, t('월별 제철 산지와 품목 조합 수'), true);
  const grid = ui.add(root, 'div', undefined,
    'display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px');
  const peak = Math.max(1, ...counts);
  counts.forEach((value, i) => {
    const selected = i + 1 === current;
    const text = String(i + 1).padStart(2, '0');
    const box = ui.add(grid, 'div', undefined,
      'min-width:0;text-align:center;border-radius:6px;font-size:12px;padding:5px 0;' +
      'background:rgba(32,162,137,' + (.05 + .3 * value / peak) + ');' +
      (selected ? 'outline:2px solid #56bca3;' : ''));
    ui.add(box, 'div', text + t('월'));
    ui.add(box, 'strong', String(value));
    if (selected) box.setAttribute('aria-current', 'date');
  });
}

function totals(ui, root, data, t) {
  const s = data.summary;
  const pane = ui.box(root, iso(data.day) + ' / ' + t('산지') + ' ' + s.origins);
  const labels = { output:'생산량', fresh:'제철 생산량', carry:'이월 재고', remaining:'남은 배정량', loss:'기상 피해량' };
  for (const [key, label] of Object.entries(labels)) {
    const bar = ui.add(pane, 'div', undefined, 'display:flex;gap:6px;justify-content:space-between;flex-wrap:wrap;padding:3px 0');
    ui.add(bar, 'span', t(label));
    ui.add(bar, 'strong', kg(s[key]));
  }
  ui.line(pane, t('배송한 산지') + ' ' + s.delivered + ' / ' + s.origins);
  ui.line(pane, t('배정량은 포장과 차량 한도를 적용하기 전의 원물 무게예요.'));
}

export function showOutlook(ui, target, t, state, env, pick) {
  const { row, button, line, box, select } = ui;
  const filters = { offset:0, buyer:'', sector:'', crop:'' };
  let order = 'near', page = 0;
  const size = 4;
  const controls = ui.add(target, 'div');
  const report = ui.add(target, 'div');
  const list = ui.add(target, 'div');
  const update = (key, value) => { filters[key] = value; page = 0; refresh(); };
  function inputs() {
    controls.replaceChildren();
    const top = row(controls);
    select(top, '도매권', [['', t('전체')], ...Object.entries(buyers).map(([key, b]) =>
      [key, t(b.name)])], filters.buyer, id => update('buyer', id));
    select(top, '전망일', Array.from({ length:7 }, (_, n) =>
      [n, iso(env.day + n).slice(5)]), filters.offset, value => update('offset', Number(value)));
    const middle = row(controls);
    select(middle, '생산 분야', [['', t('전체')], ...entries(sectors, t)], filters.sector, key => {
      filters.crop = '';
      filters.sector = key;
      inputs();
      update('sector', key);
    });
    const products = Object.entries(goods).filter(([, product]) => !filters.sector || filters.sector === product.sector);
    select(middle, '품목', [['', t('전체')], ...products.map(([key, p]) =>
      [key, t(p.name)])], filters.crop, key => update('crop', key));
  }

  function draw(data) {
    list.replaceChildren();
    const ranked = rankAreas(data.areas, order);
    const pages = Math.ceil(ranked.length / size);
    if (!pages) return;
    const nav = row(list);
    button(nav, t('이전'), () => { page--; draw(data); }, false, page === 0);
    line(nav, (page + 1) + ' / ' + pages);
    button(nav, t('다음'), () => { page++; draw(data); }, false, page + 1 >= pages);
    for (const area of ranked.slice(page * size, (page + 1) * size)) {
      const place = regions[area.id];
      const title = t(place.name) + ' → ' + t(buyers[place.buyer].name);
      const card = box(list, title + ' / ' + km(area.metres));
      if (area.island) line(card, t('섬 배송'));
      if (area.hours) {
        const market = area.hours.open ? t('해당 시각 영업') : iso(area.hours.next).slice(5);
        line(card, t(area.fair.name) + ' / ' + market);
      }
      if (area.totals.loss) line(card, t('기상 피해량') + ' ' + kg(area.totals.loss));
      for (const p of area.products) {
        line(card, t(p.name) + ' / ' + won(p.price) + ' / ' + kg(p.kg));
        line(card, t('생산량') + ' ' + kg(p.output) + ' / ' + t('남은 배정량') + ' ' + kg(p.remaining));
        const selectCrop = button(row(card), t('산지 통계 열기') + ' / ' + t(goods[p.key].name),
          () => pick(area.id, p.key, area.centre));
        selectCrop.setAttribute('aria-label', t('산지 통계 열기') + ' ' + t(place.name) + ' ' + t(goods[p.key].name));
      }
    }
  }

  function refresh() {
    report.replaceChildren();
    list.replaceChildren();
    const data = outlook(state, env, filters);
    if (!data?.areas.length) {
      line(report, t('이 조건에 맞는 산지가 없어요.'));
      return;
    }
    totals(ui, report, data, t);
    seasons(ui, report, seasonBreadth(filters.buyer, filters.sector, filters.crop),
      new Date(data.day * 86400000).getUTCMonth() + 1, t);
    select(row(report), '정렬', entries(orders, t), order, key => {
      order = key;
      page = 0;
      draw(data);
    });
    draw(data);
  }
  inputs();
  refresh();
}
