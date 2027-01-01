import { services } from '../tea/pour.js';
import { names } from '../gallery/light.js';
import { teas } from './tea.js';
import { lights } from './lights.js';
import { tiles } from './tiles.js';

export function chapters(book, shelf) {
  const tea = shelf(book, 'tea', teas);
  const gallery = shelf(book, 'gallery', lights);
  const mural = shelf(book, 'mural', tiles);

  function round(group, record, title, index) {
    const slot = record.data.slots[index];
    const par = slot?.game?.par ?? slot?.par;
    const best = slot?.best ?? Infinity;
    const moves = slot ? (group === 'tea' ? slot.path.length - 1 : slot.done.length) : 0;
    return {
      group, index, title, par, best, moves, slot,
      done: Number.isFinite(best), gold: Number.isFinite(best) && best === par,
    };
  }
  const tasks = [
    ...services.map((item, i) => round('tea', tea, item.name, i)),
    ...names.map((title, i) => round('gallery', gallery, title, i)),
    ...mural.data.list.map((item, index) => ({
      group: 'mural', index, title: item.done ? item.motif.name : item.order.form.title,
      done: !!item.done, moves: item.game?.cells.filter((v, i) => v && !item.game.plan.start[i]).length ?? 0,
    })),
  ];
  const progress = group => tasks.filter(r => r.group === group && r.done).length;
  const stamps = [progress('tea'), progress('gallery'), progress('mural')];
  const medals = tasks.filter(r => r.gold).length;
  const owned = book.state.pages.filter(p => p.best).length;
  const total = stamps.reduce((a, b) => a + b);
  const next = tasks.find(r => r.moves && !r.done) ?? tasks.find(r => !r.done) ??
    tasks.find(r => r.group !== 'mural' && !r.gold);
  return {
    tasks, stamps, medals, total, owned, next,
    modes: [tea.mode, gallery.mode, mural.mode],
    level: Number(stamps.every(n => n > 0)) + Number(total === 18) +
      Number(total === 18 && medals === 6 && owned === 3),
  };
}
