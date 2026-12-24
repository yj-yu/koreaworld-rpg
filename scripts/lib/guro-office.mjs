// Guro-gu Office in fine detail: the white main building with its green glass and roof terrace, and the grey stone
// annex on the other side of the parking lot. The main outline is mapped, the annex is placed between the mapped
// parking lanes, and the shapes follow three photographs on Wikimedia Commons (looked at, never copied).
// Heights are counted by storeys on the photographs. Rear and side walls, planting and lit rooms are estimates. No emblem.
import { hash, pack } from './namsan-hotels.mjs';
import { pair, width } from './severance-towers.mjs';
import { civicKit } from './civic-detail.mjs';
import { civicYard } from './civic-yard.mjs';
import { heightAt } from '../bake-props.mjs';

const {floor,round,min,max,sin,cos,PI}=Math;

export async function guroOffice(site) {
  const k=civicKit(site,[['trim',[176,176,172]],['frame',[186,190,190]],['slat',[150,152,150]],['steel',[140,144,146]],['black',[38,42,46]],['white',[200,200,198]],
    ['name',[66,72,76],[226,226,220]],['green',[64,128,80]],['teal',[78,150,142],[12,20,19]],['pier',[112,116,120]],['bulb',[236,232,216],[255,236,200]],['bark',[116,84,64]]],{glass:0x8cc0c4,opacity:.4,lights:1.8});
  const {cell,uv,png,strip,roof,tiled,put,write,world,detail,pane,box,glassy,corner,hedge,drum,face}=k;
  const tiles=(tone,w,q)=>(u,v,i,j)=>pair(tone.map(c=>c*(i%w<.9||j%q<.9?.87:.96+.06*hash(floor(i/w),floor(j/q)+3))),[5,5,5]);
  cell('white1',252,516,248,104,tiles([184,184,180],24.8,14.8));           // main building, 12 m by 5 m
  cell('stone',0,608,248,104,tiles([158,154,147],24.8,14.8));             // annex
  cell('dark1',0,714,248,104,tiles([108,111,115],24.8,14.8));             // grey wing and porch
  cell('teal1',252,622,248,40,(u,v,i,j)=>pair([98,146,140].map(c=>c*(i%20.7<1.2||j<1.4?1.25:.9+.16*v+.06*hash(floor(i/20.7),5))),[12,20,19])); // green panels, 12 m by 2 m
  cell('pale1',378,664,124,60,(u,v,i,j)=>pair([158,176,170].map(c=>c*(i%20.7<1.2||j<1.4?1.1:.92+.12*v)),[8,10,10])); // the same panels, paler, on the top storeys
  cell('band1',252,726,248,60,(u,v,i,j)=>pair([86,136,146].map(c=>c*(.86+.22*hash(floor(i/33),floor(j/30)+2)+.1*v)),[8,14,15]));
  cell('solar',252,664,124,60,(u,v,i,j)=>pair(i%15.5<1||j%15<1?[128,136,146]:[44,58,82].map(c=>c*(.9+.2*hash(floor(i/15.5),floor(j/15)))),[4,5,8]));
  const s0=site.main, s1=site.annex, G=(x,z)=>heightAt(x,z)-site.dem, tops=uv('deck').slice(0,3), g=site.levels3.ground, Y=v=>g+v;
  const flat=(s,l,r,y,q,d=0,name='white1')=>{if(r-l>.02&&q-y>.02)tiled(s,l,r,y,q,d,name,12,5);};
  // One window: a hole in the wall with the room behind, a pane and its frame. The wall around it is drawn by the caller.
  function hole(s,a,b,y,q,{deep=.35,room='room'+floor(hash(round(a*3+s.dx*50),round(y))*8),bars=2,cross=.68,from=0,reveal='trim'}={}) {
    put(s,a,b,y,q,-deep,room,from,min(1,from+(b-a)/12),.1,.75); pane([s.p(a,y,-.1),s.p(a,q,-.1),s.p(b,q,-.1),s.p(b,y,-.1)],'glass');
    if(deep>.2)detail(()=>{s.cap(a,b,y,-deep,0,uv('trim')); s.cap(a,b,q,0,-deep,uv('grey')); s.end(a,y,q,0,-deep,uv(reveal)); s.end(b,y,q,-deep,0,uv(reveal));});
    detail(()=>{for(let i=0;i<=bars;i++){const c=a+(b-a)*i/bars;s.surface(max(a,c-.04),min(b,c+.04),y,q,-.05,uv('frame'));}for(const c of [y+.04,y+(q-y)*cross,q-.04])s.surface(a,b,c-.035,c+.035,-.045,uv('frame'));});
  }
  // Bays of windows between piers. sp: height of the panel under the window, q: head of the window.
  function bays(s,l,r,y,h,n,{pier=1.4,sp=1.2,head=2.95,panel='teal1',skin='white1',piers='',seed=0,bars=4,deep=.35}={}) {
    const w=(r-l)/n;
    for(let i=0;i<n;i++) {
      const a=l+i*w+pier/2,b=l+(i+1)*w-pier/2;
      flat(s,a,b,y,y+.3,0,skin); put(s,a,b,y+.3,y+sp,-.1,panel,0,min(1,(b-a)/(panel==='pale1'?6:12))); hole(s,a,b,y+sp,y+head,{bars,deep,from:hash(i,seed)*.5}); flat(s,a,b,y+head,y+h,0,skin);
      if(panel!=='teal1')continue; s.cap(a,b,y+.3,-.1,0,uv('trim'));
    }
    for(let i=0;i<=n;i++)flat(s,max(l,l+i*w-pier/2),min(r,l+i*w+pier/2),y,y+h,0,piers||skin);
  }
  const rim=(q,y,h=.9,skin='white1')=>{q.forEach((p,i)=>{const s=strip(p,q[(i+1)%4]);s.extrusion(0,s.length,y-.16,y,-.35,.08,uv('trim'));});roof(q,y-h,tops);const r=[...q].reverse();r.forEach((p,i)=>{const s=strip(p,r[(i+1)%4]);s.surface(0,s.length,y-h,y,.35,uv('grey'));});};

  // ==== main building: a from its north east end, d back from the front ================================================================
  {
    const W=(a,d)=>world(s0.at(a,d)), wall=(a,d,b,e)=>strip(W(a,d),W(b,e)), ring=(a,b,d,e)=>[W(b,e),W(a,e),W(a,d),W(b,d)];
    const L=s0.wide, D=s0.back, h=3.8, top=21, xa=10,xb=36,xc=76, f=wall(0,0,L,0);
    f.surface(0,xc,g-4,g,0,uv('concrete'));
    // North east part and the white grid: four wide bays with a green panel under each window.
    for(let j=1;j<5;j++){bays(f,0,xa,Y(j*h),h,2,{seed:j,panel:'white1',pier:1.6});bays(f,xa,xb,Y(j*h),h,4,{seed:j+9,pier:j===4?1.1:1.5,piers:j===4?'dark1':'',panel:j===4?'pale1':'teal1'});}
    bays(f,0,xa,g,h,2,{seed:20,panel:'white1',pier:1.6}); flat(f,0,xc,Y(5*h),Y(top));
    // Ground floor under the grid: dark stone, with the porch before it.
    const pa=13,pb=33; bays(f,xa,pa,g,h,1,{pier:.8,skin:'dark1',panel:'dark1',bars:2}); bays(f,pb,xb,g,h,1,{pier:.8,skin:'dark1',panel:'dark1',bars:2});
    glassy(f,pa,pb,g,h,{seed:5,rails:2,sash:1.6,room:'lobby',back:1.4});
    { const p=wall(pa,-5,pb,-5), e=wall(pb,-5,pb,0), w=wall(pa,0,pa,-5); for(const s of [p,e,w])flat(s,0,s.length,Y(3.4),Y(5),0,'dark1'); roof(ring(pa,pb,-5,0),Y(4.95),tops); p.cap(0,pb-pa,Y(3.4),0,-5,uv('soffit'));
      for(const a of [.5,6.8,13.2,19.5]){const s=p;s.extrusion(a-.4,a+.4,g-1,Y(3.4),-.9,-.1,uv('pier'));s.end(a+.4,g-1,Y(3.4),-.9,-.1,uv('pier'));}
      detail(()=>{for(const a of [3.6,10,16.4])for(const d of [1.5,3.6])p.cap(a-.16,a+.16,Y(3.385),-d,-d-.3,uv('bulb'));});
      const t='구로구청',K=.062,q=width(t,K); write((m,y)=>p.p(10+q/2-m,y,.05),t,K,Y(3.68),'name');
      for(let i=0;i<4;i++)box(ring(pa-1,pb+1,-5.6-.35*(3-i),-4.6),g-1.5,g-.5+.13*(i+1),'granite','granite'); box(ring(pa,pb,-4.6,0),g-1.5,g+.02,'granite','granite'); }
    // Glass front: windows and green panels in turn, divided by grey fins, with a white frame standing out before it.
    const n=6,w=(xc-xb)/n;
    for(let j=0;j<5;j++) {
const y=Y(j*h); for(let a=xb;a<xc;a+=10)put(f,a,a+10,y,y+1.35,-.05,j>2?'pale1':'teal1',0,j>2?1:.83);
      for(let i=0;i<4;i++)hole(f,xb+i*10,xb+(i+1)*10,y+1.35,y+h,{bars:6,cross:.45,from:.05+.1*hash(i,j),reveal:'grey'});
    }
    for(let i=0;i<=n;i++){const a=xb+i*w;f.extrusion(max(xb,a-.45),min(xc,a+.45),i===2||i===3?Y(3.75*h):g,Y(5*h),-.1,.3,uv('pier'));}
    { const a=43.4,b=57,y=Y(3.72*h),o=1.1; f.extrusion(a,a+.9,g-1,y,0,o,uv('white1',0,.07,1,0)); f.extrusion(b-.9,b,g-1,y,0,o,uv('white1',0,.07,1,0)); f.extrusion(a,b,y-.9,y,0,o+.01,uv('white1',0,1,.2,0));
      f.end(a+.9,g-1,y-.9,o,0,uv('trim')); f.end(b-.9,g-1,y-.9,0,o,uv('trim')); f.extrusion(a+.9,b-.9,y-1.7,y-.9,.02,.5,uv('teal1',0,1,.6,0)); }
    // Grey wing.
    const v=wall(xc,.6,L,.6), wl=L-xc; v.surface(0,wl,g-4,g,0,uv('concrete')); for(let j=0;j<5;j++)bays(v,0,wl,Y(j*h),h,5,{pier:1.2,panel:'white1',piers:'dark1',seed:j+40}); flat(v,0,wl,Y(5*h),Y(top-.6),.12,'dark1'); v.extrusion(0,wl,Y(5*h)-.1,Y(5*h),0,.2,uv('pier'));
    { const e=wall(xc,0,xc,.6); flat(e,0,.6,g-4,Y(top)); }
    // Ends and rear.
    for(const [s,m,t] of [[wall(L,.6,L,D),3,top-.6],[wall(L,D,0,D),17,top-.6],[wall(0,D,0,0),3,top]]){s.surface(0,s.length,g-4,g,0,uv('concrete'));for(let j=0;j<5;j++)bays(s,0,s.length,Y(j*h),h,m,{pier:2.2,panel:'white1',seed:j+60,bars:3,deep:.14});flat(s,0,s.length,Y(5*h),Y(t));}
    rim(ring(xc,L,.6,D),Y(top-.6)); rim(ring(0,xc,0,D),Y(top));
    // Roof storey set back behind a terrace, its thin roof on posts, the white block and the bent field of solar panels.
    const ra=19,rb=71; for(const [s,q] of [[wall(ra,4,rb,4),1],[wall(rb,4,rb,15),2],[wall(rb,15,ra,15),3]])glassy(s,0,s.length,Y(top-.9),4,{seed:q+70,rails:2,sash:2,back:.8});
    { const q=ring(ra-1,rb+3,-.4,16); q.forEach((p,i)=>{const s=strip(p,q[(i+1)%4]);s.extrusion(0,s.length,Y(top+3.1),Y(top+3.6),-.5,0,uv('white1',0,1,.12,0));}); roof(q,Y(top+3.58),tops); const s=wall(ra-1,-.4,rb+3,-.4); s.cap(0,s.length,Y(top+3.12),0,-4.4,uv('white')); const e=wall(rb+3,-.4,rb+3,16); e.cap(0,e.length,Y(top+3.12),0,-3,uv('white'));
      for(let a=ra+4;a<rb+2;a+=8){const [x,z]=W(a,.5);drum(x,z,Y(top-.9),Y(top+3.15),.17,.17,'trim','',6);}
      detail(()=>{for(let i=0;i<9;i++)s.cap(rb-ra-11+i*1.1,rb-ra-10.5+i*1.1,Y(top+3.1),-.9,-3.6,uv('bulb'));f.extrusion(0,xc,Y(top+.35),Y(top+.42),-.3,-.23,uv('steel'));}); }
    box(ring(5,ra,1.2,16),Y(top-.9),Y(top+5.4),'white1','deck');
    { const a=33,b=55,m=6,r=8.4,at=i=>[4.6+r-r*cos(i*PI*.42/m),Y(top+3.55)+3.4*sin(i*PI*.42/m)/sin(PI*.42)], s=wall(a,0,b,0), wd=b-a;
      for(let i=0;i<m;i++){const [d,y]=at(i),[e,q]=at(i+1);for(const [l,t] of [[0,wd/2],[wd/2,wd]])face([s.p(l,y,-d),s.p(l,q,-e),s.p(t,q,-e),s.p(t,y,-d)],uv('solar',0,1,1-i/m,1-(i+1)/m));}
      const [e,q]=at(m), c=wall(b,e,a,e); c.surface(0,wd,Y(top+3.5),q,0,uv('grey')); for(const [t,flip] of [[0,0],[wd,1]])for(let i=0;i<m;i++){const [d,y]=at(i),[u,z]=at(i+1),v4=[s.p(t,Y(top+3.5),-d),s.p(t,y,-d),s.p(t,z,-u),s.p(t,Y(top+3.5),-u)];face(flip?v4:v4.reverse(),uv('pier'));} }
  }
  // ==== annex: a from its end at the main building, d back from the wall to the parking lot ==============================================
  {
    const W=(a,d)=>world(s1.at(a,d)), wall=(a,d,b,e)=>strip(W(a,d),W(b,e)), ring=(a,b,d,e)=>[W(b,e),W(a,e),W(a,d),W(b,d)];
    const L=s1.wide, D=s1.back, y2=4.4,y3=8.4,y4=25.8,y5=27.4,y6=29.8,top=32, f=wall(0,0,L,0), T=1.5;
    const st=(s,a,b,y,q,d=0)=>flat(s,a,b,Y(y),Y(q),d,'stone'), dk=(s,a,b,y,q,d=0)=>flat(s,a,b,Y(y),Y(q),d,'dark1');
    // Ground floor of dark stone with shop glass, a flat slab over it, and one storey of glass.
    f.surface(0,L,g-4,g,.3,uv('concrete')); dk(f,0,L,3.1,y2,.3); for(const [a,b,shop] of [[1.5,8,1],[9.5,17,1],[19,28,0],[30,41,1]])if(shop)hole(f,a,b,Y(.5),Y(3.1),{bars:4,room:'lobby',deep:.9});else glassy(f,a,b,g,3.1,{rails:2,sash:1.5,room:'lobby',back:1.2});
    for(const [a,b] of [[0,1.5],[8,9.5],[17,19],[28,30],[41,L]])dk(f,a,b,0,3.1,.3); for(const [a,b] of [[1.5,8],[9.5,17],[30,41]])dk(f,a,b,0,.5,.3);
    f.extrusion(1,29,Y(y2-.55),Y(y2),0,2.4,uv('pier')); f.cap(0,L,Y(y2),0,.3,uv('trim'));
    // The glass wall behind everything, from column to column.
    glassy(f,T,L-T,Y(y2),y3-y2,{seed:3,rails:3,sash:1.6,back:.8});
    for(const [a,b] of [[T,5.2],[L-5.2,L-T]])for(let j=0;j<5;j++)glassy(f,a,b,Y(y3+j*(y5-y3)/5),(y5-y3)/5,{seed:j+round(a),rails:3,sash:1.2,back:.7});
    glassy(f,T,L-T,Y(y5),y6-y5,{seed:9,rails:2,sash:1.6,back:.6}); for(let a=T;a<L-T-.1;a+=(L-2*T)/3)put(f,a,a+(L-2*T)/3,Y(y5),Y(y6),.02,'band1');
    detail(()=>{for(let a=T;a<L-T+.1;a+=(L-2*T)/26)f.surface(a-.035,a+.035,Y(y5),Y(y6),.05,uv('frame'));f.surface(T,L-T,Y(y5+1.1),Y(y5+1.17),.05,uv('frame'));});
    // Frame of columns and a long beam, open to the sky above the roof garden.
    for(const [a,b] of [[0,T],[L-T,L]]){f.extrusion(a,b,Y(y2),Y(top),-1.4,.45,uv('white1',0,.12,1,0));} f.extrusion(T,L-T,Y(top-1.1),Y(top),-1.4,.45,uv('white1',0,1,.22,0));
    for(const a of [9,18.5,28,36]){f.extrusion(a-.35,a+.35,Y(y6),Y(top-1.1),-1.1,-.4,uv('trim'));f.end(a+.35,Y(y6),Y(top-1.1),-1.1,-.4,uv('trim'));}
    // Stone panel before the glass: twelve columns of windows, a grey plate under each, and a big opening in the middle.
    const pa=5.2,pb=L-5.2,o=.95,m=12,w=(pb-pa)/m,q=(y4-1.2-y3)/4;
    const hidden=(i,j)=>(j===1||j===2)&&i>=5&&i<=9;          // i counts from the right
    for(let j=0;j<4;j++)for(let i=0;i<m;i++) {
      if(hidden(i,j))continue;
      const a=pa+i*w,b=a+w,c=(a+b)/2,y=y3+.35+j*q,e=.56,v=y+1.35,u=y+3.2;
      st(f,a,c-e,y,y+q,o);st(f,c+e,b,y,y+q,o);st(f,c-e,c+e,u,y+q,o);st(f,c-e,c+e,y,v,o);
      put(f,c-e,c+e,Y(v),Y(u),o-.28,'room'+floor(hash(i,j+7)*8),.1,.2,.1,.75); pane([f.p(c-e,Y(v),o-.12),f.p(c-e,Y(u),o-.12),f.p(c+e,Y(u),o-.12),f.p(c+e,Y(v),o-.12)],'glass');
      f.surface(c-e,c+e,Y(y+.45),Y(v-.08),o+.03,uv('pier'));
      detail(()=>{f.cap(c-e,c+e,Y(v),o-.28,o,uv('trim'));f.end(c-e,Y(v),Y(u),o,o-.28,uv('trim'));f.end(c+e,Y(v),Y(u),o-.28,o,uv('trim'));f.cap(c-e,c+e,Y(u),o,o-.28,uv('grey'));
        for(const z of [Y(v)+.04,Y(v+.62),Y(u)-.04])f.surface(c-e,c+e,z-.04,z+.04,o-.05,uv('white'));for(const z of [c-e+.04,c+e-.04])f.surface(z-.04,z+.04,Y(v),Y(u),o-.05,uv('white'));f.surface(c-.03,c+.03,Y(v),Y(v+.62),o-.05,uv('white'));});
    }
    st(f,pa,pb,y3-.35,y3+.35,o); st(f,pa,pb,y3+.35+4*q,y4,o); f.cap(pa,pb,Y(y3-.35),o,0,uv('soffit')); f.cap(pa,pb,Y(y4),-2.6,o,uv('deck')); f.end(pa,Y(y3-.35),Y(y4),o,0,uv('stone',0,.08,1,0)); f.end(pb,Y(y3-.35),Y(y4),0,o,uv('stone',0,.08,1,0));
    { const a=pa+5*w,b=pa+10*w,y=y3+.35+q,e=y+2*q,c=a+1.9*w, s=wall(a,1.2,b,1.2); for(let j=0;j<2;j++)glassy(s,0,b-a,Y(y+j*q),q,{seed:j+30,rails:3,sash:1.4,back:.6});
      f.cap(a,b,Y(e),o,-1.2,uv('soffit')); f.cap(a,b,Y(y),-1.2,o,uv('deck')); f.end(a,Y(y),Y(e),o,-1.2,uv('stone',0,.18,1,0)); f.end(b,Y(y),Y(e),-1.2,o,uv('stone',0,.18,1,0));
      f.extrusion(c-.35,c+.35,Y(y),Y(e),o-.75,o-.05,uv('trim')); f.end(c+.35,Y(y),Y(e),o-.75,o-.05,uv('trim'));
      detail(()=>{f.extrusion(a,b,Y(y+1.1),Y(y+1.17),o-.3,o-.22,uv('steel'));for(let z=a+.2;z<b;z+=.42)f.surface(z,z+.05,Y(y),Y(y+1.1),o-.25,uv('steel'));}); }
    // Loggia between the panel and the glass above it.
    { const s=wall(pa,2.6,pb,2.6); glassy(s,0,s.length,Y(y4),y5-y4,{seed:44,rails:1,sash:2,back:.6}); f.cap(pa,pb,Y(y5),0,-2.6,uv('soffit')); for(let i=1;i<4;i++){const a=pa+(pb-pa)*i/4;f.extrusion(a-.3,a+.3,Y(y4),Y(y5),-.6,0,uv('trim'));}
      detail(()=>{f.extrusion(pa,pb,Y(y4+.9),Y(y4+.96),o-.2,o-.13,uv('white'));for(let a=pa;a<=pb+.01;a+=(pb-pa)/24)f.surface(a-.03,a+.03,Y(y4),Y(y4+.9),o-.15,uv('white'));}); }
    // End wall to the street: stone, two upright slots of glass and a tall slab that carries the name.
    const e=wall(L,0,L,D); e.surface(0,D,g-4,g,0,uv('concrete')); const slot=(a,b)=>{for(let j=0;j<7;j++)glassy(e,a,b,Y(.6+j*4.1),4.1,{seed:j+round(a)*5,rails:3,sash:1.1,back:.6});dk(e,a,b,0,.6);st(e,a,b,29.3,30);};
    st(e,0,2,0,top-.1); slot(2,2.8); st(e,2.8,6.4,0,top+.6,.3); e.extrusion(2.8,6.4,g,Y(top+.6),0,.3,uv('stone',0,.3,1,0)); st(e,2.8,6.4,0,top+.6,.31); slot(6.4,7.6); st(e,7.6,D-1.2,0,30); slot(D-1.2,D);
    { const K=.115; [...'구로구청'].forEach((c,i)=>{const t=width(c,K);write((m,y)=>e.p(4.6+t/2-m,y,.36),c,K,Y(24.4-i*2.5),'name');}); }
    // Other walls.
    for(const [s,n] of [[wall(L,D,0,D),12],[wall(0,D,0,0),3]]){s.surface(0,s.length,g-4,g,0,uv('concrete'));for(let j=0;j<8;j++)bays(s,0,s.length,Y(j*3.75),3.75,n,{pier:2.2,skin:'stone',panel:'stone',seed:j+90,bars:2,deep:.14});}
    corner(W(L,D-2),W(L,D),W(L-2,D),g,Y(30),.5);
    { const q=ring(0,L,1.4,D); roof(ring(0,L,0,D),Y(y6),tops); for(const i of [0,1,3]){const s=strip(q[i],q[(i+1)%4]);s.surface(0,s.length,Y(y6),Y(30.2),0,uv('trim'));} const r=[...q].reverse(); r.forEach((p,i)=>{if(i===1)return;const s=strip(p,r[(i+1)%4]);s.surface(0,s.length,Y(y6),Y(30.2),.3,uv('grey'));}); }
    box(ring(8,20,5,D-.6),Y(y6-.1),Y(34.6),'stone','deck'); hedge(ring(24,L-3,2,5),Y(y6),1.1,5); hedge(ring(24,33,7,10),Y(y6),.9,8,'flowers'); hedge(ring(35,L-3,7,10),Y(y6),1.4,11); hedge(ring(2,7,2,4.4),Y(y6),1,14);
  }
  // ==== forecourt =======================================================================================================================
  const W=(a,d)=>world(s0.at(a,d)), ring=(a,b,d,e)=>[W(b,e),W(a,e),W(a,d),W(b,d)], {paving,lawn,flag,pine}=civicYard(k,G);
  paving(site.yard.map(p=>W(...p)),'granite'); site.flags.forEach((p,i)=>flag(W(...p),['green','white','name'][i],10,'steel'));
  site.beds.forEach(([a,b,d,e],i)=>{const n=max(1,round((b-a)/4));for(let v=0;v<n;v++){const q=ring(a+(b-a)*v/n,a+(b-a)*(v+1)/n,d,e),ys=q.map(p=>G(...p));hedge(q,min(...ys)-.2,max(...ys)-min(...ys)+.8,i*5+v+2,i===1?'flowers':'leaves');}});
  site.pines.forEach((p,n)=>pine(W(...p),p[2],n+3)); site.lawns.forEach(q=>lawn(W,q));
  const asset=await pack(k,()=>png({colours:256,dither:.6})), under=g-5, rect=(s,a,b,d,e)=>[[b,e],[a,e],[a,d],[b,d]].map(p=>s.at(...p)), m=(...q)=>rect(s0,...q);
  return {asset,coll:[{pts:m(0,s0.wide,0,s0.back),low:under,h:Y(20.2)},{pts:m(19,71,4,15),low:Y(20),h:Y(24.6)},{pts:m(5,19,1.2,16),low:Y(20),h:Y(26.4)},{pts:m(13,33,-5,0),low:Y(3.4),h:Y(5)},
    {pts:rect(s1,0,s1.wide,0,s1.back),low:under,h:Y(30)},{pts:rect(s1,8,20,5,s1.back-.6),low:Y(29.7),h:Y(34.6)}]};
}
