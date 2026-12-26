// Jangchon. Painted lattice, bent wire and household crops, from the 2015
// and 2016 visits in NORTH_PHOTOS.md. Garden contents are estimates.
// OSM way minus 1248920000, house centre relative to (-100000,-157800),
// angle in degrees, half depth, space used in front and optional short
// return beside the pavement. No plot at w1248926372, by the kerb.
import { footprint, workshop, plotHeight } from './north-display-kit.js';

export const plots=[
  [6319,-144.54,119.72,-0.818,4.13,2.64],
  [6321,-164.93,121.11,-1.66,4.08,2.34],
  [6323,-191.73,122.4,-1.637,4.09,2.68],
  [6317,-143.63,135.49,-1.637,4.08,2.68],
  [6313,-163.83,136.58,-1.637,4.1,2.64],
  [6325,-190.69,138.4,-1.637,4.09,2.44],
  [6315,-142.48,151.84,-1.637,4.06,2.24,2.94],
  [6327,-189.58,153.99,-1.637,4.08,2.68],
  [6333,-141.48,173.74,-1.637,4.05,2.68],
  [6331,-161.78,174.49,-1.637,4.09,2.68],
  [6329,-188.43,175.94,-2.454,4.13,2.68],
  [6337,-140.88,189.53,-1.637,4.05,2.28],
  [6335,-160.99,190.86,-1.637,4.04,2.64],
  [6369,-187.23,192.2,-1.637,4.09,2.68],
  [6341,-140.08,205.28,-1.637,4.09,2.68],
  [6339,-160.23,206.6,-1.637,4.09,2.68],
  [6367,-186.83,208.03,-1.637,4.05,2.68],
  [6343,-138.58,221.4,-1.637,4.09,2.68],
  [6345,-159.23,222.71,-1.663,4.08,2.54],
  [6365,-183.75,223.95,-1.637,3.54,2.68],
  [6349,-137.93,237.99,-1.637,4.09,2.04],
  [6347,-158.33,238.33,-1.637,4.06,2.68],
  [6363,-184.43,240.31,-1.637,4.09,2.64],
  [6351,-137.13,253.14,-1.637,4.05,2.68],
  [6353,-157.03,254.24,-1.637,4.06,2.54],
  [6361,-183.78,256.1,-1.637,4.09,2.68],
  [6357,-135.84,268.92,-1.637,4.08,2.68],
  [6355,-156.63,269.84,-1.637,4.07,2.68],
  [6359,-183.09,272.21,-1.637,4.08,1.94,2.94],
];

const {abs,sin,cos,sqrt,hypot,max,min,floor,round,PI}=Math;
const chalk=0xf0eee4,cement=0xcac7bb,cream=0xe4d9bb,iron=0xc8d0c9;
const screen=[5,5,192,72],gate=[209,5,61,73];
const dirt=[5,88,89,34],paving=[109,88,86,34];
const flower=[210,88,58,34];
const cabbage=[282,6,54,71],heart=[348,6,54,71],onion=[414,6,54,71];

