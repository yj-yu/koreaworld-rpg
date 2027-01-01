// Shared Korean fire station. Metres, +Z faces the apron. The deployment
// rotates the whole asset, keeping door reveals, lights and glazing together.
// Exterior references and scope are in contributions/assets/shared-kr-fire-station.json.
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Color, Vector3 } from 'three';

const id='shared-kr-fire-station';
const glow=1, glass=2, batches=['stone-metal','night','garage-glass'].map(name=>({
  name, pos:[], normal:[], color:[], indices:[]
}));
const stone='#dedcd4', tile='#d0d0ca', trim='#adb8b8', steel='#6c787b';
const ink='#253439', slate='#46525a', ember='#cb392c', vermilion='#e45433';
const lamp='#ffe0ac', moss='#34616b', cool='#69929a';
const rgb=c=>new Color(c).toArray();
function quad(a,b,c,d,hex,batch=0,top=hex){
  const g=batches[batch], i=g.pos.length/3, p=new Vector3(...a);
  const n=new Vector3(...b).sub(p).cross(new Vector3(...c).sub(p)).normalize();
  if(n.lengthSq()<.9) throw Error('Degenerate facade');
  for(const q of [a,b,c,d]){
    // Fit projecting ledges into the nominal lot dimensions.
    g.pos.push(q[0]*36/36.34, q[1], (q[2]+.09)*16/16.16);
    g.normal.push(...n.toArray());
    g.color.push(...rgb(q===a||q===b?hex:top));
  }
  g.indices.push(i,i+1,i+2,i,i+2,i+3);
}

// Local horizontal axis runs left to right when viewed from the street.
// Positive depth points outdoors. Use open panels for flush strips and
// closed solids only where reveals are visible in a side or high view.
function face(x,z,u=1,v=0){
  const p=(a,y,d)=>[x+a*u-d*v,y,z+a*v+d*u];
  function panel(l,r,b,t,d,c,batch=0,top=c){
    quad(p(l,b,d),p(r,b,d),p(r,t,d),p(l,t,d),c,batch,top);
  }
  function box(l,r,b,t,i,o,c,batch=0){
    panel(l,r,b,t,o,c,batch);panel(r,l,b,t,i,c,batch);
    quad(p(l,b,i),p(l,b,o),p(l,t,o),p(l,t,i),c,batch);
    quad(p(r,b,o),p(r,b,i),p(r,t,i),p(r,t,o),c,batch);
    quad(p(l,t,o),p(r,t,o),p(r,t,i),p(l,t,i),c,batch);
    quad(p(l,b,i),p(r,b,i),p(r,b,o),p(l,b,o),c,batch);
  }
  return {panel,box};
}
const {box,panel}=face(0,0);

// Use the same skirting on all sides to accommodate sloping Korean lots.
box(-17.85,17.85,-2.5,.07,-7.85,6.96,slate);
box(-17.85,17.85,.07,5.2,-7.85,4.16,tile);
box(-17.85,6.6,5.2,13.48,-7.85,6.63,stone);
box(6.6,17.85,5.2,14.68,-7.85,6.25,tile);
box(6.45,17.85,.07,5.2,4.13,5.79,slate);

