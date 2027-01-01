// Ssuk Island. Local positions in metres, in the two original landmark frames.
// OSM w489958713, w1052632776 to w1052632781, w782703645, w587297629,
// w1052632782, w1052632789 and the elevated walk w940418225.
// Three mapped ellipses set the plan. The OSM roof levels 33, 41, 50,
// 65 and 110 m exaggerate the silhouettes in several ground views. A
// perspective fit to the entrance, dome centres and spire instead suggests
// estimates of 46 m for the main dome, 80 m for the tower and 22 m for the
// spire. The heights remain visual estimates. The perimeter
// glazing, rib spacing and night values are inferred from Commons 63969964,
// 99398375, 132483151, 141044800 and 141044802, News1 6682761 and 3990971,
// NK Economy 3251 and 4745, Tongil News 215477 and 206590.
// No photographic assets. The same capital atlas serves both distances.
import { ShapeUtils, Vector2 } from 'three';
import { PI, TAU, DEG, TEX, cos, sin, abs, min, max, hypot, round, add, turn, mix, tint } from './model-kit.mjs';

const white=0xf0f2ef, pearl=0xdde2df, silver=0xbecace, lead=0x67757e, blue=0x7497ab;
const grey=0x838a8b, dark=0x2c4855, ink=0x1e343d, cream=0xe9e4d8, granite=0xb5b0a6;
const gold=0xffd478, copper=0xa97d3a, grass=0x809b58, fern=0x537944, cedar=0x31584b;
const sides=[-1,1], up=([x,z],y)=>[x,y,z], delta=([x,z],[u,v])=>hypot(x-u,z-v);
const pixel=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const patch=(x,y,w,h)=>[pixel(x,y+h),pixel(x+w,y+h),pixel(x+w,y),pixel(x,y)];
const wash=patch(104,185,42,40), warm=patch(57,161,40,86), glow=patch(61,50,13,14);
const uplight=patch(183.2,233.7,19.5,16);
const dim=patch(150,185,27,60), lamp=[[.4,.23],[.47,.23],[.47,.71],[.4,.71]];

function panel(m,x,z,w,y,t,c,tex=0,uv) {
  const a=x-w/2,b=x+w/2;
  m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],c,tex,uv);
}
function ground(m,x,z,w,d,y,c,tex=0,size=1) {
  const l=x-w/2,r=x+w/2,a=z+d/2,b=z-d/2;
  m.wall([l,y,a],[r,y,a],[l,y,b],[r,y,b],c,tex,w/size,d/size);
}
function step(m,x,z,w,d,y,c,spacing=.95) {
  m.box(x,z,w,d,-.75,y-.044,granite);
  ground(m,x,z,w,d,y,c,TEX.paving,spacing);
  m.tread(x,z,w,d,y);
}
function edge(m,[x,z],[u,v],fn) {
  m.frame((x+u)*.5,(z+v)*.5,Math.atan2(v-z,u-x),()=>fn(hypot(u-x,v-z)));
}
function shade(m,x,z,w,d,y,t) {
  // Walking camera queries the vertical edges of overhead colliders.
  const n=Math.ceil(w/.85),k=Math.ceil(d/.85);
  for(let i=0;i<n;i++)m.rect(x+w*((i+.5)/n-.5),z,w/n,d,t,y-.39);
  for(let i=0;i<k;i++)m.rect(x,z+d*((i+.5)/k-.5),w,d/k,t,y-.39);
}
function slab(m,a,b,y,t,c,tex=0,uv) {
  m.face(up(b,y),up(a,y),up(a,t),up(b,t),c,tex,uv);
}
function strip(m,a,b,c,d,y,color,tex=0,uv) {
  m.face(up(a,y),up(b,y),up(c,y),up(d,y),color,tex,uv);
}
function collar(m,x,z,r,w,y,c,n=24,tex=0,uv) {
  const v=(i,k)=>[x+k*cos(i*TAU/n),z+k*sin(i*TAU/n)];
  for(let i=0;i<n;i++)strip(m,v(i,r),v(i+1,r),v(i+1,r-w),v(i,r-w),y,c,tex,uv);
}
function oval(x,z,w,d,angle) {
  const a=angle*DEG,o=[x,z];
  return {
    x,z,w,d,a,
    point:(t,inset=0)=>add(o,turn((w-inset)*cos(t),(d-inset)*sin(t),a)),
    local:(u,v)=>turn(u-x,v-z,-a),
    // Inset along the true surface normal, for equally deep window reveals.
    normal(t,r=0) {
      const u=cos(t),v=sin(t),h=r/hypot(u*d,v*w);
      return add(o,turn(u*(w-h*d),v*(d-h*w),a));
    },
    inside(p,r=0) {
      const [u,v]=this.local(...p);
      return (u/(w-r))**2+(v/(d-r))**2<1;
    }
  };
}
function arcs(o,n) {
  // Sample by distance. A uniform angle bunches all the V frames at the tips.
  const s=[0],N=432,t=TAU/N;
  for(let i=1;i<=N;i++)s.push(s[i-1]+delta(o.point((i-1)*t),o.point(i*t)));
  const a=[];
  for(let i=0,j=1;i<=n;i++){
    const d=i*s[N]/n;
    while(j<N&&s[j]<d)j++;
    a.push((j-1+(d-s[j-1])/(s[j]-s[j-1]))*t);
  }
  return a;
}
function rim(m,o,r,y,t,c,n,tex=0,uv) {
  for(let i=0;i<n;i++)slab(m,o.point(i*TAU/n,r),o.point((i+1)*TAU/n,r),y,t,c,tex,uv);
}
function shell(m,o,r1,r2,y,c,n,tex=0,uv) {
  for(let i=0;i<n;i++){
    const p=i*TAU/n,q=(i+1)*TAU/n;
    strip(m,o.point(p,r1),o.point(q,r1),o.point(q,r2),o.point(p,r2),y,c,tex,uv);
  }
}
function lens(m,x,z,r,y,h,main=false) {
  const n=m.near?(main?40:18):(main?22:10);
  const k=m.near?(main?8:4):3;
  const pos=(i,j,R=r)=>{
    const lon=(i+.5*(j&1))*TAU/n,lat=PI*j/(2*k);
    return [x+R*cos(lat)*cos(lon),y+h*sin(lat)+(R-r)*sin(lat),z+R*cos(lat)*sin(lon)];
  };
  const cap=[x,y+h,z];
  for(let j=0;j<k;j++)for(let i=0;i<n;i++) {
    const a=pos(i,j),b=pos(i+1,j),p=i+(j&1),c=pos(p,j+1),d=pos(p+1,j+1);
    const cl=tint([0x345462,0x375b67,0x41636c,0x4b717d,0x577e89][min(4,Math.floor(5*j/k))],1+.034*((i*7+j)%5));
    // An alternating triangular grid keeps a single pole with no collapsed faces.
    m.tri(b,a,j===k-1?cap:c,cl,TEX.clock,glow);
    if(j<k-1)m.tri(b,c,d,tint(cl,1.065),TEX.clock,glow);
    if(!m.near)continue;
    const line=(u,v,ww)=>{
      const x=u[0]-v[0],z=u[2]-v[2],l=ww/hypot(x,z);
      const bump=([x,y,z],f)=>[x+f[0],y+.012,z+f[1]];
      const offset=[l*z,-l*x],opposite=[-l*z,l*x];
      m.face(bump(u,offset),bump(v,offset),bump(v,opposite),bump(u,opposite),silver);
    };
    const aa=pos(i,j,r+.092),bb=pos(i+1,j,r+.092);
    const cc=j===k-1?[x,y+h+.092,z]:pos(p,j+1,r+.092);
    line(aa,bb,.064);
    line(aa,cc,.063);
    if(j!==k-1)line(bb,cc,.063);
  }
  m.ring(x,z,r+.81,r+.81,y-.93,r+.19,r+.19,y+.07,pearl,n,null);
  rim(m,oval(x,z,r+.46,r+.46,0),0,y-.41,y-.17,cream,n,TEX.flame,lamp);
}

