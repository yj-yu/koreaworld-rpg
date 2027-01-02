import { BufferAttribute, CanvasTexture, BufferGeometry, Color, Vector2, Mesh, MeshStandardMaterial, ShaderMaterial, DoubleSide, AdditiveBlending } from './three-ns.js';
import { officeBox, officeInterior, useRooms } from './window-interior.js';
import { seoulHour } from './session-time.js';

// Keep the same uniform objects when the landmark materials arrive.
import { STRIPS, softenHighlights, facade, officeNight, roadDepth, wetFrontage, streetLight, streetIrradiance, tracePass, windowRates, eveningFill } from './street-surfaces.js';
export { STRIPS, softenHighlights, facade, officeNight, roadDepth, wetFrontage, streetLight, streetIrradiance, tracePass, windowRates, eveningFill };

// World-space Korean granite ashlar masonry (장대석/화강석) + mortar normal/roughness relief + base weathering AO (0 extra textures, 0 extra DC)
function installLandmarkStoneAshlar(mat, S) {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', S.vCommon)
      .replace('#include <project_vertex>', S.vProj);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', S.fCommon)
      .replace('#include <color_fragment>', S.fColor)
      .replace('#include <roughnessmap_fragment>', S.fRough)
      .replace('#include <normal_fragment_maps>', S.fNorm);
  };
  mat.customProgramCacheKey = () => 'seoul-landmark-granite-ashlar-v1';
  mat.clone = function () {
    const c = Object.getPrototypeOf(this).clone.call(this);
    c.onBeforeCompile = this.onBeforeCompile;
    c.customProgramCacheKey = this.customProgramCacheKey;
    return c;
  };
}

export function landmarkMaterials(buckets, { matCfg, ashlar }, glassTex) {
  const out = {};
  for (const k of buckets) {
    const [em, ei, roughness, metalness, ns, env] = matCfg[k];
    const o = { vertexColors: true, roughness, metalness };
    if (em != null) { o.emissive = new Color(em); o.emissiveIntensity = ei; }
    if (ns != null) o.normalScale = new Vector2(ns, ns);
    if (env != null) o.envMapIntensity = env;
    if (k === 'glass') [o.map, o.emissiveMap] = glassTex;
    if (k === 'metal') o.roughness = Math.max(.42, roughness);
    out[k] = new MeshStandardMaterial(o);
    if (k === 'glass' || k === 'metal') prepareLandmarkMaterial(out[k], k === 'glass');
  }
  out.glass.onBeforeCompile = officeGlazing;
  installLandmarkStoneAshlar(out.stone, ashlar);
  return out;
}

// Keep the district lighting and haze on the same material as vertex colors.
export function skylineMaterial(skyline) {
  const farMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.25 });
  prepareLandmarkMaterial(farMat);
  if (skyline) {
    const shade = farMat.onBeforeCompile;
    farMat.defines.USE_UV = '';
    farMat.onBeforeCompile = shader => {
      shade(shader);
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', skyline.lights);
      if (skyline.haze) shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', skyline.haze);
    };
  }
  return farMat;
}

// These lamps and facade ribs follow the same live elevations at both
// detail levels. Store the permanent anchor index, never a local draw slot.
export function roofLights(trim, fars, sources, anchors, gain) {
  const pos = [], axis = [], uv = [], rgb = [], ix = [];
  for (const [i, e] of fars.entries()) {
    const lines = trim.lines[e.id];
    if (!lines) continue;
    sources.push(e);
    for (const [x, y, z, X, Y, Z, c, r] of lines) {
      const k = pos.length / 3;
      ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
      for (let j = 0; j < 4; j++) {
        const end = j === 1 || j === 2;
        pos.push(end ? X : x, end ? Y : y, end ? Z : z);
        axis.push(X - x, Y - y, Z - z);
        uv.push(j < 2 ? -r : r, i * 2 + Number(end));
        rgb.push(c >> 16, c >> 8 & 255, c & 255);
      }
    }
  }
  const g = new BufferGeometry();
  for (const [key, a] of Object.entries({ position: pos, normal: axis, uv, color: rgb }))
    g.setAttribute(key, new BufferAttribute(new Float32Array(a), key === 'uv' ? 2 : 3));
  g.setIndex(ix);
  const mat = new ShaderMaterial({
    vertexShader: trim.v, fragmentShader: trim.f, vertexColors: true,
    uniforms: { anchors: { value: anchors }, gain: { value: gain } },
    side: DoubleSide, forceSinglePass: true, transparent: true, depthWrite: false, blending: AdditiveBlending,
  });
  return Object.assign(new Mesh(g, mat), {
    name: 'lm-roof-lights', visible: false, frustumCulled: false, renderOrder: 2, raycast() {},
  });
}

// The modelled Gangnam blocks take the same evening light as the generated walls next to them (eveningBounce in wall.5.1.glsl):
// cool sky glow all the way up, warm lamp light near the pavement. Lit rooms and signs are brighter and stay as they are.
const EVENING = new Set(['Masonry', 'Sky glazing', 'Window frames', 'Recessed lights']);
export function eveningWall(m) {
  if (!EVENING.has(m.name)) return;
  const change = m.onBeforeCompile, hook = '#include <emissivemap_fragment>', head = '#include <common>';
  m.onBeforeCompile = function (shader, renderer) {
    // The part's own changes to the emission go first.
    shader.fragmentShader = shader.fragmentShader.replace(hook, hook + '\n#include <evening>');
    change.call(this, shader, renderer);
    shader.uniforms.uFacadeFill = eveningFill;
    shader.fragmentShader = shader.fragmentShader.replace(head, head + '\nuniform float uFacadeFill;').replace('#include <evening>', /* glsl */ `
if (uFacadeFill > 0.) {
  vec3 facing = normalize((vec4(vNormal,0.)*viewMatrix).xyz);
  // Metres above the pavement at the station.
  float up = cameraPosition.y-(vec4(vViewPosition,0.)*viewMatrix).y-26.6;
  // Lamps reach the lower storeys, the glow of the sky all of them. These parts already take the hemisphere light, so a little over
  // half of what the generated walls get shows the edges (matched by eye, not measured).
  vec3 air = vec3(1.13,1.31,1.66)+vec3(1.43,1.03,.6)*exp(-max(up,0.)*.07);
  totalEmissiveRadiance = max(totalEmissiveRadiance,uFacadeFill*air*(.52+1.5*diffuseColor.rgb)*(.95+.4*dot(facing.xz,vec2(-.85,.52))));
}
`);
  };
  m.customProgramCacheKey = () => 'evening' + change;
}

// Youngpoong's two existing batches share a compact UV layout. Pane UVs
// occupy 0..128/255, atrium 156..184/255, metal 192/255 and granite 1.
// Filter the dark reveal and head shadow down to the pane's pixel size.
function punchedWindows(shader) {
  softenHighlights(shader, 'stone');
  const hook = '#include <emissivemap_fragment>';
  shader.fragmentShader = shader.fragmentShader.replace(hook, hook + /* glsl */ `
  vec2 pane = vUv * vec2(255./128.,1.);
  vec2 fw = max(fwidth(pane),vec2(.002));
  if (vUv.x < .6) {
    vec2 edge = .5-abs(pane-.5);
    vec2 coverage = smoothstep(vec2(.053)-fw*.5,vec2(.053)+fw*.5,edge);
    float frame = mix(coverage.x*coverage.y,.80,smoothstep(.26,.85,max(fw.x,fw.y)));
    float recess = frame*(1.-.47*smoothstep(.74,.96,pane.y));
    diffuseColor.rgb *= .19+.81*recess;
    totalEmissiveRadiance *= recess;
    roughnessFactor = mix(.51,.27,frame);
    metalnessFactor = .02;
  } else if (vUv.x < .74) {
    // The blue curtain wall uses vertical metres, independent of the sloping cap.
    vec2 grid=vec2((vUv.x*255.-156.)*(5./28.),vUv.y*(255./36.));
    vec2 px=max(fwidth(grid),vec2(.001));
    vec2 bar=clamp((vec2(.035,.023)+.5*px-abs(fract(grid+.5)-.5))/px,0.,1.)
             *min(vec2(.07,.046)/px,vec2(1.));
    float mullion=max(bar.x,bar.y);
    diffuseColor.rgb*=1.-.83*mullion;
    roughnessFactor=mix(.245,.49,mullion);
    metalnessFactor=mix(.025,.47,mullion);
  } else if (vUv.x < .9) {
    roughnessFactor = .45;
    metalnessFactor = .58;
  } else {
    // Estimated street bounce on the stone, in linear colour.
    totalEmissiveRadiance += diffuseColor.rgb*.026;
  }`);
}

// Give every upright rectangular pane its own metres: distance from the left
// and the sill, width and height. Width also carries a 0..31 room number.
export function measurePanes(mesh) {
  const g = mesh.geometry, p = g.attributes.position, n = g.attributes.normal, ix = g.index;
  if (!ix || g.attributes.aPane) return;
  const out = new Float32Array(p.count * 4), m = mesh.matrixWorld.elements;
  const along = (k, r) => m[r] * p.getX(k) + m[4 + r] * p.getY(k) + m[8 + r] * p.getZ(k);
  // Panes that share a corner cannot hold two measurements, so they keep none.
  const uses = new Uint8Array(p.count), panes = [];
  for (let i = 0; i < ix.count;) {
    const v = [...new Set([0, 1, 2, 3, 4, 5].map(k => ix.getX(Math.min(i + k, ix.count - 1))))];
    if (v.length === 4) panes.push(v); else v.length = 3;
    for (const k of v) uses[k]++;
    i += v.length === 4 ? 6 : 3;
  }
  let id = 0;
  for (const v of panes) {
    const a = v[0];
    const [nx, ny, nz] = [n.getX(a), n.getY(a), n.getZ(a)];
    const wx = m[0] * nx + m[4] * ny + m[8] * nz, wz = m[2] * nx + m[6] * ny + m[10] * nz, l = Math.hypot(wx, wz);
    const s = v.map(k => (along(k, 0) * wz - along(k, 2) * wx) / l), t = v.map(k => along(k, 1));
    const s0 = Math.min(...s), t0 = Math.min(...t), w = Math.round((Math.max(...s) - s0) * 100) / 100, h = Math.max(...t) - t0;
    if (!(w > .2 && w < 99) || v.some((k, j) => uses[k] > 1 || Math.min(s[j] - s0, s0 + w - s[j]) > .03 || Math.min(t[j] - t0, t0 + h - t[j]) > .03)) continue;
    id = id * 13 + 7 & 31;
    v.forEach((k, j) => out.set([s[j] - s0, t[j] - t0, w + id * 100, h], k * 4));
  }
  g.setAttribute('aPane', new BufferAttribute(out, 4));
}

