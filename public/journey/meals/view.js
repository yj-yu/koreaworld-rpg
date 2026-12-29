import { visitor } from '../../lib/visitor.js';
import { button, element, openDirectory, select, tr } from '../directory-controls.js';
import { areas } from './areas.js';
import { directory, menu, pageUrl } from './menu.js';
import { districtName } from './text.js';
import { browse } from './browse.js';

function source(parent) {
  const info = element('details',parent);
  element('summary',info,tr('가격 자료와 범위'));
  const link = element('a',info,tr('행정안전부 착한가격업소 현황'));
  link.href = 'https://www.data.go.kr/data/3045247/fileData.do';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  element('small',info,tr('2026년 3분기 자료에서 서울 이외의 음식점과 제과점만 골랐습니다.'));
  element('small',info,tr('업소명과 메뉴는 원문입니다. 분량이나 주문 조건이 다를 수 있습니다.'));
  element('small',info,tr('메뉴가 없거나 500원 미만인 가격은 제외했습니다. 게임 돈은 쓰지 않습니다.'));
}

export function openMeals() {
  const intro = tr('시도와 시군구를 고르면 그 지역의 메뉴만 불러옵니다.');
  const ui = openDirectory('county-meals','착한가격 메뉴 퍼즐',intro);
  if (!ui) return;
  const { dialog, status, controller } = ui;
  const owns = visitor({ G:() => window.__game, signal:controller.signal });
  const active = () => dialog.open && owns();
  const css = element('link',dialog);
  css.rel = 'stylesheet';
  css.href = new URL('./meals.css',import.meta.url).href;
  const controls = element('section',dialog);
  const picks = element('div',controls,null,'md-filters');
  const locations = areas.map(([key,ko,en]) => [key,window.__i18n?.on ? en : ko]);
  const province = select(picks,[['',tr('시도 선택')],...locations]);
  const district = select(picks,[['',tr('시군구 선택')]]);
  district.disabled = true;
  const content = element('div',controls);
  source(controls);
  const panel = element('div',dialog);
  let current;
  controller.signal.addEventListener('abort',() => current?.abort(),{ once:true });

  const clear = () => {
    current?.abort();
    current = null;
    status.textContent = intro;
    content.replaceChildren();
  };

  province.onchange = () => {
    if (!active() || controls.hidden) return;
    clear();
    while (district.options.length > 1) district.remove(1);
    for (const [code,name] of directory(province.value) || []) {
      element('option',district,districtName(name)).value = code;
    }
    district.disabled = !province.value;
  };

  async function load() {
    if (!active() || controls.hidden) return;
    clear();
    const key = district.value;
    if (!key) return;
    const request = current = new AbortController();
    const valid = () => active() && current === request && !request.signal.aborted;
    status.textContent = tr('불러오는 중');
    try {
      const response = await fetch(pageUrl(key),{ signal:request.signal });
      if (!response.ok) throw Error('No menu');
      const data = await response.json();
      if (!valid()) return;
      const rows = menu(data,key);
      status.textContent = tr('2026년 3분기 기록입니다. 지금의 가격과 영업 여부는 다를 수 있습니다.');
      browse({ dialog, content, status, controls, panel, valid },rows,districtName(data.district));
    } catch {
      if (!valid()) return;
      content.replaceChildren();
      status.textContent = tr('메뉴 자료를 불러오지 못했습니다.');
      button(content,tr('다시 시도'),() => { if (valid()) load(); });
    }
  }
  district.onchange = load;
}
