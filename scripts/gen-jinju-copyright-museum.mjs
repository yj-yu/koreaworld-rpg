// Jinju, Soho-ro 117. The museum and the upper office share one
// building, OSM way 1177565289 (OpenStreetMap contributors, ODbL).
// Local +x is the door facing the street. The neighbouring innovation
// centre starts just 2.73 m beyond the long south wall.
import {addBlob,addBox,addStrut,BUCKET,mulberry32} from './lib/heritage-park-kit.mjs';
import {farBox,letters,parapet,prism,rect,rib,toWorld,wallFrame} from './lib/modern-kit.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const name='국립저작권박물관',x=102033,z=264864,ry=.06135;
const entry=46.76,axis=-4.79,step=1.54,base=-6.35;
const west=-38.39,east=47.17,rear=-17.24,front=7.66,end=20.71,wing=13.28;
const upper=step+4.342,garden=step+10.071,top=39.44;
const facade=civicGlass({seed:1177565289,base:[47,78,103],rough:.249,metal:.133,occupancy:.294});
const {b,uv,day,night,glass,lit,entrance}=facade,rng=mulberry32(1177565289);
const {plat,project,grade}=civicGrade(b,ry);
const plan=project(rect(-57.51,72.09,-28.47,23.27));
const coll=[],viewColl=[],viewWalls=[];
const limestone=0xd3cabc,ash=0xb9b0a5,cream=0xede7de,clay=0xc4ae96,smoke=0x787471;
const warm=0xa18f81,slate=0x605e60,shadow=0x595451,joint=0x8b8782,roof=0x97948f;
const glassEdge=0x708895,iron=0x323f48,zinc=0x788287,steel=0xb2bcbf,ink=0x23313b;
const pale=0xddd8d0,stone=0xbab7ae,mid=0xa7a59f,wood=0xa87555,green=0x768a4a;
const box=(...a)=>addBox(b,...a),rod=(a,d,r,c=steel)=>addStrut(b,a,d,r,c);
const quad=(P,c)=>b.pushQuad(0,...P,c);
const south=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
const side=(p,q,y,h,u)=>[[u,y,q],[u,y,p],[u,h,p],[u,h,q]];
const tile=(a,d,p,q,y)=>[[a,y,q],[d,y,q],[d,y,p],[a,y,p]];
function solid(a,d,p,q,h,low){
  viewColl.push(coll.length);
  coll.push({pts:rect(a,d,p,q),h,low});
}
function block(a,d,p,q,y,h,c,r=c){
  prism(b,rect(a,d,p,q),y,h,c,{roofHex:r,bottom:y>0});
  solid(a,d,p,q,h,y>0?y:undefined);
}
// Both aprons reach the low-resolution terrain before the edge of
// their exclusion. The lane remains open under the low wing, with
// a separate pedestrian approach at each of the two ends.
const A=-56.38,B=-45.64,C=58.27,D=71.21;
const P=-27.42,Q=-18.36,R=17.39,S=22.98;
grade(B,C,Q,R,step,stone);
grade(B,C,P,Q,[-2.48,-1.88,step,step],mid);
grade(B,C,R,S,[step,step,-.761,-2.437],mid);
grade(A,B,Q,R,[-2.61,step,step,-2.61],mid);
grade(C,D,Q,R,[step,-1.061,-1.061,step],stone);
grade(A,B,P,Q,[-2.61,-2.48,step,-2.61],green);
grade(A,B,R,S,[-2.61,step,-2.437,-2.61],green);
grade(C,D,P,Q,[-1.88,-1.061,-1.061,step],green);
grade(C,D,R,S,[step,-1.061,-1.061,-.761],green);

