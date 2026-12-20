import { officeInterior } from './window-interior.js';
import { seoulHour } from './session-time.js';

// Shared with street materials. Only the cinematic HDR draw sets this to 2.
export const tracePass = { value: 0 };

// Borrowed by wet pavement while the landmark manager owns the texture.
export const wetFrontage = { value: null };

// One lazy RGB texture, three heights of diffuse irradiance relative to open
// sky. Keep direct sun, artificial lights, reflections and emissive signs.
export const streetIrradiance = { value: null };
export function streetLight(shader) {
  shader.uniforms.uStreetLight = streetIrradiance;
  const hook = '#include <aomap_fragment>';
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
    '#include <common>\nuniform sampler2D uStreetLight;').replace(hook, hook + /* glsl */ `
#if NUM_HEMI_LIGHTS > 0
{
  vec3 local = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz - vec3(4376.574,26.61,7605.622);
  vec2 grid = mat2(.934124,.356949,-.356949,.934124)*local.xz;
  float edge = max(abs(grid.x),abs(grid.y));
  if(edge < 240. && local.y < 86. && textureSize(uStreetLight,0).x > 1) {
    vec3 light = textureLod(uStreetLight,grid/480.+.5,0.).rgb;
    float sky = mix(mix(light.r,light.g,smoothstep(2.,15.,local.y)),light.b,smoothstep(15.,45.,local.y));
    float day = smoothstep(.035,.23,hemisphereLights[0].skyColor.g);
    float influence = day*(1.-smoothstep(184.,240.,edge))*(1.-smoothstep(45.,86.,local.y));
    // Sunlit masonry returns warmer light than open blue sky.
    reflectedLight.indirectDiffuse *= 1.-vec3(.75,.87,.98)*((1.-sky)*influence);
  }
}
#endif
`);
}

// Roll off only specular energy in linear space. One gain preserves hue and
// leaves diffuse paint, night signs and light through windows untouched.
export function softenHighlights(shader, surface) {
  // Retain a small, brighter sun glint on vertical glazing.
  const shoulder = surface === 'wall' || surface === 'px' ? '1.9' : '1.';
  const end = '#include <lights_fragment_end>';
  shader.fragmentShader = shader.fragmentShader.replace(end, end + `
{
  vec3 glint = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
  float excess = max(0., max(glint.r, max(glint.g, glint.b)) - .16);
  float gain = (.16 + excess / (1. + excess / ${shoulder})) / (.16 + excess);
  reflectedLight.directSpecular *= gain;
  reflectedLight.indirectSpecular *= gain;
}`);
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

// Project the view ray onto the opposite side of the two main streets.
// Elevations come from the shipped blocks. The setback is estimated at 33 m
// from the street centre. Fade at side alleys and beyond the baked frontage.
function streetGlazing(shader, frontage, id) {
  shader.uniforms.uTrace = tracePass;
  shader.uniforms.uCrossingAtlas = { value: id === 'gangnam-crossing' };
  shader.uniforms.uFrontage = { value: frontage };
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
    '#include <common>\n#define STREET_GLASS\nuniform sampler2D uFrontage;\nuniform float uTrace;\nuniform bool uCrossingAtlas;\n' + officeInterior);
  // Bright lines in the baked skyline are coarser than the panel grid.
  // Sample a wider cone only for those highlights at close range. Use
  // the original map for dark mullions and the normal distant mip chain.
  const mapChunk = '#include <map_fragment>';
  shader.fragmentShader = shader.fragmentShader.replace(mapChunk, mapChunk + /* glsl */ `
#ifdef USE_MAP
  vec2 px = fwidth(vMapUv)*vec2(textureSize(map,0));
  float nearGlass = 1.-smoothstep(.9,2.,length(px));
  vec3 broad = textureLod(map,vMapUv,1.8).rgb;
  float sheen = smoothstep(.055,.21,max(sampledDiffuseColor.g,broad.g));
  diffuseColor.rgb = mix(diffuseColor.rgb,diffuse*broad,.86*nearGlass*sheen);
#endif
`);
  coatedGlazing(shader);
  streetLight(shader);
}

