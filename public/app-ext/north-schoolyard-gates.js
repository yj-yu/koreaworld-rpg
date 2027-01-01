import {gym} from './north-schoolyard-bars.js';
import {paths} from './north-schoolyard-path.js';
import {boundary} from './north-schoolyard-walls.js';
import {helix} from './north-schoolyard-spiral.js';
import {workshop,plotHeight,footprint} from './north-display-kit.js';
import {block} from './north-schoolyard-school.js';
import {finish,white} from './north-schoolyard-lights.js';

export function createScenery({T,scene,sites:[site],collider,terrain}){
  const {x,y,z,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000),bounds=[];
  const surface=footprint(site,6.021,0,5.126,1);
  let removed=false,mesh;
  let porch;
  surface.floor=(x,z)=>porch?.(x,z);
  const ready=terrain(tx,tz).then(tile=>{
    if(removed)return;
    const at=plotHeight(tx,tz,tile);
    const ground=(u,v)=>at(x+c*u-s*v,z+s*u+c*v)-y;
    const k=workshop(T,64,white);
    function barrier(u,v,w,d,h,turn=0){
      const ref={x:x+c*u-s*v,z:z+s*u+c*v,angle:angle+turn,y:y+ground(u,v)};
      bounds.push(footprint(ref,w,-d,d,h));
    }
    block(k,ground);helix(k,ground,barrier);
    boundary(k,ground,barrier);
    gym(k,ground,barrier);paths(k,ground);
    for(const f of [-1,1]){
      barrier(.141+f*20,.136,14.417,.161,12);
      barrier(.141+f*34.627,-8.78,.181,8.941,13.5);
    }
    barrier(.141,-17.598,34.42,.193,13.5);
    const front=[[3.357,.716],[3.793,.563],[4.231,.411],[4.669,.26],[5.108,.108]];
    let back=0;
    for(const [v,h] of front){
      k.box(.141,h-.987,(back+v)/2,11.72,1.974,v-back,0xaea999);
      k.box(.141,h-.046,v-.069,11.686,.092,.142,0xd6d4c9);
      back=v;
    }
    for(let i=0;i<4;i++)barrier(.141+(i-1.5)*3.31,2.76,.274,.302,4.42);
    barrier(.141,.536,5.48,.267,4.78);
    porch=(a,b)=>{
      if(removed)return;
      const u=(a-x)*c+(b-z)*s-.141,v=(b-z)*c-(a-x)*s;
      if(Math.abs(u)>5.86||v<0||v>5.108)return;
      for(const [end,h] of front)if(v<=end)return Math.max(at(a,b),y+h);
    };
    const material=new T.MeshStandardMaterial({map:finish(T),vertexColors:true,side:T.DoubleSide,roughness:.86});
    const g=k.finish(),rgb=g.attributes.color;
    // The light plaster and solid colour trims need one byte per channel.
    g.setAttribute('color',new T.BufferAttribute(Uint8Array.from(rgb.array,v=>Math.round(v/257)),3,true));
    mesh=new T.Mesh(g,material);
    mesh.name='KP country school';
    mesh.receiveShadow=mesh.castShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-r;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);collider?.addExtra(bounds);
  });
  return {ready,surface,dispose(){
    if(removed)return;
    removed=true;
    if(!mesh)return;
    collider?.removeExtra(bounds);
    mesh.removeFromParent();mesh.geometry.dispose();
    mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;
  }};
}
