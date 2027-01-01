// Jeju Museum of Art, Yeon-dong. The arrival is from the west.
// OSM way 169639454 (OpenStreetMap contributors, ODbL) includes the
// pond portico. The older 14 point survey shows the recesses behind it.
// Neither outline alone describes the bridge, glass shop and forecourt.
import {BUCKET,addBox,addStrut,addBlob,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,letters,outward,parapet,prism,rect,rib,toWorld,wallFrame} from './lib/modern-kit.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const name='제주도립미술관',x=-43087,z=456444,ry=-1.7634;
const door=-7.09,entry=26.08,step=2.77,water=step-.104,bed=step-.164;
const deck=step+6.24,upper=step+12.43,top=step+15.86,base=-13.2;
const beam=47.98,bay=6.82,posts=[-2.5,-1.5,-.5,.5,1.5].map(i=>door+i*bay);
const south=24.23,north=-33.59,left=door-2.781,right=door+2.781;
const facade=civicGlass({seed:169639454,base:[53,87,100],rough:.189,metal:.18,occupancy:.33});
const {b,uv,day,night,glass,lit,entrance}=facade;
const {plat,project,plane,grade}=civicGrade(b,ry);
const plan=project([
  [-36.68,-9.86],[-19.83,-10.45],[-19.83,-51.96],[34.01,-52.32],[34.31,-7.14],
  [38.81,-5.57],[38.81,95.28],[-31.58,95.28],[-31.58,72.61],[-52.24,72.61],
  [-52.24,-4.81],[-36.68,-4.81]
]);
const coll=[],viewWalls=[],viewColl=[];
const rng=mulberry32(169639454);
const pale=0xd9ccba,wall=0xd2c5b7,honey=0xc0a993,dust=0xb0a398,sand=0xbdb6a6;
const joint=0x918577,sun=0xe6dec9,bone=0xdad7cf,slate=0x62656b,stone=0x8f8c87;
const basalt=0x48484a,iron=0x26353e,ink=0x242b31,deep=0x1d3038,metal=0x69797e;
const silver=0xaabad0,steel=0x657781,glassEdge=0x648b90,moss=0x728849,green=0x809655;
const box=(...a)=>addBox(b,...a),rod=(a,d,r,c)=>addStrut(b,a,d,r,c);
const face=(pts,c)=>b.pushQuad(0,...pts,c);
const front=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
const back=(a,d,y,h,v)=>front(d,a,y,h,v);
const flank=(a,d,y,h,u)=>[[u,y,d],[u,y,a],[u,h,a],[u,h,d]];
const level=(a,d,p,q,y)=>[[a,y,q],[d,y,q],[d,y,p],[a,y,p]];
const tile=(a,d,p,q,y,c)=>face(level(a,d,p,q,y),c);
function solid(P,h,low){
  viewColl.push(coll.length);
  coll.push({pts:outward(P),h,low});
}
function block(a,d,p,q,y,h,c,r=c){
  const P=rect(a,d,p,q);
  prism(b,P,y,h,c,{roofHex:r,bottom:y>0});
  solid(P,h,y>0?y:undefined);
}

function paving(a,d,p,q,y,c){
  plane(rect(a,d,p,q),y);
  tile(a,d,p,q,y,c);
}
// The stone bridge has no guard rails in the site photographs. Its
// bed continues 16.4 cm below the top, with a 6 cm layer of water.
// Keep a shallow step on either edge instead of a drop into the hill.
const shore=58.93,border=60.12,lip=43.37;
paving(north,south,11.64,lip,step,sand);
paving(left,right,lip,shore,step,stone);
paving(north,left,lip,shore,bed,basalt);
paving(right,south,lip,shore,bed,basalt);
paving(north,south,shore,border,step,stone);
for(const u of [north,left,right,south])
  box(u-.038,u+.038,bed-.11,step+.005,lip,shore,slate);
for(const [a,d] of [[north,left],[right,south]]){
  for(const v of [lip,shore])box(a,d===south?d-.044:d,bed-.081,step+.004,v-.046,v+.046,basalt);
}
// The west edge of the lawn turns before the old outbuilding. The
// central footpath descends more gently all the way to the arrival side.
const limit=72.34,garden=81.28,farEnd=94.14,leftEdge=-31.06;
const axis=[-51.09,-35.58,north,leftEdge,left,right,15.81,south,26.18,37.51];
const plateau=[-4.956,step,step,step,step,step,step,step,step,-2.264];
const fall=[-9.11,-3.77,-3.77,-3.77,2.649,2.649,2.37,2.331,2.331,-2.812];
// Keep a walker on the lawn above the pool's near lip. The grade
// breaks beyond the garden, not in the view down the entrance path.
const verge=[null,null,null,-4.268,2.386,2.386,2.31,2.305,2.305,-3.29];
const lawn=[null,null,null,-5.31,-2.844,-2.844,-1.921,-1.921,-1.921,-4.74];
for(let i=1;i<axis.length;i++){
  const a=axis[i-1],d=axis[i],p=plateau[i-1],q=plateau[i],c=i===5?stone:moss;
  if(d<=north||a>=south)
    grade(a,d,11.64,border,[p,q,q,p],i===2||i===8?sand:green);
  grade(a,d,-3.69,11.64,[p-7.91,q-7.91,q,p],green);
  grade(a,d,border,limit,[p,q,fall[i],fall[i-1]],c);
  if(a>=leftEdge){
    grade(a,d,limit,garden,[fall[i-1],fall[i],verge[i],verge[i-1]],c);
    grade(a,d,garden,farEnd,[verge[i-1],verge[i],lawn[i],lawn[i-1]],c);
  }
}
function approach(v){
  if(v<=border)return step;
  if(v<=limit)return step+(2.649-step)*(v-border)/(limit-border);
  if(v<=garden)return 2.649+(2.386-2.649)*(v-limit)/(garden-limit);
  return 2.386-(2.386+2.844)*(v-garden)/(farEnd-garden);
}
for(let j=0;j<22;j++){
  const v=60.317+j*1.56;
  const p=(u,t)=>[u,approach(t)+.016,t];
  face([p(left,v),p(left,v+.041),p(right,v+.041),p(right,v)],slate);
}

