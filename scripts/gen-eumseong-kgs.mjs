// Korea Gas Safety Corporation headquarters, 1390 Wonjung-ro, Eumseong.
// OSM ways 680263895 and 680263271 meet along three short edges. The
// service lane and playing field east of the lower hall stay in the game.
// See audit/regional-landmarks/eumseong-kgs.md for the elevation study.
import {addBox,addStrut,addBlob,addZelkovaTree,addPolyFrustum} from './lib/heritage-park-kit.mjs';
import {farBox,flat,inset,letters,parapet,prism,rect,rib,toWorld,wallFrame} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=50113,z=73082,ry=-.566,skirt=-13.5,top=32,deck=12.4;
const project=P=>P.map(p=>toWorld(...p,ry).map(a=>+a.toFixed(4)));
// Follow the linked buildings, service porch, planted court and the west
// ramp. Leave the neighbouring service road and car parks in use.
const plan=project([
  [-86.77,-76.4],[-79.14,-76.47],[-79.14,-78.81],[-68.44,-78.81],[-68.44,-76.56],
  [-8,-77.07],[-7.67,-42.31],[-65.3,-42.15],[-52.39,-5.08],[-41.97,-5.44],
  [-8.12,-5.44],[-5.79,-17.93],[39.29,-18.31],[39.59,11.01],[24.2,11.31],
  [24.2,22.39],[4.99,22.39],[4.73,25.13],[-1.29,27.89],[-1.29,33.87],
  [-12.92,33.87],[-13.48,39.1],[-15.8,41.55],[-19.88,41.55],[-22.68,39.2],
  [-23.22,33.87],[-70.22,33.87],[-70.22,26.98],[-61.71,26.98],[-61.71,20.08],
  [-82.59,-41.78],[-86.46,-42.25],
]);
const facade=civicGlass({seed:680263895,base:[53,100,144],occupancy:.26,rough:.28,metal:.18});
const {b,lit,glass,wrap}=facade;
const coll=[],plat=[],viewColl=[];
const white=0xe3e8e4,frame=0xc8d4d6,steel=0x708391,shade=0x414e5a,ink=0x233949;
const sand=0xb9ad9a,paver=0xcec5b6,granite=0x887f74,pearl=0xb5bab6,moss=0x728256;
const box=(...p)=>addBox(b,...p);
const face=(P,c)=>b.pushQuad(0,...P,c);
const beam=(a,c,w,h)=>addStrut(b,a,c,w,h);
const pier=(u,v,y,h,r,R,c,n=10)=>addPolyFrustum(b,{cx:u,cz:v,r0:r,r1:R,y0:y,y1:h,hex:c,sides:n});
const front=(l,r,y,h,v)=>[[l,y,v],[r,y,v],[r,h,v],[l,h,v]];
const slab=(P,y,h,c)=>prism(b,P,y,h,c,{bottom:true});
const sign={pushQuad:(_,a,c,d,e)=>lit([a,c,d,e],'white')};

