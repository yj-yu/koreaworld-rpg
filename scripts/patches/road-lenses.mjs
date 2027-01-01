// Rebuild the distant-lamp shader in the existing metadata. Re-run safely after changing unrelated entries.
// Moving and parked slots share the same low mesh. Lens entries use original un-compacted aSig slots.
// xyz measured on the packed low meshes (median of outer lens vertices on each side, mirrored on X).
// City buses use buildSeoulBusGeometry anchors. w holds live slots and the narrower motorcycle footprint.
import fs from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const profile = {
  'traffic-blueBus': [0.8, 0.86, 5.497, 6, 1.03, 1.04, -5.497, 1],
  'traffic-greenBus': [0.8, 0.86, 5.497, 6, 1.03, 1.04, -5.497, 1],
  // Centre of the outer headlamp strip, excluding the two vertices on the grille.
  'traffic-taxi': [0.75, 0.538, 2.324, 12, 0.768, 0.864, -2.341, 1],
  'traffic-sedan': [0.707, 0.647, 2.216, 9, 0.728, 0.857, -2.264, 1],
  'traffic-hatch': [0.615, 0.656, 1.692, 6, 0.64, 0.845, -1.703, 1],
  'traffic-sedan_l': [0.697, 0.531, 2.421, 8, 0.83, 0.88, -2.38, 1],
  'traffic-suv': [0.768, 0.747, 2.228, 5, 0.811, 0.814, -2.221, 1],
  'traffic-suv_mid': [0.798, 0.747, 2.333, 6, 0.836, 0.792, -2.299, 1],
  'traffic-kcar_box': [0.641, 0.69, 1.736, 6, 0.659, 0.81, -1.742, 1],
  'traffic-ev': [0.78, 0.7, 2.26, 4, 0.86, 1.0, -2.32, 1],
  'traffic-truck': [0.692, 0.895, 2.468, 6, 0.74, 0.66, -2.54, 1],
  'traffic-police': [0.699, 0.774, 2.253, 4, 0.705, 0.877, -2.235, 1],
  'traffic-ambulance': [0.78, 0.7, 2.26, 2, 0.86, 1.0, -2.32, 1],
  'traffic-firetruck': [0.83, 0.915, 4.2, 1, 1.02, 1.17, -4.14, 1],
  'traffic-swat': [0.73, 1.267, 2.8, 0, 0.93, 1.32, -3, 1],
  'traffic-delivery': [0.09, 0.776, 0.8, 6, 0.08, 0.712, -0.94, 0.45],
  'traffic-garbage': [0.692, 0.895, 2.468, 3, 0.735, 1.02, -2.54, 1],
  'traffic-coach': [0.99, 0.97, 5.87, 6, 1.15, 1.22, -5.81, 1],
  'traffic-dump': [0, 0, 0, 0, 0, 0, 0, 0],
  'traffic-excav': [0, 0, 0, 0, 0, 0, 0, 0],
  'traffic-container': [0.81, 0.895, 8.31, 6, 1.065, 0.98, -8.23, 1],
  'traffic-mixer': [0.81, 0.895, 4.73, 3, 1.065, 0.98, -4.7, 1],
  'traffic-schoolvan': [0.78, 0.7, 2.26, 4, 0.86, 1.0, -2.32, 1],
  'traffic-sweeper': [0.692, 0.895, 2.468, 2, 0.735, 1.02, -2.54, 1],
  'traffic-moto': [0.04, 0.982, 0.61, 6, 0.042, 0.612, -0.83, 0.45],
  'traffic-meal': [0.09, 0.776, 0.8, 10, 0.08, 0.712, -0.94, 0.45],
  'traffic-tow': [0.956, 0.876, 3.602, 2, 1.085, 1.12, -3.27, 1],
  'traffic-enforce': [0.707, 0.647, 2.216, 2, 0.728, 0.857, -2.264, 1],
  'traffic-crane': [0, 0, 0, 0, 0, 0, 0, 0],
  'traffic-post': [0.09, 0.776, 0.8, 4, 0.08, 0.712, -0.94, 0.45],
  // Riot unit bus: medians on the far mesh of models/bus-forms/police.fmb. No live slots of its own, it only comes when called.
  'traffic-policecoach': [0.855, 0.967, 5.938, 0, 1.204, 1.319, -5.793, 1],
};
const moving = `#ifndef TGLB
float px=min(length(dFdx(vViewPosition)),length(dFdy(vViewPosition)));
float distanceToEye=length(vViewPosition);
if(n>.02&&slot<uLens[0].w&&distanceToEye>58.){
  float f=smoothstep(58.,96.,distanceToEye)*smoothstep(.075,.23,px)*smoothstep(.25,.81,abs(vNose)/distanceToEye);
  vec3 lamp=vNose>0.?uLens[0].xyz:uLens[1].xyz;
  vec3 q=abs(vec3(abs(p.x),p.y,p.z)-lamp);
  float w=min(px,.64)*uLens[1].w;
  vec3 a=1.-smoothstep(vec3(.07,.035,.07),vec3(.23,.09,.17)+w*vec3(.82,1.03,.38),q);
  f*=a.x*a.y*a.z;
  float stop=mod(floor(vS*.25),2.);
  vec3 led=vNose>0.?vec3(.98,.98,1.)*3.15*n:vec3(1.,.008,.012)*(1.65*n+stop*2.3);
  totalEmissiveRadiance=max(totalEmissiveRadiance,led*f);
  diffuseColor.rgb*=1.-.48*f;
}
#endif
`;

