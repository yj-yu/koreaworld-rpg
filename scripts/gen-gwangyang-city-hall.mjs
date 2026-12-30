// Gwangyang City Hall. OpenStreetMap contributors (ODbL), way 497331252.
// The west and east wings flank a four storey block with a southern
// canopy. Heights, roof curvature and planting are estimates.
import {addBlob,addBox,addStrut,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,lathe,outward,prism,rect,rib,wallFrame} from './lib/modern-kit.mjs';
import {signText} from './lib/hangul-mesh.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const {sin,cos,PI,round,min,max,hypot,floor,ceil,abs}=Math;
const id='gwangyang-city-hall',name='광양시청',ry=-.0184,x=63349,z=291339;

// The coarse ground drops into the eastern parking lot. Keep both
// approaches and the lawn on a continuous slope down to the circle.
// Estimated elevations in decimetres, spaced 20 m apart east and south.
// Keep the fallback terrain, which has its own gentler grade.
{
  const levels=[
    [263,260,254,249,244,235,225],
    [260,256,254,254,251,245,223],
    [257,254,253,253,249,235,200],
    [251,246,245,245,240,213,169],
    [236,228,226,226,216,187,148],
    [217,208,200,197,189,169,151],
    [207,200,188,187,184,177,172],
  ];
  const q=105*36+37,cells=[];
  for(let j=-3;j<=8;j++)for(let i=-5;i<=7;i++){
    // Leave the buildings inside the front and back gates alone.
    if((j===-3&&i>=4)||(j===8&&i>=1&&i<=3))continue;
    const k=min(5,floor((i+5)/2)),l=floor((j+3)/2);
    const a=(i+5)/2-k,c=(j+3)/2-l;
    const at=row=>row[k]*(1-a)+row[k+1]*a;
    const h=at(levels[l])*(1-c)+at(levels[l+1])*c;
    const pivot=abs(i+.5)===.5&&abs(j+.5)===.5;
    cells.push([105*j+i,pivot?0:round(h)-254]);
  }
  writeLandmarkPads([[63,291,q,cells,true,[],[],25.4]]);
}

const rng=mulberry32(497331252);
// Use the spare amber swatch for the blue letters above the facade.
// Where two strokes meet they must sample the very same texel.
const skin=civicGlass({seed:497329336,rough:.321,metal:.17,
  amber:[[24,57,124],[57,113,219]]});
const {b,lit,setPixel,paint,entrance}=skin;
const {grade,plane,plat,project}=civicGrade(b,ry);
const coll=[],viewColl=[],viewWalls=[],far=[];
const skirt=-12.792,deck=.937;
const porch=deck+5.627,first=deck+5.986,second=first+3.937;
const third=second+3.693,cornice=third+3.928,roof=cornice+2.252;
const roofBack=roof+3.841,top=+(roof+6.623).toFixed(3);
const axis=.719,front=9.569,back=-9.122,westEnd=-34.648,eastEnd=37.438;
const stone=0xd9d5cb,shell=0xeee9df,cream=0xf4f1e8,grey=0x969995;
const ash=0xacaead,ivory=0xe1e0d6,steel=0x566671,silver=0xb5bcc0;
const frame=0x37414a,ink=0x192735,sea=0x31595c,jade=0x326461,blue=0x18438a;
const brick=0x924936,trunk=0x60422c,turf=0x849954,leaf=0x4a7534;
const quad=(p,c)=>b.pushQuad(0,...p,c);
const box=(...a)=>addBox(b,...a);
const bar=(p,q,r,c)=>addStrut(b,p,q,r,c);
const slab=(a,d,v,w,h)=>[[a,h,w],[d,h,w],[d,h,v],[a,h,v]];
const panel=(f,a,d,y,h,t)=>[f.at(d,y,t),f.at(a,y,t),f.at(a,h,t),f.at(d,h,t)];
const south=(a,d,v)=>wallFrame([d,v],[a,v]);
const north=(a,d,v)=>wallFrame([a,v],[d,v]);
const west=(v,w,u)=>wallFrame([u,w],[u,v]);
const east=(v,w,u)=>wallFrame([u,v],[u,w]);
function wall(P,h,low){
  viewColl.push(coll.length);
  coll.push({pts:outward(P),h,...(low===undefined?{}:{low})});
}
function mass(P,y,h,c,cap=ash){
  prism(b,P,y,h,c,{bottom:y>skirt,roofHex:cap});
  wall(P,h,y===skirt?undefined:y);
}
function skyline(a,d,v,w,y,h,c){
  far.push(farBox((a+d)/2,(v+w)/2,d-a,w-v,y,h-y,c,ry));
}

