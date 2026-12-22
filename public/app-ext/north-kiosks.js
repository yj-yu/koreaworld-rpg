// A common flat-roofed kiosk seen in Pyongyang. Locations, facade
// directions and ground levels live with the map. These fittings are
// illustrative. One packed mesh per booth and one atlas for the whole row.
const concrete=[132,84,120,72], pane=[4,84,120,164], wall=[388,172,116,76];
const list=[388,84,116,72], packet=[132,172,120,76], tin=[260,84,120,164];
const drinkSign=[4,4,240,64], shopSign=[260,4,182,64];
const tau=Math.PI*2;

function paint(T) {
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=256;
  const g=canvas.getContext('2d');
  const fill=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
  const disc=(col,x,y,r)=>{
    g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
  };
  const line=(col,width,...points)=>{
    g.lineCap='round';g.lineJoin='round';g.lineWidth=width;g.strokeStyle=col;
    g.beginPath();g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.stroke();
  };
  fill('#fff',0,0,512,256);
  let seed=413;
  const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
  function grain(rect,n,max,alpha) {
    const [x,y,w,h]=rect;
    for(let i=0;i<n;i++){
      g.globalAlpha=next()*alpha;
      fill(next()>.55?'#fff':'#181a13',x+w*next(),y+h*next(),.6+next()*max,.7+next()*max);
    }
    g.globalAlpha=1;
  }
  function gradient([x,y,w,h],...stops){
    const a=g.createLinearGradient(0,y,0,y+h);
    stops.forEach((s,i)=>a.addColorStop(i/(stops.length-1),s));
    g.fillStyle=a;g.fillRect(x-2,y-2,w+4,h+4);
  }
  gradient(concrete,'#797872','#bbb7a8','#b3ac9f','#9c9486','#706c5d');
  grain(concrete,1200,1.5,.26);
  gradient(wall,'#888c86','#eaebe8','#f8f7f3','#edece7','#bbbcb3');
  for(let i=0;i<32;i++)
    fill('#49473212',388+next()*113,172,1+next()*2,3+next()*19);
  grain(wall,370,1,.12);
  gradient(tin,'#bebfc3','#e0e6eb','#f9fcff','#d7e2df');
  for(let i=263;i<379;i+=12){
    fill('#59615b66',i,82,2,168);
    fill('#ffffffa0',i+2,82,2,168);
  }
  grain(tin,460,1.2,.19);
  // Light from across the street over the deep green half-blinds.
  gradient(pane,'#183232','#49706d','#6b9a8c','#509380','#254f4a');
  for(let i=5;i<124;i+=3)fill('#c3dac128',i,85,1,161);
  for(const x of [21,45,91]){
    line('#c3f3ea19',12,x+20,92,x-10,237);
    line('#edfff22b',1.5,x+30,90,x,236);
  }
  fill('#e9e2c7',385,81,122,78);
  fill('#a64030',397,90,98,9);
  for(let j=105;j<151;j+=9) {
    fill('#596050',398,j,20+next()*39,3);fill('#975341',474,j,18,3);
  }
  fill('#eecc87',129,169,126,82);
  for(const y of [175,238])fill('#bd4832',134,y,116,5);
  disc('#da562b',192,201,14);
  for(let i=0;i<3;i++)line(['#7fa591','#316855','#174941'][i],6,137,213+i*8,175,198+i*8,207,216+i*7,247,195+i*10);

  // Brush-like strokes on the enamel plates. No dependency on an installed
  // Korean font or a network font arriving before the first frame.
  function plate(rect,dry) {
    const [x,y,w,h]=rect,ink=dry?'#832f23':'#1e345d';
    fill(dry?'#f8e5bd':'#f1f0e5',x-2,y-2,w+4,h+4);
    for(const a of [x+2,x+w-4])fill(ink,a,y+2,2,h-4);
    for(const b of [y+2,y+h-4])fill(ink,x+2,b,w-4,2);
    for(const a of [x+9,x+w-9])for(const b of [y+9,y+h-9])disc('#666961',a,b,1.7);
    grain(rect,590,.9,.15);
    g.save();g.translate(x+(dry?36:20),y+9);
    const pen=(...args)=>line(ink,3.9,...args);
    const circle=(a,b,r)=>{
      g.beginPath();g.arc(a,b,r,0,tau);g.lineWidth=4;g.strokeStyle=ink;g.stroke();
    };
    const box=(a,b,r,t)=>pen(a,b,r,b,r,t,a,t,a,b);
    const eo=()=>{pen(34,1,34,25);pen(25,13,34,13);};
    if(dry) {
      box(2,8,17,36);pen(25,2,25,43);pen(25,21,35,21);pen(35,1,35,45);
      g.translate(67,0);
      pen(2,5,22,4);pen(13,5,10,15,1,23);pen(11,13,22,22);
      eo();box(8,29,34,44);
    } else {
      pen(8,1,16,2);pen(2,8,22,7);pen(13,8,11,15,2,23);pen(11,14,22,22);
      eo();circle(21,36,8.4);
      g.translate(53,0);
      pen(2,4,21,3,21,12,4,12,4,22,23,21);pen(31,1,31,25);
      pen(31,7,38,7);pen(31,18,38,18);circle(21,36,8.4);
      g.translate(53,0);
      circle(19,10,8.4);pen(1,24,38,24);box(7,30,32,44);
      g.translate(53,0);
      pen(5,4,32,3,32,13,6,13,6,24,34,23);
      pen(12,25,12,39);pen(26,25,26,39);pen(1,40,38,40);
    }
    g.restore();
  }
  plate(drinkSign,false);
  plate(shopSign,true);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

// The slats, lettering, counters and merchandise share a single opaque
// material. Local vertices keep the sash channels crisp this far from Seoul.
function workshop(T) {
  const pos=[],norm=[],rgb=[],uv=[],idx=[],colors=new Map();
  const ab=new T.Vector3(),ac=new T.Vector3();
  function face(a,b,c,d,col,art,shade=1) {
    const n=pos.length/3;
    ab.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    ac.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);
    ab.cross(ac).normalize();
    if(!colors.has(col))colors.set(col,new T.Color(col));
    const color=colors.get(col);
    const [x,y,w,h]=art || [477,35,0,0];
    for(const [i,p] of (d?[a,b,c,d]:[a,b,c]).entries()){
      const weight=i<2?shade:1;
      pos.push(...p);
      norm.push(Math.round(127*ab.x),Math.round(127*ab.y),Math.round(127*ab.z));
      rgb.push(Math.round(65535*color.r*weight),Math.round(65535*color.g*weight),Math.round(65535*color.b*weight));
      uv.push(Math.round(65535*(x+(i===1||i===2?w:0))/512),Math.round(65535*(1-(y+(i<2?h:0))/256)));
    }
    idx.push(n,n+1,n+2);
    if(d)idx.push(n,n+2,n+3);
  }
  function front(x,y,z,w,h,col,art,shade) {
    face([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],col,art,shade);
  }
  function box(x,y,z,w,h,d,col,art,shade=.88) {
    const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2,f=z+d/2,r=z-d/2;
    const A=[a,l,f],B=[b,l,f],C=[b,t,f],D=[a,t,f];
    const E=[a,l,r],F=[b,l,r],G=[b,t,r],H=[a,t,r];
    face(A,B,C,D,col,art,shade);
    face(F,E,H,G,col,art,shade);
    face(B,F,G,C,col,art,shade);
    face(E,A,D,H,col,art,shade);
    face(D,C,G,H,col);
    face(E,F,B,A,col);
  }
  function barrel(x,z,profile,count=10) {
    for(let i=0;i<count;i++){
      const point=(j,k)=>{
        const t=-(i+k)*tau/count,[y,r]=profile[j];
        return [x+r*Math.cos(t),y,z+r*Math.sin(t)];
      };
      const last=profile.length-1;
      for(let j=0;j<last;j++)face(point(j,0),point(j,1),point(j+1,1),point(j+1,0),profile[j][2],null,.79);
      face([x,profile[last][0],z],point(last,0),point(last,1),null,profile[last-1][2]);
    }
  }
  function finish(){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geometry.setAttribute('normal',new T.BufferAttribute(new Int8Array(norm),3,true));
    geometry.setAttribute('color',new T.BufferAttribute(new Uint16Array(rgb),3,true));
    geometry.setAttribute('uv',new T.BufferAttribute(new Uint16Array(uv),2,true));
    geometry.setIndex(idx);
    geometry.computeBoundingBox();geometry.computeBoundingSphere();
    return geometry;
  }
  return {face,front,box,barrel,finish};
}

