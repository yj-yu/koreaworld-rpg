// Ansim, west of Pohyon. Site and individual positions are estimates.
// The two general views, the side view of the stone bell and the detail
// of the broad double curb preserve different cuts of the granite.
// The 1384 inscription was lost. Its 1711 copy belongs at Pohyon.
import {PI,TAU,sin,cos,mix,tint} from './model-kit.mjs';

const GRANITE=7,TABLET=8,VALLEY=9;
const axis=x=>.052*x;
const both=[-1,1];
const ramp=n=>Array.from({length:n},(_,k)=>k);
const hash=x=>sin(x*341.738+cos(x*36.46+.171)*97.268);
const spec=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const rect=(l,t,r,b)=>[spec(l,b),spec(r,b),spec(r,t),spec(l,t)];
const marble=rect(5,152,122,249),ruled=rect(4,7,107,139);
const lichen=rect(4,7,249,249);
const stonework=rect(132,153,249,244),bark=rect(5,114,71,250);
const leaf=rect(82,112,159,172),needle=rect(169,112,250,172),moss=rect(81,183,250,250);
const ash=0xb4afa5,grey=0x8a8880,ink=0x71695c;
const at=(p,y)=>[p[0],y,p[2]];

function slab(m,x,z,w,d,y,h,col,top=col,skin=marble) {
  const a=x-w*.5,b=x+w*.5,s=z+d*.5,n=z-d*.5;
  const p=[[a,y,s],[b,y,s],[b,y,n],[a,y,n]],q=p.map(v=>at(v,h));
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.face(p[i],p[j],q[j],q[i],i%2?tint(col,.94):col,TABLET,skin);
  }
  if(top!=null)m.face(...q,top,TABLET,marble);
}
function face(m,x,z,w,y,h,col,uvs){
  m.face([x-w*.5,y,z],[x+w*.5,y,z],[x+w*.5,y+h,z],[x-w*.5,y+h,z],col,TABLET,uvs);
}

// A granite panel with two bevels and chipped corners. Chamfers are
// large enough to survive the 2 cm vertex grid in the site stream.
function block(m,w,d,y,h,col,ratio=.05) {
  const edge=Math.min(ratio,(h-y)*.33);
  const corners=(t,inset)=>{
    const x=w*.5-inset,z=d*.5-inset,c=Math.min(x*.27,z*.27,ratio*1.28);
    return [[-x+c,t,z],[x-c,t,z],[x,t,z-c],[x,t,-z+c],[x-c,t,-z],[-x+c,t,-z],[-x,t,-z+c],[-x,t,z-c]];
  };
  const a=corners(y,edge),b=corners(y+edge,0),c=corners(h-edge,0),d0=corners(h,edge*.83);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    const side=(u,v,c)=>m.face(u[i],u[j],v[j],v[i],c,TABLET,marble);
    side(a,b,tint(col,.68));side(b,c,col);side(c,d0,tint(col,1.09));
    m.tri([0,h,0],d0[i],d0[j],col,TABLET,marble);
  }
}

// Positions are in the local frame of the trail. The shell cuts include
// missing finials and two small, roofed stone markers on the low side.
// Each record gives x, z, widest diameter, visible height and crown.
const bells=[
  [-12.04,3.23,.68,.89,'hood'],[-10.18,4.52,.89,1.22,'stem'],[-7.67,4.62,1.071,1.665,'lotus'],
  [-5.56,4.18,.884,1.336,'flame'],[-2.33,4.55,1.37,1.93,'lid'],[.62,4.27,.82,1.24,'flame'],
  [2.23,4.78,.94,1.37,'band'],[5.72,4.29,.8,1.24,'stem'],[7.74,3.91,.97,1.28,'broken'],
  [12.23,4.46,.88,1.33,'cap'],
  [-12.27,.6,.7,.97,'broken'],[-10.34,.28,.94,1.35,'cap'],[-7.52,.74,.87,1.14,'bare'],
  [-3.64,.35,.99,1.37,'seosan'],[-.64,.43,.58,.68,'knop'],[1.95,.51,.85,1.06,'bare'],
  [4.72,.44,.94,1.25,'joint'],[7.43,.32,.86,1.12,'cap'],[9.18,.94,.97,1.41,'stem'],
  [11.44,.09,.7,.88,'hood'],[12.81,-.62,.84,1.17,'band'],
  [-12.16,-2.45,.84,1.21,'band'],[-10.44,-2.22,.67,.99,'stem'],[-8.93,-2.39,.71,.99,'lid'],
  [-7.44,-1.95,.88,1.03,'broken'],[-5.02,-2.32,.67,.89,'bare'],[-3.67,-2.16,.78,1.19,'stem'],
  [-2.35,-2.29,.85,1.21,'knop'],[.31,-2.53,.86,1.23,'lid'],[2.26,-2.15,.87,1.13,'cap'],
  [4.69,-2.18,.82,1.22,'stem'],[6.56,-2.23,.64,.89,'broken'],[8.23,-2.67,.75,1.1,'band'],
  [10.94,-2.45,.8,1.07,'flame'],
  [-11.73,-5.32,.81,1.15,'cap'],[-9.51,-5.72,.74,1.02,'bare'],[-6.12,-5.66,.87,1.16,'band'],
  [-3.12,-5.38,.95,1.42,'flame'],[-.95,-5.77,.72,1.14,'cap'],[1.06,-5.44,.84,1.27,'stem'],
  [3.03,-5.43,.72,1.09,'lid'],[5.63,-5.74,.89,1.32,'band'],[8.36,-5.53,.75,1.11,'bare'],
  [10.87,-5.47,.71,.9,'broken']
];

