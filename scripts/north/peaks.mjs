// Mount Myohyang, Manphok Valley. Yuson Bridge and Pison Pavilion.
// The trail joins nodes 31 and 19 of way 934515770, with its central
// section fitted to the visible granite. These are estimated locations.
// The scene uses one frame for the walking surfaces and channel. Only the
// packed vertices and collision rings are local to each waterfall marker.
import { TAU, PI, sin, cos, abs, hypot, min, max, tint, mix } from './model-kit.mjs';

const rock=13,water=14,trim=15;
const sides=[-1,1];
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const lerp=(a,b,t)=>a+(b-a)*t;
const clamp=t=>max(0,min(t,1));
const noise=k=>sin(k*3.8351+47.61*sin(17.63*k));
const move=([x,y,z],a,b,c)=>[x+a,y+b,z+c];
const up=(p,y)=>move(p,0,y,0);
const patch=(x,y,w,h)=>{
  const uv=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
};
const slab=patch(5,5,125,150),flake=patch(139,5,112,150);
const moss=patch(5,165,100,86),leaf=patch(114,165,65,86),gravel=patch(188,165,63,86);
const jet=[water,5,5,80,246],spray=patch(...jet.slice(1));
const pool=patch(94,5,157,101),swirl=patch(94,115,157,58),stain=patch(94,182,157,69);
const mark=patch(5,5,82,115),slats=patch(96,5,155,115),ceramic=patch(5,129,113,64);
const metal=patch(5,204,113,47),plinth=patch(128,129,123,122);
const chalk=0xeee4cf,granite=0xd4c7ae,gneiss=0xb4aea3,iron=0x54645f;
const rope=0x45514e,blue=0x7ba6a0,wet=0x746f64;
function relative(model,x,y,z,draw){
  const p=([a,b,c])=>[a,b-y,c];
  model.jet=jet;
  model.frame(-x,-z,0,()=>draw({
    near:model.near,frame:(...a)=>model.frame(...a),foliage:f=>model.foliage(f),
    tri:(a,b,c,...q)=>model.tri(p(a),p(b),p(c),...q),
    face:(a,b,c,d,...q)=>model.face(p(a),p(b),p(c),p(d),...q),
    beam:(a,b,...q)=>model.beam(p(a),p(b),...q),
    box:(u,v,w,d,b,t,...q)=>model.box(u,v,w,d,b-y,t-y,...q),
    disc:(u,v,r,b,t,...q)=>model.disc(u,v,r,b-y,t-y,...q),
    rect:(u,v,w,d,t,b)=>model.rect(u,v,w,d,t-y,b==null?null:b-y),
    block:(pts,t,b)=>model.block(pts,t-y,b==null?null:b-y),
    tread:(u,v,w,d,h)=>model.tread(u,v,w,d,h-y),
  }));
}
function along(m,[x,z],[u,v],draw){
  m.frame(x,z,Math.atan2(v-z,u-x),()=>draw(hypot(u-x,v-z)));
}
function wall(m,a,b,c,d,tone,material=slab){m.face(a,b,c,d,tone,rock,material);}
// Survey frame. Path rows give east, south and absolute game elevation.
const approach=[
  [154.29,-47.65,408.32],[139.44,-54.2,411.17],[126.74,-54.2,413.52],[119.17,-54.13,414.85],
  [115.37,-54.13,414.85],[114.41,-57.45,414.85],[117.39,-59.11,414.85],[124.38,-69.75,420.31],
  [131,-80,424.27],[142.7,-85,428.24],[150,-97,432.95],[149,-111,438.11],
  [145,-122.471,442.06],[139,-121,443.92563],
];
const span=[
  [139,-121,443.92563],[110.4518,-114,449.92563],
];
const climb=[
  [110.4518,-114,449.92563],[101,-111.68,450],[88,-126,453.6],[80,-144,457.15],
  [94,-157.5,460.6],[114,-160,464.1],[127,-171,467.28],[130,-193,475.67],
  [145,-205,482.24],[160,-204,487.84],
];
const rise=[
  [160,-204,487.84],[176,-200,493.84],[192,-196,499.73],[200,-190,502.78],
  [213,-185.4,506.73],[223,-187,510.04],[225,-196.4,513.2],[224,-204.7,516.16],
  [223.8,-206.14,516.16],
];
const base=[
  [223.8,-206.14,516.16],[222,-210,516.16],[223,-215.84,516.16],
];
const crest=[
  [223,-215.84,516.16],[225,-220,517.26],[222,-230,520.55],[204,-239,527.4],
  [198,-253,532.63],[180,-259,539.12],[180,-275,544.33],[198,-277,549.94],
  [216,-270,553.68],[220,-254,555.3],[231,-244,557.47],[238,-243,558],
];
const summit=[
  [238,-243,558],[240.8,-256,561.85],[241,-273,568.2],[253,-288,574.84],
  [262,-304,581.18],[264.23,-317.67,582.705],
];
// Channel rows give east, south, surface elevation, half width and state.
// The moving patch is reserved for descending water.
const yuson=[
  [173.8,-163.6,472.4,1.41,0],[169.5,-161.7,469.8,1.55,1],[164.5,-160.3,465.61,1.87,1],[159.3,-158.8,457.1,1.91,1],
  [155.47,-157.36,452.7,1.38,1],[151.93,-155.51,451.6,1.9,2],[148.83,-152.52,451.49,2.38,2],[145.92,-149.7,450.86,2.71,0],
  [143.43,-146.5,447.68,2.16,1],[140.72,-143.52,443.64,2.37,1],[136.9,-140.07,435.12,2.86,1],[134.24,-136.17,433.57,2.94,0],
  [131.3,-131.3,432.21,2.65,0],[128.6,-126,428.9,2.48,1],[126.6,-121.64,426.38,2.38,1],[125.8,-117.2,426.14,2.71,1],
  [125.5,-115.1069,425.76,2.79,1],[124.78,-112.9188,424.88,2.96,1],[123.6,-110.35,423.54,3.15,1],[122.3,-108.4472,421.82,3.27,1],
  [121,-105.5931,419.01,3.03,1],[120,-103.2146,416.85,2.27,1],[119.3,-101.3118,415.77,1.67,1],[119,-99.1236,415.4,1.29,1],
  [118.89,-97.0306,415.25,1.24,1],[118.3,-95.1278,414.74,1.11,1],[117.7,-92.9396,413.67,1.21,1],[117.37,-90.5611,411.75,1.28,1],
  [117.46,-88.4681,410.54,1.46,1],[117.1,-86.7556,410.11,1.48,1],[115.31,-83.3306,409.9,1.14,1],[114,-79.9056,409.02,1.18,1],
  [113.37,-77.6223,407.04,1.236,1],[112.74,-75.1486,405.55,1.44,1],[112.42,-72.2945,404.61,1.66,1],[111.01,-69.4403,402.47,1.96,1],
  [109.38,-67.5375,401.3,2.46,2],[107.42,-62,401.28,3.44,2],[104.6,-59,401.25,3.98,2],[101.14,-55.17,401.24,4.24,2],
  [100.4,-52,400.81,3.6,0],[99.4,-47.21,397.96,2.92,1],[98.1,-43.46,396.48,2.05,1],[96.1,-38.69,394.47,1.26,0],
  [95,-35.6,392.6,1.69,0],[92.2,-31.42,390.5,1.16,0],[89.42,-27,388.17,1.01,0],
];
const pison=[
  [241.37,-208.13,507.58,2.62,2],[242.1,-206.72,507.57,7.92,2],[242.71,-204.37,507.56,11.35,2],[242.1,-201.43,507.54,12.26,2],
  [241.96,-197.78,507.53,10.31,2],[241.18,-194.51,507.51,8.52,2],[240.58,-191.73,507.49,6.28,2],[239.91,-189,507.47,4.95,2],
  [237.79,-186,507.38,3.89,2],[234.22,-182.73,506.07,2.23,0],[229.21,-179.44,503.87,1.89,1],[224.16,-177.86,499.32,2.1,1],
  [220,-176.66,497.94,2.78,0],[216,-176.79,497.12,2.66,0],[212,-177.09,495.71,1.67,1],[207.17,-177.86,489.47,1.74,1],
  [203.15,-177.68,485.7,2.48,1],[198.23,-176.12,484.84,3.26,2],[194.3,-174.05,484.78,2.84,2],[190.11,-171.91,483.68,1.97,1],
  [186.16,-170.08,481.12,2.01,1],[182,-167.31,475.5,2.11,1],[178,-165.38,473.41,1.81,0],[173.8,-163.6,472.4,1.41,0],
];
const source=[
  [276.8,-300.2,581.38,1.08,0],[274,-294.7,579.42,1.39,1],[271.91,-289.61,576.53,1.27,1],[268.78,-285.26,572.11,1.48,1],
  [265.03,-282.83,569.78,2.71,0],[261.64,-280.13,569.34,2.95,0],[258.46,-276.51,567.77,2.39,1],[256.7,-271.92,564.31,1.49,1],
  [256.01,-268.22,563.24,1.64,1],[254.84,-264.02,560.95,1.54,1],[253.92,-260.89,559.14,1.7,0],[252.18,-257.68,557.92,1.64,1],
  [249.91,-254.33,556.47,2.15,0],[247.97,-250.46,555.83,2.51,0],[246.32,-246.7,555.19,2.92,0],[244.45,-242.56,554.21,3.13,0],
  [243.75,-239.17,553.86,3.68,0],[243.03,-236.58,553.69,4.13,0],[242.02,-233.22,553.57,4.8,2],[241.89,-231.75,553.56,5.04,2],
];
const small=[
  [238.89,-231.75,553.56,2.04,1],[237.51,-230.02,553.43,1.48,1],[236.55,-228.08,552.68,1.38,1],[235.51,-226.15,551.57,1.2,1],
  [234.71,-224.41,549.95,0.92,1],[233.87,-222.8,547.27,0.84,1],[232.76,-221.37,543.65,0.92,1],[232.05,-220.15,539.76,1.01,1],
  [231.56,-218.86,536.71,1.06,1],[230.91,-217.19,531.86,0.89,1],[230.69,-215.53,527.74,0.88,1],[230.61,-213.46,523.22,0.9,1],
  [230.75,-210.91,519.08,0.76,1],[231.07,-208.03,514.53,0.91,1],[231.56,-205.55,510.3,1.02,1],[232.1,-203.96,507.56,1.26,2],
];
const main=[
  [244.82,-231.75,553.56,2.11,1],[246.7,-230.34,553.46,2.11,1],[247.81,-229.21,552.83,2.3,1],[249.14,-227.91,551.61,2.39,1],
  [250.47,-226.68,549.89,2.28,1],[251.13,-225.39,547.18,2.15,1],[251.8,-224.18,543.69,2.13,1],[252.24,-222.65,539.2,1.91,1],
  [252.16,-220.92,534.03,1.82,1],[252.27,-219.51,529.58,1.76,1],[252.44,-217.78,524.23,1.84,1],[252.87,-215.18,519.46,1.86,1],
  [252.92,-212.4,515.62,1.87,1],[252.43,-209.57,512.73,2.06,1],[251.79,-206.39,509.09,2.19,1],[250.84,-203.61,507.56,2.37,2],
];
const birch=0xabba64, oak=0x829451, conifer=0x456745, juniper=0x789455;