// The three crossing orbits have different axes, roof widths and ground setbacks.
const levels={bottom:17.84,middle:22.88,top:28.92};
const high=oval(.25,2.16,95.78,45.16,13.47);
const middle=oval(3.15,-.30,93.71,36.68,73.48);
const low=oval(5.26,-.68,118.51,39.07,-45.30);
const facing=high.a-PI/2;
function podiumBay(m,o,a,b,h,front,back,covered) {
  const A=o.normal(a,10.2),B=o.normal(b,10.2);
  if(covered)return;
  const Y=h-.98;
  const storeys=o===high?2:1;
  m.wall(up(A,-.84),up(B,-.84),up(A,Y),up(B,Y),pearl,m.near?TEX.stone:TEX.office,3,storeys*2);
  if(!m.near||front||back)return;
  edge(m,B,A,W=>{
    const q=min(.83,W*.208);
    panel(m,0,.052,W,.19,1.38,lead);
    for(let j=0;j<storeys;j++) {
      const y=1.41+j*5.51,t=y+3.16;
      for(const s of [-1,0,1]){
        const x=s*q*1.12;
        panel(m,x,.063,q,y-.22,t+.12,granite);
        panel(m,x,.09,q*.79,y,t,ink,TEX.clock,(j||W>4.1)?dim:warm);
        panel(m,x,.138,q*.82,t-.75,t-.64,silver);
      }
      if(j)panel(m,0,.08,W,y-1.21,y-.918,cream);
    }
    if(W>3.2){
      const l=-W*.5,x=l+.26;
      panel(m,x,.164,.32,.4,Y,tint(white,.95));
      m.face([l,.41,0],[x-.16,.41,.164],[x-.16,Y,.164],[l,Y,0],silver);
    }
  });
}
function brace(m,p,q,w,yaw) {
  const [x,y,z]=p,[u,t,v]=q;
  if(!m.near){
    const a=sin(yaw)*w*.55,b=cos(yaw)*w*.55;
    m.face([x-a,y,z+b],[x+a,y,z-b],[u+a,t,v-b],[u-a,t,v+b],white,TEX.clock,wash);
    return;
  }
  m.beam(p,q,w,white,5);
  const len=hypot(v-z,u-x);
  const f=k=>[x+k*(u-x),y+k*(t-y),z+k*(v-z)];
  const s=sin(yaw)*w*.49,c=cos(yaw)*w*.49;
  const out=(k,h)=>{
    const [x,y,z]=f(k);
    return [x+c*1.18+s*h,y,z+s*1.18-c*h];
  };
  if(len>.05)m.face(out(.008,-.72),out(.008,.72),out(.99,.72),out(.99,-.72),white,TEX.clock,uplight);
}
function orbit(m,o,roof,bays,others) {
  const A=roof-15.49,B=roof-1.88,n=bays*(m.near?2:1),angles=arcs(o,n);
  const end=o===high?15.7:12.7;
  const foot=o===low?6.24:10.2;
  // The stone drum is narrower than the eaves. The low drum reaches the
  // plinth edge because its setback would otherwise leave a head-height lip.
  const circle=r=>angles.slice(0,n).map(t=>o.normal(t,r));
  m.block(circle(foot),roof);
  if(o!==low)m.block(circle(6.4),roof,A-1.11);
  const ceiling=(t)=>o.normal(t,5.2);
  const window=(t)=>o.normal(t,9.53);
  for(let i=0;i<n;i++){
    const a=angles[i],b=angles[i+1],t=(a+b)*.5;
    const baseA=o.normal(a,foot),baseB=o.normal(b,foot);
    const loc=o.local(...o.normal(t,foot)),front=o===high&&loc[0]>0&&abs(loc[1])<end;
    const back=o===high&&loc[0]<0&&abs(loc[1])<8;
    const A1=window(a),B1=window(b),A2=ceiling(a),B2=ceiling(b);
    const exposed=!others.some(u=>u.inside(o.normal(t,2.3),12));
    const concealed=[high,middle,low].some(u=>u!==o&&u.inside(o.normal(t,foot),12));
    if(o!==low)podiumBay(m,o,a,b,A,front,back,concealed);
    else if(!concealed) {
      slab(m,baseA,baseB,-.93,A-1,lead);
      if(m.near)slab(m,o.normal(a,foot-.04),o.normal(b,foot-.04),.34,A-1.35,blue,TEX.glass,[[0,0],[.37,0],[.37,.11],[0,.11]]);
    }
    if(!exposed)continue;
    const pl=o.normal(a,6.01),pr=o.normal(b,6.01);
    if(o!==low)strip(m,baseA,baseB,pr,pl,A-1.04,lead);
    slab(m,pl,pr,A-1.04,A,pearl);
    strip(m,pl,pr,B1,A1,A,silver);
    const c=i%6>3?0xa0c2c6:0x98babc;
    m.wall(up(B1,A-.02),up(A1,A-.02),up(B2,B+.02),up(A2,B+.02),c,TEX.glass,3,5);
    if(m.near){
      const v=t=>mix(up(A1,A),up(A2,B),t),u=t=>mix(up(B1,A),up(B2,B),t);
      const lean=(p,r)=>[p[0]+r*(A2[0]-A1[0]),p[1],p[2]+r*(A2[1]-A1[1])];
      const belt=(h,k,r,color,tex=0,uv)=>m.face(lean(u(h),r),lean(v(h),r),lean(v(k),r),lean(u(k),r),color,tex,uv);
      const cap=(h,r,s,c)=>m.face(lean(u(h),r),lean(v(h),r),lean(v(h),s),lean(u(h),s),c);
      belt(.438,.565,.014,lead);
      belt(.475,.48,.032,white,TEX.clock,glow);
      for(const f of [.444,.534]){
        belt(f,f+.018,.058,silver);
        cap(f+.018,0,.058,pearl);
      }
      belt(.056,.065,.018,lead);
      const rib=(p,q,r)=>mix(lean(p,.024),lean(q,.024),r);
      m.face(rib(v(0),u(0),0),rib(v(0),u(0),.031),rib(v(1),u(1),.031),rib(v(1),u(1),0),silver);
      if(o===high&&abs(loc[1])<21.8&&loc[0]>0)
        for(let k=0;k<10;k++){
          const j=.381+.043*k;
          belt(j,j+.007,.068,pearl);
        }
    }
    if(!m.near||!(i&1)){
      const base=o.normal(a,8.21);
      const angle=Math.atan2((A2[1]-A1[1]),A2[0]-A1[0]);
      for(const s of sides){
        const u=angles[(n+i+s)%n],p=mix(o.normal(u,3.79),o.normal(a,3.79),m.near?.072:.52);
        brace(m,up(base,A+.04),up(p,B+.16),o===high?.644:.562,angle);
      }
      if(m.near){
        m.ring(...base,1.01,1.01,A-.03,.82,.82,A+.46,pearl,6,null);
        collar(m,...base,1.17,.21,A+.071,white,8,TEX.flame,lamp);
      }
    }
    // Thin aluminium edge over a recessed, shaded soffit.
    const L=o.point(a,.85),R=o.point(b,.85);
    strip(m,A2,B2,R,L,B,silver);
    m.face(up(L,B),up(R,B),up(o.point(b,0),roof-.86),up(o.point(a,0),roof-.86),white);
    if(m.near){
      slab(m,o.point(a,1.32),o.point(b,1.32),B-.21,B+.15,white,TEX.flame,lamp);
      for(let j=1;j<=3;j++){
        const d=-.62*j;
        slab(m,o.point(a,d),o.point(b,d),roof-1.04,roof-.88,pearl);
      }
      edge(m,o.point(a,0),o.point(a,-1.98),w=>ground(m,0,0,w,.16,roof-.87,grey));
      slab(m,o.normal(a,6),o.normal(b,6),A-.48,A-.33,white,TEX.clock,glow);
    }
  }
  orbitRoof(m,o,roof,n,others);
}
function orbitRoof(m,o,h,res,others) {
  const n=res;
  const inner=o===high?10.2:10.8;
  const y=h-.87;
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n;
    if(others.some(u=>u.inside(o.point((a+b)*.5),13)))continue;
    const L=o.point(a),R=o.point(b);
    const l=o.point(a,inner),r=o.point(b,inner);
    m.face(up(L,y),up(R,y),up(r,h),up(l,h),white);
    slab(m,l,r,y-.58,h,silver);
    if(m.near){
      const rim=(s,t,k)=>mix(up(o.point(s,t),y+.053),up(o.point(s,inner),h+.053),k);
      const e=(s,k)=>rim(s,0,k);
      m.face(e(a,.16),e(b,.16),e(b,.19),e(a,.19),silver);
      m.face(e(a,.013),e(b,.013),e(b,.052),e(a,.052),silver);
      m.face(e(a,.21),e(a,.96),mix(e(a,.96),e(b,.96),.025),mix(e(a,.21),e(b,.21),.025),silver);
    }
    m.tri(up([o.x,o.z],y-.19),up(l,y-.19),up(r,y-.19),o===low?dark:grass);
  }
}

