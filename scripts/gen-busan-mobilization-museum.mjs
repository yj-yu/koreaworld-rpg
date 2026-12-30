// National Memorial Museum of Forced Mobilization under Japanese
// Occupation, Busan. The operator's views and floor plans inform the
// composition. The heights, routes and finishes are estimates. No
// photograph, exhibit, artist's image or logo goes into the model.
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {addBlob,mulberry32} from './lib/heritage-park-kit.mjs';
import {prism,parapet,farBox,toWorld} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {memorialCourt,memorialPalette} from './lib/memorial-court.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=186542,z=270933,ry=2.78556,deck=3.21,skirt=-13,garden=30.48,top=36.33;
const facade=civicGlass({seed:468920841,base:[39,84,97],occupancy:.26,rough:.32,metal:.2});
const {b,lit,glass}=facade;
const rng=mulberry32(468920841);
const {zinc,coal,lead,brass,granite,ash,chalk,ivory,fog,pewter,silver,leaf,ink,basalt,slate,wood}=memorialPalette;
const {coll,plat,projected,face,beam,pole,wall,solid,elevation,court,along,surface,paving,rail,stair}
  =memorialCourt(facade,ry,skirt);
const viewColl=[];
// The exclusion follows the outside of the walls and paths in world
// axes so the parking grid cannot run under the stairs or the plaza.
// Leave the two neighbouring buildings beyond the narrow ends of the site.
const plan=[
  [-8.29,-54.55],[-8.62,-43.78],[-10.83,-36.57],[-9.46,-36.18],[-42.44,50.16],
  [-35.5,52.88],[-39.03,62.51],[-29.12,66.37],[-25.45,56.61],[-8.64,62.77],
  [-1.82,55.17],[4.45,38.32],[8.51,39.82],[23.86,-2.9],[27.81,-1.42],
  [44.5,-45.18],[47.1,-48.16],[52.27,-49.49],[62.19,-46.57],[64.72,-53.36],
  [56.42,-56.25],[48.32,-56.72],[45.06,-55.56],[38.88,-51.02],[45.29,-68.85],
  [37.55,-71.73],[30.88,-54.39],[29.99,-54.72],[30.36,-55.7],[2.01,-66.23],
  [0.59,-62.5],[-3.27,-62.06],[-6.47,-59.14]
];
const body=court.plan;
const left=-11.32,right=17.18,lip=58.42,soffit=15.43,boxRoof=34.23;
const front=elevation([0,lip],[1,lip]);
const limestone=[0xd8d7d2,0xd1d2d0,0xd3d2ce,0xd0cfcc,0xd7d7d2,0xd7d6d2,0xd4d5d3];
const stone=()=>limestone[Math.floor(rng()*limestone.length)];

