// Main chapel of Youngnak Presbyterian Church in Jeo-dong, begun in 1949, first
// used in June 1950, widened to a cross in 1978, roof and tower repaired in 2001.
// Sources: OpenStreetMap (cross plan, porch, three entrances, the path that
// ends at the middle of the east end), the lot outline, the building pages of
// the church (dates, stone, cross plan) and one photograph on the Korean
// Wikipedia. The front looks east: the photograph shows the Mission Chapel
// behind the south side of the tower. A camera was fitted to that picture with
// the width of the lot as its scale, and every height and width of the front,
// tower, spire, porch, broad steps and the start of the north arm was read
// through it (error about 0.3 m on the front, more further back).
// Estimates, seen on no photograph: the south, west and north sides, all
// windows of the arms but one, their doors, the west rooms, the roof planes
// behind the front gable, the door leaves and the lit windows.
import { ShapeUtils, Vector2 } from 'three';
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { farBlock, fix } from './shared.mjs';
import { masonry } from './masonry.mjs';

const {floor,min,max,cos,sin,abs,hypot,PI,sqrt,acos}=Math;
// u runs from the south to the north corner of the east front, v out to the
// forecourt. Heights count from the foot of the piers.
const P=(u,v)=>[990+v,289.6-u];
const rect=(u,v,a,b)=>[P(a,b),P(u,b),P(u,v),P(a,v)];
const G=51, FLOOR=-.5, YARD=-2.5;
const W=20.7, C=12.7, T=3.1, TH=2.65, TV=-2.65;                 // front, axis of the gable, axis and half width of the tower
const EAVE=18, RIDGE=25.3, NU=10.35, WV=-22.1, NR=10, WR=9.1;   // cross roof: ridge lines and runs
const N0=.85, N1=19.85, A0=-13.5, A1=-30.7, S_END=-14.2, N_END=35.2, WEST=-35;
const LAND=7, TREAD=.33, RISE=(FLOOR-YARD)/13;

export function place(heightAt) {
  const [x,z]=P(NU,-14), g=heightAt(x,z), pin=P(C,0);
  return {
    id:'youngnak-church',near:800,name:'영락교회',english:'Youngnak Presbyterian Church',gu:'중구',x,z,h:fix(G+44.4-g),r:33,
    base:fix(G-g),
    tile:'1_0',
    parcels:[{index:309,was:7,h:6.5,tint:[112,110,105],at:P(NU,WV),
      pts:rect(4,-32,17,-12).map(p=>p.map(fix)).reverse(),key:'3a1651386b503f6fbf7883847695b37834d0cddeaaca451a9025bec9fc4d9937'}],
    bare:[['1_0',[309]]],
    pins:[{x:fix(pin[0]),z:fix(pin[1]),h:44,name:'영락교회',english:'Youngnak Presbyterian Church'}],
  };
}

