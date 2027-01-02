// Runs only in a linked game that requested SHP1. Observe the actual
// draw batches after the shop schedule, hinge, sill and clearance edits.
// No sign text, tenant IDs, occupancy grid or second placement simulation.
export function installShops({limit,radius}) {
  const g=globalThis.__game;
  if (!g?.scene?.isScene) return false;
  let ox,oz,x,z,y,token=0,previous=[],sent=0;
  const held=new Set();
  function batch(m) {
    if (!m.isInstancedMesh || !m.visible || !m.material?.visible || !m.count) return;
    const match=/^shop-fronts(?:-([1-9]|1[0-3]))?$/.exec(m.name);
    if (!match) return;
    const k=Number(match[1]||0);
    // Three's original slot 3 belongs to the separately dressed bike.
    const t=m.instanceMatrix,c=m.instanceColor;
    if (k===3 || !t || t.itemSize!==16 || !Number.isInteger(m.count) || m.count<1 ||
        m.count>Math.min(6000,t.count) || (c && (c.itemSize!==3 || c.count<m.count)) ||
        !m.matrixWorld.elements.every((v,i)=>v===(i%5?0:1))) return;
    const e=m.material.emissive;
    return {m,k,t,c,count:m.count,a:t.version,b:c?.version,
      r:e?.r??0,g:e?.g??0,h:e?.b??0};
  }
  function unchanged(a,b) {
    return b && a.m===b.m && a.k===b.k && a.t===b.t && a.c===b.c && a.count===b.count &&
      a.a===b.a && a.b===b.b && a.r===b.r && a.g===b.g && a.h===b.h;
  }
  function read(b,i,distance) {
    const a=b.t.array,j=16*i;
    const width=Math.hypot(a[j],a[j+2]),height=a[j+5];
    const c=a[j]/width,s=-a[j+2]/width,depth=s*a[j+8]+c*a[j+10];
    const k=b.k===0 && depth<0 ? 3 : b.k;
    if (!(width>=.01 && width<=32 && height>=.01 && height<=32 &&
          (k===3?-depth:depth)>=.01 && Math.abs(depth)<=64 &&
          Math.abs(c*a[j+8]-s*a[j+10])<.00001 && a[j+15]===1 &&
          [1,3,4,6,7,9,11].every(n=>a[j+n]===0))) return;
    const col=b.c?.array;
    const north=(oz-a[j+14])*100,east=(a[j+12]-ox)*100,up=a[j+13]*100;
    const tint=col?[col[i*3],col[i*3+1],col[i*3+2]]:[1,1,1];
    if (!(Math.max(Math.abs(north),Math.abs(east))<=500000 && Math.abs(up)<=400000) ||
        !tint.every(v=>v>=0 && v<=8) || ![b.r,b.g,b.h].every(v=>v>=0 && v<=1)) return;
    const key=8192*b.k+i;
    return {key,distance:distance*(held.has(key) ? .86 : 1),
      row:[k,north,east,up,c,s,width,height,Math.abs(depth),...tint,b.r,b.g,b.h]};
  }
  globalThis.__koopShops=(tx,tz,pos)=>{
    const sources=[],seen=new Set();
    if (g.scene.visible) for (const m of g.scene.children) {
      const b=batch(m);
      if (b && !seen.has(b.k)) {sources.push(b);seen.add(b.k);}
    }
    // The local writer retains the complete block. Recheck even a
    // stationary view periodically in case a sample was not consumed.
    if (ox===tx && oz===tz && (x-pos.x)**2+(z-pos.z)**2+(y-pos.y)**2<4 &&
        g.worldFrames-sent<90 && g.worldFrames>=sent &&
        sources.length===previous.length && sources.every((b,i)=>unchanged(b,previous[i]))) return [token];
    ox=tx;oz=tz;x=pos.x;y=pos.y;z=pos.z;sent=g.worldFrames;
    previous=sources;
    const near=[];
    for (const b of sources) {
      const a=b.t.array;
      for (let i=0,j=0;i<b.count;i++,j+=16) {
        const d=(a[j+12]-x)**2+(a[j+14]-z)**2+(a[j+13]-y)**2;
        if (d>radius*radius) continue;
        const item=read(b,i,d);
        if (item) near.push(item);
      }
    }
    // Select by distance with retention, upload in stable slot order.
    // Turning in place must not evict a sign or rebuild another batch.
    if (near.length>limit) {
      near.sort((a,b)=>a.distance-b.distance || a.key-b.key);
      near.length=limit;
    }
    held.clear();
    near.sort((a,b)=>a.row[0]-b.row[0] || a.key-b.key);
    for (const item of near) held.add(item.key);
    return [++token,near.map(item=>item.row)];
  };
  return true;
}

export const shopBudget=Object.freeze({limit:128,radius:80});

// Shared layout of SHP1 and WBR1. A repeated token can only reuse a
// complete block from this session. Keep the two payload checks separate.
function instanceWriter(label,limit,check) {
  let stamp,last;
  return sample=>{
    if (!sample) return;
    const [token,rows]=sample;
    if (rows===undefined) return stamp===token?last:undefined;
    if (!Number.isSafeInteger(token) || token<1 || !Array.isArray(rows) || rows.length>limit)
      throw Error('Invalid '+label+' sample');
    const out=Buffer.alloc(rows.length*60);
    let prior=-1,count=0;
    for (const [i,row] of rows.entries()) {
      const [k,n,e,z,c,s]=row;
      count=k===prior?count+1:1;
      if (row.length!==15 || !row.every(Number.isFinite) || !Number.isInteger(k) || k<0 || k<prior ||
          Math.max(Math.abs(n),Math.abs(e))>500000 || Math.abs(z)>400000 ||
          Math.abs(c*c+s*s-1)>.00001 || !check(row,count))
        throw Error('Invalid '+label+' instance');
      prior=k;
      let at=out.writeUInt32LE(k,i*60);
      for (let j=1;j<row.length;j++) at=out.writeFloatLE(row[j],at);
    }
    stamp=token;
    last=out.length?out:undefined;
    return last;
  };
}

export function shopWriter() {
  return instanceWriter('shop',shopBudget.limit,row=>{
    const w=row[6],h=row[7],d=row[8];
    return row[0]<14 && Math.min(w,h,d)>=.01 && w<=32 && h<=32 && d<=64 &&
      row.slice(9,12).every(v=>v>=0 && v<=8) && row.slice(12).every(v=>v>=0 && v<=1);
  });
}

export function windbreakWriter() {
  return instanceWriter('windbreak',126,([k,,,,,,w,h,d,r,g,b,n,e,year],count)=>
    k<2 && count<=(k?66:60) && w===d && Math.min(w,h)>=.0001 && Math.max(w,h)<=2 &&
    Math.min(r,g,b)>=0 && Math.max(r,g,b)<=2 && Math.hypot(n,e)<=.74*w &&
    Number.isInteger(year) && year>=0 && year<4);
}
