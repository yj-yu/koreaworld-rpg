// Offline only. A site can suppress a later candidate even across an
// administrative boundary. Keep one grid for each ordered exclusion set.
const cell = 500;
const fold = name => name.replace(/\s/g,'');

export function siteExclusions() {
  const columns = new Map();
  function add(name,x,z) {
    const i = Math.floor(x/cell), j = Math.floor(z/cell);
    let column = columns.get(i);
    if (!column) columns.set(i,column = new Map());
    let bucket = column.get(j);
    if (!bucket) column.set(j,bucket = []);
    bucket.push({name:fold(name),x,z});
  }

  // Omit the name when the caller only cares about the short radius.
  // Exact distances on both boundaries are allowed by the source rules.
  function blocks(x,z,radius,name) {
    const label = name === undefined ? null : fold(name);
    const reach = label === null ? radius : cell;
    const right = Math.floor((x+reach)/cell), bottom = Math.floor((z+reach)/cell);
    for (let i=Math.floor((x-reach)/cell);i<=right;i++) {
      const column = columns.get(i);
      if (!column) continue;
      for (let j=Math.floor((z-reach)/cell);j<=bottom;j++) {
        const bucket = column.get(j);
        if (!bucket) continue;
        for (const p of bucket) {
          const limit = p.name===label ? cell : radius;
          if (Math.abs(x-p.x)<limit && Math.hypot(x-p.x,z-p.z)<limit) return true;
        }
      }
    }
    return false;
  }

  function addRows(rows) {
    for (const [name,x,z] of rows) add(name,x,z);
  }
  return {add,addRows,blocks};
}