// The east vestibule is set in under the end wall. Leave the corner
// gallery cantilevered beyond it, supported by two pairs of piers.
const rows=[upper+.237,garden+.118,17.001,22.35,27.801,33.108,top];
block(west,entry,rear+.66,front-.657,base,rows[0]+.053,ink);
block(west+.053,-21.64,front-.72,17.83,base+.064,upper+.105,warm);
block(-21.693,-7.29,front-.71,10.98,base,upper+.047,iron);
// An open corner balcony overlooks the foot of the stair. From below
// the soffit has the same outline as the rest of the gallery.
const recess=west+4.33,back=16.48,sill=upper+1.429,soffit=garden-.751;
block(west,wing,front-.04,back,upper,garden-.173,smoke,roof);
block(recess,wing,back,end,upper,garden-.173,smoke,roof);
block(west,recess,back,end,upper,sill,smoke,pale);
block(west,recess,back,end,soffit,garden-.173,smoke,roof);
block(west,west+.338,end-.349,end,sill,soffit,joint);
box(west-.067,west+.291,sill-.08,sill+.068,back,end+.041,zinc);
box(west+.288,recess+.024,sill-.08,sill+.068,end-.314,end+.041,zinc);
parapet(b,rect(west,wing,front-.04,end),garden-.173,.173,ash,{t:.206,copeHex:pale});
for(const u of [-34.64,-20.322,-7.286,7.348]){
  for(const v of [14.46,18.962]){
    block(u-.279,u+.279,v-.521,v+.521,base,upper+.018,mid);
    box(u-.297,u+.297,step-.213,step+.297,v-.541,v+.541,zinc);
  }
  box(u-.293,u+.293,upper-.379,upper+.042,13.72,19.64,ash);
  solid(u-.299,u+.299,13.72,19.64,upper+.048,upper-.379);
}
// Light slips through the two upper rows at the west end. The glass
// room above the terrace stops well below these slots.
const notch=-24.81,wallFront=front-.32,wallBack=rear+.32;
block(west+.164,east-.253,wallBack,wallFront,rows[0],rows[4]-.219,ink,roof);
block(notch,east-.253,wallBack,wallFront,rows[4]-.244,top-.414,ink,roof);
// Both stone screens continue past the end of the upper floors.
// Set the lift lobby well inside them to leave both sets of slots open.
block(notch-1.684,notch+.085,-10.34,-6.72,rows[4]-.243,rows[5]-.087,ash,stone);
parapet(b,rect(notch,east-.253,wallBack,wallFront),top-.414,.414,ash,{t:.267,copeHex:slate});
for(let i=0;i<7;i++){
  const u=west+.29+i*1.876;
  quad(tile(u,u+1.828,wallBack+.42,wallFront-.42,rows[4]-.189),i%2?stone:ash);
}
for(const h of [.388,.893,1.127])rod([west+.407,rows[4]+h-.216,wallBack+.354],[west+.407,rows[4]+h-.216,wallFront-.354],.033);
for(let j=0;j<=14;j++){
  const v=wallBack+.352+(wallFront-wallBack-.704)*j/14;
  box(west+.363,west+.451,rows[4]-.234,rows[4]+.948,v-.038,v+.038,iron);
}
// The tops of the glazed west wall and the higher core are at
// different levels, visible when arriving from above the river.
block(-13.62,3.28,-10.41,1.59,top-.51,top-.23,zinc);
box(-13.85,3.46,top-.271,top-.12,-10.55,1.71,ash);

// The street entrance is in the short elevation, under a single
// stone return. Look through four glazed leaves from the forecourt.
const pitch=1.38,canopy=step+4.11,portal=axis-3.94,tip=50.59;
const door=entrance({left:4,top:34,slot:0,leaves:4,glow:.873});
for(let i=0;i<4;i++){
  const v=axis+(i-2)*pitch,w=v+pitch;
  door(side(v,w,step+.018,step+2.83,entry+.138),3-i);
  quad(side(v,w,step+1.063,step+1.174,entry+.167),steel);
  for(let k=0;k<6;k++){
    const a=v+.058+k*.222;
    quad(side(a,a+.102,step+1.084,step+1.146,entry+.174),pale);
  }
  const h=i%2?v+.146:w-.146;
  for(const y of [.77,1.32])box(entry+.106,entry+.268,step+y,step+y+.043,h-.02,h+.02,iron);
  box(entry+.256,entry+.309,step+.695,step+1.398,h-.026,h+.026,steel);
}
for(let j=0;j<=4;j++){
  const v=axis+(j-2)*pitch;
  box(entry+.062,entry+.242,step,step+2.92,v-.042,v+.042,zinc);
}
box(entry+.021,entry+.27,step+2.83,step+3.051,axis-2.9,axis+2.9,steel);
for(const delta of [-1,1]){
  const v=axis+delta*2.87;
  box(entry+.105,entry+.249,step,step+2.94,v-.053,v+.053,ink);
  lit(side(v-.08,v+.08,step+.895,step+1.094,entry+.26),'amber');
}
block(entry-.042,tip,portal,axis+3.873,canopy,canopy+.619,ash);
block(entry+.009,tip,portal,portal+.451,step-.012,canopy+.021,ash);
box(tip-.18,tip+.041,canopy+.037,canopy+.687,portal-.037,axis+3.894,limestone);
viewWalls.push([entry,entry+.331,axis-3.08,axis+3.06,step,step+3.11],
  [entry,tip+.062,portal,axis+3.91,canopy,canopy+.695]);