// Project the view ray onto the opposite side of the two main streets.
// Elevations come from the shipped blocks. The setback is estimated at 33 m
// from the street centre. Fade at side alleys and beyond the baked frontage.
function streetGlazing(shader, frontage, id) {
  shader.uniforms.uTrace = tracePass;
  shader.uniforms.uCrossingAtlas = { value: id === 'gangnam-crossing' };
  // Its billboards are painted over the clear office on this one sheet.
  shader.uniforms.uCityAtlas = { value: id === 'gangnam-city' };
  shader.uniforms.uFrontage = { value: frontage };
  shader.uniforms.uRates = windowRates;
  const strips = new Float32Array(14); strips.set(STRIPS[id?.slice(8)] || []);
  shader.uniforms.uStrips = { value: strips };
  // Night strips on the sheet in pixels: spacing, left, top, width. Their height follows the spacing.
  shader.uniforms.uStrip = { value: id === 'gangnam-avenue' ? [512, 4, 520, 504] : [144, 2, 448, 140] };
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
    '#include <common>\n#define STREET_GLASS\nuniform sampler2D uFrontage;\nuniform float uTrace;\nuniform bool uCrossingAtlas,uCityAtlas;\nuniform vec4 uRates,uStrip;\nuniform vec2 uStrips[7];\n' + officeNight + officeInterior);
  // Bright lines in the baked skyline are coarser than the panel grid.
  // Sample a wider cone only for those highlights at close range. Use
  // the original map for dark mullions and the normal distant mip chain.
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec4 aPane;\nvarying vec4 vPane;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPane = aPane;');
  const mapChunk = '#include <map_fragment>';
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vPane;')
    .replace(mapChunk, mapChunk + /* glsl */ `
float solid = 0., plain = 0., slit = 0., indoor = 0., room = floor(vPane.z*.01);
float desks = 1.;
vec3 inside = vec3(0.), lamplit = vec3(0.);
#ifdef USE_MAP
  vec2 px = fwidth(vMapUv)*vec2(textureSize(map,0));
  float nearGlass = 1.-smoothstep(.9,2.,length(px));
  vec3 broad = textureLod(map,vMapUv,1.8).rgb;
  float sheen = smoothstep(.055,.21,max(sampledDiffuseColor.g,broad.g));
  diffuseColor.rgb = mix(diffuseColor.rgb,diffuse*broad,.86*nearGlass*sheen);
  // One painted tower elevation is reused on windows of every size. Where a
  // texel covers over 5 cm, or a whole tower shrinks into a narrow window,
  // keep only its broad tone. The modelled mullions carry the detail.
  vec2 size = vec2(vPane.z-room*100.,vPane.w);
  vec2 metre = max(fwidth(vPane.xy),vec2(.0004));
  slit = step(.2,size.x)*step(size.x,1.305)*step(.5,size.y);
  plain = max(slit,step(.2,size.x)*nearGlass*smoothstep(.05,.11,max(metre.x/max(px.x,.0001),metre.y/max(px.y,.0001))));
  // Tower strips have a skyline painted into their lower half, which blurs into
  // stains. Take the tone from the clear sky above it. The street reflection
  // below adds the real buildings.
  vec2 clean = vec2(vMapUv.x,mix(vMapUv.y,.045+.1*vMapUv.y,step(vMapUv.y,.53)));
  diffuseColor.rgb = mix(diffuseColor.rgb,diffuse*textureLod(map,clean,mix(4.,6.,slit)).rgb,plain);
  if (slit > .5) {
    // Estimated 14 cm reveal, 4.5 cm aluminium frame and transoms, traced
    // from the face of the wall to the glass behind it.
    vec3 out3 = normalize((vec4(vNormal,0.)*viewMatrix).xyz);
    vec3 look = normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);
    vec2 slope = vec2(dot(look.xz,vec2(out3.z,-out3.x)),look.y)/max(.16,dot(look,out3));
    vec2 back = vPane.xy-slope*.14;
    vec2 inside = min(back,size-back);
    vec2 open = smoothstep(-metre,metre,inside);
    float clear = open.x*open.y;
    float rows = max(1.,floor(size.y/1.9+.5)), pitch = size.y/rows;
    float bar = abs(fract(back.y/pitch+.5)-.5)*pitch;
    vec2 rim = smoothstep(vec2(.045)-metre*.5,vec2(.045)+metre*.5,inside);
    float glass = rim.x*rim.y*smoothstep(.022-metre.y*.5,.022+metre.y*.5,bar);
    glass = mix(glass,.86,smoothstep(.05,.2,max(metre.x,metre.y)));
    solid = 1.-glass*clear;
    // The head shades the top of the pane. The soffit is darkest, the sill lightest.
    diffuseColor.rgb *= mix(.55,1.,smoothstep(.0,.3,inside.y+step(back.y,size.y*.5)));
    vec3 lining = vec3(.115,.112,.108)*(inside.y<inside.x ? (back.y<0. ? 1.5 : .35) : .75);
    diffuseColor.rgb = mix(diffuseColor.rgb,mix(lining,vec3(.075,.078,.082),clear),solid);
  }
  #ifdef USE_EMISSIVEMAP
  // The lower left of every sheet holds the rooms twice: hazy with a painted
  // reflection for the day, and clear for the night, where the emissive UV
  // points. Always show the clear one and leave the reflecting to the street.
  vec2 lit = vEmissiveMapUv;
  indoor = step(.626,vMapUv.y)*step(vMapUv.x,.499)*step(.626,lit.y)*step(lit.x,.499)*(1.-slit);
  if (uCrossingAtlas) indoor *= step(.751,vMapUv.y)*step(.124,abs(vMapUv.x-.25));
  if (indoor > .5) {
    if (uCityAtlas && lit.y < .75) lit = vec2(.25+lit.x*.5,lit.y+.25);
    // Turn the room around in every other bay, so neighbours differ.
    float bay = step(.2,size.x);
    float twin = lit.y<.75 ? .75 : lit.x>.376 ? .875 : .5;
    if (bay*mod(room,2.)>.5) lit.x = twin-lit.x;
    lamplit = texture2D(map,lit).rgb;
    inside = lamplit*(.3+lamplit*1.9);
    #ifdef ROOM_LAYER
    if(uTrace>1.5){
      vec4 roomView=furnishedRoom(vViewPosition);
      inside=mix(inside,roomView.rgb*vec3(.27,.29,.31),roomView.a);
      lamplit=mix(lamplit,roomView.rgb*.53,roomView.a);
    }
    #endif
    // Roller blinds behind a third of the office sashes (estimate). The
    // sash width follows the frames that hero-signs.js puts on bare windows.
    desks = vMapUv.y < .75 ? 1. : step(.876,vMapUv.y)*step(vMapUv.x,.124);
    float sash = size.x/max(2.,floor(size.x/1.7+.5));
    float pull = fract((room*5.+floor(vPane.x/sash))*.618+.13);
    float hem = vPane.y-size.y*(.12+.75*fract(pull*7.3));
    float cloth = desks*bay*step(pull,.36)*smoothstep(-metre.y,metre.y,hem);
    float slat = .94+.06*cos(vPane.y*125.)*(1.-smoothstep(.008,.025,metre.y));
    inside = mix(inside,vec3(.31,.295,.265)*slat*(1.-.45*(1.-smoothstep(.02,.035+metre.y,hem))),cloth);
    lamplit = mix(lamplit,vec3(.3,.25,.18)*slat,cloth);
    diffuseColor.rgb = inside;
  }
  #endif
#endif
`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + /* glsl */ `
#ifdef USE_EMISSIVEMAP
  // Which rooms are lit follows the hour. Tenants, floors and lamp colours are estimates.
  float shops = 1.-step(.5,desks);
  if (indoor > .5) totalEmissiveRadiance = emissive*lamplit*mix(.05,1.,step(fract(room*.618+.21),mix(uRates.z*1.1,uRates.w,shops)));
  if (slit > .5) {
    // One light setting for one narrow window, two in five occupied.
    float lamp = fract(room*.618);
    totalEmissiveRadiance = emissive*step(lamp,uRates.z*.8)*mix(vec3(.62,.47,.3),vec3(.5,.55,.58),step(.4,fract(lamp*7.)))*(1.-solid)
      *(.5+.6*fract(vPane.y/3.4));
  }
  // Tower strips are painted with one fixed evening. Keep their window grid
  // and decide every window here: whole tenants per floor, a few stragglers.
  vec2 night = vEmissiveMapUv*1024.-uStrip.yz;
  float strip = floor(night.x/uStrip.x);
  vec2 grid = strip>=0. && strip<7. ? uStrips[int(strip)] : vec2(0.);
  vec2 cells = vec2((night.x-strip*uStrip.x)/uStrip.w,night.y/(uStrip.x>200. ? 240. : 184.))*grid;
  vec2 soft = max(fwidth(vEmissiveMapUv)*1024./vec2(uStrip.w,uStrip.x>200. ? 240. : 184.)*grid,vec2(.001));
  bool onStrip = indoor+slit < .5 && grid.x > .5 && cells.x > -.2 && cells.y > -.2 &&
                 cells.x < grid.x+.2 && cells.y < grid.y+.2;
  if (onStrip) {
    vec2 cell = clamp(floor(cells),vec2(0.),grid-1.), in1 = cells-cell;
    vec3 facingOut = normalize((vec4(vNormal,0.)*viewMatrix).xyz);
    float who = strip*7.+room*3.+floor(atan(facingOut.z,facingOut.x)*.6366+.3);
    totalEmissiveRadiance = emissive*officeNight(cell,in1,soft,who,uRates.z);
  }
#endif
`);
  coatedGlazing(shader);
  streetLight(shader);
}

// Estimated slab size and runoff on vertical masonry. Retain authored colours.
function panelFinish(shader) {
  const hook='#include <color_fragment>', head='#include <common>', start='#include <begin_vertex>';
  shader.vertexShader=shader.vertexShader.replace(head,head+'\nattribute float aSoil;\nvarying float vSoil;').replace(start,start+'\nvSoil=aSoil;');
  shader.fragmentShader=shader.fragmentShader.replace(head,head+'\nvarying float vSoil;').replace(hook,hook+/* glsl */ `
  {
    vec3 point=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    vec3 axis=normalize((vec4(vNormal,0.)*viewMatrix).xyz);
    vec2 wall=vec2(dot(point.xz,vec2(-axis.z,axis.x)),point.y);
    vec2 sheet=wall/vec2(1.32,.82);
    vec2 pixel=max(vec2(.0001),fwidth(wall));
    float resolve=1.-smoothstep(.085,.29,max(pixel.x,pixel.y));
    if(abs(axis.y)<.16 && resolve>.001){
#ifdef USE_MAP
      // The painted joints blur into wide black bands up close. Keep the
      // stone tone there and let the measured joints below draw the edges.
      vec2 cell=max(fwidth(vMapUv)*vec2(textureSize(map,0)),vec2(.0001));
      float coarse=smoothstep(.018,.04,max(pixel.x,pixel.y)/max(cell.x,cell.y));
      // The cap keeps paler atlas neighbours from bleeding into the tone.
      vec3 tone=min(textureLod(map,vMapUv,4.).rgb,max(sampledDiffuseColor.rgb,textureLod(map,vMapUv,2.).rgb)*1.1);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuse*tone,resolve*coarse*.9);
#endif
      vec2 place=(fract(sheet)-.5)*vec2(1.32,.82);
      vec2 joint=vec2(.66,.41)-abs(place);
      vec2 gap=1.-smoothstep(vec2(.001),pixel+.012,joint);
      gap*=min(vec2(1.),.018/pixel);
      // A 9 mm eased edge catches the sky above each joint and shades below it.
      vec2 ease=(1.-smoothstep(pixel*.5+.008,pixel+.021,joint))*min(vec2(1.),.02/pixel);
      float lot=fract(sin(dot(floor(sheet),vec2(.93,2.54)))*917.14);
      float batch=fract(sin(dot(floor(sheet),vec2(3.17,.71)))*411.7);
      float grain=sin(wall.x*3.1+4.*lot)*sin(wall.y*4.7+6.*batch);
      float drift=sin(wall.x*17.+.47*sin(wall.x*10.+wall.y*.68));
      float stain=smoothstep(.41,1.,drift)*pow(fract(sheet.y),3.);
      // Dark and coloured cladding shows its batches more than pale stone.
      float deep=1.-smoothstep(.05,.42,dot(diffuseColor.rgb,vec3(.3,.59,.11)));
      diffuseColor.rgb*=1.+resolve*((.24+.3*deep)*(lot-.5)+.05*grain-.5*max(gap.x,gap.y)-.14*stain
        +.22*ease.y*sign(-place.y)*(1.-gap.y)+.09*ease.x*(1.-gap.x));
      // Rain runs start under a joint and thin out over two or three panels.
      // One 19 cm strip in six carries one (estimate). Dust leaves a pale rim
      // on dark cladding and a grey line on stone.
      float strip=wall.x/.19+.1*sin(wall.y*1.7), lane=mod(floor(strip),512.);
      float course=(sheet.y+floor(3.*fract(lane*.618)))/3., drop=fract(course);
      float pick=fract(sin(lane*12.9+floor(course)*78.2)*437.58);
      float run=step(.84,pick)*(1.-smoothstep(.08,.46,abs(fract(strip)-.5)))*smoothstep(.0,.75,drop)*(1.-smoothstep(.97,1.,drop));
      diffuseColor.rgb*=1.-resolve*run*mix(vec3(.2,.21,.23),vec3(-.16,-.2,-.24),deep);
      // Uneven weathering, metres wide.
      float cloudy=sin(wall.x*.61+1.7*sin(wall.y*.37))*sin(wall.y*.53+1.3*sin(wall.x*.29));
      diffuseColor.rgb*=1.+resolve*.09*cloudy;
      diffuseColor.rgb*=1.+resolve*(batch-.5)*vec3(.07,.0,-.07);
      // Splashed street dirt in the lowest metre (estimate): grey on pale
      // stone, dusty on dark cladding. aSoil is 100 minus the height above the
      // pavement in metres, and 0 on walls without a measured ground.
      if(vSoil>97.){
        float reach=.52+.13*sin(wall.x*1.9+sin(wall.x*.7)*2.)+.07*sin(wall.x*11.+sin(wall.x*5.3));
        float soil=resolve*exp(-pow(max(0.,100.-vSoil)/reach,1.5));
        diffuseColor.rgb=mix(diffuseColor.rgb*(1.-soil*vec3(.5,.54,.6)),vec3(.13,.115,.095),.34*soil*deep);
      }
    }
  }`);
}

