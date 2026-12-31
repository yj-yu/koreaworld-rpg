// GumiCo, Sandong-eup. OpenStreetMap contributors (ODbL), way
// 605375156. The lobby faces south. The 80 by 40 m exhibition hall
// at the rear meets the second-floor entrances and the outdoor lot.
// Roof heights, walls, frames, lights and outside grades are estimates.
import {addBlob,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,flat,lathe,prism,rect,rib,wallFrame} from './lib/modern-kit.mjs';
import {conventionKit} from './lib/convention-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const {abs,cos,sin,exp,PI,min,max,floor,round}=Math;
const id='gumi-convention-center',name='구미코';
const x=129194,z=158087,ry=.01952;
const rng=mulberry32(605375156);
const skin=civicGlass({seed:605375108,base:[77,111,130],rough:.287,metal:.223});
const {b,paint,setPixel,lit,glass,entrance}=skin;
const {grade,plat,project,plane}=civicGrade(b,ry);
const skirt=-7.5,deck=.835,stage=7.875,top=25.391;
const {coll,viewColl,far,wall,body,block,distant,box,bar,quad,panel,up,
  front,back,right,left,lampText,doorBanks}=conventionKit(skin,ry,skirt);
const tin=0xc8cace,rim=0x777c86,concrete=0xada9a5,silver=0xd0d4d7;
const pearl=0xe6e3db,ivory=0xdededa,stone=0xb7b4a7,slate=0x49515c;
const iron=0x353943,blue=0x25475e,ocean=0x476b80,ice=0xb8d5d6;
const red=0xa52e46,claret=0x81203d,coral=0xd96357,apricot=0xe99b69;
const warm=0xb2825c,terra=0xb8745b;
const doors=[0,1,2].map(i=>entrance({slot:i,leaves:4,left:8+132*i,top:278,glow:i?.725:.93}));
const bank=doorBanks(doors,{iron,rim,pearl,silver});

// The upper rooms have recessed ribbon windows set between courses
// of silver facing. One sheet is two metres wide. Carry the horizontal
// shadow line across the corner without modelling every butt joint.
const minAlloy=3,glassEdge=268;
for(let x=0;x<256;x++)for(let y=0;y<144;y++){
  const i=x%32,j=y%18,ix=floor(x/32),iy=floor(y/18);
  const joint=j===0?-39:j===1?6:i===0?-23:i===1?3:0;
  const sky=(7-iy)*.94+2.413*cos((x+.135*y)*PI/118);
  const coat=-9.365+sky+joint+2.97*sin(ix*13+iy*7.3)+rng()*.94;
  setPixel(minAlloy+x,37+y,[204+coat,210+coat,214+coat],[2,3,4]);
}
// Four rows of windows share a cloud reflection and a horizon. Offset
// the strips in shopfronts and the lift so the bright bays don't repeat
// up the tower. At night the rails shade the light inside the glazing.
for(let row=0;row<4;row++)for(let i=0;i<8;i++){
  const a=glassEdge+30*i,d=37+35*row;
  const litBay=row===2||row===1&&i!==4||rng()<.42,open=rng()>.22;
  const room=row===2?[250,225,158]:i%5===2?[166,197,231]:[244,227,196];
  for(let x=0;x<30;x++)for(let y=0;y<35;y++){
    const s=x/30,t=y/35,k=(x+i*30)/240;
    const tree=t>.621+.068*cos(35*k)+.041*sin(119*k);
    const mullion=x===0||y===0||y===34;
    const ceiling=y===4||y===5,shade=y>30||y<2;
    const t0=18*sin(2*PI*k+row*.28)+2.8*i;
    const alt=4*t+.6*s;
    const glint=34*exp(-20*(t-.235-.115*sin(5*k))**2);
    const v=t0+glint+alt-17*row-12*(s<.079)-8*(s>.929);
    const blind=!open&&y<16;
    const rgb=mullion?[52,66,78]:tree?[42+alt,68+t0*.631,79+t0*.554]:
      [72,113,136].map(b=>b+v+(blind?34:0));
    const w=litBay?(ceiling?1:shade?.15:tree?.27:blind?.414:.657):ceiling?.178:.042;
    const c=(x<4&&row!==2?.71:1)*(y===26?.477:1);
    setPixel(a+x,d+y,rgb,mullion?[2,4,6]:room.map(p=>p*w*c));
  }
}
// The strip windows are long and very shallow. The sunshade and the
// bent lip of the frame catch light above and below the opening.
for(let i=0;i<14;i++){
  const w=i%7===3?.614:i%5===4?.821:.975;
  for(let x=0;x<36;x++)for(let y=0;y<69;y++){
    const u=(36*i+x)/504,v=y/69,k=14.73*cos(18*u)+7*sin(22*u+v*.331);
    const frame=x<2||y<3||y>65||y===56;
    const edge=x===2||x===35||y===55;
    const blueSky=26*exp(-10*(v-.48)**2)-32*(v>.78+sin(17*u)*.052);
    const rgb=frame?[41,55,68]:edge?[118,143,152]:
      [58,93,112].map(v=>v+k+blueSky);
    const bulb=1.12*exp(-.204*(y-13)**2);
    const power=w*(.819-.235*v+bulb)*(x<4?.683:1);
    setPixel(4+36*i+x,192+y,rgb,frame?[5,8,13]:[252,233,176].map(c=>c*power));
  }
}

function plates(f,a,d,y,h,cols,rows,t=.118){
  // The six rows above the stair lighting repeat up the wall.
  for(let j=0;j<rows;j+=6)for(let i=0;i<cols;i+=8){
    const p=min(8,cols-i),q=min(6,rows-j);
    const u=a+(d-a)*i/cols,v=y+(h-y)*j/rows;
    const panelW=(d-a)*p/cols,panelH=(h-y)*q/rows;
    paint(panel(f,u,u+panelW,v,v+panelH,t),minAlloy,minAlloy+p*32-1,37,36+q*18);
  }
}
function curtain(f,a,d,y,h,cols,rows=1,start=0,t=.081){
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i+=8){
    const count=min(8,cols-i),k=(start+j+floor(i/8))%4;
    const u=a+(d-a)*i/cols,v=y+(h-y)*j/rows;
    paint(panel(f,u,u+(d-a)*count/cols,v,v+(h-y)/rows,t),
      glassEdge,glassEdge+30*count-1,37+k*35,71+k*35);
  }
}
function band(f,a,d,y,h,cols){
  quad(panel(f,a-.093,d+.093,y-.079,h+.092,.069),iron);
  for(let i=0;i<cols;i+=14){
    const n=min(14,cols-i),u=a+(d-a)*i/cols;
    paint(panel(f,u,u+(d-a)*n/cols,y,h,.087),4,3+n*36,192,260);
  }
  rib(b,f,a-.075,d+.075,y-.073,y+.019,.02,.193,tin);
  rib(b,f,a-.075,d+.075,h-.016,h+.103,.03,.267,rim);
  for(const x of [a,d])rib(b,f,x-.043,x+.043,y,h,.027,.19,slate);
}

// GumiCo has two ground floors. The public lobby opens south to
// the street. Cars arrive at the exhibition level by the east door.
// Keep a common datum on the small forecourt, even on the overview
// terrain. Ease the northern cut into the hillside on the DEM only.
{
  const entry=15*105+21,north=entry+1,apron=[],hill=[];
  for(let i=15;i<=28;i++){
    const east=i===28,west=i===15;
    for(let j=5;j<=16;j++){
      const k=j*105+i;
      const v=j<6?3.4:j===6?6.2:j<=11?7.1:
        east?[6.8,6.1,5.1,3.8,2.4][j-12]:
        i===27?[6.2,2.8,.2,.1,.1][j-12]:
        west?[5.8,2.1,-.4,-.7,-.9][j-12]:
        [6.1,2.2,0,0,-.2][j-12];
      if(k!==entry)apron.push([k-entry,round(v*10)]);
      if(j===5||j===6){
        const high=[128,142,151,158,163,161,156,149,139,123,105,85,67,56][i-15];
        hill.push([k-north,j===6?71:high]);
      }
    }
    // South of the plaza, spread the fall to the street over
    // another 20 m. Stop before the grid cells supporting the road.
    if(i<=27){
      const at63=[-39,-35,-32,-30,-27,-23,-18,-16,-12,-9,-6,-4,-2,0][i-15];
      const at73=[-76,-73,-69,-64,-59,-55,-49,-45,-40,-34,-28,-21,-12,-6][i-15];
      hill.push([17*105+i-north,at63],[18*105+i-north,at73]);
    }
  }
  writeLandmarkPads([[129,158,entry,apron],[129,158,north,hill,true]]);
}