// Five bands of glass above the three-storey base. Each sunshade has a
// silver leading edge, a dark underside and a line of separate brackets.
const west=-39.98,east=22.21,south=19.38,north=-3.58;
const eaves=30.47,wall=rect(west,east,north,south),floor=(eaves-deck)/5;
slab(inset(wall,.34),deck-.61,deck,shade);
wrap(wall,deck,eaves,5,{pitch:1.47,floor:6});
flat(b,wall,eaves,pearl);
coll.push({pts:wall,low:deck-.61,h:eaves});
for(let k=0;k<4;k++){
  const f=wallFrame(wall[k],wall[(k+1)%4]),{L,at}=f;
  const side=k%2,light=k===2;
  const n=side?16:42;
  const pane=(u,w,a,h,d)=>[at(w,a,d),at(u,a,d),at(u,h,d),at(w,h,d)];
  for(let j=0;j<5;j++){
    const y=deck+floor*j;
    face(pane(0,L,y,y+.85,.057),light?0x7293ab:0x375577);
    rib(b,f,0,L,y+.69,y+.79,.04,side?.56:1.01,light?white:steel);
    face(pane(0,L,y+.8,y+.92,.096),frame);
    face(pane(0,L,y+.12,y+.24,.083),shade);
    face(pane(0,L,y+2.54,y+2.62,.072),frame);
    for(let i=0;i<n;i+=2){
      const a=L*i/n;
      face([at(a,y+.61,.08),at(a,y+.68,side?.55:.99),at(a,y+.78,side?.55:.99),at(a,y+.82,.08)],steel);
      if(i%6===0){
        const u=a+.15;
        face(pane(u,u+.98,y+.32,y+.64,.119),shade);
        face(pane(u+.04,u+.94,y+.47,y+.53,.146),steel);
      }
    }
  }
  for(let i=0;i<=n;i++){
    const u=L*i/n;
    face(pane(u-.036,u+.036,deck+.86,eaves,.115),i%6?steel:frame);
    if(i%3===0)beam(at(u,deck,.162),at(u,eaves,.162),.074,i%6?steel:frame);
  }
  rib(b,f,-.34,L+.34,deck-.41,deck+.03,.05,.45,frame);
}
// Shallow ventilated cap. The soffit can be seen through the gap above
// the last row of windows when viewed from the entrance garden.
const blade=rect(west-1.17,east+1.17,north-1.04,south+2.19);
prism(b,blade,31.61,31.91,white,{bottom:true,roofHex:steel});
parapet(b,blade,31.91,top-31.91,white,{t:.23});
coll.push({pts:blade,low:31.61,h:top});
const roof=rect(west+.42,east-.44,north+.59,south-.73);
prism(b,roof,eaves,31.61,shade);
for(const v of [north-.09,south+.13]){
  for(let j=0;j<=21;j++){
    const u=west+.19+j*2.94;
    box(u-.08,u+.08,eaves-.03,31.65,v-.12,v+.12,frame);
  }
  for(let i=1;i<=4;i++){
    const y=eaves+i*.212;
    face(front(v>0?west:east,v>0?east:west,y,y+.073,v),steel);
  }
}
for(let i=0;i<6;i++){
  const a=west+i*10.31;
  for(let j=0;j<3;j++){
    const v=north+.45+j*7.46;
    prism(b,rect(a,a+9.8,v,v+6.63),31.91,31.96,shade,{roofHex:i%2?0x96a7a3:0xa4b1ae});
    for(let k=1;k<7;k++){
      const u=a+1.4*k;
      prism(b,rect(u-.03,u+.03,v+.03,v+6.6),31.96,31.991,frame);
    }
  }
}

// Behind the tall glass, a spine of narrower windows connects the two
// sides. The front doors sit back from the upper windows and the columns.
const lobby=[[-29.38,-3.62],[-7.31,-3.65],[-5.15,-17.11],[38.48,-17.48],
  [38.76,10.21],[23.96,10.49],[21.82,14.18],[-10.6,14.18],[-11.69,18.1],[-23.72,18.1],
  [-24.26,15.12],[-42.38,15.12],[-42.41,7.07],[-29.42,7.19]];