// Occupy the two lower strips of the glazing atlas with the pond
// and a panorama of the lobby. The top rows still hold doors, lamps
// and the smaller panes on the other three elevations.
const inkAt=(i,j,rgb,emit)=>{
  const k=(j*512+i)*4;
  for(let t=0;t<3;t++){
    day.data[k+t]=Math.round(Math.min(254,Math.max(0,rgb[t])));
    night.data[k+t]=Math.round(Math.min(254,Math.max(0,emit[t])));
  }
};
function picture(Q,x0,x1,y0,y1){
  if(!b.pushQuad(BUCKET.WATER,...Q,0xffffff))throw Error('Degenerate art glass');
  for(const [i,j] of [[x0,y1],[x1,y1],[x1,y0],[x0,y0]])uv.push((i+.5)/512,(j+.5)/512);
}
// Image of the long stone screen, broken into shallow bands by
// moving water. This is painted into the pool without an extra camera.
for(let j=0;j<168;j++){
  const v=lip+(shore-lip)*j/167,r=v-beam;
  const acc=.078*Math.sin(j*2.45)+.083*Math.sin(j*1.096);
  for(let i=0;i<512;i++){
    const u=north+(south-north)*i/511;
    const shift=.014*Math.sin(i*.327+j*.493)+acc*Math.sin(i*.107+j*.036);
    const x=u+(.035+.082*Math.max(0,r))*shift*3;
    const y=r-.09+shift*4+.166*Math.sin(i*.336+j*.73);
    const span=x< -29.69||x>7.91;
    const col=posts.some(x0=>Math.abs(x-x0)<.287);
    const cap=y>6.09&&y<6.64&&x<north+42;
    const stone=y>-.11&&(span&&y<6.59||col&&y<6.42||cap);
    const panes=(Math.floor((x+34)*.801)%2)*.114;
    const sky=1.07+panes+.25*Math.sin(x*.46)-.26*Math.cos(y*1.23+x*.3);
    const luma=9*Math.sin(1.729*j+.101*i)+7*Math.sin(.81*j+.47*i);
    const glint=Math.cos(i*.296+j*.271)+Math.sin(j*1.805+.09*i)>1.924;
    const depth=Math.max(0,Math.min(1,1.034-y*.096));
    const color=stone?[155,157,150]:y<.23?[33,55,61]:
      y>6.65?[79,119,144]:[39*sky,74*sky,91*sky];
    const light=y>.24&&y<5.7&&u<7.9&&!stone;
    const k=light?Math.pow(.49+.49*Math.sin(x*.83+shift),3)*depth:.067;
    inkAt(i,344+j,color.map((a,m)=>a+luma+(glint?43:0)+m*3),
      [156*k+4,137*k+9,82*k+18]);
  }
}
for(const [a,d] of [[north+.043,left-.042],[right+.042,south-.044]]){
  const pixel=u=>(u-north)/(south-north)*511;
  picture(level(a,d,lip+.04,shore-.04,water),pixel(a),pixel(d),344,511);
}
// Recessed double glazing. The far wall, show cases and the inner
// ceiling rail pick up light separately from the reflected trees.
for(let j=0;j<144;j++)for(let i=0;i<512;i++){
  const t=i/512,h=j/144;
  const band=.356+.056*Math.sin(t*23)+.034*Math.sin(t*91)+.023*Math.sin(t*167+.82);
  const tree=h<band||Math.abs(t-.135-h*.078)<.006||Math.abs(t-.91+h*.063)<.005;
  const pier=(i+5)%47<3||j>=75&&j<81;
  const frame=j>92&&j<97||i%38===3&&j>76;
  const post=j<56&&(i+11)%127<7;
  const desk=j<29&&(i>14&&i<99||i>394&&i<474);
  const show=j>27&&j<62&&(i>44&&i<83||i>386&&i<439);
  const pendant=j>111&&j<115&&i%48>14&&i%48<29;
  const glow=pendant?.977:show?.816:desk?.284:frame||pier||post?.061:
    .221+.084*Math.cos(.078*i)+.303*Number(h>.857);
  const shade=9*Math.sin(15*t+2*h)+11*Math.sin(3*t-5*h)+31*h+8*(i%48<13);
  const c=pendant?[181,197,194]:frame||pier?[45,68,74]:desk?[117,101,75]:show?[151,155,135]:
    post?[107,114,108]:tree?[39,66,65]:[52,94,113];
  inkAt(i,343-j,c.map(v=>v+shade),[252*glow,211*glow+9,149*glow+17]);
}
function panorama(Q,a=0,d=1,y=0,h=1){
  picture(Q,511*a,511*d,343-143*h,343-143*y);
}

