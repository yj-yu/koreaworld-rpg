// Two Pothong riverside exteriors, surveyed in different local frames.
// The former circus is shown after conversion to an orchestra theatre.
import { ShapeUtils, Vector2 } from 'three';
import { PI, TAU, DEG, sin, cos, tint, TEX } from './model-kit.mjs';

const sides=[-1,1], white=0xffffff, alabaster=0xece9dd, ivory=0xe9e3da;
const taupe=0xbba28e, brownStone=0x927362, granite=0x989793, pewter=0x777a78, bronze=0x695144;
const trim=0x42362f, ink=0x282929, rose=0xd59289, red=0xb64d5c, gilt=0xd2a550;
const lime=0x718449, grass=0x607b43, darkLeaf=0x395837, steel=0xaab6bc;

function crop(cell,x,y,w,h) {
  const p=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return {cell,uv:[p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)]};
}
const stand=(...dims)=>crop(TEX.tower,...dims);
const hall=(...dims)=>crop(TEX.station,...dims);
function quad(m,a,b,c,d,paint,color=white) {
  if(typeof paint==='number')m.face(a,b,c,d,paint);
  else m.face(a,b,c,d,color,paint.cell,paint.uv);
}
const face=(m,x,z,w,y,h,paint,c)=>{
  const a=x-w/2,b=x+w/2;
  quad(m,[a,y,z],[b,y,z],[b,h,z],[a,h,z],paint,c);
};
const xy=(p,y)=>[p[0],y,p[1]];
function span(m,[x,z],[u,v],draw) {
  m.frame((x+u)*.5,(z+v)*.5,Math.atan2(v-z,u-x),()=>draw(Math.hypot(u-x,v-z)));
}
function contour(m,pts,y,c,down=false){
  const loop=pts.map(([x,z])=>new Vector2(x,z));
  for(const t of ShapeUtils.triangulateShape(loop,[])) {
    const [a,b,d]=down?t:t.reverse();
    m.tri(xy(pts[a],y),xy(pts[b],y),xy(pts[d],y),c);
  }
}
function slab(m,x,z,w,d,top,b,c,texture=TEX.paving) {
  const a=x-w/2,h=x+w/2,u=z+d/2,v=z-d/2;
  const pts=[[a,top,u],[h,top,u],[h,top,v],[a,top,v]];
  if(m.near && texture===asphalt){
    for(let i=0;i<6;i++)for(let j=0;j<9;j++){
      const p=(i,j)=>[a+w*i/6,top,u-d*j/9];
      quad(m,p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),texture,(i*7+j)%5===0?0xfbfaf7:white);
    }
  }else m.wall(pts[0],pts[1],pts[3],pts[2],c,m.near?texture:0,w/1.44,d/1.22);
  for(let i=0;i<4;i++){
    const l=pts[i],r=pts[(i+1)%4];
    m.face([l[0],b,l[2]],[r[0],b,r[2]],r,l,tint(c,.78));
  }
  m.tread(x,z,w,d,top);
}
function steps(m,x,z,w,count,dy,d,top,c){
  for(let i=0;i<count;i++) {
    const y=top-(i+1)*dy;
    slab(m,x,z+(i+.5)*d,w,d,y,y-dy-.11,c,TEX.stone);
    if(m.near)face(m,x,z+(i+1)*d+.037,w,y-.06,y,ivory);
  }
}
// Low stone cheeks keep the sides of the entrance steps distinct from
// the open edge of the landing. The lowest riser stays clear at each end.
function cheek(m,x,z,side) {
  const a=x-.093,b=x+.093,s=z+.396,t=z+1.044;
  m.rect(x,z+.724,.186,.654,.628);
  m.face([a,.56,s],[b,.56,s],[b,.31,t],[a,.31,t],alabaster);
  for(const u of [a,b])m.face([u,-.18,s],[u,-.18,t],[u,.31,t],[u,.56,s],side);
  face(m,x,t,.186,-.18,.31,granite);
}
function pier(m,x,z,w,d,t,c){
  m.box(x,z,w,d,-.43,t,c);
  m.rect(x,z,w,d,t);
}
function rail(m,a,b,r,c) { m.beam(a,b,r,c,4); }
function ringWall(m,x,z,r,y,r2,h,p,n) {
  for(let i=0;i<n;i++){
    const a=TAU*i/n,b=TAU*(i+1)/n;
    const point=(a,r,y)=>[x+r*sin(a),y,z+r*cos(a)];
    quad(m,point(a,r,y),point(b,r,y),point(b,r2,h),point(a,r2,h),p);
  }
}
function orb(m,x,y,z,r,p,n=8) {
  if(!m.near) {
    const p0=xy([x,z],y-r),p1=xy([x,z],y+r);
    const rim=i=>[x+r*cos(PI*i/2),y,z+r*sin(PI*i/2)];
    for(let i=0;i<4;i++){
      m.tri(p0,rim(i),rim(i+1),white,p.cell,p.uv);
      m.tri(p1,rim(i+1),rim(i),white,p.cell,p.uv);
    }
    return;
  }
  const q=r*.71;
  for(const [a,b,c,d] of [[.36*r,-r,r,-q*.48],[r,-q*.48,r,q*.48],[r,q*.48,.36*r,r]])
    ringWall(m,x,z,a,y+b,c,y+d,p,n);
  for(const side of sides)for(let i=0;i<n;i++){
    const at=k=>[x+.36*r*sin(TAU*k/n),y+side*r,z+.36*r*cos(TAU*k/n)];
    const patch=typeof p==='number'?null:p;
    m.tri([x,y+side*r,z],at(i),at(i+1),patch?white:p,patch?.cell,patch?.uv);
  }
}
function hedge(m,x,z,r,base,c) {
  const n=m.near?7:5;
  m.ring(x,z,r*.64,r*.64,base-.23,r,r,base+r*.44,tint(c,.86),n,null);
  m.ring(x,z,r,r,base+r*.44,r*.58,r*.58,base+r*.99,c,n,null);
  for(let i=0;i<n;i++){
    const pt=k=>[x+r*.58*cos(TAU*k/n),base+r*.99,z+r*.58*sin(TAU*k/n)];
    m.tri([x,base+r*1.14,z],pt(i+1),pt(i),tint(c,1.16));
  }
}

