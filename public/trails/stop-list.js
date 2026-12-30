import { button, node, row, select } from './dom.js';
import { stopGroups, stopKinds, visibleStops } from './stops.js';

const pageSize = 5;

function pinButton(pin, startM, ui, seek) {
  const { t, name, distance } = ui;
  const kind = t(...stopKinds[pin.kind]);
  const title = name(pin.name || pin.en, pin.en);
  const away = t('경로에서', 'Off route') + ' ' + distance(pin.distanceM);
  const label = title && title !== kind ? title : kind;
  const description = label === kind ? away : kind + ' / ' + away;
  const item = button('', () => seek(pin.markM), 'tr-stop');
  const text = node('span', 'tr-stop-text');
  text.append(node('strong', '', label), node('small', '', description));
  item.append(node('span', 'tr-stop-mark', distance(pin.markM - startM)), text);
  return item;
}

// Filter changes bubble as native change events. Cursor updates must not
// rebuild the buttons or move focus while the player scrubs the profile.
export function stopList(section, ui, reverse, seek) {
  const { t } = ui;
  const root = node('section', 'tr-stops');
  const heading = node('h3', '', t('길 주변 지점', 'Along the route'));
  const count = node('span', 'tr-stop-count');
  count.setAttribute('aria-live', 'polite');
  heading.append(count);
  const options = Object.entries(stopGroups).map(([key, names]) => [key, t(...names)]);
  const filter = select(t('지점 종류', 'Stop category'), options, 'all', () => render());
  const head = row('tr-stop-head', heading, filter);
  const note = node('p', 'tr-stop-note', t(
    '선택한 시작점부터의 거리입니다. 현장 접근 여부는 확인되지 않았습니다.',
    'Distances from the selected start. Access is unverified.'));
  const list = row('tr-stop-items');
  const more = button(t('지점 더 보기', 'Show more stops'), () => appendPage(true), 'tr-stop-more');
  root.append(head, note, list, more);

  let loM = 0, hiM = section.lengthM, cursorM = 0;
  let pins, shown, current;

  function appendPage(focus) {
    const first = shown;
    for (const pin of pins.slice(first, first + pageSize)) {
      list.append(pinButton(pin, loM, ui, seek));
      shown++;
    }
    more.hidden = shown >= pins.length;
    highlight();
    if (focus) list.children[first]?.focus();
  }

  function highlight() {
    const index = pins.findIndex(pin => pin.markM === cursorM);
    const active = index >= 0 && index < shown ? list.children[index] : null;
    if (current === active) return;
    current?.removeAttribute('aria-current');
    active?.setAttribute('aria-current', 'location');
    current = active;
  }

  function render() {
    const stops = visibleStops(section.stops, {
      reverse, lengthM: section.lengthM, group: filter.value, limit: Infinity,
    });
    pins = stops.filter(pin => pin.markM >= loM && pin.markM <= hiM);
    count.textContent = String(pins.length);
    list.replaceChildren();
    current = null;
    shown = 0;
    note.hidden = !pins.length;
    if (!pins.length) {
      list.append(node('p', 'tr-stop-note', t(
        '선택한 범위에 해당 지점이 표시되어 있지 않습니다.',
        'No matching stops mapped in this range.')));
    }
    appendPage(false);
  }

  function update(range) {
    cursorM = range.cursorM;
    const direction = range.reverse ?? reverse;
    if (!pins || range.loM !== loM || range.hiM !== hiM || direction !== reverse) {
      reverse = direction;
      loM = range.loM;
      hiM = range.hiM;
      render();
    } else highlight();
    return pins;
  }

  return { root, update };
}
