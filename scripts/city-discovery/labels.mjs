import { createRailCore } from '../../public/journey/rail-core.js';
import { CITY_DATA } from '../../public/journey/city-data.js';
import { METRO_DATA } from '../../public/journey/metro-data.js';
import { RAIL_DATA } from '../../public/journey/rail-data.js';
import { MARKET_DATA } from '../../public/journey/market-data.js';

export function journeyLabels(o) {
  const names = [];
  function geo(name,kind,a,b) {
    names.push([name,kind,Math.round((b-o.lon)*o.kx),Math.round((o.lat-a)*o.kz)]);
  }
  // Keep the long-distance railway symbol where a city also lists the
  // station as a landmark. Preserve distant namesakes and metro entrances.
  const rail = createRailCore(RAIL_DATA,(a,b)=>[a,b],{}).stations.map(({name,x:a,z:b})=>[name.replace(/역?$/,'역'),a,b]);
  for (const c of CITY_DATA.cities) {
    geo(c.name,'city',c.lat,c.lon);
    for (const [name,k,a,b] of c.spots) {
      if (name.endsWith('역') && rail.some(([n,u,v], i) => {
        if (n !== name) return false;
        // A city can list the exact source point inside the station,
        // even after the walk target has moved to the other side of it.
        const [, lat, lon] = RAIL_DATA.stations[i];
        return (k === 'r' && a === lat && b === lon) || Math.hypot((a-u)*o.kz,(b-v)*o.kx) <= 25;
      })) continue;
      geo(name,k,a,b);
    }
  }
  for (const [name,a,b] of rail) geo(name,'rail',a,b);
  for (const [name,,a,b] of MARKET_DATA.markets) geo(name,'market',a,b);
  for (const [name,,lines,[x,z]] of METRO_DATA.stations)
    names.push([name.replace(/역?$/,'역'),'metro',x,z,lines]);
  return names;
}
