import { familyOf, famPerson } from '../body.js';
import { ties } from '../ripple.js';

const point = p => p && Number.isFinite(p.lat) && Number.isFinite(p.lon) &&
  p.lat >= 37 && p.lat <= 38 && p.lon >= 126 && p.lon <= 128 ? { lat: p.lat, lon: p.lon } : null;
const station = person => point(person.anchors?.shelter) ?? point(person.anchors?.leisure);

function score(bonds, id) {
  const row = Object.hasOwn(bonds, id) && bonds[id];
  return Array.isArray(row) && Number.isSafeInteger(row[0]) && row[0] > 0 ? row[0] : 0;
}

// Wish completions move a citizen to the end of s.b. Break ties in
// favour of the most recently helped person, using the same order.
export function weddingList(cast, rel, live = [], bonds = {}, connected = new Set()) {
  const roster = new Map();
  const relatives = new Map();
  for (const person of [...cast, ...live]) {
    if (!person?.uuid || !person.displayName) continue;
    if (person.fam?.of) {
      relatives.set(person.uuid, person);
      continue;
    }
    const raw = person.rel ?? rel?.[person.uuid];
    const links = Array.isArray(raw) ? raw.filter(r => Array.isArray(r) && ['f', 'c', 'n'].includes(r[1])) : [];
    const known = roster.get(person.uuid);
    const merged = { ...known, ...person, rel: links };
    if (station(merged)) roster.set(person.uuid, merged);
  }
  const who = id => roster.get(id);
  const contacts = n => ties(n, { who, implied: false });
  const eligible = n => n && +n.age >= 19 && +n.age <= 120;
  let host;
  let visits = 1;
  for (const id of Object.keys(bonds)) {
    const count = score(bonds, id);
    if (eligible(who(id)) && count >= Math.max(2, visits)) {
      host = who(id);
      visits = count;
    }
  }
  const practice = !host;
  if (practice) {
    host = [...roster.values()].find(n => eligible(n) && n.marital_status === '미혼' &&
      contacts(n).length >= 3 && familyOf(n).length >= 2) ?? [...roster.values()].find(eligible);
    visits = 0;
  }
  if (!host) return null;
  const groups = familyOf(host);
  const partner = groups.some(f => f.k === 'sp') || host.marital_status === '배우자있음';
  const family = groups.map((f, i) => {
    const uuid = host.uuid + ':fam:' + f.k + i;
    const person = relatives.get(uuid);
    return { uuid, k: f.k, name: person?.displayName ?? f.l, age: person?.age ?? famPerson(host, f.k, i).age };
  }).filter(f => f.k !== 'sp');
  const guests = [];
  const invited = new Set([host.uuid]);
  const links = ties(host, { who, fam: family, implied: false });
  const knownKin = new Map(family.map(f => [f.uuid, f]));
  const close = links.filter(t => !knownKin.has(t.u)).sort((a, b) =>
    Number(b.k.startsWith('f')) - Number(a.k.startsWith('f')));
  function invite(t, via = null) {
    if (invited.has(t.u) || guests.length === 8) return;
    invited.add(t.u);
    const kin = knownKin.get(t.u);
    const met = !practice && (score(bonds, t.u) > 0 || connected.has(t.u));
    guests.push({
      name: t.name, role: kin?.k ?? t.k, family: !!kin, via, met,
      estimated: !!kin && !relatives.has(t.u),
      elderly: +t.c.age >= 65, place: kin ? null : station(t.c),
      district: kin ? host.districtShort : t.c.districtShort,
      id: t.u, links: kin ? [] : contacts(t.c).map(row => row.u),
    });
  }
  for (const t of links) if (knownKin.has(t.u)) invite(t);
  for (const t of close) invite(t);
  const absent = new Set();
  for (const t of close) {
    for (const next of contacts(t.c)) {
      if (invited.has(next.u)) continue;
      if (!practice && (connected.has(next.u) || score(bonds, next.u))) invite(next, t.name);
      else absent.add(next.u);
    }
  }
  const publicGuests = guests.map(({ id, links, ...guest }, i) => ({
    ...guest, index: i, friends: guests.flatMap((other, j) => i !== j &&
      (links.includes(other.id) || other.links.includes(id) || guest.family && other.family) ? [j] : []),
  }));
  return {
    host: host.displayName, district: host.districtShort, venue: station(host),
    practice, visits, partner, guests: publicGuests,
    empty: Math.min(8 - guests.length, absent.size),
    pickups: publicGuests.filter(g => g.place && !g.met).slice(0, 3).map(g => g.index),
  };
}