// Long strips of roof glazing visible between the eaves of the lowest orbit.
// The green terraces have a different surface, crossed by curved light paths.
function skyRoof(m) {
  const h=levels.bottom-.916;
  m.frame(low.x,low.z,low.a,()=>{
    const n=m.near?31:13;
    for(const s of sides) {
      const grid=(i,j)=>{
        const t=-1+i*2/n,z=t*(low.d-11.5),x=(low.w-11.6)*Math.sqrt(1-t*t);
        return [s*(31+j*max(5,x-31)),h+.37*(1-t*t)+.28*Math.sin(j*PI),z];
      };
      const k=m.near?5:1;
      for(let i=0;i<n;i++)for(let j=0;j<k;j++){
        const a=grid(i,j/k),b=grid(i+1,j/k),c=grid(i+1,(j+1)/k),d=grid(i,(j+1)/k);
        m.face(a,b,c,d,i%2?0x466573:0x506c78);
        if(!m.near)continue;
        const top=([x,y,z])=>[x,y+.061,z];
        m.face(top(a),top(d),top(mix(d,c,.095)),top(mix(a,b,.095)),silver);
      }
    }
  });
  for(const [o,y] of [[middle,levels.middle-.928],[high,levels.top-.95]]){
    const panel=(x,z,w,d)=>ground(m,x,z,w,d,y,pearl);
    m.frame(o.x,o.z,o.a,()=>{
      for(const s of sides) {
        panel(54.5*s,0,42.7,1.24);
        if(!m.near)continue;
        panel(70.4*s,0,.93,24.85);
        collar(m,53*s,0,18,.91,y+.056,silver,28);
      }
    });
  }
  if(m.near) {
    // A raised oval gallery traces the nucleus. Its supports stand above
    // the service paths on the top terrace, never in the street collider.
    const ring=oval(2.99,2.72,53.85,32.23,13.47);
    shell(m,ring,0,3.09,30.26,white,56);
    rim(m,ring,0,29.61,30.26,silver,56);
    rim(m,ring,3.09,29.61,30.24,cream,56);
    shell(m,ring,0,3.09,29.61,lead,56);
    for(let i=0;i<16;i++)m.disc(...ring.point(i*TAU/16,1.5),.45,27.68,29.68,pearl,6);
    for(const [x,z,w,d,t] of [[-49,-4,13,29,32.56],[-36,-14,10,8,32.12],[-33,7,9,6,31.88]])m.frame(high.x,high.z,high.a,()=>{
      m.box(x,z,w,d,27.82,t,pearl,TEX.panel,4,4);
      m.box(x,z,w+.64,d+.72,t-.26,t+.3,white);
      m.box(x,z,w-.9,d-.83,t+.25,t+.41,silver);
    });
  }
  lens(m,3.3,3.62,29.52,29.12,m.near?16.78:16.88,true);
  lens(m,73.28,5.78,8.48,28.23,5.69);
  lens(m,-1.9,-64.945,8.53,22.34,5.54);
  lens(m,-15,-32.26,6.63,28.29,4.13);
  lens(m,-40.51,73.38,8.1,17.23,5.11);
}

// Individually drawn brass strokes. The sign bends with the projecting glass
// above the central doorway, between the aluminium sunshades and the V frames.
function insignia(m) {
  function stroke(points,w,c=gold) {
    for(let i=1;i<points.length;i++) {
      const [x,y]=points[i-1],[u,v]=points[i],l=.5*w/hypot(u-x,v-y);
      const a=(v-y)*l,b=(x-u)*l,p=(u,v,k)=>{
        const X=.71*u,Y=20.64+.69*(v-35.5);
        return [X,Y,88.02+(Y-13.43)*.318-.032*X*X+k];
      };
      const l1=p(x-a+b*.38,y-b-a*.38,0),l2=p(u-a-b*.38,v-b+a*.38,0);
      const r1=p(x+a+b*.38,y+b-a*.38,0),r2=p(u+a-b*.38,v+b+a*.38,0);
      const down=([x,y,z])=>[x,y-.045,z-.225];
      m.face(l1,l2,r2,r1,c,TEX.clock,glow);
      if(m.near){
        m.face(l1,l2,down(l2),down(l1),copper);
        m.face(r1,r2,down(r2),down(r1),copper);
      }
    }
  }
  const ell=(x,y,a,b,t,n=16)=>Array.from({length:n+1},(_,i)=>add([x,y],turn(a*cos(i*TAU/n),b*sin(i*TAU/n),t)));
  for(const t of [-.976,.976,-.027])stroke(ell(0,35.52,4.21,1.17,t,m.near?24:12),.39);
  stroke(Array.from({length:17},(_,i)=>[-4.68+.61*i,37.11-.047*(i-6)**2]),.49);
  for(const [x,y,r] of [[0,35.64,.77],[-4.11,35.8,.7],[2.13,38.67,.7],[2.39,32.68,.71]]){
    stroke(ell(x,y,r*.51,r*.51,0,12),r);
  }
  if(!m.near)return;
  // 과학기술전당. The 10 by 10 grid is local to each syllable.
  const glyphs=[
    [[0,1,5,1,5,6],[3,4,3,8],[0,8,6,8],[7,0,7,10],[7,4,9,4]],
    [[1,.4,5,.4],[0,2,6,2],ell(3,4.3,2.1,1.45,0,12).flat(),[7,0,7,6],[7,3,9,3],[1,7.5,7,7.5,7,10]],
    [[0,1,5,1,5,4,4,6,1,8],[8,0,8,10]],
    [[4.5,0,4.5,.8,1,3.1],[4.5,.8,8,3.1],[0,4.35,9,4.35],[4.5,4.35,4.5,5.9],[1,6,8,6,8,7.95,1,7.95,1,10,8.4,10]],
    [[0,1,5.5,1],[3,1,3,3,0,6.2],[3,3,5.7,6.1],[5.5,3.3,8,3.3],[8,0,8,7],[1.5,7,1.5,9.8,8.35,9.8]],
    [[5,1,.2,1,.2,5,5,5],[7,0,7,5.4],[7,2.5,9,2.5],ell(4.4,8.07,2.8,2.01,0,14).flat()]
  ];
  glyphs.forEach((letters,i)=>letters.forEach(line=>{
    const pts=[];
    for(let j=0;j<line.length;j+=2)pts.push([(i-2.5)*3.27+(line[j]-4.5)*.267,30.97-line[j+1]*.265]);
    stroke(pts,.258);
  }));
}

