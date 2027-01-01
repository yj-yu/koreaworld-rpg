// The two tall buildings of the Public Prosecution Service in Seocho-dong.
// The outline of the main office is mapped. The slab of the Seoul Central
// office follows the bright roof on open satellite imagery (10 m pixels).
// The window grids follow one photograph of each building; storey heights, the
// walls that no photograph shows and the lit rooms are estimates. No emblem.
import { hash, pack } from './namsan-hotels.mjs';
import { mix, pair } from './severance-towers.mjs';
import { civicKit } from './civic-detail.mjs';

const {floor,round,min}=Math;
const each=(strip,q,fn)=>q.forEach((p,i)=>fn(strip(p,q[(i+1)%q.length]),i));
const glass=(bay,row,n,v)=>{
  const day=mix([92,112,112],[44,56,60],v), blind=hash(bay+n*9,row+3)>.72;
  return [blind?mix(day,[176,184,178],.38):day,hash(bay+n*7,row*5+n)>.66?mix([196,188,160],[124,114,90],v):[8,11,14]];
};

// A course of wall from y to Y with openings of width w from lo to hi.
function courses(k,D) {
  const {uv,put,tiled,detail}=k;
  return function(side,xs,w,y,Y,lo,hi,kind,seed,{from=0,to=side.length,skin='stone',back='shade',pick=8,sill=true}={}) {
    tiled(side,from,to,y,lo,0,skin,12,5); if(Y-hi>.01)tiled(side,from,to,hi,Y,0,skin,12,5);
    const a=xs.map(x=>x-w/2), b=xs.map(x=>x+w/2);
    for(let i=0;i<=xs.length;i++)tiled(side,i?b[i-1]:from,i<xs.length?a[i]:to,lo,hi,0,skin,12,5);
    side.surface(a[0]-.5,b.at(-1)+.5,lo,hi,-D-.03,uv(back));
    xs.forEach((_,i)=>put(side,a[i],b[i],lo,hi,-D,kind+floor(hash(i*3+seed,round(y*7))*pick)));
    detail(()=>xs.forEach((_,i)=>{
      side.cap(a[i],b[i],hi,0,-D,uv('side')); side.end(a[i],lo,hi,0,-D,uv('side')); side.end(b[i],lo,hi,-D,0,uv('side'));
      if(sill){side.cap(a[i]-.12,b[i]+.12,lo,-D,.12,uv('sill')); side.surface(a[i]-.12,b[i]+.12,lo-.17,lo,.12,uv('sill'));} else side.cap(a[i],b[i],lo,-D,0,uv('side'));
    }));
  }
}

