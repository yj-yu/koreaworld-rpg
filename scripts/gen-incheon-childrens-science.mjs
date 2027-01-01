// Incheon Children's Science Museum. Plan based on OpenStreetMap
// contributors (ODbL), building 224903243 inside museum 224903246.
// The published sections give levels 5.8, 11.6 and 17.2 m. Other
// dimensions are estimates. See audit/regional-landmarks/incheon-childrens-science.md.
import {ShapeUtils,Vector2} from 'three';
import {PNG} from 'pngjs';
import {BUCKET,addBlob,addBox,addPolyFrustum,addStrut,addZelkovaTree,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,letters,prism,rect,toWorld} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=-21000,z=1657,ry=-.432,skirt=-7.8,grade=1.334;
// The east landing shares a tile with a paved plaza. Include the
// narrow approach to the very last step to keep planters out of it.
const outline=[
  [-59.26,4.84],[-59.26,-4.84],[-42.62,-4.84],[-42.62,-6.49],[-39.85,-6.49],
  [-39.01,-31.04],[-11.5,-30.49],[-11.5,-32.83],[-9.99,-32.83],[-9.99,-44.85],
  [-2.41,-44.85],[-2.41,-37.04],[3.08,-31.55],[9.96,-31.55],[9.96,-28.19],
  [36.38,-28.59],[36.38,-25.3],[45.47,-25.3],[61.31,-18.36],[64.98,-18.36],
  [64.98,-5.51],[75.34,-5.51],[75.34,5.51],[64.98,5.51],[64.98,26.61],
  [39.84,26.72],[39.74,31.91],[5.66,32.71],[-5.28,28.99],[-37.34,29.83],
  [-36.74,6.16],[-42.62,6.16],[-42.62,4.84]
];
const toPlan=P=>P.map(p=>toWorld(...p,ry).map(q=>+q.toFixed(4)));
const plan=toPlan(outline),coll=[],plat=[],viewColl=[],viewWalls=[];
const white=0xeceae3,chalk=0xd4d1c7,cement=0xaba69d,stone=0x918e89,steel=0x8fa4b1;
const bronze=0x75563e,clay=0xb68665,graphite=0x353c43,ink=0x1b232e,grass=0x719059,lawn=0x84a664;
const {PI,cos,sin,hypot,abs,min,max,round,floor}=Math;
const {MATTE,WATER}=BUCKET;
const facade=civicGlass({seed:224903243,base:[42,90,119],occupancy:.72,rough:.31,metal:.13,
  amber:[[245,183,47],[215,152,52]]});
const {b,glass,lit,uv,night}=facade;
const random=mulberry32(224903246);
const box=(...a)=>addBox(b,...a);
const beam=(p,q,r,col)=>addStrut(b,p,q,r,col);
const quad=(P,c)=>b.pushQuad(MATTE,...P,c);
const stick=(u,v,y,h,r,hex)=>addPolyFrustum(b,{cx:u,cz:v,r0:r,r1:r,y0:y,y1:h,sides:10,hex});
function obstacle(P,y,h){
  coll.push({pts:P,h,...(y===skirt?{}:{low:y})});
}
function block(P,y,h,hex,roofHex=hex){
  prism(b,P,y,h,hex,{bottom:y>skirt,roofHex});
  obstacle(P,y,h);
}
const sign={pushQuad:(_,a,c,d,e)=>lit([a,c,d,e],'white')};
function wall(u,v,du,dv){
  const at=(s,h,d=0)=>[u+du*s-dv*d,h,v+dv*s+du*d];
  const panel=(a,c,y,h,d=0)=>[at(a,y,d),at(c,y,d),at(c,h,d),at(a,h,d)];
  const foot=(a,c,l,r)=>panel(a,c,0,0,0).map((p,i)=>[p[0]-dv*(i<2?l:r),p[2]+du*(i<2?l:r)]);
  return {at,panel,foot};
}

// A coloured porthole can be smaller than one daytime texel.
// Render nine coverage samples per texel before filtering in linear
// light. The larger cutouts also have actual rims in the geometry.
const samples=3,scale=2*samples;
const day=new PNG({width:512*scale,height:512*scale});
function resolveScreen(){
  const size=day.width/samples,out=new PNG({width:size,height:size});
  const linear=Array.from({length:256},(_,i)=>{
    const x=i/255;
    return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
  });
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const k=(j*size+i)*4;
    for(let c=0;c<3;c++){
      let sum=0;
      for(let y=0;y<samples;y++)for(let x=0;x<samples;x++){
        const p=(j*samples+y)*day.width+i*samples+x;
        sum+=linear[day.data[p*4+c]];
      }
      const a=sum/(samples*samples);
      out.data[k+c]=Math.round(255*(a<=.0031308?12.92*a:1.055*a**(1/2.4)-.055));
    }
    out.data[k+3]=255;
  }
  return out;
}
function dot(image,u,v,col){
  const i=(u+image.width*v)*4;
  for(let k=0;k<3;k++)image.data[i+k]=col[k];
  image.data[i+3]=255;
}
for(let j=0;j<512;j++)for(let i=0;i<512;i++){
  const index=(j*512+i)*4;
  const col=facade.day.data.subarray(index,index+3);
  for(let a=0;a<scale;a++)for(let c=0;c<scale;c++)dot(day,scale*i+a,scale*j+c,col);
}
const colours=[[246,77,89],[252,146,49],[254,213,42],[103,203,72],
  [44,197,152],[48,182,218],[56,117,232],[139,91,204],[221,81,167]];
