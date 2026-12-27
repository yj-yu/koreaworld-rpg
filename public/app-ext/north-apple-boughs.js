// Kosan. Small fruiting branches at the head of the orchard, based on
// the white supports and lateral growth in the orchard photographs.
// See docs/NORTH_PHOTOS.md#kosan-picking.
import { workshop } from './north-display-kit.js';
import { rod } from './north-moorings.js';

const {sin,cos,PI,hypot,sqrt,round,floor,abs,max,min}=Math,tau=2*PI;
const paper=[492,12,0,0],ivory=0xffffff;
const tones={
  spring:[0x648837,0x739847,0x89a649,0x92ac52,0xa8bf5a],
  summer:[0x456926,0x4d782b,0x659036,0x76a041,0x84a945],
  ripe:[0x4d7027,0x638333,0x758e33,0x86a03a,0x9fba53],
  autumn:[0x8b662e,0x9a8032,0xb39141,0xc89b42,0xd2aa4b]
};

function colour(map,stage){
  const px=map.image.data;
  px.fill(0);
  const colors=tones[stage];
  function tint(x,y,c,f=1){
    const p=4*(round(x)+512*(127-round(y)));
    px[p]=min(255,(c>>16)*f);
    px[p+1]=min(255,(c>>8&255)*f);
    px[p+2]=min(255,(c&255)*f);
    px[p+3]=255;
  }
  function spot(x,y,r,c){
    for(let i=floor(x-r);i<=x+r;i++)for(let j=floor(y-r);j<=y+r;j++){
      if((i-x)**2+(j-y)**2<=r*r)tint(i,j,c);
    }
  }
  function line(x,y,u,v,r,c){
    const n=max(1,round(hypot(u-x,v-y)*1.25));
    for(let j=0;j<=n;j++)spot(x+(u-x)*j/n,y+(v-y)*j/n,r,c);
  }
  function blade(x,y,a,h,w,c,t){
    const u=cos(a),v=sin(a);
    const left=floor(x+min(0,h*u)-1.34*w),right=x+max(0,h*u)+1.34*w;
    const top=floor(y+min(0,h*v)-1.34*w),bottom=y+max(0,h*v)+1.34*w;
    for(let i=left;i<=right;i++)for(let j=top;j<=bottom;j++){
      const m=(i-x)*u+(j-y)*v,p=m/h;
      if(p<0||p>1)continue;
      const d=sin(p*PI),s=(j-y)*u-(i-x)*v-d*w*t;
      const rim=w*sqrt(d)*(1.13-.426*p)*(1+.052*sin(m*2.12));
      if(abs(s)>rim)continue;
      const tone=abs(s)<.65?1.314:(s<0? .782:.994)+.078*cos((abs(s)-m)*.89);
      tint(i,j,c,tone);
    }
  }
  for(let i=0;i<4;i++){
    const off=i*119+60;
    const axis=v=>off+4.3*sin(v*3.9+i)*sin(v*PI);
    for(let j=0;j<9;j++){
      line(axis(j/9),125-99*j/9,axis((j+1)/9),125-99*(j+1)/9,1.64-j*.077,0x685039);
    }
    for(let j=0;j<12;j++){
      const side=j%2?1:-1,t=i*4.21+j*5.31;
      const f=(j+1)/14,x=axis(f),y=125-99*f;
      const a=-PI/2+side*(.88+.202*sin(t));
      const h=9+9*(1-f)+5*cos(t*.659);
      const u=x+cos(a)*h,v=y+sin(a)*h;
      line(x,y,u,v,1,0x6d5739);
      if(!colors)continue;
      blade(u,v,a,19+4.28*sin(t+1.3),8.54,colors[(i+j*3)%5],.271*sin(t));
      if(j%3){
        const b=a-side*(1.474+.32*cos(t));
        blade(u,v,b,14.6+3.8*cos(t*2.17),6.38,colors[(2+i+j)%5],.38*sin(t));
      }
    }
    if(colors)blade(axis(1),26,-PI/2+.11*sin(i),19.43,8.18,colors[i+1],.13);
    if(stage==='spring'){
      for(let j=0;j<2;j++){
        const f=.44+.369*j,x=axis(f)+(i%2===j?-1:1)*16,y=125-99*f;
        for(let k=0;k<5;k++){
          const a=tau*k/5+i;
          spot(x+cos(a)*6.256,y+sin(a)*6.256,5.193,k%2?0xffe3e4:0xfff6f2);
        }
        spot(x,y,3.12,0xe2b544);
      }
    }
  }
  for(let y=1;y<27;y++)for(let x=480;x<511;x++)tint(x,y,ivory);
  map.needsUpdate=true;
}

