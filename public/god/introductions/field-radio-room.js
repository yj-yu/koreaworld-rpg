import { fingerprint } from './city-chain.js';
import { radioDesk } from './field-radio.js';
import { encodeCalls, decodeCalls, radioPacket, readRadio, radioOffers } from './field-radio-wire.js';

const tag = id => 1 + fingerprint(String(id)) % 65535;

export function radioRoom(link,film,room,offer = null,resume = null) {
  if (!link || link.token || !film) return null;
  const side = offer ? 1 : 0, stamp = film.stamp%1024, index = film.index;
  const accepts = f => f && f.side === 1-side && f.room === room && f.index === index && f.stamp === stamp;
  const advertised = offer && radioOffers(link).find(o =>
    o.id === offer.id && o.token === offer.token && accepts(o.frame));
  if (offer && !advertised) return null;
  // Both readers have to preview the same public transcript. Never
  // inherit an answer, private draft or seat from a previous table.
  if (resume !== null && (resume.film?.index !== index || resume.film?.stamp !== film.stamp ||
      !Array.isArray(resume.ids) || !resume.ids.length)) return null;
  const opening = resume ? encodeCalls(film,resume.ids) : 0;
  if (!radioPacket({ side:0,room,index,stamp,target:0,calls:opening,done:false }) ||
      (offer && advertised.frame.calls !== opening)) return null;
  const desk = radioDesk(film);
  if (resume && !desk.receive(resume)) return null;
  let partner = offer?.id ?? null, emitted = '', seen = null;
  let connected = false, closed = false, taken = false, confirmed = false, conflict = false;
  let ids = resume ? resume.ids.slice() : [];

  function publish() {
    const token = radioPacket({ side,room,index,stamp,target:partner == null ? 0 : tag(partner),
      calls:encodeCalls(film,ids),done:desk.view().done });
    if (!token || closed || link.token !== emitted) return false;
    emitted = link.token = token;
    return true;
  }
  function close() {
    if (!closed && link.token === emitted) link.token = '';
    closed = true;
    connected = false;
    desk.cover();
  }

  function poll() {
    if (closed || link.token !== emitted) { close(); return; }
    const peers = [];
    for (const row of link.read()) {
      if (row.id === link.id || (partner != null && partner !== row.id)) continue;
      const f = readRadio(row.token);
      if (!accepts(f)) continue;
      if (f.target !== tag(link.id)) {
        if (side && f.target && seen == null) taken = true;
        continue;
      }
      if (partner == null && (f.calls !== opening || f.done)) continue;
      if (seen === null && opening && f.calls !== opening) {
        // The host may have broadcast its first new clue before the
        // guest received the targeted reply. Require the original prefix.
        const trace = decodeCalls(film,f.calls);
        if (!trace || ids.some((id,i) => trace.ids[i] !== id)) continue;
      }
      peers.push({ id:row.id, token:row.token, f });
    }
    // When two people answer the same offer, choose a stable seat and
    // never replace an absent partner with a late arrival.
    peers.sort((a,b) => String(a.id).localeCompare(String(b.id)));
    const next = peers[0];
    if (!next) {
      connected = false;
      desk.cover();
      return;
    }
    if (next.token === seen) { connected = true; conflict = false; return; }
    const incoming = decodeCalls(film,next.f.calls);
    const common = incoming && Math.min(ids.length,incoming.ids.length);
    if (!incoming || (next.f.done && !incoming.unique) ||
        incoming.ids.slice(0,common).some((id,i) => id !== ids[i]) ||
        incoming.authors.slice(ids.length).some(author => author === side)) {
      conflict = true;
      connected = false;
      desk.cover();
      return;
    }
    if (incoming.ids.length > ids.length) {
      if (!desk.receive({ film,ids:incoming.ids })) return;
      ids = incoming.ids;
    }
    partner = next.id;
    seen = next.token;
    connected = true;
    taken = conflict = false;
    confirmed ||= next.f.done;
    publish();
  }

  function act(method,arg) {
    poll();
    if (closed || !connected) return false;
    const view = desk.view();
    if (view.side !== undefined && view.side !== side) return false;
    if (!['reveal','cover','send','advise','place','erase','verify'].includes(method)) return false;
    const result = desk[method](arg);
    if (method === 'send' && result) ids.push(arg);
    if (method === 'send' || method === 'verify') publish();
    return result;
  }

  function view() {
    const local = desk.view();
    return { ...local, reader:side, room, paired:seen !== null, connected, closed, taken, conflict, confirmed,
      complete:local.done && confirmed, mine:connected && local.side === side };
  }
  if (!publish()) return null;
  return { poll, view, act, close };
}