// The rear shed spans the exhibition floor. Its front wall sits
// behind the meeting rooms, whose shorter upper storey leaves an
// open terrace to the east. A low square wing steps out to the west.
const west=-42.913,east=43.779,frontZ=36.434;
const wing=-51.737,end=-24.558,wingFace=48.392;
const tall=21.726,mid=13.773,sill=13.562,meetingZ=37.716;
const liftZ=39.038,patio=7.704;
block(west,east,-37.414,4.312,skirt,tall-.176,ivory,rim);
block(west,east,4.312,frontZ,skirt,mid,tin,silver);
block(wing,end,24.729,wingFace,skirt,patio,pearl,rim);
block(-42.319,25.361,4.111,meetingZ,sill,22.774,ivory,tin);
block(3.921,10.048,32.434,liftZ,skirt,top,blue,tin);
distant(west,east,-37.414,4.312,0,tall,ivory);
distant(west,east,4.312,frontZ,0,mid,ice);
distant(wing,end,24.718,wingFace,0,patio,pearl);
distant(-42.319,25.361,5.573,meetingZ,mid,22.774,ivory);
distant(3.921,10.048,34.792,liftZ,0,top,ocean);

const frontDoor=-9.929;
const hall=front(frontDoor-9.718,frontDoor+9.718,frontZ+.532);
block(frontDoor-9.718,frontDoor+9.718,frontZ-.215,frontZ+.532,skirt,5.029,iron,tin);
for(const sign of [-1,1])bank(hall,9.718+sign*3.183,5.76,deck,0);
const sideDoor=7.914;
for(const f of [left(4.079,11.749,west),right(4.079,11.749,east)]){
  bank(f,3.835,5.812,stage,1);
}

// The meeting floor projects over the lobby. The return by the east
// terrace has room for only one bay. The lift interrupts the long
// rhythm of pairs on the south face.
{
  const storey=22.774;
  const fs=[front(-42.319,3.921,meetingZ),front(10.048,25.361,meetingZ),
    left(4.191,meetingZ,-42.319),right(4.191,meetingZ,25.361)];
  for(const [i,f]of fs.entries()){
    const {L}=f,n=[24,8,18,18][i];
    const spans=i===0?6:i===1?2:i===3?1:0;
    const height=17.467,lintel=18.576;
    const count=spans||1;
    plates(f,0,L,sill,15.468,n,2);
    plates(f,0,L,15.468,height,n,2);
    plates(f,0,L,lintel,storey,n,4);
    if(i===0||i===1){
      for(let j=0;j<count;j++){
        const a=j*L/count,d=(j+1)*L/count;
        plates(f,a,a+.861,height,lintel,1,1);
        plates(f,d-.861,d,height,lintel,1,1);
        band(f,a+.861,d-.861,height,lintel,5);
      }
    }else if(i===3){
      plates(f,0,L-6.411,height,lintel,n-3,1);
      plates(f,L-1.347,L,height,lintel,1,1);
      band(f,L-6.411,L-1.347,height,lintel,4);
    }else plates(f,0,L,height,lintel,n,1);
    rib(b,f,-.106,L+.106,storey-.299,storey+.088,-.068,.206,tin);
    rib(b,f,-.149,L+.149,21.249,21.562,.104,.168,red);
    quad(panel(f,-.126,L+.126,21.114,21.178,.154),claret);
    rib(b,f,-.131,L+.131,15.163,15.316,.11,.158,apricot);
    rib(b,f,-.133,L+.133,sill-.088,sill+.088,.032,.17,rim);
    if(i===2){
      // Small service windows face the access road.
      for(const p of [6.633,13.846,21.763,28.933]){
        rib(b,f,p-1.024,p+1.024,19.257,21.079,.11,.146,iron);
        glass(panel(f,p-.909,p+.909,19.329,20.929,.162),3,1,32,0);
        rib(b,f,p-1.099,p+1.099,20.971,21.132,.133,.716,slate);
      }
    }
    if(i<2){
      const shadow=front(i===0?-42.319:10.048,i===0?3.921:25.361,36.491);
      quad(panel(shadow,0,L,12.247,sill),iron);
      band(shadow,.169,L-.169,12.326,sill-.238,round(L/1.24));
      for(let j=1;j<n;j++){
        const u=j*L/n;
        const a=f.at(u,sill-.249,-.135);
        const z=f.at(u,sill-.249,-1.164);
        bar(a,z,.061,slate);
      }
    }
  }
  const f=fs[0];
  // Use the building name in plain lettering.
  lampText(name,(u,h,d)=>f.at(f.L-6.23-u,h,d+.231),0,20.287,1.303);
}
// Insulated shed with an expansion joint on each flank. Recess the
// louvres on the return instead of carrying the lobby past the stairs.
{
  for(const f of [back(west,east,-37.414),left(-37.414,4.312,west),
    right(-37.414,4.312,east)]){
    const n=round(f.L/2.13),rear=f.L>60;
    plates(f,0,f.L,5.721,10.773,n,5);
    plates(f,0,f.L,10.773,17.495,n,6);
    plates(f,0,f.L,17.495,tall-.179,n,4);
    for(const [y,h,c] of [[7.312,7.784,slate],[12.411,12.514,apricot],
      [20.492,20.723,red],[21.271,tall,tin]]){
      rib(b,f,-.14,f.L+.14,y,h,.033,.177,c);
    }
    for(let i=1;i<=3;i++){
      const p=i*f.L/4;
      const start=rear?(i===2?13.137:11.015):7.804;
      rib(b,f,p-.079,p+.079,start,21.269,.108,.146,rim);
      if(rear)rib(b,f,p-.142,p-.078,start,21.269,.105,.253,slate);
    }
    if(rear)continue;
    for(let i=0;i<4;i++){
      const p=(i+.5)*f.L/4;
      rib(b,f,p-1.427,p+1.427,18.395,20.083,.099,.18,iron);
      for(let j=0;j<9;j++){
        const v=18.472+j*.188;
        quad(panel(f,p-1.367,p+1.367,v,v+.083,.205),j%2?rim:tin);
      }
      rib(b,f,p-1.516,p+1.516,20.026,20.148,.094,.614,slate);
    }
  }
}

// Keep the pitch shallow behind the fascia. The long exhibition
// span drains to the north and south. The ribs stop at a rolled
// ridge cap and two rows of smoke vents stand clear of the seams.
{
  const a=west+.347,d=east-.347,v=-37.064,w=3.975,r=(v+w)/2;
  const eave=tall-.056,crown=22.146;
  const height=t=>eave+(crown-eave)*(1-abs(t-r)/(w-r));
  function slope(x0,x1,v0,v1,offset=0){
    return up(x0,x1,v0,v1,0).map(([x,,t])=>[x,height(t)+offset,t]);
  }
  const bays=56,run=(d-a)/bays;
  for(const [v0,v1] of [[v,r],[r,w]]){
    for(let i=0;i<bays;i++){
      const u=a+i*run,next=a+(i+1)*run;
      const zinc=[0xb5bbc0,0xb9bdc2,0xb6babd,0xbabec3][(i*5+floor(i/5))%4];
      quad(slope(u,next,v0,v1),zinc);
      if(i===0)continue;
      // A folded seam has a dark vertical leg and a light bevel.
      const p=(x,t,k)=>[x,height(t)+k,t];
      quad([p(u-.049,v0,0),p(u-.049,v1,0),p(u,v1,.086),p(u,v0,.086)],rim);
      quad([p(u,v0,.086),p(u,v1,.086),p(u+.062,v1,0),p(u+.062,v0,0)],pearl);
    }
    for(const x of [a,d]){
      const cap=[[x,21.524,v0],[x,21.524,v1],[x,height(v1),v1],[x,height(v0),v0]];
      quad(x===a?cap:cap.reverse(),slate);
    }
  }
  for(const z of [v,w]){
    const edge=[[a,21.532,z],[d,21.532,z],[d,eave,z],[a,eave,z]];
    quad(z===w?edge:edge.reverse(),rim);
  }
  box(a-.116,d+.116,crown-.016,crown+.118,r-.261,r+.261,silver);
  for(const u of [a-.109,d+.109]){
    box(u-.105,u+.105,21.465,21.786,v-.191,w+.191,tin);
  }
  // Join the low roof at the eastern terrace and close the gutter
  // where the taller meeting rooms interrupt the southern eave.
  box(west+.081,east-.081,21.473,21.788,-37.328,v-.129,tin);
  box(25.416,east-.056,21.433,21.782,w+.051,4.387,tin);
  for(let i=4;i<bays;i+=8){
    const u=a+run*i;
    for(const z of [r-10.339,r+10.339]){
      block(u-1.32,u+1.32,z-.931,z+.931,21.855,22.284,rim,iron);
      box(u-1.386,u+1.386,22.252,22.356,z-.993,z+.993,silver);
      for(const dx of [-.643,.643]){
        quad(up(u+dx-.588,u+dx+.588,z-.901,z+.901,22.376),ocean);
        quad(up(u+dx-.529,u+dx+.529,z-.837,z+.837,22.393),0x6a8898);
      }
      box(u-.036,u+.036,22.312,22.427,z-.981,z+.981,pearl);
    }
  }
}