// w115568778. The two harmonic components retain the small shear between
// the map grid and the game projection. All 73 pier centres are fitted.
function circle(i,r=33.89){
  const t=i*TAU/73,u=sin(t)*r/33.89,v=cos(t)*r/33.89;
  return [.964+33.934*u+.062*v,-2.297+.728*u+33.836*v];
}
const asphalt=hall(30,166,65,45);
const bandTex=hall(110,73,83,29),crowns=hall(200,73,52,29),teeth=hall(31,221,65.6,28);
const pillars=hall(83,5,18,150),reveals=hall(4,167,18,82),baseLit=hall(179,184,27,66);
const doorTex=hall(110,111,43,64),galleryTex=hall(211,5,40,58),entryTex=hall(166,5,38,58);
const rearTex=hall(109,183,62,67);
const [hot,wash,rim,shade,glint,globe]=Array.from({length:6},(_,i)=>hall(218+i%2*20,186+Math.floor(i/2)*24,8,12));
function roundBand(m,n,y,h,r,d,p) {
  for(let j=0;j<n;j++){
    const i=73*j/n,k=73*(j+1)/n;
    quad(m,xy(circle(i,r),y),xy(circle(k,r),y),xy(circle(k,d),h),xy(circle(i,d),h),p);
  }
}
function lathe(m,n,start,sections){
  let [y,r]=start;
  for(const [h,d,p] of sections){
    roundBand(m,n,y,h,r,d,p);
    y=h;r=d;
  }
}
function reveal(m,x,z,w,d,y,h,p,edge) {
  face(m,x,z,w,y,h,p);
  for(const a of sides) {
    const u=x+a*w*.5;
    quad(m,[u,y,z],[u,y,z-d],[u,h,z-d],[u,h,z],edge);
  }
}
function arch(m,x,z,r,w,y,height,depth,stone,shade,n=8) {
  const at=(i,t,d)=>[x+(r-t)*cos(PI*i/n),y+(height-t)*sin(PI*i/n),z-d];
  for(let i=0;i<n;i++){
    const j=i+1;
    quad(m,at(i,w,0),at(i,0,0),at(j,0,0),at(j,w,0),stone);
    quad(m,at(j,w,0),at(j,w,depth),at(i,w,depth),at(i,w,0),shade);
    quad(m,at(i,0,0),at(i,0,depth),at(j,0,depth),at(j,0,0),shade);
  }
}
function orchestraDoor(m,wall,top) {
  face(m,0,wall+.026,2.33,top,top+3.56,trim);
  face(m,0,wall+.06,2.16,top+.04,top+3.32,doorTex);
  if(!m.near)return;
  for(const s of sides) {
    m.box(s*1.14,wall+.12,.124,.21,top,top+3.45,bronze);
    m.box(s*.132,wall+.198,.073,.092,top+1.02,top+1.68,gilt);
    m.box(s*.132,wall+.136,.073,.159,top+1.012,top+1.09,bronze);
    m.box(s*.132,wall+.136,.073,.159,top+1.59,top+1.67,bronze);
  }
  m.box(0,wall+.12,2.45,.244,top+3.43,top+3.56,bronze);
  m.box(0,wall+.102,.051,.101,top,top+3.43,bronze);
  m.box(0,wall+.104,2.17,.056,top+.08,top+.184,gilt);
}
function arcade(m) {
  const n=73;
  m.block(Array.from({length:n},(_,i)=>circle(i,34.23)),15);
  const near=m.near;
  lathe(m,n,[-.84,34.27],near?[
    [.45,34.27,pewter],[.57,34.3,baseLit],[.64,34.3,rim],[.64,33.5,granite]
  ]:[[.64,34.23,granite]]);
  for(let j=0;j<n;j++){
    const i=j>36?j-73:j,k=Math.abs(i);
    const door=i>=-1&&i<=1 || i===-19||i===-18;
    const divided=k>5 && k!==10 && k!==11 && k!==21 && (k<27||k>29);
    const x=divided?43:4;
    const full=hall(x,4,34,154);
    const point=(a,r,y)=>xy(circle(a,r),y);
    if(!near) {
      quad(m,point(i,34.05,.64),point(i+1,34.05,.64),point(i+1,34.05,12.5),point(i,34.05,12.5),full);
      if(door)span(m,circle(i,34.05),circle(i+1,34.05),()=>orchestraDoor(m,0,.64));
      continue;
    }
    const bands=[[.64,10.06,33.6,35.6,122.4],[10.06,12.5,34.16,4,31.6]];
    for(const [y,h,r,a,d] of bands) {
      const vx=i%3===0?0xd6dadd:k%4===2?0xf0ede7:white;
      quad(m,point(i,r,y),point(i+1,r,y),point(i+1,r,h),point(i,r,h),hall(k%3===0?x+34:x,a,k%3===0?-34:34,d),vx);
    }
    span(m,circle(i,33.6),circle(i+1,33.6),w=>{
      if(door)orchestraDoor(m,0,.64);
      else {
        face(m,0,.064,w-.46,1.21,1.31,bronze);
        if(divided) {
          face(m,0,.076,w-.38,4.61,4.83,rim);
          face(m,0,.072,w-.38,6.12,6.25,rim);
        } else {
          face(m,0,.063,w-.62,5.71,5.77,trim);
        }
      }
      for(const s of sides)face(m,s*(w*.5-.402),.055,.06,1.28,9.63,bronze);
      face(m,0,.079,w-.41,9.51,9.66,rim);
    });
    span(m,circle(i,34.16),circle(i+1,34.16),w=>{
      arch(m,0,.206,w*.487,.194,10.06,1.53,.23,wash,shade);
      quad(m,[-.12,11.39,.276],[.12,11.39,.276],[.198,11.826,.276],[-.198,11.826,.276],hot);
      face(m,0,.032,1.75,10.06,11.184,hall(110,29,47,24));
    });
    const [a,b]=circle(i);
    m.frame(a,b,-TAU*i/n,()=>{
      reveal(m,0,.416,.76,.81,.64,.92,hot,baseLit);
      face(m,0,.452,.28,.656,.755,globe);
      reveal(m,0,.338,.642,.708,.92,9.78,pillars,reveals);
      reveal(m,0,.416,.72,.797,9.78,9.95,rim,shade);
      reveal(m,0,.523,.77,.89,9.95,10.11,wash,rim);
      quad(m,[-.38,.92,.414],[.38,.92,.414],[.38,.92,.273],[-.38,.92,.273],wash);
      if(k<6||k===18||k===19) {
        m.box(0,.417,.197,.14,2.15,2.87,bronze);
        face(m,0,.521,.159,2.23,2.79,shade);
        m.rect(0,.398,.216,.29,2.87);
      }
    });
  }
  if(near){
    roundBand(m,n,10.06,10.06,33.6,34.16,shade);
    lathe(m,n,[12.5,34.16],[
      [12.62,34.82,rim],[12.86,34.86,teeth],[12.98,35.26,wash],
      [13.11,35.26,shade],[13.19,35.08,rim],[14.47,35.08,taupe],
      [14.62,35.3,teeth],[14.82,35.3,rim],[14.92,35.15,alabaster],[15,35.15,red]
    ]);
    for(let j=0;j<n;j++){
      span(m,circle(j,35.08),circle(j+1,35.08),w=>{
        // Cast dentils under the cornice overhang catch the uplights.
        for(let k=0;k<4;k++){
          const x=w*(k-1.5)/4;
          reveal(m,x,.109,.252,.364,12.58,12.793,wash,shade);
          quad(m,[x-.126,12.58,.109],[x+.126,12.58,.109],
            [x+.126,12.58,-.255],[x-.126,12.58,-.255],rim);
        }
        face(m,0,.052,w*.81,13.37,14.29,bandTex);
        face(m,0,.033,w*.864,13.29,14.36,brownStone);
      });
    }
  }else{
    lathe(m,n,[12.5,34.05],[[12.99,35.26,wash],[14.6,35.26,bandTex],[15,35.26,rim]]);
  }
  roundBand(m,n,15,15,near?35.15:35.26,25.6,0xa65056);
}
function lantern(m) {
  const near=m.near;
  const n=near?78:40;
  lathe(m,n,[14.92,25.94],near?[
    [15.78,25.94,rose],[16,26.14,ivory],[18.48,26.14,crowns],
    [18.7,26.34,wash],[18.92,26.32,taupe],[19.08,27.32,rim],
    [19.32,27.32,wash],[19.67,27.14,taupe],[19.91,27.3,rim],[20,27.3,red]
  ]:[[18.87,26.1,crowns],[19.12,27.31,wash],[20,27.31,taupe]]);
  roundBand(m,n,20,20,27.3,24.92,red);
  // The flat red side decks interrupt the shallow arches of the drum.
  for(const [x,z,a,w,d] of [[-27.3,3.4,-.212,6.76,7.18],[29.47,2.27,.153,6.09,6.78]]) {
    m.frame(x,z,a,()=>{
      m.box(0,0,w,d,14.86,18.58,taupe);
      m.box(0,0,w+.24,d+.16,18.58,19,alabaster,0,3,3,red);
      if(near){
        m.box(0,0,w+.084,d+.074,15.28,15.396,brownStone);
        m.box(0,0,w+.149,d+.11,18.46,18.59,bronze);
        m.box(0,0,w+.306,d+.213,18.93,19.057,0x9c3b43);
      }
    });
  }
  // A spherical segment keeps the crown shallow. Each radial strip has
  // horizontal metal joints and its own standing seam.
  const radius=25.16,crown=5.56,dy=11.5;
  const r=(radius**2-crown**2+dy**2)/(2*dy),start=Math.asin(radius/r),end=Math.asin(crown/r);
  const count=near?10:4,divs=near?88:40;
  const at=t=>[20+r*(cos(start+(end-start)*t)-cos(start)),r*sin(start+(end-start)*t)];
  for(let j=0;j<count;j++) {
    const [y,b]=at(j/count),[h,d]=at((j+1)/count);
    roundBand(m,divs,y,h,b,d,hall(203,110+65*(count-j-1)/count,48,65/count));
  }
  if(near)for(let j=0;j<22;j++) {
    const edge=(k,s)=>{
      const [y,a]=at(k/count);
      return xy(circle(73*(j/22+s*.0014),a+.038),y+.043);
    };
    for(let k=0;k<count;k++)m.face(edge(k,0),edge(k,1),edge(k+1,1),edge(k+1,0),0x933744);
  }
  lathe(m,near?36:12,[31.5,crown],near?[
    [32.04,5.56,0x8b3840],[32.16,5.75,red],[32.64,4.67,0xda6a75],
    [33,2.38,red],[33.34,2.38,glint],[33.34,1.89,glint],
    [33.66,1.89,glint],[33.66,1.37,glint],[34,1.37,glint],[34.18,.14,globe]
  ]:[[32.1,crown,red],[33,2.38,red],[34,.14,glint]]);
  // A ribbon winds around the gilded staff. Its silhouette differs
  // between the street to the west and the main approach.
  m.frame(1.04,-2.13,0,()=>{
    ringWall(m,0,0,.125,33.9,.055,38,glint,near?8:5);
    orb(m,0,35.65,0,.424,glint,near?14:7);
    if(near)ringWall(m,0,0,.097,35.207,.446,35.631,0x9b4531,14);
    const N=near?48:21;
    const p=(j,v)=>{
      const t=j/N,a=TAU*(1.6*t-.28),u=.21+.75*sin(PI*t)**.86+(v-.5)*.12;
      return [u*sin(a),34.02+t*3.14+(.145+.15*(1-t))*(v-.5),u*cos(a)];
    };
    for(let j=0;j<N;j++)quad(m,p(j,0),p(j+1,0),p(j+1,1),p(j,1),j%6<3?glint:globe);
  });
}
function lobbyPost(m,x,z,sign) {
  pier(m,x,z,3.33,1.3,5.53,0xd6d3cb);
  const a=z+.664;
  m.rect(x,a+.14,.95,.53,3.26);
  face(m,x,a,3.3,.86,5.13,hall(160,111,35,63));
  face(m,x,a+.04,1.29,.84,3.02,entryTex);
  if(!m.near){
    face(m,x,a+.09,1.78,.78,4.13,galleryTex);
    return;
  }
  m.box(x,z,3.48,1.49,.65,.86,ivory);
  m.box(x,z,3.58,1.51,5.03,5.49,alabaster);
  m.box(x,z,3.6,1.6,4.98,5.08,ivory);
  face(m,x,a+.176,3.46,4.94,5.08,hot);
  arch(m,x,a+.13,.782,.127,3.04,.85,.12,hot,rim,12);
  for(const side of sides) {
    m.box(x+side*.715,a+.065,.133,.156,.83,3.06,alabaster);
    face(m,x+side*.715,a+.155,.133,.83,3.07,wash);
  }
  for(let j=0;j<11;j++) {
    const r=.667;
    const pt=k=>[x+r*cos(PI*k/11),3.023+.744*sin(PI*k/11),a+.042];
    m.tri([x,3.016,a+.042],pt(j),pt(j+1),white,entryTex.cell,entryTex.uv);
  }
  orb(m,x-.054*sign,2.064,a+.16,.21,0x843429,9);
  for(let i=0;i<3;i++){
    const points=[];
    for(let j=0;j<=10;j++){
      const t=j/10,u=.446*sin((1.82*t-.269)*PI)*(.86-i*.028);
      points.push([x+u*sign,2.088+t*1.12+i*.115,a+.237]);
    }
    for(let k=0;k<10;k++)rail(m,points[k],points[k+1],.087,i===1?gilt:0xa97432);
  }
  orb(m,x-.34*sign,3.345,a+.193,.115,glint,6);
  // A shaded downlight sits above each niche.
  m.box(x,a+.14,.43,.33,4.79,4.98,bronze);
  face(m,x,a+.342,.346,4.806,4.942,hot);
  quad(m,[x-.11,4.78,a+.072],[x+.11,4.78,a+.072],[x+.11,4.78,a+.268],[x-.11,4.78,a+.268],globe);
}
function canopy(m,side) {
  const w=side?15.05:17.73,d=side?11.68:15.13;
  const portico=side?[-42.95,-1.58,1.505]:[2.38,44.48,.039];
  m.frame(...portico,()=>{
    const t=.64,apron=w-.82,stair=side?6.17:7.4;
    slab(m,0,-d/2,apron,d,t,-.84,0xb3b4b1,TEX.stone);
    steps(m,0,0,stair,3,.16,.444,t,0xc9c8c5);
    m.box(0,-d*.5,w,d,5.5,7,0xb4b5b1,0,3,3,red);
    m.rect(0,-d*.5,w,d,7,5.5);
    for(const s of sides) {
      if(!side){
        lobbyPost(m,s*6.565,-1.25,s);
        pier(m,s*7.59,-9.21,1.312,1.312,5.53,ivory);
      }else{
        pier(m,s*4.965,-2.43,1.31,1.31,5.53,alabaster);
        face(m,s*4.965,-1.75,1.26,.66,5.49,baseLit);
      }
      cheek(m,s*(stair*.5+.096),-.211,granite);
      const width=(apron-stair)/2;
      m.box(s*(stair+width)*.5,-.21,width,.78,-.47,.66,granite);
      m.rect(s*(stair+width)*.5,-.21,width,.78,.66);
      if(m.near){
        m.box(s*(stair+width)*.5,-.224,width,.874,.583,.7,0xc7c7bf);
        m.box(s*(w-.78)*.5,-d*.5,.19,d,.23,.78,granite);
        m.rect(s*(w-.78)*.5,-d*.5,.19,d,.78);
      }
    }
    m.box(0,-d*.5,w+.16,d+.17,5.5,5.682,alabaster);
    m.box(0,-d*.5,w+.12,d+.14,6.76,6.932,alabaster,0,3,3,red);
    if(!m.near)return;
    m.box(0,-d*.5,w+.022,d+.04,6.93,7.056,0x93464a);
    m.box(0,-d*.5,w-.66,d-.45,5.348,5.52,0xbdbeb3);
    for(const a of [-.35,-.14,.14,.35])for(const j of [.19,.52,.78]) {
      const x=w*a,z=-d*j;
      m.box(x,z,.44,.44,5.233,5.35,pewter);
      quad(m,[x-.17,5.21,z-.17],[x+.17,5.21,z-.17],[x+.17,5.21,z+.17],[x-.17,5.21,z+.17],shade);
    }
  });
}
// The three wings visible beyond the main arcade share the muted pink
// roofs. Low galleries and a taller central section have different bays.
function wing(m,outline,height,hip,main=false){
  const n=outline.length,near=m.near;
  m.block(outline,height+hip);
  const bounds=outline.reduce(([a,b,c,d],[x,z])=>[Math.min(a,x),Math.min(b,z),Math.max(c,x),Math.max(d,z)],
    [Infinity,Infinity,-Infinity,-Infinity]);
  const [l,b,r,f]=bounds,mid=(l+r)/2,end=(b+f)/2,len=(r-l>26?(r-l)*.26:0);
  for(let i=0;i<n;i++){
    const a=outline[i],u=outline[(i+1)%n];
    const front=Math.abs(a[1]-u[1])<1.12;
    span(m,a,u,w=>{
      face(m,0,0,w,-1.34,.68,pewter);
      if(main){
        face(m,0,0,w,.68,height,taupe);
        if(w>2.3){
          const count=Math.max(1,Math.round(w/3.4)),width=w/count;
          for(let j=0;j<count;j++) {
            const x=(j+.5-count*.5)*width;
            if(near) {
              for(let k=0;k<3;k++)face(m,x,.053,width-.05,.68+k*3.88,4.56+k*3.88,rearTex);
              if(j%4===2)face(m,x,.105,width*.678,10.19,13.12,galleryTex);
            }else face(m,x,.05,width,.66,12.1,rearTex);
          }
        }
        face(m,0,.126,w,12.3,12.46,alabaster);
        face(m,0,.125,w,13.18,height,bandTex);
      }else{
        const h=height-1.54;
        face(m,0,0,w,.68,h,0xbeb7ad);
        face(m,0,0,w,h,height,taupe);
        if(w>2.6) {
          const count=Math.max(1,Math.round(w/4.1)),width=w/count;
          for(let j=0;j<count;j++){
            const x=(j+.5-count/2)*width;
            const window=height>7.26 && j%4!==0;
            face(m,x,.066,width*.77,.719,h-.24,window?rearTex:galleryTex);
            if(!near)continue;
            reveal(m,x-width*.455,.203,.24,.239,.7,h,pillars,reveals);
            if(!window){
              arch(m,x,.183,width*.288,.093,h-1.79,1.18,.148,wash,rim,7);
              for(const k of sides)face(m,x+k*(width*.288-.046),.188,.094,.7,h-1.78,rim);
            }
          }
        }
        if(near){
          face(m,0,.076,w,h,h+.18,rim);
          face(m,0,.073,w,height-.22,height-.086,alabaster);
          if(w>4.5 && front)m.box(0,.039,w+.036,.28,h-.13,h,ivory);
        }
      }
    });
  }
  if(!hip)contour(m,outline,height,red);
  else{
    // A four-sided hip roof, with its ridge along the longer axis.
    const a=[mid-len,height+hip,end],u=[mid+len,height+hip,end];
    const roof=[outline[0],outline[1],outline[2],outline[3]].map(q=>xy(q,height));
    if(len) {
      m.face(roof[0],roof[1],u,a,0xc26164);
      m.tri(roof[1],roof[2],u,0xaa4a50);
      m.face(roof[2],roof[3],a,u,0xb7595a);
      m.tri(roof[3],roof[0],a,0xa04b53);
      if(near)rail(m,a,u,.141,red);
    }else for(let i=0;i<4;i++)m.tri(roof[i],roof[(i+1)%4],a,0xae525a);
  }
}
// The map joins both wings to the drum at roof level. The wall below
// these short links is not visible in the sources. Leave both ends of
// the rear court passable, even for a character with a collision radius.
function link(m,outline) {
  const h=6.01,b=4.33;
  m.block(outline,h,b);
  contour(m,outline,b,ivory,true);
  contour(m,outline,h,red);
  for(const i of [1,3])quad(m,xy(outline[i],5.94),xy(outline[(i+1)%4],5.94),
    xy(outline[(i+1)%4],h),xy(outline[i],h),bronze);
  for(const i of [0,2]){
    span(m,outline[i],outline[i+1],w=>{
      face(m,0,0,w,b,h,taupe);
      if(!m.near)return;
      face(m,0,.052,w,h-.11,h,bronze);
      face(m,0,.056,w,b,b+.23,rim);
      face(m,0,.062,w,h-.415,h-.204,alabaster);
      face(m,0,.06,w*.61,b+.38,h-.54,bandTex);
    });
  }
}
function galleries(m){
  wing(m,[[-63.76,-31.19],[-26.6,-31.25],[-26.66,-47.92],[-64.13,-47.89]],7.62,1.418);
  wing(m,[[12.33,-35.83],[32.02,-35.89],[31.5,-55.79],[11.82,-55.69]],6.77,1.56);
  wing(m,[[-26.72,-41.16],[12.16,-41.28],[11.78,-56.11],[14.92,-56.16],[14.53,-68.25],[7.89,-68.26],
    [7.83,-69.67],[-15.33,-69.62],[-15.36,-68.11],[-22.27,-68.08],[-27.075,-67.96]],14.1,0,true);
  const a=[24.28,-30.19],b=[19.62,-33.13],c=[-25.98,-27.78],d=[-19.31,-33.25];
  wing(m,[a,[29.15,-35.97],[22.01,-35.88],b],5.94,.184);
  wing(m,[c,d,[-26.98,-41.07],[-26.73,-31.27],[-29.23,-31.22]],5.94,0);
  link(m,[[21.69,-26.98],a,b,[16.63,-29.6]]);
  link(m,[c,[-22.95,-24.62],[-16.09,-29.76],d]);
}
function lamp(m,x,z){
  const n=m.near?9:4;
  if(!m.near){
    m.box(x,z,.168,.168,-.68,3.74,trim);
    orb(m,x,3.86,z,.385,globe,4);
    return;
  }
  m.disc(x,z,.23,-1.05,.47,trim,n);
  ringWall(m,x,z,.127,.46,.082,3.75,trim,n);
  m.rect(x,z,.44,.44,3.77);
  for(const sign of sides) {
    rail(m,[x,3.21,z],[x+sign*.595,3.44,z],.08,bronze);
    rail(m,[x,3.23,z],[x,3.44,z+sign*.59],.08,bronze);
    orb(m,x,3.59,z+sign*.59,.195,globe,6);
    orb(m,x+sign*.59,3.61,z,.198,globe,6);
  }
  orb(m,x,3.9,z,.226,globe,n);
}
function courtFence(m,x,z,w,a,n){
  m.frame(x,z,a,()=>{
    // Flat ironwork on both sides of the gilded medallion.
    const slat=(x,y,u,v,z,d,c)=>{
      const a=Math.atan2(v-y,u-x),p=d*.5*sin(a),q=d*.5*cos(a);
      m.face([x+p,y-q,z],[u+p,v-q,z],[u-p,v+q,z],[x-p,y+q,z],c);
    };
    for(let i=0;i<=n;i++){
      const x=(i/n-.5)*w;
      m.rect(x,0,.474,.5,1.258);
      if(!m.near) {
        face(m,x,.12,.42,-.82,1.23,ivory);
        continue;
      }
      m.box(x,0,.415,.45,-.7,1.18,ivory);
      m.box(x,0,.47,.5,1.125,1.25,alabaster);
      for(const q of sides){
        face(m,x,q*.247,.368,.12,1.09,hall(160,110,35,65));
        face(m,x,q*.282,.227,.115,.963,ivory);
        face(m,x,q*.278,.186,.95,1.098,bandTex);
      }
    }
    const d=w/n;
    m.rect(0,0,w,.18,1.073);
    if(!m.near){
      face(m,0,0,w,-.87,.128,0xb4a492);
      face(m,0,0,w,.826,1.03,bronze);
      return;
    }
    m.box(0,0,w,.22,-1.17,.147,0xb4a492);
    for(const y of [.18,.966])m.box(0,0,w,.066,y,y+.051,trim);
    for(let j=0;j<n;j++){
      const x=(j+.5-n*.5)*d;
      for(let i=1;i<16;i++){
        const u=x+(i/16-.5)*d;
        if(Math.abs(u-x)<.39)continue;
        slat(u,.158,u,1.074,0,.049,bronze);
      }
      for(const y of [.35,.817])slat(x-d*.5,y,x+d*.5,y,.024,.044,trim);
      const ring=(i,r)=>[x+r*cos(i*PI/8),.585+r*sin(i*PI/8)];
      for(let i=0;i<16;i++){
        slat(...ring(i,.37),...ring(i+1,.37),.032,.047,trim);
        slat(...ring(i,.253),...ring(i+1,.253),.056,.04,bronze);
      }
      for(const q of sides)for(const h of [.38,.79]){
        slat(x,h,x+.196*q,.585,.079,.042,gilt);
        slat(x,h,x+.105*q,.585,.082,.045,gilt);
      }
    }
  });
}
function barriers(m) {
  for(const x of [-11.94,-5.22,10.36,17.26]) {
    const z=65,w=4.35;
    m.rect(x,z,w,.34,1.12);
    if(!m.near){
      m.box(x,z,w,.072,.9,.98,steel);
      for(const s of sides)m.box(x+s*w*.488,z,.07,.072,-.16,.96,steel);
      continue;
    }
    for(const h of [.22,.55])rail(m,[x-w*.5,h,z],[x+w*.5,h,z],.063,steel);
    for(let j=0;j<=6;j++){
      const u=x+w*(j/6-.5);
      rail(m,[u,j%3===0?-.14:.22,z],[u,.944,z],.059,steel);
      if(j%3===0)m.box(u,z,.142,.448,.071,.141,pewter);
      if(j===6)break;
      const p=i=>[u+w*(1-cos(PI*i/5))/12,.942+.226*sin(i*PI/5),z];
      for(let k=0;k<5;k++)rail(m,p(k),p(k+1),.06,steel);
    }
  }
}
function theatreCourt(m) {
  // Gray paving continues around the wall, including the rear court.
  // The level terrain is 4 cm above the datum, two below this surface.
  roundBand(m,73,.06,.06,34.05,36.76,0xb5b3aa);
  if(m.near){
    roundBand(m,73,.087,.087,34.19,34.42,pewter);
    roundBand(m,73,.085,.085,36.57,36.78,granite);
  }
  slab(m,2.88,61.04,38.3,43.88,.08,-.45,0x858587,asphalt);
  if(m.near){
    for(const x of [-15.71,21.47])face(m,x,83.013,.38,-.027,.08,ivory);
    for(const z of [47.72,77.6]){
      const l=-15.53,r=21.29;
      m.face([l,.111,z],[r,.111,z],[r,.111,z-.133],[l,.111,z-.133],0xc5c0b4);
    }
  }
  barriers(m);
  for(const side of sides) {
    const x=3.2+32.1*side;
    lamp(m,x,43.1);
    lamp(m,x+side*12.94,29.4);
    for(let i=0;i<5;i++){
      const u=x+side*(2.57+i*1.98),v=47.2+.19*i;
      if(m.near){
        m.rect(u,v,1.35,1.35,.78);
        hedge(m,u,v,.77,-.067,i%2?grass:darkLeaf);
      }else{
        const p=[u,.78,v];
        m.tri([u-.71,-.3,v],[u+.71,-.3,v],p,grass);
        m.tri([u,-.3,v-.71],[u,-.3,v+.71],p,darkLeaf);
      }
    }
  }
  for(const [a,b] of [[-13,-3],[4,14]]) {
    for(let k=a;k<b;k++){
      const s=circle(k,36.7),t=circle(k+1,36.7),u=circle(k+1,39.1),v=circle(k,39.1);
      quad(m,xy(s,.12),xy(t,.12),xy(u,.12),xy(v,.12),grass);
      if(m.near){
        quad(m,xy(s,-.14),xy(t,-.14),xy(t,.126),xy(s,.126),alabaster);
        quad(m,xy(u,-.14),xy(v,-.14),xy(v,.126),xy(u,.126),alabaster);
        const [x,z]=circle(k+.55,37.64);
        m.rect(x,z,.78,.78,.684);
        hedge(m,x,z,.484,.12,k%2?lime:darkLeaf);
      }else{
        const [x,z]=circle(k+.55,37.64);
        m.tri([x-.47,.117,z],[x+.47,.117,z],[x,.66,z],grass);
        m.tri([x,.117,z-.46],[x,.117,z+.46],[x,.67,z],darkLeaf);
      }
    }
  }
  // Leave open passages at the ends of the documented eastern fence.
  courtFence(m,68.03,6.9,54.14,1.548,17);
  courtFence(m,69.15,54.3,21.55,1.548,7);
  for(const [x,z,h] of [[72.1,-16,.64],[74.41,-11,.53],[71.88,-4.61,.74],[73.6,1.3,.557],
    [72.08,4.72,.615],[74.12,11.1,.58],[71.88,16.94,.697],[72.47,25.8,.548],[73.41,31,.63]]){
    m.rect(x-.05,z,2*h+.291,2*h+.098,1.56);
    rail(m,[x,-.67,z],[x,.88,z],.123,ivory);
    if(m.near)for(const [dx,dz] of [[.46,.06],[-.28,.31],[-.31,-.337]]){
      rail(m,[x,.24,z],[x+dx,.98,z+dz],.076,0x64513c);
    }
    m.foliage(()=>{
      hedge(m,x,z,h,.67,h>.6?darkLeaf:grass);
      if(m.near){
        hedge(m,x-.39,z+.13,h*.75,.835,0x567444);
        hedge(m,x+.39,z-.135,h*.61,.79,0x4f693f);
      }
    });
  }
}

