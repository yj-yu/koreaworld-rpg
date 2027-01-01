// Root and tip pairs are contiguous after the hard surfaces. The
// meadow is the last part of the same draw, including the wildflowers.
const {sin,round,min}=Math;
const rows={spring:[.45,1.21,1,.993],summer:[1,1,1,1],autumn:[.95,1.47,.766,.523]};

export function wind(mesh,first,cut){
  const g=mesh.geometry,{color,position}=g.attributes;
  const {array:p}=position,lo=3*first;
  const plants=p.slice(lo),tone=color.array.slice(lo);
  const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let stamp=-Infinity,close=false,key,grown=true;
  function change(k){
    if(k===key)return;
    key=k;grown=k!=='bare';
    g.setDrawRange(0,grown?g.index.count:cut);
    if(!grown)return;
    const [h,r,v,b]=rows[k]||rows.summer;
    const c=color.array;
    for(let i=0;i<plants.length;i+=12){
      for(const j of [7,10]){
        const root=plants[i+11-j];
        p[lo+i+j]=round(root+(plants[i+j]-root)*h);
      }
      for(let j=i;j<i+12;j+=3){
        c[lo+j]=min(255,round(tone[j]*r));
        c[lo+j+1]=min(255,round(tone[j+1]*v));
        c[lo+j+2]=min(255,round(tone[j+2]*b));
      }
    }
    color.needsUpdate=position.needsUpdate=true;
  }
  function sway(ms,d){
    const show=d<(close?93:79)**2;
    g.setDrawRange(0,grown&&d<154**2?g.index.count:cut);
    const move=show&&grown&&!quiet?.matches;
    if(!move&&!close||move&&ms-stamp<83)return;
    close=move;stamp=ms;
    const gust=move?(key==='spring'?.025:.055)*32767/mesh.scale.x:0;
    const t=ms*.00193,ax=mesh.scale.x*.291/32767,az=mesh.scale.z*.187/32767;
    for(let i=0;i<plants.length;i+=12){
      const u=plants[i]*ax,v=plants[i+2]*az;
      const dx=round(gust*(sin(t-u+v)+.46*sin(1.56*t+u*.71-i*.031)));
      p[lo+i+6]=plants[i+6]+dx;
      p[lo+i+9]=plants[i+9]+dx;
    }
    position.clearUpdateRanges();
    position.addUpdateRange(lo,plants.length);
    position.needsUpdate=true;
  }
  return {change,sway};
}