prism(b,lobby,skirt,-1.9,granite);
wrap(lobby,-1.9,deck-.19,3,{pitch:1.71,floor:12});
slab(inset(lobby,.18),deck-.27,deck+.08,white);
viewColl.push(coll.length);
coll.push({pts:lobby,h:deck+.08});
for(const i of [1,2,3,4,6,10]){
  const f=wallFrame(lobby[i],lobby[i+1]),n=Math.round(f.L/3.97);
  for(let j=0;j<=n;j++){
    const u=j*f.L/n;
    rib(b,f,Math.max(0,u-.17),Math.min(f.L,u+.17),-1.92,deck-.2,.08,.38,j%3?pearl:white);
  }
  for(let k=0;k<3;k++){
    const y=-1.81+k*4.72;
    rib(b,f,-.09,f.L+.09,y,y+1.38,.036,.16,frame);
    rib(b,f,-.12,f.L+.12,y+1.42,y+1.63,.06,.59,steel);
    rib(b,f,.03,f.L-.03,y+3.97,y+4.04,.06,.18,shade);
  }
}
const upper=[[-5.12,-16.78],[37.97,-16.78],[37.97,9.99],[22.57,9.99],[22.57,-3.99],[-5.12,-3.99]];
slab(upper,deck+.06,15.31,pearl);
coll.push({pts:upper,h:15.31});
for(let i=0;i<upper.length;i++){
  const f=wallFrame(upper[i],upper[(i+1)%upper.length]),{L,at}=f;
  glass([at(L,deck+.39,.06),at(0,deck+.39,.06),at(0,14.92,.06),at(L,14.92,.06)],Math.ceil(L/1.4),1,1,20);
  rib(b,f,0,L,14.93,15.37,.02,.48,white);
}
prism(b,inset(upper,-.86),15.31,15.36,steel,{roofHex:moss});
for(const u of [25.43,28.69,31.95,35.21]){
  prism(b,rect(u-1.42,u+1.42,-15.86,9.24),15.36,15.67,frame);
  for(let k=0;k<6;k++){
    const v=-15.56+k*4.09;
    prism(b,rect(u-1.27,u+1.27,v,v+3.81),15.67,15.712,steel,{roofHex:0x304d69});
  }
}

// Low wing around the west side of the court. The upper gallery spans
// the darker ground storey and extends over the forecourt to the left
// of the entrance. The black reveal runs under the glass fascia.
const westWing=[[-60.6,20.08],[-81.61,-43.09],[-66.58,-43.39],[-53.24,-3.6],
  [-29.37,-3.62],[-29.42,7.19],[-42.41,7.07],[-42.39,20.04]];
const base=inset(westWing,-1.12);
prism(b,base,skirt,-4.85,shade);
wrap(base,-4.85,7.96,3,{pitch:1.67,floor:18});
coll.push({pts:base,h:7.96});
for(const i of [0,2,6]){
  const f=wallFrame(westWing[i],westWing[(i+1)%westWing.length]),{L,at}=f;
  const n=Math.round(L/5.03);
  for(let j=0;j<n;j++){
    const u=L*(j+.47)/n,[x,,z]=at(u,0,-.23);
    pier(x,z,skirt,8.88,.26,.24,frame,8);
    coll.push({pts:rect(x-.27,x+.27,z-.27,z+.27),h:8.88});
  }
  for(let j=0;j<3;j++){
    const y=-4.85+4.19*j;
    rib(b,f,0,L,y,y+.96,-1.35,-.74,granite);
    rib(b,f,0,L,y+.99,y+1.38,-1,-.58,pearl);
  }
}
const gallery=[[-60.6,20.08],[-81.61,-43.09],[-66.58,-43.39],[-53.24,-3.6],
  [-40.24,-3.62],[-40.24,15.3],[-29.42,15.3],[-29.42,20.07]];
