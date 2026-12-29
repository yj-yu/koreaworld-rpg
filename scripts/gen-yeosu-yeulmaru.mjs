// Yeulmaru, Mangma Park in Yeosu. OpenStreetMap contributors, ODbL,
// way 187778995. The glass valley and the terraced lawns follow the
// venue photographs. Levels, stair counts and framing are estimates.
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {addBox,addStrut,addBlob,addPolyFrustum,addZelkovaTree,BUCKET,mulberry32} from './lib/heritage-park-kit.mjs';
import {rect,toWorld,toLocal,prism,flat,parapet,letters,farBox} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=60630,z=312455,ry=-.147,C=19.61,skirt=-8.15,deck=33.56,top=40.15;
// Keep the entry stairs clear without reserving the rest of the hillside.
const grounds=[
  [-10.72,-119.16],[5.56,-119.16],[5.56,-132.38],[33.66,-132.38],[33.66,-119.16],[49.94,-119.16],
  [49.94,35.96],[42.27,35.96],[42.27,46.72],[41.6,47.36],[41.6,62.68],[-2.38,62.68],
  [-2.38,45.42],[-3.05,45.42],[-3.05,35.96],[-10.72,35.96],
];
const projected=P=>P.map(p=>toWorld(...p,ry).map(n=>+n.toFixed(4)));
const plan=projected(grounds),coll=[],plat=[],viewColl=[],viewWalls=[];
const facade=civicGlass({seed:187778995,base:[41,90,99],occupancy:.48,rough:.29,metal:.19});
const {b,day,night,uv,lit,glass}=facade;
const chalk=0xf0f1ed,zinc=0xc2cccf,silver=0xa0afb7,steel=0x657882,ink=0x17272f;
const pale=0xdfdfd8,granite=0xc7c6be,pewter=0xa3a8a6,slate=0x586567,coal=0x323f43;
const wood=0x915d3a,lawn=0x729050,leaf=0x4b6e41,earth=0x8b816b;
const box=(...a)=>addBox(b,...a),beam=(a,d,w,c)=>addStrut(b,a,d,w,c);
const face=(P,c)=>b.pushQuad(0,...P,c);
const front=(l,r,y,h,v)=>[[l,y,v],[r,y,v],[r,h,v],[l,h,v]];
const end=(u,a,d,y,h)=>[[u,y,a],[u,y,d],[u,h,d],[u,h,a]];
const slab=(l,r,a,d,y,h=y)=>[[l,h,d],[r,h,d],[r,y,a],[l,y,a]];
const wall=(pts,h,low=skirt)=>coll.push({pts,h,...(low>skirt?{low}:{})});
const block=(P,y,h,c)=>{
  prism(b,P,y,h,c,{bottom:y>skirt});
  wall(P,h,y);
};
function platform(l,r,a,d,y,h=y){
  const grad=(h-y)/(d-a),[dx,dz]=toWorld(0,grad,ry);
  plat.push({pts:projected(rect(l,r,a,d)),slope:[y-grad*a,dz,0,dx]});
}
function profile(K,v){
  if(v<=K[0][0])return K[0][1];
  for(let i=1;i<K.length;i++){
    const [a,y]=K[i-1],[d,h]=K[i];
    if(v<=d)return y+(h-y)*(v-a)/(d-a);
  }
  return K.at(-1)[1];
}

// Rise 29.44 m from the fountain to the upper lobby. Each stair has
// an inclined walking plane through the tread centres. A landing with
// actual depth separates flights, including the two at the open end.
const square=4.12,stairWidth=8.61,rise=.16,threshold=5.31,bankEnd=35.34;
const steps=[[38.4,22,.31],[28.4,18,.33],...Array.from({length:9},(_,i)=>[13.8-15*i,16,.36])];
const flights=[];
{
  let y=square,v=44.8;
  for(const [d,n,w] of steps){
    const a=+(d-n*w).toFixed(3),h=+(y+rise*n).toFixed(3);
    flights.push([d,v,y,y,0],[a,d,h,y,n]);
    v=a;y=h;
  }
  if(y!==deck)throw Error('Upper lobby height');
  flights.push([-118.54,v,y,y,0]);
}
const valley=v=>profile([[-135,deck],[-109,32.2],[-66,24.7],[-8,14.78],[21,9.87],[30,7.13],[39,3.84],[45,3.68],[63,-1.35]],v);
const grass=v=>profile([[-132,35.03],[-111,35.25],[-58,26.24],[1,16.11],[23,12.36],[33,10.51],[40,9.72]],v);

