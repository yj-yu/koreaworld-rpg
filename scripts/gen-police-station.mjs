// Reusable five-storey Korean civic exterior. The 42 x 18 m body is centred
// on local (0,0), with the entrance toward +Z. Roof and ground offsets in metres.
// The contribution manifest lists the public architectural photographs.
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Color, Vector3 } from 'three';

const id = 'shared-kr-police-station';
const glass = 1, glow = 2;
const batches = ['shell','glazing','lights'].map(name => ({name, pos:[], normal:[], color:[], indices:[]}));
function quad(a, b, c, d, hex, batch = 0) {
  const {pos, normal, color, indices} = batches[batch], k = pos.length/3;
  const origin = new Vector3(...a);
  const n = new Vector3(...b).sub(origin).cross(new Vector3(...c).sub(origin)).normalize();
  const rgb = new Color(hex).toArray();
  // A soft sky gradient in vertex colours works even on clients with no
  // environment map. Keep the same contrast on windows lit after dark.
  const glazed = batch!==0 && Math.abs(n.y)<0.01 && b[1]-a[1]>0.7;
  for (const point of [a,b,c,d]) {
    pos.push(...point);
    normal.push(...n.toArray());
    const gain = !glazed ? 1 : point[1]===a[1] ? 0.65 : 1.2+point[1]*0.018;
    color.push(...rgb.map(channel=>Math.min(1,channel*gain)));
  }
  indices.push(k,k+1,k+2,k,k+2,k+3);
}

// Positive depth points out from the facade.
function frame([x,z], [u,v]) {
  const w = Math.hypot(u-x,v-z), tx = (u-x)/w, tz = (v-z)/w;
  const pt = (a,y,d=0) => [x + tx*a + tz*d, y, z + tz*a - tx*d];
  function panel(l,r,b,t,d,hex,batch,top=d) {
    quad(pt(l,b,d),pt(l,t,top),pt(r,t,top),pt(r,b,d),hex,batch);
  }
  function box(l,r,b,t,i,o,hex) {
    panel(l,r,b,t,o,hex);
    panel(r,l,b,t,i,hex);
    quad(pt(l,b,i),pt(l,t,i),pt(l,t,o),pt(l,b,o),hex);
    quad(pt(r,b,o),pt(r,t,o),pt(r,t,i),pt(r,b,i),hex);
    quad(pt(l,t,i),pt(r,t,i),pt(r,t,o),pt(l,t,o),hex);
    quad(pt(l,b,o),pt(r,b,o),pt(r,b,i),pt(l,b,i),hex);
  }
  return {w,pt,panel,box, nx:tz, nz:-tx};
}

