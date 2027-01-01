// The same street boundary test as street-boards.want(). Keep the full
// shop file for each nearby cell. Dropping its neighbours changes placement.
import { BOARDS,STREETS } from '../../../public/props-ext/street-areas-list.js';
import { SIGNED } from '../../../public/props-ext/street-signs-list.js';
import { streetsNear } from '../../../public/props-ext/street-areas.js';

function areas() {
  return Object.fromEntries(BOARDS.map(name=>{
    if (!/^[a-z0-9-]+$/.test(name) || !STREETS[name]) throw Error('Check street board area');
    return [name,STREETS[name]];
  }));
}

export function boardAreas(cells) {
  const zones=areas();
  const local=new Set(cells.flatMap(([,c])=>streetsNear(c.tx*500+250,c.tz*500+250,255,zones)));
  return BOARDS.filter(name=>local.has(name));
}

// Recorded walls ask for a wider margin than the colour samples. Load
// the same neighbours as street-signs.want(), in the published order.
const signed = c => streetsNear(c.tx*500+250,c.tz*500+250,290,SIGNED);

export function signedStreets(cells) {
  const local=new Set(cells.flatMap(signed));
  return Object.keys(SIGNED).filter(name=>{
    if (!/^[a-z0-9-]+$/.test(name)) throw Error('Check recorded street');
    return local.has(name);
  });
}

export function boardCells(manifest,tiles) {
  const zones=areas();
  return Object.entries(manifest.chunks).filter(([key,c])=>{
    if (!c.sFile || (!streetsNear(c.tx*500+250,c.tz*500+250,255,zones).length && !signed(c).length)) return false;
    if (!Number.isInteger(c.tx) || !Number.isInteger(c.tz) || key!==c.tx+','+c.tz ||
        !/^[A-Za-z0-9_-]+\.json$/.test(c.sFile)) throw Error('Check sign cell '+key);
    return !tiles || tiles.has([c.tx>>1,c.tz>>1].join('_'));
  });
}