// Four separate appliance bays. The top panes are translucent. Recessed
// coffers and vehicle cab silhouettes behind them give parallax at street level.
for(let i=0;i<4;i++){
  const x=-14.51+6*i, l=x-2.61, r=x+2.61;
  panel(l,r,.07,5.2,4.19,ink);
  box(l,r,.08,4.97,4.21,4.38,'#1c2529');
  // Leave one appliance bay free. The rear wall and the storage
  // shelves remain visible through the translucent sectional door.
  if(i===2){
    for(let j=0;j<3;j++)box(l+.19,r-.19,2.3+.5*j,2.35+.5*j,4.41,4.9,steel);
    for(let j=0;j<5;j++)box(l+.25+j*.78,l+.86+j*.78,2.85,3.25,4.43,4.82,j%2?trim:slate);
  }else{
    box(x-1.29,x+1.29,.12,2.45,4.38,5.64,ember);
    panel(x-1.19,x+1.19,2.46,3.05,5.6,'#142430',0,'#4a6066');
    box(x-1.26,x+1.26,3.04,3.21,4.3,5.71,'#d44b3b');
    for(const sign of [-1,1]){
      const a=x+sign*1.22;
      box(a-.067,a+.067,2.12,3.14,4.56,5.69,ember);
      box(a-.49,a-.02,3.2,3.36,5.11,5.42,'#822c28');
    }
    box(x-.036,x+.036,2.42,3.1,5.59,5.68,slate);
    if(i===0) box(x-.85,x+.85,3.11,3.32,4.53,5.7,trim);
  }
  box(x-1.54,x+1.54,4.27,4.4,4.58,4.71,trim);
  panel(x-1.39,x+1.39,4.29,4.35,4.73,lamp,glow);
  box(l,r,.02,.19,6.66,7.11,ink);
  for(let row=0;row<5;row++){
    const y=.19+.4*row;
    box(l,r,y,y+.38,6.79,7.025,row===0?'#b22e24':ember);
    panel(l,r,y+.04,y+.35,7.044,'#c13a27',0,vermilion);
    panel(l,r,y+.36,y+.392,7.052,trim);
    for(let j=0;j<3;j++){
      const h=y+.085+j*.084;
      panel(l,r,h,h+.014,7.063,'#a33528');
    }
  }
  box(l,r,2.18,2.31,6.76,7.08,slate);
  panel(l,r,2.31,4.69,6.96,'#477985',glass,'#b2d8df');
  for(let col=0;col<=6;col++){
    const a=l+(r-l)*col/6;
    box(a-.032,a+.032,2.3,4.75,6.91,7.05,steel);
    panel(a-.02,a+.02,2.3,4.75,7.061,trim);
  }
  for(let j=0;j<=4;j++){
    const y=2.31+.597*j;
    box(l,r,y-.03,y+.045,6.94,7.08,trim);
    panel(l,r,y-.034,y-.013,7.095,slate);
  }
  box(l,r,4.72,5.2,6.82,7.16,slate);
  for(const a of [l,r]) box(a-.076,a+.076,.08,4.83,6.85,7.16,ink);
  box(l+.25,r-.25,4.81,4.95,7.15,7.36,steel);
  panel(l+.29,r-.29,4.83,4.91,7.375,lamp,glow);
}
for(let j=0;j<=4;j++){
  const a=-17.51+j*6;
  box(a-.34,a+.34,.06,5.27,4.11,7.52,j===4?tile:stone);
  for(let k=1;k<6;k++) panel(a-.34,a+.34,k*.82,k*.82+.024,7.54,'#a4a6a2');
  box(a-.24,a+.24,.07,.78,7.5,7.76,ink);
  for(const l of [-.21,-.045,.12]) panel(a+l,a+l+.09,.1,.75,7.78,'#edb531');
  box(a-.104,a+.104,3.92,4.32,7.53,7.65,slate);
  panel(a-.075,a+.075,4.04,4.29,7.67,'#ed6443');
}
box(-17.86,6.88,5.01,5.65,4.19,7.65,slate);
box(-17.87,6.9,5.56,5.81,6.54,7.77,ember);
box(-17.87,6.9,5.82,6.15,6.52,7.37,stone);

