// Jinju City Hall and the connected council building. OpenStreetMap
// contributors (ODbL), ways 452718125 and 1305668216. Window depths,
// heights, roof plant, finishes and the garden layout are estimates.
import {addBox,addBlob,addStrut,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,lathe,outward,prism,rect,rib,wallFrame} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const id='jinju-city-hall',name='진주시청',x=99690,z=264754,ry=.03445;
const {sin,cos,PI,ceil,floor,round,hypot,min,max}=Math;
const rng=mulberry32(452718125);
const skin=civicGlass({seed:1305668216,base:[22,53,74],occupancy:.35,rough:.29,metal:.21});
const {b,lit,paint,setPixel,entrance}=skin;
const {grade,plat,plane,project}=civicGrade(b,ry);
const skirt=-4.638,deck=1.026,lintel=deck+4.612,cornice=deck+10.321;
const shoulder=deck+35.178,crown=deck+40.945,top=48.173;
const stone=0xd7d2c9,sill=0xc4bfb5,buff=0xe2dcd3,pearl=0xe9e7dd;
const lead=0x52565c,ink=0x273343,steel=0x929697,silver=0xb6bcc0;
const base=0x878887,lime=0x52876a,granite=0xb6b4ad,ash=0x605f59;
const paving=0xc6b9ac,kerb=0xdbccb5;
const coll=[],viewColl=[],viewWalls=[],far=[];
const quad=(p,c)=>b.pushQuad(0,...p,c);
const box=(...a)=>addBox(b,...a);
const bar=(p,q,r,c)=>addStrut(b,p,q,r,c);
const panel=(f,a,d,y,h,t)=>[f.at(d,y,t),f.at(a,y,t),f.at(a,h,t),f.at(d,h,t)];
const floorQuad=(a,d,v,w,h)=>[[a,h,w],[d,h,w],[d,h,v],[a,h,v]];
const north=(a,d,v)=>wallFrame([a,v],[d,v]);
const west=(v,w,u)=>wallFrame([u,w],[u,v]);
const south=(a,d,v)=>wallFrame([d,v],[a,v]);
const east=(v,w,u)=>wallFrame([u,v],[u,w]);
const point=(f,a,t=0)=>{
  const [u,,v]=f.at(a,0,t);
  return [u,v];
};
function wall(P,h,low){
  viewColl.push(coll.length);
  coll.push({pts:outward(P),h,...(low===undefined?{}:{low})});
}
function mass(P,y,h,c,roof=stone){
  prism(b,P,y,h,c,{bottom:y>skirt,roofHex:roof});
  wall(P,h,y>skirt?y:undefined);
}
function strip(f,a,d,y,h,p,q,c){
  rib(b,f,a,d,y,h,p,q,c,{under:y>skirt});
  wall([point(f,a,p),point(f,d,p),point(f,d,q),point(f,a,q)],h,y>skirt?y:undefined);
}
function skyline(a,d,v,w,y,h,c){
  far.push(farBox((a+d)/2,(v+w)/2,d-a,w-v,y,h-y,c,ry));
}

// Stagger the openings of the blinds in groups of neighbouring rooms.
// The bottom of each pane reflects the darker edge of the floor plate.
const columns=21;
for(let j=0;j<10;j++)for(let i=0;i<columns;i++){
  const light=rng()<(j===9?.18:.325),blind=rng()<.36?floor(rng()*17)+3:1;
  const tone=rng()*13,warm=(i+floor(j/3))%7<4;
  for(let v=0;v<26;v++)for(let u=0;u<15;u++){
    const shade=tone+11*sin(i*.423+v*.029+j*.131)+10*cos(j*.658+u*.093)+.34*(26-v);
    const s=shade+(v<blind?43-6*(v%2):0);
    let day=[18+s,43+s,64+s],night=[3,6,11];
    if(light)night=(warm?[242,204,147]:[164,204,228]).map(t=>t*(v<blind?.35:v<7?.92:.64));
    if(u===0||u===14||v===0||v===25||v===20){
      day=[40,48,54];
      night=[0,0,0];
    }
    setPixel(2+i*15+u,109+j*26+v,day,night);
  }
}
for(let i=0;i<504;i++)for(let j=0;j<64;j++){
  const k=2.9*sin(floor(i/18)*2.81+floor(j/8)*3.217)+3*rng()-(i%18&&j%8?0:24);
  setPixel(2+i,35+j,[219+k,215+k,208+k],[0,0,0]);
}
const gates=[0,1,2].map(slot=>entrance({left:slot*126,top:470,slot,leaves:4,glow:.84}));
function pane(f,a,d,y,h,n,rows=1,t=.047){
  const i=floor((columns+1-n)*rng()),j=floor((11-rows)*rng());
  paint(panel(f,a,d,y,h,t),2+i*15,1+(i+n)*15,109+j*26,108+(j+rows)*26);
}
function clad(f,y,h,t=.018){
  const a=ceil(f.L/31.21),d=ceil((h-y)/5.58);
  for(let i=0;i<a;i++)for(let j=0;j<d;j++)
    paint(panel(f,f.L*i/a,f.L*(i+1)/a,y+(h-y)*j/d,y+(h-y)*(j+1)/d,t),2,505,35,98);
}
function doors(f,slot){
  const width=f.L/4;
  // The handle and the lit frame stand in front of the leaves.
  // Stop the camera at their outer face as it rises past the lintel.
  const [a,v]=point(f,f.L),[d]=point(f,0);
  viewWalls.push([a-.052,d+.052,v+.036,v+.264,deck+.027,deck+3.284]);
  // The transom has no handles. Keep the camera clear of its glass
  // when it swings above the jamb and past the corner of the drum.
  viewWalls.push([a-.025,d+.025,v-.019,v+.077,deck+3.262,lintel-.127]);
  strip(f,-.041,f.L+.041,skirt,deck+3.226,-.07,.063,ink);
  for(let i=0;i<4;i++){
    const a=i*width,d=a+width,p=i%2?a+.157:d-.157;
    gates[slot](panel(f,a+.043,d-.043,deck+.034,deck+2.933,.103),i);
    quad(panel(f,a+.047,d-.047,deck+.084,deck+.208,.124),base);
    quad(panel(f,a+.051,d-.051,deck+1.243,deck+1.289,.126),silver);
    rib(b,f,p-.024,p+.024,deck+.827,deck+1.947,.119,.221,steel);
  }
  for(let i=0;i<=4;i++)
    rib(b,f,i*width-.042,i*width+.042,deck+.012,deck+2.973,.054,.153,lead);
  rib(b,f,-.051,f.L+.051,deck+2.937,deck+3.272,.025,.249,lead);
  lit(panel(f,.091,f.L-.091,deck+3.085,deck+3.147,.263),'warm');
  pane(f,.012,f.L-.012,deck+3.301,lintel-.135,4);
}

