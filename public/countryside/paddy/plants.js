// The mesh of the plants near the player: one instanced draw of six triangles an instance, three quads that are either hills of rice or a strip of a row.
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
varying vec3 vPadTint;varying vec3 vPadAt;
float padDraw(float a){return fract(sin(a*91.17)*43758.5453);}
vec3 padPlant(){
  float part=position.x,side=position.y,top=position.z,single=aKind.x,seed=aKind.y,size=aKind.z;
  vec3 at=(modelMatrix*instanceMatrix[3]).xyz;
  float own=padDraw(seed+part*.37),turn=(own-.5)*1.9;
  // hills are narrow at the foot and open upwards, strips are closed
  float tall=length(instanceMatrix[1].xyz);
  float wide=mix(.035,.05+.09*smoothstep(.1,.6,tall),top)*(.75+.5*own);
  float along=single>.5?part*size/3.+side*wide*cos(turn):(part+side*.5)*size/3.,across=single>.5?side*wide*sin(turn)+(own-.5)*.05:0.;
  float far=1.-smoothstep(.78,1.,distance(at.xz,cameraPosition.xz)/aKind.w);
  far*=1.-smoothstep(3.,5.5,cameraPosition.y-at.y); // from above they would show as walls
  float gust=sin(at.x*.21+at.z*.13-uPadTime*1.7)*.6+sin(at.x*.057-at.z*.083-uPadTime*.8)*.4;
  float bend=top*(tall*(.05+.09*gust+.02*sin(uPadTime*5.+seed*40.))+aTint.w*.16);
  vPadTint=aTint.rgb*mix(.5,1.06+.1*gust+.12*(own-.5),top);
  vPadAt=vec3(along/(single>.5?.5:1.)+seed*7.+part*single,top,single);
  return vec3(along,(top*(.88+.24*own)-aTint.w*.12*top)*far-.03,across+bend);
}
`;
const PAINT = `
uniform vec3 uPadFill;
varying vec3 vPadTint;varying vec3 vPadAt;
void padBlades(){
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
      .replace('#include <color_fragment>', 'padBlades();\ndiffuseColor.rgb=vPadTint;')
      .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;\nvec3 normal=normalize(vNormal);\nvec3 nonPerturbedNormal=normal;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*uPadFill;');
  };
  m.customProgramCacheKey = () => 'country-paddy-1';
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
  let lo = Infinity;
  let hi = -Infinity;
  for (let k = 0; k < n; k++) {
    const { x, z, yaw, l, single, reach, stand, seed } = plants[k];
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const y = H(x, z);
    // a strip leans with the ground under its two ends
    const rise = single ? 0 : (H(x + c * l / 2, z - s * l / 2) - H(x - c * l / 2, z + s * l / 2)) / l;
    M.set([c, rise, -s, 0, 0, stand.height, 0, 0, s, 0, c, 0, x - ox, y, z - oz, 1], k * 16);
    aTint.array.set([...stand.plant, stand.droop], k * 4);
    aKind.array.set([single ? 1 : 0, seed, l, reach], k * 4);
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
