import { element, button, openDirectory, tr } from '../directory-controls.js';
import { visitor } from '../../lib/visitor.js';
import { validate, localBoards } from './trail.js';
import { session, start } from './progress.js';
import { picker } from './picker.js';
import { routeView } from './route-view.js';

export function openCropTrail(options) {
  const game = window.__game;
  if (!game?.st) return;
  const view = openDirectory('crop-trail', '농산물 산지 탐방', tr('불러오는 중'));
  if (!view) return;
  const { status, controller, dialog } = view;
  const { signal } = controller;
  const valid = visitor({ G:() => window.__game, signal });
  const active = () => dialog.open && valid();
  const main = element('section', dialog);
  const record = session(game);
  async function open() {
    status.textContent = tr('불러오는 중');
    main.replaceChildren();
    try {
      const url = new URL('../../data/country/crop-trail.json', import.meta.url);
      const response = await fetch(url, { signal });
      if (!response.ok) throw Error('Missing crop records');
      const data = await response.json();
      if (!active()) return;
      const totals = validate(data);
      localBoards(data, options.position, game.townBoards);
      element('small', dialog, tr('국립농산물품질관리원 GAP 인증농가 현황') + ' / ' + data.date);
      element('small', dialog, tr('같은 시군에서 인증번호가 세 개 이상인 품목입니다. 안내판은 게임 속 방문지이며 농장이나 판매처가 아닙니다.'));
      const choose = (id,preferred) => {
        if (!active() || record.crop !== null || !totals[id]) return;
        start(record, data.labels[id],preferred);
        route(id);
      };
      const browse = () => {
        if (!active()) return;
        start(record, null);
        dialog.scrollTop = 0;
        main.replaceChildren();
        status.textContent = tr('가까운 지역의 품목부터 표시합니다. 괄호는 탐방할 수 있는 전체 지역 수입니다.');
        picker(main, data, totals, options.position, choose);
      };
      const route = id => {
        main.replaceChildren();
        routeView({ dialog, main, status, options, game, data, record, id, active, valid, browse });
      };
      const selected = data.labels.indexOf(record.crop);
      if (selected >= 0) route(selected);
      else browse();
    } catch {
      if (!active()) return;
      main.replaceChildren();
      status.textContent = tr('산지 기록을 불러오지 못했습니다.');
      const retry = button(main, tr('다시 시도'), () => {
        if (active() && main.contains(retry)) open();
      });
    }
  }
  return open();
}
