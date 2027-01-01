// Sorae, old Pier 5. Incheon Tour ITD21122914212546550 gives the pin,
// height (21 m), width (8.4 m) and third-floor lookout. Estimate the
// landings, ribs and apron from photos 1, 3, 6 and 7 and the coastline.
// +u follows the promenade NE, +v looks over the tidal channel.

const { sin, cos, PI, max, min } = Math;
const yaw = Math.atan2(326.7,287.8), c = cos(yaw), s = sin(yaw);
const site = (x,z,u,v) => [x+c*u+s*v,z-s*u+c*v];
// The SW landfall follows OSM park 707500610, inset from the rock toe.
const lip=-7.8, end=-11.73;
const apron = [[end,lip],[14,lip],[14,15],[5.5,18],[-.5,15]];
function readings(x,z) {
  return [...apron, ...[-8,-4,-3.6,-2,0,2,4,8].map(u=>[u,lip]), [0,0],[7,8]].map(p=>site(x,z,...p));
}
export function samples({ xz, x, z }) {
  if(x==null || z==null) [x,z]=xz(37.3938862015903,126.733752629943);
  return readings(x,z);
}

const at = ([u,v],h) => [u,h,v];
const mix = (a,b,t) => a.map((n,i)=>n+(b[i]-n)*t);
const rect = (a,b,r,t) => [[a,r],[b,r],[b,t],[a,t]];
const metal=0x525a61, silver=0xbfc5c5, pale=0xe4d7c9, sand=0xd4bdad;
const zinc=0x909c9d, glass=0x223346, gilt=0xce995c;
export function build({ THREE, x, z, height }) {
  const solids=[];
  // Anchor the apron to the promenade, even when the first coarse tile
  // still shows tidal water under the lift. The same base travels with the mesh.
  const ground=readings(x,z).map(p=>height(...p)), base=max(...ground)+.038;
  function solid(P,low,high,walkableRoof=false) {
    const pts=P.map(p=>site(x,z,...p)), X=pts.map(p=>p[0]), Z=pts.map(p=>p[1]);
    solids.push({pts,x0:min(...X),x1:max(...X),z0:min(...Z),z1:max(...Z),
      top:base+high,bottom:base+low,walkableRoof});
  }
  // Append flat panels and uncapped rods directly to one indexed buffer.
  const pos=[], rgb=[], normals=[], index=[], ink=new THREE.Color();
  const direction=new THREE.Vector3(), axis=new THREE.Vector3(), w=new THREE.Vector3();
  const vertex=(u,h,v)=>{
    pos.push(c*u+s*v,h,c*v-s*u);
    const {x:a,y:b,z:d}=direction;
    normals.push(c*a+s*d,b,c*d-s*a);
    rgb.push(ink.r,ink.g,ink.b);
  };
  function face(P,color) {
    ink.setHex(color);
    const i=pos.length/3;
    w.set(...P[0]);
    direction.set(...P[1]).sub(w).cross(axis.set(...P[2]).sub(w)).normalize();
    for(const p of P) vertex(...p);
    index.push(i,i+1,i+2);
    if(P.length===4) index.push(i,i+2,i+3);
  }
  // Adjacent spans share a ring at the bend, even on the high hairpin curves.
  const tangent=new THREE.Vector3();
  function tube(P,r,color=metal) {
    ink.setHex(color);
    const n=r<.05?3:4, last=P.length-1;
    for(let j=0;j<=last;j++){
      const [u,h,v]=P[j], base=pos.length/3;
      axis.set(...P[min(j+1,last)]).sub(w.set(...P[max(j-1,0)])).normalize();
      if(Math.abs(axis.x)<.95) w.set(1,0,0); else w.set(0,1,0);
      w.cross(axis).normalize();
      tangent.crossVectors(axis,w);
      for(let k=0;k<n;k++){
        const t=2*PI*k/n;
        direction.copy(w).multiplyScalar(cos(t)).addScaledVector(tangent,sin(t));
        vertex(u+r*direction.x,h+r*direction.y,v+r*direction.z);
        if(j){
          const a=base+k, b=base+(k+1)%n;
          index.push(a-n,b-n,b,a-n,b,a);
        }
      }
    }
  }
  const S={face,tube,bar:(a,b,r,color)=>tube([a,b],r,color)};
  quay(S,solid,min(-base-.8,min(...ground)-base-.65));
  stairs(S,solid);
  lookout(S,solid);
  shell(S,solid);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  g.setIndex(index);
  g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  g.computeBoundingSphere();
  const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82}));
  mesh.name='shrimp';
  mesh.position.set(x,base,z);
  mesh.receiveShadow=true;
  return {mesh,solids};
}