// The nose of each granite tread crosses the open stair. Split the
// rail runs at the landings so the horizontal lengths never float.
const lamp={pushQuad:(_,a,d,e,f)=>lit([a,d,e,f],'white')};
const rail=(a,d,y,h,u,w=.031,c=silver)=>beam([u,y,a],[u,h,d],w,c);
function plane(l,r,a,d,y,h,colour,walk=[l,r]){
  const Q=rect(l,r,a,d);
  prism(b,Q,skirt,(_,v)=>y+(v-a)*(h-y)/(d-a),slate);
  face(slab(l,r,a,d,y,h),colour);
  platform(...walk,a,d,y,h);
}
function stone(l,r,a,d,y,colour=granite,walk){
  plane(l,r,a,d,y,y,colour,walk);
  const N=Math.max(2,Math.round((d-a)/1.56));
  for(let i=1;i<N;i++){
    const v=a+(d-a)*i/N;
    face(slab(l,r,v-.011,v+.011,y+.013),pewter);
  }
  const M=Math.max(2,Math.round((r-l)/1.34));
  for(let i=1;i<M;i++){
    const u=l+(r-l)*i/M;
    face(slab(u-.009,u+.009,a,d,y+.012),pewter);
  }
}
function baluster(u,v,y){
  const leg=rect(u-.047,u+.047,v-.048,v+.048);
  prism(b,leg,y-.122,y+.893,zinc);
}
const L=C-stairWidth,R=C+stairWidth;
for(const [a,d,y,h,n] of flights){
  if(!n){
    stone(L,R,a,d,y,pale);
    for(const s of [-1,1]){
      const u=C+s*8.21;
      face(slab(u-.124,u+.124,a,d,y+.017),steel);
      for(let v=a+.19;v<d-.01;v+=.29)face(slab(u-.123,u+.123,v-.033,v+.033,y+.025),silver);
    }
    continue;
  }
  platform(L,R,a,d,y,h);
  const step=(d-a)/n;
  for(let k=0;k<n;k++){
    const v=d-k*step,H=h+(k+1)*rise;
    face(front(L,R,H-rise,H,v),k%3===0?pewter:0xaeb0ad);
    face(slab(L,R,v-step,v,H),k%3===0?0xd9d9d4:0xd2d3ce);
    face(slab(L,R,v-.056,v-.013,H+.008),0x9b9f9b);
    if((k+1)%4===0){
      for(const s of [-1,1]){
        const u=C+7.12*s;
        lit(front(u-.62,u+.62,H-.118,H-.069,v+.014),'warm');
      }
    }
  }
  for(const s of [-1,1]){
    const u=C+s*(a>30?7.91:4.43);
    // Cast stone stringer at the outside. The inner handrails stop
    // short of the next flight and leave three continuous walking lines.
    const l=s===1?R:L-.29,r=l+.29;
    // At the foot the wider lobby curb takes over. Only the sloping
    // tip of the stringer continues above it, up to their intersection.
    const cap=v=>y+.27+(h-y)*(v-a)/(d-a);
    const cut=Math.min(d,bankEnd);
    prism(b,rect(l,r,a,cut),skirt,(_,v)=>cap(v),granite);
    face(slab(l,r,a,cut,cap(a),cap(cut)),pale);
    if(cut<d){
      const base=threshold+.21,tip=cut+(cap(cut)-base)*(d-a)/(y-h);
      b.pushTri(0,[l,base,cut],[l,base,tip],[l,cap(cut),cut],granite);
      b.pushTri(0,[r,base,cut],[r,cap(cut),cut],[r,base,tip],granite);
      face(slab(l,r,cut,tip,cap(cut),base),pale);
    }
    for(const [j,H] of [[0,y],[.5,(y+h)*.5],[1,h]])baluster(u,a+(d-a)*j,H);
    rail(a,d,y+.93,h+.93,u,.043,steel);
    rail(a-.34,a,y+.93,y+.93,u,.043,steel);
    rail(d,d+.34,h+.93,h+.93,u,.043,steel);
    rail(a,d,y+.62,h+.62,u,.026);
    wall(rect(u-.054,u+.054,a-.31,d+.31),y+1);
  }
}

