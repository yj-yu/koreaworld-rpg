// Whitewashed roadside markers and Cosmos bipinnatus. One clump
// has three different flowers, fine paired leaves and a closed bud.
const tau=2*Math.PI;
const {sin,cos}=Math;

// Split leaf blades bend out from the root. Keep last year's straw
// at the foot of the stone even after the annual flowers die back.
function tuft({point,face},x,z,seed,w,straw=false){
  const shades=straw?[0xaa945d,0xc8b174,0x978852]:[0x77802f,0xb0a448,0x596427];
  for(let i=0;i<9;i++){
    const a=i*2.4+seed,dx=cos(a),dz=sin(a);
    const h=w*(.123+.128*(.5+.5*sin(17*a))),r=w*(.17-.009*i);
    const blade=(s,y,t,l,c)=>point(x+r*s*dx-t*dz,y,z+r*s*dz+t*dx,c,l);
    const c=shades[i%3],dark=straw?0x6f6438:0x45451b;
    const base=blade(.04,-.061,0,.72,dark);
    const left=blade(.48,h*.72,-.011,.86,c),right=blade(.43,h*.71,.011,.93,c);
    face(base,left,right);
    face(left,blade(1,h,0,1.18,c),right);
  }
}

function foxtail({point,face},x,z,a,h){
  const dx=cos(a),dz=sin(a);
  function p(s,y,t,c){
    return point(x+s*dx-t*dz,y,z+s*dz+t*dx,c);
  }
  const p0=p(.13,h,-.002,0x9a8039),p1=p(.13,h,.002,0xb29d4a);
  face(p(0,-.029,.002,0x685f29),p(0,-.029,-.002,0x7e6b2a),p0,p1);
  const tip=p(.238,h+.064,0,0xdbca83),ring=[];
  for(let i=0;i<4;i++)ring.push(p(.18,h+.044+cos(i*tau/4)*.012,sin(i*tau/4)*.011,i===1?0xecdd94:0xbf9c4b));
  for(let i=0;i<4;i++){
    face(p0,ring[i],ring[(i+1)%4]);face(tip,ring[(i+1)%4],ring[i]);
  }
}

function marker({point,face}){
  for(let i=0;i<6;i++){
    const a=i*1.047;
    tuft({point,face},.173*cos(a),.173*sin(a),a,.49+.37*sin(i*5)**2,true);
  }
  function band(y,h,r,s,c,d=c){
    const ring=(t,a,paint)=>{
      const b=a-.019;
      return [[a,-b],[b,-a],[-b,-a],[-a,-b],[-a,b],[-b,a],[b,a],[a,b]]
        .map(([x,z],i)=>point(x,t,z,paint,i%2?.96:1));
    };
    const lo=ring(y,r,c),hi=ring(h,s,d);
    for(let j=0;j<8;j++)face(lo[j],lo[(j+1)%8],hi[(j+1)%8],hi[j]);
    return hi;
  }
  band(-.22,.08,.123,.118,0x6d664b,0xaaa38a);
  band(.08,.53,.118,.113,0xc7c0a4,0xeee8d6);
  band(.53,.64,.113,.113,0x222626,0x393937);
  band(.64,.737,.113,.113,0xdedcc8,0xece6d5);
  const cap=band(.737,.76,.113,.094,0xc5c0ab,0xe6dfc8);
  const centre=point(0,.763,0,0xf7efda);
  for(let i=0;i<8;i++)face(centre,cap[i],cap[(i+1)%8]);
  // Rough aggregate in the whitewash. Only at the base and below
  // the belt of dark paint, leaving the top easy to read at a bend.
  for(let i=0;i<4;i++)for(let j=0;j<9;j++){
    const x=.079*sin(17*i+87*j),y=j<7?.113+.018*j+.052*sin(i+.84*j):.44+.032*sin(j*7.28+i);
    const d=.1194-(y-.08)/90;
    const p=(a,b)=>point([d,-a,-d,a][i],b,[a,d,-a,-d][i],j%2?0xb5ae97:0x938f7d);
    face(p(x-.008,y),p(x+.009,y-.003),p(x+.005,y+.017));
  }
}

