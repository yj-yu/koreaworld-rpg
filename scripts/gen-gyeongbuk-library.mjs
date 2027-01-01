// Gyeongbuk Library, Homyeong-eup, Yecheon. The outer square follows
// OpenStreetMap contributors (ODbL), way 1480566655. The library has an
// open central court. The upper reading rooms bridge the entrance stairs.
import {BUCKET,addBox,addBlob,addStrut,addZelkovaTree,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,letters,outward,parapet,prism,rect,rib,toWorld} from './lib/modern-kit.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=133237,z=110071,ry=-.194,skirt=-3.96,step=1.18,deck=5.86,top=24.78;
const door=-2.2,back=-18.45,side=26.24,ledge=10.06,crown=21.74;
const projected=P=>P.map(p=>toWorld(...p,ry).map(n=>+n.toFixed(4)));
const plan=projected([[-32.37,-32.41],[-26.86,-46.56],[20.85,-46.56],[32.37,-32.41],[32.37,32.39],[-32.37,32.39]]);
const facade=civicGlass({seed:1480566655,base:[35,69,96],occupancy:.28,rough:.23,metal:.19});
const {b,glass,day,night,lit,entrance}=facade,coll=[],viewColl=[],plat=[],viewWalls=[];
const ivory=0xe4e2db,pearl=0xeeeae1,stone=0xd3cfc6,limestone=0xc6c4be,grey=0xa1a2a2;
const ash=0x827f7a,blue=0x293f53,shadow=0x2b343d,steel=0x72818b,white=0xf9f9f3;
const trim=0x495a66,silver=0xb0bbc1,oak=0x997352,wood=0x784e35,bronze=0xa68c63;
const box=(...args)=>addBox(b,...args),beam=(a,d,r,c)=>addStrut(b,a,d,r,c);
const quad=(points,c)=>b.pushQuad(0,...points,c);
const north=(a,d,y,h,v)=>[[d,y,v],[a,y,v],[a,h,v],[d,h,v]];
function solid(pts,h,low){
  viewColl.push(coll.length);
  coll.push({pts,h,low});
}
function volume(a,d,u,v,y,h,c){
  const pts=rect(a,d,u,v);
  prism(b,pts,y,h,c,{bottom:y>0});
  solid(pts,h,y>0?y:undefined);
}

// Across the north court, one end of the bar is solid, and the
// ground and first floor at the other end step back two bays.
volume(-side,-19.98,-side,-9.66,skirt,ledge,stone);
volume(9.64,side,-side,-9.66,skirt,ledge,limestone);
volume(-19.98,9.64,back,-9.66,skirt,ledge,blue);
volume(-side,side,-side,-9.66,ledge,crown,ivory);
volume(-side,side,9.66,side,skirt,crown,ivory);
for(const [a,d] of [[-side,-10],[10,side]])volume(a,d,-9.66,9.66,skirt,crown,ivory);

