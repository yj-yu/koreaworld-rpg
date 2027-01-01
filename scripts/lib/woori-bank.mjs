// Woori Bank head office in Hoehyeon-dong: four stone and glass towers round a
// recessed glass core. The outline is mapped. Piers, glass bays and the name
// follow one photograph of the south side; the other sides repeat it. Storey
// heights and lit rooms are estimates. The round emblem is left out.
import { hash, pack } from './namsan-hotels.mjs';
import { kit, mix, pair, width } from './severance-towers.mjs';

const {floor,round,min}=Math;

export async function wooriBank(site) {
  const k=kit(site,[['trim',[206,196,184]],['name',[232,236,240],[236,240,244]]],.5,256), {cell,uv,png,strip,roof,put,box,tiled,write,world}=k;
  const stone=(i,j)=>[201,189,177].map(c=>c*(i%20===0||j%16===0?.88:.97+.05*hash(floor(i/20),floor(j/16)+1)));
  cell('stone',0,0,124,52,(u,v,i,j)=>pair(stone(i,j),[4,4,4]));
  // A pier 4.5 m wide with its one slot of window per storey.
  for(let n=0;n<2;n++)cell('pier'+n,0,56+n*52,60,48,(u,v,i,j)=>{const win=i>23&&i<33&&j>11&&j<33;return pair(win?mix([84,92,100],[48,54,62],v):stone(i,j),win&&n?[150,138,108]:[4,4,4]);});
  // Blue curtain wall: eight panes and one storey in 12 m.
  for(let n=0;n<4;n++)cell('glass'+n,128,n*52,124,48,(u,v,i,j)=>{
    const bay=floor(i/15), line=i%15===0||j===0||j===30; let day=j<30?mix([62,92,128],[48,76,110],v):mix([50,77,110],[47,73,105],v);
    if(j<30&&hash(bay+3,n+9)>.84)day=mix(day,[112,138,162],.26);
    return pair(line?mix(day,[28,42,64],.45):day,line||j>30||hash(floor(bay/2)+n*5,n+31)<.68?[6,10,18]:mix([164,156,132],[96,88,70],v));
  });
  cell('lobby',256,0,124,60,(u,v,i,j)=>{const bar=i%20<2||j===18;return pair(bar?[70,74,82]:mix([48,58,72],[26,32,42],v),bar?[10,10,12]:mix([210,194,154],[104,94,70],v));});
  cell('roof',256,64,80,48,(u,v,i,j)=>pair(mix([150,152,148],[172,172,166],hash(i>>2,j>>2)),[4,4,4]));
  const {ground,foot,core,top,floors}=site.levels3, h=(top-2.4-foot)/floors, tops=uv('roof').slice(0,3);
  const glassRows=(side,a,b,d,Y,s0)=>{for(let y=foot,j=0;y<Y-.05;y+=h,j++)tiled(side,a,b,y,min(Y,y+h),d,s=>'glass'+floor(hash(round(s)+s0,j)*4),12,h);};
  const base=(side,a,b,d)=>{tiled(side,a,b,ground-5,ground,d,'stone',12,5);tiled(side,a,b,ground,foot,d,'lobby',12,foot-ground);};
  // Faces run clockwise. Each is one outside wall of a tower, w metres long.
  site.faces.forEach(([p,q,kind],n)=>{
    const side=strip(world(p),world(q)), l=side.length;
    if(kind==='core'){base(side,0,l,0);glassRows(side,0,l,0,core,n*7);tiled(side,0,l,core,top,0,'stone',12,5);return;}
    if(l<8){ // the short return beside a recess is stone
      tiled(side,0,l,ground-5,foot,0,'stone',12,5);
      for(let j=0;j<floors;j++)put(side,0,l,foot+j*h,foot+(j+1)*h,0,'pier'+(hash(n,j)>.6?1:0));
      tiled(side,0,l,top-2.4,top,0,'stone',12,5); side.cap(0,l,top,-.5,0,uv('trim')); return;
    }
    const w=kind==='return'?3.6:4.5, a=kind==='return'?w:w, b=l-w, gd=-.55;
    for(const [s,e] of [[0,a],[b,l]]){
      tiled(side,s,e,ground-5,foot,0,'stone',12,5);
      for(let j=0;j<floors;j++)put(side,s,e,foot+j*h,foot+(j+1)*h,0,'pier'+(hash(n*9+round(s),j)>.62?1:0));
      tiled(side,s,e,top-2.4,top,0,'stone',12,5); side.cap(s,e,top,-.5,0,uv('trim'));
    }
    base(side,a,b,gd); glassRows(side,a,b,gd,top-.9,n*7);
    side.end(a,ground-5,top-.9,gd,0,uv('trim')); side.end(b,ground-5,top-.9,0,gd,uv('trim'));
    side.end(a,top-.9,top,gd,0,uv('trim')); side.end(b,top-.9,top,0,gd,uv('trim'));
    put(side,a,b,top-.9,top-.3,gd,'glass0',0,(b-a)/12,.7,1); side.cap(a,b,top-.3,-1.1,gd,uv('trim'));
    if(site.named.includes(n)){
      const text='우리은행', K=.15, long=width(text,K);
      write((m,y)=>side.p(l/2+long/2-m,y,.06),text,K,top-14.6,uv('name',.42,.58,.58,.42));
    }
  });
  for(const q of site.towers){
    const p=q.map(world); roof(p,top-1.2,tops);
    // Inner side of the parapet, seen from higher towers near by.
    p.forEach((a,i)=>{const s=strip(p[(i+1)%4],a);s.surface(0,s.length,top-1.2,top-.3,1.1,uv('grey'));});
  }
  // The inner corners of the towers stand free above the core.
  const c=site.core.map(world); roof(c,core+1.4,tops);
  for(const [p,q] of site.inner){const s=strip(world(p),world(q));tiled(s,0,s.length,core+1.4,top,0,'stone',12,5);}
  for(const q of site.plant){const p=q.map(world);p.forEach((a,i)=>{const s=strip(a,p[(i+1)%4]);s.surface(0,s.length,core+1.4,top+2.4,0,uv('grey'));});roof(p,top+2.4,tops);}
  const asset=await pack(k,png), low=ground-5;
  return {asset,coll:[...site.towers.map(pts=>({pts,low,h:top})),{pts:site.core,low,h:core+1.4}]};
}