// Relative radius, relative height, change in tone. The mouldings are
// continuous, with different profiles for the 1632 and joint reliquaries.
const heads={
  lotus:[[.678,.668,.87],[.713,.689,.77],[.684,.729,.911],[.612,.796,1.17],[.493,.863,1.27],
    [.371,.906,1.36],[.256,.921,.98],[.274,.951,1.29],[.176,.982,1.34]],
  lid:[[.712,.741,.82],[.616,.779,.75],[.716,.808,1.05],[.59,.909],[.385,.966],[.158,.991]],
  cap:[[.68,.74,.96],[.614,.778,.73],[.71,.803,1.16],[.54,.889],[.275,.953],[.149,.987]],
  bare:[[.71,.774],[.52,.894],[.308,.953],[.124,.969]],
  broken:[[.858,.783],[.82,.886],[.637,.913],[.51,.96],[.27,.959]],
  knop:[[.806,.738],[.61,.825],[.315,.858],[.238,.904,.72],[.264,.947],[.166,.986]],
  stem:[[.727,.658],[.61,.691,.62],[.723,.728],[.584,.793],[.319,.832],[.308,.879,.75],[.38,.905],[.281,.966],[.149,.98]],
  flame:[[.739,.653],[.668,.682,.55],[.701,.721,1.17],[.601,.758],[.423,.8],[.435,.835],[.349,.857,.75],[.381,.889],[.281,.944],[.134,.983]],
  band:[[.773,.684],[.687,.715,.61],[.737,.757],[.518,.831],[.362,.859],[.381,.902,.8],[.241,.961],[.144,.973]],
  joint:[[.91,.738],[.841,.768],[.49,.791,.75],[.455,.813,.7],[.548,.847,1.06],[.476,.914],[.294,.974],[.144,.988]],
  seosan:[[.806,.745],[.671,.772],[.694,.805,.73],[.742,.835,1.05],[.647,.885],[.522,.933],[.371,.958],[.214,.973]],
  hood:[[.83,.643],[.62,.73],[.29,.761]]
};
function shaft(k,special) {
  if(k==='lotus')return [[.741,-.138],[.79,.062],[.913,.237],[.995,.402],[1,.457],[.958,.526],[.853,.596],[.727,.651]];
  if(k==='joint')return [[.94,-.016],[.964,.069],[.991,.194],[1,.372],[.978,.574],[.942,.696]];
  if(special)return [[.888,-.017],[.912,.046],[.957,.138],[1,.293],[.989,.444],[.943,.571],[.883,.662]];
  const shoulder=heads[k][0][1],r=k==='bare'?.72:k==='broken'?.85:.818;
  return [[r,-.171],[.87,.048],[.986,.229],[1,.382],[.95,.496],[.925,.79*shoulder+.071]];
}

function bell(m,x,z,d,h,kind,i){
  const special=kind==='seosan'||kind==='joint';
  const r=d*.5,g=axis(x),b=g+(special?.232:0);
  const c=kind==='lotus'?0xa6adbf:i===3?0xcaccde:tint([0xc1beb6,0xadaba0,0xd8d4cb,0xaba9a7,0x989493,0xbab8b4,0xc1c1bf][i%7],.996+.089*hash(i*6));
  if(special)plinth(m,x,z,g,kind);
  m.frame(x,z,.088*hash(i+8),()=>{
    const raw=kind==='broken'||kind==='bare';
    const n=m.near?(kind==='lotus'?24:special?22:d>1?20:d<.72?12:16):special||d>1?5:4;
    const seam=PI+hash(i+22)*1.92;
    const pts=ramp(n).map(j=>{
      const k=TAU*j/n+seam;
      return [sin(k)*(1+.017*hash(42*i+j)),cos(k)*(.957+.031*hash(9*i+j))];
    });
    const foot=ramp(10).map(j=>[r*cos(TAU*j/10),r*.962*sin(TAU*j/10)]);
    m.block(foot,b+h);
    const crown=heads[kind],limit=crown[0][1];
    const profile=m.near?[...shaft(kind,special),...crown]:
      special||d>1?[[.922,-.121],[1,.381],[.731,.725]]:[[.941,-.19],[.952,.673]];
    let prev;
    const skin=[];
    const lean=hash(i*7+.12)*(kind==='hood'?.158:.042);
    for(const [j,[radius,t,dim=1]]of profile.entries()){
      const chipped=raw&&t>.7,upper=t>=limit;
      // Coalesce narrow beads before snapping nearly coincident rings.
      const rise=Math.min(.972,t),q=Math.max(.077,r*radius);
      if(prev&&(rise-prev.rise)*h<.038&&Math.abs(q-prev.q)<.047)continue;
      const v=249-Math.max(0,t)*224;
      const top=pts.map(([a,b0],u)=>{
        const fracture=chipped?.05*hash(u+i):.008*hash(u+i*11);
        const d0=Math.max(.077,r*(radius+fracture));
        return [a*d0+t*lean,b+h*rise+(chipped?h*.021*hash(2*u+i):.004*hash(5*u+i)),b0*d0+.025*t*hash(i+12)];
      });
      if(prev){
        const tint0=(upper?(kind==='cap'||kind==='flame'?1.21:1.118):j===1?.815:1)*dim;
        for(let u=0;u<n;u++){
          const w=(u+1)%n,m0=5+u*246/n,m1=5+(u+1)*246/n;
          const weave=i%2?x=>256-x:x=>x;
          const uv=[spec(weave(m0),prev.v),spec(weave(m1),prev.v),spec(weave(m1),v),spec(weave(m0),v)];
          m.face(prev.p[u],prev.p[w],top[w],top[u],tint(c,tint0*(1+.034*hash(19*i+u))),GRANITE,uv);
        }
      }
      skin.push({top,rise});
      prev={p:top,v,rise,q};
    }
    const point=[lean,b+h*(kind==='hood'?.809:1),.018*hash(i+.127)];
    for(let u=0;u<n;u++){
      const v=(u+1)%n;
      const at=j=>spec(124+pts[j][0]*97,62+pts[j][1]*52);
      m.tri(point,prev.p[u],prev.p[v],tint(c,1.1),GRANITE,[spec(124,62),at(u),at(v)]);
    }
    if(kind==='lotus'&&m.near)cuts(m,skin,seam,h,r);
    if(kind==='hood'&&m.near)umbrella(m,lean,b+.687*h,r*1.364,h*.313,c);
  });
}
function umbrella(m,dx,y,r,h,col){
  const circle=(k,height)=>ramp(8).map(i=>[dx+r*k*sin(i*PI/4),height+(i%2===0?.026:0),r*k*cos(i*PI/4)]);
  const a=circle(.77,y),b=circle(1,y+.039),c=circle(.62,y+h*.49),d=circle(.288,y+h*.921);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    for(const [from,to,f]of[[a,b,.65],[b,c,1.12],[c,d,1.15]]){
      m.face(from[i],from[j],to[j],to[i],tint(col,f),GRANITE,lichen);
    }
    m.tri([dx,y+h,0],d[i],d[j],col,GRANITE,lichen);
    m.tri([dx,y-.022,0],a[j],a[i],tint(col,.75),GRANITE,lichen);
  }
}

