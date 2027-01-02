import { nearbyDepartures, boardingIndex } from './nearby.js';
import { checkpoint, pendingTransfer, restoreTransfer } from './resume.js';
import { detach, joinAreas, linkedAreas } from './network.js';
import { clockMinute, beginTransfer, departureContext, nextBoarding, platformStatus, serviceMinute } from './transfer.js';
import { createSearch } from './async-plan.js';
import { createPlanner } from '../../app-ext/regional-transit/planner.js';
import { catalog, localBoards, preparePack } from './catalog.js';
import { createRide, directLeg } from './ride.js';
import { record } from './journal.js';
import { screens } from './screens.js';
import { t } from './labels.js';
import { createAirportBusSettlement } from '../../traffic-ext/airport-bus-settlement.js';

const directory = 'data/regional-transit/';
export function createRegional(ui) {
  const { G, P, toXZ, toast, sv, save, redraw } = ui;
  const state = { screen: 'loading', page: 0 };
  const gameMillis = () => Math.round((G.clockH?.() ?? (Date.now() / 3600000 + 9)) * 3600000);
  const gameHour = () => { const h = G.clockH?.(); return Number.isFinite(h) ? ((h % 24) + 24) % 24 : new Date().getHours(); };
  const settlement = createAirportBusSettlement(sv, save, gameMillis);
  settlement.bindWallet({
    async balance() {
      const q = await G.quests?.();
      return q?.stats?.().won;
    },
    async charge(amount) {
      const q = await G.quests?.();
      return q?.addWon ? q.addWon(-amount) !== false : false;
    },
    async refund(amount) {
      const q = await G.quests?.();
      return q?.addWon ? q.addWon(amount) !== false : false;
    },
  });
  state.settlement = settlement;
  let request, release, service, disposed = false;
  const minute = () => clockMinute(G.clockH?.() ?? (Date.now() / 3600000 + 9));
  async function readArea(raw, id) {
    const pack = preparePack(raw, id, toXZ, true);
    if (!pack.id.startsWith('kr-')) return pack;
    service ??= await import('./calendar.js');
    return service.withCalendar(pack);
  }
  function activate(pack) {
    const planner = createPlanner(pack);
    // A direction filter belongs to visits in the old timetable. Do not
    // apply its route identities to a new date or a joined area.
    if (typeof state.boardLine === 'function') state.boardLine = null;
    state.search?.dispose();
    Object.assign(state, { pack, planner, search: createSearch(pack, planner) });
  }
  function show(screen) {
    if (disposed) return;
    state.screen = screen;
    state.page = 0;
    redraw();
  }
  function boarding(stop) {
    if (G.st.mode !== 'walk' || G.traffic?.riding || ui.busy()) return 'nearOnly';
    const previous = state.transfer && state.footpath ? state.pack.stops[state.origin] : null;
    const status = platformStatus(P, stop, state.pack.stops, previous);
    return status === 'ready' ? null : status === 'cross' ? 'wrongSide' : 'nearOnly';
  }

  function clear() {
    request?.abort();
    state.search?.dispose();
    state.search = null;
    request = null;
    Object.assign(state, { pack: null, planner: null, ride: null, journey: null,
      selected: null, boardLine: null, extended: false, transfer: false, origin: null, dest: null, leg: null,
      originArea: null, targetArea: null, links: null, neighbors: null, footpath: null });
  }
  function home() {
    clear();
    if (state.regions) show('home');
    else reload();
  }
  async function fetchArea(run) {
    clear();
    const task = request = new AbortController();
    show('loading');
    try {
      const apply = await run(path => ui.json(path, task.signal), task.signal);
      if (request === task) apply();
    } catch {
      if (request === task) show('error');
    }
  }
  // Keep the original timetable only while aboard. A waiting passenger
  // must revalidate the connection even if the first bus arrived before midnight.
  const stale = () => state.pack?.serviceDate && !state.ride &&
    service && !service.currentService(state.pack);
  function refreshDay() {
    if (!stale()) return;
    if (state.transfer) {
      // An ordinary same-day transfer cannot move to a different date.
      // Avoid reloading municipal data just to discard the expired ticket.
      const pending = sv.pendingRegional;
      if (pending?.arrival < 1440 && pending.serviceDate !== service.calendar().date) return expireTransfer();
      return resume();
    }
    const saved = service.serviceSelection(state);
    const extended = state.extended;
    return fetchArea(async get => {
      const parts = await Promise.all(saved.areas.map(async id =>
        readArea(await get(directory + id + '.json'), id)));
      return () => {
        const pack = parts.length === 1 ? parts[0] : joinAreas(...parts);
        activate(pack);
        const selection = service.restoreSelection(pack, saved);
        Object.assign(state, selection, { extended });
        if (selection.expired) toast(t('expired'));
        if (state.origin == null) return search(false);
        if (state.dest != null) return replan();
        state.neighbors = linkedAreas(state.regions, state.originArea);
        show(saved.destination ? 'destination' : 'board');
      };
    });
  }
  const onDay = () => { if (stale()) redraw(); };
  globalThis.addEventListener?.('koop:gameday', onDay);

  async function reload() {
    await settlement.refreshWallet();
    const pos = { x: P.x, z: P.z };
    state.regions = null;
    return fetchArea(async (get, signal) => {
      const [index, local] = await Promise.all([
        get(directory + 'index.json'), localBoards(pos, get).catch(() => [])
      ]);
      const regions = catalog(index.regions, G.manifest.origin, pos);
      const boards = await nearbyDepartures(local, regions, signal);
      return () => {
        Object.assign(state, { regions, local: boards, pending: pendingTransfer(sv, regions) });
        show('home');
      };
    });
  }
  // A different phone view can save a new confirmed exit while this view
  // still displays the previous ticket or waits for a timetable.
  function ticketChanged() {
    const current = pendingTransfer(sv, state.regions);
    const changed = current !== state.pending;
    state.pending = current;
    return changed;
  }
  function forgetTransfer() {
    if (ticketChanged()) return;
    state.pending = null;
    if (sv.pendingRegional) {
      delete sv.pendingRegional;
      save();
    }
  }

  function expireTransfer() {
    forgetTransfer();
    toast(t('expired'));
    return home();
  }

  function resume() {
    if (ticketChanged()) return home();
    const p = state.pending;
    const extended = state.transfer && state.extended;
    if (!p) {
      forgetTransfer();
      return home();
    }
    return fetchArea(async get => {
      const parts = await Promise.all(p.areas.map(async id => {
        const raw = await get(directory + id + '.json');
        return readArea(raw, id);
      }));
      return () => {
        const pack = parts.length === 1 ? parts[0] : joinAreas(...parts);
        if (ticketChanged()) return home();
        const restored = restoreTransfer(pack, p, minute());
        if (!restored) return expireTransfer();
        activate(pack);
        Object.assign(state, restored, { extended: extended || restored.extended });
        replan();
      };
    });
  }

  function load(id, sign) {
    return fetchArea(async get => {
      if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw Error('Invalid area ID');
      const raw = await get(directory + id + '.json');
      const pack = await readArea(raw, id);
      return () => {
        activate(pack);
        state.originArea = id;
        if (sign) {
          const matched = boardingIndex(pack, sign, state.planner, minute());
          if (matched >= 0) {
            state.origin = matched;
            return show('board');
          }
          toast(t('expired'));
        }
        search(false);
      };
    });
  }
  function singleArea() {
    if (!state.pack.parts) return;
    const { pack, origin } = detach(state.pack, state.originArea, state.origin);
    activate(pack);
    state.origin = origin;
    state.selected = state.journey = state.leg = null;
    state.dest = null;
  }

  function neighbors() {
    state.neighbors = linkedAreas(state.regions, state.originArea);
    show('neighbors');
  }

  async function connect(id) {
    if (stale()) return refreshDay();
    if (!state.neighbors.some(a => a.id === id) || !/^[a-zA-Z0-9_-]+$/.test(id)) return;
    state.query = state.filter = '';
    if (state.pack.parts?.some(a => a.id === id)) {
      state.targetArea = id;
      return show('destination');
    }
    singleArea();
    state.targetArea = state.originArea;
    request?.abort();
    const task = request = new AbortController();
    show('connecting');
    try {
      const raw = await ui.json(directory + id + '.json', task.signal);
      if (request !== task) return;
      const right = await readArea(raw, id);
      if (request !== task) return;
      activate(joinAreas(state.pack, right));
      state.targetArea = id;
      show('destination');
    } catch {
      if (request !== task) return;
      toast(t('unavailable'));
      show('neighbors');
    }
  }

  function search(destination) {
    state.boardLine = null;
    if (state.transfer) forgetTransfer();
    singleArea();
    state.targetArea = state.originArea;
    state.neighbors = linkedAreas(state.regions, state.originArea);
    state.query = state.filter = '';
    state.transfer = false;
    show(destination ? 'destination' : 'directory');
  }
  async function interchange() {
    const stop = state.pack.stops[state.origin];
    show('loading');
    try {
      const { connections, nearbyConnections } = await import('./connections.js');
      if (state.pack?.stops[state.origin] !== stop || state.screen !== 'loading') return;
      state.links = nearbyConnections(stop, connections(toXZ, state.pack.hubs, stop));
      show('interchange');
    } catch {
      if (state.pack?.stops[state.origin] === stop) show('error');
    }
  }
  function choose(index, boardLine) {
    if (state.screen === 'destination') {
      state.extended = false;
      state.dest = index;
      replan();
    } else {
      state.origin = index;
      state.boardLine = boardLine;
      show('board');
    }
  }
  function extend() {
    if (state.transfer && ticketChanged()) return home();
    state.extended = true;
    // Keep the confirmed exit and ticket intact when the rider asks
    // for more connections after missing the original bus.
    const pending = state.pending;
    if (state.transfer && pending && pending === sv.pendingRegional && !pending.extended) {
      pending.extended = true;
      save();
    }
    return replan();
  }
  async function replan() {
    if (stale()) return refreshDay();
    const now = minute();
    const context = departureContext(state, now);
    const engine = state.search;
    show('loading');
    const journey = await engine.plan(context.from, state.dest, context.minute, context.options).catch(() => null);
    if (engine !== state.search) return;
    if (!journey) return show('error');
    state.journey = journey;
    if (!state.transfer) state.plannedAt = now;
    else if (nextBoarding(journey)) beginTransfer(state, state.arrival);
    show('plan');
  }
  function direct(end) {
    if (stale()) return refreshDay();
    state.extended = false;
    const entry = state.selected;
    const now = minute();
    const route = state.pack.routes[entry.route];
    const [latest] = state.planner.board(state.origin, now, (r, i) => r === route && i === entry.index);
    const leg = latest && directLeg(state.pack, state.planner, latest, end);
    state.dest = route.stops[end];
    state.targetArea = route.areaId || state.pack.id;
    state.journey = leg ? { status: 'ok', legs: [leg], arrive: leg.arrive } : { status: 'ended', legs: [] };
    state.plannedAt = now;
    state.transfer = false;
    show('plan');
  }
  async function start() {
    if (state.transfer && ticketChanged()) return home();
    if (stale()) return refreshDay();
    const leg = nextBoarding(state.journey);
    if (!leg) return;
    const blocked = boarding(state.pack.stops[leg.from]);
    if (blocked) return toast(t(blocked));
    const now = minute();
    if (serviceMinute(state.plannedAt, now) > leg.depart) {
      toast(t('stale'));
      return replan();
    }
    const route = state.pack.routes[leg.route];
    const airport = G.traffic?.busService?.air || globalThis.__game?.traffic?.busService?.air;
    const money = await settlement.boardWallet({ route, from: state.pack.stops[leg.from]?.name, to: state.pack.stops[leg.to]?.name, air: airport });
    if (!money.ok) {
      toast(t(money.reason === 'insufficient' ? 'insufficientBalance' : 'duplicateFare'));
      return redraw();
    }
    state.leg = leg;
    state.ride = createRide(state.pack, state.planner, leg, G.traffic?.graph);
    state.fare = money.airport ? money : null;
    show('riding');
    if (state.ride.remaining === 1) toast(t('soon'));
  }
  function move(skip) {
    state.ride.advance(skip);
    if (state.ride.remaining <= 1) toast(t(state.ride.remaining ? 'soon' : 'here'));
    redraw();
  }
  function ring() {
    state.ride.requestStop();
    toast(t('soon'));
    redraw();
  }
  async function cancel() {
    if (state.ride?.busy) return;
    if (state.ride) await settlement.cancelWallet();
    if (state.transfer) forgetTransfer();
    state.ride = null;
    state.transfer = false;
    show('board');
  }
  async function exit() {
    const ride = state.ride;
    if (!ride || ride.busy) return;
    if (ticketChanged()) return home();
    if (boarding(state.pack.stops[state.leg.from])) {
      toast(t('moved'));
      return cancel();
    }
    const result = ride.alight(s => ui.safeTeleport(s.x, s.z, s.name, s.lat, s.lon));
    redraw();
    const finished = await result.catch(() => null);
    if (disposed || state.ride !== ride) return;
    // A scene change can yield to another confirmed ride. Writing the
    // old history here would also invalidate the newer ticket's timestamp.
    if (ticketChanged()) return home();
    if (!finished) {
      toast(t('retryMove'));
      return redraw();
    }
    const time = Date.now();
    sv.regional = record(sv.regional, state.pack, { ...finished, transfer: state.transfer }, time);
    const fareResult = settlement.alight({ to: state.pack.stops[finished.to]?.name, at: gameMillis(), hour: gameHour() });
    state.fare = fareResult.airport ? fareResult : null;
    state.origin = finished.to;
    state.boardLine = null;
    state.originArea = state.pack.routes[finished.route].areaId || state.pack.id;
    state.ride = null;
    const legs = state.journey.legs;
    legs.splice(0, legs.indexOf(state.leg) + 1);
    if (finished.end === state.leg.end && legs.length) {
      beginTransfer(state, finished.arrive);
      state.pending = sv.pendingRegional = checkpoint(state, time);
      save();
      toast(t('continue'));
      show('plan');
    } else {
      state.pending = null;
      delete sv.pendingRegional;
      save();
      toast(t('done'));
      cancel();
    }
  }
  function back() {
    switch (state.screen) {
      case 'home': clear(); return ui.classic();
      case 'history': return show(state.beforeHistory || 'home');
      case 'connecting':
        request?.abort();
        request = null;
        return show('neighbors');
      case 'neighbors': return show('destination');
      case 'board': return search(false);
      case 'interchange': return show('board');
      case 'plan': case 'sequence': case 'destination': return cancel();
      case 'riding': return ui.close();
      default: return home();
    }
  }
  function viewHistory() {
    state.beforeHistory = state.screen;
    show('history');
  }
  const actions = { resume, forgetTransfer, neighbors, connect, viewHistory, interchange, show, guide: ui.guide, choose, search, back, redraw, start, move, ring, exit, cancel, refundLast: async () => { const r = await settlement.refundLastWallet(); toast(t(r.ok ? 'refundDone' : 'refundExpired')); redraw(); },
    disputeLast: async () => {
      const raw = globalThis.prompt?.(t('fareExpectedPrompt'), '');
      const expectedFare = Number(raw);
      if (!Number.isSafeInteger(expectedFare)) return toast(t('fareDisputeInvalid'));
      const r = await settlement.disputeLastWallet({ expectedFare, reason: 'player-report' });
      toast(t(r.ok ? 'fareDisputeDone' : r.reason === 'refund-failed' ? 'fareDisputeRetry' : 'fareDisputeExpired'));
      redraw();
    },
    boarding, minute, extend, replan, direct, reload, home, load };
  return {
    reload, back,
    dispose() {
      disposed = true;
      globalThis.removeEventListener?.('koop:gameday', onDay);
      clearTimeout(release);
      clear();
      state.regions = state.local = state.pending = null;
    },
    render() {
      if (!stale()) return screens(ui, state, actions);
      // drawTransit calls render synchronously. Start the replacement after
      // rendering and recheck in case the user left during this turn.
      queueMicrotask(refreshDay);
      return screens(ui, { screen: 'loading' }, actions);
    },
    bind(view) {
      clearTimeout(release);
      const form = view.querySelector('[data-regional]');
      if (form) form.onsubmit = e => {
        e.preventDefault();
        state.query = form.elements.stop.value.slice(0, 80);
        redraw();
      };
    },
    suspend() {
      clearTimeout(release);
      if (state.ride) return;
      release = setTimeout(() => {
        if (state.ride) return;
        clear();
        state.regions = null;
        ui.release();
      }, state.screen === 'plan' ? 300000 : 60000);
    }
  };
}