const dark=[4,5,7];
const tint=(col,t)=>col.map(x=>round(x*t));
const under=col=>col.map(x=>round(x*.43+14));
function sample(u,v,p,q){
  dot(night,u,v,q);
  for(let j=0;j<scale;j++)for(let i=0;i<scale;i++)dot(day,scale*u+i,scale*v+j,p);
}
for(const [i,col]of colours.entries()){
  for(let j=415;j<438;j++)for(let u=i*56;u<i*56+56;u++)sample(u,j,tint(col,.81),col);
}
function lens(P,index){
  const ok=P.length===3?b.pushTri(WATER,...P,0xffffff):b.pushQuad(WATER,...P,0xffffff);
  if(!ok)throw Error('Invalid lens');
  for(const p of P)uv.push((index*56+28)/512,426/512);
}
const tex=(row,t,h)=>[(3+506*t)/512,(34+95*row+(20-h)*5.14)/512];
function paint(row,length,holes){
  const rand=mulberry32(67153+row*71);
  const first=32+95*row,n=round(length/1.18);
  const panels=Array.from({length:n},()=>round(rand()*7));
  for(let j=first;j<first+95;j++){
    const h=20-(j-first-2)/5.14;
    for(let i=0;i<512;i++){
      const u=(i-3)*n/506;
      const y=225+panels[max(0,min(n-1,floor(u)))];
      sample(i,j,[y,y,y-3],dark);
    }
    for(let i=0;i<512*scale;i++){
      const q=(i/scale-3)*n/506;
      if(abs(q-round(q))<.022||abs(h-11.6)<.061){
        for(let k=0;k<scale;k++)dot(day,i,j*scale+k,[186,187,185]);
      }
    }
  }
  // Distribute small portholes in loose groups of colours. Keep the
  // rim of each large cutout clear and leave a web between neighbours.
  const seen=[...holes];
  for(let k=0;k<2180;k++){
    const s=.24+rand()*(length-.48),y=2.8+rand()*16.95;
    const r=.075+.263*rand()**3;
    if(row===0&&s>33.81&&s<51.08&&y>16.66)continue;
    if(seen.some(p=>(s-p.s)**2+(y-p.y)**2<(p.r+r+.139)**2))continue;
    seen.push({s,y,r});
    const ir=round(5+2.8*sin(s*.179+row*1.64+y*.23)+rand()*2.3)%colours.length;
    const col=colours[ir],hue=rand()<.39?under(col):[41,42,48];
    const lamp=tint(col,.47+rand()*.47);
    const [u,v]=tex(row,s/length,y).map(t=>512*t),dx=506*r/length,dz=r*5.14;
    for(let j=floor(v-dz-1);j<=v+dz+1;j++)for(let i=floor(u-dx-1);i<=u+dx+1;i++){
      const q=hypot((i+.5-u)/dx,(j+.5-v)/dz);
      if(q<1.05)dot(night,i,j,lamp);
      if(q>2.75)continue;
      for(let a=0;a<scale;a++)for(let d=0;d<scale;d++){
        const z=(j+(d+.5)/scale-v)/dz;
        const t=hypot((i+(a+.5)/scale-u)/dx,z);
        if(t<1)dot(day,i*scale+a,j*scale+d,t>.76?(z<0?[65,56,49]:[135,125,114]):hue);
      }
    }
  }
}

// A separate strip for the atrium. Taller panes reflect the plaza at
// the bottom and the sky along their heads. A band of light and low
// partitions appear behind them after sundown.
for(let i=0;i<512;i++)for(let j=440;j<476;j++){
  const t=(j-440)/36,p=i%16,glint=16*sin(i*.081)+3*(p/16);
  const q=(1-t)*47+glint+(p===1?18:0);
  const dt=[33+q*.81,75+q,99+q];
  const k=(i%32)<2?.21:p===8?.84:.66+.18*cos(i*.05);
  const nt=t<.26?[82,130,163]:t<.31?[182,201,215]:t<.49?[106,125,130]:
    t<.77?[204,183,139]:t<.82?[239,238,223]:[86,108,121];
  sample(i,j,dt,tint(nt,k));
}
function lobby(P,n,offset=0){
  const x0=(16*offset+.5)/512,x1=(16*(offset+n)-.5)/512;
  if(x1>1||!b.pushQuad(WATER,...P,0xffffff))throw Error('Invalid atrium');
  uv.push(x0,475/512,x1,475/512,x1,441/512,x0,441/512);
}

// Each line is in viewing order from left to right. A station gives
// the plan position, soffit level and coping above the entrance floor.
// The folds fall at the two returns in the footprint. The eaves rise
// over the east door and continue around the glazed corner of the hall.
function bend(u,v,r,angle,lo,hi){
  return Array.from({length:6},(_,i)=>{
    const a=angle-PI*(i+1)/12;
    return [u+r*cos(a),v+r*sin(a),lo,hi];
  });
}
const eastLine=[[39.08,28.14,4.85,17.87],[39.21,20.3,4.43,17.87],
  [39.39,10.07,3.52,17.87],[39.5,6.34,3.48,17.87],
  [39.38,4.99,3.68,17.93],[38.77,3.31,4.73,18.07],
  [36.54,-2.83,8.72,18.52],[35.95,-4.56,9.32,18.69],
  [35.71,-5.83,9.37,18.82],[35.7,-10.06,8.81,19.13],
  [35.69,-16.4,9.13,19.2],[35.67,-24.72,9.52,19.2],
  ...bend(32.57,-24.72,3.1,0,9.52,19.2)];
const northLine=[eastLine.at(-1),[21.3,-27.66,9.27,19.2],[6.26,-27.41,8.36,19.2],
  [2.14,-28.14,9.86,19.1],[-1,-28.95,10.17,18.99],
  [-4.62,-29.63,9.7,18.74],[-19.83,-29.95,6.19,18.02],
  [-35.23,-30.24,7.02,17.89],...bend(-35.23,-27.14,3.1,-PI/2,7.02,17.89)];
const westLine=[northLine.at(-1),[-38.73,-16.22,7.41,17.89],[-39.08,-7.08,6.57,17.89],
  [-38.91,-5.46,8.36,17.89],[-36.26,4.51,9.51,17.89],[-36.04,6.04,8.81,17.89],[-36.12,9.58,7.6,11.95],
  [-36.28,17.16,5.38,11.95],[-36.45,26.13,5.02,11.95],
  ...bend(-33.45,26.13,3,-PI,5.02,11.95)];
const southLine=[westLine.at(-1),[-20.88,28.88,5.16,11.95],[-13.1,28.55,5.15,11.95],[-5.17,28.27,4.87,11.95],
  [4.21,31.51,4.16,15.64],[6.2,31.87,4.04,16.26],[17.04,31.64,4.33,17.14],
  [27.11,31.43,4.57,17.72],[35.98,31.24,4.85,17.87],
  ...bend(35.98,28.14,3.1,PI/2,4.85,17.87)];