function cosmos({point,face}){
  for(let i=0;i<7;i++){
    const a=5.13*i,r=i*.044;
    tuft({point,face},r*cos(a),r*sin(a),a,.55+.82*sin(a+1.212)**2);
  }
  foxtail({point,face},-.178,-.07,2.67,.491);
  foxtail({point,face},.136,.091,1.83,.276);
  foxtail({point,face},-.04,.062,-.29,.403);
  function twig(a,b,r,c,t=r*.77){
    const tri=([x,y,z],w)=>[0,1,2].map(i=>point(x+w*cos(tau*i/3),y,z+w*sin(tau*i/3),c));
    const base=tri(a,r),tip=tri(b,t);
    for(let j=0;j<3;j++)face(base[j],tip[j],tip[(j+1)%3],base[(j+1)%3]);
  }
  function frond([x,y,z],a,w){
    function tip(s,t,c){
      return point(x+w*(s*cos(a)-t*sin(a)),y+w*(s*.64-t*t*.86),z+w*(s*sin(a)+t*cos(a)),c);
    }
    const leaf=0x718034;
    face(tip(0,0,0x485c27),tip(.65,-.035,leaf),tip(1.22,0,0x98a447),tip(.65,.035,leaf));
    for(const b of [-1,1])for(const s of [.32,.56,.8]){
      face(tip(s,0,leaf),tip(s+.44-s*.2,(.52-.35*s)*b,0x9caa4f),tip(s+.108,0,0x506d32));
    }
  }
  function head([x,y,z],yaw,tilt,size,paint,tip){
    // Cup the petals toward the light. Keep the yellow disc in the
    // same tilted plane as the rays and notch each outer edge.
    function radial(a,r,h,c,l){
      const u=cos(a)*r,v=sin(a)*r;
      const dx=u*cos(tilt)+h*sin(tilt);
      return point(x+size*(dx*cos(yaw)-v*sin(yaw)),
        y+size*(h*cos(tilt)-u*sin(tilt)),
        z+size*(dx*sin(yaw)+v*cos(yaw)),c,l);
    }
    const centre=radial(0,0,.0125,0x7c3910);
    // Small golden florets above the dark mouth of the seed head.
    for(let j=0;j<13;j++){
      const a=j*2.4,r=.002+.0057*Math.sqrt(j/12);
      const foot=radial(a,r-.002,.0115-r*.27,0xbb5516);
      const tip=radial(a,r,.0155-r*.37,j%3?0xffd83b:0xffb517);
      const side=radial(a-.19,r+.001,.0107-r*.21,0xe28f12);
      const back=radial(a+.19,r+.001,.0107-r*.21,0xf1ad1e);
      face(foot,side,tip);
      face(foot,tip,back);
      face(side,back,tip);
    }
    const disc=[],base=[];
    for(let j=0;j<8;j++){
      const a=j*tau/8;
      const ray=(d,r,h,c,l)=>radial(a+d,r,h,c,l);
      disc.push(ray(0,.0092,.0099,j%2?0xffc127:0xffdf4a));
      base.push(ray(0,.008,.002,0xd98705));
      const root=ray(0,.0014,.003,paint,.63),mid=ray(0,.026,.006,paint);
      const end=.045+.002*sin(j*6.91+yaw);
      const notch=ray(0,end-.003,.014,tip,.94);
      for(const b of [-1,1]){
        const shoulder=ray(.402*b,.028,.009,paint,.82);
        const rim=ray(.255*b,end-.006,.016,tip);
        const tooth=ray(.121*b,end,.014,tip);
        face(root,mid,shoulder);
        face(mid,notch,tooth);
        face(mid,tooth,rim,shoulder);
      }
      face(ray(0,.001,-.001,0x49602e),ray(-.3,.009,.002,0x879334),ray(.34,.006,.002,0x55722c));
    }
    for(let i=0;i<8;i++){
      const k=(i+1)%8;
      face(centre,disc[k],disc[i]);
      face(base[k],base[i],disc[i],disc[k]);
    }
  }
  const foot=[0,-.086,0],fork=[-.024,.35,.012],bend=[.051,.69,.035];
  twig(foot,fork,.0063,0x58642b);
  twig(fork,bend,.005,0x657934);
  function rise(from,via,at,i){
    twig(from,via,.0037,0x60752c);
    twig(via,at,.0028,0x728532,.0019);
    frond(via,i,.082);
    frond(via,i+Math.PI,.062);
  }
  const a=[.114,.987,.036],b=[-.206,.79,-.061],c=[.135,.732,-.196];
  rise(bend,[.128,.847,.077],a,1);
  rise(fork,[-.18,.604,-.012],b,3);
  rise(fork,[.092,.542,-.18],c,5);
  head(a,.54,.82,1.12,0xdb4484,0xff98c3);
  head(b,-2,1,.95,0xae184f,0xe93c71);
  head(c,2.42,.54,1.02,0xf8cfe2,0xfffcf6);
  const husk=[.013,.677,.171];
  rise(fork,[.067,.57,.128],husk,4.68);
  twig(husk,[.011,.685,.169],.003,0x768031,.007);
  twig([.011,.685,.169],[.009,.694,.168],.007,0x909539,.001);
  const bud=[-.055,.92,.143];
  rise(bend,[-.078,.827,.105],bud,3.8);
  twig(bud,[-.056,.935,.144],.004,0x556629,.011);
  twig([-.056,.935,.144],[-.056,.951,.144],.011,0xbf4977,.001);
  for(let i=0;i<8;i++){
    const start=i<4?foot:fork,end=i<4?fork:bend;
    const p=start.map((v,j)=>v+(end[j]-v)*(.26+(i%4)*.205));
    frond(p,i*2.4,.156-i*.007);
    frond(p,i*2.4+Math.PI,.13-i*.006);
  }
}

