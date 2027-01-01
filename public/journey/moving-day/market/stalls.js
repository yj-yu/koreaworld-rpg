import { act, count, current, offerId } from './exchange.js';
import { goods, neighbours } from './neighbours.js';

export function el(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

export function button(action, label, className = '') {
  const btn = el('button', className, label);
  btn.type = 'button';
  btn.dataset.action = action;
  return btn;
}

export function items(lots, t) {
  return Object.entries(lots).map(([id, n]) => t(goods[id]) + (n > 1 ? ' ×' + n : '')).join(' + ');
}

export function tradeLine(offer, t) {
  return items(offer.give, t) + ' → ' + items(offer.receive, t);
}

function stockLine(state, target, t) {
  const stock = target ? state.day.target : state.bag;
  const row = el('div', 'mk-tags');
  const heading = target ? t(['목표', 'Goal']) : t(['가방', 'Bag']) + ' ' + count(state.bag) + '/' + state.day.capacity;
  row.append(el('strong', '', heading));
  for (const [id, n] of Object.entries(stock)) {
    const have = state.bag[id] || 0;
    const label = target ? t(goods[id]) + ' ' + Math.min(have, n) + '/' + n : items({ [id]: n }, t);
    const ready = target && have >= n;
    row.append(el('span', ready ? 'mk-met' : '', (ready ? '✓ ' : '') + label));
  }
  return row;
}

export function passport(state, t) {
  const box = el('div', 'mk-passport');
  box.append(stockLine(state, false, t), stockLine(state, true, t));
  const row = el('div', 'mk-tags');
  const earned = state.stamps.length;
  row.append(el('strong', '', t(['장터 도장', 'Market stamps']) + ' ' + earned + '/' + state.day.stamps));
  for (const stall of state.stamps) {
    const club = neighbours[stall];
    const badge = el('span', 'mk-stamp mk-' + stall, club.mark);
    badge.title = t(club.name);
    badge.setAttribute('role', 'img');
    badge.setAttribute('aria-label', t(club.name));
    row.append(badge);
  }
  for (let i = earned; i < state.day.stamps; i++) {
    const empty = el('span', 'mk-stamp mk-blank');
    empty.setAttribute('aria-hidden', 'true');
    row.append(empty);
  }
  box.append(row);
  return box;
}

export function schedule(state, selected, t) {
  const row = el('div', 'mk-dates');
  state.day.rounds.forEach((_, index) => {
    const btn = button('round-' + index, (index === state.round ? '● ' : '') + (index + 1));
    btn.setAttribute('aria-pressed', String(index === selected));
    btn.setAttribute('aria-label', t(['차례', 'Round']) + ' ' + (index + 1));
    if (index === state.round) btn.setAttribute('aria-current', 'step');
    row.append(btn);
  });
  return row;
}

function badge(offer, t) {
  const title = el('div', 'mk-row');
  const stall = neighbours[offer.stall];
  const mark = el('span', 'mk-seal', stall.mark);
  mark.setAttribute('aria-hidden', 'true');
  title.append(mark, el('h4', '', t(stall.name)));
  return title;
}

function lot(label, goods, t) {
  const row = el('div', 'mk-lot');
  row.append(el('span', 'mk-dim', label), el('strong', '', items(goods, t)));
  return row;
}

function deal(state, offer, viewing, suggested, t) {
  const club = neighbours[offer.stall];
  const repeat = state.stamps.includes(offer.stall);
  const reserved = offer === state.held;
  const active = viewing === state.round && state.phase === 'open';
  const id = offerId(offer);
  const card = el('article', 'mk-card mk-' + offer.stall);
  const title = badge(offer, t);
  const flag = reserved ? t(['예약', 'Held']) : repeat ? '✓' : t(['새 도장', 'New stamp']);
  title.append(el('small', 'mk-flag', flag));
  card.append(title);
  if (active) card.append(el('p', 'mk-quote', t(repeat ? club.again : club.greeting)));
  card.append(lot(t(['줄 물건', 'Give']), offer.give, t), lot(t(['받을 물건', 'Get']), offer.receive, t));
  if (active) {
    const options = el('div', 'mk-options');
    const trade = 't' + id;
    const hold = 'h' + id;
    const allowed = act(state, trade).state;
    const label = t(['교환', 'Swap']);
    const btn = button(trade, label, allowed ? 'mk-primary' : 'mk-blocked');
    btn.setAttribute('aria-label', label + ' / ' + t(club.name) + ' / ' + tradeLine(offer, t));
    if (suggested === trade) btn.classList.add('mk-advised');
    options.append(btn);
    if (state.ticket && state.round + 1 < state.day.rounds.length) {
      const keep = button(hold, t(['예약', 'Hold']));
      keep.setAttribute('aria-label', t(['다음 차례까지 예약', 'Reserve until next round']) + ' / ' + t(club.name));
      if (suggested === hold) keep.classList.add('mk-advised');
      options.append(keep);
    }
    card.append(options);
  }
  return card;
}

export function listings(state, viewing, suggested, t) {
  const panel = el('div', 'mk-grid');
  const offers = viewing === state.round ? current(state) : state.day.rounds[viewing];
  for (const offer of offers) panel.append(deal(state, offer, viewing, suggested, t));
  return panel;
}

export function ledger(state, t) {
  const list = el('ol', 'mk-ledger');
  for (const { offer, when } of state.trades) {
    const row = el('li', 'mk-entry mk-' + offer.stall);
    const stamp = neighbours[offer.stall];
    row.append(el('strong', '', (when + 1) + ' / ' + t(stamp.name)), el('span', '', tradeLine(offer, t)));
    list.append(row);
  }
  if (!state.trades.length) list.append(el('li', 'mk-dim', t(['아직 교환한 물건이 없어요.', 'No swaps yet.'])));
  return list;
}
