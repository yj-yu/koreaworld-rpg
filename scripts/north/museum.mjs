// Origin at the Victory sculpture. Local +Z faces the gate and +X the Pothong.
// The concave facades, drum halls, canal and two exhibition roofs follow the
// mapped footprints. The bronze figures are anonymous static silhouettes.
import { ShapeUtils, Vector2 } from 'three';
import { abs, add, cos, DEG, diff, hypot, max, min, mix, PI, round, scale, sin, TAU, TEX, tint, turn } from './model-kit.mjs';

const ivory=0xf4eee4, stone=0xdedbd3, ash=0xb3afa5, chalk=0xe8e3d9, sand=0xd1c5b4;
const bronze=0x705244, umber=0x50392e, brass=0xb88952, gilt=0xe0b876, iron=0x555756;
const marble=0xaa6651, rust=0x853f37, plum=0x663733, granite=0xada49a, basalt=0x686567;
const slate=0x6d777e, tile=0xc3bfb6, turf=0x859a48, leaf=0x6e8d3e, pine=0x426239, pale=0xffffff;
const art=TEX.clock, detail=TEX.screen, both=[-1,1], yard=.12, bank=-1.32;
const each=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const series=(start,end,n)=>each(n,i=>start+(end-start)*i/(n-1));
const uv=(x,y)=>[(x-2.304)/251.392,1-(y-2.304)/251.392];
const patch=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
// Four embossed scenes, end mosaic, drum medallion and limestone joints.
const tablets=each(4,i=>patch(4+i*63,4,58,100)),mural=patch(4,111,162,77);
const badge=patch(173,111,78,77),wash=patch(4,194,61,57),plaque=patch(72,194,59,57);
const fillet=patch(138,194,52,57),torch=patch(197,194,54,57);
// The site plan, entry doors, metalwork, tile and title occupy the second cell.
const plan=patch(4,4,167,73),door=patch(178,4,73,73),seal=patch(4,84,65,64);
const joint=patch(75,84,84,64),starlet=patch(165,84,58,64),lamp=patch(231,87,16,56);
const script=patch(4,155,247,32),years=patch(4,194,123,20),dates=patch(133,194,118,20);
const brassBand=patch(4,221,123,30),slabs=patch(133,221,118,30);
const at=(p,y)=>[p[0],y,p[1]];
const polar=(x,z,r,a)=>[x+r*cos(a),z+r*sin(a)];
function span(m,[x,z],[u,v],draw){
  m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>draw(hypot(u-x,v-z)));
}
function face(m,x,z,w,y,h,col,map,tex=art){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],col,map?tex:0,map??undefined);
}
function cap(m,poly,y,col){
  const tri=ShapeUtils.triangulateShape(poly.map(p=>new Vector2(...p)),[]);
  for(const [i,j,k] of tri)m.tri(at(poly[i],y),at(poly[j],y),at(poly[k],y),col);
}
function prism(m,poly,y,t,col,roof=col){
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length];
    m.face(at(a,y),at(b,y),at(b,t),at(a,t),col);
  }
  if(roof!=null)cap(m,poly,t,roof);
  if(y>1)cap(m,poly,y,tint(col,.77));
}
function solid(m,x,z,w,d,y,t,col){
  m.box(x,z,w,d,y,t,col);
  m.rect(x,z,w,d,t,y>2.3?y:undefined);
}
function walk(m,x,z,w,d,y,col=tile,b=-.53){
  m.box(x,z,w,d,b,y,col);
  m.tread(x,z,w,d,y);
}
function floor(m,x,z,w,d,y,col,s=1.45){
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
  if(m.near&&s)m.wall([a,y,e],[b,y,e],[a,y,c],[b,y,c],col,TEX.paving,w/s,d/(s*.71));
  else m.face([a,y,e],[b,y,e],[b,y,c],[a,y,c],m.near?col:tint(col,.96));
}
function steps(m,x,z,w,d,h,b,n,col=stone){
  if(!m.near){
    m.face([x-w/2,h,z],[x+w/2,h,z],[x+w/2,b,z+d],[x-w/2,b,z+d],col);
    for(const s of both)m.tri([x+s*w/2,b,z],[x+s*w/2,b,z+d],[x+s*w/2,h,z],col);
    return;
  }
  for(let i=0;i<n;i++){
    const p=z+(i+.5)*d/n,t=h+(b-h)*i/n;
    walk(m,x,p,w,d/n,t,tint(col,i%2?.98:1),b-.12);
    face(m,x,p+d/(2*n)+.026,w-.06,t-.058,.041,ivory);
  }
}
function post(m,x,z,r,y,t,col,block=false,n=8){
  if(m.near)m.ring(x,z,r,r,y,r,r,t,col,n,null);
  else m.box(x,z,1.78*r,1.78*r,y,t,col);
  if(block)m.rect(x,z,1.89*r,1.89*r,t);
}
function taper(m,x,z,w,d,b,W,D,t,col,roof=col){
  const corners=(u,v,h)=>[[x-u,h,z+v],[x+u,h,z+v],[x+u,h,z-v],[x-u,h,z-v]];
  const p=corners(w/2,d/2,b),q=corners(W/2,D/2,t);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.face(p[i],p[j],q[j],q[i],col);
  }
  if(roof!=null)m.face(...q,roof);
}
function bead(m,x,z,y,r){
  const n=6;
  for(let i=0;i<n;i++){
    const p=(j,h,k)=>[x+k*r*cos(j*TAU/n),y+h*r,z+k*r*sin(j*TAU/n)];
    m.tri(p(i,.02,1),p(i+1,.02,1),p(0,1,0),pale,detail,lamp);
    m.tri(p(i+1,.02,1),p(i,.02,1),p(0,-.84,0),ivory,detail,lamp);
  }
}
function lamps(m,x,z,b=yard,twins=false){
  if(!m.near)return;
  post(m,x,z,.11,b,b+3.25,iron,true,5);
  m.ring(x,z,.23,.23,b,.13,.13,b+.64,granite,6);
  if(twins)for(const s of both){
    m.beam([x,b+2.79,z],[x+s*.46,b+3.17,z],.071,iron);
    bead(m,x+s*.46,z,b+3.32,.246);
  }
  bead(m,x,z,b+(twins?3.67:3.4),.25);
}
function star(m,x,y,z,r,c){
  for(let i=0;i<10;i++){
    const pt=j=>[x+r*sin(j*PI/5)*(j%2?.431:1),y+r*cos(j*PI/5)*(j%2?.431:1),z];
    m.tri(pt(i),pt(i+1),[x,y,z+r*.21],tint(c,i%2?1.12:.89));
  }
}
function rosette(m,x,y,z,r,decor=starlet){
  const n=m.near?24:12;
  for(let i=0;i<n;i++){
    const pt=j=>[x+r*cos(j*TAU/n),y+r*sin(j*TAU/n),z];
    const u=j=>[decor[0][0]+(1+cos(j*TAU/n))*.5*(decor[1][0]-decor[0][0]),
      decor[0][1]+(1+sin(j*TAU/n))*.5*(decor[3][1]-decor[0][1])];
    m.tri(pt(i),pt(i+1),[x,y,z],pale,detail,[u(i),u(i+1),mix(decor[0],decor[2],.5)]);
    if(m.near)m.face(pt(i),pt(i+1),[...pt(i+1).slice(0,2),z-.15],[...pt(i).slice(0,2),z-.15],bronze);
  }
}

// Three recessed, bowed walls meet at broad white shoulders. Each bay
// turns to its own tangent so the reliefs stay within the pilasters.
function entrance(m,x,z,y,w,h){
  face(m,x,z,w,y,h,pale,door,detail);
  if(!m.near)return;
  for(const s of both){
    m.box(x+s*(w/2+.06),z-.12,.25,.44,y,y+h+.14,sand);
    m.box(x+s*w*.053,z+.084,.054,.122,y+.91,y+1.48,gilt);
    m.box(x+s*w*.053,z+.091,.12,.144,y+.82,y+.933,brass);
  }
  m.box(x,z+.03,.084,.12,y,y+h-.53,bronze);
  m.box(x,z+.02,w+.35,.193,y+h-.71,y+h-.61,brass);
  m.box(x,z+.03,w+.37,.223,y+h,y+h+.152,stone);
}
function portico(m){
  m.frame(1.3,-73.12,.028,()=>{
    const h=1.78;
    walk(m,0,1.71,25.36,5.81,h,stone,-.15);
    floor(m,0,2.37,25.02,4.39,h+.028,ivory,1.16);
    steps(m,0,4.615,24.52,5.07,h,yard,10);
    for(const s of both){
      walk(m,s*16.64,2.84,7.86,5.39,h,stone);
      steps(m,s*16.69,5.535,5.95,4.14,h,yard,10);
      const q=s*12.68;
      m.box(q,3.25,1.46,4.58,.16,h+.16,stone);
      m.rect(q,6.74,1.46,6.88,2.12);
      m.face([q-.73,h+.18,4.46],[q+.73,h+.18,4.46],[q+.73,.53,10.04],[q-.73,.53,10.04],leaf);
      for(const k of both){
        const a=q+k*.79;
        m.face([a,yard,4.46],[a,h+.24,4.46],[a,.59,10.04],[a,yard,10.04],stone);
        if(m.near)m.beam([a,h+.24,4.46],[a,.56,10.04],.16,ivory);
      }
      m.box(q,10.04,1.66,.24,yard,.57,stone);
    }
    if(!m.near){
      face(m,0,.81,13.94,h,3.96,bronze);
      m.box(0,3.51,34.62,5.29,5.96,7.35,chalk);
      return;
    }
    m.box(0,-.02,20.73,1.34,h,5.96,ash);
    m.rect(0,.66,20.77,.49,5.96);
    for(let i=-1;i<=1;i++)entrance(m,i*4.2,.73,h,3.84,3.96);
    for(const s of both){
      m.box(s*8.47,.73,3.16,.28,h+.43,h+3.86,bronze);
      face(m,s*8.47,.898,3.02,h+.61,3.12,sand,wash);
      rosette(m,s*8.47,h+2.3,.995,.54,seal);
      m.box(s*8.47,.98,3.49,.94,h,h+.64,granite);
      m.box(s*8.47,.94,3.22,.73,h+.64,h+.87,pine);
    }
    const n=14,curve=t=>[19.35*t,5.94-3.96*t*t];
    const perimeter=[...series(-1,1,n+1).map(curve),[17,-.21],[-17,-.21]];
    prism(m,perimeter,5.94,7.56,chalk,ash);
    m.block(perimeter,7.56,5.94);
    for(let i=0;i<n;i++){
      const start=curve(-1+2*i/n),end=curve(-1+2*(i+1)/n);
      span(m,start,end,w=>{
        face(m,0,.033,w,6.13,1.31,pale,wash);
        face(m,0,.062,w,6,.123,pale,brassBand,detail);
        face(m,0,.062,w,7.43,.105,pale,brassBand,detail);
        if(i>=3&&i<11){
          const sub=(i-3)/8;
          const u=[mix(script[0],script[1],sub),mix(script[0],script[1],sub+.125),
            mix(script[3],script[2],sub+.125),mix(script[3],script[2],sub)];
          face(m,0,.085,w,6.18,1.218,pale,u,detail);
        }
        if(i%2===0)m.face([-1.13,5.909,-.55],[1.13,5.909,-.55],[1.13,5.909,-.83],[-1.13,5.909,-.83],ivory,detail,lamp);
      });
    }
  });
}
function reliefBay(m,w,i,front){
  const entry=front&&i>=4&&i<=12;
  face(m,0,0,w,-1.3,23.3,chalk,wash);
  if(!entry)face(m,0,.048,w-.18,.48,5.17,pale,plaque);
  face(m,0,.056,w-.35,7.58,8.31,pale,tablets[(i+Number(front))%4]);
  if(!m.near){
    face(m,0,.054,w,16.51,.82,granite);
    face(m,0,.049,w,20.02,1.61,ivory,fillet);
    return;
  }
  m.box(-w/2,.17,.45,.6,7.04,17.24,stone);
  m.box(-w/2,.312,.61,.52,15.89,16.72,ivory);
  face(m,-w/2,.597,.47,15.976,.636,pale,starlet,detail);
  for(const [b,h,d,c] of [[5.66,.29,.63,sand],[5.95,1.11,.75,chalk],[7.06,.17,.82,ivory],
    [7.23,.27,.58,ash],[16.49,.66,.27,ash],[17.15,1.41,.96,ivory],[18.56,.23,.88,granite],
    [18.79,1.19,.51,stone],[21.71,.34,.67,ivory]]){
    if(entry&&b<7.52)continue;
    face(m,0,d,w+.065,b,h,c,b===17.15||b===5.95||b===21.71||b===7.06?wash:null);
    if(b===17.15){
      // Narrow cornice lamps illuminate the bronze panels from above.
      face(m,0,d+.035,.63,17.31,.143,pale,lamp,detail);
    }
    if(b===5.66||b===17.15||b===21.71){
      m.face([-w/2,b,0],[w/2,b,0],[w/2,b,d],[-w/2,b,d],ash);
      m.face([-w/2,b+h,d],[w/2,b+h,d],[w/2,b+h,0],[-w/2,b+h,0],stone);
    }
  }
  face(m,0,.05,w,19.98,1.73,ivory,fillet);
  if(!entry){
    m.box(-w/2,.12,.2,.36,.31,5.64,stone);
    face(m,0,.17,w,.22,.267,ash);
  }
}
function endDrum(m,x,z,r,a,b){
  const n=m.near?12:6;
  const top=22.34;
  const arc=series(a,b,n+1).map(v=>polar(x,z,r,v*DEG));
  for(let i=0;i<n;i++){
    span(m,arc[i],arc[i+1],w=>{
      face(m,0,0,w,-1.8,top+1.8,pale,wash);
      const slice=j=>[mix(mural[0],mural[1],j/n),mix(mural[3],mural[2],j/n)];
      const [p,s]=slice(i),[q,t]=slice(i+1);
      face(m,0,.07,w,.63,15.95,ivory,[p,q,t,s]);
      if(!m.near)return;
      for(const [y,h,d,c] of [[.27,.39,.21,sand],[16.6,.54,.33,ivory],[17.14,.61,.14,granite],
        [17.75,.55,.06,slate],[18.3,1,.35,ivory],[19.3,.19,.29,sand],[19.49,2.47,.11,chalk],
        [21.96,.45,.47,ivory]]){
        face(m,0,d,w+.135,y,h,c,y===19.49||y===18.3||y===21.96?wash:null);
        if(y===17.75)face(m,-w/2,.09,.28,y,h,ash);
      }
    });
  }
  m.ring(x,z,r-.05,r-.05,21.98,r+.18,r+.18,22.52,stone,m.near?28:12,null);
  m.ring(x,z,r-.72,r-.72,22.52,r-1.3,r-1.3,23.06,chalk,m.near?28:12,granite);
  return arc;
}
function hall(m){
  // Each set of control points is fitted to one of the three OSM arcs.
  const points=[],corners=[[-16.72,-166],[-60.73,-91.76],[-43.44,-61.12],
    [43.89,-58.65],[61.47,-88.29],[18.15,-165.02]];
  const connect=p=>{
    if(points.length){
      span(m,points.at(-1),p,w=>{
        face(m,0,0,w,-1.5,23.5,pale,wash);
        if(!m.near)return;
        for(const y of [.29,18.48,21.59])face(m,0,.052,w,y,.192,granite);
        face(m,0,.055,w,19.14,2.38,ivory,wash);
        face(m,0,.089,w,.5,17.83,pale,wash);
        if(w>4.47&&w<9.16)face(m,0,.122,w*.48,4.16,10.68,pale,torch);
      });
    }
    points.push(p);
  };
  const arc=(x,z,r,a,b,front)=>{
    const n=17;
    const p=series(a,b,n+1).map(t=>polar(x,z,r,t*DEG));
    connect(p[0]);
    for(let i=0;i<n;i++){
      span(m,p[i],p[i+1],w=>reliefBay(m,w,i,front));
      points.push(p[i+1]);
    }
  };
  connect(corners[0]);
  arc(-89.756,-159.264,72.94,1.07,60.739,false);
  connect(corners[1]);
  const left=endDrum(m,-38.974,-83.75,19.93,191.533,109.506);
  connect(left[0]);points.push(...left.slice(1));
  connect(corners[2]);
  arc(-1.668,1.272,74.728,-117.772,-58.947,true);
  connect(corners[3]);
  const right=endDrum(m,40.726,-80.534,19.034,73.728,-12.459);
  connect(right[0]);points.push(...right.slice(1));
  connect(corners[4]);
  arc(95.959,-158.504,77.719,121.942,178.942,false);
  connect(corners[5]);
  span(m,corners[5],corners[0],w=>face(m,0,0,w,-1.4,23.4,stone));
  cap(m,points,22,0xbfbdb6);
  m.block(points,22);
  // The crown has a dark, recessed clerestory and a shallow conical top.
  const cx=.107,cz=-108.53,n=m.near?36:14;
  m.ring(cx,cz,16.08,16.08,21.87,16.08,16.08,23.36,slate,n,null);
  m.ring(cx,cz,17.31,17.31,23.31,17.43,17.43,24.77,ivory,n,null);
  m.ring(cx,cz,17.45,17.45,24.76,17.1,17.1,25.13,stone,n,null);
  m.ring(cx,cz,17.07,17.07,25.112,1.5,1.5,26.02,granite,n);
  if(m.near)for(let i=0;i<n;i++){
    const [x,z]=polar(cx,cz,16.14,i*TAU/n);
    m.frame(x,z,i*TAU/n,()=>m.box(0,0,.29,.18,22.07,23.45,ash));
  }
  portico(m);
}