const porcelain=0xf2f0df, chalk=0xe5e7e2, smoke=0x43504b, shade=0x203237;
const steel=0xa6b2af, silver=0xcbd3d0, clear=0xffffff, red=0x983923;
function shell({face,box,front},trim,dry) {
  // Plinth and a slight drip overhang, under a shallow ribbed metal roof.
  box(0,.045,0,3.89,.51,2.46,clear,concrete);
  box(0,.298,0,3.93,.062,2.5,0xd2cec1);
  box(0,.349,0,3.86,.073,2.405,trim);
  box(0,1.494,-.157,3.79,2.236,2.04,porcelain,wall);
  box(0,1.47,-1.177,3.806,2.185,.045,chalk,wall);
  // Narrow folded ribs are shaded separately, including the wall seen
  // through the side lane and the back facing the neighbouring block.
  for(let j=-10;j<=10;j++){
    const x=j*.176;
    box(x,1.47,-1.212,.024,2.18,.033,0xd7dbd6);
  }
  for(const side of [-1,1]){
    const x=side*1.895;
    box(x,1.47,0,.024,2.185,2.39,chalk,wall);
    for(let j=-6;j<=6;j++){
      const z=j*.174;
      if(side===1 && Math.abs(z+.23)<.52)continue;
      box(x+side*.018,1.465,z,.027,2.175,.024,0xd7dad7);
    }
    for(const z of [-1.171,1.171])box(x,1.466,z,.079,2.188,.079,trim);
  }
  // Side service door, return flange, hinges, lever and a slatted vent.
  box(1.924,1.366,-.231,.045,2.01,1.006,trim);
  box(1.957,1.354,-.231,.035,1.973,.939,0xd4d8cd,wall);
  box(1.977,1.803,-.231,.017,.704,.672,smoke);
  face([1.989,1.49,.073],[1.989,1.49,-.535],[1.989,2.113,-.535],[1.989,2.113,.073],clear,pane);
  for(const y of [.65,1.21,2.23])box(1.985,y,.24,.05,.1,.034,steel);
  box(1.988,1.283,-.583,.027,.19,.08,smoke);
  box(2.035,1.31,-.583,.09,.036,.028,silver);
  box(2.07,1.31,-.511,.03,.036,.17,silver);
  box(1.19,2.073,-1.243,.78,.404,.075,smoke);
  for(let j=0;j<6;j++)box(1.19,1.918+j*.062,-1.29,.748,.039,.046,steel);
  box(-1.661,1.414,-1.268,.067,2.5,.09,steel);
  for(const h of [.48,1.6,2.377])box(-1.661,h,-1.274,.118,.06,.122,smoke);

  box(0,2.568,.02,4.11,.096,2.66,0x526860);
  box(0,2.645,.02,4.246,.13,2.814,trim);
  box(0,2.714,.02,4.272,.034,2.834,dry?0x508483:0x35816d);
  box(0,2.746,.02,4.08,.045,2.616,0x849693);
  face([-2.06,2.77,1.34],[2.06,2.77,1.34],[2.06,2.77,-1.3],[-2.06,2.77,-1.3],dry?0x698694:0x6f9994,tin);
  for(let i=-11;i<=11;i++)box(.18*i,2.785,.02,.023,.033,2.624,0x77928f);
  box(0,2.579,1.366,4.256,.025,.055,0x305248);

  // Deep shadow in the opening. The side panels carry the reflections
  // and the two central windows have slid aside to serve the pavement.
  box(0,1.738,.875,3.72,1.242,.055,shade);
  for(const [y,h] of [[.776,.826],[2.423,.241]]){
    box(0,y,1.028,3.765,h,.294,chalk,wall);
    for(let j=-10;j<=10;j++)box(j*.177,y,1.181,.024,h,.026,0xe4e6de);
  }
  for(const sign of [-1,1]){
    box(sign*1.812,1.753,1.045,.154,1.159,.276,0xd8d9cf,wall);
    box(sign*1.755,1.76,1.188,.077,1.264,.076,trim);
  }
  for(const y of [1.149,2.341])box(0,y,1.177,3.552,.069,.092,trim);
  for(const y of [1.202,2.286]){
    box(0,y,1.154,3.467,.069,.096,chalk);
    box(0,y+.037,1.164,3.422,.012,.025,steel);
  }
  for(const s of [-1,1]){
    const x=s*1.287;
    front(x,1.746,1.102,.838,1.049,clear,pane);
    box(x,1.316,1.121,.832,.173,.042,trim);
    box(x,2.165,1.121,.828,.156,.04,dry?0x537c74:0x608d7b);
    for(const u of [.865,1.694]){
      box(s*u,1.744,1.138,.061,1.081,.084,smoke);
      box(s*u,1.744,1.158,.048,1.083,.088,porcelain);
    }
    box(s*.925,1.755,1.197,.038,1.066,.05,silver);
    for(const y of [1.635,1.85])box(s*.941,y,1.242,.023,.025,.063,smoke);
    box(s*.941,1.743,1.273,.025,.24,.024,smoke);
  }
  box(0,1.205,1.132,1.91,.058,.615,0xc6bba1);
  box(0,1.17,1.424,1.94,.04,.049,trim);
  for(const s of [-1,1])box(s*.717,1.085,1.254,.038,.176,.13,steel);
  const width=dry ? .83 : 1.25;
  box(0,2.398,1.215,width+.037,.355,.097,0x55625b);
  front(0,2.398,1.27,width,.325,clear,dry?shopSign:drinkSign);
}