// The courtyard is recessed on three sides. The long north wall
// pulls back from its own glass pavilion to make an open side route.
const gallery=outward([
  [-35.72,-8.13],[-18.22,-8.13],[-18.22,-50.13],[32.58,-50.13],[32.58,-1.94],
  [south,-.32],[south,beam],[7.91,beam],[7.91,entry],[-19.31,entry],[-19.31,42.91],
  [-30.05,42.91],[-30.05,19.34],[-21.24,19.34],[-21.24,12.68],[-35.72,12.68]
]);
prism(b,gallery,base,deck-.214,wall,{roofHex:slate});
parapet(b,gallery,deck-.214,.214,pale,{t:.193});
solid(gallery,deck);
const sill=step+.083,lintel=step+5.663;
function curtains(Q,n,tip){
  const [A,B,C,D]=Q;
  const mix=(a,d,f)=>a.map((v,i)=>v+(d[i]-v)*f);
  const depth=r=>r.map((q,i)=>q+tip[i]);
  for(let i=0;i<=n;i++){
    const a=mix(A,B,i/n),h=mix(D,C,i/n);
    rod(a,h,.038,iron);
    rod(depth(a),depth(h),.031,metal);
  }
  for(const t of [.071,.533,.838,.968]){
    rod(depth(mix(A,D,t)),depth(mix(B,C,t)),.039,iron);
  }
}
// Three window walls framing the front court.
const shop=front(-29.989,-19.344,sill,lintel,42.971);
const northFace=flank(entry,42.94,sill,lintel,-19.253);
panorama(shop,.016,.493);
curtains(shop,8,[0,0,.069]);
panorama(northFace,.357,.978);
curtains(northFace,13,[.071,0,0]);
for(const [a,d,y] of [[-19.266,door-3.098,sill],[door-3.098,door+3.098,step+2.996],[door+3.098,7.882,sill]]){
  const Q=front(a,d,y,lintel,entry+.058),pixel=x=>(x+19.31)/27.22;
  panorama(Q,pixel(a),pixel(d),(y-sill)/(lintel-sill));
  curtains(Q,Math.round((d-a)/1.332),[0,0,.083]);
}
// Include the projecting metal fascia between the glass and the roof.
viewWalls.push([-30,-19.31,42.91,43.087,step,deck],
  [-19.31,-19.14,entry,42.974,step,deck],[-19.27,7.91,entry,entry+.225,step,deck-.38]);
for(const [a,d] of [[-19.29,door-3.062],[door+3.064,7.9]])
  box(a,d,step-.154,step+.183,entry+.003,entry+.183,basalt);
box(-29.96,-19.19,step-.157,step+.224,42.91,43.098,slate);
box(-19.30,-19.16,step-.165,step+.227,26.11,42.928,basalt);
box(-19.31,7.91,lintel-.08,deck-.38,entry,entry+.225,metal);
box(-29.98,-19.16,lintel-.07,deck-.38,42.908,43.097,metal);
box(-19.35,-19.14,lintel-.07,deck-.38,entry,43.09,metal);

// Two pairs of automatic leaves align with the path across the water.
const pitch=1.464,doors=entrance({left:3,top:34,slot:1,leaves:4,glow:.973});
const start=door-2*pitch,finish=door+2*pitch;
for(let i=0;i<4;i++){
  const a=start+i*pitch,d=a+pitch;
  doors(front(a+.043,d-.043,step+.062,step+2.661,entry+.084),i);
  box(a-.046,a+.046,step,step+2.79,entry+.034,entry+.171,metal);
  box(a,d,step+.015,step+.128,entry+.031,entry+.169,steel);
  box(a+.043,d-.043,step+1.067,step+1.165,entry+.051,entry+.194,bone);
  for(let j=0;j<5;j++){
    const u=a+.386+j*.15;
    face(front(u,u+.078,step+1.095,step+1.144,entry+.201),i>0&&i<3?glassEdge:steel);
  }
  const side=i%2?a+.183:d-.183;
  box(side-.029,side+.029,step+.65,step+1.552,entry+.191,entry+.274,iron);
  for(const h of [.736,1.427])
    box(side-.033,side+.033,step+h,step+h+.064,entry+.092,entry+.221,silver);
}
for(const u of [start-.042,finish+.042])
  box(u-.128,u+.128,step-.22,step+3.11,entry+.008,entry+.31,iron);
block(start-.17,finish+.17,entry,entry+.496,step+2.652,step+3.134,iron,metal);
box(start-.184,finish+.184,step+3.081,step+3.187,entry-.046,entry+.738,metal);
box(door-.312,door+.312,step+2.753,step+2.958,entry+.462,entry+.613,deep);
lit(front(door-.123,door+.123,step+2.817,step+2.852,entry+.626),'sky');
for(const k of [-1,1]){
  const x=door+k*1.621;
  lit(front(x-1.106,x+1.106,step+2.833,step+2.902,entry+.502),'warm');
}
viewWalls.push([start-.163,finish+.163,entry,entry+.279,step,step+2.655],
  [start-.19,finish+.19,entry,entry+.738+.1,step+2.65,step+3.194]);