// An open apron gives the central path a buried end on each terrain
// resolution. The named entrance is beyond the flush fountain lamps.
const P=62.06,last=-1.61;
plane(C-11.16,C+11.16,44.8,P,square,last,granite);
for(const s of [-1,1]){
  const u=C+s*1.73;
  for(const [w,t,c]of [[.32,.013,pewter],[.034,.026,steel]])
    face(slab(u-w,u+w,44.8,P,square+t,last+t),c);
  // One plane passes through the full width of the court. Its side
  // meets a second plane through the downhill edge. A single cross
  // fall left two vertical ledges in front of the lower lobbies.
  const q=C+s*11.16,W=10.21;
  const A=[q,44.8],B=[q+s*W,44.8],D=[q+s*W,P],E=[q,P];
  const head=square-.029,tail=last-.029;
  function verge(pts,du,dv,c){
    const [dx,dz]=toWorld(du,dv,ry);
    const y0=head-du*q-dv*44.8;
    const level=(u,v)=>y0+du*u+dv*v;
    prism(b,pts,skirt,level,earth);
    const point=([u,v])=>[u,level(u,v),v];
    b.pushTri(0,...(s>0?pts.toReversed():pts).map(point),c);
    plat.push({pts:projected(pts),slope:[y0,dz,0,dx]});
  }
  verge([A,B,D],0,(tail-.31*W-head)/(P-44.8),lawn);
  verge([A,D,E],-s*.31,(tail-head)/(P-44.8),0x728b50);
  const [l,r]=s>0?[q,q+.267]:[q-.267,q];
  face(slab(l,r,44.8,P,square+.023,last+.014),granite);
}

// Cut the theatre and the smaller hall into opposite banks. Their
// planted roofs read as a single lawn from across the inlet, with
// the stage lifts and exhaust courts breaking the slope higher up.
const cuts=[...new Set([-118.54,-111,-58,1,23,33,bankEnd,
  ...flights.flatMap(([a,d])=>[a,d]).filter(v=>v<=bankEnd)])].sort((a,b)=>a-b);
