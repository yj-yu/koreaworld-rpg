// Rebuild the distant-lamp shader in the existing metadata. Re-run safely after changing unrelated entries.
// Moving and parked slots share the same low mesh. Lens entries use original un-compacted aSig slots.
// xyz measured on the packed low meshes (median of outer lens vertices on each side, mirrored on X).
// City buses use buildSeoulBusGeometry anchors. w holds live slots and the narrower motorcycle footprint.
import fs from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const profile = {
  'traffic-blueBus': [0.86, 0.82, 5.51, 6, 1.06, 1, -5.51, 1],
  'traffic-greenBus': [0.86, 0.82, 5.51, 6, 1.06, 1, -5.51, 1],
  // Centre of the outer headlamp strip, excluding the two vertices on the grille.
  'traffic-taxi': [0.655, 0.654, 2.318, 12, 0.425, 0.547, -2.267, 1],
  'traffic-sedan': [0.551, 0.544, 2.267, 9, 0.468, 0.539, -2.173, 1],
  'traffic-hatch': [0.424, 0.528, 1.721, 6, 0.383, 0.483, -1.673, 1],
  'traffic-sedan_l': [0.448, 0.7, 2.423, 8, 0.429, 0.526, -2.326, 1],
  'traffic-suv': [0.419, 0.796, 2.277, 5, 0.481, 0.667, -2.164, 1],
  'traffic-suv_mid': [0.567, 0.72, 2.355, 6, 0.71, 0.693, -2.215, 1],
  'traffic-kcar_box': [0.545, 0.616, 1.72, 6, 0.594, 0.556, -1.635, 1],
  'traffic-ev': [0.591, 0.754, 2.355, 4, 0.74, 0.683, -2.215, 1],
  'traffic-truck': [0.597, 0.646, 2.477, 6, 0.687, 0.811, -2.361, 1],
  'traffic-police': [0.647, 0.797, 2.298, 4, 0.648, 0.897, -2.301, 1],
  'traffic-ambulance': [0.591, 0.754, 2.355, 2, 0.74, 0.683, -2.215, 1],
  'traffic-firetruck': [0.989, 0.77, 4.145, 1, 1.102, 1, -4.115, 1],
  'traffic-delivery': [0.08, 0.789, 0.816, 6, 0.149, 0.684, -0.838, 0.45],
  'traffic-garbage': [0.597, 0.646, 2.477, 3, 0.742, 1.069, -2.426, 1],
  'traffic-coach': [0.86, 0.95, 5.98, 6, 1.0, 1.05, -5.98, 1],
  'traffic-dump': [0, 0, 0, 0, 0, 0, 0, 0],
  'traffic-excav': [0, 0, 0, 0, 0, 0, 0, 0],
  'traffic-container': [0.92, 1.0, 8.28, 6, 1.0, 1.0, -8.23, 1],
  'traffic-mixer': [0.92, 1.0, 4.68, 3, 1.0, 1.05, -4.62, 1],
  'traffic-schoolvan': [0.591, 0.754, 2.355, 4, 0.74, 0.683, -2.215, 1],
  'traffic-sweeper': [0.597, 0.646, 2.477, 2, 0.742, 1.069, -2.426, 1],
  'traffic-moto': [0.08, 0.789, 0.816, 6, 0.149, 0.684, -0.838, 0.45],
  'traffic-meal': [0.08, 0.789, 0.816, 10, 0.149, 0.684, -0.838, 0.45],
  'traffic-tow': [0.92, 1.0, 3.58, 2, 1.0, 1.0, -3.29, 1],
  'traffic-enforce': [0.551, 0.544, 2.267, 2, 0.468, 0.539, -2.173, 1],
  'traffic-crane': [0, 0, 0, 0, 0, 0, 0, 0],
  'traffic-post': [0.08, 0.789, 0.816, 4, 0.149, 0.684, -0.838, 0.45],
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
const prior = moving.replace('float distanceToEye=length(vViewPosition);\n', '')
  .replace('/distanceToEye', '/length(vViewPosition)').replaceAll('distanceToEye', 'abs(vNose)')
  .replace('vec3(.98,.98,1.)*3.15*n', 'vec3(1.,.95,.84)*3.15*n');
export function updateRoadLenses(data) {
  const V = data.veh;
  const light = V[3].includes('pkd=1.-step(23.5,mod(vS,32.))') ? parked : moving;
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
