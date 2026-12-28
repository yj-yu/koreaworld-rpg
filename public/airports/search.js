import { arrivalTrail } from './arrival-trails.js';
import { airports, point } from './layout.js';

export function airportRows() {
  const rows = [];
  for (const a of airports) {
    const add = (label,en,xy,yaw) => {
      const row = [a.name+' '+label,a.code+' '+a.en+(a.name.includes('국제')?' '+a.name.replace('국제',''):''),'l',...xy,null,[yaw,-.07]];
      row.en = (a.code+a.en+'airport'+en).toLowerCase().replace(/[^a-z0-9]/g,'');
      // A runway or terminal is part of an airport: a bare city name ('gwangju') finds the city, station or airport first.
      row.sub = 1;
      rows.push(row);
    };
    for (const r of a.strips)
      add('활주로 '+r.low,r.low+' runway',point(r,140),Math.atan2(-r.u,-r.v));
    for (const t of a.terminals)
      add('여객청사 '+t.label,'terminal '+t.label,t.entry,t.ry);
  }
  return rows;
}

// Keep ordinary IATA searches for airport facilities. Only materialize
// these rows for an explicit trip query, never during map initialization.
export function arrivalRows(query, category) {
  const match = /^([a-z]{3})\s*(?:여행|trip)$/i.exec(query.trim());
  if (!match) return;
  const code = match[1].toUpperCase();
  const stops = arrivalTrail(code);
  if (!stops.length) return;
  // An empty list is still a local answer on e.g. the stations tab.
  // Only an unrecognized query should fall through to online search.
  if (category !== 'a' && category !== 'l') return [];
  return stops.map(({name, x, z}, index) => [name, code + ' / ' + (index + 1) + '/3', 'l', x, z]);
}