function stage(v){
  for(const [a,d,y,h]of flights)if(v>=a&&v<=d)return y+(h-y)*(v-a)/(d-a);
  return v<0?deck:square;
}
for(const s of [-1,1]){
  const U=t=>C+t*s;
  const inner=U(9.15),outer=U(29.71);
  const pair=(l,r)=>s>0?[U(l),U(r)]:[U(r),U(l)];
  const [l,r]=pair(9.15,29.71);
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],d=cuts[i],y=grass(a),h=grass(d);
    const P=[[inner,skirt,a],[inner,skirt,d],[inner,h,d],[inner,y,a]];
    const Q=P.map(([,y,v])=>[outer,y,v]);
    face(s>0?P: [...P].reverse(),granite);
    face(s<0?Q:Q.reverse(),earth);
    const band=(from,to,t,c)=>{
      const [x0,x1]=pair(from,to);
      face(slab(x0,x1,a,d,y+t,h+t),c);
    };
    band(9.15,29.71,0,lawn);
    band(9.15,9.62,.043,granite);
    band(9.64,10.31,.024,leaf);
    band(10.34,11.26,.032,pewter);
    band(23.7,24.02,.019,0x8c9e57);
    for(let j=0;j<7;j++){
      const A=a+(d-a)*j/7,D=a+(d-a)*(j+1)/7;
      if((i+j)%2===0)face(slab(...pair(11.27,29.69),A,D,grass(A)+.02,grass(D)+.02),0x7c9756);
    }
    const lining=(min,max,t,c)=>{
      const p=U(9.15-t);
      const S=[[p,y+min,a],[p,h+min,d],[p,h+max,d],[p,y+max,a]];
      face(s>0?S:S.reverse(),c);
    };
    lining(-.26,.032,.016,steel);
    lining(-.43,-.26,.027,pale);
    lining(-1.21,-1.184,.021,pewter);
    for(let v=a+.28;v<d-.16;v+=1.93){
      const u=U(9.127);
      const H=grass(v);
      if(H-stage(v)>.6)face(end(u,v,v+.023,Math.min(stage(v)-.12,H-.54),H-.482),pewter);
    }
    // The top follows the lawn instead of a single rectangular blocker
    // hanging in space at the bottom of the hill.
    if(d===bankEnd)viewColl.push(coll.length);
    wall(rect(l,r,a,d),y+.04);
    if(stage(a)===stage(d)){
      const between=pair(8.61,9.15);
      plane(...between,a,d,stage(a),stage(d),slate);
    }else{
      const [p,q]=pair(8.9,9.15);
      plane(p,q,a,d,stage(a),stage(d),slate);
    }
  }
  const v=cuts.at(-1),H=grass(v);
  face(front(l,r,skirt,H,v),pewter);
  face(front(l,r,skirt,grass(cuts[0]),cuts[0]).reverse(),granite);
  for(let y=4.73;y<H;y+=.63)face(front(l,r,y,y+.021,v+.014),steel);
  for(const d of [10.5,15,20.2,25.4,29.43]){
    const u=U(d);face(front(u-.031,u+.031,square-.04,H-.06,v+.018),slate);
  }
  box(l-.055,r+.055,H-.26,H+.08,v-.41,v+.21,pale);
  for(const [a,d,w,t]of [[28.4,31.58,7.64,2.07],[13.8,22.46,10.52,2.2],[-1.2,8.04,13.08,2.07],[-31.2,-21.96,18.2,2.07],[-91.2,-81.96,28.44,2.06]]){
    if(a>25&&s<0)continue;
    const p=U(9.1),left=a+.27,right=d-.28;
    const panel=(A,D,y,h,T)=>{
      const Q=end(p-T*s,A,D,y,h);
      return s>0?Q:Q.reverse();
    };
    glass(panel(left,right,w,w+t,0),4,1,16,3);
    for(let j=0;j<=4;j++){
      const u=left+(right-left)*j/4;
      face(panel(u-.046,u+.046,w,w+t,.036),steel);
      if(j===2)for(const dv of [-.13,.13])
        face(panel(u+dv-.028,u+dv+.028,w+.76,w+1.44,.065),zinc);
    }
    const [x0,x1]=pair(8.39,9.19);
    box(x0,x1,w+t,w+t+.21,left-.13,right+.13,zinc);
    lit(panel(left+.07,right-.07,w+t+.057,w+t+.142,.732),'warm');
  }
  // Paving on each side of the first stair leads to the lower lobby.
  // Keep the full support plane under the curb. Stop the exposed
  // paving and joints at its edge instead of doubling the stone face.
  const apron=pair(8.61,21.37),paved=pair(9.14,21.37);
  stone(...paved,bankEnd,37.16,threshold,granite,apron);
  plane(...paved,37.16,41.08,threshold,square,pale,apron);
  for(let j=1;j<9;j++){
    const v=37.16+3.92*j/9,H=threshold+(square-threshold)*j/9;
    face(slab(...paved,v-.024,v+.024,H+.018,H+.006),pewter);
  }
  stone(...apron,41.08,44.8,square);
  const curb=pair(8.61,9.14);
  const grade=v=>Math.max(square,threshold+(square-threshold)*(v-37.16)/3.92);
  const [a,d]=curb;
  block(rect(a,d,bankEnd,37.16),skirt,threshold+.21,granite);
  prism(b,rect(a,d,37.16,41.08),skirt,(_,v)=>grade(v)+.21,granite);
  face(slab(a,d,37.16,41.08,threshold+.21,square+.21),pale);
  wall(rect(a,d,37.16,41.08),threshold+.21);
  for(const v of [35.9,37.16,39.29,41.08])baluster(U(8.89),v,v<37.16?threshold+.21:grade(v)+.21);
  rail(35.9,37.16,threshold+1.12,threshold+1.12,U(8.89),.044);
  rail(37.16,41.08,threshold+1.12,square+1.12,U(8.89),.044);
  const [P,Q]=pair(21.37,22.04);
  block(rect(P,Q,35.34,37.16),skirt,threshold+.33,granite);
  prism(b,rect(P,Q,37.16,41.08),skirt,(_,v)=>grade(v)+.33,granite);
  face(slab(P,Q,37.16,41.08,threshold+.33,square+.33),pale);
  wall(rect(P,Q,37.16,41.08),threshold+.33);
  block(rect(P,Q,41.08,44.8),skirt,square+.33,granite);
  const [m,n]=pair(15.46,21.21);
  // Follow the doors and the shallow lit canopy separately on each side.
  viewWalls.push([m-.055,n+.055,v,v+.17,threshold,threshold+3.2],
    [m-.24,n+.24,v+.071,v+1.35,threshold+3.19,threshold+3.48]);
  glass(front(m,n,threshold,threshold+3.82,v+.056),5,1,s<0?7:22,8);
  box(m-.24,n+.24,threshold+3.19,threshold+3.48,v+.071,v+1.33,steel);
  lit(front(m-.16,n+.16,threshold+3.27,threshold+3.39,v+1.35),'warm');
  for(let j=0;j<5;j++){
    const u=m+(n-m)*j/4;
    box(u-.055,u+.055,threshold,threshold+3.196,v+.061,v+.169,silver);
    if(j===2)for(const t of [-1,1])beam([u+.19*t,threshold+.81,v+.24],[u+.19*t,threshold+1.75,v+.24],.032,pale);
  }
}