const edges=[eastLine,northLine,westLine,southLine];
const contour=edges.flatMap(P=>P.slice(0,-1).map(([u,v])=>[u,v]));
function screen(row,line){
  const spans=line.slice(1).map(([x,z],i)=>hypot(x-line[i][0],z-line[i][1]));
  const length=spans.reduce((a,c)=>a+c,0),holes=[];
  let start=0;
  for(let j=0;j<spans.length;j++){
    const [u,v,y,h]=line[j],[a,c,k,g]=line[j+1],width=spans[j];
    const f=wall(u,v,(a-u)/width,(c-v)/width);
    const at=(s,y,d=0)=>f.at(s,grade+y,d);
    const frame=[[0,y],[width,k],[width,g],[0,h]];
    const large=row===0&&j===10;
    const loops=[],cutouts=large?1:round(width/4.36);
    if(width>2.38)for(let i=0;i<cutouts;i++){
      const t=large?.626:(i+.47+.104*(random()-.5))/cutouts,s=width*t;
      const low=y+(k-y)*t,high=h+(g-h)*t;
      const centre=large?14.321:min(row===0&&start+s>33.81?15.57:19,low+(.21+random()*.59)*(high-low));
      const r=large?2.013:min(.54+random()*.467,s-.38,width-s-.38);
      if(r<.42)continue;
      holes.push({s:start+s,y:centre,r});
      const index=round((start+s)*.25+row*1.9+random()*1.89)%colours.length;
      const ring=large?ellipse(0,0,2.221,1.436,24).map(([u,v])=>
        [s+.74*u-.6726*v,centre+.6726*u+.74*v]):ellipse(s,centre,r,r*(.78+random()*.34),12);
      loops.push(ring);
      // The painted microperforations share a panel with actual
      // recessed discs. A dark lining separates each disc from the skin.
      for(let m=0;m<ring.length;m++){
        const p=ring[m],q=ring[(m+1)%ring.length];
        quad([at(...p),at(...q),at(...q,-.151),at(...p,-.151)],m<6?graphite:stone);
        const face=[at(s,centre,-.152),at(...p,-.152),at(...q,-.152)];
        if(large)b.pushTri(MATTE,...face,ink);
        else lens(face,index);
      }
    }
    const all=[frame,...loops].flat(),vec=loop=>loop.map(p=>new Vector2(...p));
    if(loops.length){
      for(const idx of ShapeUtils.triangulateShape(vec(frame),loops.map(vec))){
        const points=idx.map(i=>all[i]);
        if(!b.pushTri(WATER,...points.map(p=>at(...p)),0xffffff))throw Error('Invalid screen triangle');
        for(const [s,t]of points)uv.push(...tex(row,(start+s)/length,t));
      }
    }else{
      if(!b.pushQuad(WATER,...frame.map(p=>at(...p)),0xffffff))throw Error('Invalid panel');
      for(const [s,t]of frame)uv.push(...tex(row,(start+s)/length,t));
    }
    // The soffit returns to the glass at every bend. Use absolute
    // coordinates on the inset so adjoining panels share their edge.
    const inner=(u,v,y)=>[u*(u>0&&abs(v)<9?.731:.802),grade+y,v*.8];
    quad([at(0,y),inner(u,v,y),inner(a,c,k),at(width,k)],clay);
    quad([at(0,h),at(width,g),inner(a,c,g),inner(u,v,h)],white);
    quad([inner(a,c,k),inner(u,v,y),inner(u,v,h),inner(a,c,g)],chalk);
    if(row===0&&j>=3&&j<=5)viewColl.push(coll.length);
    obstacle([[u,v],[a,c],[inner(a,c,g)[0],c*.8],[inner(u,v,h)[0],v*.8]],grade+min(y,k),grade+max(h,g));
    beam(at(0,h),at(width,g),.059,chalk);
    beam(at(0,y),at(width,k),.045,steel);
    start+=width;
  }
  paint(row,length,holes);
}
edges.forEach((line,i)=>screen(i,line));
letters(b,'인천광역시 어린이과학관',{x:35.766,y:grade+17.164,z:-14.34,h:1.174,
  depth:.025,weight:.127,hex:0x24547a,dir:[0,-1]});

// The two ends of the long gallery recess into the glass. Continue
// the recesses down the plinth so both thresholds have a level floor.
const nave=[[36.92,28.42],[36.92,5.14],[30.6,5.14],[30.6,-5.23],
  [34.18,-5.23],[34.18,-24.64],[33.91,-25.61],[32.87,-26.14],
  [-11.31,-26.14],[-11.31,-27.38],[-36.84,-27.38],[-36.84,-5.77],
  [-30.92,-5.77],[-30.92,5.44],[-34.8,5.44],[-34.8,27.12],
  [-11.45,27.12],[6.63,28.42],[15.38,28.42]];
const level=grade+11.65;
prism(b,nave,skirt,grade,graphite);
prism(b,nave,grade+10.52,level,cement,{bottom:true});
viewColl.push(coll.length);
obstacle(nave,skirt,level);

