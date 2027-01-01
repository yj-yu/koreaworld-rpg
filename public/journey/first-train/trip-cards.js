import { alternatives, milestones, objectives, receipt } from './debrief.js';
import { letters } from './letters.js';
import { labels } from './copy.js';
import { clock, nights } from './nights.js';
import { neighbors } from './neighbors.js';

const phrases = {
  review: ['귀가 정산', 'Trip review'],
  arrive: ['집에 도착하기', 'Reach home'],
  fitness: ['체력 40 이상', 'Finish with at least 40 energy'],
  groceries: ['18,000원 이상 남기기', 'Keep at least 18,000 won'],
  cross: ['걸어서 강 건너기', 'Cross the river on foot'],
  delivery: ['부탁 한 건 마치기', 'Complete an errand'],
  change: ['환승 할인 받기', 'Earn a transfer discount'],
  wash: ['목욕탕에서 쉬기', 'Rest at a bathhouse'],
  train: ['첫 전철 타기', 'Ride the first train'],
  two: ['부탁 두 건 마치기', 'Complete two errands'],
  progress: ['과제별 진행', 'Challenge progress'],
  met: ['달성', 'Met'],
  open: ['남은 과제', 'Still open'],
  ride: ['차 안에서', 'On board'],
  other: ['준비와 휴식', 'Breaks and preparation'],
  spare: ['시한까지', 'Time remaining'],
  low: ['최저 체력', 'Lowest energy'],
  time: ['사용 시간', 'Elapsed time'],
  reduction: ['할인받은 금액', 'Discounts received'],
  compare: ['갈림길 돌아보기', 'Revisit decisions'],
  compareHelp: ['같은 곳에서 선택할 수 있었던 다른 한 수예요. 이후 일정은 다시 정해야 해요.',
    'These alternatives were available at the same stop. You will need to plan the rest again.'],
  fare: ['아낄 수 있는 돈', 'Potential savings'],
  speed: ['줄일 수 있는 시간', 'Time saved'],
  rested: ['더 남는 체력', 'Extra energy'],
  parcel: ['부탁을 지킬 기회', 'Chance to keep a promise'],
  none: ['비교할 다른 선택이 없어요.', 'There are no alternatives to compare.'],
  ledger: ['이동 명세', 'Itemized trip'],
  book: ['아침 우편함', 'Morning mail'],
  records: ['밤마다 가장 빨리 성공한 기록을 모았어요. 도착 시각이 같으면 잔액이 많은 기록을 남겨요.',
    'The fastest success on each night is saved. Ties favor the higher balance.'],
  unopened: ['이 밤의 과제를 마치면 편지가 도착해요.', 'Complete this challenge to get a letter.'],
  read: ['편지 읽기', 'Read letter'],
  senders: ['도움을 받은 이웃', 'Neighbors helped'],
  saved: ['남은 돈 합계', 'Combined balance'],
  miles: ['걸은 시간 합계', 'Total walking time'],
  from: ['보낸 사람', 'From'],
  count: ['성공한 밤', 'Nights completed']
};

export function review({ book, draw, board, english, confirm }) {
  const { tr, w, place, duration, money, title, details } = labels(english);
  const t = key => tr(phrases[key]);
  const pair = (key, value) => t(key) + ' ' + value;
  const join = parts => parts.join(' / ');
  const { states, moves } = book;
  const r = receipt(states, moves);
  const back = () => [t('review'), report];

  function report() {
    draw(card => {
      card(false, t('review'), tr(nights[r.first.id].note), [
        [w('continue'), board], [t('ledger'), ledger], [t('compare'), decisions]
      ]);
      card(false, pair('time', duration(r.elapsed)), join([
        w('walk') + ' ' + duration(r.walking),
        pair('ride', duration(r.riding)),
        w('waiting') + ' ' + duration(r.waiting),
        pair('other', duration(r.other)),
        pair('spare', duration(r.remaining))
      ]));
      card(false, w('spent') + ' ' + money(r.total), join([
        pair('reduction', money(r.discounts)), w('cash') + ' ' + money(r.end.cash),
        pair('low', r.low)
      ]));
      for (const { name, met, value } of objectives(r.end)) {
        let description = t(met ? 'met' : 'open');
        if (value != null) {
          const shown = name === 'arrive' ? clock(value) : name === 'groceries' ? money(value) : value;
          description += ' / ' + shown;
        }
        card(met, t(name), description);
      }
      for (const id of r.end.done) card(true, tr(neighbors[id].title), tr(neighbors[id].reply));
      for (const id of r.end.missed) card(false, tr(neighbors[id].title), w('missed'));
    });
  }

  function ledger() {
    draw(card => {
      card(false, t('ledger'), r.stops.map(place).join(' → '), [back()]);
      for (const leg of r.legs) {
        const interval = clock(leg.from.minute) + ' → ' + clock(leg.to.minute);
        const cost = leg.from.cash - leg.to.cash;
        const difference = leg.to.energy - leg.from.energy;
        const text = join([
          place(leg.from.at), duration(leg.minutes), money(cost),
          w('energy') + ' ' + (difference > 0 ? '+' : '') + difference
        ]);
        card(false, interval + ' / ' + title(leg.action), text,
          [[w('rewind'), () => confirm(leg.at, ledger)]]);
      }
    });
  }

  function decisions() {
    const changes = alternatives(states, moves);
    draw(card => {
      card(false, t('compare'), t(changes.length ? 'compareHelp' : 'none'), [back()]);
      for (const change of changes) {
        const { action, type, saved, i } = change;
        const s = states[i];
        const value = type === 'fare' ? money(saved) : type === 'speed' ? duration(saved) : saved;
        const what = type === 'parcel' ? t(type) : pair(type, value);
        card(false, what, join([
          place(s.at), clock(s.minute), title(action), details(s, action)
        ]), [[w('rewind'), () => confirm(i, decisions)]]);
      }
    });
  }
  report();
}

export function mailbox({ draw, books, english, menu }) {
  const { tr, w, duration, money, place } = labels(english);
  const t = key => tr(phrases[key]);
  const m = milestones(books);

  function list() {
    draw(card => {
      card(false, t('book'), t('records'), [[w('nights'), menu]]);
      card(false, t('count') + ' ' + m.wins.length + ' / ' + books.size, [
        t('saved') + ' ' + money(m.saved),
        t('miles') + ' ' + duration(m.walking),
        t('senders') + ' ' + m.helped.length
      ].join(' / '));
      for (const [id, book] of books) {
        const best = book.best;
        if (best) {
          card(true, tr(letters[id].subject), [
            tr(nights[id].title), clock(best.minute), money(best.cash), w('energy') + ' ' + best.energy
          ].join(' / '), [[t('read'), () => read(id)]]);
        } else {
          card(false, tr(nights[id].title), t('unopened'));
        }
      }
      for (const id of m.helped) {
        const item = neighbors[id];
        card(true, tr(item.title), place(item.from) + ' → ' + place(item.to));
      }
    });
  }

  function read(id) {
    const letter = letters[id];
    draw(card => {
      card(true, tr(letter.subject), t('from') + ' ' + tr(letter.sender), [
        [t('book'), list], [w('nights'), menu]
      ]);
      card(false, tr(nights[id].title), letter.body.map(tr).join(' '));
    });
  }
  list();
}