// Asymmetric chipped blocks with a dipping cap. Small stream cobbles use
// the same profile with fewer corners and no marked bedding planes.
function talus(m,x,z,rx,rz,y,height,seed,c=gneiss,hard=false) {
  const n=hard&&m.near?7:5,t=seed*31.2;
  const major=hard&&m.near;
  const points=list(n,i=>{
    const a=t+(i+.16*noise(i+t))*TAU/n;
    const v=.97+.095*noise(t-i*3);
    return [cos(a)*v*rx,y,sin(a)*v*rz];
  });
  const top=[x+.22*rx*sin(seed),y+height,z+.24*rz*cos(seed)];
  const toe=points.map(p=>move(p,x,0,z));
  const joint=points.map(([a,,b],i)=>[x+a*(1.02+.11*noise(t+i)),y+height*(.47+.12*noise(i+2*t)),z+b]);
  const lip=points.map(([a,,b],i)=>move(top,a*(.68+.15*noise(i+t)),height*(-.145+.092*sin(t+i)),b*(.71+.18*noise(t-i))));
  for(let i=0;i<n;i++){
    const j=(i+1)%n,p=lip[i],q=lip[j];
    const k=tint(c,1+.075*noise(t+i));
    if(major)m.face(toe[j],toe[i],joint[i],joint[j],tint(k,.78),rock,slab);
    m.face(major?joint[j]:toe[j],major?joint[i]:toe[i],p,q,k,rock,slab);
    m.tri(q,p,top,tint(c,1.13),rock,i===1&&major?moss:slab);
  }
}

// Angular pine boughs and single-season deciduous crowns have independent
// ranges. A low fan of flattened pads above each branch gives the pines
// their wind-swept outline even when the surrounding oaks have shed leaves.
function canopy(m,p,r,h,c,t,small) {
  const n=m.near?(small?5:7):4,top=move(p,.21*r,h*.86,-.13*r),bottom=up(p,-h*.53);
  const rim=list(n,i=>{
    const a=t+i*TAU/n,v=r*(.93+.19*noise(t+i));
    return move(p,v*cos(a),h*(.02+.27*noise(2*t+i)),v*sin(a));
  });
  for(let i=0;i<n;i++){
    const a=rim[i],b=rim[(i+1)%n];
    m.tri(b,a,top,tint(c,1.18+.124*noise(i+t)),rock,leaf);
    m.tri(a,b,bottom,tint(c,.82+.11*noise(i+t)),rock,leaf);
  }
}
function tree(m,x,z,y,h,t,c=conifer,detail=false) {
  const pine=c===conifer||c===juniper;
  const trunk=0x66503e;
  const sway=.2*h*sin(4.8*t),span=h*(pine?.419:.37);
  const a=[x,y-.14,z],b=[x+.28*sway,y+.43*h,z+.052*h*cos(t)];
  const p=[x+sway,y+h*(pine?.94:.76),z+.11*h*sin(t)];
  const crown=fn=>pine?fn():m.foliage(fn);
  if(!m.near){
    m.beam(up(a,-1.11),p,h*.059,trunk,3);
    crown(()=>canopy(m,up(p,pine?-h*.19:0),span,h*(pine?.42:.48),c,t,true));
    return;
  }
  m.beam(a,b,h*.073,trunk,4);
  m.beam(b,p,max(.049,h*.044),0x48382c,4);
  const n=detail?(pine?10:8):pine?6:5;
  for(let i=0;i<n;i++){
    const j=i/(n-1),a=t+i*2.42;
    const q=mix(b,p,j*.74);
    const r=span*(.7+.25*sin(t*2+i))*(pine?1-.6*j:1-.33*j);
    const elbow=move(q,r*cos(a)*.56,(pine?-.028:.047)*h,r*sin(a)*.56);
    const tip=move(q,r*cos(a),h*(pine?.105+.035*sin(t+i):.168),r*sin(a));
    if(detail){
      m.beam(q,elbow,max(.041,h*.031),trunk,3);m.beam(elbow,tip,max(.037,h*.022),trunk,3);
    }else m.beam(q,tip,max(.041,h*.031),trunk,3);
    crown(()=>{
      const k=tint(c,.90+j*.26+.084*noise(t+i));
      canopy(m,tip,span*(pine?.76:.79),h*(pine?.177:.247),k,t+i,!detail);
      if(detail&&i%2===0){
        const v=move(tip,-.31*span*sin(a),-.053*h,.31*span*cos(a));
        canopy(m,v,span*.44,h*(pine?.094:.156),tint(k,.94),t+12-i,true);
      }
    });
  }
  crown(()=>canopy(m,p,.57*span,h*(pine?.1:.31),tint(c,1.18),t,false));
}

// Granite chips and opposite leaflets under the broadleaf canopy. The
// leaves share the season range while the small woody stems remain.
function ferns(m,x,z,y,size,k) {
  const root=[x,y,z];
  const stalk=move(root,.13*size,.63*size,.05*size);
  m.beam(root,stalk,.048,0x584935,3);
  m.foliage(()=>{
    for(let j=0;j<8;j++) {
      const a=k+j*2.41,r=(.46+.32*noise(j*.45+k))*size;
      const u=cos(a),v=sin(a),w=.13*size;
      const neck=mix(root,stalk,.26+.093*j);
      const mid=move(neck,u*r*.64,.27*size,v*r*.64);
      const tip=move(mid,u*r*.53,.117*size*noise(k+j),v*r*.53);
      const left=move(mid,v*w,0,-u*w),right=move(mid,-v*w,0,u*w);
      m.tri(left,right,neck,tint(oak,1+.15*noise(j+k)),rock,leaf);
      m.tri(right,left,tip,tint(birch,.94+.17*noise(j+k)),rock,leaf);
    }
  });
}