// Estimated slab size and runoff on vertical masonry. Retain authored colours.
function panelFinish(shader) {
  const hook='#include <color_fragment>';
  shader.fragmentShader=shader.fragmentShader.replace(hook,hook+`
  {
    vec3 point=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    vec3 axis=normalize((vec4(vNormal,0.)*viewMatrix).xyz);
    vec2 wall=vec2(dot(point.xz,vec2(-axis.z,axis.x)),point.y);
    vec2 sheet=wall/vec2(1.32,.82);
    vec2 pixel=max(vec2(.0001),fwidth(wall));
    float resolve=1.-smoothstep(.085,.29,max(pixel.x,pixel.y));
    if(abs(axis.y)<.16 && resolve>.001){
      vec2 joint=abs(fract(sheet+.5)-.5)*vec2(1.32,.82);
      vec2 gap=1.-smoothstep(vec2(.001),pixel+.012,joint);
      gap*=min(vec2(1.),.018/pixel);
      float lot=fract(sin(dot(floor(sheet),vec2(.93,2.54)))*917.14);
      float drift=sin(wall.x*17.+.47*sin(wall.x*10.+wall.y*.68));
      float stain=smoothstep(.41,1.,drift)*pow(fract(sheet.y),3.);
      diffuseColor.rgb*=1.+resolve*(.10*(lot-.5)-.57*max(gap.x,gap.y)-.14*stain);
    }
  }`);
}

