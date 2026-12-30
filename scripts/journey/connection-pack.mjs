// Shared column deduplication and route ranking for optional connections.
import { version, countyTour } from '../../public/journey/connection-core.js';

function column(rows) {
  const ids = new Map();
  return row => {
    const key = JSON.stringify(row);
    if (!ids.has(key)) ids.set(key,rows.push(row)-1);
    return ids.get(key);
  };
}

export function packVisits(area,visits,mode,countyKinds) {
  const data = {v:version,[mode]:1,area,terms:[],sites:[],stops:[],lines:[],rows:[]};
  const hub = column(data.terms), site = column(data.sites);
  const stop = column(data.stops), line = column(data.lines);
  const pin = s => stop([s.name,Math.round(s.x),Math.round(s.z)]);
  for (const v of visits) {
    const {terminal:t,site:p,route:r,start:a,end:b} = v;
    if (t.area!==area) continue;
    data.rows.push([
      hub([t.name,t.x,t.z,t.county,Number(t.type==='station')]),site([p.name,p.x,p.z,p.type]),
      Number(v.back),line([r.no,v.days,r.est,r.key]),pin(a.stop),pin(b.stop),
      a.gap,b.gap,a.stop.i,v.count,pin(v.next),v.cost,
    ]);
  }
  // Keep older tourism pairs first. Township packs have no county extension.
  const extra = data.sites.map(site=>Number(!!countyKinds?.has(site[3])));
  if (mode==='tour' && extra.some(Boolean)) data.tour = countyTour;
  data.rows.sort((a,b)=>extra[a[1]]-extra[b[1]] || a[0]-b[0] || a[1]-b[1] || a[2]-b[2] || a[11]-b[11]);
  for (const row of data.rows) row.pop();
  return data;
}