// Steps are cut into the continuous rock with a flat landing at each turn.
// Mitres share the same two endpoints on the way up and the way down.
// The game registers only horizontal treads, with a small seam allowance.
function rail(m,a,b,kind=0,end=false,start=true) {
  const l=hypot(a[0]-b[0],a[2]-b[2]);
  if(l<.06)return;
  const post=kind===2?blue:iron;
  const high=kind===1?.84:1.035;
  const n=max(1,Math.round(l/(kind?2.59:2.08)));
  along(m,[a[0],a[2]],[b[0],b[2]],w=>{
    const bins=max(1,Math.ceil(abs(a[1]-b[1])/.78));
    for(let i=0;i<bins;i++){
      const y=lerp(a[1],b[1],(i+.5)/bins);
      m.rect(w*(i+.5)/bins,0,w/bins+.034,.105,y+high+.25);
    }
  });
  if(!m.near)return;
  const postY=p=>up(p,high+.071);
  for(let i=0;i<=n;i++){
    const p=mix(a,b,i/n);
    if((start||i>0)&&(i<n||end)){
      m.beam(up(p,-.19),postY(p),.096,post);
      if(kind!==1){
        m.beam(up(p,-.093),up(p,.12),.164,0x797a6d);
        m.beam(up(p,high-.081),up(p,high+.027),.156,blue);
      }
    }
    if(i===n)continue;
    const q=mix(a,b,(i+1)/n);
    for(const y of kind===1?[.46,high]:[.39,.72,high]){
      const c=y===high?0x718787:rope;
      const w=y===high?.047:.039;
      if(kind===1||kind===2)m.beam(up(p,y),up(q,y),w,c,4);
      else{
        const r=up(mix(p,q,.5),y-.052);
        m.beam(up(p,y),r,w,c,3);m.beam(r,up(q,y),w,c,3);
      }
    }
  }
}
function mountainWalk(m,points,w,id) {
  const angle=i=>Math.atan2(points[i+1][1]-points[i][1],points[i+1][0]-points[i][0]);
  const joint=i=>i<=0||i+1>=points.length?0:Math.tan(.5*(angle(i)-angle(i-1)));
  const n=points.length-1;
  for(let i=0;i<n;i++){
    const a=points[i],b=points[i+1],first=i===0,last=i===n-1,seed=id*91+i*37;
    // The pack changes origin between the two falls. At that seam the
    // incoming and outgoing flights use the same 2.66 m mitred crosscut.
    const seamStart=id===4&&first,seamEnd=id===3&&last;
    const seam=Math.tan((Math.atan2(4,16)-Math.atan2(1,15))*.5);
    const c=seamStart?seam:joint(i),d=seamEnd?-seam:-joint(i+1);
    along(m,a,b,L=>{
      const u=first?.22:abs(c)*w+.24,v=L-(last?.22:abs(d)*w+.24);
      const rise=b[2]-a[2],count=max(1,Math.ceil(abs(rise)/.149));
      const point=(x,s,y)=>[x,y,s*w];
      const l=s=>point(c*s*w,s,a[2]),r=s=>point(L+d*s*w,s,b[2]);
      const at=x=>a[2]+rise*clamp((x-u)/(v-u));
      const start=l(-1),finish=r(-1),t0=l(1),t1=r(1);
      if(m.near){
        wall(m,start,t0,point(u,1,a[2]),point(u,-1,a[2]),granite,gravel);
        wall(m,point(v,-1,b[2]),point(v,1,b[2]),t1,finish,gneiss,gravel);
        // A single bounding rectangle at a hairpin would extend the
        // upper landing across the last riser on the lower flight.
        for(const begin of [true,false]){
          const slope=begin?c:d,lanes=abs(slope)>.49?5:abs(slope)>.24?3:1;
          for(let k=0;k<lanes;k++){
            const left=w*(2*k/lanes-1),right=left+2*w/lanes;
            const lo=begin?min(left*slope,right*slope):v;
            const hi=begin?u:L+max(left*slope,right*slope);
            m.tread((lo+hi)/2,(left+right)/2,hi-lo+.021,right-left+.013,begin?a[2]:b[2]);
          }
        }
        const treads=abs(rise)<.13?max(1,Math.ceil((v-u)/2.8)):count;
        let prev=a[2];
        for(let j=0;j<treads;j++){
          const x=lerp(u,v,j/treads),e=lerp(u,v,(j+1)/treads);
          const y=at((x+e)/2),tone=tint(granite,1+.066*noise(seed+j)),mat=j%7?slab:gravel;
          const A=point(x,-1,y),B=point(x,1,y),C=point(e,1,y),D=point(e,-1,y);
          wall(m,A,B,C,D,tone,mat);
          if(abs(y-prev)>.014)wall(m,point(x,-1,prev),point(x,1,prev),B,A,tint(gneiss,.83),flake);
          for(const p of sides){
            const a=point(x,p,y),b=point(e,p,y);
            wall(m,a,b,up(b,-.48),up(a,-.48),tint(tone,.73),flake);
          }
          m.tread((x+e)/2,0,e-x+.022,2*w,y);
          prev=y;
        }
        if(abs(prev-b[2])>.014)wall(m,point(v,-1,prev),point(v,1,prev),point(v,1,b[2]),point(v,-1,b[2]),gneiss);
      }else wall(m,start,t0,t1,finish,granite);
      for(const s of sides){
        const k=seed+s*47,edge=l(s),tip=r(s);
        // At a landing, the stone below the tread follows the same
        // clipped slope as the steps. Split at the first and last risers.
        const level=x=>[x,at(x),s*w];
        const count=m.near?max(1,Math.ceil((v-u)/3.98)):1;
        const cuts=m.near?[edge[0],...list(count+1,j=>lerp(u,v,j/count)),tip[0]]:[edge[0],tip[0]];
        const sections=cuts.length-1;
        const bank=j=>{
          const x=cuts[j],t=(x-edge[0])/(tip[0]-edge[0]);
          const corner=j===0||j===sections,p=level(x);
          const nx=(1-t)*c+t*d;
          const mouth=first&&j===0||last&&j===sections;
          const wing=mouth?1.12:corner?2.74:2.63+1.02*noise(k+j);
          const inset=mouth?.21:corner?1:1+.14*noise(k+j*21);
          // The two spurs beside the water have a steep, narrow outside face.
          const steep=mouth?1:s>0&&id===4?.54:s>0&&id===5?.49:1;
          const apron=(d,down)=>{
            const width=d*steep;
            return [x+nx*s*width,p[1]-down,s*(w+width)];
          };
          const lip=up(p,m.near?-.29:0);
          const slope=apron(wing,corner?1.39:1.34+.43*noise(j+k*7));
          const out=apron(wing+1.66*inset,corner?4.51:4.36+1.12*noise(k*9.52+j));
          const root=apron(wing+4.16*inset,corner?9.44:9.79+1.62*noise(k*3.42+j));
          return [lip,slope,out,root,up(root,-19)];
        };
        for(let j=0;j<sections;j++){
          const a=bank(j),b=bank(j+1);
          const tone=tint(gneiss,.96+.098*noise(k+j*27));
          wall(m,a[0],b[0],b[1],a[1],tone,j%3?slab:flake);
          if(m.near){
            wall(m,a[1],b[1],b[2],a[2],tint(tone,.92),flake);
            wall(m,a[2],b[2],b[3],a[3],tint(tone,.84),j%4?slab:flake);
            wall(m,a[3],b[3],b[4],a[4],tint(tone,.71),flake);
          }else wall(m,a[1],b[1],b[4],a[4],tint(tone,.78));
          if(first&&j===0&&!seamStart||last&&j===sections-1&&!seamEnd){
            const p=first&&j===0?edge:tip;
            const r=first&&j===0?a:b;
            const mid=[p[0],p[1],0];
            wall(m,p,mid,up(mid,-22),up(p,-22),tint(tone,.79));
            wall(m,p,r[1],r[4],up(p,-22),tone);
          }
        }
        // The two model origins quantize separately. A narrow backing
        // strip closes the possible one-centimetre gap under the join.
        if(seamEnd&&s<0){
          const a=up(finish,-.062),b=up(t1,-.062);
          wall(m,move(a,-.23,0,0),move(b,-.23,0,0),move(b,.23,0,0),move(a,.23,0,0),wet);
        }
        if(m.near){
          // Stone fascia below the landing and shoulders.
          m.face(edge,point(u,s,a[2]),up(point(u,s,a[2]),-.81),up(edge,-.76),gneiss);
          m.face(tip,point(v,s,b[2]),up(point(v,s,b[2]),-.81),up(tip,-.76),gneiss);
          // Set the first post back from the oblique junction with
          // the retained path, leaving room to turn onto the steps.
          const mouth=first&&s<0&&points[0]===approach[0];
          const kind=(i+id+(s===1?1:0))%2;
          const low=point(u,s,a[2]),high=point(v,s,b[2]);
          if(!mouth)rail(m,edge,low,kind);
          rail(m,mouth?mix(low,high,1.26/(v-u)):low,high,kind);
          rail(m,high,tip,kind,last&&!seamEnd);
        }
      }
    });
  }
}
// The Yuson footbridge has a 30 m end chord. The two photographed
// approaches sit at different heights. The sag and 2.42 m width are estimates.
// At t = .458656 the watercourse and deck cross. Their vertical separation
// is 20 m using the midpoint of the flowing strip as the reference.
function wireBridge(m){
  along(m,...span,L=>{
    const n=m.near?53:5,w=1.21;
    const deck=t=>lerp(span[0][2],span[1][2],t)-.51*sin(t*PI);
    const at=(s,t,h=0)=>[L*t,deck(t)+h,s*w];
    for(let j=0;j<n;j++){
      const a=j/n,b=(j+1)/n,k=1+.04*noise(j);
      m.face(at(-1,a),at(1,a),at(1,b),at(-1,b),tint(0xdfcdb2,k),trim,slats);
      m.face(at(1,a,-.23),at(-1,a,-.23),at(-1,b,-.23),at(1,b,-.23),0x534137);
      for(const s of sides){
        m.face(at(s,a),at(s,b),at(s,b,-.23),at(s,a,-.23),j%2?0x867152:0x735c3b);
        if(m.near){
          m.rect(L*(a+b)/2,s*w,L/n+.04,.12,deck(b)+1.34);
          if(j%3===0&&s<0)m.beam(at(-1,a,-.28),at(1,a,-.28),.13,iron);
          for(const h of [-.19,-.053,.41,.76,1.08])m.beam(at(s,a,h),at(s,b,h),h===1.08?.066:h<0?.089:.04,h<0?0x605648:iron);
        }
      }
      if(m.near)m.tread(L*(a+b)/2,0,L/n+.025,2*w,deck((a+b)/2));
    }
    for(const s of sides){
      const lead=t=>at(s,t,1.37+1.91*(2*t-1)**2);
      const sections=m.near?21:5;
      for(let j=0;j<sections;j++){
        const a=j/sections,b=(j+1)/sections;
        m.beam(lead(a),lead(b),.075,0x6d7774);
        if(j===0||!m.near)continue;
        m.beam(at(s,a,1.113),up(lead(a),-.021),.049,blue);
        m.beam(at(s,a,-.29),at(s,a,.961),.097,0x789c9d);
        m.beam(at(s,a,.949),at(s,a,1.13),.157,0xb9d4cd);
        m.beam(at(s,a,-.23),move(at(s,a,.37),0,-.46,-.31*s),.06,iron);
      }
    }
    for(const j of [0,1]){
      const mult=j?1:-1,x=L*j,y=deck(j);
      m.beam(at(-1,j,3.32),at(1,j,3.32),.13,blue);
      for(const s of sides){
        m.box(x,w*s,.171,.171,y-.29,y+3.35,blue);
        m.box(x,w*s,.44,.43,y-.45,y+.14,0x97937e);
        m.rect(x,w*s,.24,.24,y+3.43);
        if(!m.near)continue;
        const end=[x+mult*3.86,y+.82,s*4.08];
        m.beam(at(s,j,3.31),end,.084,iron,5);
        m.beam(at(s,j,3.08),up(end,-.16),.055,0x515243,4);
        m.box(end[0],end[2],.71,.59,y-3.46,y+.92,0x8f805e);
        m.rect(end[0],end[2],.71,.59,y+.92);
        m.box(end[0],end[2],.8,.67,y+.89,y+.99,0x908b7b);
        m.box(end[0],end[2],.53,.32,y+.98,y+1.04,iron);
        for(const v of sides)m.disc(end[0]+.184*v,end[2],.058,y+1.028,y+1.095,rope,6);
        const cable=mix(at(s,j,3.31),end,.84);
        m.beam(cable,mix(cable,end,.22),.14,0xb3b3a1);
        m.beam(at(s,j,2.92),move(at(s,j,3.32),0,0,-.46*s),.084,blue);
        for(const h of [.15,1.09,2.93,3.17])m.box(x,w*s,.21,.224,y+h,y+h+.094,0xa8bcb7);
      }
      m.box(x+mult*.296,0,.71,3.4,y-3.74,y-.16,0x817363);
    }
  });
}
// The overlook is cut from the western bank. The photographed shelter has
// six sides, plain square brackets and a low pale roof without a finial.
function shelter(m,x,z,y){
  const pale=0xe2e0d4,white=0xfaf5e9,dove=0x8c9a99;
  const p=(i,r,t)=>{
    const a=(i+.5)*PI/3;
    return [x+r*cos(a),y+t,z+r*sin(a)];
  };
  const pier=i=>p(i,3.47,0);
  for(let i=0;i<6;i++){
    const a=pier(i),b=pier(i+1);
    if(m.near){
      const left=p(i,3.78,.061),right=p(i+1,3.78,.061),tip=[x,y+.061,z];
      // A shallow sill closes into the stone of the lookout.
      m.face(up(left,-.121),up(right,-.121),right,left,dove);
      const l=mix(tip,left,.5),r=mix(tip,right,.5);
      m.face(left,right,r,l,i%2?0xe2dbc9:0xede5d8,trim,plinth);
      m.tri(l,r,tip,0xe2d9c8,trim,plinth);
    }
    const e=p(i,4.53,3.28),f=p(i+1,4.53,3.28);
    const g=up(e,-.23),h=up(f,-.23);
    // The concrete eaves read as a light lip against the forest. The
    // blue-grey edge is separate from the shaded panels underneath.
    m.tri(e,f,[x,y+4.31,z],i%2?white:pale,trim,ceramic);
    m.face(g,h,f,e,dove,trim,metal);
    m.tri(g,h,[x,y+3.54,z],0xccd0c5,trim,ceramic);
    m.box(a[0],a[2],.41,.41,y-.05,y+3.18,pale);
    m.rect(a[0],a[2],.52,.52,y+3.21);
    const closed=i===1||i===2||i===3||i===4;
    along(m,[a[0],a[2]],[b[0],b[2]],L=>{
      if(closed){
        m.box(L/2,0,L,.139,y+.92,y+1.04,dove);
        m.rect(L/2,0,L,.18,y+1.09);
      }
      if(!m.near)return;
      m.box(L/2,0,L,.29,y+2.82,y+3.158,0xc4cdc8);
      m.box(L/2,0,L,.369,y+2.79,y+2.85,0x848f89);
      if(!closed)return;
      for(let j=1;j<10;j++)m.box(L*j/10,0,.053,.07,y+.078,y+.94,0x626f70);
      m.box(L/2,0,L,.148,y+.06,y+.174,0x75837e);
      if(i!==1&&i!==3)return;
      for(const q of [L*.29,L*.71]){
        m.box(q,.28,.17,.39,y-.07,y+.43,0xabadab);
        m.box(q,.28,.21,.42,y,y+.076,dove);
      }
      for(const q of [.19,.34,.49])m.box(L*.5,q,L-.53,.135,y+.42,y+.492,0x8a715a);
      m.rect(L*.5,.34,L-.53,.46,y+.49);
    });
    if(!m.near)continue;
    for(const [d,u,v,tone] of [[.62,-.09,.14,dove],[.52,.14,.32,0xb4c0bd],
      [.47,.33,.39,0xa9ada4],[.52,2.58,2.69,0xacb5b1],[.67,2.69,2.93,pale]]){
      m.box(a[0],a[2],d,d,y+u,y+v,tone);
    }
    // Panel seams, sloping ribs and a continuous drip course.
    m.beam(up(e,.017),[x,y+4.31,z],.062,0xd7d1bd);
    m.beam(up(g,.166),up(h,.166),.063,pale);
    m.beam(up(g,.008),up(h,.008),.051,0x7e8883);
    m.beam(p(i,4.42,3.014),[x,y+3.51,z],.122,0xaab7b0);
    // Four small diagonal braces to the ring beam at each corner.
    for(const s of sides){
      const root=up(a,2.39);
      const arm=mix(up(a,2.9),p(i+s,3.47,2.9),.248);
      m.beam(root,arm,.147,0xa1b1ac);
      m.beam(up(root,.18),up(arm,.072),.111,0xc4cfc6);
    }
  }
  if(m.near){
    for(let j=0;j<3;j++){
      m.frame(x,z,PI*j/3,()=>m.tread(0,0,6.55,3.79,y+.061));
    }
    m.disc(x,z,.74,y+3.37,y+3.59,0x98aca6,6);
    m.disc(x,z,.57,y+3.35,y+3.46,pale,6);
  }
}