// Rainwater from the conference wing collects behind a shallow
// parapet. Keep the plant below the glazed lift and group it at the
// back of the roof so it is out of sight from the front square.
{
  const roof=22.774;
  for(const f of [front(-42.136,25.178,37.453),back(-42.136,25.178,4.38),
    left(4.62,37.196,-42.055),right(4.62,37.196,25.114)]){
    const spans=f.L>60&&f.at(0,0)[2]>32?[[0,14.911],[21.524,f.L]]:[[0,f.L]];
    for(const [a,d] of spans){
      rib(b,f,a,d,22.733,23.134,-.114,.097,0x989fa7);
      rib(b,f,a-.023,d+.023,23.103,23.181,-.152,.134,pearl);
    }
  }
  for(let i=0;i<14;i++){
    const z=4.831+i*2.223;
    quad(up(-41.633,24.711,z,z+2.168,roof+.016),i%3?0xb7b9b4:0xb2b5b2);
  }
  // Keep a service path free between the fan housings and the hatch.
  for(const u of [-35.622,-30.877,-26.132,12.824,17.569]){
    const z=10.421,a=u-1.948,d=u+1.948;
    block(a,d,z-1.133,z+1.133,22.737,23.068,slate,rim);
    block(a+.099,d-.099,z-1.028,z+1.028,23.044,24.428,silver,tin);
    // Two short insulated lines turn down into the pipe cover.
    for(const side of [-1,1]){
      const x=u+side*1.115;
      box(x-.1,x+.1,23.137,23.327,11.429,13.42,0x90969a);
      box(x-.138,x+.138,23.091,23.371,11.801,11.893,silver);
      box(x-.135,x+.135,23.098,23.363,12.767,12.851,silver);
    }
    const f=front(a+.192,d-.192,z+1.028);
    quad(panel(f,0,f.L,23.246,24.295,.021),slate);
    for(let i=0;i<5;i++){
      const h=23.337+i*.209;
      quad(panel(f,.038,f.L-.038,h,h+.067,.044),rim);
    }
    for(const x of [u-.921,u+.921]){
      lathe(b,x,z,[[.763,24.418],[.763,24.572],[.671,24.59]],[rim,silver],{sides:14,smooth:false});
      flat(b,ellipse(x,z,.696,.696,14),24.506,iron);
      for(let i=0;i<5;i++){
        const a=2*PI*i/5;
        const blade=(r,w,h)=>[x+r*cos(a)+w*sin(a),h,z+r*sin(a)-w*cos(a)];
        quad([blade(.105,-.047,24.56),blade(.552,-.227,24.53),
          blade(.622,.013,24.536),blade(.158,.092,24.561)].reverse(),rim);
      }
      flat(b,ellipse(x,z,.146,.146,8),24.575,concrete);
    }
  }
  for(const side of [-1,1]){
    const u=side<0?-36.182:-2.034,d=side<0?-11.268:18.939;
    box(u,d,22.893,23.287,13.086,14.322,rim,tin);
    for(let p=u+.914;p<d-.738;p+=2.693){
      box(p-.064,p+.064,22.729,23.331,13.026,14.381,slate);
    }
  }
  block(-11.472,-1.922,9.403,15.408,22.749,25.062,rim,tin);
  const f=front(-11.472,-1.922,15.408);
  plates(f,0,f.L,22.827,23.139,8,1,.101);
  curtain(f,0,6.448,23.189,24.794,6,2,1,.093);
  rib(b,f,6.902,8.782,22.796,24.851,.061,.107,slate);
  for(const a of [7.039,7.876])quad(panel(f,a,a+.796,22.844,24.736,.125),silver);
  rib(b,f,-.078,f.L+.067,24.943,25.113,-.101,.565,pearl);
}

// The 2F plan puts the freight entrance in the centre of the
// north wall. The guides, shutter leaves and bumper blocks are
// inferred. Leave the lane open right across the back of the hall.
{
  const f=back(west,east,-37.414),m=f.L/2,centre=(west+east)/2;
  const y=7.374,h=y+4.926;
  // A roll of galvanised slats. Bake the corrugation, light from
  // the soffit and grime at the foot into the same sheet as the doors.
  for(let i=0;i<86;i++)for(let j=0;j<66;j++){
    const x=i/85,t=j/65;
    const fold=[-34,8,-1][j%3],rail=i<3||i>82;
    const sky=16*sin(x*PI)+6*cos(13*x)-31*t**3;
    const e=rail||j>62?0:exp(-4.9*t*t)*(.831+.151*cos(5*x));
    const tint=rail||j>62?[48,56,64]:[134,149,157].map(c=>c+fold+sky);
    setPixel(417+i,441+j,tint,[84,96,109].map(c=>c*e+2));
  }
  rib(b,f,m-4.117,m+4.117,y-.07,h+.419,.059,.214,iron);
  for(const a of [m-3.764,m+.038]){
    paint(panel(f,a,a+3.726,y+.024,h,.229),417,502,441,506);
    for(let j=0;j<4;j++){
      const p=a+.421+j*.8;
      quad(panel(f,p-.317,p+.316,y+1.619,y+1.948,.237),iron);
      lit(panel(f,p-.263,p+.264,y+1.683,y+1.889,.249),'frost');
    }
    rib(b,f,a,a+3.725,y+.023,y+.162,.195,.298,slate);
  }
  rib(b,f,m-.066,m+.066,y+.033,h,.217,.306,rim);
  for(const s of [-1,1]){
    const k=m+s*3.921;
    rib(b,f,k-.147,k+.147,y-.061,h,.138,.384,rim);
    const a=k-.171,d=k+.171;
    rib(b,f,a,d,y-.04,y+1.249,.206,.573,iron);
    for(let i=0;i<4;i++){
      const t=y+.068+i*.268;
      quad([f.at(d,t,.582),f.at(a,t+.173,.582),f.at(a,t+.304,.582),f.at(d,t+.131,.582)],0xf1b422);
    }
    // A jamb tall enough to obstruct the player's view also
    // blocks the following camera. The open canopy clears both.
    wall(rect(west+a,west+d,-38.004,-37.323),h);
  }
  wall(rect(centre-3.764,centre+3.764,-37.714,-37.277),h+.364);
  block(centre-5.331,centre+5.331,-41.061,-37.304,h+.322,h+.68,slate,tin);
  rib(b,f,m-5.334,m+5.334,h+.443,h+.676,3.618,3.687,red);
  for(let j=-2;j<=2;j++){
    const u=centre+j*2.228;
    bar([u,h+2.616,-37.577],[u,h+.651,-40.621],.056,rim);
    box(u-.068,u+.068,h+.302,h+.369,-40.843,-37.531,iron);
    for(const v of [-38.249,-40.363]){
      quad(up(u-.489,u+.489,v-.141,v+.141,h+.273).reverse(),iron);
      lit(up(u-.433,u+.433,v-.083,v+.083,h+.255).reverse(),'white');
    }
  }
  // White edge marks follow the grade, including the drop at
  // the lip of the yard. Stop the paint short of the shutter.
  const line=(u,v)=>[u,y+.023-.158*(-37.412-v)/6.725,v];
  for(const s of [-1,1]){
    const p=centre+s*3.62;
    quad([line(p-.063,-37.852),line(p+.063,-37.852),
      line(p+.063,-44.107),line(p-.063,-44.107)],pearl);
  }
  // Three pairs of smaller doors on either side give the staff
  // a way out without crossing the loading threshold.
  for(const s of [-1,1])for(const [i,dist]of [16.883,22.714,28.556].entries()){
    const k=m+s*dist;
    rib(b,f,k-1.038,k+1.038,y-.041,y+2.674,.064,.211,iron);
    for(const a of [k-.945,k+.027]){
      const d=a+.918;
      quad(panel(f,a,d,y+.046,y+2.567,.229),i===1?slate:ocean);
      quad(panel(f,a+.116,d-.116,y+1.217,y+2.196,.245),iron);
      lit(panel(f,a+.177,d-.177,y+1.269,y+2.132,.256),i?'shade':'lobby');
      rib(b,f,a+.078,d-.078,y+.966,y+1.051,.217,.308,silver);
      quad(panel(f,a,d,y+.038,y+.192,.245),rim);
    }
    rib(b,f,k-1.218,k+1.218,y+2.647,y+2.771,.188,.961,slate);
    lit(panel(f,k-.474,k+.474,y+2.541,y+2.596,.237),'warm');
    for(const a of [k-.964,k+.964])
      bar(f.at(a,y+2.661,.873),f.at(a,y+3.366,.115),.039,iron);
  }
}