// The three pavilions have four deep bays on the front, more along
// the side and a taller top storey. Both blue links stop short of
// the eaves and sit behind the columns.
const rises=[[-43.856,-23.936,-34.231,-8.953],[-11.027,9.287,-34.603,-8.681],
  [23.842,43.817,-27.616,-8.847]];
function upper(f,n){
  const a=.318,d=f.L-.318,width=(d-a)/n,y=cornice-.132,pitch=(shoulder-y)/7;
  pane(f,a,d,y,shoulder,3*n,7,.062);
  pane(f,a,d,shoulder,crown-.892,3*n,1,.059);
  for(let j=0;j<=n;j++){
    const u=a+j*width;
    rib(b,f,u-.329,u+.329,y-.019,crown-.064,-.034,.796,stone);
    quad(panel(f,u-.318,u+.318,y+.027,crown-.12,.813),buff);
  }
  for(let row=0;row<8;row++){
    const t=y+row*pitch;
    rib(b,f,-.057,f.L+.057,t+.032,t+.754,-.042,.881,buff);
    rib(b,f,-.073,f.L+.073,t+.763,t+.912,.079,.976,pearl,{ends:false});
    for(let j=0;j<n;j++){
      const u=a+width*j;
      quad(panel(f,u+.34,u+width-.34,t+.957,t+1.092,.133),steel);
      if(row<7)quad(panel(f,u+.309,u+width-.309,t+pitch-.317,t+pitch-.213,.776),sill);
      else{
        for(let s=1;s<=2;s++){
          const p=u+width*s/3;
          rib(b,f,p-.056,p+.056,t+.836,crown-.913,.045,.238,lead,{ends:false});
        }
      }
    }
  }
  rib(b,f,-.039,f.L+.039,crown-1.003,crown+.018,-.056,.94,buff);
  rib(b,f,-.104,f.L+.104,crown-.072,crown+.084,.04,1.012,pearl);
}
for(const [i,[a,d,v,w]]of rises.entries()){
  const P=rect(a,d,v,w);
  mass(P,cornice-.21,crown,base,granite);
  const n=i===2?4:5;
  upper(south(a,d,w),4);
  upper(north(a,d,v),4);
  upper(west(v,w,a),n);
  upper(east(v,w,d),n);
  skyline(a-.67,d+.67,v-.64,w+.68,deck,crown,'#ccc6bf');
  for(let j=0;j<3;j++){
    const u=a+3.982+4.827*j;
    box(u-1.556,u+1.556,crown-.018,crown+.719,v+3.515,v+6.066,sill);
    box(u-1.647,u+1.641,crown+.719,crown+.834,v+3.416,v+6.162,steel);
    for(let k=-3;k<=3;k++)
      quad(floorQuad(u-1.436,u+1.436,v+4.71+k*.331,v+4.894+k*.331,crown+.851),lead);
  }
}
for(const i of [0,1]){
  const a=rises[i][1]-.167,d=rises[i+1][0]+.174,v=-26.733,w=-13.316;
  const h=crown-2.458;
  mass(rect(a,d,v,w),cornice-.197,h,ink,steel);
  for(const f of [south(a,d,w),north(a,d,v)]){
    const y=cornice-.114,n=i?11:10,step=f.L/n;
    pane(f,.031,f.L-.031,y,h-.661,n,8,.059);
    for(let j=1;j<n;j++){
      const u=step*j;
      rib(b,f,u-.041,u+.041,y,h-.658,.041,.159,steel,{ends:false});
    }
    for(let j=1;j<=8;j++){
      const t=y+(h-.661-y)*j/8;
      quad(panel(f,.027,f.L-.027,t-.093,t,.184),silver);
    }
    rib(b,f,-.01,f.L+.01,h-.661,h+.047,-.093,.35,sill);
  }
  skyline(a,d,v,w,cornice,h,'#3b5b75');
}
// A maintenance stair and an open steel lattice above the rear row.
{
  const u=-18.118,v=-22.908,h=crown-1.329;
  mass(rect(u-3.406,u+3.406,v-3.087,v+3.087),crown-2.812,h,sill,steel);
  const foot=[[u-1.354,v-1.354],[u+1.354,v-1.354],[u+1.354,v+1.354],[u-1.354,v+1.354]];
  for(let j=0;j<4;j++){
    const at=(i,n)=>{
      const [a,d]=foot[i%4],k=1-n*.183;
      return [u+(a-u)*k,h+n*(top-h-.981)/4,v+(d-v)*k];
    };
    for(let i=0;i<4;i++){
      bar(at(i,j),at(i,j+1),.08,steel);
      bar(at(i,j+1),at(i+1,j+1),.073,steel);
      bar(at(i,j),at(i+1,j+1),.046,lead);
      bar(at(i+1,j),at(i,j+1),.046,lead);
    }
  }
  box(u-.094,u+.094,top-1.42,top,v-.094,v+.094,lead);
  lit(panel(south(u-.119,u+.119,v+.102),0,.238,top-.229,top,.01),'red');
  skyline(u-.493,u+.493,v-.493,v+.493,h,top,'#868888');
}