function jamb(f,s,y,h,w,d,D,hex){
  const {at}=f,a=s-w/2,c=s+w/2;
  quad(f.panel(a,c,y,h,D),hex);
  quad([at(a,y,d),at(a,y,D),at(a,h,D),at(a,h,d)],hex);
  quad([at(c,y,D),at(c,y,d),at(c,h,d),at(c,h,D)],hex);
}
const lobbyBays=[11,3,6,2,10,1,1,22,0,0,0,3,6,2,0,0,0,0,10];
function elevation(i){
  const [u,v]=nave[i],[a,c]=nave[(i+1)%nave.length];
  const L=hypot(a-u,c-v),f=wall(u,v,(a-u)/L,(c-v)/L);
  const at=(s,t,d)=>f.at(s,grade+t,d);
  const panel=(a,c,y,h,d)=>f.panel(a,c,grade+y,grade+h,d);
  const strip=(a,c,y,h,d,hex)=>quad(panel(a,c,y,h,d),hex);
  const n=lobbyBays[i];
  if(n){
    lobby(panel(0,L,0,10.52),n,(i*3)%(33-n));
    strip(0,L,.01,.145,.04,ink);
    const full=[2,3,4,5,6,7,11,12,13].includes(i);
    for(let k=0;k<=n;k++)
      jamb(f,L*k/n,grade,grade+(full?10.36:5.7),full?.083:.072,0,.102,k%3?steel:chalk);
    const low=i===0||i===18;
    for(const y of low?[2.88]:[3.49,6.17])
      strip(0,L,y-.035,y+.035,.034,graphite);
    if(i===0||i===18)for(let k=0;k<n;k++){
      strip(L*k/n+.061,L*(k+1)/n-.06,.87,.913,.027,chalk);
      if(k%3===0)lit(panel(L*k/n+.129,L*(k+1)/n-.147,2.72,2.779,.053),'warm');
    }
  }else{
    strip(0,L,0,10.52,0,0x726a65);
    if(L>3){
      const tall=i===10;
      const rows=tall?9:8;
      for(let j=0;j<rows;j++){
        const y=j*.841,h=y+.822;
        let s=0;
        while(s<L-.05){
          const w=s===0&&j%2?.931:1.51+random()*1.97;
          const q=s+w+1>L?L:s+w;
          const hue=[0x958d85,0x928883,0xa0978d,0xa99c8f,0x9d958d,0x928879][floor(random()*6)];
          strip(s+.012,q-.012,y,h,.017,hue);
          s=q;
        }
      }
      strip(0,L,0,.255,.039,graphite);
    }
    if(i===15)for(const a of [.53,11.78]){
      strip(a-.095,a+10.34,.5,4.83,.059,graphite);
      glass(panel(a,a+10.18,.63,4.7,.09),8,1,7,0);
      for(let j=0;j<=8;j++)jamb(f,a+j*10.18/8,grade+.61,grade+4.7,.065,.092,.16,chalk);
    }
    if(i===10||i===14){
      const a=i===10?L-5.2:2.55;
      strip(a-.07,a+4.19,3.24,5.92,.056,graphite);
      for(let j=0;j<16;j++)strip(a+j*.261,a+j*.261+.081,3.29,5.86,.075,cement);
    }
  }
  return {f,L,at,panel,strip};
}
const walls=nave.map((_,i)=>elevation(i));
// Three separate strips in the unused lower right of the atlas.
function entrance(i,s,n,w,h,slot){
  const pane=facade.entrance({left:130+slot*124,top:478,leaves:n,slot,glow:[1,.52,.71][slot],sample});
  const {f}=walls[i];
  const base=i===12?2.798:grade;
  const panel=(a,c,y,h,d)=>f.panel(a,c,y+base,h+base,d);
  const strip=(a,c,y,h,d,hex)=>quad(panel(a,c,y,h,d),hex);
  const a=s-n*w*.5,c=s+n*w*.5;
  strip(a-.18,c+.18,0,h+.185,.134,graphite);
  for(let j=0;j<n;j++){
    const l=a+j*w,r=l+w;
    pane(panel(l,r,.045,h-.15,.152),j);
    strip(l,r,.055,.216,.186,steel);
    strip(l,r,1.05,1.191,.185,0x277699);
    for(const t of [.079,.529])lit(panel(l+t*w,l+(t+.38)*w,1.116,1.138,.194),'frost');
    // Both pairs of automatic doors and the two narrower north
    // leaves meet in the middle. Tie each pull back to its own pane.
    if(j===n/2-1||j===n/2){
      const mid=j===n/2-1?r-.117:l+.117;
      jamb(f,mid,base+.81,base+1.48,.051,.202,.304,white);
      for(const d of [.866,1.381])
        jamb(f,mid,base+d,base+d+.042,.033,.15,.239,steel);
    }
  }
  for(let j=0;j<=n;j++)
    jamb(f,a+j*w,base,base+h,.089,.153,.246,j===0||j===n?white:steel);
  strip(a-.13,c+.13,h-.155,h+.125,.249,white);
  lit(panel(a-.105,c+.105,h-.193,h-.162,.256),'warm');
  for(const t of [a-.105,c+.105])
    jamb(f,t,base,base+h+.124,.147,.113,.253,white);
  if(i===2)viewColl.push(coll.length,coll.length+1);
  obstacle(f.foot(a-.188,c+.188,.01,.254),base,base+h+.18);
  obstacle(f.foot(s-.145,s+.145,.152,.304),base+.81,base+1.48);
}
entrance(2,5.14,4,1.368,3.07,0);
entrance(7,39.07,2,.967,2.49,1);
entrance(12,5.77,4,1.491,3.23,2);
letters(sign,'인천광역시 어린이과학관',{x:34.406,y:grade+5.88,z:-15.68,h:.734,depth:.027,weight:.081,dir:[0,-1]});
for(let i=0;i<6;i++){
  const w=1.034+.594*random();
  lit(walls[4].panel(5.89+i*1.52,5.89+i*1.52+min(w,1.429),5.552,5.639,.22),'frost');
}

// Windows of the projecting exhibit on the north wall. Its pleats
// vary in depth, with a gold rib separating each pair of colours.
const ribbon=[5,5,2,2,1,5,6,4,5,1,2,2,5,5,4,1,2,5];
function pod(i,t){
  const a=(t-.5)*PI,s=23.63+i*.936;
  const bulge=1+sin(i*.58)*.091;
  return walls[7].at(s,5.057+2.035*bulge*sin(a)+.134*cos(i*.37),.139+4.346*bulge*cos(a));
}
for(const [i,col]of ribbon.entries()){
  for(let j=0;j<9;j++){
    const p=pod(i,j/9),q=pod(i,(j+1)/9);
    lens([p,pod(i+1,j/9),pod(i+1,(j+1)/9),q],col);
    if(i%2===0)beam(p,q,.028,bronze);
  }
}
for(const i of [0,ribbon.length]){
  for(let j=0;j<9;j++){
    const p=pod(i,j/9),q=pod(i,(j+1)/9),r=pod(i,.5);
    r[2]=-26.25;
    b.pushTri(MATTE,r,...(i?[q,p]:[p,q]),graphite);
  }
}
obstacle(walls[7].f.foot(23.63,40.48,.02,4.69),grade+2.73,grade+7.51);

// The auditorium sits under the north half of the roof. At the centre
// of the plan a long clerestory looks towards the stepped lawn.
const slab=grade+17.2,top=grade+19.9;
const northRoof=[[-35.29,-27.27],[31.85,-25.32],[33.77,-23.71],
  [36.46,28.36],[18.57,28.36],[18.57,1.07],[-35.29,1.07]];
block(northRoof,level,slab,cement,0xe7e5d9);
const westRoof=rect(-33.61,-22.61,1.07,26.82);
block(westRoof,level,slab-.138,stone,0xcec7b7);
const atrium=rect(-22.61,18.57,-10.63,4.96);
const rake=P=>P.map(([u,v])=>[u,v-(v>0?2.67:0)]);
const cap=rake(atrium);
for(let i=0;i<4;i++){
  const j=(i+1)%4,[[u,v],[a,c]]=[atrium[i],atrium[j]];
  const L=hypot(a-u,c-v);
  const p=(t,s)=>[a+(u-a)*t,level+(top-.258-level)*s,
    c+(v-c)*t-2.67*s*((cap[j][1]<c?1:0)*(1-t)+(cap[i][1]<v?1:0)*t)];
  const at=(t,s)=>p(t/L,s);
  if(i===2||i===0){
    const k=i===2?0:.666;
    lobby([at(0,k),at(L,k),at(L,1),at(0,1)],22);
    for(let j=0;j<=22;j++)
      beam(p(j/22,k),p(j/22,1),j%2?.043:.071,j%2?steel:chalk);
  }else quad([at(0,0),at(L,0),at(L,1),at(0,1)],chalk);
}
box(-23.03,19,top-.26,top,-11.1,2.78,white,MATTE,{bottom:true});
obstacle(atrium,level,top);