// The high gallery stands clear of the glazed floor. The inset slot
// is open to the sky at the coping and crosses three shorter windows.
{
  const f=front,{block,tile,Q,P,word,screen}=f,L=left,R=right;
  const A=-3.91,B=-2.44,base=18.14;
  solid(body(L,R,33.61,lip-.86),soffit,boxRoof,granite,fog);
  wall(body(L,R,lip-.87,lip),boxRoof,soffit);
  for(const [l,r,y,h] of [[L,A,soffit,boxRoof],[B,R,soffit,boxRoof],[A,B,soffit,base]]){
    block(l,r,y,h,-.86,0,granite);
  }
  block(A+.08,B-.08,base,boxRoof-.32,-.86,-.71,lead);
  for(const y of [18.53,24.31,29.42]){
    screen(A+.09,B-.09,y,y+3.93,-.64,2,2,12,7);
    block(A,B,y-.17,y,-.7,-.14,ash);
    tile(A,B,y-.14,y-.053,-.106,chalk);
    if(y<29)block(A,B,y+3.95,y+4.43,-.7,-.19,ivory);
  }
  // Mineral panels are cut at the slot. The changes of tone are
  // small, so the thin cast shadow under the letters remains visible.
  const courses=14;
  for(const [l,r,num] of [[L,A,6],[A,B,1],[B,R,16]]){
    for(let i=0;i<num;i++){
      const a=l+(r-l)*i/num,d=a+(r-l)/num;
      for(let j=0;j<(l===A?2:courses);j++){
        const y=soffit+j*(boxRoof-soffit)/courses;
        const h=l===A&&j===1?base:y+(boxRoof-soffit)/courses;
        tile(a+.014,d-.014,y+.018,h-.018,.02,stone());
      }
    }
  }
  for(const [l,r] of [[L,A],[B,R]]){
    block(l-.031,r+.031,boxRoof-.13,boxRoof+.076,-.48,.078,silver);
    tile(l,r,soffit,soffit+.052,.036,ash);
  }
  // The shallow stepped incisions are an original arrangement,
  // interrupted by a pair of long narrow banks of dark glazing.
  function groove(x,y,X,Y,w,col,d){
    const D=Math.hypot(X-x,Y-y),u=w*(Y-y)/D*.5,v=w*(x-X)/D*.5;
    face([P(x+u,y+v,d),P(X+u,Y+v,d),P(X-u,Y-v,d),P(x-u,y-v,d)],col);
  }
  for(const line of [
    [[-10.9,31.88],[-10,31.88],[-10,32.97],[-6.11,32.97],[-6.11,33.65],[-4.31,33.65]],
    [[-9,22.11],[-9,25.28],[-8.61,25.28],[-8.61,26.41],[-6.34,26.41],[-6.34,25.74],[-5.71,25.74]],
    [[-1.87,27.91],[-.31,27.91],[-.31,28.67],[1.33,28.67],[1.33,29.32],[3.1,29.32],[3.1,30.11]],
    [[-1.08,25.11],[.34,25.11],[.34,24.15],[1.98,24.15],[1.98,23.33],[4.03,23.33],[4.03,24.54],[6.19,24.54],[6.19,25.7],[6.89,25.7],[6.89,26.41],[11.03,26.41],[11.03,27.71],[12.98,27.71],[12.98,28.64],[15.64,28.64]],
    [[-1.79,18.54],[-.64,18.54],[-.64,20.64],[2.92,20.64],[2.92,19.72],[4.84,19.72],[4.84,18.41],[5.84,18.41],[5.84,16.7],[10.55,16.7],[10.55,17.9],[12.81,17.9],[12.81,18.77],[15.93,18.77]],
  ]){
    for(let i=1;i<line.length;i++){
      groove(...line[i-1],...line[i],.089,ash,.063);
      const [u,y]=line[i];
      for(let j=0;j<7;j++){
        const t=u+(.16*j-.56)*.71,h=y+.16*Math.floor((rng()-.5)*9);
        tile(t,t+.085,h,h+.085,i%2?.087:.103,rng()>.35?ash:pewter);
      }
    }
  }
  for(const [l,r,y,h,n] of [[1.29,5.92,22.95,23.97,7],[13.61,16.43,22.71,23.09,4],
    [-8.43,-7.79,18.37,18.78,1],[-8.43,-7.79,22.7,23.06,1],[-8.43,-7.79,27.71,28.13,1]]){
    tile(l-.11,r+.1,y-.046,h+.104,.083,coal);
    screen(l,r,y,h,.093,n,1,n,11);
    block(l-.07,r+.07,y-.11,y-.025,.04,.27,silver);
  }
  groove(12.07,34.12,16.76,22.84,.086,pewter,.152);
  groove(-2.08,15.59,16.76,22.84,.079,pewter,.163);
  word('일제강제동원역사관',8.57,30.98,.139,1.607,slate,.079,.149);
  word('일제강제동원역사관',8.45,31.12,.29,1.607,ivory,.079,.113,true);
  // Skylight, flashing and equipment covers set back from the lip.
  const roof=body(L+.07,R-.07,33.71,lip-1.32);
  parapet(b,roof,boxRoof,.69,fog,{t:.26,copeHex:silver});
  for(const [u,d] of [[-9.45,-4.74],[-1.68,15.09]]){
    block(u,d,boxRoof,34.43,-17.97,-4.66,chalk);
    for(let i=0;i<9;i++){
      const a=-17.89+1.456*i;
      // The covers and their plinth share the front elevation's
      // origin. Use a folded edge where the metal meets the plinth.
      block(u+.25,d-.25,34.428,34.46,a,a+1.31,silver);
      const panels=Math.ceil((d-u-.5)/1.92);
      for(let j=1;j<panels;j++){
        const t=u+.25+(d-u-.5)*j/panels;
        face([P(t,34.466,a+1.31),P(t+.036,34.466,a+1.31),P(t+.036,34.466,a),P(t,34.466,a)],pewter);
      }
    }
  }
  surface(court,L,R,33.62,lip,boxRoof);
}

