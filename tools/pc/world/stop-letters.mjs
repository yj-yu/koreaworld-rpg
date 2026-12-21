// Use only the public, authored bus-board mesh and its single-channel
// glyphs. Never transmit the shared atlas, a user's canvas or an HTML label.
// Remap the glyphs actually referenced by the named batch, in source order.
export function installStopLetters(cell) {
  const g=globalThis.__game,T=g?.THREE;
  if (!T || !g.scene?.isScene || !Number.isInteger(cell) || cell<1 || cell>64) return false;
  let current;
  const ink=f=>Math.round(255*(f<=.0031308?12.92*f:1.055*Math.pow(f,1/2.4)-.055));
  const triangle=[0,1,2,0,2,3];
  function split(geo,image) {
    const {width,height,data}=image;
    const {position:p,normal:n,uv:v,color:c,aSgEm:em}=geo.attributes;
    if (!geo.index || !p || !v || !n || !c || !em || p.count%4 || p.count>80000 ||
        geo.index.count!==p.count*1.5 || [v,c,n,em].some(a=>a.count!==p.count) ||
        !(data instanceof Uint8Array) || width!==64*cell || height>width ||
        height<cell || height%cell || data.length!==width*height) return [];
    const groups=[];
    let first=0,entries=new Map(),order=[];
    function seal(last) {
      if (!entries.size) return;
      const cols=Math.min(32,entries.size),rows=Math.ceil(entries.size/cols);
      const w=cols*cell,h=rows*cell;
      const uv=new T.BufferAttribute(new Float32Array(2*(last-first)),2);
      for(let i=0;i<order.length;i++){
        const k=order[i],x=k%cols,y=Math.floor(k/cols);
        for (let corner=0;corner<4;corner++) {
          const u=corner===1 || corner===2 ? 1 : 0,down=corner<2 ? 1 : 0;
          uv.setXY(4*i+corner,(x+u)/cols,(y+down)/rows);
        }
      }
      // Keep a compact list during the game update. Expand it only in the
      // bounded upload queue, once, independently of subsequent frames.
      const glyphs=Array.from(entries.values());
      const raster=out=>{
        const pixels=new Uint8Array(out,16);
        new Uint32Array(out,0,4).set([0x3147534b,w,h,4]);
        for (const [k,{x,y,r,g,b}] of glyphs.entries()){
          const tx=k%cols*cell,ty=Math.floor(k/cols)*cell;
          for(let j=0;j<cell;j++){
            let src=(y+j)*width+x;
            let dst=4*((ty+j)*w+tx);
            for(let i=0;i<cell;i++){
              pixels[dst++]=r;pixels[dst++]=g;pixels[dst++]=b;pixels[dst++]=data[src++];
            }
          }
        }
      };
      const slice=a=>new T.BufferAttribute(a.array.subarray(3*first,3*last),3);
      const indices=Array.from({length:order.length*6},(_,j)=>4*Math.floor(j/6)+triangle[j%6]);
      groups.push({position:slice(p),normal:slice(n),uv,index:new T.BufferAttribute(Uint32Array.from(indices),1),
        raster,bytes:16+4*w*h});
      first=last;entries=new Map();order=[];
    }
    for(let i=0;i<p.count;i+=4){
      const x=Math.round(v.getX(i)*width),y=Math.round(v.getY(i+2)*width);
      if (x<0 || y<0 || x%cell || y%cell || x+cell>width || y+cell>height) return [];
      const r=ink(c.getX(i)),g=ink(c.getY(i)),b=ink(c.getZ(i));
      if (![r,g,b].every(k=>Number.isInteger(k) && k>=0 && k<=255)) return [];
      for(let j=0;j<6;j++){
        if (geo.index.getX(1.5*i+j)!==i+triangle[j]) return [];
        if (j<4 && (v.getX(i+j)*width!==x+(j===1 || j===2?cell:0) ||
          v.getY(i+j)*width!==y+(j<2?cell:0))) return [];
      }
      const key=[x,y,r,g,b].join();
      if (!entries.has(key)){
        if (entries.size===512) seal(i);
        entries.set(key,{x,y,r,g,b,slot:entries.size});
      }
      order.push(entries.get(key).slot);
    }
    seal(p.count);
    return groups;
  }
  globalThis.__koopStopLetters=()=>{
    const mesh=g.scene.children.find(m=>m.visible && m.name==='bus-boards');
    const map=mesh?.material?.map;
    if (!g.scene.visible || !mesh?.isMesh || mesh.isInstancedMesh || !mesh.userData.isSign ||
        !mesh.material.visible || !map?.isDataTexture || map.format!==T.RedFormat ||
        !mesh.matrixWorld.elements.every((x,i)=>x===(i%5?0:1)) || !g.busStops?.shelters?.count) {
      current=undefined;
      return;
    }
    const geo=mesh.geometry;
    if (!current || current.geo!==geo) current={geo,groups:split(geo,map.image)};
    return current.groups;
  };
  return true;
}
