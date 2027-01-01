// The commuters and luggage share one rig in local metres. The model
// carries four pivots for two heads, a pointing hand and the folded paper.
import {figureTier} from './north-tiers.js';
const summer=[0,0x666d60,0x424c45,0xb57061,0x894b41,0x393e42,0x353943,0xead6ac];
const winter=[0,0x323a47,0x252b36,0x593741,0x402a35,0x292b32,0x2b2e3a,0xc08076];

// Diffuse contact under the two pairs of shoes and the carrier. Keep
// the thin tyres grounded on the station slabs without a shadow map.
function contact(T){
  const pos=[],tint=[],idx=[];
  function patch(x,z,w,d,opacity){
    const start=pos.length/3;
    pos.push(x,.006,z);tint.push(255,255,255,opacity);
    for(let i=0;i<12;i++){
      const t=i*Math.PI/6;
      pos.push(x+w*Math.cos(t),.006,z+d*Math.sin(t));tint.push(255,255,255,0);
      idx.push(start,start+1+(i+1)%12,start+1+i);
    }
  }
  patch(.02,.158,1.1,.46,44);
  for(const s of [-1,1]){
    patch(s*.54,.158,.21,.093,134);
    patch(.302,.158+s*.163,.117,.074,92);
    patch(.079+s*.043,-.422+s*.103,.204,.163,116);
    patch(-1.353-s*.003,-.126-s*.106,.211,.141,119);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.BufferAttribute(new Uint8Array(tint),4,true));
  g.setIndex(idx);
  const mat=new T.MeshBasicMaterial({color:0x111628,vertexColors:true,transparent:true,
    depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  return new T.Mesh(g,mat);
}

export function travellers(T,bytes){
  const d=new DataView(bytes);
  if(bytes.byteLength<36||d.getUint32(0)!==0x4b504831)throw Error('Invalid station group');
  const n=d.getUint16(4,true),count=d.getUint16(6,true);
  const bones=d.getUint16(8,true),k=d.getUint16(10,true);
  if(!n||!count||count%3||bones!==4||k<8||k>255||36+4*k+2*count+8*n!==bytes.byteLength)
    throw Error('Invalid station mesh layout');
  const pivots=new Int16Array(bytes,12,12),palette=new Uint32Array(bytes,36,k);
  const index=new Uint16Array(bytes,36+4*k,count);
  const points=new Int16Array(bytes,index.byteOffset+2*count,3*n);
  const paint=new Uint8Array(bytes,points.byteOffset+6*n,n);
  const joints=new Uint8Array(bytes,paint.byteOffset+n,n);
  for(const i of index)if(i>=n)throw Error('Invalid station mesh index');
  const xyz=new Float32Array(3*n),rgb=new T.BufferAttribute(new Float32Array(3*n),3);
  const ids=new Uint8Array(n*4),weights=new Float32Array(n*4);
  for(let i=0;i<n;i++){
    if(paint[i]>=k||joints[i]>bones)throw Error('Invalid station skin');
    ids[i*4]=joints[i];weights[i*4]=1;
    for(let j=3*i;j<3*i+3;j++)xyz[j]=points[j]*.001;
  }
  const g=new T.BufferGeometry();
  g.setIndex(new T.BufferAttribute(index,1));
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  g.setAttribute('color',rgb);
  g.setAttribute('skinIndex',new T.BufferAttribute(ids,4));
  g.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
  g.computeVertexNormals();
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const mesh=new T.SkinnedMesh(g,mat);
  const rig=Array.from({length:5},()=>new T.Object3D());
  const [root,rider,arm,visitor,sheet]=rig;
  for(let i=1;i<rig.length;i++){
    root.add(rig[i]);
    rig[i].position.fromArray(pivots,3*(i-1)).multiplyScalar(.001);
  }
  root.updateMatrixWorld(true);
  mesh.bindMode='detached';mesh.bind(new T.Skeleton(rig));
  mesh.name='KP Hamhung travellers';
  mesh.boundingSphere=new T.Sphere(new T.Vector3(-.38,.84,-.1),1.75);
  mesh.castShadow=mesh.receiveShadow=true;
  const shade=contact(T);
  mesh.add(shade);

  let last;
  function dress(feels,month){
    const cold=Number.isFinite(feels)?feels<9:month<=3||month>=11;
    if(cold===last)return;
    const clothes=cold?winter:summer;
    const colors=Array.from(palette,(c,j)=>new T.Color(clothes[j]??c));
    for(let i=0;i<n;i++)colors[paint[i]].toArray(rgb.array,3*i);
    rgb.needsUpdate=true;last=cold;
  }
  function pose(seconds,reduced){
    // Raise the folded directions, look up from the little sketch and
    // indicate the coach. The other hand stays on the handlebar.
    const t=reduced?0:seconds%17;
    function ease(a,d){
      const f=Math.max(0,Math.min(1,(t-a)/d));
      return f*f*(3-2*f);
    }
    const read=ease(1.4,1.3)-ease(6.4,1.1);
    const point=ease(5.8,1.45)-ease(9.7,1.4);
    const glance=ease(7.9,1.6)-ease(11.1,2.4);
    const nod=ease(13,.5)-ease(13.5,.6);
    rider.rotation.set(.05+.21*read+.084*nod,-.42-.42*point,0,'YXZ');
    visitor.rotation.set(.076+.31*read+.14*nod,.14-1.12*glance,0,'YXZ');
    arm.rotation.set(0,.24*point,-.34*point);
    sheet.rotation.set(.096*read,0,.248*read);
    root.updateMatrixWorld(true);
  }
  function dispose(){
    mesh.removeFromParent();
    shade.geometry.dispose();shade.material.dispose();mesh.remove(shade);
    mesh.skeleton.dispose();mat.dispose();g.dispose();
  }
  return {mesh,pose,dress,dispose};
}

export function forecourt({T,scene,site,x,z,collider,bytes}){
  const a=site.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const y=site.y+.08;
  function obstacle(u,v,w,d,h){
    const pts=[];
    for(const [p,q] of [[u-w,v-d],[u+w,v-d],[u+w,v+d],[u-w,v+d]])
      pts.push(x+p*c-q*s,z+p*s+q*c);
    const xs=[pts[0],pts[2],pts[4],pts[6]],zs=[pts[1],pts[3],pts[5],pts[7]];
    return {pts,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),low:y-.08,top:y+h};
  }
  const bounds=[obstacle(0,.16,.878,.234,1.1),obstacle(.114,-.405,.232,.211,1.76),
    obstacle(-1.376,-.068,.251,.273,1.67)];
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let pair,visible=false;
  function hide(){
    if(!visible)return;
    visible=pair.mesh.visible=false;
    collider?.removeExtra(bounds);
  }
  function update(pos,light,seconds=performance.now()*.001){
    const game=globalThis.__game,h=light??game?.clockH?.()??12,wx=game?.weather;
    const r=(game?.mobile?.lowSpecActive?42:68)+(visible?8:0);
    const d2=(pos.x-x)**2+(pos.z-z)**2;
    if(h<7||h>=18.5||wx?.mode==='rain'||wx?.mode==='snow'||wx?.mode==='storm'||
       d2>r*r||(!visible&&d2<2.1**2))return hide();
    if(!pair){
      pair=travellers(T,bytes);
      pair.mesh.rotation.y=-a;
      pair.mesh.position.set(x,y,z);
      scene.add(pair.mesh);
    }
    if(!visible){
      collider?.addExtra(bounds);
      visible=pair.mesh.visible=true;
    }
    pair.dress(wx?.feelsC,new Date().getUTCMonth()+1);
    figureTier(T,pair.mesh,Math.sqrt(d2),'travellers');
    pair.pose(seconds,reduced?.matches);
  }
  return {update,dispose(){hide();pair?.dispose();pair=null;}};
}
