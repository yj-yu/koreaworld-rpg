import { t } from './labels.js';
import { listPage, findStops, matchesLine } from './directory.js';
import { clock, roadDiagram, exitPositions } from './ride.js';
import { history as historyPage } from './history.js';
import { areaView } from './network.js';
import { nextBoarding } from './transfer.js';

// A zero-run service day can still have a trip from the previous night.
function time(entry, route) {
  if (route && entry.ended) return t(entry.last === null && route.departures?.length === 0 ? 'noTrips' : 'ended');
  return t(entry.estimated ? 'estimate' : 'time') + ' ' + clock(entry.depart);
}

export function screens(ui, state, actions) {
  const { btn, card, row, note, m, arr, esc, nm, match, dist, dir, P } = ui;
  const { pack, planner, page, origin, selected, journey, ride } = state;
  const { show, guide, choose, search, back, redraw, start, move } = actions;
  const place = s => nm(String(s.name));
  const label = s => esc(place(s));
  const stop = i => pack.stops[i];
  const side = s => esc(dir(s)) + ' ' + dist(Math.hypot(P.x - s.x, P.z - s.z));
  const guideTo = (s, key = 'guide') => btn(t(key), () => guide(s), 'k');
  const two = (a, b) => '<div class=two>' + a + b + '</div>';
  const pageOf = (items, render) => listPage(items, page, render, value => { state.page = value; redraw(); }, btn);
  const line = r => [r.areaName && nm(r.areaName), String(r.name), r.orderEstimated ? '(' + t('preview') + ' ' + t('estimate') + ')' : '', ['up','down','loop'].includes(r.direction) ? t(r.direction) : '',
    ['rural','village','branch'].includes(r.kind) ? t(r.kind) + (r.kindEstimated ? ' (' + t('estimate') + ')' : '') : ''].filter(Boolean).join(' ');
  const taxi = () => btn(t('taxi'), ui.taxi, 'k');
  const fallback = s => guideTo(s) + taxi();
  const settlementCard = () => {
    const s = state.settlement?.snapshot?.();
    if (!s) return '';
    const transfer = s.transfer ? note(t('transferValid') + (s.transferTo ? ' · ' + esc(s.transferTo) : '') +
      ' · ' + s.transferRemainingMin + '분') : '';
    const refund = s.ledger?.[0]?.status === 'completed' ? btn(t('refund'), actions.refundLast, 'k') : '';
    const result = state.fare?.airport ? state.fare : null;
    const resultText = result ? (result.refunded ? t('fareRefunded') : result.canceled ? t('fareCanceled') :
      result.transfer && !result.charged ? t('fareTransferFree') : t('fareCharged')) : '';
    const receipt = result ? card(t('fareReceipt'),
      arr(resultText, Number(result.charged || 0).toLocaleString() + '원') +
      (result.refunded ? arr(t('fareReturned'), Number(result.refunded).toLocaleString() + '원') : '') +
      arr(t('balance'), Number(result.balance ?? s.balance).toLocaleString() + '원') +
      (result.transferExpiresAt ? note(t('transferValid') + ' · ' +
        new Date(result.transferExpiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) : '')) : '';
    return receipt + card(t('wallet'), arr(t('balance'), Number(s.balance).toLocaleString() + '원') +
      (s.active ? arr(t('charged'), Number(s.active.charged).toLocaleString() + '원') : '') + transfer + refund);
  };

  function home() {
    const saved = state.pending;
    const resume = saved ? card(t('continue'), arr(label(saved.from), '→ ' + label(saved.target)) +
      btn(t('resume'), actions.resume, 'g') +
      btn(t('cancelPlan'), () => { actions.forgetTransfer(); redraw(); }, 'k')) : '';
    return settlementCard() + resume + card(t('near'), state.local.map(([s, d]) =>
      row('🚏', place(s), s.boardArea ? t('departures') : esc([s.ref, s.routes].filter(Boolean).join(' / ')) || t('guide'),
        dist(d), () => s.boardArea ? actions.load(s.boardArea, s) : guide(s))).join('')
      + (!state.local.length ? note(t('missing')) : '') + btn(t('refresh'), actions.reload, 'k'))
      + card(t('network'), note(t('areaInfo')) + pageOf(state.regions, a =>
        row('↗', place(a), '', a.distance ? dist(a.distance) : '', () => actions.load(a.id))))
      + btn(t('records'), actions.viewHistory, 'k');
  }

  function neighbors() {
    return card(t('cross'), note(t('crossHint')) + pageOf(state.neighbors, a => {
      const types = [a.same && t('shared'), a.walk && t('walkLink')].filter(Boolean);
      return row('↗', place(a), types.join(' / '), '›', () => actions.connect(a.id));
    }));
  }

  function directory() {
    const from = stop(origin);
    const dest = state.screen === 'destination';
    const view = areaView(pack, dest ? state.targetArea : state.originArea);
    const hits = findStops(view, dest ? from : P, state.query, nm, match, state.filter, dest ? 'exit' : 'board', actions.minute(), !dest);
    const filters = ['all','rail','coach','port'].map(key => btn(t(key === 'rail' ? 'station' : key), () => {
      state.filter = key === 'all' ? '' : key;
      redraw();
    }, (state.filter || 'all') === key ? '' : 'k')).join('');
    const prompt = t(dest ? 'search' : 'direct');
    const switcher = dest && state.neighbors?.length
      ? btn(t('cross'), actions.neighbors, 'k') +
        (state.targetArea !== state.originArea ? btn(t('localOnly'), () => search(true), 'k') : '')
      : '';
    return card(label(view), (dest ? arr(t('origin'), label(from)) : btn(t('other'), actions.home, 'k'))
      + switcher + '<form data-regional><input name="stop" aria-label="' + esc(prompt) + '" placeholder="' + esc(prompt) +
      '" value="' + esc(state.query) + '" autocomplete="off"><button class="btn" type="submit">' + t('find') + '</button></form>'
      + '<div class="two" style="flex-wrap:wrap;display:grid;grid-template-columns:1fr 1fr">' + filters + '</div>' + (state.filter ? note(t('candidate')) : ''))
      + card(t(dest ? 'dest' : 'origin'), hits.map(([s, d, boardLine]) =>
        row('🚏', place(s), esc(s.id) + ' / ' + esc(dir(s)), dist(d), () => choose(s.index, boardLine))).join('') || note(t('none')))
      + btn(t('records'), actions.viewHistory, 'k') + note(t('source') + ' ' + esc(pack.source));
  }

  function interchange() {
    const links = state.links.map(({ point, meters }) =>
      row('↗', t(point.kind) + ' / ' + place(point), esc(point.detail) || t('estimate'),
        dist(meters), () => guide(point))).join('');
    return card(label(stop(origin)), note(t('transferHint')) + (links || note(t('none')))) + taxi();
  }

  // The turn belongs to the stop sequence, not to a direction inferred
  // from terminal names. Repeated platforms can serve both legs.
  function headsign(route, index, full = false) {
    const end = place(stop(route.stops[route.stops.length - 1]));
    const turn = route.turn;
    if (!Number.isInteger(turn) || turn <= index || turn >= route.stops.length - 1) return end;
    const via = place(stop(route.stops[turn]));
    if (!via || via === end) return end;
    return full ? via + ' → ' + end : via;
  }

  function board() {
    const from = stop(origin);
    const { boardLine } = state;
    // Share next-stop text only within this page and language.
    let previousNext, nextText;
    const accept = typeof boardLine === 'function' ? boardLine
      : boardLine ? r => matchesLine(r, boardLine) : null;
    const entries = planner.board(origin, actions.minute(), accept);
    const all = boardLine ? btn(t('all'), () => { state.boardLine = null; show('board'); }, 'k') : '';
    return card(label(from), arr(esc(from.id), side(from)) + btn(t('choose'), () => search(true)) +
      two(guideTo(from), btn(t('change'), () => search(false), 'k')))
      + btn(t('continue'), actions.interchange, 'k')
      + (pack.serviceDate ? note(t('time') + ' ' + esc(pack.serviceDate)) : '')
      + card(t('bus'), all + (pageOf(entries, e => {
        const r = pack.routes[e.route];
        const next = stop(r.stops[e.index + 1]);
        if (previousNext !== next) {
          previousNext = next;
          nextText = t('next') + ' ' + label(next);
        }
        return row('→', (r.areaName ? nm(r.areaName) + ' ' : '') + String(r.name) + ' → ' + headsign(r, e.index),
          (r.orderEstimated ? t('estimate') + ' / ' : '') + nextText,
          time(e, r), () => { state.selected = e; show('sequence'); }, 'data-bus-stop');
      }) || note(t('noLine')))) + (entries.every(e => e.ended) ? taxi() : '') + note(t('sim'));
  }

  function sequence() {
    const r = pack.routes[selected.route];
    const offsets = selected.ended ? null : planner.offsets(selected.route);
    const exits = exitPositions(pack, r, selected.index);
    const from = label(stop(origin));
    const endpoints = from + ' → ' + esc(headsign(r, selected.index, true));
    return card(esc(line(r)), m(endpoints) + arr(from, time(selected, r))
      + (selected.last == null ? '' : arr(t('last'), clock(selected.last))) + note(t('sim')))
      + card(t('exit'), pageOf(exits, i => {
        const s = stop(r.stops[i]);
        return row('↓', place(s), esc(s.id), selected.ended ? '' :
          clock(selected.depart + offsets[i] - offsets[selected.index]), () => actions.direct(i), 'data-bus-stop');
      }));
  }

  function plan() {
    const dest = stop(state.dest);
    if (journey.status !== 'ok') {
      const ended = journey.status === 'ended';
      const reason = state.extended ? (ended ? 'ended' : 'noExtended') : (ended ? 'endedShort' : 'failed');
      const more = state.extended ? '' : btn(t('extend'), actions.extend, 'g');
      return card(label(dest), note(t(reason)) + more + fallback(dest) + btn(t('choose'), () => search(true)));
    }
    const first = journey.legs[0];
    if (!first) return card(t('done'), label(dest) + btn(t('change'), () => search(false)));
    const next = nextBoarding(journey);
    const from = stop(next.from);
    const blocked = actions.boarding(from);
    const rides = journey.legs.filter(l => l.type === 'bus');
    const startMinute = state.transfer ? state.arrival : state.plannedAt;
    const minutes = n => Math.max(0, n) + ' ' + t('mins');
    const summary = arr(t('duration'), minutes(journey.arrive - startMinute)) +
      arr(t('changes'), rides.length - 1) + arr(t('arrive'), clock(journey.arrive));
    const steps = journey.legs.map((l, i) => {
      const walk = l.type === 'walk';
      const caption = walk ? t('walk') + ' ' + dist(l.meters) : esc(line(pack.routes[l.route]));
      const before = i ? journey.legs[i - 1].arrive : startMinute;
      const wait = !walk && l.depart > before ? arr(m(t('wait')), minutes(l.depart - before)) : '';
      return wait + arr('<b>' + caption + '</b>', m(t(l.estimated ? 'estimate' : 'time'))) +
        arr(label(stop(l.from)), clock(l.depart)) + arr('↓ ' + label(stop(l.to)), clock(l.arrive));
    }).join('<hr>');
    return settlementCard() + card(t(state.transfer ? 'continue' : 'plan'), summary)
      + card(label(from), arr(t('origin'), side(from))
        + arr(esc(line(pack.routes[next.route])), time(next))
        + btn(t('board'), start, 'g', !!blocked)
        + (!blocked ? note(t('rideHint')) : note(t(blocked)) + guideTo(from, state.transfer ? 'toPlatform' : 'guide'))
        + btn(t('recalculate'), actions.replan, 'k'))
      + card(label(dest), steps)
      + (journey.legs.some(l => l.type === 'walk') ? note(t('transferHint')) : '');
  }

  function riding() {
    return settlementCard() + card(esc(line(pack.routes[state.leg.route])), arr(label(ride.current), clock(ride.minute))
      + arr(t('exit'), label(ride.target)) + arr(t('stops'), ride.remaining)
      + '<progress style="width:100%" max="' + (state.leg.end - state.leg.start) + '" value="' +
        (state.leg.end - state.leg.start - ride.remaining) + '"></progress>')
      + (ride.next ? card(t('next'), '<strong>' + label(ride.next) + '</strong>' +
        (ride.road ? roadDiagram(ride.road) + m(t('road') + ' ' + dist(ride.road.metres)) : note(t('gap')))
        + (ride.remaining === 1 ? note(t('soon')) : btn(t('ring'), actions.ring, 'r'))
        + btn(t('go'), () => move(false)) + (ride.remaining > 1 ? btn(t('skip'), () => move(true), 'k') : ''))
        : card(t('here'), btn(t(ride.busy ? 'loading' : 'leave'), actions.exit, 'g', ride.busy)))
      + btn(t('cancel'), actions.cancel, 'k', ride.busy);
  }

  const history = () => historyPage(ui, pack, state.settlement);
  const render = { neighbors, connecting: () => note(t('loading')), interchange, home, directory, destination: directory, board, sequence, plan, riding, history,
    loading: () => note(t('loading')), error: () => note(t('unavailable')) + btn(t('retry'), actions.reload) };
  const close = state.screen === 'home' ? 'classic' : state.screen === 'plan' && state.transfer ? 'cancelPlan' : null;
  return (close ? btn(t(close), back, 'k') : '') + render[state.screen]();
}
