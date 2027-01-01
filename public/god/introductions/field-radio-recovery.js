import { contactCode, readContact, replayContact } from './field-contact.js';
import { decodeCalls } from './field-radio-wire.js';

// The shelf lives only in this notebook instance. For longer breaks a
// reader can copy the same public FRAME1 code as on a shared device.
function extendsCalls(longer, shorter) {
  return shorter.every((id,i) => longer[i] === id);
}

export function relation(a,b) {
  if (!a || !b || a.film.index !== b.film.index || a.film.stamp !== b.film.stamp) return 'other';
  if (extendsCalls(a.ids,b.ids)) return a.ids.length === b.ids.length ? 'same' : 'ahead';
  return extendsCalls(b.ids,a.ids) ? 'behind' : 'branch';
}

function summary(film,ids) {
  if (!ids?.length) return null;
  const trace = replayContact(film,ids);
  if (!trace) return null;
  return { film,ids:ids.slice(),code:contactCode(film,ids),history:trace.history,
    remaining:trace.pool.length,next:trace.turn?.side };
}

export function previewCode(sites,districts,text) {
  if (typeof text !== 'string' || text.length > 80) return null;
  const parsed = readContact(sites,districts,text.trim());
  return parsed && summary(parsed.film,parsed.ids);
}

export function previewOffer(film,offer) {
  const f = offer?.frame;
  if (!film || !f || f.side || f.target || f.done || f.index !== film.index ||
      f.stamp !== film.stamp%1024 || !f.calls) return null;
  return summary(film,decodeCalls(film,f.calls)?.ids);
}

export function radioShelf() {
  let items = [];
  function retain(film,view) {
    const item = summary(film,view.publicCards.map(row => row.id));
    if (!item || item.code !== view.code) return;
    // Keep incompatible branches. A short echo from a lagging peer
    // must not displace a longer history already kept on this device.
    const newer = items.some(old => relation(old,item) === 'ahead');
    items = items.filter(old => !['same','behind'].includes(relation(old,item)));
    if (!view.complete && !newer) items.unshift(item);
    items.length = Math.min(6,items.length);
  }
  function compare(item) {
    const sameRoll = items.filter(old => relation(old,item) !== 'other');
    return ['same','ahead','behind','branch'].find(r => sameRoll.some(old => relation(old,item) === r)) ?? 'other';
  }
  function remove(code) {
    items = items.filter(old => old.code !== code);
  }
  return { retain,compare,remove,list:() => items.slice() };
}
