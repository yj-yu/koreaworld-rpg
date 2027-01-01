// Build just the city shelter in traffic-meta.json. Run from the project root:
// node scripts/patches/bus-shelter-real-text.mjs [--check]
// The clear screens, panel rails, bench end caps, bus roundel and BIS are based on
// https://english.seoul.go.kr/heated-bus-stop-benches-across-the-city-to-warm-passengers/
// https://english.seoul.go.kr/service/movement/public-transportation/
// https://commons.wikimedia.org/wiki/File:Seoulstnbuscenter.jpg
// https://commons.wikimedia.org/wiki/File:Seoul_bus_stop.jpg
// Estimated shared design, not a survey of each stop. No photos, company marks,
// ads, invented routes, arrival times or pretend type. bus-boards.js draws OSM labels.
import fs from 'node:fs';

const path = 'public/data/traffic-meta.json';
const before = fs.readFileSync(path, 'utf8'), data = JSON.parse(before);
data.shelterPal = [
  [.032, .041, .052], [.52, .56, .59], [.16, .27, .30], [.08, .094, .11],
  [.016, .047, .103], [.9, .91, .9], [1, .87, .7], [.008, .012, .018],
  [.59, .61, .58], [.025, .24, .49],
];
const parts = data.shelterSpecs = [];
// width, height, depth, local x, y, z, material slot, shader kind. -Z faces the road.
const box = (w, h, d, x, y, z, c = 0, k = 0) => parts.push([w, h, d, x, y, z, c, k]);
const columns = [-3.55, -1.2, 1.2, 3.55];
data.roofRibs = [
  [-3.905, .08, .196, 2.65, 1], [3.905, .08, .196, 2.65, 1],
  ...columns.map(x => [x, .114, .082, 2.58, 0]),
];
for (const x of columns) {
  box(.12, 3.08, .11, x, 1.09, .68);
  if (Math.abs(x) > 3) box(.056, 2.55, .119, x, 1.31, .68, 1);
  box(.125, .182, .297, x, 2.478, .59);
  box(.15, .34, .144, x, .06, .68);
}
// Rolled metal cap and recessed dark face. Keep name strip aligned with bus-boards.js.
box(7.9, .24, .086, 0, 2.64, -1.084, 4);
box(7.9, .022, .094, 0, 2.759, -1.084, 1);
box(7.9, .014, .094, 0, 2.519, -1.084, 1);
box(7.9, .023, .01, 0, 2.734, -1.13, 9);
box(3.2, .175, .022, 0, 2.64, -1.138, 5, 4);
box(7.9, .18, .05, 0, 2.7, .85);
box(7.15, .052, .065, 0, .204, .68);
box(7.15, .055, .065, 0, 2.348, .68);
box(.075, 3.01, .07, 3.55, 1.105, -.42);
for (const y of [.204, 2.348]) box(.065, .055, 1.08, 3.55, y, .12);
for (const [z, y] of [[-.49, 2.54], [.23, 2.577]]) {
  box(7.09, .04, .142, 0, y + .024, z);
  box(6.99, .014, .088, 0, y, z, 6, 2);
}

// Upright light box on the left. The illustration has no lettering.
box(.18, .61, 1.16, -3.68, -.145, .06);
box(.2, 2.08, 1.32, -3.68, 1.2, .06);
for (const z of [-.59, .71]) box(.21, 2.04, .03, -3.68, 1.2, z, 1);
box(.12, .42, .12, -3.68, 2.44, -.36);
box(.213, 1.827, 1.147, -3.68, 1.22, .06, 3);
box(.224, 1.78, 1.1, -3.68, 1.22, .06, 5, 5);

// Low, continuous bench with an enamel top, dark end caps and inset metal trim.
// Preserve the original .493 m seat and clear space to the boarding queue.
for (const x of [-1.17, 1.77]) {
  box(.16, .861, .255, x, -.019, .37);
  box(.215, .071, .298, x, .011, .37, 3);
}
box(3.4, .087, .377, .3, .44, .37);
box(3.245, .015, .39, .3, .475, .37, 1);
box(3.197, .016, .388, .3, .485, .37, 8, 7);
for (const x of [-1.358, 1.958]) box(.084, .058, .391, x, .464, .37, 3);
box(3.06, .012, .012, .3, .409, .182, 1);

// The hanging BIS has text on both faces at z = -.42 +/- .086.
box(1.84, .52, .14, .6, 2.16, -.42);
box(1.84, .018, .148, .6, 2.423, -.42, 3);
box(1.72, .42, .16, .6, 2.15, -.42, 7, 3);
for (const x of [-.05, 1.25]) box(.042, .26, .042, x, 2.54, -.42, 1);

// The pole is 110 mm across at its widest. Both faces must sit outside it
// and stay inside the +/- 65 mm envelope used by bus-stop-placement.js.
box(.13, .26, .13, 4.65, .03, -.45);
box(.572, .572, .124, 4.65, 2.971, -.45, 4, 6);
box(.604, 1.18, .116, 4.65, 1.99, -.45);
box(.543, 1.064, .124, 4.65, 1.99, -.45, 4, 8);

// Draw the transparent sheets last, after every depth-writing solid in this
// instance. Otherwise the nearest sheet can hide the seat when seen from behind.
box(7.1, 2.1, .024, 0, 1.28, .68, 2, 1);
box(.024, 2.1, 1.04, 3.55, 1.28, .12, 2, 1);