// The rough cast surfaces show panel joints and small circular form
// ties. Use bands of slightly different stone to keep the scale legible
// at street level without changing the emblem-free silhouette.
function form(A,B,y,h,n,m,{ties=false,fill=true}={}){
  const f=wallFrame(A,B),{at,L}=f;
  const q=(a,d,r,k,t)=>[at(d,r,t),at(a,r,t),at(a,k,t),at(d,k,t)];
  const w=L/n,t=(h-y)/m;
  for(let i=0;i<n;i++){
    for(let j=0;j<m;j++){
      const a=w*i,d=a+w,r=y+t*j,k=r+t;
      if(fill){
        const c=rng();
        face(q(a+.008,d-.008,r+.008,k-.008,.014),c<.14?0xcfc3b4:c<.22?0xd7cbbc:wall);
      }
      if(ties)for(const u of [a+w*.223,a+w*.777]){
        const v=r+.511*t;
        face(q(u-.024,u+.024,v-.024,v+.024,.026),joint);
      }
    }
    if(i)face(q(i*w-.008,i*w+.008,y,h,.018),dust);
  }
  for(let j=1;j<m;j++)face(q(.016,L-.016,y+t*j-.009,y+t*j+.009,.02),dust);
}
// A thin entablature runs over five blades and the opening to the bridge.
const blade=beam-2.04;
block(north,-29.69,blade,beam,base,deck,pale);
block(-29.69,7.91,blade,beam,deck-.482,deck,wall,pale);
form([-29.69,beam],[north,beam],water,deck,3,6,{ties:true});
form([south,beam],[7.91,beam],water,deck,12,6,{ties:true});
form([7.91,beam],[-29.69,beam],deck-.481,deck,31,1);
form([7.91,beam],[7.91,entry],step,deck,15,6,{ties:true});
form([south,-.32],[south,beam],step,deck,29,6);
for(const [i,u] of posts.entries()){
  block(u-.238,u+.238,blade,beam,base,deck-.482,wall);
  form([u+.238,beam],[u-.238,beam],water,deck-.482,1,6);
  for(const k of [-1,1]){
    const t=u+k*.238;
    form([t,k===1?blade:beam],[t,k===1?beam:blade],water,deck-.486,2,6,{ties:true});
  }
  box(u-.254,u+.254,bed-.217,water+.073,blade-.021,beam+.021,basalt);
  if(i<4){
    const c=u+bay/2;
    box(c-.322,c+.322,deck-.538,deck-.454,blade+.768,beam-.872,iron);
    lit(level(c+.281,c-.281,blade+.798,beam-.904,deck-.547),'warm');
  }
}
for(const v of [blade+.16,beam-.17])
  box(-29.77,7.915,deck-.538,deck-.477,v-.064,v+.064,dust);
for(let j=0;j<30;j++){
  const u=-29.62+j*1.25;
  face(level(u+.023,u,blade+.16,beam-.17,deck-.503),joint);
}
letters(b,name,{x:18.03,y:step+4.682,z:beam+.053,h:.866,hex:ink,weight:.136,depth:.126,track:.181});
letters(b,'JEJU MUSEUM OF ART',{x:18.03,y:step+3.926,z:beam+.05,h:.395,hex:deep,weight:.114,depth:.082,track:.173});
// A removable vertical print hangs between the open bays and the
// name wall. Its changing contour lines are drawn for this building.
{
  const a=8.51,d=11.77,v=beam+.059;
  box(a,d,water+.508,deck-.27,v-.049,v+.072,0x1d6269);
  for(let i=0;i<32;i++){
    const y=water+.58+i*.175;
    const t=a+.69+.53*Math.cos(i*.213)+.373*Math.sin(i*.428);
    face(front(a+.053,t,y,y+.143,v+.093),i%3?0x69adab:0x8ec0b3);
    face(front(t+.039,d-.049,y,y+.143,v+.093),i<14?0x296b83:0x7aab9b);
  }
  const center=[10.365,step+4.307,v+.112];
  const point=k=>[center[0]+.637*Math.cos(k*Math.PI/12),center[1]+.637*Math.sin(k*Math.PI/12),center[2]];
  for(let k=0;k<24;k++)b.pushTri(0,center,point(k),point(k+1),sun);
  for(const h of [water+.451,deck-.294])
    box(a-.082,d+.082,h,h+.091,v-.061,v+.154,metal);
  viewWalls.push([a-.1,d+.1,beam,v+.163,water+.44,deck-.185]);
}
// Original hanging colour field. Abstract contours refer to the
// island's volcanic slopes without reusing an exhibition poster.
const sideArt=wallFrame([7.91,beam],[7.91,entry]);
for(let i=0;i<3;i++){
  const a=2.57+i*5.53,d=a+4.78,f=sideArt;
  rib(b,f,a,d,step+.58,deck-.42,0,.083,[0x086673,0xd8be90,0xbd6e4e][i]);
  for(let j=0;j<18;j++){
    const u=a+.146+j*.25,w=u+.205;
    const h=step+2.654+.854*Math.cos((j-9)*.27+i)+.192*Math.sin(j*.93);
    face([f.at(w,step+.71,.096),f.at(u,step+.71,.096),f.at(u,h,.096),f.at(w,h,.096)],
      [0x638f95,0xad624a,0x743d46][i]);
    face([f.at(w,h+.086,.096),f.at(u,h+.086,.096),f.at(u,h+.222,.096),f.at(w,h+.222,.096)],sun);
  }
  for(const h of [step+.57,deck-.442])rib(b,f,a-.058,d+.058,h,h+.069,.022,.148,metal);
}
viewWalls.push([7.751,7.91,entry,beam,step,deck]);
// The long lintel continues north as a gallery facing the footpath.
block(north,-31.67,12.68,blade,deck-.462,deck,wall);
for(const v of [20.78,33.42])block(north,-31.67,v-.24,v+.24,base,deck-.462,pale);
form([north,blade],[north,12.68],deck-.462,deck,23,1);
const pathGlass=flank(42.87,19.38,sill,lintel,-30.103);
panorama(pathGlass,.012,.994);
curtains(pathGlass,16,[-.09,0,0]);
viewWalls.push([-30.246,-30.05,19.34,42.91,step,deck]);
for(let j=0;j<13;j++){
  const v=19.55+1.77*j;
  box(-30.323,-30.014,step-.089,step+.142,v,v+1.711,slate);
}

