// Offset ranges for the cut strip, the rest of the field and the
// drying line are recorded before the terrain vertices are packed.
const {sin,round}=Math;
const palettes={
  bare:[0xc6ac82,0xb49774,0xb89c72],
  spring:[0x87a894,0xa9a58e,0xadce63],
  summer:[0x82a53c,0x829b42,0x9bc241],
  autumn:[0xc7a456,0xd2ab61,0xf3c650]
};

export function* seasons(T,mesh,land,strip,heads,stacks){
  const g=mesh.geometry;
  const {position,color,uv}=g.attributes;
  const {scale}=mesh;
  const crops=[],tips=[];
  for(let i=0;i<position.count;i++){
    const u=round(512*uv.getX(i)),v=round(240*(1-uv.getY(i)));
    const blade=u>=136&&u<=258&&v<=146;
    const paddy=u>=266&&u<=408&&v<=115;
    if(blade||paddy){
      const h=color.getY(i);
      const beige=color.getX(i)>h+.058;
      crops.push(i,blade?2:beige?1:0,h);
      if(blade&&v<100){
        const x=position.getX(i)*scale.x,z=position.getZ(i)*scale.z;
        const high=position.getY(i)*scale.y;
        const root=land(x,z);
        tips.push(i,position.getX(i),high,root);
      }
    }
    if(i%3072===3071)yield;
  }
  const shade=new T.Color(),colors=Array.from({length:3},()=>new T.Color());
  const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let close=false,season,last=-Infinity;
  function change(k){
    if(!palettes[k])k='summer';
    if(k===season)return;
    season=k;
    const from=k==='bare'||k==='autumn'?strip:0;
    g.setDrawRange(from,(k==='bare'?heads:k==='autumn'?g.index.count:stacks)-from);
    const row=palettes[k];
    for(let i=0;i<3;i++)colors[i].setHex(row[i]);
    for(let i=0;i<crops.length;i+=3){
      const id=crops[i];
      shade.copy(colors[crops[i+1]]).multiplyScalar(crops[i+2]);
      color.setXYZ(id,shade.r,shade.g,shade.b);
    }
    color.needsUpdate=true;
    for(let i=0;i<tips.length;i+=4){
      const high=tips[i+2],root=tips[i+3];
      position.setY(tips[i],(k==='spring'?root+(high-root)*.321:high)/scale.y);
    }
    position.needsUpdate=true;
  }
  // Only the tips move, at a distance where separate heads are visible.
  function breeze(ms,r2){
    const show=r2<2304&&season!=='bare'&&!quiet?.matches;
    if(!show&&!close||show&&ms-last<72)return;
    close=show;last=ms;
    const gust=show?(season==='spring'?.033:.084)/scale.x:0;
    for(let i=0;i<tips.length;i+=4){
      const x=tips[i+1],u=x*scale.x,t=ms*.0022;
      const d=gust*(sin(t-u*.233)+.44*sin(u*.81-t*.482+i*.017));
      position.setX(tips[i],x+d);
    }
    position.needsUpdate=true;
  }
  return {change,breeze};
}