// Two concentric rectangular curbs. A thin grassy ledge between them
// is continuous underfoot, even where the cut-stone border has failed.
function plinth(m,x,z,g,kind){
  const big=kind==='seosan',w=big?3.12:2.34,d=big?2.41:1.96;
  m.frame(x,z,0,()=>{
    const low=g+.118,high=g+.231;
    if(!m.near){
      slab(m,0,0,w,d,g-.134,low,grey);
      slab(m,0,0,w*.558,d*.58,low-.01,high,ash);
      return;
    }
    const rise=(w,d,t,y,first)=>{
      m.tread(0,0,w,d,t);
      const e=first?.156:.131;
      for(const dir of both){
        const n=w>2.75?4:w>2?3:2,s=w/n;
        for(let i=0;i<n;i++){
          const dx=(i-(n-1)*.5)*s;
          slab(m,dx,dir*(d-e)*.5,s-.025,e,y,t,tint(0xb7b1a3,1+.091*hash(dx+dir)));
        }
        for(let j=0;j<2;j++){
          const dz=(j-.5)*(d*.5-e);
          slab(m,dir*(w-e)*.5,dz,e,d*.5-e-.018,y,t,tint(0xaaa599,1+.12*hash(4*j+dir)));
        }
      }
      if(first){
        const a=w*.5-.028,b=d*.5-.026;
        m.turf(()=>m.face([-a,t-.017,b],[a,t-.017,b],[a,t-.017,-b],[-a,t-.017,-b],0x8e965d,VALLEY,moss));
      }else block(m,w-.224,d-.228,t-.143,t,0xaaa398);
    };
    rise(w,d,low,g-.103,true);
    rise(w*.553,d*.611,high,low-.046,false);
  });
}

// A narrow band of shallow, downward-facing petals and surviving cuts
// are visible on one weathered bell. Interpolate across the actual stone
// rings rather than placing a rectangular sign on the rounded surface.
function cuts(m,skin,seam,h,r){
  const n=skin[0].top.length;
  const point=(a,t,depth)=>{
    const p=((a-seam)/TAU+4)%1*n;
    const i=Math.floor(p),j=(i+1)%n;
    const u=skin.findIndex(s=>s.rise>=t);
    const A=skin[u-1],B=skin[u];
    const at=t=>mix(t.top[i],t.top[j],p-i);
    const [x,y,z]=mix(at(A),at(B),(t-A.rise)/(B.rise-A.rise));
    return [x+sin(a)*depth,y,z+cos(a)*depth];
  };
  const stroke=(u,v,theta,mid,width=.022,col=0x30313b)=>{
    const dx=v[0]-u[0],dy=v[1]-u[1],q=width/Math.hypot(dx,dy);
    const at=([x,y],t)=>point(theta+(x-t*dy*q)/r,mid+(y+t*dx*q)/h,.015);
    m.face(at(u,-.5),at(v,-.5),at(v,.5),at(u,.5),col);
  };
  for(let i=0;i<18;i++){
    const a=TAU*i/18;
    stroke([-.052,.029],[-.026,-.019],a,.616,.029,0x48484b);
    stroke([-.026,-.019],[.016,-.036],a,.616,.029,0x414048);
    stroke([.016,-.036],[.051,.021],a,.616,.029,0x444244);
  }
  const grooves=[
    [[-.051,.138],[.076,.146]],[[-.092,.047],[.083,.061]],
    [[.002,.053],[-.074,-.037]],[[-.074,-.037],[-.123,-.043]],
    [[.023,.055],[.089,-.035]],[[.089,-.035],[.167,-.073]],
    [[-.047,-.028],[.04,-.024]],[[-.047,-.028],[-.039,-.105]],
    [[.04,-.024],[.032,-.095]],[[-.039,-.105],[.032,-.095]]
  ];
  for(const [a,b]of grooves)stroke(a,b,-1.019,.414,.024,0x272a33);
}

