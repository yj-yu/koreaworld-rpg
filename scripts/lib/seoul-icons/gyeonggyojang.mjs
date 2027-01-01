// Gyeonggyojang, a private house of 1938 by the architect Kim Se-yeon, later
// the last seat of the Provisional Government. It stands in a hospital yard and
// the hospital still touches it on the west and the north.
// Sources: OpenStreetMap (outline), the Encyclopedia of Korean Culture (two
// storeys over a cellar, 945.45 m2) and one straight photograph of the south
// front, from which the heights, windows, bays, arches, canopy and roof were
// measured.
// Estimates: the east side, the north side, the depth of the canopy, the doors
// (the photograph shows a hospital entrance, since taken out) and the lit rooms.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { farBlock, fix } from './shared.mjs';
import { masonry } from './masonry.mjs';

const {floor,sin,cos,abs,min,max}=Math;
// u runs from the west to the east corner of the south front, v out to the yard.
const O=[-893.83,-200.1], U=[.9971,-.0761], V=[.0761,.9971];
const P=(u,v)=>[O[0]+u*U[0]+v*V[0],O[1]+u*U[1]+v*V[1]];
const rect=(u,v,a,b)=>[P(a,b),P(u,b),P(u,v),P(a,v)];
const W=26.3, L1=9.75, R1=18.35, C=(L1+R1)/2, IN=-.9, G=50.15;     // wings, middle, level of the yard
const DW=-14.6, DM=-11.9, DE=-15.8;                                // north walls of the west part, middle, east part
const TOP=9.4, EAVE=9.95, E=.85, PITCH=.56, RIDGE=EAVE+(IN-DM+2*E)/2*PITCH;

export function place(heightAt) {
  const [x,z]=P(W/2,-7), g=heightAt(x,z), pin=P(C,2);
  return {
    id:'gyeonggyojang',near:700,name:'경교장',english:'Gyeonggyojang House',gu:'종로구',x,z,h:fix(G+RIDGE-g),r:18,
    base:fix(G-g),
    tile:'-2_-1',
    parcels:[{index:159,was:12.6,h:6,tint:[158,146,120],at:[-878.7,-209.8],
      pts:rect(2.5,-10.4,W-2.5,-2.6).map(p=>p.map(fix)).reverse(),key:'3f896f322b8cffbdeaf10bfce8b479fe53d66cf2bd018c503d5de873f11895ce'}],
    pins:[{x:fix(pin[0]),z:fix(pin[1]),h:14,name:'경교장',english:'Gyeonggyojang House'}],
  };
}