// Full-height lift. Its panels stand proud of the silver rooms so
// both vertical returns still read from the two ends of the plaza.
{
  const faces=[front(3.921,10.048,liftZ),left(frontZ,liftZ,3.921),right(frontZ,liftZ,10.048)];
  for(const [i,f]of faces.entries()){
    const n=i?2:4,L=f.L;
    curtain(f,0,L,deck+.265,top-.41,n,10,i?0:2,.064);
    for(let j=0;j<=n;j++){
      const u=j*L/n,edge=j===0||j===n;
      const w=edge?.143:.057;
      rib(b,f,u-w,u+w,deck-.182,top-.16,.023,.197,edge?silver:rim);
      quad(panel(f,u-w+.016,u+w-.016,deck+.18,top-.46,.211),edge?pearl:slate);
    }
    for(let j=1;j<10;j++){
      const y=deck+.265+j*((top-.41)-(deck+.265))/10;
      rib(b,f,-.081,L+.081,y-.052,y+.04,.027,.132,rim);
      if(j%3===0)lit(panel(f,.231,L-.231,y-.122,y-.087,.104),'warm');
    }
    rib(b,f,-.129,L+.129,top-.423,top,.006,.194,silver);
    rib(b,f,-.141,L+.141,deck-.313,deck+.27,.011,.232,rim);
  }
  for(const x of [5.468,8.504]){
    const f=faces[0],u=10.048-x;
    lit(panel(f,u-.024,u+.024,12.614,top-.55,.216),'frost');
  }
}

// The south doors are two independent four-leaf banks under the
// same deep shelter. Visitor signage stays below the upper band.
const awning=4.984,eave=42.082;
const fixtures=Array.from({length:12},(_,j)=>frontDoor+(j-5.5)*1.532);
{
  const a=frontDoor-10.303,d=frontDoor+10.303;
  block(a,d,frontZ-.451,eave,awning,5.447,rim,tin);
  quad(up(a+.042,d-.042,frontZ,eave-.037,awning-.013).reverse(),pearl);
  const f=front(a,d,eave);
  rib(b,f,-.017,f.L+.017,5.035,5.424,.018,.077,red);
  lit(panel(f,.198,f.L-.198,5.073,5.131,.081),'warm');
  for(const u of fixtures){
    for(const v of [38.124,41.333]){
      quad(up(u-.235,u+.235,v-.166,v+.166,awning-.027).reverse(),slate);
      lit(up(u-.179,u+.179,v-.119,v+.119,awning-.035).reverse(),'warm');
    }
    if(u!==fixtures.at(-1)){
      quad(up(u+.743,u+.779,37.03,41.984,awning-.023).reverse(),rim);
      box(u+.701,u+.81,5.439,5.498,37.013,42.014,silver);
    }
  }
  for(const u of [a+.39,d-.39]){
    block(u-.319,u+.319,36.392,37.863,skirt,awning,rim,tin);
    const p=front(u-.319,u+.319,37.863);
    plates(p,0,p.L,deck,awning,1,5,.051);
    lit(panel(p,.073,.564,deck+.312,deck+.486,.075),'warm');
    bar([u,4.591,37.661],[u,4.962,41.616],.097,slate);
  }
  for(const [a,d] of [[.214,3.494],[15.942,19.222]]){
    curtain(hall,a,d,deck+.255,4.891,3,2,1,.17);
    for(let i=0;i<=3;i++){
      const p=a+i*(d-a)/3;
      rib(b,hall,p-.047,p+.047,deck,4.917,.013,.207,tin);
    }
    rib(b,hall,a,d,deck-.178,deck+.251,.007,.213,rim);
    quad(panel(hall,a,d,2.163,2.211,.214),silver);
  }
  rib(b,hall,9.519,9.917,deck-.178,4.974,.007,.207,silver);
  // Above the door frames the view can reach the transom and
  // the projecting metal cover before the structural wall.
  wall(rect(frontDoor-9.543,frontDoor+9.543,frontZ+.483,frontZ+.786),awning,deck+3.194);
  for(const m of [6.535,12.901]){
    curtain(hall,m-2.941,m+2.941,deck+3.26,4.923,5,1,3,.112);
    rib(b,hall,m-2.935,m+2.935,4.591,4.753,.079,.206,slate);
  }
  box(frontDoor-3.219,frontDoor+3.219,5.437,6.49,41.807,42.152,iron,0,{bottom:true});
  lampText('전시관',(u,y,t)=>[u,y,42.177+t],frontDoor,5.584,.745);
}

// The public floor faces the plaza. On the west wing the solid
// parapet ends beside the terrace. A thin double fascia turns the
// corner of the dining room with the glass still visible below it.
function framed(f,a,d,y,h,n,rows,shift,depth=.194,skipEnd=false){
  curtain(f,a,d,y,h,n,rows,shift);
  for(let j=0;j<=n-(skipEnd?1:0);j++){
    const u=a+(d-a)*j/n,broad=j===0||j===n||j%4===0;
    const r=broad?.074:.038;
    if(broad)rib(b,f,u-r,u+r,y,h,.02,depth,silver);
    else quad(panel(f,u-r,u+r,y,h,.108),tin);
  }
  for(let i=0;i<=rows;i++){
    const z=y+(h-y)*i/rows;
    rib(b,f,a,d,z-.041,z+.041,.01,.153,silver);
  }
}
{
  const sections=[
    [front(end,3.921,frontZ),16],[front(10.048,25.361,frontZ),9],
    [front(25.361,east,frontZ),11],[right(11.749,frontZ,east),14],
    [left(11.749,frontZ,west),14],
  ];
  for(const [j,[f,n]] of sections.entries()){
    const L=f.L,outer=j===2||j===3;
    const lip=outer?mid:12.247;
    framed(f,0,L,8.052,lip-.176,n,2,0,.194,j===2);
    rib(b,f,-.051,L+.051,7.666,8.036,.007,.268,slate);
    rib(b,f,-.128,L+.128,7.563,7.814,.217,.314,red);
    rib(b,f,-.147,L+.147,7.401,7.508,.123,.306,apricot);
    if(outer){
      rib(b,f,-.051,L+.051,lip-.236,lip+.119,.023,.236,tin);
      lit(panel(f,.097,L-.097,lip-.139,lip-.075,.251),'frost');
      for(let i=1;i<n;i+=2){
        const u=i*L/n;
        rib(b,f,u-.103,u+.103,12.716,lip+.496,.086,.517,silver);
      }
    }
    if(j===4){
      plates(f,0,L,4.285,7.438,n,3);
      continue;
    }
    const f1=j===0?front(end,frontDoor-9.718,frontZ):f;
    const L1=f1.L;
    const low=j===0?2:n;
    framed(f1,0,L1,1.214,5.457,low,2,1,.194,j===2);
    plates(f1,0,L1,5.471,7.447,low,2);
    rib(b,f1,-.02,L1+.02,deck-.627,1.252,.023,.223,slate);
    rib(b,f1,-.038,L1+.038,5.352,5.669,.01,.37,tin);
    for(let k=1;k<low;k+=3){
      const u=L1*k/low;
      rib(b,f1,u-.533,u+.533,6.013,6.818,.083,.228,rim);
      for(let m=0;m<7;m++){
        const y=6.061+m*.108;
        quad(panel(f1,u-.47,u+.47,y,y+.065,.251),silver);
      }
    }
  }
  const eastEnd=front(frontDoor+9.718,3.921,frontZ);
  framed(eastEnd,0,eastEnd.L,1.217,7.466,3,3,0);
  rib(b,eastEnd,0,eastEnd.L,deck-.627,1.214,.023,.223,slate);
  const high=front(frontDoor-9.718,frontDoor+9.718,frontZ);
  framed(high,0,high.L,5.112,7.469,12,1,2);
}