for(let j=-3;j<=3;j++){
  const v=axis+j*.894;
  lit(tile(entry+.49,tip-.529,v-.038,v+.038,canopy-.026).reverse(),'warm');
}
letters(b,name,{x:tip+.066,y:canopy+.172,z:axis-.023,h:.35,hex:ink,dir:[0,-1],weight:.121,depth:.088,track:.17});

// On the west a pair of straight flights hugs the end wall. The two
// runs and landing form one walkable route to the second entrance.
const outer=-42.76,inner=west-.018,head=-6.19,foot=12.58,run=.384;
const rise=(upper-step)/26,rest=1.91;
const edge=i=>foot-i*run-(i>13?rest:0);
const high=edge(26),southLanding=edge(13),northLanding=southLanding-rest;
grade(outer,inner,head,high,upper,stone);
grade(outer,inner,northLanding,southLanding,step+13*rise,stone);
for(let j=0;j<26;j++){
  const v=j===13?northLanding:edge(j),h=step+(j+1)*rise;
  grade(outer,inner,v-run,v,h,mid);
  quad(south(outer,inner,h-rise,h,v),ash);
  quad(tile(outer,inner,v-.062,v-.023,h+.011),pale);
}
// The stair is solid on the outside. Keep the walkable top landing
// clear on the inside, including the turn towards the west doors.
const breaks=[head,high,northLanding,southLanding,foot];
const steps=[upper,upper,step+13*rise,step+13*rise,step];
for(let i=0;i<4;i++){
  const p=breaks[i],q=breaks[i+1],a=steps[i],d=steps[i+1];
  const u=outer-.125;
  quad([[u,step-.166,p],[u,step-.166,q],[u,d+.386,q],[u,a+.386,p]],ash);
  quad([[u,d+.386,q],[outer+.079,d+.386,q],[outer+.079,a+.386,p],[u,a+.386,p]],pale);
  quad([[outer+.079,step,p],[outer+.079,a+.386,p],[outer+.079,d+.386,q],[outer+.079,step,q]],joint);
  solid(u,outer+.079,p,q,a+1.038,step-.048);
  for(const k of [outer-.021,inner-.094]){
    if(k>outer&&i===0)continue;
    for(const y of [.575,.988])rod([k,a+y,p],[k,d+y,q],.029);
    const n=Math.ceil((q-p)/.49);
    for(let j=0;j<n;j++){
      const y=a+(d-a)*j/n,v=p+(q-p)*j/n;
      box(k-.027,k+.027,y-.054,y+1.013,v-.029,v+.029,zinc);
    }
    if(k>outer)solid(k-.042,k+.042,p,q,a+1.004,step-.048);
  }
}
block(outer,inner,head-.057,head+.126,step-.039,upper+.947,smoke);
const westDoor=-2.99;
const backLeaves=entrance({left:134,top:35,slot:1,leaves:2,glow:.713});
for(let j=0;j<2;j++){
  const p=westDoor+(j-1)*1.13;
  backLeaves(side(p+1.13,p,upper+.018,upper+2.614,west-.166),j);
  quad(side(p+1.13,p,upper+1.011,upper+1.088,west-.203),steel);
}
for(const v of [westDoor-1.13,westDoor,westDoor+1.13])
  box(west-.245,west+.02,upper,upper+2.617,v-.053,v+.053,zinc);