// Four planar faces meet along the rib, with a second fold along
// the length. Each cluster has its own inclination and roll.
function spray(k,p,a,rise,size,roll,fold,i,ink){
  const c=cos(a),s=sin(a),f=cos(roll),g=sin(roll);
  const h=sqrt(1-rise*rise);
  const axis=[c*h,rise,s*h];
  const left=[-s*f-c*rise*g,h*g,c*f-s*rise*g];
  const up=[s*g-c*rise*f,h*f,-c*g-s*rise*f];
  const point=(j,l)=>p.map((x,t)=>x+size*(
    axis[t]*j*.5+left[t]*l*.44+up[t]*(abs(l)*fold+(j===1? .072:0))
  ));
  const u=3+119*i;
  for(const l of [-1,0])for(let j=0;j<2;j++){
    k.face(point(j,l),point(j,l+1),point(j+1,l+1),point(j+1,l),
      ink,[u+57*(l+1),64-61*j,57,61],j? .862:.654);
  }
}

const shades=[0xe8edcc,0xf4f1e1,0xd0dfbe,0xebf5de,ivory,0xf9f5df];
function branches(k,[x,y,z,h,t],row){
  let seq=0;
  function fan(root,a,r,d,scale){
    const i=seq++,seed=.763*row+4.523*i;
    // Train the low growth back into the row where the picker reaches.
    if(row===4){
      if(i===6){a+=PI;scale=.792;d=.391;}
      if(i===7){a+=.77;scale=.873;}
      if(i===1)scale=.823;
    }
    const side=a+.329*sin(seed);
    const base=[root[0]+cos(a)*r*.566,root[1]+d*.49,root[2]+sin(a)*r*.566];
    const tip=[base[0]+cos(side)*r*.465,root[1]+d,base[2]+sin(side)*r*.465];
    rod(k,root,base,.0138*scale,0x5b4936);
    rod(k,base,tip,.0093*scale,0x785b40);
    for(let j=row===4&&i===6?3:0;j<9;j++){
      const u=seed+2.39997*j,q=.368+.131*(j%5);
      const origin=j<3?root.map((v,i)=>v+(base[i]-v)*q):j===8?tip:
        base.map((v,i)=>v+(tip[i]-v)*q);
      const lean=j===8? .737:.181+.486*cos(u*1.739);
      const length=scale*(.491+.107*sin(u*2.15));
      const twist=.991*cos(u*1.121);
      const arm=j===8?side:a+u;
      spray(k,origin,arm,lean,length,twist,.074+.063*sin(u),(j+row+i)%4,shades[(j*7+row+i)%6]);
    }
  }
  for(let j=0;j<5;j++){
    const a=t+j*2.38,b=y+.54+j*.279,r=.87-j*.058;
    const p=[x+cos(a)*r,b+.34,z+sin(a)*r];
    fan(p,a+.574*cos(row+j),.219,.334,.989);
    const branch=[x+cos(a)*r*.527,b+.179,z+sin(a)*r*.527];
    fan(branch,a+1.274,.445,.42,1.046);
  }
  for(let j=0;j<4;j++){
    const a=t+1.213+j*2.38;
    fan([x,y+.681+j*.296,z],a,.867-.083*j,.354,1.103);
    const h0=h*(.489+j*.078),scale=1.05-j*.049;
    fan([x+.019,y+h0,z],a+.973,.61-j*.089,h*.164,scale);
  }
}

export function createScenery({T,scene,sites:[site]}){
  let mesh,orchard,job,ready,stage,stopped=false;
  function* build(frames){
    const k=workshop(T,128,paper);
    k.place(0,0,0,site.angle);
    for(let i=0;i<frames.length;i++){
      branches(k,frames[i],i);
      yield;
    }
    const geo=k.finish();
    const map=new T.DataTexture(new Uint8Array(512*128*4),512,128);
    map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
    map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
    const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.39});
    mesh=new T.Mesh(geo,mat);
    mesh.name='KP Kosan apple boughs';
    mesh.position.set(site.x,0,site.z);
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.visible=false;
    scene.add(mesh);
    update();
  }
  function update(){
    const near=orchard.canPrune;
    if(near!==mesh.visible){
      mesh.visible=near;
      orchard.prune(near);
    }
    if(!near||stage===orchard.stage)return;
    stage=orchard.stage;
    colour(mesh.material.map,stage);
  }
  function release(){
    if(mesh){
      orchard.prune(false);
      scene.remove(mesh);
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    }else job?.return();
    orchard=mesh=stage=job=ready=null;
  }
  function watch(next){
    if(stopped)return;
    if(orchard&&orchard!==next)release();
    if(mesh)return update();
    if(job||!next?.boughs?.length)return;
    orchard=next;
    job=build(next.boughs);
    if(globalThis.__koopWork){
      const pending=job;
      ready=globalThis.__koopWork.run(pending);
      ready.catch(e=>{
        if(job===pending)console.warn('Kosan branches',e);
      });
    }else while(!job.next().done){ /* offline viewer */ }
  }
  return {watch,get ready(){return ready;},dispose(){
    if(stopped)return;
    stopped=true;
    release();
  }};
}
