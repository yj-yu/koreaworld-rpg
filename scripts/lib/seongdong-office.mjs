// Seongdong-gu Office in fine detail. The outline is mapped, the tower is placed by its roof on open satellite imagery
// (10 m pixels), and the shape follows one photograph of the street side on Wikimedia Commons (looked at, never
// copied): a tower of green glass with a row of small sashes at every floor, a notch with a round column at its foot,
// the pale stone podium with its deep glass entrance, a glass corner and the low wing behind.
// Heights of the low parts, the rear, the side walls, planting and lit rooms are estimates. No emblem.
import { hash, pack } from './namsan-hotels.mjs';
import { pair, width } from './severance-towers.mjs';
import { civicKit } from './civic-detail.mjs';
import { civicYard } from './civic-yard.mjs';
import { heightAt } from '../bake-props.mjs';

const {floor,round,min,max}=Math;

export async function seongdongOffice(site) {
  const k=civicKit(site,[['trim',[164,166,158]],['frame',[120,138,132]],['slat',[172,180,176]],['steel',[150,154,154]],['black',[34,40,40]],['white',[204,206,202]],
    ['name',[86,90,92],[206,214,210]],['green',[64,128,80]],['sash',[82,122,111],[16,20,18]],['flap',[104,148,136],[24,28,25]],['board',[206,210,200],[150,154,140]]],{glass:0x8ecdb2,opacity:.42,lights:1.9});
  const {cell,uv,png,strip,roof,put,tiled,write,world,detail,pane,box,glassy,corner,hedge,drum}=k;
  // Pale warm stone, 12 m by 5 m.
  cell('stone',252,516,248,104,(u,v,i,j)=>pair([174,163,147].map(c=>c*(i%24.8<.9||j%14.8<.9?.85:.95+.08*hash(floor(i/24.8),floor(j/14.8)+3))),[5,5,5]));
  const {ground,podium,top,wing,floors:n}=site.levels3, {wide:L,back:D,tower:[ta,tb,td,te],wing:[wa,wb,we]}=site;
  const G=(x,z)=>heightAt(x,z)-site.dem, W=(a,d)=>world(site.at(a,d)), wall=(a,d,b,e)=>strip(W(a,d),W(b,e)), tops=uv('deck').slice(0,3), h=(top-2.2-podium)/n;
  const foot=(s,y=ground)=>s.surface(0,s.length,ground-5,y,0,uv('concrete')), stone=(s,l,r,y,Y,d=0)=>{if(r-l>.02&&Y-y>.02)tiled(s,l,r,y,Y,d,'stone',12,5);};
  const ring=(a,b,d,e)=>[W(b,e),W(a,e),W(a,d),W(b,d)];
  const rim=(q,Y)=>{q.forEach((p,i)=>{const s=strip(p,q[(i+1)%4]);s.extrusion(0,s.length,Y-.25,Y,-.35,.1,uv('trim'));});roof(q,Y-.9,tops);const r=[...q].reverse();r.forEach((p,i)=>{const s=strip(p,r[(i+1)%4]);s.surface(0,s.length,Y-.9,Y,.35,uv('grey'));});};
  // One storey of the tower: tall panes, above them a dark band of small sashes that tilt open.
  function storey(s,l,r,y,Y,seed) {
    const m=y+(Y-y)*.7, e=max(1,round((r-l)/1.38)), w=(r-l)/e;
    glassy(s,l,r,y,Y-y,{seed,rails:1,sash:1.38,deep:.1,back:.6});
    s.surface(l,r,m,Y-.07,.015,uv('sash'));
    detail(()=>{
      s.extrusion(l,r,m-.04,m+.05,0,.09,uv('slat'));
      for(let i=0;i<e;i++) {
        const a=l+i*w+.09,b=l+(i+1)*w-.09,q=m+.1,Q=Y-.14,o=hash(i+seed,floor(y))>.93?.42:.05;
        k.face([s.p(a,q,o),s.p(a,Q,.05),s.p(b,Q,.05),s.p(b,q,o)],uv('flap'));
        s.surface(a,b,q,q+.05,o+.02,uv('slat'));
      }
    });
  }
  // ---- tower ----------------------------------------------------------------------------------------------------------------------
  const cut=tb-4.6, step=1.1, nl=cut-3.3;                       // the strip on the left stands back, the notch lies beside it
  for(let j=0;j<n;j++) {
    const y=podium+j*h, Y=y+h, low=j<2;
    const f=wall(ta,td,cut,td); storey(f,0,low?nl-ta:f.length,y,Y,j*7);
    storey(wall(cut,td+step,tb,td+step),0,tb-cut,y,Y,j*7+3);
    const e=wall(cut,td,cut,td+step); if(!low)storey(e,0,e.length,y,Y,j*7+5);
    for(const [s,seed] of [[wall(tb,td+step,tb,te),1],[wall(tb,te,ta,te),2],[wall(ta,te,ta,td),4]])storey(s,0,s.length,y,Y,j*7+seed*11);
  }
  { // notch: two storeys deep cut with a round stone column and a soffit
    const Y=podium+2*h, back=wall(nl,td+3.4,cut,td+3.4), a=wall(nl,td,nl,td+3.4), b=wall(cut,td+3.4,cut,td), s=wall(nl,td,cut,td);
    for(let j=0;j<2;j++)glassy(back,0,back.length,podium+j*h,h,{seed:j+60,rails:2,sash:1.1});
    glassy(a,0,a.length,podium,2*h,{seed:62,rails:4,sash:1.1}); glassy(b,0,b.length,podium,2*h,{seed:63,rails:4,sash:1.1});
    s.cap(0,s.length,Y,.35,-3.4,uv('soffit')); s.extrusion(-.3,s.length+.1,Y-.1,Y+.35,-.1,.4,uv('trim'));
    const [cx,cz]=W((nl+cut)/2+.2,td+.9); drum(cx,cz,podium-.5,Y,.55,.55,'stone','',14);
    s.extrusion(0,s.length,podium+h-.5,podium+h+.4,-2.4,-1.9,uv('trim'));
  }
  { // blank head with the plant floor behind, then the roof
    const y=podium+n*h, parts=[wall(ta,td,cut,td),wall(cut,td+step,tb,td+step),wall(cut,td,cut,td+step),wall(tb,td+step,tb,te),wall(tb,te,ta,te),wall(ta,te,ta,td)];
    parts.forEach((s,i)=>{glassy(s,0,s.length,y,top-y,{seed:i+90,rails:2,sash:1.38,back:.3});});
    rim(ring(ta,tb,td+step,te),top); roof([W(cut,td+step),W(ta,td+step),W(ta,td),W(cut,td)],top-.05,tops);
    box(ring(ta+5,tb-6,td+8,te-7),top-1,top+3.2,'stone','deck');
  }
  { const q=[W(tb,te),W(ta,te),W(ta,td),W(cut,td),W(cut,td+step),W(tb,td+step)]; for(const i of [0,1,2,3,5])corner(q[(i+5)%6],q[i],q[(i+1)%6],podium,top-.3); }
  // ---- podium ---------------------------------------------------------------------------------------------------------------------
  {
    const c=L-4.2, s=wall(0,0,c,0), l=s.length, p=ground+9.6, el=1.2, er=c-9.6, dq=-3.2;   // stone front, its opening from el to er
    foot(s); stone(s,0,l,p,podium-.3); stone(s,0,el,ground,p); stone(s,er,l,ground,p);
    s.cap(el,er,p,0,dq,uv('soffit')); s.end(el,ground,p,0,dq,uv('stone',0,.2,1,0)); s.end(er,ground,p,dq,0,uv('stone',0,.2,1,0)); s.cap(el,er,ground,dq,0,uv('deck'));
    for(const [y,Y,room,rails] of [[ground,ground+3.6,'lobby',2],[ground+3.6,ground+6.6,'room',2],[ground+6.6,p,'room',2]]) {
      const b=wall(el,-dq,er,-dq); glassy(b,0,b.length,y,Y-y,{seed:round(y)+5,rails,sash:1.5,room,back:1.2});
    }
    for(let a=el+3.6;a<er-1;a+=3.9)s.extrusion(a-.28,a+.28,ground,p,dq+.1,dq+.75,uv('trim'));
    s.extrusion(el-.2,er+.2,p-.05,p+.35,0,.5,uv('trim'));
    // Doors with a flat canopy of glass and steel.
    s.extrusion(el+4.6,el+10.6,ground+3.2,ground+3.5,dq,.9,uv('steel')); detail(()=>{for(let a=el+4.8;a<=el+10.5;a+=1.4)s.extrusion(a-.05,a+.05,ground,ground+3.2,dq+.05,dq+.2,uv('steel'));});
    // White board over the entrance, left empty, and the name on the stone beside it.
    s.extrusion(1.4,14.6,podium-5.4,podium-1.3,.04,.3,uv('trim')); s.surface(1.6,14.4,podium-5.2,podium-1.5,.32,uv('board'));
    const text='성동구청',K=.082,w=width(text,K); write((m,y)=>s.p(17.2+w-m,y,.12),text,K,podium-4.2,'name');
    // A side door under a small slab.
    s.extrusion(l-3.4,l-.4,ground+3.4,ground+3.8,0,1.6,uv('trim')); put(s,l-2.8,l-1,ground,ground+2.9,.03,'lobby',.1,.25,.3,1);
    // Glass corner on the left, a little behind the stone.
    const g=wall(c,.7,L,.7), e=wall(L,.7,L,D), b=wall(c,0,c,.7);
    stone(b,0,b.length,ground-1,podium-.3); foot(g); foot(e);
    const m=4,q=(podium-1.2-ground)/m;
    for(let j=0;j<m;j++){glassy(g,0,g.length,ground+j*q,q,{seed:j+20,rails:2,sash:2,room:j?'room':'lobby',back:1});glassy(e,0,9,ground+j*q,q,{seed:j+30,rails:2,sash:2,room:j?'room':'lobby',back:1});}
    corner(W(c,.7),W(L,.7),W(L,D),ground,podium-1.2,1);
    // Far wall of the podium: stone with ribbon windows. The strip runs from the street to the rear, seen from the north.
    bands(e,9,e.length,ground,podium-1.2,4,40);
    for(const s2 of [g,e])s2.extrusion(0,s2.length,podium-1.2,podium-.3,-.3,.12,uv('stone',0,1,.2,0));
    const r=wall(0,D,0,0); foot(r); bands(r,0,r.length,ground,podium-.3,4,50);
    rim(ring(0,L,.7,D),podium); roof([W(c,.7),W(0,.7),W(0,0),W(c,0)],podium-.28,tops);
  }
  // Stone wall with ribbons of windows set into it.
  function bands(s,l,r,y,Y,m,seed) {
    const q=(Y-y)/m;
    for(let j=0;j<m;j++) {
      const a=y+j*q,b=a+1.25,c=a+q-.75; stone(s,l,r,a,b); stone(s,l,r,c,a+q);
      for(const [e,f] of [[l,min(r,l+.9)],[max(l,r-.9),r]])stone(s,e,f,b,c);
      const e=l+.9,f=r-.9; for(let t=e,i=0;t<f-.02;t+=12,i++)put(s,t,min(f,t+12),b,c,-.35,'room'+floor(hash(seed+i,j)*8),0,(min(f,t+12)-t)/12,.08,.7);
      s.cap(e,f,b,-.35,0,uv('trim')); s.cap(e,f,c,0,-.35,uv('grey')); pane([s.p(e,b,-.1),s.p(e,c,-.1),s.p(f,c,-.1),s.p(f,b,-.1)],'glass');
      detail(()=>{const o=round((f-e)/1.6);for(let i=0;i<=o;i++){const t=e+(f-e)*i/o;s.surface(max(e,t-.04),min(f,t+.04),b,c,-.04,uv('frame'));}s.surface(e,f,c-.62,c-.56,-.04,uv('frame'));});
    }
  }
  // ---- low wing behind ------------------------------------------------------------------------------------------------------------
  {
    for(const [s,seed] of [[wall(wa,D,0,D),1],[wall(L,D,wb,D),2],[wall(wb,D,wb,we),3],[wall(wb,we,wa,we),4],[wall(wa,we,wa,D),5]]){foot(s,ground-1.2);bands(s,0,s.length,ground-1.2,wing-.5,4,seed*9+100);s.surface(0,s.length,wing-.5,wing-.2,0,uv('trim'));}
    rim(ring(wa,wb,D,we),wing);
    // Leaning sheet of glass between the podium and the wing.
    const a=wall(-2.6,D-3.4,0,D-3.4); foot(a); for(let j=0;j<4;j++)glassy(a,0,a.length,ground+j*(podium-1-ground)/4,(podium-1-ground)/4,{seed:j+70,rails:2,sash:1.3});
    const b=wall(-2.6,D,-2.6,D-3.4); foot(b); for(let j=0;j<4;j++)glassy(b,0,b.length,ground+j*(podium-1-ground)/4,(podium-1-ground)/4,{seed:j+74,rails:2,sash:1.7}); roof(ring(-2.6,0,D-3.4,D),podium-1,tops);
  }
  // ---- forecourt --------------------------------------------------------------------------------------------------------------------
  const {paving,flag}=civicYard(k,G); paving(site.yard.map(p=>W(...p)),'granite');
  site.flags.forEach((p,i)=>flag(W(...p),['white','name','green'][i],10,'steel'));
  site.beds.forEach(([a,b,d,e],i)=>{const q=ring(a,b,d,e),ys=q.map(p=>G(...p));box(q,min(...ys)-.5,max(...ys)+.35,'stone','leaves');hedge(q,max(...ys)+.33,.65,i*5+2,i%2?'flowers':'leaves');});
  { const [a,d]=site.stone,q=ring(a-.9,a+.9,d-.2,d+.2),y=G(...W(a,d));box(q,y-.4,y+4.6,'slat');detail(()=>{for(let i=0;i<9;i++){const [x,z]=W(a-.8+i*.2,d-.28);drum(x,z,y+2.4,y+4.9,.07,.07,'steel','steel',6);}});
    const s=strip(q[2],q[3]),t='성동구청',K=.024; write((m,v)=>s.p(s.length/2+width(t,K)/2-m,v,.03),t,K,y+1.5,'black'); }
  const asset=await pack(k,()=>png({colours:256,dither:.6})), under=ground-5, rect=(a,b,d,e)=>[[b,e],[a,e],[a,d],[b,d]].map(p=>site.at(...p));
  return {asset,coll:[{pts:rect(ta,tb,td,te),low:under,h:top},{pts:rect(0,L,3.2,D),low:under,h:podium},{pts:rect(0,L,0,3.2),low:ground+9.6,h:podium},{pts:rect(L-13.8,L,0,3.2),low:under,h:podium},{pts:rect(wa,wb,D,we),low:under,h:wing}]};
}