// Three sets of doors, tile joints, photovoltaic cells and five levels
// of glazing use one atlas. The green spandrels on the main block have
// no night emission. The lights behind the roller shades vary by room.
const doors=[6,4,4].map((leaves,i)=>entrance({left:5+125*i,top:36,leaves,slot:i,glow:.876}));
for(let j=0;j<9;j++)for(let i=0;i<117;i++){
  const l=.79+.19*cos(i*.0483+j*.073);
  setPixel(389+i,36+j,[32,60,124],[23*l,47*l,94*l]);
}
for(let j=0;j<124;j++)for(let i=0;i<496;i++){
  const s=i%16,t=j%11,u=floor(i/16),v=floor(j/11);
  const r=3*sin((u+3.13)*7.4+(v+4.186)*9.12)+4*sin(u*7.7+v*.971);
  const n=r+7*rng()-(s===0||!t?39:0)+(s===1||t===1?5:0);
  setPixel(8+i,76+j,[213+n,209+n,202+n],[0,0,0]);
}
const cell=16,row=47,start=208;
for(let i=0;i<31;i++)for(let j=0;j<6;j++){
  const on=rng()<.348;
  const hue=floor(i/4+j*2)%5===2?[187,213,232]:[255,214,159];
  const down=rng()<.44?5+floor(26*rng()):0;
  const sun=rng()*19;
  for(let k=0;k<row;k++)for(let a=0;a<cell;a++){
    const x=cell*i+a,y=start+j*row+k;
    const sill=k>41,stile=a===1||a===14;
    const shade=(k<=down&&down!==0);
    const glint=9*cos(x*.028)+4*sin(x*.067+y*.01);
    const reflected=k>21+7*sin(x*.028)+2*cos(x*.096);
    const dist=abs(a-7.5);
    const light=.91-.69*sill-.09*(dist>5)-.123*(k<8);
    const s=sun+glint-(reflected?17:0)+4*rng()+18*stile+(sill?-16:0);
    const face=shade?[138+s,154+s,151+s]:[26+s,72+s,79+s];
    const glow=on?(shade ? .47 : 1)*light:.014;
    setPixel(8+x,y,face,hue.map(n=>n*max(0,glow)));
  }
}
// The modules turn with the arch. Each one has a silvery busbar,
// narrow tracks and a darker shadow along its lower edge.
for(let j=0;j<12;j++)for(let i=0;i<384;i++){
  const a=i%16;
  const border=a===0||j===0;
  const t=10*sin((i>>4)*21.7)+5*cos(j*.64)+(a===7||a===8?18:0)+(a===1?-9:0);
  const c=border?[164,177,190]:[32+t,44+t,77+t];
  setPixel(7+i,496+j,c,[0,0,0]);
}
function tile(f,y,h,t=.023){
  const m=ceil((h-y)/6.8),n=ceil(f.L/27.3);
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const x0=i*f.L/n,x1=(i+1)*f.L/n;
    const v=y+(h-y)*j/m,w=y+(h-y)*(j+1)/m;
    paint(panel(f,x0,x1,v,w,t),9,9+min(463,max(4,round((x1-x0)*15))),
      77,77+min(120,max(4,round((w-v)*17))));
  }
}
function glass(f,y,h,n,i=0,j=0,t=.056,a=0,d=f.L){
  paint(panel(f,a,d,y,h,t),8+i*cell,7+(i+n)*cell,start+j*row,start+(j+1)*row-1);
}
function rail(f,k,l,y,h,t,c=ivory){
  rib(b,f,k,l,y,h,.03,t,c);
}
const lettering={pushQuad:(_,p,q,r,s)=>lit([p,q,r,s],'white')};

// A band of paired casements, with a separate opening light at the
// head. The same silver frames turn the corner of the curved walls.
// The sill and lintel close both ends of each mullion. Narrow
// dividers between sashes are fixed to the glass.
function divider(f,u,y,h,t,c=ivory){
  const a=u-.037,d=u+.037;
  quad(panel(f,a,d,y,h,t),c);
  for(const k of [a,d]){
    const q=[f.at(k,y,t),f.at(k,y,.033),f.at(k,h,.033),f.at(k,h,t)];
    quad(k===a?q:q.reverse(),c);
  }
}
function ribbon(f,y,h,n,column=0,level=1,t=.061){
  const w=f.L/n;
  glass(f,y,h,n,column,level,t);
  for(let i=0;i<=n;i++){
    const u=w*i;
    divider(f,u,y,h,t+.086);
    if(i<n&&w>1.28)quad(panel(f,u+w/2-.022,u+w/2+.022,y+.037,h-.033,t+.022),silver);
  }
  for(const [v,k,c]of [[y,.051,ash],[h-.053,.048,ivory],[h-(h-y)*.247,.025,ivory]]){
    rail(f,-.063,f.L+.064,v-k,v+k,t+.129,c);
  }
  rail(f,-.077,f.L+.071,y-.122,y-.057,t+.188,shell);
}
function bow(a,d,z,rise,v,h,faces,column,level){
  const m=(a+d)/2,r=(d-a)/2;
  const at=t=>[m+t*r,z+rise*(1-t*t)];
  const parts=Array.from({length:faces+1},(_,i)=>at(1-2*i/faces));
  const P=parts.concat([[a,z-.25],[d,z-.25]]);
  mass(P,v,h,stone,shell);
  const frames=parts.slice(1).map((p,i)=>wallFrame(parts[i],p));
  for(const f of frames)tile(f,v+.021,h-.014);
  return (y,k,row=level)=>{
    for(let i=0;i<faces;i++){
      const f=frames[i];
      glass(f,y,k,1,(i+column)%31,row,.042);
      divider(f,.029,y-.049,k+.021,.156,shell);
      const p=f.L/2;
      quad(panel(f,p-.022,p+.022,y+.012,k-.016,.074),silver);
      rib(b,f,-.019,f.L+.032,y-.091,y+.031,.025,.184,ivory,{ends:false});
      rib(b,f,-.011,f.L+.032,k-.041,k+.061,.022,.177,shell,{ends:false});
    }
  };
}
function towerWindows(f,n,x0=0){
  const spacing=f.L/n;
  for(let i=0;i<n;i++){
    const u=(i+.5)*spacing,w=spacing*.233;
    const y=second+.538,h=cornice-.303;
    glass(f,y,h,1,(i+x0)%31,4,.089,u-w,u+w);
    const lower=second+2.018,upper=third+2.37;
    quad(panel(f,u-w,u+w,lower,upper,.13),jade);
    for(const v of [y,lower,lower+.461,upper-.653,upper,h])
      rib(b,f,u-w,u+w,v-.049,v+.048,.031,.187,ivory,{ends:false});
    for(const k of [u-w,u+w])
      rail(f,k-.044,k+.044,y-.063,h+.041,.196,ivory);
    for(const [p,q]of [[y,lower],[upper,h]])divider(f,u,p,q,.173);
    rail(f,u-w-.129,u+w+.131,y-.119,y-.054,.258,shell);
    rib(b,f,u-w-.103,u+w+.116,h+.041,h+.113,.035,.322,ash);
  }
}