// Pack the readable source offline. No runtime shader assembly per stop.
const shader = (chunk, glsl) => '#include <' + chunk + '>\n' + glsl.trim().replace(/\s+/g, ' ').replace(/\s*([{}();,:=+*/<>-])\s*/g, '$1');
data.shelterVert = [
  shader('common', 'attribute float aKind; varying float vKind; varying vec2 vBisUv; varying vec4 vStop;'),
  shader('begin_vertex', 'vKind=aKind; vBisUv=uv; vStop=vec4(position,abs(normal.z));'),
];
data.shelterFrag = [
  shader('common', `
    uniform float uGlow;
    varying float vKind;
    varying vec2 vBisUv;
    varying vec4 vStop;
    float isKind(float k){ return 1.-step(.5,abs(vKind-k)); }
    float rect(vec2 uv, vec2 r){return 1.-smoothstep(-.004,.004,max(abs(uv.x)-r.x,abs(uv.y)-r.y));}
  `),
  shader('roughnessmap_fragment', `
    roughnessFactor=mix(roughnessFactor,.13,isKind(1.)+isKind(3.)+isKind(5.));
  `),
  shader('metalnessmap_fragment', `
    metalnessFactor*=1.-.91*step(.5,vKind);
  `),
  shader('emissivemap_fragment', `
    float under=1.-smoothstep(3.2,4.,abs(vStop.x));
    float lift=under*(.18+.46*smoothstep(.35,2.62,vStop.y));
    float lit=isKind(2.)*2.6+isKind(3.)*.38+isKind(4.)*.45+isKind(5.)*.74+isKind(6.)*.42+isKind(8.)*.33;
    totalEmissiveRadiance+=diffuseColor.rgb*(lit+lift*vec3(1.,.84,.69))*uGlow;
  `),
  shader('color_fragment', `
    vec2 u=vBisUv;
    if(vKind<.5){
      float contact=smoothstep(-.03,.45,vStop.y);
      diffuseColor.rgb*=(.53+.47*contact)*(.68+.32*smoothstep(.0,.042,min(min(u.x,1.-u.x),min(u.y,1.-u.y))));
    }else if(vKind<1.5){
      float glancing=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));
      float up=smoothstep(.2,2.34,vStop.y);
      float frit=1.-smoothstep(.007,.015,abs(abs(vStop.y-1.34)-.026));
      float seam=(1.-smoothstep(.002,.004,abs(u.x-.5)))*step(.9,vStop.w);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.71,.8,.83),.43*up+.51*frit);
      diffuseColor.a=.105+.38*glancing*glancing+.35*frit+.12*seam;
    }else if(isKind(3.)>.5){
      float row=fract((.75-u.y)/.24);
      vec3 led=mix(vec3(.005,.009,.015),vec3(.033,.05,.065),step(.924,row));
      if(u.y>.77)led=mix(vec3(.009,.058,.12),vec3(.011,.148,.215),smoothstep(.77,1.,u.y));
      diffuseColor.rgb=led*(.86+.14*rect(fract(u*vec2(84.,21.))-.5,vec2(.37)));
    }else if(isKind(4.)>.5){
      diffuseColor.rgb=vec3(.013,.051,.114);
      if(u.x<.125){
        vec2 p=vec2((u.x-.0625)*18.,u.y-.5);
        float bus=rect(p,vec2(.284,.303))-rect(p-vec2(0.,.084),vec2(.231,.114));
        diffuseColor.rgb=mix(vec3(.013,.195,.429),vec3(.86,.94,1.),bus);
      }
    }else if(isKind(5.)>.5){
      vec2 p=vec2((u.x-.59)*.62,u.y-.631);
      vec3 sky=mix(vec3(1.,.55,.275),vec3(.011,.071,.216),smoothstep(.37,1.,u.y));
      sky=mix(sky,vec3(1.,.849,.569),1.-smoothstep(.066,.069,length(p)));
      float ridge=.42-.19*abs(u.x-.35)+.016*sin(18.*u.x);
      vec3 c=mix(vec3(.068,.204,.267),sky,smoothstep(ridge-.004,ridge,u.y));
      if(u.y<.31+.04*sin(6.*u.x+.5))c=vec3(.013,.069,.154);
      if(u.y<.246)c=mix(vec3(.013,.087,.19),vec3(.29,.439,.47),u.y*3.9);
      vec2 t=u-vec2(.35,.525);
      float tower=max(rect(t,vec2(.008,.114)),max(rect(t-vec2(0.,.065),vec2(.024,.017)),rect(t-vec2(0.,.14),vec2(.003,.051))));
      diffuseColor.rgb=mix(c,vec3(.033,.07,.115),tower);
    }else if(isKind(6.)>.5&&vStop.w>.9){
      vec2 p=vec2(u.y-.5,.5-u.x);
      float r=length(p);
      vec3 c=mix(vec3(.005,.106,.483),vec3(.035,.04,.053),smoothstep(.435,.446,r));
      vec2 a=vec2(abs(p.x),p.y);
      float bus=rect(p,vec2(.202,.222))-rect(p-vec2(0.,.033),vec2(.166,.102))-rect(p-vec2(0.,.178),vec2(.125,.014));
      bus+=rect(a-vec2(.137,-.246),vec2(.039,.028))-rect(a-vec2(.132,-.143),vec2(.031,.021));
      diffuseColor.rgb=mix(c,vec3(.88,.94,1.),clamp(bus,0.,1.));
    }else if(isKind(7.)>.5){
      diffuseColor.rgb*=.74+.26*smoothstep(.01,.17,min(u.y,1.-u.y));
    }else if(isKind(8.)>.5){
      float trim=step(.72,u.y)+step(u.y,.034);
      diffuseColor.rgb=mix(vec3(.014,.022,.032),vec3(.014,.103,.225),trim);
    }
  `),
];
const result = JSON.stringify(data);
if (process.argv.includes('--check')) {
  if (result !== before) throw new Error('Rebuild the bus shelter with node scripts/patches/bus-shelter-real-text.mjs');
} else if (result !== before) fs.writeFileSync(path, result);