// The low wings splay towards Dongjin-ro. The window line at ground
// level is inset by the depth of the walk, leaving each pier free.
const left=[-43.787,33.409],end=[-9.766,23.366];
const near=[19.72,16.766],right=[33.988,16.534];
const side=[55.914,16.022],join=[73.34,16.153];
const bend=[95.442,19.23],edge=[127.469,29.057];
const axis=4.1,front=11.014;
function windows(f,a,d,y,h,n,c=pearl){
  const width=(d-a)/n;
  for(let j=0;j<n;j++){
    const u=a+width*j+.377,s=a+width*(j+1)-.377;
    pane(f,u,s,y,h,3,1,.064);
    rib(b,f,u-.131,s+.131,h,h+.145,-.026,.518,c);
    rib(b,f,u-.089,s+.089,y-.103,y,.004,.174,sill,{ends:false});
    if(s-u>2.8)quad(panel(f,(u+s)/2-.036,(u+s)/2+.036,y,h,.087),steel);
  }
}
function wing(p,q,v,n,roof,depth=3.193){
  const f=wallFrame(p,q),a=point(f,0,-depth),d=point(f,f.L,-depth);
  const back=[[q[0],v],[p[0],v]];
  mass([p,q,...back],lintel,cornice,stone,roof);
  mass([a,d,...back],skirt,lintel,sill);
  clad(f,lintel+.012,cornice-.287);
  const g=wallFrame(a,d);
  clad(g,deck-.261,lintel-.023);
  windows(f,1.582,f.L-1.581,lintel+1.324,lintel+3.411,n);
  rib(b,f,-.073,f.L+.074,cornice-.298,cornice+.117,-.457,.179,pearl);
  rib(b,f,-.068,f.L+.069,lintel+.026,lintel+.31,-.012,.292,buff);
  const pitch=(f.L-3.164)/n;
  for(let i=0;i<=n;i++){
    const u=1.582+i*pitch;
    strip(f,u-.419,u+.419,skirt,lintel+.018,-.948,-.09,stone);
    rib(b,f,u-.497,u+.497,lintel-.337,lintel-.013,-1.037,.013,buff);
    if(i===n)break;
    pane(g,u+.169,u+pitch-.169,deck+.754,lintel-.491,3,1,.069);
    const w=u+pitch/2;
    const e=(r,t)=>f.at(w+r,lintel-.023,-1.621+t);
    lit([e(-.192,.152),e(.192,.152),e(.192,-.152),e(-.192,-.152)],'warm');
  }
  for(const k of [0,f.L-1.106]){
    strip(f,k,k+1.106,skirt,lintel+.113,-depth+.064,.028,sill);
    for(let j=0;j<4;j++)
      rib(b,f,k+.117,k+1.053,deck+.203+j*1.022,deck+1.11+j*1.022,-.041,.157,buff);
  }
  // Face the end bays as well as the part visible through the arcade.
  for(const [h,k]of [[wallFrame(q,back[0]),wallFrame(d,back[0])],
      [wallFrame(back[1],p),wallFrame(back[1],a)]]){
    clad(h,lintel+.071,cornice-.136);
    if(h.L>8)windows(h,.94,h.L-.914,lintel+1.271,lintel+3.391,round(h.L/4.437));
    if(k.L>7)windows(k,.657,k.L-.751,deck+1.215,deck+3.471,round(k.L/4.23));
  }
  skyline(q[0],p[0],v,(p[1]+q[1])/2,deck,cornice,'#d4d1c9');
}
wing(end,left,-1.784,9,lime);
wing(right,near,-2.113,3,lime);
wing(join,side,-9.321,4,granite);
wing(edge,bend,-8.658,7,granite);

const rear=[[-44.562,-35.089],[-11.293,-35.052],[-11.104,-26.839],[-8.299,-27.073],
  [-8.414,-35.236],[24.717,-34.583],[24.479,-28.07],[26.29,-28.135],
  [26.39,-34.51],[40.105,-34.202],[39.821,-28.361],[44.947,-28.301],
  [44.809,-.773],[-43.793,-.746],[-43.808,-3.197],[-40.634,-3.208],
  [-40.592,-12.409],[-44.517,-12.394]];
mass(rear,skirt,cornice-.205,stone,lime);
for(const i of [0,4,8,11,17]){
  const f=wallFrame(rear[i],rear[(i+1)%rear.length]);
  clad(f,deck-.142,cornice-.523);
  for(const y of [deck+1.724,lintel+1.266])
    windows(f,.812,f.L-.894,y,y+2.134,round(f.L/4.41));
}
// The return is visible from both the plaza and the foot of the link.
// Stop the glazing short of the end pier on the splayed wing.
{
  const face=wallFrame(rear[12],rear[13]);
  const bay=wallFrame(point(face,.091),point(face,10.716));
  clad(bay,deck-.305,cornice-.319);
  for(const y of [deck+1.258,lintel+1.266])
    windows(bay,.664,bay.L-.549,y,y+2.138,2);
  rib(b,bay,-.082,bay.L+.047,lintel+.026,lintel+.31,-.036,.293,buff);
  rib(b,bay,-.062,bay.L+.065,cornice-.395,cornice-.114,-.056,.178,pearl);
}
skyline(-43.899,44.366,-32.604,-1.039,deck,cornice,'#d3cfc7');