// The heavy border is one storey taller than the window slots.
// The windows over the entrance form a shallow bow across all three
// upper floors, with paired vents set into the straight side bays.
const a0=axis-6.572,a1=axis+6.572;
const door=front,portal=33.838;
{
  const a=westEnd+3.924,d=eastEnd-3.963;
  mass(rect(westEnd+.132,eastEnd-.133,back,front),skirt,roof,stone,shell);
  skyline(westEnd,eastEnd,back,front+.688,-2.961,roof,'#d3d1ca');
  for(const [p,q,n,i]of [[a,a0,9,5],[a1,d,9,17]]){
    const f=south(p,q,front);
    tile(f,first-.397,cornice+.062);
    ribbon(f,first+.186,second-.892,16,i%8,2);
    towerWindows(f,n,i);
    rail(f,.017,f.L-.021,second-.826,second-.428,.266,shell);
    for(let j=0;j<4;j++){
      const u=p+(q-p)*(j+.49)/4;
      lathe(b,u,front+.662,[[.286,porch-.077],[.287,second-.322]],ivory,{sides:10});
      lathe(b,u,front+.662,[[.334,second-.619],[.334,second-.254]],silver,{sides:10});
    }
  }
  const centre=bow(a0,a1,front-.143,1.746,first-.255,cornice+.088,10,7,1);
  for(const [i,y]of [first,second,third].entries()){
    centre(y+.426,y+2.165,i+1);
  }

  // The corner piers stop beside the roof of the two low offices.
  for(const [p,q]of [[westEnd,a],[d,eastEnd]]){
    const v=front+2.813;
    mass(rect(p,q,front-.221,v),skirt,roof+.027,ash,cream);
    for(const f of [south(p,q,v),west(front,v,p),east(front,v,q)])
      tile(f,deck-.471,roof+.013);
    skyline(p,q,front-.181,v,porch,roof,'#dedbd2');
  }
  const edge=front+2.779;
  const f=south(a-.039,d+.036,edge);
  box(a-.039,d+.036,cornice-.061,roof+.053,front-.125,edge,ivory,0,{bottom:true});
  tile(f,cornice-.033,roof+.026);
  rail(f,-.085,f.L+.073,cornice-.082,cornice+.018,.095,ash);
  rail(f,-.041,f.L+.072,roof+.012,roof+.121,.151,shell);
  const title=27.213;
  const type={pushQuad:(_,a,b,c,d)=>lit([a,b,c,d],'amber')};
  signText(type,(u,y,t)=>[u,y,edge+t],name,title,cornice+.588,1.063,
    {d:.141,gap:.49,w:.124});
  viewWalls.push([a,d,front-.028,edge+.181,cornice-.087,roof+.131]);
  const ret=south(axis-5.174,axis+5.174,door);
  tile(ret,deck+.086,first-.344);
  rail(ret,-.034,ret.L+.043,first-.754,first-.3,.394,steel);
}

// Matching pairs of low public rooms. The projecting granite frame
// runs in front of the bowed windows and leaves the entrance open.
{
  for(const side of [-1,1]){
    const a=side<0?westEnd+.447:axis+5.377;
    const d=side<0?axis-5.377:eastEnd-.387;
    const u=a+(side<0?5.849:3.529),x=d-(side>0?5.849:3.529);
    const z=side>0?21.237:21.098,v=z-2.107;
    mass(rect(a,d,front-.447,v),skirt,porch-.023,stone,shell);
    const header=deck+3.867;
    mass(rect(u-.039,x+.041,v-.073,z),header,porch-.013,stone,shell);
    const band=south(u,x,z);
    tile(band,header+.017,porch+.007);
    const inner=bow(u-.038,x+.041,v-.163,1.754,skirt,header+.027,15,2,3);
    inner(deck+.972,header-.268);
    for(const [p,q]of [[a,u],[x,d]]){
      mass(rect(p,q,v-.117,z-.026),skirt,porch,stone,shell);
      const f=south(p,q,z-.026);
      tile(f,deck-2.591,porch);
      const n=f.L>5?2:1;
      for(let i=0;i<n;i++){
        const c=f.L*(i+.5)/n,l=c-.593,r=c+.593;
        const y=deck+.879,h=header-.196;
        glass(f,y,h,1,6+i,1,.104,l,r);
        rail(f,l-.09,r+.09,h-.787,h-.14,.126,sea);
        for(const k of [l,(l+r)/2,r])rail(f,k-.037,k+.037,y-.035,h+.062,.158);
        for(const k of [y,h-.865,h])rail(f,l-.084,r+.084,k-.066,k+.067,.186,shell);
        rail(f,l-.096,r+.093,h+.068,h+.124,.335,grey);
      }
    }
    for(const f of [west(front,z,a),east(front,z,d)]){
      tile(f,deck-.706,porch+.041);
      rail(f,.061,f.L-.026,deck+.056,deck+.181,.131,ash);
    }
    rail(south(a,d,z),-.052,d-a+.092,porch-.198,porch+.039,.14,shell);
    for(const k of [a+.085,d-.094])
      box(k-.091,k+.091,porch-.085,porch+.253,front+.077,z+.093,ivory);
    // Pairs of air handlers sit on plinths against the window band.
    for(const u0 of [a+1.773,a+3.186,d-2.316]){
      const t=front+1.713;
      box(u0-.486,u0+.485,porch-.091,porch+.771,t-.302,t+.269,ash);
      const f=south(u0-.486,u0+.485,t+.269);
      for(let i=0;i<5;i++){
        const y=porch+.138+i*.116;
        rail(f,.114,.856,y,y+.049,.083,steel);
      }
    }
    skyline(a,d,front+.031,z,-1.488,porch,'#dad4c9');
  }
}

// Keep the lit hall behind the sliding leaves, with the two tracks,
// door rails and opening sensors set in front of the tinted glass.
function vestibule(m,z,y,slot,span,leaves,label){
  const head=y+3.098,step=span/leaves;
  const f=south(m-span*.5,m+span*.5,z);
  for(let i=0;i<leaves;i++){
    const a=i*step,d=a+step;
    doors[slot](panel(f,a+.036,d-.036,y+.073,head,.087),leaves-i-1);
    for(const u of [a+.046,d-.046])rail(f,u-.041,u+.041,y+.048,head+.078,.137,silver);
    for(const h of [.127,.988,2.517])
      rib(b,f,a+.074,d-.074,y+h-.04,y+h+.038,.056,.128,ivory);
    const p=i%2?a+.186:d-.186;
    rib(b,f,p-.022,p+.022,y+.736,y+1.476,.193,.241,steel);
    for(const h of [.77,1.433])rib(b,f,p-.024,p+.024,y+h-.024,y+h+.024,.119,.222,ash);
    if(!(i%2)){
      rail(f,d-.186,d+.186,y+2.84,y+2.978,.224,frame);
      lit(panel(f,d+.04,d+.077,y+2.889,y+2.921,.242),'red');
    }
    const u=m-span/2+step*i;
    quad(slab(u+.014,u+step-.012,z+.298,z+1.384,y+.012),steel);
    for(let j=1;j<5;j++)
      quad(slab(u+.022,u+step-.022,z+.313+j*.202,z+.365+j*.202,y+.023),frame);
    quad(slab(u+.011,u+step-.01,z+1.418,z+1.719,y+.014),0xe5bb48);
  }
  for(const s of [-1,1]){
    const u=m+s*(span*.5+.101);
    mass(rect(u-.105,u+.105,z-.096,z+.277),skirt,head+.907,steel);
  }
  rail(f,-.245,f.L+.231,head-.07,head+.855,.212,silver);
  paint(panel(f,-.201,f.L+.219,head+.028,head+.794,.227),389,505,36,44);
  signText(lettering,(u,y,t)=>[u,y,z+t],label,m,head+.194,.414,{d:.287,w:.128,gap:.43});
  viewWalls.push([m-span*.5-.275,m+span*.5+.275,z-.086,z+.306,y+.024,head+.919]);
}
vestibule(axis,door,deck,0,5.619,6,'본관');

