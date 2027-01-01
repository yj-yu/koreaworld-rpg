// Blue roofs beyond the Chongjin waterfront road, then the two rows of
// shade tents on the sand. See NORTH_PHOTOS.md for the overhead views.
// One mesh in a local frame. The summer part can close without another
// draw call or rebuilding the walk to the shore.
import { footprint, workshop, plotHeight } from './north-display-kit.js';

const {PI,cos,sin,abs,min,max,floor,round}=Math;
const signs=[-1,1],ivory=0xfffaec,teal=0x32575c,white=0xffffff;
const blue=0x3c79d3,red=0xe76c55;
const sheet=[3,3,121,69],cloth=[131,3,184,92],flap=[131,105,184,36];
const board=[3,80,121,69],pavement=[3,156,121,94],mats=[131,151,90,99];
const rubber=[230,151,84,99],shadow=[326,109,180,141],panel=[326,3,110,95];
const smallShadow=[449,27,60,60];
const entries=[-337,-151,45,207];

function series(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
}
function paint(T){
  const pixels=new Uint8Array(512*256*4);
  const rng=series(157989423);
  function ink(x,y,clr,alpha=255){
    const i=((255-y)*512+x)*4;
    pixels[i]=clr>>16;pixels[i+1]=clr>>8;pixels[i+2]=clr;pixels[i+3]=alpha;
  }
  function fill(x,y,w,h,clr){
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)ink(i,j,clr);
  }
  function grey(t){return t*0x10101;}
  // Painted metal roofing, narrow aged battens and staggered paving.
  for(let i=0;i<128;i++)for(let j=0;j<256;j++){
    const r=i%10,k=(i+floor(j/12)*16)%32;
    if(j<76)ink(i,j,grey(231+[20,12,-24,-29,-12,0,0,0,0,0][r]));
    else if(j<153){
      const t=(j-76)%13;
      ink(i,j,t===0?0x744c3a:t===1?0xffce93:0xd9955c+floor(rng()*12)*0x010101);
    }else ink(i,j,k<2||j%12<1?0x97958b:0xd7d5ce+floor(rng()*15)*0x010101);
  }
  // Scalloped skirts and stitched seams line up even across adjoining bays.
  for(let i=128;i<320;i++){
    const u=i-130,edge=131.5+9.3*cos((u-9.69)*PI/10.22);
    for(let j=0;j<=144;j++){
      if(j>edge)continue;
      const t=Math.abs((u+2)%46-23);
      const seam=t>21||j===88||j===90||u%16===1||u%16===2;
      const fade=round(229+12*cos(u*PI/11.5)+rng()*6);
      ink(i,j,j>edge-4||seam?0xa1a3a3:grey(fade));
    }
  }
  for(let j=148;j<256;j++)for(let i=128;i<318;i++){
    const x=i-129,y=j-151;
    if(i<226){
      const r=(x+y%2)%8;
      ink(i,j,y%19<4?0xf8f1c5:r<2?0xcbb189:0xe5cea4);
    }else ink(i,j,grey(round(181+68*sin((i-227)*PI/89)+rng()*4)));
  }
  for(let i=321;i<512;i++)for(let j=103;j<256;j++){
    const u=(i-416)/90,v=(j-179)/70;
    const shade=max(abs(u),abs(v));
    ink(i,j,grey(round(168+75*min(1,shade**4))),shade>1-rng()*.085?0:255);
  }
  fill(321,0,119,101,0xe9eee3);
  for(let j=0;j<10;j++){
    fill(326,3+j*10,110,2,0x9aa7a7);
    fill(326,5+j*10,110,1,white);
  }
  fill(446,0,66,102,white);
  for(let i=447;i<512;i++)for(let j=24;j<91;j++){
    const t=((i-479)/29)**2+((j-57)/29)**2;
    ink(i,j,grey(round(164+83*min(1,t))),t>1-rng()*.079?0:255);
  }
  const map=new T.DataTexture(pixels,512,256);
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

function ground(kit,x,z,w,d,col,art,height){
  const point=(a,b)=>[a,typeof height==='function'?height(a,b):height,b];
  const a=x-w*.5,b=x+w*.5,l=z-d*.5,r=z+d*.5;
  kit.face(point(a,r),point(b,r),point(b,l),point(a,l),col,art);
}

function shadePost(kit,x,z,y,top,w,color){
  kit.front(x,(y+top)*.5,z,w,top-y,color,null,.8);
  kit.face([x,y,z+w*.5],[x,y,z-w*.5],[x,top,z-w*.5],[x,top,z+w*.5],color,null,.82);
}