// Glass vestibule between the two low terraces. The two bands of
// triangular steelwork sit above the roof light, clear of the pergola.
mass(rect(-10.742,20.254,-2.516,front),skirt,cornice+.173,stone,lime);
for(const [a,d]of [[-9.79,axis-3.939],[axis+3.94,19.577]]){
  const f=south(a,d,front);
  clad(f,deck-.416,cornice+.112);
  for(const y of [deck+1.218,lintel+1.275])windows(f,.18,f.L-.18,y,y+2.149,2);
}
const canopyLights=[];
const F=south(axis-3.927,axis+3.927,front);
pane(F,.017,F.L-.017,lintel-.094,cornice-.215,8,2,.072);
for(let i=0;i<=8;i++)
  rib(b,F,F.L*i/8-.047,F.L*i/8+.047,lintel-.072,cornice-.162,-.018,.171,steel,{ends:false});
for(const a of [0,F.L-1.211])pane(F,a,a+1.211,deck+.054,lintel-.04,1,1,.074);
doors(south(axis-2.679,axis+2.679,front),0);
{
  const a=axis-4.217,d=axis+4.217,w=18.321;
  const y=deck+3.791,h=lintel+.262;
  mass(rect(a,d,front-.142,w),y,y+.268,lead,steel);
  const roof=(p,q)=>[[p,y+.291,w],[q,y+.291,w],[q,h,front+.189],[p,h,front+.189]];
  for(let i=0;i<7;i++){
    const u=a+(d-a)*i/7,t=a+(d-a)*(i+1)/7;
    lit(roof(u+.028,t-.029),'shade');
    bar([u,y+.291,w],[u,h,front+.189],.065,silver);
  }
  bar([d,y+.291,w],[d,h,front+.189],.065,silver);
  for(const u of [a+.247,d-.247]){
    mass(rect(u-.168,u+.168,w-.713,w-.331),skirt,y+.024,steel);
    for(const v of [12.461,14.503,16.545]){
      lit(floorQuad(u-.093,u+.093,v-.19,v+.19,y-.022).reverse(),'warm');
      canopyLights.push([u,v]);
    }
  }
  for(const v of [2.047,6.884]){
    const start=-7.576;
    for(let i=0;i<7;i++){
      const u=start+i*3.411,t=u+3.411;
      bar([u,cornice+.179,v],[(u+t)/2,cornice+1.439,v],.082,buff);
      bar([t,cornice+.179,v],[(u+t)/2,cornice+1.439,v],.082,buff);
      bar([u,cornice+.224,v],[t,cornice+.224,v],.093,pearl);
      if(v<4)bar([(u+t)/2,cornice+1.433,v],[(u+t)/2,cornice+1.433,6.884],.071,silver);
    }
  }
}
skyline(-10.088,19.78,-2.58,front,deck,cornice,'#c7c8c6');

// A single side of the council drum is centred over the glazed entry.
// Measure the entrance from the chord, not the radius. Continue the
// vertical joints around the ring of recessed upper windows.
const center=86.369,depth=2.997,R=18.553,doorR=16.012,facets=24,angle=PI/facets;
const radial=(j,r)=>[center+r*sin((1-2*j)*angle),depth+r*cos((1-2*j)*angle)];
const hoop=r=>Array.from({length:facets},(_,j)=>radial(j,r));
const roundDoor=depth+doorR*cos(angle),belt=lintel+3.365,ring=deck+13.349,cap=deck+23.443;
mass(hoop(doorR),skirt,lintel+.049,base);
mass(hoop(R),lintel,ring,stone);
mass(hoop(R-.418),ring-.157,cap-.861,ink);
mass(hoop(R+.065),cap-.901,cap,stone,granite);
for(let j=0;j<facets;j++){
  const frame=r=>wallFrame(radial(j,r),radial(j+1,r));
  const face=frame(R),width=face.L;
  clad(face,lintel+.047,ring-.134);
  rib(b,face,-.024,width+.024,ring-.219,ring+.037,-.147,.194,pearl);
  if(j<4||j>20){
    const f=frame(doorR);
    if(j===0)doors(f,1);
    else pane(f,.053,f.L-.053,deck+.174,lintel-.135,4);
    const [x,z]=radial(j,R-.694);
    // Widen the entry bay. The outer doors need both a clear shoulder
    // and room to look back across the court from under the ring.
    const shift=j===0?1.021:j===1?-1.021:0;
    const P=ellipse(x+shift,z-(shift?.218:0),.337,.337,10);
    mass(P,skirt,lintel+.025,stone);
    const [u,v]=radial(j+.5,R-1.312);
    lit(floorQuad(u-.142,u+.142,v-.104,v+.104,lintel-.033).reverse(),'warm');
    pane(face,.131,width-.134,lintel+1.074,belt,3);
    rib(b,face,.095,width-.095,belt,belt+.155,-.026,.481,sill);
  }
  const f=frame(R-.418);
  pane(f,.017,f.L-.017,ring,cap-.956,3,3,.067);
  const h=cap-.886;
  for(let i=0;i<3;i++){
    const y=ring+(h-ring)*i/3;
    rib(b,f,-.114,f.L+.114,y,y+.463,.028,.861,buff,{ends:false});
    quad(panel(f,.018,f.L-.018,y+.516,y+.615,.717),sill);
  }
  const [u,v]=radial(j,R-.234);
  box(u-.292,u+.292,ring-.086,cap-.719,v-.292,v+.292,stone);
  // A blue slit at each joint in the stone below the upper windows.
  quad(panel(face,.111,.256,belt+1.876,ring-.417,.048),0x405973);
}
flat(b,hoop(R-1.519),cap+.024,lime);
lathe(b,center,depth,[[4.661,cap-.1],[4.661,cap+.791],[3.313,cap+1.052],[.271,cap+1.052]],
  steel,{sides:24});