// The canopy over the entrance is separate from the long glazed
// ribbon above the forecourt. Keep the clear space between the piers.
{
  const {block,tile,screen,word,plan,Q,P}=court;
  solid(plan(-9.71,18.17,31.4,49.95),skirt,11.45,slate);
  viewColl.push(coll.length);
  solid(plan(4.5,18.16,49.92,55.13),skirt,8.59,ink);
  solid(plan(-11.06,16.62,29.43,40.77),11.22,soffit,granite);
  solid(plan(-2.07,14.59,40.77,55.71),11.61,soffit,coal);
  for(const [u,w,d] of [[-5.21,1.47,55.51],[-.68,1.25,55.51],[-5.21,1.47,51.45],[-.68,1.25,51.45]]){
    solid(plan(u-w/2,u+w/2,d-1.04,d+1.04),deck-.13,soffit+.018,fog);
    for(const y of [deck,7.42,11.47,15.22])block(u-w/2-.035,u+w/2+.035,y,y+.084,d-1.066,d+1.066,y===deck?slate:silver);
    tile(u-w/2+.087,u-w/2+.171,deck+.17,15.34,d+1.061,ash);
  }
  for(const [l,r] of [[-9.64,-6.03],[-4.49,-1.52],[-.12,4.64],[4.66,17.98]]){
    tile(l,r,3.08,11.3,49.99,granite);
    for(let j=0;j<6;j++){
      const y=3.21+j*1.33;
      tile(l,r,y,y+.026,50.028,pewter);
    }
  }
  screen(.12,4.41,3.34,7.75,50.07,4,2,14,11);
  screen(-2.02,14.54,11.71,15.38,55.75,15,2,7,24);
  for(let i=0;i<15;i++){
    const a=-2.04+i*1.104;
    lit(Q(a+.06,a+1.052,12.04,13.44,55.825),i%3===1?'sky':'frost');
  }
  for(const [u,s] of [[-2.07,-1],[14.59,1]]){
    const g=elevation([u,s===1?55.71:40.77],[u,s===1?40.77:55.71]);
    g.screen(0,g.L,11.68,15.39,.057,13,2,18,12);
  }
  block(-2.2,14.71,11.42,11.64,40.69,55.88,zinc);
  tile(-2.18,14.69,11.49,11.61,55.91,silver);
  for(let i=0;i<7;i++){
    const u=-1.58+2.58*i;
    block(u,u+.122,11.09,11.43,50.01,55.73,pewter);
    lit([[u,11.076,54.99],[u+.122,11.076,54.99],[u+.122,11.076,53.24],[u,11.076,53.24]].reverse(),'warm');
  }
  block(4.36,18.32,8.59,8.99,49.83,55.37,ivory);
  tile(4.36,18.32,8.52,8.63,55.39,pewter);
  screen(4.54,18.1,3.3,8.47,55.19,14,2,33,3);
  const side=elevation([18.16,55.12],[18.16,49.95]);
  side.screen(.033,side.L,3.37,8.49,.047,5,2,22,8);
  // Dark stone plinth and the sheltered double doors under the strip.
  for(let i=0;i<14;i++){
    const u=4.57+i*.963;
    if(i>=1&&i<=4)continue;
    lit(Q(u+.063,u+.921,3.36,5.95,55.271),i%3?'lobby':'frost');
    tile(u+.013,u+.946,3.25,3.61,55.32,zinc);
  }
  const pane=facade.entrance({left:300,top:74,leaves:4,slot:1,glow:.83});
  viewColl.push(coll.length);
  wall(plan(5.513,9.42,55.13,55.38),6.13,3.24);
  for(let i=0;i<4;i++){
    const u=5.529+i*.968;
    pane(Q(u+.025,u+.943,3.28,6.12,55.29),i);
    tile(u-.016,u+.024,3.24,6.13,55.354,silver);
    tile(u+.014,u+.971,4.41,4.48,55.38,silver);
    if(i===1||i===2){
      const x=u+(i===1?.823:.139);
      beam(P(x,3.85,55.434),P(x,4.94,55.434),.034,silver);
      for(const y of [3.972,4.824])beam(P(x,y,55.278),P(x,y,55.434),.026,pewter);
      viewColl.push(coll.length);
      wall(plan(x-.034,x+.034,55.29,55.468),4.94,3.85);
    }
  }
  tile(9.385,9.425,3.24,6.13,55.354,silver);
  word('역사관',7.47,6.51,55.36,.48,ivory,.22,.105,true);
  for(const y of [5.83,6.06])block(4.71,10.14,y,y+.085,55.24,57.56,y>6?silver:zinc);
  for(let i=0;i<6;i++)block(4.78+.99*i,4.871+.99*i,5.89,6.11,55.27,57.48,lead);
  for(const x of [5.15,9.71]){
    beam(P(x,6.12,57.42),P(x,7.16,55.27),.035,pewter);
    lit([[x-.2,5.817,56.94],[x+.2,5.817,56.94],[x+.2,5.817,56.68],[x-.2,5.817,56.68]].reverse(),'warm');
  }
  wall(plan(4.71,10.14,55.24,57.56),6.14,5.82);
}