slab(inset(gallery,.18),7.82,8.13,ink);
wrap(gallery,8.13,13.43,1,{pitch:1.53,floor:26});
slab(inset(gallery,.13),13.43,13.68,frame);
coll.push({pts:gallery,low:7.82,h:13.68});
for(const i of [0,2,7]){
  const f=wallFrame(gallery[i],gallery[(i+1)%gallery.length]),{L,at}=f;
  for(let j=0;j<Math.round(L/1.54);j++){
    const u=j*1.54;
    rib(b,f,u-.045,u+.045,8.08,13.54,.05,.22,j%5?steel:shade);
  }
  rib(b,f,0,L,8.13,8.47,.02,.08,shade);
  rib(b,f,0,L,13.28,13.47,.09,.27,steel);
  for(let k=0;k<14;k++){
    const u=(k+.16)*L/14;
    lit([at(u,7.8,-.75),at(u,7.8,-.57),at(u+1.12,7.8,-.57),at(u+1.12,7.8,-.75)],'warm');
  }
}
const band=[[-57.52,17.1],[-41.94,15.37],[-26.17,15.37],[-24.04,19.9],[-55.62,19.9]];
prism(b,band,skirt,7.8,white);
coll.push({pts:band,h:7.8});
for(const y of [2.79,6.58]){
  glass(front(-52.89,-26.43,y-1.37,y,19.95),18,1,5,32);
  face(front(-53.2,-26.12,y,y+.15,19.99),steel);
}
for(let j=1;j<=15;j++){
  const u=-55.66+j*2.02;
  for(const y of [-1.3,.54,3.06,5.1,7.01])face(front(u-.023,u+.023,y,y+.95,19.94),pearl);
}
// A garden and a narrow gravel track run across the gallery roof.
prism(b,inset(gallery,-.85),13.68,13.753,granite,{roofHex:moss});
parapet(b,gallery,13.68,.53,frame,{t:.16});
for(let j=0;j<2;j++){
  const f=wallFrame(gallery[0],gallery[1]);
  const d=-3.1-j*6.18;
  const at=(u,z)=>f.at(u,0,z).filter((_,i)=>i!==1);
  prism(b,[at(4,d-.59),at(4,d),at(63,d),at(63,d-.59)],13.753,13.81,paver);
}

// North block. The roof terrace leaves room around a narrow glazed slot.
const rear=[[-85.65,-42.91],[-85.94,-75.59],[-8.79,-76.25],[-8.5,-43.13]];
prism(b,rear,skirt,-3.79,granite);
wrap(rear,-3.79,15.67,4,{pitch:1.73,floor:27});
slab(inset(rear,.15),15.67,16,frame);
coll.push({pts:rear,h:16});
parapet(b,rear,16,.67,white,{t:.21});
for(let i=0;i<4;i++){
  const f=wallFrame(rear[i],rear[(i+1)%4]),{L}=f;
  for(let j=0;j<4;j++){
    const h=-3.79+j*4.865;
    rib(b,f,.01,L-.01,h,h+1.66,.03,.16,i%2?frame:pearl);
    rib(b,f,0,L,h+1.66,h+1.81,.03,.56,white);
    rib(b,f,0,L,h+4.36,h+4.82,.04,.14,shade);
  }
  for(let j=0;j<=Math.floor(L/3.51);j++){
    const u=j*3.51;
    rib(b,f,u-.067,u+.067,-3.73,15.82,.08,.34,j%4?steel:frame);
  }
}
const atrium=rect(-68.87,-36.03,-60.41,-55.62);
prism(b,atrium,16,16.74,steel,{roofHex:0x3e586e});
coll.push({pts:atrium,h:16.74});
for(let j=0;j<=18;j++){
  const u=-68.87+j*32.84/18;
  box(u-.066,u+.066,16.72,16.88,-60.44,-55.59,frame);
}
for(const u of [-58,-26.18]){
  const P=rect(u-5.91,u+5.91,-72.04,-66.69);
  prism(b,P,16,17.34,steel);
  coll.push({pts:P,h:17.34});
  for(let i=0;i<4;i++){
    const x=u-4.31+i*2.87;
    pier(x,-69.36,17.34,17.67,1.19,1.19,frame);
    pier(x,-69.36,17.67,17.73,.93,.93,ink,12);
    for(const v of [-.41,0,.41])beam([x-.72,17.77,-69.36+v],[x+.72,17.77,-69.36+v],.056,sand);
  }
}