// Glazing of the reading rooms. Three panes share one reflected sky,
// but the lights, books and lowered shades end at the stone dividers.
// Reserve the upper part of the maps for the doors and curtain walls.
const random=mulberry32(1480566656);
const spines=[[128,79,53],[158,170,161],[206,184,142],[96,115,141],[72,106,115],[180,155,86]];
for(let i=0;i<30;i++)for(let j=0;j<5;j++){
  const blind=random()<.26?Math.floor(6+random()*29):0,on=random()<.35;
  const stack=random()<.55,table=random()<.7,tone=12*random()+j*5;
  const temp=random()<.77?[244,203,133]:[184,211,228];
  for(let a=0;a<17;a++)for(let d=0;d<48;d++){
    const u=i*17+a,v=j*48+d,k=4*((511-v)*512+u);
    const frame=a===0||a===16||d===0||d===47||d===31;
    const lamp=d>=39&&d<=40&&a>3&&a<13,shade=d>=48-blind;
    const reflection=Math.sin((u+d*.08)*.064)*8+8*Math.cos(u*.3)+d*.79+tone;
    const branches=d<10+5*Math.sin(.12*u)+2*Math.sin(.57*u);
    const books=stack&&d<21,bar=books&&(d%7===1||u%13===1);
    const chair=table&&(d===12||d<12&&(a===3||a===13));
    const book=spines[(Math.floor(a/2)+i+3*Math.floor(d/7))%spines.length];
    const room=frame?[35,45,60]:shade?(d%2?[165,162,154]:[136,138,134]):
      lamp?[233,222,184]:chair?[115,83,52]:bar?[88,60,43]:books?book:[33,58,85];
    for(let c=0;c<3;c++){
      const sky=(branches?[25,49,59]:[31,68,97])[c]+reflection;
      day.data[k+c]=Math.round(frame?room[c]:room[c]*.27+sky*.73);
      const l=on&&!frame?(shade?.36:lamp?.95:books?.14:.26):.014;
      night.data[k+c]=Math.round(temp[c]*l+(on&&books&&!shade?.58:.015)*room[c]);
    }
  }
}
function room(points,i,j){
  const u=(i%30)*17,v=(j%5)*48;
  const a=(u+.5)/512,d=(u+16.5)/512,t=(511.5-v)/512,h=(464.5-v)/512;
  if(!b.pushQuad(BUCKET.WATER,...points,0xffffff))throw Error('Invalid reading room pane');
  facade.uv.push(a,t,d,t,d,h,a,h);
}

// On each facade, u runs clockwise in plan and d is the distance from
// the centre along the outward normal. The window glass lies 29 cm
// behind the outermost face. Side reveals have their own stone return.
const faces=[[1,0],[0,1],[-1,0],[0,-1]].map(([c,s])=>{
  const at=(u,y,d)=>[u*c+d*s,y,u*s-d*c];
  const face=(a,d,y,h,r)=>[at(d,y,r),at(a,y,r),at(a,h,r),at(d,h,r)];
  const block=(a,d,y,h,r,R,color,ends=true)=>rib(b,{at:(u,y,k)=>at(-u,y,k)},-d,-a,y,h,r,R,color,{ends});
  return {at,face,block};
});
const bay=4.18;
for(const [sideNo,{face,block}] of faces.entries()){
  const west=sideNo===3,south=sideNo===2,stair=west?6:sideNo===1?5:-1;
  function stoneBand(a,d,y,h,c){
    block(a,d,y,h,side,26.61,c);
    quad(face(a,d,h-.026,h,26.619),limestone);
  }
  for(const [y,h] of [[ledge,10.96],[14.78,16.08],[19.89,crown]]){
    if(stair<0)stoneBand(-26.6,26.6,y,h,ivory);
    else{
      const u=(stair-5.5)*bay;
      stoneBand(-26.6,u-1.71,y,h,ivory);
      stoneBand(u+1.71,26.6,y,h,ivory);
    }
  }
  for(let i=0;i<12;i++){
    const u=(i-5.5)*bay;
    if(i===0)stoneBand(-26.59,u-1.71,10.95,19.9,pearl);
    if(i===11)stoneBand(u+1.71,26.59,10.95,19.9,pearl);
    else for(const [y,h] of [[10.96,14.78],[16.08,19.89]])stoneBand(u+1.71,u+bay-1.71,y,h,i%2?stone:ivory);
    if(i===stair){
      glass(face(u-1.71,u+1.71,-.18,21.55,26.294),4,6,10,22);
      for(let j=0;j<4;j++){
        const a=u-1.7+j*1.134;
        block(a-.034,a+.034,-.1,21.56,26.29,26.44,silver);
      }
      for(let j=0;j<14;j++){
        const y=1.13+j*1.468;
        quad(face(u-1.71,u+1.71,y,y+.061,26.336),steel);
      }
      continue;
    }
    for(const [j,y,h] of [[0,10.96,14.78],[1,16.08,19.89]]){
      if(west&&(i===4||i===5)||sideNo===1&&i===6){
        stoneBand(u-1.71,u+1.71,y,h,ivory);
        glass(face(u-.58,u+.58,y+.63,y+1.61,26.633),2,1,5+i,26+j);
        block(u-.64,u+.64,y+.56,y+.63,26.59,26.77,stone);
        continue;
      }
      for(let t=0;t<3;t++){
        const a=u-1.71+1.2*t,d=a+1.02;
        room(face(a,d,y,h,26.32),i*3+t+7*sideNo,j+sideNo);
        if(t<2)block(d,d+.18,y,h,26.26,26.61,pearl);
        quad(face(a,d,y+2.43,y+2.512,26.354),silver);
        quad(face(a,d,y+2.498,y+2.548,26.36),steel);
        quad(face(a,d,y,y+.097,26.354),shadow);
      }
      block(u-1.74,u+1.74,y-.074,y+.02,26.29,26.68,stone);
    }
  }

  // The service cores interrupt both runs of small side windows.
  // The park elevation retains two floors of glass beneath the stacks.
  for(let i=0;i<12;i++){
    if(i===stair||!sideNo&&i<8)continue;
    const u=(i-5.5)*bay;
    const service=west&&(i===4||i===5)||sideNo===1&&i===6;
    const wide=south&&i>=4&&i<=7;
    if(!service){
      const a=wide?2.09:.95;
      glass(face(u-a,u+a,wide?5.9:6.74,wide?9.76:8.78,26.29),wide?4:2,1,i*4,25);
      block(u-.047,u+.047,wide?5.9:6.74,wide?9.76:8.78,26.27,26.39,silver);
      block(u-a-.07,u+a+.07,wide?5.82:6.66,wide?5.9:6.74,26.26,26.48,limestone);
    }
    for(let j=0;j<2;j++){
      const v=u-2.09+2.09*j;
      const base=west&&i<6?2.07:.06;
      if(service||sideNo===1&&i<4){
        if(j===0)block(v,v+4.18,1.89,4.98,26.23,26.46,limestone);
        continue;
      }
      glass(face(v,v+2.09,base,5.26,26.28),2,2,(i*4+2*j)%62,30);
      block(v-.055,v+.055,base,5.34,26.25,26.42,steel);
      quad(face(v,v+2.09,3.65,3.76,26.319),pearl);
    }
  }
  if(sideNo===0){
    glass(face(-25.08,-20.01,.14,5.19,26.313),4,2,15,30);
    block(-25.11,-19.99,5.241,5.7,26.22,26.56,limestone);
    block(9.64,26.58,5.241,5.7,26.22,26.56,stone);
  }else{
    for(const [a,d] of stair<0?[[-26.58,26.58]]:[[-26.58,(stair-5.5)*bay-1.71],[(stair-5.5)*bay+1.71,26.58]]){
      block(a,d,5.241,5.7,26.24,26.52,limestone);
      quad(face(a,d,5.27,5.38,26.56),steel);
    }
  }
}