// The stone attic stands above a low section of the south screen.
// The top edge then falls to meet the rising perforated parapet.
const lintel=grade+17.84;
const attic=[[-34.71,27.841],[-11.26,27.841],[4.41,27.841]];
for(const i of [0,1]){
  const u=attic[i][0],a=attic[i+1][0],h=i?grade+13.73:lintel;
  const S=wall(u,27.841,1,0);
  const f=(t,y,d)=>S.at(t,y,d);
  const height=s=>lintel+(h-lintel)*(s/(a-u));
  const P=rect(u,a,26.41,27.841);
  prism(b,P,level,x=>height(x-u),stone);
  quad([f(0,lintel),f(a-u,h),f(a-u,h,-1.431),f(0,lintel,-1.431)],chalk);
  obstacle(P,level,lintel);
  for(let j=0;j<10;j++){
    const lo=level+j*.633,hi=lo+.617;
    const rowEnd=i?min(a-u,(lintel-hi)*(a-u)/(lintel-h)):a-u;
    for(let s=0;s<rowEnd-.14;){
      const k=min(rowEnd,s+(s===0&&j%2?.856:2.1+random()*1.46));
      quad(S.panel(s+.011,k-.012,lo,hi,.016),[0xafa89f,0xa49d95,0xa39c92][floor(3*random())]);
      s=k;
    }
  }
  if(i===0)for(const a of [.86,11.94]){
    quad(S.panel(a-.082,a+10.299,level+.37,level+3.053,.044),graphite);
    glass(S.panel(a,a+10.2,level+.458,level+2.96,.071),8,1,3,1);
    for(let j=0;j<=8;j++)jamb(S,a+j*10.2/8,level+.397,level+3.021,.072,.071,.169,chalk);
    for(const t of [1.01,4.16,7.48,9.19])
      lit(S.panel(a+t,a+t+.37,level+3.45,level+3.54,.088),'warm');
  }
}
const green=level+.34;
box(-22.61,18.57,level,green,4.904,26.41,grass);
box(-22.61,18.57,green,green+.02,4.941,6.52,cement);
for(let i=0;i<13;i++){
  const x=-19.22+i*.916,y=green+3.21-i*.25;
  const edge=max(green,y-.25),colour=i%2?grass:lawn;
  if(edge>green)box(x,x+.916,green,edge,9.44,26.31,colour);
  box(x,x+.819,edge,y,9.44,26.31,colour);
  box(x+.819,x+.916,edge,y+.012,9.44,26.31,bronze);
}
box(-22.72,-19.22,green,green+3.21,9.44,26.31,lawn);
obstacle(rect(-22.62,-7.31,9.44,26.31),level,green+3.21);
for(const [u,v,r,dy]of [[-20.93,20.47,1.347,3.21],[-12.42,14.16,1.3,1.96],
  [3.01,18.04,2.07,0],[10.69,8.99,.963,0]]){
  const y=green+dy;
  const bed=(s,h)=>ellipse(u,v,r*s,r*h,16);
  block(bed(1,1),green-.02,y+.462,clay,bronze);
  prism(b,bed(.86,.86),y+.46,y+.514,grass);
  for(let i=0;i<5;i++){
    const a=i*PI*.4;
    stick(u+r*.592*cos(a),v+r*.592*sin(a),y+.509,y+.705+random()*.34,r*.256,i%2?grass:lawn);
  }
}
// Roof plant and screen facing the garden.
for(let i=0;i<4;i++){
  const u=-32.05+i*2.159;
  box(u,u+1.941,slab-.14,slab+1.265,3.21,5.56,steel);
  prism(b,ellipse(u+.97,4.34,.763,.763,12),slab+1.265,slab+1.406,graphite);
  for(let j=0;j<7;j++)
    box(u+.41,u+1.53,slab+1.404,slab+1.451,3.947+j*.142,4+j*.142,stone);
}
for(const [u,v,r,i,h]of [[26,-15,3.771,6,slab],[-14,-15.81,1.96,5,slab],
  [1.14,-17.18,2.38,2,slab],[-24.3,-19.04,1.41,3,slab],[22.04,19.1,1.41,5,slab],
  [21.7,6.14,1.14,0,slab],[22.91,13.1,.781,2,slab],[-12,-5,1.18,4,top],[2,-5,2.19,2,top]]){
  const ring=ellipse(u,v,r,r,20);
  prism(b,ring,h,h+.054,chalk,{top:false});
  for(let j=0;j<20;j++){
    const pt=([x,z])=>[x,h+.054,z];
    lens([[u,h+.054,v],pt(ring[(j+1)%20]),pt(ring[j])],i);
  }
}

// Split the forecourt at the two changes in grade. Its coordinates
// turn with the building, while the walking planes use world offsets.
function paved(P,y,hex=chalk){
  prism(b,P,skirt,y,stone,{roofHex:hex});
  plat.push({pts:toPlan(P),slope:[y,0,0]});
}
function incline(P,y,du,dv,hex){
  const [dx,dz]=toWorld(du,dv,ry),at=(u,v)=>y+u*du+v*dv;
  prism(b,P,skirt,at,stone);
  quad([...P].reverse().map(([x,z])=>[x,at(x,z),z]),hex);
  plat.push({pts:toPlan(P),slope:[y,dz,0,dx]});
}
const driveway=grade+.033*21;
const paving=(u,v)=>grade+.033*max(0,u-40)+.079*max(0,v-5);
paved(rect(30.6,40,-5.23,5),grade);
paved(rect(34.18,40,-24.58,-5.23),grade);
incline(rect(36.92,40,5,26),grade-.395,0,.079,chalk);
incline(rect(40,61,-17.71,5),grade-1.32,.033,0,chalk);
incline(rect(40,61,5,26),grade-1.715,.033,.079,chalk);
incline([[40,-24.58],[45.32,-24.58],[61,-17.71],[40,-17.71]],grade-1.32,.033,0,chalk);
function mark(u,a,v,c,col,dy=.016){
  quad([[u,c],[a,c],[a,v],[u,v]].map(([x,z])=>[x,paving(x,z)+dy,z]),col);
}
for(const [u,a]of [[30.62,40],[40,61]]){
  for(const v of [-4.33,-2.11,-1.48,.917,3.04,4.57])mark(u,a,v,v+.139,stone);
  mark(u,a,-1.28,-.82,0x4782af);
  mark(u,a,-.81,-.69,steel);
  const start=max(u,31.851);
  mark(start,a,-.089,.321,0xe3ab36);
  for(let i=0;i<3;i++)mark(start,a,-.06+i*.14,-.014+i*.14,0xffcf61,.024);
}
// Longitudinal joints stop at every transverse band. Drawing both
// all the way through would double the sloping face at each crossing.
const bands=[];
function band(u,a,v,c,col){
  mark(u,a,v,c,col);
  bands.push([u,a,v,c]);
}
for(const [u,a]of [[36.94,40],[40,61]])for(let i=0;i<15;i++){
  const v=5.043+i*1.37;
  band(u,a,v,v+.098,i%4?cement:stone);
}
for(const [u,a,v]of [[34.19,40,-24.57],[40,45.29,-24.57],[45.29,61,-17.7]])
  for(let c=-5.63;c>v;c-=1.62)band(u,a,c,c+.116,stone);