// Nineteen stones including the fragmented tablet. Low rectangular posts
// stand between the bells. The taller stones turn toward the clearing.
const tablets=[
  [-12.01,-7.31,.47,1.53,'round'],[-10.37,-7.94,.61,1.63,'tile'],
  [-8.24,-7.32,.53,1.73,'flat'],[-5.79,-7.91,.57,1.31,'blank'],
  [-3.18,-7.41,.63,1.79,'round'],[-.42,-7.93,.61,1.71,'tile'],
  [2.18,-7.82,.49,1.22,'blank'],[4.43,-7.5,.72,1.82,'flat'],
  [7.07,-7.71,.62,1.92,'tile'],[10.65,-7.89,.57,1.76,'round'],
  [-12.27,-4.241,.55,1.59,'tile'],[-8.16,-5.45,.32,.82,'post'],
  [6.78,-5.87,.45,1.24,'flat'],[9.44,-5.33,.58,1.49,'tile'],
  [12.19,-3.73,.53,1.29,'blank'],
  [-6.18,.49,.25,.68,'post'],[.56,.15,.27,.73,'post'],[-3.78,4.27,.28,.72,'post'],
  [9.32,4.46,.72,.79,'fragment']
];
function tablet(m,x,z,w,h,kind,i){
  const g=axis(x),d=.116+w*.286;
  const a=kind==='post'?-.112:kind==='fragment'?.008:.148*hash(i*1.26);
  const c=tint(i%3===1?0xe5dec9:i%3===2?0xd9d9d5:0xb8b8b1,1+.11*hash(11*i));
  m.frame(x,z,a,()=>{
    if(kind==='fragment')return fragments(m,g);
    const plain=kind==='blank'||kind==='post';
    const h1=plain?h:kind==='flat'?h-.18:h-.312;
    m.rect(0,0,w,d,g+h);
    if(!m.near){
      slab(m,0,0,w,d,g-.14,g+h1,c);
      if(!plain)slab(m,0,0,w*1.42,d*1.64,g+h1-.03,g+h,ink);
      return;
    }
    if(kind!=='post')block(m,w+.201,d+.211,g-.089,g+.118,grey);
    const bottom=kind==='post'?g-.061:g+.079;
    block(m,w,d,bottom,g+h1,c,kind==='post'?.031:.047);
    if(kind!=='post'){
      const written=kind!=='blank';
      if(written)face(m,0,d*.5+.016,w-.128,g+.188,h1-.254,tint(c,1.064),ruled);
      if(i%4===0)face(m,0,-d*.5-.019,.72*w,g+.21,h1-.32,tint(c,.921),ruled);
    }
    if(plain)return;
    const b=g+h1;
    slab(m,0,0,w+.14,d+.133,b-.066,b+.021,grey);
    if(kind==='tile')coping(m,w+.274,d+.311,b,0xaca397);
    else if(kind==='round'){
      // A dark stone cap with a softened, worn ridge.
      const q=(s,h,a)=>ramp(12).map(j=>{
        const t=TAU*j/12;
        return [s*w*.76*sin(t),b+h+.021*hash(i+j),s*d*1.11*cos(t)+a];
      });
      const p=q(.965,-.017,0),r=q(1.022,.066,0),t=q(.814,.197,.025),u=q(.423,.264,.032);
      for(let j=0;j<12;j++){
        const k=(j+1)%12;
        for(const [a,v,col] of [[p,r,0x898379],[r,t,0xb7b2aa],[t,u,0xe3dacc]])
          m.face(a[j],a[k],v[k],v[j],col,GRANITE,lichen);
        m.tri(u[j],u[k],[0,b+.31,.031],0xe1d3c1,GRANITE,lichen);
        m.tri(p[k],p[j],[0,b-.046,0],0x7f7868,GRANITE,lichen);
      }
    }else block(m,w+.217,d+.202,b,b+.181,0xb1ab9f);
  });
}
function coping(m,w,d,y,col){
  const pts=(q,k,dy,rise)=>ramp(5).map(i=>{
    const u=(i-2)*.5;
    return [w*u*k,y+dy+u*u*rise,q*d*.5];
  });
  const lower=both.map(s=>pts(s*.887,.492,.019,.031));
  const edge=both.map(s=>pts(s,.516,.111,.052));
  const back=both.map(s=>pts(s*.243,.31,.245,.021));
  const strip=(a,b,c)=>{for(let k=0;k<4;k++)m.face(a[k],a[k+1],b[k+1],b[k],c,GRANITE,lichen)};
  strip(lower[1],edge[1],tint(col,.72));strip(edge[1],back[1],col);
  strip(back[1],back[0],tint(col,1.23));
  strip(back[0],edge[0],col);strip(edge[0],lower[0],tint(col,.71));
  strip(lower[0],lower[1],tint(col,.62));
  for(const i of [0,4]){
    const l=lower.map(j=>j[i]),a=edge.map(j=>j[i]),b=back.map(j=>j[i]);
    m.face(l[0],a[0],a[1],l[1],tint(col,.85),GRANITE,lichen);
    m.face(a[0],b[0],b[1],a[1],col,GRANITE,lichen);
  }
  m.beam([-.332*w,y+.283,0],[.332*w,y+.283,0],.068,0x837e6d,6);
}

// The large stone photographed before the war had a dark carved cap
// and lighter slab. The damage is documented, its fracture lines are not.
function fragments(m,g){
  m.tread(0,0,1.28,.91,g+.135);
  slab(m,0,0,1.28,.91,g-.093,g+.135,grey);
  m.rect(0,0,.798,.395,g+.671);
  if(!m.near){
    slab(m,0,0,.798,.395,g+.111,g+.681,ash);
    return;
  }
  block(m,.984,.613,g+.131,g+.268,0x9e988a);
  const profile=[[-.363,.617],[-.217,.712],[-.167,.573],[-.02,.481],[.092,.512],[.287,.739],[.363,.765]];
  const points=both.map(s=>profile.map(([x,h],j)=>[x,g+h+s*.035*hash(j+7),s*.167]));
  for(let i=0;i<6;i++){
    const j=i+1;
    const a=points[1][i],b=points[1][j],c=points[0][j],d=points[0][i];
    m.face(a,b,c,d,0xb6b1a4,TABLET,marble);
    m.face(at(a,g+.228),at(b,g+.228),b,a,0xc4c1b5,TABLET,rect(7+i*16,9,23+i*16,73));
    m.face(at(c,g+.228),at(d,g+.228),d,c,grey,TABLET,marble);
  }
  for(const j of [0,6]){
    const a=points[0][j],b=points[1][j];
    m.face(at(a,g+.227),at(b,g+.227),b,a,ash,TABLET,marble);
  }
  m.frame(.991,-.112,.331,()=>{
    const x=g+.055;
    // Partial double roll, resting on the long broken edge.
    const pts=[[-.431,.033],[-.334,.216],[-.16,.274],[.033,.296],[.206,.253],[.399,.152],[.433,.044]];
    for(let j=0;j<6;j++){
      const [x0,h0]=pts[j],[x1,h1]=pts[j+1];
      const a=[x0,x+h0,.138],b=[x1,x+h1,.138],c=[x1,x+h1,-.185],d=[x0,x+h0,-.185];
      m.face(a,b,c,d,0xa2a19a,GRANITE,lichen);
      m.face(at(a,x-.05),at(b,x-.05),b,a,0x8d8a7f,GRANITE,lichen);
      m.face(at(d,x-.05),at(c,x-.05),c,d,0x978f82,GRANITE,lichen);
    }
    for(const side of both){
      const trace=ramp(11).map(i=>{
        const r=.105-i*.007,a=i*.794;
        return [side*(.148+r*cos(a)),x+.119+r*sin(a),.168];
      });
      trace.slice(1).forEach((p,i)=>m.beam(trace[i],p,.037,0x817869,4));
    }
    // The broken cap is low enough for the player to step over it.
    m.tread(0,-.019,.769,.299,x+.192);
    m.tread(-.016,-.017,.428,.297,x+.276);
  });
}

// Two low empty seats are visible in the clearing. Keep the reduced
// courses and a border in relief, without adding a lost inscription.
function seat(m,x,z,w,angle){
  const g=axis(x);
  m.frame(x,z,angle,()=>{
    const d=w*.607;
    m.tread(0,0,w,d,g+.192);
    if(!m.near)return slab(m,0,0,w,d,g-.091,g+.192,grey);
    block(m,w,d,g-.097,g+.127,grey);
    slab(m,0,0,w-.187,d-.163,g+.104,g+.159,ink);
    slab(m,0,0,w-.072,d-.066,g+.141,g+.192,ash);
    const a=w*.41,b=d*.42;
    m.face([-a,g+.022,b+.057],[a,g+.022,b+.057],[a,g+.11,b+.057],[-a,g+.11,b+.057],ash,TABLET,
      [spec(229,4),spec(229,138),spec(253,138),spec(253,4)]);
  });
}