// Cylindrical piers under the north reading rooms. At the two upper
// entrances the outer terrace meets an intermediate landing. Glass
// across the lobby sits a full bay behind the corner columns.
for(const u of [-18.88,-11.16,6.73]){
  const v=-24.07;
  for(const [r,y,h,color] of [[.86,-.79,1.49,stone],[.63,1.49,9.82,pearl],[.73,9.82,10.06,white]])
    prism(b,ellipse(u,v,r,r,18),y,h,color);
  solid(ellipse(u,v,.71,.71,12),ledge);
}
for(const [a,d] of [[-19.95,-7.27],[2.87,9.62]]){
  const count=Math.round((d-a)/1.72);
  glass(north(a,d,.37,4.94,back-.046),count,1,22,27);
  for(let i=0;i<=count;i++){
    const u=a+(d-a)*i/count;
    box(u-.051,u+.051,.41,5.16,back-.18,back-.032,silver);
  }
  box(a,d,3.98,4.067,back-.178,back-.026,steel);
}
// The landing serves two pairs of sliding leaves. The first-floor
// transom continues across the openings without a mullion behind them.
// Centre the leaves between the piers. Both outer panes stay clear of
// the columns, including the walking camera's 1.35 m approach zone.
const stairDoor=-15.02;
const gallery=entrance({left:141,top:56,leaves:4,slot:3,glow:.71});
glass(north(-19.97,-17.42,5.89,8.9,back-.04),1,1,21,26);
glass(north(-12.62,9.6,5.89,8.9,back-.04),17,1,23,26);
glass(north(-19.97,9.6,8.9,9.88,back-.04),23,1,21,27);
for(let i=0;i<2;i++){
  const u=stairDoor+(i-.5)*2.4;
  for(const d of [-1,1]){
    const a=u+d*.57,t=u+d*1.149,k=u+d*.18;
    gallery(north(a-.527,a+.527,5.95,8.69,back-.058),2*i+(d<0?1:0));
    box(a-.546,a+.546,5.86,6.02,back-.141,back-.021,steel);
    box(a-.546,a+.546,6.91,7.026,back-.129,back-.031,pearl);
    box(t-.044,t+.044,5.86,8.89,back-.188,back,silver);
    box(k-.043,k+.043,6.37,7.61,back-.244,back-.179,bronze);
    for(const y of [6.48,7.45])box(k-.042,k+.042,y,y+.061,back-.236,back-.047,steel);
  }
  lit(north(u-1.104,u+1.104,8.722,8.81,back-.09),'warm');
  box(u-.27,u+.27,8.527,8.793,back-.212,back-.061,shadow);
}
viewWalls.push([-17.42,-12.62,back-.206,back,deck,8.9]);
for(let i=0;i<24;i++){
  const u=-19.97+29.57*i/23;
  if(u> -17.42&&u< -12.62)continue;
  box(u-.035,u+.035,5.87,9.9,back-.14,back-.03,silver);
}
box(-19.98,9.64,8.84,8.924,back-.134,back-.034,steel);
const leaf=entrance({left:8,top:56,leaves:6,slot:1,glow:.91});
for(let i=0;i<3;i++){
  const u=door+(i-1)*3.26;
  for(const sign of [-1,1]){
    const a=u+sign*.73,k=u+sign*.195,m=u+sign*1.496;
    leaf(north(a-.677,a+.677,step+.058,4.099,back-.054),i*2+(sign<0?1:0));
    box(a-.686,a+.686,step,step+.109,back-.137,back-.014,steel);
    box(a-.686,a+.686,2.193,2.294,back-.137,back-.033,silver);
    box(k-.034,k+.034,1.62,2.86,back-.27,back-.211,pearl);
    for(const y of [1.71,2.73])box(k-.046,k+.046,y,y+.086,back-.231,back-.047,steel);
    box(m-.061,m+.061,step-.03,4.69,back-.212,back-.026,silver);
  }
  lit(north(u-1.44,u+1.44,4.184,4.626,back-.04),'lobby');
  box(u-.28,u+.28,4.07,4.225,back-.255,back-.035,trim);
}
box(-7.34,2.96,4.684,5.314,back-.36,back,wood);
for(let i=0;i<10;i++){
  const a=-7.29+i*1.024;
  lit(north(a,a+.97,4.942,5.059,back-.367),'warm');
}
// Door posts, sliders and handles stand proud of the structural wall.
viewWalls.push([-7.34,2.96,back-.218,back,step,4.684]);
// Leave 10 cm in front of the light strip and below the wood fascia.
viewWalls.push([-7.34,2.96,back-.367-.1,back,4.684-.1,5.314]);
const name='경북도서관';
letters(b,name,{x:-15.52,y:20.21,z:-26.695,dir:[-1,0],h:1.23,weight:.097,track:.252,hex:0x254c77,depth:.115});