// Four paved cuts through the grass keep paths open from the road.
// The row follows the blue roofs in the 2025 view. Leave the existing
// mapped structure near x=-13 in place.
const shelters=[-314,-287,-238,-220,-185,-112,-78,-56,13,81,107,131,154,187,224,249];
function size(x,i){
  const small=x>=180;
  return {z:small?-44.78:-48,w:i%3===1?4.76:4.14,d:small?3.64:5.36};
}
function shelter(kit,block,x,i){
  const {z,w,d}=size(x,i),y=2.1,h=4.78,ridge=h+1.08;
  const paint=i===2?0xd49854:[blue,0x4265ac,0x478eb3][i%3];
  kit.box(x,y-.035,z,2*w-.11,.262,2*d-.04,0xbabcb8);
  ground(kit,x,z,w*2-.22,d*2-.13,0xbfc1bc,shadow,2.213);
  for(const f of signs){
    const u=x+f*w;
    kit.box(u-f*.35,4.608,z,.156,.21,d*2,teal);
    kit.box(u,h,z,.12,.161,2*d+.83,ivory);
    for(const a of [-d+.48,0,d-.48]){
      const b=u-f*.34;
      kit.box(b,3.391,z+a,.157,2.472,.157,ivory);
      kit.box(b,2.405,z+a,.259,.563,.259,teal);
      block(b,z+a,.26,.26,2.1,4.7);
    }
    const l=z-d-.49,b=z+d+.49;
    for(let k=0;k<3;k++){
      const v=l+(b-l)*k/3,t=l+(b-l)*(k+1)/3;
      kit.face([u,h+.071,t],[u,h+.071,v],[x,ridge,v],[x,ridge,t],paint,sheet);
    }
    for(const edge of [l,b]){
      kit.face([u,h,edge],[x,h,edge],[x,ridge-.03,edge],null,ivory,panel);
    }
    kit.box(x,h-.09,z+f*(d-.49),w*2,.182,.181,ivory);
  }
  kit.box(x,ridge,z,.164,.176,2*d+.97,paint);
  // Painted blue and white bands on each gable, with a circular vent.
  for(const f of signs){
    const edge=z+f*(d+.51);
    kit.front(x,h+.079,edge,2*w-.041,.161,paint);
    kit.front(x,h+.232,edge,1.41*w,.044,paint);
    for(let j=0;j<10;j++){
      const pt=(t,r)=>[x+r*cos(t*PI/5),h+.574+r*sin(t*PI/5),edge+f*.026];
      kit.face(pt(j,.208),pt(j+1,.208),pt(j+1,.276),pt(j,.276),paint);
      kit.face([x,h+.574,edge+f*.026],pt(j,.209),pt(j+1,.209),null,teal,panel);
    }
    for(const end of signs){
      const u=x+end*(w-.344),v=z+f*(d-.478);
      kit.face([u,3.913,v],[u,4.15,v],[u-end*.68,4.584,v],[u-end*1.012,4.584,v],teal);
    }
  }
  // Low benches against the side posts. A visitor can walk straight through.
  for(const f of signs){
    const u=x+f*(w-1.02);
    for(const s of signs){
      const a=z+s*(d-.478)*.5,l=d-1.42;
      kit.box(u,2.647,a,.55,.112,l,0xb37751);
      ground(kit,u,a,.546,l-.006,white,board,2.717);
      for(const k of signs)kit.box(u,2.39,a+k*(l*.5-.313),.425,.433,.156,teal);
    }
    block(u,z,.56,2*d-1.88,2.1,2.744);
  }
}
function esplanade(kit){
  for(let i=0;i<110;i++){
    const u=-349+i*5.79;
    // Short strips keep the walkway at the actual graded height.
    ground(kit,u,-37.84,5.79,3.38,white,pavement,2.157);
    for(const f of signs){
      const z=-37.84+f*1.69;
      kit.front(u,2.014,z,5.79,.284,0xb8afa1);
      ground(kit,u,z-f*.087,5.79,.175,ivory,null,2.169);
    }
  }
  for(const x of entries){
    for(let i=0;i<3;i++)ground(kit,x,-41.826-i*4.589,4.16,4.589,white,pavement,2.157);
    for(const f of signs){
      kit.box(x+f*2.182,2.103,-46.419,.178,.231,13.767,ivory);
      kit.box(x+f*2.182,2.335,-40.22,.231,.55,.231,teal);
    }
  }
}

