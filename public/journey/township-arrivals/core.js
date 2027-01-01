import { filterConnections } from '../connection-core.js';
import { signKinds, villageKinds, readTownship } from '../township-bus.js';
import { townshipHubs, villageHubs } from '../township-index.js';
import { directoryTerms, districtMatch } from '../heritage-directory-core.js';

export const labels = { ...signKinds, ...villageKinds };
const fold = s => s.normalize('NFC').toLowerCase().replace(/[\s'()-]/g,'');
const validPoint = p => Array.isArray(p) && typeof p[0]==='string' && p[0].length &&
  p[0].length<=160 && Number.isSafeInteger(p[1]) && Number.isSafeInteger(p[2]);

export function checkDistrict(data, name, id) {
  if (data?.v!==1 || data.name!==name || data.id!==id ||
      !Array.isArray(data.hubs) || !data.hubs.length || data.hubs.length>256 ||
      !Array.isArray(data.sites) || !data.sites.length || data.sites.length>512) {
    throw Error('Unexpected township destinations');
  }
  for (const [area,hub] of data.hubs) {
    if (typeof area!=='string' || !validPoint(hub) || hub.length!==5 ||
        typeof hub[3]!=='string' || ![0,1].includes(hub[4])) throw Error('Invalid departure point');
  }
  for (const site of data.sites) {
    if (!validPoint(site) || !Object.prototype.hasOwnProperty.call(labels,site[3]) ||
        !Array.isArray(site[4]) || !site[4].length || site[4].length%2 ||
        site[4].length>2*data.hubs.length) throw Error('Invalid arrival');
    const links = site[4];
    let previous = -1;
    for (let i=0; i<links.length; i+=2) {
      const hub = links[i], days = links[i+1];
      if (!Number.isInteger(hub) || !data.hubs[hub] || hub<=previous ||
          !Number.isInteger(days) || days<1 || days>63) throw Error('Invalid hub service');
      previous = hub;
    }
  }
  return data;
}

// Keep both directions on one actual hub. A bus to another station on
// the same weekday cannot make the selected connection a return trip.
export function choices(site, {day, back, both}) {
  const result = [], links = site[4];
  for (let i=0; i<links.length; i+=2) {
    const mask = links[i+1], out = mask & day, home = mask & (day<<3);
    if (both ? out && home : back ? home : out) result.push(links[i]);
  }
  return result;
}

export function search(data, filters, display) {
  const terms = directoryTerms(filters.query,true);
  const result = [];
  const district = fold(data.name.split(' ').pop());
  for (const site of data.sites) {
    if (filters.kind && filters.kind!==site[3]) continue;
    if (terms.length) {
      const name = fold(site[0]);
      if (!terms.every(t=>districtMatch(t,district,'',name) ||
          t.latin && fold(display(site[0])).includes(t.text))) continue;
    }
    const hubs = choices(site,filters);
    if (hubs.length) result.push({site,hubs});
  }
  return result;
}

export async function reference(site,[area,hub]) {
  const list = Object.prototype.hasOwnProperty.call(signKinds,site[3]) ? townshipHubs : villageHubs;
  const entry = list(area).find(([p])=>hub.every((value,i)=>p[i]===value));
  if (!entry) throw Error('Unknown township departure');
  return entry[1];
}

// Revalidate the label, coordinates, type and day against the current pack.
// Row offsets may have changed independently during a rolling deployment.
export function detail(data,[area,hub],site,filters,position,display) {
  const rows = readTownship(data,area,hub,position,display,labels);
  const [name,x,z,type] = site;
  const matches = rows.pairs.filter(({site:p})=>p.name===name && p.x===x && p.z===z && p.type===type);
  const result = filterConnections(matches,{day:filters.day,back:filters.back,both:filters.both});
  if (result.length!==1) throw Error('Refresh township service');
  return result[0];
}