// Pale granite box with deep windows: 25 bays by 5, tall ones on the top floor and over the base. A wing with slits stands to the west.
export async function mainOffice(site) {
  const k=civicKit(site,[['red',[150,38,34],[40,6,5]],['white',[186,186,182],[16,16,16]],['sill',[176,172,168]],['shade',[60,62,62]],['side',[150,146,142]],['bar',[70,76,74]]],{bare:true,panes:false,rows:256,units:240,rough:.8});
  const {uv,png,strip,roof,put,tiled,world,detail,beam}=k, cell=k.cell;
  const stone=(i,j)=>[186,180,175].map(c=>c*(i%15===0||j%12===0?.86:.965+.06*hash(floor(i/15),floor(j/12)+2)));
  cell('stone',0,0,124,52,(u,v,i,j)=>pair(stone(i,j),[4,4,4]));
  // One window: dark frame, a sash bar, dim green room, a blind drawn to some height. About a third are lit.
  const pane=(name,x,y,w,h,n,bars)=>cell(name,x,y,w,h,(u,v)=>{
    const blind=hash(n,41)>.35?.12+.42*hash(n,17):0, lit=hash(n,5)>.64, bar=bars.some(b=>Math.abs(v-b)<.55/h*1.4);
    if(u<.05||u>.95||v<.02||v>.98||bar)return pair([60,68,66],lit?[70,64,52]:[4,5,5]);
    const desk=v>.86&&hash(floor(u*5),n)>.55, day=v<blind?[98,136,122]:desk?[96,98,94]:mix([58,74,70],[34,44,42],v);
    return pair(day,lit?mix(v<blind?[206,204,176]:[186,176,142],[110,102,80],v*.7):[7,10,12]);
  });
  for(let n=0;n<8;n++){pane('win'+n,128+n%4*32,floor(n/4)*44,28,40,n,[.72]);pane('tall'+n,256+n*24,0,20,120,n+20,[.3,.62]);}
  cell('lobby',0,100,120,52,(u,v,i,j)=>{const bar=i%20<2||j===14;return pair(bar?[128,126,122]:mix([64,74,80],[34,40,46],v),bar?[8,8,8]:mix([200,186,150],[100,92,70],v));});
  cell('roof',0,160,80,48,(u,v,i,j)=>pair(mix([150,150,146],[170,170,166],hash(i>>2,j>>2)),[4,4,4]));
  const {ground,lobby,base,first,crown,top,pitch}=site.levels3, tops=uv('roof').slice(0,3), T=site.ring.map(world), rows=round((crown-first)/pitch), D=.42;
  const course=courses(k,D);
  each(strip,T,(side,i)=>{
    const l=side.length, long=l>40, n=long?25:5, w=long?(l-6)/25:2.15, c=(l-n*w)/2, W=long?1.62:.98, xs=Array.from({length:n},(_,j)=>c+(j+.5)*w);
    tiled(side,0,l,ground-4,ground,0,'stone',12,5);
    // Entrance hall behind stone piers.
    const g=long?l*.3:l*.3, G=l-g;
    tiled(side,0,g,ground,lobby,0,'stone',12,5); tiled(side,G,l,ground,lobby,0,'stone',12,5);
    tiled(side,g,G,ground,lobby,-2.4,'lobby',12,lobby-ground); side.cap(g,G,lobby,0,-2.4,uv('soffit'));
    side.end(g,ground,lobby,0,-2.4,uv('side')); side.end(G,ground,lobby,-2.4,0,uv('side'));
    if(long){for(let s=g+w*2;s<G-1;s+=w*2)side.extrusion(s-.45,s+.45,ground,lobby,-.9,0,uv('sill'));side.extrusion(g-1,G+1,lobby-.1,lobby+.5,-.2,2.6,uv('sill'));}
    // Each course starts at the heads of the windows below it: one band of stone between two storeys.
    course(side,xs,W,lobby,first-.7,base+.9,first-.7,'tall',i);
    for(let j=0;j<rows;j++){const y=first+j*pitch;course(side,xs,W,j?y-pitch+3.15:first-.7,y+3.15,y+.9,y+3.15,'win',i*50+j);}
    course(side,xs,W,crown-pitch+3.15,top,crown+.7,crown+5.4,'tall',i+9);
    side.cap(0,l,top,-.4,0,uv('sill'));
  });
  roof(T,top-1,tops);
  each(strip,[...T].reverse(),s=>s.surface(0,s.length,top-1,top,.4,uv('side')));
  // The wing: blank stone with a row of slits, and a taller head with two dark slots.
  const w0=site.wing.map(world), head=site.wingHead.map(world), {low,high}=site.wingTop;
  each(strip,w0,(side,i)=>{
    const l=side.length; tiled(side,0,l,ground-4,ground,0,'stone',12,5);
    if(l<30)return tiled(side,0,l,ground,low,0,'stone',12,5);
    const n=23,p=(l-9)/n; course(side,Array.from({length:n},(_,j)=>4.5+(j+.5)*p),.72,ground,low,low-13,low-8.4,'tall',i+31,{sill:false});
  });
  roof(w0,low-.8,tops); each(strip,w0,s=>s.cap(0,s.length,low,-.4,0,uv('sill'))); each(strip,[...w0].reverse(),s=>s.surface(0,s.length,low-.8,low,.4,uv('side')));
  each(strip,head,side=>{const l=side.length;tiled(side,0,l,ground-4,ground,0,'stone',12,5);course(side,l>12?[l*.3,l*.7]:[l*.5],l>12?2.6:2.2,ground,high,ground+5,high-6,'tall',61);side.cap(0,l,high,-.4,0,uv('sill'));});
  roof(head,high-.02,tops);
  // Lattice mast in red and white over the middle of the roof, with a rail round its deck.
  const [a,b]=T, mid=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t], m=mid(mid(a,b,.52),mid(T[3],T[2],.52),.4), len=Math.hypot(b[0]-a[0],b[1]-a[1]), d=[(b[0]-a[0])/len,(b[1]-a[1])/len];
  const at=(r,q,y)=>{const [s,t]=[[-r,-r],[r,-r],[r,r],[-r,r]][q%4];return [m[0]+d[0]*s-d[1]*t,y,m[1]+d[1]*s+d[0]*t];};
  let y=top-1, r=2.2; const hs=[3.9,3.5,3.1,2.7];
  hs.forEach((h,i)=>{const R=r-.26,c=i%2?'white':'red';for(let q=0;q<4;q++){beam(at(r,q,y),at(R,q,y+h),.2,c);beam(at(R,q,y+h),at(R,q+1,y+h),.14,c);detail(()=>{beam(at(r,q,y),at(R,q+1,y+h),.1,c);beam(at(r,q+1,y),at(R,q,y+h),.1,c);});}y+=h;r=R;});
  beam([m[0],y-2,m[1]],[m[0],y+3.4,m[1]],.2,'white',5);
  detail(()=>{for(let q=0;q<4;q++)for(const e of [.5,1])beam(at(2.6,q,top-1+3.9+e),at(2.6,q+1,top-1+3.9+e),.06,'red');});
  const asset=await pack(k,()=>png({colours:128,dither:.5}));
  return {asset,coll:[{pts:site.ring,low:ground-4,h:top},{pts:site.wing,low:ground-4,h:low},{pts:site.wingHead,low:ground-4,h:high}]};
}