box(west-.25,west+.201,upper+2.59,upper+2.734,westDoor-1.26,westDoor+1.26,steel);
viewWalls.push([west-.263,west+.12,westDoor-1.27,westDoor+1.27,upper,upper+2.779]);

// Each slit has a sill, deep returns and a patterned pane. Populate a
// 22 by 6 grid below the door strips, reserving the last strip for the
// overhanging gallery. Keep the office lights independent by room.
for(let i=0;i<22;i++)for(let j=0;j<6;j++){
  const on=rng()<(j===5?.36:.291),gold=rng()<.653;
  const shade=rng()<.486?Math.round(24*rng()):0;
  const reflection=4*Math.round(3*rng());
  for(let u=0;u<20;u++)for(let v=0;v<56;v++){
    const k=4*(512*(77+57*j+v)+3+21*i+u);
    const frame=v===39||v===14||!u||u===19;
    const blind=v<shade,w=blind?v%3*6:0;
    const sky=19+reflection+6*j-4*Math.floor(v/6)+(u===3||u===4?17:0);
    const base=frame?[37,55,63]:blind?[96+w,111+w,119+w]:[47+sky,80+sky,112+sky];
    const bulb=on&&!frame?(blind?.267+w*.01:v<7?.91:u>14?.413:v<40?.729:.29):.019;
    for(let n=0;n<3;n++){
      day.data[k+n]=Math.max(0,Math.round(base[n]));
      night.data[k+n]=Math.round(bulb*(gold?[250,209,147]:[186,221,250])[n]);
    }
  }
}
function pane(P,i,j){
  if(!b.pushQuad(BUCKET.WATER,...P,0xffffff))throw Error('Invalid window');
  const x=3.5+21*(i%22),y=77.5+57*j;
  uv.push(...[x,y+55,x+19,y+55,x+19,y,x,y].map(t=>t/512));
}
function panel(f,a,d,y,h,z){
  return [f.at(d,y,z),f.at(a,y,z),f.at(a,h,z),f.at(d,h,z)];
}