// Intersect the last and first full treads with the exposed edge of the
// rock. Sharing those exact endpoints avoids a wedge at an angled join.
function edgeOfFlight(a,b,w,end=false){
  const dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz);
  const [x,z]=end?b:a;
  return sides.map(s=>[x-s*w*dz/l,z+s*w*dx/l]);
}

function shelf(m,x,z,y,edges,large){
  // Adjacent flight edges are single chords. The rest of the rim is cut
  // into short lengths for the changes of colour and the broken fascia.
  const centre=[x,y,z];
  // Continuous plan projection keeps the stone grain running through
  // the fan of triangles, including the two oblique entrances.
  const uv=p=>{
    const u=.5+(p[0]-x)/(large?20:8.15),v=.5-(p[2]-z)/(large?12:12.7);
    return mix(mix(slab[0],slab[1],u),mix(slab[3],slab[2],u),v);
  };
  const ring=[];
  for(const line of edges)for(let j=0;j<line.length;j++){
    const a=line[j],b=line[j+1];
    const n=b&&m.near?max(1,Math.ceil(hypot(a[0]-b[0],a[1]-b[1])/3.86)):1;
    for(let i=0;i<n;i++){
      const [u,v]=i?mix(a,b,i/n):a;
      ring.push([u,y,v]);
    }
    if(m.near&&b)rail(m,[a[0],y,a[1]],[b[0],y,b[1]],large?2:1,false,j!==0);
  }
  const bank=ring.map((p,i)=>{
    const shift=(width,down)=>{
      const scalar=width/hypot(p[0]-x,p[2]-z);
      return move(p,(p[0]-x)*scalar,-down,(p[2]-z)*scalar);
    };
    const r=large?1:.44;
    const ledge=shift(r*(.73+.46*noise(i+8)),.58+.23*noise(i+9));
    const edge=shift(r*(3.12+1.12*noise(i+24)),3.51+1.21*noise(i+11));
    const root=shift(r*(4.38+1.03*noise(i+214)),8.56+1.89*noise(i+4));
    return [p,ledge,edge,root,up(root,-18)];
  });
  for(let i=0;i<bank.length;i++){
    const a=bank[i],b=bank[(i+1)%bank.length];
    const c=tint(gneiss,.97+.076*noise(i*91));
    const e=mix(centre,a[0],.51),f=mix(centre,b[0],.51);
    const k=tint(granite,1+.019*noise(i*7));
    if(m.near){
      m.tri(centre,e,f,k,rock,[centre,e,f].map(uv));
      m.face(e,f,b[0],a[0],k,rock,[e,f,b[0],a[0]].map(uv));
    }else m.tri(centre,a[0],b[0],k,rock,[centre,a[0],b[0]].map(uv));
    wall(m,a[0],b[0],b[1],a[1],granite);
    if(m.near){
      wall(m,a[1],b[1],b[2],a[2],c,i%4===1?flake:slab);
      wall(m,a[2],b[2],b[3],a[3],tint(c,.88),flake);
      wall(m,a[3],b[3],b[4],a[4],tint(c,.78),flake);
    }else wall(m,a[1],b[1],b[4],a[4],tint(c,.82),flake);
  }
}
function platform(m){
  const x=216.9,z=-211,y=516.16,w=18.67,d=9.99;
  const [sw,se]=edgeOfFlight(rise.at(-2),rise.at(-1),1.33,true);
  const [nw,ne]=edgeOfFlight(crest[0],crest[1],1.32);
  const left=[sw,[x-w/2,z+d/2],[x-w/2,z-d/2],nw];
  const right=[ne,[x+w/2,-214.96],[x+w/2,-206.6],se];
  m.tread(x,z,w,d,y);
  m.tread(221.8,-216.07,1.62,.79,y);
  shelf(m,x,z,y,[left,right],true);
  shelter(m,215.31,-210.9,y);
}