// The roof spans a shallow saddle. Long silver chords carry the glass
// beyond the last white frame, and a line of light follows its soffit.
// Each bay repeats a custom patterned frit with clear edge seals. A
// separate sample on the underside keeps the bright sky off the steps.
const cover=[[-116.82,40.12],[-103.1,39.31],[-83.66,35.83],[-67.1,31.79],[-43.4,28.35],
  [-30.82,26.64],[-28.11,26.152],[-21.77,25.01],[-16.27,24.02],[-4.42,21.43],[8.02,18.37],[19.81,16.86],[31.63,16.98]];
const roof=v=>profile(cover,v);
const swatch=(Q,l,a,r,d)=>{
  if(!b.pushQuad(BUCKET.WATER,...Q,0xffffff))throw Error('Degenerate panel');
  uv.push(l/512,d/512,r/512,d/512,r/512,a/512,l/512,a/512);
};
function pixel(u,v,rgb,light){
  const k=(v*512+u)*4;
  for(let c=0;c<3;c++){
    day.data[k+c]=Math.max(0,Math.min(255,Math.round(rgb[c])));
    night.data[k+c]=light[c];
  }
}
for(let j=0;j<2;j++)for(let y=0;y<108;y++)for(let u=0;u<244;u++){
  const x=Math.max(0,Math.min(239,u-2)),v=Math.max(0,Math.min(103,y-2));
  const edge=x%20<1||v%26<1,band=x%20===1||v%26===1;
  const frit=x%3!==0&&v%3!==0;
  const shine=Math.sin((v+x*.56)*.061)*5+Math.cos((v-x)*.054)*6;
  const glint=shine+(band?18:0)+(frit?8:0)+Math.sin((x/20|0)*8+(v/26|0)*9)*4;
  const pal=j?[153,184,188]:[107,163,183];
  const tone=edge?[49,81,101]:pal.map(c=>c+glint);
  pixel(10+u+251*j,49+y,tone,edge?[3,6,8]:j?[50,69,82]:[19,42,57]);
}
for(let i=1;i<cover.length;i++){
  const [a,y]=cover[i-1],[d,h]=cover[i];
  const n=Math.max(1,Math.round((d-a)/5.8));
  for(let k=0;k<n;k++){
    const c=a+(d-a)*k/n,f=a+(d-a)*(k+1)/n,A=roof(c),D=roof(f);
    swatch(slab(C-11.32,C+11.32,c,f,A,D),12.3,51.3,251.7,154.7);
    swatch(slab(C-11.32,C+11.32,c,f,A-.11,D-.11).reverse(),263.3,51.3,502.7,154.7);
    box(C-11.36,C+11.36,A-.231,A+.026,c-.069,c+.069,silver);
    if(c< -115.8||c>29.5)continue;
    // The legs stand clear of the tread noses and the side galleries.
    const H=stage(c);
    box(C-10.98,C+10.98,A-.52,A-.19,c-.162,c+.162,chalk);
    lit(slab(C-8.03,C+8.03,c-.152,c+.152,A-.538).reverse(),'white');
    for(const s of [-1,1]){
      const u=C+8.04*s;
      box(u-.178,u+.178,H-.28,A-.43,c-.17,c+.17,chalk);
      wall(rect(u-.178,u+.178,c-.17,c+.17),A-.43);
      lit(front(u-.136,u+.136,H+.274,A-.448,c+.182),'white');
      box(u-.248,u+.248,H-.35,H+.29,c-.268,c+.268,zinc);
    }
  }
  for(const t of [-11.33,-9.435,-7.548,-5.661,-3.774,-1.887,0,1.887,3.774,5.661,7.548,9.435,11.33]){
    const u=C+t;
    const y0=y-.119,h0=h-.119;
    rail(a,d,y0,h0,u,.088,Math.abs(t)>11?steel:zinc);
  }
}
box(C-11.36,C+11.36,16.74,17.018,31.58,31.72,silver);
box(C-11.11,C+11.11,16.38,16.68,30.64,30.98,chalk);
lit(front(C-10.87,C+10.87,16.403,16.579,31.002),'white');
for(const s of [-1,1]){
  const u=C+8.04*s;
  block(rect(u-.19,u+.19,30.58,30.97),7.48,16.49,chalk);
  lit(front(u-.139,u+.139,7.91,16.491,30.985),'white');
}