// The apron climbs to the doors from three sides. Corners share
// diagonals so the visible paving and the walker's height agree.
const west=-18.71,east=9.68,edge=-36.21,fall=.203,tail=-45.57;
function yard(P,y,dx=0,dz=0,c=stone){
  const Q=outward(P),[a,d]=toWorld(dx,dz,ry),height=(x,z)=>y+dx*x+dz*z;
  const draw=(R,color,k=.015)=>quad([...outward(R)].reverse().map(([x,z])=>[x,height(x,z)+k,z]),color);
  prism(b,Q,-2.26,height,ash);
  draw(Q,c,0);
  plat.push({pts:projected(Q),slope:[y,d,0,a]});
  return draw;
}
const pad=yard(rect(west,east,edge,-18.28),step,0,0,0xc7b3a3);
const approach=yard([[-26.12,tail],[19.04,tail],[east,edge],[west,edge]],step-edge*fall,0,fall,limestone);
yard([[-26.12,tail],[west,edge],[west,-18.28],[-26.12,-18.28]],step-west*fall,fall,0,0xb29584);
yard([[east,edge],[19.04,tail],[19.04,-18.28],[east,-18.28]],step+east*fall,-fall,0,0xb29584);
for(let j=0;j<15;j++){
  const v=edge+1.19*j;
  pad(rect(west,east,v,v+.025),ash);
  for(let i=0;i<12;i++){
    const a=west+(i+(j%2)*.5)*2.371;
    if(a+.024<east)pad(rect(a,a+.024,v,v+1.18),0xaa9280);
  }
}
for(const u of [door-5.37,door+4.86]){
  pad(rect(u,u+.51,edge,back),ivory,.027);
  approach(rect(u,u+.51,tail,edge),pearl);
}
for(let i=-2;i<=2;i++){
  const a=door-.023+i*.083;
  pad(rect(a,a+.046,edge,back-1.76),0xe0b341,.034);
  approach(rect(a,a+.046,tail,edge),0xe0b341,.025);
}
for(let j=0;j<2;j++)for(let i=0;i<39;i++){
  const u=door-4.84+i*.25,v=back-1.89+j*.167;
  pad(rect(u,u+.127,v,v+.105),0xe0ae49,.045);
}