export async function build(site) {
  const k=kit(site,[['stone',[172,164,150]],['dim',[118,111,101]],['white',[190,184,170]],['ochre',[150,125,90]],['jamb',[150,137,108]],['wood',[76,60,50]],
    ['iron',[48,47,46]],['plaster',[178,172,158]],['pipe',[124,126,124]],['copper',[82,80,78]],['step',[150,144,132]],['lamp',[150,146,132],[214,186,132]],['deep',[52,52,52]]],.85,512);
  const {cell,uv,png,box,put,detail,face}=k, {x,z,base:B}=site;
  const m=masonry(k,P,B), {at,dir,side,plane,area,wall,ring,slope,hip,cap,block,turned,sheet,flat}=m;

  // Pale yellow facing brick, long and thin: 3 by 3 m, courses of 6.25 cm.
  cell('brick',0,0,252,252,(u,v,i,j)=>{
    const row=floor(j/5)%48, col=floor((i+(row%2)*10)/20)%12, joint=j%5===4||(i+(row%2)*10)%20===0, h=hash(col+3,row);
    const tone=h>.95?[158,141,111]:mix([181,168,136],[170,155,124],hash(col+31,row));
    return pair(joint?[149,137,112]:tone.map(c=>c*(.96+.06*hash(i>>1,j))),[5,5,4]);
  });
  // Dressed blocks of the plinth, two courses of 0.55 m and a foot. 2.4 by 1.42 m.
  cell('blocks',254,0,124,76,(u,v,i,j)=>{
    const row=j<29?0:j<58?1:2, joint=j===28||j===57||(i+row*31)%60===0, q=hash(floor((i+row*31)/60)%2,row);
    return pair([170,161,148].map(c=>c*(joint?.7:.93+.07*q+.06*hash(i,j)-(j>60?.06:0))),[4,4,4]);
  });
  const flecks=(tone,a=.08)=>(u,v,i,j)=>pair(tone.map(c=>c*(1-a+a*1.4*hash(i,j)+.06*hash(i>>3,j>>4))),[4,4,4]);
  cell('granite',254,78,124,124,flecks([174,166,152]));
  // Slates laid point down, 2.4 by 2.4 m.
  cell('slate',380,0,124,124,(u,v,i,j)=>{
    const a=i+j, b=i-j+240, line=a%12===0||b%12===0, h=hash(floor(a/12)%10+floor(b/12)%10*13,5);
    return pair(line?[74,70,73]:mix([98,92,95],[118,110,111],h).map(c=>c*(.97+.05*hash(i,j))),[3,3,4]);
  });
  // Brown tooth course under the eaves and the blocks of the cornice, 2.4 m long.
  cell('teeth',380,126,124,20,(u,v,i,j)=>pair(j<3||j>13?[136,124,106]:i%6<3?[140,122,98]:[72,62,52],[4,4,3]));
  cell('modillion',380,148,124,20,(u,v,i,j)=>pair(j<3?[186,180,166]:i%8<6?[194,188,174]:[116,110,100],[5,5,5]));
  // Upright slabs in front of the canopy, 2.4 by 0.9 m.
  cell('slabs',254,204,124,50,(u,v,i,j)=>pair([180,171,156].map(c=>c*(i%20===0?.74:.95+.05*hash(floor(i/20),8)+.05*hash(i>>1,j>>3)-.06*max(0,.3-v))),[5,5,5]));
  // Upper windows: one sash over another, curtains behind. 0.96 by 2.3 m.
  const steel=[96,92,86];
  for(let n=0;n<4;n++)cell('sash'+n,n*56,254,54,124,(u,v,i,j)=>{
    if(i<3||i>46||j<3||j>116||j>55&&j<60)return pair(j>55&&j<58?[120,115,107]:steel,[6,6,6]);
    const w=i-24, hang=j<58?abs(w)>13-j*.22+3*sin(j/9+n):false, sheer=hash(n,4)>.4;
    let day=mix([70,80,84],[38,44,46],v+.12*hash(i>>4,n));
    if(hang)day=mix([172,166,154],[142,136,126],(i%5)/5); else if(sheer&&j<104)day=mix(day,[150,148,140],.42);
    return pair(day,n%3===1?mix([206,180,130],[136,112,74],v).map(c=>hang?c*.8:c):[8,10,13]);
  });
  // Ground floor windows with three cross bars and blinds, 1 by 2.6 m.
  for(let n=0;n<3;n++)cell('tall'+n,226+n*56,256,54,130,(u,v,i,j)=>{
    if(i<3||i>46||j<3||j>124||j%32===30||j%32===31)return pair(j%32>=30?[118,115,107]:steel,[6,6,6]);
    const day=j<34+n*22?[122,122,108]:mix([66,76,74],[40,46,44],v);
    return pair(day,n===1?mix([200,176,128],[128,106,70],v):[8,10,12]);
  });
  // Arched window with a scroll of plaster in the fan, 1 by 2.95 m. n=2 is the door to the balcony.
  for(let n=0;n<3;n++)cell('arch'+n,n*76,380,74,114,(u,v,i,j)=>{
    const X=(i-34.5)/70, Y=2.95-(j+.5)/110*2.95, y=Y-2.45, r=Math.hypot(X,max(0,y)), frame=[186,181,170];
    if(r>.45)return pair(frame,[7,7,7]);
    if(y>0){
      const curl=[-1,1].some(q=>{const a=X-q*.2,b=y-.13,t=Math.hypot(a,b),f=Math.atan2(b,-q*a);return t<.17&&abs(((t*13-f/(2*Math.PI))%1+1)%1-.5)<.2;});
      const stem=abs(X)<.03||abs(X)<.16&&y>.24&&abs(y-.24-abs(X)*.7)<.03||y<.04;
      return pair(curl||stem?[178,174,162]:[52,60,70],curl||stem?[30,27,21]:n===1?[176,150,104]:[9,11,14]);
    }
    const bar=n===2?abs(X)>.33||abs(y+.12)<.09||Y<.12:abs(X)>.42||abs(y+.06)<.05||abs(Y-1.15)<.035||Y<.06;
    return pair(bar?frame:mix([148,150,146],[104,108,106],v),bar?[8,8,8]:n===1?mix([206,180,132],[140,116,78],v):[9,11,13]);
  });
  // Bronze framed glass doors with a light over them, 4.4 by 3.5 m.
  cell('door',380,170,124,84,(u,v,i,j)=>{
    const q=abs(i-59.5), frame=j<3||q>57||j>17&&j<23||q>28&&q<31||j>19&&q<1.5||j>76;
    return pair(frame?[84,74,62]:mix([58,62,60],[34,37,36],v),frame?[9,8,6]:mix([208,182,134],[132,108,72],v));
  });

  const BRICK=['brick',3,3,.25,.125,4/248], SLATE=['slate',2.4,2.4], BLOCK=['blocks',2.4,1.42], GRAN=['granite',2.4,2.4], PL=1.42;
  let seed=0;
  const pick=(name,n)=>name+floor(hash(++seed,3)*n);
  const outOf=s=>s.p(0,0,1).map((v,i)=>v-s.p(0,0,0)[i]);

  // Plinth: blocks 6 cm in front of the brick, a foot that spreads.
  const plinth=(s,l,r,x=.06,X=.06)=>{ // x and X carry it round a corner
    area(s,l-x,r+X,.32,PL,.06,BLOCK); s.cap(l,r,B+PL,0,.06,uv('stone'));
    const a=x?.2:0, b=X?.2:0;
    plane([s.p(l-a,B+.2,.2),s.p(l-x,B+.34,.06),s.p(r+X,B+.34,.06),s.p(r+b,B+.2,.2)],'stone',outOf(s).map((v,i)=>i===1?.5:v));
    s.surface(l-a,r+b,B-4.5,B+.2,.2,uv('dim'));
  };
  // Frieze of teeth under a boarded eave.
  const frieze=(s,l,r)=>{
    box(s,l,r,B+9.02,B+9.12,0,.06,'dim');
    for(let a=l;a<r-.01;a+=2.4){const b=min(r,a+2.4);put(s,a,b,B+9.12,B+TOP,.04,'teeth',0,(b-a)/2.4);}
  };
  // Cornice along an eave strip: white blocks under a lead gutter, soffit back to d.
  // p and q tell whether the eave turns out (1) or in (-1) at its start and end.
  const cornice=(s,back,p=1,q=1)=>{
    const l=0, r=s.length, i=l+.16*p, j=r-.16*q, L=l-(p>0?.06:0), R=r+(q>0?.06:0);
    for(let a=l;a<r-.01;a+=2.4){const b=min(r,a+2.4);put(s,a,b,B+9.6,B+9.86,0,'modillion',0,(b-a)/2.4);}
    s.cap(min(l,i),max(r,j),B+9.6,0,-.16,uv('white')); s.surface(i,j,B+TOP+.02,B+9.6,-.16,uv('white')); s.cap(i,j,B+TOP+.02,-.16,back,uv('plaster'));
    s.surface(L,R,B+9.86,B+EAVE+.03,.06,uv('copper')); s.cap(L,R,B+9.86,.06,0,uv('copper')); s.cap(L,R,B+EAVE+.03,-.12,.06,uv('copper'));
  };
  const lamp=(s,c)=>detail(()=>{box(s,c-.05,c+.05,B+7.5,B+7.62,0,.24,'iron');box(s,c-.1,c+.1,B+7.6,B+8.1,.08,.28,'lamp');box(s,c-.14,c+.14,B+8.1,B+8.2,.04,.32,'iron');box(s,c-.03,c+.03,B+8.2,B+8.3,.15,.21,'iron');
    for(const q of [-.1,.08])box(s,c+q-.01,c+q+.03,B+7.6,B+8.1,.27,.295,'iron');});
  const pipe=(s,c)=>detail(()=>{box(s,c-.06,c+.06,B+.1,B+9.1,.06,.19,'pipe');box(s,c-.11,c+.11,B+8.9,B+9.25,.03,.26,'pipe');});

  const single=(name,n,floorTile='stone')=>(s,{a,b,f,h,d})=>{put(s,a,b,B+f,B+h,d,pick(name,n));void floorTile;
    detail(()=>{const y=name==='sash'?f+(h-f)*.52:0;if(y){s.surface(a+.04,b-.04,B+y-.025,B+y+.025,d+.04,uv('pipe'));s.cap(a+.04,b-.04,B+y+.025,d,d+.04,uv('pipe'));}});};
  // A row of windows between stone posts inside one stone frame.
  const group=(u,half,n,wide)=>({c:u,w:2*half-.62,f:5.95,h:8.28,q:.3,floor:'stone',draw:(s,{a,b,f,h,d,c})=>{
    const step=(b-a-wide)/(n-1);
    for(let i=0;i<n;i++){const l=a+i*step;single('sash',4)(s,{a:l,b:l+wide,f,h,d});
      if(i){const g=l-step+wide;box(s,g,l,B+f,B+h,d,.03,'stone');detail(()=>{box(s,g-.03,l+.03,B+h-.2,B+h-.1,d,.07,'stone');box(s,g-.02,l+.02,B+f,B+f+.08,d,.06,'stone');});}}
    // Frame in two steps.
    const [L,R]=[c-half,c+half];
    for(const [l,r,y,Y] of [[L,a,f,h+.36],[b,R,f,h+.36],[a,b,h,h+.36]])box(s,l,r,B+y,B+Y,0,.07,'stone');
    detail(()=>{for(const [l,r,y,Y] of [[L-.05,L+.1,f,h+.42],[R-.1,R+.05,f,h+.42],[L+.1,R-.1,h+.28,h+.42]])box(s,l,r,B+y,B+Y,.0,.12,'stone');});
    box(s,L-.12,R+.12,B+f-.17,B+f,-.02,.17,'stone');
    detail(()=>{box(s,L-.06,R+.06,B+f-.27,B+f-.17,0,.08,'dim');for(let g=L+.15;g<R;g+=(2*half-.3)/8)box(s,g-.09,g+.09,B+f-.3,B+f-.17,0,.13,'stone');});
  }});

  // Curved bay of stone with three windows, centred on c.
  const bay=(s,c)=>{
    const half=2.36, sag=1.05, R=(half*half+sag*sag)/(2*sag), t0=Math.asin(half/R), pt=(t,r,y)=>s.p(c+r*sin(t),B+y,r*cos(t)-R+sag);
    const N=15, T=i=>-t0+2*t0*i/N, mid=(a,b)=>{const p=pt((a+b)/2,1,0),q=pt((a+b)/2,0,0);return p.map((v,i)=>v-q[i]);};
    // One course round the bay: outer wall from y to Y at radius r.
    const course=(r,y,Y,skin,i0=0,i1=N)=>{for(let i=i0;i<i1;i++){const a=T(i),b=T(i+1), n=mid(a,b);
      if(Array.isArray(skin)){const w=2*t0*R/N, l=((i%3)*w)/skin[1];plane([pt(a,r,y),pt(a,r,Y),pt(b,r,Y),pt(b,r,y)],uv(skin[0],1-l-w/skin[1],1-l,1-0,0).map((q,j,A)=>A[[3,2,1,0][j]]),n);}
      else plane([pt(a,r,y),pt(a,r,Y),pt(b,r,Y),pt(b,r,y)],skin,n);}};
    const ledge=(r,Rr,y,name,up=1)=>{for(let i=0;i<N;i++)plane([pt(T(i),r,y),pt(T(i),Rr,y),pt(T(i+1),Rr,y),pt(T(i+1),r,y)],name,[0,up,0]);};
    course(R+.06,.32,PL,BLOCK); course(R+.2,-4.5,.2,'dim'); ledge(R-.4,R+.06,PL,'stone');
    for(let i=0;i<N;i++){const a=T(i),b=T(i+1);plane([pt(a,R+.2,.2),pt(a,R+.06,.34),pt(b,R+.06,.34),pt(b,R+.2,.2)],'stone',[mid(a,b)[0],.5,mid(a,b)[2]]);}
    // Head: three courses, each a little further out, under a coping.
    const F=PL+.04, H=4.2;
    course(R,H,4.62,'stone'); course(R+.03,4.62,4.95,'white'); course(R,4.95,5.18,'stone'); course(R+.09,5.18,5.36,'stone');
    ledge(R,R+.03,4.62,'dim',-1); ledge(R,R+.09,5.18,'dim',-1); ledge(R-.3,R,H,'dim',-1);
    detail(()=>{for(const i of [2,5,8,11])plane([pt(T(i)-.004,R+.034,4.63),pt(T(i)-.004,R+.034,4.94),pt(T(i)+.004,R+.034,4.94),pt(T(i)+.004,R+.034,4.63)],'dim',mid(T(i),T(i)));});
    for(let i=0;i<N;i++)plane([pt(T(i),R+.09,5.36),pt(T(i+1),R+.09,5.36),s.p(c+R*sin(T(i+1)),B+5.42,0),s.p(c+R*sin(T(i)),B+5.42,0)].filter((p,j,A)=>j<2||true),'stone');
    // Windows span three facets, posts two, jambs one.
    const post=(i0,i1)=>{course(R,F-.04,H,'stone',i0,i1);
      detail(()=>{const a=T(i0)+(i0?.035:.02), b=T(i1)-(i1<N?.035:.02);plane([pt(a,R+.05,F),pt(a,R+.05,H),pt(b,R+.05,H),pt(b,R+.05,F)],'white',mid(a,b));
        for(const [t,q] of [[a,-1],[b,1]]){const n=pt(t+q*.1,R,0).map((v,j)=>v-pt(t,R,0)[j]);plane([pt(t,R-.02,F),pt(t,R-.02,H),pt(t,R+.05,H),pt(t,R+.05,F)],'dim',n);}});};
    post(0,1);post(4,6);post(9,11);post(14,15);
    for(const i of [1,6,11]){
      const a=T(i),b=T(i+3), r=R-.24, n=mid(a,b), g=uv(pick('tall',3));
      const quad=[pt(b,r,F),pt(b,r,H),pt(a,r,H),pt(a,r,F)]; plane(quad,[g[0],g[1],g[2],g[3]],n);
      for(const [t,q] of [[a,1],[b,-1]]){const o=pt(t+q*.1,R,0).map((v,j)=>v-pt(t,R,0)[j]);plane([pt(t,r,F),pt(t,r,H),pt(t,R,H),pt(t,R,F)],'stone',o);}
    }
  };

  // South front of the two wings.
  const wing=(u0,u1,holes)=>{const s=side(u1,0,u0,0), l=s.length, c=u=>u1-u; for(const [y,Y] of [[PL,5],[5,9.1]])wall(s,0,l,y,Y,holes.filter(h=>h.f>y&&h.h<Y).map(h=>({...h,c:c(h.c)})),BRICK,'jamb'); plinth(s,0,l); frieze(s,0,l); return [s,c];};
  const slit=(c,w)=>({c,w,f:1.5,h:4.1,q:.22,floor:'stone',draw:single('tall',3)});
  {
    const [s,c]=wing(0,L1,[slit(1.52,.66),slit(7.72,.68),group(4.6,3.58,5,.95)]); bay(s,c(4.62));
    lamp(s,c(.42)); lamp(s,c(8.95));
    const [t,e]=wing(R1,W,[group(22.5,2.5,3,1.08)]); bay(t,e(22.4)); lamp(t,e(19.3)); lamp(t,e(25.7));
    detail(()=>{for(const [q,g] of [[s,.9],[s,8.6],[t,.7]])q.surface(g-.2,g+.2,B+.36,B+.56,.075,uv('deep'));});
  }
  // Returns of the wings beside the middle.
  for(const s of [side(L1,IN,L1,0),side(R1,0,R1,IN)]){area(s,0,-IN,PL,9.1,0,BRICK);plinth(s,0,-IN);frieze(s,0,-IN);}

  // Middle: five arches on short round columns over the entrance.
  {
    const s=side(R1,IN,L1,IN), l=s.length, mid=l/2, spring=7.72;
    const arches=[-2,-1,0,1,2].map(i=>({c:mid+i*1.72,w:1.02,f:5.28,h:8.23,rise:.51,n:10,q:.2,floor:'stone',draw:(s,{a,b,f,h,d,c})=>{
      put(s,a,b,B+f,B+h,d,i===0?'arch2':'arch'+(i===-1||i===2?1:0));
      ring(s,c,spring,.51,.61,0,.05,'white',10); for(const q of [-1,1])box(s,c+q*.56-.05,c+q*.56+.05,B+f,B+spring,0,.05,'white');
      ring(s,c,spring,.63,.86,0,.13,'ochre',10); detail(()=>ring(s,c,spring,.8,.86,.13,.17,'ochre',10));
    }}));
    const F=.5, door={c:mid,w:4.4,f:F,h:4,q:.55,floor:'stone',draw:(s,{a,b,f,h,d})=>{put(s,a,b,B+f,B+h,d,'door');
      detail(()=>{for(const q of [-.12,.12])box(s,mid+q-.02,mid+q+.02,B+1.35,B+2.05,d,d+.08,'lamp');});}};
    // The arches stand in the upper half, the entrance in the lower.
    wall(s,0,l,PL,4.6,[{...slit(mid-3.52,.98)},{...slit(mid+3.52,.98)},{...door,f:PL}].map(h=>h.c===mid?{...h,floor:null,draw:()=>{}}:h),BRICK,'jamb');
    door.draw(s,{a:mid-2.2,b:mid+2.2,f:F,h:4,d:-.55});
    for(const [e,q] of [[mid-2.2,[0,-.55]],[mid+2.2,[-.55,0]]])s.end(e,B+F,B+PL,...q,uv('stone'));
    wall(s,0,l,4.6,9.1,arches,BRICK,'white');
    plinth(s,0,mid-2.2,.06,0); plinth(s,mid+2.2,l,0); frieze(s,0,l); pipe(s,.1); pipe(s,l-.1);
    const [cu]=[u=>R1-u];
    for(const i of [-2.5,-1.5,-.5,.5,1.5,2.5]){
      const e=abs(i)>2, u=cu(mid+i*1.72)+(e?Math.sign(i)*.1:0);
      turned(u,IN+.06,[[.24,5.26],[.24,5.36],[.18,5.42],[.175,7.36],[.24,7.44],[.25,7.58]],'ochre',e?8:12); block(u-.25,IN,u+.25,IN+.3,7.58,spring,'ochre',{under:'ochre'});
    }
  }

  // Canopy for carriages on two granite columns.
  {
    const u0=C-4.29, u1=C+4.29, v=4.5, y=4.14, Y=5.02, s=side(u1,v,u0,v), a=side(u0,v,u0,0), b=side(u1,0,u1,v);
    for(const t of [s,a,b]){for(let g=0;g<t.length-.01;g+=2.4){const e=min(t.length,g+2.4);put(t,g,e,B+y,B+Y,0,'slabs',0,(e-g)/2.4);}
      box(t,-.07,t.length+.07,B+Y,B+Y+.14,-.34,.07,'dim'); t.surface(0,t.length,B+y-.02,B+y+.05,.015,uv('stone'));}
    const inside=[side(u0+.34,v-.34,u1-.34,v-.34),side(u0+.34,0,u0+.34,v-.34),side(u1-.34,v-.34,u1-.34,0)];
    for(const t of inside)t.surface(0,t.length,B+4.9,B+Y+.14,0,uv('stone'));
    for(let g=0;g<3;g++){const l=u0+(u1-u0)*g/3,r=u0+(u1-u0)*(g+1)/3;plane([at(l,IN,4.98),at(r,IN,4.98),at(r,v-.1,4.98),at(l,v-.1,4.98)],uv('granite'));}
    // Plastered ceiling with a sunk panel between two beams.
    const lid=(l,r,n,f,h,name)=>plane([at(l,n,h),at(r,n,h),at(r,f,h),at(l,f,h)],name,[0,-1,0]);
    lid(u0,C-2.3,0,v,y,'plaster'); lid(C+2.3,u1,0,v,y,'plaster'); lid(C-2.3,C+2.3,3.1,v,y,'plaster'); lid(L1,C-2.3,IN,0,y,'plaster'); lid(C+2.3,R1,IN,0,y,'plaster');
    lid(C-2.3,C+2.3,IN,3.1,y+.4,'plaster');
    side(C-2.3,3.1,C+2.3,3.1).surface(0,4.6,B+y,B+y+.4,0,uv('plaster')); side(C-2.3,IN,C-2.3,3.1).surface(0,3.1-IN,B+y,B+y+.4,0,uv('stone')); side(C+2.3,3.1,C+2.3,IN).surface(0,3.1-IN,B+y,B+y+.4,0,uv('stone'));
    detail(()=>{block(C-.16,1.3,C+.16,1.62,y,y+.4,'lamp',{under:'lamp'});});
    for(const q of [-1,1]){
      const u=C+q*2, w=v-.72;
      block(u-.5,w-.5,u+.5,w+.5,-3,.3,'stone'); block(u-.42,w-.42,u+.42,w+.42,.3,.62,'stone');
      turned(u,w,[[.38,.62],[.38,.72],[.325,.78],[.32,2.2],[.285,3.72],[.32,3.76]],'granite',16);
      turned(u,w,[[.32,3.76],[.34,3.82],[.34,3.98],[.4,4.02]],'dim',16); block(u-.42,w-.42,u+.42,w+.42,4.02,y,'stone',{under:'dim'});
      detail(()=>{for(let i=0;i<16;i++){const t=i/16*2*Math.PI, n=dir(cos(t),sin(t)), e=.06, a=[-sin(t),cos(t)], o=(g,y)=>at(u+.352*cos(t)+g*a[0],w+.352*sin(t)+g*a[1],y);plane([o(-e,3.83),o(-e,3.97),o(e,3.97),o(e,3.83)],'stone',n);}});
      // Low curb and a round stone beside the steps.
      const l=C+q*2.6, r=q>0?R1-.3:L1+.3; block(min(l,r),2.2,max(l,r),2.6,-3,.3,'stone'); turned(C+q*3.35,3.2,[[.5,-2],[.5,.3],[.44,.36],[.001,.361]],'stone',14);
    }
    // Landing, and two more steps between the feet of the columns.
    const F=.5, h=2.35, e=3.2;
    for(const t of [side(C+h,e,C-h,e),side(C-h,e,C-h,IN),side(C+h,IN,C+h,e)])t.surface(0,t.length,B-3,B+F,0,uv('step'));
    for(const q of [-1,0])for(const [n,f] of [[IN-.56,1.2],[1.2,e]])plane([at(C+q*h,n,F),at(C+q*h+h,n,F),at(C+q*h+h,f,F),at(C+q*h,f,F)],uv('granite',0,.97,.9,0));
    detail(()=>box(side(C+1.5,e,C-1.5,e),0,3,B+F-.05,B+F,0,.03,'stone'));
    for(const i of [1,2]){const y=F-i*F/3, t=side(C+1.5,e+i*.34,C-1.5,e+i*.34);t.surface(0,3,B+(i===2?-3:y-F/3),B+y,0,uv(i%2?'stone':'step'));t.cap(0,3,B+y,-.36,0,uv('granite',0,.9,.2,.05));}
  }

  // Sides and back, plain, with single sashes.
  const plain=(s,list)=>{const l=s.length;wall(s,0,l,PL,9.1,list.flatMap(c=>[{c,w:.95,f:1.65,h:4.05,q:.2,draw:sill('tall',3)},{c,w:.95,f:5.95,h:8.25,q:.2,draw:sill('sash',4)}]),BRICK,'jamb');plinth(s,0,l);frieze(s,0,l);};
  const sill=(name,n)=>(s,o)=>{single(name,n)(s,o);box(s,o.a-.12,o.b+.12,B+o.f-.16,B+o.f,-.02,.1,'stone');box(s,o.a-.12,o.b+.12,B+o.h,B+o.h+.24,-.02,.04,'stone');};
  plain(side(W,DE,W,0),[2.4,5.2,9.4,12.4]); plain(side(0,0,0,DW),[2.2,5.6]);
  plain(side(0,DW,L1,DW),[3.2,6.6]); plain(side(R1,DE,W,DE),[2.2,5.6]); plain(side(L1,DM,R1,DM),[2.6,6]);
  plain(side(L1,DW,L1,DM),[]); plain(side(R1,DM,R1,DE),[]);

  // Slate roofs: a hip over each wing, a third across the middle.
  {
    const wings=[[-E,DW-E,L1+E,E],[R1-E,DE-E,W+E,E]], main=[.6,DM-E,W-.6,IN+E];
    for(const q of [...wings,main])hip(...q,EAVE,PITCH,SLATE);
    for(const [u,v,a,b] of wings){
      const h=(a-u)/2, y=EAVE+h*PITCH, c=(u+a)/2;
      detail(()=>{cap([c,b-h,y],[c,v+h,y],'white',.12);for(const [p,q,r] of [[u,b,b-h],[a,b,b-h],[u,v,v+h],[a,v,v+h]])cap([p,q,EAVE],[c,r,y],'white',.1);});
    }
    { const [u,v,a,b]=main, h=(b-v)/2, c=(v+b)/2; detail(()=>{cap([u+h,c,RIDGE],[a-h,c,RIDGE],'white',.12);}); void u; }
    // Eaves, clockwise round the house. The middle strips run into the wings.
    const [w,e]=wings;
    cornice(side(w[2],w[3],w[0],w[3]),-E); cornice(side(e[2],e[3],e[0],e[3]),-E); cornice(side(w[2],IN+E,w[2],w[3]),-E,-1,1); cornice(side(e[0],e[3],e[0],IN+E),-E,1,-1);
    cornice(side(e[0],IN+E,w[2],IN+E),-E,-1,-1);
    // Corners of the soffit where the eaves turn inwards.
    for(const u of [L1,R1-E])for(const [v,V] of [[IN,IN+E],[DM-E,DM]])plane([at(u,v,TOP+.02),at(u+E,v,TOP+.02),at(u+E,V,TOP+.02),at(u,V,TOP+.02)],'plaster',[0,-1,0]);
    cornice(side(w[0],w[3],w[0],w[1]),-E); cornice(side(w[0],w[1],w[2],w[1]),-E); cornice(side(w[2],w[1],w[2],DM-E),-E,1,-1); cornice(side(w[2],DM-E,e[0],DM-E),-E,-1,-1);
    cornice(side(e[0],DM-E,e[0],e[1]),-E,-1,1); cornice(side(e[0],e[1],e[2],e[1]),-E); cornice(side(e[2],e[1],e[2],e[3]),-E);
  }
  // Long low dormer with rounded shoulders over the arches.
  {
    const e0=IN+E, run=y=>e0-(y-EAVE)/PITCH, f=e0-1.95, base=EAVE+1.95*PITCH, top=12.4;
    const half=[[3.25,base-.02],[3.02,base+.2],[2.93,base+.6],[2.86,top-.38],[2.7,top-.14],[2.42,top]], line=[...half.map(([a,y])=>[-a,y]),...[...half].reverse()];
    for(let i=1;i<line.length;i++){
      const [a,b]=[line[i-1],line[i]], n=[-(b[1]-a[1]),b[0]-a[0]], g=y=>min(f-.02,run(y));
      plane([at(C+a[0],f+.14,a[1]),at(C+b[0],f+.14,b[1]),at(C+b[0],g(b[1]),b[1]),at(C+a[0],g(a[1]),a[1])],i===half.length?uv('slate',0,1,.6,0):'copper',dir(n[0],0,max(.01,n[1])));
      // White band that follows the shoulder, its dark edge above.
      const t=q=>[q[0]*.945,q[1]-.13], p=t(a), r=t(b);
      plane([at(C+a[0],f+.14,a[1]),at(C+b[0],f+.14,b[1]),at(C+r[0],f+.14,max(base-.1,r[1])),at(C+p[0],f+.14,max(base-.1,p[1]))],'white',dir(0,1));
      plane([at(C+p[0],f+.14,max(base-.1,p[1])),at(C+r[0],f+.14,max(base-.1,r[1])),at(C+r[0],f,max(base-.1,r[1])),at(C+p[0],f,max(base-.1,p[1]))],'plaster',dir(-n[0],0,-max(.01,n[1])));
    }
    const s=side(C+2.7,f,C-2.7,f); s.surface(0,5.4,B+base-.1,B+top-.12,0,uv('plaster'));
    s.surface(.06,5.34,B+base-.05,B+base+.16,.05,uv('copper')); s.cap(0.06,5.34,B+base+.16,0,.05,uv('copper'));
    for(let i=0;i<8;i++){const a=.2+i*.635;s.surface(a,a+.42,B+base+.32,B+top-.34,.01,uv('deep'));
      if(i<7)box(s,a+.42,a+.635,B+base+.26,B+top-.3,0,.09,'white');}
    box(s,.1,5.3,B+base+.2,B+base+.32,0,.1,'white'); box(s,.1,5.3,B+top-.34,B+top-.24,0,.08,'white');
  }

  const asset=await pack(k,png), local=r=>r.map(([a,b])=>[a-x,b-z]);
  const body=(u,v,a,b,h,low=-4.5)=>({pts:local(rect(u,v,a,b)),low:B+low,h:B+h});
  const curve=c=>({pts:local([[c+2.4,-.2],[c+2.05,.45],[c+1.1,.95],[c,1.1],[c-1.1,.95],[c-2.05,.45],[c-2.4,-.2]].map(p=>P(...p))),low:B-4.5,h:B+5.4});
  const c0=(IN+DM)/2;
  const coll=[body(0,DW,L1,0,EAVE),body(R1,DE,W,0,EAVE),body(L1,DM,R1,IN,EAVE),
    body(2.6,DW+2.6,L1-2.6,-2.6,11.8,EAVE),body(R1+2.2,DE+2.2,W-2.2,-2.2,11.6,EAVE),body(3.6,c0-2.6,W-3.6,c0+2.6,12.3,EAVE),
    curve(4.62),curve(22.4),body(C-4.29,IN,C+4.29,4.5,5.1,4.14),body(C-2.35,IN,C+2.35,3.2,.5),body(C-1.5,3.2,C+1.5,3.85,.25),
    ...[-1,1].map(q=>body(C+q*2-.4,3.38,C+q*2+.4,4.18,4.14))];
  const wall1=0xa39880, slate=0x67626a, far=[farBlock(local(rect(0,DM,W,0)),B+EAVE,wall1),farBlock(local(rect(3.4,DM+2.6,W-3.4,-2.6)),B+RIDGE-.6,slate),farBlock(local(rect(C-4.29,0,C+4.29,4.5)),B+5.1,0xa89f90)];
  return {asset,coll,far};
}