function rotunda(m,x,z,r,portal=false){
  const n=30;
  const p=each(n,i=>polar(x,z,r,(-.075-i/n)*TAU));
  const wall=m.near?30:15;
  m.block(p,22);
  if(m.near){
    for(let i=0;i<n;i++)span(m,p[i],p[(i+1)%n],w=>{
      face(m,0,0,w,-3,25,pale,wash);
      face(m,0,.074,w-.62,7.07,8.83,pale,badge);
      face(m,-w/2,.23,.47,-.85,6.82,stone);
      m.box(-w/2,.28,.53,.66,6.44,16.49,stone);
      face(m,-w/2,.65,.38,15.66,.65,pale,starlet,detail);
      face(m,0,.115,w,17.48,.57,slate);
      face(m,-w/2,.19,.37,17.48,.57,ivory);
      face(m,0,.71,w+.11,16.46,.92,ivory,wash);
      face(m,0,.647,w+.14,18.13,1.67,ivory,wash);
      face(m,0,.651,w+.11,5.47,1.04,ivory,wash);
      face(m,0,.759,.77,16.67,.17,pale,lamp,detail);
    });
    m.ring(x,z,r+.269,r+.269,-1.19,r+.244,r+.244,.17,ash,30,null);
    cap(m,p,22,granite);
  }else{
    m.disc(x,z,r,-2,22,stone,wall);
    for(let i=0;i<wall;i++)m.frame(x,z,TAU*(i+.5)/wall,()=>{
      for(const s of both)face(m,s*2.38,r-.36,4.32,6.98,9.04,pale,badge);
    });
  }
  for(const [v,y,h,col] of [[.49,5.48,1.02,ivory],[.23,6.5,.32,ash],[.68,16.48,.92,ivory],
    [.59,18.15,1.64,chalk],[.57,19.79,.26,ash],[.84,21.68,.41,ivory]]){
    if(!m.near&&y!==5.48&&y!==16.48&&y!==21.68)continue;
    m.ring(x,z,r+v,r+v,y,r+v,r+v,y+h,col,wall,null);
  }
  m.ring(x,z,r+.78,r+.78,22.06,r-.86,r-.86,22.4,stone,wall,ash);
  if(!portal)return;
  m.frame(x,z,-.755,()=>{
    const hood=[...series(-.37,.37,9).map(a=>[28.8*sin(a),28.8*cos(a)]),[9,21.05],[-9,21.05]];
    prism(m,hood,5.35,6.62,chalk);
    m.block(hood,6.62,5.35);
    for(const s of both){
      solid(m,s*4.47,25.28,1.24,3.78,-2,5.36,stone);
      if(m.near){
        face(m,s*4.47,27.195,1.22,.05,5.21,ivory,wash);
        m.box(s*4.47,25.28,1.41,4.02,5,5.38,ash);
      }
    }
    entrance(m,0,24.12,-.68,3.41,4.42);
    m.rect(0,24.07,3.78,.42,4.4);
    m.box(0,25.61,7.72,3.53,-1.39,-.68,sand);
    m.tread(0,25.61,7.72,3.53,-.68);
  });
}
function highGallery(m){
  rotunda(m,1.79,-196.21,23.96);
  rotunda(m,103.69,-314.52,23.77,true);
  solid(m,1.13,-170.75,23.04,12.1,-1.44,20,stone);
  const a=[16.12,-213.74],b=[83.57,-297.77];
  // The bridge spans the river well above both ordinary paths. The paired
  // supports stay off the mapped walk beneath its projecting centre bay.
  span(m,a,b,length=>{
    const deck=6.14;
    m.box(0,0,length,9.47,deck,16.18,chalk);
    m.rect(0,0,length,9.53,16.18,deck);
    for(const s of both)m.frame(0,0,s===1?0:PI,()=>{
      const bays=m.near?24:4;
      for(let i=0;i<bays;i++){
        const x=length*((i+.5)/bays-.5),w=length/bays;
        face(m,x,4.77,w,deck+.82,7.87,pale,wash);
        if(m.near)face(m,x,4.819,.95,9.17,1.34,pale,starlet,detail);
      }
      for(const [h,d,c] of [[6.39,.78,sand],[14.19,.31,granite],[15.76,.52,ivory]]){
        face(m,0,4.83,length,h,d,c);
      }
    });
    m.ring(0,0,16.37,7.67,deck-.43,16.37,7.67,16.32,stone,m.near?20:10);
    m.ring(0,0,16.72,7.93,15.84,16.72,7.93,16.44,ivory,m.near?20:10);
    for(const s of both){
      face(m,0,s*7.75,7.24,8.4,4.74,pale,badge);
      if(m.near)m.frame(0,0,s>0?0:PI,()=>{
        for(const d of both){
          const scroll=[[3.31,9.85],[4.73,11.97],[6.93,12.38],[7.11,11.92],
            [9.73,11.8],[9.11,10.23],[6.49,10.72],[4.79,10.25]];
          cut(m,scroll.map(([x,y])=>[x*d,y]),6.16,1.28,brass);
          m.beam([d*4.11,10.41,7.497],[d*8.95,11.09,7.497],.13,gilt);
          m.beam([d*4.64,11.53,7.497],[d*8.73,11.47,7.497],.13,gilt);
        }
      });
      for(const x of [-42.7,-23.1,-12.53,12.53,23.1,42.7]){
        const z=s*3.24;
        solid(m,x,z,1.74,1.59,-7.8,deck,stone);
        if(m.near){
          m.box(x,z,2.03,2.06,-2.09,.12,ash);
          taper(m,x,z,1.78,1.63,deck-.96,2.28,2.3,deck,granite);
          face(m,x,z+s*.843,1.68,.18,5.05,pale,wash);
        }
      }
    }
    solid(m,length/2-4.39,0,12.86,14,-1.52,18.95,stone);
    if(m.near)for(const s of both)m.frame(length/2-4.39,0,s===1?0:PI,()=>{
      face(m,0,7.06,12.77,.41,18.41,pale,wash);
      face(m,0,7.14,2.42,5.3,10.86,pale,torch);
      m.box(0,7.33,4.6,1.48,.09,.87,ash);
    });
  });
}