function fieldMarker(m){
  const x=-5.34,z=5.912,y=axis(x);
  m.frame(x,z,.986,()=>{
    m.tread(0,0,1.006,.488,y+.284);
    m.rect(0,0,.837,.263,y+1.382);
    if(m.near){
      for(const s of both)slab(m,s*.251,0,.489,.488,y-.122,y+.252,grey);
      block(m,.987,.481,y+.218,y+.311,0xbab3a7);
      for(const s of both)slab(m,s*.324,0,.081,.294,y+.281,y+.44,ink);
      block(m,.833,.176,y+.339,y+1.426,0xe3dfd6,.039);
      face(m,0,.112,.738,y+.402,.963,0xffffff,rect(117,5,224,139));
    }else{
      slab(m,0,0,1.02,.468,y-.151,y+.292,grey);
      slab(m,0,0,.822,.18,y+.273,y+1.396,0xdedbd4);
    }
  });
}

// The long axis rises at the same rate as the terrain pad. Only the
// shallow stone seats use treads. On the trail, feet follow the DEM.
const track=x=>7.986+.369*sin(.255*x)-.034*x;
const shoulder=x=>1.268+.124*cos(x*.296)+.048*sin(x);
function trailEdge(i,n){
  const x=(i/n-.5)*40, u=i===0||i===n?x:x+.16*hash(i*8);
  return [u,axis(u)+.025,track(u)-1.13*shoulder(u)+.127*hash(i)];
}
// Short tapers over the shoulders of the 10 m terrain grid. Entries
// are x and three relative heights sampled at the sides and centre.
// The curves are local approaches, not a survey of the full ascent.
const lowerPath=[
  [-20,-1.056,-1.054,-1.051],[-23,-1.221,-1.219,-1.217],[-25,-1.33,-1.329,-1.327],
  [-26,-1.385,-1.384,-1.382],[-27,-1.527,-1.433,-1.492],[-27.25,-1.584,-1.462,-1.494],
  [-27.5,-1.64,-1.523,-1.513],[-27.75,-1.696,-1.585,-1.587],[-28,-1.752,-1.659,-1.66],
  [-29,-1.975,-1.952,-1.955],[-30,-2.241,-2.245,-2.249],[-31,-2.535,-2.539,-2.543],
  [-32,-2.828,-2.832,-2.836],[-34,-3.416,-3.42,-3.423],[-36,-4.004,-4.007,-4.011],
  [-38,-4.593,-4.595,-4.598],[-40,-5.192,-5.19,-5.189],[-42,-5.804,-5.804,-5.804]
];
const upperPath=[
  [20,1.061,1.058,1.055],[21,1.114,1.112,1.167],[22,1.185,1.252,1.318],
  [23,1.341,1.406,1.471],[24,1.497,1.56,1.624],[25,1.682,1.715,1.777],
  [25.5,1.779,1.787,1.853],[26,1.906,1.86,1.93],
  [26.5,2.04,1.946,2.006],[27,2.157,2.066,2.082],[28,2.397,2.308,2.234],
  [29,2.638,2.551,2.464],[30,2.881,2.797,2.712],[31,3.127,3.044,2.962],
  [32,3.374,3.294,3.214],[32.5,3.499,3.42,3.38],[33,3.624,3.576,3.576],
  [33.5,3.772,3.772,3.772],[34,3.968,3.968,3.968],[36,4.752,4.752,4.752],
  [38,5.536,5.536,5.536],[40,6.32,6.32,6.32],[42,7.104,7.104,7.104]
];
function taper(m,start,samples){
  let prev=start;
  const n=prev.length-1;
  for(const [k,[x,a,b,c]]of samples.entries()){
    if(!k)continue;
    const i=Math.abs(x)-20,w=Math.max(.255,1.328-.029*i-.131*Math.max(0,i-17));
    const row=ramp(n+1).map(j=>{
      const u=2*j/n-1,y=b+Math.abs(u)*(u<0?a-b:c-b);
      const t=k===samples.length-1?-.074:j===0||j===n?-.013:.031;
      return [x,y+t,track(x)+u*w];
    });
    for(let j=1;j<=n;j++){
      const c=j===1||j===n?0xb3ae83:k>samples.length-4?0xc8bf9d:0xdbd1b9;
      const z0=4+95*(j-1)/n,z1=4+95*j/n;
      const u=(k%4)*60+8,v=u+60;
      const from=x<0?row:prev,to=x<0?prev:row;
      m.face(from[j],to[j],to[j-1],from[j-1],c,VALLEY,[spec(u,z1),spec(v,z1),spec(v,z0),spec(u,z0)]);
    }
    prev=row;
  }
}
function trail(m){
  const n=m.near?32:9;
  let prev;
  for(let i=0;i<=n;i++){
    const x=(i/n-.5)*40;
    const spread=shoulder(x);
    const patch=m.near?[-1.13,-.88,-.56,.38,.874,1.12]:[-1.073,-.651,.62,1.07];
    const row=patch.map((a,j)=>{
      if(j===0)return trailEdge(i,n);
      const edge=j===0||j===patch.length-1;
      const u=i===0||i===n?x:x+(edge?.16:.072)*hash(i*8+j);
      const z=track(u)+spread*a+(edge?.127:.031)*hash(39*j+i);
      return [u,axis(u)+(edge?.019:.034),z];
    });
    if(!i)taper(m,row,lowerPath);
    if(i===n)taper(m,row,upperPath);
    if(m.near&&prev){
      const cover=(q,s)=>{
        const [u,y,v]=q,l=Math.max(0,17.7-Math.abs(u));
        return [u,axis(u)+.026-((s===2||l===0)?.06:0),v+s*(2.12+.069*hash(u))];
      };
      m.turf(()=>{
        const r=prev.at(-1),q=row.at(-1);
        for(let s=1;s<=2;s++){
          const a1=cover(r,s),a2=cover(q,s);
          const b1=s===1?r:cover(r,s-1),b2=s===1?q:cover(q,s-1);
          m.face(a1,a2,b2,b1,tint(0x9bb177,1+.046*hash(i)),VALLEY,moss);
        }
      });
    }
    if(prev){
      for(let j=1;j<row.length;j++){
        const edge=j===1||j===row.length-1;
        const c=tint(edge?0xb7ad8b:j===3?0xe7d9c5:0xdecfb9,1+.023*hash(i+22));
        const z0=4+96*(j-1)/(row.length-1),z1=4+96*j/(row.length-1);
        const x0=(i%4)*60+8,x1=x0+60;
        m.face(prev[j],row[j],row[j-1],prev[j-1],c,VALLEY,[spec(x0,z1),spec(x1,z1),spec(x1,z0),spec(x0,z0)]);
      }
    }
    prev=row;
  }
  if(!m.near)return;
  // A few stones break the dirt edge. No paved perimeter is inferred.
  for(let i=0;i<97;i++){
    const x=hash(21*i+3)*18.37,z=track(x)+(i%2?1:-1)*(shoulder(x)-.1+.27*hash(19*i));
    const a=.072+.036*hash(i+.212),b=.066+.032*hash(47+i);
    const c=tint(0xaca392,.95+.161*hash(137*i));
    const p=[[x+a,z],[x,z+b],[x-a,z],[x,z-b]];
    for(let j=0;j<4;j++){
      const base=([u,v])=>[u,axis(u)-.006,v];
      m.tri(base(p[j]),[x,axis(x)+.059,z],base(p[(j+1)%4]),c);
    }
  }
}
function meadow(m){
  m.turf(()=>{
    const w=m.near?32:9,d=m.near?15:4;
    let prev;
    for(let i=0;i<=w;i++){
      const x=(i/w-.5)*40;
      const column=ramp(d+1).map(j=>{
        if(j===d)return trailEdge(i,w);
        const edge=i*j===0||i===w;
        const u=x+hash(7*i-3*j)*(i===0||i===w?.732:.185);
        const z0=-11.44+.25*hash(i);
        const z1=track(u)-shoulder(u)*1.13;
        const z=z0+(z1-z0)*j/d+.17*hash(i-49*j);
        return [u,axis(u)+(edge?-.017:.024),z];
      });
      if(prev)for(let j=1;j<=d;j++){
        const key=(i*7+j*.16);
        const dry=.38*hash(key)+.23*hash(i+5);
        const c=tint(j<4||i<4||i>w-3?0x90b677:0xb2cb88,1+dry*.096);
        const u=82+20*((i+3)%3),v=183+7*((j+2)%3);
        m.face(prev[j],column[j],column[j-1],prev[j-1],c,VALLEY,rect(u,v,u+126,v+53));
      }
      prev=column;
    }
    if(!m.near)return;
    // Soil and exposed grass at the foot of each bell meet the curve of
    // the body. Keep this material in the snowable range, below leaves.
    bells.forEach(([x,z,d,,kind],i)=>{
      if(kind==='joint'||kind==='seosan')return;
      const at=(j,out)=>{
        const k=TAU*j/8,r=d*(out?.593+.043*hash(i+j):.353);
        const u=x+sin(k)*r;
        return [u,axis(u)+(out?.019:.055),z+cos(k)*r];
      };
      for(let j=0;j<8;j++){
        const v=(j+1)%8;
        m.face(at(j,true),at(v,true),at(v,false),at(j,false),tint(0x89875a,.97+.17*hash(i+j)),VALLEY,moss);
      }
    });
    for(let i=0;i<120;i++){
      const side=i%2?1:-1;
      const x=i<44?side*(14.39+2.58*hash(i)):17.7*hash(i+6.29);
      const z=i<44?-2.5+7.1*hash(5*i):i<82?-9.986+.46*hash(i*22):track(x)+1.57+.19*hash(i);
      const tuft=i<44?.228:.154;
      for(let j=0;j<6;j++){
        const n=7*i+j;
        const a=TAU*j/6,b=x+.19*hash(2*n),e=z+.14*hash(137*n);
        const y=axis(b)-.009,h=y+tuft*(.85+.26*hash(n));
        const c=tint(i<82?0x829445:0xa4a254,.97+.168*hash(n+3.11));
        m.tri([b-.054*sin(a),y,e+.054*cos(a)],[b+.048*sin(a),y,e-.048*cos(a)],
          [b+tuft*.48*cos(a),h,e+tuft*.48*sin(a)],c,VALLEY,leaf);
      }
    }
  });
}