// Stone joints, inset opening lights and irregularly occupied offices.
function offices(wall,l,r,y,z,n,seed){
  const {box,panel}=wall, w=(r-l)/n;
  box(l-.09,r+.09,y-.08,y+2.38,z-.04,z+.084,ink);
  for(let j=0;j<n;j++){
    const x=l+j*w, k=(seed*7+j*j*3+j*11)%19, occupied=k<6;
    panel(x+.05,x+w-.05,y+.18,y+2.27,z+.103,k%2?moss:'#335a65',0,k%3?cool:'#7ea1a9');
    if(occupied){
      panel(x+.08,x+w-.08,y+.69,y+2.06,z+.126,'#709498',glow,'#8baaa9');
      if(k%3===0) for(let i=0;i<7;i++){
        const a=y+.73+i*.19;
        panel(x+.079,x+w-.079,a,a+.037,z+.143,steel);
      }
    }
    panel(x-.027,x+.027,y+.06,y+2.36,z+.16,steel);
    panel(x+.06,x+w-.06,y+.12,y+.54,z+.16,'#24424f');
    if(k===6||k===8) panel(x+.05,x+w-.05,y+1.57,y+2.27,z+.164,'#a4aba6');
  }
  panel(l,r,y+.55,y+.635,z+.181,trim);
  box(l-.14,r+.14,y-.16,y+.035,z-.04,z+.32,trim);
  box(l-.14,r+.14,y+2.29,y+2.46,z-.04,z+.31,stone);
}
function joints(wall,l,r,y,t,z,dx){
  for(let x=l+dx;x<r;x+=dx) wall.panel(x-.013,x+.013,y,t,z,'#a4a6a2');
  for(let h=y+.82;h<t;h+=.82) wall.panel(l,r,h,h+.018,z,'#a4a6a2');
}
const front=face(0,0);
joints(front,-17.85,6.6,6.16,13.43,6.65,1.51);
for(let i=0;i<2;i++){
  const y=6.43+3.52*i;
  offices(front,-16.83,5.77,y,6.67,16,5+i*4);
  for(let j=0;j<=4;j++){
    const a=-16.85+5.65*j;
    box(a-.083,a+.083,y-.17,y+2.47,6.72,7.11,'#d9dedc');
  }
  for(let k=0;k<2;k++)box(-16.92,5.84,y+1.72+.32*k,y+1.784+.32*k,6.72,7.09,trim);
}
box(-17.96,-17.57,5.62,13.72,6.25,7.06,ember);
box(-17.96,6.76,13.31,13.78,6.45,7.06,ember);
box(6.02,8.02,.05,15.59,5.72,7.57,stone);
joints(front,6.03,8.02,.4,15.44,7.59,1);
box(7.56,7.85,.1,15.33,7.56,7.72,ember);

// Glass drum over the recessed visitor entrance. Roof and soffit are
// closed at the back where the curved projection meets the taller block.
const arc=t=>[12.63+4.6*t,7.67-1.46*t*t];
for(let i=0;i<12;i++){
  const [x,z]=arc(i/6-1), [u,v]=arc((i+1)/6-1);
  const w=Math.hypot(u-x,v-z), wall=face(x,z,(u-x)/w,(v-z)/w);
  wall.panel(0,w,3.8,15.05,0,'#22414d');
  for(let j=0;j<3;j++){
    const y=3.87+3.52*j;
    wall.panel(0,w,y,y+.83,.012,'#32535d');
    wall.panel(0,w,y+.87,y+3.45,.019,'#376474',i>=6&&i<=9&&j===1?glow:0,'#8ab4ba');
    wall.box(-.04,w+.04,y+.81,y+.9,-.04,.14,trim);
    wall.panel(0,w,y+1.49,y+1.55,.05,steel);
  }
  wall.box(-.035,.035,3.86,14.53,-.049,.067,slate);
  wall.box(-.03,w+.03,14.41,15.13,-.1,.17,stone);
  wall.box(-.03,w+.03,15.12,15.24,-.1,.21,ember);
  const cap=y=>[[x,y,z],[u,y,v],[u,y,6.09],[x,y,6.09]];
  quad(...cap(15.18),trim);
  quad(...cap(3.81).reverse(),stone);
}
box(17.21,17.85,.08,14.76,5.75,6.63,tile);
box(7.99,17.24,3.35,3.83,5.78,7.99,ember);
box(8.09,17.11,3.27,3.36,5.78,7.97,ink);
for(const a of [8.35,16.81]) box(a-.14,a+.14,.07,3.33,6.93,7.23,trim);
for(let k=0;k<6;k++){
  const x=8.12+1.49*k;
  panel(x,x+1.43,.16,3.2,5.84,'#24434e',k===0||k===5?glow:0,'#619197');
  box(x-.04,x+.04,.1,3.24,5.832,5.95,steel);
  panel(x,x+1.44,2.53,2.61,5.96,trim);
}
for(const x of [12.31,12.78]) box(x-.038,x+.038,.88,1.59,5.94,6.06,trim);
for(const x of [10,12.55,15.1]) box(x-.42,x+.42,3.229,3.28,7.09,7.21,lamp,glow);