bands.sort((a,b)=>a[2]-b[2]);
for(let i=0;i<23;i++){
  const u=40.39+i*.913;
  const a=u+(i%7?.038:.211),joint=i%7?cement:stone;
  for(const [v,c] of [[-17.68,-4.34],[5.01,25.97]]){
    let start=v;
    for(const [l,r,z,end] of bands){
      if(r<=u||l>=a||end<=start||z>=c)continue;
      if(z>start)mark(u,a,start,z,joint);
      start=end;
    }
    if(start<c)mark(u,a,start,c,joint);
  }
  for(let j=-4;j<=4;j++){
    if(j===0||j===-1||(j+i)%2)continue;
    mark(u,min(60.99,u+.888),j*.913,j*.913+.874,0xc8c6bf,.008);
  }
}

// A broad flight descends through the ground in all three terrain
// modes. A longer intermediate tread divides it into two flights.
function flight(f,w,y,tread,rise,n,du,dv,cross=0){
  const [x0,,z0]=f.at(0,0);
  let d=0;
  for(let i=1;i<=n;i++){
    const end=d+(i===Math.ceil(n/2)?1.624:tread),h=y-i*rise;
    const P=f.foot(-w,w,d,end);
    const col=i%2?0xc9c6bd:chalk;
    // Let the treads drain towards the lower plaza. Introduce the
    // crossfall at the east entrance gradually over nine risers so
    // both outer treads join the same level threshold.
    const fall=dv+cross*min(i/9,1);
    const intercept=h-du*x0-fall*z0;
    incline(P,intercept,du,fall,col);
    const band=(P,r,hex)=>quad(P.reverse().map(([x,z])=>[x,intercept+x*du+z*fall+r,z]),hex);
    band(f.foot(-w,w,end-.079,end),.012,stone);
    for(const s of [-1,1]){
      const a=s*(w-.41);
      band(f.foot(a-.086,a+.086,d+.036,end-.118),.013,0xd7ad51);
    }
    d=end;
  }
}
flight(wall(61,0,0,-1),4.79,driveway,.48,.123,26,-.027,0,.009);
paved(rect(-10.78,-1.89,-32.11,-26.14),grade,cement);
flight(wall(-6.2,-32.11,-1,0),3.07,grade,.65,.122,17,0,.026);
const rear=2.798;
paved(rect(-41.9,-30.92,-5.77,5.44),rear,cement);
incline(rect(-58.54,-41.9,-4.12,4.12),rear+41.9*.191,.191,0,cement);
for(const d of [-3.93,-1.91,1.91,3.93])
  flat(b,rect(-41.886,-30.944,d,d+.098),rear+.013,stone);

// Three flared reflectors by the tactile route. Tilt each rim toward
// a different part of the plaza. The coloured discs sit on the flare.
const plazaSeat=0xc38563;
function reflector(u,v,H,turn,k){
  const bottom=paving(u,v),y=bottom+H,n=16;
  const profile=[[.175,-H-.055],[.128,-H+.21],[.123,-1.767],[.23,-1.33],
    [.391,-.983],[.733,-.578],[1.214,-.259],[1.38,-.176],[1.38,0],[1.287,-.034]];
  const p=(a,r,t)=>[u+r*cos(a),y+t+.332*r*cos(a-turn),v+r*sin(a)];
  for(let i=0;i<n;i++){
    const l=2*PI*i/n,r=2*PI*(i+1)/n;
    for(let j=0;j<profile.length-1;j++){
      const a=profile[j],c=profile[j+1];
      quad([p(r,...a),p(l,...a),p(l,...c),p(r,...c)],j%3?white:0xe2e1d9);
    }
    const rim=profile.at(-1);
    if(k===1)lens([p(0,0,-.038),p(r,...rim),p(l,...rim)],6);
    else b.pushTri(MATTE,p(0,0,-.038),p(r,...rim),p(l,...rim),steel);
  }
  for(let i=0;i<6;i++){
    const a=turn+2*PI*i/6,low=i%2===0;
    const r=low?.484:1.037,t=low?-.939:-.442;
    const circle=(x,z)=>{
      const d=r+.734*z;
      return p(a+x/d,d+.041,t+z*(low?.868:.509));
    };
    const loop=ellipse(0,0,low?.139:.176,low?.22:.185,10);
    for(let j=0;j<loop.length;j++)
      lens([circle(0,0),circle(...loop[(j+1)%10]),circle(...loop[j])],[6,5,7,5,6,4][(i+k)%6]);
  }
  obstacle(ellipse(u,v,.191,.191,8),bottom,y-1.116);
  obstacle(ellipse(u,v,1.38,1.38,12),y-1.116,y+.47);
}
const roundel=ellipse(51.193,-9.73,5.37,4.94,28);
for(let i=0;i<roundel.length;i++){
  const p=(j,k)=>{
    const [x,z]=roundel[j%roundel.length];
    const u=51.193+(x-51.193)*k,v=-9.73+(z+9.73)*k;
    return [u,paving(u,v)+.038,v];
  };
  const next=i+1;
  quad([p(i,.922),p(next,.922),p(next,1),p(i,1)],i%2?clay:0xc99e83);
  b.pushTri(MATTE,p(0,0),p(next,.922),p(i,.922),i%4?0xd6c9bc:0xdccfc4);
}
reflector(49.223,-7.301,3.87,1.29,0);
reflector(52.609,-8.618,4.56,3.97,1);
reflector(50.17,-10.813,3.592,5.41,2);
function stool(u,v,turn){
  const y=paving(u,v);
  stick(u,v,y-.014,y+.369,.251,steel);
  stick(u,v,y+.349,y+.497,.713,plazaSeat);
  const at=(s,t,d)=>[u-s*sin(turn)+d*cos(turn),y+t,v+s*cos(turn)+d*sin(turn)];
  const dish=(a,r,d)=>at(r*cos(a),1.18+r*.458*sin(a)+d*.888,r*.888*sin(a)-d*.458);
  for(let i=0;i<16;i++){
    const l=2*PI*i/16,r=2*PI*(i+1)/16;
    quad([dish(l,.634,.078),dish(r,.634,.078),dish(r,.634,-.064),dish(l,.634,-.064)],chalk);
    quad([dish(l,.634,.078),dish(l,.569,.108),dish(r,.569,.108),dish(r,.634,.078)],white);
    b.pushTri(MATTE,dish(0,0,.07),dish(l,.569,.108),dish(r,.569,.108),steel);
    b.pushTri(MATTE,dish(0,0,-.146),dish(r,.634,-.064),dish(l,.634,-.064),white);
  }
  beam(at(0,.483,0),at(0,1.131,0),.121,white);
  obstacle(ellipse(u,v,.71,.71,10),y,y+1.681);
}
stool(52.778,-6.08,.357);
stool(47.724,-10.259,2.293);
stool(52.36,-12.289,4.833);

