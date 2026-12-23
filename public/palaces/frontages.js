import {placed} from '../lib/picture-stream.js';

// OSM-derived entrance traces and counters, in metres relative to each start.
// Dimensions and stone courses are estimates. The free site has an information board.
export function createFrontages(T,scene,ground,routes,entries,loadFence){
  const cache=new Map(),unit=new T.BoxGeometry(),material=new T.MeshStandardMaterial({roughness:.85});
  const c=new T.Color();
  function build(id){
    const [ox,oz]=routes[id][0],group=new T.Group(),items=[],o=new T.Object3D();
    group.position.set(ox,0,oz);
    const {office:[x,z,a,w,d,n],walls}=entries[id];
    let X,Z,A,Y;
    function frame(x,z,a){
      X=x;Z=z;A=a;Y=ground(ox+x,oz+z);
    }
    function box(u,y,v,l,h,b,color,pitch=0){
      o.position.set(X+u*Math.cos(A)+v*Math.sin(A),Y+y,Z-u*Math.sin(A)+v*Math.cos(A));
      o.rotation.set(pitch,A,0,'YXZ');o.scale.set(l,h,b);o.updateMatrix();
      items.push([o.matrix.clone(),color]);
    }
    const tile=0x39424b,red=0x7d392f,green=0x27574e,stone=0xb5ada1;
    for(const [x0,z0,x1,z1,h] of walls){
      const len=Math.hypot(x1-x0,z1-z0),count=Math.ceil(len/2.15),l=len/count;
      const yaw=Math.atan2(z0-z1,x1-x0);
      for(let j=0;j<count;j++){
        frame(x0+(j+.5)*(x1-x0)/count,z0+(j+.5)*(z1-z0)/count,yaw);
        box(0,h/2-.48,0,l+.015,h+.55,.64,0x857f76);
        const rows=Math.round((h-.32)/.29),rise=(h-.32)/rows;
        for(let i=-2;i<rows;i++)for(let k=0;k<3;k++){
          const len=k===1?l/2:(k===0?(i%2?.18:.32):(i%2?.32:.18))*l;
          box(k===1?(i%2?-.07:.07)*l:(k-1)*(l-len)/2,(i+.5)*rise,0,len-.012,rise-.014,.69,
            [0xc2bbaf,0xaaa49b,0xbab5ac,0xd0c8b7,0xb0aba2][(i*31+19*j+k+100)%5]);
        }
        box(0,h-.28,0,l+.025,.14,.79,0xede2cd);
        for(const s of [-1,1]){
          box(0,h-.11,s*.25,l+.02,.11,.61,tile,s*.42);
          for(let k=0;k<10;k++)box(l*((k+.5)/10-.5),h-.06,s*.26,.074,.089,.63,0x525862,s*.42);
        }
        box(0,h+.09,0,l+.02,.13,.17,0x323639);
      }
    }
    const numWall=items.length;
    frame(x,z,a);
    const v=d/2;
    // Keep long wooden counters level and support them below the sloping grade.
    if(n){
      Y=ground(ox+x+(v+.6)*Math.sin(a),oz+z+(v+.6)*Math.cos(a));
      box(0,-.84,0,w+.12,1.98,d+.16,0xa29b8d);
      box(0,-.16,0,w+.26,1.02,d+.24,stone);
      box(0,1.54,0,w,2.46,d,0xe3d8c0);
      box(0,1.01,v+.1,w,.11,.46,0x766250);
      // Low rail, paired posts, corbels, rafters, and parallel eave stripes.
      for(const side of [-1,1]){
        box(0,.82,v*side,w+.1,.085,.14,red);
        box(0,2.68,(v+.27)*side,w+.48,.055,.18,0xdda26a);
        for(let i=0;i<=n*5;i++){
          const u=(i/(n*5)-.5)*(w+.12);
          box(u,2.84,(v+.28)*side,.12,.135,.67,0x95634a,side*.22);
          box(u,2.777,(v+.613)*side,.092,.096,.045,0xebe2c6);
        }
      }
      box(0,2.55,0,w+.23,.27,d+.18,red);
      box(0,2.75,0,w+.62,.15,d+.6,green);
      box(0,2.86,0,w+.85,.09,d+.8,0xcdac69);
      // One shared reflection gradient per counter bank, with a warm interior sill.
      const panes=[],glass=document.createElement('canvas');
      glass.width=256;glass.height=96;
      const g=glass.getContext('2d'),sky=g.createLinearGradient(0,0,0,96);
      for(const [t,col] of [[0,'#254053'],[.21,'#506575'],[.52,'#788d94'],[.57,'#4c6367'],[1,'#253b43']])sky.addColorStop(t,col);
      g.fillStyle=sky;g.fillRect(0,0,256,96);
      g.fillStyle='#ede7d722';
      for(const i of [43,61,162]){
        g.beginPath();g.moveTo(i,0);g.lineTo(i+12,0);g.lineTo(i-20,96);g.lineTo(i-32,96);g.fill();
      }
      for(let k=0;k<=n;k++){
        const u=(k/n-.5)*(w-.18);
        box(u,1.46,v+.035,.17,2.31,.19,red);
        box(u,2.5,v+.09,.34,.2,.39,green);
        if(k===n)break;
        const span=(w-.18)/n,mid=u+span*.5;
        // At the uphill end, close the bay with vertical screens instead of burying a service window.
        if(id==='gyeongbokgung' && k===n-1){
          box(mid,1.58,v+.085,span-.13,1.71,.12,0x472c22);
          for(let j=0;j<28;j++)box(mid+(j-13.5)*(span-.2)/28,1.58,v+.165,.087,1.66,.074,
            [0x95654b,0xa67357,0x86533d][j%3]);
          continue;
        }
        box(mid,1.72,v+.02,span-.25,1.29,.08,0x293f42);
        panes.push([mid,span-.28]);
        for(const s of [-1,1])box(mid+s*(span-.29)/2,1.72,v+.086,.052,1.29,.055,0xb49059);
        for(let j=0;j<7;j++)box(mid+(j-3)*span/7,.66,v+.031,.026,.57,.05,0xa3866c);
        box(mid,2.09,v+.071,span-.22,.06,.06,0x49322a);
        for(let i=-2;i<=2;i++)box(mid+i*span*.155,2.23,v+.075,.031,.24,.035,0xa88754);
        box(mid,1.56,v+.085,.052,1.04,.05,0x49322a);
        box(mid,1.16,v+.105,.36,.16,.06,0x161e28);
        box(mid,1.12,v+.19,.5,.035,.29,0x9e9988);
      }
      const glassMap=new T.CanvasTexture(glass);
      glassMap.colorSpace=T.SRGBColorSpace;
      const bank=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:glassMap}),panes.length);
      panes.forEach(([u,span],i)=>{
        o.position.set(X+u*Math.cos(A)+(v+.066)*Math.sin(A),Y+1.58,Z-u*Math.sin(A)+(v+.066)*Math.cos(A));
        o.rotation.set(0,A,0);o.scale.set(span,.99,1);o.updateMatrix();bank.setMatrixAt(i,o.matrix);
      });
      group.add(bank);
      const half=v+.65,run=half/Math.cos(.29);
      for(const s of [-1,1]){
        box(0,2.99+half*.149,s*half*.5,w+1.32,.18,run,tile,s*.29);
        const ribs=Math.ceil((w+1.2)/.23);
        for(let i=0;i<ribs;i++)box((i/(ribs-1)-.5)*(w+1.2),3.08+half*.149,s*half*.5,.09,.11,run+.08,0x505661,s*.29);
      }
      box(0,3.14+half*.298,0,w+1.45,.24,.28,tile);
    }else{
      for(const s of [-1,1])box(s*.91,1.05,0,.13,2.5,.17,0x46382c);
      box(0,1.55,0,w,1.35,d,green);box(0,2.29,0,w+.3,.13,.55,tile);
    }
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=n?192:534;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#153d39';ctx.fillRect(0,0,1024,canvas.height);
    ctx.strokeStyle='#dcbb7c';ctx.lineWidth=5;ctx.strokeRect(9,9,1006,canvas.height-18);
    ctx.fillStyle='#fff4cd';ctx.textAlign='center';ctx.font='bold 91px sans-serif';
    ctx.fillText(n?'매 표 소    Tickets':'관람 안내   Information',512,128,940);
    if(!n){
      ctx.fillStyle='#ebd8ae';ctx.font='bold 60px sans-serif';
      ctx.fillText('흥화문  →  숭정문  →  숭정전',512,252);
      ctx.font='48px sans-serif';ctx.fillText('Heunghwamun    /    Sungjeongjeon',512,331,942);
      ctx.fillStyle='#fff9df';ctx.fillText('무료 관람   Free admission',512,456);
    }
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    const sign=new T.Mesh(new T.PlaneGeometry(n?3.5:2.3,n ? .65 : 1.20),new T.MeshBasicMaterial({map:texture}));
    sign.rotation.y=a;sign.position.set(x+(v+.58)*Math.sin(a),Y+(n?2.54:1.55),z+(v+.58)*Math.cos(a));
    if(!n)sign.position.addScaledVector(new T.Vector3(Math.sin(a),0,Math.cos(a)),-.565);
    group.add(sign);
    const mesh=new T.InstancedMesh(unit,material,items.length);
    items.forEach(([m,color],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c.setHex(color));});
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);group.name='palace-entry-'+id;scene.add(group);
    // The detailed wall has 75 MB of pictures. The plain one stands until somebody looks at it from up to 120 m.
    if(id==='deoksugung'){
      const points=walls.flatMap(([x0,z0,x1,z1])=>[0,.25,.5,.75,1].map(t=>new T.Vector3(ox+x0+t*(x1-x0),ground(ox+x0,oz+z0)+2,oz+z0+t*(z1-z0))));
      group.userData.refine=camera=>{
        if(!camera||!points.some(q=>{if(q.distanceTo(camera.position)>120)return false;const v=q.clone().project(camera);return Math.abs(v.x)<1.1&&Math.abs(v.y)<1.3&&Math.abs(v.z)<1;}))return;
        group.userData.refine=null;
        loadFence().then(model=>{
            const wall=new T.Group(),parts=[];
            for(const [x0,z0,x1,z1,h] of walls){
              const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/4);
              for(let i=0;i<n;i++){
                const t=(i+.5)/n;
                frame(x0+t*(x1-x0),z0+t*(z1-z0),Math.atan2(z0-z1,x1-x0));
                const seg=new T.Group(),part=model.clone();
                part.position.set(-1.661,4.516,-2.07);
                seg.position.set(X,Y-.44,Z);seg.rotation.y=A;
                seg.scale.set(Math.hypot(x1-x0,z1-z0)/(4*n), (h+.44)/4.465,.76);
                seg.add(part);wall.add(seg);parts.push(part);
              }
            }
            const off=items.slice(numWall);
            off.forEach(([m,col],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c.setHex(col));});
            mesh.count=off.length;mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
            group.add(wall);placed(model,parts);
          }).catch(err=>console.warn('KHS fence',err));
      };
    }
    return group;
  }
  return P=>{
    for(const id in entries){
      const [x,z]=routes[id][0],d=Math.hypot(P.x-x,P.z-z);
      if(d<245&&!cache.has(id))cache.set(id,build(id));
      const group=cache.get(id);
      if(group&&(group.visible=d<280))group.userData.refine?.(globalThis.__game?.camera);
    }
  };
}