function doors(m,x,z,w,y,t,n) {
  const span=w/n;
  panel(m,x,z,w,y,t,ink);
  for(let i=0;i<n;i++){
    const u=x-w/2+(i+.5)*span;
    panel(m,u,z+.03,span-.095,y+.085,t-.095,i%2?0x809ca7:0x9cb2b5,TEX.clock,i%3?dim:warm);
    if(!m.near)continue;
    for(const [off,h] of [[0,.17],[1.01,.065],[2.82,.09]])
      panel(m,u,z+.085,span-.036,y+off,y+off+h,silver);
    panel(m,u+span*.5-.025,z+.098,.086,y,t,pearl);
    const a=u+(i%2?-1:1)*span*.37;
    m.box(a,z+.19,.063,.077,y+.93,y+1.73,gold);
    for(const v of [1,1.68])m.box(a,z+.146,.081,.19,y+v,y+v+.054,copper);
  }
}
function entryColumn(m,x,z,y,t,w) {
  const n=m.near?10:6;
  if(!m.near){m.ring(x,z,w,w,y-.14,w*.78,w*.78,t,white,n,null);return;}
  m.ring(x,z,w*1.33,w*1.33,y-.032,w*1.26,w*1.26,y+.17,lead,n,null);
  m.ring(x,z,w*1.23,w*1.23,y+.158,w*.86,w*.86,y+.639,granite,n,null);
  m.ring(x,z,w*.85,w*.85,y+.61,w*.75,w*.75,t,white,n,null,0,TEX.stone,3);
  m.ring(x,z,w*.92,w*.92,t-.76,w*1.28,w*1.28,t+.16,silver,n,null);
  if(m.near){
    for(const [k,r,h] of [[.524,1.034,.094],[.767,.91,.17],[t-y-.92,.843,.146]])
      m.ring(x,z,w*r,w*r,y+k,w*r,w*r,y+k+h,lead,n,null);
    for(const s of sides)panel(m,x+w*.38*s,z+w*.79,.094,y+.98,t-.814,cream,TEX.clock,wash);
  }
  m.block(Array.from({length:n},(_,j)=>[x+w*1.28*cos(j*TAU/n),z+w*1.28*sin(j*TAU/n)]),t);
}
function glassFan(m,x,z,w,d,h,t,offset) {
  // Scalloped, glazed drips. Use the quarter points of each arch to
  // share its steel mullions instead of intersecting several solid boxes.
  const n=m.near?12:7;
  const pos=(i,j,y,k=0)=>{
    const a=i*PI/n;
    return [x+(w*.5+k)*cos(a),h+y+1.06*sin(a)*(1-j*.38),z+(d+k)*sin(a)-j*offset];
  };
  for(let i=0;i<n;i++){
    const a=pos(i,0,0),b=pos(i+1,0,0),c=pos(i+1,1,0),e=pos(i,1,0);
    m.face(a,b,c,e,0x93adb9,TEX.glass,[[0,0],[.12,0],[.12,.57],[0,.57]]);
    m.face(a,b,pos(i+1,0,-.23),pos(i,0,-.23),white,TEX.clock,glow);
    if(!m.near)continue;
    for(const r of [.41,.79])m.beam(pos(i,r,-.096),pos(i+1,r,-.096),.146,silver);
    if(i%2===0)m.beam(pos(i,0,-.18),pos(i,1,-.18),.17,white);
    if(i%6===2)m.beam(pos(i,0,.02),[x,t,z-offset],.11,lead);
  }
}
function lobby(m,front) {
  const z=front?86.94:86.45,level=front?1.416:.948;
  const W=front?34.84:18.27,depth=front?10.08:5.98;
  const top=12.37;
  m.frame(high.x,high.z,facing+(front?0:PI),()=>{
    const face=27.6,side=front?13.8:8.94;
    // The circular stone drum meets a shallow straight portal on each side.
    m.box(0,z-6.3,side*2,12.6,-.72,top,granite,TEX.stone,2.71,1.17);
    m.rect(0,z-6.1,side*2,13,top);
    const door=front?10.84:8.52,frame=front?5.48:4.38;
    const glass=(l,r,y,t,c,rows=1)=>m.wall([l,y,z+.083],[r,y,z+.083],[l,t,z+.083],[r,t,z+.083],c,TEX.glass,(r-l)/1.4,rows);
    glass(-side+.43,side-.43,level,front?8.74:6.75,0x90b2ba,4);
    doors(m,0,z+.136,door,level,level+3.37,front?8:6);
    for(const s of sides) {
      const x=(side+frame)*.5*s;
      const width=side-frame;
      m.box(x,z+.23,width-.14,.52,.2,top-.64,cream,TEX.stone,1.68,1.3);
      m.rect(x,z+.23,width-.14,.52,top);
      if(m.near){
        panel(m,x,z+.53,width-.3,level,level+1,lead);
        for(let i=0;i<3;i++) {
          const u=x+(i-1)*width*.316;
          panel(m,u,z+.56,width*.165,level+1.42,front?7.49:5.902,lead,TEX.clock,i===0?warm:dim);
          panel(m,u,z+.615,.116,level+1.41,front?7.51:5.911,pearl);
        }
      }
    }
    const cross=front?8.19:6.48;
    m.rect(0,z+.414,door+.23,.511,level+3.956,level+3.062);
    for(const y of [level+3.33,cross])m.box(0,z+.31,door+.21,.58,y,y+.56,white);
    if(m.near){
      panel(m,0,z+.65,door+.13,level+3.45,level+3.62,cream,TEX.flame,lamp);
      for(let i=-2;i<=2;i++)panel(m,i*frame/3,z+.19,.14,level+3.92,cross,pearl);
    }
    if(front) {
      for(const x of [-11.36,0,11.36])glassFan(m,x,z+7.5,11.43,2.56,8.19,11.29,7.81);
      for(const s of sides) {
        for(const [x,u] of [[5.68,7.5],[17.04,7.5]])entryColumn(m,s*x,z+u,level,11.67,.836);
        for(const x of [5.68,17.04]) {
          const l=x*s;
          m.box(l,z+3.76,.83,8.42,7.83,8.24,pearl);
          m.box(l,z+3.76,.87,8.42,11.23,11.96,silver);
          if(m.near)m.beam([l,8.43,z+7.5],[l,12.26,z+1.2],.36,white);
        }
      }
      m.box(0,z+2.68,face+7.1,6.39,11.71,12.29,pearl);
      m.box(0,z+5.76,face+7.24,.27,12.19,12.46,lead);
      m.rect(0,z+4.45,35.2,10.47,12.47,7.67);
      if(m.near){
        panel(m,0,z+5.921,face+7.07,12.2,12.321,cream,TEX.flame,lamp);
        for(const x of [-11.36,0,11.36]){
          for(let i=-2;i<=2;i++){
            const u=x+i*1.935;
            m.face([u-.266,11.653,z+2.06],[u+.266,11.653,z+2.06],
              [u+.266,11.653,z+2.68],[u-.266,11.653,z+2.68],cream,TEX.flame,lamp);
          }
          for(const u of [-2.4,0,2.4])panel(m,x+u,z+5.975,1.157,11.856,12.006,cream,TEX.clock,glow);
        }
      }
      insignia(m);
    }else{
      for(const x of [-4.86,4.86])glassFan(m,x,z+3.91,9.72,1.54,6.68,8.91,4.17);
      for(const x of sides)entryColumn(m,x*8.32,z+3.21,level,6.91,.725);
      m.rect(0,z+2.45,19,5.9,7.983,6.31);
      if(m.near)for(let j=-4;j<=4;j++){
        const x=j*1.72;
        panel(m,x,z+.13,1.19,8.161,10.832,dark,TEX.clock,dim);
        panel(m,x,z+.17,.086,8.161,10.832,white);
      }
    }
    const edge=z+depth,stairs=front?9:6,d=front?.64:.59;
    const landing=front?W+5.5:W+5.03;
    step(m,0,z+depth/2-.53,landing,depth+1.06,level,cream);
    for(let i=0;i<stairs;i++){
      const a=edge+d*i,t=level-(level-.129)*(i+1)/(stairs+1);
      step(m,0,a+d/2,W,d,t,i%2?pearl:cream,2);
      if(m.near)ground(m,0,a+d-.085,W,.076,t+.021,lead);
    }
    if(m.near)for(const s of sides) {
      for(const r of [0,1]){
        const x=s*(W/2+.83),R=front?1.75:1.55;
        const u=edge+1.32+2.36*r,y=level-.71*r+.19;
        m.box(x,u,R,2.64,-.18,y,granite,TEX.stone,1,.53);
        m.box(x,u,R+.23,2.8,y-.12,y+.149,cream);
        m.rect(x,u,R+.2,2.78,y+.136);
      }
      for(const x of [W*.31,W*.473]){
        const l=x*s,a=edge-.38,b=edge+d*stairs+.43;
        m.beam([l,level+.98,a],[l,1.127,b],.104,silver,6);
        for(const j of [0,.5,1]) {
          const u=a+(b-a)*j,y=level+.98+(1.127-level-.98)*j;
          m.disc(l,u,.055,y-1.16,y,silver,6);
        }
        m.rect(l,(a+b)*.5,.108,b-a+.09,level+.965);
      }
    }
  });
}