// Cast concrete stair hall behind the low galleries. Two service
// rooms share a roof, but the eastern one is inset on the terrace.
const stair=rect(7.31,10.46,-4.31,10.18);
block(-17.91,6.52,-49.73,-9.21,deck,upper-.244,wall,0x89b3a5);
parapet(b,rect(-17.91,6.52,-49.73,-9.21),upper-.244,.244,0xc2cbc3,{t:.23});
solid(rect(-17.91,6.52,-49.73,-9.21),upper,upper-.247);
block(6.52,31.93,-49.73,-14.16,deck,upper-.581,pale,stone);
form([6.52,-9.21],[-17.91,-9.21],deck,upper-.28,18,5,{ties:true});
form([31.93,-14.16],[6.52,-14.16],deck,upper-.603,17,5);
form([-17.91,-9.21],[-17.91,-49.73],deck,upper-.295,29,5);
form([-17.91,-49.73],[31.93,-49.73],deck,upper-.623,32,5);
form([31.93,-49.73],[31.93,-14.16],deck,upper-.597,24,5);
// A cut-out at the south end looks through the outer room to a
// shadowed window. Leave the two cheeks of the screen in relief.
block(9.15,26.79,-14.16,-7.12,deck,upper-.58,wall,sand);
block(26.79,31.93,-9.32,-7.12,upper-2.11,upper-.58,pale,sand);
block(30.83,31.93,-9.32,-7.12,deck,upper-2.11,pale);
glass(front(26.81,30.8,deck+.28,upper-2.12,-14.09),3,2,19,28);
box(26.71,30.96,deck+.134,deck+.326,-14.19,-7.018,joint);
for(let j=0;j<11;j++){
  const v=-47.92+2.92*j;
  glass(flank(v+2.72,v,deck+.096,deck+3.638,-17.974),2,2,j*3,27);
  box(-18.288,-17.926,deck-.18,deck+3.69,v-.093,v+.038,metal);
}
box(-18.4,-17.71,deck+3.658,deck+3.88,-48.29,-15.42,wall);
prism(b,stair,deck,top-.168,ink,{roofHex:slate});
parapet(b,stair,top-.168,.168,deep,{t:.159});
solid(stair,top,deck);
for(let j=0;j<6;j++){
  const y=deck+.083+j*(top-deck-.212)/6;
  glass(front(7.56,10.21,y,y+1.429,10.232),2,1,43+j,28);
  box(7.504,10.255,y-.071,y+.047,10.146,10.312,metal);
}
for(let i=0;i<15;i++){
  const v=-4.23+i*.941;
  face(flank(v+.028,v,deck+.127,top-.221,7.287),slate);
  for(let j=0;j<8;j++){
    const y=deck+.833+j*1.11;
    const pad=i%2?.194:.035;
    face(flank(v+pad+.361,v+pad,y,y+.412,7.266),0x111b24);
    if((i+j)%5===2)lit(flank(v+pad+.327,v+pad+.04,y+.075,y+.358,7.255),'shade');
  }
}
for(const v of [-4.264,10.113])
  box(7.267,10.527,deck-.14,top-.09,v-.094,v+.114,deep);