skyline(center-16,center+16,depth-10.26,depth+10.26,deck,cap,'#c8c4ba');
skyline(center-9.58,center+9.58,depth-17.96,depth+17.96,deck,cap,'#d5d2ca');

// The covered bridge is open at ground level. A visitor can cross
// the gap between the buildings from the large square to the rear.
mass(rect(44.219,56.667,-12.663,-7.227),lintel-.433,cornice-.893,sill,granite);
for(const f of [north(44.64,56.028,-12.663),south(44.752,56.103,-7.227)]){
  pane(f,.077,f.L-.061,lintel+.249,cornice-1.767,10);
  for(let i=1;i<10;i++)
    rib(b,f,i*f.L/10-.039,i*f.L/10+.039,lintel+.077,cornice-1.652,.009,.135,steel,{ends:false});
  rib(b,f,-.014,f.L+.029,cornice-1.628,cornice-1.371,-.09,.284,pearl);
}
for(const u of [46.136,48.937,51.738,54.539])
  lit(floorQuad(u-.137,u+.137,-10.453,-9.491,lintel-.461).reverse(),'warm');
skyline(44.587,56.397,-12.673,-7.264,lintel-.433,cornice-.856,'#788a96');
const northWing=[[55.973,-12.649],[70.315,-12.677],[70.384,-20.438],[97.874,-20.277],
  [97.809,-12.608],[112.613,-12.512],[112.591,-8.73],[127.729,-8.735],[127.668,-5.084],[55.987,-5.027]];
mass(northWing,skirt,cornice-.354,stone,granite);
for(const i of [0,2,4,6]){
  const f=wallFrame(northWing[i],northWing[i+1]);
  clad(f,deck-.347,cornice-.683);
  for(const y of [deck+1.332,lintel+1.263])
    windows(f,.571,f.L-.571,y,y+2.252,round(f.L/4.198));
}
skyline(56.141,112.534,-12.596,-4.481,deck,cornice,'#c8c4bd');
skyline(70.525,97.793,-20.418,-12.317,deck,cornice,'#cac7be');

// A glass gable projects from the front chord of the council hall.
// Keep the edge of the canopy just inside the first pair of piers.
// Two rows of downlights run back to the original circular porch.
const entryLights=[];
{
  const p=21.062,q=24.982,eaves=6.55,ridge=8.476;
  const half=3.186,reach=3.441,under=5.478;
  const a=center-reach,d=center+reach;
  mass(rect(a,d,p-.167,q+.05),under,6.504,stone,sill);
  const f=south(a,d,q+.05);
  rib(b,f,-.084,f.L+.084,under+.013,under+.146,-.103,.154,buff);
  rib(b,f,-.018,f.L+.018,eaves-.176,eaves-.004,-.112,.098,pearl);
  quad(panel(f,.044,f.L-.044,under+.694,under+.737,.019),sill);
  b.pushTri(0,[center-half,eaves,q],[center+half,eaves,q],[center,ridge,q],0x24516b);
  const foot=[center,eaves,q+.064],peak=[center,ridge,q+.064];
  bar(foot,peak,.061,silver);
  for(const s of [-1,1]){
    const u=center+s*half;
    // The metal seams run across each pane and meet the ridge cap.
    const slope=z=>[[center,ridge,z],[u,eaves,z]];
    const L=slope(p),R=slope(q);
    const glass=[L[0],R[0],R[1],L[1]];
    lit(s===1?glass:glass.reverse(),'shade');
    for(let i=0;i<=3;i++){
      const [high,low]=slope(p+(q-p)*i/3);
      bar(high,low,i===3?.159:.063,i===3?pearl:silver);
    }
    bar([u,eaves,p],[u,eaves,q],.079,silver);
    const upright=center+s*1.479;
    bar([upright,eaves,q+.036],[upright,7.578,q+.036],.046,steel);
    for(const v of [21.765,23.17,24.426]){
      const x=center+s*1.361;
      lit(floorQuad(x-.166,x+.166,v-.109,v+.109,under-.032).reverse(),'warm');
      entryLights.push([x,v]);
    }
  }
  box(center-.112,center+.112,ridge-.066,ridge+.1,p,q+.153,pearl);
  // Protect the underside and ridge as the walking camera lifts.
  viewWalls.push([a-.104,d+.104,p-.184,q+.254,under-.084,7.621],
    [center-1.917,center+1.917,p-.091,q+.239,7.562,ridge+.233]);
}

// Bring the paved court down to the grass on all four sides. The
// passing lane below the link stays level with both front porches.
const U=[-63.631,-47.161,131.837,144.219],V=[-23.582,-1.628,47.635,62.816];
// Lift the approaches enough to clear the ground under the whole
// bridge and at the west bend. The outside edges stay buried.
const low=[[-1.243,-.398,-2.53,-3.356],[-.699,deck,deck,-3.621],
  [-.654,deck,deck,-3.477],[-1.371,-1.478,-3.488,-3.617]];