export function science(m) {
  orbit(m,low,levels.bottom,58,[middle,high]);
  orbit(m,middle,levels.middle,50,[high]);
  orbit(m,high,levels.top,52,[]);
  skyRoof(m);
  lobby(m,true);
  lobby(m,false);
  plaza(m);
  lawns(m);
}
export function atom(m) {
  towerLobby(m);
  ribbonTower(m);
  tiltedCrown(m);
  towerDoors(m);
  gallery(m);
  towerGarden(m);
}

// Open-air learning shelters. Each interior opening is eccentric. The ring
// and the clear middle are independent of the posts and remain permeable.
function shelter(m,o,hole) {
  const n=m.near?36:18;
  const outer=a=>o.point(a),inner=a=>hole.point(a);
  const edge=(a,k)=>mix(inner(a),outer(a),k);
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n;
    const A=outer(a),B=outer(b),C=inner(b),D=inner(a);
    slab(m,A,B,6.03,6.58,white);
    slab(m,D,C,5.76,6.88,cream);
    m.face(up(A,6.58),up(B,6.58),up(C,6.88),up(D,6.88),pearl);
    strip(m,A,B,C,D,6.03,silver);
    m.block([A,B,C,D],6.99,5.68);
    if(m.near){
      const arc=(q,h)=>up(o.point(q,h),6.07);
      m.beam(arc(a,-.44),arc(b,-.44),.092,white);
      m.beam(arc(a,-.82),arc(b,-.82),.11,silver);
      m.beam(arc(a,-.91),arc(a,.09),.089,white);
      strip(m,edge(a,.29),edge(b,.29),edge(b,.34),edge(a,.34),5.979,cream,TEX.flame,lamp);
      strip(m,edge(a,.9),edge(b,.9),edge(b,.97),edge(a,.97),6.685,blue);
      slab(m,A,B,5.79,5.985,lead,TEX.clock,glow);
    }
  }
  for(let i=0;i<9;i++){
    const a=(i+.5)*TAU/9,p=edge(a,.65);
    const [x,z]=p;
    if(m.near){
      m.disc(x,z,.418,.1,.49,lead,8);
      m.disc(x,z,.271,.48,5.85,pearl,8);
      for(const k of sides){
        m.beam([x,4.11,z],up(edge(a+.109*k,.65),6.14),.18,white,5);
        m.beam([x,5.17,z],up(edge(a,.68+.245*k),6.14),.15,silver);
      }
    }else m.beam([x,0,z],[x,6.05,z],.55,pearl);
    m.rect(x,z,.75,.75,6.12);
  }
  for(const s of sides){
    const a=s*.593,pts=[];
    for(let i=0;i<=5;i++)pts.push(o.point(a+i*.083,2));
    for(let i=1;i<pts.length;i++) {
      const [p,q]=[pts[i-1],pts[i]];
      if(!m.near)continue;
      edgeBench(m,p,q);
    }
  }
}
function edgeBench(m,p,q) {
  edge(m,p,q,w=>{
    m.box(0,0,w,.69,.237,.658,lead);
    m.box(0,0,w,.765,.637,.773,cream);
    m.rect(0,0,w,.74,.76);
  });
}
function spire(m) {
  // The symbol in the forecourt stands on the land side of the fountain.
  // This is separate from both the atomic plan and the tower across the road.
  const n=m.near?24:12;
  const band=(r,y,t,c,R=r)=>m.ring(0,0,r,r,y,R,R,t,c,n,null);

  band(8.74,.274,.672,lead,8.62);
  band(8.62,.672,.82,white,8.25);
  band(8.25,.82,3.39,white,3.62);
  for(let i=0;i<n;i+=m.near?2:1){
    const a=i*TAU/n,b=(i+(m.near?1:.46))*TAU/n;
    const rib=(a,y,r)=>[cos(a)*r,y,sin(a)*r];
    m.face(rib(a,.838,8.321),rib(b,.838,8.321),rib(b,3.36,3.749),rib(a,3.36,3.749),dark);
  }
  band(3.62,3.39,3.67,lead,3.79);
  band(3.79,3.67,4.077,white,4.11);
  band(4.11,4.077,4.44,pearl,2.59);
  band(2.59,4.44,4.78,lead,1.84);
  band(1.84,4.78,5.42,white,2.44);
  band(2.44,5.42,5.72,silver,1.076);
  band(1.076,5.72,6.113,ink,.942);
  for(const [r,y] of [[8.54,.68],[4.09,3.96],[2.08,4.54],[2.42,5.35]])
    rim(m,oval(0,0,r,r,0),0,y,y+.14,cream,n,TEX.flame,lamp);
  const v=(a,y,r)=>[r*sin(a),y,r*cos(a)];
  for(let i=0;i<6;i++){
    const a=i*TAU/6,b=(i+1)*TAU/6;
    for(const [h,k,r,t] of [[6.09,15.16,.963,1.56],[15.16,19.79,1.56,.18]]){
      const p=v(a,h,r),q=v(b,h,r),l=v(a,k,t),d=v(b,k,t);
      m.face(p,q,d,l,i%2?0xe2e3e0:0xb4c0c9,TEX.clock,i%2?glow:wash);
      if(m.near) {
        m.beam(p,l,.078,silver);
        const lift=([x,y,z])=>[x+.045*sin((a+b)*.5),y,z+.045*cos((a+b)*.5)];
        m.face(...[mix(p,q,.444),mix(p,q,.563),mix(l,d,.563),mix(l,d,.444)].map(lift),white,TEX.flame,lamp);
      }
    }
  }
  m.disc(0,0,.139,19.69,22,gold,8);
  if(!m.near)return;
  m.disc(0,0,.37,19.66,19.91,lead,8);
  m.ring(0,0,.35,.35,20.48,.203,.203,20.908,gold,8);
  for(const s of sides)for(let j=0;j<16;j++){
    const a=j*TAU/16,b=(j+1)*TAU/16;
    const k=t=>[.854*cos(t),20.65+.342*sin(t)+.43*s*cos(t),.613*sin(t)];
    m.beam(k(a),k(b),.093,gold);
  }
  m.disc(0,0,.176,21.7,21.98,gold,6);
}
function fountain(m) {
  // Surveyed outlines w782703661 and w782703662 in the entrance frame.
  const lawn=oval(.46,174,38.89,17.86,90),n=m.near?48:22;
  const pts=Array.from({length:n},(_,i)=>lawn.point(i*TAU/n));
  rim(m,lawn,0,.1,.451,cream,n);
  shell(m,lawn,0,.47,.451,white,n);
  for(let i=0;i<n;i++)m.tri(up(pts[i],.415),up(pts[(i+1)%n],.415),[0,.415,174],grass);
  m.block(pts,1.1);
  m.frame(1.04,193.4,0,()=>{
    m.block(Array.from({length:12},(_,i)=>[9.35*sin(i*TAU/12),9.35*cos(i*TAU/12)]),22);
    spire(m);
  });
  const pool=[[.9,151.8],[-2.2,152.4],[-6.2,155.8],[-9.7,161.2],[-11.7,165.9],[-12.2,170.1],[-12.2,175.1],[-11.4,180.3],
    [-10.2,184.4],[-7.4,189.6],[-5.6,186.4],[-3.4,184.5],[-.7,183.4],[2.2,183.3],[4.9,184.1],[7.3,185.7],
    [9.1,188],[11.7,182.9],[13.2,178.9],[13.8,173.4],[13,168.6],[12,163],[10.3,158.6],[7.8,155.1],[3.7,152.3]];
  const center=[.78,169];
  for(let i=0;i<pool.length;i++){
    const a=pool[i],b=pool[(i+1)%pool.length];
    const p=mix(a,center,.044),q=mix(b,center,.044);
    slab(m,a,b,.392,.779,white);
    strip(m,a,b,q,p,.779,white);
    slab(m,p,q,.593,.779,blue);
    m.tri(up(center,.613),up(p,.613),up(q,.613),[0x4a8d9e,0x5599ac,0x4c919f][i%3]);
  }
  // The arcs of the jets are part of the static exterior, with small
  // highlights where the streams return to the pool, not moving geometry.
  if(!m.near)return;
  for(let i=0;i<12;i++){
    const ang=i*TAU/12;
    const x=.64+7.96*cos(ang),z=170+9.54*sin(ang);
    collar(m,x,z,.81,.104,.69,0xb3d4db,10);
    m.disc(x,z,.267,.59,.88,lead,6);
    const p=t=>[x-4.47*t*cos(ang),.84+12.84*t*(1-t)-.17*t,z-4.55*t*sin(ang)];
    for(let j=0;j<8;j++){
      const a=p(j/8),b=p((j+1)/8),u=([x,y,z])=>[x+.089,y,z+.031];
      m.face(a,b,u(b),u(a),0xa3c5d0,TEX.clock,glow);
    }
    const [a,,b]=p(1);
    collar(m,a,b,.66,.101,.696,white,9);
  }
  for(const s of sides)for(let j=0;j<6;j++){
    const x=.79+12.49*s*cos(j*.211),z=189+j*2.99;
    canopy(m,x,z,.731,.727,.51,0x547246,6);
  }
}
function channel(m,s) {
  // Open water w782703663 and w782703664. Keep the adjacent footpaths
  // and the inner plaza at the same height despite the coarse water grid.
  const outer=s>0?[[48.5,151.2],[50.8,157.9],[53,168.3],[52.9,180.1],[49.7,193.6],[45.1,202.1],[38.6,210.8],[31.4,217],[23.6,221.6]]:
    [[46.5,151.4],[48.6,157.4],[50.6,168.4],[50.9,179.5],[47.2,193.4],[42.7,202.3],[35.3,210.8],[28.8,217],[21.1,221.1]];
  const inner=s>0?[[42.1,153.7],[44.6,160],[46.3,166.7],[47.1,174.5],[45.6,184.1],[41.7,193.4],[36.1,202.4],[28.9,210.3],[21.3,215.3]]:
    [[40.6,153.7],[43,160],[44.3,166.1],[44.3,173.7],[43,183.8],[39.8,193.7],[33.1,203.3],[25.5,211.1],[18.5,215.3]];
  const at=([x,z])=>[x*s,z];
  const draw=(a,b,c,d)=>{
    const l=mix(a,d,.083),r=mix(b,c,.083),p=mix(d,a,.083),q=mix(c,b,.083);
    m.block([a,b,c,d],.835);
    slab(m,a,b,.08,.652,cream);
    slab(m,d,c,.08,.652,pearl);
    strip(m,a,b,r,l,.652,white);
    strip(m,d,c,q,p,.652,white);
    strip(m,l,r,q,p,.419,0x47879a);
    if(m.near) {
      slab(m,l,r,.39,.65,blue);slab(m,p,q,.39,.65,blue);
      strip(m,mix(p,l,.12),mix(q,r,.12),mix(q,r,.145),mix(p,l,.145),.465,0xb2d2d3);
    }
  };
  for(let j=1;j<outer.length;j++)draw(at(outer[j-1]),at(outer[j]),at(inner[j]),at(inner[j-1]));
  for(const j of [0,8])edge(m,at(outer[j]),at(inner[j]),w=>{
    m.box(0,0,w,.47,.082,.679,cream);
  });
}