// A level patch in the broad granite shoulder below the lower chute.
// Its extent, cut steps and guard wire are inferred for the walking route.
function lowerShelf(m){
  const y=414.85,left=111.36,right=119.22,front=-59.16,back=-48.36;
  const [a,b]=edgeOfFlight(approach[2],approach[3],1.37,true);
  const [c,d]=edgeOfFlight(approach[6],approach[7],1.37);
  const x=(left+right)/2,z=(front+back)/2;
  m.tread(x,z,right-left,back-front,y);
  m.tread(114.32,-59.49,6.19,.79,y);
  shelf(m,x,z,y,[[a,[right,back],[left,back],[left,front],c],[d,[right,-57.45],b]],false);
}
// A profile is shared by every strip. The two waterfall sites join at the
// same cross section, including both banks and the cap below the water.
function section(rows,i){
  const j=rows.length-1;
  const a=rows[max(0,i-1)],b=rows[min(j,i+1)],[x,z,h,w,state]=rows[i];
  const straight=rows===small||rows===main||rows===source&&i===j||rows===pison&&i<6;
  const join=rows===yuson&&i===0||rows===pison&&i===j;
  const dx=b[0]-a[0],dz=b[1]-a[1];
  const theta=straight?0:join?Math.atan2(8.5,3.68):Math.atan2(-dx,dz);
  const dip=Math.atan2(a[2]-b[2],hypot(dx,dz));
  // The height of all the ribs in a cross section stays constant. Only
  // displacement in the direction of flow gives the falling sheet relief.
  const point=(t,r=0)=>{
    const lip=r*sin(dip);
    return [x+cos(theta)*t-sin(theta)*lip,h,z+sin(theta)*t+cos(theta)*lip];
  };
  return {x,z,h,w,state,point,join};
}
function channelFloor(rows,p,j){
  const retreat=.28+(rows===main?1.92:.57)*sin(PI*j/(rows.length-1))**2;
  return move(p,0,-.24,-retreat);
}
function cascade(m,rows){
  const jet=rows===small||rows===main;
  if(jet||rows===yuson)ribbons(m,rows);
  const n=m.near?(jet?7:3):1;
  const ribs=list(n+1,i=>2*i/n-1);
  let prev=section(rows,0);
  for(let i=1;i<rows.length;i++){
    const row=section(rows,i);
    const moving=prev.state===1&&prev.h-row.h>.05;
    const still=prev.state===2;
    const inFall=jet||rows===yuson&&i>15&&i<=36;
    const tex=inFall&&moving&&m.near?spray:still?pool:swirl;
    const profile=(r,j,k)=>{
      const t=ribs[k],side=min(1,(1-abs(t))*3);
      const ruffle=jet?side*(.19+.095*noise(j+k*3)):.064*side;
      const skew=side*.068*noise(j*1.86+k*8.1);
      return r.point((t+skew)*r.w,ruffle);
    };
    for(let k=0;k<n;k++){
      // The first two coordinates map to the lower edge of the image.
      const a=profile(row,i,k),b=profile(row,i,k+1);
      const c=profile(prev,i-1,k+1),d=profile(prev,i-1,k);
      const shade=.99+.068*noise(k*11+i*(moving?.27:1));
      const border=k===0||k===n-1;
      const tone=still?0xd2ecda:moving?(jet||!border?0xffffff:0xbedadf):0xb1dbdc;
      m.face(a,b,c,d,tint(tone,shade),water,tex);
    }
    if(jet){
      const a=row.point(-row.w),b=row.point(row.w),c=prev.point(prev.w),d=prev.point(-prev.w);
      // A dark, wet channel sits under the white water and is visible
      // where the main jet leaves the rock on its steepest section.
      const under=(p,j)=>channelFloor(rows,p,j);
      m.face(under(a,i),under(b,i),under(c,i-1),under(d,i-1),0x756862,water,stain);
      for(const s of sides){
        const p=s<0?a:b,q=s<0?d:c;
        const west=rows===small;
        const lip=(v,j)=>mix(v,under(v,j),west?.79:.24);
        m.face(p,lip(p,i),lip(q,i-1),q,west?0xbed4d6:0xdae3e0,water,swirl);
      }
    }
    prev=row;
  }
}

// A thin wet band, a lighter exposed shoulder and a weathered rim. The
// lower slide has a broad pale apron in the photographs, in contrast with
// the narrow shaded runnels above the bridge.
function streamBed(m,rows){
  const n=rows.length-1;
  const bank=(i,s)=>{
    const r=section(rows,i),a=rows[max(0,i-4)],b=rows[min(n,i+4)];
    const lower=rows===yuson&&i>=13&&i<=38;
    const shore=rows===pison&&i<7;
    const blend=lower?min(1,(i-12)/4,(39-i)/4):0;
    const cut=shore?.38:1;
    const k=128*r.x+56.9*s;
    const theta=r.join?Math.atan2(8.5,3.68):shore?0:Math.atan2(a[0]-b[0],b[1]-a[1]);
    const u=s*cos(theta),v=s*sin(theta);
    const start=r.point(s*r.w);
    const add=(d,y)=>move(start,u*d,y,v*d);
    const w1=.45+.251*noise(k);
    const w2=1.88+.43*noise(k+20)+blend*2.76;
    const w3=4.13+1.08*noise(k+40)+blend*(s>0?6.47:8.23);
    const w4=w3+1.97+.52*noise(k+60);
    const h2=(.91+.41*noise(k+10))*cut;
    const h3=(2.61+.96*noise(k+30))*cut;
    const rim=add(w3,h3),outer=add(w4,h3-(2.7+noise(k+50)));
    return [start,add(w1,.17+.13*noise(k+80)),add(w2,h2),rim,outer,up(outer,-21)];
  };
  for(const side of sides){
    let a=bank(0,side);
    for(let i=1;i<=n;i++){
      const b=bank(i,side);
      const k=282.37+i*11.19*side;
      const pale=rows===yuson&&i>=14&&i<=38;
      const stone=pale?0xdbd7d2:0xc7bfb2;
      const c=tint(stone,.96+.088*noise(k*5));
      if(m.near){
        m.face(a[0],b[0],b[1],a[1],0xb2a197,water,stain);
        wall(m,a[1],b[1],b[2],a[2],tint(c,.88));
        wall(m,a[2],b[2],b[3],a[3],c,i%3?slab:flake);
        wall(m,a[3],b[3],b[4],a[4],tint(c,.9),i%4===0?slab:flake);
        wall(m,a[4],b[4],b[5],a[5],tint(c,.68));
        const shaded=i%4===0||pale&&side<0&&i%3===0;
        if(shaded&&rows!==source){
          const p=mix(a[2],b[2],.41);
          const l=.64+.26*noise(i-side*2.3);
          talus(m,p[0],p[2],l,l*.74,p[1]-1.86,2.11,i*5.44,tint(wet,1.18));
          if(k%3<2)ferns(m,p[0],p[2],p[1]+.08,.83+l*.39,k);
        }
      }else{
        wall(m,a[0],b[0],b[3],a[3],tint(c,.89));
        wall(m,a[3],b[3],b[5],a[5],tint(c,.66));
      }
      a=b;
    }
  }
  for(const i of [0,n]){
    if(section(rows,i).join)continue;
    const a=bank(i,-1),b=bank(i,1);
    const ridge=[a[3],a[2],a[1],a[0],b[0],b[1],b[2],b[3]];
    for(let j=0;j<ridge.length-1;j++){
      const p=ridge[j],q=ridge[j+1];
      wall(m,p,q,up(q,-23),up(p,-23),wet,flake);
    }
  }
}