// The canopy is open from the entrance to the first step. From below,
// narrow lights reveal the three strips of the recessed soffit.
const portico=deck+4.787,pole=portal-1.941;
const canopyLights=[];
{
  const left=axis-3.431,right=axis+3.431;
  const depth=portal-front;
  wall(rect(left-.117,right+.117,front-.427,portal+.018),portico+.567,portico-.412);
  for(const u of [axis-3.121,axis+3.121]){
    mass(rect(u-.229,u+.229,pole-.302,pole+.302),skirt,portico-.041,stone);
    box(u-.25,u+.25,-.839,deck+.347,pole-.334,pole+.334,grey);
    box(u-.322,u+.322,portico-.323,portico+.478,front-.123,portal-.143,stone,0,{bottom:true});
    box(u-.296,u+.296,portico+.372,portico+.516,front-.135,portal-.236,silver);
    for(const s of [-1,1])
      bar([u,portico-1.075,pole+s*.226],[u,portico-.242,pole+s*.882],.072,ash);
  }
  box(left+.24,right-.24,portico-.093,portico+.21,front-.213,portal-.079,ivory,0,{bottom:true});
  for(let i=0;i<11;i++){
    const v=front+(i+.5)*depth/11;
    box(left+.286,right-.286,portico-.239,portico-.061,v-.072,v+.072,ash,0,{bottom:true});
    for(const u of [axis-1.668,axis+1.668]){
      lit(slab(u-.55,u+.55,v-.057,v+.057,portico-.258).reverse(),'warm');
      canopyLights.push([u,v]);
    }
  }
  const f=south(left,right,portal);
  rail(f,-.056,f.L+.061,portico-.382,portico+.637,.116,steel);
  paint(panel(f,.011,f.L-.012,portico-.337,portico+.581,.131),389,505,36,44);
  signText(lettering,(u,y,t)=>[u,y,portal+t],name,axis,portico-.187,.607,{d:.192,w:.123,gap:.496});
  viewWalls.push([left-.084,right+.084,portal-.205,portal+.213,portico-.411,portico+.668]);
  skyline(left,right,front-.141,portal,portico-.329,portico+.603,'#bac9c8');
}

// The low wings are joined by narrower glazed corridors. A crescent
// on the west end of the upper floor meets the covered walk below it.
const westDoor=-53.631,eastDoor=46.176;
const westLip=12.857,eastLip=12.346;
const sideRoof=deck+9.478,bridge=deck+5.016;
{
  // The upper return also stays within the two metre fence setback.
  const w0=-62.153,w1=-40.794,w2=-49.325,e0=40.469,e1=64.502;
  const northW=-8.997,northE=-12.688;
  mass(rect(-58.213,w1,northW+.281,11.176),skirt,bridge+.073,stone);
  mass(rect(-58.179,w2+.026,10.93,westLip),skirt,bridge+.062,grey);
  mass(rect(e0+.26,e1-.352,northE+.193,eastLip),skirt,bridge+.052,stone);
  const arc=Array.from({length:9},(_,i)=>{
    const a=PI*i/8;
    return [w0+1.522-1.522*sin(a),-3.686+5.273*cos(a)];
  });
  const P=[[w0+1.522,northW],[w1,northW],[w1,11.36],[w2,11.36],
    [w2,13.679],[w0,13.679],[w0,1.587],...arc];
  const Q=[[e0,northE],[e1,northE],[e1,14.233],[50.325,14.233],[50.325,13.116],[e0,13.116]];
  mass(P,bridge,sideRoof,stone,shell);
  mass(Q,bridge,sideRoof+.046,stone,shell);
  for(const [p,q,z,k,n]of [[w0,w1,northW,13.679,4],[e0,e1,northE,14.233,6]]){
    const f=north(p===w0?w0+1.522:p,q,z);
    tile(f,bridge+.034,sideRoof);
    ribbon(f,bridge+.561,sideRoof-1.128,15,n,2);
    const a=e0===p?e0+.26:-58.213,d=q-(e0===p?.352:0);
    const g=north(a,d,z+(e0===p?.193:.281));
    tile(g,deck-3.219,bridge);
    ribbon(g,deck+.957,bridge-.618,13,n,1);
    skyline(p,q,z,k,bridge,sideRoof,'#c5c3be');
    skyline(a,d,z+.282,k-1.31,-2.723,bridge,'#7f9b99');
    for(const v of [z+.158,k-2.584]){
      box(p+.077,q-.197,sideRoof-.085,sideRoof+.226,v-.149,v+.154,ivory);
    }
    box(p+3.823,q-4.619,sideRoof-.082,sideRoof+.746,z+1.734,z+3.925,grey);
  }
  for(let i=0;i<8;i++){
    const f=wallFrame(arc[i],arc[i+1]);
    tile(f,bridge,sideRoof);
    glass(f,bridge+.468,sideRoof-1.027,1,18+i,3);
    rail(f,-.034,.054,bridge+.397,sideRoof-.975,.152,silver);
  }
  for(const u of [w0+.564,-58.633]){
    const z=u<w0+1?13.174:13.023;
    mass(rect(u-.209,u+.209,z-.218,z+.218),skirt,bridge+.017,ash);
  }
  for(const [p,q,z]of [[w0,w2,13.679],[w2,w1,11.36],[e0,50.325,13.116],[50.325,e1,14.233]]){
    const f=south(p,q,z);
    tile(f,bridge-.016,sideRoof);
    ribbon(f,bridge+.793,sideRoof-1.283,ceil((q-p)/1.562),7,3,.085);
    rail(f,-.027,f.L+.026,bridge+.044,bridge+.348,.263,ash);
    // A raised sill sits above the short entrance canopy. Keep a
    // tilted camera in front of this lip as well as the wall behind it.
    viewWalls.push([p-.027,q+.026,z+.023,z+.272,bridge+.036,bridge+.358]);
    rail(f,-.074,f.L+.078,sideRoof-.13,sideRoof+.125,.286,shell);
  }
  for(const [p,q,z]of [[w2+.041,w1-.072,11.176],[51.359,e1-.378,eastLip]]){
    const f=south(p,q,z);
    tile(f,deck-7.928,bridge-.028);
    ribbon(f,deck+.887,bridge-.856,ceil(f.L/1.524),17,4);
  }
  for(const [u,z]of [[westDoor,westLip],[eastDoor,eastLip]]){
    const f=south(u-4.438,u+4.288,z);
    tile(f,deck-1.865,bridge+.007);
    for(const k of [-1,1]){
      const p=u+3.351*k;
      ribbon(south(p-.811,p+.811,z),deck+.099,deck+3.569,2,k>0?17:4,3);
    }
    const a=u-4.464,d=u+4.427,v=z+1.652;
    mass(rect(a,d,z-.027,v),deck+4.229,deck+4.533,steel,ivory);
    lit(slab(a+.296,d-.296,z+1.077,z+1.249,deck+4.201).reverse(),'white');
  }
  vestibule(westDoor,westLip,deck,1,3.791,4,'서관');
  vestibule(eastDoor,eastLip,deck,2,3.819,4,'동관');
  for(const [a,d,v,w]of [[w1-.201,westEnd+.206,-3.475,8.321],
      [eastEnd-.211,e0+.446,-3.538,7.84]]){
    mass(rect(a,d,v,w),skirt,bridge+2.121,frame,ash);
    for(const f of [south(a,d,w),north(a,d,v)]){
      ribbon(f,deck+.113,bridge+1.947,5,17,3);
      rail(f,.024,f.L-.025,deck+3.465,deck+3.749,.293,shell);
    }
    skyline(a,d,v,w,-.42,bridge+2.232,'#376166');
  }
  for(const f of [west(1.593,13.674,w0),east(northE,14.233,e1)]){
    tile(f,bridge+.044,sideRoof);
    ribbon(f,bridge+.813,sideRoof-1.226,ceil(f.L/1.76),11,2);
  }
  for(const f of [west(northW+.284,11.185,-58.213),east(northE+.2,eastLip,e1-.352)]){
    tile(f,deck-7.917,bridge-.016);
    ribbon(f,deck+.913,bridge-.72,ceil(f.L/1.81),14,2);
  }
}