// Reserve the right of the glazing atlas for paving. The running
// bond turns into paired light stone borders beneath the bridge.
// Repeat whole courses so that the joints meet at the panel edges.
const stones=mulberry32(452718126);
function tile(left,top,width,height,sample){
  for(let j=0;j<=height;j++)for(let i=0;i<=width;i++)
    setPixel(left+i,top+j,sample(i,j),[0,0,0]);
  return points=>paint(points,left,left+width,top,top+height);
}
const pavers=tile(323,109,112,112,(i,j)=>{
  const row=floor(j/4),x=i+4*(row%2);
  const band=i%28<=1||j%56<=1;
  const grout=x%8===0||j%4===0;
  const k=8*sin(7.38*floor(x/8)+row*9.97)+6*stones()-(grout?17:0);
  return band?[221+k,199+k,175+k]:[190+k,144+k,120+k];
});
const crossing=tile(323,230,56,56,(i,j)=>{
  const edge=min(i,56-i),r=floor(j/7);
  const k=6*sin(5.96*floor(i/8)+r*7.5)+3*stones()-(i%8&&j%7?0:24);
  if(edge<4)return [216+k,191+k,166+k];
  if(edge<8)return [133+k,125+k,114+k];
  return [187+k,179+k,167+k];
});
function court(a,d,v,w,walk=false){
  const nx=walk?1:ceil((d-a)/14.41),nz=max(1,round((w-v)/(walk?6.16:12.31)));
  const x=i=>a+(d-a)*i/nx,z=j=>v+(w-v)*j/nz;
  const surface=walk?crossing:pavers;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
    surface(floorQuad(x(i),x(i+1),z(j),z(j+1),deck));
}
// The UVs follow A,D,C,B, keeping the diagonal used by grade().
// Outside the level court, continue the western lane down the
// existing slope and leave paved approaches through the south lawn.
function lawn(i,j){
  const k=10*sin(.19*i+.71*j)+13*stones();
  return [106+k,131+k,67+k];
}
function flagstones(i,j){
  const k=5*cos(1.78*floor(i/5)+.992*floor(j/4))-(i%5&&j%4?0:18);
  return [202+k,188+k,169+k];
}
// A line crosses the two planes of a grade. Its ends are at
// fractions l and r along opposite edges. At the diagonal the
// length fraction t also equals l*(1-t) + r*t.
function cut(A,D,C,B,l,r){
  const at=(a,d,t)=>a.map((v,i)=>v+t*(d[i]-v));
  return [at(A,D,l),at(A,C,l/(1+l-r)),at(B,C,r)];
}
// Turn the road markings parallel to the texel rows to keep
// the edge lines continuous around the west turn.
const drive=tile(323,296,182,70,(i,j)=>{
  const d=7.57*i/182-.314;
  if(d<0||d>6.94)return j%9?[219,204,181]:[174,166,151];
  if(d>.196&&d<.316||d>6.583&&d<6.714)return [233,231,221];
  const k=5*stones();
  return [133+k,134+k,133+k];
});
function westRamp(A,D,C,B){
  const edge=d=>{
    const e=35.695+d-V[1],w=V[2]-V[1];
    return cut(A,D,C,B,(e+4.365)/w,e/w);
  };
  const [a,m,p]=edge(-.314),[d,n,q]=edge(7.256);
  b.pushTri(0,A,a,m,paving);
  quad([A,m,p,B],paving);
  drive([a,d,n,m]);
  drive([m,n,q,p]);
  quad([d,D,C,n],paving);
  b.pushTri(0,n,C,q,paving);
}
const pathLeft=47.348,pathRight=52.18;
function northRamp(A,D,C,B){
  const side=u=>{
    const t=(u-U[1])/(U[2]-U[1]);
    return cut(A,B,C,D,t,t);
  };
  const [a,m,p]=side(pathLeft),[d,n,q]=side(pathRight);
  b.pushTri(0,A,m,a,paving);
  quad([A,D,p,m],paving);
  crossing([m,n,d,a]);
  crossing([p,q,n,m]);
  quad([d,n,C,B],paving);
  b.pushTri(0,n,q,C,paving);
}
const southRamp=tile(446,109,60,178,(i,j)=>{
  const u=U[2]-(U[2]-U[1])*j/178;
  const gap=min(...[-30.533,axis,49.764,center,118.92].map(x=>Math.abs(u-x)));
  if(i<=7||i>=50||gap<2.8)return flagstones(i,j);
  if(i===8||i===49||gap<3.65)return [218,209,192];
  return lawn(i,j);
});
// Tile the two pools of light in the unused strip of the glass map.
// The rest of the square shares one continuous walking surface.
function entryPaving(){
  const sheds=[
    [axis-6.844,axis+6.844,front-.073,20.17,canopyLights],
    [center-5.178,center+5.178,roundDoor-.116,26.693,entryLights],
  ];
  let start=U[1];
  for(const [k,[a,d,p,q,lamps]]of sheds.entries()){
    if(k===1){
      court(start,pathLeft,V[1],V[2]);
      court(pathLeft,pathRight,V[1],V[2],true);
      court(pathRight,a,V[1],V[2]);
    }else court(start,a,V[1],V[2]);
    court(a,d,V[1],p);
    court(a,d,q,V[2]);
    const fadeAt=(u,v)=>min(1,(u-a)/1.941,(d-u)/1.941,(v-p)/1.592,(q-v)/1.754);
    const lightAt=(u,v,seam=false)=>{
      let light=0;
      for(const [x,z]of lamps)light+=1/(1+.471*((x-u)**2+(z-v)**2))**2;
      light*=fadeAt(u,v)*(seam?.729:1);
      return [91*light,63*light,37*light];
    };
    const left=6+168*k;
    for(let j=0;j<=79;j++)for(let i=0;i<=159;i++){
      const u=a+(d-a)*i/159,v=p+(q-p)*j/79;
      const fade=fadeAt(u,v);
      const seam=i%13===0||j%8===0;
      const t=1-fade*(seam?.116:.017*cos(i*.213-j*.34));
      setPixel(left+i,379+j,[189*t,143*t,120*t],lightAt(u,v,seam));
    }
    paint(floorQuad(a,d,p,q,deck),left,left+159,379,458);
    // Continue the light across the four pale bands at either entry.
    const u=k?center:axis;
    for(let r=0;r<4;r++){
      const v=(k?24.836:19.263)-3.451+.836*r,top=379+9*(r+4*k);
      for(let j=0;j<=4;j++)for(let i=0;i<=153;i++)
        setPixel(348+i,top+j,[219,204,181],lightAt(u-3.471+6.942*i/153,v+.125*j/4));
      paint(floorQuad(u-3.471,u+3.471,v,v+.125,deck+.038),348,501,top,top+4);
    }
    start=d;
  }
  court(start,U[2],V[1],V[2]);
}
for(let j=0;j<3;j++)for(let i=0;i<3;i++){
  const v=low[j],w=low[j+1];
  let surface=paving;
  if(i===1&&j===1)surface=entryPaving;
  if(i===0&&j===1)surface=westRamp;
  if(i===1&&j===0)surface=northRamp;
  if(i===1&&j===2)surface=(...patch)=>southRamp(patch);
  grade(U[i],U[i+1],V[j],V[j+1],[v[i],v[i+1],w[i+1],w[i]],surface);
}
const road=[[-47.149,35.695],[-9.611,24.733],[19.468,23.849],[46.804,23.665],[60.717,22.01]];
for(let i=0;i<road.length-1;i++){
  const [a,v]=road[i],[d,w]=road[i+1];
  const band=(y,p,q,c)=>quad([[a,y,v+q],[d,y,w+q],[d,y,w+p],[a,y,v+p]],c);
  band(deck+.026,0,6.94,base);
  band(deck+.048,.196,.316,pearl);
  band(deck+.048,6.583,6.714,pearl);
  band(deck+.042,-.314,0,kerb);
  band(deck+.042,6.94,7.256,kerb);
}