// The lower ends of the two jets break over separate points in the pool.
// Relief in the foam also remains visible with reduced motion enabled.
function breaker(m,x,y,z,w,d,k){
  const n=m.near?17:7;
  const ring=(i,r,h)=>{
    const a=i*TAU/n;
    return [x+cos(a)*w*r,y+h,z+sin(a)*d*r];
  };
  const rim=list(n,i=>ring(i,1+.108*noise(i+k),.073+.034*noise(k+2*i)));
  const high=list(n,i=>ring(i,.42+.13*noise(2.1*k+i),.37+.21*noise(k+i)));
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    m.face(rim[i],rim[j],high[j],high[i],0xeef5f1,water,swirl);
    m.tri(high[i],high[j],[x,y+.94,z],0xffffff,water,swirl);
    if(!m.near)continue;
    const a=high[i],t=.46+.14*noise(k+i*5);
    const p=up(mix(a,rim[i],.21),.62+t+.29*noise(k+3.53*i));
    const q=mix(a,high[j],.34);
    m.tri(a,q,p,0xe1f7fb,water,swirl);
    for(let g=0;g<3;g++){
      const b=up(mix(p,rim[i],g*.27),.18+.42*abs(noise(k+g+.725*i)));
      const e=.034+.045*abs(noise(k-g-3.43*i));
      m.tri(move(b,e,0,-e),move(b,-e,0,e),up(b,e*2.49),0xf7fafa);
    }
  }
}

// Fine parallel streams break away from each lip and rejoin near the toe.
// Every pair of edges shares an elevation, so even frayed ends move down.
function ribbons(m,rows){
  if(!m.near)return;
  const slide=rows===yuson,broad=rows===main;
  const n=slide?6:broad?13:7;
  for(let k=0;k<n;k++){
    const sign=k%2?1:-1,base=(2*k+1)/n-1;
    const start=slide?16+k%4:2+k%4,last=(slide?35:15)-k%3;
    const edge=i=>{
      const t=(i-start)/(last-start),u=sin(PI*t);
      const q=section(rows,i);
      const f=noise(k*9.1+i*.818);
      const x=q.w*(base*(1+.32*u)+sign*u*(.048+.08*f));
      const h=.057+u*(.066+.037*noise(i*4.09-k));
      const dist=.037+u*(.36+.24*noise(k+18)+1.04*abs(base));
      const pt=s=>{
        const p=q.point(x+s*h*.59,slide?dist*.56:dist);
        return slide?up(p,.048*u):p;
      };
      return [pt(-1),pt(1)];
    };
    let a=edge(start);
    for(let i=start+1;i<=last;i++){
      const b=edge(i);
      m.face(b[0],b[1],a[1],a[0],k%4===1?0xcfebf1:0xffffff,water,spray);
      if(!slide&&k%2===0&&i>4&&i<last){
        // Isolated silver flecks avoid a continuous opaque curtain.
        const p=move(a[1],.128*sign,-.29,.12);
        const c=move(p,.052*sign,-.25,.06);
        m.tri(p,move(p,.052,0,.03),c,0xd5ecee);
      }
      a=b;
    }
  }
}
// Pison divides around a weathered slab. The western chute hugs the stone.
// The larger eastern sheet is briefly separated from it. The crest is
// 46 m above both toes. The joint pattern is interpreted from photographs.
function pisonFace(m){
  const count=main.length;
  const rim=(stream,i,s)=>{
    const r=section(stream,i);
    return channelFloor(stream,r.point(r.w*s),i);
  };
  const n=m.near?9:4;
  const rings=list(count,i=>{
    const t=i/(count-1),wave=sin(t*PI);
    const west=rim(small,i,1),east=rim(main,i,-1);
    return list(n+1,k=>{
      if(k===0)return west;
      if(k===n)return east;
      const u=k/n,mid=sin(PI*u);
      const q=noise(i*75.82+k*3.18);
      const slide=.054*mid*noise(9.3*k+i*.71);
      const p=mix(west,east,u+slide);
      const ridge=mid*(.73+1.73*wave+.62*noise(k*11));
      // Two sets of parallel tilted bands traverse the central face.
      const r=i===6||i===10||i===12?1.18:0;
      const groove=k===2||k===6?-.43:0;
      const dy=wave*(2.6*sin(TAU*u+.12*i)+.51*q)+mid*(1-t)*.54;
      return move(p,0,dy,ridge+wave*(r+groove+.47*q));
    });
  });
  for(let i=1;i<count;i++){
    const a=rings[i-1],b=rings[i];
    for(let k=0;k<n;k++){
      const dark=k===0||k===n-1;
      const pale=i===6||i===10||i===12;
      const tone=dark?0x908779:pale?0xd8d1c5:0xbab5ad;
      const base=tint(tone,.97+.082*noise(i*12+k));
      wall(m,b[k],b[k+1],a[k+1],a[k],base,dark||i%3?flake:slab);
      if(!m.near||dark||!pale)continue;
      // Exposed fractured lips have a darker underside and a fine bright arris.
      const c=move(b[k],0,-.11,.21),d=move(b[k+1],0,-.11,.21);
      wall(m,b[k],b[k+1],d,c,tint(base,1.09));
      m.face(c,d,up(b[k+1],-.29),up(b[k],-.29),0x766956);
    }
  }
  for(const edge of [rings[0],rings[count-1]]){
    const cap=edge===rings[0];
    const line=p=>cap?[p[0],553.56,-231.75]:up(p,-7.19);
    for(let k=0;k<n;k++)wall(m,edge[k],edge[k+1],line(edge[k+1]),line(edge[k]),gneiss);
  }
  for(const s of sides){
    const stream=s<0?small:main;
    const wing=i=>{
      const t=i/(count-1),arch=sin(t*PI),r=rim(stream,i,s);
      const edge=move(r,s*(.68+.26*noise(i+s)),.23,.3+.21*noise(i+9*s));
      const b=move(r,s*(1.57+.64*noise(i*.68+s)),.63-.38*noise(i),.47+.67*arch);
      const e=move(r,s*(3.78+1.03*noise(i*3.33+s)),.63+1.49*noise(i*1.23),1.18+1.46*arch);
      const f=move(r,s*(6.61+1.61*noise(i*2.47+s)),.17+1.35*noise(i*1.67),-.97);
      const g=move(f,4.3*s,-1.82,-4.69);
      // The west edge pinches above the rock-cut ascent. Its exposed
      // shoulder is much narrower than the wooded bank on the east.
      const wing=[r,edge,b,e,f,g,up(g,-43)];
      if(s<0)for(const p of wing.slice(1)){
        p[0]=lerp(r[0],p[0],.203);
        p[2]=min(p[2],r[2]+.18);
      }
      return wing;
    };
    let a=wing(0);
    for(let i=1;i<count;i++){
      const b=wing(i),k=tint(gneiss,.99+.11*noise(8*i+2*s));
      if(m.near){
        m.face(a[0],a[1],b[1],b[0],0xa78e83,water,stain);
        wall(m,a[1],a[2],b[2],b[1],tint(k,.84),flake);
        wall(m,a[2],a[3],b[3],b[2],k,i%3?flake:slab);
        wall(m,a[3],a[4],b[4],b[3],tint(k,.89),i%4?slab:flake);
        wall(m,a[4],a[5],b[5],b[4],tint(k,.83),flake);
      }else{
        wall(m,a[0],a[3],b[3],b[0],k,flake);
        wall(m,a[3],a[5],b[5],b[3],tint(k,.82));
      }
      wall(m,a[5],a[6],b[6],b[5],tint(k,.68));
      a=b;
    }
    for(const j of [0,count-1]){
      const edge=wing(j);
      for(let i=0;i<5;i++){
        const a=edge[i],b=edge[i+1];
        const cover=p=>j===0?move(p,s<0?-.35:1.97,-2.01,-9.42):up(p,-8.28);
        wall(m,a,b,cover(b),cover(a),gneiss,flake);
      }
    }
  }
}