// In the winter photograph a low, pale masonry wall turns twice behind
// the field. Wide joints, offset coping slabs and short buttresses remain
// visible above the turf, while the hill beyond is still forested.
function rearWall(m){
  const pts=[[-19.81,-11.44],[-2.61,-11.27],[.74,-12.16],[4.94,-12.42],[6.87,-14.83],[12.19,-15.18]];
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1],[c,d]=pts[i];
    const h=Math.hypot(c-a,d-b),n=m.near?Math.max(1,Math.round(h/2.45)):1;
    const k=Math.atan2(d-b,c-a);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,x=a+(c-a)*t,z=b+(d-b)*t;
      const v=h/n,low=axis(x)-.64,top=axis(x)+1.453+.086*i;
      m.frame(x,z,k,()=>{
        m.rect(0,0,v+.06,.329,top);
        slab(m,0,0,v,.248,low,top,0xb2afa8,ash);
        if(!m.near)return;
        slab(m,0,.007,v-.024,.373,low-.07,axis(x)+.302,grey,0xa39e93,stonework);
        slab(m,0,0,v-.024,.35,top-.122,top+.057,0xbcbbb4);
        slab(m,-v*.5,0,.157,.371,low-.025,top+.121,ash);
        for(const q of [top-.194,top-.231])
          face(m,0,.147,v-.128,q,.027,0x948f82,marble);
      });
    }
  }
}

// The field is open to a dirt walk, with exposed boulders at the forest
// edge. The old pines retain their needles through the bare season.
const trees=[
  [-18.83,-9.13,10.86,3.58,0],[-16.38,-13.64,12.32,4.17,1],
  [-11.53,-13.46,10.45,4.23,0],[-8.11,-15.44,13.11,4.56,0],
  [-4.22,-13.88,9.61,3.63,0],[-.84,-14.07,8.18,3.03,1],
  [3.03,-15.51,11.52,3.46,0],[7.65,-16.22,12.16,3.84,0],
  [11.53,-16.61,9.29,3.72,1],[14.76,-12.48,11.67,4.27,0],
  [18.87,-9.13,9.87,3.41,1],[16.94,-5.61,12.63,4.82,0],
  [17.93,-1.02,9.18,4.11,0],[16.67,3.13,10.72,3.93,1],
  [-16.03,-4.62,11.34,4.37,0],[-18.21,.89,8.31,3.92,1],
  [-15.96,2.25,11.49,4.02,1],[-13.63,13.99,10.91,4.16,0],
  [-7.29,13.77,12.14,4.58,1],[-.27,14.76,8.94,4.13,0],
  [6.42,13.24,11.04,4.52,0],[13.32,12.69,9.12,3.72,1],
  [17.74,12.42,11.54,4.21,0]
];

