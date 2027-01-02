import { garage } from '../carriage/garage.js';
import { codec } from '../relay/shift.js';
import { notebook } from '../mystery/notes.js';
import { chapters } from '../journal/pages.js';

// Derive the lanterns from verified records at the current venue. Never
// mint a second copy of an achievement or mark a borrowed prop as earned.
export function lights(book, shelf) {
  const log = chapters(book, shelf);
  const cart = shelf(book, 'cart', garage);
  const dispatch = shelf(book, 'relay', codec);
  const cases = shelf(book, 'cases', notebook);
  const orders = book.state.pages.findIndex(page => page.best);
  const delivered = cart.data.routes.flat().filter(s => s.record.length).length;
  const collected = [
    { title: ['도공의 등', 'Potter'], group: 'orders', count: log.owned, max: 3,
      color: orders < 0 ? 0 : book.orders[orders].glaze, task: ['지역 주문 완성', 'Complete an order'] },
    { title: ['찻잎 등', 'Tea leaf'], group: 'tea', count: log.stamps[0], max: 3,
      color: 0, task: ['찻상 차리기', 'Serve a tea'] },
    { title: ['거울 등', 'Mirror'], group: 'gallery', count: log.stamps[1], max: 3,
      color: 1, task: ['전시실 개막', 'Open a show'] },
    { title: ['타일 등', 'Tile'], group: 'mural', count: log.stamps[2], max: 12,
      color: 2, task: ['벽화 완성', 'Finish a mural'] },
    { title: ['바퀴 등', 'Cartwheel'], group: 'cart', count: delivered, max: 9,
      color: 3, task: ['수레로 배달', 'Deliver by cart'] },
    { title: ['길잡이 등', 'Guide'], group: 'relay', count: dispatch.data.days.filter(day => day.best.length).length,
      max: 3, color: 4, task: ['공동 배차 완주', 'Finish a shift'] },
    { title: ['수첩 등', 'Detective'], group: 'cases', count: cases.data.pages.filter(p => p.closed).length,
      max: 3, color: 2, task: ['사건 해결', 'Solve a case'] },
  ];
  return {
    collected,
    earned: collected.filter(item => item.count > 0),
    temporary: [...log.modes, book.mode, cart.mode, dispatch.mode, cases.mode].some(mode => mode !== 'saved'),
  };
}