// Step the beds down on either side of the front stairs. The high
// edge follows the finish grade, including the rise to the south.
function edging(u,a,v,c,dy,seed){
  const P=rect(u,a,v,c),t=(x,z)=>paving(61,z)+dy;
  const draw=(x,z)=>[x,t(x,z),z];
  prism(b,P,skirt,t,0x9f9184);
  quad([...P].reverse().map(p=>draw(...p)),stone);
  quad(rect(u+.087,a-.087,v+.091,c-.091).reverse().map(([x,z])=>[x,t(x,z)+.013,z]),grass);
  obstacle(P,skirt,t(u,c));
  for(let i=0;i<(c-v-1)/1.313;i++){
    const x=(u+a)*.5+.14*(random()-.5),z=v+.77+i*1.313+.267*(random()-.5);
    const h=.26+random()*.49;
    addBlob(b,{x,z,y:t(x,z)+.226,rx:(a-u)*.489,ry:h,rz:.741+.287*random(),sub:0,
      seed:seed+i,shadeHex:0x36482c,midHex:0x65783d,sunHex:i%4?0x92a34c:0xb19859});
  }
}
for(const s of [-1,1]){
  for(let i=0;i<3;i++){
    const u=61+i*1.086;
    const v=s>0?5:-17.64+i*1.05,c=s>0?25.97-i*.73:-4.85;
    edging(u,u+1.086,v,c,.379-i*.79,(s+3)*78+i*17);
  }
}
for(const [u,v,n]of [[58.87,19.84,23],[41.64,9.41,447],[51.49,21.61,85]]){
  const y=paving(u,v);
  block(ellipse(u,v,1.426,1.426,12),y-.181,y+.277,bronze,grass);
  addZelkovaTree(b,{x:u,z:v,y:y+.258,scale:.826,seed:n,detail:'low'});
  obstacle(ellipse(u,v,.34,.34,8),y,y+3.118);
}
function seat(u,v){
  const y=paving(u,v);
  for(const s of [-1,1])box(u+s*.86-.086,u+s*.86+.086,y-.076,y+.49,v-.29,v+.31,graphite);
  for(let j=0;j<4;j++)
    box(u-1.16,u+1.16,y+.423,y+.514,v-.324+j*.171,v-.164+j*.171,bronze);
  box(u-1.13,u+1.13,y+.468,y+.956,v+.249,v+.307,bronze);
  obstacle(rect(u-1.16,u+1.16,v-.324,v+.315),y-.076,y+.956);
}
seat(51.31,7.36);
seat(55.31,7.36);
seat(49.87,19.31);

// Open, dark stone frames along the north side of the forecourt.
for(const u of [39.93,46.43,49.26]){
  const y=paving(u,0);
  for(const v of [-21.873,-18.85]){
    block(rect(u-.29,u+.29,v-.219,v+.219),y-.033,y+3.12,graphite);
    box(u-.31,u+.31,y+.086,y+.303,v-.244,v+.244,ink);
  }
  block(rect(u-.311,u+.311,-22.094,-18.63),y+2.932,y+3.287,ink,graphite);
  lit(wall(u+.316,-19.28,0,-1).panel(0,2.22,y+3.073,y+3.139),'frost');
}

// The fenced play area stays on the south side, out of the path
// between the stone frames, benches and doors.
const honey=0xf5b72f,coral=0xb34a3c,teal=0x487573;
for(const [u,a]of [[37.9,40],[40,44.51]]){
  mark(u,a,12.64,20.67,0x6a9995,.036);
  for(let j=0;j<7;j++)mark(u,a,12.741+j*1.164,13.251+j*1.164,0x68908e,.047);
}
const deckY=paving(40,15.92)+1.927;
block(rect(38.735,41.439,14.396,17.143),deckY-.19,deckY,bronze);
for(const u of [38.86,41.31])for(const v of [14.52,17.02])
  stick(u,v,paving(u,v)-.045,deckY+2.271,.102,bronze);
for(const v of [14.511,17.019]){
  box(38.813,41.347,deckY+.022,deckY+.913,v-.069,v+.069,teal);
  box(38.813,41.347,deckY+.903,deckY+.996,v-.081,v+.081,honey);
}
for(const u of [38.76,41.31])for(const v of [14.61,16.42])
  box(u-.04,u+.052,deckY+.043,deckY+.84,v,v+.51,coral);
const awning=rect(38.31,41.85,14.01,17.57);
box(38.31,41.85,deckY+2.191,deckY+2.32,14.01,17.57,coral,MATTE,{bottom:true});
for(let i=0;i<4;i++){
  const p=([u,v])=>[u,deckY+2.32,v];
  b.pushTri(MATTE,[40.08,deckY+3.322,15.79],p(awning[(i+1)%4]),p(awning[i]),i%2?coral:0xe05735);
}
obstacle(rect(38.72,41.45,14.398,17.14),grade,deckY+3.321);
const chute=[[41.36,0],[41.74,-.041],[42,-.19],[43.651,-1.418],[43.903,-1.511],[44.422,-1.557]];
for(let i=1;i<chute.length;i++){
  const p=(k,z,h=0)=>[chute[k][0],deckY+chute[k][1]+h,15.791+z];
  const q=(l,r,y,h)=>quad([p(i-1,l,y),p(i,l,y),p(i,r,h),p(i-1,r,h)],honey);
  q(.46,-.46,0,0);
  q(-.46,.46,-.08,-.08);
  for(const s of [-1,1]){
    q(s*.46,s*.49,0,.16);
    q(s*.49,s*.552,.16,.16);
    q(s*.552,s*.521,.16,-.08);
  }
}
for(const v of [15.441,16.141])
  stick(44.178,v,paving(44.178,v),deckY-1.56,.055,steel);
