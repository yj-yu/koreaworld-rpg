// Keep existing target, line and stop indices stable. Old station choices
// refer to the original rides, so resolve those before adding new legs.
export function appendBranches(data,rides) {
  const indices = new Map();
  for (const table of ['targets','lines','stops'])
    data[table].forEach((row,id)=>indices.set(table+JSON.stringify(row),id));
  const put = (table,row)=>{
    const key = table+JSON.stringify(row);
    if (!indices.has(key)) indices.set(key,data[table].push(row)-1);
    return indices.get(key);
  };
  const pin = p=>[p.name,Math.round(p.x),Math.round(p.z)];
  const stop = p=>put('stops',pin(p));
  const legs = [];
  for (const [town,first,size] of data.towns) {
    for (const group of data.names.slice(first,first+size)) {
      const [village,start,n] = group;
      group[1] = legs.length;
      legs.push(...data.legs.slice(start,start+n));
      for (const r of rides) {
        if (r.site.name!==village || r.site.local.split('|')[2]!==town) continue;
        const {terminal:h,route,days,back,start:a,end:b,next,count} = r;
        if (h.area!==data.area || r.site.area!==data.area) throw Error('Invalid station district');
        const id = put('targets',[...pin(h),h.kind,h.area]);
        if (legs.slice(group[1]).some(l=>l[0]===id && l[1]===Number(back) && data.lines[l[2]][0]===route.no))
          throw Error('Duplicate train connection');
        const gap = Math.round(Math.hypot(Math.round(h.x)-Math.round((back?b:a).stop.x),
          Math.round(h.z)-Math.round((back?b:a).stop.z)));
        legs.push([id,Number(back),put('lines',[route.no,days,route.est]),stop(a.stop),stop(b.stop),stop(next),gap,count]);
        group[2]++;
      }
    }
  }
  const added = legs.length-data.legs.length;
  data.legs = legs;
  return added;
}