function counter({face,front,box,barrel},dry) {
  // Even the near edge of the little price card is inside the sash.
  box(-.499,2.063,1.037,.353,.23,.024,0xbfb493);
  front(-.499,2.063,1.052,.337,.22,clear,list);
  box(-.499,2.176,1.019,.052,.155,.017,0xd4cdba);
  box(-.499,2.259,1.086,.053,.039,.16,steel);
  box(-.496,2.156,1.058,.071,.03,.026,steel);
  // Hardwood shelves and a lip to hold the rows of packages.
  const bottles=[0x39583a,0x9c4e18,0xb98c32,0x28645c,0x772924];
  function bottle(x,y,z,i) {
    const glass=bottles[i%bottles.length],cap=i%2?0xf2d293:0xbd4b2b;
    barrel(x,z,[[y,.035,glass],[y+.045,.039,i%2?0xd8c889:0xf3e9be],
      [y+.124,.039,glass],[y+.165,.038,glass],[y+.198,.018,glass],
      [y+.242,.017,cap],[y+.265,.02]],8);
    // Follow the two front facets. A single flat label cuts through
    // the glass at its centre when seen from the footpath.
    const mark=i%2?0x326557:0xb64423;
    for(const [a,b] of [[-1,0],[0,1]]){
      const at=(k,t)=>[x+.026*k,y+t,z+.0405-.0105*Math.abs(k)];
      face(at(a,.068),at(b,.068),at(b,.102),at(a,.102),mark);
    }
  }
  function pack(x,y,z,i) {
    const paper=[0xc95a39,0xe2aa44,0x3f886f,0xe7d69d,0x6785a4][i%5];
    box(x,y+.069,z,.108,.138,.101,paper);
    box(x,y+.135,z,.11,.012,.112,porcelain);
    if(i%3)front(x,y+.073,z+.052,.091,.067,clear,packet);
    else {
      front(x,y+.073,z+.052,.108,.048,porcelain);
      front(x,y+.077,z+.053,.043,.024,red);
    }
  }
  for(const y of dry?[1.559,1.805]:[1.561]) {
    box(-.494,y,1,.604,.034,.194,0x856445);
    box(-.494,y,1.102,.609,.047,.018,0xb38e63);
    for(let i=0;i<5;i++){
      const x=-.73+i*.118;
      if(dry)pack(x,y+.017,1.009,i+(y>1.6?3:0));
      else bottle(x,y+.017,1,i);
    }
  }
  for(const x of [-.772,-.221])box(x,1.625,.94,.03,.76,.024,0x745944);
  for(let i=0;i<6;i++)bottle(-.734+i*.105,1.234,1.178,i+2);
  if(dry){
    // Shallow rack by the opening with two staggered tiers.
    box(.398,1.296,1.028,.756,.124,.176,0x8f6237);
    box(.398,1.279,1.241,.785,.091,.166,0xb38254);
    for(let j=0;j<6;j++){
      pack(.093+j*.123,1.358,1.043,j);
      pack(.086+j*.123,1.326,1.238,j+3);
    }
    // An enamel vase of paper flowers, with alternating folded petals.
    barrel(-.017,1.012,[[1.234,.05,0x2b6f71],[1.397,.073,0xeac985],[1.421,.075]]);
    for(let j=-1;j<=1;j++){
      const x=-.017+j*.098,y=1.77-.064*Math.abs(j),z=1.032;
      const tip=[x,y,z];
      face([-.03,1.42,1.018],[-.014,1.42,1.018],tip,null,0x689546);
      face([-.03,1.42,1.018],tip,[-.014,1.42,1.018],null,0x5d803a);
      const leaf=(k,r)=>[x+Math.cos(k)*r,y+Math.sin(k)*r,z+.018];
      for(let i=0;i<6;i++) {
        const a=tau*i/6;
        const point=leaf(a+.5,.069),petal=j?0xf69c7f:0xf1c239;
        face(tip,leaf(a,.029),point,null,petal,null,.55);
        face(tip,point,leaf(a+1,.029),null,petal,null,.82);
      }
    }
  } else {
    // A lidded urn with a banded glass reservoir, two taps and drip tray.
    box(.498,1.294,1.104,.413,.118,.355,0x7a2623);
    box(.498,1.534,1.046,.336,.387,.229,0x9c3630);
    box(.498,1.356,1.262,.395,.025,.17,steel);
    for(let i=-4;i<=4;i++)box(.498+i*.036,1.371,1.26,.012,.009,.145,smoke);
    barrel(.498,1.101,[[1.64,.184,red],[1.69,.189,steel],[1.726,.174,0xd37216],
      [1.826,.179,0xe09618],[2.01,.178,0xf2af43],[2.03,.179,0x98b6a7],
      [2.103,.177,steel],[2.134,.191,0x973a2f],[2.17,.188,red],[2.2,.041]],16);
    front(.498,1.866,1.281,.141,.074,clear,packet);
    for(const x of [.421,.575]){
      box(x,1.583,1.221,.047,.054,.162,silver);
      box(x,1.552,1.29,.049,.069,.046,smoke);
      box(x,1.641,1.254,.025,.104,.026,shade);
      box(x,1.691,1.254,.084,.03,.058,x<.5?0xc0442c:0x367f9e);
    }
    for(let j=0;j<2;j++) {
      const x=.04+.103*j;
      barrel(x,1.25,[[1.234,.034,porcelain],[1.337,.045,steel],[1.351,.046]],9);
      for(let i=0;i<4-j*2;i++) {
        const h=1.35+i*.02;
        barrel(x,1.25,[[h,.04,chalk],[h+.014,.045,0xa7c3bb],[h+.02,.046]],9);
      }
    }
  }
}