obstacle(rect(41.42,44.43,15.23,16.35),grade,deckY+.17);
for(let i=0;i<7;i++){
  const h=deckY-.269*i;
  box(38.713-i*.129,38.888-i*.129,h-.086,h,15.378,16.164,clay);
}
for(const v of [15.381,16.166])beam([37.95,deckY-1.68,v],[38.829,deckY,v],.056,bronze);
obstacle(rect(37.88,38.92,15.378,16.16),grade,deckY);
for(const [u,a]of [[37.93,40],[40,44.47]]){
  for(const y of [.51,.962])beam([u,paving(u,12.472)+y,12.472],[a,paving(a,12.472)+y,12.472],.053,bronze);
  const n=round((a-u)/.412);
  for(let i=0;i<n;i++){
    const x=u+(a-u)*i/n,y=paving(x,12.47);
    box(x-.067,x+.067,y-.023,y+1.058,12.422,12.529,i%3?bronze:clay);
  }
}
obstacle(rect(37.871,44.51,12.42,12.533),grade,paving(44.51,12.533)+1.058);

function eastEntry(){
  // A pale metal return frames the glass at the end of the tactile
  // route. Two recessed cases face the plaza, clear of the sliding leaves.
  const gate=walls[2];
  const opening=2.794,outer=3.821,lintel=grade+2.931;
  for(const side of [-1,1]){
    const [l,r]=side===1?[opening,outer]:[-outer,-opening];
    viewColl.push(coll.length);
    block(rect(30.665,31.188,l,r),grade,lintel,white);
    const a=5.14-r,c=5.14-l;
    for(const dy of [.738,1.474,2.217])
      gate.strip(a+.006,c-.006,dy,dy+.012,.595,steel);
    gate.strip(a+.082,c-.082,.206,2.461,.609,graphite);
    gate.strip(a+.116,c-.116,.245,2.424,.624,side===1?0x155471:0x14635f);
    lit(gate.panel(a+.127,c-.127,2.351,2.393,.636),'white');
    for(let j=0;j<3;j++){
      const y=.37+j*.631;
      lens(gate.panel(a+.192,a+.343,y+.19,y+.345,.635),(j+(side===1?2:5))%7);
      gate.strip(a+.378,c-.184,y+.247,y+.308,.641,white);
      for(let k=0;k<2;k++)gate.strip(a+.19,c-.188-.101*k,y+.016+.075*k,y+.053+.075*k,.649,k?chalk:steel);
    }
    gate.strip(a,c,.017,.112,.594,steel);
  }
  viewColl.push(coll.length);
  block(rect(30.664,31.217,-outer,outer),lintel,grade+3.318,white);
  // The lights span the return. Leave room below them when the camera
  // lifts above the head, and include the mullions above the transom.
  viewWalls.push([30.664,31.26,-outer,outer,lintel-.12,grade+3.318],
    [30.6,30.702,-5.23,5.14,grade,level]);
  // Light the panel behind the dark letters, keeping the daytime yellow.
  lit(gate.panel(2.42,7.86,2.956,3.247,.628),'amber');
  letters(b,'어린이과학관',{x:31.231,y:grade+2.992,z:0,h:.216,
    depth:.022,weight:.134,hex:0x1f4766,dir:[0,-1]});
  for(const v of [-1.86,1.86]){
    const h=lintel-.006;
    lit([[30.927,h,v-.61],[31.13,h,v-.61],[31.13,h,v+.61],[30.927,h,v+.61]],'warm');
  }

  // The left return is stone. A small orbital diagram and a directory
  // replace the illustrated wall panel. The graphic is original.
  const guide=walls[1],panelY=grade+.294;
  block(rect(30.74,36.91,4.956,5.127),grade,grade+4.067,0xd9c9b7);
  for(let j=0;j<7;j++){
    const s=.046+j*.871;
    guide.strip(s,s+.014,.02,3.944,.192,0xa89e94);
  }
  guide.strip(.013,6.173,.03,.17,.206,stone);
  guide.strip(3.873,5.353,.937,2.535,.224,graphite);
  guide.strip(3.921,5.305,.985,2.473,.239,white);
  guide.strip(3.998,5.229,2.112,2.351,.251,0x5e843a);
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const s=4.016+i*.409,y=1.112+j*.328;
    guide.strip(s,s+.324,y,y+.216,.259,[steel,teal,bronze,stone][(i+j*3)%4]);
  }
  function disc(s,y,r,d,col){
    const centre=guide.at(s,y,d);
    const edge=i=>guide.at(s+r*cos(i*PI/12),y+r*sin(i*PI/12),d);
    for(let i=0;i<24;i++)b.pushTri(MATTE,centre,edge(i),edge(i+1),col);
  }
  disc(2.019,1.951,1.372,.215,0x157794);
  disc(2.011,1.968,.651,.229,0xf1b82a);
  disc(2.207,2.167,.522,.248,0xecd98a);
  for(const [s,y,r,col]of [[1.09,1.71,.206,coral],[2.88,2.45,.249,teal],[2.589,1.236,.138,white]])
    disc(s,y,r,.251,col);
  obstacle(rect(31.566,36.417,4.877,4.966),panelY,grade+3.336);

  // Raised warning tiles turn across the opening. The long guidance
  // strip meets the near edge without covering the blisters.
  box(31.463,31.851,grade-.005,grade+.037,-2.096,2.096,honey);
  for(const u of [31.521,31.789])for(let i=0;i<28;i++){
    const v=-2.019+i*.149;
    mark(u-.032,u+.032,v-.032,v+.032,0xffd25b,.044);
  }
}
eastEntry();

const summit=+(top+.054).toFixed(3);
const far=[
  farBox(-.76,-13.17,73.13,28.65,skirt,slab-skirt,'#e7e5e1',ry),
  farBox(-8.92,14.48,52.52,26.8,skirt,level-skirt,'#cecbc4',ry),
  farBox(28.35,15.68,20.54,29.62,skirt,slab-skirt,'#e7e5e1',ry),
  farBox(-2.21,-4.16,42.03,13.72,slab,summit-slab,'#8fa1af',ry),
  farBox(-23.19,17.94,22.54,20.82,level,slab-level,'#a49a8e',ry),
];
await writeOffice({id:'incheon-childrens-science',name:'인천어린이과학관',title:"Incheon Children's Science Museum",
  gu:'인천 계양구',x,z,top:summit,deck:level,dem:16.17,ry,groundOffset:[...toWorld(34,0,ry),0],
  treeOffset:toWorld(7.86,-.24,ry),treeRadius:72.1,plan,excludeYards:true,preserveYardRows:true,coll,plat,viewColl,viewWalls,far,walls:[0,0,0,2,0],radius:79,
  ...facade,day:resolveScreen(),glassShadow:true,shareVertices:true,packColors:true,repeatedPixels:true,
  notes:'Original architecture, perforation patterns and illumination by scripts/gen-incheon-childrens-science.mjs. Plan estimated using OpenStreetMap contributors (ODbL), ways 224903243 and 224903246. Details and dimensions estimated. See audit/regional-landmarks/incheon-childrens-science.md.'});