// Only accept the previous deployed attenuation or the current one. Preserve
// custom bus, weather and paint chunks around this block verbatim.
// A packed aSig value of 24 belongs to a parked vehicle. The shared
// fragment shader already computes pkd for the close head and tail lights.
const parked = moving.replace('vec3 led=vNose', 'vec3 led=(vNose')
  .replace('stop*2.3);', 'stop*2.3))*pkd;');
// The headlamp flash (hf, aSig bit 8 alone) lights the far lenses by day too.
const flash = parked.replace('if(n>.02', 'if(n+hf>.02').replace('3.15*n:', '3.15*(n+hf):');
const prior = moving.replace('float distanceToEye=length(vViewPosition);\n', '')
  .replace('/distanceToEye', '/length(vViewPosition)').replaceAll('distanceToEye', 'abs(vNose)')
  .replace('vec3(.98,.98,1.)*3.15*n', 'vec3(1.,.95,.84)*3.15*n');
export function updateRoadLenses(data) {
  const V = data.veh;
  const light = !V[3].includes('pkd=1.-step(23.5,mod(vS,32.))') ? moving : V[3].includes('hf=mod(') ? flash : parked;
  for (const [kind,,,count] of data.agentSpec) {
    if (profile['traffic-' + kind]?.[3] !== count) throw Error('check lamp profile ' + kind);
  }
  if (data.roadLens) {
    if (JSON.stringify(profile) !== JSON.stringify(data.roadLens)) throw Error('different lamp anchors in tree');
    if (V[3].includes(prior)) V[3] = V[3].replace(prior, light);
    if (V[3].split(light).length !== 2) throw Error('different lens revision in tree');
  } else {
    const turn = 'if((k>6.5&&k<7.5';
    if (V[3].split(turn).length !== 2 || V.some(x => /uLens|vNose/.test(x))) throw Error('vehicle shader changed');
    V[0] += '\n#ifndef TGLB\nflat varying float vNose;\n#endif';
    V[1] += '\n#ifndef TGLB\nvNose=dot(cameraPosition-instanceMatrix[3].xyz,instanceMatrix[2].xyz);\n#endif';
    V[2] += '\n#ifndef TGLB\nuniform vec4 uLens[2];flat varying float vNose;\n#endif';
    V[3] = V[3].replace(turn, light + turn);
    data.roadLens = profile;
  }
  V[3] = V[3].replace('vec3(.32,.52,.79),vec3(.82,.94,1.)','vec3(.43,.54,.67),vec3(.98,.98,1.)');
  return data;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = 'public/data/traffic-meta.json';
  const raw = fs.readFileSync(file, 'utf8'), data = JSON.parse(raw);
  if (JSON.stringify(data) !== raw) throw Error('unexpected traffic-meta formatting');
  const out = JSON.stringify(updateRoadLenses(data));
  if (raw !== out) {
    if (process.argv.includes('--check')) throw Error('rebuild traffic lens metadata');
    fs.writeFileSync(file, out);
  }
}