// Adjacent offices sometimes share a light schedule. Hash once at generation
// time rather than repeating a diagonal checkerboard or running a night tick.
function occupied(seed) {
  let x = Math.imul(seed ^ (seed >>> 16),0x7feb352d);
  x = Math.imul(x ^ (x >>> 15),0x846ca68b);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
const limestone = '#d9d9d1', coping = '#c4ccd0', joint = '#969e9e', shadow = '#374856';
const granite = '#767f86', sill = '#adb9be', silver = '#c7d3d6', slate = '#344f68';
const blue = '#185087', gold = '#e6ab39', nightGlass = '#597c8c';
const glazing = ['#527588','#69899a','#688696','#628497','#557989','#5b8194'];

// Local axes for each side run clockwise when viewed from above.
const faces = [
  frame([21,9],[-21,9]),frame([-21,9],[-21,-9]),
  frame([-21,-9],[21,-9]),frame([21,-9],[21,9])
];
const front = faces[0];
function box(x0,x1,b,t,z0,z1,color) {
  front.box(21-x1,21-x0,b,t,z0-9,z1-9,color);
}
function window(x0,x1,b,t,z,color,batch) {
  front.panel(21-x1,21-x0,b,t,z-9,color,batch);
}
function rod(a,b,r,color) {
  const v=new Vector3(...b).sub(new Vector3(...a)).normalize();
  const u=v.clone().cross(Math.abs(v.y)>.99 ? new Vector3(1,0,0) : new Vector3(0,1,0)).normalize();
  const normal=v.clone().cross(u);
  const ring = p => Array.from({length:8},(_,i) => {
    const angle=i*Math.PI/4;
    return new Vector3(...p).addScaledVector(u,r*Math.cos(angle)).addScaledVector(normal,r*Math.sin(angle)).toArray();
  });
  const p=ring(a), q=ring(b);
  for (let i=0;i<8;i++) {
    const j=(i+1)%8;
    quad(p[i],p[j],q[j],q[i],color);
  }
}

// Plinth and inset office shell. The skirt continues below uneven terrain.
box(-20.85,20.85,-3,0.46,-8.85,8.85,granite);
box(-20.4,20.4,0.46,19.68,-8.4,8.4,shadow);
box(-20.95,20.95,19.68,20.02,-8.95,8.95,'#85928f');
const levels = [0.46,4.52,8.31,12.1,15.89,19.68];
for (const [side,{w,box:solid,panel}] of faces.entries()) {
  // Cool grey joints break up the upper stone lintel and roof edge.
  solid(0,w,19.16,20.55,-0.63,-0.015,limestone);
  solid(-0.04,w+0.04,20.55,20.68,-0.74,0.04,coping);
  solid(0,w,15.85,16.91,-0.61,-0.02,limestone);
  solid(0,w,19.03,19.16,-0.69,-0.06,shadow);
  for (const y of [16.39,19.87]) panel(0,w,y-0.014,y+0.014,0.005,joint);
  for (let i=1;i<w/1.5;i++) {
    const x=i*1.5;
    panel(x-0.013,x+0.013,19.16,20.55,0.003,joint);
    panel(x-0.013,x+0.013,15.85,16.91,0.003,joint);
  }
  function pier(center,half) {
    const l=center-half, r=center+half;
    solid(l,r,0.46,15.85,-0.73,0,limestone);
    solid(l,r,16.91,19.16,-0.73,-0.06,limestone);
    for (let j=1;j<13;j++) {
      const y=0.46+j*1.18;
      panel(l,r,y-0.012,y+0.012,0.017,joint);
    }
    panel(l,r,18.02,18.05,-0.035,joint);
    solid(l-0.05,r+0.05,0.38,0.88,-0.78,0.08,granite);
  }
  const count=side%2 ? 5 : 12, step=w/count;
  for (let i=0;i<=count;i++) {
    if (side===0 && i>4 && i<8) continue;
    const corner=i===0 || i===count;
    const emphasized=side===0 && (i===4 || i===8);
    const x=corner ? (i===0 ? 0.33 : w-0.33) : i*step;
    pier(x,corner ? 0.33 : emphasized ? 0.45 : 0.205);
  }
  for (let i=0;i<count;i++) {
    if (side===0 && i>=4 && i<8) continue;
    const a=i*step+0.12,b=(i+1)*step-0.12;
    for (let f=0;f<5;f++) {
      const y=levels[f], high=levels[f+1];
      const bottom=f===4 ? y+0.93 : y+0.68;
      const top=f===4 ? high-0.52 : high-0.27;
      const seed=1+side*1000+i*39+f;
      const lit=occupied(seed)<0.24;
      const tone=glazing[Math.floor(occupied(seed+500)*glazing.length)];
      panel(a,b,bottom,top,-0.47,lit ? nightGlass : tone,lit ? glow : glass);
      panel(a,b,top-0.64,top,-0.43,'#425f76',glass);
      panel(a,b,top-0.69,top-0.62,-0.36,sill);
      panel(a,b,y+0.03,bottom,-0.46,'#354f63',glass);
      for (let j=1;j<=2;j++) {
        const x=a+(b-a)*j/3;
        panel(x-0.032,x+0.032,bottom,top,-0.31,shadow);
      }
      // Recessed ribbon panes, each with a projecting sill and a dark reveal.
      solid(a,b,bottom-0.095,bottom,-0.54,-0.24,sill);
      if (f!==4) panel(a,b,top,high,-0.49,'#273c4a');
      // Irregular blind heights break up the repeating bays at street level.
      const length=occupied(seed+295);
      if (length>0.64 && f!==4) {
        const base=top-0.68-1.65*(length-0.61);
        panel(a,b,base,top-0.64,-0.407,'#8997a0');
        panel(a,b,base-0.047,base,-0.397,shadow);
      }
    }
  }
}

// A clear vertical entrance bay between the two wings. Pale outer ribs frame
// a deeper glazed recess. There is no text, emblem or agency-specific badge.
box(-6.70,6.70,0.45,20.85,8.3,9.08,slate);
for (let f=0;f<5;f++) {
  const y=levels[f], h=levels[f+1];
  for (let j=0;j<8;j++) {
    const x=-6.4+1.6*j;
    const color=glazing[(j+f*3)%glazing.length];
    window(x,x+1.6,y+0.14,h-0.44,9.13,color,(f===0 || f===1 && j>=5 || f===3 && j===2) ? glow : glass);
    if (f>0) {
      window(x,x+1.6,h-1.14,h-1.085,9.17,slate);
      window(x,x+1.6,y+0.42,y+0.46,9.17,'#7492a0',glass);
    }
  }
  box(-6.5,6.5,h-0.48,h+0.065,9.1,9.22,'#314a60');
  box(-6.5,6.5,h-0.08,h+0.015,9.21,9.27,sill);
}
for (let j=0;j<9;j++) {
  const x=-6.4+1.6*j;
  box(x-0.066,x+0.066,0.44,20.18,9.14,9.33,silver);
}
for (const sign of [-1,1]) {
  const x=sign*6.55;
  box(x-0.22,x+0.22,0.42,21,8.9,9.65,blue);
  box(x-0.055,x+0.055,4.45,20.25,9.64,9.69,gold);
}
box(-6.77,6.77,19.76,21,8.88,9.56,blue);
box(-6.84,6.84,20.94,21.1,8.86,9.72,silver);
box(-6.45,6.45,19.8,19.88,9.56,9.6,gold);
// Entry vestibule with narrow translucent sidelights and an aluminium transom.
box(-3.34,3.34,0.45,3.85,9.04,9.38,shadow);
for (let i=0;i<4;i++) {
  const x=-3.2+i*1.6;
  window(x+0.055,x+1.545,0.56,3.37,9.4,'#466473',glass);
  window(x+0.055,x+1.545,1.47,1.60,9.43,'#afc6cc',glass);
  window(x+0.055,x+1.545,3.4,3.79,9.41,'#738990',glow);
  window(x+0.055,x+1.545,0.55,0.75,9.45,sill);
}
for (const x of [-3.22,-1.6,0,1.6,3.22]) box(x-0.052,x+0.052,0.48,3.87,9.36,9.49,silver);
for (const x of [-0.21,0.21]) rod([x,1.18,9.55],[x,1.92,9.55],0.035,silver);

// Shallow canopy with a recessed soffit, warm light wells and a blue edge.
box(-5.83,5.83,3.96,4.28,9.11,12.35,granite);
box(-5.93,5.93,4.17,4.55,9.12,12.42,blue);
box(-5.91,5.91,4.075,4.17,9.19,12.39,gold);
box(-5.65,5.65,4.55,4.63,9.22,12.23,'#637986');
for (const x of [-5.42,5.42]) {
  box(x-0.14,x+0.14,-0.44,3.98,11.63,11.92,silver);
  box(x-0.25,x+0.25,-0.47,0.58,11.52,12.03,granite);
}
for (const x of [-4.5,-3,-1.5,0,1.5,3,4.5]) {
  const b=3.93;
  quad([x-0.23,b,10.6],[x+0.23,b,10.6],[x+0.23,b,11.02],[x-0.23,b,11.02],'#f3ebd4',glow);
}
window(-5.5,5.5,3.985,4.065,12.36,'#efe0ba',glow);
for (const x of [-4.23,4.23]) {
  box(x-0.27,x+0.27,0.43,3.99,9.1,9.42,slate);
  window(x-0.075,x+0.075,1.26,3.46,9.43,'#efdfc1',glow);
}
for (const x of [-2.2,2.2]) {
  box(x-0.055,x+0.055,0.46,3.94,9.50,9.57,'#809da6');
  window(x-0.04,x+0.04,1.5,1.72,9.58,gold);
}
// An elevated landing connects both the shallow stair and step-free approach.
box(-4.6,4.6,-0.6,0.46,8.8,11.12,'#adb3b1');
for (let i=0;i<3;i++) {
  const z=11.12+i*0.42, y=0.46-0.15*i;
  box(-3.58,3.58,-0.56,y,z,z+0.42,granite);
  box(-3.59,3.59,y-0.05,y+0.012,z,z+0.43,'#c9c9c2');
  box(-3.54,3.54,y+0.012,y+0.022,z+0.32,z+0.36,granite);
}
for (const side of [-1,1]) {
  const x=3.35*side;
  rod([x,1.37,10.7],[x,0.98,12.34],0.04,silver);
  for (const z of [10.8,11.45,12.2]) rod([x,0.16,z],[x,1.37-(z-10.7)*0.238,z],0.035,silver);
}
for (let j=0;j<13;j++) {
  const x=(j-6)*0.28;
  box(x-0.13,x+0.13,0.46,0.475,10.54,10.81,'#d4a740');
}
const x0=4.6, x1=12.2, z0=9.22, z1=11.05, ramp= x => 0.46-0.44*(x-x0)/(x1-x0);
quad([x0,0.46,z0],[x0,0.46,z1],[x1,0.02,z1],[x1,0.02,z0],coping);
for (const z of [z0,z1]) {
  const l=z===z0 ? x1 : x0, r=z===z0 ? x0 : x1;
  quad([l,-0.6,z],[r,-0.6,z],[r,ramp(r),z],[l,ramp(l),z],granite);
  for (let j=0;j<=6;j++) {
    const x=x0+(x1-x0)*j/6;
    rod([x,ramp(x),z],[x,ramp(x)+0.94,z],0.035,silver);
  }
  for (const offset of [0.63,0.94]) rod([x0,0.46+offset,z],[x1,0.02+offset,z],0.036,silver);
}
box(12.2,13.75,-0.6,0.02,z0,z1,coping);
for (const x of [-3.88,3.88]) {
  box(x-0.29,x+0.29,0.15,0.48,10.98,11.15,granite);
  window(x-0.16,x+0.16,0.27,0.35,11.16,'#e9d4aa',glow);
}

// Roof access and grouped ventilation plant, set back behind the parapet.
box(-7.1,5.1,19.9,23.75,-5.6,-0.7,limestone);
box(-7.25,5.25,23.64,23.9,-5.72,-0.56,granite);
for (let i=0;i<4;i++) {
  const x=-6.45+2.9*i;
  box(x,x+2.42,20.67,23.05,-0.72,-0.58,shadow);
  for (let j=0;j<8;j++) {
    const y=20.75+0.28*j;
    box(x,x+2.42,y,y+0.082,-0.58,-0.46,sill);
  }
}
for (const x of [-15,-11,10.5,14.5]) {
  for (const z of [-4.25,-0.9]) {
    box(x-1.4,x+1.4,20,20.24,z-1.18,z+1.18,granite);
    box(x-1.3,x+1.3,20.24,21.35,z-1.08,z+1.08,coping);
    box(x-1.17,x+1.17,21.35,21.39,z-0.96,z+0.96,shadow);
    for (let j=-4;j<=4;j++) {
      const xj=x+j*0.25;
      box(xj-0.034,xj+0.034,21.39,21.44,z-0.96,z+0.96,sill);
    }
  }
}
box(-7.1,5.1,20.01,20.18,1.86,5.5,sill);
for (let j=0;j<8;j++) {
  const x=-6.99+j*1.5;
  quad([x,20.22,2],[x,20.22,5.36],[x+1.39,20.22,5.36],[x+1.39,20.22,2],'#668392',glass);
}

const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
doc.createExtension(KHRMeshQuantization).setRequired(true);
const attr = (a,type='VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(a);
const scale = 1024;
for (const [i,{name,pos,normal,color,indices}] of batches.entries()) {
  const mat = doc.createMaterial(name).setRoughnessFactor(i===0 ? 0.64 : 0.32).setMetallicFactor(i===0 ? 0.08 : 0.20);
  if (i===glow) mat.setEmissiveFactor([0.38,0.32,0.23]);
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
