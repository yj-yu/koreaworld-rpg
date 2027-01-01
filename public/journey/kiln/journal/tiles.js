import { collection, etched } from '../mural/tiles.js';
import { work } from '../mural/work.js';
import { examine } from '../mural/lines.js';
import { check } from './archive.js';

function fresh(book) {
  const list = collection(book).map(item => ({ ...item, paint: item.order.glaze }));
  return { book, list, focus: 0, selected: 0 };
}

function pack(cells) {
  return cells.map(value => '.ox'[value === -1 ? 2 : value]).join('');
}

function unpack(plan, text) {
  check(typeof text === 'string' && text.length === plan.start.length && /^[.ox]+$/.test(text));
  const cells = [...text].map(c => c === '.' ? 0 : c === 'o' ? 1 : -1);
  check(plan.start.every((v, i) => !v || v === cells[i]));
  return cells;
}

export const tiles = {
  fresh,
  fits: () => true,
  encode(page) {
    const selected = page.selected < page.list.length ? page.selected : page.focus;
    const list = page.list.map(item => {
      if (!item.game) return null;
      const cells = item.game.cells;
      if (!item.done && cells.every((v, i) => v === item.game.plan.start[i])) return null;
      return [pack(cells), item.done ? pack(item.cells) : ''];
    });
    return { selected, list };
  },
  decode(book, value) {
    const page = fresh(book);
    check(Array.isArray(value?.list) && value.list.length === page.list.length);
    check(Number.isInteger(value.selected) && value.selected >= 0 && value.selected < page.list.length);
    page.selected = page.focus = value.selected;
    value.list.forEach((record, i) => {
      if (record === null) return;
      const item = page.list[i];
      const plan = etched(item.motif);
      const marks = unpack(plan, record[0]);
      // An unsolved sketch may contain mistakes. Only a finished piece
      // is required to match every clue on the display wall.
      if (record[1]) {
        const exhibit = unpack(plan, record[1]);
        check(examine(plan, exhibit).complete);
        item.done = true;
        item.cells = exhibit;
      }
      check(item.done || !examine(plan, marks).complete);
      item.game = work(plan, marks);
    });
    return page;
  },
};