// The two ends of the third-floor corridor open onto the roof
// garden on the meeting-room plan. The planting, paving and rails
// are estimates. Keep the terrace above the stairs and the east
// entrance as a separate floor with no collision below the slab.
const bell=(x,z,a,d)=>exp(-(x*x/(a*a)+z*z/(d*d)));
const gardenY=mid+.086,gates=[14.366,33.714];
const beds=[[31.188,7.776,1,true],[39.634,19.85,-1,true],
  [31.188,22.637,1,false],[39.634,28.349,-1,false]];
{
  const y=gardenY,x0=25.361,x1=east-.179,z0=4.312,z1=frontZ-.184;
  grade(x0,x1,z0,z1,y,0x898984);
  // From a few paces back the camera looks over the small canopy
  // into the metal cladding. Keep the return in front of the shell.
  wall(rect(x0-.029,x0+.194,4.197,meetingZ),22.857,sill-.088);
  wall(rect(x0-.025,x0+.267,meetingZ-6.486,meetingZ-1.272),18.679,18.56);
  // This part of the atlas lies to the right of the three entrance
  // strips. Run its long dimension down the garden. Fade each pool
  // of light before the next bed, with a soft shadow below the seat.
  for(let i=0;i<102;i++)for(let j=0;j<44;j++){
    const u=x0+j*(x1-x0)/43,v=z1-i*(z1-z0)/101;
    const band=u<30.036||u>39.313;
    const tone=band?[179,178,167]:[191,187,173];
    const salt=3.115*sin(u*28+v*4.3)+2.014*cos(v*18.338+u*19);
    const k=salt+3*cos(floor((v-4.59)/1.423)*6.843);
    let power=0;
    for(const z of gates){
      power+=.618*bell(u-26.401,v-z,1.882,1.251);
    }
    for(const [x,z,s]of beds){
      for(const d of [-1,1])power+=.477*bell(u-x-s*1.492,v-z-1.572*d,1.246,.664);
      power*=1-.694*bell(u-x-s*1.334,v-z,.58,.832);
    }
    setPixel(406+i,269+j,tone.map(q=>q+k),[155,124,78].map(t=>t*power+2));
  }
  const tile=(a,d,v,w)=>{
    const [A,B,C,D]=up(a,d,v,w,y+.009);
    const along=t=>406+(z1-t)*101/(z1-z0),across=t=>269+(t-x0)*43/(x1-x0);
    paint([B,C,D,A],along(w),along(v),across(a),across(d));
  };
  for(let i=0;i<22;i++){
    const z=4.59+i*1.423;
    tile(25.641,30.017,z,z+1.397);
    tile(30.053,39.291,z,z+1.397);
    tile(39.326,43.234,z,z+1.397);
  }
  // The rear wall of the exhibition volume faces this garden.
  const high=front(x0,x1+.109,z0);
  plates(high,0,high.L,y+.007,21.226,10,6);
  rib(b,high,0,high.L,20.496,20.711,.087,.162,red);
  rib(b,high,0,high.L,y+.012,y+.327,.093,.178,rim);
  // The two gates along the west edge line up with the hallways
  // on either side of the medium conference room.
  for(const z of gates){
    const f=right(z-1.16,z+1.16,x0);
    prism(b,rect(x0-.067,x0+.278,z-1.158,z+1.158),y-.103,y+2.485,iron,{roofHex:rim});
    wall(rect(x0-.067,x0+.331,z-1.158,z+1.158),y+2.517,y-.103);
    for(const i of [0,1]){
      const a=.108+i*1.063;
      doors[2](panel(f,a,a+1.039,y+.037,y+2.317,.299),i+1);
      const u=i?a+.14:a+.899;
      rib(b,f,u-.019,u+.019,y+.882,y+1.475,.305,.386,pearl);
      quad(panel(f,a,a+1.035,y+1.186,y+1.224,.332),ice);
    }
    rib(b,f,-.197,2.517,y+2.419,y+2.561,.162,1.267,rim);
    // Allow a near plane below the light strip as the third-person
    // camera tilts up automatically on a short arm.
    wall(rect(x0+.151,x0+1.286,z-1.357,z+1.357),y+2.561,y+2.329);
    lit(up(x0+.682,x0+.754,z-.949,z+.949,y+2.406).reverse(),'warm');
  }
  // Two open edges face the plaza and the car park. The return
  // faces the exhibition shed. Keep the rails inside the drip edge.
  for(const [i,f]of [right(z0-.076,z1,x1),front(x0,x1,z1)].entries()){
    const n=i?10:18;
    rib(b,f,0,f.L,y-.151,y+.159,-.139,.172,pearl);
    const p=f.at(0,0),q=f.at(f.L,0),bump=i?[0,.083]:[.083,0];
    const v=(a,s)=>[a[0]+s*bump[0],a[2]+s*bump[1]];
    wall([v(p,1),v(p,-1),v(q,-1),v(q,1)],y+1.263,y-.081);
    for(let j=0;j<=n;j++){
      const a=j*f.L/n;
      if(j>0){
        const d=(j-1)*f.L/n;
        quad(panel(f,d+.04,a-.04,y+.237,y+1.154),0x759199);
        quad(panel(f,d+.04,a-.04,y+.237,y+1.154,-.025).reverse(),0x8ba6a9);
      }
      if(j<n||i)rib(b,f,a-.029,a+.029,y+.098,y+1.284,-.046,.035,rim);
    }
    rib(b,f,0,f.L,y+1.205,y+1.283,-.078,.065,silver);
  }
}

// A broad path links both door pairs. On each side, the chamfered
// beds carry a seat facing the path. Keep the lights down by the stone.
const gardenRng=mulberry32(211175);
function foliage(x,y,z,rx,ry,rz,hex){
  addBlob(b,{x,y,z,rx,ry,rz,hex,sub:0,jit:.116,seed:floor(gardenRng()*1e8)});
}
function bed(x,z,y,side,tree){
  const outline=t=>{
    const a=1.109-t,d=2.761-t,k=.414;
    return [[x-a+k,z-d],[x+a-k,z-d],[x+a,z-d+k],[x+a,z+d-k],
      [x+a-k,z+d],[x-a+k,z+d],[x-a,z+d-k],[x-a,z-d+k]];
  };
  const P=outline(0),Q=outline(.145);
  prism(b,P,y-.044,y+.433,0x7d766e,{top:false});
  flat(b,P,y+.433,stone,{holes:[Q]});
  prism(b,Q,y+.433,y+.346,0x66564a,{top:false});
  flat(b,Q,y+.346,0x514339);
  wall(P,y+1.114,y-.087);
  for(let i=-2;i<=2;i++){
    const u=x+.164*sin(2*i+z),v=z+i*1.019;
    const h=.547+gardenRng()*.312;
    foliage(u,y+h*.753,v,.915,.54,.883,i%2===0?0x425f2d:0x51723b);
    foliage(u+.26*side,y+h+.289,v-.187,.552,.316,.651,i%2?0x818835:0x6b8a40);
  }
  if(tree){
    const stem=[x+.137,y+1.868,z-.197];
    bar([x,y+.351,z],stem,.136,0x544733);
    bar(stem,[x-.281,y+2.734,z+.164],.091,0x58402f);
    foliage(x-.316,y+2.857,z+.171,1.362,.864,1.233,0x425f37);
    foliage(x+.504,y+2.413,z-.373,1.051,.651,1.176,0x395532);
    foliage(x-.644,y+3.328,z+.375,.962,.711,.887,0x537042);
    wall(rect(x-.184,x+.191,z-.214,z+.205),y+2.61,y+.372);
  }
  const u=x+side*1.333;
  for(const sign of [-1,1]){
    const v=z+.952*sign;
    box(u-.174,u+.174,y-.063,y+.413,v-.096,v+.096,slate);
  }
  for(let i=-1;i<=1;i++){
    const a=u+i*.154;
    box(a-.069,a+.069,y+.397,y+.478,z-1.236,z+1.236,i===0?0x96623d:0xac7551);
  }
  wall(rect(u-.229,u+.229,z-1.247,z+1.247),y+.462,y-.085);
  const f=(side===1?right:left)(z-1.821,z+1.821,x+side*1.109);
  for(const m of [.249,3.395]){
    rib(b,f,m-.114,m+.114,y+.151,y+.312,.01,.029,slate);
    lit(panel(f,m-.08,m+.08,y+.192,y+.246,.043),'warm');
  }
}
for(const [x,z,s,tree]of beds){
  bed(x,z,gardenY,s,tree);
}

// The first-floor multipurpose room has an outdoor terrace above it.
// Its taller windows face the side stair. The two panels at the south
// corner carry the line of small basement windows around the return.
{
  const faces=[front(wing,end,wingFace),left(13.165,wingFace,wing),right(frontZ,wingFace,end)];
  const floorY=patio+.074;
  // Access is from the west landing on the second floor. Continue
  // along the west wall without stepping into the descending stair.
  block(wing+.021,west+.093,13.178,24.789,skirt,patio-.023,ivory,slate);
  distant(wing,west,13.165,24.729,0,patio,pearl);
  grade(wing,west,13.165,24.729,[stage,stage,floorY,floorY],stone);
  grade(wing,west,24.729,frontZ,floorY,stone);
  grade(wing,end,frontZ,wingFace,floorY,rim);
  const terrace=front(west,end,frontZ);
  framed(terrace,.079,terrace.L-.079,8.054,12.172,10,2,3);
  wall(rect(west,end,frontZ-.081,frontZ+.192),12.203,7.981);
  for(const [i,f]of faces.entries()){
    const L=f.L,n=[13,17,6][i];
    plates(f,0,L,-.428,1.434,n,2);
    plates(f,0,L,1.434,4.432,n,3);
    plates(f,0,L,4.432,6.866,n,3);
    plates(f,0,L,6.866,patio,n,1);
    for(const [y,h,c]of [[.748,1.081,slate],[6.671,6.814,red],[7.206,patio,rim]])
      rib(b,f,-.107,L+.107,y,h,.078,.17,c);
    {
      const low=i===0?2.331:3.787,high=i===0?4.348:5.271;
      const gap=i===0?3:4,count=i===2?2:i?5:7;
      for(let j=0;j<count;j++){
        const m=(j+.5)*L/count,d=(L/count)*.32;
        const y=low+(i===1?j*.337:0),h=high+(i===1?j*.337:0);
        rib(b,f,m-d-.08,m+d+.08,y-.097,h+.118,.052,.196,rim);
        curtain(f,m-d,m+d,y,h,gap,1,i===1?0:3,.208);
        rib(b,f,m-d-.137,m+d+.137,h+.05,h+.197,.158,.386,pearl);
        rib(b,f,m-d-.106,m+d+.106,y-.046,y+.035,.163,.31,silver);
      }
    }
  }
  for(let i=0;i<10;i++){
    const level=z=>stage+(z-13.165)*(floorY-stage)/11.564+.013;
    const v=13.237+i*1.145,w=v+1.115;
    quad(up(wing+.213,west-.262,v,w,0).map(([x,,z])=>[x,level(z),z]),i%2?concrete:stone);
  }
  for(let j=0;j<10;j++){
    const z=36.553+1.179*j;
    quad(up(wing+.12,end-.112,z,z+1.134,floorY+.013),j%2?stone:0xb0ac9f);
  }
  for(let j=0;j<9;j++){
    const u=wing+.257+.902*j;
    quad(up(u,u+.875,24.987,36.488,floorY+.016),stone);
  }
  for(const [i,f]of faces.entries()){
    const y=patio+.111,L=f.L,n=[15,19,7][i];
    const corners=(p,t)=>{const [x,,v]=f.at(p,0,t);return [x,v];};
    wall([corners(0,-.061),corners(L,-.061),corners(L,.066),corners(0,.066)],y+1.24,patio-.043);
    rib(b,f,-.14,L+.14,patio-.036,y,-.181,.151,pearl);
    for(let j=0;j<=n;j++){
      const p=L*j/n;
      bar(f.at(p,y),f.at(p,y+1.225),.033,slate);
      if(j<n){
        const t=L/n;
        quad(panel(f,p+.042,p+t-.042,y+.191,y+1.081),0x769397);
        quad(panel(f,p+.042,p+t-.042,y+.191,y+1.081,-.018).reverse(),0x668994);
      }
    }
    for(const h of [.157,1.155,1.214])bar(f.at(0,y+h),f.at(L,y+h),.035,silver);
  }
}