// Long walls follow the ridge. Moving downhill reveals a greater
// depth of the grey base below the pale exhibition floors.
{
  const base=body(-10.76,17.74,-52.91,33.61);
  solid(base,skirt,garden,ash,granite);
  solid(body(-8.64,16.23,32.71,43.43),skirt,10.05,ash);
  const sides=[
    elevation([-10.76,-52.91],[-10.76,33.61]),
    elevation([17.74,33.61],[17.74,-52.91]),
    elevation([17.74,-52.91],[-10.76,-52.91]),
  ];
  for(const [i,f] of sides.entries()){
    const {L,tile,screen,block}=f,n=i===2?9:24;
    for(let k=0;k<n;k++){
      const u=L*k/n,d=L*(k+1)/n;
      tile(u+.022,d-.022,-1,16.44,.039,k%3===2?slate:basalt);
      for(let j=0;j<3;j++){
        const h=16.51+j*4.649;
        tile(u+.024,d-.024,h,h+4.586,.048,stone());
        if((i<2&&(k<3||k>19||k===7||k===12))||(i===2&&k%4===1)){
          const l=u+.42,r=(i===2||k===7)?d-.4:l+.81;
          tile(l-.082,r+.086,h+.91,h+3.26,.069,zinc);
          screen(l,r,h+1.03,h+3.19,.102,r-l>2?3:1,1,k,5+2*j);
          tile(l-.067,r+.08,h+.82,h+.94,.154,silver);
        }
      }
      if(k%3===0)tile(u+.13,u+.22,16.54,30.38,.104,pewter);
    }
    block(.026,L-.026,16.33,16.47,-.15,.24,pewter);
    for(const y of [6.64,11.28,20.98,25.71,30.31])tile(0,L,y,y+.106,.058,zinc);
  }
  for(const f of [elevation([left,33.61],[left,lip]),elevation([right,lip],[right,33.61])]){
    const {L,tile,screen}=f;
    for(let i=0;i<12;i++){
      const l=L*i/12,r=L*(i+1)/12;
      for(let j=0;j<7;j++){
        const y=soffit+j*2.685;
        tile(l+.019,r-.019,y+.018,y+2.659,.047,stone());
      }
      if(i===3||i===9)for(const y of [18.19,23.94,29.17])
        screen(l+.18,r-.19,y,y+2.94,.101,2,1,i,14);
    }
    for(const y of [17.42,25.316,33.98])tile(0,L,y,y+.16,.082,ash);
  }
  const back=elevation([right,33.61],[left,33.61]);
  back.screen(2.73,back.L-1.93,30.79,33.49,.107,16,1,17,9);
  for(const f of [elevation([-9.71,33.61],[-9.71,49.95]),elevation([18.17,49.95],[18.17,33.61])]){
    f.screen(.18,f.L-.18,7.91,10.68,.05,12,2,14,21);
    f.block(-.024,f.L+.024,11.32,11.47,-.27,.15,pewter);
    for(let i=0;i<12;i++)f.tile(1.357*i+.12,1.357*i+.193,1.74,7.79,.08,ash);
  }
}

// Use short amber inserts at the two ends of a flight. The recessed
// lights on the landing face the walking line from within the rails.
function memorialStair(l,r,v,V,y,Y,n,k,gap){
  stair(l,r,v,V,y,Y,n,k,gap);
  const depth=(v-V-gap*(n-1))/n,pitch=depth/k,rise=(Y-y)/(n*k);
  for(let i=0;i<n;i++){
    const a=v-i*(depth+gap),base=y+i*k*rise;
    for(const u of [l+.62,r-.62])for(const j of [0,k-1]){
      const h=base+(j+.5)*rise;
      lit(court.Q(u-.229,u+.229,h-.034,h-.006,a-j*pitch+.017),'amber');
    }
    if(i===n-1)continue;
    const z=a-depth-gap*.5,h=base+k*rise;
    for(const [u,side] of [[l,1],[r,-1]]){
      const g=elevation([u,z+side*.35],[u,z-side*.35]);
      g.block(0,.7,h+.067,h+.271,.193,.241,lead);
      lit(g.Q(.078,.622,h+.14,h+.23,.249),'warm');
    }
  }
}

// The foot meets the sloping path, including the lower quality
// terrain. The small entrance court ties both flights together.
paving(court,-17.83,-10.81,78.38,79.7,-7.59,slate,0,-.613);
memorialStair(-17.83,-10.81,78.38,59.19,-7.59,deck,3,20,.91);
paving(court,-21.62,18.58,55.23,59.19,deck,granite);
paving(court,-21.62,-17.83,59.19,61.12,deck,granite);
paving(court,-10.81,18.58,59.19,61.12,deck,granite);
paving(court,-11.69,4.5,49.91,55.23,deck,granite);
paving(court,4.5,18.58,55.13,55.23,deck,granite);
for(const [l,r] of [[-21.59,-17.83],[-10.81,18.47]]){
  rail(court,l,r,60.99,deck,deck,{foot:.22});
}
for(const u of [-21.49,18.47])rail(along,-60.91,-55.23,u,deck,deck,{foot:.24});
for(const u of [-17.83,-10.81])rail(along,-60.99,-59.27,u,deck,deck,{foot:.22});
memorialStair(-20.53,-12.19,55.23,-18.66,deck,garden,10,16,1.45);