// A flush ring of jets in front of the council can still be crossed
// when the fountain is off. Keep the radial drains below shoe height.
{
  const garden=34.362;
  flat(b,ellipse(center,garden,9.768,8.773,48),deck+.024,granite);
  flat(b,ellipse(center,garden,9.514,8.532,48),deck+.037,paving);
  flat(b,ellipse(center,garden,6.745,6.11,48),deck+.049,granite);
  for(let j=0;j<24;j++){
    const t=j*PI/12,c=cos(t),s=sin(t);
    const a=center+6.977*c,v=garden+6.337*s;
    const frame=wallFrame([a-.218*s,v+.218*c],[a+.218*s,v-.218*c]);
    const grate=[point(frame,.01,.149),point(frame,.427,.149),
      point(frame,.427,-.149),point(frame,.01,-.149)];
    flat(b,grate,deck+.06,lead);
    // Alternating wedges and narrow bronze strips follow the drains.
    // Leave an unbroken path across the centre of the dry fountain.
    const mark=(r,q,da,y)=>[center+r*cos(t+da),deck+y,garden+q*sin(t+da)];
    const band=(r,q,R,Q,k,y,c)=>quad([
      mark(r,q,-k,y),mark(r,q,k,y),mark(R,Q,k,y),mark(R,Q,-k,y)],c);
    band(7.481,6.783,9.353,8.372,.008,.051,0x906546);
    band(3.8,3.431,5.195,4.735,.116,.063,j%2===0?0x8a9697:0xccc1b5);
    band(1.917,1.748,3.66,3.325,.012,.067,0xa5774d);
    const u=center+5.674*c,w=garden+5.176*s;
    flat(b,ellipse(u,w,.177,.177,8),deck+.067,steel);
    lit(floorQuad(u-.06,u+.06,w-.056,w+.056,deck+.079),'frost');
  }
}
function leaves(u,v,y,rx,rz,h,hex){
  addBlob(b,{x:u,z:v,y,rx,rz,ry:h,hex,sub:0,jit:.158,seed:floor(rng()*1e6)});
}
function pine(u,v,y,r){
  const end=[u+.631*r,y+4.706*r,v-.316*r];
  bar([u,y-.027,v],[u-.194*r,y+2.417*r,v+.167*r],.228*r,ash);
  bar([u-.194*r,y+2.417*r,v+.167*r],end,.158*r,ash);
  wall(ellipse(u,v,.415,.415,8),end[1]+1.135);
  for(let i=0;i<7;i++){
    const a=i*2.414,c=cos(a),s=sin(a),d=i===6?.37:1.396+rng()*.69;
    const h=y+(i===6?5.427:3.327+.25*i)*r;
    const x=u+(d*c+.192)*r,z=v+d*s*r;
    bar([u,y+2.468*r,v],[x,h,z],.092*r,ash);
    leaves(x,z,h,(1.228+rng()*.62)*r,(1.103+rng()*.513)*r,.706*r,
      [0x385932,0x486b3e,0x587843][i%3]);
  }
}
for(const [u,v,dx,dz,r]of [[-15.277,40.19,8.166,3.814,1.17],[7.33,38.364,9.961,4.021,1.369],
    [33.479,37.121,10.778,4.266,1.17],[54.143,36.648,6.947,4.317,1.073],
    [113.771,39.948,9.837,4.261,1.173]]){
  const P=ellipse(u,v,dx,dz,20);
  prism(b,P,deck-.025,deck+.311,kerb,{roofHex:0x73834a});
  wall(P,deck+.311);
  pine(u,v,deck+.314,r);
  for(let i=0;i<15;i++){
    const t=i*.419,x=u+(dx-1.232)*cos(t),z=v+(dz-.971)*sin(t);
    leaves(x,z,deck+.521,1.461,1.046,.624,i%3===0?0x5f833f:0x436439);
  }
}
// Low banks of yellow flowers flank the dry fountain. The long
// axis of each bed follows a narrow strip beside the door textures.
// The flowers thin out towards the stone edging, exposing the leaves.
const bloom=mulberry32(1305668216);
for(let j=0;j<=40;j++)for(let i=0;i<=120;i++){
  const edge=min(j,40-j,i*.61,(120-i)*.61);
  const drift=sin(.156*i-.383*j)+.65*cos(.181*i+.692*j);
  const leaf=7*drift+48*bloom();
  const petals=drift+bloom()*2.459>2.785-min(7,edge)*.127;
  const yellow=14*drift+38*bloom();
  const rgb=petals&&edge>1?[212+yellow,127+yellow,14+yellow]:[35+leaf,61+leaf,14+leaf];
  setPixel(385+i,468+j,rgb,[0,0,0]);
}
for(const s of [1,-1]){
  const u=center+s*14.775;
  const P=ellipse(u,33.591,2.606,6.656,20);
  prism(b,P,deck-.047,deck+.28,sill,{roofHex:0x6a8041});
  wall(P,deck+.28);
  const at=(i,j)=>{
    const t=i/4-1+(i>0&&i<8?.079*sin(12.354*i+2.17*j+s):0);
    const z=j/6-1+(j>0&&j<12?.048*cos(2.137*i+5.11*j+s):0);
    const d=Math.sqrt(1-(z*.994)**2);
    const rise=((1-t*t)*(1-z*z))**.46;
    const h=.263+rise*(.413+.078*sin(4.17*i+2.38*j+s));
    return [u+2.451*t*d,deck+h,33.591+6.412*z];
  };
  for(let j=0;j<12;j++)for(let i=0;i<8;i++){
    const x=385+10*j,y=508-5*i;
    paint([at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j)],x,x+10,y-5,y);
  }
  // Fold the leaves and petals out from points on the planted bank.
  for(let j=1;j<12;j++)for(let i=1;i<8;i++){
    if((i+j)%2===0&&i!==7)continue;
    const [x,h,z]=at(i,j),start=2*PI*bloom();
    const foot=[x,h-.032,z],tip=[x,h-.007,z];
    const point=(a,r,y)=>[x+r*cos(a),h+y,z+r*sin(a)];
    for(let k=0;k<3;k++){
      const a=start+2*PI*k/3;
      b.pushTri(0,foot,point(a+.539,.286,.096),point(a-.026,.405,.196*bloom()+.127),
        k===1?0x859835:0x3e682d);
    }
    const amber=bloom()<.28;
    for(let k=0;k<4;k++){
      const a=start+PI*k/2,r=.183+.077*bloom();
      b.pushTri(0,tip,point(a+.713,r,.159),point(a-.694,r,.112+.156*bloom()),
        amber?0xf58f26:k%2?0xffc61e:0xffeb88);
    }
  }
}
for(const u of [-26.2,-4.112,21.787,45.773,64.322,102.119,126.793]){
  const v=42.363,P=rect(u-.183,u+.183,v-.183,v+.183);
  mass(P,skirt,deck+.711,lead);
  for(let i=0;i<4;i++){
    const f=wallFrame(P[i],P[(i+1)%4]);
    lit(panel(f,.043,f.L-.043,deck+.465,deck+.648,.013),'warm');
  }
  box(u-.22,u+.22,deck+.709,deck+.792,v-.221,v+.221,steel);
}