// The shaded seat faces back towards the long glazed wall. End
// the slats before the turn onto the west path. The sun screen,
// benches and planters on this outdoor terrace are estimates.
{
  const y=patio+.09,a=-41.086,d=-28.864,v=43.131,w=47.132;
  for(const u of [a+.197,-35.063,d-.197]){
    for(const z of [v+.186,w-.186]){
      block(u-.088,u+.088,z-.087,z+.087,y-.064,y+2.915,slate,rim);
      box(u-.118,u+.118,y-.026,y+.145,z-.121,z+.121,tin);
    }
    box(u-.095,u+.095,y+2.763,y+2.984,v-.088,w+.088,slate,0,{bottom:true});
  }
  for(const z of [v+.186,w-.186]){
    box(a,d,y+2.827,y+3.031,z-.097,z+.097,iron,0,{bottom:true});
    lit(up(a+.293,d-.299,z-.032,z+.032,y+2.811).reverse(),'warm');
  }
  for(let i=0;i<24;i++){
    const u=a+.201+(d-a-.402)*i/23;
    box(u-.117,u+.117,y+3.023,y+3.139,v-.178,w+.178,i%2?warm:0xa87952,0,{bottom:true});
  }
  wall(rect(a,d,v-.178,w+.178),y+3.139,y+2.763);
  for(const x of [-37.977,-32.021]){
    const z=45.351;
    for(const u of [x-1.277,x+1.277]){
      box(u-.125,u+.125,y-.039,y+.397,z-.298,z+.298,rim);
    }
    for(let i=-1;i<=1;i++){
      const q=z+i*.204;
      box(x-1.652,x+1.652,y+.382,y+.451,q-.091,q+.091,i?0x945c36:warm);
    }
    wall(rect(x-1.652,x+1.652,z-.299,z+.299),y+.451,y-.064);
  }
}
function tub(x,z,y,flowers){
  const base=ellipse(x,z,.521,.521,9);
  wall(base,y+.866,y-.066);
  lathe(b,x,z,[[.343,y-.057],[.487,y+.677],[.547,y+.711],
    [.523,y+.815],[.473,y+.811]],[terra,0x85412e,warm,0x743d28],{sides:9,smooth:false});
  flat(b,ellipse(x,z,.482,.482,9),y+.796,0x4f3c2e);
  foliage(x,y+1.031,z,.723,.608,.669,0x466133);
  if(flowers){
    for(let j=0;j<3;j++){
      const a=j*2*PI/3+x;
      foliage(x+.344*cos(a),y+1.283+.119*sin(a),z+.331*sin(a),.407,.288,.316,j%2?0xe18c8e:0xb43a56);
    }
  }else foliage(x,y+1.527,z,.434,.714,.469,0x5d7e46);
}
for(const x of [-43.142,-26.798])tub(x,47.231,patio+.083,true);

// A driver can see the name of each door in silhouette from the
// upper lot. Leave the space in front of the sliding doors open.
{
  for(const [u,side,sign] of [[west,-1,'서문'],[east,1,'동문']]){
    const face=side>0?right:left;
    const low=11.796,high=12.216,overhang=4.427;
    const a=3.732,d=12.096,f=face(a,d,u);
    const p=u+side*overhang,q=u-side*.146;
    block(min(p,q),max(p,q),a,d,low,high,rim,tin);
    rib(b,f,-.034,f.L+.034,low+.078,high-.048,overhang-.061,overhang+.082,red);
    quad(up(min(p,u),max(p,u),a+.038,d-.038,low-.016).reverse(),pearl);
    for(const offset of [1.556,3.743])for(let i=0;i<5;i++){
      const z=sideDoor+1.61*(i-2),x=u+offset*side;
      lit(up(x-.165,x+.165,z-.129,z+.129,low-.028).reverse(),'white');
    }
    for(const s of [-1,1]){
      const v=sideDoor+s*3.504;
      const f1=face(v-.352,v+.352,u);
      plates(f1,0,.704,stage+.021,low,1,4,.117);
      rib(b,f1,.133,.571,stage+.178,stage+.413,.121,.189,slate);
      lit(panel(f1,.202,.502,stage+.241,stage+.322,.194),'warm');
    }
    const lip=u+side*.148;
    wall(rect(min(u,lip),max(u,lip),4.897,10.931),low,11.053);
    curtain(f,1.192,f.L-1.192,11.147,low,5,1,1,.123);
    curtain(f,.018,f.L-.018,high,13.593,6,1,2,.112);
    rib(b,f,.11,f.L-.11,13.594,13.871,.031,.166,silver);
    const m=f.L/2;
    rib(b,f,m-1.743,m+1.743,high,13.241,overhang-.26,overhang-.077,iron);
    lampText(sign,(s,y,t)=>f.at(m-s,y,t+overhang-.048),0,12.352,.734);
  }
}

// Each of the two outdoor stairs climbs four flights of eleven
// 160 mm risers. Walkable planes follow the stone treads and each of
// the three rest landings. The rail rises only beside a flight.
const stairs=[[-60.716,-54.031],[45.643,51.114]];
const flights=4,treads=11,rise=(stage-deck)/(flights*treads);
const step=.377,rest=1.694,head=13.165;
const bottom=head+flights*treads*step+(flights-1)*rest;
// Use the space below the six courses of alloy. A pair of recessed
// lights at the ends of three risers per flight throws light onto
// the treads below. Continue that wash across each landing. Keep a
// separate, paler strip along the nosing for the descent.
const run=treads*step+rest;
const markers=[0,5,10];
for(let j=-3;j<=36;j++)for(let i=-3;i<=78;i++){
  const s=min(1,max(0,i/75)),v=j*run/33;
  const side=min(s,1-s)*6.1;
  const fall=exp(-1.37*side**2);
  let power=0;
  for(const k of markers){
    const d=v-(k+1)*step,r=(d-.36)/(d>0?.97:.48);
    power+=exp(-r*r);
  }
  const spill=(.19+.81*fall)*(.24+.76*power);
  const warm=(scale,ambient)=>[121,88,51].map(n=>ambient+n*spill*scale);
  const tone=3*cos(5.83*floor(v/step))+(i%13===0?-21:i%13===1?3:0);
  setPixel(8+i,151+j,[183,181,173].map(n=>n+tone),warm(.88,6));
  setPixel(93+i,151+j,[230,227,219],warm(1.19,18));
  // Two vertical sections. The upper one has a recessed light. A
  // narrow rim surrounds its diffuser, just inside each handrail.
  const offset=abs(side-.285),y=abs(j-8);
  const frame=offset<.165&&y<5;
  const light=offset<.122&&y<3;
  const face=light?[234,217,184]:frame?[70,69,68]:[119,124,134];
  const glow=light?[247,194,111]:[78,53,34].map(n=>
    6+fall*n*(j<19?.72:.17));
  setPixel(178+i,151+j,face,glow);
}
const slope=(a,d,v,w,h,y,c)=>grade(a,d,v,w,[h,h,y,y],c);
for(const [a,d]of stairs){
  for(let j=0;j<flights;j++){
    const v=head+j*(treads*step+rest),h=stage-j*treads*rise;
    const w=v+treads*step,y=h-rise*treads;
    const row=s=>151+33*(s-v)/run;
    for(let i=0;i<treads;i++){
      const p=v+i*step,q=p+step,t=h-i*rise;
      grade(a,d,p,q,t,(A,D,C,B)=>paint([D,C,B,A],8,83,row(p),row(q)));
      const f=front(a,d,q),start=markers.includes(i)?153:173;
      paint(panel(f,0,f.L,t-rise-.012,t),178,253,start,start+12);
      paint(up(a,d,q-.048,q,t+.008),93,168,row(q-.048),row(q));
    }
    if(j<flights-1)grade(a,d,w,w+rest,y,(A,D,C,B)=>
      paint([D,C,B,A],8,83,row(w),184));
    for(const u of [a-.087,d+.087]){
      const t=v-.071,r=w+.038;
      const y0=h+.106,y1=y+.139;
      const ledge=(p,q,low,high)=>{
        for(const s of [-1,1]){
          const n=u+.132*s;
          const P=[[n,skirt,p],[n,skirt,q],[n,high,q],[n,low,p]];
          quad(s===1?P.reverse():P,slate);
        }
        quad([[u-.132,high,q],[u+.132,high,q],[u+.132,low,p],[u-.132,low,p]],tin);
        wall(rect(u-.132,u+.132,p,q),low+.792);
        for(const h of [.405,.811])bar([u,low+h,p],[u,high+h,q],.047,silver);
        for(const v of [p,(p+q)/2,q]){
          const z=low+(high-low)*(v-p)/(q-p);
          bar([u,z-.087,v],[u,z+.821,v],.034,iron);
        }
      };
      ledge(t,r,y0,y1);
      if(j<flights-1)ledge(r,w+rest-.071,y1,y+.106);
    }
  }
  for(const u of [a-.087,d+.087]){
    block(u-.136,u+.136,bottom+.038,bottom+.368,skirt,deck+.926,slate,tin);
    lit(panel(front(u-.121,u+.121,bottom+.381),.023,.219,deck+.506,deck+.76),'warm');
  }
}