// Two flights, 13 risers per flight, with a full landing. The collision
// surface follows the line through the nosings to avoid camera bobbing.
// Keep the first-floor walkway and the path under it independent.
const left=-17.53,right=-12.91,rise=.18,run=.347,foot=-35.45;
const middle=foot+13*run,restart=middle+1.62,finish=restart+13*run;
function platform(P,h,dz=0){
  const [a,d]=toWorld(0,dz,ry);
  plat.push({pts:projected(P),slope:[h,d,0,a]});
}
for(const [v,y] of [[foot,step],[restart,step+13*rise]]){
  const h=rise/run;
  platform(rect(left,right,v,v+13*run),y-v*h,h);
  for(let j=0;j<13;j++){
    const u=v+j*run,t=y+rise*(j+1);
    box(left,right,step-.03,t,u,u+run,j%2?grey:limestone);
    box(left,right,t-.035,t+.014,u-.031,u+.042,pearl);
    for(const a of [left,right]){
      if(j%3===0)box(a-.033,a+.033,t-.15,t+.967,u-.024,u+.024,steel);
      const pts=rect(a-.127,a+.127,u,u+run);
      prism(b,pts,step-.25,t+.24,limestone);
      coll.push({pts,h:t+1.04});
    }
  }
  for(const a of [left,right])for(const off of [.51,1.08])
    beam([a,y+off,v],[a,y+off+13*rise,v+13*run],.048,off>1?steel:silver);
}
platform(rect(left,right,middle,restart),step+13*rise);
volume(left,right,middle,restart,-1,step+13*rise-.27,limestone);
box(left,right,step+13*rise-.27,step+13*rise,middle,restart,stone);
for(const a of [left,right]){
  const pts=rect(a-.126,a+.126,middle,restart);
  prism(b,pts,step,3.8,limestone);
  coll.push({pts,h:4.58});
  for(const y of [4.03,4.6])beam([a,y,middle],[a,y,restart],.048,steel);
}
for(const Q of [rect(-19.98,-9.81,finish,-21.54),rect(-19.98,9.64,-21.54,back)]){
  prism(b,Q,deck-.57,deck,stone,{bottom:true,roofHex:0xbeada2});
  solid(Q,deck-.26,deck-.57);
  platform(Q,deck);
}
for(const v of [finish+.186,middle+.31,restart-.29,foot-.38]){
  const y=v<foot?step:v<finish?step+13*rise:deck;
  for(let i=0;i<22;i++){
    const u=left+.148+i*.201;
    flat(b,rect(u,u+.116,v+.04,v+.19),y+.024,0xe4b450);
  }
}
for(let i=0;i<8;i++){
  const a=-19.68+i*1.198;
  flat(b,rect(a,a+.031,finish+.05,back-.18),deck+.013,ash);
}
const rail=(a,d,u,v)=>{
  const P=rect(a-.062,d+.062,u-.062,v+.062);
  prism(b,P,deck,deck+.27,limestone);
  coll.push({pts:P,h:deck+1.19,low:deck});
  for(const h of [.62,1.184])beam([a,deck+h,u],[d,deck+h,v],.048,steel);
  const n=Math.ceil(Math.hypot(d-a,v-u)/1.21);
  for(let i=0;i<=n;i++){
    const x=a+(d-a)*i/n,z=u+(v-u)*i/n;
    box(x-.034,x+.034,deck+.26,deck+1.18,z-.034,z+.034,trim);
  }
};
rail(-19.92,left,finish,finish);
rail(right,-9.85,finish,finish);
rail(-9.85,-9.85,finish,-21.48);
rail(-9.85,9.56,-21.48,-21.48);
box(-19.99,-19.69,step,deck-.41,finish,back,stone);
solid(rect(-19.99,-19.69,finish,back),deck-.41);
for(const [u,v] of [[-18.88,-24.07],[-11.16,-24.07],[6.73,-24.07]]){
  const rim=ellipse(u,v,.733,.733,16);
  prism(b,rim,2.01,2.24,bronze,{top:false});
  for(let j=0;j<16;j++){
    const [a,d]=rim[j],[A,D]=rim[(j+1)%16];
    lit([[A,2.24,D],[a,2.24,d],[a,2.29,d],[A,2.29,D]],'warm');
  }
  prism(b,rim,2.29,2.35,steel);
}
for(let j=0;j<12;j++){
  const a=-9.58+j*1.548;
  flat(b,rect(a,a+1.49,-21.43,-18.56),5.269,j%2?oak:wood,{up:false});
  lit([[a+.65,5.25,-21.1],[a+.65,5.25,-18.8],[a+.754,5.25,-18.8],[a+.754,5.25,-21.1]].reverse(),'warm');
}