// Local +z points out to the pavement. The collision follows the cabin,
// leaving space below the eaves and in front of the serving ledge.
function footprint({x,z,y,angle}) {
  const t=angle*tau/360,c=Math.cos(t),s=Math.sin(t),pts=[];
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
  for(const [u,v] of [[-1.95,-1.23],[1.95,-1.23],[1.95,1.26],[-1.95,1.26]]){
    const a=x+c*u-s*v,b=z+s*u+c*v;
    pts.push(a,b);
    x0=Math.min(x0,a);x1=Math.max(x1,a);
    z0=Math.min(z0,b);z1=Math.max(z1,b);
  }
  return {x0,z0,x1,z1,pts,low:y-.22,top:y+2.8};
}

export function createScenery({T,scene,collider,sites}) {
  const map=paint(T);
  const material=new T.MeshLambertMaterial({map,vertexColors:true});
  const meshes=[],hits=sites.map(footprint);
  for(const {x,z,y,angle,dry} of sites) {
    const kit=workshop(T);
    shell(kit,dry?0x28595e:0x08624b,dry);
    counter(kit,dry);
    const mesh=new T.Mesh(kit.finish(),material);
    mesh.name=dry?'KP streetside kiosk':'KP drinks kiosk';
    mesh.position.set(x,y,z);
    mesh.rotation.y=-angle*tau/360;
    mesh.receiveShadow=true;
    mesh.updateMatrix();
    mesh.matrixAutoUpdate=false;
    meshes.push(mesh);
    scene.add(mesh);
  }
  collider?.addExtra(hits);
  return {dispose(){
    if(!meshes.length)return;
    collider?.removeExtra(hits);
    for(const mesh of meshes){
      scene.remove(mesh);
      mesh.geometry.dispose();
    }
    meshes.length=0;
    material.dispose();
    map.dispose();
  }};
}