function canopy(m,x,z,y,r,h,c,n) {
  const p=(j,v,k)=>[x+r*k*cos(j*TAU/n),y+v*h,z+r*k*sin(j*TAU/n)];
  for(let j=0;j<n;j++){
    const a=p(j,-.21,1),b=p(j+1,-.21,1),u=p(j,.59,.69),v=p(j+1,.59,.69);
    m.tri([x,y-h,z],a,b,tint(c,.71));
    m.face(b,a,u,v,tint(c,.96-.06*(j%3)));
    m.tri(u,v,[x,y+h,z],tint(c,1.128));
  }
}
function grove(m,x,z,k) {
  const h=6.73+.41*(k%5),bark=0x68503b;
  m.ring(x,z,.231,.231,-.773,.145,.145,h,bark,6,null);
  m.rect(x,z,.51,.51,h);
  if(m.near)for(let j=0;j<3;j++){
    const a=j*2.11+k;
    m.beam([x,3.91+.421*j,z],[x+1.69*sin(a),h+.16,z+1.64*cos(a)],.116,bark);
  }
  m.foliage(()=>{
    canopy(m,x,z,h+.98,2.514,3.03,k%3===0?fern:cedar,m.near?8:5);
    if(m.near)for(let j=0;j<3;j++)canopy(m,x+1.426*sin(j*2.11+k),z+1.45*cos(j*2.11+k),h+.13*j,1.62,1.82,fern,5);
  });
}
function gardenLight(m,x,z,h) {
  if(!m.near)return;
  m.disc(x,z,.26,-.18,.73,lead,6);
  m.ring(x,z,.14,.14,.72,.084,.084,h-.19,silver,6,null);
  m.rect(x,z,.52,.52,h);
  for(const s of sides) {
    const u=x+s*.54;
    m.beam([x,h-.99,z],[u,h-.57,z],.104,silver);
    m.disc(u,z,.245,h-.59,h-.41,lead,6);
    rim(m,oval(u,z,.207,.207,0),0,h-.41,h+.037,cream,6,TEX.flame,lamp);
    m.disc(u,z,.258,h,h+.1,silver,6);
  }
}
function plaza(m) {
  m.frame(high.x,high.z,facing,()=>{
    // The 14 cm stone course covers the mapped pedestrian texture. Its steps
    // meet the upper landing without paving across the vehicle lane to the north.
    const y=.139;
    step(m,0,164.59,114.91,123.72,y,pearl,m.near?1.81:8);
    step(m,0,97.331,45,10.861,y,pearl,m.near?1.81:8);
    step(m,0,-105.53,29.4,23.774,y,pearl,m.near?1.64:7);
    step(m,72.32,127.73,29.73,46.16,y,pearl,m.near?1.79:6);
    step(m,-68.29,127.73,21.67,46.16,y,pearl,m.near?1.79:6);
    shelter(m,oval(-59.41,128.39,18.15,13,135.7),oval(-56.37,125.22,8.87,7.21,126.6));
    shelter(m,oval(66.98,128.88,18.23,12.94,41.5),oval(63.47,126.22,8.86,7.22,34.7));
    fountain(m);
    for(const s of sides){
      channel(m,s);
      if(m.near){
        for(const x of [18,20.12,39.53])ground(m,s*x,119.27,.36,32.6,.188,granite);
        if(s>0)for(const z of [104.18,106.11,117.94,131.04])ground(m,0,z,42.16,.25,.221,granite);
        if(s>0)for(let j=0;j<3;j++)shell(m,oval(.51,174,20.22+j*6.94,41.48+j*5.69,0),0,.206,.182+.009*j,granite,48);
      }
      for(const z of [116.21,139.62,163.77,190.62])gardenLight(m,s*(z<155?39.64:55.43),z,6.153);
      for(let i=0;i<3;i++)grove(m,(61.51+1.162*i)*s,159.75+14.22*i,5+s*i);
      grove(m,s*33.72,98.63,7+s);
    }
  });
}