for(const side of [-1,1]){
  const wall=face(side*17.85,0,0,-side);
  joints(wall,side>0?-6.24:-7.83,side>0?7.83:6.62,.19,13.4,.014,1.55);
  for(let i=0;i<3;i++){
    const y=[1.22,6.43,9.95][i];
    const a=side>0?-4.9:-7;
    offices(wall,a,a+3.78,y,0,3,i+3);
    offices(wall,a+5.55,a+9.64,y,0,3,i+9);
  }
}
const back=face(0,-7.85,-1,0);
joints(back,-17.82,17.82,.06,13.47,.015,1.49);
for(let k=0;k<3;k++)for(let j=0;j<3;j++){
  const l=-16.91+11.65*j;
  if(k+j) offices(back,l,l+10.16,[1.36,6.43,9.95][k],0,7,j+6*k);
  else{
    back.box(-15.1,-12.49,.09,2.98,-.03,.14,slate);
    for(let h=.5;h<2.7;h+=.17) back.panel(-14.9,-12.7,h,h+.06,.165,steel);
  }
}

// Rooftop plant, individual fan cowls and hollow parapets at two elevations.
for(const [l,r,h] of [[-17.85,6.6,13.48],[6.6,17.85,14.68]]){
  box(l+.1,r-.1,h,h+.07,-7.72,6.1,'#87918d');
  for(const z of [-7.71,6.08]) box(l,r,h,h+.53,z-.104,z+.104,stone);
  for(const x of [l+.09,r-.09]) box(x-.09,x+.09,h,h+.53,-7.83,6.18,stone);
}
box(7.33,13.29,14.68,16.09,-4.76,5.89,'#d1d3cb');
box(7.19,13.43,16.09,16.2,-4.91,6.02,trim);
box(-11.67,-3.33,13.55,14.87,-4.4,-1.01,steel);
for(let j=0;j<9;j++) panel(-11.56,-3.48,13.69+.121*j,13.74+.121*j,-.98,trim);
for(const x of [-10.1,-7.5,-4.9]){
  box(x-1.18,x+1.18,14.86,14.95,-3.93,-1.52,stone);
  for(let i=0;i<16;i++){
    const pt=(j,r,y)=>[x+r*Math.cos(j*Math.PI/8),y,-2.72+r*Math.sin(j*Math.PI/8)];
    quad(pt(i,1,14.94),pt(i,1,15.24),pt(i+1,1,15.24),pt(i+1,1,14.94),trim);
    quad(pt(i,1,15.24),pt(i,.82,15.24),pt(i+1,.82,15.24),pt(i+1,1,15.24),slate);
    quad(pt(i,.82,15.24),pt(i,.09,15.24),pt(i+1,.09,15.24),pt(i+1,.82,15.24),ink);
  }
  for(let j=-4;j<=4;j++){
    const dz=Math.sqrt(.81**2-(j*.17)**2);
    box(x+j*.17-.022,x+j*.17+.022,15.24,15.28,-2.72-dz,-2.72+dz,steel);
  }
}
const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
doc.createExtension(KHRMeshQuantization).setRequired(true);
const attr = (a,type='VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(a);
const scale = 1600;
for (const [i,{name,pos,normal,color,indices}] of batches.entries()) {
  const mat = doc.createMaterial(name).setRoughnessFactor(i===0 ? 0.64 : 0.33).setMetallicFactor(i===0 ? 0.08 : 0.24);
  if (i===glow) mat.setEmissiveFactor([0.43,0.34,0.22]);
  if (i===glass) mat.setAlphaMode("BLEND").setBaseColorFactor([1,1,1,.44]);
  if (pos.some(v => !(Math.abs(v*scale)<32767)) || pos.length/3>65535) throw Error('quantization overflow');
  const primitive = doc.createPrimitive().setMaterial(mat)
    .setIndices(attr(new Uint16Array(indices),'SCALAR'))
    .setAttribute('POSITION',attr(Int16Array.from(pos,v => Math.round(v*scale))))
    .setAttribute('NORMAL',attr(Int8Array.from(normal,v => Math.round(v*127))).setNormalized(true))
    .setAttribute('COLOR_0',attr(Uint8Array.from(color,v => Math.round(v*255))).setNormalized(true));
  scene.addChild(doc.createNode(id+'-'+name).setScale([1/scale,1/scale,1/scale])
    .setMesh(doc.createMesh().addPrimitive(primitive)));
}
await new NodeIO().registerExtensions([KHRMeshQuantization]).write('public/models/heroes/'+id+'.glb',doc);
console.log(id,batches.map(b=>b.indices.length/3).join(' + '),'triangles');
