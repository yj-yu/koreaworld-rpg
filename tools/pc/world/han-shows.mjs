// Both web meshes are deliberately flat before their vertex shaders run.
// Keep their original anchors and shader attributes together. Sending
// these faces through a mesh reducer would discard all of them.
function lamps(geometry,tiles) {
  const {position:p,color:c,axis,uv}=geometry.attributes;
  const faces=geometry.index?.array;
  if (!p || p.itemSize!==3 || c?.itemSize!==3 || !(c.array instanceof Uint8Array) || !c.normalized ||
      axis?.itemSize!==3 || uv?.itemSize!==2 || !faces?.length || faces.length%6 ||
      faces.length*2!==p.count*3 || p.count>32768) throw Error('Changed Han light channels');
  const seen=new Set(),bins=new Map(),order=[0,1,2,0,2,3];
  for (let j=0;j<faces.length;j+=6) {
    const first=faces[j];
    if (first%4 || first+3>=p.count || seen.has(first) || order.some((i,k)=>faces[j+k]!==first+i))
      throw Error('Changed Han light strip');
    seen.add(first);
    const ax=p.getX(first),az=p.getZ(first),bx=p.getX(first+1),bz=p.getZ(first+1);
    const tx=Math.floor((ax+bx)/2000),tz=Math.floor((az+bz)/2000),key=tx+'_'+tz;
    if (tiles && !tiles.has(key)) continue;
    const width=-uv.getX(first);
    for (let i=0;i<4;++i) {
      const end=+(i===1 || i===2);
      if (uv.getX(first+i)!==(i<2?-width:width) || uv.getY(first+i)!==end)
        throw Error('Changed Han light caps');
      for (let k=0;k<3;++k) {
        const v=3*(first+i)+k;
        if (p.array[v]!==p.array[3*(first+end)+k] || axis.array[v]!==axis.array[3*first+k] ||
            c.array[v]!==c.array[3*first+k]) throw Error('Changed Han light corners');
      }
    }
    // Keep the axis as well as the exact two endpoints. Taking a difference
    // after float rounding can move the last bank lamp by a whole interval.
    const row=Buffer.alloc(44);
    for (let i=0;i<6;++i) row.writeFloatLE(p.array[3*first+i],4*i);
    for (let i=0;i<3;++i) {
      row.writeFloatLE(axis.array[3*first+i],24+4*i);
      row[40+i]=c.array[3*first+i];
    }
    row.writeFloatLE(width,36);
    if (!bins.has(key)) bins.set(key,{tx,tz,rows:[]});
    bins.get(key).rows.push(row);
  }
  return Array.from(bins.values()).sort((a,b)=>a.tx-b.tx || a.tz-b.tz)
    .map(({tx,tz,rows})=>[tx,tz,Buffer.concat(rows).toString('base64')]);
}

function fountain(geometry,tiles) {
  const {position:p,aO,uv}=geometry.attributes;
  const faces=geometry.index?.array;
  if (!p || p.itemSize!==3 || aO?.itemSize!==2 || uv?.itemSize!==2 || !faces?.length)
    throw Error('Changed Banpo jet channels');
  // The two continuous curtains share the same nozzle spacing. Each
  // launch column has the same origin and direction all the way down.
  const tx=Math.floor(p.getX(0)/1000),tz=Math.floor(p.getZ(0)/1000);
  if (tiles && !tiles.has(tx+'_'+tz)) return;
  const n=uv.getX(p.count-1);
  const m=p.count/(2*(n+1))-1;
  if (!Number.isInteger(n) || n<1 || n>512 || !Number.isInteger(m) || m<2 || m>48 ||
      faces.length!==12*n*m) throw Error('Changed Banpo jet grid');
  const row=Buffer.alloc(2*(n+1)*20);
  let cursor=0;
  for (let i=0;i<2*(n+1);++i) {
    const k=i*(m+1),u=i%(n+1);
    const origin=[p.getX(k),p.getY(k),p.getZ(k),aO.getX(k),aO.getY(k)];
    if (Math.floor(origin[0]/1000)!==tx || Math.floor(origin[2]/1000)!==tz)
      throw Error('Check the Banpo tile owner');
    for (let r=0;r<5;++r) row.writeFloatLE(origin[r],20*i+4*r);
    for (let j=0;j<=m;++j) {
      const q=k+j;
      if (uv.getX(q)!==u || uv.getY(q)!==Math.fround(j/m) ||
          p.getX(q)!==origin[0] || p.getY(q)!==origin[1] || p.getZ(q)!==origin[2] ||
          aO.getX(q)!==origin[3] || aO.getY(q)!==origin[4]) throw Error('Changed Banpo jet direction');
      if (u<n && j<m) for (const d of [0,m+1,1,1,m+1,m+2])
        if (faces[cursor++]!==q+d) throw Error('Changed Banpo jet order');
    }
  }
  return [tx,tz,n,m,row.toString('base64')];
}

export function riverShows(system,tiles) {
  const light=system.group.getObjectByName('han-bridge-lights');
  const jets=system.group.getObjectByName('banpo-rainbow-fountain');
  if (!light || !jets) throw Error('Missing shared Han show');
  const rows=lamps(light.geometry,tiles),show=fountain(jets.geometry,tiles);
  return {lamps:rows,...(show && {jets:show})};
}