// Cut the circular changes of stone colour at the actual panel edges.
// In particular the circles stop at each reveal, leaving the windows
// and the openings of the sky terrace entirely clear.
function dressed(f,discs){
  const patches=discs.map(([u,y,r,c])=>{
    const rim=Array.from({length:44},(_,i)=>{
      const a=-Math.PI*i/22;
      return [u+r*Math.cos(a),y+r*Math.sin(a)];
    });
    return {u,y,r,c,rim};
  });
  return (a,d,y,h,c,both=false)=>{
    if(!(a<d&&y<h))return;
    const clipped=[];
    for(const t of patches){
      if(t.u+t.r<a||t.u-t.r>d||t.y+t.r<y||t.y-t.r>h)continue;
      if(Math.hypot(Math.max(t.u-a,d-t.u),Math.max(t.y-y,h-t.y))<t.r-.027){
        c=t.c;
        continue;
      }
      let P=t.rim;
      for(const [k,cut,s] of [[0,a,1],[0,d,-1],[1,y,1],[1,h,-1]]){
        const Q=[];
        for(let j=0;j<P.length;j++){
          const A=P[j],B=P[(j+1)%P.length],v=s*(A[k]-cut),w=s*(B[k]-cut);
          if(v>=0)Q.push(A);
          if(v*w<0)Q.push(A.map((p,i)=>p+(B[i]-p)*v/(v-w)));
        }
        P=Q;
      }
      if(P.length>2)clipped.push([P,t.c]);
    }
    quad(panel(f,a,d,y,h,.018),c);
    if(both)quad(panel(f,d,a,y,h,-.42),ash);
    for(const [P,tint] of clipped){
      const V=P.map(([u,v])=>f.at(u,v,.029));
      for(let i=2;i<V.length;i++)b.pushTri(0,V[0],V[i-1],V[i],tint);
    }
  };
}
function fins(f,n,which,discs){
  const coat=dressed(f,discs),L=f.L,pitch=L/n;
  const side=which==='east',main=which==='front';
  const light=[limestone,limestone,ash,ash,clay,smoke];
  const frames=[cream,cream,limestone,pale,ash,smoke];
  for(let j=side?1:0;j<6;j++){
    const y=rows[j],h=rows[j+1],k=y+.248,g=h-(j===5?1.211:.211);
    const start=main&&(j===2||j===3)?5:0;
    const count=side&&(j===2||j===3)?n-3:main&&j===0?13:n;
    const slot=i=>j>=4&&(main?i>=n-5:!side&&i<5);
    // Sill and head bands run continuously except at the glass corner.
    for(let i=start;i<count;i++){
      const a=i*pitch,d=(i+1)*pitch;
      const open=slot(i),finish=(a,d,p,q,c)=>coat(a,d,p,q,c,open);
      const w=pitch*((i+j*3)%4===0?.195:j%2===1&&i%2===0?.258:.562);
      const u=(i+.5)*pitch-w/2,v=u+w;
      const z=open?-.421:-.205;
      const stone=(i+j)%6===1&&j!==5?frames[j]:light[j];
      finish(a,d,y,k,frames[j]);
      finish(a,d,g,h,j===5?smoke:frames[j]);
      finish(a,u,k,g,stone);
      finish(v,d,k,g,stone);
      const backZ=.019;
      quad([f.at(u,k,z),f.at(u,k,backZ),f.at(u,g,backZ),f.at(u,g,z)],joint);
      quad([f.at(v,k,backZ),f.at(v,k,z),f.at(v,g,z),f.at(v,g,backZ)],ash);
      quad([f.at(v,k,backZ),f.at(u,k,backZ),f.at(u,k,z),f.at(v,k,z)],pale);
      quad([f.at(u,g,backZ),f.at(v,g,backZ),f.at(v,g,z),f.at(u,g,z)],slate);
      if(open)continue;
      pane(panel(f,u,v,k,g,z+.004),i+(main?2:side?9:7),j);
    }
    if(j===5)rib(b,f,-.038,L+.038,h-.14,h,-.394,.108,slate);
  }
}
const face=wallFrame([east,front],[west,front]),street=wallFrame([east,rear],[east,front]);
const north=wallFrame([west,rear],[east,rear]);
fins(face,32,'front',[
  [16.15,30.31,7.013,cream],[7.84,11.65,5.44,clay],
  [47.74,12.14,7.63,smoke],[80.29,23.71,5.86,warm],[61.94,39.89,7.57,clay]
]);
fins(street,10,'east',[[5.03,39.14,4.14,clay],[24.74,18.91,6.91,warm],[.33,22.76,5.77,cream]]);
fins(north,32,'back',[[23.1,26.81,6.71,warm],[66.78,11.08,5.84,slate],[54.89,39.41,5.39,clay]]);
for(const v of [front,rear]){
  const sign=v===front?1:-1;
  box(west-.021,west+.427,rows[0],top-.044,v-.476*sign,v,smoke);
}
solid(west,east,rear,rear+.32,top,rows[0]);
solid(east-.262,east,rear,front,top,rows[1]);
solid(west,east,front-.32,front,top,rows[1]);
solid(east-face.L*13/32,east,front-.32,front,rows[1],rows[0]);

