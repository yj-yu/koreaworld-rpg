const STATES = ['requested', 'scheduled', 'inTransit', 'displayed', 'extended', 'returned', 'cancelled'];
const MAX_EXTENSION_DAYS = 14;
const MAX_VISITS = 10000;

const integer = value => Number.isInteger(value) && value >= 0;
const nonEmpty = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 120;
const copy = value => JSON.parse(JSON.stringify(value));

function event(type, at, details = {}) {
  return {type, at, ...details};
}

function validDate(value) {
  return integer(value) && value <= 8640000000000000;
}

function validLoan(loan) {
  return loan && nonEmpty(loan.id) && nonEmpty(loan.title) && nonEmpty(loan.owner) &&
    nonEmpty(loan.origin) && nonEmpty(loan.destination) && STATES.includes(loan.state) &&
    validDate(loan.requestedAt) && validDate(loan.dueAt) && loan.dueAt > loan.requestedAt &&
    Array.isArray(loan.events) && loan.events.length <= 64 &&
    loan.events.every(row => nonEmpty(row.type) && validDate(row.at));
}

function baseLoan(input) {
  if (!input || !nonEmpty(input.id) || !nonEmpty(input.title) || !nonEmpty(input.owner) ||
      !nonEmpty(input.origin) || !nonEmpty(input.destination) || !validDate(input.requestedAt) ||
      !validDate(input.dueAt) || input.dueAt <= input.requestedAt) return null;
  return {
    id: input.id,
    title: input.title,
    owner: input.owner,
    origin: input.origin,
    destination: input.destination,
    requestedAt: input.requestedAt,
    dueAt: input.dueAt,
    state: 'requested',
    extensionDays: 0,
    events: [event('requested', input.requestedAt, {origin: input.origin, destination: input.destination})],
  };
}

function update(state, loan) {
  const loans = state.loans.map(row => row.id === loan.id ? loan : row);
  return {...state, loans};
}

function find(state, id) {
  return state?.loans?.find(loan => loan.id === id) || null;
}

function transition(state, id, allowed, next, at, details = {}) {
  if (!validDate(at)) return null;
  const loan = find(state, id);
  if (!loan || !allowed.includes(loan.state) || at < loan.requestedAt) return null;
  const changed = {...loan, state: next, events: [...loan.events, event(next, at, details)]};
  return update(state, changed);
}

export function empty(region) {
  if (!nonEmpty(region)) return null;
  return {version: 1, region, loans: [], visits: [], released: [], bundles: []};
}

export function request(state, input) {
  if (!state || state.version !== 1) return null;
  const loan = baseLoan(input);
  if (!loan || find(state, loan.id)) return null;
  return {...state, loans: [...state.loans, loan]};
}

// Requests made at the same desk can share one sealed vehicle. The operation
// is atomic: a malformed item or a duplicate ID rejects the whole batch.
export function requestBatch(state, inputs) {
  if (!state || !Array.isArray(inputs) || inputs.length < 2 || inputs.length > 4) return null;
  const ids = new Set();
  if (inputs.some(input => !input || ids.has(input.id) || (ids.add(input.id), false))) return null;
  let next = state;
  for (const input of inputs) {
    next = request(next, input);
    if (!next) return null;
  }
  const first = next.loans.find(loan => loan.id === inputs[0].id);
  if (!inputs.every(input => input.origin === first.origin && input.destination === first.destination &&
      input.dueAt === first.dueAt)) return null;
  return next;
}

export function schedule(state, id, departureAt, arrivalAt, slot) {
  if (!nonEmpty(slot) || !validDate(departureAt) || !validDate(arrivalAt) || arrivalAt < departureAt) return null;
  const loan = find(state, id);
  if (!loan || loan.state !== 'requested' || departureAt < loan.requestedAt) return null;
  return transition(state, id, ['requested'], 'scheduled', departureAt, {departureAt, arrivalAt, slot});
}

export function scheduleBatch(state, ids, departureAt, arrivalAt, slot) {
  if (!Array.isArray(ids) || ids.length < 2 || new Set(ids).size !== ids.length || !nonEmpty(slot)) return null;
  const rows = ids.map(id => find(state, id));
  if (rows.some(row => !row || row.state !== 'requested')) return null;
  if (rows.some(row => row.origin !== rows[0].origin || row.destination !== rows[0].destination ||
      row.dueAt !== rows[0].dueAt)) return null;
  if (state.bundles?.some(bundle => bundle.loanIds.some(id => ids.includes(id)))) return null;
  let next = state;
  for (const id of ids) {
    next = schedule(next, id, departureAt, arrivalAt, slot);
    if (!next) return null;
  }
  const bundle = {id: `bundle-${ids.join('-')}`, loanIds: [...ids], slot, departureAt, arrivalAt,
    origin: rows[0].origin, destination: rows[0].destination};
  return {...next, bundles: [...(next.bundles || []), bundle]};
}


const TRANSPORT_DELAY_MAX_DAYS = 30;