// A tapered branch with an axial strip of bark.
function limb(m,a,b,r,s,c,n=5){
  const v=([x,y,z])=>{const d=Math.hypot(x,y,z);return [x/d,y/d,z/d]};
  const axis=v(b.map((q,j)=>q-a[j]));
  const [x,y,z]=axis;
  const p=Math.abs(y)>.968?v([0,-z,y]):v([z,0,-x]);
  const q=[y*p[2]-z*p[1],z*p[0]-x*p[2],x*p[1]-y*p[0]];
  const corner=(j,t,h)=>{
    const u=TAU*j/n;
    return t.map((k,i)=>k+h*(p[i]*cos(u)+q[i]*sin(u)));
  };
  for(let j=0;j<n;j++){
    const k=(j+1)%n;
    m.face(corner(j,a,r),corner(k,a,r),corner(k,b,s),corner(j,b,s),c,VALLEY,bark);
  }
}
function crown(m,p,w,h,c,conifer,seed,detail=true){
  const n=detail?7:5;
  const [x,y,z]=p,skin=conifer?needle:leaf;
  const circle=(t,scale,phase)=>ramp(n).map(k=>{
    const a=k*TAU/n+phase;
    const r=w*scale*(1+.146*hash(seed+n*k));
    return [x+r*sin(a),y+h*(t+.079*hash(k-3*seed)),z+r*cos(a)*.92];
  });
  const q=circle(conifer?-.27:-.23,1,0),r=circle(.214,.867,.229);
  const base=[x,y-h*.551,z],high=[x+w*.094,y+h*.61,z+w*.097];
  for(let j=0;j<n;j++){
    const k=(j+1)%n;
    const v=tint(c,1+.059*hash(seed+j*3));
    m.tri(base,q[k],q[j],tint(v,.743),VALLEY,skin);
    m.face(q[j],q[k],r[k],r[j],v,VALLEY,skin);
    m.tri(high,r[j],r[k],tint(v,1.132),VALLEY,skin);
  }
}
function tree(m,[x,z,h,w,pine],i){
  const g=axis(x),r=h*(pine?.021:.0185),k=i*17.297;
  const wood=pine?0x8d6750:0x785b45;
  const tone=pine?0x61744c:[0x677f41,0x637f51,0x729450,0x779152,0x5c7846][i%5];
  const trunk=t=>[x+t*hash(k)*.7+t*t*hash(k+5)+.27*hash(k+3)*sin(t*5.8),
    g+t*h,z+t*hash(k+8.97)*1.04+.28*hash(k+9.7)*sin(t*6.3)];
  const leaves=fn=>pine?fn():m.foliage(fn);
  if(!m.near){
    const b=trunk(.63),u=trunk(.731);
    m.beam([x,g-.88,z],b,r*1.8,wood,3);
    leaves(()=>{
      const n=5;
      const ring=ramp(n).map(t=>{
        const a=t*TAU/n;
        return [u[0]+sin(a)*w,u[1]-.073*h,u[2]+cos(a)*w];
      });
      const v=trunk(1),l=trunk(pine?.502:.41);
      for(let j=0;j<n;j++){
        m.tri(l,ring[(j+1)%n],ring[j],tint(tone,.623));
        m.tri(v,ring[j],ring[(j+1)%n],tint(tone,.897));
      }
    });
    return;
  }
  m.block(ramp(8).map(j=>[x+r*cos(TAU*j/8),z+r*sin(TAU*j/8)]),g+h*.68);
  const poles=[[-.092,1.37],[.039,.984],[.23,.814],[.43,.673],[.624,.528],[.78,.367],[.927,.176]];
  for(let j=1;j<poles.length;j++){
    const [a,u]=poles[j-1],[b,v]=poles[j];
    limb(m,trunk(a-.009),trunk(b+.009),u*r,v*r,tint(wood,.896+.046*j),7);
  }
  for(let j=0;j<5;j++){
    const a=k+TAU*j/5,b=r*(2.74+hash(i+j));
    limb(m,[x,g+.234,z],[x+b*sin(a),g-.126,z+b*cos(a)],r*.716,.056,tint(wood,.877));
  }
  for(let j=0;j<7;j++){
    const a=k+2.367*j,t=.259+.078*j+.021*hash(k+j);
    const start=trunk(t),u=1.26-j*.076,s=sin(a),c=cos(a);
    const b=w*.613*u,e=pine?.139:.172;
    const v=[start[0]+b*s,start[1]+h*(e+.024*hash(i+j)),start[2]+b*c];
    const elbow=mix(start,v,.521);
    elbow[1]-=.194;
    const f=w*(.295+.065*hash(j+k));
    const tip=[v[0]+f*sin(a+.494),v[1]+h*.07,v[2]+f*cos(a+.494)];
    const fork=[v[0]+f*sin(a-1.11),v[1]+h*.036,v[2]+f*cos(a-1.11)];
    limb(m,start,elbow,r*.531,r*.408,wood,5);
    limb(m,elbow,v,r*.422,r*.286,wood,4);
    limb(m,v,tip,r*.283,.041,wood,4);
    limb(m,v,fork,r*.268,.036,wood,4);
    const shade=tint(tone,.858+.04*j+.077*hash(k-j));
    const wide=pine?.409:.471,deep=pine?.102:.224;
    leaves(()=>{
      crown(m,tip,w*wide,h*deep,shade,pine,k+j);
      crown(m,fork,w*wide*.752,h*deep*.889,tint(shade,.956),pine,k-j*2,false);
      if(j%2===0&&!pine)crown(m,mix(elbow,v,.93),w*.379,h*.158,tint(shade,.865),false,k+j*.19,false);
    });
  }
  leaves(()=>crown(m,trunk(.911),w*.542,h*(pine?.148:.241),tint(tone,1.14),pine,k+12));
}