function side(S,a,b,low,high,color) {
  S.face([at(a,low),at(a,high),at(b,high),at(b,low)],color);
}
function slab(S,P,low,high,color) {
  S.face(P.map(p=>at(p,low)),zinc);
  S.face(P.map(p=>at(p,high)).reverse(),color);
  P.forEach((a,i)=>side(S,a,P[(i+1)%4],low,high,sand));
}
function rail(S,a,b,h,n,color=metal,first=0) {
  for(let i=first;i<n;i++){
    const p=mix(a,b,i/n);
    S.bar(at(p,h),at(p,h+1.09),.034,color);
  }
  for(const t of [.14,1.09]) S.bar(at(a,h+t),at(b,h+t),t>1 ? .048 : .025,color);
}

function quay(S,solid,foot) {
  const P=apron;
  solid(P,foot,0,true);
  for(let i=1;i<4;i++) S.face([at(P[0],0),at(P[i+1],0),at(P[i],0)],0x58a79f);
  side(S,P[0],P[1],foot,0,zinc);
  // Two low courses meet the promenade, partly buried on flatter tiles.
  for(let i=0;i<2;i++){
    const front=lip-.42*i, y=-.18*(i+1), Q=rect(end,14,front-.42,front);
    S.face(Q.map(p=>at(p,y)).reverse(),i?0x909e9c:0xb8c3be);
    for(const k of [0,1,3]) side(S,Q[k],Q[(k+1)%4],foot,y,zinc);
    solid(Q,foot,y,true);
  }
  // Sloping armour under the pale coping. Keep the whole inland edge open.
  for(let i=1;i<P.length;i++){
    const a=P[i], b=P[(i+1)%P.length], dx=b[0]-a[0], dz=b[1]-a[1], L=Math.hypot(dx,dz);
    const inset=([u,v])=>[u-.12*dz/L,v+.12*dx/L];
    solid([a,b,inset(b),inset(a)],-.05,1.13);
    side(S,a,b,-.41,0,0xd0cabe);
    const n=Math.ceil(L/1.42);
    rail(S,a,b,0,n,zinc);
    const toe=([u,v])=>[u*1.15,foot,4+(v-4)*1.14];
    const rock=(p,t)=>mix(at(p,-.41),toe(p),t);
    if(i===1) S.face([at(a,-.41),toe(a),at(a,foot)],0x887461);
    if(i===4) S.face([at(b,-.41),at(b,foot),toe(b)],0x887461);
    function ledge(p,j) {
      const h=j===0 || j===n ? .26 : .26+.076*sin(1.37*j);
      const q=rock(p,h), d=(j===0 || j===n)?0:.12+.11*cos(j);
      q[0]+=d*dz/L; q[2]-=d*dx/L;
      return q;
    }
    for(let j=0;j<n;j++){
      const A=mix(a,b,j/n), B=mix(a,b,(j+1)/n);
      const m=rock(mix(A,B,.48+.14*cos(j*2)),.23+.09*sin(j));
      m[0]+=.32*dz/L; m[2]-=.32*dx/L;
      const rim=[rock(A,0),rock(B,0),ledge(B,j+1),toe(B),toe(A),ledge(A,j)];
      rim.forEach((q,k)=>S.face([q,rim[(k+1)%6],m],[0xa58972,0x846957,0x62564c,0x927b68][(j+k)%4]));
    }
  }
  S.bar(at(P[0],0),at(P[0],1.09),.034,zinc);
  // Circular wave paving and the grey panel in front of the tower.
  const panel=[[-.35,7.2],[13.7,7.2],[13.7,14.8],[5.5,17.67],[-.15,14.8]];
  for(let i=1;i<4;i++) S.face([at(panel[0],.008),at(panel[i+1],.008),at(panel[i],.008)],0x909399);
  // Sixteen brass plaques in the lighthouse pavement. Positions schematic.
  for(let i=0;i<16;i++){
    const a=i*PI/8, u=6.72+5.28*cos(a), v=11.43+3.51*sin(a);
    const p=Array.from({length:8},(_,j)=>[u+.275*cos(j*PI/4),.024,v+.275*sin(j*PI/4)]);
    for(let j=1;j<7;j++) S.face([p[0],p[j+1],p[j]],0xb88c4a);
    const q=rect(u-.31,u+.31,v+.32,v+.46);
    S.face(q.map(t=>at(t,.024)).reverse(),0xe1d4ad);
  }
  for(const [u,v,r] of [[-.6,0,5.12],[-7.25,-4.46,2.32],[8.4,-4.8,2.54],[8.9,2.2,2.1]]){
    const n=r>4?28:20;
    const ring=(i,k,h)=>[u+r*k*cos(i*2*PI/n),h,v+r*k*sin(i*2*PI/n)];
    for(let i=0;i<n;i++){
      S.face([[u,.009,v],ring(i+1,1,.009),ring(i,1,.009)],0x28636a);
      for(const k of [.68,.97]) S.face([ring(i,k,.018),ring(i+1,k,.018),ring(i+1,k+.026,.018),ring(i,k+.026,.018)],0xe4ebdf);
    }
  }
}

