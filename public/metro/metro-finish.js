import { glideShader } from './metro-escalator.js';

// One local, mipmapped sample holds aggregate, brushed grain, flecks and
// low-frequency mottling. Never use world coordinates on the moving car.
function grainMap(T) {
  const n=256, data=new Uint8Array(n*n*4);
  let seed=6901;
  function noise() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  for (let y=0;y<n;y++) {
    const line=noise();
    for (let x=0;x<n;x++) {
      const k=(y*n+x)*4, fleck=noise();
      data[k]=noise()*255;
      data[k+1]=(line*.72+noise()*.28)*255;
      data[k+2]=fleck<.07 ? 8 : fleck>.92 ? 248 : 128;
      data[k+3]=noise()*255;
    }
  }
  const map=new T.DataTexture(data,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.name='metro-finish';
  map.needsUpdate=true;
  return map;
}

// Reuse the unused box UV pair for finish and local floor elevation.
// The surface axes are selected in the vertex shader, in metres.
const finishes=new Map([
  [0xbebaab,12],[0x9faaa9,13],[0x969fa5,1],[0x9da6ac,1],[0xa3afb8,1],
  [0xdbe1e3,2],[0xcbd3c8,10],[0xc8d4cf,11],[0x8394a0,3],[0x8796a2,4],
  [0x477dc4,5],[0x4272ad,5],[0x68747c,6],[0x6e7d87,6],
  [0xf9bc33,7],[0xe4eaec,8],[0xcad5db,8]
]);
export function tagFinish(geometry,specs,base,override=0) {
  const uv=geometry.attributes.uv;
  const count=uv.count/specs.length;
  for (let i=0;i<specs.length;i++) {
    const spec=specs[i], kind=override || spec[10] || finishes.get(spec[6]) || 0;
    for (let j=i*count;j<(i+1)*count;j++) uv.setXY(j,kind,base);
  }
}

const common=/* glsl */`
uniform sampler2D metroGrain;
uniform float metroDetail;
varying vec2 grainUV;
// Pixel-filtered joints keep the tile grid stable at shallow angles.
float joints(vec2 p, vec2 period,float width){
  vec2 px=max(fwidth(p),vec2(.0002));
  vec2 edge=abs(fract(p/period+.5)-.5)*period;
  vec2 mark=clamp((width+.5*px-edge)/px,0.,1.)*min(2.*width/px,vec2(1.));
  return max(mark.x,mark.y);
}
`;
// Rows of lamps in a fare hall (metro-hall-look.js): middle, pitch, rows on
// each side of the middle, and 1 where the lamps hang below open services.
const hallLamps=/* glsl */`
uniform vec4 metroHall;
// x: how far along the bay a point is from the lamp, y: across the row.
vec2 lampOffset(vec2 q){
  float r=q.y-metroHall.x;
  float k=clamp(floor(r/metroHall.y),-metroHall.z,metroHall.z-1.)+.5;
  return vec2(abs(mod(q.x+1.2,2.4)-1.2),abs(r-k*metroHall.y));
}
`;
const vary=/* glsl */`
varying vec3 localPoint;
varying vec3 localEye;
varying vec3 localAxis;
varying float finish;
`;
const surface=/* glsl */`
  vec2 p=grainUV;
  vec4 grain=texture2D(metroGrain,p/.84);
  float traceWeight=0.;
  float micro=grain.r-.5;
  float fleck=grain.b-.5;
  float y=localPoint.y;
  vec3 eye=normalize(localEye);
  vec3 ray=reflect(-eye,normalize(localAxis));
  float grazing=pow(1.-clamp(dot(eye,localAxis),0.,1.),3.);
  float h=0.;
  float baseShade=1.;
  float kind=finish;
  // A quarter more than the number of a finish: stairs and landings under the hall,
  // out of reach of its lamps and with no floor at the height of the hall.
  bool below=fract(kind)>.2 && fract(kind)<.3;
  if(kind>19.5 && kind<29.5) {
    // Loose furniture of the mainline halls. 20 is oiled timber with its grain upright, 21 satin plastic and lacquer.
    float up=clamp(ray.y,0.,1.);
    if(kind<20.5) {
      float grainLine=texture2D(metroGrain,vec2(p.y*.21,p.x*1.7)).g-.5, wave=texture2D(metroGrain,vec2(p.y*.09,p.x*.31)).a-.5;
      diffuseColor.rgb*=1.+.34*grainLine+.3*wave+.06*micro;
      roughnessFactor=.5+.1*grainLine;
      h=grainLine*.00016;
      totalEmissiveRadiance+=vec3(.9,.86,.78)*(.012+.1*grazing)*up;
    } else {
      diffuseColor.rgb*=1.+.035*micro;
      roughnessFactor=.4+.05*micro;
      totalEmissiveRadiance+=vec3(.9,.95,1.)*(.016+.2*grazing)*smoothstep(.05,.9,up);
    }
  } else if(kind>29.5) {
    // Fare halls. Light falls off between the rows, corners stay darker.
    vec2 near=lampOffset(localPoint.xz);
    float glow=exp(-near.y*near.y*.62)*(1.-.24*smoothstep(.5,1.2,near.x));
    if(below) glow=.75;
    if(kind>33.5) {
      // Polished granite. Each slab has a tone and grain of its own.
      vec2 size=vec2(.6);
      vec2 cell=floor(p/size);
      float grout=joints(p,size,.0022);
      vec4 slab=texture2D(metroGrain,(cell+.5)/256.);
      vec2 q=p+floor(slab.xy*7.)*.37;
      float cloud=texture2D(metroGrain,q*.055).a+texture2D(metroGrain,q*.021).r-1.;
      float speck=texture2D(metroGrain,q*2.3).b-.5;
      float soft=1.-smoothstep(.002,.012,length(fwidth(p)));
      diffuseColor.rgb*=(1.+.10*(slab.a-.5)+.10*cloud+soft*(.17*micro+.42*fleck+.3*speck))*(1.-.42*grout);
      // Wear: walked lines are duller than the edges of the room.
      float wear=texture2D(metroGrain,p*.0137).a;
      roughnessFactor=.22+.13*wear+.06*micro+.4*grout;
      diffuseColor.rgb*=.90+.17*glow;
      h=(micro*.0002-grout*.0011);
      traceWeight=(.16-.05*wear)*(1.-grout);
      // The lamps mirrored in the polish, drawn out towards the eye.
      float t=(3.6-y)/max(.02,ray.y);
      vec2 up=lampOffset(localPoint.xz+ray.xz*t);
      float blur=.10+roughnessFactor*(.32+.085*t);
      float lobe=(1.-smoothstep(.10,.12+blur,up.y))*(1.-smoothstep(.42,.62+blur,up.x));
      float fres=.055+.62*pow(1.-clamp(dot(eye,localAxis),0.,1.),4.2);
      totalEmissiveRadiance+=vec3(1.,.985,.95)*lobe*fres*(below?0.:step(.5,metroHall.z))/(1.+1.7*blur)*(1.-.8*grout)*1.25;
      // Pale walls and soffit reflected at a flat angle.
      totalEmissiveRadiance+=vec3(.30,.30,.29)*fres*(1.-.6*metroHall.w)*(1.-grout)*.55;
    } else if(kind>32.5) {
      vec2 size=vec2(.11,.11);
      float joint=joints(p,size,.0032);
      float glaze=texture2D(metroGrain,(floor(p/size)+.5)/256.).a-.5;
      diffuseColor.rgb*=mix(1.+.09*glaze+.07*micro,.45,joint);
      roughnessFactor=.2+.5*joint;
      h=-.0014*joint;
      traceWeight=.09*(1.-joint);
      baseShade=.66+.34*smoothstep(.1,.75,y)-.13*smoothstep(3.,3.6,y);
    } else if(kind>31.5) {
      // Enamelled steel cladding with shadow gaps.
      vec2 size=vec2(1.2,.90);
      float gap=joints(p+vec2(0.,.12),size,.0045);
      float tint=texture2D(metroGrain,(floor((p+vec2(0.,.12))/size)+.5)/256.).a-.5;
      diffuseColor.rgb*=mix(1.+.045*tint+.03*micro,.34,gap);
      roughnessFactor=.33+.3*gap;
      metalnessFactor=.08;
      h=-.0022*gap;
      traceWeight=.07;
      baseShade=.70+.30*smoothstep(.0,.9,y)-.12*smoothstep(2.9,3.6,y);
      totalEmissiveRadiance+=vec3(.05,.052,.053)*(1.-gap)*grazing;
    } else {
      bool slat=kind>30.5;
      vec2 size=slat?vec2(3.6,.15):vec2(.6,.6);
      float gap=joints(slat?p:p+vec2(.3,0.),size,slat?.017:.0028);
      float tint=texture2D(metroGrain,(floor(p/size)+.5)/256.).a-.5;
      float halo=below?0.:exp(-near.y*3.4)*(1.-smoothstep(.55,1.0,near.x));
      // Lit from the floor and the walls. The frame of a lamp glows a little.
      totalEmissiveRadiance+=diffuseColor.rgb*(.30+.10*glow+.16*halo)*(1.-(slat?.86:.5)*gap);
      diffuseColor.rgb*=(.92+.03*tint+.05*micro)*(1.-(slat?.8:.45)*gap);
      roughnessFactor=.62;
      h=-.002*gap;
    }
  } else if(kind>.5 && kind<2.5) {
    bool floorStone=kind<1.5;
    vec2 size=floorStone?vec2(.62):vec2(.455,.228);
    float grout=joints(p,size,.003);
    vec2 cell=floor(p/size);
    float shade=texture2D(metroGrain,(cell+.5)/256.).a;
    float vein=texture2D(metroGrain,p*.09).a-.5;
    float stone=1.+.14*(shade-.5)+.11*vein+.20*micro+.87*fleck;
    diffuseColor.rgb*=mix(mix(1.,stone,floorStone?1.:.38),.41,grout);
    roughnessFactor=(floorStone?.34:.29)+.10*micro+.38*grout;
    h=(micro*.00046+fleck*.0005-grout*.0018);
    traceWeight=(floorStone?.145:.085)*(1.-grout);
    if(!floorStone) {
      baseShade=(.54+.46*smoothstep(.0,.68,y))*(1.-.19*smoothstep(2.83,3.49,y));
      float reflectStrip=pow(abs(ray.y),5.)+.11*pow(abs(ray.x),5.);
      totalEmissiveRadiance+=vec3(.081,.084,.078)*reflectStrip*(1.-grout);
    } else {
      // Contact along the platform walls and under the column shoes.
      float rear=p.y-metroCentre+4.7;
      vec2 foot=vec2(abs(mod(p.x,4.8)-2.4),abs(rear-.46));
      float col=1.-smoothstep(.15,.61,length(max(foot-vec2(.11),0.)));
      float wall=1.-smoothstep(.0,.89,abs(rear));
      float footRail=1.-smoothstep(.0,.77,abs(rear-9.4));
      float contact=wall*smoothstep(1.62,2.16,abs(p.x));
      baseShade=1.-.39*col*metroPlatform.x-.32*contact-.24*footRail;
      float lampDist=abs(abs(rear-4.7)-metroPlatform.w);
      float lift=1.-smoothstep(.17,2.14,lampDist);
      float bay=abs(mod(p.x+2.4,4.8)-2.4);
      float pool=lift*(1.-.33*smoothstep(1.74,2.44,bay));
      diffuseColor.rgb*=vec3(1.08,1.048,1.012)*(.91+.245*pool);
      roughnessFactor-=.052*lift;
      if(rear>.0 && rear<9.4) {
        float trim=1.-smoothstep(.014,.027,abs(abs(rear-4.7)-3.05));
        diffuseColor.rgb*=1.-.26*trim;
      }
    }
  } else if(kind>2.5 && kind<3.5) {
    metalnessFactor=.62;
    roughnessFactor=.29+.16*micro;
    diffuseColor.rgb*=1.15+.47*(grain.g-.5);
    h=(grain.g-.5)*.00028;
    traceWeight=.26;
    // Long soft light cards reflected by poles, trim and fare readers.
    float glint=pow(abs(ray.x),10.)+.7*pow(abs(ray.z),12.);
    totalEmissiveRadiance+=vec3(.62,.72,.83)*(.12+.42*glint+.26*grazing);
  } else if(kind>3.5 && kind<4.5) {
    diffuseColor.rgb*=1.+.28*micro+1.05*fleck-.22*joints(p,vec2(2.4,1.7),.002);
    roughnessFactor=.48+.12*micro;
    traceWeight=.11;
    h=micro*.00074;
    float bay=abs(mod(localPoint.x,4.8)-2.4);
    float under=(1.-smoothstep(1.24,1.56,bay))*smoothstep(.49,1.09,abs(localPoint.z-1.7));
    baseShade=(.56+.44*smoothstep(.05,.62,min(localPoint.z,3.4-localPoint.z)))*(1.-.53*under);
  } else if(kind>4.5 && kind<5.5) {
    // Small two-tone woven moquette, with welted edges on each cushion.
    vec2 repeatUV=p*vec2(20.,31.);
    float weave=sin(6.283185*(repeatUV.x+repeatUV.y))*sin(6.283185*(repeatUV.x-repeatUV.y));
    float fade=1.-smoothstep(.12,.52,length(fwidth(repeatUV)));
    float seam=joints(p+vec2(.26,0.),vec2(.52,4.),.018);
    diffuseColor.rgb*=(1.+.36*micro+.26*weave*fade)*(1.-.39*seam);
    totalEmissiveRadiance+=vec3(.025,.04,.065)*grazing;
    roughnessFactor=.93;
    h=.00045*micro;
  } else if(kind>5.5 && kind<6.5) {
    diffuseColor.rgb*=1.32-.61*joints(p,vec2(.30,.9),.006)+.095*micro;
    metalnessFactor=.16;
  } else if(kind>6.5 && kind<7.5) {
    float stud=1.-smoothstep(.009,.015,length(mod(p+.03,.06)-.03));
    float relief=stud*(1.-smoothstep(.01,.05,length(fwidth(p))));
    diffuseColor.rgb*=.89+.2*relief+.11*micro;
    h=.0022*relief;
  } else if(kind>7.5 && kind<8.5) {
    roughnessFactor=.29;
    traceWeight=.12;
    diffuseColor.rgb*=.94+.07*(grain.g-.5);
    baseShade=.63+.37*smoothstep(.0,.36,y);
    // The enamel header over the doors faces both rows of platform lights.
    if(metroCentre>5. && y>2.24 && localAxis.z<-.9) baseShade*=1.42;
  } else if(kind>17.5) {
    // The joints continue along the length of the station across
    // individual facets of the swept vault.
    float across=localPoint.z-metroCentre;
    bool ribbed=kind>18.5;
    vec2 pitch=ribbed?vec2(2.4,.142):vec2(1.2,.6);
    float seam=joints(vec2(localPoint.x,across),pitch,ribbed?.011:.004);
    float falloff=smoothstep(3.31,4.73,abs(across));
    float glow=1.-smoothstep(.08,1.62,abs(abs(across)-metroPlatform.w));
    // The pale floor and walls light the soffit from below. It reads almost
    // as bright as the screens in station photographs, never as shade.
    diffuseColor.rgb*=(1.5+.42*glow-.3*falloff)*(.98+.14*micro-.59*seam);
    roughnessFactor=.47+.34*seam;
    h=.00015*micro-.005*seam;
  } else if(kind>14.5) {
    // Round shafts use one turn of the normal, so the courses wrap
    // continuously. The box projection would flip at every quadrant.
    bool wall=kind>16.5;
    bool enamel=!wall && kind>15.5;
    vec2 q=p;
    if(!wall) q.x=(atan(localAxis.z,localAxis.x)/6.2831853+.5)*2.28;
    vec2 size=wall?vec2(.163):enamel?vec2(.57,.79):vec2(.095,.106);
    float joint=joints(q,size,enamel?.003:.0036);
    float glaze=texture2D(metroGrain,(floor(q/size)+.5)/256.).a-.5;
    diffuseColor.rgb*=mix(1.+.095*glaze+.11*micro,.27,joint);
    roughnessFactor=.27+.42*joint;
    h=.00015*micro-.00165*joint;
    traceWeight=.12;
    baseShade=.63+.37*smoothstep(0.,.5,y);
  } else if(kind>13.5) {
    // Laminated safety glass. Reflect both rows of platform lights into
    // the dark track without a second scene pass or a screen-space trace.
    float t=(3.125-y)/max(.02,ray.y);
    vec2 projected=localPoint.xz+ray.xz*t;
    float dist=abs(abs(projected.y-metroCentre)-metroPlatform.w);
    float light=1.-smoothstep(.045,.175+min(.38,fwidth(dist)),dist);
    float gap=abs(mod(projected.x+2.4,4.8)-2.4);
    float sheen=light*(1.-smoothstep(1.86,2.22,gap))*smoothstep(.06,.38,ray.y);
    // Reflection of the tiled rear wall and plinths, attenuated until
    // dark glass faces the platform. The opening to the stairs stays dark.
    vec3 rear=localPoint+ray*(9.22/max(.04,-ray.z));
    float level=smoothstep(-.09,.08,rear.y)*(1.-smoothstep(3.18,3.54,rear.y));
    float pier=1.-smoothstep(.16,.28,abs(mod(rear.x,4.8)-2.4));
    float stripe=1.-smoothstep(.036,.104,abs(rear.y-1.68));
    float image=level*smoothstep(.1,.6,-ray.z)*smoothstep(1.57,1.82,abs(rear.x));
    float stone=(.13+.09*pier-.084*stripe)*(1.-.26*joints(rear.xy,vec2(.455,.228),.004));
    totalEmissiveRadiance+=image*vec3(.71,.78,.79)*stone;
    diffuseColor.a=.387+.285*grazing+.17*sheen;
    diffuseColor.rgb*=vec3(.25,.31,.31)*(1.+.12*micro);
    totalEmissiveRadiance+=vec3(.84,.92,.88)*(.026+.126*grazing+.45*sheen);
    roughnessFactor=.143;
  } else if(kind>12.5) {
    float panel=joints(p,vec2(.603,8.41),.004);
    diffuseColor.rgb*=1.16-.56*panel+.086*micro;
    roughnessFactor=.52;
  } else if(kind>11.5) {
    // Fine aggregate in the cut stone and recessed horizontal bed joints.
    float course=joints(vec2(.5,p.y),vec2(1.,.82),.003);
    diffuseColor.rgb*=1.04+.35*micro+1.28*fleck-.61*course;
    baseShade=.71+.29*smoothstep(.38,.72,y);
    roughnessFactor=.43+.14*micro;
    h=(micro+fleck)*.00069-.0018*course;
  } else if(kind>9.5) {
    // Glazed ceramic brick sill and small square porcelain column tiles.
    vec2 size=kind>10.5 ? vec2(.10) : vec2(.216,.096);
    float grout=joints(p,size,.0044);
    vec2 cell=floor(p/size);
    float tint=texture2D(metroGrain,(cell+.5)/256.).a-.5;
    diffuseColor.rgb*=mix(1.+.18*tint+.15*micro,.16,grout);
    baseShade=.63+.37*smoothstep(.0,.48,y);
    roughnessFactor=.235+.44*grout;
    h=.0002*micro-.002*grout;
    traceWeight=.12;
  } else if(kind>8.5) {
    float pane=.034+.29*grazing;
    diffuseColor.a=.26+.34*grazing;
    roughnessFactor=.16;
    // The opposite window is dark in a tunnel. Project the interior
    // lighting onto it even when the source is outside the screen.
    vec3 bounce=localPoint+ray*((2.31-y)/max(.012,ray.y));
    float strip=abs(abs(bounce.z-1.69)-.75);
    float card=(1.-smoothstep(.08,.145,strip))*smoothstep(.01,.18,ray.y);
    totalEmissiveRadiance+=vec3(.8,.92,1.)*(pane+.46*card);
    if(localPoint.z>3.1 && ray.z<-.05) {
      // An approximate image of the opposite door frames in dark glass.
      vec3 wall=localPoint+ray*((.25-localPoint.z)/ray.z);
      float frame=abs(abs(mod(wall.x+2.4,4.8)-2.4)-.93);
      float post=1.-smoothstep(.03,.11+fwidth(frame),frame);
      float belt=1.-smoothstep(.035,.065,abs(wall.y-1.37));
      float visible=smoothstep(.55,.76,wall.y)*(1.-smoothstep(1.97,2.23,wall.y));
      totalEmissiveRadiance+=visible*(vec3(.12,.155,.19)*(1.-post)+vec3(.16,.105,.025)*belt);
    }
    diffuseColor.rgb*=.9+.18*micro;
  }
  if(metroCentre>5. && y<3.62 && (abs(kind-2.)<.5 || abs(kind-8.)<.5 || (kind>=10. && kind<13.) || (kind>14.5 && kind<20.))) {
    float rear=localPoint.z-metroCentre+4.7;
    if(rear<.17 && rear>-.14 && abs(localAxis.z)>.9) {
      float post=1.-smoothstep(.14,.88,abs(mod(localPoint.x,4.8)-2.4));
      baseShade*=1.-.33*metroPlatform.x*post-.32*smoothstep(2.74,3.49,y);
    }
  }
  if((kind>.5 && kind<6.5) || (kind>14.5 && kind<17.5)) {
    // Reflected ceiling rows, measured from the platform and car models.
    bool coach=kind>3.5 && kind<5.5;
    float row=coach ? 1.69 : metroCentre;
    float span=coach ? .75 : metroPlatform.w;
    float ceiling=coach?2.31:metroPlatform.y;
    float t=(ceiling-y)/max(.01,ray.y);
    float reflectedZ=localPoint.z+ray.z*t;
    float dist=abs(abs(reflectedZ-row)-span);
    float blur=.12+roughnessFactor*.95+min(2.,fwidth(reflectedZ));
    float lobe=(1.-smoothstep(.0,blur,dist))*smoothstep(.06,.36,ray.y);
    if(!coach && kind<1.5) {
      float bay=abs(mod(localPoint.x+ray.x*t+1.2,2.4)-1.2);
      lobe*=1.95*(1.-smoothstep(metroPlatform.z-.14,metroPlatform.z+.28,bay));
    }
    totalEmissiveRadiance+=vec3(.94,.97,1.)*lobe*traceWeight*(.45+grazing);
  }
  diffuseColor.rgb*=below?.93:baseShade;
  // Perturb the shading normal only. The floor, stairs and collision
  // surface still use the same positions as the walking controller.
  if(metroDetail>.5) {
    vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
    vec3 r1=cross(dy,normal),r2=cross(normal,dx);
    float det=dot(dx,r1);
    vec3 bump=r1*dFdx(h)+r2*dFdy(h);
    normal=normalize(normal-bump*sign(det)/max(.000001,abs(det)));
  }
`;

export function createFinishes(T,tracePass={value:0},quality=()=>'low') {
  const map=grainMap(T);
  const uniforms={metroGrain:{value:map},metroDetail:{value:0},metroTrace:tracePass};
  function update() {
    const q=quality();
    uniforms.metroDetail.value=q==='cinematic'||q==='ultra'||q==='high'?1:0;
  }
  update();
  function coat(material,centre) {
    material.userData.metroPlatform={value:new Float32Array([1,3.125,1.1,1.87])};
    material.userData.metroHall={value:new Float32Array([0,3,0,0])};
    material.customProgramCacheKey=()=>'metro-interior-4';
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms,{metroCentre:{value:centre},metroPlatform:material.userData.metroPlatform,metroHall:material.userData.metroHall});
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
        varying vec2 grainUV;
        ${vary}`).replace('#include <project_vertex>',`#include <project_vertex>
        localPoint=position-vec3(0.,uv.y,0.);
        localEye=(-mvPosition.xyz)*mat3(modelViewMatrix);
        localAxis=normal;
        vec3 axis=abs(normal);
        grainUV=axis.y>.66?localPoint.xz:vec2(axis.x>.66?localPoint.z:localPoint.x,localPoint.y);
        finish=uv.x;`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        ${common}
        ${hallLamps}
        ${vary}
        uniform float metroCentre;
        uniform vec4 metroPlatform;
        uniform float metroTrace;`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n'+surface)
        .replace('#include <opaque_fragment>',`#include <opaque_fragment>
          #ifdef OPAQUE
            if(metroTrace>.5) gl_FragColor.a=1.-traceWeight;
          #endif`);
    };
    return material;
  }
  return {coat,update,uniforms,dispose:()=>map.dispose()};
}