export function reviseTransport(state, id, at, delayDays, mode, details = {}) {
  if (!state || !integer(delayDays) || delayDays < 1 || delayDays > TRANSPORT_DELAY_MAX_DAYS ||
      !['reroute', 'replacement'].includes(mode) || !validDate(at)) return null;
  const loan = find(state, id);
  if (!loan || !['scheduled', 'inTransit'].includes(loan.state) || at < loan.requestedAt) return null;
  const scheduleIndex = loan.events.findIndex(row => row.type === 'scheduled');
  const scheduled = loan.events[scheduleIndex];
  if (!scheduled || !validDate(scheduled.departureAt) || !validDate(scheduled.arrivalAt) ||
      (loan.state === 'scheduled' && at > scheduled.departureAt) ||
      (loan.state === 'inTransit' && at > scheduled.arrivalAt)) return null;
  const shift = delayDays * 86400000;
  const departureAt = scheduled.departureAt + (loan.state === 'scheduled' ? shift : 0);
  const arrivalAt = scheduled.arrivalAt + shift;
  if (!validDate(departureAt) || !validDate(arrivalAt)) return null;
  const previous = {destination: loan.destination, title: loan.title};
  let destination = loan.destination;
  let title = loan.title;
  if (mode === 'reroute') {
    if (!nonEmpty(details.destination) || details.destination === loan.destination) return null;
    destination = details.destination;
  } else {
    if (!nonEmpty(details.replacementTitle) || details.replacementTitle === loan.title) return null;
    title = details.replacementTitle;
  }
  const changedSchedule = {...scheduled, departureAt, arrivalAt,
    delayedByDays: (scheduled.delayedByDays || 0) + delayDays};
  const changed = {
    ...loan,
    destination,
    title,
    events: loan.events.map((row, index) => index === scheduleIndex ? changedSchedule : row)
      .concat(event('transportDelayed', at, {delayDays, mode, previous, destination, title, departureAt, arrivalAt})),
  };
  return update(state, changed);
}

export function reviseTransportBundle(state, bundleId, at, delayDays, destination) {
  if (!state?.bundles || !nonEmpty(bundleId) || !nonEmpty(destination)) return null;
  const bundle = state.bundles.find(row => row.id === bundleId);
  if (!bundle || bundle.destination === destination) return null;
  const rows = bundle.loanIds.map(id => find(state, id));
  if (rows.some(row => !row || !['scheduled', 'inTransit'].includes(row.state))) return null;
  let next = state;
  for (const row of rows) {
    next = reviseTransport(next, row.id, at, delayDays, 'reroute', {destination});
    if (!next) return null;
  }
  const bundles = next.bundles.map(row => row.id === bundleId ? {...row, destination} : row);
  return {...next, bundles};
}

export function depart(state, id, at) {
  const loan = find(state, id);
  const scheduled = loan?.events.find(row => row.type === 'scheduled');
  if (!scheduled || !validDate(at) || at < scheduled.departureAt) return null;
  return transition(state, id, ['scheduled'], 'inTransit', at);
}

export function display(state, id, at, layout) {
  if (!nonEmpty(layout)) return null;
  const loan = find(state, id);
  if (!loan || loan.state !== 'inTransit') return null;
  const scheduled = loan.events.find(row => row.type === 'scheduled');
  if (!scheduled || !validDate(at) || at < scheduled.arrivalAt) return null;
  return transition(state, id, ['inTransit'], 'displayed', at, {layout});
}

export function extend(state, id, at, days, reason) {
  if (!integer(days) || days < 1 || days > MAX_EXTENSION_DAYS || !nonEmpty(reason)) return null;
  const loan = find(state, id);
  if (!loan || !['displayed', 'extended'].includes(loan.state) || !validDate(at) || at > loan.dueAt) return null;
  if (loan.extensionDays + days > MAX_EXTENSION_DAYS) return null;
  const dueAt = loan.dueAt + days * 86400000;
  if (!validDate(dueAt)) return null;
  const changed = {
    ...loan,
    state: 'extended',
    dueAt,
    extensionDays: loan.extensionDays + days,
    events: [...loan.events, event('extended', at, {days, reason, dueAt})],
  };
  return update(state, changed);
}

export function extendBundle(state, bundleId, at, days, reason) {
  if (!state?.bundles || !nonEmpty(bundleId)) return null;
  const bundle = state.bundles.find(row => row.id === bundleId);
  if (!bundle || !integer(days) || days < 1 || days > MAX_EXTENSION_DAYS || !nonEmpty(reason)) return null;
  const rows = bundle.loanIds.map(id => find(state, id));
  if (rows.some(row => !row || !['displayed', 'extended'].includes(row.state) || !validDate(at) || at > row.dueAt ||
      row.extensionDays + days > MAX_EXTENSION_DAYS)) return null;
  let next = state;
  for (const row of rows) {
    next = extend(next, row.id, at, days, reason);
    if (!next) return null;
  }
  return next;
}