// The mapped fountain (way 1351490137) runs under the game's
// carriageway. Keep its clear centre aisle and the two banks of flush
// nozzles on the short apron above the verge. The dry grilles stay
// walkable, with an amber or white point inside each ring at night.
function fountain(u,v){
  const y=square+.036;
  const point=(i,r,h)=>{
    const a=Math.PI*i/4;
    return [u+Math.sin(a)*r,y+h,v+Math.cos(a)*r];
  };
  for(let i=0;i<8;i++){
    const rim=(a,d,t=0)=>[point(i,a,t),point(i+1,a,t),point(i+1,d,t),point(i,d,t)];
    face(rim(.238,.177),i%3?silver:pewter);
    face(rim(.176,.039),i%2?slate:ink);
  }
  lit(slab(u-.064,u+.064,v-.064,v+.064,y+.016),u+v>62?'warm':'white');
  face(slab(u-.032,u+.032,v-.032,v+.032,y+.033),coal);
}
for(const s of [-1,1]){
  for(let i=0;i<5;i++)for(let j=0;j<3;j++){
    const u=C+s*(2.026+1.384*i),v=39.69+1.73*j;
    fountain(u,v);
  }
  const u=C+1.217*s;
  for(const [w,h,c]of [[.14,.016,slate],[.071,.025,steel]]){
    face(slab(u-w,u+w,38.56,44.8,square+h),c);
  }
  for(let j=0;j<24;j++){
    const v=38.637+j*.259;
    face(slab(u-.111,u+.111,v,v+.058,square+.032),zinc);
  }
}
// The letters identify the venue. They are drawn with simple strokes
// above the lower doors, independently of the operator's word mark.
for(const s of [-1,1]){
  const u=C+12.27*s,V=35.741;
  box(u-2.757,u+2.757,5.49,8.622,V-.372,V,coal);
  box(u-2.667,u+2.667,5.58,8.534,V,V+.034,ink);
  if(s>0){
    letters(lamp,'예울마루',{x:u,y:6.974,z:V+.044,h:.892,track:.22,weight:.102,depth:.024});
    letters(b,'YEULMARU',{x:u,y:6.318,z:V+.044,h:.364,track:.222,depth:.02,hex:zinc});
  }else{
    letters(lamp,'공연장',{x:u,y:6.97,z:V+.044,h:.86,track:.24,weight:.113,depth:.023});
    for(let i=0;i<6;i++){
      const x=u-1.67+i*.63;
      face(front(x,x+.394,6.388,6.486,V+.056),i%2?silver:zinc);
    }
  }
  wall(rect(u-2.757,u+2.757,V-.37,V+.041),8.622);
}

// Low banks turn the plaza edge back towards the wooded slope. The
// kerb is faced with individually jointed stones below the coping.
for(const s of [-1,1]){
  const u=C+s*16.43,l=u-4.773,r=u+4.773,v=42.58;
  block(rect(l,r,v,43.76),skirt,4.67,pewter);
  box(l-.064,r+.064,4.66,4.778,v-.058,43.817,pale);
  box(l+.144,r-.144,4.778,4.812,v+.108,43.638,earth);
  for(let i=0;i<8;i++){
    const x=l+.021+i*1.192;
    face(front(x,x+1.16,4.109,4.652,43.786),i%3?granite:pewter);
    if(i%3===0)lit(front(x+.418,x+.74,4.42,4.55,43.809),'warm');
  }
  for(let i=0;i<15;i++){
    const x=l+.51+.606*i;
    addBlob(b,{x,y:4.98,z:43.185,rx:.521,ry:.362,rz:.456,sub:0,
      seed:4011+i*(s+3),hex:[0x406646,0x41693e,0x496c3b,0x526e39][i%4]});
  }
  const x=C+s*20.24;
  box(x-.353,x+.353,4.65,10.105,42.89,43.5,silver);
  box(x-.398,x+.398,10.101,10.43,42.838,43.55,steel);
  lit(front(x-.24,x+.24,9.71,9.99,43.519),'white');
  face(front(x-.227,x+.227,6.04,9.61,43.52),pewter);
  wall(rect(x-.399,x+.399,42.83,43.56),10.43);
}