const step=.19, landing=15*step, view=2*landing, rear=-1.93, front=2.25;
function stairs(S,solid) {
  const lo=-4.12, mid=-2.67, hi=2.67, back=-3.36;
  const rearDeck=rect(lo,hi,back,rear);
  slab(S,rearDeck,landing-.19,landing,0x988172);
  solid(rearDeck,landing-.19,landing,true);
  solid(rect(lo,hi,back,back+.1),landing-.19,landing+1.13);
  rail(S,[lo,back],[hi,back],landing,9,metal,1);
  solid(rect(lo,hi,back-.14,rear),0,landing-.19);
  solid(rect(hi-.04,hi+.09,rear,-.42),0,landing);
  side(S,[hi,rear],[1.25,rear],0,landing-.19,0x3c4349);
  side(S,[-1.25,rear],[mid,rear],0,landing-.19,0x3c4349);
  // Lower outside flight, then either side of the lift to the seaward deck.
  for(const [a,b,lower] of [[lo,mid,true],[mid,-1.25,false],[1.25,hi,false]]){
    const y=lower?0:landing, start=lower?front:rear, end=lower?rear:front;
    const z=i=>start+(end-start)*i/15;
    for(let i=0;i<15;i++){
      const p=z(i), q=z(i+1), top=y+(i+1)*step;
      const P=rect(a,b,min(p,q),max(p,q));
      S.face(P.map(t=>at(t,top)).reverse(),i%2?0x998271:0xae9680);
      const A=[lower?b:a,p], B=[lower?a:b,p];
      side(S,A,B,top-step,top-.031,0x746760);
      side(S,A,B,top-.031,top,pale);
      // The upper flights have the same last tread on either side of the closed lift.
      // Share one collision plate through the shaft. All lower steps stay separate.
      if(!lower && i===14) {
        if(a>0) solid(rect(mid,hi,p,q),top-.36,top,true);
      } else solid(P,top-.36,top,true);
    }
    const ends=(u,h)=>[[u,y+h,start],[u,y+landing+h,end]];
    const [A,B]=ends(a,-.17), [C,D]=ends(b,-.17);
    S.face(lower?[A,B,D,C]:[A,C,D,B],zinc);
    for(const u of [a,b]){
      const [p,q]=ends(u,-.17), [r,t]=ends(u,.21);
      if(u!==-1.25 && u!==1.25) S.face((u===a)!==lower ? [p,q,t,r] : [p,r,t,q],pale);
      S.bar(r,t,.047,pale);
    }
    const u=a<0?a:b;
    for(const x of lower?[a,b]:[u]){
      S.bar(...ends(x,1.16),.048,metal);
      for(let i=0;i<=15;i++){
        if(lower && x===b && i===15) continue;
        const h=y+i*step;
        S.bar([x,h+.15,z(i)],[x,h+1.16,z(i)],.031);
      }
    }
    if(u!==mid) rail(S,[u,back],[u,rear],landing,3);
    solid(rect(u-.045,u+.045,u===mid?rear:back,front),u===hi?landing-.17:0,y+landing+1.16);
  }
}