// Sloping granite shoulders beneath the trail. The outer contours are drawn
// independently of the switchbacks so the crest does not follow the rails.
function shoulder(m,seed,centre,rim,depth=29,base=gneiss) {
  const [x,z,y]=centre,cap=[x,y,z],n=rim.length;
  const ring=rim.map(([a,b,h],i)=>{
    const p=[a,h,b],k=seed*78+i*18.74;
    const q=move(mix(cap,p,.56+.077*noise(k)),.16*noise(k+9),.51*noise(k+1),.19*noise(k+8));
    const s=1.17+.088*noise(k*2);
    const lip=[x+(a-x)*s,h-3.97+1.26*noise(k*3),z+(b-z)*s];
    const down=[x+(a-x)*1.23,h-10.73+1.47*noise(k+3),z+(b-z)*1.23];
    return [q,p,lip,down,up(down,-depth)];
  });
  for(let i=0;i<n;i++){
    const a=ring[i],b=ring[(i+1)%n],k=seed*73+i;
    const c=tint(base,.98+.078*noise(k));
    if(!m.near){
      m.tri(cap,a[1],b[1],c,rock,slab);
      wall(m,a[1],b[1],b[4],a[4],tint(c,.82),flake);
      continue;
    }
    m.tri(cap,a[0],b[0],tint(c,1.015),rock,slab);
    wall(m,a[0],b[0],b[1],a[1],c,i%3===0?flake:slab);
    wall(m,a[1],b[1],b[2],a[2],tint(c,.91),flake);
    wall(m,a[2],b[2],b[3],a[3],tint(c,.84),i%2?slab:flake);
    wall(m,a[3],b[3],b[4],a[4],tint(c,.67),flake);
  }
}
function bridgeRock(m){
  shoulder(m,2,[104,-115,449.51],[
    [92,-120,448.41],[104,-122,447.41],[112.6,-119.8,446.8],
    [113.2,-114.8,446.54],[111,-107,442.6],[104,-102,437.31],
    [96,-101,440.5],[88,-107,437.12],
  ],36);
  shoulder(m,4,[146,-123,441.28],[
    [138,-128,440.32],[146,-135,442.38],[154,-135,438.7],
    [159,-126,437.3],[154,-116,436.3],[147,-113,434.4],
    [139,-114,437.31],[136.25,-118,441.16],[135.63,-123,441.67],
  ],32,0xc7bfb2);
  // Slender stays end in bedrock on each side.
  along(m,...span,L=>{
    for(const i of [0,1])for(const s of sides){
      const x=L*i+(i?1:-1)*3.86,y=span[i][2],z=4.08*s;
      talus(m,x,z,1.71,1.54,y-10.9,10.45,37+i+s*8,0xb7b1a3,true);
    }
  });
  shoulder(m,8,[146,-101,429.17],[
    [133,-109,428.96],[141,-114,433.26],[154,-114,435.24],
    [164,-106,431.39],[163,-91,425.75],[151,-84,423.04],
    [137,-88,420.47],[132,-96,423.41],
  ],26,0xcfc3b1);
  shoulder(m,11,[130,-80,420.58],[
    [120.75,-86,414.2],[126,-92,415.8],[141,-91,424.84],
    [147,-82,425.88],[138,-70,417.47],[126,-68,416.34],[119.8,-74,410.36],
  ],23,0xc9c5bd);
  shoulder(m,13,[128,-62,412.78],[
    [119.64,-70,410.4],[127.7,-76,415.33],[138,-71,414.61],
    [146,-61,410.46],[137.1,-52,409.55],[123,-51,406.08],[116.3,-58,404.3],
  ],22);
  shoulder(m,19,[87,-135,451.3],[
    [67,-133,447.03],[70,-149,452.84],[83,-154,454.31],
    [98,-150,447.67],[109,-133,442.89],[101,-117,447.41],
    [89,-114,447.17],[76,-120,442.17],
  ],31,0xc2b9ab);
  shoulder(m,24,[108,-156,459.5],[
    [88,-160,457.73],[101,-175,465.11],[122,-172,460.21],
    [132,-160,456.38],[122,-148,446.48],[111,-138,442.63],[93,-143,447.19],
  ]);
  shoulder(m,31,[137,-185,469.14],[
    [116,-187,465.5],[125,-205,474.71],[143,-199,472.48],
    [154,-175,467.29],[144,-165,458.9],[124,-168,460.1],
  ]);
}
function pisonRock(m){
  // These hard shoulders fade into the sediment beside the Pison pool.
  shoulder(m,48,[211,-205,515.28],[
    [194,-211,510.67],[203,-221,515.76],[216,-221,514.01],
    [224,-212,513.82],[225,-198,509.84],[217,-186,505.76],
    [207,-185,502.12],[196,-193,497.38],
  ],25,0xccbfaa);
  shoulder(m,53,[220,-198,510.78],[
    [207,-193,503.91],[218,-208,512.88],[225,-207,514.12],
    [228,-199,512.02],[228.7,-188,506.72],[218,-184,505.87],[211,-184,502.27],
  ],24,0xc7bca4);
  shoulder(m,58,[178,-199,490.2],[
    [160,-212,485.46],[184,-212,494.68],[193,-206,497.81],
    [204,-196,498.29],[195,-183,493.38],[183,-180,486.36],[165,-184,478.74],
  ]);
  shoulder(m,62,[189,-267,538.9],[
    [170,-260,533.9],[173,-282,542.81],[192,-289,548.6],
    [203,-276,546.54],[208,-264,542.49],[197,-256,528.9],[172,-250,531.98],
  ]);
  shoulder(m,68,[213,-265,548.49],[
    [193,-272,545.2],[210,-284,550.23],[223,-277,551.51],
    [232,-263,550.84],[228,-248,552.35],[211,-257,545.68],
  ],27);
  shoulder(m,71,[235,-253,554.89],[
    [221,-253,551.03],[230,-273,557.17],[243,-270,559.38],
    [244,-251,555.16],[239.1,-241.6,554.47],[233.5,-235.73,550.76],[220,-241.33,539.14],
  ],41,0xd3caba);
  shoulder(m,82,[214,-248,538.46],[
    [200,-251,528.78],[212,-261,539.85],[219,-254,546],
    [228,-243,535.57],[223,-236.44,521.8],[214,-236.2,520.42],[205,-239.5,525.04],
  ],31);
  shoulder(m,87,[249,-283,566.72],[
    [233.8,-282,566.19],[242.78,-303,570.11],[257.8,-297.4,575.06],
    [260.3,-291.4,573.4],[251,-278.91,562.75],[247.65,-260.74,557.42],[235,-271,560.39],
  ],23);
}

// A large rock is recorded beside Pison. Its axis and the bank are
// estimates. The envelope is 40 m by 15 m, rising 20 m from its foot.
function jangsu(m){
  const y=504.8,x=265.4,z=-203;
  const foot=[
    [-3.9,-18.7,.67],[1.28,-20,.73],[5.51,-16.74,.72],[7.5,-7.81,.84],
    [7.12,5.6,.76],[3.8,17.61,.67],[-2.81,20,.65],[-6.91,14.72,.73],
    [-7.5,5.91,.87],[-7.34,-3.79,.84],[-6.21,-11.5,.72],
  ];
  const top=[x-2.84,y+20,z+.79];
  const ring=foot.map(([u,v,k],i)=>{
    const a=[x+u,y,z+v],b=move(a,-.17*u,20*k,-.08*v);
    const p=mix(b,top,.44+.18*noise(i*2.79));
    const elbow=move(a,-.053*u,6.61+2.14*noise(i*11),-.02*v);
    return [a,elbow,b,p];
  });
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    const c=tint(gneiss,1+.1*noise(i));
    if(m.near){
      wall(m,a[0],b[0],b[1],a[1],tint(c,.76),flake);
      wall(m,a[1],b[1],b[2],a[2],c,flake);
      wall(m,a[2],b[2],b[3],a[3],tint(c,1.05),slab);
      m.tri(a[3],b[3],top,c,rock,slab);
    }else{
      wall(m,a[0],b[0],b[2],a[2],tint(c,.87),flake);
      m.tri(a[2],b[2],top,c,rock,slab);
    }
  }
  m.block(foot.map(([a,b])=>[x+a,z+b]),y+20);
}

// Above the bridge the photograph shows a pale rectangular weathered
// surface in the darker granite. No lettering can be verified there.
function paleCut(m){
  shoulder(m,99,[124,-157,460.2],[
    [115,-155,456.61],[125,-165,460.8],[135,-162,459.32],
    [135.4,-152,456.4],[131,-149,454.91],[114,-147,450.37],
  ],29,0x9f9586);
  shoulder(m,102,[124.13,-146.5,445.34],[
    [114.28,-145.81,443.3],[116.4,-151.7,445.5],[127.8,-150.82,445.51],
    [130.95,-145.69,445.62],[129.68,-142.1,444.07],[123.7,-140.57,443.71],
    [117.53,-140.32,443.63],
  ],26,0x9a9289);
  const rim=[[119.41,445.55,-143.29],[129.44,446.1,-145.3],[130.63,452.72,-147.23],[120.45,452.16,-145.29]];
  const inner=[[120.66,446.27,-143.23],[128.73,446.64,-144.87],[129.53,451.9,-146.45],[121.36,451.47,-144.79]];
  const heel=rim.map(p=>move(p,-1.41,-1.5,-10.3));
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    wall(m,heel[i],heel[j],rim[j],rim[i],0x9b9288,flake);
    wall(m,rim[i],rim[j],inner[j],inner[i],0xa79a8e,flake);
  }
  wall(m,...inner,0xd7d0c6,slab);
  wall(m,rim[0],rim[1],[129.68,443.18,-142.1],[118.38,442.7,-140.86],0x9d9488,flake);
}