box(7.23,10.536,top-.212,top-.051,-4.38,10.273,metal);
for(const v of [-19.03,-36.16]){
  box(-16.6,5.22,upper-.232,upper-.172,v,v+.239,0x83a69c);
  for(const u of [-14.61,-9.61,-4.66,.418])
    box(u,u+3.18,upper-.249,upper-.021,v-2.47,v-.829,0x9abcbb);
}
// Narrow roof lights on the shaded side, with a recessed service walk.
for(const [u,d,v,w] of [[-34.53,-32,-6.9,11.67],[-30.92,-23.31,-6.1,-4.24],
  [9.19,22.7,29.38,32.36],[9.19,22.7,37.44,40.53]]){
  const R=rect(u,d,v,w);
  prism(b,R,deck-.216,deck-.121,metal,{roofHex:steel});
  const n=9;
  for(let i=0;i<n;i++){
    const a=(d-u)>(w-v),du=(d-u-.34)/(a?n:1),dv=(w-v-.34)/(a?1:n);
    const x=u+.17+(a?i*du:0),z=v+.17+(a?0:i*dv);
    tile(x,x+du-.091,z,z+dv-.096,deck-.076,i%2?0x7f9ca7:0x89a1a9);
  }
}
for(const v of [-4.7,6.68,15.82]){
  box(-17.89,6.38,deck-.221,deck-.105,v,v+.832,stone);
  for(let i=0;i<16;i++){
    const u=-17.7+1.494*i;
    tile(u,u+1.45,v+.049,v+.782,deck-.078,dust);
  }
}
for(const u of [-15.01,-5.16,14.12,23.8]){
  const v=-49.47,y=upper-(u>8?.581:.244);
  box(u,u+4.574,y-.051,y+.305,v,v+5.67,metal);
  for(let j=0;j<10;j++){
    const t=v+.161+j*.535;
    tile(u+.121,u+4.479,t,t+.366,y+.327,slate);
  }
}


// Tall openings on the south return and the lower band of high
// clerestories at the back. Keep the dark basalt skirt buried even
// on the coarse elevation grid.
for(const [i,v] of [27.41,28.19,33.86,36.23,37.13,39.41,40.37].entries()){
  const Q=flank(v,v+.511,step+.346,step+4.712,south+.058);
  glass(Q,1,2,i*3+4,28);
  for(const t of [v,v+.511])box(south+.028,south+.119,step+.254,step+4.751,t-.033,t+.033,iron);
  box(south+.023,south+.218,step+.199,step+.362,v-.105,v+.609,dust);
}
viewWalls.push([south,south+.189,27.26,41.07,step,step+4.81]);
for(const v of [-47.09,-38.51,-29.93,-21.35,-12.77]){
  glass(flank(v,v+6.91,deck-1.67,deck-.52,32.65),6,1,3,30);
  box(32.587,32.834,deck-1.79,deck-1.628,v-.13,v+7.04,dust);
  for(let i=0;i<7;i++){
    const t=v+i*6.91/6;
    box(32.638,32.791,deck-1.719,deck-.482,t-.041,t+.041,metal);
  }
}
for(let j=0;j<7;j++){
  const u=-16.1+j*6.99;
  glass(back(u,u+5.38,deck-1.375,deck-.46,-50.191),5,1,16+j*5,28);
  box(u-.095,u+5.486,deck-1.56,deck-1.347,-50.41,-50.119,slate);
  for(let i=1;i<5;i++){
    const t=u+i*5.38/5;
    face(back(t,t+.074,deck-1.43,deck-.377,-50.218),iron);
  }
}
form([-18.22,-50.13],[32.58,-50.13],step,deck-1.58,32,5,{fill:false});
form([32.58,-50.13],[32.58,-1.94],step,deck-1.82,29,5,{fill:false});
form([-18.22,-8.13],[-18.22,-50.13],step,deck,23,6,{fill:false});
form([-35.72,12.68],[-35.72,-8.13],step,deck,13,6);
for(let j=0;j<3;j++){
  const u=-34.94+4.718*j;
  glass(front(u,u+4.109,step+.328,deck-.944,12.729),3,2,j*5,27);
  box(u-.051,u+4.187,step+.15,step+.358,12.578,12.982,dust);
  for(let i=1;i<3;i++){
    const t=u+4.109*i/3;
    box(t-.036,t+.036,step+.32,deck-.942,12.706,12.873,metal);
  }
}
viewWalls.push([-35.03,-21.32,12.68,12.993,step,deck-.858]);
for(const v of [-5.88,-3.95,-1.99,4.37,6.43,8.51]){
  glass(flank(v+.836,v,step+1.529,deck-1.083,-35.783),1,2,1,28);
  box(-35.922,-35.69,step+1.402,step+1.561,v-.076,v+.91,metal);
}