// In the shared 4x4 atlas only tagged MBC windows have negative U.
// The original maps repeat, so caps, distant views and the low tier
// keep using their exact atlas texels and the existing material batch.
export function officeGlazing(shader, renderer) {
  facade(shader);
  shader.uniforms.uTrace = tracePass;
  useRooms(shader, renderer);
  const hook = '#include <emissivemap_fragment>';
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uTrace;\n' + officeInterior)
    .replace(hook, hook + /* glsl */ `
#if defined(USE_MAP) && defined(USE_EMISSIVEMAP)
if (uTrace > 1.5) {
  vec2 grid = (vMapUv + vec2(8.,0.))*4.;
  vec2 pixel = max(fwidth(grid),vec2(.0002));
  float fade = (1.-smoothstep(72.,165.,length(vViewPosition))) *
               (1.-smoothstep(.035,.12,max(pixel.x,pixel.y)));
  if (vMapUv.x < 0. && fade > .001) {
    vec3 eye = normalize(vViewPosition);
    vec3 up = viewMatrix[1].xyz;
    vec3 right = normalize(cross(up,normal));
    float face = clamp(dot(eye,normal),.12,1.);
    vec2 slope = vec2(dot(eye,right),dot(eye,up))/face;
    if (vMapUv.x < -10.) {
      // Lobby wall and three door pairs share one room. Coordinates in
      // metres from the centre door. Account for the projected vestibule.
      bool leaf = vMapUv.x < -18.;
      float east = step(leaf ? 3. : 1.,vMapUv.y);
      float height = mix(5.35,6.96,east);
      vec2 p = vec2((vMapUv.x+14.5)*mix(11.3,11.8,east)+mix(1.75,7.,east),
                    fract(vMapUv.y)*4.*(height+.12)-.12);
      if (leaf) {
        p = vec2((vMapUv.x+19.75)*5.74+3.*(mod(floor(vMapUv.y),3.)-1.),fract(vMapUv.y)*10.96);
        p -= .30*slope;
      }
      float blur = clamp(max(pixel.x,pixel.y)*1.35,.006,.13);
      float floorHit = max(0.,p.y)/max(.001,slope.y);
      float ceilHit = max(0.,height-p.y)/max(.001,-slope.y);
      float depth = min(8.,min(floorHit,ceilHit));
      vec2 rear = p-depth*slope;
      float ceiling = 1.-smoothstep(7.9,8.,ceilHit);
      float floorMask = 1.-smoothstep(7.9,8.,floorHit);
      float panel = abs(fract(rear.x*.4)-.5);
      float edge = smoothstep(.42,.5,panel);
      vec3 tint = mix(vec3(.11,.16,.193),vec3(.51,.37,.22),step(.32,fract(floor(rear.x*.4)*.61)));
      tint *= (.56+.44*smoothstep(.0,3.8,rear.y))*(1.-.77*edge);
      float slab = abs(fract(depth*.4)-.5);
      float lamp = officeBox(vec2(panel,slab),vec2(.39,.033),.28*blur);
      tint = mix(tint,vec3(.43,.39,.33)*(1.-.18*edge)+vec3(2.35,2.25,1.87)*lamp,ceiling);
      tint = mix(tint,vec3(.14,.15,.16)*(.78+.42*panel+.6*lamp),floorMask);
      // MBC's 26 x 7 m Media Ocean. The taller lobby fits the screen.
      // Wall position is estimated. Use original abstract artwork, and
      // reflect a softer version in the floor along the mirrored ray.
      if (east > .5) {
        vec2 uv = vec2(p.x-8.*slope.x-7.,abs(p.y-8.*slope.y)-3.5);
        float screen = officeBox(uv,vec2(13.,3.5),blur+.37*floorMask)*(1.-ceiling);
        float ripple = uv.y+.83*sin(.47*uv.x)+.21*cos(.74*uv.x);
        float veil = smoothstep(-2.4,2.4,ripple+.28*uv.x);
        vec3 ocean = mix(vec3(.012,.12,.53),vec3(.015,.54,.84),veil);
        float foam = 1.-smoothstep(.0,.46+floorMask,abs(ripple-.056*uv.x));
        ocean += vec3(.2,.43,.64)*foam*(.66+.34*sin(.71*uv.x));
        tint = mix(tint,ocean*1.26,screen*(1.-.71*floorMask));
        tint += vec3(.0,.035,.062)*(ceiling+floorMask)*smoothstep(.0,7.,depth);
      }
      vec2 bar = p-4.9*slope;
      float desk = officeBox(vec2(abs(bar.x)-8.4,bar.y-.55),vec2(3.2,.55),blur);
      float rim = officeBox(vec2(abs(bar.x)-8.4,bar.y-1.05),vec2(3.2,.04),blur);
      tint = mix(tint,vec3(.12,.08,.05)+vec3(.88,.74,.45)*rim,desk*smoothstep(4.84,4.98,depth));
      vec2 pier = p-2.7*slope;
      float side = abs(mod(pier.x,6.)-3.);
      float column = (1.-smoothstep(.25,.27+blur,side))*smoothstep(2.65,2.75,depth);
      tint = mix(tint,vec3(.57,.54,.49)*(.87-2.*side)*smoothstep(.0,1.,pier.y),column);
      float through = .34+.66*smoothstep(.18,.8,face);
      totalEmissiveRadiance = mix(totalEmissiveRadiance,emissive*tint*through*.72,fade);
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.025,.061,.085)+tint*through*.23,fade);
      roughnessFactor = mix(roughnessFactor,.16,fade);
    } else {
      // Two 3 m bays share one workspace, with the slab masking the
      // ceiling void. Unlike the atlas the layout continues across tiles.
      vec2 bay = floor(grid), at = fract(grid);
      vec2 suite = floor(vec2(grid.x*.5,grid.y));
      vec3 N = transformDirectionByInverseViewMatrix(vNormal,viewMatrix);
      float level = fract((suite.y+.23)*.38197+N.x*.72+N.z*.39);
      float seed = fract(dot(suite,vec2(.61803,.32971))+.57*level);
      float aa = max(pixel.x*.5,pixel.y*1.4);
      vec2 coord = vec2(fract(grid.x*.5),(at.y-.04)/.71);
      vec3 room = officeInterior(coord,slope*vec2(.65,1.27),seed,aa);
      // A line of recessed luminaires is continuous behind the mullions.
      float lamp = officeBox(vec2(fract(grid.x*.5-.14*slope.x)-.5,
                      coord.y-.28*slope.y-.90),vec2(.42,.012),aa);
      room += vec3(1.36,1.48,1.54)*lamp;
      float pull = fract(dot(bay,vec2(.713,.286))+seed*.22);
      float hem = coord.y-.055*slope.y-.32-.54*fract(7.*pull);
      float shade = step(.69,pull)*smoothstep(-aa,aa,hem);
      float slat = .59+.049*cos(148.*hem)*(1.-smoothstep(.006,.025,aa));
      vec3 fabric = vec3(.84,.92,.95)*slat*smoothstep(-.014,.018,hem);
      room = mix(room,fabric,.89*shade);
      vec2 gap = min(at-vec2(.045,.04),vec2(.966,.75)-at);
      vec2 clear = smoothstep(-pixel,pixel,gap);
      float pane = clear.x*clear.y;
      float edge = smoothstep(0.,.035+aa,min(gap.x,gap.y));
      float trans = 1.-pow(1.-face,4.);
      // Shadow from the recessed gasket on the reveal and the lower rail.
      float shadow = smoothstep(.0,.11+aa,at.y)*(.63+.37*smoothstep(.0,.067+aa,gap.x));
      room *= .58+.42*shadow;
      // Keep neighbouring rooms on the same circuit, with exceptions
      // for cleaners and meetings. The source material drives dusk/dawn.
      float circuit = fract(floor((suite.x+floor(level*2.))*.5)*.382+level*3.3);
      float occupied = step(.53,circuit+.16*(seed-.5));
      float power = (.57+.34*fract(seed*6.57))*(.68+.32*smoothstep(.02,.46,coord.y));
      vec3 lampColor = mix(vec3(.59,.79,1.),vec3(1.,.79,.51),smoothstep(.57,.92,level*.63+seed*.37));
      vec3 glow = room*lampColor*(.018+power*occupied)*trans*(.53+.47*edge);
      totalEmissiveRadiance = mix(totalEmissiveRadiance,emissive*glow*pane,fade);
      vec3 film = vec3(.024,.063,.092)*(.75+.38*pull);
      vec3 daylight = film + room*vec3(.106,.145,.164)*(.4+.6*edge);
      diffuseColor.rgb = mix(diffuseColor.rgb,daylight,fade*pane*trans);
      roughnessFactor = mix(roughnessFactor,.15+.05*pull,fade*pane);
    }
  }
}
#endif
`);
}

// Keep the baked glass and unlit mullions outside the street projection.
// The atlas in gen_a62_jongno_tower.py has 80 rows for the street, then
// ten storeys in 160 rows. Align with the model's 56 curved wall segments.
// Depths behind the glass are estimated. No additional geometry or textures.
function jongnoGlass(shader) {
  facade(shader);
  shader.uniforms.uTrace = tracePass;
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTrace;\n' + officeBox);
  const hook = '#include <emissivemap_fragment>';
  shader.fragmentShader = shader.fragmentShader.replace(hook, hook + /* glsl */ `
#ifdef USE_MAP
{
  float row = (1. - vMapUv.y) * 512.;
  // The last quarter of the top strip holds the paired entrance leaves.
  float door = step(464., row) * step(.751, vMapUv.x);
  float lobby = 1. - step(80., row);
  float nearGlass = (1. - smoothstep(58., 142., length(vViewPosition))) *
                    (1. - step(240., row) + door);
  float floorY = (row - 80.) / 16.;
  float height = mix(3.72, 5.25, max(lobby, door));
  float y = mix(fract(floorY) * height, row * .111 - .74, lobby);
  y -= lobby * step(5.25, y) * 5.25;
  y = mix(y, (row - 464.5) * .105 - 1.4, door);
  float bay = vMapUv.x * mix(56./3., 14., lobby);
  bay = mix(bay, (vMapUv.x - .75) * 8., door);
  vec2 aa = clamp(fwidth(vec2(bay, row * .16)), vec2(.001), vec2(.09));
  if (nearGlass > .001) {
    vec3 eye = normalize(vViewPosition);
    vec3 up = viewMatrix[1].xyz;
    vec3 right = normalize(cross(up, normal));
    float face = clamp(dot(eye, normal), 0., 1.);
    vec2 slope = vec2(dot(-eye, right), dot(-eye, up)) / max(.28, face);
    // A second line of columns behind the glazing, with a soffit and
    // ceiling lights projected at their own depths. Shared across bays.
    vec2 pane = vec2(bay * mix(2.46, 1.54, door), y);
    float floorHit = max(.0, y) / max(.01, -slope.y);
    float ceilingHit = max(.0, height - y) / max(.01, slope.y);
    float depth = min(6.2, min(floorHit, ceilingHit));
    vec2 back = pane + slope * depth;
    float ceiling = 1. - smoothstep(6.12, 6.2, ceilingHit);
    float ground = 1. - smoothstep(6.12, 6.2, floorHit);
    float colX = abs(fract((pane.x + slope.x * 2.45) / 6. + .5) - .5);
    vec2 foot = vec2(fract(back.x / 6. + .5) * 6. - 3., depth - 2.45);
    float contact = 1. - smoothstep(.14, .82, length(foot));
    float column = (1. - smoothstep(.033, .042, colX)) * smoothstep(2.41, 2.5, depth);
    float jamb = abs(fract(back.x / 1.52) - .5);
    float cabinet = smoothstep(.46, .485, jamb);
    float sill = 1. - smoothstep(.77, .82, back.y);
    float soffit = 1. - smoothstep(.47, .5, abs(fract(depth * .83) - .5));
    float tube = (1. - smoothstep(.18, .21, abs(fract(back.x / 3.) - .5))) *
                 (1. - smoothstep(.025, .055, abs(fract(depth / 2.4) - .5))) * ceiling;
    float inside = mix(.37 + .2 * cabinet - .19 * sill, .44 + .13 * soffit, ceiling);
    float tileEdge = max(abs(fract(depth / 1.2) - .5), abs(fract(back.x / 1.2) - .5));
    float paving = .55 - .11 * smoothstep(.476,.5,tileEdge);
    paving *= 1. - .69 * contact;
    paving *= 1. - .48 * smoothstep(5.45, 6.2, depth);
    inside = mix(inside, paving, ground);
    // A raised plinth and a line of recessed doorways in the rear wall.
    float opening = abs(fract(back.x / 5.8) - .5);
    float recess = (1. - smoothstep(.24, .26, opening)) * (1. - smoothstep(2.78, 2.84, back.y));
    inside *= 1. - .64 * recess * (1. - ground);
    float post = (.92 - 8. * colX) * (.46 + .54 * smoothstep(.06, .28, y + 2.45 * slope.y));
    inside = mix(inside, post, column);
    float lightPool = 1. - smoothstep(.0, .56, length(fract(vec2(back.x / 3., depth / 2.4)) - .5));
    inside *= 1. + .36 * lightPool * (1. - column);
    tube *= (1. - column) * mix(.14, 1., max(lobby, door));
    // The glass wraps around a double-height lobby. Project the fit-out
    // in metres, independently of the 2.46 m sash pitch. Fit-out and
    // spacing are estimates. Leave the separate door leaves unobstructed.
    vec3 fit = vec3(0.);
    float furnishing = 0.;
    if (uTrace > 1.5 && lobby > .5 && row < 54.) {
      float blur = clamp(2.5*aa.x+.36*aa.y,.004,.095);
      // Warm slatted wall and a pair of steel lift doors at the rear.
      float unit = abs(mod(back.x,8.61)-4.305);
      float wood = .4+.085*cos(back.x*26.)*(1.-smoothstep(.018,.09,blur));
      float steel = .41+.24*smoothstep(0.,.86,unit);
      vec3 lining = vec3(1.,.67,.42)*wood;
      float lift = (1.-smoothstep(.96,1.+blur,unit))*(1.-smoothstep(2.4,2.45+blur,back.y));
      lining = mix(lining,vec3(.8,.87,.92)*steel*smoothstep(.0,.025+blur,unit),lift);
      lining *= .46+.67*smoothstep(.0,2.6,back.y);
      lining += vec3(1.9,1.69,1.28)*officeBox(vec2(unit,back.y-2.67),vec2(.49,.035),blur);
      float wall = (1.-ground)*(1.-ceiling)*(1.-column);
      fit = lining*wall;
      furnishing = wall;
      // Reception counter with a recessed plinth, worktops and displays.
      vec2 desk = pane+slope*3.65;
      desk.x = mod(desk.x,17.22)-8.61;
      float visible = smoothstep(3.65-blur,3.65+blur,depth)*(1.-column);
      float slab = officeBox(desk-vec2(0.,.54),vec2(2.41,.50),blur);
      float top = officeBox(desk-vec2(0.,1.02),vec2(2.49,.043),blur);
      float strip = officeBox(desk-vec2(0.,.16),vec2(2.34,.022),blur);
      vec2 monitor = vec2(abs(desk.x)-1.02,desk.y-1.28);
      float lcd = max(officeBox(monitor,vec2(.30,.167),blur),officeBox(monitor,vec2(.053,.25),blur));
      vec3 oak = vec3(.48,.27,.14)*(.82+.18*cos(desk.x*57.)*(1.-smoothstep(.013,.06,blur)));
      vec3 counter = mix(oak,vec3(.85,.83,.76),top)+vec3(2.,1.65,1.25)*strip;
      float mask = max(max(slab,top),lcd)*visible;
      fit = mix(fit,mix(counter,vec3(.045,.058,.068),lcd),mask);
      furnishing = mix(furnishing,1.,mask);
      // Security lanes and glass fins closer to the window, in front
      // of the columns. Keep the middle of the lobby clear.
      vec2 lane = pane+slope*1.85;
      lane.x = abs(mod(lane.x,17.22)-8.61)-5.75;
      float postX = abs(fract(lane.x+.5)-.5);
      float gate = officeBox(vec2(postX,lane.y-.49),vec2(.103,.49),blur);
      float rim = officeBox(vec2(postX,lane.y-.95),vec2(.084,.026),blur);
      float fin = officeBox(vec2(postX-.24,lane.y-.55),vec2(.137,.33),blur);
      mask = max(gate,.43*fin)*(1.-smoothstep(2.15,2.2,abs(lane.x)))*smoothstep(1.85-blur,1.85+blur,depth);
      vec3 barrier = vec3(.19,.24,.26)*(.49+5.*postX)+vec3(.23,1.34,.94)*rim;
      fit = mix(fit,barrier,mask);
      furnishing = mix(furnishing,1.,mask);
    }
    // Green frit between office floors, dark rebates, silver edge of
    // each mullion and a narrow shadow cast inside the glazing.
    float band = (1. - smoothstep(1.12, 1.19, y)) * (1. - lobby) * (1. - door);
    float gap = abs(fract(bay + .5) - .5);
    float rail = abs(fract(y * mix(3./3.72, .49, lobby) + .5) - .5);
    float bar = min(gap, rail);
    float blur = max(aa.x, aa.y * .5);
    float trim = 1. - smoothstep(.009, .016 + blur * .66, bar);
    float lip = 1. - smoothstep(.003, .009 + blur, abs(bar - .009));
    float shade = smoothstep(.014, .052 + blur, abs(fract(bay + .5 - .035 * slope.x) - .5));
    float tint = fract(dot(floor(vec2(bay, floorY * (1. - lobby))), vec2(.357, .627)));
    float safety = (1. - smoothstep(.016,.023 + aa.y,abs(y - 1.08))) * door;
    vec3 glass = vec3(.029, .067, .083) * (.77 + .46 * tint);
    glass *= (.3 + 1.5 * inside) * (.57 + .43 * shade);
    glass = glass*(1.-furnishing)+fit*vec3(.142,.195,.207);
    glass = mix(glass, vec3(.086,.163,.13), band);
    glass += vec3(.046,.085,.11) * (1. - face) * (1. - .73 * band);
    glass += vec3(.25,.26,.24) * tube + vec3(.17) * safety;
    vec3 metal = vec3(.008,.014,.016) + vec3(.065,.08,.082) * lip;
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(glass, metal, trim), nearGlass);
    float finish = mix(mix(.149,.37,band), .33, trim);
    roughnessFactor = mix(roughnessFactor, finish, nearGlass);
    vec3 lobbyLight = vec3(1.,.73,.51) * (.022 + inside * inside * .52) + vec3(.84,.78,.64) * tube;
    lobbyLight = lobbyLight*(1.-furnishing)+fit*vec3(.47,.42,.34);
    vec3 lit = mix(totalEmissiveRadiance * (.26 + inside), emissive * lobbyLight, max(lobby, door));
    lit *= (1. - trim * .97) * (1. - .84 * band) * (.61 + .39 * shade);
    totalEmissiveRadiance = mix(totalEmissiveRadiance, lit, nearGlass);
  }
}
#endif`);
}