// The ridge garden is level with the last landing. Keep the whole
// route to its central court clear of rails and planting.
paving(court,-21.24,-10.76,-25.93,-18.66,garden,granite);
paving(court,-21.24,-10.76,-33.74,-25.93,garden,leaf);
surface(court,-10.76,17.74,-52.91,33.61,garden);
for(const [u,v,h] of [[17.59,-52.91,33.55],[-10.61,-52.91,-33.74],[-10.61,-18.66,33.59],[-21.04,-33.74,-18.74]]){
  rail(along,-h,-v,u,garden,garden,{foot:.39});
}
rail(court,-10.62,17.59,-52.77,garden,garden,{foot:.39});
rail(court,-21.04,-10.6,-33.54,garden,garden,{foot:.39});

// The operator lists a 5.7 m monument on the seventh floor. Two
// plain tapered piers mark that place here. No figures or decoration
// from the work on site are reproduced.
{
  const {block,plan,P}=court;
  const y=garden;
  block(-1.11,10.4,y,y+.039,-44.98,-34.04,slate);
  block(-.81,10.1,y+.039,y+.052,-44.68,-34.34,ash);
  block(1.76,7.44,y+.052,y+.15,-42.86,-38.36,ink);
  wall(plan(1.76,7.44,-42.86,-38.36),y+.15,y);
  surface(court,1.76,7.44,-42.86,-38.36,y+.15);
  for(const s of [-1,1]){
    const u=4.6+s*.78;
    const courses=[[0,.702,1.37],[.87,.67,1.13],[2.04,.533,.76],[5.37,.381,.565],[5.7,.312,.483]];
    const section=([h,w,d])=>plan(u-w,u+w,-40.61-d,-40.61+d).map(([x,z])=>P(x,y+.15+h,z));
    for(let i=1;i<courses.length;i++){
      const a=section(courses[i-1]),d=section(courses[i]);
      for(let k=0;k<4;k++){
        const j=(k+1)%4;
        face([a[j],a[k],d[k],d[j]],k===2?0x31343a:k===s+1?0x403f40:0x23282e);
      }
      if(i===courses.length-1)face(d.reverse(),pewter);
    }
    wall(plan(u-.7,u+.7,-41.96,-39.25),top,y+.15);
    const a=u-.63,r=u+.63;
    lit([P(a,y+.163,-38.73),P(r,y+.163,-38.73),P(r,y+.163,-38.87),P(a,y+.163,-38.87)],'warm');
  }
  for(let i=0;i<7;i++){
    const z=-49.09;
    const u=-6.87+i*2.94;
    solid(plan(u,u+2.9,z-.29,z+.29),y,32.21,lead,ash);
    block(u+.087,u+2.81,30.73,32.04,z+.29,z+.378,ink);
    for(let j=0;j<5;j++)court.tile(u+.29,u+2.61,31.011+.16*j,31.028+.16*j,z+.412,basalt);
  }
  for(let j=0;j<26;j++){
    const v=j*3.19-49.63;
    if(v<-34.1)continue;
    face([P(-10.48,y+.016,v+.039),P(17.35,y+.016,v+.039),P(17.35,y+.016,v),P(-10.48,y+.016,v)],pewter);
  }
}

function bed(l,r,a,d,n){
  const y=garden;
  solid(body(l,r,a,d),y,y+.43,basalt,granite);
  prism(b,body(l+.14,r-.14,a+.14,d-.14),y+.432,y+.49,leaf);
  const u=(l+r)*.5;
  for(let j=0;j<n;j++){
    const v=a+(d-a)*(j+.5)/n,H=y+.98+rng()*.63;
    pole(u,v,y+.45,H+.72,.133,.08,wood,7);
    const radius=Math.min(.76*(r-l),.735*(d-a)/n,1.83);
    for(let k=0;k<3;k++){
      addBlob(b,{x:u+radius*(k-1)*.45,y:H+(k===1?1.43:.77),z:v+(k-1)*.61,
        rx:radius*.729,ry:radius*(.79+rng()*.41),rz:radius*.89,seed:Math.floor(73545*rng()),
        jit:.24,sub:0,hex:[0x536a3e,0x707d43,0x405936][k]});
    }
  }
}
bed(-9.69,-6.97,-46.23,-28.17,4);
bed(13.57,16.81,-46.12,-26.31,4);
bed(-19.56,-12.06,-32.49,-27.04,2);
bed(-9.59,-7.31,-15.17,25.91,7);
bed(14.18,16.54,-14.31,25.91,6);

// Low hoods keep the light below the benches. The lenses are set
// into the planter faces, away from the walking surfaces.
{
  function lamp(f,u){
    f.tile(u-.38,u+.38,garden+.087,garden+.256,.008,ink);
    f.block(u-.406,u+.406,garden+.252,garden+.289,-.021,.066,basalt);
    lit(f.Q(u-.291,u+.291,garden+.146,garden+.207,.016),'warm');
  }
  const west=elevation([-7.31,0],[-7.31,-1]);
  const east=elevation([14.18,0],[14.18,1]);
  const leftBed=elevation([-6.97,0],[-6.97,-1]);
  const rightBed=elevation([13.57,0],[13.57,1]);
  const head=elevation([0,-27.04],[1,-27.04]);
  for(let i=0;i<6;i++){
    const v=-12.1+i*7.06;
    lamp(west,-v);
    lamp(east,v);
  }
  for(const v of [-30.56,-36.73,-43.44]){
    lamp(leftBed,-v);
    lamp(rightBed,v);
  }
  for(const u of [-18.36,-13.26])lamp(head,u);
}