// Each small tent has a shallow ridge, two patterned drops and open
// ends. Joined pitches share legs. Leave a passage between clusters.
const dyes=[0xf18974,0x4066b5,0xb25059,0x608fc8,0xe4a4a6,0x62a797,0xf5dfab,0x6c88c3];
function canopy(kit,block,mid,z,bays,rng){
  const {sand}=kit,y=sand(mid,z),w=3.985,d=2.268,a=mid-bays*w*.5;
  const h=y+1.992+rng()*.15,top=h+.551;
  const base=(x,v)=>sand(x,v)+.039;
  ground(kit,mid,z,bays*w+.31,4.982,0xd8b784,shadow,base);
  for(let i=0;i<bays;i++){
    const x=a+i*w,b=x+w,c=dyes[floor(rng()*dyes.length)];
    for(const f of signs){
      const side=z+f*d;
      kit.face([x,h,side],[b,h,side],[b,top,z],[x,top,z],c,cloth);
      kit.front(x+w*.5,h-.117,side,w,.236,c,flap,.78);
    }
    // Woven ground cloth and a striped beach towel under some of the roofs.
    if(rng()<.81){
      ground(kit,x+1.98,z,3.304,3.585,rng()<.65?ivory:0xe4ca9c,mats,(u,v)=>base(u,v)+.022);
      if(rng()<.36)ground(kit,x+1.246,z,1.227,2.127,c,cloth,(u,v)=>base(u,v)+.043);
    }
    for(const f of signs){
      const u=x+.085,v=z+f*(d-.11);
      shadePost(kit,u,v,sand(u,v)-.067,h,.062,ivory);
      if(f===-1 || i%2===1)kit.face([u,h-.476,v],[u,h-.363,v],[u+.461,h,v],[u+.607,h,v],ivory);
      if(f===1 && i===1){
        kit.front(u,h-.346,v,.107,.063,teal);
        kit.front(u,h-.399,v,.112,.018,red);
      }
    }
  }
  for(const f of signs){
    const u=f<0?a:a+bays*w;
    kit.face([u,h,z-d],[u,h,z+d],[u,top,z],null,ivory,cloth);
    if(f>0)for(const k of signs){
      const v=z+k*(d-.11);
      shadePost(kit,u-.085,v,sand(u,v)-.067,h,.062,ivory);
    }
  }
  for(const f of signs){
    const v=z+f*(d-.11);
    for(let i=0;i<=bays;i++){
      const u=a+i*w+(i===bays?-.085:.085);
      block(u,v,.093,.093,sand(u,v),h+.013);
    }
  }
}

// Concentric bands of contrasting colour on an inflated swimming ring.
function ring(kit,x,z,r,base,dye,accent){
  const n=16;
  function point(i,j){
    const t=2*PI*i/n,a=2*PI*j/6;
    const u=x+r*cos(t)*(.689+.311*cos(a)),v=z+r*sin(t)*(.689+.311*cos(a));
    return [u,kit.sand(u,v)+base+r*(.31+.296*sin(a)),v];
  }
  for(let i=0;i<n;i++)for(let j=0;j<6;j++){
    kit.face(point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j),
      (i+2)%4<1?accent:dye,rubber);
  }
}
function kitBag(kit,x,z,hue){
  const y=kit.sand(x,z)+.078;
  kit.box(x,y+.212,z,.652,.393,.393,hue);
  kit.box(x,y+.426,z,.686,.089,.423,ivory);
  kit.front(x,y+.388,z+.216,.087,.139,teal);
  for(const f of signs)kit.box(x+f*.211,y+.484,z,.035,.076,.091,teal);
  kit.box(x,y+.527,z,.462,.045,.084,teal);
}
function slippers(kit,x,z,color){
  // Flat rounded ends, two straps and the little knot at the toe.
  for(const f of signs){
    const u=x+f*.108,v=z+f*.067,y=kit.sand(u,v)+.061;
    const point=i=>{
      const a=i*PI/4;
      return [u+.078*cos(a),y-.01*sin(a),v+.162*sin(a)];
    };
    for(let j=0;j<8;j++)kit.face([u,y,v],point(j+1),point(j),null,color);
    for(const t of signs){
      const x1=u+t*.064;
      kit.face([x1,y,-.053+v],[x1,y,v+.009],[u,y+.064,v+.108],[u,y+.068,v+.056],ivory);
    }
  }
}
function parasol(kit,block,x,z){
  const y=kit.sand(x,z),n=12,tip=y+2.57;
  kit.barrel(x,z,[[y-.076,.052,ivory],[tip,.038,teal],[tip+.082,.052]],7);
  block(x,z,.142,.142,y,tip);
  for(let i=0;i<n;i++){
    const color=i%2?ivory:0xce4545;
    const p=(t,r,h)=>[x+r*cos(t*2*PI/n),tip-h,z+r*sin(t*2*PI/n)];
    const a=p(i,.76,.144),b=p(i+1,.76,.144);
    const l=p(i,1.452,.497),r=p(i+1,1.452,.497);
    kit.face([x,tip,z],b,a,null,color);
    kit.face(a,b,r,l,color);
    kit.face(l,r,p(i+1,1.456,.619),p(i,1.456,.619),color,flap);
    kit.face(p(i,.07,.167),p(i,.065,.119),l,p(i,1.452,.522),teal);
  }
}

