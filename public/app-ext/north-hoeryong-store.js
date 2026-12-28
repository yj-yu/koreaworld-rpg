// Hoeryong, w1165368015. The two street walls meet at the corner
// photographed in June 2013. Keep the existing roof and footprint.
// See docs/NORTH_PHOTOS.md#hoeryong-store for the views and estimates.
import { workshop, footprint, plotHeight } from './north-display-kit.js';

const {sin,cos,PI,round,abs,max,min}=Math;
const white=0xffffff,cream=0xe8e6dc,stone=0xc5c4be,iron=0x656265;
const sides=[-1,1];

// Each raised letter has a separate enamel plate. The first two plates
// are blue. The five describing the shop have dark red backgrounds.
function signs(rect,disc){
  for(let i=0;i<7;i++){
    const offset=i*64;
    const x=offset+32;
    const c=i<2?0x1e325e:0x861f27,edge=i<2?0x0f203c:0x5c151a;
    rect(offset,0,64,64,edge);
    rect(offset+3,4,58,56,c);
    rect(offset+5,4,54,1,i<2?0x424f76:0xb0524a);
    const ink=0xfff9e9;
    const bar=(l,t,w,h)=>rect(offset+l,t,w,h,ink);
    const loop=(a,b,w,h)=>{
      disc(offset+a,b,w,h,ink);
      disc(offset+a,b,w-5,h-4,c);
    };
    for(const u of sides)for(const v of sides)disc(x+u*26,32+v*25,1,1,0xaa9b86);
    if(i===0){ // 회
      bar(19,10,12,4);bar(9,16,32,4);
      loop(25,30,13,8);
      bar(22,37,6,8);bar(8,44,33,5);
      bar(45,10,7,43);
    }else if(i===1){ // 령
      bar(11,11,21,4);bar(26,13,6,9);bar(12,20,20,4);
      bar(11,20,6,13);bar(11,30,22,4);
      bar(36,14,14,4);bar(36,24,14,4);bar(46,10,6,25);
      loop(32,45,17,9);
    }else if(i===2){ // 공
      bar(14,11,36,5);bar(44,13,6,15);bar(25,22,6,10);bar(10,31,44,5);
      loop(32,46,16,8);
    }else if(i===3){ // 업
      loop(22,21,12,11);bar(37,19,12,4);bar(46,10,6,23);
      bar(15,35,6,18);bar(43,35,6,18);bar(18,40,28,4);bar(16,49,31,4);
    }else if(i===4){ // 품
      bar(14,10,36,4);bar(18,13,6,12);bar(39,13,6,12);bar(13,23,38,4);
      bar(9,30,46,4);bar(29,33,6,6);
      bar(15,40,34,13);rect(offset+21,44,22,5,c);
    }else if(i===5){ // 상
      bar(21,11,6,6);
      for(let j=0;j<15;j++){
        disc(offset+24-j*.86,16+j,3,2,ink);
        disc(offset+24+j*.8,16+j,3,2,ink);
      }
      bar(42,10,6,24);bar(46,19,11,5);loop(32,45,17,9);
    }else{ // 점
      bar(10,11,25,4);
      for(let j=0;j<15;j++){
        disc(offset+22-j*.72,15+j,3,2,ink);
        disc(offset+22+j*.72,15+j,3,2,ink);
      }
      bar(37,19,12,4);bar(46,10,6,23);
      bar(15,36,34,17);rect(offset+21,41,22,8,c);
    }
  }
}