// Staggered rear offices, with a narrower glazed stair tower between
// the wings. The upper rooms stop short of the courtyard edge.
{
  const left=-22.618,right=29.417;
  const w=-24.189,d=-27.352;
  const land=roof-3.779;
  mass(rect(left,3.077,w,back+.448),skirt,land,stone,shell);
  mass(rect(2.311,right,d,back+.182),skirt,land-.078,stone,shell);
  mass(rect(-5.127,5.624,w+.031,back+.81),land-.171,roofBack,ash,ivory);
  for(const [p,q,k,z,h]of [[left,-5.122,w,back,land],[5.612,right,d,back,land-.078]]){
    const g=p===left?west(k,z,p):east(k,z,q);
    for(const f of [north(p,q,k),g]){
      tile(f,-3.519,h-.004);
      const n=ceil(f.L/1.922);
      for(let i=0;i<3;i++){
        const y=[deck+.943,first+.473,second+.604][i];
        ribbon(f,y,y+1.916,n,5*i,i+1);
      }
      rail(f,-.052,f.L+.078,h-.148,h+.132,.358,ivory);
    }
    skyline(p,q,k,z,-1.672,h,'#cecac2');
  }
  const mid=north(-4.876,2.274,w);
  tile(mid,deck-1.059,land);
  for(let i=0;i<4;i++){
    const y=deck+.876+i*3.611;
    ribbon(mid,y,y+2.243,5,5*i,i);
  }
  for(const f of [north(-5.125,5.621,w+.031),east(w+.031,back,5.624),west(w+.031,back,-5.127)]){
    tile(f,land+.011,roofBack-.038);
    ribbon(f,land+1.03,land+3.221,8,19,2);
    rail(f,.006,f.L-.01,roofBack-.424,roofBack-.092,.329,ash);
  }
  skyline(-5.127,5.624,w,back,land-.113,roofBack,'#adada9');
  for(const f of [north(westEnd+.156,left,back),north(right,eastEnd-.155,back),
    west(back,front,westEnd+.132),east(back,front,eastEnd-.133)]){
    tile(f,deck-4.215,roof);
    const n=ceil(f.L/1.829);
    for(const [i,y]of [deck,first,second,third].entries()){
      glass(f,y+.954,y+2.87,n,2*i,1+i);
      rail(f,-.02,f.L+.021,y+.847,y+1.024,.213,silver);
      for(let j=1;j<n;j++){
        const p=j*f.L/n;
        quad(panel(f,p-.047,p+.047,y+1.033,y+2.96,.097),ivory);
      }
    }
    rail(f,-.099,f.L+.098,cornice-.113,cornice+.194,.231,ash);
  }
  const fence=north(left,right,back);
  tile(fence,land-.026,roof);
  glass(fence,third+.921,third+2.749,29,1,5);
}

