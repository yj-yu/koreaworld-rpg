import { button, element, openDirectory, tr } from '../directory-controls.js';
import { visitor } from '../../lib/visitor.js';
import { pageUrl, records, regions } from './catalog.js';
import { showDistricts } from './districts.js';

function credit(parent) {
  const info = element('details',parent);
  element('summary',info,tr('자료 기준과 단위'));
  const link = element('a',info,tr('한국농어촌공사 시설기본정보'));
  link.href = 'https://www.data.go.kr/data/15117184/fileData.do';
  link.rel = 'noopener noreferrer';
  link.target = '_blank';
  element('small',info,tr('2025년 12월 31일 기준입니다. 행정안전부 법정동코드의 옛 지명도 포함합니다.'));
  const codes = element('a',info,tr('행정안전부 법정동코드'));
  codes.href = 'https://www.code.go.kr/stdcode/regCodeL.do';
  codes.rel = link.rel;
  codes.target = link.target;
  element('small',info,tr('유역면적은 물이 모이는 땅, 수혜면적은 물을 공급받는 땅의 넓이입니다. 0은 원자료의 기록값입니다.'));
  element('small',info,tr('유효저수량은 취수 가능한 용량입니다. 천 세제곱미터 단위를 세제곱미터로 바꿔 표시합니다.'));
}

export function field(parent,label,items) {
  const box = element('label',parent,label,'cw-pick');
  const select = element('select',box);
  for (const [key,name] of items) element('option',select,name).value = key;
  return select;
}

export function openWaterways() {
  const ui = openDirectory('county-waterways','저수지와 물길 퍼즐',tr('시도를 선택해 저수지 기록을 살펴보세요.'));
  if (!ui) return;
  const { dialog, status, controller } = ui;
  const style = element('link',dialog);
  style.rel = 'stylesheet';
  style.href = new URL('./waterways.css',import.meta.url).href;
  const owns = visitor({ G:() => window.__game, signal:controller.signal });
  const active = () => dialog.open && owns();
  const controls = element('div',dialog);
  const en = window.__i18n?.on;
  const choices = regions.map(([key,ko,name,count]) => [key,(en ? name : ko)+' ('+count+')']);
  const province = field(controls,tr('시도와 시설 수'),[['',tr('시도 선택')],...choices]);
  const district = element('div',controls);
  credit(controls);
  const game = element('div',dialog);
  let current;
  controller.signal.addEventListener('abort',() => current?.abort(),{ once:true });

  async function change() {
    if (!active()) return;
    current?.abort();
    const request = current = new AbortController();
    const valid = () => active() && current === request && !request.signal.aborted;
    district.replaceChildren();
    const key = province.value;
    if (!key) {
      status.textContent = tr('시도를 선택해 저수지 기록을 살펴보세요.');
      return;
    }
    status.textContent = tr('불러오는 중');
    try {
      const response = await fetch(pageUrl(key),{ signal:request.signal });
      if (!response.ok) throw Error('No page');
      const data = await response.json();
      if (!valid()) return;
      const rows = records(data,key);
      status.textContent = tr('2025년 시설 기록입니다. 현재 저수율이나 출입 가능 여부를 나타내지 않습니다.');
      showDistricts({ district, controls, game, status, dialog, field, valid },rows);
    } catch {
      if (!valid()) return;
      district.replaceChildren();
      status.textContent = tr('저수지 자료를 불러오지 못했습니다.');
      button(district,tr('다시 시도'),() => { if (valid()) change(); });
    }
  }
  province.onchange = change;
}