function coatedGlazing(shader) {
  softenHighlights(shader, 'wall');
  const end = '#include <lights_fragment_end>';
  shader.fragmentShader = shader.fragmentShader.replace(end, end + /* glsl */ `
#if NUM_HEMI_LIGHTS > 0
  #ifndef STREET_GLASS
  reflectedLight.indirectDiffuse += diffuseColor.rgb * hemisphereLights[0].skyColor * .72;
#else
  reflectedLight.indirectDiffuse += diffuseColor.rgb * hemisphereLights[0].skyColor * (.72 - .72 * solid);
{
  vec3 eye = normalize(vViewPosition);
  vec3 sky = hemisphereLights[0].skyColor;
  vec3 ray = transformDirectionByInverseViewMatrix(reflect(-eye, normal), viewMatrix);
  vec3 N = transformDirectionByInverseViewMatrix(normal, viewMatrix);
  vec3 at = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
  // Gangnam station centre (in Seoul metres) and the 0.365 rad street grid.
  at -= vec3(4376.574,26.61,7605.622);
  mat2 streetAxes = mat2(.934124,.356949,-.356949,.934124);
  vec2 p = streetAxes * at.xz, d = streetAxes * ray.xz, n = streetAxes * N.xz;
  float side = abs(n.x) > abs(n.y) ? 0. : 2.;
  if (side > 0.) { p = p.yx; d = d.yx; n = n.yx; }
  float dir = sign(n.x);
  float travel = (33. - p.x * dir) / max(.15,d.x * dir);
  vec2 hit = vec2(p.y,at.y) + vec2(d.y,ray.y) * travel;
  // Use the model's atlas to locate glazing beads and existing blinds.
  // The same sheet can cover a whole floor or just one panel. An extra
  // procedural grid here would double the mullions on curved elevations.
  float facing = clamp(dot(normal,eye),0.,1.);
  float bead = 0.;
  float bend = 0.;
#ifdef USE_MAP
  vec2 texel = 1. / vec2(textureSize(map,0));
  float closeUp = (1.-plain)*(1.-smoothstep(.52,1.35,max(fwidth(vMapUv).x/texel.x,fwidth(vMapUv).y/texel.y)));
  vec2 dx = vec2(texel.x,0.);
  vec2 dy = vec2(0.,texel.y);
  float left = texture2D(map,vMapUv-dx).g;
  float right = texture2D(map,vMapUv+dx).g;
  float below = texture2D(map,vMapUv-dy).g;
  float above = texture2D(map,vMapUv+dy).g;
  float centre = sampledDiffuseColor.g;
  float surround = (left+right+above+below)*.25;
  float detail = clamp((centre-surround)/max(.027,surround),-.65,.6)*closeUp*(1.-indoor);
  bead = max(0.,-detail);
  bend = clamp((right-left)/max(.035,surround),-1.,1.)*closeUp*(1.-indoor);
  reflectedLight.indirectDiffuse *= 1.+min(0.,detail)*.52;
  reflectedLight.directDiffuse *= 1.+min(0.,detail)*.42;
  reflectedLight.indirectSpecular *= 1.-.85*bead;
  // Only project into matching day/night office strips. Posters, shop
  // interiors and slit windows share this material, including corners.
  bool suite = false;
  vec2 coord = vec2(.5);
  float tile = 0.;
#ifdef USE_EMISSIVEMAP
  if (uTrace > 1.5 && onStrip) {
    // Offsets and half-texel insets from the two Blender window packers.
    bool avenue = uStrip.x > 200.;
    vec2 origin = vec2(strip*uStrip.x+uStrip.y, avenue ? 0. : 2.);
    vec2 size = vec2(uStrip.w, avenue ? 512. : 440.);
    float inset = avenue ? .6 : .5;
    vec2 uvRoom=(vMapUv*1024.-origin-inset)/(size-2.*inset);
    suite = all(greaterThanEqual(uvRoom,vec2(-.001))) && all(lessThanEqual(uvRoom,vec2(1.001)));
    uvRoom.y=1.-uvRoom.y;
    coord=uvRoom*grid;
    tile=strip;
  }
#endif
  if (suite) {
    // Small changes in pane angle split reflected edges at the actual seals.
    vec2 bow=fract(coord)-.5;
    float tilt=fract(dot(floor(coord),vec2(.371,.727)))-.5;
    hit+=(bow*vec2(.009,.004)+tilt*vec2(.012,.006))*clamp(travel,0.,80.)*closeUp;
  }
#endif
  // Local curvature changes the reflected ray, never the baked floor lines.
  vec2 film = sin(vec2(p.y*2.26,at.y*1.57)+.22*sin(p.y+at.y));
  hit += (film*.0019+vec2(.006*bend,0.))*clamp(travel,0.,90.);
  float activeSide = smoothstep(.76,.96,abs(n.x)) * smoothstep(.15,.38,d.x * dir);
  float activeBlock = smoothstep(3.,24.,travel) * (1.-smoothstep(90.,120.,abs(p.x)));
  float end = side > 0. ? 304. : 430.;
  float coverage = 1.-smoothstep(end,end+50.,abs(hit.x));
  float band = side + step(dir,0.);
  vec2 uv = vec2(.5 + hit.x/1024., (band+clamp((240.-hit.y*1.5)/256.,.04,.96))*.25);
  // A polished pane still integrates a finite cone. Preserve the actual
  // footprint at grazing angles and filter sub-texel steps in the skyline.
  float spread = clamp(.72 + .008 * travel + .42 * (1.-facing), .8, 1.85);
  vec2 projected = fwidth(uv) * 1024.;
  vec2 footprint = max(projected, vec2(spread,spread*1.35)) / 1024.;
  float opposite = textureGrad(uFrontage,uv,vec2(footprint.x,0.),vec2(0.,footprint.y)).r;
  float energy = step(2.,float(textureSize(uFrontage,0).x)) * activeSide * activeBlock * coverage * smoothstep(.04,.24,sky.g);
  // Keep the street below the horizon dark even between two buildings.
  opposite = mix(.21,opposite,smoothstep(-1.,8.,hit.y));
  float pane = max(indoor,smoothstep(.015,.12,diffuseColor.g));
  // Sun and sky barely reach the room. Daylight only sets how bright it looks.
  reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse,inside*sky*.46,indoor);
  reflectedLight.directDiffuse *= 1.-indoor;
  // Coated towers mirror the street. Clear shop and office panes reflect about
  // a sixth of it head on and most of it at a glancing angle.
  float glance = 1.-facing;
  float fresnel = mix(.69+.30*glance,.2+.75*glance*glance*glance,max(indoor,slit*.6));
  float amount = energy * fresnel * pane * (1.-bead) * (1.-solid);
  reflectedLight.indirectDiffuse *= 1.-amount*.82;
  reflectedLight.directDiffuse *= 1.-amount*.64;
  // Modulate the transmitted office light, leaving the reflected street
  // continuous across adjacent windows and preserving the model's frames.
  float nearPane=1.-smoothstep(52.,143.,length(vViewPosition));
#ifdef USE_MAP
  // Derivatives must be evaluated across the whole quad even if
  // only one of the four pixels falls inside the day strip.
  vec2 roomCoord=coord*vec2(.25,1.);
  vec2 pixel=fwidth(roomCoord);
  vec3 dxWorld=dFdx(at),dyWorld=dFdy(at);
  if (suite) {
    float aa=max(.003,max(pixel.x,pixel.y));
    if(nearPane>.001 && aa<.09){
      vec2 tangent=vec2(N.z,-N.x);
      vec2 extent=vec2(abs(dot(dxWorld.xz,tangent))+abs(dot(dyWorld.xz,tangent)),
                       abs(dxWorld.y)+abs(dyWorld.y));
      vec3 worldEye=transformDirectionByInverseViewMatrix(eye,viewMatrix);
      vec2 slope=vec2(dot(worldEye.xz,tangent),worldEye.y)/max(.23,facing);
      slope*=clamp(3.45*pixel/max(extent,vec2(.0001)),vec2(.29,.65),vec2(1.4,1.42));
      float seed=fract(dot(floor(roomCoord),vec2(.618,.278))+.137*tile);
      vec3 light=officeInterior(fract(roomCoord),slope,seed,aa);
      // Roller shades are close to the glass and move less than the desk.
      float blind=fract(dot(floor(coord),vec2(.7341,.561))+.9*seed);
      float height=fract(coord.y)-.052*slope.y;
      float hem=height-.34-.53*fract(blind*7.);
      float fabric=smoothstep(-aa,aa,hem)*step(.72,blind);
      float cord=1.-smoothstep(.003,.013+aa,abs(hem));
      float slats=cos(height*126.)*(1.-smoothstep(.007,.026,aa));
      light=mix(light,vec3(1.21,1.15,1.02)*(.98+.065*slats-.49*cord),fabric*.85);
      float cover=nearPane*(1.-smoothstep(.025,.09,aa))*smoothstep(.14,.69,facing)*(1.-bead);
      // Reflect the street in front of the room. The emissive map still
      // controls the night schedule, including the unoccupied rooms.
      // Darken the reveal behind the glass, not the street reflected on it.
      vec2 edgeDist=.5-abs(fract(coord)-.5);
      float gap=min(edgeDist.x,edgeDist.y*2.);
      float seal=1.-smoothstep(.0,.066+2.*aa,gap);
      light*=1.-.38*seal*(1.-smoothstep(.008,.034,aa));
      vec3 coating=mix(vec3(.83,.94,.97),vec3(1.),facing);
      vec3 filterLight=mix(vec3(1.),light*coating,.87*cover*pane);
      reflectedLight.indirectDiffuse*=filterLight;
      reflectedLight.directDiffuse*=filterLight;
      totalEmissiveRadiance*=mix(vec3(1.),light*1.44,.84*cover);
    }
  }else if(!uCrossingAtlas || uTrace<=1.5)
#endif
  {
    float floorId=floor(at.y/3.55);
    float room=fract(sin(dot(vec2(floor(p.y/4.8),floorId),vec2(13.27,5.73)))*731.37);
    vec3 interior=mix(vec3(.77,.83,.89),vec3(1.19,1.06,.92),room);
    float recess=smoothstep(.69,.99,fract(at.y/3.55));
    vec3 transmission=mix(vec3(1.),interior*(1.-.32*recess),pane*nearPane);
    #ifdef ROOM_LAYER
    if(uTrace>1.5 && indoor<.5 && solid<.5 && slit<.5){
      vec4 roomView=furnishedRoom(vViewPosition);
      float weight=roomView.a*pane*(1.-bead)*smoothstep(.14,.69,facing);
      transmission=mix(transmission,roomView.rgb,weight);
      totalEmissiveRadiance*=mix(vec3(1.),roomView.rgb*1.38,weight);
    }
    #endif
    reflectedLight.indirectDiffuse*=transmission;
    reflectedLight.directDiffuse*=transmission;
  }
  // Temper the blue cast of the transmitted sky on saturated curtain walls.
  float coated = smoothstep(.045,.24,diffuseColor.b-diffuseColor.r)*pane;
  vec3 luma = vec3(.22,.67,.11);
  reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse,vec3(dot(reflectedLight.indirectDiffuse,luma)),.42*coated);
  reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse,vec3(dot(reflectedLight.directDiffuse,luma)),.42*coated);
  vec3 tint = mix(vec3(.67,.79,.84),diffuseColor.rgb*1.7,.17);
  reflectedLight.indirectDiffuse += tint*sky*(opposite*opposite*.53+.008)*amount;
}
#endif
#endif
`);
}

// The film picks up a warmer tint at grazing angles. A slow colour sweep
// uses the existing night mask. Compute its phase in metres per vertex.
function pearlGlazing(shader, time) {
  coatedGlazing(shader);
  shader.uniforms.uScreenTime = time;
  const common = '#include <common>';
  shader.vertexShader = shader.vertexShader
    .replace(common, /* glsl */ `#include <common>
uniform float uScreenTime;
varying float vSweep;`)
    .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
  vec3 facadePoint = (modelMatrix * vec4(transformed, 1.)).xyz;
  vSweep = .5 + .5 * sin(dot(facadePoint, vec3(.094, -.092, -.062)) - uScreenTime * .18);`);
  shader.fragmentShader = shader.fragmentShader
    .replace(common, /* glsl */ `#include <common>
varying float vSweep;`)
    .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
  float edge = 1. - abs(dot(normal, normalize(vViewPosition)));
  diffuseColor.rgb *= mix(vec3(.92, 1., 1.), vec3(1.19, .9, .96), edge);
  totalEmissiveRadiance = mix(totalEmissiveRadiance, totalEmissiveRadiance.brg, vSweep);`);
}

