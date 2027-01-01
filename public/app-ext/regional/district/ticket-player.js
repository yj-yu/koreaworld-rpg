const key = 'seoulworld-rpg.rural-tickets.v1';

// Read on each stamp attempt. The phone can remain open during a ride.
export function walker() {
  const game = globalThis.__game;
  const st = game?.st;
  if (st?.mode !== 'walk' || !st.onGround || st.seat || st.bike || st.swimP) return null;
  if (game.traffic?.riding || st.metro || st.busRide || st.airRide || st.boatRide) return null;
  if (st.stay || st.hallEye || st.airView?.inside ||
      globalThis.document?.body?.matches?.('.hm-in,.ci-inside,.metro-inside')) return null;
  const {x,z} = st.pos ?? {};
  return Number.isFinite(x) && Number.isFinite(z) ? {x,z} : null;
}

// ticket-progress validates the trip and earned station names.
const isBook = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function loadTickets() {
  return ticketSnapshot()?.book ?? null;
}

// A missing entry can be initialized. An unreadable entry cannot.
export function ticketSnapshot() {
  try {
    const raw = localStorage.getItem(key);
    if (raw===null) return {raw,book:null};
    const book = JSON.parse(raw);
    return isBook(book) ? {raw,book} : null;
  } catch {
    return null;
  }
}

export function saveTickets(book, snapshot) {
  try {
    if (!isBook(book)) return false;
    const next = JSON.stringify(book);
    // Another tab may have advanced or restarted since this tap's first read.
    if (snapshot!==undefined && (!snapshot || localStorage.getItem(key)!==snapshot.raw)) return false;
    localStorage.setItem(key, next);
    return true;
  } catch {
    return false;
  }
}