// Unwrap the sweep with arc length rather than projecting on a world axis.
// Merge both walls, the roof and the floor into one draw per section.
export function lineBore(material,finishes,walk,detail,tile=[.455,.228,0]) {
  material.customProgramCacheKey=()=>detail?'metro-change-'+detail:walk?'metro-passage-2':'metro-bore';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,finishes.uniforms,{passTile:{value:tile}});
    if(walk && !detail) glideShader(shader);
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      attribute vec3 section;
      attribute float daylight;
      varying vec3 vSection;
      varying float vDay;
      varying vec2 grainUV;
      varying vec3 vFloor;
      varying vec2 vHeading;
      varying float vRange;`).replace('#include <project_vertex>',`#include <project_vertex>
      vFloor=(modelMatrix*vec4(transformed,1.)).xyz;
      vHeading=vec2(sin(daylight),cos(daylight));
      vDay=daylight;
      vSection=section;
      grainUV=vec2(section.x,section.y+section.z);
      vRange=-mvPosition.z;`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      ${common}
      varying vec3 vSection;
      varying float vDay;
      varying vec3 vFloor;
      varying vec2 vHeading;
      uniform vec3 passTile;
      varying float vRange;`).replace('#include <color_fragment>',`#include <color_fragment>
      vec4 grain=texture2D(metroGrain,grainUV/.84);
      float d=vSection.x, u=abs(vSection.y), h=vSection.z;
      float noise=(grain.r-.5)*.22+(grain.b-.5)*.62;
      ${detail ? gallery(detail) : walk ? passage : tunnel}
      `);
  };
  return material;
}