// A short strip of tactile paving repeats the marking at the lower
// door. Flush bronze studs carry the turn across the top landing.
{
  const {P}=court;
  const strip=(u,r,v,d,y)=>[P(u,y,d),P(r,y,d),P(r,y,v),P(u,y,v)];
  const l=-19.96,step=.3,v=-19.53;
  for(let i=0;i<24;i++){
    const a=l+step*i;
    face(strip(a,a+.292,v,v+.294,garden+.009),i%2?brass:0xc1974e);
    for(const z of [v+.064,v+.194])for(const u of [a+.062,a+.191]){
      face(strip(u,u+.045,z,z+.045,garden+.016),0xe2c790);
    }
  }
  for(const z of [-24.11,-20.92]){
    face(strip(-20.87,-10.48,z,z+.039,garden+.016),pewter);
  }
  for(let i=0;i<10;i++){
    const u=-19.87+2.22*i;
    face(strip(u-.171,u+.171,-23.53,-23.334,garden+.011),lead);
    lit(strip(u-.112,u+.112,-23.482,-23.382,garden+.018),'amber');
  }
}

// Skylight and shaded walk along the length of the court.
{
  const {P,block}=court;
  const g=garden;
  solid(body(-1.84,8.81,-13.67,22.13),g,g+.87,ash,lead);
  for(let j=0;j<22;j++){
    const a=22.07-1.62*j,d=a-1.57;
    for(const [l,r,y,h] of [[-1.71,3.41,g+.96,g+2.451],[3.41,8.71,g+2.451,g+.96]]){
      glass([P(l,y,a),P(r,h,a),P(r,h,d),P(l,y,d)],4,1,3+j,2);
      beam(P(l,y,a),P(r,h,a),.056,silver);
    }
  }
  beam(P(3.41,g+2.451,-13.51),P(3.41,g+2.451,22.09),.084,pewter);
  for(const [v,rev] of [[22.07,false],[-13.52,true]]){
    const tr=[P(-1.71,g+.97,v),P(8.71,g+.97,v),P(3.41,g+2.451,v)];
    b.pushTri(0,...(rev?tr.reverse():tr),zinc);
  }
  const f=elevation([right,33.61],[left,33.61]);
  f.block(7.37,16.32,33.32,33.62,.027,2.61,pewter);
  f.screen(8.81,15.14,30.51,33.41,.226,6,1,12,3);
  for(const u of [9.42,14.27]){
    f.block(u,u+.14,g,33.52,2.31,2.45,silver);
    wall(f.plan(u,u+.14,2.31,2.45),33.61,g);
  }
  for(const v of [-24.87,-16.5,24.18,28.61]){
    const l=v<0?13.36:-4.68,r=l+3.51;
    for(const u of [l+.19,r-.42])block(u,u+.18,g,g+.39,v,v+.61,slate);
    for(let i=0;i<5;i++)block(l,r,g+.397,g+.51,v+.13*i,v+.13*i+.11,wood);
    wall(body(l,r,v,v+.63),g+.52,g);
  }
}