// Keep the baked glass and unlit mullions outside the street projection.
function coatedGlazing(shader) {
  softenHighlights(shader, 'wall');
  const end = '#include <lights_fragment_end>';
  shader.fragmentShader = shader.fragmentShader.replace(end, end + /* glsl */ `
#if NUM_HEMI_LIGHTS > 0
  reflectedLight.indirectDiffuse += diffuseColor.rgb * hemisphereLights[0].skyColor * .72;
#ifdef STREET_GLASS
{
  vec3 eye = normalize(vViewPosition);
  vec3 sky = hemisphereLights[0].skyColor;
  vec3 ray = transformDirectionByInverseViewMatrix(reflect(-eye, normal), viewMatrix);
  vec3 N = transformDirectionByInverseViewMatrix(normal, viewMatrix);
  vec3 at = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
  // Gangnam station centre (in Seoul metres) and the 0.365 rad street grid.
  at -= vec3(4376.574,26.61,7605.622);
  mat2 grid = mat2(.934124,.356949,-.356949,.934124);
  vec2 p = grid * at.xz, d = grid * ray.xz, n = grid * N.xz;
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
  float closeUp = 1.-smoothstep(.52,1.35,max(fwidth(vMapUv).x/texel.x,fwidth(vMapUv).y/texel.y));
  vec2 dx = vec2(texel.x,0.);
  vec2 dy = vec2(0.,texel.y);
  float left = texture2D(map,vMapUv-dx).g;
  float right = texture2D(map,vMapUv+dx).g;
  float below = texture2D(map,vMapUv-dy).g;
  float above = texture2D(map,vMapUv+dy).g;
  float centre = sampledDiffuseColor.g;
  float surround = (left+right+above+below)*.25;
  float detail = clamp((centre-surround)/max(.027,surround),-.65,.6)*closeUp;
  bead = max(0.,-detail);
  bend = clamp((right-left)/max(.035,surround),-1.,1.)*closeUp;
  reflectedLight.indirectDiffuse *= 1.+min(0.,detail)*.52;
  reflectedLight.directDiffuse *= 1.+min(0.,detail)*.42;
  reflectedLight.indirectSpecular *= 1.-.85*bead;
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
  float pane = smoothstep(.015,.12,diffuseColor.g);
  float fresnel = .69+.30*(1.-facing);
  float amount = energy * fresnel * pane * (1.-bead);
  reflectedLight.indirectDiffuse *= 1.-amount*.82;
  reflectedLight.directDiffuse *= 1.-amount*.64;
  // Modulate the transmitted office light, leaving the reflected street
  // continuous across adjacent windows and preserving the model's frames.
  float nearPane=1.-smoothstep(52.,143.,length(vViewPosition));
#ifdef USE_MAP
  // station_gangnam_crossing.windows packs seven 140x440 day strips,
  // then separate night, poster and lobby regions. Follow the model's UVs
  // through clipped panels and corners, including its half-texel insets.
  if(uCrossingAtlas && uTrace>1.5){
    vec2 sheet=vMapUv*1024.-2.5;
    int tile=clamp(int(sheet.x/144.),0,6);
    const vec2 bays[7]=vec2[7](vec2(13,18),vec2(10,6),vec2(16,16),
      vec2(8,19),vec2(15,21),vec2(21,17),vec2(14,14));
    vec2 uvRoom=(sheet-vec2(float(tile)*144.,0.))/vec2(139.,439.);
    uvRoom.y=1.-uvRoom.y;
    vec2 coord=uvRoom*bays[tile];
    // Project the eye independently on each elevation. Derivatives recover
    // the local UV scale even on a narrow return or a curved corner.
    vec2 tangent=vec2(N.z,-N.x);
    vec3 dxWorld=dFdx(at),dyWorld=dFdy(at);
    vec2 extent=vec2(abs(dot(dxWorld.xz,tangent))+abs(dot(dyWorld.xz,tangent)),
                     abs(dxWorld.y)+abs(dyWorld.y));
    vec2 roomCoord=coord*vec2(.25,1.);
    vec2 pixel=fwidth(roomCoord);
    float aa=max(.003,max(pixel.x,pixel.y));
    if(nearPane>.001 && aa<.09 && all(greaterThanEqual(uvRoom,vec2(-.001))) &&
        all(lessThanEqual(uvRoom,vec2(1.001)))){
      vec3 worldEye=transformDirectionByInverseViewMatrix(eye,viewMatrix);
      vec2 slope=vec2(dot(worldEye.xz,tangent),worldEye.y)/max(.23,facing);
      slope*=clamp(3.45*pixel/max(extent,vec2(.0001)),vec2(.29,.65),vec2(1.4,1.42));
      float seed=fract(dot(floor(roomCoord),vec2(.618,.278))+.137*float(tile));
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
      vec3 filterLight=mix(vec3(1.),light,.76*cover*pane);
      reflectedLight.indirectDiffuse*=filterLight;
      reflectedLight.directDiffuse*=filterLight;
      totalEmissiveRadiance*=mix(vec3(1.),light*1.44,.84*cover);
    }
  }else
#endif
  {
    float floorId=floor(at.y/3.55);
    float room=fract(sin(dot(vec2(floor(p.y/4.8),floorId),vec2(13.27,5.73)))*731.37);
    vec3 interior=mix(vec3(.77,.83,.89),vec3(1.19,1.06,.92),room);
    float recess=smoothstep(.69,.99,fract(at.y/3.55));
    vec3 transmission=mix(vec3(1.),interior*(1.-.32*recess),pane*nearPane);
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

// Coplanar road and landmark paving must use the same depth bias.
// Leave vertical masonry and the overhead vault in geometric depth.
export const roadDepth = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };

// Apply before prewarming so the first visible frame uses the right program.
// GLBs can contain painted masonry and luminous signs alongside the glass.
export const facade = shader => softenHighlights(shader, 'wall');
export function prepareLandmarkMaterial(m, glass = /glass|glazing|curtainwall/i.test(m.name), time, frontage, id) {
  if (!m.isMeshStandardMaterial) return;
  if (m.userData?.roadSurface === true) Object.assign(m, roadDepth);
  if (m.name === 'JonggakStone' || m.name === 'JonggakLit') {
    m.defines.USE_UV = '';
    m.onBeforeCompile = punchedWindows;
    return;
  }
  if (glass) {
    m.roughness = Math.max(.18, m.roughness);
    m.metalness = Math.min(.04, m.metalness);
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
    m.onBeforeCompile = frontage ? shader => streetGlazing(shader, frontage, id) : coatedGlazing;
    return;
  }
  if (glass || m.roughness <= .5 || m.metalness >= .4) m.onBeforeCompile = facade;
}