// Cover the paving and both halls without taking in the service
// buildings behind the council or the travel lanes of Dongjin-ro.
const plan=project([[-64.114,-24.24],[-45.471,-24.24],[-45.471,-36.382],
  [45.538,-36.382],[45.538,-24.24],[144.811,-24.24],[144.811,63.321],[-64.114,63.321]]);
await writeOffice({id,name,title:'Jinju City Hall',gu:'경남 진주시',
  x,z,ry,top,deck,dem:28.1,plan,coll,plat,viewColl,viewWalls,far,
  walls:far.map(()=>0),radius:161,treeRadius:22.561,treeOffset:[0,0],
  excludeYards:true,preserveYardRows:true,
  ...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Jinju City Hall, its connecting bridge and the council hall. Generated by scripts/gen-jinju-city-hall.mjs. OpenStreetMap contributors (ODbL), ways 452718125 and 1305668216. Heights, windows and roof details, landscaping and paving are estimates. See audit/regional-landmarks/jinju-city-hall.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-32.329,-21.127,21.135,'서관'],[-4.651,-21.308,21.518,'중앙'],
  [24.162,-19.934,22.61,'동관'],[-31.029,7.479,21.266,'민원동'],
  [-31.493,34.761,20.637,'서쪽 현관'],[-3.928,34.491,22.931,'진입로'],
  [21.831,34.144,22.134,'정원'],[27.844,7.631,20.593,'현관'],
  [51.047,-5.074,21.324,'연결 통로'],[52.183,22.951,20.685,'의회 서관'],
  [51.083,47.097,21.039,'의회 정원'],[83.975,-3.584,21.032,'의회'],
  [82.73,24.316,21.63,'의회 입구'],[83.473,49.23,20.732,'분수'],
  [111.217,2.628,21.13,'의회 동관'],[114.83,33.392,22.445,'동쪽 현관']
]);