// Two original illustrations share the curtain-wall atlas. Keep them
// readable in sunlight. Offset the fade on the tall and curved displays.
function stationScreens(shader, time) {
  shader.uniforms.uScreenTime = time;
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', /* glsl */ `#include <common>
uniform float uScreenTime;`)
    .replace('#include <emissivemap_fragment>', /* glsl */ `
#ifdef USE_EMISSIVEMAP
  vec3 nextFrame = texture2D(emissiveMap, vEmissiveMapUv).rgb;
  float phase = step(.75, vEmissiveMapUv.y) * 2.4 + 1.3;
  float blendFrame = smoothstep(-.16, .16, sin(uScreenTime * .25 + phase));
  totalEmissiveRadiance = mix(diffuseColor.rgb, nextFrame, blendFrame) * .94;
  diffuseColor.rgb *= .1;
#endif
`);
}

// Read the same civil time as the phone, including a session time change.
// Only the south-facing dial needs this uniform. The locator is in atlas
// pixels, after gltfpack's texture transform. Positive V points down.
function stationDial(shader) {
  shader.uniforms.uClockHour = {
    get value() {
      const game = globalThis.__game;
      const h = game?.hour ?? game?.clockH?.();
      return Number.isFinite(h) ? h : seoulHour();
    },
  };
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', /* glsl */ `#include <common>
uniform float uClockHour;
float handDistance(vec2 p, float turns, float radius) {
  float angle = 6.2831853 * turns;
  vec2 d = vec2(sin(angle), -cos(angle));
  return length(p - d * clamp(dot(p, d), -3., radius));
}`)
    .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
#ifdef USE_MAP
  vec2 dial = vMapUv * 1024. - vec2(688., 976.);
  float tick = min(handDistance(dial, fract(uClockHour), 34.) - 1.5,
                   handDistance(dial, uClockHour / 12., 23.) - 2.35);
  float edge = max(fwidth(tick) * .5, .5);
  float coverage = 1. - smoothstep(-edge, edge, min(tick, length(dial) - 3.75));
  coverage *= 1. - smoothstep(37., 43., length(dial));
  diffuseColor.rgb *= 1. - .96 * coverage;
  totalEmissiveRadiance *= 1. - coverage;
#endif
`);
}

// Three local axes in metres. Tablet centres are taken from the exported
// timber faces. Calibrate after changing quantization or rebuilding a GLB.
const royalTablets = {
  'palace-deoksugung': {
    frame: [-61.6194954,-5.06,-93.6471634,.0117739141],
    rows: ['殿和中'],
    faces: [[-38.249,8.409,2.722,3.8,1.6,.21354]],
  },
  changgyeonggung: {
    frame: [-13.5749998,-7.4,-74.5285492,.00226029661],
    rows: ['門化弘', '門政明', '殿政明'],
    faces: [[.45,5,69.08,2.56,.9],[-.9,3.7,13.705,2.34,.8],[-.4,7.74,-59.41,2.96,1.04]],
  },
  gyeonghuigung: {
    frame: [-57.4500008,-9.78600025,-68.1268539,.00499381823],
    rows: ['門政崇','殿政崇','門化興'],
    faces: [[-3.55,3.27,40.58,2.48,.86],[-2.1,6.48,-13.30,2.95,1.06],[1.9,1.12,235.87,2.72,.96]],
  },
};

function courtFinish(m, site) {
  const timber = m.name === 'Timber_Dancheong';
  const roof = /^(Roof_Giwa|Palace_Giwa)/.test(m.name);
  if (!timber && !roof && !/^(Stone_Granite|Palace_Atlas)/.test(m.name)) return;
  const ink = (timber || m.name.startsWith('Palace_Atlas')) && site && tabletInk(m,site.rows);
  m.userData.receiveShadow = true;
  m.customProgramCacheKey = () => 'court-' + (ink ? site.rows.join('') : roof ? 'tile' : 'stone');
  m.onBeforeCompile = sh => {
    const varying = 'varying vec3 vCourt;\n';
    const vertex = '#include <begin_vertex>';
    const paint = '#include <color_fragment>';
    if (ink) {
      sh.uniforms.uCourtInk = {value:ink};
      sh.uniforms.uCourtFrame = {value:site.frame};
    }
    sh.vertexShader = varying + (ink ? 'uniform vec4 uCourtFrame;\n' : '') +
      sh.vertexShader.replace(vertex,vertex+(ink ?
        '\nvCourt=position*uCourtFrame.w+uCourtFrame.xyz;' :
        '\nvCourt=(modelMatrix*vec4(position,1.)).xyz;'));
    const boards = ink ? site.faces.map(([x,y,z,w,h,a=0],i)=>`
      {
        vec3 d=p-vec3(${x},${y},${z});
        d.xz=mat2(${Math.cos(a)},${-Math.sin(a)},${Math.sin(a)},${Math.cos(a)})*d.xz;
        vec2 uv=d.xy/vec2(${w},${h})+.5;
        if(abs(d.z)<${a ? .052 : .009} && all(lessThan(abs(uv-.5),vec2(.5)))){
          uv.y=(uv.y+${site.rows.length-1-i}.)/${site.rows.length}.;
          diffuseColor.rgb=mix(vec3(.014,.012,.009),vec3(.98,.88,.62),texture2D(uCourtInk,uv).a);
        }
      }`).join('') : '';
    const courtFinish = roof ? /* glsl */ `
            float wave=.5+.5*cos(u*27.8);
            float kiln=sin(p.x*13.+p.z*11.)*sin(21.*p.y);
            diffuseColor.rgb*=.96+detail*(.09*kiln+.27*(wave*wave-.36));` : /* glsl */ `
            float warm=albedo.r-albedo.g;
            if(warm>.062){
              float grain=sin(87.*u+1.7*sin(p.y*2.+u*5.)+sin(u*19.));
              diffuseColor.rgb*=.985+nearDetail*.065*grain+.022*sin(25.*u+p.y);
            }else if(albedo.g>albedo.r+.027 && albedo.g>albedo.b*.83 && n.y<.4){
              // Repeating six-petal centre and thin ochre edging on green beams.
              vec2 q=fract(vec2(u/.53,p.y/.29)+.5)-.5;
              float r=length(q),theta=atan(q.y,q.x+.0001);
              float edge=.245+.048*cos(6.*theta);
              float petal=1.-smoothstep(edge-.026,edge+.026,r);
              vec3 paint=mix(vec3(.48,.073,.036),vec3(.94,.59,.15),1.-smoothstep(.08,.14,r));
              float band=smoothstep(.383,.425,abs(q.y))*(1.-smoothstep(.427,.468,abs(q.y)));
              diffuseColor.rgb=mix(albedo,paint,petal*detail*.88);
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.94,.64,.24),band*nearDetail*.84);
            }else{
              vec3 cell=floor(p*68.);
              float fleck=fract(52.982*fract(dot(cell,vec3(.0671,.00584,.031))));
              float stratum=sin(7.*p.y+sin(u*2.8)+sin(1.2*p.y+u));
              diffuseColor.rgb*=.983+nearDetail*.23*(fleck-.5)+.029*stratum;
            }`;
    sh.fragmentShader = varying + (ink ? 'uniform sampler2D uCourtInk;\n' : '') +
      sh.fragmentShader.replace(paint,paint+`
      {
        vec3 p=vCourt;
        float footprint=max(length(dFdx(p)),length(dFdy(p)));
        float detail=1.-smoothstep(.015,.095,footprint);
        float mottling=sin(dot(p,vec3(2.4,.92,1.3)))*sin(dot(p,vec3(.61,1.9,3.5)));
        diffuseColor.rgb*=.978+.047*mottling;
        if(detail>0.){
          // Keep the stone and pale hanji out of the painted timber pass.
          vec3 albedo=diffuseColor.rgb;
          vec3 n=abs(normalize(cross(dFdx(p),dFdy(p))));
          float u=n.x>n.z?p.z:p.x;
          float nearDetail=1.-smoothstep(.012,.048,footprint);
          ${courtFinish}
        }
        ${boards}
      }`);
  };
}


// Local metres for the two quantized Changdeokgung exports. Use the
// existing paper and lantern geometry as sources for the eave washes.
function palaceLight(m,gate) {
  const kind=['Stone_Granite','Timber_Dancheong','Roof_Giwa','Bronze_Gold','Night_Emissive','Bronze_Hardware'].indexOf(m.name);
  if(kind<0)return;
  const ink=kind===1 ? tabletInk(m,gate?'門化敦':'殿政仁') : null;
  m.customProgramCacheKey=()=>kind===1?'palace-board':'palace-surface';
  m.userData.receiveShadow=true;
  if(kind!==4)m.emissive.setRGB(.72,.49,.29);
  m.onBeforeCompile=shader=>{
    shader.uniforms.uPalaceFrame={value:gate ? [-15.78,-3.5,-8.91,.00196789345] : [-16.95,-3.5,-14.05,.00323811267]};
    shader.uniforms.uPalaceKind={value:kind};
    if(kind===1)shader.uniforms.uPalaceInk={value:ink};
    const vary='varying vec3 vRoyal;\nvarying vec3 vRoyalNormal;\n';
    const hook='#include <emissivemap_fragment>';
    shader.vertexShader=vary+'uniform vec4 uPalaceFrame;\nuniform float uPalaceKind;\n'+shader.vertexShader.replace('#include <begin_vertex>',/* glsl */ `
      #include <begin_vertex>
      vRoyal=position*uPalaceFrame.w+uPalaceFrame.xyz;
      vRoyalNormal=normal;
      // Recess the block-letter proxies behind the ink face. Leave the
      // gold mouldings in place, including the tilted Injeongjeon frame.
      if (uPalaceKind==3. || uPalaceKind==5.) {
        bool door=uPalaceKind==5.;
        vec3 d=vRoyal-(door?vec3(0.,10.75,4.3125):vec3(0.,13.93,7.25));
        if(!door)d.yz=mat2(.989,-.148,.148,.989)*d.yz;
        if(abs(d.x)<1.31 && abs(d.y)<.456 && abs(d.z)<.2)
          transformed.z-=.17/uPalaceFrame.w;
      }
    `);
    shader.fragmentShader=vary+(kind===1?'uniform sampler2D uPalaceInk;\n':'')+'uniform vec4 uPalaceFrame;\nuniform float uPalaceKind;\n'+shader.fragmentShader.replace(hook,hook+/* glsl */ `
      vec3 p=vRoyal;
      vec3 n=abs(vRoyalNormal);
      float u=n.x>n.z?p.z:p.x;
      float fine=1.-smoothstep(.035,.145,fwidth(u));
      float grain=1.-smoothstep(.014,.062,max(fwidth(u),fwidth(p.y)));
      bool gate=uPalaceFrame.w<.002;
      float upper=step(gate?6.8:10.2,p.y);
      float bay=gate?3.95:mix(4.75,3.87,upper);
      float pool=.5+.5*cos(6.2831853*u/bay);
      float eaves=abs(p.y-(gate?mix(4.1,11.5,upper):mix(7.8,14.9,upper)));
      float wall=1./(1.+.62*eaves*eaves);
      float light=.092;
      if(uPalaceKind==4.){
        bool paper=gate ? p.y>8.25 && p.y<10.45 : (p.y>3.75 && p.y<7.6)||(p.y>11.54 && p.y<14.7);
        if(paper){
          vec2 cells=gate?vec2(u*8.,p.y*6.):vec2(u+p.y*.72,u-p.y*.72)*4.6;
          vec2 edge=abs(fract(cells)-.5);
          float lattice=fine*smoothstep(.35,.49,max(edge.x,edge.y));
          float lantern=.18+.19*pool+.1*cos(.8*u+upper);
          diffuseColor.rgb*=1.-.71*lattice;
          totalEmissiveRadiance*=vec3(1.,.77,.52)*lantern*(1.-.92*lattice);
        } else totalEmissiveRadiance*=p.y<2. ? .68 : .105;
      } else {
        if(uPalaceKind==0.){
          float stepEdge=abs(abs(p.x)-3.45);
          float path=1.-smoothstep(.3,4.2,stepEdge);
          float lantern=.5+.5*cos(p.z*1.29);
          light+=gate ? .22+.22*pool : .18+.46*path*(.22+.78*lantern);
          diffuseColor.rgb*=.95+.05*grain*sin(67.*u+sin(41.*p.y+27.*p.z));
        } else if(uPalaceKind==1.){
          light+=.24+.43*wall+.36*pool;
          if(gate && p.y<5.)light+=.27*(1.-smoothstep(0.,6.,abs(p.z)));
          if(diffuseColor.g>.37)light*=.39;
          // Painted flower centres along the two green changbang beams.
          float centre=gate?mix(4.82,11.16,upper):mix(7.33,14.50,upper);
          float halfH=gate?mix(.21,.17,upper):mix(.12,.11,upper);
          if(n.z>.9 && abs(p.y-centre)<halfH && diffuseColor.g>diffuseColor.r+.04){
            vec2 local=vec2(fract(u/.58+.5)-.5,(p.y-centre)/halfH*.43);
            float r=length(local);
            float angle=atan(local.y,local.x+.0001);
            float petals=.23+.055*cos(6.*angle);
            float flower=1.-smoothstep(petals-.045,petals+.015,r);
            vec3 paint=mix(vec3(.49,.10,.04),vec3(.91,.68,.22),1.-smoothstep(.08,.14,r));
            diffuseColor.rgb=mix(diffuseColor.rgb,paint*1.4,flower*fine);
          }
          if(diffuseColor.r>diffuseColor.g+.045)
            diffuseColor.rgb*=1.+grain*.1*sin(u*85.+sin(p.y*3.));
        } else if(uPalaceKind==2.){
          light+=.21+.38*wall;
        diffuseColor.rgb*=.982+.052*sin(p.x*4.1+p.z*2.7)*sin(p.y*11.);
          float rib=.5+.5*cos(21.*u);
          diffuseColor.rgb*=1.+fine*(rib*rib-.35)*.46;
        } else light+=.65+.21*pool;
        `+(kind===1?/* glsl */ `
          vec3 board=p-(gate?vec3(0.,10.75,4.3125):vec3(0.,13.93,7.25));
          if(!gate)board.yz=mat2(.989,-.148,.148,.989)*board.yz;
          vec2 uv=board.xy/(gate?vec2(3.19,.91):vec2(3.64,1.01))+.5;
          if(abs(board.z-(gate?0.:.055))<.004 && all(lessThan(abs(uv-.5),vec2(.5)))) {
            float letter=texture2D(uPalaceInk,uv).a;
            diffuseColor.rgb=mix(vec3(.009,.008,.006),vec3(.92,.74,.37),letter);
            light=1.02;
          }
        `:'')+`
        totalEmissiveRadiance*=diffuseColor.rgb*light;
      }
    `);
  };
}