// A sheltered deck on the park face sits over the sunken reading room.
// Terraces on either side hold grasses and box hedges.
for(const sign of [-1,1]){
  const a=sign<0?-25.96:8.04,d=sign<0?-8.04:25.96;
  const P=rect(a,d,24.79,27.31);
  prism(b,P,-2.28,5.78,stone,{roofHex:0x7c8648});
  solid(P,5.83);
  parapet(b,P,5.78,.21,limestone,{t:.16});
  glass([[a,.17,27.341],[d,.17,27.341],[d,5.24,27.341],[a,5.24,27.341]],16,2,1,31);
  for(let j=0;j<=12;j++){
    const u=a+j*(d-a)/12;
    box(u-.071,u+.071,.25,5.32,27.29,27.49,silver);
    if(j<12)addBlob(b,{x:u+.79,y:6.046,z:26.88,rx:.885,ry:.32+.28*random(),rz:.39,hex:j%2?0x71864a:0x586f39,sub:0,seed:j+21});
  }
}
const garden=rect(-8.39,8.39,26.12,28.73);
prism(b,garden,5.31,5.9,pearl,{bottom:true,roofHex:oak});
solid(garden,5.9,5.31);
for(const u of [-7.84,7.84]){
  const P=rect(u-.31,u+.31,26.74,28.45);
  prism(b,P,skirt,10.62,stone);
  solid(P,10.62);
}
for(let j=0;j<=26;j++){
  const u=-7.6+j*15.2/26;
  box(u-.036,u+.036,5.87,7.11,28.53,28.65,bronze);
}
box(-7.65,7.65,7.11,7.24,28.47,28.71,oak);
box(-7.67,7.67,9.78,10.25,26.21,28.79,stone);
solid(rect(-7.67,7.67,26.21,28.79),10.25,9.78);

