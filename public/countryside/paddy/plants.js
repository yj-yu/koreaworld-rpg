// The mesh of the plants near the player: one instanced draw of six triangles an instance, three quads that are either hills of rice or a strip of a row.
// The crops of ../dryfield are drawn by the same quads: bushes, open heads of cabbage, hedges and mats of vines (the shapes of ../dryfield/crops.js).
// The vertex shader spreads them, bends ripe ears over and lets gusts run across the field; the fragment shader cuts the upper part of a quad into blades.
import { MOST } from './rows.js';

const PARTS = 3;

/** Corners: part -1 to 1, side -1 or 1, top 0 or 1 */
export function corners() {
  const position = [];
  const index = [];
  for (let k = 0; k < PARTS; k++) {
    for (const [side, top] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) position.push(k - 1, side, top);
    const o = k * 4;
    index.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  return { position, index };
}

const HEAD = `
attribute vec4 aTint;attribute vec4 aKind;
uniform float uPadTime;
varying vec3 vPadTint;varying vec4 vPadAt;
float padDraw(float a){return fract(sin(a*91.17)*43758.5453);}
vec3 padPlant(){
  float part=position.x,side=position.y,top=position.z,shape=floor(aKind.x*.5+.1),single=aKind.x-2.*shape,seed=aKind.y,size=aKind.z;
  vec3 at=(modelMatrix*instanceMatrix[3]).xyz;
  float own=padDraw(seed+part*.37),turn=(own-.5)*1.9;
  // hills are narrow at the foot and open upwards, strips are closed
  float tall=length(instanceMatrix[1].xyz);
  float wide=mix(.035,.05+.09*smoothstep(.1,.6,tall),top)*(.75+.5*own);
  float along=single>.5?part*size/3.+side*wide*cos(turn):(part+side*.5)*size/3.,across=single>.5?side*wide*sin(turn)+(own-.5)*.05:0.;
  float far=1.-smoothstep(.78,1.,distance(at.xz,cameraPosition.xz)/aKind.w);
  if(shape>3.5){
    // a long body of two sloping sides and a top
    float side2=part==0.?top*2.-1.:part,up=part==0.?1.:top;
    vPadTint=aTint.rgb*mix(.42,1.05,up)*(.94+.12*own);
    vPadAt=vec4(side*size*.5+seed*7.,part==0.?1.+top:top,1.,shape);
    return vec3(side*size*.5,up*far-.03,side2*aTint.w*(up>.5?.36:.5));
  }
  far*=1.-smoothstep(3.,5.5,cameraPosition.y-at.y); // from above they would show as walls
  float gust=sin(at.x*.21+at.z*.13-uPadTime*1.7)*.6+sin(at.x*.057-at.z*.083-uPadTime*.8)*.4;
  float bend=top*(tall*(.05+.09*gust+.02*sin(uPadTime*5.+seed*40.))+aTint.w*.16);
  if(shape>.5&&single>.5){
    far*=smoothstep(.5,1.1,distance(at.xz,cameraPosition.xz)); // no leaf in the face of the player
    vPadTint=aTint.rgb*mix(.45,1.04+.16*(own-.5),top);
    vPadAt=vec4(side,top,own,shape);
    if(shape>2.5){
      // three broad leaves round a heart, open to the sky
      float a=part*2.0944+seed*6.283,r=.03+.2*top,w=side*(.18+.05*top);
      return vec3(cos(a)*r-sin(a)*w,(top*(.85+.3*own))*far-.02,sin(a)*r+cos(a)*w);
    }
    float w=side*(.1+.2*min(tall,1.1))*(.8+.4*own);
    return vec3(part*size/3.+w*cos(turn),top*(.86+.28*own)*far-.03,w*sin(turn)+(own-.5)*.08+bend*.5);
  }
  vPadTint=aTint.rgb*mix(.5,1.06+.1*gust+.12*(own-.5),top);
  vPadAt=vec4(along/(single>.5?.5:1.)+seed*7.+part*single,top,single,shape);
  return vec3(along,(top*(.88+.24*own)-aTint.w*.12*top)*far-.03,across+bend);
}
`;
const PAINT = `
uniform vec3 uPadFill;
varying vec3 vPadTint;varying vec4 vPadAt;
float padRag(float a){return fract(sin(floor(a)*12.9898)*43758.5453);}
void padLeaves(){
  float x=vPadAt.x,y=vPadAt.y,own=vPadAt.z;
  if(vPadAt.w>3.5){
    // hedges and vines end in a ragged foot
    if(y<.16*padRag(x*5.))discard;
  }else if(vPadAt.w>2.5&&own>0.){
    if(x*x+(y-.52)*(y-.52)*3.6>1.)discard;
  }else if(own>0.){
    // a stem, and leaves in tiers that stand out to both sides
    float tier=y*6.+own*3.+step(0.,x)*.5,reach=(.3+.7*sin(3.14*min(1.,y*.85+.16)))*(.55+.45*abs(sin(tier*3.1416)))*(.7+.3*padRag(tier+7.*own));
    if(abs(x)>max(.09,reach))discard;
  }else{
    // the row from further away: crowns side by side
    float px=fwidth(x),h=x*2.3,bump=abs(fract(h)-.5)*2.;
    if(y>1.-(.08+.3*padRag(h))*bump*bump*(1.-smoothstep(3.,8.,px*7.)))discard;
  }
}
vec3 padTone(){
  if(vPadAt.w<.5)return vPadTint;
  // Leaves of a hand's breadth, each until a pixel is wider. Three of ten are green among the flowers, and so are the stems below.
  bool plant=vPadAt.w<3.5&&vPadAt.z>0.;
  bool flowers=vPadAt.w>1.5&&vPadAt.w<2.5;
  vec2 p=vec2(vPadAt.x*(plant?4.5:14.)+vPadAt.z*17.,vPadAt.y*8.)*(flowers?4.4:2.4);
  float leaf=.5+.5*sin(p.x+1.7*sin(p.y*.83+p.x*.31))*sin(p.y+1.9*sin(p.x*.71)),sharp=1.-smoothstep(.8,3.,fwidth(p.x));
  vec3 c=vPadTint*(1.+.42*(leaf-.5)*sharp);
  if(!flowers)return c;
  return mix(vec3(.075,.15,.035)*(.7+.5*vPadAt.y),c,smoothstep(.3,.6,vPadAt.y+.2*leaf)*mix(.72,smoothstep(.26,.42,leaf),sharp));
}
void padBlades(){
  if(vPadAt.w>.5){padLeaves();return;}
  // Hills some 35 cm wide with blades of 4 cm, each until a pixel is wider than them.
  float s=vPadAt.x*(vPadAt.z>.5?30.:22.),px=fwidth(s),tooth=abs(fract(s)-.5)*2.,own=fract(sin(floor(s)*12.9898)*43758.5453);
  float h=vPadAt.x*2.9+.4,hill=abs(fract(h)-.5)*2.,cut=(.18+.5*own)*tooth*(1.-smoothstep(.4,1.,px));
  if(vPadAt.z<.5)cut=max(cut,(.12+.3*fract(sin(floor(h)*78.233)*43758.5453))*hill*hill*(1.-smoothstep(3.,8.,px)));
  if(vPadAt.y>1.-cut)discard;
}
`;

export function plantMaterial(THREE, uniforms) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD)
      // lit from above like the ground they cover, whatever way a blade looks
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
      .replace('#include <begin_vertex>', 'vec3 transformed=padPlant();');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PAINT)
      .replace('#include <color_fragment>', 'padBlades();\ndiffuseColor.rgb=padTone();')
      .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;\nvec3 normal=normalize(vNormal);\nvec3 nonPerturbedNormal=normal;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*uPadFill;');
  };
  m.customProgramCacheKey = () => 'country-paddy-2';
  return m;
}