// Curved west concourse of Busan Station. The two entrance signs share
// a single local canvas. Their text follows the bowed curtain wall.
function busanConcourse(m) {
  let ink=null;
  if (typeof document !== 'undefined') {
    const canvas=document.createElement('canvas');
    canvas.width=512;
    canvas.height=192;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';
    ctx.textAlign='center';
    ctx.font='900 112px "Noto Sans CJK KR",sans-serif';
    ctx.fillText('부산역',256,103);
    ctx.font='bold 50px sans-serif';
    ctx.fillText('Busan Station',256,172);
    ink=new CanvasTexture(canvas);
    m.addEventListener('dispose',()=>ink.dispose());
  }
  m.userData.receiveShadow=true;
  m.emissive.setRGB(.74,.63,.49);
  m.onBeforeCompile=shader=>{
    const vary='varying vec3 vBusan;\nvarying vec3 vBusanNormal;\n';
    const hook='#include <emissivemap_fragment>';
    shader.uniforms.uBusanSign={value:ink};
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vBusan=position*88.3+vec3(-1.3,12.03504,36.);
      vBusanNormal=normal;
    `);
    shader.fragmentShader=vary+'uniform sampler2D uBusanSign;\n'+shader.fragmentShader.replace(hook,hook+/* glsl */ `
      vec3 p=vBusan;
      vec3 dir=abs(vBusanNormal);
      float u=dir.x>dir.z?p.z:p.x;
      float nearDetail=1.-smoothstep(.19,.8,fwidth(u));
      float dx=p.x+79.-.002*(p.z-18.)*(p.z-18.);
      vec3 tint=diffuseColor.rgb;
      vec3 light=tint*.095;
      float door=min(abs(p.z+5.),abs(p.z-59.));
      if (dir.y<.3 && tint.b>tint.r+.052 && tint.r<.068) {
        vec2 pane=vec2((u+44.)*.6,(p.y-7.)*.74);
        vec2 edge=abs(fract(pane)-.5);
        float bar=nearDetail*smoothstep(.448,.49,max(edge.x,edge.y));
        float seam=nearDetail*smoothstep(.426,.48,abs(fract(pane.y/4.)-.5));
        float glass=(1.-bar)*(1.-.82*seam);
        vec2 bay=floor(pane*vec2(.23,.55));
        float room=fract(52.982*fract(dot(bay,vec2(.06711,.00584))));
        float band=.18+.55*room+.20*cos(floor(pane.y)*1.7+bay.x*.38);
        float sky=smoothstep(9.,22.,p.y)+.14*sin(.26*u+floor(pane.x)*.13);
        vec3 blue=mix(vec3(.025,.068,.098),vec3(.21,.35,.48),sky);
        diffuseColor.rgb=mix(vec3(.24,.31,.34),blue*(.77+.28*band),glass);
        float interior=.065+.55*band*band+.32*step(.81,fract(pane.y));
        light=glass*interior*mix(vec3(.32,.5,.75),vec3(.85,.75,.57),smoothstep(.27,.72,band));
        if (abs(dx)<.08 && door<10. && p.y>11.6 && p.y<19.6) {
          vec2 uv=vec2((p.z-(p.z<27.?-5.:59.))/20.,(p.y-15.6)/8.)+.5;
          float glyph=texture2D(uBusanSign,uv).a;
          float shadow=texture2D(uBusanSign,uv+vec2(-.006,.024)).a;
          diffuseColor.rgb=mix(diffuseColor.rgb*.66*(1.-shadow),vec3(.99,.85,.57),glyph);
          light=mix(light*.33,vec3(1.55,1.56,1.88),glyph);
        }
      } else if (abs(dx+6.1)<.06 && p.y<6.89 && dir.x>.75) {
        vec2 seams=abs(fract(vec2(p.z/2.,p.y*1.5))-.5);
        float edge=smoothstep(.465,.495,max(seams.x,seams.y));
        float entry=min(abs(p.z-17.),min(abs(p.z+4.),abs(p.z-71.)));
        float window=(1.-smoothstep(4.8,4.94,entry))*(1.-smoothstep(1.8,1.92,abs(p.y-3.3)));
        float frame=smoothstep(.41,.48,seams.x)+step(4.68,p.y);
        float pane=window*(1.-min(1.,frame));
        diffuseColor.rgb=mix(tint*(1.-.38*edge),vec3(.018,.06,.089),pane);
        light=diffuseColor.rgb*.3+pane*vec3(.21,.23,.25)*(.7+.25*sin(floor(p.z/2.)*3.));
      } else if (dir.y>.8 && p.y>21.5) {
        float joint=smoothstep(.405,.497,abs(fract(p.z*.8)-.5));
        diffuseColor.rgb*=1.-.24*joint*nearDetail;
      } else if (p.x< -60.) {
        float pool=.5+.5*cos(.78*p.z);
        light+=tint*(.27+.72*pool)*(1.-smoothstep(1.,7.,abs(p.y-6.)));
      }
      totalEmissiveRadiance*=light;
    `);
  };
}

// Local x,z coordinates of the trail lanterns and entrance lights. One
// shared program keeps the relief visible after dark without point lights.
// Entry beam Z, lantern offset from the axis, lecture hall Z, painted brackets.
const seowonPorches = {
  'daegu-dodongseowon': [-7.58,2.25,6.72,0],
  'nonsan-donamseowon': [9.4,2.35,-5.35,0],
  'hamyang-namgyeseowon': [13.55,3.38,3,0],
};

// Gate centre height and right-to-left name. Optional hall board data
// gives the height, front plane, facing and lettering for two more boards.
const seowonTablets = {
  'dodongseowon_panel': [5.41,'樓月水',[5.66,6.11,-1],'院書東道','堂正中'],
  'donam_panel': [5.18,'樓仰山',[4.57,-4.86,1],'堂道凝'],
  'namgye_panel': [4.29,'樓詠風'],
};

function tabletInk(m, text) {
  if (!text || typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width=256;
  const rows = Array.isArray(text) ? text : [text];
  canvas.height=64*rows.length;
  const ctx=canvas.getContext('2d');
  if(!ctx?.fillText)return null;
  ctx.font='bold 55px "Noto Serif CJK KR",serif';
  ctx.fillStyle='#fff';
  ctx.textAlign='center';
  rows.forEach((row,i)=>ctx.fillText(row,128,52+64*i));
  const ink = new CanvasTexture(canvas);
  m.addEventListener('dispose',()=>ink.dispose());
  return ink;
}

// Decode the palace atlas node in metres. Keep the separate tiled roof unlit.
function lightDosan(m) {
  const ink = tabletInk(m,'院書山陶');
  m.userData.receiveShadow = true;
  m.emissive.setRGB(.68,.43,.22);
  m.onBeforeCompile = shader => {
    const varying = 'varying vec3 vDosan;\n';
    const begin = '#include <begin_vertex>';
    const hook = '#include <emissivemap_fragment>';
    shader.uniforms.uDosanInk = { value: ink };
    shader.vertexShader = varying + shader.vertexShader.replace(begin,begin + `
      vDosan = position * 51.033022 + vec3(.689916,4.931781,.301302);
    `);
    shader.fragmentShader = varying + 'uniform sampler2D uDosanInk;\n' + shader.fragmentShader.replace(hook,hook + /* glsl */ `
      vec2 q = vDosan.xz - vec2(6.48,-21.96);
      vec2 hall = vec2(dot(q,vec2(.99748,.07094)),dot(q,vec2(-.07094,.99748)));
      vec2 label = (vec2(hall.x,vDosan.y)-vec2(1.235,7.295))/vec2(2.67,.71);
      if (abs(hall.y-3.015)<.005 && all(lessThan(abs(label),vec2(.5)))) {
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.009),texture2D(uDosanInk,label+.5).a);
      }
      float paper = 0.;
      #ifdef USE_MAP
        paper = (1.-step(.121,vMapUv.y))*smoothstep(.19,.55,diffuseColor.g);
      #endif
      float detail = 1.-smoothstep(.018,.10,fwidth(vDosan.y));
      float bars = smoothstep(.366,.49,abs(fract(vDosan.y*8.)-.5))*detail*paper;
      diffuseColor.rgb *= 1.-.79*bars;
      paper *= 1.-.93*bars;
      if (abs(hall.x)<7.21 && abs(hall.y)<4.94 && vDosan.y<4.72 && abs(hall.x)>2.53) {
        float course = (4.72-vDosan.y)*2.3;
        vec2 block = vec2(hall.x*.78+.5*floor(course),course);
        vec2 seams = abs(fract(block)-.5);
        diffuseColor.rgb *= 1.-.42*detail*smoothstep(.464,.5,max(seams.x,seams.y));
      }
      vec3 p = vec3(hall.x,vDosan.y,hall.y)-vec3(0.,6.2,3.);
      float porch = 1./(1.+dot(p*p,vec3(.04,.32,.23)));
      vec2 east = vDosan.xz-vec2(11.73,-1.59);
      vec2 west = vDosan.xz-vec2(-2.25,-2.53);
      float book = 1./(1.+.21*min(dot(east,east),dot(west,west)));
      totalEmissiveRadiance *= diffuseColor.rgb*(.09+.78*porch+.39*book)+vec3(.54,.45,.28)*paper;
    `);
  };
}

function seowonFinish(m, porch) {
  const tablet = seowonTablets[m.name];
  const ink = tabletInk(m,tablet?.[2] ? [tablet[4] || '',tablet[3],tablet[1]] : tablet?.[1]);
  m.userData.receiveShadow = true;
  const paper = m.name.endsWith('_glow');
  if (!paper) m.emissive.setRGB(.68,.44,.23);
  m.customProgramCacheKey = () => paper ? 'seowon-paper' : 'seowon-timber';
  m.onBeforeCompile = shader => {
    const varying = 'varying vec3 vAcademy;\nvarying vec3 vFace;\n';
    const begin = '#include <begin_vertex>';
    const hook = '#include <emissivemap_fragment>';
    if (!paper) {
      shader.uniforms.uInk = { value: ink };
      shader.uniforms.uTabletY = { value: tablet[0] };
      shader.uniforms.uHallBoard = { value: tablet[2] || [0,0,0] };
    }
    shader.uniforms.uPorch = { value: porch };
    shader.vertexShader = varying + shader.vertexShader.replace(begin, begin + `
      vAcademy = position * (length(modelMatrix[0].xyz) < .01 ? .001 : 1.);
      vFace = normal;
    `);
    shader.fragmentShader = varying + 'uniform vec4 uPorch;\n' +
      (paper ? '' : 'uniform sampler2D uInk;\nuniform float uTabletY;\nuniform vec3 uHallBoard;\n') + shader.fragmentShader.replace(hook,hook + /* glsl */ `
      vec3 p = vAcademy;
      vec3 side = abs(vFace);
      float u = side.x > side.z ? p.z : p.x;
      float detail = 1. - smoothstep(.045,.24,fwidth(u));
    ` + (paper ? /* glsl */ `
      vec2 bars = abs(fract(vec2(u*6.,p.y*5.))-.5);
      float frame = smoothstep(.36,.49,max(bars.x,bars.y));
      float stile = smoothstep(.44,.49,abs(fract(u*1.5)-.5));
      float grid = mix(.8,1.-.94*max(frame,stile),detail);
      diffuseColor.rgb *= grid;
      totalEmissiveRadiance *= vec3(.83,.66,.44) * grid * (.83+.17*cos(u*1.5));
    ` : /* glsl */ `
      vec3 tint = diffuseColor.rgb;
      float bay = length(vec2(abs(p.x)-uPorch.y,p.z-uPorch.x));
      float porch = 1. - smoothstep(.5,5.8,length(vec2(bay,p.y-4.)));
      float hall = (1.-smoothstep(.2,5.,abs(p.z-uPorch.z))) * (1.-smoothstep(6.,11.,abs(p.x)));
      float court = 1.-smoothstep(.5,5.,abs(p.x));
      if (uHallBoard.z<0. && tint.r>.29 && tint.g>.17 && tint.b<.085 && p.y>2. && p.z< -8.) {
        float leaves = fract(52.982*fract(dot(floor(p*13.),vec3(.06711,.00584,.03132))));
        diffuseColor.rgb *= .91+.18*detail*leaves;
      } else if (tint.b > tint.r+.009 && p.y>1.) {
        float tile = .5+.5*cos(u*23.);
        float roll = .68+tile*tile*1.34+.42*step(.94,tile);
        diffuseColor.rgb *= mix(1.15,roll*(.69+.31*smoothstep(.01,.19,fract(p.y*5.))),detail);
      } else if (p.y>2.8 && tint.r>tint.b+.03 && (uHallBoard.z==0. ? side.y>.5 : vFace.y<-.5 && tint.r<.62 && (uHallBoard.z>0. || p.z> -8.))) {
        float pole = smoothstep(.27,.4,abs(fract(u*3.12)-.5));
        vec3 plaster = mix(vec3(.33,.26,.17),vec3(.08,.29,.22),uPorch.w);
        diffuseColor.rgb = mix(tint,plaster,pole*detail);
      } else if (p.y>0. && p.y<1.65 && side.y<.2 && tint.b>.25) {
        float course = floor(p.y*4.);
        vec2 joint = abs(fract(vec2(u*1.75+.5*course,p.y*4.))-.5);
        float gap = smoothstep(.40,.49,max(joint.x,joint.y)+.033*sin(u*42.+p.y*15.));
        diffuseColor.rgb *= .54+.38*gap+.065*cos(floor(u*1.75+.5*course)*17.+course);
      } else if (tint.r>tint.b+.046 && p.y>.23) {
        float fibre = p.y>2.1 && p.y<2.6 ? p.y+.003*cos(u*5.) : u;
        diffuseColor.rgb *= 1.+detail*.09*sin(fibre*94.+sin(3.5*p.y+u*19.));
        if (uPorch.w>.5 && p.z>12. && p.y>4.45 && side.y<.25) {
          float edge = abs(fract(p.y*4. + .1*cos(u*9.))-.5);
          float petal = .5+.5*cos(16.*u+sin(p.y*56.));
          diffuseColor.rgb = mix(vec3(.025,.16,.13),vec3(.49,.12,.046),smoothstep(.22,.28,edge));
          diffuseColor.rgb += vec3(.4,.25,.07)*smoothstep(.36,.42,edge)*petal;
        }
      }
      float overhang = smoothstep(1.,4.7,p.y)*(1.-smoothstep(4.7,5.4,p.y));
      diffuseColor.rgb *= 1.-.32*overhang*step( .1,tint.r);
      float facing = uHallBoard.z;
      bool paired = facing != 0.;
      bool onHall = paired && abs(p.z-uHallBoard.y)<.003;
      bool lower = onHall && facing<0. && p.y<uHallBoard.x-.41;
      float centre = onHall ? uHallBoard.x-(lower ? .83 : 0.) : uTabletY;
      vec2 uv = vec2(p.x*(paired?facing:1.)/(lower?1.66:2.16),(p.y-centre)/.68)+.5;
      if ((onHall || abs(p.z-uPorch.x-.19)<.003) && all(lessThan(abs(uv-.5),vec2(.501)))) {
        if (paired) uv.y = (uv.y+(onHall?(lower?2.:1.):0.))/3.;
        diffuseColor.rgb = mix(tint,vec3(.98,.78,.42),texture2D(uInk,uv).a);
      }
      float light = .115 + 1.14*porch + .57*hall + .21*court;
      if (facing<0.) {
        vec3 tree = (p-vec3(-5.4,3.3,-13.))*vec3(.32,.16,.32);
        light += .52/(1.+dot(tree,tree));
      }
      totalEmissiveRadiance *= diffuseColor.rgb * light * (1.-.7*smoothstep(4.5,7.8,p.y));
    `));
  };
}

const ridgeLamps = {
  'goryeong-jisan-tumuli': [-6.6,4.4, 2.6,3.2, 9.8,2.8, -2,12.2],
  'haman-marisan-tumuli': [-5.6,3.6, 2.4,3.4, -15.2,5.2, 13.8,10.4],
  'gimhae-daeseongdong-tumuli': [-3.2,4.6, 3,1, -4.2,14.5, .2,14.5],
  'hapcheon-okjeon-tumuli': [-3.4,2.4, 9.6,6.2, -3.4,14, 1,14],
  'goseong-songhakdong-tumuli': [-.4,5.2, 6.2,2.2, -.2,14.2, 4.2,14.2],
  'namwon-yugok-durak-tumuli': [2.4,7.6, 11.2,7.6, -4,14.4, .2,14.4],
  'changnyeong-gyodong-tumuli': [-3.8,5.2, 3.8,5.2, -5.2,13.4, 5.2,13.4],
};

// Buyeo has a single line of guides 12 m apart along the south path.
// Only the nearest guide reaches each point. Keep the mounds in moonlight.
const neungsanriWash = /* glsl */ `
  float guideX = clamp(12. * floor((vRidge.x + 52.) / 12.) - 46., -46., 38.);
  vec2 delta = vec2(guideX, 18.6 - guideX * .071) - vRidge.xz;
  float wash = (1. - smoothstep(.35, 5.7, length(delta))) *
    smoothstep(-.65, .4, -delta.y) * max(0., slope.y);