// Curtain-wall bands. Frosted spandrels break up the reflection,
// including at the return of the two-storey glass corner.
function curtain(f,a,d,y,h,n,m,z=0){
  const w=(d-a)/n,t=(h-y)/m;
  for(let j=0;j<m;j++){
    const v=y+j*t,p=v+t;
    for(let i=0;i<n;i++){
      const u=a+i*w;
      pane(panel(f,u,u+w,v,p-t*.197,z),i+4,j+1);
      lit(panel(f,u,u+w,p-t*.197,p,z),'frost');
    }
    for(const [v0,c] of [[v+.041,zinc],[v+t*.769,iron],[p-.067,iron]])
      quad(panel(f,a,d,v0,v0+.06,z+.024),c);
  }
  for(let i=0;i<=n;i++){
    const k=a+i*w;
    rib(b,f,k-.027,k+.027,y,h,z-.027,z+.069,iron,{ends:false});
  }
}
curtain(face,0,face.L*5/32,rows[2],rows[4],10,2,.032);
curtain(street,street.L*.7,street.L,rows[2],rows[4],6,2,.032);
curtain(face,face.L*13/32,face.L,rows[0],rows[1],31,1,-.169);
const farEnd=wallFrame([west,front],[west,rear]);
curtain(farEnd,front+6.37,farEnd.L-.771,step+.11,rows[0]-.017,8,1,.036);
viewWalls.push([west-.119,west+.07,rear+.742,-6.34,step,rows[0]]);
curtain(farEnd,.28,farEnd.L-.28,rows[0],rows[4]-.229,16,4,-.036);
// The ribs project beyond the recessed backing above the west landing.
viewWalls.push([west-.046,west+.181,rear+.262,front-.262,rows[0],rows[4]-.229]);
curtain(street,.489,street.L-.489,step+.057,rows[0],15,1,-.396);
curtain(street,.487,street.L-.487,rows[0],rows[1]-.762,15,1,-.193);

// The west cut remains visible from above and between the screens.
// Step the glazed end back at the projection of the lift lobby.
const upperWest=wallFrame([notch,wallFront],[notch,wallBack]);
const liftEnd=wallFrame([notch-1.684,-6.72],[notch-1.684,-10.34]);
for(let i=0;i<2;i++){
  const y=rows[4+i]+.152,h=rows[5+i]-(i?1.48:.39);
  curtain(upperWest,.103,wallFront+6.676,y,h,9,1,.034);
  curtain(upperWest,wallFront+10.382,upperWest.L-.119,y,h,4,1,.034);
  if(i)curtain(upperWest,wallFront+6.691,wallFront+10.372,y,h,3,1,.034);
  for(const k of [.168,wallFront+6.549,wallFront+10.447,upperWest.L-.208])
    rib(b,upperWest,k-.053,k+.053,y-.181,h+.392,.015,.193,ash);
}
rib(b,liftEnd,.21,1.671,rows[4]-.195,rows[4]+2.431,.008,.044,steel);
rib(b,liftEnd,.29,1.593,rows[4]-.168,rows[4]+2.338,.022,.057,slate);
quad(panel(liftEnd,.927,.962,rows[4]-.142,rows[4]+2.323,.063,iron));
lit(panel(liftEnd,.602,1.266,rows[4]+2.68,rows[4]+2.841,.061),'warm');
for(let j=0;j<11;j++)
  rib(b,liftEnd,1.92,3.217,rows[4]+.422+j*.214,rows[4]+.581+j*.214,.015,.087,zinc);
for(let i=0;i<12;i++){
  const u=notch+1.264+i*6.148;
  quad(tile(u,u+.031,wallBack+.44,wallFront-.48,top-.39),slate);
}
for(let j=0;j<3;j++){
  const v=wallBack+5.874*(j+1);
  quad(tile(notch+.411,east-.779,v,v+.039,top-.381),zinc);
}