// Single atlas for all the small gardens. The perforated panels have
// three staggered rows of openings. The centre and rim of each rib use
// separate tones so the whitework reads against the light house walls.
function paint(T){
  const data=new Uint8Array(512*128*4).fill(255);
  function put(x,y,r,g,b,a=255){
    const i=((127-y)*512+x)*4;
    data[i]=min(255,r);data[i+1]=min(255,g);data[i+2]=min(255,b);data[i+3]=a;
  }
  function draw([x,y,w,h],pixel){
    for(let j=-3;j<h+3;j++)for(let i=-3;i<w+3;i++)
      pixel(x+i,y+j,(i+.5)/w,(j+.5)/h);
  }
  const saw=t=>abs(t-round(t));
  const grain=(x,y)=>((x*193+y*13+(x*y%413)*71)%37)-18;
  draw(screen,(x,y,u,v)=>{
    const l=saw(4*u-v*1.5),r=saw(4*u+v*1.5),h=saw(3*v);
    const span=min(l,r,h*.5);
    const c=span>.052?181:span>.031?219:244;
    put(x,y,c,c+2,c+1,span>.078?0:255);
  });
  draw(gate,(x,y,u,v)=>{
    const rise=.16*(1-4*u*(1-u));
    const line=v-rise,bar=saw(u*8);
    const visible=line>=0 && (line<.055||u<.056||u>.944||bar<.12||v>.35&&v<.43||v>.94);
    const c=bar<.07?244:198;
    put(x,y,c,c+4,c+7,visible?255:0);
  });
  draw(dirt,(x,y,u,v)=>{
    const c=grain(x,y)+9*sin(32*u+cos(5*v))+7*cos(v*16);
    put(x,y,116+c,91+c*.79,68+c*.6);
  });
  draw(paving,(x,y,u,v)=>{
    const c=grain(x,y)*.31-21*(saw(2*u)<.03||saw(v)<.054);
    put(x,y,196+c,185+c,167+c);
  });

  // A tapering midrib, paired veins, crinkled outer leaves and thin
  // shoots. Texture coordinates point from the stalk to the outer edge.
  for(const [type,rect] of [cabbage,heart,onion].entries()){
    draw(rect,(x,y,u,v)=>{
      const a=abs(u-.5),w=max(0,min(1,v));
      const r=.474*sqrt(max(0,1-(2*w-1)**2))*(1.11-w*.38);
      const edge=r+.023*cos(x*1.47)*sin(38*w)+.021*cos(83*w+u*14);
      const stem=a<.014+w*w*.054;
      const vein=saw(w*6-a*3.3+a*a*1.68)<.072;
      const n=grain(x,y)+13*cos(53*w+a*23);
      if(type===2){
        const blade=min(a*.96,abs(a-.39*(.92-w)),abs(a-.27*(1-w*w)))<.011+.048*w;
        put(x,y,77+77*w+n,132+54*w+n,55+50*w+n,blade&&w>.034?255:0);
      }else{
        const h=(type?41:0)+(stem?77:vein?26:0)+n*.62+(1-w)*18;
        put(x,y,51+h,111+h,57+h*.69,((a<edge || stem)&&v>=0)?255:0);
      }
    });
  }
  draw(flower,(x,y,u,v)=>{
    const a=u-.5,b=v-.5,r=hypot(a,b),theta=Math.atan2(b,a);
    const n=grain(x,y);
    if(r<.125)put(x,y,255,186+n,55);
    else put(x,y,230+n,91+n,101+n,r<.386+.089*cos(theta*5)?255:0);
  });
  const map=new T.DataTexture(data,512,128);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

// A fence panel follows the fall between the two posts. The bent
// turquoise coping is visible edge-on from the village lanes.
function panel({face},a,b,turquoise){
  const [x,y,z]=a,[u,v,w]=b;
  const len=hypot(x-u,z-w),cx=(u-x)/len,cz=(w-z)/len;
  const point=(right,r,h)=>{
    const [x,y,z]=right?b:a;
    return [x-cz*r,y+h,z+cx*r];
  };
  function strip(r,h,s,k,col,light){
    face(point(false,r,h),point(true,r,h),point(true,s,k),point(false,s,k),col,null,light);
  }
  face(point(false,0,.158),point(true,0,.158),point(true,0,.783),point(false,0,.783),chalk,screen,.7);
  strip(.069,-.096,.069,.179,cement,.56);
  strip(-.069,.179,-.069,-.096,cement);
  strip(.069,.179,-.069,.179,chalk);
  strip(.072,.766,.072,.854,chalk,.74);
  strip(-.072,.854,-.072,.766,chalk);
  if(turquoise){
    strip(.072,.854,.034,.91,0x269d9b,.76);
    strip(.034,.91,-.034,.91,0x59c7b9);
    strip(-.034,.91,-.072,.854,0x27918a);
  }else strip(.072,.854,-.072,.854,chalk);
}

function pillar({face},[x,y,z],stone,cap){
  function corner(i,rise,r){
    return [x+(i<2?-r:r),y+rise,z+(i===1||i===2?r:-r)];
  }
  const side=cap ? .142 : .104;
  for(let i=0;i<4;i++){
    const a=(h,r)=>corner(i,h,r),b=(h,r)=>corner((i+1)%4,h,r);
    face(a(-.09,side),b(-.09,side),b(.944,side),a(.944,side),stone,null,.64);
    if(cap){
      const r=side+.023;
      face(a(.944,side),b(.944,side),b(1.01,r),a(1.01,r),cream,null,.76);
      face(a(1.01,r),b(1.01,r),[x,y+1.151,z],null,chalk);
    }else face(a(.944,side),b(.944,side),[x,y+1.019,z],null,chalk);
  }
}

// The open leaves fold into the yard alongside the path. The two fence
// runs and their short returns stay clear of the street and both doors.
function enclosure(kit,bed,post,front,right,blue){
  const {face}=kit;
  const west=-6.21;
  const sides=[[west,-3.18,2],[right,-.42,right<4?2:3]];
  const node=(x,z)=>[x,bed(x,z),z];
  for(const [edge,entry,bays] of sides){
    let p;
    for(let j=0;j<=bays;j++){
      const x=edge+(entry-edge)*j/bays;
      const q=node(x,front);
      if(p)panel(kit,p,q,blue);
      pillar(kit,q,blue?cream:chalk,j===bays);
      p=q;
    }
    post(edge,front,entry,front,.15);
    const back=.32,start=node(edge,front),end=node(edge,back);
    panel(kit,start,end,blue);
    pillar(kit,end,blue?cream:chalk,false);
    post(edge,front,edge,back,.103);
    const s=Math.sign(entry-edge),j=entry+.12*s,a=node(j,front-.07),b=node(j+.21*s,front-1.25);
    const up=([u,v,w],t)=>[u,v+t,w];
    face(up(a,.084),up(b,.084),up(b,.954),up(a,.954),chalk,gate,.66);
    post(j,front-.07,j+.21*s,front-1.25,.05);
  }
}

// Two continuous ridges with a shallow trough between them. The
// underside stays open. Follow crossfall in sections shorter than 1.3 m.
function bed({face},level,left,right,a,b,plants,id){
  const n=Math.ceil((right-left)/1.28),m=(a+b)*.5;
  const rows=[[a,-.046],[a+.095,.083],[(a+m)/2,.121],[m-.129,.092],[m,.043],
    [m+.129,.092],[(b+m)/2,.121],[b-.095,.083],[b,-.046]];
  let prev;
  for(let i=0;i<=n;i++){
    const u=left+(right-left)*i/n;
    const line=rows.map(([v,y])=>[u,level(u,v)+y,v]);
    if(prev)for(let j=1;j<line.length;j++){
      const col=j===4||j===5?0xc2b0a0:0xffffff;
      face(prev[j],line[j],line[j-1],prev[j-1],col,dirt,j%4>1?.79:.94);
    }
    if(!i||i===n){
      const base=[u,level(u,m)-.056,m];
      for(const p of [0,4]){
        face(p?base:line[0],p?line[8]:base,line[p+3],line[p+1],0xffffff,dirt,.56);
        face(line[p+1],line[p+3],line[p+2],null,0xffffff,dirt);
      }
      face(base,line[3],line[4],null,0xdacfc1,dirt);
      face(base,line[4],line[5],null,0xdacfc1,dirt);
    }
    prev=line;
  }
  for(const [row,type] of [[2,id%5<2?1:0],[6,id%7===1?1:2]]){
    const count=floor((right-left)/(type===1?.42:.56));
    for(let i=0;i<count;i++){
      const x=left+(right-left)*(i+.5)/count;
      const z=rows[row][0]+.038*sin(i*29+row+x);
      plants.push([x,level(x,z)+.123,z,type,i*2.41+z+id]);
    }
  }
}

// The pale wire supports over the leafy vegetables run across the rows.
function hoops({face},bed,start,end,left,right){
  const n=Math.ceil((right-left)/1.52);
  for(let j=0;j<n;j++){
    const x=left+(right-left)*(j+.46)/n;
    let prev;
    for(let i=0;i<=8;i++){
      const t=PI*i/8,v=(start+end)*.5-cos(t)*(end-start)*.5;
      const y=bed(x,v)-.04+.671*sin(t);
      const r=.014;
      const ring=[[x-r,y,v],[x+r,y,v],[x,y-r*sin(t),v+r*cos(t)],[x,y+r*sin(t),v-r*cos(t)]];
      if(prev){
        face(prev[0],prev[1],ring[1],ring[0],iron);
        face(prev[2],prev[3],ring[3],ring[2],iron);
      }
      prev=ring;
    }
  }
}

// Slippers at the step. Leave a gap between the thin arched strap
// and the footbed, and give the two soles slightly different headings.
function slippers({face},level,id){
  const colour=id%3===1?0x634888:0x39638b;
  for(const s of [-1,1]){
    const x=-1.032+.074*s,z=.25+.035*s,y=level(x,z)+.049;
    const side=(w,h,t)=>[x+w+s*(t-.27)*.107,y+h,z+t];
    const sole=[[.038,.123],[.052,.077],[.059,-.086],[.037,-.134]];
    for(let i=1;i<sole.length;i++){
      const [w,t]=sole[i-1],[v,k]=sole[i];
      face(side(-w,0,t),side(w,0,t),side(v,0,k),side(-v,0,k),0x433952);
    }
    const outline=sole.concat(sole.map(([w,t])=>[-w,t]).reverse());
    for(let i=0;i<outline.length;i++){
      const [a,t]=outline[i],[b,k]=outline[(i+1)%outline.length];
      face(side(a,-.021,t),side(b,-.021,k),side(b,0,k),side(a,0,t),0x2e2936);
    }
    const arch=[[-.058,0],[-.041,.044],[0,.056],[.041,.044],[.058,0]];
    for(let i=1;i<arch.length;i++){
      const [a,h]=arch[i-1],[b,k]=arch[i];
      face(side(a,h,.002),side(b,k,.002),side(b,k*.82,-.082),side(a,h*.82,-.082),colour);
    }
  }
}

// Spread the large outer leaves low, then turn two lighter, steeper
// leaves inwards. Young onions have a different silhouette even above.
function sprout({face},[x,y,z,type,a]){
  const r=.194+.043*cos(a*8);
  const tall=type===1;
  const width=tall?.158:r;
  const count=tall?3:6;
  for(let k=0;k<count;k++){
    const t=a+(k>=4?(k-4)*PI+.79:k*(tall?PI/3:PI*.5));
    const c=cos(t),s=sin(t),core=k>=4;
    const w=core?.115:width;
    const rim=tall?.07:core?-.024:w;
    const h=tall?.31+.14*sin(a+k):core?r+.094+sin(k)*.026:r+.047*cos(a+k);
    const vertex=(l,d,b)=>[x+c*d-l*s,y+b,z+s*d+l*c];
    const foot=core?.116:0;
    face(vertex(-w,foot,-.037),vertex(w,foot,-.037),vertex(w,rim,h),vertex(-w,rim,h),
      sin(a*3)>.48?0xc8e6be:type===2?0xecffda:0xffffff,tall?onion:core?heart:cabbage,.56);
  }
}


function flowers({face},[x,y,z]){
  for(let i=0;i<5;i++){
    const a=2*PI*i/5,u=x+.13*cos(a),v=z+.13*sin(a),h=y+.24+.094*cos(a*2);
    const dx=.093*cos(a+1.2),dz=.093*sin(a+1.2);
    face([x-dx,y-.027,z-dz],[x+dx,y-.027,z+dz],[u+dx,h,v+dz],[u-dx,h,v-dz],0xffffff,cabbage,.5);
    const r=.071;
    face([u-r,h-.047,v+r],[u+r,h-.047,v+r],[u+r,h+.055,v-r],[u-r,h+.055,v-r],0xffffff,flower);
  }
}

function plot(kit,read,bounds,plot,origin,greens){
  const [id,x,z,angle,h,d,right=6.21]=plot;
  const a=angle*PI/180,c=cos(a),s=sin(a);
  const u=x-100000-s*h,v=z-157800+c*h;
  const at=(i,j)=>[u+c*i-s*j,v+s*i+c*j];
  const y=(i,j)=>read(...at(i,j));
  const set=()=>kit.place(u-origin.x,0,v-origin.z,angle);
  function post(i,j,l,m,width){
    const [x,z]=at((i+l)*.5,(j+m)*.5),bottom=min(y(i,j),y(l,m));
    const rotation=angle+Math.atan2(m-j,l-i)*180/PI;
    bounds.push(footprint({x,z,y:bottom,angle:rotation},hypot(l-i,m-j)*.5+width*.67,-width,width,1.35));
  }
  const blue=id%3!==0;
  set();
  enclosure(kit,y,post,d,right,blue);
  // A gently flared apron between the four steps and the garden gate.
  const point=(i,j)=>[i,y(i,j)+.032,j];
  kit.face(point(-2.97,d),point(-.69,d),point(-.67,0),point(-2.61,0),0xffffff,paving);
  const start=.37,end=d-.249;
  const plants=[],stop=right-.23;
  bed(kit,y,.03,stop,start,end,plants,id);
  if(id%4===1)slippers(kit,y,id);
  if(blue)hoops(kit,y,start,end,.03,stop);
  let pot;
  if(id%3===1){
    const u=-4.16,v=.523,h=y(u,v);
    kit.barrel(u,v,[[h-.045,.138,0x914c3a],[h+.234,.192,0xb46a4c],
      [h+.269,.201,0x502d24],[h+.271,.158]],7);
    pot=[u,h+.265,v];
  }
  greens.push([set,plants,pot]);
}

export function createScenery({T,scene,terrain,collider,sites:[origin]}){
  const tx=floor(origin.x/1000),tz=floor(origin.z/1000),bounds=[];
  let stopped=false,mesh,job,cut,season,lastDay,growing=true;
  function watch(read){
    if(!read||stopped)return;
    const now=Date.now(),day=floor((now+32400000)/86400000);
    if(season===read&&day===lastDay)return;
    season=read;lastDay=day;
    const k=read(now,38.987,16).k;
    growing=k==='summer'||k==='autumn';
    if(mesh)mesh.geometry.setDrawRange(0,growing?mesh.geometry.index.count:cut);
  }
  function* build(level){
    const kit=workshop(T,128,[494,37,0,0]),greens=[];
    for(const p of plots){
      plot(kit,level,bounds,p,origin,greens);
      yield;
    }
    const start=kit.count;
    for(const [place,plants,pot] of greens){
      place();
      for(const p of plants)sprout(kit,p);
      if(pot)flowers(kit,pot);
      yield;
    }
    const geo=kit.finish();
    cut=geo.index.array.indexOf(start);
    geo.setDrawRange(0,growing?geo.index.count:cut);
    const mat=new T.MeshLambertMaterial({vertexColors:true,map:paint(T),alphaTest:.42,side:T.DoubleSide});
    mesh=new T.Mesh(geo,mat);
    mesh.name='KP Jangchon kitchen gardens';
    mesh.position.set(origin.x,0,origin.z);
    mesh.receiveShadow=true;mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(bounds);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(stopped)return;
    job=build(plotHeight(tx,tz,tile));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous source viewer */ }
  });
  return {ready,watch,dispose(){
    if(stopped)return;
    stopped=true;
    if(!mesh){job?.return();return;}
    collider?.removeExtra(bounds);
    scene.remove(mesh);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=job=null;
  }};
}