// Two arcs of solar panels face south. The ribs carry the silver
// leading edge back to short uprights on the deep part of the roof.
{
  for(const [a,d,n]of [[-27.86,-1.845,24],[4.019,22.996,18]]){
    const at=(x,j,k=0)=>{
      const t=j/6;
      return [x,roof+.227+3.641*t*(2-t)+k,11.813-10.477*t];
    };
    const dark=0x384252;
    for(let j=0;j<6;j++){
      paint([at(a,j),at(d,j),at(d,j+1),at(a,j+1)],7,7+n*16-1,496,507);
      quad([at(a,j+1,-.094),at(d,j+1,-.094),at(d,j,-.094),at(a,j,-.094)],dark);
      for(const u of [a,d]){
        const p=[at(u,j,-.105),at(u,j+1,-.105),at(u,j+1,.022),at(u,j,.022)];
        quad(u===d?p:p.reverse(),silver);
      }
    }
    for(const j of [0,6]){
      const p=[at(a,j,-.104),at(d,j,-.104),at(d,j,.024),at(a,j,.024)];
      quad(j===0?p:p.reverse(),silver);
    }
    for(let i=0;i<=n/3;i++){
      const x=a+.146+(d-a-.292)*i/(n/3);
      for(const j of [1,5]){
        const [,h,z]=at(x,j);
        box(x-.069,x+.069,roof-.041,h-.057,z-.067,z+.067,silver);
      }
      bar(at(x,2,-.133),at(x,5,-.078),.066,steel);
    }
    skyline(a,d,1.338,7.132,roof+.103,roof+3.641,'#46587c');
    skyline(a,d,7.143,11.803,roof+.126,roof+2.019,'#58688c');
  }
  for(const i of [-1,0,1]){
    const u=axis+i*2.845,h=top-.193-.844*abs(i),v=12.015;
    box(u-.116,u+.116,roof-.047,roof+.517,v-.114,v+.114,steel);
    lathe(b,u,v,[[.072,roof+.491],[.049,h],[.093,h+.071],[.004,h+.193]],
      silver,{sides:6});
  }
}

// Red and pale pavers around the circle and along the walk to each wing.
for(let j=0;j<21;j++)for(let i=0;i<116;i++){
  const row=floor(j/5),u=i+(row%2)*5;
  const k=floor(u/10),red=k%5===row||k%5===(row+1)%5;
  const l=4*cos(k*9.77+row*3.69)+8*sin(k*4.87+row)+5*rng();
  const c=red?[169,86,62]:[216,185,145];
  const grout=j%5===0||u%10===0;
  setPixel(389+i,47+j,c.map(n=>n+l-(grout?29:0)),[0,0,0]);
}
const asphalt=0x646362,lightKerb=0xd2cbbc,border=0xb2afa9;
const roadV=v=>-.318-.029*(v-37.663);
const crossing=45.36,farSide=65.582;
const bend=50.491;
const brink=32.036,foot=36.622,kerb=-.159;
const westVerge=-59.679,eastVerge=49.746;
const paving=(A,D,C,B)=>paint([A,D,C,B],9,472,79,178);
const path=(A,D,C,B)=>paint([A,D,C,B],389,500,47,66);
// Carry one bake through the two level rectangles and the slope.
// Leave a gap after the regular stone sample ending at column 472.
// The falls in the light line up with the ribs in the canopy above.
{
  const a=-5.832,d=7.235,p=7.94,q=foot;
  for(let j=0;j<=118;j++)for(let i=0;i<=29;i++){
    const u=a+(d-a)*i/29,v=p+(q-p)*j/118;
    let power=0;
    for(const [x,z]of canopyLights)
      power+=1/(1+.531*(x-u)**2+.392*(z-v)**2)**2;
    const seam=i%4===0||j%6===0;
    const fade=min(1,(u-a)/2,(d-u)/2,(v-p)/2,(q-v)/2.321);
    const light=power*fade*(seam?.813:1);
    const t=4.1*cos(floor(i/4)*7.193+floor(j/6)*3.173)-(seam?19:0);
    setPixel(478+i,80+j,[215+t,211+t,204+t],[104*light,76*light,43*light]);
  }
}
function porticoFloor(A,D,C,B){
  const column=P=>478+29*(P[0]+5.832)/(7.235+5.832);
  const row=P=>80+118*(P[2]-7.94)/(foot-7.94);
  paint([D,C,B,A],column(A),column(B),row(A),row(D));
}
// Each end of the public walk grades into the hillside. The east
// wing overlooks a much lower car park. Join the level paving to the
// native terrain beyond it, including the fallback elevation.
{
  // End the banks inside the picket fence to the west and the wire
  // fence to the east. Meet the higher ground on this shorter run.
  const x0=-61.415,x1=64.186;
  const rows=[
    [-18.678,-.586,-2.826,-3.942],
    [7.94,-.68,deck,-4.535],
    [22.104,-.963,deck,-6.437],
    [brink,-1.179,deck,-7.731],
    [foot,-1.362,kerb,-8.303],
    [37.448,-1.406,kerb,-8.397],
    [37.663,-1.408,roadV(37.663),-8.417],
    [crossing,-1.672,roadV(crossing),-9.237],
    [farSide,-2.966,roadV(farSide),-10.178],
  ];
  for(let i=1;i<rows.length;i++){
    const [v,l,y,r]=rows[i-1],[w,m,h,s]=rows[i];
    grade(x0,westVerge,v,w,[l,y,h,m],i<6?turf:asphalt);
    // Continue the grass bank down the east side. Asphalt here
    // would suggest drivers can take a forty percent grade.
    grade(eastVerge,x1,v,w,[y,r,s,h],i===1?border:turf);
    const fill=(a,d,c)=>grade(a,d,v,w,[y,y,h,h],c);
    if(i===2){
      const cuts=[westVerge,-48.466,-38.059,-4.548,6.125,39.488,eastVerge];
      for(let j=1;j<cuts.length;j++)
        fill(cuts[j-1],cuts[j],j===4?porticoFloor:j%3===2?path:paving);
    }else if(i===3||i===4){
      const cuts=[westVerge,-47.838,-32.124,-26.434,-15.171,-10.318,-5.832,
        7.235,11.767,16.593,27.882,33.591,41.398,eastVerge];
      const lane=[asphalt,turf,path,turf,path,stone,porticoFloor,stone,path,turf,path,turf,asphalt];
      for(let j=0;j<lane.length;j++)fill(cuts[j],cuts[j+1],lane[j]);
    }else if(i===8){
      fill(westVerge,-32.344,asphalt);
      fill(-32.344,32.9,turf);
      fill(32.9,eastVerge,asphalt);
    }else fill(westVerge,eastVerge,[asphalt,asphalt,null,null,null,lightKerb,border,asphalt][i]);
  }
  // Keep a through lane between the lawns and leave the guard room
  // and all existing roads outside the replacement.
  const U=[x0,westVerge,-32.344,-5.422,6.86,32.9,eastVerge,x1];
  const A=U.map(x=>x===x0?-2.966:x===x1?-10.178:roadV(farSide));
  const B=[-5.312,-5.288,-6.534,-8.124,-9.019,-9.966,-10.114,-10.058];
  for(let i=0;i<U.length-1;i++){
    grade(U[i],U[i+1],farSide,88.239,[A[i],A[i+1],B[i+1],B[i]],i===2||i===4||i===6?turf:asphalt);
  }
}
// The entrance stair is a continuous walking slope. Separate stone
// nosings, a tactile strip and stepped cheeks mark each shallow rise.
const stair=v=>deck+(kerb-deck)*(v-brink)/(foot-brink);
{
  for(let i=0;i<7;i++){
    const v=brink+(foot-brink)*i/7,w=v+.077;
    const t=(x,z)=>[x,stair(z)+.013,z];
    const a=axis-2.773,d=axis+2.773;
    quad([t(a,w),t(d,w),t(d,v),t(a,v)],grey);
    for(const s of [-1,1]){
      const u=axis+s*2.834;
      box(u-.084,u+.084,stair(v)-.237,stair(v)+.128,v,v+(foot-brink)/7,cream);
    }
  }
  for(let i=0;i<16;i++){
    const a=axis-2.726+i*.342;
    quad(slab(a,a+.328,36.784,37.116,kerb+.018),0xe7b83a);
  }
}