// A canvas sling hangs between the two crossbars of each folding chair.
function deckChair(kit,block,x,z,dye){
  const y=kit.sand(x,z),wood=0xba8352;
  ground(kit,x,z,1.05,1.68,0xc2a984,smallShadow,(a,b)=>kit.sand(a,b)+.024);
  block(x,z,.762,1.113,y,y+1.065);
  for(const f of signs){
    const u=x+f*.367;
    function rail(side,a,h,b,k){
      const l=u+side-.02,r=l+.04;
      function edge(q,v,d){return [q,y+d,z+v];}
      const a0=edge(l,a,h),a1=edge(r,a,h),a2=edge(r,a,h+.05),a3=edge(l,a,h+.05);
      const b0=edge(l,b,k),b1=edge(r,b,k),b2=edge(r,b,k+.05),b3=edge(l,b,k+.05);
      kit.face(a0,a1,b1,b0,wood);
      kit.face(a1,a2,b2,b1,wood);
      kit.face(a2,a3,b3,b2,0xf2c28d);
      kit.face(a3,a0,b0,b3,wood);
    }
    rail(0,.544,-.115,-.618,1.052);
    rail(-.041*f,-.578,-.082,.438,.472);
    rail(.041*f,-.491,.012,-.237,.687);
    kit.box(u,.337+y,z+.118,.133,.058,.061,teal);
    kit.box(u,y+.685,z-.236,.14,.049,.051,teal);
  }
  kit.box(x,y+1.073,z-.606,.773,.055,.052,wood);
  kit.box(x,y+.481,z+.432,.685,.048,.065,wood);
  kit.box(x,y+.048,z-.398,.685,.034,.063,wood);
  const seam=[[-.636,1.048],[-.611,1.109],[-.073,.42],[.123,.367],[.431,.511],[.465,.443]];
  for(let i=0;i<9;i++){
    const u=x-.3015+i*.067;
    for(let j=1;j<seam.length;j++){
      const [a,h]=seam[j-1],[b,k]=seam[j];
      kit.face([u,y+k,z+b],[u+.067,y+k,z+b],[u+.067,y+h,z+a],[u,y+h,z+a],i%2?ivory:dye,cloth);
    }
  }
}

function ball(kit,x,z){
  const y=kit.sand(x,z)+.314;
  ground(kit,x,z,.579,.603,0xb8a17c,smallShadow,(a,b)=>kit.sand(a,b)+.021);
  function point(i,j){
    const a=i*PI/6,b=j*PI/6,r=.313*sin(b),h=.313*cos(b),s=r*sin(a);
    return [x+r*cos(a),y+.8*h-.6*s,z+.6*h+.8*s];
  }
  for(let i=0;i<12;i++){
    const ink=[red,ivory,blue,ivory,0xfbd45e,teal][i>>1];
    kit.face(point(i,0),point(i+1,1),point(i,1),null,ivory);
    for(let j=1;j<5;j++)
      kit.face(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),ink,rubber);
    kit.face(point(i,5),point(i+1,5),point(i,6),null,ivory);
  }
}
function beachGear(kit,block){
  for(const [i,x]of entries.entries()){
    const u=x+3.44,v=-28.18;
    deckChair(kit,block,x-3.48,v-.663,i%2?blue:teal);
    ball(kit,x-2.913,v+.491);
    ground(kit,u,v,2.73,2.93,ivory,mats,(x,z)=>kit.sand(x,z)+.036);
    kitBag(kit,u+.758,v-.927,i%2?red:blue);
    slippers(kit,u-.824,v+.751,i%2?teal:red);
    if(i!==1)parasol(kit,block,u+1.016,v+.122);
    ring(kit,u-.47,v-.467,.519,.059,i%2?0xe96661:0xf39051,ivory);
    ring(kit,u+.286,v+.553,.55,.071,0x2ebac4,0xf8dc6a);
  }
}