// Reading terraces enclose an open planted court. Paired half-height
// screens and the upper stair enclosure remain visible from above.
const court=rect(-10,10,-9.66,9.66);
prism(b,court,skirt,step,stone,{roofHex:0xc2b3a3});
platform(court,step);
for(const [i,{face,block}] of faces.entries()){
  const w=i%2?9.66:10,d=i%2?10:9.66;
  for(let j=0;j<4;j++){
    const y=[1.18,5.86,10.33,15.58][j],h=[5.33,9.92,15.1,20.69][j];
    glass(face(-w,w,y,h,-d+.052),13,1,(i*13)%46,23+j);
    block(-w,w,h,h+.32,-d,-d+.49,j===1?wood:stone);
  }
  for(let j=0;j<13;j++){
    const a=-w+2*w*j/13;
    block(a,a+.126,step-.055,20.85,-d+.06,-d+.24,j%3?steel:oak,false);
  }
  block(-w,w,20.97,21.88,-d,-d+.37,limestone);
}
for(const [u,v,r,key] of [[-4.21,-3.15,3.19,39],[3.94,2.9,3.41,38]]){
  const P=ellipse(u,v,r,r,24);
  prism(b,P,step,step+.45,stone,{roofHex:0x8c9849});
  coll.push({pts:P,h:step+.54});
  addZelkovaTree(b,{x:u,y:step+.41,z:v,scale:1.01,seed:key,detail:'low'});
  coll.push({pts:ellipse(u,v,.28,.28,10),h:step+5.7});
  for(let j=0;j<5;j++){
    const a=2*Math.PI*j/5;
    addBlob(b,{x:u+(r-.8)*Math.cos(a),y:step+.7,z:v+(r-.8)*Math.sin(a),rx:.74,ry:.51,rz:.79,
      hex:j%2?0x729154:0x55733e,sub:0,seed:24+j});
  }
}

// Four shallow petals turn up towards a continuous fascia. The highest
// point is at the diagonals. Each diagonal joins two sectors exactly,
// with individual raised seams and shaded soffits on the exposed edge.
const lip=31.83,level=(t,d)=>22.03+.496*t*t+.125*Math.max(0,d-25.32);
for(const [i,{at}] of faces.entries()){
  const roof=(t,d,h=0)=>at(t*d,level(t,d)+h,d);
  const count=22;
  for(let n=0;n<count;n++){
    const a=2*n/count-1,d=2*(n+1)/count-1;
    const sheet=(p,q,h)=>[roof(a,p,h),roof(d,p,h),roof(d,q,h),roof(a,q,h)];
    for(const [u,v] of [[14.26,25.32],[25.32,lip]]){
      quad(sheet(u,v,.309),n%3?0xd6dadd:0xdee2e4);
      quad(sheet(u,v,0).reverse(),n%2?silver:limestone);
      quad([roof(a,u,.327),roof(a+.004,u,.327),roof(a+.004,v,.327),roof(a,v,.327)],grey);
    }
    for(const [h,H,c] of [[0,.095,0xdfe5e5],[.095,.181,trim],[.181,.309,pearl]])
      quad([roof(d,lip,h),roof(a,lip,h),roof(a,lip,H),roof(d,lip,H)],c);
    quad([roof(a,14.26,-.31),roof(d,14.26,-.31),roof(d,14.26,.309),roof(a,14.26,.309)],grey);
    quad(sheet(30.93,31.21,-.036).reverse(),white);
  }
  for(let j=0;j<13;j++){
    const u=(j-6)*bay,p=26.46,q=30.82,k=level(u/p,p)-.12;
    const cut=(s)=>[at(u+s,20.91,p),at(u+s,22.13+.46*(u/p)**2,p),
      at(u+s,level(u/q,q),q),at(u+s,level(u/q,q)-.146,q)];
    const P=cut(-.227),Q=cut(.227);
    quad(P,pearl);
    quad([...Q].reverse(),pearl);
    quad([P[3],Q[3],Q[0],P[0]],stone);
    quad([P[2],Q[2],Q[3],P[3]],white);
    if(j<12){
      const a=u+.52,d=u+bay-.52;
      lit([at(a,k+.11,26.716),at(d,k+.11,26.716),at(d,k+.11,26.638),at(a,k+.11,26.638)],'warm');
    }
  }
  // A narrow band of sedum along the roof walk.
  const band=(a,d,p,q,y,c)=>quad([at(a,y,p),at(d,y,p),at(d,y,q),at(a,y,q)],c);
  const w=i%2?10.2:10.56;
  band(-w,w,w,13.68,21.859,0x778842);
  band(-w,w,13.68,14.24,21.867,ash);
  for(let j=0;j<14;j++){
    const a=-w+2*w*j/14;
    band(a,a+1.37,w+.24,w+.8,21.88,j%3?0x91a858:0x829052);
  }
}
solid(rect(-lip,lip,-lip,-9.68),23.69,21.8);
solid(rect(-lip,lip,9.68,lip),23.69,21.8);
for(const [a,d] of [[-lip,-10],[10,lip]])solid(rect(a,d,-9.68,9.68),23.69,21.8);
const stairHead=rect(-18.34,-10.31,-7.04,3.18);
prism(b,stairHead,21.74,24.57,steel,{roofHex:silver});
facade.wrap(stairHead.map(([a,d])=>[a< -13?a-.053:a+.053,d<0?d-.051:d+.051]),22.42,24.44,1,{pitch:1.12,floor:27});
parapet(b,stairHead,24.57,top-24.57,pearl);
solid(stairHead,top,21.74);
for(const v of [-21.6,19.12])for(let j=0;j<14;j++){
  const a=-19.63+j*2.849;
  const k=22.546+.5*((a+1.31)/v)**2;
  const p=(u,t)=>[a+u,k+.64*(1-t),v+2.33*t];
  const grid=(u,U,t,T)=>[p(u,t),p(u,T),p(U,T),p(U,t)];
  quad(grid(0,2.67,0,1),j%3?0x344e6a:0x435e7d);
  for(const t of [0,.5,1])quad(grid(0,2.67,t-.013,t+.013).map(([x,y,z])=>[x,y+.015,z]),silver);
  for(const u of [.014,1.322,2.64]){
    quad(grid(u-.032,u+.032,0,1).map(([x,y,z])=>[x,y+.019,z]),silver);
    const A=p(u,0);
    box(A[0]-.045,A[0]+.045,22.137,A[1],v+.018,v+.108,steel);
  }
}