function lookout(S,solid) {
  const tower=rect(-1.25,1.25,rear,front);
  solid(tower,0,15.8);
  for(const i of [0,1,2,3]){
    const a=tower[i], b=tower[(i+1)%4];
    side(S,a,b,7.94,8.84,sand);
    const n=i%2?6:4;
    for(let j=0;j<n;j++){
      const p=mix(a,b,j/n);
      S.bar(at(p,0),at(p,7.96),.041,0x768290);
      side(S,p,mix(a,b,(j+1)/n),0,7.94,j%2?0x304867:glass);
    }
    for(const t of [.18,2.73,5.62,7.90]) S.bar(at(a,t),at(b,t),.083,0x6c7580);
  }
  // Lift doors in the faceted dark glazing, static at both thresholds.
  for(const h of [0,view]){
    for(const k of [-1,1]){
      const u=k<0?-.71:.014;
      side(S,[u+.696,front+.055],[u,front+.055],h,h+2.14,0x667783);
      side(S,[u+.59,front+.061],[u+.1,front+.061],h+.47,h+1.89,0x394c61);
      S.bar([k*.748,h,front+.055],[k*.748,h+2.17,front+.055],.046,silver);
    }
    S.bar([-.78,h+2.14,front+.055],[.78,h+2.14,front+.055],.055,silver);
  }
  const P=rect(-2.67,2.67,front,5.04);
  slab(S,P,view-.22,view,0x8e796b);
  solid(P,view-.22,view,true);
  for(let i=1;i<4;i++){
    const a=P[i], b=P[(i+1)%4];
    rail(S,a,b,view,i===2?6:3);
    const inwards=([u,v])=>[u+.018*(a[1]-b[1]),v+.018*(b[0]-a[0])];
    solid([a,b,inwards(b),inwards(a)],view-.2,view+1.15);
  }
  for(const u of [-2.62,2.62]){
    for(const v of [front,4.96]) S.bar([u,view,v],[u,8.82,v],.049,metal);
  }
  // Folded sun shade, with a ridge above the central bay.
  for(const sign of [-1,1]){
    const e=sign*2.86;
    const p=[[0,9.12,1.65],[0,9.12,5.22],[e,8.8,5.22],[e,8.8,1.65]];
    if(sign<0) p.reverse();
    S.face(p,0x4a637b);
    S.face(p.slice().reverse(),0x9fa9ac);
    for(const v of [1.65,3.45,5.22]) S.bar([0,9.12,v],[e,8.8,v],.073,pale);
    S.bar([e,8.8,1.65],[e,8.8,5.22],.084,pale);
    S.bar([0,9.12,3.45],[e,8.8,5.22],.055,pale);
  }
  solid(rect(-2.86,2.86,1.65,5.22),8.78,9.12);
}