// Ground storey. The street-wide glazed recess has its own top beam
// and side returns. The three bronze-toned walls turn into the lane.
box(east-.601,east+.019,rows[1]-.774,rows[1]+.018,rear,front,limestone);
for(const v of [rear,front-.47]){
  block(east-.61,east+.006,v,v+.47,step,rows[1]-.76,ash);
}
viewWalls.push([entry-.04,east+.012,rear,front,step,rows[1]]);
curtain(face,0,east+7.301,step+.143,rows[0],31,1,-.596);
curtain(north,0,19.873,step+.224,rows[0],12,1,-.58);
rib(b,north,19.873,north.L,step-.241,rows[0]-.112,-.72,-.471,smoke);
for(let i=0;i<14;i++){
  const u=20.68+4.511*i;
  quad(panel(north,u,u+.04,step,rows[0],-.448),slate);
  if(i%3===0)pane(panel(north,u+.129,u+.977,step+.28,rows[0]-.431,-.423),i,0);
}
const bay=wallFrame([wing,front],[wing,end]);
curtain(bay,2.621,bay.L-.116,upper+.278,garden-.494,8,1,.092);
box(wing-.063,wing+.209,upper-.01,garden-.138,front,front+2.583,warm);
box(wing-.048,wing+.246,upper+.019,upper+.278,front,end+.056,slate);
box(wing-.017,wing+.226,garden-.467,garden+.018,front,end+.052,ash);
viewWalls.push([wing-.1,wing+.249,front,end,upper,garden]);
const flank=wallFrame([wing,end],[west,end]);
for(let i=0;i<12;i++){
  const u=1.71+i*3.97;
  quad(panel(flank,u,u+.061,upper+.01,garden-.221,.03),slate);
  if(i===2||i===5)continue;
  rib(b,flank,u+.249,u+1.081,upper+.393,garden-.399,.01,.131,joint);
  pane(panel(flank,u+.326,u+.96,upper+.46,garden-.493,.148),i,0);
  lit(panel(flank,u+1.48,u+1.695,upper+2.914,upper+3.133,.133),'warm');
}
const stairWall=wallFrame([west,end],[west,front]);
const balcony=wallFrame([recess,back],[west,back]);
curtain(balcony,.086,balcony.L-.099,sill+.114,soffit-.122,4,1,.056);
for(let j=1;j<7;j++){
  const v=back+j*.572;
  rib(b,stairWall,end-v-.018,end-v+.018,sill+.047,soffit+.016,-4.371,-4.271,steel);
}
for(let i=0;i<6;i++){
  const v=front+.05+i*1.39;
  if(v<12.76)continue;
  quad(side(v+.031,v,upper+.013,garden-.223,west-.032),joint);
}
for(let i=0;i<11;i++){
  const v=front+.052+i*.896;
  if(v>=17.83)break;
  quad(side(v+.034,v,step+.039,upper-.074,west-.025),slate);
}
for(let i=0;i<4;i++){
  const v=13.12+i*.851;
  rib(b,stairWall,end-v-.659,end-v+.035,step+.14,step+2.561,-.11,.024,shadow);
  for(let k=0;k<12;k++){
    const y=step+.254+k*.182;
    quad(side(v+.599,v,y,y+.047,west-.052),zinc);
  }
}
for(let j=0;j<2;j++){
  const u=stairWall.L-1.19-j*2.693;
  pane(panel(stairWall,u-.48,u+.367,upper+.224,garden-.273,.051),j,3);
  rib(b,stairWall,u-.559,u-.481,upper+.024,garden-.27,.018,.18,zinc);
}
for(const k of [-13.64,-4.01,4.47]){
  box(k-.164,k+.164,upper-.443,upper+.068,10.494,end-.17,slate);
  for(const v of [12.77,17.31])lit(tile(k-.11,k+.11,v-.591,v+.591,upper-.467).reverse(),'warm');
}
// Paving turns perpendicular to the doors. The tactile line and the
// small change of colour at the curb remain visible under the portal.
for(let i=0;i<16;i++){
  const u=entry+.191+i*.689;
  quad(tile(u,u+.014,-16.44,15.95,step+.009),joint);
  if(i%5===0)quad(tile(u+.019,u+.346,front+.05,15.94,step+.009),zinc);
  for(let j=0;j<3;j++){
    const a=u+.028+j*.223;
    quad(tile(a,a+.201,axis-.36,axis-.12,step+.021),0xc49531);
  }
}
for(let j=0;j<21;j++){
  const v=-16.47+1.51*j;
  quad(tile(entry+.117,C,v,v+.023,step+.016),joint);
}
for(const s of [-1,1]){
  for(let i=0;i<9;i++){
    const k=s<0?-13.649:8.33;
    const c=C-(i+1)*1.213;
    quad(tile(c,c+1.137,k,k+.395,step+.027),mid);
    if(i%4===1)quad(tile(c,c+1.137,k+1.313,k+1.89,step+.023),zinc);
  }
}
quad([[C,step+.023,axis-.09],[D,-1.038,axis-.09],[D,-1.038,axis-.382],[C,step+.023,axis-.382]],0xc69a32);
for(let i=0;i<21;i++){
  const u=-43.87+i*4.34;
  quad(tile(u,u+.034,11.13,R,step+.014),joint);
}
quad(tile(-37.47,8.26,11.18,16.97,step+.021),0x625e5c);
for(let j=0;j<9;j++){
  const u=-35.71+j*4.89;
  quad(tile(u,u+2.371,12.13,12.214,step+.042),pale);
  quad(tile(u,u+2.371,16.276,16.348,step+.042),pale);
}