// Granite under the entrance. Store both lights and paving in the
// same sheet and sample it across the breaks in slope. Two lines of
// lamps under the shelter cast separate pools beside the door mats.
const plazaStart=-20.356,plazaEnd=.384,street=52.131;
for(let j=0;j<187;j++)for(let i=0;i<221;i++){
  const u=plazaStart+(plazaEnd-plazaStart)*i/220;
  const v=bottom+(street-bottom)*j/186;
  const x=abs(u-frontDoor);
  const mat=abs(x-3.183)<2.819&&v>37.473&&v<38.413;
  const drain=abs(v-42.522)<.132;
  // One run of ribbed paving turns towards the two sliding doors.
  // Square patches of studs mark the forks, thresholds and kerb.
  const dx=abs(x-3.183),dz=abs(v-40.314);
  const warning=(dz<.342&&(x<.359||dx<.36))||
    dx<.951&&abs(v-38.847)<.279||x<.692&&abs(v-48.849)<.297;
  const cross=dz<.219&&x<3.183;
  const stem=x<.213&&v>40.314&&v<48.849||dx<.21&&v>38.847&&v<40.314;
  const guiding=!drain&&(warning||cross||stem);
  const ridge=warning?i%2&&j%2:cross?j%2:i%2;
  const dark=j>125&&j<151;
  const strip=(j+1)%31<2;
  const grout=i%11===0||j%6===0;
  const delta=2.87*cos(floor(i/11)*1.37+floor(j/6)*3.63)+rng()*4.6;
  const tone=(guiding?(ridge?16:-8):grout?-24:i%11===1?2:0)+delta;
  let light=0;
  for(const p of fixtures)for(const w of [38.124,41.333])
    light+=bell(u-p,v-w,.937,1.356);
  const doors=bell(x-3.183,v-37.437,2.059,3.033);
  const power=(light*.518+doors*.465)*(grout?.69:1)*(mat?.528:drain?.315:1);
  const base=guiding?[224,165,46]:mat?[55,66,70]:drain?i%2?[74,74,71]:[129,130,128]:
    strip?[135,124,114]:dark?[184,124,102]:[186,182,171];
  const spill=guiding?[192,126,31]:[159,132,83];
  setPixel(i+3,j+319,base.map(t=>t+tone),spill.map(k=>2.1+power*k));
}
// Alternate two courses of warm brick with the cooler flags at the
// foot of the steps. Keep these in unused rows of the entrance atlas.
for(let c=0;c<2;c++)for(let j=0;j<68;j++)for(let i=0;i<182;i++){
  const a=(i+(c?floor(j/6)%2*7:0))%14;
  const b=j%(c?6:9);
  const joint=a===0||!b;
  const k=4.53*cos(4.404*floor(i/14)+1.725*floor(j/(c?6:9)))+rng()*7+(joint?-24:b===1?2:-2);
  const tone=c?[177,113,92]:[187,182,169];
  setPixel(229+i,320+j+71*c,tone.map(t=>t+k),[2,2,2]);
}
// Light at the two upper doors falls across the centre joint of
// each landing. The first column is at the sill in both orientations.
for(let j=0;j<114;j++)for(let i=0;i<90;i++){
  const t=i*9.981/89-.317,v=sideDoor+(j/113-.5)*2*(head-sideDoor);
  const joint=i%9===0||j%7===0;
  const k=rng()*6.11+(joint?-24:0)+3.81*cos(floor(j/7)*4.431-floor(i/9)*2.243);
  let p=0;
  for(const a of [1.556,3.743])for(let s=-2;s<=2;s++)
    p+=bell(t-a,v-sideDoor-s*1.61,1.031,.922);
  const light=(p*.665+.326*bell(t-.721,v-sideDoor,2.323,3.362))*(joint?.65:1);
  setPixel(416+i,321+j,[177,176,167].map(y=>y+k),[103,124,143].map(y=>y*light+2));
}
function bricks(a,d,v,w,c){
  const size=c ? .633 : 1.019;
  const l=229,t=320+c*71;
  const cols=min(13,max(1,round((d-a)/size)));
  const rows=min(67,max(1,round(10*(w-v))));
  return (A,D,C,B)=>paint([D,C,B,A],l,l+cols*14-1,t,t+rows);
}

// Two-level paving. Keep all four edges below the local terrain
// where possible. The paved forecourt folds into the street slope
// before reaching the road. Both side entries have level landings.
{
  const lip=3.791,drop=2.24;
  const U=[-64.811,-61.787,-60.716,-54.031,-51.737,-39.673,-24.558,-20.356,.384,
    16.281,31.992,43.779,45.643,51.114,53.439,56.663];
  const V=[bottom,36.021,39.611,42.783,46.418,49.397,52.131,55.094,58.478];
  function level(u,v){
    const row=V.indexOf(v);
    const y=[deck,deck,deck,deck,.517,.317,-.276,-1.487,-2.918][row];
    if(u===U[0])return y-drop;
    if(u===U.at(-1))return y-1.031;
    return y;
  }
  for(let i=1;i<U.length;i++)for(let j=1;j<V.length;j++){
    const a=U[i-1],d=U[i],v=V[j-1],w=V[j];
    const h=rect(a,d,v,w).map(([u,z])=>level(u,z));
    if(i===8&&w<=street){
      const row=z=>319+186*(z-bottom)/(street-bottom);
      grade(a,d,v,w,h,(A,D,C,B)=>paint([D,C,B,A],3,223,row(v),row(w)));
    }else if(i>1&&i<U.length-1&&j<=6){
      grade(a,d,v,w,h,bricks(a,d,v,w,j===5||i===7?1:0));
    }else grade(a,d,v,w,h,j>4?0xb3aba1:stone);
  }
  const Z=[-49.957,-44.137,-37.412,-14.703,-.267,3.714,6.649,head];
  const westSide=[-64.811,-61.787,-56.414,-51.737,-47.457,-42.746];
  const eastSide=[43.554,46.987,50.731,56.514,62.475,66.246];
  for(const line of [westSide,eastSide]){
    function high(u,v){
      if(v===Z[0])return 4.114;
      if(u===westSide[0]){
        if(v===head)return lip;
        return v<-37?4.961:5.712;
      }
      if(u===eastSide.at(-1))return v>6.649?5.143:5.937;
      if(v===Z[1])return 7.216;
      if(v<=-.267)return 7.374;
      return stage;
    }
    for(let i=1;i<line.length;i++)for(let j=1;j<Z.length;j++){
      const a=line[i-1],d=line[i],v=Z[j-1],w=Z[j];
      const values=rect(a,d,v,w).map(([u,z])=>high(u,z));
      const inside=line===westSide?d<=west+.5&&a>=west-8.87:a>=east-.5&&d<=east+9.741;
      if(inside&&v>=3.714){
        const across=u=>416+89*((line===westSide?west-u:u-east)+.317)/9.981;
        const along=z=>321+113*(.5+.5*(z-sideDoor)/(head-sideDoor));
        grade(a,d,v,w,values,(A,D,C,B)=>{
          if(line===westSide)paint([B,A,D,C],across(d),across(a),along(2*sideDoor-w),along(2*sideDoor-v));
          else paint([D,C,B,A],across(a),across(d),along(v),along(w));
        });
      }else grade(a,d,v,w,values,j<5?i%2?0x85817c:0x777476:stone);
    }
  }
  // Let the service yard wrap the two rear corners, so the
  // approaches meet on the same plane even on the fallback terrain.
  const a=westSide.at(-1),d=eastSide[0];
  slope(a,d,Z[0],Z[1],4.114,7.216,0x777476);
  slope(a,d,Z[1],Z[2],7.216,7.374,0x85817c);
  for(const [a,d] of [[-61.787,-60.716],[-54.031,wing],[east,45.643],[51.114,53.439]])
    slope(a,d,head,bottom,stage,deck,concrete);
  grade(-64.811,-61.787,head,bottom,[lip,stage,deck,deck-drop],rim);
  grade(53.439,56.663,head,bottom,[stage,stage,deck-1.031,deck],rim);
  grade(56.663,62.475,head,bottom,[stage,stage,2.016,deck-1.031],rim);
  grade(62.475,66.246,head,bottom,[stage,5.143,3.151,2.016],rim);
}

