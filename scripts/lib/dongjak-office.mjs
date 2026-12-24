// The new Dongjak-gu Office in fine detail. The outline is mapped, the shape follows one photograph of the corner at
// Jangseungbaegi on Wikimedia Commons (looked at, never copied): a pale stone tower of narrow upright windows over
// stacked stone boxes, one with tall fins to the main road, one hanging over the lane, a big screen on the corner,
// and a floating slab on round columns over an open plaza.
// Heights follow the photograph, storey by storey. The rear, the low hall behind, planting and lit rooms are
// estimates. The screen shows a plain field of colour. No emblem.
import { hash, pack } from './namsan-hotels.mjs';
import { mix, pair, width } from './severance-towers.mjs';
import { civicKit } from './civic-detail.mjs';
import { civicYard } from './civic-yard.mjs';
import { heightAt } from '../bake-props.mjs';

const {floor,round,min,max,abs}=Math;

export async function dongjakOffice(site) {
  const k=civicKit(site,[['trim',[168,164,156]],['frame',[70,80,84]],['slat',[150,152,150]],['steel',[140,144,146]],['black',[34,38,42]],['white',[198,200,198]],
    ['name',[40,48,62],[214,216,222]],['green',[64,128,80]],['joint',[112,108,101]],['bark',[116,84,64]],['bulb',[236,232,216],[255,236,200]]],{glass:0x9cbcc0,opacity:.36,lights:1.7});
  const {cell,uv,png,strip,roof,tiled,put,write,world,detail,pane,box,glassy,corner,hedge,drum,face}=k;
  const stone=[184,177,165], slab=(i,j,w=24.8,q=14.8)=>stone.map(c=>c*(i%w<.9||j%q<.9?.86:.95+.08*hash(floor(i/w),floor(j/q)+3)));
  const room=(n,v,i,j)=>{ // behind a narrow window
    const blind=hash(n,31)>.6?.2+.4*hash(n,33):0, on=hash(n,37)>.52; let day=mix([92,106,112],[40,50,56],v); if(v<blind)day=mix(day,[176,178,172],.6);
    return [day,on?mix([236,222,186],[128,110,80],v):[9,11,14]];
  };
  // One storey of the tower, 12 m by 4.2 m: six narrow windows, set apart by stone.
  for(const n of [0,1])cell('slot'+n,0,608+n*106,248,104,(u,v,i,j)=>{
    const a=i%41.33, w=floor(i/41.33), win=abs(a-20.7)<6.9&&j>8&&j<92;
    if(!win)return pair(slab(i,j),[5,5,5]);
    const [day,night]=room(w+n*17,(j-8)/84,i,j); return abs(a-20.7)>5.9||j>64&&j<66?pair([64,70,72],[8,8,9]):pair(day,night);
  });
  cell('stone',252,516,248,104,(u,v,i,j)=>pair(slab(i,j),[5,5,5]));
  // Tall glass between the fins, 12 m by 12 m, three storeys.
  cell('tall',252,624,248,196,(u,v,i,j)=>{
    const s=floor(j/65.4), q=j%65.4, a=i%41.33;
    if(q<9)return pair([86,94,98],[8,9,10]); if(a<1.4||q>48&&q<49.6)return pair([58,64,68],[8,8,9]);
    const [day,night]=room(floor(i/41.33)+s*11+60,(q-9)/56,i,j); return pair(day,night);
  });
  cell('screen',380,432,120,60,(u,v,i,j)=>{const c=mix(mix([92,156,196],[196,214,190],v),[96,164,104],max(0,(v-.62+.1*Math.sin(u*7))*3>1?1:(v-.62+.1*Math.sin(u*7))*3));return pair(c,c.map(t=>t*.8));});

  const {wide:L,back:D,rear:E,hall:[ha,hb],tail:[qa,qb,qe]}=site, y1=5.6,y2=6.9,y3=11,y4=13.8, {mid,box:lap,top,row,low}=site.levels3;
  const W=(a,d)=>world(site.at(a,d)), wall=(a,d,b,e)=>strip(W(a,d),W(b,e)), G=(x,z)=>heightAt(x,z)-site.dem, tops=uv('deck').slice(0,3);
  const g=site.levels3.ground, Y=v=>g+v, ring=(a,b,d,e)=>[W(b,e),W(a,e),W(a,d),W(b,d)];
  const flat=(s,l,r,y,q,d=0)=>{if(r-l>.02&&q-y>.02)tiled(s,l,r,y,q,d,'stone',12,5);};
  const rim=(q,y,h=.9,w=.35)=>{q.forEach((p,i)=>{const s=strip(p,q[(i+1)%4]);s.extrusion(0,s.length,y-.22,y,-w,.06,uv('trim'));});roof(q,y-h,tops);const r=[...q].reverse();r.forEach((p,i)=>{const s=strip(p,r[(i+1)%4]);s.surface(0,s.length,y-h,y,w,uv('grey'));});};

  // One row of narrow windows between slanted stone piers. The wall line lies out metres before the glass.
  const out=.42;
  function slots(s,l,r,y,h,{pitch=2,sw=.66,shift=0,crown=0,blank=[1,0],turn=true}={}) {
    const n=max(1,floor((r-l-1.7)/pitch)), m=l+(r-l-n*pitch)/2+shift, name=i=>'slot'+floor(hash(i+round(y),round(s.dx*9))*2);
    for(let i=0;i<n;i+=6)put(s,m+i*pitch,m+min(n,i+6)*pitch,y,y+h,0,name(i),0,min(6,n-i)/6);
    flat(s,l,m,y,y+h); flat(s,m+n*pitch,r,y,y+h);
    detail(()=>{
      const c=i=>m+(i+.5)*pitch, Q=y+h+crown;
      pane([s.p(l,y+.3,.05),s.p(l,y+h-.3,.05),s.p(r,y+h-.3,.05),s.p(r,y+.3,.05)],'dim');
      for(let i=0;i<=n;i++) {
        const a=i?c(i-1)+sw/2:l-out, b=i<n?c(i)-sw/2:r+out, end=!i||i===n, A=end||turn?out:.16, B=end||!turn?out:.16, t=uv('stone',0,(b-a)/12,.7,0);
        face([s.p(a,y+.1,A),s.p(a,Q,A),s.p(b,Q,B),s.p(b,y+.1,B)],t);
        face([s.p(a,y+.1,0),s.p(a,Q,0),s.p(a,Q,A),s.p(a,y+.1,A)],uv('joint')); face([s.p(b,y+.1,B),s.p(b,Q,B),s.p(b,Q,0),s.p(b,y+.1,0)],uv('joint'));
      }
      s.surface(l-out,r+out,y,y+.1,out-.09,uv('joint'));
      for(const [p,q] of crown?[[y+.1,y+.34]]:[[y+.1,y+.34],[y+h-.34,y+h]]) {s.surface(l,r,p,q,.3,uv('trim'));s.cap(l,r,q,0,.3,uv('trim'));s.cap(l,r,p,.3,0,uv('joint'));}
      if(blank[1]>blank[0])s.extrusion(blank[0],blank[1],y+.1,Q,0,out+.05,uv('stone',0,.6,.8,0));
    });
  }
  // Tall glass between deep fins, under a stone beam.
  function fins(s,l,r,y,q,{pitch=2.15,deep=.95,w=.5}={}) {
    const n=max(1,round((r-l)/pitch)), p=(r-l)/n;
    for(let i=0;i<n;i+=6)put(s,l+i*p,l+min(n,i+6)*p,y,q,-deep,'tall',0,min(6,n-i)/6);
    s.cap(l,r,q,0,-deep,uv('joint')); s.cap(l,r,y,-deep,0,uv('trim')); s.end(l,y,q,0,-deep,uv('trim')); s.end(r,y,q,-deep,0,uv('trim'));
    for(let i=1;i<n;i++) {
      const a=l+i*p, c=uv('stone',0,.05,1,0);
      s.surface(a-w/2,a+w/2,y,q,0,c); face([s.p(a-w/2,y,-deep),s.p(a-w/2,q,-deep),s.p(a-w/2,q,0),s.p(a-w/2,y,0)],uv('trim')); face([s.p(a+w/2,y,0),s.p(a+w/2,q,0),s.p(a+w/2,q,-deep),s.p(a+w/2,y,-deep)],uv('trim'));
    }
    detail(()=>pane([s.p(l,y,-deep+.08),s.p(l,q,-deep+.08),s.p(r,q,-deep+.08),s.p(r,y,-deep+.08)],'glass'));
  }

  // ---- tower: rows are counted from the roof ---------------------------------------------------------------------------------------
  const [ta,tb,td,te]=site.tower, i0=ta+out,i1=tb-out,j0=td+out,j1=te-out, md=14;       // md: the finned box ends here
  const rows=(s,n,o={},turn=true)=>{for(let j=1;j<=n;j++)slots(s,0,s.length,Y(top-j*row),row,{shift:j%2?.28:-.28,crown:j===1?.45:0,turn,...(j===1?o:{})});};
  rows(wall(i0,j0,i1,j0),5,{blank:[-out,9.2]},false); rows(wall(i1,j0,i1,j1),6,{blank:[-out,9.2]}); rows(wall(i1,j1,i0,j1),8); rows(wall(i0,j1,i0,j0),6);
  { // walls below the last row, down to the roofs around
    for(const [s,y] of [[wall(i1,j0,i1,j1),top-6*row],[wall(i0,j1,i0,j0),top-6*row],[wall(i1,j1,i0,j1),top-8*row]])flat(s,-out,s.length+out,Y(low-1),Y(y),out-.02);
    const q=ring(ta,tb,td,te); roof(q,Y(top-1.1),tops); const r=[...q].reverse(); r.forEach((p,i)=>{const s=strip(p,r[(i+1)%4]);s.surface(0,s.length,Y(top-1.1),Y(top),.45,uv('stone',0,1,.3,0));});
    box(ring(ta+8,tb-8,td+12,te-12),Y(top-1.2),Y(top+1.6),'trim','deck');
    const K=.128; for(const s of [wall(i0,j0,i1,j0),wall(i1,j0,i1,j1)]){const t='동작구청',w=width(t,K);write((m,y)=>s.p(4.6+w/2-m,y,out+.12),t,K,Y(top-row+1.1),'name');}
  }
  // ---- finned box to the main road ----------------------------------------------------------------------------------------------------
  const ma=0,mb=34,m0=5.9;
  {
    const s=wall(ma,m0,mb,m0), e=wall(mb,m0,mb,md), r=wall(ma,md,ma,m0), l=s.length;
    fins(s,1.1,l-2.4,Y(y3+.5),Y(mid-2.7)); flat(s,0,l,Y(mid-2.7),Y(mid)); flat(s,0,l,Y(y3),Y(y3+.5)); flat(s,0,1.1,Y(y3+.5),Y(mid-2.7)); flat(s,l-2.4,l,Y(y3+.5),Y(mid-2.7));
    // Open corner behind the screen: a post, a beam and glass 3 m back.
    const w=e.length, p=1.7, a=Y(y3), b=Y(mid-2.7);
    flat(e,0,p,a,b); flat(e,0,w,b,Y(mid)); e.cap(p,w,b,0,-3,uv('soffit')); e.end(p,a,b,-3,0,uv('trim'));
    const q=wall(mb-3,m0+p,mb-3,md); for(let j=0;j<4;j++)glassy(q,0,q.length,a+j*(b-a)/4,(b-a)/4,{seed:j+3,rails:2,sash:1.6});
    flat(r,0,r.length,a,Y(mid)); const back=wall(mb,md,ma,md); flat(back,0,back.length,Y(low),Y(mid));
    rim(ring(ma,mb,m0,md),Y(mid)); s.cap(0,l,Y(y3),0,-3,uv('soffit'));
    detail(()=>{for(const z of [s,e]){z.extrusion(0,z.length,Y(mid+1),Y(mid+1.07),-.4,-.33,uv('steel'));pane([z.p(0,Y(mid),-.36),z.p(0,Y(mid+1),-.36),z.p(z.length,Y(mid+1),-.36),z.p(z.length,Y(mid),-.36)],'glass');}});
  }
  // ---- box over the lane ----------------------------------------------------------------------------------------------------------------
  const la=57, le=60;
  {
    const s=wall(mb-3,md,la,md), n=wall(la,md,la,le), l=s.length, a=Y(y3), b=Y(lap);
    // South west end: stone with a few tall windows.
    let from=0; for(const c of [6.5,11.5,16.6,21.6]){flat(s,from,c-.65,a,b);const y=a+3.2,q=b-2.6;flat(s,c-.65,c+.65,a,y);flat(s,c-.65,c+.65,q,b);put(s,c-.65,c+.65,y,q,-.5,'tall',.02,.14,.02,.75);
      s.end(c-.65,y,q,0,-.5,uv('joint'));s.end(c+.65,y,q,-.5,0,uv('joint'));s.cap(c-.65,c+.65,y,-.5,0,uv('trim'));s.cap(c-.65,c+.65,q,0,-.5,uv('joint'));from=c+.65;} flat(s,from,l,a,b);
    const m=n.length; fins(n,2.4,m-2.4,a+2,b-2.4,{pitch:2.3,deep:.8,w:.3}); flat(n,0,m,a,a+2); flat(n,0,m,b-2.4,b); flat(n,0,2.4,a+2,b-2.4); flat(n,m-2.4,m,a+2,b-2.4);
    const r=wall(la,le,tb,le); flat(r,0,r.length,Y(low-1),b); rim(ring(tb,la,md,le),b);
    n.cap(0,m,a,0,-8.5,uv('soffit')); s.cap(0,l,a,0,-.4,uv('soffit'));
    detail(()=>{for(const [z,f,t] of [[s,3.2,l],[n,0,m]]){z.extrusion(f,t,b+1,b+1.07,-.4,-.33,uv('steel'));pane([z.p(f,b,-.36),z.p(f,b+1,-.36),z.p(t,b+1,-.36),z.p(t,b,-.36)],'glass');}});
    hedge(ring(la-3.4,la-1,md+3,md+13),b-.9,1.9,3); hedge(ring(la-3.4,la-1,md+18,md+34),b-.9,1.5,8,'flowers');
  }
  // ---- slab with the screen ----------------------------------------------------------------------------------------------------------------
  {
    const a=Y(y3),b=Y(y4), parts=[wall(mb,0,L,0),wall(L,0,L,md),wall(mb,md,mb,0)];
    parts.forEach(s=>flat(s,0,s.length,a,b)); roof(ring(mb,L,0,md),b-.02,tops); parts[0].cap(0,L-mb,a,0,-2,uv('soffit')); parts[1].cap(0,md,a,0,-2,uv('soffit'));
    const x0=37.6,x1=L-.7,z0=.8,z1=12.2, lo=b+.5,hi=b+6.6;
    box(ring(x0,x1,z0,z1),lo,hi,'black');
    const u=wall(x0,z0,x1,z0), v=wall(x1,z0,x1,z1), t=u.length+v.length, f=u.length/t;
    put(v,.1,v.length-.1,lo+.15,hi-.15,.06,'screen',0,1-f); put(u,.1,u.length-.1,lo+.15,hi-.15,.06,'screen',1-f,1);
    detail(()=>{for(const [s,e] of [[u,u.length],[v,v.length]]){for(let i=0;i<=5;i++)s.extrusion(e*i/5*.98,e*i/5*.98+.1,b,lo,-.2,-.1,uv('steel'));s.extrusion(-.5,e+.5,b+1.02,b+1.09,.6,.67,uv('steel'));pane([s.p(-.6,b,.62),s.p(-.6,b+1.05,.62),s.p(e+.6,b+1.05,.62),s.p(e+.6,b,.62)],'glass');}});
  }
  // ---- glass storey and floating slab --------------------------------------------------------------------------------------------------------
  {
    const c=L-1.5, y=Y(y2),h=y3-y2, walls=[[wall(mb,1.6,c,1.6),1],[wall(c,1.6,c,le),2],[wall(.3,7,mb,7),3],[wall(mb,7,mb,1.6),4]];
    for(const [s,seed] of walls)glassy(s,0,s.length,y,h,{seed:seed*9,rails:3,sash:1.9,back:1.2});
    corner(W(mb,1.6),W(c,1.6),W(c,le),y,Y(y3),1);
    const sw=wall(0,0,L,0),nw=wall(L,0,L,le),se=wall(0,7,0,0);
    for(const s of [sw,nw,se])flat(s,0,s.length,Y(y1),y);
    roof(ring(0,L,0,le),y,tops); sw.cap(0,L,Y(y1),0,-7.6,uv('soffit')); nw.cap(7.6,le,Y(y1),0,-6.4,uv('soffit'));
    // Lobby far under the slab, with doors, and a row of downlights.
    const a=wall(.3,7.5,44.5,7.5),b=wall(44.5,7.5,44.5,le);
    for(const [s,seed] of [[a,50],[b,51]])glassy(s,0,s.length,g,y1,{seed,rails:3,sash:1.9,room:'lobby',back:1.6});
    corner(W(.3,7.5),W(44.5,7.5),W(44.5,le),g,Y(y1),1);
    for(const d of [12,30])a.extrusion(d,d+5.4,Y(2.8),Y(3.05),0,1.9,uv('steel'));
    const S=uv('stone',0,.1,1,0);
    for(const [p,q] of [[2.4,2.8],[13,2.8],[24.5,2.8],[36,2.8],[47.8,2.8],[47.8,15],[47.8,27],[47.8,39],[47.8,51]]){const [x,z]=W(p,q);drum(x,z,g-.3,Y(y1),.8,.8,'stone','',14);}
    detail(()=>{for(let p=4;p<L;p+=4.2)for(const q of [1.4,4.9]){const [x,z]=W(p,q);sw.cap(p-.14,p+.14,Y(y1)-.015,-q,-q-.28,uv('bulb'));}});
  }
  { // glass stair house on the plaza, beside the lane
    const q=ring(52,57,18,26); q.forEach((p,i)=>{const s=strip(p,q[(i+1)%4]);s.surface(0,s.length,g-2.5,g+.02,0,uv('trim'));glassy(s,0,s.length,g,4.2,{seed:i+80,rails:2,sash:1.7,room:'lobby',back:.8});s.extrusion(-.05,s.length+.05,Y(4.2),Y(4.5),-.3,.05,uv('trim'));}); roof(q,Y(4.45),tops);
    q.forEach((p,i)=>corner(q[(i+3)%4],p,q[(i+1)%4],g,Y(4.2),.3));
  }
  // ---- side to the south east, hall behind and its short arm -----------------------------------------------------------------------------------
  function plainWall(s,h,n=3) { // stone foot, then rows of narrow windows
    const q=4.1; flat(s,-out,s.length+out,g-3,Y(h-n*q),out-.02); for(let j=1;j<=n;j++)slots(s,0,s.length,Y(h-j*q),q,{shift:j%2?.3:-.3,pitch:2.4,sw:.8});
  }
  plainWall(wall(out,le,out,7+out),low); { const s=wall(tb,md,ma,md); s.cap(0,s.length,Y(low),0,.4,uv('trim')); const p=wall(ma,le,ma,m0+8); p.extrusion(0,p.length,Y(low),Y(low)+.6,-.4,.02,uv('trim')); }
  roof(ring(0,L,md,le),Y(low),tops);
  {
    const i=out, q=[[wall(ha+i,D-i,ha+i,le+i),low],[wall(hb-i,D-i,qb,D-i),low],[wall(qa,D-i,ha+i,D-i),low],[wall(hb-i,le+i,hb-i,D-i),low]];
    q.forEach(([s,h])=>plainWall(s,h)); rim(ring(ha,hb,le,D),Y(low)+.7); { const s=wall(L,le,hb,le); flat(s,0,s.length,g-3,Y(low)); }
    box(ring(ha+8,ha+22,le+6,D-8),Y(low)-.5,Y(low)+2.6,'trim','deck'); hedge(ring(ha+27,hb-5,le+5,le+9),Y(low)-.2,1,12); hedge(ring(ha+27,hb-5,D-9,D-5),Y(low)-.2,1,17,'flowers');
    for(const s of [wall(qb-i,D,qb-i,qe-i),wall(qb-i,qe-i,qa+i,qe-i),wall(qa+i,qe-i,qa+i,D)])plainWall(s,low-3.4,2); rim(ring(qa,qb,D-.4,qe),Y(low-3.4)+.5);
    flat(wall(qb,D,qa,D),0,qb-qa,Y(low-3.6),Y(low)+.5);
  }
  // ---- plaza ------------------------------------------------------------------------------------------------------------------------------------
  const {paving,lawn,flag,pine}=civicYard(k,G); site.yards.forEach(q=>paving(q.map(p=>W(...p)),'granite')); site.lawns.forEach(q=>lawn(W,q));
  site.flags.forEach((p,i)=>flag(W(...p),['white','name','green'][i],9,'steel'));
  site.beds.forEach(([a,b,d,e],i)=>{ // low planting in pieces that follow the slope
    const m=max(1,round((b-a)/3.4)),o=max(1,round((e-d)/3.4));
    for(let v=0;v<m*o;v++){const p=v%m,q=v/m|0,t=ring(a+(b-a)*p/m,a+(b-a)*(p+1)/m,d+(e-d)*q/o,d+(e-d)*(q+1)/o),ys=t.map(w=>G(...w));hedge(t,min(...ys)-.2,max(...ys)-min(...ys)+.75,i*5+v+2,i===1?'flowers':'leaves');}
  });
  site.pines.forEach((p,n)=>pine(W(...p),p[2],n));
  const asset=await pack(k,()=>png({colours:256,dither:.6})), under=g-5, rect=(a,b,d,e)=>[[b,e],[a,e],[a,d],[b,d]].map(p=>site.at(...p));
  return {asset,coll:[
    {pts:rect(ta,tb,td,te),low:Y(low),h:Y(top)},{pts:rect(.3,44.5,7.5,le),low:under,h:Y(low)},{pts:rect(ma,mb,m0,md),low:Y(y3),h:Y(mid)},{pts:rect(tb,la,md,le),low:Y(y3),h:Y(lap)},
    {pts:rect(0,L,0,le),low:Y(y1),h:Y(y3)},{pts:rect(mb,L,0,md),low:Y(y3),h:Y(y4)},{pts:rect(52,57,18,26),low:under,h:Y(4.5)},{pts:rect(ha,hb,le,D),low:under,h:Y(low)},{pts:rect(qa,qb,D,qe),low:under,h:Y(low-3.4)},
  ]};
}