// Narrow joints stagger at the base of the court, then run
// unbroken along the entrance axis between two dark edge bands.
const gap=(a,d,p,q,y=step+.016,c=stone)=>tile(a,d,p,q,y,c);
for(let j=0;j<11;j++){
  const v=26.44+j*1.512;
  gap(-19.19,7.89,v,v+.022);
  for(let i=0;i<15;i++){
    const u=-18.13+i*1.729+.71*(j%2);
    gap(u,u+.033,v+.022,v+1.512);
  }
}
for(let i=0;i<20;i++){
  const v=lip+.076+i*.779;
  gap(left+.128,right-.128,v,v+.031,step+.021,basalt);
  for(const u of [left+.113,right-.263])
    gap(u,u+.15,v+.026,v+.765,step+.023,i%3?slate:basalt);
  const u=door+(i%3-1)*1.104;
  gap(u,u+.027,v+.031,v+.766,step+.021,slate);
}
gap(start,finish,entry+.136,entry+1.682,step+.036,slate);
for(let i=0;i<15;i++){
  const v=entry+.18+i*.099;
  gap(start+.078,finish-.078,v,v+.046,step+.043,metal);
}
for(let j=0;j<4;j++){
  const x=door-.204+j*.11;
  gap(x,x+.064,entry+1.911,entry+5.48,step+.039,0xb99c48);
}
for(let i=0;i<12;i++){
  const u=door-.675+i*.114;
  for(let j=0;j<3;j++){
    const v=entry+5.564+j*.118;
    gap(u,u+.079,v,v+.075,step+.041,0xd5b055);
  }
}
// Submerged uplights. A short break in the silver edge shows
// where the drain passes under the bridge.
for(const u of [-29.23,...posts,9.64,17.63]){
  if(u>left&&u<right)continue;
  const v=beam+.961;
  const P=ellipse(u,v,.176,.176,10);
  prism(b,P,bed-.06,water+.048,slate);
  lit(level(u-.084,u+.084,v-.084,v+.084,water+.057),'warm');
  for(let j=0;j<6;j++){
    const d=.38+j*.395;
    const x=u+.091*Math.cos(j*2.87);
    const size=.192+j*.033;
    tile(x-size,x+size,v+d,v+d+.017,water+.011,0xafa582);
  }
}
// A short wall of dry-laid basalt at the edge of the south lawn.
// Keep it outside the bridge alignment and leave both ends open.
for(const v of [64.49,68.39]){
  const y=step+(2.37-step)*(v-border)/(limit-border);
  block(14.89,21.22,v-.28,v+.28,y-.527,y+.526,basalt,slate);
  for(let j=0;j<3;j++){
    let a=14.91;
    const h=y-.112+j*.211;
    while(a<21.18){
      const d=Math.min(21.204,a+.39+.54*rng());
      face(front(a,d,h,h+.184,v+.31),[0x373c42,0x515350,0x615e59][Math.floor(3*rng())]);
      a=d+.033;
    }
  }
}
for(let i=0;i<6;i++)for(let j=0;j<4;j++){
  addBlob(b,{x:15.48+.96*i+.11*rng(),z:66.02+.391*j,y:2.738,rx:.587,ry:.46+.362*rng(),rz:.481,
    midHex:j%2?0x5c7338:0x6e8536,sub:0,seed:762+i*4+j});
}