// The cross paths continue onto the wide unoccupied strip along
// the water. Split the shoreline path where it turns to the east.
function walks(){
  const paths=[];
  for(const x of entries)paths.push([x,-52.12,x,-37.8],[x,-37.8,x,-22.6],[x,-22.6,x,-8.11]);
  for(let j=1;j<entries.length;j++){
    const x=entries[j-1],u=entries[j];
    for(const z of [-37.8,-22.6,-8.11]){
      const mid=(x+u)*.5;
      paths.push([x,z,mid,z],[mid,z,u,z]);
    }
  }
  return paths;
}
function summer(now){
  const m=new Date(now+32400000).getUTCMonth();
  return m>=5 && m<=7;
}
export function createScenery({T,scene,sites:[site],collider,terrain}){
  const {x,z,angle}=site,r=angle*PI/180,c=cos(r),s=sin(r);
  const permanent=[],seasonal=[],paths=walks();
  function blocks(list){
    return (u,v,w,d,y,top)=>list.push(footprint({
      x:x+c*u-s*v,z:z+s*u+c*v,y,angle
    },w/2,-d/2,d/2,top-y));
  }
  let mesh,closed=false,shown=false,cut=0,day;
  const surface=footprint({...site,y:2.1},353,-54.4,-36,3.82);
  const roofs=shelters.map((ax,i)=>({ax,...size(ax,i)}));
  surface.floor=(px,pz)=>{
    if(!mesh||closed)return;
    const dx=px-x,dz=pz-z,u=c*dx+s*dz,v=c*dz-s*dx;
    if(v> -36.148||v< -54.4)return;
    if(v>=-39.53&&u>=-351.895&&u<=285.005)return 2.157;
    if(v>=-53.296&&entries.some(a=>abs(u-a)<2.081))return 2.157;
    for(const roof of roofs)
      if(abs(u-roof.ax)<roof.w-.055 && abs(v-roof.z)<roof.d-.02)return 2.196;
  };
  function watch(){
    const now=Date.now(),next=floor((now+32400000)/86400000);
    if(closed||!mesh||day===next)return;
    day=next;
    const open=summer(now);
    mesh.geometry.setDrawRange(0,open?mesh.geometry.index.count:cut);
    if(shown===open)return;
    if(open)collider?.addExtra(seasonal);
    else collider?.removeExtra(seasonal);
    shown=open;
  }
  function* build(left,right){
    const kit=workshop(T,256,[478,9,0,0]),rng=series(8202022),block=blocks(permanent);
    kit.sand=(u,v)=>{
      const a=x+c*u-s*v,b=z+s*u+c*v;
      return (a<250000?left:right)(a,b);
    };
    esplanade(kit);
    for(const [i,u]of shelters.entries()){
      shelter(kit,block,u,i);
      if(i%4===3)yield;
    }
    const first=kit.count,post=blocks(seasonal);
    for(const [row,v]of [-28.5,-16.5].entries()){
      for(let u=-343,j=0;u<275;u+=15.7,j++){
        const mid=u+(row?2.74:0);
        if(entries.some(x=>abs(x-mid)<11.52)||rng()<.08)continue;
        canopy(kit,post,mid,v+(rng()-.5)*2.36,rng()<.159?2:3,rng);
        if(j%6===0)yield;
      }
    }
    beachGear(kit,post);
    yield;
    const geo=kit.finish();
    cut=geo.index.array.indexOf(first);
    const material=new T.MeshLambertMaterial({map:paint(T),vertexColors:true,side:T.DoubleSide,alphaTest:.34});
    mesh=new T.Mesh(geo,material);
    mesh.position.set(x,0,z);mesh.rotation.y=-r;
    mesh.matrixAutoUpdate=false;mesh.updateMatrix();
    mesh.name='KP Chongjin beach';mesh.receiveShadow=true;
    collider?.addExtra(permanent);
    watch();scene.add(mesh);
  }
  let job;
  const ready=Promise.all([terrain(249,-468),terrain(250,-468)]).then(([a,b])=>{
    if(closed)return;
    // Two neighbouring tiles meet in the middle of the beach.
    job=build(plotHeight(249,-468,a),plotHeight(250,-468,b));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline preview */ }
  });
  return {ready,watch,surface,get walks(){return mesh&&!closed?paths:null;},dispose(){
    if(closed)return;
    closed=true;
    if(!mesh){job?.return();return;}
    if(shown)collider?.removeExtra(seasonal);
    collider?.removeExtra(permanent);
    scene.remove(mesh);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;
  }};
}