// Portico, the pair of inclined concrete braces and the two rows of
// circular columns. The middle pair frame a sheltered strip of paving.
for(const u of [-24.78,-10.09,-3.08,4.16,11.44,18.71]){
  const v=u<-9?19.44:17.96;
  pier(u,v,skirt,deck-.39,.43,.39,white,12);
  pier(u,v,.14,.87,.55,.49,steel,12);
  coll.push({pts:rect(u-.49,u+.49,v-.49,v+.49),h:deck-.39});
}
for(const u of [-11.38,21.84]){
  const section=(v,w)=>[[u-.67,v],[u+.67,v],[u+.67,w],[u-.67,w]];
  const lower=section(20.09,21.31),higher=section(16.62,18.23);
  for(let i=0;i<4;i++){
    const j=(i+1)%4,pt=(P,k,h)=>[P[k][0],h,P[k][1]];
    face([pt(lower,j,-.4),pt(lower,i,-.4),pt(higher,i,deck+.03),pt(higher,j,deck+.03)],i%2?frame:white);
  }
  for(let k=0;k<6;k++){
    const h=k*2.07;
    coll.push({pts:section(19.53-h*.27,21.31-h*.25),low:k?h:skirt,h:h+2.1});
  }
}
const canopy=rect(-24.06,-11.82,17.84,23.36);
slab(canopy,5.02,5.61,frame);
viewColl.push(coll.length);
coll.push({pts:canopy,low:5.02,h:5.61});
for(let k=0;k<9;k++){
  const l=-23.92+1.33*k,r=l+1.21;
  prism(b,rect(l,r,18.41,23.18),5.61,5.66,steel,{roofHex:0x4c6f85});
  lit([[l,5.006,18.98],[r,5.006,18.98],[r,5.006,22.72],[l,5.006,22.72]],k%2?'shade':'warm');
}
box(-23.76,-11.89,.15,4.58,18.09,18.24,ink);
// Three pairs of entrance doors sit between fixed panes. The continuous
// rail runs behind the pulls and stops just short of each mullion.
const bay=1.15,first=-23.52,pane=1.073;
viewColl.push(coll.length);
coll.push({pts:rect(-23.76,-11.89,18.1,18.347),h:4.58});
for(let k=0;k<10;k++){
  const l=first+bay*k,r=l+pane;
  glass(front(l,r,.74,4.32,18.276),1,1,k+1,38);
  box(l,r,1.8,1.87,18.27,18.31,frame);
  box(l+.008,r-.008,.61,.79,18.259,18.33,steel);
  box(l+.008,r-.008,3.07,3.192,18.254,18.344,frame);
}
for(let k=0;k<=10;k++){
  const u=first+bay*k-(bay-pane)/2;
  box(u-.034,u+.034,.595,4.355,18.23,18.326,steel);
  box(u-.013,u+.013,.64,4.33,18.316,18.347,frame);
}
for(let k=0;k<3;k++){
  const x=first+bay*(1+4*k)-(bay-pane)/2;
  // The handles project beyond the fixed panes at shoulder height.
  viewColl.push(coll.length);
  coll.push({pts:rect(x-.221,x+.221,18.28,18.464),h:2.307});
  for(const side of [-1,1]){
    const u=x+side*.189;
    for(const y of [1.392,2.252])box(u-.019,u+.019,y-.02,y+.02,18.267,18.44,steel);
    box(u-.031,u+.031,1.337,2.307,18.405,18.458,frame);
    box(u-.021,u+.021,1.466,2.178,18.449,18.464,0xb78c57);
    for(const y of [1.385,2.26]){
      box(u-.057,u+.057,y-.058,y+.058,18.266,18.294,frame);
    }
  }
  box(x-1.089,x+1.089,3.724,3.981,18.231,18.395,ink);
  lit(front(x-.773,x+.773,3.793,3.914,18.409),'warm');
  box(x-.929,x+.929,3.97,4.013,18.354,18.447,steel);
}
// Cap the outer edge of the canopy and divide the light wells.
for(let i=0;i<10;i++){
  const x=-23.98+i*1.33;
  box(x-.043,x+.043,4.913,5.057,18.38,23.27,steel);
}
box(-24.09,-11.79,4.83,5.27,23.26,23.405,white);
box(-24.038,-11.86,4.847,4.928,23.383,23.431,steel);
box(-24.23,-11.76,5.6,8.81,17.95,19.76,white);
letters(b,'한국가스안전공사',{x:-17.97,y:6.63,z:19.783,h:1.04,weight:.115,depth:.098,hex:ink});
for(const u of [-23.16,-21.12,-19.08,-17.04,-15,-12.96]){
  box(u-.07,u+.07,8.82,11.83,18.16,18.38,white);
}
box(1.15,21.33,24.07,28.26,19.97,20.52,ink);
letters(sign,'한국가스안전공사',{x:11.24,y:25.41,z:20.59,h:1.51,weight:.105,depth:.024,track:.18});
coll.push({pts:rect(1.15,21.33,19.97,20.52),low:24.07,h:28.26});

