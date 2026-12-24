// The two tall buildings of the Public Prosecution Service in Seocho-dong.
// The outline of the main office is mapped. The slab of the Seoul Central
// office follows the bright roof on open satellite imagery (10 m pixels).
// The window grids follow one photograph of each building; storey heights, the
// walls that no photograph shows and the lit rooms are estimates. No emblem.
import { hash, pack } from './namsan-hotels.mjs';
import { kit, mix, pair } from './severance-towers.mjs';

const {floor,round,min}=Math;
const each=(strip,q,fn)=>q.forEach((p,i)=>fn(strip(p,q[(i+1)%q.length]),i));
const glass=(bay,row,n,v)=>{
  const day=mix([92,112,112],[44,56,60],v), blind=hash(bay+n*9,row+3)>.72;
  return [blind?mix(day,[176,184,178],.38):day,hash(bay+n*7,row*5+n)>.66?mix([196,188,160],[124,114,90],v):[8,11,14]];
};

// Pale granite box: 25 bays, tall windows on the top floor and over the base.
export async function mainOffice(site) {
  const k=kit(site,[['red',[176,44,38],[60,8,6]],['white',[226,226,222],[20,20,20]]],.75,256), {cell,uv,png,strip,roof,box,tiled,world}=k;
  const stone=(i,j)=>[218,211,206].map(c=>c*(i%15===0||j%12===0?.88:.975+.045*hash(floor(i/15),floor(j/12)+2)));
  const bays=(name,x,y,h,top,foot,n,count=4)=>cell(name,x,y,count*30+4,h,(u,v,i,j)=>{
    const a=i%30, win=a>6&&a<23&&j>=top&&j<foot, edge=win&&(a===7||a===22||j===top);
    if(!win)return pair(stone(i,j).map(c=>j===foot&&a>5&&a<24?c*1.04:c),[4,4,4]);
    const [day,night]=glass(floor(i/30),0,n,(j-top)/(foot-top));
    return edge?pair([84,86,86],[6,6,6]):pair(day,night);
  });
  cell('stone',0,0,124,52,(u,v,i,j)=>pair(stone(i,j),[4,4,4]));
  for(let n=0;n<4;n++)bays('row'+n,128,n*52,52,14,36,n);
  bays('tall',256,0,60,8,54,5); bays('high',256,64,80,6,72,6);
  cell('lobby',384,0,120,52,(u,v,i,j)=>{const bar=i%20<2||j===14;return pair(bar?[128,126,122]:mix([64,74,80],[34,40,46],v),bar?[8,8,8]:mix([200,186,150],[100,92,70],v));});
  cell('roof',384,56,80,48,(u,v,i,j)=>pair(mix([176,176,172],[198,198,194],hash(i>>2,j>>2)),[4,4,4]));
  const {ground,lobby,base,first,crown,top,pitch}=site.levels3, tops=uv('roof').slice(0,3), T=site.ring.map(world);
  const rows=round((crown-first)/pitch);
  each(strip,T,(side,i)=>{
    const l=side.length, long=l>40, n=long?25:4, w=long?(l-6)/25:2.95, c=(l-n*w)/2;
    tiled(side,0,l,ground-4,ground,0,'stone',12,5);
    // Entrance hall behind stone piers.
    const g=long?l*.3:c, G=long?l*.7:l-c;
    tiled(side,0,g,ground,lobby,0,'stone',12,5); tiled(side,G,l,ground,lobby,0,'stone',12,5);
    tiled(side,g,G,ground,lobby,-2.4,'lobby',12,lobby-ground); side.cap(g,G,lobby,0,-2.4,uv('soffit'));
    side.end(g,ground,lobby,0,-2.4,uv('grey')); side.end(G,ground,lobby,-2.4,0,uv('grey'));
    if(long)for(let s=g+w*2;s<G-1;s+=w*2)box(side,s-.45,s+.45,ground,lobby,-.9,0,'pale');
    tiled(side,0,l,lobby,base,0,'stone',12,5);
    for(const [a,b] of [[0,c],[l-c,l]])tiled(side,a,b,base,crown+6.3,0,'stone',12,5);
    tiled(side,c,l-c,base,first,0,'high',4*w,first-base);
    for(let j=0;j<rows;j++)tiled(side,c,l-c,first+j*pitch,first+(j+1)*pitch,0,(s,y)=>'row'+floor(hash(round(s)+i*17,round(y*3))*4),4*w,pitch);
    tiled(side,c,l-c,crown,crown+6.3,0,'tall',4*w,6.3);
    tiled(side,0,l,crown+6.3,top,0,'stone',12,5);
    side.cap(0,l,top,-.4,0,uv('light'));
  });
  roof(T,top-1,tops);
  each(strip,[...T].reverse(),s=>s.surface(0,s.length,top-1,top,.4,uv('grey')));
  // Radio mast, red and white, over the middle of the roof.
  const [a,b]=T, mid=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t], m=mid(mid(a,b,.52),mid(T[3],T[2],.52),.4), len=Math.hypot(b[0]-a[0],b[1]-a[1]), d=[(b[0]-a[0])/len,(b[1]-a[1])/len];
  let y=top-1;
  for(const [r,h,c] of [[1.5,2.6,'white'],[1.25,2.4,'red'],[1.05,2.2,'white'],[.85,2.2,'red'],[.18,3.2,'white']]){
    const at=(s,t)=>[m[0]+d[0]*s-d[1]*t,m[1]+d[1]*s+d[0]*t], q=[at(-r,-r),at(r,-r),at(r,r),at(-r,r)];
    each(strip,q,s=>s.surface(0,s.length,y,y+h,0,uv(c))); roof(q,y+h,uv(c).slice(0,3)); y+=h;
  }
  const asset=await pack(k,png);
  return {asset,coll:[{pts:site.ring,low:ground-4,h:top}]};
}