// The bronze relief language here is deliberately spare. Cross sections
// control the shoulder, belt, ankles and the folds of a wind-blown coat.
function cast(m,sections,col,n=8,phase=0,ends=true){
  const ring=([y,x,z,w,d,a=0])=>each(n,i=>{
    const t=i*TAU/n+phase,u=cos(t)*w,v=sin(t)*d;
    return [x+u*cos(a)-v*sin(a),y,z+v*cos(a)+u*sin(a)];
  });
  let p=ring(sections[0]);
  for(let k=1;k<sections.length;k++){
    const q=ring(sections[k]);
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      m.face(p[i],p[j],q[j],q[i],tint(col,1+.052*cos(i*4+k*2)));
    }
    p=q;
  }
  if(!ends)return;
  for(const cap of [ring(sections[0]),p])for(let i=1;i<n-1;i++)m.tri(cap[0],cap[i],cap[i+1],col);
}
function cut(m,poly,z,d,col){
  const p=poly.map(([x,y])=>[x,y,z]),q=poly.map(([x,y])=>[x,y,z+d]);
  for(const [i,j,k] of ShapeUtils.triangulateShape(poly.map(t=>new Vector2(...t)),[])){
    m.tri(p[i],p[j],p[k],tint(col,.9));m.tri(q[i],q[j],q[k],col);
  }
  for(let i=0;i<p.length;i++){
    const j=(i+1)%p.length;
    m.face(p[i],p[j],q[j],q[i],tint(col,.81));
  }
}
function rod(m,a,b,r,d,col,n=6){
  const len=hypot(...a.map((k,i)=>b[i]-k));
  const [u,h,v]=a.map((k,i)=>(b[i]-k)/len),q=hypot(u,v);
  const c=q?u/q:1,s=q?v/q:0;
  const pt=([x,y,z],rad,i)=>{
    const t=(i+.5)*TAU/n,j=cos(t)*rad,k=sin(t)*rad;
    return [x-j*s-k*c*h,y+k*q,z+j*c-k*s*h];
  };
  for(let i=0;i<n;i++)
    m.face(pt(a,r,i),pt(a,r,i+1),pt(b,d,i+1),pt(b,d,i),tint(col,i%2?.98:1.05));
}
const alloy=0x574943,dark=0x38302d,edge=0x79655b,burnished=0x615048;
function victoryCloth(m){
  const n=m.near?28:10,k=m.near?6:3;
  // The flag hangs from an inclined standard. Its folded stripes follow
  // the same surface as the fabric, including the five raised star points.
  const pole=y=>[-1.96-.267*(y-12.7),y,-.73+.103*(y-12.7)];
  const flag=(u,v,r=0)=>{
    const y=26.77-6.69*v;
    const [x,,z]=pole(y);
    const wave=sin(u*TAU*1.42-v*1.54);
    const top=.38*sin(u*12-.6)-.58*u+.62*sin(u*6.34)+max(0,u-.9)*4.6;
    const low=2.16*u+.38*sin(u*8.2-.59);
    // A short vertical cut and a longer flare give the folded fly its profile.
    const fly=v<.3?-.35*v:-.105+(v-.3)*1.016;
    return [x+u*(8.33+.83*v)+.195*sin(v*3.5*u)+u**6*fly-u*.27*sin(u*11.73+v*.54),
      y+u*.19+top*(1-v)+low*v,z+u*(-1.21+.86*wave)+sin(u*PI)*.63*cos(u*TAU*2+v*.76)+r];
  };
  const folds=m.near?[0,.064,.137,.16,.206,.3,.456,.51,.64,.81,.845,.87,.935,1]:[0,.145,.45,.831,1];
  for(let i=0;i<n;i++)for(let j=1;j<folds.length;j++){
    const u=i/n,v=(i+1)/n,a=folds[j-1],b=folds[j];
    const c=tint([.053,.86,.12].some(y=>abs(a-y)<.021)?edge:alloy,.99+.1*sin(u*13+b*.33));
    m.face(flag(u,a),flag(v,a),flag(v,b),flag(u,b),c);
  }
  if(m.near){
    const p=(a,r,d)=>flag(.32+r*.155*sin(a),.493-r*.211*cos(a),d);
    for(let i=0;i<36;i++){
      const a=TAU*i/36,b=TAU*(i+1)/36;
      m.face(p(a,.984,.102),p(b,.984,.102),p(b,1.045,.108),p(a,1.045,.108),edge);
    }
    for(let i=0;i<10;i++){
      m.tri(p(i*PI/5,i%2?.39:.93,.103),p((i+1)*PI/5,i%2?.93:.39,.103),
        flag(.32,.493,.324),i%2?edge:alloy);
    }
  }
  rod(m,pole(12.56),pole(26.98),.16,.13,edge,m.near?9:5);
  rod(m,pole(26.9),pole(27.48),.217,.048,edge,m.near?9:5);
  // Radial cloth pleats flare clear of the extended hand. The edge is
  // irregular in both silhouette and depth when viewed from the river.
  const hem=[[1.13,20.31,-1.41],[2.18,18.88,-1.81],[5.25,18.08,-2.56],
    [5.23,17.57,-2.17],[6.92,16.74,-2.36],[7.24,16.27,-2.93],[7.22,15.22,-2.34],
    [6.51,15.28,-2.87],[6.7,14.24,-2.09],[5.38,13.06,-2.18],[5.26,12.25,-1.56],
    [3.15,11.12,-1.62],[2.61,10.41,-1.06],[.52,10.88,-1.26],[-.01,11.67,-1.5],
    [-1.37,11.29,-1.44],[-1.13,15.1,-1.55],[-1.9,18.78,-1.51]];
  const point=(t,v,side)=>{
    const j=min(hem.length-2,Math.floor(t*(hem.length-1))),a=mix(hem[j],hem[j+1],t*(hem.length-1)-j);
    const b=[-1.38+.44*sin(t*PI),19.82-3.22*t,-.82];
    const [x,y,z]=mix(b,a,v);
    const pleat=(.43*sin(t*TAU*7+.4*v)+.218*cos(t*TAU*12+v))*v;
    return [x+sin(v*PI)*(.44-.53*t),y+.39*sin(v*4.1+t)*v,z+pleat-.74*sin(v*PI)+side*(.18+.24*t)];
  };
  const count=m.near?51:17;
  for(let i=0;i<count;i++){
    const t=i/count,u=(i+1)/count;
    for(let j=0;j<k;j++){
      const v=j/k,w=(j+1)/k;
      for(const s of [0,1])m.face(point(t,v,s),point(u,v,s),point(u,w,s),point(t,w,s),
        tint(s?alloy:dark,.95+.135*sin(t*43.98+1.34*v)));
    }
    m.face(point(t,1,0),point(t,1,1),point(u,1,1),point(u,1,0),edge);
  }
}
function victoryFigure(m){
  const n=m.near?12:6;
  // The forward boot rests on the taller shoulder of the cast base.
  cast(m,[[6.14,0,.12,5.34,3.75],[6.96,0,.12,5.25,3.69],[7.32,-.34,.12,4.58,3.12],
    [7.56,-1.22,.09,3.16,2.56],[7.86,-1.85,.18,1.91,2.13]],dark,n);
  cast(m,[[7.37,.13,-.43,3.38,2.1],[9.19,.31,-.86,2.48,1.79],[11.48,.21,-1.22,2.24,1.4],
    [13.11,-.07,-1.13,1.78,.96]],dark,n);
  for(const s of both){
    const l=s<0,b=l?7.76:7.14,x=l?-2.35:2.89,z=l?.61:.16;
    cast(m,[[b,x-.22,z+.51,.89,1.34,.41],[b+.28,x-.28,z+.52,.962,1.37,.42],
      [b+.63,x-.17,z+.17,.77,1.22,.44],[b+.92,x,z,.68,.74]],dark,n);
    if(m.near)cast(m,[[b+.19,x-.23,z+.51,.96,1.36,.41],[b+.277,x-.23,z+.51,.963,1.36,.41]],edge,n,0,false);
  }
  cast(m,[[8.34,-2.32,.67,.71,.75],[8.79,-2.18,.42,.82,.71,.14],[9.14,-2.52,.57,.69,.77],
    [10.87,-3.38,1.11,.85,.82,.21],[11.43,-3.54,1.18,.91,.88],[12.03,-3.05,1,.99,1.03],
    [13.66,-1.55,.27,1.32,1.1],[14.56,-1.1,.02,1.11,.98]],alloy,n);
  cast(m,[[7.88,2.89,.16,.63,.69],[8.49,2.73,.03,.82,.77],[8.85,2.38,.03,.69,.72,.17],
    [10.81,1.5,-.27,.97,.96],[11.31,1.44,-.26,1.05,.99,.18],[12.16,.98,-.02,1.09,1.04],
    [13.97,-.04,-.06,1.34,1.15],[14.52,-.21,-.03,1.05,1.06]],bronze,n);
  cast(m,[[13.64,-.53,.03,1.99,1.32],[14.17,-.59,.04,1.89,1.21,.068],
    [15.11,-.77,0,1.46,1.11],[16.29,-.88,-.03,1.66,1.21,.12],[17.56,-.81,.04,1.95,1.23,.22],
    [18.26,-.86,-.04,2.17,1.17,.14],[18.74,-1.11,-.01,1.8,.96],[19.09,-1.54,-.02,.86,.81]],alloy,n);
  cast(m,[[15.19,-.77,.024,1.54,1.17],[15.57,-.8,.02,1.58,1.19]],dark,n,.043,false);
  // A raised arm grasps the staff. A separate open glove extends past the cape.
  sleeve(m,[[-2.35,17.89,.19],[-3.21,19.13,.01],[-3.86,20.41,.03],[-4.47,22.56,.31],[-4.71,23.26,.32]],
    [1.021,.857,.752,.513,.498],[alloy,burnished,alloy,dark],1,n);
  cast(m,[[22.86,-4.66,.31,.36,.37],[23.22,-4.78,.42,.47,.48],[23.85,-4.94,.44,.4,.38]],alloy,n);
  sleeve(m,[[.43,17.89,.23],[1.52,18.26,.6],[2.73,18.64,1.01],[4.15,19.28,1.27],[4.58,19.44,1.39]],
    [.944,.821,.731,.56,.514],[burnished,alloy,burnished,dark],1,n);
  cut(m,[[4.23,19.53],[4.68,19.85],[5.1,20.39],[5.25,20.37],[5.12,19.99],
    [5.31,19.93],[6.16,20.03],[6.19,19.83],[5.17,19.42],[4.42,19.18]],1.18,.44,bronze);
  // An unmarked slung silhouette crosses the tunic.
  rod(m,[-2.86,14.67,1.3],[.54,18.47,1.32],.23,.19,dark,5);
  cut(m,[[-3.74,13.27],[-3.26,12.96],[-2.03,15.09],[-2.37,15.36]],1.03,.31,bronze);
  cast(m,[[18.58,-1.54,.14,.66,.65],[19.28,-1.62,.27,.69,.64],[19.54,-1.77,.39,.79,.78],
    [20.34,-1.81,.33,.89,.88],[20.98,-1.73,.24,.81,.73],[21.24,-1.68,.18,.57,.61]],bronze,n);
  cast(m,[[20.61,-1.79,.26,1.12,1.13],[21.04,-1.69,.32,1.03,1.02],[21.31,-1.65,.23,.71,.84]],alloy,n);
  if(!m.near)return;
  // Separate pressed ridges in the jacket and trouser cloth catch raking light.
  const dart=(a,b,c,h)=>{
    const spine=mix(mix(a,b,.5),c,.213);
    spine[2]+=h;
    m.tri(a,b,spine,alloy);
    m.tri(b,c,spine,dark);
    m.tri(c,a,spine,edge);
  };
  for(const [a,b,c] of [
    [[-3.84,11.56,2.02],[-3.05,11.43,2],[-2.26,12.85,1.57]],
    [[-4.07,11.29,1.83],[-3.74,11.07,1.88],[-2.75,9.08,1.41]],
    [[-2.96,12.09,2.03],[-2.45,12.18,1.94],[-1.23,13.88,1.29]],
    [[.7,11.58,.74],[1.24,11.89,1.01],[2.31,9.17,.82]],
    [[-.95,13.88,1.38],[-.42,13.87,1.42],[.11,15.32,1]],
    [[-.37,15.58,1.17],[.46,16.91,1.01],[.28,17.36,1.06]],
    [[-2.19,15.19,.57],[-2.03,15.12,.84],[-2.38,13.79,.74]],
    [[1.35,17.52,1.11],[1.93,17.99,1.36],[2.44,18.06,1.41]],
    [[2.39,18.98,1.69],[2.86,18.59,1.78],[3.61,19.29,1.7]]
  ])dart(a,b,c,.131);
  cast(m,[[20.6,-2.02,.87,.96,.72,.44],[20.74,-2.03,.89,.94,.72,.44]],dark,n);
  m.frame(-1.81,.37,.41,()=>{
    cast(m,[[19.95,0,.886,.18,.17],[20.17,0,.892,.147,.278],[20.52,0,.83,.103,.116]],bronze,7);
    cast(m,[[19.57,0,.81,.145,.093],[19.73,0,.883,.199,.133],[19.84,0,.91,.169,.079]],dark,8);
    for(const s of both){
      m.beam([s*.14,20.27,.872],[s*.51,20.41,.75],.103,dark);
      cast(m,[[19.81,s*.84,-.06,.112,.093],[20.24,s*.87,.07,.134,.168],[20.34,s*.83,.06,.09,.111]],alloy,6);
    }
  });
  for(const s of both){
    const x=-1.07+s*.9;
    m.beam([x,18.83,.84],[-1.32,17.26,1.39],.129,edge);
    m.beam([x,18.83,.84],[x+s*.89,18.56,.58],.15,edge);
  }
  for(let i=0;i<4;i++){
    const p=23.13+i*.172;
    rod(m,[-5.13-i*.035,p,.52],[-4.66-i*.047,p+.03,.752],.101,.094,bronze,6);
    m.beam([4.91,19.62+i*.06,1.68-i*.15],[5.81+i*.104,19.79+i*.07,1.749-i*.14],.123,bronze);
  }
  for(let i=0;i<5;i++)m.beam([-.83+i*.053,15.88+.411*i,1.214],[-.83+i*.053,15.98+.411*i,1.33],.12,edge);
  for(const [p,q,w] of [[[-2.87,12.07,2.02],[-1.17,13.51,1.15],.115],
    [[-3.78,11.48,1.9],[-2.51,9.37,1.37],.112],[[1.92,10.69,.72],[.69,12.67,.97],.162],
    [[1.27,10.72,.86],[2.81,8.59,.87],.131],[[.19,14.07,1.2],[-.32,15.38,1.12],.117],
    [[1.12,18.27,1.2],[2.68,18.99,1.6],.152],[[3.49,18.69,1.62],[3.97,19.41,1.78],.11]]){
    rod(m,p,q,w,.045,edge,5);
  }
}

function victory(m){
  const h=1.17;
  walk(m,0,-.28,41.08,16.08,h,sand);
  steps(m,0,7.76,14.25,2.85,h,yard,7);
  m.frame(0,-8.32,PI,()=>steps(m,0,0,34,2.86,h,yard,7));
  for(const s of both){
    m.frame(s*20.54,-.28,-s*PI/2,()=>steps(m,0,0,12.76,2.92,h,yard,7));
    m.box(s*13.93,9.22,12.18,2.9,yard,1.19,stone);
    m.tread(s*13.93,9.22,12.18,2.9,1.19);
    m.box(s*13.96,9.22,11.86,2.6,1.19,1.26,ivory);
    m.box(s*13.96,9.22,11.32,2.1,1.26,1.49,pine);
    m.rect(s*13.96,9.22,11.32,2.1,1.49);
  }
  solid(m,0,0,27.14,11.16,h,2.19,0xc09377);
  taper(m,0,0,22.78,10.04,2.19,19.38,9.85,2.56,0xd0a182);
  m.rect(0,0,22.74,10.04,2.56);
  m.box(0,0,19.38,9.85,2.56,3.38,0xc79d80);
  m.rect(0,0,19.38,9.85,3.38);
  taper(m,0,0,13.18,9.42,3.38,11.57,8.36,6.14,ivory);
  m.rect(0,0,13.14,9.4,6.14);
  m.rect(0,.1,10.69,7.54,8.03);
  for(const s of both)m.frame(0,0,s>0?0:PI,()=>{
    face(m,0,4.96,5.25,2.61,.71,pale,years,detail);
    if(!m.near)return;
    face(m,0,5.615,27.12,1.18,.98,0xd3a584,slabs,detail);
    m.face([-6.54,3.413,4.749],[6.54,3.413,4.749],[5.73,6.09,4.228],[-5.73,6.09,4.228],ivory,art,wash);
    for(const [y,z] of [[3.62,4.751],[5.82,4.335]]){
      m.box(0,z,8.09,.069,y,y+.071,sand);
      for(const k of both)m.beam([k*3.98,y,z],[k*4.74,y+.043,z-.016],.045,ash);
    }
    for(const k of both){
      const p=[k*3.51,3.642,4.811];
      for(let i=1;i<=9;i++){
        const t=i/9,q=[k*(3.51+1.96*sin(t*1.48)),3.63+2.01*(1-cos(t*1.48)),4.817-.365*t*t];
        m.beam(p,q,.071,ash);
        for(const l of both)rod(m,q,[q[0]+k*l*.22,q[1]+.16+l*.19,q[2]-.015],.102,.029,sand,4);
        p.splice(0,3,...q);
      }
    }
  });
  victoryCloth(m);
  victoryFigure(m);
  if(m.near)for(const s of both)for(const i of [8.01,11.24]){
    const x=i*s;
    m.box(x,6.48,.77,.58,h,h+.28,iron);
    m.face([x-.31,h+.26,6.11],[x+.31,h+.26,6.11],[x+.31,h+.41,6.54],[x-.31,h+.41,6.54],pale,detail,lamp);
  }
}