`;
// Four low amber path lights, no floodlighting along the wall.
const naseongWash = /* glsl */ `
  float guideX = clamp(9. * floor((vRidge.x + 21.5) / 9.) - 17., -17., 10.);
  vec2 delta = vec2(guideX,2.) - vRidge.xz;
  float wash = (1. - smoothstep(.3, 5., length(delta))) *
    (.12 + .88 * max(0.,dot(slope,normalize(vec3(delta.x,1.3,delta.y)))));
  float face = 1. - smoothstep(.3,.75,abs(slope.y));
  float lichen = sin(vRidge.z*3.7 + sin(vRidge.y*7.)) * cos(vRidge.y*5.3 + sin(vRidge.z*6.));
  diffuseColor.rgb *= 1. + .17 * face * lichen;
`;
const ridgeWash = /* glsl */ `
        float wash = 0.;
        for (int i=0; i<4; i++) {
          vec3 lamp = vec3(uRidgeLamps[i].x, 1.36, uRidgeLamps[i].y) - vRidge;
          float d = max(.01, length(lamp));
          wash += (.30 + .70 * max(0.,dot(slope,lamp/d))) * (1. - smoothstep(1.,10.,d));
        }
`;

function lightRidge(m, lamps, wall = false) {
  const buyeo = !lamps;
  m.userData.receiveShadow = true;
  m.emissive.setRGB(.62,.44,.22);
  m.roughness = .94;
  m.customProgramCacheKey = () => wall ? 'naseong' : buyeo ? 'buyeoPath' : 'ridgeLamps';
  m.onBeforeCompile = shader => {
    if (lamps) shader.uniforms.uRidgeLamps = { value: lamps };
    const varying = 'varying vec3 vRidge;\n';
    const begin = '#include <begin_vertex>';
    shader.vertexShader = varying + shader.vertexShader.replace(begin, begin + `
      vRidge = position * (length(modelMatrix[0].xyz) < .01 ? ${wall ? '.002' : buyeo ? '.003' : '.001'} : 1.);
    `);
    const light = '#include <emissivemap_fragment>';
    shader.fragmentShader = varying + (buyeo ? '' : 'uniform vec2 uRidgeLamps[4];\n') +
      shader.fragmentShader.replace(light, light + `
        vec3 slope = inverseTransformDirection(normal, viewMatrix);
        ${wall ? naseongWash : buyeo ? neungsanriWash : ridgeWash}
        vec3 grain = fract(floor(vRidge * vec3(47.,18.,47.)) * vec3(.1031,.103,.0973));
        grain += dot(grain, grain.yzx + 33.33);
        float straw = fract((grain.x+grain.y)*grain.z) - .5;
        float turf = smoothstep(.002,.028,diffuseColor.g - diffuseColor.b) * max(0.,slope.y);
        ${wall ? "turf = max(turf, face);" : ""}
        diffuseColor.rgb *= 1. + .44 * turf * straw * (1. - smoothstep(.018,.09,length(fwidth(vRidge))));
        totalEmissiveRadiance *= diffuseColor.rgb * ${buyeo
          ? '(vec3(.06,.12,.43) * (.4 + .6 * max(0.,dot(slope,vec3(-.6,.6,.53)))) + vec3(wash))'
          : 'min(1.,wash)'};
      `);
  };
}

// Floor of the COEX north forecourt. Its picture gives a stone 4 to 10 cm to a pixel, so blocks came out a metre long and blurred. Draw them
// at the size of Korean paving instead: 600 x 300 mm granite, and 200 x 100 mm warm blocks between granite bands. The tones are those
// of the picture. Sizes and wear are estimates (추정). The atlas is 512 px: stone, warm and court lie side by side in its top row.
function pavedYard(shader) {
  const point = 'varying vec3 vYard;\n';
  shader.vertexShader = point + shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nvYard = vec3(position.xz * length(modelMatrix[0].xyz), normal.y);');
  shader.fragmentShader = point + /* glsl */ `
    float yardHash(vec2 p) { vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float yardNoise(vec2 p) {
      vec2 c = floor(p), f = p - c;
      f *= f * (3. - 2. * f);
      return mix(mix(yardHash(c), yardHash(c + vec2(1., 0.)), f.x), mix(yardHash(c + vec2(0., 1.)), yardHash(c + 1.), f.x), f.y);
    }
  ` + shader.fragmentShader.replace('#include <map_fragment>', /* glsl */ `#include <map_fragment>
    vec2 yardPx = vMapUv * 512.;
    float yardTop = step(.9, vYard.z), yardCourt = yardTop * step(371., yardPx.x) * step(yardPx.y, 127.5);
    float yard = max(yardCourt, yardTop * step(yardPx.x, 371.) * step(yardPx.y, 156.));
    vec2 yardAt = vYard.xy, yardFoot = max(fwidth(yardAt), vec2(.0001));
    if (yard > .5) {
      float band = abs(fract(yardAt.y / 3.) - .5) * 3., warm = step(245., yardPx.x) * (1. - yardCourt) * step(.15, band);
      vec2 size = mix(vec2(.6, .3), vec2(.2, .1), warm), q = yardAt / size;
      q.x += .5 * mod(floor(q.y), 2.);
      vec2 cell = floor(q), edge = min(q - cell, 1. - q + cell) * size;
      vec2 gap = (1. - smoothstep(vec2(.004), .004 + yardFoot, edge)) * min(vec2(1.), .008 / yardFoot);
      float pixel = max(yardFoot.x, yardFoot.y), one = yardHash(cell + 7.);
      float tone = mix(.9 + .2 * one, 1., smoothstep(.35, 1.5, pixel / size.y));
      float soil = yardNoise(yardAt * .37) * .6 + yardNoise(yardAt * 1.9 + 5.) * .4;
      float grain = (yardNoise(mat2(.8, .6, -.6, .8) * yardAt * 90.) - .5) * (1. - smoothstep(.003, .009, pixel));
      vec3 stone = mix(vec3(.37, .345, .305), vec3(.31, .225, .175), warm);
      if (yardCourt > .5) {
        // The round garden: a pale rim, a thin inner ring and a dark middle.
        float r = length(((yardPx - vec2(377., 3.)) / vec2(132., 124.) - .5) * vec2(2.02, 2.03));
        float rings = max(step(abs(r - .97), .02), step(abs(r - .86), .012));
        stone = mix(vec3(.23, .215, .18) * (1. - .45 * step(r, .35)), vec3(.44, .41, .35), rings);
      }
      diffuseColor.rgb = stone * tone * (.84 + .3 * soil) * (1. + .3 * grain) * (1. - .5 * max(gap.x, gap.y));
    }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .9, yard);');
}