export function plantMesh(THREE) {
  const { position, index } = corners();
  const uniforms = { uPadTime: { value: 0 }, uPadFill: { value: new THREE.Color(0) } };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, k) => +(k % 3 === 1)), 3));
  g.setIndex(index);
  for (const name of ['aTint', 'aKind']) {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
    a.usage = THREE.DynamicDrawUsage;
    g.setAttribute(name, a);
  }
  const mesh = new THREE.InstancedMesh(g, plantMaterial(THREE, uniforms), MOST);
  mesh.name = 'country-paddy';
  mesh.count = 0;
  mesh.castShadow = mesh.receiveShadow = false;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
  mesh.onBeforeRender = () => { uniforms.uPadTime.value = performance.now() / 1000 % 3600; };
  return { mesh, uniforms };
}

/** Writes plants of plantsNear() round the point ox, oz. H: height of the ground */
export function writePlants(mesh, plants, ox, oz, H) {
  const n = Math.min(plants.length, MOST);
  const M = mesh.instanceMatrix.array;
  const { aTint, aKind } = mesh.geometry.attributes;
  const tint = aTint.array, kind = aKind.array;
  let lo = Infinity;
  let hi = -Infinity;
  for (let k = 0; k < n; k++) {
    const { x, z, yaw, l, single, reach, stand, seed } = plants[k];
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const y = H(x, z);
    // a strip leans with the ground under its two ends
    const rise = single ? 0 : (H(x + c * l / 2, z - s * l / 2) - H(x - c * l / 2, z + s * l / 2)) / l;
    // This last step runs in one frame, even on low-end devices. Write
    // directly to the reusable buffers instead of allocating arrays per row.
    const m = k * 16, a = k * 4;
    M[m] = c; M[m + 1] = rise; M[m + 2] = -s; M[m + 3] = 0;
    M[m + 4] = 0; M[m + 5] = stand.height; M[m + 6] = 0; M[m + 7] = 0;
    M[m + 8] = s; M[m + 9] = 0; M[m + 10] = c; M[m + 11] = 0;
    M[m + 12] = x - ox; M[m + 13] = y; M[m + 14] = z - oz; M[m + 15] = 1;
    tint[a] = stand.plant[0];
    tint[a + 1] = stand.plant[1];
    tint[a + 2] = stand.plant[2];
    tint[a + 3] = stand.droop ?? stand.wide; // bodies need their width there
    kind[a] = (single ? 1 : 0) + 2 * (stand.shape || 0);
    kind[a + 1] = seed;
    kind[a + 2] = l;
    kind[a + 3] = reach;
    lo = Math.min(lo, y);
    hi = Math.max(hi, y);
  }
  mesh.count = n;
  if (!n) return;
  for (const a of [mesh.instanceMatrix, aTint, aKind]) {
    a.clearUpdateRanges();
    a.addUpdateRange(0, n * a.itemSize);
    a.needsUpdate = true;
  }
  mesh.boundingSphere.center.set(0, (lo + hi) / 2, 0);
  mesh.boundingSphere.radius = Math.hypot(76, (hi - lo) / 2 + 2);
  mesh.position.set(ox, 0, oz);
  mesh.updateMatrixWorld();
}