// Low lift heads and ventilation courts in the roof gardens are the
// only parts of the auditoria to project through the planted surface.
const vents=[
  [-1,23.46,-104.17,7.14,10.29,4.24],[1,19.81,-102.67,5.34,8.53,3.43],
  [-1,18.71,-81.65,4.32,5.71,2.33],[1,22.47,-76.33,5.2,7.34,2.52],
  [-1,24.13,-62.02,3.55,6.34,2.19],[1,18.46,-48.6,3.64,5.89,2.06],
  [-1,18.16,-30.67,4.19,4.34,2.21],[1,22.51,-25.96,4.19,4.34,2.21],
  [-1,23.61,-7.65,4.64,5.47,2.54],[1,17.34,-6.19,3.81,5.57,2.58],
  [-1,15.67,16.08,3.94,4.77,2.06],[1,23.22,19.33,4.91,5.18,2.39],
];
for(const [s,m,v,w,d,t]of vents){
  const u=C+m*s,l=u-w/2,r=u+w/2,a=v-d/2,f=v+d/2;
  const H=grass(a)+t,y=grass(f);
  block(rect(l,r,a,f),y-.34,H,pewter);
  box(l-.091,r+.091,H-.163,H+.12,a-.09,f+.09,zinc);
  box(l+.17,r-.17,H+.122,H+.153,a+.18,f-.18,steel);
  const R=v<-90;
  if(R){
    const c=u-w*.242;
    const k=H+.17;
    for(const q of [v-d/4,v+d/4]){
      box(c-.96,c+.96,k-.046,k+.67,q-.93,q+.93,zinc);
      addPolyFrustum(b,{cx:c,cz:q,y0:k+.67,y1:k+.73,r0:.79,r1:.84,sides:12,hex:ink});
    }
  }
  face(front(l+.21,r-.21,y+.13,H-.46,f+.016),ink);
  const n=Math.floor((H-.48-y)/.29);
  for(let j=0;j<n;j++){
    const h=y+.194+j*.29;
    face(front(l+.24,r-.24,h,h+.092,f+.037),steel);
  }
  const p=s===1?l:r;
  const door=p-.026*s;
  face(end(door,v-.91,v+.91,grass(v)-.24,grass(v)+1.96),slate);
  face(end(door-.012*s,v-.029,v+.029,grass(v)-.18,grass(v)+1.95),ink);
  if(v<0)lit(end(door-.019*s,v-.72,v+.72,grass(v)+1.88,grass(v)+1.953),'frost');
}
// Stepped low hedges follow the fall of the roof. Break each run at
// the cross paths to the skylights and lift heads.
for(const s of [-1,1]){
  for(const [a,d,t]of [[-112,-86,15.27],[-79,-52,25.61],[-46,-29,14.13],[-24,-9,26.25],[-3,13,13.7],[17,32,26.17]]){
    const u=C+s*t;
    const n=Math.ceil((d-a)/2.6);
    for(let j=0;j<n;j++){
      const c=a+j*(d-a)/n,f=a+(j+1)*(d-a)/n,H=grass(c);
      box(u-.527,u+.527,grass(f)-.134,H+.35,c,f-.008,j%3===0?0x3e693a:0x466c35);
    }
  }
  for(const v of [-90.57,-38.71,6.36,27.04]){
    const A=C+s*10.32,B=C+s*29.6;
    face(slab(Math.min(A,B),Math.max(A,B),v-.74,v+.74,grass(v-.74)+.045,grass(v+.74)+.045),pewter);
  }
}

// The streamed surface fills the stair cutting, while the offline
// terrain levels almost the entire hill. Give the steps a continuous
// bed in both. The two rows share a level set at the entry road side.
// The upper lip uses the same 10 m grid as the surrounding hillside.
function landscape(){
  const ref=5736,mid=5212,overview=[],detailed=[];
  // Cross sections in metres. Interpolate between the two public
  // terrain resolutions at the outer edge of the offline embankment.
  const cuts=[-88,-43,-21,0,22,43,66,89];
  const sections=[
    [-204,67,64,62,61,59,56,55,58],
    [-175,58,52,51,50,49,48,51,55],
    [-145,50,43,41,40,40,43,48,52],
    [-114,41,36,32,31,34,39,45,50],
    [-85,35,30,27,25,29,35,41,46],
    [-52,29,25,22,21,23,28,34,40],
    [-22,25,21,18,16,18,23,29,34],
    [4,20,16,13,11,14,19,25,31],
    [27,14,11,8,7,10,15,23,29],
    [47,9,7,4,3,5,11,19,26],
  ];
  function rim(u,v){
    const rows=sections.map(([a,...values])=>[a,profile(cuts.map((p,i)=>[p,values[i]]),u-C)]);
    return profile(rows,v);
  }
  const clamp=t=>Math.min(1,Math.max(0,t));
  for(let j=22;j<=54;j++)for(let i=52;i<=80;i++){
    const k=j*105+i,a=60000+(i-2)*10,d=312000+(j-2)*10;
    const [u,v]=toLocal(a-x,d-z,ry);
    if(k===ref||v>=46.77||v<=-204)continue;
    const span=Math.abs(u-C);
    const width=clamp((141-v)/228)*51+22;
    const mix=clamp(1-Math.hypot(Math.max(0,span-19)/width,Math.max(0,-v-121)/83));
    if(mix<=0)continue;
    const edge=clamp((span-14)/16);
    const plaza=clamp((47-v)/21);
    const hall=valley(v)-1.06;
    // The two lower entrances share the fountain level. Clear the
    // diagonal terrain cells touching either sill as well as the door.
    const court=clamp((v-21)/9)*clamp((39-span)/12);
    const base=hall+edge*(grass(v)-.68-hall)*plaza;
    const Y=base+court*(Math.min(3.21+.22*Math.max(0,38-v),base)-base);
    const coarse=.022*(u-19)-.019*(v-63);
    const terrace=coarse+mix*(Y-coarse);
    const hill=rim(u,v);
    const t=clamp(Math.min((v+140)/21,(42-span)/21));
    const run=Math.max(hill-3.24,hill+Math.max(court,t)*(Y-hill));
    const rise=Math.round(terrace*10);
    overview.push([k-ref,rise]);
    if(k!==mid)detailed.push([k-mid,Math.round(run*10)]);
  }
  const m=overview.find(a=>a[0]===mid-ref)[1];
  for(const point of detailed)point[1]-=m;
  writeLandmarkPads([[60,312,ref,overview],[60,312,mid,detailed,1]]);
}
landscape();