export function pyCircusArmy(m) {
  arcade(m);
  lantern(m);
  canopy(m,false);
  canopy(m,true);
  galleries(m);
  theatreCourt(m);
}

// w426086075. Street-facing positive z. The eave is a sequence of joined
// arcs. Its central entrance is recessed clear of the mapped service road.
const bays=[[-20.46,-.33],[-10.68,5.02],[2.89,4.25],[18.14,.52]];
const china=0xe3d5c2,clay=0xdba79a,brick=0xb78075,slate=0x555454,jasper=0x3d5249;
const servery=stand(4,62,248,100),plateGlass=stand(79,170,76,80),casement=stand(164,170,33,80);
const vent=stand(206,170,45,27),tube=stand(208,233,12,15),lit=stand(232,233,16,15);
function corner(i,r,a){
  const [x,z]=bays[i];
  return [x+r*sin(a*DEG),z+r*cos(a*DEG)];
}
function arc(i,r,a,b,n){
  return Array.from({length:n+1},(_,k)=>{
    const t=a+(b-a)*k/n;
    return corner(i,typeof r==='function'?r(t):r,t);
  });
}
function offset(loop,d){
  const n=loop.length;
  const normal=(a,b)=>{
    const x=b[0]-a[0],z=b[1]-a[1],w=Math.hypot(x,z);
    return [-z/w,x/w];
  };
  return loop.map(([x,z],i)=>{
    const [a,b]=normal(loop[(i+n-1)%n],loop[i]),[c,e]=normal(loop[i],loop[(i+1)%n]);
    const k=d/(1+a*c+b*e);
    return [x+(a+c)*k,z+(b+e)*k];
  });
}
function shell(m,loop,start,bands) {
  let [h,a]=start;
  let last=offset(loop,a);
  for(const [t,b,c] of bands) {
    const next=offset(loop,b);
    for(let i=0;i<loop.length;i++) {
      const j=(i+1)%loop.length;
      quad(m,xy(last[i],h),xy(last[j],h),xy(next[j],t),xy(next[i],t),c);
    }
    h=t;last=next;
  }
}
function drinkRoof(m) {
  const near=m.near;
  // The outer lip of the mapped roof barely crosses the service lane's
  // estimated width. Ease the two lobes facing the road inside that line.
  const left=a=>10.97-.32*Math.exp(-(((a+1)/26)**2));
  const right=a=>14.68-.892*Math.exp(-(((a-11.5)/22)**2));
  const outline=[
    ...arc(0,13.02,-196.5,7.54,near?29:14),
    ...arc(1,left,-47.67,41.86,near?13:7).slice(1),
    ...arc(2,10.93,-34.86,38.64,near?11:5).slice(1),
    ...arc(3,right,-34.61,233.61,near?41:20).slice(1),
    [4.89,-9.48],[7.01,-11.88],[6.66,-23.28],[-3.26,-22.77],[-7.95,-21.02],[-12.2,-18.18],[-15.45,-14.9]
  ];
  m.block(outline,5.82,4.8);
  shell(m,outline,[4.8,-.34],near?[
    [4.94,-.26,0xe9e1d4],[4.985,-.18,0x928878],[5.075,-.17,ivory],
    [5.138,0,china],[5.223,0,0xcfbda9],[5.254,-.072,0x9c8a75],
    [5.64,-.072,stand(205,205,46.8,18.22)],[5.71,0,ivory],[5.82,0,0xe9ddcf],
    [5.82,-.27,alabaster],[5.655,-.31,0xb2afa7]
  ]:[[5.12,0,0xb8a48e],[5.82,0,china]]);
  contour(m,offset(outline,-.34),4.8,0xd8d2c8,true);
  contour(m,near?offset(outline,-.31):outline,near?5.655:5.82,0xdcd9d4);
  if(!near)return;
  // Narrow, recessed downlights between the rim and the tiled columns.
  const underside=offset(outline,-1.61);
  for(let i=0;i<underside.length-7;i+=2){
    const [x,z]=underside[i];
    ringWall(m,x,z,.108,4.798,.097,4.756,trim,7);
    for(let j=0;j<7;j++){
      const at=k=>[x+.089*sin(TAU*k/7),4.757,z+.089*cos(TAU*k/7)];
      m.tri([x,4.758,z],at(j),at(j+1),white,tube.cell,tube.uv);
    }
  }
}
function drinkDoor(m,w) {
  m.rect(0,.128,w,.312,4.8);
  face(m,0,0,w,.64,4.82,trim);
  face(m,0,.041,w,3.82,4.81,casement);
  const a=w/4;
  for(let j=0;j<4;j++) {
    const x=a*(j-1.5);
    face(m,x,.079,a-.036,.71,3.79,casement,j%2?0xd4ccbc:white);
    if(!m.near)continue;
    m.box(x-a/2,.128,.095,.14,.642,4.715,bronze);
    m.box(x,.133,a-.094,.118,.78,.99,trim);
    m.box(x,.137,a-.08,.124,3.46,3.85,bronze);
    face(m,x,.232,a-.124,3.59,3.708,trim);
    const u=x+(j%2?-1:1)*(a*.5-.177);
    m.box(u,.274,.058,.081,1.51,2.39,0xc8a674);
    for(const h of [1.61,2.29])m.box(u,.219,.073,.192,h,h+.066,0x98704a);
  }
  if(m.near) {
    m.box(w/2,.128,.095,.14,.64,4.715,bronze);
    m.box(0,.136,w,.24,.644,.726,pewter);
    m.box(0,.133,w+.29,.331,4.19,4.307,0xc0a980);
  }
}
function menuWindow(m,w) {
  m.rect(0,.108,w,.338,4.8);
  face(m,0,0,w,.64,4.8,casement);
  face(m,0,.042,w-.111,1.18,3.72,0x73503d);
  const width=w-.37;
  face(m,0,.085,width,1.98,3.45,servery,0xe2ddd4);
  if(!m.near)return;
  for(const s of sides) {
    m.box(s*(w-.089)*.5,.076,.089,.147,.65,4.33,bronze);
    m.box(s*(width+.052)/2,.095,.053,.098,1.91,3.516,0xb1a083);
  }
  for(const h of [1.919,3.457])m.box(0,.098,width,.087,h,h+.05,0xd6ccb9);
  // A small interior counter is seen through the shaded pane. The outside
  // collision surface stays at the glazing line.
  m.box(0,.131,w-.268,.203,1.295,1.415,0xc9b9a8);
  const amber=[0xa14a1a,0xb15e1e,0xc37114,0xc98524,0xd8ab47,0x471d14,0x3c211c];
  for(let j=0;j<7;j++) {
    const x=(j-3)*.259;
    m.ring(x,.147,.071,.068,1.41,.082,.078,1.643,amber[j],7,null);
    m.disc(x,.147,.08,1.634,1.686,0xddc8aa,7);
    face(m,x-.047,.229,.031,1.426,1.621,0xe4ceb0);
  }
  for(const y of [1.08,1.82,3.74])m.box(0,.112,w,.264,y,y+.069,bronze);
}
function tiled(m,w,y,h,rows) {
  const n=Math.ceil(w/1.478),d=w/n,b=66*Math.min(1,Math.max(1,Math.round(d/.081))/18);
  for(let j=0;j<n;j++)face(m,(j+.5-n/2)*d,0,d,y,h,stand(4,170,b,10*rows));
}
function drinkBay(m,a,b,kind,u,v,k) {
  span(m,a,b,w=>{
    if(kind==='door')drinkDoor(m,w);
    else if(kind==='menu')menuWindow(m,w);
    else{
      face(m,0,0,w,.64,.88,0x878688);
      if(kind==='glass'){
        face(m,0,0,w,.88,4.23,stand(80+19.05*(k%4),171,18.02,77));
        if(m.near){
          m.box(-w*.5,.033,.065,.128,.86,4.164,bronze);
          for(const h of [1.66,3.36])face(m,0,.071,w,h,h+.05,bronze);
          face(m,0,.046,w,.884,.983,0xb7a598);
          face(m,0,.046,w,4.044,4.18,bronze);
        }
      }else if(m.near){
        tiled(m,w,.88,2.8,8);tiled(m,w,2.8,4.24,6);
      }else face(m,0,0,w,.88,4.24,clay);
      if(kind==='sign')face(m,0,.051,w+.012,2.8,4,stand(4+248*u,4,248*(v-u),51));
      if(m.near) {
        tiled(m,w,4.24,4.83,2);
        if(kind==='port')face(m,0,.051,.43,4.293,4.69,vent);
        if(kind==='sign'&&(k===0||k===4))face(m,0,.074,.46,4.297,4.69,vent);

        if(kind==='block'){
          m.box(0,.127,.228,.193,2.83,3.51,bronze);
          face(m,0,.249,.177,2.89,3.43,lit);
        }
      }else face(m,0,0,w,4.229,4.83,brick);
    }
    if(m.near){
      const block=kind!=='glass'&&kind!=='door'&&kind!=='menu';
      const tex=stand(205,205,46.7,18.4);
      face(m,0,.17,w+.016,4.044,4.256,block?tex:china);
      m.face([-w/2,4.044,.17],[w/2,4.044,.17],[w/2,4.044,-.064],[-w/2,4.044,-.064],0xab9584);
    }else face(m,0,.055,w,4.028,4.25,china);
  });
}
function drinkWalls(m) {
  // The street side has a bronze entry and a second glazed display next
  // to it. The pavement, porch, roof and wall curves have distinct radii.
  const wall=[[-5.104,9.86]];
  const to=(p,kind,u=0,v=1,j=1)=>{
    drinkBay(m,wall.at(-1),p,kind,u,v,j);
    wall.push(p);
  };
  const round=(i,r,a,b,n,kind)=>{
    const N=m.near?n:Math.ceil(n*.48);
    for(let j=0;j<N;j++)to(corner(i,r,a+(b-a)*(j+1)/N),kind,j/N,(j+1)/N,j);
  };
  to([-3.41,10.19],'glass');
  to([.21,10.46],'menu');
  to([4.79,10.46],'door');
  to([6.59,10.33],'glass');
  to([8.46,9.91],'glass');
  to(corner(3,10.94,-47.1),'glass');
  round(3,10.94,-47.1,-41.8,1,'block');
  round(3,10.94,-41.8,-14.8,5,'sign');
  round(3,10.94,-14.8,-10.1,1,'pink');
  round(3,10.94,-10.1,25.5,5,'glass');
  round(3,10.94,25.5,41,3,'pink');
  round(3,10.94,41,83,6,'glass');
  round(3,10.94,83,104,4,'pink');
  round(3,10.94,104,144,6,'glass');
  round(3,10.94,144,161,3,'pink');
  round(3,10.94,161,192,5,'glass');
  round(3,10.94,192,228,6,'pink');
  to([5.78,-8.02],'port');
  to([2.71,-8.09],'pink');
  to(corner(0,9.55,-198),'pink');
  round(0,9.55,-198,-173,4,'pink');
  round(0,9.55,-173,-126,6,'glass');
  round(0,9.55,-126,-89,5,'pink');
  round(0,9.55,-89,-54,5,'glass');
  round(0,9.55,-54,-24,4,'pink');
  round(0,9.55,-24,17,6,'glass');
  to(corner(1,7.13,-58),'glass');
  round(1,7.13,-58,-39,2,'glass');
  round(1,7.13,-39,-5,4,'pink');
  round(1,7.13,-5,25,3,'pink');
  round(1,7.13,25,42,2,'port');
  drinkBay(m,wall.at(-1),wall[0],'block');
  m.block(wall,5.82);

  // The projection at the back faces the river. The map fixes its extent,
  // while the blank panels and high windows behind it are approximations.
  const annex=[[4.39,-7.28],[4.01,-9.81],[6.4,-12.26],[6,-22.39],[-3.01,-21.92],
    [-7.54,-20.24],[-11.71,-17.49],[-14.95,-14.23],[-16.1,-12.49],[-18.54,-7.09]];
  m.block(annex,5.8);
  for(let i=0;i<annex.length-1;i++){
    span(m,annex[i],annex[i+1],w=>{
      face(m,0,0,w,-1.84,.86,0x77706c);
      if(m.near){
        tiled(m,w,.86,2.78,8);tiled(m,w,2.78,4.7,8);
        face(m,0,.05,w,4.651,4.819,clay);
        if(w>3) {
          face(m,0,.072,w*.77,2.46,3.83,plateGlass);
          m.box(0,.083,w*.78,.178,2.336,2.465,alabaster);
          face(m,0,.078,w*.78,3.81,3.912,bronze);
        }
      }else face(m,0,0,w,.86,4.82,clay);
      face(m,0,.087,w,4.04,4.24,ivory);
    });
  }
}
function terrazzo(m,deck) {
  // Intersect grout lines with the deck so the pattern follows every bay.
  for(const dir of [0,1]) {
    const d=1-dir,L=deck.length;
    const p=(x,z)=>dir?[z,.663,x]:[x,.663,z];
    for(let n=-46;n<46;n++){
      const x=(n+.37)*.735,span=[];
      for(let j=0;j<L;j++){
        const a=deck[j],b=deck[(j+1)%L];
        if((a[dir]>x)===(b[dir]>x))continue;
        span.push(a[d]+(x-a[dir])/(b[dir]-a[dir])*(b[d]-a[d]));
      }
      span.sort((a,b)=>a-b);
      for(let i=0;i<span.length;i+=2){
        const a=span[i]+.052,b=span[i+1]-.052;
        if(b-a>.06)m.face(p(x,a),p(x+.023,a),p(x+.023,b),p(x,b),0xb2a48f);
      }
    }
  }
}
function deckRail(m,a,b,j){
  span(m,a,b,w=>{
    m.rect(0,0,w+.043,.13,1.598);
    if(!m.near){
      face(m,0,0,w,1.512,1.597,steel);
      if(j%3===1)face(m,-w*.5,0,.077,.64,1.53,0x888984);
      return;
    }
    const n=Math.max(1,Math.round(w/1.53));
    for(let k=0;k<n;k++){
      const x=w*(k/n-.5);
      rail(m,[x,.638,0],[x,1.566,0],.07,steel);
      m.box(x,0,.141,.145,.641,.703,pewter);
    }
    for(const y of [.933,1.236,1.589]){
      const r=y>1.5?.082:.057;
      rail(m,[-w*.5,y,0],[w*.5,y,0],r,steel);
      if(y>1.5)face(m,0,.052,w,1.562,1.591,0x465962);
    }
  });
}
function flowers(m,x,z,w) {
  const d=.886;
  m.box(x,z,w,d,.64,1.074,0xe6e5de);
  m.rect(x,z,w,d,1.32);
  if(!m.near)return;
  m.box(x,z,w+.075,d+.081,1.049,1.131,0x6c6a65,0,3,3,0x442d25);
  for(let i=0;i<7;i++){
    const u=x+w*(i-3)/7.9,v=z+.17*cos(5.16*i);
    hedge(m,u,v,.236,1.121,i%2?jasper:darkLeaf);
    m.disc(u,v,.092,1.261,1.375,i%2?0x9f3554:0x762536,6);
    m.disc(u+.099,v+.073,.05,1.297,1.365,i%2?0xcc384f:0xb12159,5);
  }
}
function sideSteps(m,a,b){
  span(m,a,b,w=>{
    steps(m,0,0,w,3,.16,.453,.64,0xbcbab4);
    for(const s of sides) {
      const x=s*(w*.5-.069);
      m.rect(x,.62,.122,1.71,1.54);
      if(!m.near){
        quad(m,[x,1.59,-.14],[x,1.05,1.285],[x,.964,1.285],[x,1.51,-.14],steel);
        continue;
      }
      for(const [h,z]of [[1.59,-.14],[1.05,1.285]]){
        rail(m,[x,h-.935,z],[x,h,z],.074,steel);
        m.box(x,z,.16,.164,h-.95,h-.895,pewter);
      }
      for(const d of [0,-.31,-.62])rail(m,[x,1.59+d,-.14],[x,1.05+d,1.285],.067,steel);
    }
  });
}
function downspout(m,x,z){
  if(!m.near)return;
  rail(m,[x,.64,z],[x,4.82,z],.088,0xbd997c);
  face(m,x,z+.061,.033,.65,4.76,0xd3b79c);
  for(const y of [.815,1.62,3.28,4.57])m.box(x,z,.132,.133,y,y+.064,0x8e735e);
}
function drinkDeck(m) {
  const n=m.near;
  const west=arc(0,12.15,-196.68,8.34,27);
  // A short return stair is visible at the left edge of the 2022 view.
  // Its bearing is fitted between adjacent posts along the access lane.
  west.splice(13,1);
  const deck=[
    [-4.88,12.938],[9.68,12.938],
    ...arc(3,13.77,-33.78,227.64,36),
    [4.218,-9.776],[1.15,-10.27],[-7.7,-11.28],
    ...west,
    ...arc(1,10.082,-47.8,29.42,11)
  ];
  const trim=offset(deck,-.221);
  contour(m,deck,.64,0xd7cbb8);
  shell(m,deck,[-1.63,-.24],n?[
    [.29,-.24,slate],[.382,0,0xada9a3],[.57,0,0xb7b7b2],[.64,0,ivory]
  ]:[[.64,0,granite]]);
  if(n)terrazzo(m,deck);
  for(let j=0;j<deck.length;j++){
    const a=deck[j],b=deck[(j+1)%deck.length];
    // Peripheral treads overlap under the wall. The central polygon is
    // solid, leaving a sheltered pass between the glass and the railing.
    const stair=a===west[12];
    span(m,a,b,w=>m.tread(0,j===0||stair?-2.135:-2.19,w-.047,4.27,.64));
    if(stair){sideSteps(m,a,b);continue;}
    if(j===0)continue;
    if((a[0]+b[0])/2>=-17 && (a[0]+b[0])/2<4.1 && b[1]<-8.8)continue;
    deckRail(m,trim[j],trim[(j+1)%deck.length],j);
  }
  m.tread(2.42,9.029,15.55,6.526,.64);
  m.tread(10.03,8.44,6.418,5.79,.64);
  m.tread(-5.736,8.353,8.134,6.43,.64);
  m.tread(-17.141,7.484,6.683,6.31,.64);
  m.tread(8.11,-5.76,5.877,4.2,.64);
  m.tread(-17.41,-7.98,5.21,5.43,.64);
  m.tread(8.2,-7.87,1.55,1.04,.64);
  m.tread(-17.14,-11.16,.76,.91,.64);
  m.tread(-18.5,10.84,1.11,.66,.64);
  m.tread(-17.41,10.747,1.331,1.27,.64);
  m.tread(-5.42,12.28,.73,.58,.64);
  m.tread(-5.82,11.736,1.143,.85,.64);
  m.tread(10.744,11.29,.57,.44,.64);
  steps(m,2.4,12.938,10.64,3,.16,.447,.64,0xc7c8c8);
  for(const s of sides){
    const x=2.4+6.302*s;
    flowers(m,x,12.719,1.934);
    m.box(x,12.919,1.963,.927,-.71,.68,0xd7d5cf);
    m.rect(x,12.919,1.963,.927,.72);
    cheek(m,2.4+s*5.416,12.974,0xbdbcb9);
  }
  downspout(m,...corner(1,9.828,-6.5));
  downspout(m,8.824,12.69);
}
function drinkColumn(m,x,z) {
  const n=m.near?14:8;
  m.rect(x,z,.57,.57,4.8);
  if(!m.near){
    ringWall(m,x,z,.319,.64,.319,4.81,clay,n);
    return;
  }
  ringWall(m,x,z,.339,.623,.339,.826,pewter,n);
  ringWall(m,x,z,.334,.826,.315,.89,0x987461,n);
  const stripe=stand(4,170,7.332,80);
  for(const y of [.889,2.71])ringWall(m,x,z,.311,y,.311,y+1.821,stripe,n);
  ringWall(m,x,z,.313,4.529,.388,4.606,china,n);
  ringWall(m,x,z,.387,4.6,.387,4.811,ivory,n);
  for(let j=0;j<4;j++) {
    const a=PI*j/2,u=x+.441*cos(a),v=z+.441*sin(a);
    m.box(x+.32*cos(a),z+.32*sin(a),j%2?.062:.169,j%2?.169:.062,4.276,4.379,trim);
    ringWall(m,u,v,.094,4.11,.094,4.546,ink,7);
    for(let i=0;i<7;i++){
      const pt=j=>[u+.094*cos(TAU*j/7),4.112,v+.094*sin(TAU*j/7)];
      m.tri([u,4.111,v],pt(i),pt(i+1),white,tube.cell,tube.uv);
    }
  }
}
function terraceTable(m,a) {
  const [x,z]=corner(3,11.598,a);
  m.frame(x,z,-a*DEG,()=>{
    if(!m.near){
      face(m,0,0,.798,1.29,1.398,ivory);
      face(m,0,0,.083,.64,1.31,pewter);
      for(const s of sides) {
        face(m,s*.712,0,.441,1.016,1.12,ivory);
        const u=.91*s;
        m.face([u,1.069,-.19],[u,1.069,.19],[u,1.521,.19],[u,1.521,-.19],ivory);
      }
      return;
    }
    const n=10;
    m.disc(0,0,.414,1.313,1.392,ivory,n);
    m.disc(0,0,.066,.66,1.318,pewter,6);
    m.rect(0,0,.77,.77,1.396);
    for(const s of sides) {
      const x=.711*s;
      m.rect(x,0,.481,.489,1.469);
      m.box(x,0,.43,.445,1.04,1.104,alabaster);
      m.box(x+.193*s,0,.071,.456,1.09,1.228,ivory);
      m.box(x+.227*s,0,.074,.438,1.356,1.518,alabaster);
      for(const q of sides) {
        rail(m,[x-.227*s,.64,.208*q],[x-.139*s,1.077,.177*q],.054,alabaster);
        rail(m,[x+.226*s,.64,.213*q],[x+.182*s,1.104,.177*q],.067,alabaster);
        rail(m,[x+.179*s,1.083,.18*q],[x+.23*s,1.441,.189*q],.064,ivory);
      }
    }
  });
}
function drinkPosts(m) {
  for(const a of [13,37,61,85,109,133,157,181,205])drinkColumn(m,...corner(3,12.792,a));
  for(const a of [-172,-143,-114,-85,-56,-27])drinkColumn(m,...corner(0,11.273,a));
  for(const a of [25,49,73,97,121])terraceTable(m,a);
}

export function mansuDrinks(m) {
  drinkRoof(m);
  drinkWalls(m);
  drinkDeck(m);
  drinkPosts(m);
}