// Two curving stone terraces frame the forecourt. Carry the same
// curves through the courses of stone and the planting above them.
{
  function terrace(points,width,trees){
    const at=(i,d,h=0)=>{
      const [u,v,y,U,V]=points[i];
      return [u+U*d,y+h,v+V*d];
    };
    for(let i=1;i<points.length;i++){
      const j=i-1;
      const plan=[at(j,0),at(i,0),at(i,width),at(j,width)].map(([u,y,v])=>[u,v]);
      const y=Math.max(points[i][2],points[j][2]);
      wall(plan,y+.18);
      for(let k=0;k<4;k++){
        if((k===3&&j!==0)||(k===1&&i!==points.length-1))continue;
        const l=(k+1)%4;
        const end=t=>at(t===1||t===2?i:j,t>1?width:0);
        const bottom=t=>[plan[t][0],skirt,plan[t][1]];
        face([bottom(k),bottom(l),end(l),end(k)],i%3?basalt:slate);
      }
      face([at(j,0),at(i,0),at(i,width),at(j,width)],leaf);
      for(const t of [0,width-.14]){
        face([at(j,t,.022),at(i,t,.022),at(i,t+.14,.022),at(j,t+.14,.022)],granite);
      }
      for(const h of [0,-.54,-1.08,-1.62,-2.16,-2.7]){
        const d=h===0?.124:.037;
        face([at(j,-.034,h-d),at(i,-.034,h-d),at(i,-.034,h),at(j,-.034,h)],h===0?granite:lead);
      }
      if(i%2===1&&trees){
        const [x,y,z]=at(i,width*.54);
        addBlob(b,{x,y:y+.357,z,rx:.898,ry:.657,rz:.91,seed:7388+i,jit:.34,sub:0,
          hex:i%4===1?0x7c873f:0x486136});
      }
    }
    for(let i=0;i<points.length;i++){
      beam(at(i,.14,.01),at(i,.14,.941),.046,zinc);
      if(i)for(const y of [.48,.94])beam(at(i-1,.14,y),at(i,.14,y),y>.5?.044:.022,ink);
    }
  }
  const edge=[[-41.44,69.21,5.31,0,-1],[-37.4,69.27,5.01,0,-1],
    [-33.71,69.01,4.73,-.13,-1],[-30.41,68.33,4.48,-.35,-.97],
    [-27.54,67.08,4.13,-.61,-.87],[-25.5,65.47,3.91,-.79,-.68],
    [-23.92,63.44,3.74,-.91,-.469],[-22.76,61.09,3.59,-.99,-.187],
    [-22.11,58.43,3.54,-1,-.146],[-21.88,55.62,3.74,-1,-.11],
    [-21.81,52.64,4.58,-1,-.061],[-21.81,49.1,5.87,-1,0],
    [-21.81,45.91,7.16,-1,0]];
  terrace(edge,3.24,true);
  terrace(edge.slice(0,9).map(([x,z,y,u,v])=>[x-u*2.76,z-v*2.76,y-2.18,u,v]),2.72,false);
  terrace([[18.59,58.46,3.42,0,-1],[20.63,58.31,3.58,-.09,-1],
    [22.51,57.69,3.81,-.33,-.94],[24.27,56.57,4.12,-.53,-.81],
    [25.52,54.87,4.39,-.88,-.45],[26.07,53.07,4.57,-.96,-.26],
    [26.26,50.71,4.91,-1,-.04],[26.17,48.34,5.32,-1,.02],
    [25.68,46.66,5.76,-1,.18],[24.65,44.16,6.39,-.97,.22],
    [23.31,41.12,7.12,-.94,.34],[22.72,38.11,8.21,-.97,.29],
    [22.38,34.27,9.86,-1,.18],[22.29,31.17,10.82,-1,.08]],2.74,true);
  // Staggered buried joints on the retaining faces below the plaza.
  const {block,tile,plan}=court;
  for(const [l,r,n] of [[-21.62,-18.07,2],[-10.57,18.58,14]]){
    for(let i=0;i<n;i++){
      const a=l+i*(r-l)/n,d=a+(r-l)/n;
      tile(a,d,-4.03,deck-.026,61.138,slate);
      for(let j=0;j<10;j++){
        const y=deck-.17-.698*j;
        tile(a+.029,d-.026,y-.661,y,61.18,[0x58565b,0x4e4f54,0x484b52,0x5e5a5b][(i*3+j)%4]);
      }
    }
    block(l-.032,r+.032,deck-.16,deck,61.11,61.28,granite);
  }
  // Pale bands along the upper flight. Use a continuous dark backing
  // through the reveals, with windows facing the steps.
  solid(plan(-24.95,-21.32,11.65,44.39),skirt,17.39,ink,fog);
  for(const f of [elevation([-21.32,44.39],[-21.32,11.65]),elevation([-24.95,44.39],[-21.32,44.39]),
    elevation([-24.95,11.65],[-24.95,44.39])]){
    for(const [y,h] of [[7.44,10.59],[11.06,13.78],[14.12,17.38]]){
      f.block(0,f.L,y,h,0,.13,fog);
      f.tile(0,f.L,h-.091,h,.169,silver);
    }
    if(f.L>26)for(const y of [10.63,13.81])
      f.screen(.06,f.L-.06,y,y+.284,.025,16,1,4,7);
  }
  for(const [x,z] of [[-20.13,60.43],[-9.14,60.43],[2.81,60.43],[16.77,60.43]]){
    pole(x,z,deck,6.26,.085,.054,ink);
    pole(x,z,6.27,6.38,.269,.18,zinc);
    lit([[x-.17,6.246,z+.12],[x+.17,6.246,z+.12],[x+.17,6.246,z-.12],[x-.17,6.246,z-.12]].reverse(),'warm');
    wall(plan(x-.09,x+.09,z-.09,z+.09),6.34,deck);
  }
}