// The passage follows the walking curve. Use its arc length for panel
// joints and tile courses to keep them horizontal around every turn.
function gallery(detail) {
  const pitch={tile:'.16,.16',panel:'1.2,.60',ashlar:'.88,.32',fin:'.12,3.4',arch:'1.5,.54'}[detail];
  return /* glsl */`
    bool side=h>.04 && h<3.09;
    vec2 coord=side ? vec2(d,h) : vec2(d,vSection.y);
    vec2 pitch=side ? vec2(${pitch}) : h>3.09 ? vec2(.6,.30) : vec2(.6);
    float cuts=joints(coord,pitch,.0045);
    float pool=1.-smoothstep(.18,1.5,abs(mod(d,2.4)-1.2));
    float trim=1.-smoothstep(.69,1.2,u);
    float ao=smoothstep(0.,.54,h)*smoothstep(0.,.59,3.29-h);
    float light=.76+.26*pool+.08*trim+noise*.55;
    if(side) {
      light*=.72+.33*ao;
      ${detail==='fin'?'light*=.67+.34*smoothstep(.0,.04,mod(d,.12));':''}
      ${detail==='arch'?'light*=.65+.35*smoothstep(.03,.08,abs(mod(d,1.5)-.75));':''}
    }
    if(h>3.18 && diffuseColor.g>.94) {
      float panel=1.-smoothstep(.68,.71,abs(mod(d,2.4)-1.2));
      diffuseColor.rgb=vec3(.19,.21,.22)+vec3(1.92,2.04,2.09)*panel;
    } else {
      if(h>3.09) light*=.78;
      if(h<.03) {
        light*=.70+.33*trim;
        if(u<.18 && h>.012) light*=1.-.27*step(.65,fract(u*26.));
        else diffuseColor.rgb+=vec3(.11,.105,.094)*pool*(1.-smoothstep(.0,.31,abs(u-.72)));
      }
      diffuseColor.rgb*=light*(1.-.41*cuts);
    }
  `;
}
// The passage from the street carries on the finish of its hall. The material is
// unlit: lamps, their glow and their mirror image in the floor are worked out here.
const passage=/* glsl */`
  float nap=noise;
  float along=abs(mod(d,2.4)-1.2);
  // Two rows of flush lamps, one panel in every bay.
  float glow=exp(-pow(max(0.,along-.5),2.)*1.1);
  if(h< -7.) {
    // Cleats run along the steps. Fade them out before they alias.
    float cleat=vSection.y*36., soft=1.-smoothstep(.15,.6,fwidth(cleat));
    float groove=smoothstep(.2,.35,abs(fract(cleat)-.5))*soft;
    diffuseColor.rgb*=(h< -8.5?.92-.42*groove:.75)+nap*.4;
  } else if(diffuseColor.g>.93) diffuseColor.rgb*=2.45;
  else if(h>3.2 && u<1.7) {
    vec2 q=vec2(d+.3,vSection.y);
    float gap=joints(q,vec2(.6),.0028);
    float lampX=abs(u-.62);
    float frame=step(along,.61)*step(lampX,.15), lit=step(along,.58)*step(lampX,.12);
    float halo=exp(-max(0.,lampX-.12)*3.4)*(1.-smoothstep(.55,1.,along));
    diffuseColor.rgb*=(.80+.06*glow+.14*halo+.04*nap)*(1.-.42*gap)*(1.-.17*smoothstep(1.2,1.74,u));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55),frame);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(2.2,2.28,2.3),lit);
  } else if(u>1.7355 && h>.03) {
    vec2 q=vec2(d,h+passTile.z);
    float gap=joints(q,passTile.xy,.003);
    float tint=texture2D(metroGrain,(floor(q/passTile.xy)+.5)/256.).a-.5;
    float shade=(.56+.44*smoothstep(.0,.8,h))*(1.-.16*smoothstep(2.6,3.26,h));
    diffuseColor.rgb*=(.90+.13*glow*smoothstep(.2,2.4,h)+.07*tint+.32*nap)*shade*(1.-.5*gap);
  } else if(h<.03 && h>-.03 && u<1.76) {
    if(u<.19 && h>.012) diffuseColor.rgb*=1.-.23*step(.6,fract(u*28.));
    else {
      vec2 q=vec2(d,vSection.y), cell=floor(q/.6);
      float gap=joints(q,vec2(.6),.0022);
      vec4 slab=texture2D(metroGrain,(cell+.5)/256.);
      float cloud=texture2D(metroGrain,(q+slab.xy*3.)*.055).a+texture2D(metroGrain,q*.021).r-1.;
      float edge=.66+.34*smoothstep(.0,.62,1.74-u);
      diffuseColor.rgb*=(.80+.13*glow+.10*(slab.a-.5)+.10*cloud+.62*nap)*edge*(1.-.4*gap)*vec3(1.13,1.09,1.03);
      // Where the mirrored ray meets the ceiling, in metres along and across the passage.
      vec3 n=normalize(cross(dFdx(vFloor),dFdy(vFloor)));
      if(abs(n.y)>.9) {
        vec3 ray=vFloor-cameraPosition;
        vec2 hit=ray.xz*3.26/max(.05,-ray.y);
        vec2 way=normalize(vHeading);
        vec2 up=vSection.xy+vec2(dot(hit,way),dot(hit,vec2(way.y,-way.x)));
        float far=length(ray), blur=.10+.028*far;
        float lobe=(1.-smoothstep(.09,.13+blur,abs(abs(up.y)-.62)))*(1.-smoothstep(.45,.62+blur,abs(mod(up.x,2.4)-1.2)));
        float fres=.05+.55*pow(1.-clamp(-ray.y/max(.01,far),0.,1.),4.2);
        diffuseColor.rgb+=(vec3(1.,.985,.95)*lobe/(1.+1.7*blur)*1.15+vec3(.16))*fres*(1.-.8*gap);
      }
    }
  } else if(abs(u-1.655)<.03 && abs(h-.88)<.03) {
    // The round rail: a bright line above, dark below, a glint in between.
    float up=(h-.88)/.024;
    diffuseColor.rgb*=.42+.34*up+.95*exp(-pow((up-.55)*3.4,2.))+.12*nap;
  } else diffuseColor.rgb*=.80+.12*glow+nap*.4;
`;
const tunnel=/* glsl */`
  if(vDay>.5) {
    float ballast=step(h,-1.18)*step(u,2.7);
    float dirt=texture2D(metroGrain,grainUV/4.6).g-.5;
    float joint=joints(grainUV,vec2(3.6,1.2),.012);
    float shade=.95+.35*dirt+noise*(.8+ballast*2.)-.19*joint;
    diffuseColor.rgb*=shade*(1.-.24*smoothstep(1.8,2.97,u));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.55,.62),smoothstep(75.,590.,vRange));
  } else {
  float lampDistance=abs(mod(d-16.4+2.7,5.4)-2.7);
  float pool=1./(1.+.95*lampDistance*lampDistance+.28*(h-2.)*(h-2.));
  float joint=joints(grainUV,vec2(1.35,1.1),.021);
  float concrete=.86+noise+.38*(texture2D(metroGrain,grainUV/6.).r-.5)-.48*joint;
  float headlamp=1.-smoothstep(3.,35.,vRange);
  float rail=step(.67,u)*step(u,.77)*step(-.99,h)*step(h,-.95);
  if(diffuseColor.g>.68) diffuseColor.rgb*=3.1;
  else if(rail>.5) diffuseColor.rgb*=.28+.8*pool+.59*headlamp;
  else {
    float light=.52+pool*3.35+headlamp*1.18;
    diffuseColor.rgb*=max(.12,concrete)*light;
    diffuseColor.rgb+=vec3(.020,.025,.032)*pool*pool;
  }
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.003,.005,.008),smoothstep(26.,155.,vRange));
  }
`;