// A low circular bed in the drop-off loop. The white line, paving,
// crossing and drive follow the same southward slope as the asphalt.
const paver=(u,v,y=0)=>[u,roadV(v)+y,v];
const stripe=(a,d,v,w,y,c)=>quad([paver(a,w,y),paver(d,w,y),paver(d,v,y),paver(a,v,y)],c);
const circle=(r,t,h)=>paver(axis+r*cos(t),bend+r*sin(t),h);
{
  const lane=0x555654,white=0xe8e7dc;
  const rings=[[4.822,5.021,.063,lightKerb],[5.023,5.47,.026,lane],
    [5.47,5.614,.026,white],[5.614,11.427,.026,lane]];
  const n=44;
  for(let i=0;i<n;i++){
    const t=i*2*PI/n,s=(i+1)*2*PI/n;
    for(const [a,d,y,c]of rings)
      quad([circle(a,t,y),circle(a,s,y),circle(d,s,y),circle(d,t,y)],c);
    b.pushTri(0,paver(axis,bend,.121),circle(4.826,s,.066),circle(4.826,t,.066),
      i%3?0x78953c:0x809a45);
  }
  // The south side is open to the straight drive. Ease each inner
  // corner into the crossing and set the pavers radially around it.
  const span=6.141;
  stripe(axis-span,axis+span,bend+4.927,farSide,.013,asphalt);
  for(const side of [-1,1]){
    const point=(r,i,h)=>{
      const start=Math.asin((crossing-bend)/r),end=Math.acos(span/r);
      const t=start+(end-start)*i/16;
      return paver(axis+side*r*cos(t),bend+r*sin(t),h);
    };
    for(let i=0;i<16;i++){
      for(const [a,d,y,c]of [[11.396,11.614,.047,cream],[11.614,11.922,.071,border],
        [11.922,14.336,.068,path],[14.336,14.486,.071,ivory]]){
        const p=[point(a,i,y),point(a,i+1,y),point(d,i+1,y),point(d,i,y)];
        if(side<0)p.reverse();
        if(c===path)path(...p);
        else quad(p,c);
      }
    }
    for(const [a,d,y,c]of [[5.872,6.048,.032,white],[6.164,6.4,.049,lightKerb],
      [6.4,8.227,.048,0xbe8667]]){
      const u=axis+side*a,x=axis+side*d;
      stripe(min(u,x),max(u,x),bend+Math.sqrt(14.336**2-span**2),farSide,y,c);
    }
    const x=axis+side*22.372;
    for(let i=0;i<9;i++){
      const v=38.018+i*.803;
      stripe(x-1.903,x+1.903,v,v+.421,.031,white);
    }
    for(const s of [-1,1]){
      const u=x+s*2.504;
      stripe(u-.114,u+.114,37.773,41.185,.032,white);
    }
    const a=axis+side*8.019,d=x-side*2.397;
    stripe(min(a,d),max(a,d),41.065,41.227,.025,white);
  }
  // Empty parking spaces leave the two walks and both crossings clear.
  for(const p of [-56.634,-43.816,39.491]){
    for(let i=0;i<=7;i++){
      const v=47.281+2.492*i;
      stripe(p,p+4.938,v,v+.094,.031,ivory);
    }
    stripe(p-.123,p,47.281,64.822,.034,ivory);
    for(let i=0;i<7;i++){
      const v=48.527+2.492*i;
      stripe(p+.393,p+.615,v-.841,v+.841,.026,frame);
    }
  }
}

// The central pine has two flattened whorls and a small top crown.
// Tuck the roots under the bed and split the leader above eye level.
const needles=[0x396731,0x477b37,0x60913c,0x42652d,0x557734];
function foliage(x,z,y,w,h,d,c,seed){
  addBlob(b,{x,y,z,rx:w,ry:h,rz:d,hex:c,seed,sub:0});
}
function pine(u,v,y,r,i,central=false){
  const a=.143*r,p=u-.224*r,t=y+2.179*r;
  const h=y+3.765*r;
  lathe(b,u,v,[[a*1.61,y-.19],[a*1.219,y+.373],[a,t-.421]],trunk,{sides:8});
  bar([u,t-.477,v],[p,h-.279,v+.142],a,trunk);
  wall(ellipse(u,v,a*1.28,a*1.28,8),t+.479,y-.21);
  const n=central?7:4;
  for(let j=0;j<n;j++){
    const angle=j*2.397+i*.769;
    const tier=j>(central?3:2);
    const k=r*(tier?.832:1.288);
    const x=u+cos(angle)*k,z=v+sin(angle)*k;
    const q=t+(.516+.713*tier+.311*sin(i+j))*r;
    const split=t-.816*r+.978*r*tier;
    bar([u,split,v],[x,q-r*.321,z],.114*r,trunk);
    foliage(x,z,q,r*(1.087+.299*rng()),r*.711,r*1.163,
      needles[(i*2+j)%5],4973+37*i+j);
  }
  foliage(p,v+.169,h-.246*r,1.592*r,.824*r,1.381*r,needles[(i+2)%5],8173+i);
}
pine(axis,bend,roadV(bend)+.069,1.138,0,true);
for(let j=0;j<18;j++){
  const a=j*PI/9;
  const [u,y,v]=circle(3.696,a,.096);
  foliage(u,v,y+.103,1.024,.43,.976,0x729037,7186+j);
}
for(const [i,[x,z,r]]of [[-20.739,27.918,1.058],[22.517,27.819,1.146],
  [-38.767,28.647,1.16],[37.911,28.322,1.21]].entries())pine(x,z,deck,r,i+1);