const boulders=[
  [-16.43,-6.98,1.02,.68,.83],[-16.24,-3.14,.66,.504,.52],[-14.39,1.16,.68,.44,.47],
  [14.65,-5.81,1.19,.848,1.38],[15.93,-4.98,.74,.54,.54],[15.61,-.83,1.04,.72,.627],
  [15.95,1.57,.657,.38,.464],[13.82,-7.71,.529,.51,.386],[9.82,-11.79,1.13,.816,.785],
  [11.19,-11.93,.611,.493,.704],[14.66,11.48,.68,.551,.373],[-7.22,11.67,.54,.451,.37]
];
function rock(m,[x,z,a,b,h],i){
  const g=axis(x),n=m.near?8:5;
  const ring=(d,t)=>ramp(n).map(j=>{
    const u=TAU*j/n,r=d*(1+.151*hash(i+30*j));
    return [x+a*r*sin(u),g+h*(t+.097*hash(j+i*16)),z+b*r*cos(u)];
  });
  const base=ring(1.17,-.454),s=ring(1,.287),q=ring(.668,.787);
  for(let j=0;j<n;j++){
    const k=(j+1)%n;
    const c=tint(0xcac6b2,.97+.139*hash(j+i+7));
    m.face(base[j],base[k],s[k],s[j],tint(c,.72),GRANITE,lichen);
    m.face(s[j],s[k],q[k],q[j],c,GRANITE,lichen);
    m.tri([x,g+h,z],q[j],q[k],c,GRANITE,lichen);
  }
  if(h<.5){
    m.tread(x,z,a*1.44,b*1.37,g+h*.608);
    m.tread(x,z,a*.824,b*.872,g+h*.885);
  }else m.block(ramp(n).map(j=>[x+a*cos(TAU*j/n),z+b*sin(TAU*j/n)]),g+h);
}

function grove(m){
  trees.forEach((treeData,i)=>tree(m,treeData,i));
  boulders.forEach((row,i)=>{if(m.near||row[2]>1)rock(m,row,i)});
  if(!m.near)return;
  // A short two-bar rail in the trees at the upper edge of the site.
  const points=[[10.66,-10.81],[12.36,-10.74],[14.21,-10.49],[15.24,-9.68],[15.54,-8.23]];
  const col=0x9c7649;
  for(let i=0;i<points.length;i++){
    const [x,z]=points[i],y=axis(x);
    limb(m,[x,y-.278,z],[x,y+.969,z],.061,.052,col);
    m.rect(x,z,.106,.106,y+.948);
    if(!i)continue;
    const [u,v]=points[i-1];
    for(const h of [.412,.89])m.beam([x,y+h,z],[u,axis(u)+h,v],.059,col,6);
    const l=Math.hypot(x-u,z-v);
    m.frame((x+u)*.5,(z+v)*.5,Math.atan2(z-v,x-u),()=>m.rect(0,0,l,.066,(axis(u)+y)*.5+.914));
  }
}

// The ascent is flanked by the next line of woodland on the 10 m grid.
// Keep these crowns behind the road, leaving a 7 m camera lane.
const edgeTrees=[
  [-36,2,-4.19,9.7],[-31,14,-2.54,7.46],[-29,2,-2.55,10.63],[-25,14,-1.7,10.23],
  [-24,-4,-1.44,10.91],[-23,2,-1.26,7.78],[-22,16,-1.53,9.93],
  [22,-4,1.18,9.98],[24,12,1.79,8.54],[25,2,1.53,8.91],[28,-4,1.62,11.36],
  [30,12,2.52,8.36],[31,2,3.34,10.89],[34,14,4.07,11.43],[36,2,4.76,8.79],
  [38,12,5.54,10.22]
];
function border(m){
  if(!m.near)return;
  edgeTrees.forEach(([x,z,g,h],i)=>{
    const end=[x+.684*hash(i),g+h*.69,z+.21*hash(i-1)];
    limb(m,[x,g-.77,z],end,.204,.091,0x6b533e);
    m.block(ramp(6).map(j=>[x+.209*cos(j*TAU/6),z+.209*sin(j*TAU/6)]),g+h*.63);
    const pine=i%3===0;
    for(let j=0;j<5;j++){
      const a=j*2.3+i*3.739,r=j===4?.46:1.87+.56*hash(i-j);
      const tip=[end[0]+r*cos(a),g+h*(.416+.102*j),end[2]+r*sin(a)];
      const from=mix([x,g,z],end,.381+.143*j);
      limb(m,from,tip,.103,.053,0x674e3c,4);
      const leaves=()=>crown(m,tip,1.991+.62*hash(i+j),h*(pine?.162:.314),
        tint(pine?0x596c41:0x677b42,1+.138*hash(i+6*j)),pine,i*37+j,false);
      if(pine)leaves();else m.foliage(leaves);
    }
  });
  // Ferns and small shrubs collect at the base of the wall and pines.
  const outer=[
    [-17.84,-2.93,1.71],[-15.52,-6.29,1.51],[-18.64,1.13,1.66],
    [-15.91,13.35,.91],[-10.11,13.29,.74],[-6.27,12.22,.95],[-2.07,14.72,1.16],
    [3.55,12.71,1.02],[8.54,13.07,1.19],[14.66,12.28,.85],[17.79,11.56,1.37],
    [15.83,1.09,1.46],[17.26,-2.78,1.01],[15.76,-8.39,1.67],[12.77,-11.29,1.61]
  ];
  [...outer,...ramp(14).map(i=>[-16.89+2.5*i,-13.91-5.544*(i>8?1:0)+.813*hash(i),2.41+.79*hash(i+11)])]
    .forEach(([x,z,w],i)=>{
      const y=axis(x),h=i<outer.length?.791*w:w*1.257;
      const base=[x,y-.368,z];
      if(h>1.55)m.rect(x,z,w*.447,w*.417,y+h*.72);
      for(let j=0;j<3;j++){
        const a=i*.97+TAU*j/3;
        const q=[x+.448*w*cos(a),y+h*(.603+.133*hash(j+i)),z+.396*w*sin(a)];
        if(h>1.17)limb(m,base,q,.078,.04,0x685442,4);
        m.foliage(()=>crown(m,q,w*.636,h*.871,tint(i%2?0x738b40:0x55783a,.911+.122*hash(i+j)),false,i*3+j,false));
      }
    });
}
export function ansimStupas(m){
  bells.forEach((point,i)=>bell(m,...point,i));
  tablets.forEach((point,i)=>tablet(m,...point,i));
  seat(m,-7.24,-4.12,.932,-.161);
  seat(m,2.68,3.938,.879,.112);
  fieldMarker(m);
  meadow(m);
  trail(m);
  rearWall(m);
  grove(m);
  border(m);
}