export function warMuseum(m){
  hall(m);
  highGallery(m);
  bridgeGardens(m);
  rearWalk(m);
  victory(m);
  gate(m);
  banners(m);
  forecourt(m);
  for(const s of both)gallery(m,s);
  riverside(m);
  plantings(m);
}

// Successive cross sections share an edge at every bend. Transporting the
// side vector along the path also works for the elbow raised above a cap.
function sleeve(m,points,radii,colours,H,n){
  const unit=a=>scale(a,1/hypot(...a));
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  let side=[1,0,0],last;
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[i-1],r=points[i+1];
    const d=q&&r?unit(add(unit(diff(p,q)),unit(diff(r,p)))):unit(q?diff(p,q):diff(r,p));
    if(abs(side[0]*d[0]+side[1]*d[1]+side[2]*d[2])>.972)side=abs(d[2])<.85?[0,0,1]:[0,1,0];
    const up=unit(cross(d,side));
    side=cross(up,d);
    const ring=each(n,j=>{
      const a=(j+.463)*TAU/n;
      return add(p,scale(add(scale(side,cos(a)),scale(up,sin(a))),radii[i]*H));
    });
    if(last)for(let j=0;j<n;j++){
      const k=(j+1)%n;
      m.face(last[j],last[k],ring[k],ring[j],tint(colours[i-1],.97+.04*(j%3)));
    }
    last=ring;
  }
  for(let j=1;j<n-1;j++)m.tri(last[0],last[j],last[j+1],colours.at(-1));
}
const grip=h=>[-.134-.397*(h-.765),h,.224+.063*(h-.765)];

// Compact pose studies for the two door reliefs, gateposts and ten groups.
// Coordinates below are fractions of the upright figure height.
function effigy(m,x,z,b,H,pose,yaw=0,trim=false){
  const hue=trim?0xa77b57:0x534d44,cloth=trim?bronze:0x3f3b35,fold=trim?0x825a42:0x4b443c;
  m.frame(x,z,yaw,()=>{
    const rise=[.503,.47,.446,.392,.287,.466,.493,.366,.448,.436][pose];
    const lean=[0,.071,.217,.228,.124,.094,-.079,.162,.079,.143][pose];
    const u=rise+(pose===2||pose===3?.239:pose===7?.264:.296),n=trim?8:6;
    const point=(x,y,z)=>[x*H,b+y*H,z*H];
    const bone=(a,p,r,t,c)=>rod(m,a,p,r*H,t*H,c,trim?6:4);
    const mass=(v,c,seal=false)=>cast(m,v.map(([y,x,z,r,d])=>[b+y*H,x*H,z*H,r*H,d*H]),c,n,PI/n,seal);
    const stride=[.01,.132,.269,.223,.178,.159,.128,.157,.095,.216][pose];
    for(const s of both){
      const front=s>0,stand=s*(pose===0?.062:pose===6?.119:.089);
      const boot=point(stand,.057,s*stride),hip=point(s*.066,rise,.006);
      let knee=point(stand,rise*.52,s*stride*.58+(pose===0?.01:.049));
      if(pose===4&&!front)knee=point(-.073,.08,.081);
      if(pose===4&&front)knee=point(.12,.283,.248);
      if(pose===3&&front)knee=point(.142,.233,.248);
      if(pose===7)knee=point(stand,.174,s*.12+.136);
      if((pose===2||pose===3)&&!front)boot[1]+=.098*H;
      if(pose===5&&front)boot[1]+=.068*H;
      if(pose===2&&front)knee[2]+=.109*H;
      if(pose===9&&front)knee[2]+=.084*H;
      const toe=[...boot];toe[1]-=.029*H;toe[2]+=.113*H;toe[0]+=s*.027*H;
      sleeve(m,[hip,knee,mix(knee,boot,.77),boot,toe],[.094,.075,.055,.054,.035],[fold,hue,cloth,cloth],H,trim?6:5);
      if(trim){
        bone(knee,mix(knee,boot,.124),.067,.064,cloth);
        bone(mix(boot,knee,.064),mix(boot,knee,.36),.052,.049,cloth);
      }
    }
    mass([[rise-.084,0,.001,.136,.109],[rise+.023,0,lean*.25,.105,.091],[rise+.173,0,lean*.58,.137,.111],
      [u,0,lean,.17,.094],[u+.038,0,lean*.99,.087,.079]],hue);
    mass([[rise+.039,0,lean*.283,.114,.093],[rise+.062,0,lean*.32,.12,.102]],cloth);
    const a=u+.019,head=lean+.029;
    mass([[a-.01,0,lean,.042,.042],[a+.034,0,head,.046,.06],[a+.085,0,head,.066,.069],
      [a+.123,0,head-.007,.06,.06]],hue,true);
    const wide=pose===0||pose===1||pose===4||pose===8;
    mass([[a+.084,0,head,.086,.089],[a+.118,0,head-.012,wide?.08:.069,.081],
      [a+.154,0,head-.012,.043,.052]],wide?fold:hue,true);
    if(!trim){
      const p=point(-.071,a+.084,head+.025),q=point(.071,a+.084,head+.025);
      const v=point(.057,a+.079,head+.107),w=point(-.043,a+.079,head+.109);
      m.face(p,q,v,w,cloth);
      m.face(p,q,point(.061,a+.096,head+.082),point(-.062,a+.096,head+.082),hue);
      m.tri(point(0,a+.044,head+.084),point(-.021,a+.078,head+.057),point(.022,a+.078,head+.057),fold);
      for(const s of both)m.tri(point(s*.027,u+.027,lean+.067),point(s*.101,u+.015,lean+.041),
        point(s*.033,u-.061,lean+.091),tint(hue,1.31));
      if(pose===2||pose===3||pose===8||pose===7){
        mass([[rise+.064,.01,lean*.34-.115,.123,.056],[u-.027,.005,lean*.88-.11,.132,.083]],cloth,true);
        rod(m,point(-.151,u-.032,lean*.86-.108),point(.151,u-.032,lean*.86-.108),.036*H,.036*H,hue,5);
      }
    }
    if(trim){
      mass([[a+.081,0,head+.054,.069,.065],[a+.094,0,head+.063,.071,.068]],cloth,true);
      mass([[a+.049,0,head+.061,.015,.014],[a+.077,0,head+.061,.012,.021]],hue);
      for(const s of both){
        bone(point(s*.06,u+.035,lean+.046),point(s*.01,u-.085,lean+.093),.013,.008,brass);
        bone(point(s*.054,u+.036,lean+.051),point(s*.143,u+.017,lean+.015),.017,.014,hue);
        rod(m,point(s*.006,a+.076,head+.061),point(s*.048,a+.082,head+.039),.007*H,.007*H,cloth,4);
      }
      for(let i=0;i<3;i++)m.box(.015*H,H*(lean*.37+.131+.193*lean*i),H*.016,H*.019,
        b+(rise+.076+i*.061)*H,b+(rise+.092+i*.061)*H,brass);
    }
    for(const s of both){
      const arm=point(s*.13,u-.018,lean*.92);
      let elbow=point(s*.167,u-.168,lean*.65),hand=point(s*.151,u-.303,lean+.056);
      if(pose===0&&s<0||pose===1||pose===4||pose===7||pose===8){
        elbow=point(s*.181,u-.163,lean+.02);
        hand=point(s*.084,u-.137+s*.062,lean+.113);
      }
      if(pose===2||pose===3||pose===9){
        elbow=point(s*.161,u-.15,lean+s*.113);
        hand=point(s*.135,u-.18+s*.098,lean+s*.245);
      }
      if((pose===6&&s>0)||(pose===9&&s>0)){
        elbow=point(s*.193,u+.118,lean+.029);
        hand=point(s*.23,u+.264,lean+.081);
      }
      if(pose===5){
        elbow=s<0?point(-.227,u+.045,lean+.083):point(.145,u-.147,lean+.121);
        hand=point(...grip(s<0?.948:.608));
      }
      if(pose===6&&s<0){
        elbow=point(-.281,u+.013,lean+.046);
        hand=point(-.397,u+.046,lean+.137);
      }
      const end=mix(elbow,hand,1.238);
      sleeve(m,[arm,elbow,mix(elbow,hand,.78),end],[.068,.055,.039,.034],[hue,fold,hue],H,trim?6:5);
      if(trim)bone(mix(elbow,hand,.71),mix(elbow,hand,.884),.049,.043,cloth);
    }
    if([0,1,4,7,8].includes(pose)){
      const from=point(-.184,u-.298,lean+.119),to=point(.183,u-.002,lean+.134);
      bone(from,to,.025,.019,cloth);
      bone(from,mix(from,to,.22),.039,.028,fold);
      bone(to,point(.244,u+.062,lean+.125),.013,.012,cloth);
    }
  });
}

function pennant(m,x,z,b,H,angle,w,theta,colour){
  const pole=h=>{
    const [u,v,t]=scale(grip(h),H),[dx,dz]=turn(u,t,angle);
    return [x+dx,b+v,z+dz];
  };
  const n=m.near?10:3,k=m.near?4:1;
  const top=1.447;
  m.beam(pole(.311),pole(top+.032),m.near?.145:.211,colour);
  const cloth=(u,v)=>{
    const [x,y,z]=pole(top-v*.474);
    const curl=.046*sin(12.21*u-1.73*v)*u+.083*sin(u*4.1+.82*v)*sin(u*PI)+.029*sin(v*14.08+u*4.25)*u;
    const [dx,dz]=turn(w*(u+.077*sin(7.3*v-.644)*u-.045*u*v),w*curl,theta);
    return [x+dx,y+u*(.35+.049*w+v*.43)+.215*sin(u*4.11+v*.82)*u,z+dz];
  };
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    const a=i/n,d=(i+1)/n,p=j/k,q=(j+1)/k;
    m.face(cloth(a,p),cloth(d,p),cloth(d,q),cloth(a,q),tint(colour,1+.055*sin(j*1.49+a*3)));
  }
}
const groupStudies=[
  [[-3,-.47,2],[-1,.51,4],[.21,-.93,5],[1.68,.66,3],[3.47,.07,1]],
  [[-3.29,-.08,3],[-1.83,.7,7],[-.52,-.51,6],[1.18,.67,3],[3.05,-.28,2]],
  [[-3.47,-.58,1],[-2.34,.77,4],[-.86,-.71,2],[.72,.64,7],[2.21,-.14,9],[3.65,.82,4]],
  [[-3.13,.31,8],[-1.47,-.91,6],[-.37,.94,4],[1.63,-.81,5],[3.18,.12,8]],
  [[-3.57,-.39,3],[-1.68,.48,4],[-.2,-.25,5],[1.42,.78,2],[2.93,-.48,3]],
  [[-3.02,.19,2],[-1.79,-.77,6],[-.03,.66,8],[1.42,-.77,1],[3.43,.57,2]],
  [[-3.17,-.17,9],[-1.49,.83,1],[-.31,-.81,3],[1.28,.56,7],[3.18,-.91,6]],
  [[-3.69,.32,2],[-1.83,-.77,5],[-.63,1.02,7],[.72,-1,3],[1.72,.89,4],[3.42,.15,3]],
  [[-3.25,.45,4],[-1.64,-1.09,1],[-.28,.58,3],[1.29,-.51,9],[2.76,.73,4],[3.91,-.59,8]],
  [[-3.69,-.52,2],[-2.1,.67,7],[-.79,-.59,5],[.75,.83,4],[2.21,-.68,9],[3.86,.63,2]]
];
function group(m,x,z,index){
  const side=x>0?1:-1;
  const base=index===0?yard:1.02,t=base+1.62,i=index*2+(side>0?1:0);
  const patina=0x504b40;
  m.frame(x,z,.024,()=>{
    solid(m,0,0,11.28,4.73,-.04,t,stone);
    m.box(0,0,11.45,4.84,t-.24,t+.04,0xa27457);
    if(m.near){
      for(const s of both)m.frame(0,0,s>0?0:PI,()=>{
        face(m,0,2.397,11.21,base+.031,1.336,pale,slabs,detail);
        for(const k of [-1,1])face(m,k*4.53,2.417,1.12,base+.935,.38,bronze,brassBand,detail);
      });
      for(const s of both)m.frame(0,0,s*PI/2,()=>{
        face(m,0,5.669,4.71,base+.027,1.342,stone,slabs,detail);
        face(m,0,5.695,1.82,base+.768,.487,bronze,brassBand,detail);
        face(m,0,5.68,4.73,base+.08,.098,ash);
        face(m,0,5.673,4.73,t-.31,.068,sand);
      });
    }
    cast(m,[[t+.025,0,0,5.51,2.31],[t+.483,.13,.03,5.03,2.28],[t+1.095,side*.7,-.11,3.82,1.37]],
      patina,m.near?9:5,.13);

    if(!m.near){
      const shapes=groupStudies[i].map(([u,,p])=>[u,t+3.37+(p===4?-.5:.29)+1.01*cos(u*.52)]);
      const top=[[-5.09,t+.25],[-4.77,t+2.01],...shapes,[4.69,t+2.49],[5.22,t+.19]];
      cut(m,top,-1.15,2.42,patina);
    }
    for(const [j,[u,v,p]] of groupStudies[i].entries()){
      const b=t+.54+.48*cos(u*.46);
      const h=3.46+.38*cos(j+i)+.32*cos(u*.51);
      const angle=side*(.937+.414*sin(i*2.11+j))+(p===4?.285:0);
      if(p===5)pennant(m,u,v,b,h,angle,side*(4.52+.81*cos(i)),side*(.843+.12*sin(i)),patina);
      if(!m.near)continue;
      effigy(m,u,v,b,h,p,angle);
      if(j%2===0){
        cast(m,[[t+.28,u*.91,v,1.12,.81],[b+.15,u*.91,v,1,.75],
          [b+.62,u*.91,v,.45,.38]],patina,5,.39);
      }else{
        cast(m,[[t+.29,u*.96,v*.84,.82,.79],[b+.138,u*.96,v,.68,.57]],patina,5,.23);
      }
    }
    if(i===2||i===5||i===8){
      const slope=i===2?.61:i===8?.16:.34;
      rod(m,[1.13*side,t+1.6,-.62],[-5.79*side,t+1.56+5.39*slope,1.52],.57,.34,0x3f4039,m.near?8:5);
      if(m.near){
        m.beam([-1.8,t+1.22,.31],[1.43,t+1.82,.08],1.34,0x534b3d);
        for(const q of both)rod(m,[.72,t+1.15,q*.62],[.72,t+1.15,q*1.17],.91,.91,patina,8);
      }
    }
  });
}