// Two turns of the shell around the stairwell and a pair of pointed cheeks.
// Insets follow the triangular panel seams without a texture or a decal.
function shell(S,solid) {
  const brass=[0xb68049,0xd5a66e,0xd9ac74,0xc69261,0xbc8650,0xd29a60];
  let index=0;
  function facet(a,b,d,inside=false){
    const P=[a,b,d], m=mix(mix(a,b,.5),d,1/3), inset=P.map(p=>mix(p,m,.054));
    for(let i=0;i<3;i++){
      const j=(i+1)%3;
      S.face([P[i],P[j],inset[j],inset[i]],i===2?0x966339:0xe0b884);
    }
    S.face(inset,brass[index++%brass.length]);
    if(inside) S.face([d,b,a],0x815932);
  }
  function belt(A,B,inside=false){
    for(let i=0;i<A.length-1;i++){
      const j=i+1;
      facet(A[i],B[i],B[j],inside);
      facet(B[j],A[j],A[i],inside);
    }
  }
  const row=(h,r,v)=>[[-4.19,r],[-4.19,-3.41],[-3.72,v],[-1,v-.12],[1.91,v],[2.76,-3.41],[2.76,r]].map(p=>at(p,h));
  const lower=row(0,-.42,-3.53), waist=row(2.82,-1.91,-3.53);
  const middle=row(4.06,-1.33,-4.1), crown=row(view,-1.24,-3.54);
  belt(lower,waist,true);
  belt(waist,middle,true);
  belt(middle,crown,true);
  const cap=[...crown.slice(1),crown[0]].map(([u,,v])=>[u,v]);
  solid(cap,view-.12,view,true);
  for(let i=1;i<cap.length-1;i++){
    S.face([at(cap[0],view),at(cap[i+1],view),at(cap[i],view)],sand);
    S.face([at(cap[0],view-.12),at(cap[i],view-.12),at(cap[i+1],view-.12)],zinc);
  }
  side(S,cap[5],cap[6],view-.12,view,sand);
  const profile=[
    [view,3,-3.60,-.93],[8.77,3.18,-3.41,1.18],[11.63,2.83,-3.08,2.13],
    [14.24,2.19,-2.08,1.57],[16.1,1.51,-.76,1.23]
  ];
  const layers=profile.map(([h,r,back,tip])=>Array.from({length:9},(_,j)=>{
    const a=(j-4)*PI/8;
    return [r*sin(a),h,tip-(tip-back)*cos(a)];
  }));
  for(let i=1;i<layers.length;i++) belt(layers[i-1],layers[i],true);
  const nose=layers.map(layer=>[layer[8],[0,layer[0][1],layer[0][2]+.57],layer[0]]);
  for(let i=2;i<nose.length;i++) belt(nose[i-1],nose[i]);
  const rim=layers.at(-1);
  for(let i=0;i<8;i++){
    facet(rim[i],[i<4?-1.02:1.02,18.93,1.58],rim[i+1],true);
    const a=layers[0][i], b=layers[0][i+1], center=[0,view,-.93];
    S.face([center,a,b],zinc);
  }
  for(const sign of [-1,1]){
    const edge=sign<0?0:8;
    for(let i=1;i<layers.length;i++) S.bar(layers[i-1][edge],layers[i][edge],.082,0x754929);
    const root=[sign*.22,17.34,1.47], point=[sign*1.02,18.93,1.58];
    if(sign>0) facet(rim[edge],point,nose.at(-1)[1],true);
    else facet(nose.at(-1)[1],point,rim[edge],true);
    S.bar([sign*.17,8.71,1.51],root,.119,0x644936);
    S.bar(point,root,.07,gilt);
    whisker(S,root,[sign*2.54,23.21,5.22],[sign*4.05,17.64,11.7],[sign*2.56,8.83,5.21],26,.044);
    whisker(S,root,[sign*.62,18.74,2.22],[sign*.98,19.68,1.38],[sign*1.16,20.99,1.78],7,.052);
    whisker(S,root,[sign*.32,18.4,1.93],[sign*.68,19.1,2.43],[sign*.83,19.65,2.26],5,.04);
  }
}
function whisker(S,a,b,c,d,n,r) {
  const points=[a];
  for(let i=1;i<=n;i++){
    const t=i/n, m=mix(b,c,t);
    points.push(mix(mix(mix(a,b,t),m,t),mix(m,mix(c,d,t),t),t));
  }
  S.tube(points,r,0x6b4626);
}
