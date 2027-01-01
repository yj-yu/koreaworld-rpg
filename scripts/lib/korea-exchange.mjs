// Korea Exchange in Yeouido: the stone tower, the older slab, the eight sided
// trading hall and the low links between them. The outlines are mapped.
// The window grid of the tower follows a photograph of its north west end.
// The other walls, storey heights and lettering are estimates. No logo.
import { hash, pack } from './namsan-hotels.mjs';
import { kit, mix, pair, width } from './severance-towers.mjs';

const {min,floor,round}=Math;

export async function koreaExchange(site) {
  const k=kit(site,[['trim',[196,192,186]],['name',[34,92,176],[110,170,250]]],.7), {cell,uv,png,strip,roof,put,box,tiled,write,world}=k;
  const stone=(i,j)=>[190,186,181].map(c=>c*(i%15===0||j%12===0?.86:.97+.05*hash(floor(i/15),floor(j/12))));
  cell('stone',0,0,120,64,(u,v,i,j)=>pair(stone(i,j),[5,5,5]));
  // Tower: a window in each 2.2 m bay, nine across the ends, five bays a cell.
  for(let n=0;n<4;n++)cell('office'+n,128,n*50,120,48,(u,v,i,j)=>{
    const bay=floor(i/24), a=i%24, win=a>4&&a<20&&j>13&&j<33, frame=win&&(a===5||a===19||j===14||j===28);
    let day=mix([108,140,172],[62,90,122],v); if(hash(bay,n+4)>.7)day=mix(day,[186,196,200],.45);
    const lit=hash(bay+n*11,n*5+2)>.55;
    return pair(!win?stone(i,j):frame?[62,68,76]:day,!win||frame?[5,5,5]:lit?mix([226,222,200],[140,132,108],v):[7,11,17]);
  });
  // The two tall rows under the name: windows, then dark louvres.
  cell('tall',256,0,120,48,(u,v,i,j)=>{const a=i%24,win=a>4&&a<20&&j>5&&j<42;return pair(win?mix([108,140,172],[62,90,122],v):stone(i,j),win?[70,72,66]:[5,5,5]);});
  cell('louvre',256,52,120,48,(u,v,i,j)=>{const a=i%24,win=a>4&&a<20&&j>4&&j<44;return pair(win?(j%4?[38,40,44]:[60,62,66]):stone(i,j),[5,5,5]);});
  cell('strip',256,104,60,48,(u,v,i,j)=>pair(j>30||j<2?stone(i,j):mix([122,154,184],[72,102,132],v),j>30||j<2?[5,5,5]:[8,12,18]));
  // Older slab: ribbon windows in the same pale stone.
  for(let n=0;n<2;n++)cell('ribbon'+n,256,156+n*50,120,48,(u,v,i,j)=>{
    const win=j>14&&j<35, bar=i%12===0; let day=mix([82,104,122],[44,60,76],v); if(hash(floor(i/12),n+8)>.7)day=mix(day,[180,184,180],.4);
    return pair(!win?stone(i,j):bar?[128,130,130]:day,!win||bar?[5,5,5]:hash(floor(i/24),n+3)>.5?mix([222,216,190],[140,130,104],v):[7,10,14]);
  });
  cell('lobby',384,0,120,48,(u,v,i,j)=>{const bar=i%20<2||j===8;return pair(bar?[120,122,122]:mix([66,82,96],[34,44,56],v),bar?[8,8,8]:mix([206,192,154],[104,94,70],v));});
  cell('roof',384,52,80,48,(u,v,i,j)=>pair(mix([146,146,142],[170,170,164],hash(i>>2,j>>2)),[4,4,4]));

  const {ground,foot,hall:hh,slab:sh,link:lh,sign,tall,top}=site.levels3, tops=uv('roof').slice(0,3);
  const each=(q,fn)=>q.forEach((p,i)=>fn(strip(p,q[(i+1)%q.length]),i));
  const parapet=(q,y,h=1)=>{roof(q,y-h,tops);q.forEach((p,i)=>{const s=strip(q[(i+1)%q.length],p);s.surface(0,s.length,y-h,y,.35,uv('grey'));});each(q,s=>s.cap(0,s.length,y,-.35,0,uv('trim')));};

  // Tower. The second and fourth walls are the long ones.
  const T=site.tower.map(world), floors=site.levels3.floors, h=(tall-foot)/floors;
  each(T,(side,i)=>{
    const l=side.length, c=1.3, bays=round((l-2*c)/2.16), w=5*(l-2*c)/bays;
    tiled(side,0,l,ground-4,ground,0,'stone',12,6.4); tiled(side,0,l,ground,foot,0,'lobby',12,foot-ground);
    for(let j=0;j<floors;j++){
      tiled(side,c,l-c,foot+j*h,foot+(j+1)*h,0,(s,y)=>'office'+floor(hash(round(s)+i*13,round(y*3))*4),w,h);
      // Glass strips turn the corners half a metre behind the stone.
      for(const [a,b] of [[0,c],[l-c,l]])put(side,a,b,foot+j*h,foot+(j+1)*h,-.5,'strip');
    }
    side.end(c,foot,tall,-.5,0,uv('trim')); side.end(l-c,foot,tall,0,-.5,uv('trim'));
    side.cap(0,c,foot,-.5,0,uv('trim')); side.cap(l-c,l,foot,-.5,0,uv('trim'));
    for(const [a,b] of [[0,c],[l-c,l]])tiled(side,a,b,tall,top-5,-.5,'stone',12,6.4);
    side.cap(0,c,top-5,-.5,-1.3,uv('trim')); side.cap(l-c,l,top-5,-.5,-1.3,uv('trim'));
    const m=(sign-tall)/2;
    tiled(side,c,l-c,tall,tall+m,0,'tall',w,m); tiled(side,c,l-c,tall+m,sign,0,'louvre',w,m);
    tiled(side,c,l-c,sign,top,0,'stone',12,6.4);
    side.end(c,tall,top,-1.3,0,uv('trim')); side.end(l-c,tall,top,0,-1.3,uv('trim'));
    const text='한국거래소', K=.21, long=width(text,K); // both ends carry the name
    if(i%2===0)write((m,y)=>side.p(l/2+long/2-m,y,.16),text,K,sign+.95,uv('name',.42,.58,.58,.42));
  });
  const crown=site.crown.map(world); roof(T,top-5.02,tops); parapet(crown,top,.9);
  for(const q of site.plant){const p=q.map(world);each(p,s=>s.surface(0,s.length,top-1,top+3,0,uv('grey')));roof(p,top+3,tops);}

  // Slab.
  const S=site.slab.map(world), sf=site.levels3.slabFloors, sy=(sh-foot-2)/sf;
  each(S,(side,i)=>{
    const l=side.length;
    tiled(side,0,l,ground-4,ground,0,'stone',12,6.4); tiled(side,0,l,ground,foot,0,'lobby',12,foot-ground);
    for(let j=0;j<sf;j++){
      if(i%2){tiled(side,1.5,l-1.5,foot+j*sy,foot+(j+1)*sy,0,(s,y)=>'ribbon'+floor(hash(round(s),round(y*3)+9)*2),12,sy);for(const [a,b] of [[0,1.5],[l-1.5,l]])tiled(side,a,b,foot+j*sy,foot+(j+1)*sy,.2,'stone',12,sy);}
      else {tiled(side,0,l,foot+j*sy,foot+(j+1)*sy,0,'stone',12,sy);put(side,l/2-2,l/2+2,foot+j*sy+1,foot+j*sy+3,.05,'ribbon0',0,.33,.29,.7);}
    }
    tiled(side,0,l,sh-2,sh,.2,'stone',12,6.4);
  });
  parapet(S,sh);

  // Trading hall: closed stone walls between corner glass, on a glass floor.
  const H=site.hall.map(world);
  each(H,(side,i)=>{
    const l=side.length;
    tiled(side,0,l,ground-4,ground,0,'stone',12,6.4); tiled(side,0,l,ground,foot,-.6,'lobby',12,foot-ground); side.cap(0,l,foot,-.6,0,uv('soffit'));
    if(l<20)for(let y=foot;y<hh-2.5;y+=4)tiled(side,0,l,y,min(hh-2.5,y+4),0,'strip',6,4);
    else {tiled(side,0,l,foot,hh-2.5,0,'stone',12,6.4);for(let s=6;s<l-3;s+=6)box(side,s-.3,s+.3,foot,hh-2.5,0,.45,'trim');}
    tiled(side,0,l,hh-2.5,hh,.3,'stone',12,6.4); side.cap(0,l,hh-2.5,.3,0,uv('soffit'));
  });
  parapet(H,hh);
  for(const q of site.links){const L=q.map(world);each(L,side=>{const l=side.length;tiled(side,0,l,ground-4,ground,0,'stone',12,6.4);tiled(side,0,l,ground,foot,0,'lobby',12,foot-ground);for(let y=foot;y<lh-.1;y+=(lh-foot)/2)tiled(side,0,l,y,y+(lh-foot)/2,0,'ribbon1',12,(lh-foot)/2);});parapet(L,lh+.6,.6);}
  const asset=await pack(k,png), low=ground-4;
  return {asset,coll:[{pts:site.tower,low,h:top-5},{pts:site.crown,low,h:top},{pts:site.slab,low,h:sh},{pts:site.hall,low,h:hh},...site.links.map(q=>({pts:q,low,h:lh}))]};
}
