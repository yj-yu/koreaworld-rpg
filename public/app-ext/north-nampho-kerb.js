import {parkMesh} from './north-park-kit.js';
import {approach} from './north-nampho-walkway.js';
import {footprint,workshop} from './north-display-kit.js';

// The boundary follows the bend in the residential road. Keep the opening
// opposite the shared entrance clear and cap the weathered concrete in stone.
export function* kerb(T,site,crown,at,bounds){
  const k=workshop(T);
  const stones=[0xa19987,0x91897c,0x9b978d,0xada899,0x948f80,0xaca495,0x948a7a,0x988e7b];
  const corners=[[1,.73],[1,-.71],[.72,-1],[-.75,-1],[-1,-.77],[-1,.72],[-.72,1],[.76,1]];
  const row=[-10.71,-7.537,-4.505,-1.199,.531,4.641,7.694,10.893];
  for(const [j,u] of row.entries()){
    const v=-1.694-.096*Math.max(0,7.481-u),h=crown(u,v);
    const angle=site.angle+(u<7.48?-5.762:0)+(j%3-1)*2.143;
    const [x,z]=at(u,v),w=.18+(j%4)*.006;
    // The raised pavement hides the first 23 cm of concrete.
    const top=.796+(j%5)*.024;
    k.place(u,h,v,angle-site.angle);
    const point=(i,t,r)=>[r*corners[i][0],t,r*corners[i][1]];
    for(let i=0;i<8;i++){
      const next=(i+1)%8;
      const face=(y,t,a,b,col)=>k.face(point(i,y,a),point(next,y,a),
        point(next,t,b),point(i,t,b),col);
      const edge=top-.139;
      face(-.154,.284,w,w,0x746e60);
      face(.284,edge,w,w,stones[(j+i)%8]);
      face(edge,top-.091,w,w+.008,0xbeb9ab);
      face(top-.091,top,w+.008,w*.538,0xd5cdbc);
      k.face(point(i,top,w*.538),point(next,top,w*.538),[0,top,0],null,0xcfc7b5);
    }
    bounds.push(footprint({x,z,y:site.y+h,angle},w,-w,w,top));
  }
  approach(k,crown);
  const geometry=k.finish();
  let mesh;
  try{
    ({mesh}=yield* parkMesh(T,geometry));
  }finally{
    if(!mesh)geometry.dispose();
  }
  geometry.deleteAttribute('uv');
  mesh.name='KP Nampho gateposts';
  mesh.position.set(site.x,site.y,site.z);mesh.rotation.y=-site.angle*Math.PI/180;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  return mesh;
}