// Lay one continuous walk along the natural crossfall. The grades here
// and in platformAt use the same metre offsets from the front doors.
const circle=(u,v,r,n=24)=>Array.from({length:n},(_,i)=>{
  const a=i*2*Math.PI/n;
  return [u+r*Math.cos(a),v+r*Math.sin(a)];
});
const thresholdSlope=.06,level=v=>.58+(v-18.1)*thresholdSlope;
function plane(P,h,sx,sz,c=paver){
  const [dx,dz]=toWorld(sx,sz,ry),y=(u,v)=>h+u*sx+v*sz;
  const point=([u,v],d=.012)=>[u,y(u,v)+d,v];
  prism(b,P,skirt,y,granite);
  for(let i=1;i<P.length-1;i++)b.pushTri(0,point(P[0]),point(P[i+1]),point(P[i]),c);
  plat.push({pts:project(P),slope:[h,dz,0,dx]});
  return point;
}
const tile=(P,F,c,d=.034)=>face([...P].reverse().map(p=>F(p,d)),c);
const threshold=[[-23.88,18.08],[-11.97,18.08],[-11.97,22.59],[-10.38,27.8],[-25.3,27.8],[-23.88,22.59]];
const approach=plane(threshold,level(0),0,thresholdSlope,pearl);
for(let i=0;i<8;i++){
  const v=18.32+i*1.17;
  for(let j=0;j<8;j++){
    const a=-23.74+j*1.46;
    tile(rect(a,a+1.432,v,v+1.139),approach,(i+j)%3?0xa8a098:0xc3beb2);
  }
}
for(const u of [-23.02,-21.24,-14.47,-12.67]){
  tile(rect(u,u+.09,18.35,27.8),approach,ink,.056);
  tile(rect(u+.09,u+.15,18.35,27.8),approach,frame,.057);
}
const landing=level(27.8);
const court=plane(rect(-32.4,-2.11,27.8,33.05),landing,0,0);
for(let k=0;k<23;k++){
  const u=-32.25+1.31*k;
  tile(rect(u,u+1.27,28.07,32.78),court,k%2?0xbeb8af:0xb0aca5);
}
for(const v of [28.3,32.48]){
  box(-32.4,-2.11,landing+.048,landing+.066,v,v+.109,steel);
}
// Low retaining wall and two courses of handrail on the downhill edge.
const grade=.076;
const track=plane(rect(-58.8,-32.4,27.8,33.05),landing+32.4*grade,grade,0);
for(let i=0;i<20;i++){
  const u=-58.8+i*26.4/20;
  for(let j=0;j<3;j++){
    const v=28.06+j*1.58;
    tile(rect(u,u+1.274,v,v+1.521),track,(i+j)%4?paver:0xa69988);
  }
  if(i%2===1){
    const [x,y,z]=track([u,28.03]);
    box(x-.067,x+.067,y-.13,y+.96,z-.067,z+.067,ink);
    coll.push({pts:rect(x-.09,x+.09,z-.09,z+.09),h:y+.96});
  }
}
for(const d of [.54,.94]){
  beam(track([-57.49,28.03],d),track([-33.72,28.03],d),.066,d<.7?steel:0xb0895a);
}
for(const v of [28.25,32.66])tile(rect(-58.8,-32.4,v,v+.11),track,shade,.051);
// The coarse terrain drops away sooner than the detailed verge. Carry
// two stone flights down to it. The upper flight and its landing remain
// usable where terrain covers the foot of the stair.
const breakHeight=landing-26.4*grade;
const rise=.17,run=.385,steps=12;
const left=27.8,right=33.05;
function fence(a,d,y,h,n){
  const at=u=>y+(u-a)*(h-y)/(d-a);
  for(const v of [28.03,32.82]){
    for(let i=0;i<n;i++){
      const u=a+(d-a)*(i+.5)/n;
      box(u-.045,u+.045,at(u)-.19,at(u)+.96,v-.048,v+.048,ink);
      box(u-.086,u+.086,at(u)-.11,at(u)+.13,v-.08,v+.08,steel);
    }
    for(const k of [.52,.94]){
      beam([a,y+k,v],[d,h+k,v],.066,k<.7?steel:0xb0895a);
    }
    coll.push({pts:rect(a,d,v-.087,v+.087),low:y-.12,h:h+1});
  }
}
for(let i=0;i<2;i++){
  const a=-69.4+5.98*i,d=a+run*steps;
  const lo=breakHeight-(2-i)*steps*rise,hi=lo+steps*rise;
  const P=rect(a,d,left,right),s=rise/run;
  const [dx,dz]=toWorld(s,0,ry);
  // The walking plane passes through the middle of each tread.
  plat.push({pts:project(P),slope:[lo-s*a,dz,0,dx]});
  if(!i)face([[a,skirt,left],[a,skirt,right],[a,lo,right],[a,lo,left]],granite);
  fence(a,d,lo,hi,4);
  for(let k=0;k<steps;k++){
    const u=a+k*run,t=lo+(k+.5)*rise;
    const down=k===0?lo:t-rise;
    const riser=(x,y,h,v,w)=>[[x,y,v],[x,y,w],[x,h,w],[x,h,v]];
    face(riser(u,down,t,left,right),k%3?granite:shade);
    flat(b,rect(u,u+run,left,right),t,k%4?paver:pearl);
    const end=k===0||k===steps-1;
    face(riser(u-.008,t-.037,t,left+.38,right-.38),end?sand:frame);
    if(end)for(const v of [left+.44,right-.93]){
      lit(riser(u-.015,t-.049,t-.011,v,v+.49),'warm');
    }
    for(const v of [left,right]){
      const edge=front(u,u+run,skirt,t,v);
      face(v===left?edge.reverse():edge,granite);
    }
    if(k===steps-1)face(riser(d,t,hi,left,right),granite);
  }
  if(i===0){
    const at=plane(rect(d,d+1.36,left,right),hi,0,0);
    for(let k=0;k<3;k++){
      const v=left+.29+1.56*k;
      tile(rect(d+.04,d+1.32,v,v+1.52),at,k===1?paver:pearl);
    }
    fence(d,d+1.36,hi,hi,2);
  }
}
const bollard=(u,v,h)=>{
  pier(u,v,skirt,h+.15,.233,.22,steel,8);
  pier(u,v,h+.15,h+1.06,.154,.154,ink,8);
  for(const s of [-1,1])lit(front(u-s*.155,u+s*.155,h+.74,h+.98,v+s*.16),'warm');
  coll.push({pts:rect(u-.19,u+.19,v-.19,v+.19),h:h+1.06});
};
for(const u of [-23.34,-12.44])bollard(u,24.78,level(24.78));
for(const u of [-57.48,-51.5,-45.52,-39.54,-33.56])bollard(u,32.56,landing+(u+32.4)*grade);