export function verges(T,scene){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true});
  const rgb=new T.Color(),pose=new T.Matrix4();
  function batch(name,draw,limit){
    const xyz=[],colors=[],indices=[];
    function point(x,y,z,c,l=1){
      rgb.setHex(c);
      colors.push(rgb.r*l,rgb.g*l,rgb.b*l);
      xyz.push(x,y,z);
      return xyz.length/3-1;
    }
    function face(a,b,c,d){
      indices.push(a,b,c);
      if(d!=null)indices.push(a,c,d);
    }
    draw({point,face});
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(xyz),3));
    g.setAttribute('color',new T.BufferAttribute(new Float32Array(colors),3));
    g.setIndex(indices);g.computeVertexNormals();
    const mesh=new T.InstancedMesh(g,material,limit);
    mesh.name=name;mesh.count=0;
    mesh.receiveShadow=true;
    scene.add(mesh);
    function set(rows){
      mesh.count=Math.min(rows.length,limit);
      mesh.visible=!!mesh.count;
      if(!mesh.count)return;
      const {x,y,z}=rows[0];
      mesh.position.set(x,y,z);
      for(let i=0;i<mesh.count;i++){
        const r=rows[i],s=sin(r.a)*r.w,c=cos(r.a)*r.w;
        mesh.setMatrixAt(i,pose.set(
          c,0,-s,r.x-x,
          0,r.h,0,r.y-y,
          s,0,c,r.z-z,
          0,0,0,1));
        mesh.setColorAt(i,rgb.setHex(r.tint));
      }
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor.needsUpdate=true;
      mesh.computeBoundingSphere();
    }
    return {set,dispose(){
      scene.remove(mesh);
      mesh.dispose();g.dispose();
    }};
  }
  const signs=batch('KP field markers',marker,12);
  const blooms=batch('KP roadside cosmos',cosmos,48);
  return {show(rows,flowers){
    signs.set(rows);
    blooms.set(flowers);
  },dispose(){
    signs.dispose();
    blooms.dispose();
    material.dispose();
  }};
}