// Long brown slab on a low podium. The lot itself draws the podium.
export async function centralOffice(site) {
  const k=kit(site,[['brown',[124,115,100]],['shade',[54,52,48]]],.8,256), {cell,uv,png,strip,roof,put,box,tiled,world}=k;
  const stone=(i,j)=>[121,112,97].map(c=>c*(j%8===0||(i+(floor(j/8)%2)*10)%20===0?.9:.96+.07*hash(floor(i/20),floor(j/8))));
  cell('stone',0,0,124,52,(u,v,i,j)=>pair(stone(i,j),[4,4,3]));
  // One storey, 12 m long: small upright windows in pairs.
  for(let n=0;n<4;n++)cell('row'+n,128,n*52,124,48,(u,v,i,j)=>{
    const a=i%15, win=a>3&&a<11&&j>12&&j<32; if(!win)return pair(stone(i,j),[4,4,3]);
    const [day,night]=glass(floor(i/15),1,n,(j-12)/20); return a===4||j===13?pair([70,68,62],[5,5,5]):pair(mix(day,[176,186,192],.25),night);
  });
  cell('slits',256,0,124,96,(u,v,i,j)=>{const a=i%40,win=(a>8&&a<14||a>20&&a<26)&&j>20&&j<74;return pair(win?mix([72,86,88],[40,48,52],v):stone(i,j),win?[30,28,24]:[4,4,3]);});
  // End wall: a dark window either side of a pale band, one storey.
  for(let n=0;n<2;n++)cell('end'+n,384,n*52,120,48,(u,v,i,j)=>{
    const dark=(i>28&&i<38||i>77&&i<87)&&j>12&&j<34, band=i>45&&i<70&&j>17&&j<31;
    if(dark)return pair([34,34,34],hash(i>50?1:2,n+3)>.6?[150,138,108]:[6,7,8]);
    if(band)return pair(i%6===0?[116,118,114]:mix([150,164,164],[120,132,132],hash(floor(i/6),n)),hash(floor(i/12),n+6)>.5?[176,170,146]:[8,10,12]);
    return pair(stone(i,j),[4,4,3]);
  });
  cell('roof',384,108,80,48,(u,v,i,j)=>pair(mix([186,186,180],[206,206,200],hash(i>>2,j>>2)),[4,4,4]));
  const {foot,first,pitch,rows,top}=site.levels3, T=site.ring.map(world), head=first+rows*pitch, tops=uv('roof').slice(0,3);
  each(strip,T,(side,i)=>{
    const l=side.length;
    tiled(side,0,l,foot,first,0,'stone',12,5);
    if(i%2===0){
      // A single window stands apart at each end of the long walls.
      const c=4.6;
      for(let j=0;j<rows;j++){
        const y=first+j*pitch;
        tiled(side,c,l-c,y,y+pitch,0,(s)=>'row'+floor(hash(round(s)+i*13,j+5)*4),12,pitch);
        for(const [a,b] of [[0,c],[l-c,l]]){tiled(side,a,b,y,y+pitch,0,'stone',12,5);put(side,(a+b)/2-.6,(a+b)/2+.6,y+1.2,y+pitch-1.1,.03,'shade');}
      }
      tiled(side,0,c,head,head+7.6,0,'stone',12,5); tiled(side,l-c,l,head,head+7.6,0,'stone',12,5);
      tiled(side,c,l-c,head,head+7.6,0,'slits',12,7.6);
    } else {
      const c=(l-18)/2;
      for(let j=0;j<rows;j++)put(side,0,l,first+j*pitch,first+(j+1)*pitch,0,'end'+j%2);
      tiled(side,0,l,head,head+7.6,0,'stone',12,5);
      // Dark lintel over the window column.
      box(side,l/2-4.4,l/2+4.4,head+2.9,head+4.7,0,.05,'shade');
      for(const s of [l/2-4.4,l/2+3])box(side,s,s+1.4,head+.7,head+2.9,0,.05,'shade');
    }
    tiled(side,0,l,head+7.6,top,0,'stone',12,5);
    side.cap(0,l,top,-.4,0,uv('brown'));
  });
  roof(T,top-1,tops);
  each(strip,[...T].reverse(),s=>s.surface(0,s.length,top-1,top,.4,uv('grey')));
  for(const q of site.plant){const p=q.map(world);each(strip,p,s=>s.surface(0,s.length,top-1,top+2.6,0,uv('brown')));roof(p,top+2.6,tops);}
  const asset=await pack(k,png);
  return {asset,coll:[{pts:site.ring,low:site.levels3.ground-4,h:top}]};
}