// Long brown slab on a broad podium with ribbon windows over a tall glazed ground floor.
export async function centralOffice(site) {
  const k=civicKit(site,[['brown',[86,84,78]],['shade',[40,39,36]],['side',[66,65,60]],['sill',[98,94,85]],['unit',[142,144,140]],['fin',[56,58,58]],['frame',[164,164,158]]],{bare:true,panes:false,rows:256,units:240,rough:.8}), {uv,png,strip,roof,put,tiled,world,detail}=k, cell=k.cell, course=courses(k,.55);
  const stone=(i,j)=>[90,88,82].map(c=>c*(j%8===0||(i+(floor(j/8)%2)*10)%20===0?.9:.96+.07*hash(floor(i/20),floor(j/8))));
  cell('stone',0,0,124,52,(u,v,i,j)=>pair(stone(i,j),[4,4,3]));
  // One storey, 12 m long: small upright windows in pairs.
  for(let n=0;n<4;n++)cell('row'+n,128,n*52,124,48,(u,v,i,j)=>{
    const a=i%15, win=a>3&&a<11&&j>12&&j<32; if(!win)return pair(stone(i,j),[4,4,3]);
    const [day,night]=glass(floor(i/15),1,n,(j-12)/20); return a===4||j===13?pair([70,68,62],[5,5,5]):pair(mix(day,[176,186,192],.25),night);
  });
  cell('slits',256,0,124,96,(u,v,i,j)=>{const a=i%40,win=(a>8&&a<14||a>20&&a<26)&&j>20&&j<74;return pair(win?mix([72,86,88],[40,48,52],v):stone(i,j),win?[30,28,24]:[4,4,3]);});
  // Square opening with a dark window deep inside, slim slit, pale band of aluminium windows.
  for(let n=0;n<2;n++) {
    cell('hole'+n,384+n*36,0,32,36,(u,v)=>{const f=u<.08||u>.92||v<.08||v>.94||Math.abs(u-.5)<.04;return f?pair([58,58,54],[5,5,5]):pair(mix([52,58,58],[24,28,30],v),n?mix([176,160,124],[104,92,66],v):[6,7,8]);});
    cell('slit'+n,384+n*36,40,20,56,(u,v)=>{const f=u<.12||u>.88||Math.abs(v-.7)<.012;return f?pair([58,60,56],[5,5,5]):pair(mix([70,84,86],[34,44,48],v),n?mix([150,138,108],[90,80,58],v):[6,7,8]);});
    cell('band'+n,384,104+n*28,96,24,(u,v,i,j)=>{const f=i%23<1.6||j<1||j>18||Math.abs(j-13)<.8, w=floor(i/23);return f?pair([132,136,132],[8,8,8]):pair(mix([138,154,156],[96,112,114],v),hash(w,n+6)>.55?mix([190,186,164],[120,112,86],v):[8,10,12]);});
  }
  for(let n=0;n<2;n++) {
    cell('rib'+n,384,164+n*32,96,28,(u,v)=>{const f=u*3%1<.05||v<.05||v>.95||Math.abs(v-.7)<.03, w=floor(u*3);return f?pair([78,80,78],[5,5,5]):pair(mix([84,98,104],[42,52,56],v),hash(w,n+12)>.62?mix([190,182,150],[112,102,76],v):[7,9,11]);});
    cell('front'+n,256+n*62,160,58,72,(u,v)=>{const f=u*3%1<.05||Math.abs(v-.32)<.012||Math.abs(v-.66)<.012||v<.03;return f?pair([116,120,116],[14,14,12]):pair(mix([98,112,108],[52,62,60],v),mix([176,166,134],[104,96,74],v).map(c=>c*(n?.8:.3)));});
  }
  cell('roof',256,104,80,48,(u,v,i,j)=>pair(mix([150,150,144],[170,170,164],hash(i>>2,j>>2)),[4,4,4]));
  const {foot,first,pitch,rows,top}=site.levels3, P=site.podium.map(world), roofY=site.podiumTop, T=site.ring.map(world), head=first+rows*pitch, tops=uv('roof').slice(0,3);
  each(strip,T,(side,i)=>{
    const l=side.length;
    tiled(side,0,l,foot,first,0,'stone',12,5);
    if(i%2===0){
      // A single window stands apart at each end of the long walls.
      const c=4.6;
      for(let j=0;j<rows;j++){
        const y=first+j*pitch;
        tiled(side,c,l-c,y,y+pitch,0,(s)=>'row'+floor(hash(round(s)+i*13,j+5)*4),12,pitch);
        for(const [a,b] of [[0,c],[l-c,l]])course(side,[(a+b)/2],1.35,y,y+pitch,y+1.1,y+pitch-1,'hole',i*7+j,{from:a,to:b,pick:2,sill:false});
      }
      tiled(side,0,c,head,head+7.6,0,'stone',12,5); tiled(side,l-c,l,head,head+7.6,0,'stone',12,5);
      // Pairs of tall slits under the roof.
      const n=round((l-2*c)/4), xs=Array.from({length:n},(_,j)=>c+(j+.5)*(l-2*c)/n).flatMap(x=>[x-.62,x+.62]);
      course(side,xs,.56,head,head+7.6,head+1.7,head+6,'slit',i+3,{from:c,to:l-c,pick:2,sill:false});
      // A sill under every row of windows.
      detail(()=>{for(let j=0;j<rows;j++){const y=first+j*pitch+1.24;side.surface(c,l-c,y-.12,y,.1,uv('sill'));side.cap(c,l-c,y,0,.1,uv('sill'));side.cap(c,l-c,y-.12,.1,0,uv('side'));}});
    } else {
      const m=l/2;
      for(let j=0;j<rows;j++){
        const y=first+j*pitch, lo=y+1.05, hi=y+2.75, last=j===rows-1;
        course(side,[m-3.7,m+3.7],1.6,j?hi-pitch:y,last?y+pitch:hi,lo,hi,'hole',i*7+j,{pick:2,sill:false});
        put(side,m-2.1,m+2.1,lo+.45,hi-.05,.04,'band'+j%2);
        detail(()=>{side.extrusion(m-2.15,m+2.15,lo+.36,lo+.46,0,.14,uv('unit'));for(const s of hash(j,i)>.5?[-1.9]:[-1.9,.9])if(hash(j*3+i,s)>.25){side.extrusion(m+s,m+s+.85,lo-.32,lo+.3,.05,.42,uv('unit'));side.surface(m+s+.08,m+s+.6,lo-.24,lo+.22,.43,uv('fin'));}});
      }
      // Dark louvres over the column of windows, let into the wall: a lintel with two legs.
      const Y=head+4.8, q=(a,b,y0,y1)=>side.surface(a,b,y0,y1,.03,uv('shade'));
      tiled(side,0,l,head,head+7.6,0,'stone',12,5); q(m-4.5,m+4.5,head+3,Y); q(m-4.5,m-3,head+.5,head+3); q(m+3,m+4.5,head+.5,head+3);
      detail(()=>{for(let a=m-4.5;a<m+4.4;a+=.75)side.surface(a,a+.09,a<m-3||a>m+2.9?head+.5:head+3,Y,.06,uv('side'));side.extrusion(m-4.6,m+4.6,Y,Y+.12,0,.12,uv('sill'));});
    }
    tiled(side,0,l,head+7.6,top,0,'stone',12,5);
    side.cap(0,l,top,-.4,0,uv('brown'));
  });
  roof(T,top-1,tops);
  each(strip,[...T].reverse(),s=>s.surface(0,s.length,top-1,top,.4,uv('grey')));
  each(strip,P,(side,i)=>{
    const l=side.length; side.cap(0,l,roofY,-.4,0,uv('sill'));
    tiled(side,0,l,-8,-.7,0,'stone',12,5);
    if(l<9){tiled(side,0,l,-.7,roofY,0,'stone',12,5);return;}
    const n=Math.max(1,floor((l-2)/5)), c=(l-n*5)/2, xs=Array.from({length:n},(_,j)=>c+(j+.5)*5);
    course(side,xs,4.3,-.7,5.3,-.6,4.6,'front',i,{pick:2,sill:false,back:'frame'});
    // White piers and lintel round the glass of the ground floor.
    for(let j=0;j<=n;j++)side.surface(c+j*5-.35,c+j*5+.35,-.7,4.6,.06,uv('frame')); side.surface(c-.35,l-c+.35,4.6,5.1,.06,uv('frame'));
    course(side,xs,4.4,5.3,8.7,6.8,8.7,'rib',i*3+5,{pick:2}); course(side,xs,4.4,8.7,roofY,11.2,13.1,'rib',i*3+10,{pick:2});
  });
  roof(P,roofY-.7,tops); each(strip,[...P].reverse(),s=>s.surface(0,s.length,roofY-.7,roofY,.4,uv('side')));
  for(const q of site.plant){const p=q.map(world);each(strip,p,s=>s.surface(0,s.length,top-1,top+2.6,0,uv('brown')));roof(p,top+2.6,tops);}
  const asset=await pack(k,()=>png({colours:128,dither:.5}));
  return {asset,coll:[{pts:site.ring,low:site.levels3.ground-4,h:top},{pts:site.podium,low:-8,h:roofY}]};
}