export function prepareLandmarkMaterial(m, glass = /glass|glazing|curtainwall/i.test(m.name), time, frontage, id) {
  if (!m.isMeshStandardMaterial) return;
  if (m.userData?.roadSurface === true) Object.assign(m, roadDepth);
  if (id === 'palace-kr-dosanseowon' && m.name === 'Palace_Atlas.004') return lightDosan(m);
  if (seowonPorches[id] && (seowonTablets[m.name] || m.name.endsWith('_glow'))) return seowonFinish(m,seowonPorches[id]);
  if (id === 'buyeo-naseong-east-gate' && m.name.endsWith('_panel')) return lightRidge(m, null, true);
  if (id === 'buyeo-neungsanri-tombs' && m.name.endsWith('_panel')) return lightRidge(m);
  if (ridgeLamps[id] && m.name.endsWith('_panel')) return lightRidge(m, ridgeLamps[id]);
  if (id === 'andong-byeongsanseowon-mandaeru' && m.name === 'mandaeru_panel') {
    m.userData.receiveShadow = true;
    m.emissive.setRGB(.69,.44,.22);
    m.onBeforeCompile = shader => {
      const varying = 'varying vec3 vPavilion;\n';
      const hook = '#include <emissivemap_fragment>';
      shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvPavilion = position * .001;');
      shader.fragmentShader = varying + shader.fragmentShader.replace(hook,hook + /* glsl */ `
        vec3 p = vPavilion;
        vec2 span = abs(p.xz);
        float pine = step(.023,diffuseColor.r - diffuseColor.b) * step(1.35,p.y);
        float horizontal = max(step(2.99,p.y)*(1.-step(3.7,p.y)),step(5.94,p.y));
        float board = mix(p.x + .64*p.z, p.y + .3*p.z + .005*sin(p.x*4.), horizontal);
        float grain = board*86. + sin(p.y*3. + board*7.) + sin(board*19.);
        diffuseColor.rgb *= 1. + pine * (.084*sin(grain) + .065*sin(2.7*grain));
        if (p.y > 6.29 && diffuseColor.b > diffuseColor.r) {
          float u = span.x > 9.25 && span.y < 1.875 + (span.x-9.25)*.68 ? p.z : p.x;
          float rib = .5 + .5*cos(u*21.);
          float course = fract((p.y + .035*span.y)*6.);
          float light = .73 + .94*rib*rib + .36*step(.94,rib);
          diffuseColor.rgb *= light * (.74+.26*smoothstep(.0,.17,course));
          if (dot(normal,viewMatrix[1].xyz) < -.52 && p.y < 8.8) {
            diffuseColor.rgb = mix(vec3(.14,.07,.03),vec3(.37,.29,.19),smoothstep(.25,.64,rib));
          }
        }
        float pools = .54+.46*cos(p.x*2.244);
        float wash = 1. - smoothstep(.15,3.5,length(vec2(p.y-4.8,span.y-2.52)));
        float path = 1. - smoothstep(.1,2.6,abs(p.y-1.25));
        totalEmissiveRadiance *= diffuseColor.rgb * (.055 + .75*wash*(.46+pools) + path*.34*pools);
      `);
    };
    return;
  }
  if (id === 'haenam-daeheungsa-daeungbojeon' && m.name === 'daeheungsa_panel') {
    // Warm sanctuary light, shaded brackets and the lantern over the drum.
    // Use the original vertex colours and the existing time of day gain.
    m.userData.receiveShadow = true;
    m.emissive.setRGB(.58,.35,.15);
    m.onBeforeCompile = shader => {
      const varying = 'varying float vTempleLight;\n';
      const hook = '#include <begin_vertex>';
      shader.vertexShader = varying + shader.vertexShader.replace(hook, hook + /* glsl */ `
        vec3 local = position * (length(modelMatrix[0].xyz) < .01 ? .001 : 1.);
        float sanctuary = 1. - smoothstep(2.2,4.6,length(local - vec3(0.,3.7,-9.2)));
        float drum = 1. - smoothstep(.7,4.8,length(local - vec3(-1.55,4.8,13.)));
        float beams = 1. - smoothstep(.5,3.2,length(local.yz - vec2(5.5,-2.)));
        beams *= 1. - smoothstep(6.,9.,abs(local.x));
        vTempleLight = (.54 * sanctuary + .5 * drum + .43 * beams) * (.72 + .28 * normal.z);
      `);
      const light = '#include <emissivemap_fragment>';
      shader.fragmentShader = varying + shader.fragmentShader.replace(light,
        light + '\ntotalEmissiveRadiance *= diffuseColor.rgb * vTempleLight;');
    };
    return;
  }
  if (id === 'gyeongju-cheomseongdae') {
    // Keep the 27 granite courses in a single untextured draw. The game
    // controls the amber wash with its existing sunset and night gain.
    m.metalness = 0;
    m.roughness = .94;
    m.userData.receiveShadow = true;
    m.emissive.setRGB(1, .42, .078);
    m.onBeforeCompile = shader => {
      const hook = '#include <emissivemap_fragment>';
      const point = 'varying vec3 vGranite;\n';
      shader.vertexShader = point + shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvGranite = position;');
      shader.fragmentShader = point + shader.fragmentShader.replace(hook, hook + /* glsl */ `
        vec3 nStone = inverseTransformDirection(normal, viewMatrix);
        float level = clamp(vGranite.y / 9.17, 0., 1.);
        float outside = smoothstep(.98, 1.38, length(vGranite.xz));
        float lamp = .64 + .36 * abs(nStone.x - .42 * nStone.z);
        float shade = clamp(.8 - .65 * nStone.y, .08, 1.);
        vec3 cell = fract(floor(vGranite * 79.) * vec3(.1031, .1030, .0973));
        cell += dot(cell, cell.yzx + 33.33);
        float grain = fract((cell.x + cell.y) * cell.z);
        float pixel = length(fwidth(vGranite));
        diffuseColor.rgb *= .915 + .31 * (grain - .5) * (1. - smoothstep(.008, .032, pixel));
        totalEmissiveRadiance *= diffuseColor.rgb * outside * lamp * shade * (2.26 - .91 * level);
      `);
    };
    return;
  }
  if (id === 'coex-north-plaza' && m.map) { m.onBeforeCompile = pavedYard; return; }
  if (id === 'jongmyo' && m.name === 'Night_Emissive') m.emissive.setRGB(.32, .176, .0704);
  if (id === 'jongmyo' && (m.name === 'Timber_Dancheong' || m.name === 'Roof_Giwa')) {
    // Apply reflected light to the paint and tiles, preserving dark iron and joints.
    m.userData.receiveShadow = true;
    if (m.name === 'Roof_Giwa') m.emissive.setRGB(.068, .081, .11);
    else m.emissive.setRGB(.19, .115, .054);
    m.onBeforeCompile = shader => {
      const hook = '#include <emissivemap_fragment>';
      shader.fragmentShader = shader.fragmentShader.replace(hook, hook + /* glsl */ `
        vec3 shrineNormal = inverseTransformDirection(normal, viewMatrix);
        float bounce = max(0.0, dot(shrineNormal, normalize(vec3(-.25, -.38, .89))));
        totalEmissiveRadiance *= diffuseColor.rgb * (.24 + .76 * bounce);
      `);
    };
    return;
  }
  if (royalTablets[id] || /^palace-(deoksugung|changdeokgung|changgyeonggung|huwon)$/.test(id))
    return courtFinish(m, royalTablets[id]);
  if (id === 'changdeokgung' || id === 'changdeokgung-donhwamun') return palaceLight(m,id !== 'changdeokgung');
  if (id === 'busan-station-ktx' && m.name === 'BusanStationKtx_panel') return busanConcourse(m);
  if (id === 'daejeon-korail-towers' && m.name === 'DaejeonKorailTowers_panel') {
    m.userData.receiveShadow = true;
    m.emissive.setRGB(.68,.55,.36);
    m.onBeforeCompile = shader => {
      // Meshopt stores the panel in a normalised box. Undo its uniform
      // scale and centre in tower space before the station rotation.
      const point = 'varying vec3 vOffice;\n';
      const hook = '#include <emissivemap_fragment>';
      shader.vertexShader = point + shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvOffice = position * length(modelMatrix[0].xyz) + vec3(-3.6464,72.,0.);');
      shader.fragmentShader = point + shader.fragmentShader.replace(hook,hook + /* glsl */ `
        float y = vOffice.y * (28. / 136.);
        float across = (vOffice.z + .23 * vOffice.x) / 1.85;
        vec2 cell = floor(vec2(across*.5, y));
        float occ = fract(sin(dot(cell,vec2(14.247,72.567))) * 1435.12);
        float pane = step(.043,diffuseColor.b - diffuseColor.r) * step(0.,y) * (1. - step(28.,y));
        float seam = smoothstep(.015,.06,abs(fract(across)-.5));
        float band = smoothstep(.08,.14,fract(y)) * (1.-smoothstep(.79,.86,fract(y)));
        float facade = pane * band * seam;
        float sun = .6 + .26 * sin(across*.23) + .13 * cos(y*.63);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.35,.41,.46),diffuseColor.rgb * (.56+sun),band*seam),pane);
        totalEmissiveRadiance *= diffuseColor.rgb * .18 + facade * step(.77,occ) * (.37+.35*fract(occ*13.));
      `);
    };
    return;
  }
  if (id === 'gwangmyeong-ktx' && !m.name.endsWith('_glow')) {
    // Reflected concourse light on the steel and indirect pools between lamps.
    m.userData.receiveShadow = true;
    m.emissive.setRGB(.46,.45,.39);
    m.onBeforeCompile = shader => {
      const point = 'varying vec3 vStation;\n';
      const hook = '#include <emissivemap_fragment>';
      shader.vertexShader = point + shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvStation = position;');
      shader.fragmentShader = point + shader.fragmentShader.replace(hook, hook + /* glsl */ `
        vec3 hall = abs(vStation);
        float side = smoothstep(36.,45.,hall.x);
        float edge = max(side, smoothstep(150.,153.,hall.z));
        float lamp = length(vec3(hall.x - 45., hall.y - 19.7, mod(vStation.z + 5.6,15.) - 7.5));
        float up = inverseTransformDirection(normal, viewMatrix).y;
        float wash = .055 + (1. - smoothstep(.55,.91,up)) * (edge * .32 + .92 * (1. - smoothstep(.7,8.,lamp)));
        totalEmissiveRadiance *= diffuseColor.rgb * wash;
      `);
    };
    return;
  }
  const ganghwa = id === 'ganghwa-bugeunri-dolmen' && m.name === 'ganghwa_dolmen_panel';
  const gochang = id === 'gochang-dolmen-park' && m.name === 'gochang_panel';
  const arch = id === 'suncheon-seonamsa-seungseongyo' && m.name === 'seonamsa_panel';
  if (arch || ganghwa || gochang || (id === 'hwasun-dolmen-park' && m.name === 'hwasun_dolmen_park_panel')) {
    if (arch) m.defines.SEUNGSEONGYO = 1;
    if (gochang) m.defines.GOCHANG = 1;
    if (ganghwa) m.defines.GANGHWA = 1;
    m.metalness = 0;
    m.roughness = .96;
    m.userData.receiveShadow = true;
    if (arch) m.emissive.setRGB(.55, .36, .19);
    else if (gochang) m.emissive.setRGB(.65, .45, .23);
    else if (ganghwa) m.emissive.setRGB(.75, .54, .3);
    else m.emissive.setRGB(.44, .3, .16);
    m.onBeforeCompile = shader => {
      const hook = '#include <emissivemap_fragment>';
      // Reuse the stone grain hash. The fourth component confines stronger
      // weathering to the cap, leaving the rail and paths unchanged.
      const point = 'varying vec4 vPark;\nvarying vec3 vParkNormal;\n';
      shader.vertexShader = point + shader.vertexShader.replace('#include <begin_vertex>',
        /* glsl */ `#include <begin_vertex>
        // These parks use millimetre mesh nodes. Older cached copies
        // use metres. Keep the lights and grit local under model rotation.
        float metres = length(modelMatrix[0].xyz) < .01 ? .001 : 1.;
        vPark.xyz = position * metres;
        vParkNormal = normal;
#if defined(GANGHWA) || defined(GOCHANG) || defined(SEUNGSEONGYO)
        vPark.w = 0.;
#else
        vPark.w = float(abs(vPark.x + 1.2) < 3.7 && abs(vPark.z + 3.8) < 2.55 && vPark.y > .39);
#endif
`);
      shader.fragmentShader = point + shader.fragmentShader.replace(hook, hook + /* glsl */ `
        vec3 stoneNormal = normalize(vParkNormal) * (gl_FrontFacing ? 1. : -1.);
#ifdef SEUNGSEONGYO
        // Low light from both banks, mirrored on the other side of the bridge.
        float bankX = vPark.x < -1.5 ? -6.4 : 3.4;
        vec3 toPath = vec3(bankX, .85, -3.7) - vPark.xyz;
        vec3 toRail = vec3(bankX, .85, 3.7) - vPark.xyz;
#elif defined(GOCHANG)
        vec3 toPath = vec3(-5.8, 1.8, -1.6) - vPark.xyz;
        vec3 toRail = vec3(8.2, 1.8, 1.) - vPark.xyz;
#elif defined(GANGHWA)
        vec3 toPath = vec3(2.6, .4, 1.4) - vPark.xyz;
        vec3 toRail = vec3(-5.6, .4, -4.4) - vPark.xyz;
#else
        vec3 toPath = vec3(-4.8, 1.1, 1.2) - vPark.xyz;
        vec3 toRail = vec3(3.6, 1.3, .6) - vPark.xyz;
#endif
        float falloff = 1. - smoothstep(2., 9., length(toPath));
        float facing = max(0., dot(stoneNormal, normalize(toPath)));
        float fill = max(0., dot(stoneNormal, normalize(toRail))) * (1. - smoothstep(2., 8., length(toRail)));
#ifdef GOCHANG
        vec3 entry = vec3(5.6, 1.8, 7.6) - vPark.xyz;
        fill = 1.7 * max(fill, max(0., dot(stoneNormal, normalize(entry))) * (1. - smoothstep(2., 8., length(entry))));
        falloff = max(falloff, .54 * (1. - smoothstep(4., 11., length(toRail))));
#endif
        vec3 seed = fract(floor(vPark.xyz * (68. + 46. * vPark.w)) * vec3(.1031, .1030, .0973));
        seed += dot(seed, seed.yzx + 33.33);
        float grit = fract((seed.x + seed.y) * seed.z) - .5;
#if defined(GANGHWA) || defined(GOCHANG) || defined(SEUNGSEONGYO)
        vec3 flake = floor(vPark.xyz * vec3(16., 32., 16.) + grit * .55);
        vec3 mineral = fract(flake * vec3(.1031, .11369, .13787));
        mineral += dot(mineral, mineral.yzx + 19.19);
        float mica = fract((mineral.x + mineral.y) * mineral.z);
        float closeUp = smoothstep(.64, .82, vPark.y) * (1. - smoothstep(.018, .046, length(fwidth(vPark.xyz))));
        diffuseColor.rgb *= 1. + closeUp * ((mica - .5) * .28 + grit * .14);
        diffuseColor.rgb *= 1. + .22 * grit * (1. - smoothstep(.009, .036, length(fwidth(vPark.xyz))));
#else
        float pixel = length(fwidth(vPark.xyz)) * (1. - .27 * vPark.w);
        grit *= 1. - smoothstep(.009, .036, pixel);
        diffuseColor.rgb *= 1. + (.22 + .26 * vPark.w) * grit;
        float pale = smoothstep(.21, .40, vPark.w * (diffuseColor.g + .22 * grit));
        diffuseColor.rgb += vec3(0.24, 0.25, 0.23) * pale;
#endif
        totalEmissiveRadiance *= diffuseColor.rgb * (falloff * (.16 + .94 * facing) + .52 * fill);
      `);
    };
    return;
  }
  if (m.name === 'JonggakStone' || m.name === 'JonggakLit') {
    m.defines.USE_UV = '';
    m.onBeforeCompile = punchedWindows;
    return;
  }
  if (glass) {
    m.roughness = Math.max(.18, m.roughness);
    m.metalness = Math.min(.04, m.metalness);
  }
  if (id === 'jongno-tower' && m.name === 'Jonggak_Glazing' && m.map) {
    m.onBeforeCompile = jongnoGlass;
    return;
  }
  if (m.name === 'Station dial') {
    m.onBeforeCompile = stationDial;
    return;
  }
  if (m.name === 'Station screens') {
    m.onBeforeCompile = shader => stationScreens(shader, time || { value: 0 });
    return;
  }
  if (m.name === 'Pearl glazing') {
    m.onBeforeCompile = shader => pearlGlazing(shader, time || { value: 0 });
    return;
  }
  if (m.name === 'Masonry' && !m.flatShading) {
    m.onBeforeCompile = panelFinish;
    return;
  }
  if (m.name === 'Sky glazing') {
    m.onBeforeCompile = frontage ? (shader, renderer) => {
      streetGlazing(shader, frontage, id);
      useRooms(shader, renderer);
    } : coatedGlazing;
    return;
  }
  if (glass || m.roughness <= .5 || m.metalness >= .4) m.onBeforeCompile = facade;
}