// North-west tower. Its oval shaft is almost transverse to the high orbit.
// The lower floors splay, the cap leans north, and the dome is offset.
const base=oval(1.50,-.515,37.51,23.74,87.58);
const shaft=oval(1.97,-.38,24.85,13.91,86.85);
function ribbonTower(m) {
  const count=21,n=m.near?48:24,start=10.32,H=2.62;
  const radius=j=>.74-1.987*max(0,1-j/8)**1.53;
  const q=(i,j,r=0)=>shaft.point(i*TAU/n,radius(j)+r);
  if(!m.near) {
    for(let i=0;i<n;i++)for(const [j,k] of [[0,7],[7,count]]){
      const a=q(i,j),b=q(i+1,j),c=q(i+1,k),d=q(i,k),y=start+H*j,t=start+H*k;
      m.wall(up(a,y),up(b,y),up(d,t),up(c,t),0x96b2b6,TEX.glass,3,k-j);
    }
    for(let j=0;j<=count;j++){
      const y=start+H*j,r=j===count?-.72:-1.01;
      for(let i=0;i<n;i++)slab(m,q(i,j,r),q(i+1,j,r),y-.106,y+.793,white);
    }
    return;
  }
  for(let i=0;i<n;i++){
    const a=(i+.5)*TAU/n,u=cos(a),v=sin(a);
    // Embedded blue glass seam on the broad face, white piers on the east.
    const seam=abs(u)<.162,core=v<0&&abs(u)<.365;
    const end=abs(v)<.124;
    for(let j=0;j<count;j++){
      const y=start+H*j,t=y+H;
      const A=q(i,j),B=q(i+1,j),C=q(i+1,j+1),D=q(i,j+1);
      if(end||seam) {
        m.wall(up(B,y),up(A,y),up(C,t),up(D,t),seam?0x638693:0x8db8ca,TEX.glass,2,1);
      }else{
        const lit=((i*43+11*j+j*i*13)%41)<3;
        const color=lit?0xd9c095:core?0xbbd4dc:(i+j)%4?0x91abb9:0x9fb2bb;
        if(lit)m.face(up(A,y),up(B,y),up(C,t),up(D,t),color,TEX.clock,warm);
        else m.wall(up(A,y),up(B,y),up(D,t),up(C,t),color,TEX.glass,2,1);
      }
      const r=seam?-.52:end?-.71:-1.08;
      const a1=q(i,j,r),a2=q(i+1,j,r),h=seam?.29:core?1.202:.781;
      const glass=seam?0xc0d2d1:core?cream:white;
      slab(m,a1,a2,y-.102,y+h,glass);
      strip(m,a1,a2,B,A,y+h,silver);
      strip(m,a1,a2,B,A,y-.102,lead);
      if(!seam&&j%3===0)slab(m,q(i,j,r-.034),q(i+1,j,r-.034),y+.073,y+.167,silver);
      if(!end){
        const from=q(i,j,-.29),to=q(i,j+1,-.29);
        const w=core?.18:.072;
        m.face(up(from,y),up(mix(from,q(i+1,j,-.29),w),y),up(mix(to,q(i+1,j+1,-.29),w),t),up(to,t),silver);
      }
    }
  }
  for(const t of [-.40,.40]){
    const a=-PI/2+t;
    m.beam(up(shaft.point(a,-2.26),10.18),up(shaft.point(a,-.01),29.11),.716,white);
    m.beam(up(shaft.point(a,-.01),29.02),up(shaft.point(a,-.01),66.31),.716,white);
  }
}
function tiltedCrown(m) {
  const n=m.near?48:24,Y=65.21;
  const roof=([x,z],h)=>[x,68.88+h-.092*z,z];
  const base=([x,z],h)=>[x,66.97+h-.019*z,z];
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n;
    const A=shaft.point(a,-.45),B=shaft.point(b,-.45),c=shaft.point(b,3.48),d=shaft.point(a,3.48);
    m.face(up(A,Y),up(B,Y),base(B,0),base(A,0),white);
    m.face(base(A,0),base(B,0),base(c,0),base(d,0),silver);
    m.wall(base(d,-.24),base(c,-.24),roof(d,.14),roof(c,.14),0x7e98a4,TEX.glass,2,1);
    const U=shaft.point(a,-2.79),V=shaft.point(b,-2.79);
    m.face(roof(U,.35),roof(V,.35),roof(V,-.28),roof(U,-.28),white);
    m.tri(roof(U,.35),roof(V,.35),roof([shaft.x,shaft.z],.35),silver);
    m.face(roof(U,-.28),roof(V,-.28),roof(c,-.28),roof(d,-.28),pearl);
    m.face(roof(U,-.27),roof(V,-.27),roof(V,-.498),roof(U,-.498),cream,TEX.flame,lamp);
    if(!m.near)continue;
    const top=shaft.point(a,-1.91);
    if(i%2===0)m.beam(base(A,-.19),roof(top,-.32),.346,pearl,5);
    const u=shaft.point(a,-1.86),v=shaft.point(b,-1.86);
    m.face(roof(u,.367),roof(v,.367),roof(v,.487),roof(u,.487),lead);
    m.face(roof(A,.439),roof(B,.439),roof(c,.439),roof(d,.439),white);
    m.face(base(shaft.point(a,-.503),-.32),base(shaft.point(b,-.503),-.32),base(shaft.point(b,-.503),-.124),base(shaft.point(a,-.503),-.124),silver);
  }
  const x=1.925,z=1.354,r=10.29;
  m.disc(x,z,r+.52,67.18,69.91,pearl,n);
  rim(m,oval(x,z,r+.56,r+.56,0),0,68.91,69.63,cream,n,TEX.clock,glow);
  lens(m,x,z,r,69.78,m.near?10.12:10.22,true);
}
function towerLobby(m) {
  const bays=24,n=m.near?bays*2:bays,angles=arcs(base,n);
  const glass=r=>base.normal(r,4.32),lower=angles.slice(0,n).map(glass);
  m.block(lower,10.31);
  m.block(angles.slice(0,n).map(t=>base.normal(t,2.92)),9.41,.728);
  m.block(angles.slice(0,n).map(t=>base.normal(t,2.25)),9.41,2.194);
  m.block(angles.slice(0,n).map(a=>base.point(a,.32)),10.41,8.81);
  // The splayed struts stand outside the glass. Their feet leave clear
  // access to the doors, with the building passage dropping to the south.
  for(let i=0;i<n;i++){
    const a=angles[i],b=angles[i+1],A=glass(a),B=glass(b);
    const L=base.normal(a,2.22),R=base.normal(b,2.22);
    const u=base.point(a,-.29),v=base.point(b,-.29);
    const [x,z]=mix(A,B,.5),gate=x<0&&z>-11.6&&z<7.33;
    const blade=!gate&&x<0&&(abs(z-13.1)<2.86||abs(z+17.53)<2.34);
    if(blade)m.face(up(A,-.42),up(B,-.42),up(R,9.37),up(L,9.37),cream,TEX.stone);
    else m.wall(up(B,-.417),up(A,-.417),up(R,9.37),up(L,9.37),0x96b9ce,TEX.glass,2,3);
    slab(m,u,v,9.46,10.05,white);
    m.face(up(u,9.46),up(v,9.46),up(R,9.37),up(L,9.37),silver);
    m.tri(up(u,10.05),up(v,10.05),[1.5,10.05,-.52],cream);
    if(m.near){
      const e=k=>mix(up(A,-.41),up(L,9.4),k),f=k=>mix(up(B,-.41),up(R,9.4),k);
      const bar=(h,k,r=.12)=>{
        const lift=([x,y,z])=>[x+(L[0]-A[0])*r,y,z+(L[1]-A[1])*r];
        m.face(lift(e(h)),lift(f(h)),lift(f(k)),lift(e(k)),pearl);
      };
      if(!blade){
        bar(.363,.388);bar(.572,.594);bar(.627,.649);bar(.869,.893);
      }
      slab(m,base.normal(a,4.07),base.normal(b,4.07),-.48,.61,lead);
      slab(m,base.point(a,-.34),base.point(b,-.34),9.57,9.74,cream,TEX.clock,glow);
      strip(m,u,v,base.point(b,2.16),base.point(a,2.16),10.19,pearl);
    }
    if((m.near&&(i&1))||blade||gate||z>27.94&&abs(x-2)<4.1)continue;
    const p=base.normal(a,3.62);
    if(p[0]<0&&abs(p[1]+2.1)<9.02)continue;
    m.rect(...p,.59,.59,9.58);
    for(const s of sides){
      const r=base.normal(angles[(i+s+n)%n],1.44);
      brace(m,up(p,.06),up(mix(p,r,m.near?.847:.45),9.39),.35,Math.atan2(p[1],p[0]-2));
    }
  }
  if(m.near){
    // Oblong skylight set behind the main shaft.
    m.box(2.08,29.38,10.6,7.52,10.013,10.23,silver);
    ground(m,2.08,29.38,9.84,6.97,10.27,blue,TEX.glass,1.5);
    for(let j=-3;j<=3;j++)ground(m,2.08+j*1.312,29.38,.127,7.21,10.34,pearl);
  }
}