// Planting flanks the entry. The edges change direction to clear the
// columns, the braces and the main crossing of the approach.
function planter(P,y,n,seed){
  prism(b,P,skirt,y,granite,{roofHex:moss});
  coll.push({pts:P,h:y+.05});
  parapet(b,P,y,.154,sand,{t:.18,copeHex:frame});
  for(let k=0;k<P.length;k++){
    const a=P[k],e=P[(k+1)%P.length];
    const m=Math.round(Math.hypot(a[0]-e[0],a[1]-e[1])/1.8);
    for(let i=0;i<m;i++){
      const t=(i+.5)/m;
      const x=a[0]+(e[0]-a[0])*t,z=a[1]+(e[1]-a[1])*t;
      addBlob(b,{x,z,y:y+.36,rx:1.06,ry:.68,rz:.81,hex:(i+k)%5?0x537540:0x829151,seed:seed+i*27+k,sub:0});
    }
  }
  for(const [i,[x,z,r]]of n.entries()){
    addZelkovaTree(b,{x,z,y,scale:r,seed:seed+47*i,detail:'low'});
    coll.push({pts:rect(x-.23,x+.23,z-.23,z+.23),h:y+5.32});
  }
}
planter([[-35.68,21.07],[-25.42,21.34],[-26.1,26.62],[-33.17,27.11],[-36.28,25.69]],1.51,
  [[-33.12,23.44,1.12],[-28.92,24.56,1.06]],101);
