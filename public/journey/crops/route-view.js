import { button, element, navigation, tr } from '../directory-controls.js';
import { collect, eligible } from './progress.js';
import { ranked } from './trail.js';
import { place, cropName } from './picker.js';

export function routeView({ dialog, main, status, options, game, data, record, id, active, valid, browse }) {
  const name = cropName(data,id);
  const live = () => active() && record.crop === data.labels[id];
  // The shared navigation helper closes the dialog before invoking the map.
  // Check the original visitor here without requiring an open dialog.
  const guard = fn => fn && ((...args) => {
    if (valid() && record.crop === data.labels[id]) fn(...args);
  });
  const actions = { mark:guard(options.mark), travel:guard(options.travel) };
  const back = button(main, tr('탐방을 끝내고 다시 선택'), () => {
    if (live() && main.contains(back)) browse();
  });
  back.className = 'md-switch';
  const note = element('small', main);
  const log = element('div', main);
  const bar = element('div', main, null, 'md-bar');
  const previous = button(bar, tr('이전'), () => render(-1));
  const output = element('output', bar);
  const next = button(bar, tr('다음'), () => render(1));
  const list = element('div', main);
  let page = 0;
  function render(delta) {
    if (!live() || !main.contains(list)) return;
    const found = ranked(data.rows, id, options.position, record.visits, record.preferred);
    const goal = Math.min(3, found.length);
    const complete = record.visits.length === goal;
    status.textContent = name + ' / ' + (complete ? tr('산지 탐방 완료') : tr('방문한 시군')) +
      ' ' + record.visits.length + ' / ' + goal;
    log.textContent = record.visits.map(place).join(' → ');
    note.textContent = complete ? tr('이번 탐방에서 방문한 시군입니다.') :
      tr('안내판 35m 안에서 걸을 때 이 화면을 다시 열고 도착을 기록하세요. 새로고침하면 기록이 사라집니다.');
    page = delta ? page + delta : 0;
    const size = 3;
    previous.disabled = page === 0;
    next.disabled = (page+1)*size >= found.length;
    output.textContent = (page+1) + ' / ' + Math.ceil(found.length/size);
    list.replaceChildren();
    dialog.scrollTop = 0;
    for (const { row, count, d, seen } of found.slice(page*size,(page+1)*size)) {
      const [area,town,x,z] = row;
      const item = element('article', list);
      const label = place(area) + ' ' + place(town) + ' ' + tr('안내판');
      element('strong', item, label);
      element('div', item, tr('시군 내 인증번호 수') + ' ' + count + ' / ' + tr('직선거리') + '\u00a0' + (d/1000).toFixed(1) + '\u00a0km');
      if (seen) element('small', item, tr('도착 기록 완료'));
      else if (!complete && eligible(game.st,row)) {
        const check = button(item, tr('도착 기록'), () => {
          if (!live() || !list.contains(check)) return;
          collect(game.st,record,row,data.labels,id,found.length);
          render(0);
        });
        check.className = 'md-switch';
      }
      navigation(dialog, item, { x,z,name:label }, label, actions);
    }
  }
  render(0);
}
