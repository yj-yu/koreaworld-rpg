import { arrivalTrail } from './arrival-trails.js';
import { airports, point } from './layout.js';

function terminalKeys(short, name, service = '') {
  const suffix = service + '터미널';
  return '|' + short + suffix + (short === name ? '' : '|' + name + suffix);
}

export function airportRows() {
  const rows = [];
  for (const a of airports) {
    const short = a.name.replace('국제','');
    const subtitle = a.code+' '+a.en+(short===a.name?'':' '+short);
    const prefix = (a.code+a.en+'airport').toLowerCase().replace(/[^a-z0-9]/g,'');
    const add = (label,en,xy,yaw) => {
      const row = [a.name+' '+label,subtitle,'l',...xy,null,[yaw,-.07]];
      row.en = prefix+en.toLowerCase().replace(/[^a-z0-9]/g,'');
      row.key = (row[0]+subtitle).toLowerCase().replace(/\s+/g,'');
      // A runway or terminal is part of an airport: a bare city name ('gwangju') finds the city, station or airport first.
      row.sub = 1;
      rows.push(row);
      return row;
    };
    for (const r of a.strips)
      add('활주로 '+r.low,r.low+' runway',point(r,140),Math.atan2(-r.u,-r.v));
    for (const t of a.terminals) {
      const row = add('여객청사 '+t.label,'terminal '+t.label,t.entry,t.ry);
      if (t.big) continue;
      // Keep the displayed name, approach and bearing. Only the search key
      // accepts 터미널 as well as 여객청사, including unspaced queries.
      row.key += terminalKeys(short, a.name);
      // Gimhae has two separate entrances. DOM is the domestic stand.
      if (t.label === 'DOM') {
        row.key += terminalKeys(short, a.name, '국내선');
        row.en += '|'+a.en.toLowerCase()+'domesticterminal|'+a.code.toLowerCase()+'domesticterminal';
      }
    }
  }
  return rows;
}

// Only explicit airport itineraries should bypass normal place searches.
// Derive aliases from the 15 fields already in memory, with no startup index.
function tripAirport(query) {
  const text=query.trim();
  const suffix=/(?:여행|trip)$/i.exec(text);
  if(!suffix)return;
  const key=text.slice(0,suffix.index).trim();
  if(/^[a-z]{3}$/i.test(key))return key.toUpperCase();
  if(!/(?:공항|airport)$/i.test(key))return;
  const name=key.toLowerCase().replace(/[\s-]+/g,'');
  for(const a of airports){
    if(name===a.name || name===a.name.replace('국제',''))return a.code;
    const city=a.en.toLowerCase().replace(/[\s-]+/g,'');
    if(name===city+'airport' || (a.name.includes('국제') && name===city+'internationalairport'))return a.code;
  }
}

export function arrivalRows(query, category) {
  const code=tripAirport(query);
  if(!code)return;
  const stops = arrivalTrail(code);
  if (!stops.length) return;
  // An empty list is still a local answer on e.g. the stations tab.
  // Only an unrecognized query should fall through to online search.
  if (category !== 'a' && category !== 'l') return [];
  return stops.map(({name, x, z}, index) => [name, code + ' / ' + (index + 1) + '/3', 'l', x, z]);
}