// Joints, channels and guiding strips also mark where the upper
// stair meets the front walk. Keep the lines clear of the jambs.
{
  const {P,block}=court,y=deck;
  const cut=(l,r,a,d,k,dy=.004)=>{
    face([P(l,y+dy,d),P(r,y+dy,d),P(r,y+dy,a),P(l,y+dy,a)],k);
  };
  for(let i=0;i<35;i++){
    const l=-21.28+i*1.157;
    cut(l,l+.021,55.29,l< -17.83||l> -10.81?60.86:59.17,ash);
  }
  for(let j=0;j<5;j++){
    const a=55.71+j*.82;
    cut(-21.58,18.46,a,a+.019,ash);
  }
  for(const [l,r] of [[-19.88,-12.81],[-17.21,-11.49],[5.47,9.48]]){
    const a=l< -18?55.61:l<0?58.42:55.83;
    cut(l,r,a,a+.303,0xc49946,.009);
    for(let u=l+.05;u<r-.02;u+=.224){
      cut(u,u+.021,a,a+.303,brass,.012);
      for(const dz of [.068,.213])cut(u+.061,u+.112,a+dz,a+dz+.044,0xdbc17a,.016);
    }
  }
  for(const x of [-11.05,4.18,10.74]){
    cut(x,x+.188,55.28,60.72,slate,.008);
    for(let i=0;i<27;i++){
      const z=55.32+i*.199;
      cut(x+.021,x+.161,z,z+.064,zinc,.014);
    }
  }
  // The exposed return of the vestibule faces the row of pilotis.
  const west=elevation([4.5,50],[4.5,55.13]);
  west.screen(.03,5.07,y+.15,8.51,.052,5,2,23,19);
  for(let i=0;i<5;i++){
    const l=i*1.008+.072;
    lit(west.Q(l+.024,l+.912,y+.31,y+2.58,.139),i%2?'lobby':'frost');
    west.tile(l,l+.918,y+.17,y+.39,.182,lead);
  }
  west.block(-.06,5.21,8.45,8.76,.184,.261,ivory);
  for(const u of [5,8.5,12,15.5]){
    block(u,u+.092,8.995,9.213,50.04,55.17,pewter);
    block(u-.073,u+.157,9.21,9.29,50.04,55.17,silver);
  }
  for(let j=0;j<9;j++){
    const v=-31.96+j*1.46;
    court.tile(-21.18,-10.8,garden-1.04-j*1.14,garden-.991-j*1.14,-18.633,slate);
    const side=elevation([-21.24,v],[-21.24,v+1.391]);
    side.tile(0,1.38,garden-9.82,garden-.16,.043,stone());
  }
}
function mass(l,r,a,d,y,h,col){
  return farBox((l+r)/2,(a+d)/2,r-l,d-a,y,h-y,col,ry);
}
const far=[
  mass(left,right,33.61,lip,soffit,boxRoof,'#d4d5d3'),
  mass(-7.67,14.14,34.51,55.71,11.88,soffit,'#819ca7'),
  mass(-9.44,18.24,28,52.61,skirt,11.88,'#727a80'),
  mass(-10.76,17.74,-52.91,33.64,skirt,garden,'#cbc9c3'),
  mass(-19.6,-11.55,-20.1,23.75,skirt,24.83,'#74747a'),
  mass(3.33,5.93,-41.79,-39.12,garden,top,'#343b43'),
  mass(-21.62,18.58,52.61,61.12,skirt,deck,'#bcb7b1'),
];
const name='국립일제강제동원역사관';
// Leave 8 cm below the lights for the camera to rise over the walker.
// The glass and plinth extend past both sides of the sliding leaves.
const viewWalls=[[4.71,10.14,55.24,57.56,5.74,6.14],[4.54,18.1,55.12,55.32,3.25,8.49]];
await writeOffice({id:'busan-mobilization-museum',name,
  title:'National Memorial Museum of Forced Mobilization under Japanese Occupation',
  gu:'부산 남구',x,z,ry,top,deck,dem:70.98,groundOffset:[19,-53,0],
  treeOffset:toWorld(-1,9,ry),treeRadius:30.2,plan,excludeYards:true,preserveYardRows:true,coll,plat,viewColl,viewWalls,far,walls:far.map(()=>0),radius:99,
  ...facade,shareVertices:true,repeatedPixels:true,glassShadow:true,
  notes:'Original suspended gallery, stone outer skin, stairs and remembrance garden built by scripts/gen-busan-mobilization-museum.mjs. OpenStreetMap contributors, ODbL, way 468920841. Approximate facade, heights and outdoor paths. See audit/regional-landmarks/busan-mobilization-museum.md.'});

// Follow the wings and paths down the slope. Extending the central
// clearing to the foot of the stairs would remove the hillside trees.
clearLandmarkTrees({name,x,z,ry},[
  [1,-29,27.2,'전시관 뒤'],
  [3.55,-43,22.2,'전시관 끝'],
  [-1,-13,25,'전시관 옆'],
  [-2,41,33,'추모마당'],
  [4,47,28.3,'정문 옆'],
  [-14.65,76.32,9.34,'진입 계단 아래'],
  [-14.3,66.8,10.6,'진입 계단 위'],
  [-35.6,68.1,11.2,'석축 바깥쪽'],
  [-26.4,64,11.2,'석축 안쪽'],
]);