// The changing works in and around the reflecting pool are not
// reproduced. Three folded bronze loops share a short basalt foot.
// A small break in each contour catches the warm ground lights.
{
  const u=11.77,v=53.41;
  const P=ellipse(u,v,1.223,.891,18);
  prism(b,P,bed-.12,water+.173,basalt,{roofHex:slate});
  solid(P,water+.173);
  const hub=ellipse(u,v,.948,.634,18);
  prism(b,hub,water+.171,water+.286,iron,{roofHex:metal});
  for(let k=-1;k<=1;k++){
    const at=(a,r,d)=>[
      u+k*.143+r*(.624+.118*k)*Math.cos(a)+.14*Math.sin(a),
      water+1.452+r*1.218*Math.sin(a),
      v+.17*k+.403*k*Math.cos(a)+d+.158*Math.sin(2*a)
    ];
    for(let i=0;i<26;i++){
      const a=i*Math.PI/13,t=a+Math.PI/13;
      const c=k<0?0xa47550:k?0x548387:0xc9a269;
      for(const s of [-1,1]){
        const q=[at(a,.828,s*.042),at(a,1,s*.042),at(t,1,s*.042),at(t,.828,s*.042)];
        face(s===1?q:q.reverse(),c);
      }
      for(const r of [.828,1]){
        const q=[at(a,r,-.042),at(t,r,-.042),at(t,r,.042),at(a,r,.042)];
        face(r===1?q:q.reverse(),r===1?honey:basalt);
      }
    }
  }
  solid(ellipse(u,v,.966,.758,12),water+2.687,water+.212);
  for(let i=0;i<7;i++){
    const a=i*Math.PI/3.5;
    const x=u+1.096*Math.cos(a),z=v+.782*Math.sin(a);
    lit(level(x-.074,x+.074,z-.063,z+.063,water+.187),'warm');
  }
  for(let j=0;j<26;j++){
    const z=v+.899+j*.071;
    const d=.478*Math.cos((j-7)*.135);
    for(const k of [-1,1]){
      const mid=u+.154*Math.sin(j*1.71),a=mid+k*d;
      // Split the two reflections where the ripples meet.
      const x0=k*d>0?Math.max(mid,a-.17):a-.17;
      const x1=k*d>0?a+.178:Math.min(mid,a+.178);
      tile(x0,x1,z,z+.032,water+.014,k<0?0x745e51:0x487d82);
    }
  }
}
// The basalt stepping strips alongside the path are laid on the
// actual grades. Cut the strips at the diagonal to avoid raised ends.
for(const [u,d,i] of [[leftEdge,left,4],[right,15.81,6]]){
  const X=u===leftEdge?left-3.716:right+.187;
  for(const [p,q,a,c] of [[border,limit,plateau,fall],[limit,garden,fall,verge]]){
    const height=(x,z)=>{
      const r=(x-u)/(d-u),t=(z-p)/(q-p);
      return a[i-1]+(r>t?(a[i]-a[i-1])*r+(c[i]-a[i])*t:
        (c[i-1]-a[i-1])*t+(c[i]-c[i-1])*r);
    };
    const n=Math.round((q-p)/.749);
    for(let j=0;j<n;j++)for(let m=0;m<5;m++){
      const x=X+m*.694,z=p+(q-p)*j/n+.057;
      const w=x+.58+.063*rng(),v=z+(q-p)/n-.129;
      const at=(x,z)=>[x,height(x,z)+.026,z];
      // Crossing just the crease needs a pair of clipped pieces.
      const A=[[x,v],[w,v],[w,z],[x,z]];
      const shade=[0x817f73,0x716f65,0x918c7c,0x66675f][Math.floor(rng()*4)];
      for(const side of [-1,1]){
        const pts=[],g=([x,z])=>side*((x-u)/(d-u)-(z-p)/(q-p));
        for(let k=0;k<4;k++){
          const a=A[k],c=A[(k+1)%4],h=g(a),r=g(c);
          if(h>=0)pts.push(at(...a));
          if(h*r<0)pts.push(at(...a.map((p,i)=>p+(c[i]-p)*h/(h-r))));
        }
        for(let k=2;k<pts.length;k++)b.pushTri(0,pts[0],pts[k-1],pts[k],shade);
      }
    }
  }
}
// The terrace above the galleries is open to the sky. Five basalt
// planters and a path of contrasting pavers lead to the dark stair.
for(let j=0;j<5;j++){
  const u=-15.94+4.41*j;
  box(u,u+3.87,deck-.179,deck+.217,1.51,3.697,basalt);
  box(u+.12,u+3.75,deck+.132,deck+.236,1.63,3.59,0x514c3c);
  for(let i=0;i<5;i++){
    const x=u+.411+.756*i;
    addBlob(b,{x,y:deck+.493,z:2.63+.32*Math.sin(i+j),rx:.552,ry:.438+.396*rng(),rz:.713,
      midHex:i%2?0x627947:0x799052,sub:0,seed:791+j*5+i});
  }
}
for(let j=0;j<9;j++){
  const u=-17.21+2.591*j;
  for(let i=0;i<3;i++)
    tile(u,u+2.56,-3.21+i*1.203,-2.044+i*1.203,deck-.167,stone);
}
const far=[
  farBox(7.18,-29.13,50.8,42,base,upper-base,'#cfc8b9',ry),
  farBox(-1.09,2.24,33.18,20.97,base,deck-base,'#cbc1b3',ry),
  farBox(-28.49,2.275,14.48,20.81,base,deck-base,'#d0c9bc',ry),
  farBox(-5.7,19.38,26.76,13.4,base,deck-base,'#829595',ry),
  farBox(-24.68,31.13,10.74,23.55,base,deck-base,'#899da5',ry),
  farBox(16.07,23.8,16.32,48.36,base,deck-base,'#d8cebe',ry),
  farBox(-31.64,46.96,3.9,2.04,base,deck-base,'#ebdfcb',ry),
  farBox(-10.89,46.96,37.6,2.04,deck-.482,.482,'#d8cebe',ry),
  ...posts.map(u=>farBox(u,46.96,.476,2.04,base,deck-.482-base,'#d8cebe',ry)),
  farBox(8.885,2.935,3.15,14.49,deck,top-deck,'#394652',ry),
  farBox(-4.68,51.15,57.82,15.56,bed-.296,.353,'#4a6778',ry),
  farBox(door,51.15,right-left,15.56,bed,.18,'#b2aba1',ry)
];
await writeOffice({id:'jeju-art-museum',name,title:'Jeju Museum of Art',gu:'제주 제주시',
  x,z,ry,dem:256.71,top,deck,groundOffset:[...toWorld(door,entry,ry),0],
  plan,coll,viewColl,viewWalls,plat,far,walls:far.map(()=>0),radius:105,
  treeRadius:29.89,treeOffset:toWorld(door,48.63,ry),excludeYards:true,preserveYardRows:true,
  ...facade,shareVertices:true,packColors:true,glassShadow:true,
  notes:'Original model, art panels and painted reflections by scripts/gen-jeju-art-museum.mjs. OpenStreetMap contributors (ODbL), way 169639454. Heights, finishes, roofs and site grading estimated. See audit/regional-landmarks/jeju-art-museum.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-5.41,-33.16,22.02,'전시동'],[17.11,-32.64,23.17,'상설관'],[22.99,-8.04,16.37,'남관'],
  [-5.02,-8.26,21.05,'중앙'],[-23.39,3.84,19.74,'북관'],[-24.77,27.91,18.27,'유리관'],
  [11.32,22.47,19.04,'안뜰'],[14.08,48.53,17.28,'연못'],[-25.19,46.58,17.82,'물가'],
  [door,72.71,10.97,'서쪽 진입로'],
  [-48.55,67.88,6.37,'물가 오솔길'],[-48.82,56.17,6.08,'물가 쉼터'],
  [-49.24,48.26,3.37,'물가 잔디'],[-45.09,32.08,6.15,'북관 옆길'],
  [-50.18,23.41,4.84,'북관 후문'],[-46.56,16.59,3.94,'북관 모퉁이'],
  [-51.5,-1.66,2.94,'북관 산책로'],[-39.03,-41.56,6.82,'전시관 뒷길'],
  [-37.31,-54.34,3.15,'뒷길 북단'],[-19.51,-54.45,3.27,'뒷길 중앙'],
  [32.75,-54.92,3.07,'뒷길 남단'],[-31.14,96.59,3.28,'진입로 입구'],
]);