function* paint(T){
  const pixels=new Uint8Array(512*256*4).fill(255);
  let seed=20130618;
  function noise(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  }
  function dot(x,y,c,w=1){
    const i=(x+(255-y)*512)*4;
    pixels[i]=min(255,round((c>>16)*w));
    pixels[i+1]=min(255,round(((c>>8)&255)*w));
    pixels[i+2]=min(255,round((c&255)*w));
  }
  function rect(x,y,w,h,c){
    for(let v=0;v<h;v++)for(let u=0;u<w;u++)dot(x+u,y+v,c);
  }
  function disc(x,y,w,h,c){
    for(let v=-h;v<=h;v++)for(let u=-w;u<=w;u++)
      if((u/w)**2+(v/h)**2<=1)dot(round(x)+u,round(y)+v,c);
  }
  signs(rect,disc);
  yield;

  // Ochre curtains, open panes and strips of reflected sky.
  for(let k=0;k<4;k++){
    const c=[0x435256,0x565757,0x3a4043,0x334650][k];
    for(let v=0;v<64;v++)for(let u=0;u<64;u++){
      const x=64*k+u;
      const cloth=k===1&&u<41+.19*v||k===2&&u>40+.15*v||k===0&&u<9;
      let w=.93+.19*(1-v/64)+noise()*.052;
      if(v<9||u<6)w*=.67;
      if(cloth)w*=.95+.083*cos(u*1.55-v*.02)+.078*sin(u*.68);
      else if(v>37)w*=.84;
      dot(x,v+64,cloth?0xaba597:c,w);
    }
    if(k===3)rect(193,65,21,60,0x222a2c);
    for(const x of [64*k+22,64*k+41]){
      rect(x-2,65,4,61,0x293433);
      rect(x,65,2,61,0xaaafa6);
    }
  }
  yield;
  // Lime render, a coarse lower band and a dark concrete base.
  for(let k=0;k<3;k++){
    for(let y=0;y<64;y++)for(let x=0;x<80;x++){
      let w=.99+noise()*.052-.035*cos(x*.465+y*.07)*cos(y*.15);
      if(k===2)w-=.17*noise()+max(0,y-52)*.013;
      if(x===1||y===1)w*=.88;
      if(x===2||y===2)w*=1.035;
      dot(256+k*80+x,64+y,[0xebe8de,0xcdcfcb,0x797879][k],w);
    }
  }
  yield;
  for(let k=0;k<4;k++){
    showcase(k*128,k,rect,disc,dot,noise);
    yield;
  }
  const texture=new T.DataTexture(pixels,512,256);
  texture.colorSpace=T.SRGBColorSpace;
  texture.generateMipmaps=true;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

// Four vignettes behind the shopfront glass. Draw the wares before
// the pale diagonal reflections and the shadow of the transom.
function showcase(x,k,rect,disc,dot,rnd){
  const shades=[0xa3c0b8,0xcfa865,0x9d4944,0xd7d3b6,0x53505b,0x647891,0xa1805c];
  const r=(a,b,w,h,c)=>rect(x+a,128+b,w,h,c);
  const arc=(a,b,w,h,c)=>disc(x+a,128+b,w,h,c);
  r(0,0,128,128,0x222c31);
  for(let i=3;i<=124;i++)for(let j=4;j<=125;j++){
    const glow=1.14-.42*(abs(62-i)/64)**2-j*.0019;
    dot(x+i,128+j,k===3?0x273436:0x3c4445,glow+.08*rnd());
  }
  if(k===3){
    // Reflections above the two leaves of the entrance.
    for(let i=0;i<6;i++)r(6+i*21,15,4,92,0x303c3d);
    r(7,16,114,2,0x556366);r(7,17,52,1,0x78868b);
    r(7,97,114,3,0x152224);
    r(80,46,23,16,0xb2ac98);
    r(83,48,16,2,0x794944);
    for(let v=0;v<3;v++)r(84,52+v*3,15-v,1,0x746e60);
  }else{
    for(let j=0;j<3;j++){
      const y=54+j*28;
      r(7,y-6,114,9,0x1a2122);
      r(6,y,116,4,0x715b43);r(6,y,116,1,0xb28d62);
      if(k===0){
        // Stacks of enamel bowls, with the lip in a different colour.
        for(let i=0;i<4;i++){
          const u=21+28*i;
          for(let n=0;n<1+(j+i)%3;n++){
            const h=y-3-n*5;
            const colour=shades[(n+j+i)%shades.length];
            for(let a=0;a<9;a++)r(u-6-(a>>1),h-a,12+(a>>1)*2,1,colour);
            r(u-11,h-9,22,2,0x304446);r(u-10,h-9,19,1,0xdadbd2);
            r(u-6,h-6,2,3,0xe4e0cb);
          }
          r(u-4,y+1,8,3,0xccc5af);
        }
      }else if(k===1){
        // Folded lengths of cloth with exposed ends and paper wrappers.
        for(let i=0;i<3;i++){
          const u=12+i*36;
          for(let n=0;n<2+(i+j)%3;n++){
            const h=y-4-n*6;
            const v=u+round(3*rnd()),w=28+round(5*rnd());
            r(v,h-2,w,5,shades[(i+j*2+n)%7]);
            r(v+5,h-2,5,5,0xd1c9ba);
            r(v+w-5,h-2,2,5,0x494041);r(v+w-3,h-1,2,2,0x756459);
          }
        }
      }else{
        // Laced shoes with dark heels against the cardboard boxes.
        for(let i=0;i<4;i++){
          const u=15+27*i,colour=shades[(i+j)%5];
          r(u,y-16,21,15,0x946948);r(u+1,y-15,20,2,colour);
          r(u+3,y-10,11,5,0xc8bea7);
          const leather=j===0?0x675249:i%2?0xb9b29f:0x202526;
          arc(u+6,y-4,8,3,leather);r(u+8,y-10,11,8,leather);
          for(let l=0;l<3;l++)r(u+6+l*2,y-7-l,1,2,0xd1c5a3);
          r(u-1,y-2,20,2,0x181d1d);
        }
      }
    }
  }
  r(2,4,124,4,0x1f2929);
  for(let i=4;i<125;i++)for(let j=9;j<124;j++){
    if(abs(i+j*.48-55)<9||abs(i+j*.48-69)<2||abs(i+j*.48-124)<5){
      if(rnd()<.23)dot(x+i,128+j,0x829696,.71+.14*rnd());
    }
  }
}

// The outer corner is also the local origin used for the shadows
// below each display. The two OSM walls meet at slightly under 90 degrees.
const frontLength=70.38,sideLength=47.56,roof=10.8;
const stucco=[260,68,71,55],render=[342,68,71,55],skirt=[419,68,71,55];

// An open-backed frame around the inset pane. Keep the joints visible
// at walking height without putting a second wall behind the shop.
function frame(k,u,b,w,h,d,col){
  const x=u-w/2,y=b+h,r=x+w;
  const a=.145,z=a+d,f=.063;
  k.front(u,b+h*.5,a+.004,w,h,0x3b3b37);
  k.front(x,b+h*.5,z,f,h,col);
  k.front(r,b+h*.5,z,f,h,col);
  k.front(u,y,z,w+2*f,.07,col);
  k.front(u,b,z,w+2*f,.072,col);
  k.face([x,b,z],[x,b,a],[x,y,a],[x,y,z],0xa8a8a1);
  k.face([r,b,a],[r,b,z],[r,y,z],[r,y,a],0xada99e);
  k.face([x,b,a],[x,b,z+.03],[r,b,z+.03],[r,b,a],0xc4c1b5);
  k.face([x,y,z],[x,y,a],[r,y,a],[r,y,z],0x8b877c);
}

function upperPane(k,u,b,j){
  const w=1.19,h=1.218,v=(j*13+(j>>2)*3)%4,top=b+h;
  frame(k,u,b,w,h,.085,0xd7d7cf);
  k.front(u,b+h/2,.164,w-.066,h-.069,white,[3+v*64,67,58,58]);
  k.box(u,b-.018,.203,w+.162,.089,.18,0xc9c7ba);
  if(v===3){
    // A casement stands ajar, still attached at the left hinge.
    const x=u-.575,r=x+.289,a=.218,z=.51;
    const panel=(l,b,w,t,c)=>{
      const p=(s,v)=>[x+(r-x)*s,v,a+(z-a)*s];
      k.face(p(l,b),p(l+w,b),p(l+w,t),p(l,t),c);
    };
    panel(.1,b+.104,.8,top-.066,0x425057);
    for(const q of [0,.9])panel(q,b+.068,.1,top-.032,cream);
    for(const y of [b+.064,top-.077])panel(.1,y,.8,y+.047,cream);
  }
}

// A shallow open display by the corner and another by the door.
// Turn the sides and lip of each basin, leaving the inside visible.
function china(k,x,b,h,offset){
  const palette=[0xf0ebd9,0xb3d4c7,0xbb593e,0x88a2b6,0xe1be76];
  k.front(x,b+h/2,.165,2.198,h-.058,0x3b4547);
  for(let j=0;j<3;j++){
    const y=b+.058+h*(.071+.238*j);
    k.box(x,y-.03,.301,2.19,.06,.287,0x866b51);
    k.box(x,y-.021,.449,2.20,.021,.016,0xa38b73);
    for(let i=0;i<4;i++){
      const u=x+(i-1.5)*.513,v=.305;
      const r=.106+.007*((i+j)%3);
      const size=12,step=2*PI/size;
      const at=(a,r,h)=>[u+r*cos(a),y+h,v-r*sin(a)];
      const c=palette[(i*2+j+offset)%5],d=.119+.039*((i+2*j)%3);
      for(let n=0;n<size;n++){
        const a=step*n,t=step*(n+1);
        const ring=(lo,z,hi,w,colour,shade)=>k.face(at(a,lo,z),at(t,lo,z),at(t,hi,w),at(a,hi,w),colour,null,shade);
        if(d>.14){
          const radius=h=>r-(r-.068)*h/d;
          ring(.068,0,radius(.05),d-.05,c,.68);
          ring(radius(.05),d-.05,radius(.038),d-.038,0x52717c);
          ring(radius(.038),d-.038,r,d,c);
        }else ring(.068,0,r,d,c,.68);
        ring(r,d,r+.005,d+.017,0x344751,.89);
        ring(r+.005,d+.017,r-.008,d+.021,cream);
        ring(r-.008,d+.021,.058,.019,0xe7e5d7,.86);
        k.face(at(a,.058,.019),at(t,.058,.019),[u,y+.019,v],null,0xb9bcb6);
      }
      k.box(u+.104,y-.022,.464,.099,.041,.008,0xf0e1bc);
      for(const s of sides)k.front(u+.104+s*.014,y-.02,.471,.014,.008,0x874c45);
    }
  }
}

function counter(k,x,base,h,j,open){
  const b=base+.52,hh=h-b-.23,width=2.27;
  frame(k,x,b,width,hh,.109,0xdbdcd5);
  const v=(j+(j>>2))%3;
  if(open)china(k,x,b,hh,j);
  else k.front(x,b+hh/2,.165,width-.06,hh-.067,0xdeddd5,[4+v*128,132,120,120]);
  k.box(x,b+hh*.79,.198,width,.062,.078,0xc3c3b7);
  if(open){
    k.box(x,b+hh*.79,.348,width,.09,.494,cream);
    k.box(x,b-.026,.34,width+.19,.098,.508,stone);
  }
  for(const s of sides){
    if(open)k.box(x+s*.784,b+hh*.892,.196,.042,hh*.18,.066,0xbebfb7);
    else k.box(x+s*.784,b+hh*.5,.196,.042,hh-.06,.066,0xbebfb7);
  }
  k.box(x,b-.04,.215,width+.12,.117,.225,0xd0cdc2);
  k.box(x,b-.127,.201,width+.039,.079,.118,0x797673);
}

function entrance(k,x,base,h){
  const u=2.16,y=base+.087,top=h-.07,door=top-.477;
  frame(k,x,y,u,top-y,.17,0xece9df);
  k.front(x,(y+top)/2,.175,u-.034,top-y-.04,white,[389,132,118,119]);
  k.box(x,door,.215,u,.077,.084,cream);
  k.box(x,(y+door)/2,.243,.112,door-y,.102,0xddddcf);
  k.box(x,y+.21,.246,u-.073,.39,.056,0x797973);
  k.box(x,y+.38,.259,u-.073,.083,.067,0xb9b6ab);
  for(const s of sides){
    const a=x+s*.155,g=.411;
    for(const j of [-1,1]){
      const v=y+1.1+j*.22;
      k.box(a,v,.288,.073,.071,.254,iron);
      k.box(a,v,.374,.04,.046,.091,0xa6a397);
    }
    k.box(a,y+1.1,g,.047,.501,.053,0xc9c3ac);
    const u=x+s*1.227;
    k.box(u,(top+base)/2,.254,.234,top-base+.09,.448,0xebeae1);
    k.box(u,base+.234,.271,.276,.461,.47,0xc6c4ba);
  }
  k.box(x,y-.111,.386,2.692,.222,.677,0xaaa99a);
  k.box(x,h+.129,.712,3.083,.221,1.498,0xefeadf);
  k.box(x,h+.257,.726,3.151,.058,1.531,0x8f9293);
  k.box(x,h+.012,1.396,3.037,.08,.12,0xc7bfb4);
  for(const s of sides)k.box(x+.75*s,h+.001,.72,.41,.059,.232,0xd2c9ae);
}

function nameplates(k,x,y){
  // Mount seven individual plates above the door and its two neighbours.
  for(let j=0;j<7;j++){
    const u=x+(j-3)*1.33;
    k.box(u,y,.368,1.132,.882,.202,0x736b64);
    k.box(u,y,.443,1.083,.847,.116,0xc7c0b1);
    k.front(u,y,.51,1.024,.824,white,[2+64*j,2,60,60]);
    for(const s of sides)k.box(u+.328*s,y-.449,.288,.074,.08,.478,iron);
  }
  k.box(x,y-.489,.245,9.249,.062,.276,0xcac3b2);
}

// The ground rises by more than a metre along each wing. The waist
// and the window sills step with it while the cornice stays level.
function* wing(k,length,bays,level,side){
  const pitch=length/bays;
  for(let i=0;i<bays;i++){
    const l=i*pitch,r=l+pitch,u=(l+r)/2;
    const base=level(u,.33),floor=round(base*10)*.1;
    const high=side?max(3.27,floor+1.98):3.196;
    const tint=i%5===2?0xf8f7f4:white;
    k.front(u,(roof+high)/2,.109,pitch,roof-high,tint,stucco);
    k.front(u,(high+floor-.43)/2,.106,pitch,high-floor+.43,white,render);
    k.front(u,floor-.028,.125,pitch,.788,white,skirt,.71);
    k.box(u,high-.058,.167,pitch-.007,.172,.175,stone);
    k.box(u,high+.064,.17,pitch-.009,.074,.183,cream);
    k.box(u,roof-.552,.177,pitch-.007,.062,.153,stone);
    if(i){
      k.front(l,7.14,.126,.021,6.114,0xbbbbb5);
      k.front(l+.022,7.14,.126,.019,6.114,cream);
    }
    for(let j=0;j<3;j++)upperPane(k,u,4.482+j*2.076,i*7+j+2);
    if(!side&&(i===3||i===16))entrance(k,u,base,high);
    else counter(k,u,floor,high,i,!side&&(i===0||i===4));
    if((i&3)===3)yield;
  }
  k.box(length/2,roof-.247,.168,length+.14,.126,.266,0xc4c4bb);
  k.box(length/2,roof-.131,.164,length+.187,.143,.409,0xeeeade);
  k.box(length/2,roof+.008,.025,length+.234,.13,.772,0x608094);
  k.box(length/2,roof+.074,.019,length+.267,.027,.818,0x93aabb);
  // Downpipes end above the plinth instead of following the roof down.
  for(const x of [pitch*1.03,length-pitch]){
    const foot=level(x,.37)+.244;
    k.barrel(x,.389,[[foot,.095,0x8b8680],[foot+.19,.086,0xc0beb4],
      [roof-.54,.076,0x9ea3a1],[roof-.35,.163,0xc2c4bb],[roof-.258,.17]],8);
    for(let i=0;i<4;i++){
      const y=roof-1.143-i*2.18;
      k.box(x,y,.272,.222,.061,.411,0x727472);
    }
  }
  if(!side)nameplates(k,pitch*3.5,4.079);
}

function* store(k,site,ground,blocks){
  const {x,z,angle}=site,y=243;
  // Work relative to the outside corner, even on the short return wall.
  const draw=function*(u,v,turn,length,count,side){
    const a=angle*PI/180,c=cos(a),s=sin(a),h=angle+turn;
    const nx=x+u*c-v*s,nz=z+u*s+v*c;
    const ca=cos(h*PI/180),sa=sin(h*PI/180);
    const at=(u,v)=>[nx+u*ca-v*sa,nz+u*sa+v*ca];
    const level=(u,v)=>ground(...at(u,v))-y;
    k.place(nx-x,0,nz-z,h);
    yield* wing(k,length,count,level,side);
    // Leave the actual building in control of its roof. These narrow
    // strips stop a shoulder just short of the glazing and door handles.
    for(let j=0;j<4;j++){
      const u=(j+.5)*length/4,[x,z]=at(u,0);
      const bottom=level(u,.21)-.62;
      blocks.push(footprint({x,z,y:y+bottom,angle:h},length/8,-.078,.272,roof-bottom));
    }
    if(!side)for(const j of [3,16]){
      const u=(j+.5)*length/count,[x,z]=at(u,0);
      blocks.push(footprint({x,z,y:y+level(u,.33),angle:h},1.38,.161,.489,3.51));
    }
  };
  yield* draw(0,0,0,frontLength,22,false);
  yield* draw(-3.531,-47.43,85.742,sideLength,15,true);
  k.place(0,0,0,angle);
  k.box(0,5.612,0,.393,10.286,.396,0xdddcd5);
  k.box(0,.921,0,.425,1.153,.42,0x999691);
  k.box(0,roof-.26,0,.622,.334,.581,0xdeddd8);
}

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const blocks=[];
  const tx=Math.floor(site.x/1000),tz=Math.floor(site.z/1000);
  let mesh,stopped=false,job;
  function* build(ground){
    const k=workshop(T,256,[504,16,0,0]);
    yield* store(k,site,ground,blocks);
    const map=yield* paint(T);
    const material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
    mesh=new T.Mesh(k.finish(),material);
    mesh.position.set(site.x,243,site.z);
    mesh.name='KP Hoeryong shopfront';
    mesh.receiveShadow=mesh.castShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(blocks);
  }
  const ready=terrain(tx,tz).then(data=>{
    if(stopped)return;
    job=build(plotHeight(tx,tz,data));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline viewer */ }
  });
  return {ready,dispose(){
    if(stopped)return;
    stopped=true;
    job?.return();
    if(!mesh)return;
    collider?.removeExtra(blocks);
    scene.remove(mesh);
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;
  }};
}