// The planted roof is separate from the upper west landing. In the
// absence of interior access it remains a view from the game flight.
for(let i=0;i<22;i++){
  const u=west+.35+i*2.31;
  quad(tile(u,u+2.28,front+.257,17.32,garden-.137),i%2?stone:pale);
  if(i<18)quad(tile(u,u+2.27,front+.32,10.291,garden-.112),wood);
}
for(let j=0;j<2;j++){
  const v=18.181+j*1.224;
  box(west+.362,wing-.263,garden-.19,garden+.264,v-.529,v+.552,joint);
  box(west+.533,wing-.381,garden+.249,garden+.311,v-.448,v+.461,green);
  for(let i=0;i<17;i++){
    const u=west+1.871+2.973*i+.21*rng();
    const h=1.349+.83*rng();
    box(u-.061,u+.061,garden+.21,garden+h,v-.061,v+.061,0x735337);
    addBlob(b,{x:u,y:garden+h,z:v,rx:.77+.238*rng(),ry:.731+.434*rng(),rz:.711,
      midHex:[0x748742,0x84944d,0x516b3c][(i+j)%3],seed:4611+i+j*51,sub:0});
  }
}
const far=[
  farBox(4.39,-4.79,east-west,front-rear,base,rows[4]-base,'#c3bab1',ry),
  farBox((east+notch)/2,-4.79,east-notch,front-rear,rows[4],top-rows[4],'#9f9489',ry),
  farBox(-31.6,rear+.227,notch-west,.454,rows[4],top-rows[4],'#aba49c',ry),
  farBox(-31.6,front-.227,notch-west,.454,rows[4],top-rows[4],'#b7b2ab',ry),
  farBox(-12.55,14.185,wing-west,end-front,upper,garden-upper,'#847e79',ry),
  farBox(-30.015,12.73,16.75,10.21,base,upper-base,'#88817d',ry),
  farBox(40.442,6.21,13.47,3.09,rows[2],rows[4]-rows[2],'#517084',ry),
  farBox(48.655,axis,3.87,7.58,canopy,.619,'#b4ada2',ry)
];
await writeOffice({id:'jinju-copyright-museum',name,title:'National Copyright Museum',gu:'경남 진주시',
  x,z,ry,dem:21.44,top,deck:garden,groundOffset:[...toWorld(entry,axis,ry),0],plan,
  coll,viewColl,viewWalls,plat,far,walls:far.map(()=>0),radius:79,
  treeRadius:20.12,treeOffset:toWorld(51.93,axis,ry),excludeYards:true,preserveYardRows:true,
  ...facade,shareVertices:true,packColors:true,glassShadow:true,
  notes:'Original model and window textures by scripts/gen-jinju-copyright-museum.mjs. OpenStreetMap contributors (ODbL), way 1177565289. Dimensions, finishes, glazing and grade estimated. See audit/regional-landmarks/jinju-copyright-museum.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-34.18,-6.41,15.24,'서쪽'],[-14.63,-4.16,17.66,'북쪽'],[7.12,-4.79,17.47,'중앙'],
  [28.37,-4.82,17.38,'동쪽'],[-35.13,11.47,10.97,'전시실'],[-19.61,11.51,10.64,'교육실'],
  [-3.41,11.31,11.77,'통로'],[9.01,13.36,8.87,'남쪽'],[-41.91,1.32,9.51,'외부 계단']
]);
