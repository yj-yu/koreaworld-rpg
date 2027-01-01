import { lodgingTime, status, reserve, checkIn, finish } from './reservation.js';
import { guestRoom } from './guest-room.js';

export function desk({ shop, price, hour, here, show, enter, pay, say }) {
  const owner = globalThis.__god?.s;
  if (!here()) return;
  if (!owner) return say('저장할 캐릭터가 없습니다');
  const visits = owner.visit ||= {};
  const wallet = visits.lodging ||= {};
  const site = shop.lodgingId || JSON.stringify([shop.name, Math.round(shop.x), Math.round(shop.z)]);
  const room = {site, id:'solo', capacity:1, open:true, arrive:900, depart:660, hold:540};
  const live = () => here() && owner === globalThis.__god?.s && wallet === owner.visit?.lodging;
  const time = () => lodgingTime(wallet, hour);
  const save = () => globalThis.__god.sv();
  const title = shop.icon + ' ' + shop.name;
  function display() {
    if (!live()) return;
    const now = time(), s = wallet.stay, state = status(s, now), rows = [];
    const add = (label, fn, cost = null) => rows.push([label, cost, async () => {
      if (!live() || wallet.stay !== s) return;
      await fn();
    }]);
    if (state === 'free' || state === 'expired') {
      const today = Math.floor(now / 1440);
      const book = (date, nights) => () => {
        if (reserve(wallet, time(), room, date, 1, Array(nights).fill(price))) {
          save();
          display();
        }
      };
      add('오늘부터 1박 예약', book(today, 1));
      add('오늘부터 2박 예약', book(today, 2));
      add('내일부터 1박 예약', book(today + 1, 1));
      return show(title, ['게임 내 1인 숙박, 입실 15시부터 자정 전까지, 퇴실 11시', price.toLocaleString('ko-KR') + ' KRW'], rows);
    }
    if (state === 'invalid') add('잘못된 예약 정리', () => {
      if (finish(wallet, time(), s.site, 'clear')) { save(); display(); }
    });
    else if (s?.site !== site) return say('다른 숙소에 예약이 있습니다');
    else if (state === 'guest') {
      add('객실 들어가기', () => {
        if (status(s, time()) === 'guest') return enter({...shop, sk:'guestroom', guestRoom});
      });
      add('체크아웃', () => {
        if (finish(wallet, time(), site, 'checkout')) { save(); say('체크아웃했습니다'); }
      });
    } else if (state === 'reserved' || state === 'arrival') {
      if (state === 'arrival') add('숙박비 결제하고 입실', async () => {
        if (await checkIn(wallet, site, time, live, pay)) { save(); display(); }
      }, s.total);
      add('예약 취소', () => {
        if (finish(wallet, time(), site, 'cancel')) { save(); say('예약을 취소했습니다'); }
      });
    }
    const message = state === 'reserved' ? '입실 당일 15시부터 자정 전까지 결제하세요' :
      state === 'guest' ? (site === 'haeundae-grand-josun' ? ['퇴실일 오전 11시까지 이용할 수 있습니다', '호텔 남쪽 해변 산책로에서 해운대 산책을 시작하세요'] : '퇴실일 오전 11시까지 이용할 수 있습니다') : '숙박 예약';
    show(title, message, rows);
  }
  display();
}