planter([[-9.13,21.24],[-3.15,21.82],[2.01,25.48],[-2.31,27.46],[-9.16,26.64]],1.54,
  [[-6.16,24.12,1.21]],242);
planter([[-46.81,21.32],[-39.95,21.41],[-38.52,25.61],[-47.12,26.93]],1.16,
  [[-43.73,23.64,1.22]],57);
planter(circle(-18.07,37.32,3.71,18),1.68,[[-18.07,37.32,1.35]],3);

// Narrow northern service porch. Its head and soffit sit above the two
// leaves, where a separate small volume in the tile crossed the wall.
const loading=rect(-78.32,-69.26,-77.99,-75.74);
slab(loading,4.17,4.64,steel);
viewColl.push(coll.length);
coll.push({pts:loading,low:4.17,h:4.64});
const service=rect(-77.73,-69.75,-77.43,-75.34);
prism(b,service,skirt,4.22,pearl);
coll.push({pts:service,h:4.22});
// The roller shutters and lamps stand proud of the north wall.
const viewWalls=[[-77.73,-69.75,-77.51,-77.43,-1.31,4.22]];
for(let i=0;i<2;i++){
  const u=-77.31+i*3.74;
  face(front(u+3.28,u,-1.31,3.89,-77.46),ink);
  for(let k=0;k<15;k++){
    const y=-1.23+k*.336;
    face(front(u+3.23,u+.05,y,y+.31,-77.48),k%4?steel:shade);
  }
  lit(front(u+2.81,u+.34,3.91,4.05,-77.51),'lobby');
}

const far=[
  farBox(-8.89,7.9,62.19,22.96,skirt,top-skirt,'#829eb7',ry),
  farBox(17.14,-3.22,43.22,27.69,skirt,15.53-skirt,'#b2bbbd',ry),
  farBox(-45.01,8.22,31.18,23.67,skirt,13.67-skirt,'#748da3',ry),
  farBox(-63.42,-20.5,15.35,61.4,skirt,13.67-skirt,'#8e9eac',ry,.32),
  farBox(-47.21,-59.58,77.1,32.74,skirt,16-skirt,'#a8b5b9',ry),
];
await writeOffice({id:'eumseong-kgs',name:'한국가스안전공사 본사',title:'Korea Gas Safety Corporation Headquarters, Eumseong',
  gu:'충북 음성군',x,z,top,deck,dem:99.33,ry,groundOffset:[...toWorld(-17.6,18.1,ry),0],
  shareVertices:true,excludeYards:true,preserveYardRows:true,
  treeOffset:toWorld(-34,30,ry),treeRadius:39,plan,coll,plat,viewColl,viewWalls,far,walls:[2,0,2,2,0],radius:122,...facade,glassShadow:true,
  notes:'Original model and glass maps by scripts/gen-eumseong-kgs.mjs. OpenStreetMap contributors (ODbL), ways 680263895 and 680263271. Storey spacing, enclosure, rear, equipment and grounds estimated. See audit/regional-landmarks/eumseong-kgs.md.'});