// The row beside the east doors has two twin-outlet chargers.
// The post, hose and low hood face the aisle, away from the stairs.
// Four green and eight clay bays share one patch of their own atlas.
{
  const teal=0x167981,sea=0x379ca2,mint=0xd8e7e3,carbon=0x23262d;
  const y=7.374,start=-36.155,pitch=2.611,end=start+12*pitch;
  for(let ev=0;ev<2;ev++)for(let i=0;i<89;i++)for(let j=0;j<38;j++){
    const a=i%9,k=(j+floor(i/9)%2*4)%8;
    const noise=8*cos(floor(i/9)*3.294+floor(j/4)*5.97)+rng()*10;
    const wear=a===0||k===0||k===4;
    const c=(ev?[61,137,124]:[166,139,124]).map(p=>p+noise-(wear?31:7));
    const letterE=i>14&&i<=27&&j>6&&j<=16&&
      (j<=8||i<=16||i>=26||i>=20&&i<=21&&j<15);
    const letterV=i>14&&i<=27&&abs(abs(j-24.5)-.39*(i-14))<1.55;
    const w=ev&&(letterE||letterV||i>49&&i<76&&abs(j-19)<1.5&&i%11<7);
    const l=ev?exp(-((i-78)**2/208+(j-19)**2/274))*.421:0;
    setPixel(229+i+ev*91,466+j,w?[239,239,211]:c,[143,180,171].map(n=>n*l+3));
  }
  for(const eastLot of [false,true]){
    const a=eastLot?55.118:-61.574,d=eastLot?60.472:-56.593;
    for(let i=0;i<12;i++){
      const v=start+i*pitch,w=v+pitch,ev=eastLot&&i>=8;
      const t=ev?320:229;
      const p=up(a,d,v,w,y+.017);
      paint(eastLot?p:[p[2],p[3],p[0],p[1]],t,t+87,466,503);
      quad(up(a,d,v-.055,v+.055,y+.033),pearl);
      if(i===11)quad(up(a,d,w-.055,w+.055,y+.033),pearl);
      const u=eastLot?d-.778:a+.737,k=(v+w)/2;
      box(u-.109,u+.109,y+.006,y+.102,k-.736,k+.736,carbon);
      plane(rect(u-.109,u+.109,k-.736,k+.736),y+.102);
      for(const s of [-1,1])
        quad(up(u-.106,u+.106,k+.46*s-.135,k+.46*s+.135,y+.107),0xe8ad4d);
    }
    for(const u of [a,d])quad(up(u-.043,u+.043,start,end,y+.037),pearl);
  }
  for(const v of [end-3*pitch,end-pitch]){
    const f=left(v-1,v+1,60.144);
    wall(rect(59.871,60.711,v-.81,v+.81),y+2.337);
    box(59.915,60.703,y-.085,y+.146,v-.823,v+.823,rim);
    box(60.152,60.667,y+.138,y+1.887,v-.287,v+.287,mint);
    rib(b,f,.762,1.238,y+.188,y+1.795,-.023,.042,teal);
    rib(b,f,.817,1.183,y+1.033,y+1.649,.018,.065,iron);
    lit(panel(f,.856,1.144,y+1.269,y+1.536,.072),'sky');
    lit(panel(f,.869,1.131,y+1.121,y+1.175,.073),'white');
    rib(b,f,.789,1.211,y+.241,y+.733,.033,.057,silver);
    for(const s of [-1,1]){
      const u=1+s*.136;
      rib(b,f,u-.069,u+.069,y+.838,y+1.017,.019,.122,carbon);
      const path=[[60.014,.968,.136],[59.932,.543,.175],[59.766,.245,.263],
        [59.719,.163,.469],[59.743,.322,.598],[59.872,.753,.569],
        [60.001,1.151,.457],[60.245,1.311,.278]];
      const pts=path.map(([x,h,z])=>[x,y+h,v+s*z]);
      for(let i=1;i<pts.length;i++)bar(pts[i-1],pts[i],.026,carbon);
      bar(pts.at(-2),pts.at(-1),.052,teal);
      const t=v+s*.723;
      box(60.123,60.335,y+.143,y+2.393,t-.042,t+.042,rim);
      box(60.065,60.212,y+.297,y+2.193,t-.121,t+.119,silver);
      rib(b,f,1-s*.723-.04,1-s*.723+.04,y+.544,y+1.687,.061,.092,teal);
    }
    block(59.283,60.758,v-.941,v+.941,y+2.327,y+2.429,teal,sea);
    box(60.054,60.657,y+2.422,y+2.637,v-.385,v+.385,sea);
    lit(up(59.384,59.554,v-.557,v+.557,y+2.314).reverse(),'white');
  }
}

// The poles follow the arc in front of the glazing. Leave breaks on
// the two paths across the square. Moving exhibitions use different
// flags, so the small fabric panels here have their own colour scheme.
{
  const fabric=[claret,0x326e9b,0xdb692f,0x208882,0x684981,0xc73d46];
  for(const [group,centre]of [9.895,21.562,34.541].entries())for(let i=0;i<4;i++){
    const u=centre+2.653*(i-1.5),v=40.797+1.47*sin((u-5)*PI/34);
    const y=deck+9.327+(group===1?.749:0),k=4*group+i;
    // A stepped steel foot and a tapered mast with a brass cap.
    lathe(b,u,v,[[.176,deck-.052],[.176,deck+.137],[.111,deck+.168],
      [.079,deck+.462],[.042,y-.161],[.091,y-.116],[.091,y-.037],[.037,y]],
      [slate,silver,rim,silver,0xbf8743,0xdab56e,0xe8ce8a],{sides:7});
    flat(b,ellipse(u,v,.037,.037,7),y,0xe8ce8a);
    wall(rect(u-.176,u+.176,v-.176,v+.176),y);
    const phase=.49*group+.264*i;
    // The diagonal seam narrows towards the hoist. Give the free edge
    // more slack and reverse the same two triangles for the back.
    const corner=(t,j)=>{
      const w=[0,.637-.377*t,.718-.184*t,1][j];
      const wave=sin(8.286*t+phase-.587*w);
      return [u+.035+t*(1.978-.076*w)+.062*t*wave,
        y-.234-1.349*w-.218*t*t+.119*t*cos(6.754*t+phase-.86*w),
        v+t*(.354+.115*i)+(.141+.149*t)*wave*t];
    };
    const cloth=fabric[k%fabric.length];
    for(let a=0;a<6;a++)for(let j=0;j<3;j++){
      const A=corner(a/6,j),B=corner(a/6,j+1);
      const C=corner((a+1)/6,j+1),D=corner((a+1)/6,j);
      const c=j===1?pearl:cloth;
      quad([A,B,C,D],c);
      quad([A,D,C,B],c);
    }
  }
}
const plan=project([[-65.311,-50.818],[67.229,-50.818],[67.229,36.115],
  [57.682,36.115],[57.682,60.185],[-65.311,60.185]]);
await writeOffice({id,name,title:'GumiCo',gu:'경북 구미시 산동읍',x,z,ry,top,deck,
  dem:46.6,groundOffset:[-4,43,0],plan,coll,plat,viewColl,far,walls:far.map(()=>0),
  radius:133,treeRadius:26.781,
  excludeYards:true,preserveYardRows:true,groundsByOutline:true,
  ...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'GumiCo. Generated by scripts/gen-gumi-convention-center.mjs. OpenStreetMap contributors (ODbL), way 605375156. Estimated roof heights, facades and entrance levels. See audit/regional-landmarks/gumi-convention-center.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-28.733,-17.621,27.111,'전시장 서쪽'],[17.949,-18.164,30.441,'전시장 동쪽'],
  [-30.132,13.582,25.186,'홍보관'],[20.738,14.039,25.169,'로비'],
  [frontDoor,39.21,24.181,'정문'],[-40.634,37.191,24.167,'다목적실'],
  [30.761,39.622,23.183,'앞마당'],[49.624,sideDoor,19.391,'동문'],
  [-49.392,sideDoor,18.321,'서문'],[54.192,-27.271,17.817,'주차장'],
]);