for(const [i,[x,z,r]]of [[-29.638,49.127,.836],[29.922,49.611,1.077],
  [-17.873,60.485,.945],[18.187,61.091,1.128]].entries())pine(x,z,roadV(z),r,i+5);

// Brick-lined beds beneath the bowed windows. The stone caps are
// held back from the walk around the canopy columns.
{
  for(const side of [-1,1]){
    const x=axis+side*18.722;
    const a=x-11.951,d=x+11.951,v=22.446,w=23.972;
    mass(rect(a,d,v,w),deck-.126,deck+.386,brick,grey);
    box(a-.083,d+.084,deck+.355,deck+.492,v-.081,w+.081,lightKerb);
    box(a+.176,d-.167,deck+.458,deck+.942,v+.113,w-.107,leaf);
    for(let i=0;i<14;i++){
      foliage(a+1.017+1.689*i,w-.789,deck+.953,1.051,.426,.624,
        needles[(i+4)%5],3972+i);
    }
    const p=axis+5.178*side,u=p-1.581,k=p+1.581;
    const low=36.324,high=31.643;
    mass(rect(u,k,high,low),kerb-.194,deck+.178,brick,ash);
    box(u-.049,k+.047,deck+.144,deck+.267,high-.056,low+.058,stone);
    for(let i=0;i<3;i++)
      foliage(p,high+1.142+i*1.183,deck+.618,1.284,1.035,.935,
        needles[(i+3)%5],4765+i);
  }
}

// A pair of lights marks each crossing. Leave an open strip between
// the pots and the drop-off lane, including the tactile paving.
for(const s of [-1,1]){
  for(const v of [36.169,46.884]){
    const x=axis+s*26.182;
    const y=v<foot?stair(v):roadV(v);
    wall(rect(x-.101,x+.101,v-.098,v+.098),y+4.437,y-.27);
    lathe(b,x,v,[[.145,y-.175],[.135,y+.392],[.083,y+.482],[.067,y+4.389]],frame,{sides:7});
    for(const dir of [-1,1]){
      const u=x+dir*.436;
      bar([x,y+3.968,v],[u,y+4.348,v],.061,steel);
      box(u-.267,u+.267,y+4.305,y+4.439,v-.173,v+.173,steel,0,{bottom:true});
      lit(slab(u-.236,u+.236,v-.127,v+.127,y+4.292).reverse(),'warm');
    }
  }
  for(const [i,offset]of [4.133,6.142,8.439,14.213,16.394].entries()){
    const u=axis+s*offset,v=36.944;
    const y=kerb;
    wall(ellipse(u,v,.284,.284,8),y+.691,y-.121);
    lathe(b,u,v,[[.223,y-.093],[.142,y+.23],[.349,y+.414],[.372,y+.539]],
      [0x795144,0x985a3e,0xb97552],{sides:8});
    foliage(u,v,y+.566,.398,.183,.421,leaf,707+i);
    for(let j=0;j<3;j++){
      const t=i*2+j*PI*2/3;
      foliage(u+.167*cos(t),v+.161*sin(t),y+.722,.181,.109,.164,
        i%2?0xb83c43:0xd26247,3202+i+j);
    }
  }
}
skyline(axis-.096,axis+.096,11.929,12.127,roof+.037,top,'#b5bec3');

// The original two rectangles define the neighbouring parking rows.
// Retain their footprints without leaving them inside the new offices.
// Follow the fences as they turn at both wings. The cycle rack is
// outside the south-east corner of the public forecourt.
const plan=project([[-62.996,-32.084],[63.539,-32.084],[64.339,-18.826],
  [64.585,-12.654],[65.602,16.734],[68.073,88.674],[-61.592,88.674],
  [-62.199,29.164],[-62.903,13.115]]);
await writeOffice({id,name,title:'Gwangyang City Hall',gu:'전남 광양시',
  x,z,ry,top,deck,dem:25.4,plan,coll,plat,viewColl,viewWalls,far,
  walls:far.map(()=>0),radius:118,treeRadius:22.139,
  excludeYards:true,preserveYardRows:true,groundsByOutline:true,
  ...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Gwangyang City Hall on Sicheong-ro. Generated by scripts/gen-gwangyang-city-hall.mjs. OpenStreetMap contributors (ODbL), way 497331252. Estimated heights, facade, solar arrays, paving, grades and planting. See audit/regional-landmarks/gwangyang-city-hall.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-16.025,-11.268,17.286,'본관 북서쪽'],[14.012,-11.774,20.58,'본관 북동쪽'],
  [axis,18.417,18.616,'본관 현관'],[-26.301,9.522,19.248,'본관 서쪽'],
  [26.631,9.642,18.97,'본관 동쪽'],[-50.118,.761,17.68,'서관'],
  [52.359,.49,18.411,'동관'],[westDoor,15.387,11.925,'서관 현관'],
  [eastDoor,15.271,11.6,'동관 현관'],[-19.228,33.668,15.912,'서쪽 보행로'],
  [21.118,33.552,16.718,'동쪽 보행로'],[axis,39.142,19.671,'차양 앞'],
  [axis,bend,15.693,'회차로'],[-45.196,39.781,17.623,'서쪽 진입로'],
  [40.843,40.236,15.133,'동쪽 진입로'],[-44.126,57.111,16.636,'서쪽 주차장'],
  [42.384,56.819,14.766,'동쪽 주차장'],[axis,67.421,11.281,'남쪽 진입로'],
]);