// High lobby at the uphill end of the glass valley.
const upper=rect(C-13.43,C+13.43,-131.76,-118.54);
block(upper,skirt,38.86,granite);
glass(front(C-9.11,C+9.11,deck,38.42,-118.47),14,1,19,1);
for(let i=0;i<=14;i++){
  const u=C-9.11+18.22*i/14;
  box(u-.044,u+.044,deck,38.401,-118.51,-118.34,zinc);
  if(i===7||i===3||i===11)for(const t of [-1,1])
    box(u+.139*t-.019,u+.139*t+.019,deck+.53,deck+1.81,-118.35,-118.26,pale);
}
box(C-9.09,C+9.09,36.31,36.59,-118.39,-117.06,zinc);
lit(front(C-8.97,C+8.97,36.398,36.51,-117.04),'warm');
// From the last landing the metal pulls and the light above them project
// different distances beyond the glass.
viewWalls.push([C-9.11,C+9.11,-118.54,-118.26,deck,38.42],
  [C-9.09,C+9.09,-118.39,-117.04,36.31,36.59]);
parapet(b,upper,38.86,.471,silver);
const name='여수 예울마루',id='yeosu-yeulmaru';
const far=Array.from({length:8},(_,i)=>{
  const v=-109.8+19.27*i;
  return farBox(C,v,55.6,19.32,skirt,grass(v)-skirt,'#758453',ry);
});
for(let i=0;i<8;i++){
  const v=-108+18.43*i;
  far.push(farBox(C,v,22.65,18.58,roof(v)-.74,.74,'#8cb9cb',ry));
}
far.push(farBox(C,-115.8,22.72,2.11,top-.74,.74,'#89b7cb',ry));
far.push(farBox(C,-125.29,26.8,12.94,skirt,38.86-skirt,'#c7ccc5',ry));
await writeOffice({id,name,title:'Yeulmaru, Yeosu',gu:'전남 여수시',
  x,z,ry,top,deck,dem:9.9,groundOffset:[10,65,0],
  treeOffset:toWorld(C,39.71,ry),treeRadius:37.94,plan,coll,plat,viewColl,viewWalls,far,excludeYards:true,preserveYardRows:true,
  walls:far.map(()=>0),radius:152,
  ...facade,shareVertices:true,repeatedPixels:true,glassShadow:true,
  notes:'Original hillside theatre, glazing, entrance courts and steps generated by scripts/gen-yeosu-yeulmaru.mjs. OpenStreetMap contributors (ODbL), ways 187778995 and 1351490137. Estimated heights, facade, lighting and circulation. See audit/regional-landmarks/yeosu-yeulmaru.md.'});

// Leave the two wooded shoulders intact. A chain of small circles
// follows the public stair and the lifted edges of the roof gardens.
clearLandmarkTrees({name,x,z,ry},[
  [C,-109,38.02,'상부 진입부'],[C,-72.3,37.62,'북쪽 지붕 정원'],
  [C,-34.6,37.61,'가운데 지붕 정원'],[C,3.1,37.67,'남쪽 지붕 정원']
]);
