import { labels } from './copy.js';
import { nights, clock } from './nights.js';
import { neighbors } from './neighbors.js';
import { options, outcome } from './engine.js';
import { journal } from './journal.js';

// Reuse the city's own cards and back navigation. No new window, key
// bindings, game-clock changes or per-frame listeners.
export function openNight({ addCard, reset, back, english, storage, active = () => true }) {
  const { w, tr, place, money, title, details } = labels(english);
  const books = new Map(), cases = new Map();
  let book, group = 'rides', generation = 0;
  const join = parts => parts.filter(Boolean).join(' / ');
  const pair = (key, value) => w(key) + ' ' + value;

  function draw(render) {
    const current = ++generation;
    reset();
    let first;
    function card(done, heading, body, buttons = []) {
      const actions = buttons.map(([label, click]) => [label, () => {
        if (active() && current === generation) click();
      }]);
      const row = addCard(done, heading, body, actions);
      first ||= row;
    }
    render(card);
    const heading = first?.querySelector?.('b');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }

  function menu(failed = false) {
    draw(card => {
      card(false, w('choose'), failed ? w('retry') : w('fiction'), [[w('back'), back], [w('mail'), mail]]);
      for (const [id, night] of Object.entries(nights)) {
        if (!books.has(id)) books.set(id, journal(id, storage));
        const saved = books.get(id);
        const parts = [tr(night.note), clock(night.start) + ' → ' + clock(night.deadline)];
        if (saved.moves.length) parts.push(place(saved.state.at), clock(saved.state.minute));
        if (saved.best) parts.push(pair('best', clock(saved.best.minute)));
        card(!!saved.best, tr(night.title), join(parts), [
          [w(saved.moves.length ? 'resume' : 'go'), () => {
            book = saved;
            group = 'rides';
            board();
          }]
        ]);
      }
    });
  }

  function confirm(index, cancel) {
    draw(card => {
      const s = book.states[index];
      card(false, w('confirm'), place(s.at) + ' ' + clock(s.minute), [
        [w('no'), cancel],
        [w('yes'), () => {
          book.rewind(index);
          board();
        }]
      ]);
    });
  }

  function history() {
    draw(card => {
      const moves = book.moves;
      const states = book.states;
      card(false, w('log'), tr(nights[book.state.id].title), [[w('continue'), board]]);
      for (let i = moves.length - 1; i >= 0; i--) {
        const before = states[i];
        const action = options(before).find(a => a.key === moves[i]);
        card(false, clock(before.minute) + ' ' + place(before.at) + ' / ' + title(action),
          details(before, action), [[w('rewind'), () => confirm(i, history)]]);
      }
    });
  }

  function play(key) {
    book.act(key);
    group = book.state.carry && neighbors[book.state.carry].to === book.state.at ? 'errands' : 'rides';
    board();
  }

  function tool(loader) {
    return async () => {
      const requested = generation;
      try {
        const open = await loader();
        if (requested === generation && active()) {
          open({
            book, english, draw, board, play, active,
            id: book?.state.id, state: book?.state, back: board, storage, cases,
            confirm, books, menu
          });
        }
      } catch {
        if (requested === generation && active()) {
          if (loader === loadMail) menu(true);
          else board(true);
        }
      }
    };
  }

  const loadMail = async () => (await import('./trip-cards.js')).mailbox;
  const mail = tool(loadMail);
  const trip = tool(async () => (await import('./trip-cards.js')).review);
  const openClaims = tool(async () => (await import('./claim-cards.js')).openDesk);
  const planner = tool(async () => (await import('./plan-cards.js')).compareRoutes);
  const stops = tool(async () => (await import('./stop-cards.js')).notebook);

  function board(loadFailed = false) {
    const s = book.state;
    const night = nights[s.id];
    const result = outcome(s);
    const won = result === 'won';
    draw(card => {
      const status = [
        pair('cash', money(s.cash)), pair('energy', s.energy),
        pair('until', clock(night.deadline)), tr(night.note)
      ];
      if (book.warning) status.push(w(book.warning));
      const controls = [[w('nights'), menu]];
      if (book.moves.length) {
        controls.push([w('undo'), () => {
          book.rewind(book.moves.length - 1);
          board();
        }], [w('log'), history], [w('restart'), () => confirm(0, board)]);
      }
      if (result === 'playing') controls.push([w('compare'), planner], [w('stops'), stops]);
      controls.push([w('desk'), openClaims]);
      if (book.moves.length) controls.push([w('review'), trip]);
      if (won) controls.push([w('mail'), mail]);
      if (loadFailed === true) status.push(w('retry'));
      card(won, clock(s.minute) + ' ' + place(s.at), join(status), controls);
      if (result !== 'playing') {
        const summary = [
          pair('spent', money(s.spent)), pair('walk', s.walked + w('minute')),
          pair('waiting', s.waited + w('minute')), pair('completed', s.done.length),
          pair('missed', s.missed.length)
        ];
        if (book.best) summary.push(pair('best', clock(book.best.minute)));
        card(won, w(won ? 'success' : result), join(summary));
        return;
      }
      if (book.moves.at(-1) === 'give') {
        const item = neighbors[s.done.at(-1)];
        card(true, tr(item.title), join([tr(item.reply),
          pair('earned', w(item.gift === 'umbrella' ? 'parasol' : item.gift))]));
      }
      if (s.carry) {
        const item = neighbors[s.carry];
        card(false, tr(item.title), join([pair('carry', place(item.to)), pair('task', clock(item.due))]));
      }
      const buckets = { rides: [], walk: [], here: [], errands: [] };
      const actions = options(s);
      for (const a of actions) {
        if (a.blocked) continue;
        const key = a.ride ? 'rides' : a.kind === 'walk' ? 'walk' : a.item ? 'errands' : 'here';
        buckets[key].push(a);
      }
      const available = Object.keys(buckets).filter(key => buckets[key].length);
      if (!available.includes(group)) group = available[0];
      const info = [];
      if (s.ticket?.until >= s.minute) info.push(pair('ticket', clock(s.ticket.until)));
      const rain = night.showers.filter(([, end]) => end > s.minute);
      if (rain.length) info.push(pair('rain', rain.map(interval => interval.map(clock).join('~')).join(' / ')));
      if (s.umbrella) info.push(w('parasol'));
      if (s.snack) info.push(w('snack'));
      if (actions.some(a => a.blocked)) info.push(w('full'));
      card(false, w(group), join(info), available.filter(k => k !== group).map(k =>
        [w(k), () => { group = k; board(); }]));
      for (const a of buckets[group]) {
        const label = a.item ? w(a.kind) : clock(s.minute + a.minutes) + ' ' + w('arrive');
        card(false, title(a), details(s, a), [[label, () => {
          play(a.key);
        }]]);
      }
    });
  }

  menu();
}