// Two tiers of projecting lintels. The inner four piers are independent
// of the masonry wings, leaving all three passages open to the square.
function gateWing(m,s){
  const x=s*14.51;
  m.frame(x,0,0,()=>{
    solid(m,0,0,9.26,9.48,yard,1.48,stone);
    solid(m,0,0,7.59,5.73,1.45,10.54,chalk);
    for(const q of both)m.frame(0,0,q>0?0:PI,()=>{
      const f=s*q<0?0:1;
      for(const k of both){
        solid(m,k*3.26,3.2,1.58,1.19,1.48,10.61,stone);
        if(m.near){
          face(m,k*3.26,3.82,1.51,1.53,8.94,pale,wash);
          m.box(k*3.26,3.86,.86,.11,1.71,10.38,chalk);
          for(const t of both)face(m,k*3.26+t*.52,3.876,.041,1.8,8.34,ash);
        }
      }
      face(m,0,2.899,4.82,1.49,8.34,ivory,joint,detail);
      const [a,b,c,d]=dates;
      const crop=f?[mix(a,b,.56),b,c,mix(d,c,.56)]:[a,mix(a,b,.44),mix(d,c,.44),d];
      face(m,0,2.94,3.65,7.97,1.016,pale,crop,detail);
      if(!m.near||q<0){
        if(q<0){
          rosette(m,0,6.26,3.067,1.48);
          m.box(0,3.02,1.79,.29,7.21,7.76,bronze);
        }else m.box(0,3.52,4.1,1.29,1.49,6.85,bronze);
        return;
      }
      m.box(0,3.5,4.73,1.22,1.46,1.94,bronze);
      m.box(0,3.28,4.52,.95,1.94,2.31,umber);
      effigy(m,-1.35,3.56,2.24,4.67,f?8:0,-.31,true);
      effigy(m,1.31,3.5,2.24,4.61,f?0:1,.32,true);
      effigy(m,0,4.13,1.91,4.76,1,-.021,true);
    });
    m.box(0,0,8.43,8.91,9.86,10.71,stone);
    if(!m.near)return;
    for(const q of both)m.frame(0,0,q*PI/2,()=>{
      face(m,0,3.828,5.51,1.52,8.38,ivory,wash);
      face(m,0,4.765,9.36,.19,1.23,pale,slabs,detail);
    });
  });
}
function gateCrest(m){
  rosette(m,0,16.26,4.59,1.61);
  star(m,0,16.27,4.628,1.14,gilt);
  m.box(0,5.79,9.08,.36,10.95,12.27,bronze);
  face(m,0,5.996,8.82,11.04,1.16,0xf2bf77,script,detail);
  for(const s of both)m.frame(0,0,0,()=>{
    const p=[[1.34,14.98],[1.98,16.76],[2.86,16.79],[3.34,16.48],
      [4.42,16.48],[4.84,15.89],[5.76,15.83],[6.24,14.89],[4.26,14.82],[3.34,15.03]];
    cut(m,p.map(([x,y])=>[x*s,y]),4.28,.21,bronze);
    rosette(m,14.37*s,16.77,4.474,.72);
    if(!m.near)return;
    m.beam([1.27*s,14.81,4.55],[2.08*s,16.98,4.55],.104,brass);
    for(const [x,y,q,t] of [[1.83,16.28,4.44,16.22],[1.62,15.37,5.97,15.17],[2.42,16.55,4.83,16.29]])
      m.beam([x*s,y,4.565],[q*s,t,4.563],.053,brass);
    star(m,3.21*s,15.78,4.621,.38,brass);
    if(s>0)for(const y of [10.95,12.18])face(m,0,6.028,8.96,y,.089,pale,brassBand,detail);
  });
}
function gate(m){
  m.frame(0,329.28,.0127,()=>{
    for(const s of both){
      gateWing(m,s);
      for(const q of both){
        const x=6.43*s,z=q*3.19;
        solid(m,x,z,2.19,2.13,yard,1.49,stone);
        solid(m,x,z,1.42,1.43,1.49,10.66,chalk);
        if(!m.near)continue;
        m.box(x,z,1.72,1.7,9.96,10.57,stone);
        for(const a of [0,PI/2,PI,PI*1.5])m.frame(x,z,a,()=>{
          face(m,0,.746,1.39,1.54,8.47,pale,wash);
          for(const k of both)m.box(k*.58,.755,.108,.079,1.52,9.98,ivory);
          face(m,0,1.098,2.1,.21,1.27,ivory,slabs,detail);
        });
        m.frame(x,z,s*PI/2,()=>{
          m.box(0,.844,.638,.36,3.86,4.8,iron);
          face(m,0,1.047,.452,3.97,.72,pale,lamp,detail);
          m.box(0,1.078,.041,.061,3.92,4.71,iron);
          m.box(0,1.08,.47,.065,4.25,4.29,iron);
        });
      }
    }
    for(const q of both)m.frame(0,0,q>0?0:PI,()=>{
      m.box(0,3.19,23.4,1.12,8.11,9.34,stone);
      if(m.near)for(const s of both){
        for(let i=0;i<5;i++){
          const point=j=>[s*(i+j/8)*1.07,9.08-.47*sin(PI*j/8)-.325*sin(PI*(i+.5)/5),3.907];
          for(let j=0;j<8;j++)m.beam(point(j),point(j+1),.079,ash,3);
        }
        for(let j=0;j<5;j++)m.box(s*(j+.42)*1.08,3.87,.12,.26,8.74,9.22,ivory);
      }
      gateCrest(m);
    });
    m.box(0,0,44.14,11.22,10.47,12.51,0xbd8a61);
    m.box(0,0,44.39,11.41,10.28,10.54,chalk);
    m.box(0,0,44.17,11.24,12.46,12.67,sand);
    m.box(0,0,34.68,8.53,12.67,17.28,stone);
    for(const s of both){
      m.box(14.12*s,0,12.64,11.04,13.42,15.18,0xc39367);
      m.box(14.12*s,0,12.89,11.19,13.31,13.53,ivory);
      m.box(14.12*s,0,13.04,11.24,15.18,15.34,sand);
      m.box(14.41*s,0,4.17,8.61,17.27,17.99,stone);
    }
    m.rect(0,0,24.29,8.45,17.38,8.11);
    m.rect(0,0,44.39,11.41,15.34,10.28);
    if(!m.near)return;
    for(const q of both)m.frame(0,0,q>0?0:PI,()=>{
      face(m,0,5.64,43.93,10.63,1.71,0xe4af80,slabs,detail);
      face(m,0,5.683,44.07,10.67,.18,pale,brassBand,detail);
      face(m,0,4.283,34.6,12.76,4.46,pale,wash);
      for(const s of both){
        face(m,14.12*s,5.548,12.62,13.58,1.53,0xe6b784,slabs,detail);
        face(m,14.12*s,5.572,12.69,13.69,.18,pale,brassBand,detail);
        for(const x of [8.87,6.41,14.23]){
          m.box(x*s,4.73,.57,.63,10.09,10.29,iron);
          m.face([x*s-.22,10.067,4.53],[x*s+.22,10.067,4.53],[x*s+.22,10.067,4.97],[x*s-.22,10.067,4.97],pale,detail,lamp);
        }
      }
    });
  });
}
function banners(m){
  for(const s of both){
    const x=s>0?36.93:-37.76,z=s>0?291.28:290.31;
    m.frame(x,z,s*PI/2,()=>{
      const h=1.71,t=17.16;
      solid(m,0,0,18.95,3.42,yard,h,stone);
      const f=s<0?5.63:-6.14;
      const shape=[[f,h],[-f*.25,h],[-f*.56,3.67],[-f*1.39,5.36],[-f*.57,15.94],[f*.88,t]];
      cut(m,shape,-.88,1.76,plum);
      m.rect(0,0,15.25,1.87,t);
      m.box(f,0,.78,2.21,1.73,17.47,rust);
      m.box(f,0,1.13,2.45,16.81,17.91,rust);
      solid(m,f*.47,2.03,4.56,1.67,yard,1.71,stone);
      m.box(f*.47,1.46,4.04,2.53,1.69,2.19,bronze);
      m.rect(f*.47,1.46,4.06,2.61,2.23);
      if(!m.near){
        m.box(f*.47,1.37,1.97,1.67,2.14,8.22,bronze);
        return;
      }
      const gap=f*.07;
      const left=[-f*.25,-f*.56,-f*1.39,-f*.57,f*.88];
      const y=[h,3.67,5.36,15.94,t];
      for(let j=0;j<4;j++){
        const a=left[j],b=left[j+1],p=y[j],q=y[j+1],end=j===3?f*.84:f-gap;
        m.face([a,p,.923],[f-gap,p,.923],[end,q,.923],[b,q,.923],pale,detail,joint);
        m.beam([a,p,.963],[b,q,.963],.14,0xbc7964);
      }
      m.beam([f*.86,1.84,1.098],[f*.86,16.9,1.098],.148,marble);
      m.beam([f*.83,16.05,.948],[-f*.58,15.24,.948],.085,0xca926c);
      rosette(m,f*.3,12.69,1.097,1.39,s>0?seal:starlet);
      face(m,0,1.742,18.86,.21,1.46,pale,slabs,detail);
      effigy(m,f*.47,1.99,2.13,6.31,s<0?0:1,-s*.149,true);
      m.rect(f*.47,2.09,2.74,2.56,8.65);
    });
  }
}

