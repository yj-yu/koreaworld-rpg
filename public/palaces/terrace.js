// The stone terrace (woldae) before Donhwamun, the main gate of Changdeokgung, in the frame of the gate: x to its left as seen from the gate, z to the street.
// The top measures 678 m2 (Seoul and the palace office, 2020, when the street was lowered and its foot came out). Width against depth, the height
// and the size of the stones are estimates.
export const TURN=.1819,FLOOR=38.9,WIDE=30.8,Z0=6.2,Z1=28.2,TOP=-.15,FOOT=-.96;
const HALF=WIDE/2,GATE=14.4,BACK=-6.2,RISE=.162,TREAD=.38,STEPS=4,FLIGHT=5.6;
// What can be walked on: [x0,x1,z0,z1, height over the floor of the gate]. src/landmarks/palace-grounds.js holds the same rows.
export const treads=[[-GATE,GATE,BACK,Z0,0],[-HALF,HALF,Z0,Z1,TOP]];
for(let i=1;i<=STEPS;i++)treads.push([-FLIGHT,FLIGHT,Z1+TREAD*(i-1),Z1+TREAD*i,TOP-RISE*i]);
for(let i=1;i<=3;i++)treads.push([-FLIGHT,FLIGHT,BACK-TREAD*i,BACK-TREAD*(i-1),-.17*i]);

function stoneRandom(){
  let seed=11;
  return ()=>(seed=seed*16807%2147483647)/2147483647;
}

// The same dressed blocks can be cooked without a DOM or a second stair plan.
export function terraceGeometry(T,rnd=stoneRandom()){
  const P=[],N=[],U=[],C=[],I=[],col=new T.Color();
  // One stone: a box without its underside, joints left open at the sides. The picture runs over it in metres, from another spot each time.
  function stone(ax,bx,ay,by,az,bz,hex,vary=.3,joint=.008){
    ax+=joint;bx-=joint;az+=joint;bz-=joint;
    col.setHex(hex).multiplyScalar(1-vary/2+rnd()*vary);const s=rnd()*3,t=rnd()*3;
    const face=(n,q)=>{const k=P.length/3;for(const p of q){P.push(...p);N.push(...n);C.push(col.r,col.g,col.b);
      U.push(...(n[1]?[p[0]/2+s,p[2]/2+t]:n[0]?[p[2]/2+s,p[1]/2+t]:[p[0]/2+s,p[1]/2+t]));}I.push(k,k+1,k+2,k,k+2,k+3);};
    face([0,1,0],[[ax,by,bz],[bx,by,bz],[bx,by,az],[ax,by,az]]);
    face([0,0,1],[[ax,ay,bz],[bx,ay,bz],[bx,by,bz],[ax,by,bz]]);
    face([0,0,-1],[[bx,ay,az],[ax,ay,az],[ax,by,az],[bx,by,az]]);
    face([1,0,0],[[bx,ay,bz],[bx,ay,az],[bx,by,az],[bx,by,bz]]);
    face([-1,0,0],[[ax,ay,az],[ax,ay,bz],[ax,by,bz],[ax,by,az]]);
  }
  const GRANITE=0xa8a8a8,SAND=0xc2b59c,WAY=0xc0bfbc;
  // A run of dressed blocks along x or z, about 1.4 m each
  function run(a,b,along,ay,by,c,d,hex=GRANITE,long=1.4){
    const n=Math.max(1,Math.round((b-a)/long));let u=a;
    for(let i=0;i<n;i++){const v=i===n-1?b:a+(b-a)*(i+1+(rnd()-.5)*.35)/n;along==='x'?stone(u,v,ay,by,c,d,hex):stone(c,d,ay,by,u,v,hex);u=v;}
  }
  // Rim of the terrace: a lying kerb on two courses, set back a little
  const deep=FOOT-.5,rim=(ay,by,out,wide)=>{
    run(-HALF+out,HALF-out,'x',ay,by,Z1-wide-out,Z1-out);
    for(const s of [-1,1])run(Z0,Z1-wide-out,'z',ay,by,...(s<0?[-HALF+out,-HALF+out+wide]:[HALF-out-wide,HALF-out]));
  };
  rim(TOP-.24,TOP,0,.62);rim(TOP-.53,TOP-.24,.05,.5);rim(TOP-.82,TOP-.53,.05,.5);rim(deep,TOP-.82,.02,.5);
  // Packed sand between the kerb and the king's way: a raised middle lane and a lower one on each side
  for(const s of [-1,1])stone(...(s<0?[-HALF+.62,-2.7]:[2.7,HALF-.62]),deep,TOP-.015,Z0,Z1-.62,SAND,0,0);
  for(const [a,b,h] of [[-2.7,-1.05,0],[-1.05,1.05,.045],[1.05,2.7,0]])run(Z0,Z1-.62,'z',TOP-.3,TOP+h,a,b,WAY,.95);
  // Base of the gate
  stone(-GATE+.5,GATE-.5,deep,-.012,BACK+.5,Z0-.5,GRANITE,0,0);
  for(const [ay,by,o] of [[-.2,0,0],[-.5,-.2,.04],[deep,-.5,.02]]){
    run(-GATE+o,GATE-o,'x',ay,by,Z0-.5,Z0-o);run(-GATE+o,GATE-o,'x',ay,by,BACK+o,BACK+.5);
    for(const s of [-1,1])run(BACK+.5,Z0-.5,'z',ay,by,...(s<0?[-GATE+o,-GATE+.5]:[GATE-.5,GATE-o]));
  }
  // Stairs to the street and into the palace, three flights beside each other with sloping cheeks as low blocks
  for(const [x,X,z,Z,h] of treads.slice(2))for(const [a,b] of [[x,-1.5],[-1.5,1.5],[1.5,X]])run(a,b,'x',Math.max(deep,h-.45),h,z,Z,GRANITE,1.6);
  for(let i=0;i<STEPS;i++)for(const u of [-FLIGHT-.17,-1.5,1.5,FLIGHT+.17])stone(u-.15,u+.15,deep,TOP-RISE*(i+.35),Z1+TREAD*i,Z1+TREAD*(i+1),0xb9b2a5,.1,.003);

  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);
  return g;
}

export function createTerrace(T,scene,x0,z0){
  const rnd=stoneRandom(),g=terraceGeometry(T,rnd);
  // Speckled granite, close enough to sand for the ground between as well
  const c=document.createElement('canvas'),pen=c.getContext('2d');c.width=c.height=512;
  pen.fillStyle='#e4e1da';pen.fillRect(0,0,512,512);
  for(let i=0;i<60;i++){const x=rnd()*512,y=rnd()*512,r=30+rnd()*60,q=pen.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,rnd()>.5?'#c9c4b930':'#fffdf630');q.addColorStop(1,'#d8d4ca00');pen.fillStyle=q;for(const a of [-512,0,512])for(const b of [-512,0,512]){pen.setTransform(1,0,0,1,a,b);pen.fillRect(x-r,y-r,2*r,2*r);}}
  pen.setTransform(1,0,0,1,0,0);
  for(let i=0;i<16000;i++){const v=rnd(),d=v>.97?3:v>.7?2:1;pen.fillStyle=['#8f8b84','#b9b4aa','#f4f1ea','#cfc9bd','#a59f94'][rnd()*5|0]+(d>1?'a0':'ff');pen.fillRect(rnd()*512|0,rnd()*512|0,d,d);}
  const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({map,vertexColors:true,roughness:.93}));
  mesh.name='donhwamun-terrace';mesh.position.set(x0,FLOOR,z0);mesh.rotation.y=TURN;mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
  return mesh;
}