function highCrag(m){
  // A shaded shelf behind the smaller chute forms a dark border around
  // the two bright streams without overhanging the walking line.
  shoulder(m,88,[230.81,-233.16,549.44],[
    [228.89,-237.39,545.1],[231.1,-241.81,550.68],[235.47,-238.07,551.57],
    [234.63,-232.91,549.32],[231.69,-226.73,540.19],[229.81,-225.5,537.23],[229.46,-230.84,536.12],
  ],38,0x96887a);
  const ribs=[
    [230.47,-227.16,1.33,2.28,517,18.73],[227.84,-231.15,2.51,2.67,517,24.3],
    [223.1,-238.26,3.91,3.14,518,14.6],[217.53,-225.67,3.21,2.56,507,17.53],
    [208.22,-219.83,4.32,3.51,502,16.66],[204.2,-213.85,4.31,3.11,501,14.17],
    [257.34,-226.55,3.86,4.42,519,28.25],[259.97,-215.34,3.62,3.32,507,20.06],
  ];
  for(let i=0;i<ribs.length;i++)talus(m,...ribs[i],92+3.14*i,tint(gneiss,.93+.09*noise(i)),true);
}
// Pine, oak, birch and low spreading juniper. Trunks are seated in the
// authored slabs or on the local 10 m terrain surface. Rows give position,
// elevation, height and species. Optional final values adjust the distant
// trunk to meet a coarser stone face.
const lowerTrees=[
  [92,-50,401.22,9,0,399.75],[96,-61,402.82,11,0],[93,-67,398,14,0],[103,-69,402.44,8,0],
  [98,-74,404.47,15,0],[105,-80,407.89,16,0],[93,-83,407.38,15,0],[101,-87,411.94,17,0,407.64],
  [106,-94,415.21,14,0],[95,-94,422.21,15,0],[91,-102,435.82,18,0,432.22],[101,-102,438.87,14,0],
  [87,-112,443.59,11,0,434.8],[79,-123,444.09,11,0],[76,-133,448.9,8,0],[69,-148,451.47,15,0,444.86],
  [108,-122,440.54,12,2,429.71],[101,-137,445.76,15,1],[109,-139,443.57,15,1],[116,-144,446.83,12,2],
  [118,-153,455.75,11,3],[109,-169,462.14,13,0],[92,-167,459.55,15,0,448.75],[78,-156,446.68,12,0],
  [128,-147,452.54,10,0],[121,-131,431.44,7,1],[122,-185,465.74,7.1,0],[111,-180,459.61,10,1],
  [137,-179,466.35,12,2],[132,-205,474.79,9,0],[156,-214,485.48,12,0],[148,-191,477.37,10,1],
  [158,-185,480.27,9,0],[162,-172,466.2,12,1],[131,-159,459.03,7,0],[133,-152,456.42,7,3],
  [147,-132,441.42,12,1],[157,-129,438.87,11,1],[165,-139,448.33,14,0],[154,-144,444.06,15,2],
  [173,-149,460.12,12,0],[163,-152,459.16,10,1],[173,-132,449.61,11,0],[153,-118,437.4,8,0],
  [161,-114,430.32,12,0],[164,-97,431.51,13,0],[158,-88,424.47,11,0,423.95],[149,-78,411.85,10,0],
  [141,-71,414.39,10,1,409.81],[137,-63,412.33,10,2],[151,-65,407.61,9,1],[161,-56,408.39,13,0],
  [150,-42,408.11,8,0],[140,-45,405.24,8,0],[127,-50,409.68,4.7,0],[130,-89,418.85,7,3],
  [137,-106,428.89,7,0],[143,-99,427.51,7,1],[122,-76,415.33,4,3],[109,-94,414.86,5,3],
  [169,-181,484.41,10,0],[115,-137,438.57,12,2],[115,-155,462.81,16,1,456.62],[105,-123,443.88,10,1],
  [129,-155,458.18,9,3,458.59],[137,-150,448.65,11,2],[155,-140,443.04,12,2],[156,-124,438,13,0],
  [134,-126,431.37,7,1],[157,-94,427.08,7.4,3],[98,-91,415.29,13,0],[95,-65,402.22,9,3],
  [100,-75,404.96,7,3],[102,-83,410.05,10,0],[104,-88,412.7,6,3],[110,-101,416.88,7,3],
  [91,-113,445.45,7.8,1],[113,-109,440.99,6,0],
];
const upperTrees=[
  [176,-187,487.69,12,0],[189,-187,491.86,8,1],[196,-203,505.42,13,0],[184,-207,494,9,0],
  [187,-215,500.42,16,0],[196,-221,517.36,12,0],[169,-215,487.85,15,0],[201,-213,513.75,11,3],
  [205,-201,508.45,9,0],[210,-199,511.63,7,0],[213,-221,514.39,13,0],[209,-226,516.08,14,0],
  [192,-235,523.63,18,1],[189,-247,526.26,12,0],[178,-247,528.61,9,0],[171,-255,532.94,13,0],
  [167,-266,529.29,12,0],[171,-277,539.19,12,0],[180,-286,544.41,14,0,533.67],[193,-285,547.35,14,0],
  [206,-289,546.25,12,0],[213,-284,554.94,11,1],[221,-280,555.26,15,0],[229,-272,558.07,15,0],
  [207,-262,546.13,14,0],[201,-267,546.02,8,2],[192,-267,539.82,7,1],[213,-250,538.12,10,0],
  [223,-243,542.23,8,0],[230,-235,546.94,11,0],[232,-251,553.6,10,0,552.07],[233,-263,555.88,7,1],
  [234,-279,564.55,12,0,563.35],[243,-294,569.03,15,0],[252,-304,574.13,14,0],[256,-315,580.73,9,0],
  [270,-312,580.29,12,0],[278,-305,578.88,9,0],[280,-286,572.87,14,0],[274,-273,565.1,13,0],
  [263,-264,562.65,14,0,557.78],[265,-253,555.83,16,0],[267,-242,552.72,17,0],[277,-238,552.89,15,0],
  [256,-243,550.84,16,0],[254,-237,552.63,11,0],[258,-229,549.92,14,0,548.88],[264,-226,531.67,12,0],
  [270,-217,521.35,14,0],[259,-216,522.6,8,3],[266,-206,523.35,12,0],[268,-197,521.15,11,0],
  [261,-193,520.95,8,3],[254,-192,506.51,8,0],[258,-183,511.4,10,0],[246,-180,508.22,9,0],
  [244,-170,512.11,14,0],[235,-165,503.4,9,2],[223,-163,494.65,11,0],[218,-169,498.2,9,1],
  [205,-163,480.15,12,0],[210,-170,486.85,8,3],[192,-165,483.95,10,0,475.69],[185,-157,467.51,15,0],
  [174,-153,463.01,12,0],[227.9,-227.8,513.63,8,3],[228.6,-238.9,546.74,8.1,0],[221.7,-235.8,524.84,12,2],
  [216,-225.7,520.46,10,0,515.44],[207.72,-218.1,517.97,8,1],[202.4,-202,507.97,12,0],[217.6,-199.5,511.33,7,3],
  [214.45,-201.26,512.76,9.4,0],[254,-236,552.84,14,0],[260,-243,551.32,14,2],[264,-233,548.28,13,0],
  [267,-219,519.81,13,1],[262.81,-202,524.64,13,0],[270,-205,521.63,16,0],[257,-213.17,517.26,9.61,3],
  [257.4,-202.87,508.47,7,0],[205,-231,519.93,8.2,0],
];
function woods(m,rows){
  for(let i=0;i<rows.length;i++){
    const [x,z,y,h,kind,far=y]=rows[i],seed=x*16+z*5.13;
    if(!m.near&&(h<9||h<14&&i%2))continue;
    const full=kind===3||i%7===0;
    const species=[conifer,oak,birch,juniper][kind];
    tree(m,x,z,(m.near?y:far)-.15,h,seed,species,full);
    if(!m.near)continue;
    const width=h*.076;
    m.rect(x,z,width,width,y+h*.53,y-.78);
    if(i%3===2)continue;
    // A low rim of mineral fragments hides the root collar where the
    // terrain cell changes grade. Broad leaves and ferns shed together.
    const size=.61+.28*noise(seed+2.11);
    talus(m,x,z,size,size*1.19,y-2.48,2.61,seed*7.3,0x969380);
    if(i%5===0)ferns(m,x+.11,z-.29,y-.04,1.15,seed*3.79);
  }
}

// A single narrow post stands above the pale lower slope. Only the name
// is transcribed. The smaller lettering cannot be resolved from the view.
function fallsMarker(m){
  if(!m.near)return;
  m.frame(122.46,-69.42,-.32,()=>{
    const y=419.52;
    m.disc(0,0,.046,y-.82,y+2.51,0xa49b83,7);
    m.disc(0,0,.14,y-.23,y+.09,0x827967,7);
    m.box(0,0,.87,.076,y+1.34,y+2.56,0x758681);
    for(const h of [1.37,2.5])m.box(0,-.072,.79,.047,y+h,y+h+.048,0x566360);
    m.face([-.424,y+1.35,.059],[.424,y+1.35,.059],[.424,y+2.55,.059],[-.424,y+2.55,.059],0xffffff,trim,mark);
    m.rect(0,0,.84,.13,y+2.59);
  });
}
function lower(m){
  bridgeRock(m);paleCut(m);
  cascade(m,yuson);
  streamBed(m,yuson);
  breaker(m,108.39,401.28,-65.3,2.48,1.62,72);
  woods(m,lowerTrees);fallsMarker(m);
}
function upper(m){
  pisonRock(m);jangsu(m);highCrag(m);
  pisonFace(m);
  for(const row of [source,pison,small,main])cascade(m,row);
  streamBed(m,pison);
  streamBed(m,source);
  breaker(m,232.47,507.56,-203.38,2.04,1.36,173);
  breaker(m,250.02,507.56,-203.37,3.58,1.97,201);
  woods(m,upperTrees);
}
export function myoYuson(model){
  relative(model,119.23517,400,-101.1753,m=>{
    mountainWalk(m,approach.slice(0,4),1.37,1);
    lowerShelf(m);
    mountainWalk(m,approach.slice(6),1.37,1);
    wireBridge(m);
    mountainWalk(m,climb,1.33,3);
    lower(m);
  });
}
export function myoPison(model){
  relative(model,245.08815,510,-209.67331,m=>{
    mountainWalk(m,rise,1.33,4);
    mountainWalk(m,crest.concat(summit.slice(1)),1.32,5);
    platform(m);
    upper(m);
  });
}