// Wide areas are divided at the garden and stair lines. The same planes
// carry the player and the pedestrian network across terrain tile seams.
function terrace(m,x1,z1,x2,z2,y,col,pitch=1.72,b=-2.24){
  const pts=[[x1,z1],[x2,z1],[x2,z2],[x1,z2]];
  for(let i=0;i<4;i++){
    const p=pts[i],q=pts[(i+1)%4];
    m.face(at(p,b),at(q,b),at(q,y),at(p,y),tint(col,.82));
  }
  floor(m,(x1+x2)/2,(z1+z2)/2,x2-x1,z2-z1,y,col,pitch);
  m.tread((x1+x2)/2,(z1+z2)/2,x2-x1,z2-z1,y);
}
function garden(m,x,z,w,d,b,c=turf){
  const h=b+.136;
  walk(m,x,z,w,d,h,sand,b-.056);
  floor(m,x,z,w-.37,d-.37,h+.036,c,0);
}
function studs(m,x,a,b,n,y=yard){
  if(!m.near)return;
  for(const z of series(a,b,n)){
    post(m,x,z,.063,y,y+.57,ash,false,5);
    m.box(x,z,.162,.153,y+.474,y+.683,slate);
    for(const s of both)face(m,x,z+s*.103,.135,y+.50,.127,pale,lamp,detail);
  }
}
function flowers(m,x,z,w,d,y,count,phase=0){
  m.box(x,z,w,d,y,y+.194,pine);
  if(!m.near)return;
  for(let j=0;j<count;j++){
    const a=(j+.46)/count;
    const v=z+d*.251*cos(j*3.22+phase),u=x+w*(a-.5);
    const h=y+.35+.079*sin(j*4.54+phase);
    const c=[0xaa3626,0xe86729,0xbc2b21,0xf0ae3e][(j+phase)%4];
    const pt=i=>[u+.31*cos(i*PI/2),y+.182,v+.23*sin(i*PI/2)];
    for(let i=0;i<4;i++)m.tri(pt(i),pt(i+1),[u-.061,h+.061,v+.028],tint(c,.93+.057*i));
  }
}
function flags(m){
  const poles=[-49,-42.64,-36.33,-29.7,30,36.3,42.55,49];
  for(const [i,x] of poles.entries()){
    const z=-39.74+.91*cos(.13*x);
    if(m.near){
      solid(m,x,z,.71,.73,yard,.49,stone);
      post(m,x,z,.082,.49,14.42,slate,true,5);
      m.disc(x,z,.118,14.31,14.54,brass,6);
    }else face(m,x,z,.18,yard,14.26,slate);
    const n=m.near?7:3;
    const cloth=(u,v)=>[x-2.52*u+.381*u*v,14.08-1.239*v-.887*u+.14*sin(u*5.09+i*.41),
      z+.211*u+.28*u*sin(u*7.33+.77*v+i*.34)];
    const bands=m.near?[0,.17,.235,.766,.831,1]:[0,1];
    for(let j=0;j<n;j++)for(let k=1;k<bands.length;k++){
      const a=j/n,b=(j+1)/n,r=bands[k-1],s=bands[k];
      const c=i%3===0||!m.near?0xc22723:[0,0x2f5580,ivory,0xb12524,ivory,0x2f5580][k];
      m.face(cloth(a,r),cloth(b,r),cloth(b,s),cloth(a,s),c);
    }
    if(m.near&&i%3!==0){
      const [a,h,b]=cloth(.29,.47);
      m.frame(a,b,.013,()=>{
        for(let j=0;j<10;j++){
          const p=k=>[.241*cos(k*TAU/10),h+.217*sin(k*TAU/10),.093];
          m.tri(p(j),p(j+1),[0,h,.093],ivory);
        }
        star(m,0,h,.129,.156,0xb12a2b);
      });
    }
  }
}
function guide(m){
  m.frame(-.49,265.57,.004,()=>{
    taper(m,0,0,4.77,2.68,yard,4.28,2.29,.82,slate);
    m.rect(0,0,4.78,2.68,1.53);
    for(const s of both)m.tri([2.14*s,.82,-1.145],[2.14*s,.82,1.145],[2.14*s,1.52,-1.145],slate);
    face(m,0,-1.145,4.28,.82,.7,slate);
    m.face([-2.14,.82,1.15],[2.14,.82,1.15],[2.14,1.52,-1.15],[-2.14,1.52,-1.15],slate);
    if(m.near){
      m.face([-1.98,.934,.894],[1.98,.934,.894],[1.98,1.503,-.978],[-1.98,1.503,-.978],pale,detail,plan);
      face(m,0,1.289,3.37,.399,.218,0xe1b780,script,detail);
    }
  });
}
function fountain(m){
  // Two opposed stars and their 6 m channel are a single basin. Joining
  // the perimeters keeps both the rims and the water clear of seams.
  m.frame(-.61,190.59,.0048,()=>{
    const outline=d=>{
      const a=each(10,i=>{
        const angle=i*PI/5,r=(i%2?4.07:7.43)+d;
        return [r*sin(angle),-35.26-r*cos(angle)];
      });
      const p=[[-3.075-d,-30.078+d],...a.slice(6),...a.slice(0,5),[3.075+d,-30.078+d]];
      return [...p,...p.map(([x,z])=>[-x,-z])];
    };
    const rim=outline(.49),water=outline(0);
    cap(m,water,.467,0x6fb8c2);
    m.block(rim,.75);
    for(let i=0;i<rim.length;i++){
      const j=(i+1)%rim.length;
      const p=rim[i],q=rim[j],r=water[i],s=water[j];
      m.face(at(p,yard),at(q,yard),at(q,.632),at(p,.632),stone);
      m.face(at(p,.632),at(q,.632),at(s,.632),at(r,.632),ivory);
      if(m.near)m.face(at(r,.632),at(s,.632),at(s,.444),at(r,.444),ash);
    }
    for(const s of both){
      garden(m,0,s*57.61,24.05,26.51,yard);
      garden(m,s*8.424,0,5.45,43.38,yard);
    }
    if(!m.near)return;
    const spray=(x,z,u,v,h,rad=.048)=>{
      const l=hypot(u,v),point=(t,j)=>[x+u*t-j*v/l,.483+4*h*t*(1-t),z+v*t+j*u/l];
      for(let i=0;i<6;i++){
        const a=i/6,b=(i+1)/6;
        m.face(point(a,-rad),point(b,-rad),point(b,rad),point(a,rad),i<3?0xcde6ea:0xe9f2f2);
        if(i>0&&i<5){
          const p=point(a,0);
          m.tri([p[0]-.075,p[1]+.093,p[2]],[p[0]+.053,p[1]+.14,p[2]],[p[0],p[1]+.202,p[2]+.051],ivory);
        }
      }
    };
    for(const s of both){
      for(let i=0;i<20;i++){
        const a=i*TAU/20,x=cos(a),z=sin(a);
        spray(3.29*x,35.26*s+3.29*z,-3.01*x,-3.01*z,1.62+.53*cos(i*PI),.039);
      }
      for(const z of series(-27.8,27.8,17)){
        m.box(s*3.37,z,.82,.39,.261,.79,ash);
        spray(s*2.942,z,-s*2.38,.136,1.08+.17*sin(z),.034);
      }
      for(const t of both){
        flowers(m,t*8.151,s*35.26,2.38,2.39,.137,6,s>0?2:1);
      }
      for(let j=0;j<15;j++){
        const a=(j-7)*PI/15,x=8.55*sin(a),z=s*(35.26+8.55*cos(a));
        m.frame(x,z,-s*a,()=>flowers(m,0,0,1.82,.72,yard,4,j));
      }
      const wall=each(18,i=>{
        const a=(i-8.5)*PI/17;
        return [9.33*sin(a),s*(35.26+9.33*cos(a))];
      });
      for(let i=1;i<wall.length;i++)span(m,wall[i-1],wall[i],w=>m.box(0,0,w+.06,.216,yard,.44,stone));
    }
    for(const s of both){
      garden(m,s*8.99,-26.78,5.76,9.35,yard);
      garden(m,s*8.99,26.78,5.76,9.35,yard);
    }
  });
}
function forecourt(m){
  terrace(m,-63.43,-65.03,63.81,89.29,yard,tile,1.92);
  terrace(m,-30.89,-74.01,31.48,-65.03,yard,tile,1.42);
  terrace(m,-26.44,89.29,25.54,264.02,yard,tile,1.55);
  // Paved landings reach the bottom riser at both ends of the galleries.
  terrace(m,-55.75,89.29,-26.44,92.33,yard,tile,1.55);
  terrace(m,25.54,89.29,78.94,92.33,yard,tile,1.55);
  terrace(m,-38.09,264.02,36.34,327.54,yard,tile,1.5);
  terrace(m,-55.75,266.31,-38.09,286.62,yard,tile,1.5);
  terrace(m,36.34,266.31,57.17,286.62,yard,tile,1.5);
  terrace(m,-22.34,327.54,22.37,335.46,yard,tile,1.6);
  terrace(m,-22.34,335.46,22.37,343.49,.191,stone,1.6);
  if(m.near)for(const s of both){
    floor(m,s*20.73,339.41,1.1,7.78,.234,sand,0);
    floor(m,s*10.54,342.81,19.26,.29,.238,granite,0);
  }
  flags(m);
  guide(m);
  fountain(m);
  for(const s of both){
    const x=s>0?27.36:-28.26,u=s>0?78.94:-77.02;
    terrace(m,min(x,u),94.64,max(x,u),264.02,1.02,sand,1.84);
    m.frame(x,179.33,s*PI/2,()=>steps(m,0,0,169.38,1.82,1.02,yard,5));
    const tip=s>0?57.17:-55.75;
    steps(m,(x+tip)/2,264.02,abs(tip-x),2.29,1.02,yard,5);
    const p=s>0?25.54:-26.44;
    terrace(m,min(x,p),92.33,max(x,p),94.64,yard,tile,1.5);
    const rim=s>0?u:tip;
    m.frame((x+rim)/2,94.64,PI,()=>steps(m,0,0,abs(x-rim),2.31,1.02,yard,5));
    const groupX=s>0?28.42:-29.78;
    const first=s>0?120.56:119.12;
    group(m,s*29.83,s>0?92.29:91.49,0);
    for(let i=0;i<4;i++){
      const z=first+i*35.18;
      group(m,groupX,z,i+1);
      if(i<3){
        const z1=z+17.59;
        garden(m,x+s*4.58,z1,8.6,21.04,1.02);
        garden(m,x-s*4.34,z1,4.84,19.43,yard);
        m.box(x-s*.91,z1,1.84,19.28,.04,1.153,sand);
        m.rect(x-s*.91,z1,1.84,19.28,1.153);
        floor(m,x-s*.91,z1,1.73,18.95,1.192,turf,0);
      }
    }
    const z=first+52.65;
    garden(m,x+s*17.15,z,6.42,125.28,1.02);
    garden(m,x-s*4.58,102.96,4.9,18.97,yard);
    garden(m,x-s*4.44,246.05,4.94,25.81,yard);
    garden(m,x+s*7.37,245.93,14.23,25.53,1.02);
    garden(m,s*37,-31.58,32.95,9.92,yard);
    garden(m,s*44.79,-21.3,17.14,10.57,yard);
    garden(m,s*45.53,42.61,17.72,20.27,yard);
    garden(m,s*31.97,46.58,9.04,4.89,yard);
    garden(m,s*12.82,16.73,14.78,11.42,yard);
    studs(m,s*19.84,95.34,258.5,19);
    studs(m,s*12.66,121.34,260.25,18);
    studs(m,s*22.4,-15.21,23.54,5);
    for(const k of [-24.63,36.16,69.64])lamps(m,s*60.18,k);
  }
}