export function cancel(state, id, at, reason = 'player') {
  if (!nonEmpty(reason)) return null;
  const loan = find(state, id);
  if (!loan) return null;
  const next = transition(state, id, ['requested', 'scheduled'], 'cancelled', at, {reason});
  if (!next) return null;
  const scheduled = loan.events.find(row => row.type === 'scheduled');
  if (!scheduled) return next;
  const bundle = state.bundles?.find(row => row.loanIds.includes(id));
  const remainingLoanIds = bundle ? bundle.loanIds.filter(peerId => peerId !== id &&
    ['requested', 'scheduled'].includes(find(state, peerId)?.state)) : [];
  const release = {id, at, reason: 'cancelled-before-departure', slot: scheduled.slot};
  if (bundle) {
    release.bundleId = bundle.id;
    release.partial = remainingLoanIds.length > 0;
    release.remainingLoanIds = remainingLoanIds;
  }
  return {...next, released: [...next.released, release]};
}

export function returnLoan(state, id, at, condition = 'intact') {
  if (!nonEmpty(condition)) return null;
  const loan = find(state, id);
  if (!loan || !['displayed', 'extended'].includes(loan.state) || !validDate(at)) return null;
  const late = at > loan.dueAt;
  const changed = {...loan, state: 'returned', events: [...loan.events, event('returned', at, {condition, late})]};
  const bundle = state.bundles?.find(row => row.loanIds.includes(id));
  const remainingLoanIds = bundle ? bundle.loanIds.filter(peerId => peerId !== id &&
    ['displayed', 'extended'].includes(find(state, peerId)?.state)) : [];
  const release = {id, at};
  if (bundle) {
    release.bundleId = bundle.id;
    release.partial = remainingLoanIds.length > 0;
    release.remainingLoanIds = remainingLoanIds;
  }
  return update({...state, released: [...state.released, release]}, changed);
}

export function visit(state, id, viewer, at, token) {
  if (!nonEmpty(viewer) || !nonEmpty(token) || !validDate(at) || state.visits.length >= MAX_VISITS) return null;
  const loan = find(state, id);
  if (!loan || !['displayed', 'extended', 'returned'].includes(loan.state) || at < loan.requestedAt) return null;
  if (state.visits.some(row => row.token === token)) return state;
  return {...state, visits: [...state.visits, {token, loanId: id, viewer, at, region: state.region}]};
}

export function restore(raw, region) {
  if (raw == null) return empty(region);
  if (typeof raw !== 'string' || raw.length > 196608) return null;
  let value;
  try { value = JSON.parse(raw); } catch { return null; }
  if (!value || value.version !== 1 || value.region !== region || !Array.isArray(value.loans) ||
      !Array.isArray(value.visits) || !Array.isArray(value.released) ||
      value.loans.length > 512 || (value.bundles && (!Array.isArray(value.bundles) || value.bundles.length > 128)) || value.visits.length > MAX_VISITS ||
      !value.loans.every(validLoan)) return null;
  const ids = new Set();
  if (value.loans.some(loan => ids.has(loan.id) || (ids.add(loan.id), false))) return null;
  const visits = value.visits.filter(row => nonEmpty(row.token) && nonEmpty(row.loanId) &&
    nonEmpty(row.viewer) && validDate(row.at) && ids.has(row.loanId));
  const bundles = (value.bundles || []).filter(bundle => nonEmpty(bundle.id) && nonEmpty(bundle.slot) &&
    Array.isArray(bundle.loanIds) && bundle.loanIds.length > 1 && new Set(bundle.loanIds).size === bundle.loanIds.length &&
    bundle.loanIds.every(id => ids.has(id)) && validDate(bundle.departureAt) && validDate(bundle.arrivalAt) &&
    bundle.arrivalAt >= bundle.departureAt);
  return {version: 1, region, loans: copy(value.loans), visits: copy(visits), released: copy(value.released), bundles: copy(bundles)};
}

export function summary(state) {
  if (!state || state.version !== 1) return null;
  const counts = Object.fromEntries(STATES.map(name => [name, 0]));
  for (const loan of state.loans) if (counts[loan.state] !== undefined) counts[loan.state]++;
  return {region: state.region, total: state.loans.length, counts, visits: state.visits.length,
    released: state.released.length, bundles: state.bundles?.length || 0,
    active: state.loans.filter(loan => ['displayed', 'extended'].includes(loan.state)).length};
}

export function bundleSummary(state, bundleId) {
  const bundle = state?.bundles?.find(row => row.id === bundleId);
  if (!bundle) return null;
  const rows = bundle.loanIds.map(id => find(state, id));
  return {...bundle, states: rows.map(row => row.state), complete: rows.every(row => row.state === 'returned')};
}

// Re-entering the museum desk should reopen the most relevant saved loan,
// rather than silently presenting a fresh request form over existing work.
export function resumeLoanId(state) {
  if (!state?.loans?.length) return null;
  const open = [...state.loans].reverse().find(loan => !['returned', 'cancelled'].includes(loan.state));
  return (open || state.loans.at(-1)).id;
}

export const states = STATES;