// Portal position and canopy depth are estimates. The busy forecourt in
// the 2024 photograph is on the west, next to the short service loop.
function towerDoors(m) {
  m.frame(-19.63,-2.28,PI/2,()=>{
    m.box(0,-2.394,15.64,4.788,-.32,7.1,pearl,TEX.panel,1.52,1.26);
    m.rect(0,-2.194,15.64,5.188,7.11);
    m.wall([-7.73,.16,.061],[7.73,.16,.061],[-7.73,6.83,.061],[7.73,6.83,.061],0x94a6b2,TEX.glass,11,2);
    doors(m,0,.12,7.147,.522,4.06,6);
    for(const s of sides) {
      const x=s*5.864;
      m.box(x,.225,1.01,.83,-.198,7.16,silver,TEX.panel,.51,1.26);
      m.rect(x,.225,1.01,.83,7.16);
      if(m.near) {
        panel(m,x,.686,.162,.89,4.86,cream,TEX.flame,lamp);
        panel(m,x,.695,.273,5.49,6.89,lead);
        m.box(s*4.26,.091,.214,.381,.31,4.951,white);
      }
    }
    m.box(0,1.38,12.88,3.82,4.946,5.45,white);
    shade(m,0,1.38,12.88,3.82,4.946,5.45);
    if(m.near){
      panel(m,0,3.312,12.79,5.05,5.13,gold,TEX.flame,lamp);
      m.box(0,1.35,12.97,4,5.4,5.663,silver);
      for(let j=-3;j<=3;j++){
        const x=j*1.74;
        m.beam([x,5.628,2.91],[x,6.98,.057],.071,lead);
        m.beam([x,4.92,.14],[x,4.92,3.23],.173,lead);
      }
    }
    step(m,0,.934,14.06,2.19,.522,cream);
    step(m,0,2.355,12.26,.65,.388,silver);
    step(m,0,3.005,12.26,.65,.254,pearl);
    step(m,0,4,15.48,1.34,.12,cream);
    for(const s of sides) {
      const x=s*6.589;
      if(m.near) {
        m.box(x,2.61,.92,1.43,-.076,.62,white);
        m.rect(x,2.61,.92,1.43,1.77);
        m.disc(x,2.61,.418,.6,.81,lead,6);
        canopy(m,x,2.61,1.15,.493,.585,fern,8);
      }
    }
  });
}
function gallery(m) {
  // The main roof overhang ends well before the recessed stone wall.
  // Extend only the last enclosed bay to meet it, above the open path.
  const x=1.96,start=31.86,end=132.48,d=end-start,z=.5*(start+end),w=6.13;
  m.box(x,z,w,d,7.24,9.696,0x9cb8c2,TEX.glass,2.03,2.66);
  m.box(x,z,w+.32,d+.12,6.99,7.34,pearl);
  m.box(x,z,w+.66,d+.02,9.631,10.083,white);
  m.rect(x,z,w+.66,d+.12,10.12,6.964);
  for(const p of [40.73,59.81,76.66,92.56,107.71]){
    m.frame(x,p,0,()=>{
      m.ring(0,0,.57,.57,-.648,.46,.46,6.98,pearl,m.near?8:5,null);
      m.rect(0,0,1.06,1.06,7.17);
      if(m.near){
        m.box(0,0,5.6,.89,6.484,7.037,white);
        m.disc(0,0,.693,-.054,.62,lead,8);
        for(const s of sides)m.beam([0,5.23,0],[s*2.24,6.674,0],.459,white);
      }
    });
  }
  if(!m.near)return;
  for(const s of sides)m.frame(x,z,s*PI/2,()=>{
    const l=w/2+.05;
    panel(m,0,l,d,7.358,7.55,lead);
    panel(m,0,l+.33,d,9.755,9.875,cream,TEX.clock,glow);
    const n=34;
    for(let j=0;j<n;j++){
      const u=d*((j+.5)/n-.5);
      const width=j%3?.131:.234;
      panel(m,u,l+.051,width,7.41,9.676,white);
      if(j%4===1)panel(m,u+.62,l+.09,.68,7.73,9.49,blue,TEX.clock,warm);
    }
  });
}
function towerGarden(m) {
  for(const [i,p] of [[30.11,-18.97],[32.08,12.73],[19.59,32.34],[17.61,40.33],[34.77,35.23],
    [-9.83,73.551],[12.11,84.18],[-12.87,100.43]].entries())grove(m,...p,3+i);
  for(const [x,z] of [[-16.54,-37.26],[12.22,-42.63],[38.07,18.93],[26.43,39.14],[-19.73,41.41]])gardenLight(m,x,z,5.64);
  if(!m.near)return;
  for(const [x,z] of [[-11.72,-41.37],[2.66,-43.16],[14.94,-31.25],[22.74,-20.22],[21.56,26.87]]){
    m.ring(x,z,2.33,1.14,-.92,2.32,1.15,.535,cream,10,fern);
    m.rect(x,z,4.41,2.09,1.84);
    for(const k of [-1,0,1])canopy(m,x+k*1.19,z,.972,.871,.782+k*.17,k?fern:cedar,7);
  }
}

// Mapped lawns sit on the level parts of the island. The northern strip
// stops before the river slope. Preserve the gaps for the service loop,
// the rear entrance, the bridge footings and the south footpaths.
function turf(m,pts,c) {
  const p=pts.map(([x,z])=>new Vector2(x,z));
  for(const [i,j,k] of ShapeUtils.triangulateShape(p,[]))
    m.tri(up(pts[i],.047),up(pts[k],.047),up(pts[j],.047),c);
  if(!m.near)return;
  for(let i=0;i<pts.length;i++)edge(m,pts[i],pts[(i+1)%pts.length],w=>ground(m,0,0,w,.357,.086,granite));
}
function lawns(m) {
  // w975305932, w975305934, w940418210, central section of w975305930.
  turf(m,[[-100.8,-51.4],[-96.4,-46.7],[-81.1,-39.9],[-67.5,-45.7],[-53.9,-48.9],[-45,-49.8],
    [-40.1,-75.1],[-34.3,-84.6],[-25.6,-92.2],[-31,-113.7],[-50,-106],[-73.5,-88.4],[-87.1,-75.1],[-97.4,-61.1]],0x829755);
  turf(m,[[-115,3],[-115,14],[-111,35.7],[-104,54.6],[-92.5,73.5],[-86.7,71.6],[-86.7,60.6],[-77,36.1],
    [-69.6,22.9],[-84.5,9.7],[-94.3,-5.4],[-110.4,-3]],0x879b5c);
  turf(m,[[-18.8,83.7],[4.8,127.1],[18.4,129.1],[34.2,126.9],[50.3,120.6],[60.1,114.5],[70.9,101.6],[74.5,90.8],
    [64.4,54],[53.9,56.1],[50.5,75.7],[47.5,83.1],[40.4,90.6],[32.8,94.4],[23.4,94],[12.3,90.7],
    [1.6,84.1],[-9.9,70.5],[-13.7,72.1]],0x809653);
  turf(m,[[-23,-106],[-16,-89.8],[-5,-87.2],[2.4,-83.5],[11.7,-76.4],[17.3,-69.2],[28.1,-76.4],
    [38.1,-82.9],[41,-87.4],[8,-101.6]],0x809657);
  if(m.near){
    // Low, evergreen edging in the foreground, leaving every shelter open.
    for(const [x,z,angle] of [[68.1,102.6,-.94],[43.26,122.18,-.39],[-109.26,32.45,1.36],
      [-101.2,54.31,1.16],[-93.62,-62.7,-.997],[-72.44,-85.44,-.796]]){
      m.frame(x,z,angle,()=>{
        m.box(0,0,7.22,1.286,.04,.52,fern);
        m.rect(0,0,7.38,1.478,1.155);
        for(let i=0;i<5;i++) {
          const u=(i-2)*1.45;
          canopy(m,u,0,.631,.785,.419+.074*(i%2),i%2?cedar:fern,6);
        }
      });
    }
  }
}
