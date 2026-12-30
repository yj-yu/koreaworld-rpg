import { button, element, openDirectory, tr } from '../../journey/directory-controls.js';
import { regions, postalGroups } from './postal-pages.js';
import { showCards } from './postal-round.js';

export async function openParcels({ place, active, signal, release }) {
  const title = tr('읍면 택배함 분류 연습');
  const ui = openDirectory('postal-sort',title,tr('불러오는 중'));
  if (!ui) return release();
  const { dialog, status, controller } = ui;
  const close = () => {
    controller.abort();
    if (dialog.open) dialog.close();
  };
  signal.addEventListener('abort',close,{ once:true });
  controller.signal.addEventListener('abort',() => {
    signal.removeEventListener('abort',close);
    release();
  },{ once:true });
  const current = () => dialog.open && !signal.aborted && !controller.signal.aborted && active();
  const css = element('link',dialog);
  css.rel = 'stylesheet';
  css.href = new URL('./postal.css',import.meta.url).href;
  const body = element('section',dialog);
  const note = element('details',dialog);
  element('summary',note,tr('자료 기준과 게임 규칙'));
  const link = element('a',note,tr('우정사업본부 우체국 현황'));
  link.href = 'https://www.data.go.kr/data/15070368/fileData.do';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  element('small',note,tr('2026년 8월 31일 우체국과 우편취급국의 주소에 적힌 우편번호입니다. 현재 운영 여부는 다를 수 있습니다.'));
  element('small',note,tr('게임에서 만든 택배함입니다. 실제 위치나 배송 순서와 무관하며 우편을 접수하지 않습니다.'));

  async function load() {
    if (!current()) return;
    body.replaceChildren();
    status.textContent = tr('불러오는 중');
    const url = regions.find(([province]) => province === place.sido)?.[1];
    if (!url) {
      status.textContent = tr('이 지역은 분류 자료가 없어요.');
      return;
    }
    try {
      const response = await fetch(url,{ signal:controller.signal });
      if (!response.ok) throw Error('No sorting records');
      const data = await response.json();
      if (!current()) return;
      const group = postalGroups(data,place.sido).find(([name]) => name === place.county);
      if (!group) {
        status.textContent = tr('이 지역은 분류 자료가 없어요.');
        return;
      }
      const name = window.__i18n?.place(place.county) || place.county;
      status.textContent = name+' / '+tr('우편번호 순서 게임입니다. 실제 배송이 아닙니다.');
      showCards(body,group[1],current);
    } catch {
      if (!current()) return;
      status.textContent = tr('우편번호를 불러오지 못했습니다.');
      const retry = button(body,tr('다시 시도'),() => { if (body.contains(retry)) load(); });
    }
  }
  await load();
}