const far=[
  farBox(0,-14.06,52.7,8.54,skirt,ledge-skirt,'#558097',ry),
  farBox(18.11,-22.33,16.98,8.02,skirt,ledge-skirt,'#d6d3c8',ry),
  farBox(-23.21,-22.33,6.67,8.02,skirt,ledge-skirt,'#b0afb1',ry),
  farBox(0,-18.1,53,16.92,ledge,11.84,'#d1d0c7',ry),
  farBox(0,18.12,53,16.92,skirt,21.9-skirt,'#d8d5cc',ry),
  ...[-1,1].map(t=>farBox(18.24*t,0,16.54,19.32,skirt,21.91-skirt,'#d2d1c6',ry)),
  ...[-1,1].map(t=>farBox(0,t*21.13,63.66,21.4,21.92,.89,'#e3e7e7',ry)),
  ...[-1,1].map(t=>farBox(t*21.13,0,21.4,20.86,21.92,.89,'#e3e7e7',ry)),
  farBox(-14.33,-1.93,8.03,10.22,21.92,top-21.92,'#7c8f9d',ry),
];
await writeOffice({id:'gyeongbuk-library',name,title:'Gyeongbuk Library',gu:'경북 예천군',
  x,z,ry,deck,top,dem:106.09,groundOffset:[...toWorld(door,back,ry),0],
  plan,coll,viewColl,viewWalls,plat,far,walls:far.map(()=>0),
  radius:61,treeRadius:27,treeOffset:toWorld(-3.73,-22.68,ry),excludeYards:true,preserveYardRows:true,
  ...facade,glassShadow:true,shareVertices:true,packColors:true,
  notes:'Original model and glazing by scripts/gen-gyeongbuk-library.mjs. OpenStreetMap contributors (ODbL), way 1480566655. Dimensions, colours, stairs and planting estimated. See audit/regional-landmarks/gyeongbuk-library.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-17.32,-15.5,17.29,'서북쪽'],[14.57,-16.5,18.25,'동북쪽'],
  [-16.3,12.47,20.64,'서남쪽'],[14.38,12.2,21.17,'동남쪽'],
]);