// The open exhibition roofs are light steel trusses on a masonry screen.
// Exhibit blocks are low, generic silhouettes with blank interpretation stands.
function exhibit(m,x,z,n,s){
  const y=1.12,grey=n%2?0x596049:0x565950,cab=0x414a42,shade=0x373933;
  m.frame(x,z,s*PI/2,()=>{
    if(!m.near){
      m.box(0,.24,6.04,3.32,1.2,3.29,grey);
      return;
    }
    m.box(0,0,10.93,8.12,1,1.18,ash);
    m.rect(0,0,11.01,8.16,4.88);
    if(n===0||n===7){
      // Blunt, wing-like airframe and a broad fin.
      m.frame(0,-.28,.11*s,()=>{
        rod(m,[-4.66,2.41,0],[-2.6,2.64,0],.36,1.079,grey,8);
        rod(m,[-2.6,2.64,0],[4.26,2.76,0],1.079,.37,grey,8);
        for(const d of both){
          const points=[[-1.96,.49],[.79,3.59],[2.16,3.76],[.33,.28]];
          prism(m,points.map(([u,v])=>[u,d*v]),2.22,2.42,grey);
          m.beam([-2.1,2.36,.37*d],[-2.09,1.22,.62*d],.142,iron);
        }
        cut(m,[[2.07,2.64],[3.65,4.53],[4.19,4.51],[4.34,2.72]],-.08,.16,grey);
        m.beam([3.42,2.61,0],[3.42,1.21,0],.204,cab);
        cast(m,[[3.36,-1.83,0,1.29,.51],[3.88,-1.92,0,.61,.33]],slate,6);
      });
    }else if(n===3||n===5||n===9){
      for(const d of both){
        const X=d*2.22;
        m.box(X,0,2.34,2.62,1.22,2.71,grey);
        m.box(X,0,1.68,2.22,2.69,3.23,cab);
        m.box(X,-.33,1.56,1.42,3.19,3.64,iron);
        if(n===5)rod(m,[X,3.1,.69],[X+.32,3.53,1.72],.19,.16,iron,5);
      }
    }else{
      // High transport cab, load bed and dark wheel discs.
      m.box(0,0,7.44,2.79,y+.62,y+1.17,cab);
      m.box(-.95,0,5.34,2.76,y+1.16,y+2.07,grey);
      m.box(2.36,0,1.95,2.66,y+1.11,y+2.11,grey);
      m.box(2.26,0,1.72,2.32,y+2.07,y+2.67,0x333c3a);
      m.box(2.26,0,1.98,2.49,y+2.66,y+2.82,grey);
      if(n%2===0)taper(m,-1.29,0,4.16,2.69,y+2.05,3.63,2.43,y+2.92,0x777264);
      for(const u of [-2.65,-1.24,2.53])for(const d of both){
        const p=[u,y+.61,d*1.41];
        rod(m,[u,y+.61,d*.89],p,.547,.547,shade,8);
        for(let i=0;i<8;i++){
          const q=j=>[p[0]+.547*cos(j*PI/4),p[1]+.547*sin(j*PI/4),p[2]];
          m.tri(q(i),q(i+1),p,shade);
        }
      }
    }
    for(const d of both){
      const q=d*4.69;
      m.box(q,3.39,.072,.13,1.18,2.14,iron);
      m.box(q,3.43,1.19,.115,1.88,2.51,slate);
      face(m,q,3.516,1.083,1.928,.51,ivory,plaque);
      m.box(q,3.61,.076,.076,1.18,1.84,granite);
    }
    m.beam([-4.71,1.71,3.61],[4.71,1.71,3.61],.041,slate);
  });
}
function gallery(m,s){
  const east=s>0,x=east?69.22:-66.86,z=east?189.69:183.86;
  const w=east?19.65:19.92,depth=east?187.59:188.26;
  const b=1.02,top=7.57,end=east?284.14:278.52;
  const left=east?57.17:-77.19,right=east?79.19:-55.75;
  terrace(m,left,264.02,right,end,b,sand);
  steps(m,(left+right)/2,end,right-left,2.37,b,yard,5);
  if(!east){
    terrace(m,left,89.58,right,94.64,b,sand);
    m.frame((left+right)/2,89.58,PI,()=>steps(m,0,0,right-left,2.31,b,yard,5));
  }
  m.frame(x,z,east?.00551:.0023,()=>{
    m.box(0,0,w,depth,top-.22,top,slate);
    m.rect(0,0,w,depth,top,top-1.22);
    const back=s*(w/2-1.54);
    solid(m,back,0,.46,depth-3.8,b-.05,5.73,granite);
    for(const d of both){
      const e=d*(w/2-.07);
      m.box(e,0,.22,depth,top-.39,top+.11,stone);
      if(m.near)for(const t of [.52,4.98,6.32])m.box(d*t,0,.152,depth-.08,7.14,7.31,iron);
    }
    const frames=series(-depth/2+2,depth/2-2,13);
    for(let i=0;i<frames.length;i++){
      const t=frames[i];
      for(const d of both){
        if(!m.near&&(d===s||i%2))continue;
        const u=d*(w/2-1.62);
        solid(m,u,t,.69,.71,b-.1,6.43,stone);
        if(!m.near)continue;
        m.box(u,t,.78,.81,1,1.44,ash);
        m.box(u,t,.773,.791,6.13,6.36,granite);
        for(const f of both)m.beam([u,6.39,t],[u+f*1.51,7.34,t],.105,iron,3);
      }
      if(!m.near)continue;
      m.box(0,t,w-.64,.128,6.43,6.556,iron);
      const a=w/16;
      for(let k=-8;k<8;k++){
        const h=k%2?6.46:7.29;
        m.beam([a*k,h,t],[a*(k+1),13.75-h,t],.079,ash,3);
      }
      if(i===0)continue;
      const q=frames[i-1],v=(q+t)/2;
      for(const d of both){
        const e=back+d*.266;
        m.wall([e,b,q],[e,b,t],[e,5.72,q],[e,5.72,t],chalk,TEX.stone,(t-q)/1.52,5);
        m.box(d*4.26,v,.54,3.34,7.01,7.33,slate);
        m.face([d*4.26-.21,6.98,v-1.58],[d*4.26+.21,6.98,v-1.58],[d*4.26+.21,6.98,v+1.58],[d*4.26-.21,6.98,v+1.58],pale,detail,lamp);
      }
    }
    for(let i=0;i<12;i++){
      if(i===3||i===8)continue;
      exhibit(m,s*.83,(frames[i]+frames[i+1])*.5,(i+(east?3:0))%10,s);
    }
    if(!m.near)return;
    for(const q of [-1,1]){
      const r=q*(depth/2-1.36);
      m.beam([-s*(w*.5+.35),b,r],[-s*(w*.5-3.39),top-.19,r],.57,ash);
      m.rect(-s*(w*.5-.32),r,1.66,.63,3.4);
      m.box(0,q*(depth/2-.14),w-.22,.23,7.17,7.58,stone);
    }
  });
}

// The ship is a separate stream. Its pier frame is reused only at the
// three pedestrian joins, matching the 6.78 m absolute walking surface.
const quayAngle=90.475*DEG;
function quayPoint(x,z){
  return [111.35226+x*cos(quayAngle)-z*sin(quayAngle),81.39352+x*sin(quayAngle)+z*cos(quayAngle)];
}
function quayAccess(m){
  m.frame(111.35226,81.39352,quayAngle,()=>{
    terrace(m,-3.928,18,4.89,25.44,bank,stone,1.18,-4.56);
    m.frame(.481,33.4,PI,()=>steps(m,0,0,8.818,7.96,yard,bank,9));
    terrace(m,-3.928,33.4,4.89,47.73,yard,tile,1.29,-1.99);
    for(const s of both){
      const x=.481+s*4.58;
      m.face([x,-1.79,25.38],[x,bank+.38,25.38],[x,yard+.38,33.6],[x,-1.79,33.6],sand);
      m.beam([x,bank+.33,25.41],[x,yard+.33,33.53],.357,stone);
      m.rect(x,29.46,.396,8.26,.58);
    }
    // The curved trellis is open to the bank and the exhibition walk.
    if(!m.near)return;
    // Short roof envelopes give the shoulder camera a leading edge even
    // while looking through the middle of the long trellis towards the river.
    for(const z of series(34.964,46.006,10))m.rect(.481,z,6.72,1.227,4.12,3.23);
    for(const z of series(34.35,46.62,6)){
      for(const s of both)m.box(.481+s*3.36,z,.138,.13,yard,2.84,bronze);
      for(const s of both)m.rect(.481+s*3.36,z,.156,.148,2.84);
      const p=k=>[.481+3.37*sin(k*PI/10),2.78+1.25*cos(k*PI/10),z];
      for(let k=-5;k<5;k++)m.beam(p(k),p(k+1),.095,bronze);
    }
    for(const a of series(-PI/2,PI/2,9))m.box(.481+3.38*sin(a),40.477,.093,12.68,2.74+1.26*cos(a),2.845+1.26*cos(a),bronze);
  });
}
function riverWalk(m,a,b,width=5.14){
  span(m,a,b,d=>{
    terrace(m,-d/2-.013,-width/2,d/2+.013,width/2,bank,tile,1.32,-6.57);
    if(m.near)for(const s of both){
      floor(m,0,s*(width/2-.23),d-.02,.27,bank+.038,ash,0);
      m.face([-d/2,-6.45,s*(width/2+.031)],[d/2,-6.45,s*(width/2+.031)],
        [d/2,bank,s*(width/2+.031)],[-d/2,bank,s*(width/2+.031)],stone,TEX.stone);
    }
  });
}
function quayGrass(m,a,b){
  span(m,a,b,d=>{
    // The green lip drops in small stone-edged tiers towards the water.
    const x=d*.5;
    for(let i=0;i<4;i++){
      const h=bank-.08-i*.16;
      terrace(m,-x,-3.42-.85*i,x,-2.57-.85*i,h,tint(leaf,.88+.039*i),0,-6.63);
    }
    walk(m,0,-6.21,d,.48,bank-.56,ash,-6.48);
    if(m.near){
      m.wall([-x,-6.46,-6.47],[x,-6.46,-6.47],[-x,bank-.61,-6.47],[x,bank-.61,-6.47],stone,TEX.stone,d/2.26,4);
      floor(m,0,-6.203,d,.41,bank-.522,stone,0);
    }
  });
}
function waterStair(m){
  terrace(m,98.35,212.53,101.23,248.82,bank,stone,1.18,-5.04);
  m.frame(101.23,230.675,-PI/2,()=>steps(m,0,0,28.6,2.96,bank,-2.44,7));
  for(const z of [214.41,246.95]){
    walk(m,102.71,z,2.96,3.83,bank,granite,-5.06);
    if(m.near)floor(m,102.71,z,2.96,3.8,bank+.041,stone,1.2);
  }
  m.box(102.61,230.68,3.03,28.62,-6.53,-2.55,ash);
}
function riverside(m){
  const north=[[47.61,-172.81],[74.38,-125.89],[84.93,-105.83],[90,-94.32],
    [91.8,-86.5],[94,-72.61],[95.69,-55.98],[96.76,-33.59],[97.36,9.21],quayPoint(-29.15,14.3)];
  const south=[quayPoint(33.42,14.3),[95.9,212.53],[95.81,248.82],[95.92,334.72],[95.94,368]];
  for(let i=1;i<north.length;i++)riverWalk(m,north[i-1],north[i],i<7?4.08:5.14);
  for(let i=1;i<south.length;i++){
    riverWalk(m,south[i-1],south[i]);
    if(i!==2)quayGrass(m,south[i-1],south[i]);
  }
  quayAccess(m);
  waterStair(m);
  // Access from the eastern flank to the path by the rear facade.
  m.frame(47.61,-172.81,(-25.02)*DEG,()=>{
    m.frame(-7.28,0,-PI/2,()=>steps(m,0,0,3.84,7.27,-.22,bank,7));
    terrace(m,-10.87,-1.92,-7.28,1.92,-.22,stone,1.12,-2.42);
  });
  m.frame(0,-49.11,0,()=>{
    terrace(m,63.81,-2.5,73.62,2.5,yard,stone,1.45,-2.76);
    m.frame(73.62,0,-PI/2,()=>steps(m,0,0,5,10.61,yard,bank,9));
    terrace(m,84.23,-2.5,94.95,2.5,bank,stone,1.33,-3.68);
  });
}

