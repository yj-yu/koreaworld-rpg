// Seongbuk-gu Office in fine detail. The outline is mapped. The shape follows two photographs of the street side
// on Wikimedia Commons (looked at, never copied): two towers of green glass, the lower storeys leaning towards the
// street, a brown bridge of five storeys between them over a tall open gate, a steel canopy, and brown screens that
// stand off the side walls. Storey heights, depths, the rear, planting and lit rooms are estimates. No emblem.
import { hash, pack } from './namsan-hotels.mjs';
import { pair, width } from './severance-towers.mjs';
import { civicKit } from './civic-detail.mjs';
import { civicYard } from './civic-yard.mjs';
import { heightAt } from '../bake-props.mjs';

const {floor,round,sin,PI}=Math;

export async function seongbukOffice(site) {
  const k=civicKit(site,[['trim',[158,170,170]],['frame',[122,140,142]],['slat',[176,186,186]],['steel',[150,156,158]],['black',[34,40,40]],['white',[206,206,200]],
    ['name',[52,72,78],[190,224,226]],['green',[54,120,74]],['vent',[52,78,80]],['brown',[108,74,61]]],{glass:0x86ccc0,opacity:.42,lights:1.9});
  const {cell,uv,png,strip,roof,face,put,tiled,write,world,detail,pane,beam,box,glassy,corner,hedge}=k;
  // Terracotta panels, 12 m by 2 m.
  cell('terracotta',0,608,248,42,(u,v,i,j)=>pair([116,80,66].map(c=>c*(i%31<1||j%21<1?.72:.93+.12*hash(floor(i/31),floor(j/21)+5))),[5,3,3]));
  const {ground,floors:F,left:TL,right:TR,bridge:TB}=site.levels3, {wide:L,deep:D,gate,hall}=site, [ga,gb]=gate;
  const G=(x,z)=>heightAt(x,z)-site.dem, W=(a,d)=>world(site.at(a,d)), wall=(a,d,b,e)=>strip(W(a,d),W(b,e)), tops=uv('deck').slice(0,3);
  const lift=j=>ground+(j?5.4+4.15*(j-1):0), n=F, bend=8;           // the street wall of the right tower bends at storey 8
  const lean=j=>j>=bend?2.6:2.6*(j/bend), up=(p,h)=>[p[0],h,p[1]];
  // One storey of green glass with a row of small sashes, some of them open.
  function storey(s,l,r,y,Y,{seed=0,sash=1.45,deep=.07,rails=3,vents=0,room='room',back=.6}={}) {
    glassy(s,l,r,y,Y-y,{seed,sash,deep,rails,room,back});
    if(vents)detail(()=>{for(let a=l+vents*.6;a<r-1.4;a+=vents)if(hash(round(a)+seed,floor(y))>.3){
      const h=y+(Y-y)*.72, o=hash(round(a)+seed,floor(y)+9)>.45?.55:.1, c=uv('vent'), q=[s.p(a,h,o),s.p(a,h+.75,.09),s.p(a+1.3,h+.75,.09),s.p(a+1.3,h,o)];
      face(q,c); face([...q].reverse(),c); beam(q[0],q[3],.06,'slat');
    }});
  }
  const foot=s=>s.surface(0,s.length,ground-4,ground,0,uv('concrete'));
  const rim=(q,Y)=>{q.forEach((p,i)=>{const s=strip(p,q[(i+1)%q.length]);s.extrusion(0,s.length,Y-.18,Y,-.3,.1,uv('trim'));});roof(q,Y-.9,tops);[...q].reverse().forEach((p,i,a)=>{const s=strip(p,a[(i+1)%4]);s.surface(0,s.length,Y-.9,Y,.3,uv('grey'));});};

  // ---- left tower: thirteen storeys high, the four lowest stand a little forward -------------------------------------
  {
    const top=lift(n)+(TL-lift(n)), fin=9.2, y4=lift(5);
    for(let j=0;j<=n;j++) {
      const y=lift(j), Y=j===n?top:lift(j+1), d=j<5?0:.9, s=wall(gb,d,L,d), l=s.length;
      if(!j)foot(s);
      storey(s,0,l-fin,y,Y,{seed:j*3,vents:j<n?4.35:0,room:j?'room':'lobby'});
      storey(s,l-fin,l,y,Y,{seed:j*3+2,sash:.92,rails:j<5?3:2,vents:j>1&&j<n&&j%3===1?2.76:0});
      const side=wall(L,d,L,D); if(!j)foot(side); storey(side,0,side.length,y,Y,{seed:j*5+40,vents:j&&j<n?4.35:0});
      if(y>=TB-.1){const e=wall(gb,D,gb,d);storey(e,0,e.length,y,Y,{seed:j+70});}
      else {const e=wall(gb,y<lift(5.9)?hall:2.4,gb,d);if(!j)foot(e);storey(e,0,e.length,y,Y,{seed:j+80});}
    }
    const s=wall(gb,.9,L,.9), l=s.length; s.cap(0,l,y4,-.05,.9,uv('trim'));
    // The close bars hang in a frame of their own.
    for(const a of [l-fin,l-.25])s.extrusion(a,a+.25,y4,lift(n)+.4,0,.42,uv('slat')); s.extrusion(l-fin,l,lift(n)+.2,lift(n)+.45,0,.42,uv('slat'));
    detail(()=>{for(let a=l-fin+.92;a<l-.5;a+=.92)s.extrusion(a-.035,a+.035,y4,lift(n)+.2,.05,.3,uv('slat'));});
    const text='성북구청',K=.105; write((m,y)=>s.p(l-2.2-m,y,.3),text,K,lift(n)+1.2,'name');
    for(const [d,y,Y] of [[0,ground,y4],[.9,y4,top-.2]]){corner(W(gb,d),W(L,d),W(L,D),y,Y);corner(W(gb,D),W(gb,d),W(L,d),y,Y);} corner(W(L,.9),W(L,D),W(gb,D),ground,top-.2); corner(W(L,D),W(gb,D),W(gb,.9),TB,top-.2);
    rim([W(L,D),W(gb,D),W(gb,.9),W(L,.9)],top);
  }
  // ---- right tower: upright above storey 8, below that it leans out to the street -------------------------------------
  {
    const at=(a,h,d)=>up(W(a,d),h);
    for(let j=0;j<n;j++) {
      const y=lift(j), Y=j===n-1?TR:lift(j+1), p=lean(j), q=lean(j+1), low=(a,i=0)=>at(a,y,p+i), high=(a,i=0)=>at(a,Y,q+i), m=9;
      const inner=wall(ga,q,ga,y>=TB-.1?D:y<lift(5.9)?hall:2.4), side=wall(0,D,0,q);
      if(!j)for(const s of [wall(0,0,ga,0),inner,side])foot(s);
      put(wall(0,p,ga,p),0,ga,y,y+.01,-.7,'trim');
      face([low(0,.7),high(0,.7),high(ga,.7),low(ga,.7)],uv(j?'room'+floor(hash(j,31)*8):'lobby',1,0,1,0));
      pane([low(0),high(0),high(ga),low(ga)],'glass');
      beam(at(0,y,p-.05),at(ga,y,p-.05),.16,'trim');
      detail(()=>{
        const mid=t=>[0,ga].map(a=>low(a,-.05).map((v,i)=>v+(high(a,-.05)[i]-v)*t));
        for(const t of [.33,.66])beam(...mid(t),.08,'trim');
        for(let i=0;i<=m;i++)beam(low(ga*i/m,-.03),high(ga*i/m,-.03),.06,'frame');
        if(j)for(let i=1;i<m;i+=3)if(hash(i,j)>.25){const a=ga*i/m,b=ga*(i+1)/m,f=(s,t,o)=>low(s).map((v,e)=>v+(high(s)[e]-v)*t+(e===1?0:at(0,0,-o)[e]-at(0,0,0)[e])),v=[f(a,.7,.55),f(a,.88,.1),f(b,.88,.1),f(b,.7,.55)],c=uv('vent');face(v,c);face([...v].reverse(),c);}
      });
      if(j===bend-1){beam(at(.3,y+.3,p-.15),at(ga*.72,y+.3,p-.15),.25,'slat');beam(at(.3,Y-.2,q-.15),at(ga*.72,Y-.2,q-.15),.25,'slat');beam(at(ga*.72,y+.3,p-.15),at(ga*.72,Y-.2,q-.15),.25,'slat');}
      storey(inner,0,inner.length,y,Y,{seed:j+90});
      storey(side,0,side.length,y,Y,{seed:j*5+20,vents:j&&j<n?2.9:0});
      if(q>p){ // the two wedges between the leaning wall and the upright side walls
        const a=[low(0),high(0),at(0,y,q)], b=[low(ga),high(ga),at(ga,y,q)], c=uv('room5').slice(0,3), shift=(v,o)=>v.map(r=>r.map((w,e)=>w+at(o,0,0)[e]-at(0,0,0)[e]));
        face([a[0],a[2],a[1]].map((v,_,all)=>shift([v],.5)[0]),c); pane([a[0],a[2],a[1]],'glass'); face(shift(b,-.5),c); pane(b,'glass');
      }
    }
    for(let j=0;j<n;j++){const y=lift(j),Y=j===n-1?TR-.2:lift(j+1),d=lean(j+1);corner(W(0,D),W(0,d),W(ga,d),y,Y);corner(W(0,d),W(ga,d),W(ga,D),y,Y);} corner(W(ga,D),W(0,D),W(0,2.6),ground,TR-.2);
    rim([W(ga,D),W(0,D),W(0,2.6),W(ga,2.6)],TR);
  }
  // ---- bridge: bands of terracotta and white-blinded windows ------------------------------------------------------------
  const y0=lift(6)-1.25;
  for(const [s,rear] of [[wall(ga,2.4,gb,2.4),0],[wall(L,D,0,D),1]]) {
    const l=s.length;
    if(rear){foot(s);for(let j=0;j<6;j++)storey(s,0,l,lift(j),j===5?y0:lift(j+1),{seed:j+130,rails:2,sash:2.1});}
    for(let j=6;j<n-1;j++) {
      const y=j===6?y0:lift(j), m=lift(j)+1.55, Y=lift(j+1);
      tiled(s,0,l,y,m,0,'terracotta',12,2); s.cap(0,l,m,-.35,0,uv('trim')); s.cap(0,l,Y,0,-.35,uv('brown'));
      for(let a=0,i=0;a<l;a+=12,i++)put(s,a,Math.min(l,a+12),m,Y,-.35,'room'+floor(hash(j,i+rear*7)*8),0,(Math.min(l,a+12)-a)/12,.1,.72);
      pane([s.p(0,m,-.05),s.p(0,Y,-.05),s.p(l,Y,-.05),s.p(l,m,-.05)],'skin');
      detail(()=>{const e=round(l/1.38);for(let i=0;i<=e;i++)s.surface(Math.max(0,l*i/e-.035),Math.min(l,l*i/e+.035),m,Y,.02,uv('trim'));s.extrusion(0,l,m,m+.08,-.05,.05,uv('trim'));
        if(!rear)for(const i of [1,4,7]){const a=l*i/e,b=l*(i+1)/e,q=[s.p(a,m+.1,.5),s.p(a,m+.85,.05),s.p(b,m+.85,.05),s.p(b,m+.1,.5)];face(q,uv('vent'));face([...q].reverse(),uv('vent'));}});
    }
    tiled(s,0,l,lift(n-1),lift(n-1)+1.3,0,'terracotta',12,2);
    if(rear){storey(s,0,l,lift(n-1)+1.3,TR,{seed:150,rails:2});storey(s,0,L-gb,TR,TL,{seed:160});}
  }
  roof([W(gb,D),W(ga,D),W(ga,2.4),W(gb,2.4)],lift(n-1)+1,tops);
  face([W(ga,2.4),W(gb,2.4),W(gb,hall),W(ga,hall)].map(p=>up(p,y0)),uv('soffit'));

  // ---- the gate: a tall glass hall at the back, a deck, an escalator and the canopy ---------------------------------------
  {
    const s=wall(ga,hall,gb,hall), l=s.length, y1=lift(1), y2=lift(3); foot(s);
    storey(s,0,l,ground,y1,{room:'lobby',sash:2,rails:2,back:2}); storey(s,0,l,y1,y2-.9,{seed:7,sash:2,rails:3,back:2});
    s.extrusion(0,l,y2-.9,y2+.2,0,.35,uv('white')); for(let j=3;j<6;j++)storey(s,0,l,lift(j),j===5?y0:lift(j+1),{seed:j+9,sash:2.4,rails:2,back:2});
    s.extrusion(0,l,y1-.35,y1,0,hall-4.2,uv('concrete'),uv('deck'),uv('soffit'));
    detail(()=>{for(const h of [.5,1.05])s.extrusion(4.4,l,y1+h,y1+h+.06,hall-4.35,hall-4.25,uv('steel'));for(let a=4.4;a<l;a+=1.4)s.extrusion(a-.03,a+.03,y1,y1+1.05,hall-4.33,hall-4.27,uv('steel'));});
    // Escalator from the street at the left up to the deck at the right.
    const g=G(...W(gb-.8,2.6)), low=a=>up(W(gb-.8,a),g), high=a=>up(W(ga+2,a),y1-.1), t=uv('grate');
    for(const [a,b] of [[2.2,2.4],[3.6,3.8]]){ const q=[low(a),high(a)],r=[low(b),high(b)],h=(p,v)=>[p[0],p[1]+v,p[2]];
      const e=uv('steel'), sheet=(u,v,y,Y)=>[h(u,y),h(u,Y),h(v,Y),h(v,y)];
      for(const [u,v] of [[q[0],q[1]],[q[1],q[0]],[r[0],r[1]],[r[1],r[0]]]){face(sheet(u,v,-.7,.12),e);pane(sheet(u,v,.12,.95),'skin');}
      beam(h(q[0],.98).map((w,i)=>(w+h(r[0],.98)[i])/2),h(q[1],.98).map((w,i)=>(w+h(r[1],.98)[i])/2),.12,'black'); }
    for(let i=0;i<14;i++){const v=(a,m)=>low(a).map((p,e)=>p+(high(a)[e]-p)*m),p=v(2.4,i/14),q=v(3.6,i/14),r=v(3.6,(i+1)/14),o=v(2.4,(i+1)/14);r[1]=q[1]+.02;o[1]=p[1]+.02;face([p,q,r,o],t);const R=[...r],O=[...o];R[1]+=.36;O[1]+=.36;face([o,r,R,O],uv('grey'));}
    // Curved canopy: ribs of steel under clear glass, held by raking struts.
    const cy=(d)=>lift(1)+3+1.5*sin(PI*(d+5)/12.5), node=(a,d,o=0)=>up(W(a,d),cy(d)+o), ds=[-5,-2.5,0,2.5,5,7.5], a0=ga+.4, a1=gb+3.2, m=9;
    for(let i=0;i<=m;i++){const a=a0+(a1-a0)*i/m;for(let e=0;e<5;e++)beam(node(a,ds[e]),node(a,ds[e+1]),.16,'steel');}
    for(const d of ds)beam(node(a0,d,.12),node(a1,d,.12),.13,'steel');
    for(let e=0;e<5;e++)pane([node(a0,ds[e],.24),node(a0,ds[e+1],.24),node(a1,ds[e+1],.24),node(a1,ds[e],.24)],'skin');
    for(let e=0;e<5;e++)pane([node(a1,ds[e],.2),node(a1,ds[e+1],.2),node(a0,ds[e+1],.2),node(a0,ds[e],.2)],'skin');
    for(let i=0;i<5;i++){const a=a0+.8+(gb-a0-1.4)*i/4;beam(up(W(a,hall),lift(3)+.8),node(a,.4,.1),.16,'steel');beam(up(W(a,hall),lift(2)+3),node(a,3.6,.1),.11,'steel');}
    detail(()=>{for(let d=-3.75;d<7.5;d+=2.5)beam(node(a0,d,.1),node(a1,d,.1),.07,'steel');});
    for(const a of [a0+.2,a1-.3])beam(up(W(a,-3.6),G(...W(a,-3.6))-.5),node(a,-3.6),.3,'steel',8);
  }

  // ---- brown screens that stand off both side walls ------------------------------------------------------------------------
  const screen=(s,l,r,from,to)=>{
    const y=lift(from)-1.4, Y=lift(to)+1.2, p=1.3, q=1.75, posts=[l,l+(r-l)*.52,r-.9], c=uv('terracotta',0,.1,1,0);
    for(let j=from;j<=to;j++){const a=j===from?y:lift(j)-.75,b=j===to?Y:lift(j)+1.2;
      tiled(s,l,r,a,b,q,'terracotta',12,2);s.cap(l,r,b,p,q,uv('brown'));s.cap(l,r,a,q,p,uv('brown'));s.end(l,a,b,p,q,c);s.end(r,a,b,q,p,c);}
    for(const a of posts){s.surface(a,a+.9,y,Y,q-.01,c);s.end(a,y,Y,p,q,c);s.end(a+.9,y,Y,q,p,c);}
    const back=strip(s.p(r,0,p).filter((_,i)=>i!==1),s.p(l,0,p).filter((_,i)=>i!==1));
    for(let j=from;j<=to;j++)back.surface(0,r-l,j===from?y:lift(j)-.75,j===to?Y:lift(j)+1.2,0,uv('brown'));
    for(let j=from;j<=to;j++)for(let a=l+.4;a<r;a+=(r-l-.8)/4)beam(s.p(a,lift(j),0),s.p(a,lift(j),p),.2,'steel');
  };
  screen(wall(L,.9,L,D),4.2,25,4,9); screen(wall(0,D,0,0),2,22,2,8);

  // ---- roofs and forecourt -----------------------------------------------------------------------------------------------------
  for(const [a,b,d,e,y,h] of [[28,38,14,26,TL-.9,3.4],[15,23,12,22,lift(n-1)+1,2.6]]){const q=[W(b,e),W(a,e),W(a,d),W(b,d)];box(q,y,y+h,'concrete','deck');}
  const {paving,flag}=civicYard(k,G); paving(site.yard.map(p=>W(...p)),'granite');
  site.flags.forEach((p,i)=>flag(W(...p),['white','name','green'][i],12,'steel'));
  { const [a,d]=site.stone,y=G(...W(a,d)),q=[W(a+.7,d+.25),W(a-.7,d+.25),W(a-.7,d-.25),W(a+.7,d-.25)];box(q,y-.4,y+4.3,'white');
    const s=strip(q[2],q[3]);[...'성북구청'].forEach((c,i)=>write((m,h)=>s.p(s.length/2+width(c,.052)/2-m,h,.03),c,.052,y+3-i*.78,'black')); }
  site.beds.forEach(([a,b,d,e],i)=>{const q=[W(b,e),W(a,e),W(a,d),W(b,d)],y=G(...W((a+b)/2,(d+e)/2));box(q,y-.6,y+.35,'concrete','leaves');hedge(q,y+.33,.6,i*5+2);});
  const asset=await pack(k,()=>png({colours:256,dither:.6})), under=ground-4, rect=(a,b,d,e)=>[[b,e],[a,e],[a,d],[b,d]].map(p=>site.at(...p));
  return {asset,coll:[{pts:rect(gb,L,0,D),low:under,h:TL},{pts:rect(0,ga,0,D),low:under,h:TR},{pts:rect(ga,gb,2.4,D),low:y0,h:lift(n-1)+1},{pts:rect(ga,gb,hall,D),low:under,h:y0}]};
}