export async function build(site) {
  const k=kit(site,[['dress',[150,147,140]],['dress2',[141,138,131]],['shade',[92,90,86]],['brown',[62,52,48]],['leadc',[70,74,82]],['white',[172,171,166],[120,102,72]]],.88,256);
  const {cell,png,box,put,detail,face}=k, {x,z,base:B}=site;
  // Plain colours take one point of their cell, so that neighbours share corners.
  const plain=new Set(['dress','dress2','shade','brown','leadc','white','dark']);
  const uv=(name,...a)=>{const c=k.uv(name,...a);if(!plain.has(name)||a.length)return c;const o=[0,1].map(i=>(c[0][i]+c[2][i])/2);return c.map(()=>o);};
  const m=masonry({...k,uv},P,B), {at,dir,side,plane,sheet,flat,cap,block}=m;

  // Squared granite in broken courses with a rough face, 4 by 4 m.
  const N=240, bands=10, bh=N/bands;         // the drawing runs on for 4 pixels past each seam
  const rowsOf=Array.from({length:bands},(_,b)=>{
    const list=[]; let a=0;
    while(a<N){ let w=17+floor(hash(b*7+a,3)*30); if(N-a-w<16)w=N-a;
      const cut=hash(a+b*31,9), q=cut<.4?0:cut<.7?11:cut<.85?9:14; list.push([a,w,q]); a+=w; }
    return {list,shift:floor(hash(b,77)*N)};
  });
  cell('stone',0,0,252,252,(u,v,I,J)=>{
    const i=(I+N-4)%N, j=(J+N-4)%N, b=floor(j/bh), {list,shift}=rowsOf[b], X=(i+shift)%N, Y=floor(j-b*bh), [a,w,q]=list.find(([a,w])=>X<a+w);
    let l=X-a, W0=w, t=Y, H=bh, id=a*3+b*101;
    if(q){ if(Y<q)H=q; else {t=Y-q;H=bh-q;id+=57;} if(w>30){const half=floor(w*(.35+.3*hash(id,5)));if(l<half)W0=half;else{l-=half;W0=w-half;id+=23;}} }
    const joint=l<1||t<1, h=hash(id,1);
    const tone=h>.95?[136,127,118]:h<.06?[110,109,106]:mix([118,117,113],[135,133,127],hash(id,2));
    const edge=l===1||t===1?1.09:l>=W0-2||t>=H-2?.88:1, lump=.95+.1*hash((i>>2)+id,j>>2);
    return pair(joint?[88,86,83]:tone.map(c=>c*edge*lump*(.96+.08*hash(i,j))),[4,4,4]);
  });
  // Rolled clay tiles, 4 by 4 m in rolls and rows of 0.4 m, as wide as they look on the photograph.
  cell('tile',254,0,92,92,(u,v,I,J)=>{
    const i=(I+76)%80, j=(J+76)%80, f=(i%8)/8, row=floor(j/8), roll=f<.55?sin((f+.06)/.61*PI):-.35, t=j%8;
    const tone=mix([80,57,53],[104,77,71],hash(floor(i/8),row));
    return pair(tone.map(c=>c*(.8+.42*roll)*(t===7?.55:t===0?1.12:1)),[4,3,3]);
  });
  cell('gran',254,94,60,60,(u,v,i,j)=>pair([149,146,139].map(c=>c*(.93+.1*hash(i,j)+.05*hash(i>>3,j>>3))),[4,4,4]));
  // Dressed blocks of a jamb, seven high.
  cell('quoin',316,94,30,60,(u,v,i,j)=>pair((j%8===0?[104,101,96]:mix([139,136,129],[153,150,143],hash(floor(j/8),4))).map(c=>c*(.96+.07*hash(i,j))),[4,4,4]));
  // Dark sheets of the spire in rows of 0.3 m, 2.4 m square.
  cell('slate',254,156,60,60,(u,v,i,j)=>{const r=floor(j/7), e=(i+r%2*9)%19;
    return pair([66,71,82].map(c=>c*(j%7===6?.66:j%7===0?1.14:e===0?.82:.95+.1*hash(floor((i+r%2*9)/19),r))),[3,3,4]);});
  // Leaded light, 1.6 by 5.6 m, small panes.
  cell('glass',348,0,44,124,(u,v,i,j)=>{
    const bar=i%6===0||j%6===0, q=hash(floor(i/6),floor(j/6));
    return pair(bar?[34,37,42]:mix([84,98,118],[44,54,68],min(1,v+.25*q)),bar?[26,20,14]:mix([202,160,104],[150,104,62],.25+.5*q+.2*v));
  });
  cell('louvre',394,0,28,124,(u,v,i,j)=>pair(j%10<3?[38,37,36]:[152,149,141].map(c=>c*(j%10===3?1.08:.97)),[3,3,3]));
  // Panelled leaves of red wood under a pointed light, 2.2 by 4.4 m.
  cell('door',424,0,60,124,(u,v,i,j)=>{
    const a=i<28?i:55-i;
    if(j<40)return pair(i%9===0||j%10===0||j>36?[52,34,28]:[60,58,58],i%9===0||j%10===0||j>36?[14,9,7]:[186,146,92]);
    const x=a-3, y=(j-42)%26, panel=x>3&&x<20&&y>4&&y<22, rim=panel&&(x===4||x===19||y===5||y===21);
    if(a>24&&a<27&&j>66&&j<94)return pair([150,146,136],[26,22,16]);
    return pair(a>=27?[34,18,15]:rim?[58,28,22]:panel?[92,44,34]:[82,39,30],[13,7,5]);
  });
  // Windows of the arms, 1.9 by 2.7 m. One of three is lit.
  for(let n=0;n<3;n++)cell('sash'+n,378+n*44,126,42,60,(u,v,i,j)=>{
    const f=i<2||i>35||j<2||j>53||i===18||i===19||j===18||j===19||j===37;
    const blind=n===1&&j<26;
    return pair(f?[54,46,42]:blind?[140,134,120]:mix([88,94,96],[46,52,56],v),f?[7,6,5]:n===2?mix([206,172,118],[140,108,70],v):[8,9,11]);
  });
  // Glass behind the foils.
  cell('rose',316,156,42,42,(u,v,i,j)=>{const X=i-18.5,Y=j-18.5,r=hypot(X,Y),t=((Math.atan2(Y,X)/PI*4)+8.5)%1;
    const bar=abs(r-8)<.8||r>8&&abs(t-.5)<.09||r<8&&(abs(X)<.7||abs(Y)<.7);return pair(bar?[40,42,46]:[70,82,100],bar?[24,18,12]:[196,150,96]);});
  // Paving of large slabs, 4.8 m square.
  cell('pave',360,188,60,50,(u,v,i,j)=>{const r=floor(j/14), a=(i+r%2*14)%28, d=a===0||j%14===0;return pair([140,137,130].map(c=>c*(d?.89:.95+.08*hash(floor((i+r%2*14)/28),r)+.05*hash(i,j))),[4,4,4]);});

  const STONE=['stone',4,4,4,4,4/248], TILE=['tile',4,4,4,4,4/88];
  let seed=0;
  const rnd=n=>hash(++seed,n);
  // Stone over a rectangle, started at a random place of the drawing.
  const st=(s,l,r,y,Y,d=0)=>{ if(r-l<.02||Y-y<.02)return; const fit=(lo,len,n)=>((len<4?rnd(n)*(3.98-len)+.01:rnd(n)*4)-lo%4+8)%4, a=fit(l,r-l,1), b=fit(y+40,Y-y,2);
    sheet((q,h)=>s.p(q-a,B+h-b,d),[[l+a,y+b],[l+a,Y+b],[r+a,Y+b],[r+a,y+b]],...STONE); };
  const poly=(s,pts,d=0,skin=STONE)=>sheet(flat(s,d),pts,...skin);
  const way=(s,a,h,o)=>{const p=s.p(0,0,0),q=s.p(a,h,o);return q.map((v,i)=>v-p[i]);};
  const q=(s,pts,name,w)=>plane(pts.map(([a,h,d])=>s.p(a,B+h,d)),name,way(s,...w));
  // Returns of something that stands out from a strip.
  const cheeks=(s,l,r,y,Y,d,D)=>{
    const f=(a,b)=>{const [e,,g]=s.p(a,0,b);return [e,g];};
    st(k.strip(f(r,D),f(r,d)),0,D-d,y,Y); st(k.strip(f(l,d),f(l,D)),0,D-d,y,Y);
  };
  // Stepped buttress. stages: [[top, depth]], end 'gable' or 'slope'.
  const butt=(s,c,w,y,stages,{d=0,end='gable',g=.8,plinth=false}={})=>{
    const l=c-w, r=c+w;
    if(plinth){ st(s,l-.08,r+.08,y,.12,stages[0][1]+.08); cheeks(s,l-.08,r+.08,y,.12,d,stages[0][1]+.08);
      const D=stages[0][1]; q(s,[[l-.08,.12,D+.08],[l,.28,D],[r,.28,D],[r+.08,.12,D+.08]],'dress',[0,.3,1]);
      for(const e of [-1,1]){const a=c+e*w, b=a+e*.08; q(s,[[b,.12,d],[a,.28,d],[a,.28,D],[b,.12,D+.08]],'dress',[e,.3,0]);} y=.28; }
    stages.forEach(([Y,D],i)=>{
      st(s,l,r,y,Y,D); cheeks(s,l,r,y,Y,d,D);
      const next=stages[i+1];
      if(next||end==='slope'){
        const E2=next?next[1]:d, h=next?(D-E2)*1.5+.1:(D-E2)*1.2+.05;
        q(s,[[l-.05,Y-.02,D+.06],[r+.05,Y-.02,D+.06],[r+.05,Y+h,E2],[l-.05,Y+h,E2]],'dress',[0,1,1]);
        q(s,[[l-.05,Y-.14,D+.06],[r+.05,Y-.14,D+.06],[r+.05,Y-.02,D+.06],[l-.05,Y-.02,D+.06]],'dress',[0,0,1]);
        q(s,[[l-.05,Y-.14,D+.06],[r+.05,Y-.14,D+.06],[r+.05,Y-.14,D],[l-.05,Y-.14,D]],'shade',[0,-1,0]);
        for(const e of [-1,1]){const a=c+e*(w+.05); q(s,[[a,Y-.14,d],[a,Y-.14,D+.06],[a,Y-.02,D+.06],[a,Y+h,E2]],'dress',[e,0,0]);
          if(next)q(s,[[a,Y-.14,d],[a,Y+h,E2],[a,Y+h,d]],'dress',[e,0,0]);
          q(s,[[a,Y-.14,d],[a,Y-.14,D+.06],[c+e*w,Y-.14,D+.06],[c+e*w,Y-.14,d]],'shade',[0,-1,0]);}
        y=Y+(next?.0:0);
      } else gablet(s,c,w+.05,Y,g,d,D);
    });
  };
  // Little gable with a sloping stone roof on top of a pier.
  const gablet=(s,c,w,y,g,d,D)=>{
    poly(s,[[c-w,y],[c,y+g-.12],[c+w,y]],D,['gran',1.2,1.2]);
    for(const e of [-1,1]){
      const f=(t,h,o)=>[c+e*t,y+h,o];
      q(s,[f(w+.05,-.06,D+.07),f(0,g,D+.07),f(0,g,d),f(w+.05,-.06,d)],'dress',[e,1,0]);
      q(s,[f(w+.05,-.06,D+.07),f(0,g,D+.07),f(0,g-.17,D+.07),f(w-.08,-.06,D+.07)],'dress2',[0,0,1]);
      q(s,[f(w+.05,-.06,D+.07),f(w-.08,-.06,D+.07),f(w-.08,-.06,d),f(w+.05,-.06,d)],'shade',[0,-1,0]);
    }
  };
  // Ball of a crocket.
  const knob=(u,v,y,r)=>{ const c=[[r,0],[0,r],[-r,0],[0,-r]];
    c.forEach(([a,b],i)=>{const [e,f]=c[(i+1)%4];for(const h of r>.06?[-1,1]:[1])plane([at(u+a,v+b,y),at(u+e,v+f,y),at(u,v,y+h*r)],i%2?'dress':'dress2',dir(a+e,b+f,h*r));}); };
  // Pinnacle: four small gables, a tapering shaft with knobs, a cap.
  const pinnacle=(u,v,y,w,Y)=>{
    const h=(Y-y), a=.3*h, r=[[1,1],[-1,1],[-1,-1],[1,-1]];
    r.forEach((p,i)=>{const n=r[(i+1)%4], o=[(p[0]+n[0])/2,(p[1]+n[1])/2];
      plane([at(u+p[0]*w,v+p[1]*w,y),at(u+n[0]*w,v+n[1]*w,y),at(u+o[0]*w,v+o[1]*w,y+a)],'dress',dir(...o));
      const e=w*.74, t=w*.2, s0=y+a*.12;
      plane([at(u+p[0]*e,v+p[1]*e,s0),at(u+n[0]*e,v+n[1]*e,s0),at(u+n[0]*t,v+n[1]*t,Y-.16*w),at(u+p[0]*t,v+p[1]*t,Y-.16*w)],i%2?'dress':'dress2',dir(o[0],o[1],.2));
      plane([at(u+o[0]*w,v+o[1]*w,y+a),at(u+p[0]*w,v+p[1]*w,y),at(u+p[0]*e*.7,v+p[1]*e*.7,y+a*.8)],'dress2',dir(o[0]*.4,o[1]*.4,1));
      plane([at(u+o[0]*w,v+o[1]*w,y+a),at(u+n[0]*w,v+n[1]*w,y),at(u+n[0]*e*.7,v+n[1]*e*.7,y+a*.8)],'dress2',dir(o[0]*.4,o[1]*.4,1));
      detail(()=>{for(const f of w>.3?[.4,.7]:[.5]){const g=e+(t-e)*f;knob(u+p[0]*g*1.08,v+p[1]*g*1.08,s0+(Y-.16*w-s0)*f,.2*w);}});
    });
    block(u-w*.3,v-w*.3,u+w*.3,v+w*.3,Y-.18*w,Y,'dress',{under:'shade'});
  };

  // Pointed arch of half width a and rise r, moved out by e: points from the left foot.
  const arc=(a,r,e=0,n=6)=>{ const R=(a*a+r*r)/(2*a), o=R-a, f=acos(-o/(R+e)), L=[];
    for(let i=0;i<=n;i++){const t=PI+(f-PI)*i/n;L.push([o+(R+e)*cos(t),(R+e)*sin(t)]);}
    L[n][0]=0; return [...L,...L.slice(0,n).reverse().map(([p,y])=>[-p,y])]; };
  // Moulded order of an arch between e0 and e1, its face at D, with legs down to foot.
  const order=(s,c,sp,a,r,e0,e1,d,D,{n=6,foot=null,names=['dress','dress2']}={})=>{
    const leg=(L,e)=>foot===null?L:[[-a-e,foot-sp],...L,[a+e,foot-sp]];
    const I=leg(arc(a,r,e0,n),e0), O=leg(arc(a,r,e1,n),e1), p=([m,y],o)=>s.p(c+m,B+sp+y,o);
    for(let i=0;i+1<I.length;i++){ const end=foot!==null&&(i===0||i===I.length-2), h=min(1,(sp-foot)/3.6), [y0,y1]=i?[1-h,1]:[1,1-h],
        w=end&&[[.2,y0],[.5,y0],[.5,y1],[.2,y1]].map(([a,b])=>uv('quoin',a,a,b,b)[0]), t=w||uv(names[i%names.length]), u=w||uv(names.at(-1));
      face([p(I[i],D),p(O[i],D),p(O[i+1],D),p(I[i+1],D)],t);
      face([p(O[i],D),p(O[i],d),p(O[i+1],d),p(O[i+1],D)],t);
      face([p(I[i],d),p(I[i],D),p(I[i+1],D),p(I[i+1],d)],u);
    }
    if(foot===null)for(const e of [-1,1])q(s,[[c+e*(a+e0),sp,d],[c+e*(a+e1),sp,d],[c+e*(a+e1),sp,D],[c+e*(a+e0),sp,D]],'shade',[0,-1,0]);
  };
  // Wall with pointed openings {c,a,r,f,sp,q,n,draw}. f is the foot, sp the springing.
  const pierced=(s,l,r,y,Y,holes,d=0)=>{
    let x0=l;
    for(const c of [...new Set(holes.map(o=>o.c))].sort((a,b)=>a-b)){
      const col=holes.filter(o=>o.c===c).sort((a,b)=>a.f-b.f), w=max(...col.map(o=>o.a)); let low=y;
      st(s,x0,c-w,y,Y,d);
      col.forEach((o,i)=>{
        const {a,r:h,f,sp,q:deep=.3,n=5}=o, L=arc(a,h,0,n).map(([p,t])=>[c+p,sp+t]), top=i+1<col.length?(sp+h+col[i+1].f)/2:Y;
        const lid=min(top,sp+h+.12), cut=(p,n)=>p<3.9?rnd(n)*(3.96-p)+.02:0, A=cut(2*a,1)-(c-a), H=cut(lid-sp,2)-sp;
        st(s,c-w,c+w,low,f,d); st(s,c-w,c-a,f,lid,d); st(s,c+a,c+w,f,lid,d); st(s,c-w,c+w,lid,top,d);
        for(let j=1;j<L.length;j++){const [p,t]=[L[j-1],L[j]];sheet((m,y)=>s.p(m-A,B+y-H,d),[p,[p[0],lid],[t[0],lid],t].map(([m,y])=>[m+A,y+H]),...STONE);
          face([s.p(p[0],B+p[1],d),s.p(t[0],B+t[1],d),s.p(t[0],B+t[1],d-deep),s.p(p[0],B+p[1],d-deep)],uv('dress'));}
        s.end(c-a,B+f,B+sp,d,d-deep,uv('dress')); s.end(c+a,B+f,B+sp,d-deep,d,uv('dress'));
        if(o.sill!==null)q(s,[[c-a,f,d-deep],[c+a,f,d-deep],[c+a,f,d],[c-a,f,d]],'dress',[0,1,0]);
        o.draw(s,{...o,d:d-deep,face:d}); low=top;
      });
      x0=c+w;
    }
    st(s,x0,r,y,Y,d);
  };
  // Picture in a pointed opening. w, h: size of the drawing, its foot at f.
  const pane=(s,c,a,r,f,sp,d,name,w,h,n=5)=>{const L=arc(a,r,0,n).map(([p,t])=>[p+w/2,sp+t-f]);
    sheet((q,y)=>s.p(c-w/2+q,B+f+y,d),[[w/2-a,0],...L.slice(0),[w/2+a,0]].filter((p,i,z)=>!i||hypot(p[0]-z[i-1][0],p[1]-z[i-1][1])>.01),name,w,h);};
  const belt=(s,l,r,y,Y,D,name='dress')=>{const c=uv(name);s.surface(l,r,B+y,B+Y,D,c);s.cap(l,r,B+Y,0,D,c);s.cap(l,r,B+y,D,0,uv('shade'));};
  // Corbel under a cornice.
  const knag=(s,a,w,y,Y,D)=>{const c=uv('dress');s.surface(a-w,a+w,B+y,B+Y,D,c);s.end(a-w,B+y,B+Y,0,D,c);s.end(a+w,B+y,B+Y,D,0,c);s.cap(a-w,a+w,B+y,D,0,uv('shade'));};
  const string=(s,l,r,y,Y,D,d=0,name='dress')=>box(s,l,r,B+y,B+Y,d,D,name);
  // Battlements along a strip: a low wall with coped teeth.
  const battle=(s,l,r,y,low,high,n,d,D)=>{
    st(s,l,r,y,low,D); { const f=k.strip(...[[r,d],[l,d]].map(([a,b])=>{const [e,,g]=s.p(a,0,b);return [e,g];})); st(f,0,r-l,y+.1,low); }
    const w=(r-l)/(2*n+1);
    for(let i=0;i<=2*n;i++){ const a=l+i*w, b=a+w;
      if(i%2){st(s,a,b,low,high,D);cheeks(s,a,b,low,high,d,D);{const f=k.strip(...[[b,d],[a,d]].map(([a,b])=>{const [e,,g]=s.p(a,0,b);return [e,g];}));st(f,0,b-a,low,high);}
        q(s,[[a-.05,high,D+.06],[b+.05,high,D+.06],[b+.05,high+.13,(d+D)/2],[a-.05,high+.13,(d+D)/2]],'dress',[0,1,.5]);
        q(s,[[a-.05,high,d-.06],[b+.05,high,d-.06],[b+.05,high+.13,(d+D)/2],[a-.05,high+.13,(d+D)/2]],'dress',[0,1,-.5]);
        for(const [e,g] of [[a-.05,-1],[b+.05,1]])q(s,[[e,high,d-.06],[e,high,D+.06],[e,high+.13,(d+D)/2]],'dress2',[g,0,0]);
        for(const o of [D,d])q(s,[[a-.05,high,o],[b+.05,high,o],[b+.05,high,o===D?o+.06:o-.06],[a-.05,high,o===D?o+.06:o-.06]],'shade',[0,-1,0]);
      } else q(s,[[a,low+.03,D+.05],[b,low+.03,D+.05],[b,low+.1,d-.05],[a,low+.1,d-.05]],'dress',[0,1,0]),
        q(s,[[a,low-.06,D+.05],[b,low-.06,D+.05],[b,low+.03,D+.05],[a,low+.03,D+.05]],'dress',[0,0,1]);
    }
  };
  // Octagon round (u, v): eight strips, clockwise on the map.
  const octo=(u,v,a)=>{const r=a/cos(PI/8), c=Array.from({length:8},(_,i)=>{const t=PI/8+i*PI/4;return [u+r*cos(t),v+r*sin(t)];});
    return c.map((p,i)=>side(...p,...c[(i+1)%8]));};
  const turret=(u,v,a,y,Y,strings)=>{
    for(const s of octo(u,v,a)){const inner=s.dz<-.5;st(s,0,s.length,inner?17:y,Y);
      for(const [h,t=.12,o=.09] of strings)if(!inner||h>17)belt(s,-o*.41,s.length+o*.41,h,h+t,o);
      q(s,[[-.05,Y,.12],[s.length+.05,Y,.12],[s.length-.1,Y+.25,-.35],[.1,Y+.25,-.35]],'dress',[0,1,.4]);
      belt(s,-.05,s.length+.05,Y-.16,Y,.12);}
    const r=(a-.35)/cos(PI/8), c=Array.from({length:8},(_,i)=>{const t=PI/8+i*PI/4;return at(u+r*cos(t),v+r*sin(t),Y+.25);});
    for(const i of [0,2,4])plane([c[0],c[i+1],c[i+2],c[(i+3)%8]].filter((p,j,z)=>z.indexOf(p)===j),'shade');
  };

  // Tower.
  const [t0,t1,tb]=[T-TH,T+TH,TV*2];
  const tower=[[side(t1,0,t0,0),'e'],[side(t0,0,t0,tb),'s'],[side(t0,tb,t1,tb),'w'],[side(t1,tb,t1,0),'n']];
  const lead=(s,{c,a,r,f,sp,d,n=5})=>{pane(s,c,a,r,f,sp,d,'glass',1.6,5.6,n);};
  for(const [s,o] of tower){
    const L=2*TH, c=o==='e'?L/2-.15:L/2, from=o==='e'||o==='s'?YARD-1.5:o==='n'?10:YARD-1.5;
    const small=(f)=>({c,a:.33,r:.42,f,sp:f+1.55,q:.38,n:3,draw:(s,h)=>{lead(s,h);order(s,h.c,h.sp,h.a,h.r,.04,.2,0,.07,{n:3,foot:h.f,names:['dress']});order(s,h.c,h.sp+.02,h.a,h.r,.2,.38,0,.17,{n:3,names:['dress']});}});
    const door={c,a:.62,r:.75,f:FLOOR,sp:2.3,q:.6,n:5,draw:(s,h)=>{pane(s,h.c,h.a,h.r,h.f,h.sp,h.d,'door',1.3,3.7);
      order(s,h.c,h.sp,h.a,h.r,-.16,0,h.d,-.28,{n:5,foot:h.f}); order(s,h.c,h.sp,h.a,h.r,.02,.26,0,.12,{n:5,foot:h.f});}};
    pierced(s,0,L,from,16.05,o==='e'?[door,small(6.75),small(11.85)]:o==='n'?[small(11.85)]:[small(6.75),small(11.85)]);
    // Corbel table and sloping sill of the belfry.
    if(o==='e'||o==='n')detail(()=>{for(let a=.98;a<L-.9;a+=.48)knag(s,a,.1,15.72,15.98,.13);});
    string(s,0,L,15.98,16.2,.2); q(s,[[0,16.2,.2],[L,16.2,.2],[L,16.5,0],[0,16.5,0]],'dress',[0,1,1]);
    // Belfry: two bays, each a pair of louvred lights under one arch.
    const b=TH/2-.1, bay=e=>({c:L/2+e*b,a:.94,r:1.32,f:16.5,sp:20.7,q:.28,n:4,draw:(s,h)=>{
      const D=h.d; order(s,h.c,h.sp,h.a,h.r,.04,.24,0,.13,{n:4,names:['dress']});
      // Plate with two lights, the stone roundel over them.
      const light=arc(.33,.5,0,3), two=[-1,1].map(g=>[[h.c+g*.45-.33,h.f],...light.map(([p,y])=>[h.c+g*.45+p,20.3+y]),[h.c+g*.45+.33,h.f]]);
      plate(s,[[h.c-h.a,h.f],...arc(h.a,h.r,0,4).map(([p,y])=>[h.c+p,h.sp+y]),[h.c+h.a,h.f]],two,D,D-.3);
      for(const g of [-1,1])pane(s,h.c+g*.45,.33,.5,h.f,20.3,D-.3,'louvre',.72,4.4,3);
      if(o==='e'||o==='n')detail(()=>ring(s,h.c,21.32,.2,.31,D,D+.06,8));
    }});
    pierced(s,0,L,16.5,23.35,[bay(-1),bay(1)]);
    // Prow between the bays with its own small gable.
    string(s,L/2-.2,L/2+.2,16.5,19,.42); q(s,[[L/2-.2,19,.42],[L/2+.2,19,.42],[L/2+.2,19.3,.3],[L/2-.2,19.3,.3]],'dress2',[0,1,1]);
    string(s,L/2-.2,L/2+.2,19,21.1,.3); gablet(s,L/2,.24,21.1,.42,0,.3); string(s,L/2-.17,L/2+.17,21.5,23.35,.09);
    // Cornice and battlements.
    string(s,-.1,L+.1,23.3,23.42,.12,0,'dress2'); string(s,-.16,L+.16,23.42,23.6,.22);
    battle(s,.75,L-.75,23.6,24.4,24.95,2,-.25,.08);
    // Corner buttresses. The one next to the front gable grows into a pinnacle.
    for(const e of [-1,1]){
      const c=L/2+e*2.34, tall=[[6.1,1],[11.4,.82],[16.5,.64],[19.7,.48],[21.4,.36]], bottom=o==='n'?13:YARD-1.5;
      if(o==='e'&&e<0)butt(s,c,.6,14.5,[[19.7,.48],[21.4,.36]],{g:.95});
      else if(o==='n')butt(s,c,.6,bottom,[[16.5,.64],[19.7,.48],[21.4,.36]],{g:.95});
      else butt(s,c,.6,bottom,tall,{g:.95,plinth:o==='e'||e<0&&o==='s'});
    }
  }
  // Flat roof behind the battlements, corner posts, pinnacles.
  plane([at(t0,tb,24),at(t1,tb,24),at(t1,0,24),at(t0,0,24)],'shade');
  for(const a of [-1,1])for(const b of [-1,1]){
    const u=T+a*(TH-.28), v=TV+b*(TH-.28), h=.5;
    for(const [l,o] of [[.62,[21.2,24.9]],[.48,[24.9,25.45]]]){const c=[[u+l,v+l],[u-l,v+l],[u-l,v-l],[u+l,v-l]];
      c.forEach((p,i)=>st(side(...p,...c[(i+1)%4]),0,2*l,...o));plane(c.map(p=>at(...p,o[1])),'dress');}
    pinnacle(u,v,25.45,h,27.5);
    // Two small ones that lean on the post.
    for(const [e,f] of [[a,0],[0,b]]){const g=u+e*.6+(e?0:-a*.36), w=v+f*.6+(f?0:-b*.36);block(g-.2,w-.2,g+.2,w+.2,23.6,24.95,'dress');pinnacle(g,w,24.95,.24,25.95);}
  }
  // Spire: eight sides, broader towards the four fronts, with four dormers.
  {
    const y=24, Y=40.1, r=2.3, c=[[1,.5],[.5,1],[-.5,1],[-1,.5],[-1,-.5],[-.5,-1],[.5,-1],[1,-.5]], n=6;
    const pt=(i,t)=>at(T+c[i%8][0]*r*(1-t),TV+c[i%8][1]*r*(1-t),y+(Y-y)*t);
    for(let i=0;i<8;i++)for(let j=0;j<n;j++){
      const [a,b]=[j/n,(j+1)/n*(j===n-1?.985:1)], w=hypot(c[i][0]-c[(i+1)%8][0],c[i][1]-c[(i+1)%8][1])*r, g=(s,t)=>uv('slate',.5+(s*w*(1-t))/4.8,.5,1-(t===a?0:1),0)[0];
      const o=dir(c[i][0]+c[(i+1)%8][0],c[i][1]+c[(i+1)%8][1],.3);
      plane([pt(i,a),pt(i+1,a),pt(i+1,b),pt(i,b)],[g(-1,a),g(1,a),g(1,b),g(-1,b)],o);
    }
    for(const s of [side(T+1,TV,T-1,TV),side(T,TV+1,T,TV-1),side(T-1,TV,T+1,TV),side(T,TV-1,T,TV+1)].map((s,i)=>s)){
      // Pointed light in a dark frame that stands on the slope.
      const at0=h=>r*(1-(h-y)/(Y-y)), h0=26.9, h1=28.5, D=at0(h0)+.12;
      const f=(a,h,d)=>[1+a,h,d];
      q(s,[f(-.34,h0,D),f(-.34,h1-.45,D),f(.34,h1-.45,D),f(.34,h0,D)],'leadc',[0,0,1]); q(s,[f(-.34,h1-.45,D),f(0,h1,D),f(.34,h1-.45,D)],'leadc',[0,0,1]);
      q(s,[f(-.2,h0+.14,D+.02),f(-.2,h1-.5,D+.02),f(.2,h1-.5,D+.02),f(.2,h0+.14,D+.02)],'dark',[0,0,1]); q(s,[f(-.2,h1-.5,D+.02),f(0,h1-.2,D+.02),f(.2,h1-.5,D+.02)],'dark',[0,0,1]);
      for(const e of [-1,1]){q(s,[f(e*.34,h0,D),f(e*.34,h1-.45,D),f(e*.34,h1-.45,at0(h1)-.05),f(e*.34,h0,at0(h0)-.05)],'leadc',[e,0,0]);
        q(s,[f(e*.4,h1-.5,D+.06),f(0,h1+.05,D+.06),f(0,h1+.05,at0(h1)-.1),f(e*.4,h1-.5,at0(h1)-.1)],'leadc',[e,1,0]);}
      q(s,[f(-.34,h0,D),f(.34,h0,D),f(.34,h0,D-.3),f(-.34,h0,D-.3)],'leadc',[0,-1,0]);
    }
    // Collar and the plain cross.
    block(T-.2,TV-.2,T+.2,TV+.2,39.55,40.2,'leadc'); block(T-.1,TV-.1,T+.1,TV+.1,40.2,44.4,'leadc'); block(T-1.12,TV-.1,T+1.12,TV+.1,42.55,42.77,'leadc',{under:'leadc'});
  }
  // Flat plate with openings: outline and holes as [m, y] on a strip.
  function plate(s,outline,holes,d,back){
    const V=p=>p.map(a=>new Vector2(...a)), clean=p=>p.filter((a,i)=>{const b=p[(i+1)%p.length];return hypot(a[0]-b[0],a[1]-b[1])>.01;});
    const O=clean(outline), H=holes.map(clean), all=[O,...H].flat();
    for(const [a,b,c] of ShapeUtils.triangulateShape(V(O),H.map(V)))q(s,[a,b,c].map(i=>[...all[i],d]),'dress',[0,0,1]);
    for(const h of H){const [cx,cy]=[0,1].map(i=>h.reduce((t,p)=>t+p[i],0)/h.length);
      h.forEach((a,i)=>{const b=h[(i+1)%h.length];q(s,[[...a,d],[...b,d],[...b,back],[...a,back]],'dress2',[cx-(a[0]+b[0])/2,cy-(a[1]+b[1])/2,0]);});}
  }
  function ring(s,c,y,r,R,d,D,n=12){m.ring(s,c,y,r,R,d,D,'dress2',n,0,2*PI);}

  // East front.
  const front=side(W,0,0,0), e=u=>W-u;            // from u to metres along the front
  const GABLE=21.05, SH=17.97, gl=8.4, gr=17;
  {
    const s=front, c=e(C), sp=11.1, a=3.45, r=4.55, foot=6.2;
    const top=u=>GABLE-abs(u-C)*(GABLE-SH)/(gr-C);
    // Wall round the great arch. It starts at the porch roof.
    pierced(s,e(gr+.6),e(gl-.8),5.6,SH-.5,[{c,a,r,f:foot,sp,q:.3,n:10,draw:()=>{}}]);
    poly(s,[[e(gr),SH-.5],[e(gr),top(gr)],[c,GABLE],[e(gl),top(gl)],[e(gl),SH-.5]]);
    order(s,c,sp,a,r,.3,.52,0,.16,{n:9}); order(s,c,sp,a,r,.02,.28,0,.06,{n:9,foot});
    order(s,c,sp,a,r,-.3,0,-.75,-.3,{n:9,foot});
    // Label stops.
    for(const g of [-1,1])string(s,c+g*(a+.41)-.15,c+g*(a+.41)+.15,sp-.25,sp,.2);
    // Tracery: three lights, a foil of six between two of four.
    const w=a-.3, d=-.55, back=-.85, h=.77, R=(a*a+r*r)/(2*a), tr=sqrt((R-.3)**2-(R-a)**2);
    const lights=[-1,0,1].map(g=>[c+g*2.21,11.15+(g?0:.25)]);
    const foil=(x,y,n,R,q,t0)=>{const L=[];for(let i=0;i<n;i++){const t=t0+i*2*PI/n,X=x+R*cos(t),Y=y+R*sin(t);for(let j=0;j<=5;j++){const f=t-1.95+3.9*j/5;L.push([X+q*cos(f),Y+q*sin(f)]);}}return L.filter((p,i)=>{const o=L[(i+1)%L.length];return hypot(p[0]-o[0],p[1]-o[1])>.03;});};
    const FO=[[c,14.13,6,.5,.27,PI/2,1],[c-1.63,13.42,4,.29,.21,0,.62],[c+1.63,13.42,4,.29,.21,0,.62]];
    plate(s,[[c-w,foot],...arc(a,r,-.3,9).map(([p,y])=>[c+p,sp+y]),[c+w,foot]],
      [...lights.map(([x,y])=>[[x-h,foot+.4],...arc(h,1.22,0,5).map(([p,t])=>[x+p,y+t]),[x+h,foot+.4]]),...FO.map(f=>foil(...f))],d,back);
    for(const [x,y] of lights){pane(s,x,h,1.22,foot+.4,y,back,'glass',1.6,6.4,5);
      order(s,x,y,h,1.22,.02,.17,d,d+.1,{n:5,foot:foot+.4});}
    for(const [x,y,n,,,,q0] of FO){put(s,x-q0*.86,x+q0*.86,B+y-q0*.86,B+y+q0*.86,back+.01,n>4?'rose':'glass',0,1,0,n>4?1:.3);ring(s,x,y,q0*.93,q0*1.1,d,d+.1,12);}
    // Cross in a circle and the stepped band under the gable.
    const cy=18.1; plate(s,Array.from({length:20},(_,i)=>[c+.62*cos(-i*PI/10),cy+.62*sin(-i*PI/10)]),[],.03,0); ring(s,c,cy,.47,.62,0,.1,20);
    string(s,c-.11,c+.11,cy-.72,cy+.72,.13); string(s,c-.72,c+.72,cy-.11,cy+.11,.12);
    detail(()=>{
      const L=arc(a,r,2,24);
      for(const g of [-1,1])for(let i=0;i<4;i++){
        const n=24-(g*2.6*(i+.9)+0), j=floor(n), f=n-j, p=L[j], o=L[j+1], x=p[0]+(o[0]-p[0])*f, y=p[1]+(o[1]-p[1])*f, l=hypot(o[0]-p[0],o[1]-p[1]), t=[(o[0]-p[0])/l,(o[1]-p[1])/l];
        for(const [w,h,du] of [[.17,.3,0],[.1,.1,g*-.3]]){const z=(A,H)=>[c+x+t[0]*(A+du)-t[1]*H,sp+y+t[1]*(A+du)+t[0]*H,.035];
          q(s,[z(-w,-h),z(-w,h),z(w,h),z(w,-h)],du?'dress2':'dress',[0,0,1]);}
      }
      for(const g of [-1,1]){string(s,c+g*3.55-.2,c+g*3.55+.2,15.55,16.35,.04);string(s,c+g*3.55-.24,c+g*3.55+.24,14.5,15.2,.04);}
    });
    // Coping of the gable.
    const rake=(u0,u1)=>{const y=u=>top(u), S=[[u0,y(u0)],[u1,y(u1)]].map(([u,h])=>[e(u),h]);
      const f=(o,h)=>S.map(([a,b])=>[a,b+h,o]), Q=(A,B,w)=>q(s,[A[0],A[1],B[1],B[0]],'dress',w);
      Q(f(.14,.0),f(.14,.2),[0,0,1]); Q(f(.14,.2),f(-.5,.2),[0,1,0]); Q(f(.14,0),f(0,0),[0,-1,0]); Q(f(-.5,-.4),f(-.5,.2),[0,0,-1]);};
    rake(gl-.5,C); rake(C,gr+.5);
  }
  // Two octagonal stair turrets at the sides of the gable.
  turret(7.35,-.55,1.42,YARD-1.5,18.65,[[5.75],[6.2],[7.15,.14],[12.8,.16],[16.75,.12],[17.35,.1,.06]]);
  turret(18.55,-.55,1.5,YARD-1.5,18.65,[[5.75],[6.2],[7.15,.14],[12.8,.16],[16.75,.12],[17.35,.1,.06]]);
  {
    // Pinnacled buttresses before them.
    const s=front, tall=(u,w,D)=>{butt(s,e(u),w,YARD-1.5,[[5.55,D],[10.85,D-.14],[14.35,D-.26]],{g:1,plinth:true});
      butt(s,e(u),.42,14.4,[[16.2,D-.3],[17.05,D-.34]],{g:.75});
      pinnacle(u,D-.7,17.35,.34,19.95);};
    tall(5.55,.62,1.5); tall(18.08,.64,1.85);
    // Flank of the north turret.
    const n=side(20.0,-1.6,20.0,.4); butt(n,1.0,.58,YARD-1.5,[[5.55,.72],[10.85,.55],[14.6,.4]],{g:.9,plinth:true}); butt(n,1.0,.42,14.6,[[16.4,.22]],{g:.7});
  }

  // Porch: two pointed arches between three piers, battlements on top.
  {
    const V=2.64, p0=C-4.35, p1=C+4.35, s=side(p1,V,p0,V), c=u=>p1-u, back=.12, a=1.12, r=1.6, sp=2.86;
    const holes=[C-1.98,C+1.98].map(u=>({c:c(u),a,r,f:FLOOR,sp,q:.9,n:7,sill:null,draw:(s,h)=>{
      order(s,h.c,sp,a,r,.03,.34,0,.14,{n:7,foot:FLOOR}); order(s,h.c,sp,a,r,-.14,0,-.6,-.22,{n:7,foot:FLOOR,names:['dress2','dress']});}}));
    pierced(s,0,s.length,YARD-1,5.74,holes);
    string(s,0,s.length,5.68,5.8,.1,0,'dress2'); string(s,0,s.length,5.8,5.95,.17);
    battle(s,.9,s.length-.9,5.95,6.35,6.8,4,-.35,.03);
    for(const u of [C-3.86,C+3.86])butt(s,c(u),.58,YARD-1,[[3.85,.66],[5.35,.42]],{g:.75,plinth:true});
    butt(s,c(C),.44,YARD-1,[[3.9,.6],[5.45,.36]],{g:.7,plinth:true});
    for(const u of [C-3.86,C+3.86]){block(u-.34,V-.4,u+.34,V+.3,5.9,6.4,'dress');pinnacle(u,V-.04,6.4,.36,8.2);}
    // Niche in the middle gable and four little stone lanterns.
    detail(()=>{order(s,c(C),5.2,.14,.2,0,.08,.36,.44,{n:3});
      for(const u of [C-3.1,C-.82,C+.82,C+3.1]){const x=c(u);string(s,x-.09,x+.09,4.8,5.1,.2);string(s,x-.12,x+.12,4.72,4.8,.24);
        for(const [A,D,w] of [[[-.13,.13],[.24,.24],[0,.4,1]],[[-.13,-.13],[0,.24],[-1,.4,0]],[[.13,.13],[0,.24],[1,.4,0]]])q(s,[[x+A[0],5.1,D[0]],[x+A[1],5.1,D[1]],[x,5.5,.11]],'dress2',w);}});
    // Ends, coping, roof.
    for(const [t,o] of [[side(p0,V,p0,0),0],[side(p1,0,p1,V),1]]){ st(t,0,V,YARD-1,6.1); q(t,[[-.05*o,6.1,.08],[V,6.1,.08],[V,6.25,-.3],[0,6.25,-.3]],'dress',[0,1,0]); string(t,0,V,5.8,5.95,.1); }
    plane([at(p0,0,5.9),at(p1,0,5.9),at(p1,V-.3,5.9),at(p0,V-.3,5.9)],'shade');
    // Hall behind the arches: white vault, stone wall with two doors.
    const h=V-.9, i0=p0+.5, i1=p1-.5, inner=side(i1,back,i0,back), L=i1-i0;
    pierced(inner,0,L,FLOOR,5.2,[C-1.98,C+1.98].map(u=>({c:i1-u,a:1.02,r:1.3,f:FLOOR,sp:2.75,q:.3,n:5,sill:null,draw:(s,o)=>{
      pane(s,o.c,o.a,o.r,o.f,o.sp,o.d,'door',2.1,4.65,5); order(s,o.c,o.sp,o.a,o.r,.02,.28,0,.08,{n:5,foot:FLOOR});
      detail(()=>{for(const g of [-1,1])box(s,o.c+g*.16-.025,o.c+g*.16+.025,B+.35,B+1.75,o.d,o.d+.07,'dress');});}})));
    const wa=(A,D,b)=>side(...A,...D).surface(0,hypot(A[0]-D[0],A[1]-D[1]),B+FLOOR,B+5.2,0,uv(b));
    wa([i0,back],[i0,h],'white'); wa([i1,h],[i1,back],'white'); wa([i0,h],[i1,h],'white');
    // White wall inside, cut by the arches.
    plane([at(i0,back,4.75),at(i1,back,4.75),at(i1,h,4.75),at(i0,h,4.75)],'white',[0,-1,0]);
  }

  // Front block behind the gable, then the taller cross roof of 1978.
  {
    const v0=-.45, v1=-5.5, y=SH-.35, Y=GABLE-.4, r=gr-C, p=(Y-y)/r;
    for(const [s,l] of [[side(gr,v1,gr,v0),v0-v1],[side(gl,v0,gl,v1),v0-v1]])sheet((a,t)=>s.p(a,B+y+t*p,-t),[[0,0],[0,r],[l,r],[l,0]],...TILE);
    plane([at(gr-.1,v1,y),at(N1,v1,y),at(N1,v0,y),at(gr-.1,v0,y)],'shade'); plane([at(5.5,v1,y),at(gl+.1,v1,y),at(gl+.1,v0,y),at(5.5,v0,y)],'shade');
    const s=side(N1,v1,N0,v1), L=N1-N0, yy=u=>RIDGE-.12-abs(u-NU)*(RIDGE-EAVE)/NR;
    poly(s,[[0,17.4],[0,yy(N1)],[N1-NU,yy(NU)],[L,yy(N0)],[L,17.4]]);
  }
  // Side walls. Windows of the arms: plain rectangles in dressed frames.
  const sash=(s,{a,b,f,h,d,face:o})=>{
    void o; const n='sash'+(rnd(4)<.34?2:rnd(5)<.4?1:0);
    put(s,a,b,B+f,B+h,d,n);
    s.surface(a-.22,b+.22,B+h,B+h+.32,.03,uv('dress')); s.surface(a-.27,b+.27,B+f-.2,B+f,.12,uv('dress2')); s.cap(a-.27,b+.27,B+f,0,.12,uv('dress2')); for(const [l,r] of [[a-.22,a],[b,b+.22]])s.surface(l,r,B+f,B+h,.03,uv('dress'));
    s.end(a-.22,B+f,B+h+.32,0,.03,uv('dress')); s.end(b+.22,B+f,B+h+.32,.03,0,uv('dress')); };
  const win=(c,f,h,w=1.75)=>({c,w,f,h,q:.3,draw:sash});
  // Wall with rectangular openings that stand in rows.
  const rows=(s,y,Y,holes)=>{
    const L=s.length; let low=y;
    for(const f of [...new Set(holes.map(o=>o.f>YARD+1?o.f:-.1))].sort((a,b)=>a-b)){
      const line=holes.filter(o=>o.f===f||f===-.1&&o.f<=YARD+1).sort((a,b)=>a.c-b.c), top=max(...line.map(o=>o.h)); let x0=0;
      st(s,0,L,low,f);
      for(const o of line){
        const [a,b]=[o.c-o.w/2,o.c+o.w/2], c=uv('dress');
        st(s,x0,a,f,top); if(top-o.h>.05)st(s,a,b,o.h,top); if(o.f<f)throw Error('foot of an opening');
        s.end(a,B+o.f,B+o.h,0,-o.q,c); s.end(b,B+o.f,B+o.h,-o.q,0,c); s.cap(a,b,B+o.f,-o.q,0,c); s.cap(a,b,B+o.h,0,-o.q,uv('shade'));
        o.draw(s,{...o,a,b,d:-o.q,face:0}); x0=b;
      }
      st(s,x0,L,f,top); low=top;
    }
    st(s,0,L,low,Y);
  };
  // Stone porch with double doors, set against the wall.
  const entry=(s,c,f)=>{ const h=f+2.5, [a,b]=[c-.95,c+.95];
    put(s,a,b,B+f,B+h,.04,'door',0,1,0,.66); s.cap(a,b,B+f,.04,1.1,uv('dress')); s.surface(a-.5,b+.5,B+low,B+f,1.1,uv('dress'));
    string(s,a-.45,a,f,h,1); string(s,b,b+.45,f,h,1); string(s,a-.6,b+.6,h,h+.35,1.15); };
  const low=YARD-2;
  const house=(s,cols,{door=-1,corbels=false}={})=>{
    const L=s.length, holes=cols.flatMap((c,i)=>[win(c,13.05,15.65),win(c,7.3,10.3),...i===door?[]:[win(c,-.1,2.2)]]);
    rows(s,low,17.72,holes); if(door>=0)entry(s,cols[door],YARD+.15);
    belt(s,0,L,4.2,4.4,.09);
    detail(()=>{if(corbels)for(let a=.5;a<L-.2;a+=1.1)knag(s,a,.14,17,17.28,.17);});
  };
  // Arms of the cross: long sides to the east and west.
  const four=L=>[1.75,5.4,9.05,12.7].map(v=>v*L/14.5);
  const NL=N_END-N1, SL=N0-S_END;
  house(side(N_END,A0,N1,A0),four(NL).map(v=>NL-v).reverse(),{door:2,corbels:true});
  house(side(N0,A0,S_END,A0),four(SL),{door:1,corbels:true});
  house(side(N1,A1,N_END,A1),four(NL)); house(side(S_END,A1,N0,A1),four(SL).map(v=>SL-v).reverse());
  const yw=v=>RIDGE-.12-abs(v-WV)*(RIDGE-EAVE)/WR, D=A0-A1;
  for(const [u,n] of [[N_END,1],[S_END,-1]]){
    const s=n>0?side(u,A1,u,A0):side(u,A0,u,A1);
    house(s,[2.7,6.3,10.9,14.5]);
    poly(s,[[0,17.72],[0,yw(A0)],[D/2,yw(WV)],[D,yw(A0)],[D,17.72]]);
    string(s,0,D,17.6,17.78,.12);
    // Four flat buttresses and a slit in the gable.
    for(const c of [.55,D/2,D-.55])butt(s,c,.42,low,[[4.2,.6],[16.3,.34]],{end:'slope'});
    order(s,D/2,21.6,.4,.6,0,.24,0,.1,{n:4,foot:20}); pane(s,D/2,.4,.6,20,21.6,.02,'louvre',.8,3,4);
  }
  // Nave between the front and the arms, and the short west end.
  rows(side(N1,A0,N1,-1.2),low,17.72,[win(3.2,13.05,15.65),win(3.2,7.3,10.3),win(6.9,13.05,15.65),win(6.9,7.3,10.3)]);
  rows(side(N0,-5,N0,A0),low,17.72,[win(3,13.05,15.65),win(3,7.3,10.3),win(6.4,13.05,15.65),win(6.4,7.3,10.3)]);
  for(const s of [side(N1,WEST,N1,A1),side(N0,A1,N0,WEST)])rows(s,low,17.72,[win(2.1,13.05,15.65)]);
  {
    const s=side(N0,WEST,N1,WEST), L=N1-N0, yy=u=>RIDGE-.12-abs(u-NU)*(RIDGE-EAVE)/NR;
    st(s,0,L,low,17.72); poly(s,[[0,17.72],[0,yy(N0)],[L/2,yy(NU)],[L,yy(N1)],[L,17.72]]); string(s,0,L,17.6,17.78,.12);
    order(s,L/2,21.6,.4,.6,0,.24,0,.1,{n:4,foot:20}); pane(s,L/2,.4,.6,20,21.6,.02,'louvre',.8,3,4);
    // Low rooms at the west end, taken from the lot outline.
    const room=(u,v,U,V,Y,cols)=>{const c=[[U,V],[u,V],[u,v],[U,v]];
      c.forEach((p,i)=>{if(!i)return;const t=side(...p,...c[(i+1)%4]);rows(t,low,Y,i===2?cols.flatMap(c=>[win(c,Y-3.4,Y-1.2,1.5),win(c,.2,2.2,1.5)]):[]);string(t,-.06,t.length+.06,Y,Y+.22,.1,-.35);});
      plane(c.map(p=>at(...p,Y-.05)),'shade');};
    room(4,-38.3,16.1,WEST,11,[2.4,6.05,9.7]); room(16.1,-43.2,24.5,WEST,7,[2.2,6.2]);
    st(side(24.5,WEST,N1,WEST),0,24.5-N1,low,7);
  }
  // Cross roof. Ridges at one height, so the valleys run straight into the crossing.
  {
    const nu=[NU+NR,NU-NR], wv=[WV+WR,WV-WR], over=.35, pn=(RIDGE-EAVE)/NR, pw=(RIDGE-EAVE)/WR, vf=-5.15, vb=WEST-over, un=N_END+over, us=S_END-over;
    const roof=(s,pts,p)=>sheet((a,t)=>s.p(a,B+EAVE+t*p,-t),pts,...TILE);
    const eave=(s,L)=>{ box(s,0,L,B+EAVE-.3,B+EAVE+.02,-.12,.1,'brown'); s.cap(0,L,B+EAVE-.3,-.12,-.55,uv('brown')); };
    const add=(s,L,run,p,l,r)=>{roof(s,[[0,0],[-l,run],[L+r,run],[L,0]],p);eave(s,L);};
    let s=side(nu[0],wv[0],nu[0],vf); add(s,s.length,NR,pn,WR,0);
    s=side(nu[0],vb,nu[0],wv[1]); add(s,s.length,NR,pn,0,WR);
    s=side(nu[1],vf,nu[1],wv[0]); add(s,s.length,NR,pn,0,WR);
    s=side(nu[1],wv[1],nu[1],vb); add(s,s.length,NR,pn,WR,0);
    s=side(un,wv[0],nu[0],wv[0]); add(s,s.length,WR,pw,0,NR);
    s=side(nu[1],wv[0],us,wv[0]); add(s,s.length,WR,pw,NR,0);
    s=side(nu[0],wv[1],un,wv[1]); add(s,s.length,WR,pw,NR,0);
    s=side(us,wv[1],nu[1],wv[1]); add(s,s.length,WR,pw,0,NR);
    cap([us,WV,RIDGE],[un,WV,RIDGE],'brown',.2); cap([NU,vb,RIDGE],[NU,vf,RIDGE],'brown',.2);
    // Boards under the open verges.
    const verge=(a,b,o,i)=>{plane([at(...a),at(...b),at(b[0],b[1],b[2]-.34),at(a[0],a[1],a[2]-.34)],'brown',dir(...o)); plane([a,b].flatMap((p,n)=>n?[at(p[0]-o[0]*i,p[1]-o[1]*i,p[2]-.3),at(p[0],p[1],p[2]-.3)]:[at(p[0],p[1],p[2]-.3),at(p[0]-o[0]*i,p[1]-o[1]*i,p[2]-.3)]),'brown',[0,-1,0]);};
    for(const g of [0,1]){
      verge([un,wv[g],EAVE],[un,WV,RIDGE],[1,0],over); verge([us,wv[g],EAVE],[us,WV,RIDGE],[-1,0],over);
      verge([nu[g],vf,EAVE],[NU,vf,RIDGE],[0,1],over); verge([nu[g],vb,EAVE],[NU,vb,RIDGE],[0,-1],over);
    }
    // Rain pipe in the corner beside the north turret.
    detail(()=>{const t=side(N1,A0,N1,-1.2);for(const a of [.5]){box(t,a-.07,a+.07,B+YARD,B+17.2,.1,.24,'brown');}});
  }

  // Broad terrace and thirteen steps.
  const [a0,a1]=[-3.2,23.6], tv=-4.6;
  {
    sheet((p,h)=>at(a0+p,h,FLOOR),[[0,tv],[0,LAND],[a1-a0,LAND],[a1-a0,tv]],'pave',4.8,4.8);
    for(const s of [side(a0,LAND,a0,tv),side(a1,tv,a1,LAND),side(a0,tv,a1,tv)]){st(s,0,s.length,low-1,FLOOR-.18);string(s,0,s.length,FLOOR-.18,FLOOR,.06,-.3);}
    for(let i=0;i<=12;i++){const y=FLOOR-i*RISE, v=LAND+i*TREAD, s=side(a1,v,a0,v), n=4, w=s.length/n, last=i===12;
      for(let j=0;j<n;j++){const o=(i%2)*w/2, l=max(0,j*w-o), r=j===n-1?s.length:(j+1)*w-o, c=uv('gran',hash(i,j)*.4,.6+hash(i,j)*.4,.2,.1);
        s.surface(l,r,B+y-(last?3:RISE),B+y,0,uv((i*5+j*3)%4===0?'dress2':'dress'));
        if(i)s.cap(l,r,B+y,-TREAD,0,c);}
    }
    for(const u of [a0,a1])for(let i=1;i<13;i++){const o=u===a0?-1:1, v=LAND+i*TREAD;plane([at(u,v-TREAD,low-1),at(u,v,low-1),at(u,v,FLOOR-i*RISE),at(u,v-TREAD,FLOOR-i*RISE)],'dress2',dir(o,0));}
  }

  const asset=await pack(k,png), local=r=>r.map(([a,b])=>[a-x,b-z]);
  const body=(u,v,a,b,h,l=low-2)=>({pts:local(rect(u,v,a,b)),low:B+l,h:B+h});
  const coll=[body(t0,tb,t1,0,24.4),body(T-1.5,TV-1.5,T+1.5,TV+1.5,30,24.4),body(T-.8,TV-.8,T+.8,TV+.8,36,30),body(T-.25,TV-.25,T+.25,TV+.25,43.8,36),
    body(-.1,-1.2,1.2,1,16),body(4.95,-1.2,6.2,1.35,15),body(t0-.9,-5.2,t0,.2,11),
    body(5.8,-5.5,N1,0,18),body(17,-1.8,20.1,1,18.6),body(17.44,1,18.72,1.85,14.5),body(20,-1.2,W,.1,14),
    body(N0,WEST,N1,-5.5,EAVE),body(N0+2,WEST,N1-2,-5.5,20.5,EAVE),body(NU-4.5,WEST,NU+4.5,-5.5,23.2,20.5),
    body(S_END,A1,N0,A0,EAVE),body(N1,A1,N_END,A0,EAVE),body(S_END,WV-5.5,N_END,WV+5.5,21.6,EAVE),body(S_END,WV-2.5,N_END,WV+2.5,24,21.6),
    body(4,-38.3,16.1,WEST,11.1),body(16.1,-43.2,24.5,WEST,7.1),
    // Porch: piers, side walls and the solid top.
    body(C-4.45,2,C-3.12,3.3,5.9),body(C+3.12,2,C+4.45,3.3,5.9),body(C-.86,1.75,C+.86,3.25,5.9),body(C-4.35,0,C-3.85,2.2,5.9),body(C+3.85,0,C+4.35,2.2,5.9),body(C-4.35,0,C+4.35,2.64,6.8,4.6),
    body(a0,tv,a1,LAND,FLOOR),...[1,3,5,7,9,11].map(i=>body(a0,LAND+(i-1)*TREAD,a1,LAND+(i+1)*TREAD-.02,FLOOR-i*RISE))];
  const tone=0x7f7d78, tiles=0x6a4c46;
  const far=[farBlock(local(rect(N0,WEST,N1,-1)),B+18.4,tone),farBlock(local(rect(S_END,A1,N_END,A0)),B+18.2,tone),
    farBlock(local(rect(N0+3.3,WEST,N1-3.3,-5.4)),B+22.8,tiles,16),farBlock(local(rect(S_END,WV-5.8,N_END,WV+5.8)),B+22.6,tiles,16),
    farBlock(local(rect(t0-.3,tb-.3,t1+.3,.3)),B+25,tone),farBlock(local(rect(T-1.5,TV-1.5,T+1.5,TV+1.5)),B+31.5,0x484d58,23),farBlock(local(rect(T-.65,TV-.65,T+.65,TV+.65)),B+40,0x484d58,30),
    farBlock(local(rect(C-4.3,-.2,C+4.3,2.7)),B+6.3,tone),farBlock(local(rect(a0,-1,a1,LAND+1.6)),B+FLOOR,0x8c8982)];
  return {asset,coll,far};
}