// Separate the deciduous crown stream from the branches. Wind-like
// curtains are modelled, so the Pothong is still visible through them.
function willow(m,x,z,b,h,seed){
  const bark=0x67523c,tilt=.36*sin(seed*2.14),r=h*.024;
  const colour=tint(seed%2?0x658443:0x6f8d47,.911+.13*cos(seed));
  m.rect(x,z,r*2.35,r*2.35,b+h*.39);
  m.frame(x,z,seed*2.094,()=>{
    if(!m.near){
      m.foliage(()=>{
        const p=i=>[.39+h*.396*cos(i*TAU/6),b+h*(.64+.098*sin(i)),h*.381*sin(i*TAU/6)];
        for(let i=0;i<6;i++){
          m.tri(p(i),p(i+1),[.19,b+h,tilt],colour);
          m.tri(p(i+1),p(i),[.73,b+h*.217,0],tint(colour,.8));
        }
      });
      return;
    }
    const root=[0,b-.87,0],knot=[tilt,b+h*.34,-.22];
    rod(m,root,knot,r*1.37,r*.94,bark,5);
    for(let i=0;i<4;i++){
      const angle=i*TAU/4+.47*sin(seed+i),u=cos(angle),v=sin(angle);
      const p=[tilt+h*u*.113,b+h*(.51+.073*cos(i+seed)),h*v*.12];
      const q=[tilt+h*u*.164,b+h*(.706+.052*sin(seed+i)),h*v*.185];
      rod(m,knot,p,r*.674,r*.384,bark,4);
      rod(m,p,q,r*.414,r*.17,bark,3);
      m.foliage(()=>{
        const c=tint(colour,.97+.107*sin(i*3+seed));
        const cy=q[1],cx=q[0],cz=q[2],w=h*(.206+.018*cos(seed+i));
        cast(m,[[cy-h*.32,cx+.5*u,cz+.5*v,w*.57,w*.56],[cy-h*.044,cx,cz,w,w*.91],
          [cy+h*.154,cx-.16*u,cz-.1*v,w*.73,w*.74],[cy+h*.217,cx-.37*u,cz-.38*v,w*.21,w*.23]],c,5,.35,true);
        // Long narrow hanging shoots fall to uneven tips below the crown.
        for(let j=0;j<5;j++){
          const a=angle+(j-2)*.638,s=sin(a),t=cos(a),D=h*(.314+.196*(.5+.5*cos(seed*3+j*6.9+i)));
          const end=[cx+w*1.134*t,cy-D,cz+w*1.06*s];
          const point=(dist,y,k)=>[cx+w*(dist*t-k*s),y,cz+w*(dist*s+k*t)];
          const upper=k=>point(.63,cy+h*.114,k),lower=k=>point(1.03,cy-h*.135,k);
          const shade=tint(c,.89+.096*cos(a*4.71));
          m.face(upper(-.32),upper(.29),lower(.21),lower(-.29),shade);
          m.tri(lower(-.29),lower(.21),end,tint(shade,.942));
        }
      });
    }
  });
}
function canopy(m,x,z,b,h,key,needle=false){
  const radius=h*.021,c=tint(needle?0x36573c:0x446338,1+.14*sin(key*1.64));
  m.rect(x,z,2.5*radius,2.5*radius,b+h*.49);
  if(m.near)rod(m,[x,b-1.54,z],[x+.132,b+h*.61,z-.07],radius*1.31,radius*.57,0x604939,5);
  if(needle){
    const radius=h*.139;
    if(!m.near){
      m.ring(x,z,radius,radius,b+h*.296,.184,.184,b+h,c,4,null);
      return;
    }
    for(let k=0;k<3;k++){
      const y=b+h*(.19+.211*k),r=radius*(1.19-.197*k);
      m.ring(x,z,r,r*.95,y,.133,.124,y+h*.391,tint(c,.9+.072*k),6,null);
    }
  }else{
    if(m.near)for(let i=0;i<3;i++){
      const a=i*2.09+.05*key;
      rod(m,[x,b+h*.26,z],[x+h*.201*cos(a),b+h*.59,z+h*.194*sin(a)],radius*.59,radius*.137,0x604939,3);
    }
    m.foliage(()=>{
      const n=m.near?4:1;
      for(let i=0;i<n;i++){
        const a=i*TAU/n+.054*key,dx=x+(m.near?h*.181*cos(a):0),dz=z+(m.near?h*.188*sin(a):0);
        const q=b+h*(.91+.087*sin(i+key)),r=h*(m.near?.231:.391);
        cast(m,[[q-.57*h,dx,dz,r*.61,r*.67],[q-.24*h,dx+.12,dz-.14,r,r],[q,dx-.31,dz,r*.28,r*.46]],
          tint(c,.93+.1*sin(i+key)),m.near?5:4,.231,m.near);
      }
    });
  }
}
function shrub(m,x,z,b,h,key){
  if(!m.near)return;
  const c=tint(0x51733a,1+.12*sin(key)),r=h*(.8+.17*cos(key));
  m.ring(x,z,r*.64,r*.64,b-.075,r,r,b+h*.51,c,5,null);
  m.ring(x,z,r,r,b+h*.51,r*.56,r*.56,b+h,tint(c,1.12),5);
  if(h>.53)m.rect(x,z,r*1.63,r*1.63,b+h);
}
function greenBank(m){
  // The second line of lower willows stands on the river side of the path.
  for(const [a,b,n] of [[122.58,206.14,9],[253.71,363.72,11]]){
    for(const [i,z] of series(a,b,n).entries()){
      const x=100.56+.37*cos(i*5);
      willow(m,x,z,bank-.31,4.39+1.4*(1+.44*sin(i*3.27)),i+round(a));
    }
  }
  for(const [a,b,n] of [[-39.89,44.38,7],[121.76,205.62,7],[252.16,361.49,10]]){
    for(const [i,z] of series(a,b,n).entries()){
      const x=88.74+1.44*cos(i+1.21),h=9.43+1.63*sin(i*2.88+a);
      willow(m,x,z,-.79,h,round(a)+i);
    }
  }
  // Low hedge and paired globe lamps on the upper side.
  for(const [a,b,n] of [[-32.19,44.48,6],[121.35,210.49,8],[250.17,363.5,8]]){
    for(const [i,z] of series(a,b,n).entries()){
      lamps(m,92.52,z,bank+.18,true);
      if(i){
        const d=(b-a)/(n-1);
        m.box(91.93,z-d/2,.83,d-.67,bank-.39,bank+.79,pine);
        m.rect(91.93,z-d/2,.83,d-.67,bank+.79);
      }
    }
  }
  for(const z of [217.38,225.78,234.17,242.57])lamps(m,92.5,z,bank+.18,true);
  // The exposed slope behind the gallery rises to the masonry screen.
  for(let i=0;i<12;i++){
    const x=79.19+i*.687;
    terrace(m,x,95.78,x+.687,283.93,.886-i*.159,tint(leaf,.91+.033*cos(i)),0,-2.36);
  }
  terrace(m,87.434,118.1,93.14,284.11,-1.081,leaf,0,-2.52);
  terrace(m,85.74,-41.7,93.31,45.52,-.746,leaf,0,-2.13);
  terrace(m,82.19,284.11,93.14,327.02,-.62,turf,0,-2.19);
  terrace(m,85.78,327.02,93.14,364.74,-.988,turf,0,-2.19);
}
function plantings(m){
  greenBank(m);
  for(const s of both){
    const first=s<0?-70.54:72.54;
    terrace(m,s<0?-77.4:63.81,-35.17,s<0?-63.43:77.33,75.69,yard-.019,turf,0,-1.76);
    for(const [i,z] of series(-30.61,72.2,13).entries()){
      const x=first+s*3.18*sin(2.18*i);
      canopy(m,x,z,.16,13.8+3.68*cos(i),i+(s>0?2:0),i%3!==2);
      if(i%3===0)willow(m,s*64.41,z-1.46,.12,7.97+sin(i),i+13);
    }
    const X=s<0?-59.41:57.94;
    terrace(m,X-(s<0?17.13:20.17),286.62,X+20.17,326.66,s<0?.127:.052,leaf,0,-1.88);
    for(let i=0;i<13;i++){
      const x=X+15.37*sin(i*2.52+.8),z=288.71+i*2.67;
      canopy(m,x,z,.031,8.43+5.9*abs(sin(3.75*i+2.34)),i*3,i%5===0);
    }
    for(let k=0;k<10;k++)shrub(m,s*41.31,284.41+3.97*k,-.013,.92+.41*sin(k),k+3);
    for(let k=0;k<5;k++)lamps(m,s*33.39,271.97+11.63*k,yard);
    for(let j=0;j<7;j++){
      const z=116.97+19.76*j;
      shrub(m,s>0?44.73:-45.41,z,1.18,1.06+.19*sin(j),j);
      lamps(m,s*52.13,z,1.02);
    }
  }
}

// The open ground below the enclosed gallery is a second bridge. Two
// parallel walks flank three planted beds. The riverside path crosses
// beneath the third bed, so only this middle strip needs a landable loft.
function bridgeGardens(m){
  const upper=1.28,lower=-1.36,approach=-.08;
  const frame=Math.atan2(-84.03,67.45);
  m.frame(16.12,-213.74,frame,()=>{
    const a=18.89,b=72.16,left=-23.18,right=24.28;
    const deck=(u,v,w,d,h,col,base=h-.53)=>{
      walk(m,u,v,w,d,h,col,base);
      if(m.near)floor(m,u,v,w,d,h+.041,col,1.25);
    };
    // Three strips have the same finish and elevation. The lower towpath
    // follows the mapped oblique crossing rather than the grid of columns.
    const soffit=.932;
    const x1=50.91,x2=66.35;
    deck((a+x1)/2,.55,x1-a,right-left,upper,stone,soffit);
    deck((x2+b)/2,.55,b-x2,right-left,upper,stone,soffit);
    m.box((x1+x2)/2,.55,x2-x1,right-left,soffit,upper,stone);
    m.loft((x1+x2)/2,.55,x2-x1+.032,right-left,upper,soffit);
    if(m.near){
      floor(m,(x1+x2)/2,.55,x2-x1,right-left,upper+.041,stone,1.25);
      for(let j=0;j<38;j++){
        const t=(right-left)/38;
        m.rect((x1+x2)/2,left+t*(j+.5),x2-x1,t,upper,soffit-.28);
      }
    }
    span(m,[54.03,26.65],[63.51,-25.61],w=>{
      deck(0,0,w,3.94,lower,tile,-5.54);
      for(const s of both){
        m.box(0,s*2.04,w,.174,lower-.13,lower+.131,ash);
        m.rect(0,s*2.04,w,.174,lower+.131);
        if(!m.near)continue;
        for(const x of series(-21,21,8))m.face([x-.41,.885,s*1.24],[x+.41,.885,s*1.24],
          [x+.41,.885,s*1.52],[x-.41,.885,s*1.52],pale,detail,lamp);
      }
    });
    // Short paved flights join the different bank levels. The widened
    // landing on the downstream side follows the skew of the embankment.
    const flights=(x,v,d,zmin,zmax,from=upper,to=approach,n=8)=>{
      m.frame(x,(zmin+zmax)/2,v*PI/2,()=>steps(m,0,0,zmax-zmin,d,from,to,n));
    };
    for(const [p,q] of [[left,-5.13],[5.13,right]]){
      flights(a,1,4.83,p,q);
      flights(b,-1,4.83,p,Math.min(q,16.6));
    }
    // Capped end abutments under the enclosed walkway carry the two flights.
    for(const x of [a-2.41,b+2.41])solid(m,x,0,4.84,10.26,-3.19,upper+.53,ash);
    deck(11.175,-8.14,5.77,30.08,approach,tile);
    deck(8.795,15.59,10.53,17.38,approach,tile);
    deck(-.407,20.67,7.874,12.03,approach,tile);
    deck(87.18,-16.57,20.38,11.44,approach,tile);
    deck(81.03,-7.99,8.08,5.72,approach,tile);
    deck(80.17,10.865,6.36,11.47,approach,tile);
    deck(5.91,3.44,4.76,6.92,approach,tile);
    deck(1.71,10.777,3.64,7.755,approach,tile);
    // The western sidewalk circles the drum. The eastern sidewalk leads
    // to the south-facing entrance of the opposite rotunda.
    pathStrip(m,[[10.3,-13.38],[6.84,-14.16],[-4.05,-18.98],[-10.72,-25.14]],-.063,4.7);
    pathStrip(m,[[95.44,-12.48],[107.36,-12.89],[114.11,-15.14]],-.16,5.62);
    pathStrip(m,[[79.46,14.23],[85.41,16.74],[91.82,20.67],[99.72,28.11],[103.01,31.62]],-.131,5.4);
    flights(104.12,-1,4.38,28.79,34.41,-.126,-.65,4);
    pathStrip(m,[[109.48,31.6],[117.94,32.18],[123.97,34.12],[129.36,34.02],[129.89,30.24]],-.612,5.59);
    // Lower granite fascia and the reddish ribbons alongside the paving.
    for(const v of [left,right]){
      const s=Math.sign(v);
      m.box((a+b)/2,v,b-a,.53,.61,1.36,ash);
      m.rect((a+b)/2,v,b-a,.53,1.36,.59);
      if(m.near){
        floor(m,(a+b)/2,v-s*2.29,b-a,.71,upper+.075,0xb67a63,0);
        floor(m,(a+b)/2,v-s*2.89,b-a,.19,upper+.075,sand,0);
      }
      for(const [p,q] of [[a,32.58],[35.04,48.42],[51.17,64.86],[67.19,b]]){
        const x=(p+q)/2,z=v-s*.94,w=q-p;
        m.box(x,z,w,1.72,upper,upper+.57,stone);
        m.rect(x,z,w,1.72,upper+.67,upper-.07);
        m.box(x,z,w-.25,1.49,upper+.55,upper+.71,leaf);
        if(m.near)flowers(m,x,z,w-.27,1.31,upper+.704,Math.ceil(w/.48),Math.round(p));
      }
      for(const x of [33.69,49.72,66.04]){
        const z=v-s*.93;
        // Lamps over the covered path have no contact with the lower walk.
        if(x>51&&x<66.35){
          if(m.near){
            post(m,x,z,.11,upper,upper+3.52,iron,false,5);
            m.rect(x,z,.27,.27,upper+3.61,upper);
            bead(m,x,z,upper+3.69,.284);
          }
        }else lamps(m,x,z,upper,true);
      }
    }
    // Mapped lawns sit under the three pairs of columns. Keep the lower
    // collision limit explicit, including for every plinth above the path.
    for(const [u,w] of [[26.64,12.21],[45.11,12.59],[63.12,12.79]]){
      m.box(u,.57,w,15.04,upper+.019,upper+.42,sand);
      m.rect(u,.57,w,15.04,upper+.753,upper);
      m.box(u,.57,w-.35,14.62,upper+.39,upper+.61,leaf);
      if(!m.near)continue;
      for(const s of both){
        const v=.57+s*7.41;
        m.box(u,v,w+.039,.35,upper+.37,upper+.53,ivory);
        for(const x of series(u-w/2+.61,u+w/2-.61,6)){
          const r=.47+.07*cos(x);
          m.ring(x,v-s*.92,r,r,upper+.57,r*.82,r*.81,upper+1.11,pine,5);
        }
      }
    }
  });
}

// Paved bends follow the mapped path outside the curved museum facade.
// Each strip extends slightly past the next joint to meet it at both curbs.
function pathStrip(m,points,level,width){
  for(let i=1;i<points.length;i++)span(m,points[i-1],points[i],d=>{
    const y=level+(i%2?.036:0),w=d+2.47;
    terrace(m,-w/2,-width/2,w/2,width/2,y,tile,1.26,y-2.43);
    if(m.near)for(const s of both)floor(m,0,s*(width*.5-.29),d-.09,.317,y+.047,stone,0);
  });
}
function rearWalk(m){
  pathStrip(m,[[32.6,-198.3],[33.7,-192.5],[31.6,-181.5],[31.2,-166.8]],-.081,6.46);
  pathStrip(m,[[31.2,-166.8],[34.7,-149.6],[42.1,-131.3],[56.8,-110.1],[65.7,-101.6],
    [72.3,-92.1],[75.6,-81.7],[70.8,-63.1],[63.5,-52.3],[62.3,-49.11]],.097,6.56);
  pathStrip(m,[[31.2,-166.8],[38.65,-168.69]],-.117,4.75);
  // The sloping lawn photographed from the gallery bridge runs down to the
  // bank. The upper verge follows the walking path around the eastern arc.
  const points=[[31.2,-166.8],[34.7,-149.6],[42.1,-131.3],[56.8,-110.1],[65.7,-101.6],
    [72.3,-92.1],[75.6,-81.7]];
  for(let j=1;j<points.length;j++)span(m,points[j-1],points[j],d=>{
    const y=j%2?.014:-.034;
    terrace(m,-d/2,-7.09,d/2,-3.32,y,turf,0,-1.84);
    if(!m.near)return;
    const n=Math.ceil(d/5.21);
    for(let k=0;k<n;k++)shrub(m,-d/2+(k+.5)*d/n,-4.08,y,.53+.124*sin(k),j+k);
    lamps(m,-d*.18,-5.69,y);
  });
  for(const [j,[x,z,y]] of [[41,-161,-.91],[44,-149,-.92],[49,-134,-.19],
    [63,-119,-.71],[71,-108,-.98],[78,-96,-1.27],[84,-79,-1.4],[83,-62,-1.26]].entries()){
    canopy(m,x,z,y,5.61+1.43*sin(j+.12),j+3,j%3===0);
  }
}
