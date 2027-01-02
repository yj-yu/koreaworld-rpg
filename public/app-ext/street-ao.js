// Depth edge selection adapted from N8AO 2.1.2 (CC0-1.0), https://github.com/N8python/n8ao
// Perspective WebGL2. One main view, reduced-resolution horizon integration,
// colour transfer and reflection tracing, then a full-resolution bilateral resolve.
// Horizon formulation follows Jimenez et al., Practical Real-Time Strategies
// for Accurate Indirect Occlusion (2016). No temporal history across camera cuts.
import { createMeadow } from './meadow.js';
import { createGlow } from './cinematic-glow.js';
import { createCityLight } from './skyline-light.js';
import { accumulation, createTemporal } from './temporal-light.js';
import { rushShader, createRush } from './rush-blur.js';

// How much contrast the enlarged world gets back (composite below): none at full size, all of the lost part from 0.6 down.
// globalThis.__koopCrisp overrides it for a comparison.
export const crispFor = shrink => shrink >= 1 ? 0 : globalThis.__koopCrisp ?? Math.min(1, (1 - shrink) * 2.5);

const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0., 1.);
}`;
const depth = `
varying vec2 vUv;
uniform highp sampler2D sceneDepth;
uniform vec2 clipPlanes;
vec3 sceneLight(vec3 rgb){
#ifdef SCENE_HDR
  return clamp(rgb,0.,128.);
#else
  return rgb*rgb;
#endif
}
#ifdef CINEMATIC
const float rangeEnd = 82.;
#ifdef TEMPORAL
// Rotated horizons cover the missing directions on following frames.
// Keep the same travel limit by spacing distant ray samples farther apart.
const int slices=4, steps=4, raySteps=30;
const float advance=1.22;
#else
const int slices=5, steps=5, raySteps=35;
const float advance=1.19;
#endif
#else
const float rangeEnd = 55.;
const int slices=3, steps=4, raySteps=23;
const float advance=1.31;
#endif
// Fast flight smears what is close, so shade and mirrors end nearer by (rush-blur.js). That pays for the blur.
uniform float nearer;
float linearDepth(float d) {
  return clipPlanes.x * clipPlanes.y / mix(clipPlanes.y, clipPlanes.x, d);
}`;
const occlusion = depth + `
#ifdef COLOR_BOUNCE
uniform sampler2D image;
layout(location=1) out highp vec4 reflection;
#endif
uniform vec2 projection, gatherSize;
uniform float samplePhase;

vec3 positionAt(vec2 uv, float d) {
  return vec3((2. * uv - 1.) / projection, -1.) * linearDepth(d);
}
float raw(vec2 uv) { return textureLod(sceneDepth, uv, 0.).x; }

// Pick the side whose depth extrapolates back to the centre, across silhouettes.
vec3 slope(vec2 uv, vec2 stepUV, vec3 p, float d) {
  float l = raw(uv - stepUV), r = raw(uv + stepUV);
  float dl = abs(2. * l - raw(uv - 2. * stepUV) - d);
  float dr = abs(2. * r - raw(uv + 2. * stepUV) - d);
  return dl < dr ? p - positionAt(uv - stepUV, l) : positionAt(uv + stepUV, r) - p;
}
// Integrate projected cosine over the visible part of a vertical slice.
// h is the angle from the view vector to its horizon, on one side only.
float arc(float c, float nx, float nz) {
  // The horizon already stores cos(h), with h in [0, pi].
  float s2=max(0.,1.-c*c);
  return .5*(nz*s2+nx*(acos(c)-sqrt(s2)*c));
}
#ifdef COLOR_BOUNCE
// Project a view-space ray. Only accept its first front-to-back crossing.
// Depth discontinuities, sky and off-screen misses keep the material probe.
// Filter the hit, never the entire view. The mask includes Fresnel and
// loss to roughness. Less coherent reflections cover a broader footprint.
// Exclude foreground geometry across the reflected silhouette.
vec3 filteredHit(vec2 hit,float z,float travel,float mask,float lying,float noise){
  vec3 c=textureLod(image,hit,0.).rgb;
  float clearFilm=smoothstep(.09,.58,mask);
  float weight=2.+4.*clearFilm;
  vec3 sum=sceneLight(c)*weight;
  float spread=(1.-clearFilm)*smoothstep(.3,8.,travel);
  // Small slopes in a film on the ground draw signs and lamps out towards the
  // viewer, further for a longer ray, and hardly at all sideways.
  float draw=lying*projection.y*.5*mix(.075,.022,clearFilm)*travel/max(z,.5);
  if(draw*float(textureSize(image,0).y)>1.5){
    sum=vec3(0.);
    weight=.0001;
    for(int i=0;i<6;i++){
      float at=(float(i)+noise)/3.-1.;
      vec2 uv=clamp(hit+vec2(at*at*at*.12,at)*draw,vec2(.002),vec2(.998));
      float w=(1.-.8*at*at)*(1.-smoothstep(.1,.5,abs(linearDepth(raw(uv))-z)/max(z,.1)));
      sum+=sceneLight(textureLod(image,uv,0.).rgb)*w;
      weight+=w;
    }
    if(weight<.2)return sceneLight(c);
  }else if(spread>.025){
    vec2 footprint=vec2(2.1,4.7)*spread/vec2(textureSize(image,0));
    const vec2 taps[4]=vec2[4](vec2(.86,.5),vec2(-.86,-.5),vec2(-.5,.86),vec2(.5,-.86));
    float turn=samplePhase*3.14159265;
    vec2 cs=vec2(cos(turn),sin(turn));
    mat2 rotation=mat2(cs,vec2(-cs.y,cs.x));
    for(int i=0;i<4;i++){
      vec2 uv=hit+footprint*(rotation*taps[i]);
      float w=1.-smoothstep(.02,.12,abs(linearDepth(raw(uv))-z)/max(z,.1));
      vec3 tap=textureLod(image,uv,0.).rgb;
      sum+=sceneLight(tap)*w;
      weight+=w;
    }
  }
  return sum/weight;
}
vec4 traceReflection(vec3 p, vec3 n, float noise,float mask) {
  float lying=smoothstep(.55,.85,n.y);
  vec3 direction=reflect(normalize(p),n);
  vec3 start=p+n*(.034-.0018*p.z);
  float last=0., travel=.13-.005*p.z;
  travel*=.92+.16*noise;
  for(int stepId=0;stepId<raySteps;stepId++){
    vec3 q=start+direction*travel;
    if(q.z>=-clipPlanes.x || travel>125.)break;
    vec2 at=.5-.5*projection*q.xy/q.z;
    if(any(greaterThan(abs(at-.5),vec2(.499))))break;
    float gap=-q.z-linearDepth(raw(at));
    if(gap>=0.){
      // Refine in metres, then reject rays that simply ran behind a silhouette.
      // Cache the upper endpoint. Every subdivision already has its
      // projected coordinate and depth gap, including an unchanged hi.
      float lo=last, hi=travel;
      for(int j=0;j<6;j++){
        float mid=(lo+hi)*.5;
        vec3 m=start+direction*mid;
        vec2 uv=.5-.5*projection*m.xy/m.z;
        float midGap=-m.z-linearDepth(raw(uv));
        if(midGap<0.)lo=mid;
        else {hi=mid; at=uv; q=m; gap=midGap;}
      }
      float width=.095-.008*q.z+.013*hi;
      float error=gap;
      vec2 edge=min(at,1.-at);
      float confidence=smoothstep(.0,.085,min(edge.x,edge.y))*(1.-smoothstep(.2,1.,error/width));
      confidence*=smoothstep(.12,.48,hi)*(1.-smoothstep(62.,125.,hi));
      if(confidence<.001)break;
      vec3 reflected=filteredHit(at,-q.z,hi,mask,lying,noise);
      return vec4(reflected*confidence,confidence);
    }
    last=travel;
    travel=travel*advance+.075;
  }
  return vec4(0.);
}
#endif
void main(){
  vec2 size=vec2(textureSize(sceneDepth,0));
  vec2 uv=(floor(gl_FragCoord.xy*size/gatherSize)+.5)/size;
  float d=raw(uv);
  vec3 p=positionAt(uv,d);
#ifdef COLOR_BOUNCE
  reflection=vec4(0.);
#endif
  float shadeEnd=mix(rangeEnd,32.,nearer);
  if(-p.z>=shadeEnd){
#ifdef COLOR_BOUNCE
    gl_FragColor=vec4(0.);
#else
    gl_FragColor=vec4(0.,1.,0.,1.);
#endif
    return;
  }
  vec3 grad=cross(slope(uv,vec2(1./size.x,0.),p,d),slope(uv,vec2(0.,1./size.y),p,d));
  vec3 eye=normalize(-p);
  vec3 n=dot(grad,grad)>1e-16 ? normalize(grad) : eye;
  if(dot(n,eye)<0.)n=-n;
#ifdef TEMPORAL
  float noise=fract(samplePhase+52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
#else
  // Nine phases, repeated every three pixels. The resolve averages exactly
  // three by three pixels, so flat walls keep no trace of the pattern.
  ivec2 tile=ivec2(gl_FragCoord.xy)%3;
  float noise=(float((tile.x*4+tile.y*3)%9)+.5)/9.;
#endif
  const float turn=3.14159265/float(slices);
  float angle=noise*turn;
  vec2 dir=vec2(cos(angle),sin(angle));
  float visibility=0., openArc=0.;
  float nz=clamp(dot(n,eye),.0001,1.);
  float bias=.008-.0011*p.z;
  vec3 bounce=vec3(0.);
#ifdef SCENE_HDR
  float contact=0., nearBlock=0.;
#endif
  vec2 pixelScale=.5*projection/-p.z;
  for(int slice=0;slice<slices;slice++){
    vec3 axis=vec3(dir,0.);
    vec3 tangent=normalize(axis-eye*dot(eye,axis));
    float nx=dot(tangent,n);
    float len=max(.0001,length(vec2(nx,nz)));
    // Opposing clear horizons have supplementary angles. Substituting
    // sin(h)=nz/len into the arc integral leaves (nz + x*h)/2.
    float theta=acos(clamp(-nx/len,-1.,1.));
    vec2 stride=dir*pixelScale;
    for(int side=0;side<2;side++){
      float signX=side==0 ? 1. : -1.;
      float x=nx*signX;
      float base=clamp(-x/len,-1.,1.);
      float horizon=base;
#ifdef SCENE_HDR
      float nearest=0.;
#endif
      float jitter=.55*fract(noise*7.3+float(slice+side)*.31);
      for(int i=0;i<steps;i++){
        float phase=(float(i)+.32+jitter)/float(steps);
        float radius=max(.018,2.95*phase*phase);
        vec2 at=uv+signX*stride*radius;
        if(any(greaterThan(abs(at-.5),vec2(.5))))break;
        at=(floor(at*size)+.5)/size;
        // A subpixel step can land back on the receiver. Beyond three
        // metres in depth neither horizon nor diffuse transfer can change.
        if(all(equal(at,uv)))continue;
        float neighbour=linearDepth(raw(at));
        if(abs(neighbour+p.z)>=3.)continue;
        vec3 delta=vec3((2.*at-1.)/projection,-1.)*neighbour-p;
        float r2=dot(delta,delta);
        if(r2<.00001 || r2>9.)continue;
        float inv=inversesqrt(r2);
        float elevation=(dot(delta,eye)-bias)*inv;
#ifdef SCENE_HDR
        // Walk near to far. A more distant emitter below the previous
        // horizon is screened by the closer surface, even if on screen.
        float exposure=smoothstep(-.13,.045,elevation-horizon);
#endif
        // A wall or an awning still hides sky from two metres away.
        if(r2<9.){
          float weight=1.-smoothstep(1.5,9.,r2);
          horizon=max(horizon,mix(base,elevation,weight));
        }
#ifdef COLOR_BOUNCE
        // Diffuse light from visible neighbours in the receiver hemisphere.
        // Limit isolated highlights before integrating nearby diffuse light.
        float cosine=max(0.,dot(delta,n)-bias)*inv;
        if(cosine>.015){
          vec3 light=textureLod(image,at,0.).rgb;
          float transfer=cosine*(1.-smoothstep(.25,9.,r2));
#ifdef SCENE_HDR
          // Nearby luminaires and shop walls cast a stronger local return.
          // Bound total energy where many taps land on the same emitter.
          // Finite source radius bounds the inverse-square falloff.
          // A sill, wheel or shoe can block several depths on the same
          // bearing. Keep the strongest local blocker per half slice.
          float closeHit=cosine*(1.-smoothstep(.0025,.16,r2));
          nearest=max(nearest,closeHit*exposure);
          transfer*=exposure*(2.6/(1.+1.45*r2));
          contact+=transfer;
#endif
#ifdef SCENE_HDR
          // Compress all channels together. A saturated lamp should still
          // return its colour after the highlight has reached the ceiling.
          vec3 source=sceneLight(light);
          float peak=max(max(source.r,source.g),source.b);
          bounce+=source*(transfer*min(1.,2.5/max(.001,peak)));
#else
          bounce+=min(sceneLight(light),vec3(2.5))*transfer;
#endif
        }
#endif
      }
#ifdef SCENE_HDR
      nearBlock+=nearest;
#endif
      float clearArc=.5*(nz+x*(side==0?theta:3.14159265-theta));
      openArc+=clearArc;
      visibility+=horizon==base ? clearArc : arc(clamp(horizon,-1.,1.),x,nz);
    }
    dir=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*dir;
  }
  float fade=1.-smoothstep(27.,shadeEnd,-p.z);
  float ao=clamp(1.-visibility/max(openArc,.0001),0.,1.)*fade;
#ifdef COLOR_BOUNCE
  // Keep incident light and obscurance separate, so a bright shop can
  // illuminate dark paving even when its wall blocks most of the sky.
  #ifdef SCENE_HDR
  // Fade subpixel contacts before thin details start to shimmer.
  float tight=nearBlock*(.5/float(slices))*(1.-smoothstep(10.,32.,-p.z));
  ao+=.68*tight*(1.-ao)*fade;
  bounce/=max(1.,contact*(2.4/float(slices*steps)));
  #endif
  gl_FragColor=vec4(min(bounce*(fade*.148*12./float(slices*steps)),vec3(.48)),ao);
  float mask=1.-textureLod(image,uv,0.).a;
  if(mask>.035 && fade>.01)reflection=traceReflection(p,n,noise,mask)*fade;
#else
  float scaled=-p.z*(255./rangeEnd);
  gl_FragColor=vec4(ao,floor(scaled)/255.,fract(scaled),1.);
#endif
}`;
const display = `
// Grade luma after the display transfer. Work in display
// space to keep lit signs neutral, with a gentle toe, a shoulder on bright
// skies and subtle separation of cool shadows and warm sunlight.
vec3 printGrade(vec3 rgb){
  const vec3 luma=vec3(.2126,.7152,.0722);
  float y=dot(rgb,luma);
  float mid=4.*y*(1.-y);
  float toe=.014*(1.-smoothstep(.0,.28,y));
  float shoulder=.032*smoothstep(.71,1.,y);
  float value=y+mid*(.104*(y-.42))+toe-shoulder;
  float shadow=1.-smoothstep(.12,.56,y);
  float warm=smoothstep(.42,.82,y);
  vec3 split=mix(vec3(-.017,.004,.019)*shadow,vec3(.035,.006,-.033),warm)*mid;
  vec3 chroma=(rgb-y)*(1.+.067*mid-.12*shadow-.18*warm)+split;
  // Compress out-of-gamut chroma instead of clipping individual primaries.
  float peak=max(max(chroma.r,chroma.g),chroma.b);
  float low=min(min(chroma.r,chroma.g),chroma.b);
  float room=min((1.-value)/max(peak,.0001),value/max(-low,.0001));
  return vec3(value)+chroma*min(1.,room);
}
`;
const composite = depth + display + `
uniform sampler2D image, obscurance;
uniform float crisp;
#ifndef TEMPORAL
${rushShader}
#endif
${accumulation}
#ifdef CINEMATIC
uniform sampler2D glow[3];
#ifdef SCENE_HDR
uniform sampler2D adaptation;
uniform vec3 sunScreen, hazeTint;
// Integrate sunlight over the visible air between the camera and the
// surface. Occluders on the path to the projected sun break up the halo.
vec3 aerialLight(float z,float openSky){
  if(sunScreen.z<=0. || z<2.)return vec3(0.);
  vec2 ray=sunScreen.xy-vUv;
  vec2 size=vec2(textureSize(sceneDepth,0));
  float angle=length(ray*size/size.y);
  if(angle>.64)return vec3(0.);
  float lobe=(1.-smoothstep(.14,.64,angle))/(1.+32.*angle*angle);
  return hazeTint*(sunScreen.z*lobe*openSky*(1.-exp(-.032*(z-2.))));
}
#endif
#endif
#ifdef COLOR_BOUNCE
uniform sampler2D reflections;
uniform bool sparse;
// Each bilinear lookup covers a 2x2 block. The four blocks
// cover every tap of the bilateral filter. Both diffuse radiance
// and obscurance are nonnegative, so cannot cancel.
bool emptyLight(vec2 first, vec2 size){
  vec4 sum=textureLod(obscurance,(first+1.)/size,0.)
          +textureLod(obscurance,(first+vec2(3.,1.))/size,0.)
          +textureLod(obscurance,(first+vec2(1.,3.))/size,0.)
          +textureLod(obscurance,(first+3.)/size,0.);
  return all(equal(sum,vec4(0.)));
}
#endif
void main() {
  vec4 color = texture2D(image, vUv);
  // The world was drawn smaller than the canvas (renderer.viewScale, a frame guard step). Enlarging it softens every edge:
  // give back that contrast, but never beyond what the four neighbours show, so that no edge grows a halo.
  if(crisp>0.){
    vec2 px=1./vec2(textureSize(image,0));
    vec3 n=textureLod(image,vUv+vec2(0.,px.y),0.).rgb, s=textureLod(image,vUv-vec2(0.,px.y),0.).rgb;
    vec3 e=textureLod(image,vUv+vec2(px.x,0.),0.).rgb, w=textureLod(image,vUv-vec2(px.x,0.),0.).rgb;
    vec3 lo=min(color.rgb,min(min(n,s),min(e,w))), hi=max(color.rgb,max(max(n,s),max(e,w)));
    color.rgb=clamp(color.rgb+(color.rgb-(n+s+e+w)*.25)*crisp,lo,hi);
  }
  vec3 sourceLight=sceneLight(color.rgb);
  float rawDepth = texture2D(sceneDepth, vUv).x;
  float z = linearDepth(rawDepth);
  bool loose=false;
#ifndef TEMPORAL
  // With a history the blur comes last (temporal-light.js), or the history would sharpen it again.
  if(rush!=vec3(0.)){
    vec2 shift=rushShift(vUv,z), run=shift*vec2(textureSize(image,0));
    if(dot(run,run)>1.){
      // Where the picture runs over three pixels and more, one soft look at the shade is enough.
      loose=dot(run,run)>9.;
      vec4 sum=vec4(sourceLight,1.);
      float phase=rushPhase();
      int looks=rushLooks(run);
      for(int i=0;i<looks;i++){
        vec2 uv=vUv+shift*((float(i)+phase)/float(looks)-.5);
        if(aroundFlyer(uv) && onFlyer(uv,linearDepth(textureLod(sceneDepth,uv,0.).x))) continue;
        sum+=vec4(sceneLight(textureLod(image,uv,0.).rgb),1.);
      }
      sourceLight=sum.rgb/sum.a;
    }
  }
#endif
  vec3 radiance=sourceLight;
  vec2 size = vec2(textureSize(obscurance, 0));
  vec2 at = vUv * size;
  // A box three cells wide around this pixel touches four cells per axis.
  vec2 first = floor(at - 1.5), part = at - 1.5 - first;
  bool gather = z < mix(rangeEnd,32.,nearer);
#ifdef COLOR_BOUNCE
  float mask=1.-color.a;
  // Skip the extra test on dense streets. In open areas a reflective
  // surface still needs the full kernel even without diffuse light.
  if(sparse && gather && !loose && mask<=.035) gather=!emptyLight(first,size);
#endif
  if (gather) {
    float blocked = 0.;
#ifdef COLOR_BOUNCE
    vec2 fullSize = vec2(textureSize(sceneDepth, 0));
    vec2 pixelSize = 1. / fullSize;
    vec3 indirect=vec3(0.);
    vec4 ray=vec4(0.);
    float rayWeights=0., agreed=0., asked=0.;
    float clarity=smoothstep(.07,.46,mask);
#endif
    float weights = .001;
    if (loose) {
      vec4 tap=textureLod(obscurance,vUv,0.);
      weights=3.;
#ifdef COLOR_BOUNCE
      blocked=3.*tap.a;
      indirect=3.*tap.rgb;
      if(mask>.035){ ray=2.*textureLod(reflections,vUv,0.); rayWeights=2.; }
#else
      blocked=3.*tap.r;
#endif
    } else for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
      vec2 cell = first + vec2(x,y) + .5;
      vec4 tap = textureLod(obscurance, cell / size, 0.);
#ifdef COLOR_BOUNCE
      // NEAREST selects floor(uv * fullSize). Break exact ties towards
      // the next pixel, or address the pixel centre on finer grids.
#ifdef DIRECT_DEPTH
      vec2 depthUV = cell / size + vec2(1. / 8388608.);
#else
      vec2 depthUV = (floor(cell * fullSize / size) + .5) * pixelSize;
#endif
      float depthAtTap = linearDepth(textureLod(sceneDepth, depthUV, 0.).x);
#else
      float depthAtTap = dot(tap.gb, vec2(1., 1./255.)) * rangeEnd;
      tap.a = tap.r;
#endif
      float dz = (depthAtTap - z) / (.058 + .018 * z);
      vec2 delta = cell - at;
      float near = exp2(-dz * dz);
      vec2 cover = vec2(x==0 ? 1.-part.x : x==3 ? part.x : 1., y==0 ? 1.-part.y : y==3 ? part.y : 1.);
      float weight = near * cover.x * cover.y;
      blocked += weight * tap.a;
      weights += weight;
#ifdef COLOR_BOUNCE
      indirect+=weight*tap.rgb;
      if(mask>.035){
        // A clear puddle needs a smaller reconstruction footprint than
        // diffuse bounce. Reuse the bilateral kernel and its depth rejection.
        float soft=near*exp2(-.65*dot(delta,delta)), sharp=soft*soft;
        float w=mix(soft,sharp*sharp,clarity);
        vec4 found=textureLod(reflections,cell/size,0.);
        ray+=w*found;
        rayWeights+=w;
        agreed+=soft*found.a;
        asked+=soft;
      }
#endif
    }
    // A single sample on a narrow depth edge should not black out a kerb.
    weights=max(weights,3.);
    float occluded=blocked/weights;
#ifdef SCENE_HDR
    // Keep contact shade in narrow joints. Only the blocked sky term
    // darkens here, reflected light is added separately below.
    float visibility=1.-.98*occluded/(1.+.33*occluded*occluded);
#else
    float visibility=1.-1.25*occluded/(1.+.55*occluded*occluded);
#endif
#ifdef COLOR_BOUNCE

    // Approximate diffuse reflectance from display RGB, allowing for the
    // missing unlit albedo on the shadowed side of the receiver.
    float floorLight=.012+.065*smoothstep(.003,.064,max(max(radiance.r,radiance.g),radiance.b));
#ifdef SCENE_HDR
    // The occluded part of the sky is replaced by light from neighbours.
    // Preserve the colour of that light on dark receivers. Pale shop fronts
    // must not add a second full diffuse response on already bright surfaces.
    vec3 incoming=indirect/weights;
    vec3 response=radiance/(1.+radiance*.74);
    // A shop recess catches the colour of the pavement even in shade.
    // Keep the return out of deep contact seams and reflective panes.
    float dim=1.-smoothstep(.04,.42,dot(radiance,vec3(.2126,.7152,.0722)));
    float recess=smoothstep(.045,.34,occluded)*(1.-smoothstep(.48,.9,occluded));
    float fill=dim*recess*(1.-clarity);
    vec3 returned=incoming*(floorLight*(1.+.85*occluded+1.65*fill)+1.08*response);
    returned*=1.-.52*smoothstep(.42,.86,occluded);
    radiance=radiance*visibility+returned;
#else
    radiance=radiance*visibility+(indirect/weights)*(floorLight+.86*radiance);
#endif
    if(mask>.035 && ray.a>.001){
      float confidence=clamp(ray.a/max(rayWeights,mix(1.8,.64,clarity)),0.,1.);
      // Rays of neighbouring pixels start at different distances and may step over a thin post. In clear glass, where hardly
      // anything is averaged, that left rows of dots: a reflection counts there as far as the rays around it agree.
      if(asked>0.)confidence=mix(confidence,smoothstep(.45,.85,agreed/asked),clarity);
      radiance=mix(radiance,ray.rgb/ray.a,.89*mask*confidence);
    }
#else
    radiance*=visibility;
#endif
  }
#ifdef CINEMATIC
  // Veiling glare fades into the shoulder. Keep whites neutral and
  // avoid raising the black level throughout the whole scene.
  vec4 nearGlow=texture2D(glow[0],vUv);
  vec3 spill=nearGlow.rgb*.055
            +texture2D(glow[1],vUv).rgb*.068
            +texture2D(glow[2],vUv).rgb*.092;
#ifdef SCENE_HDR
  // Combine the reflected scene and scattered light before the single
  // display transform. Three supplies the same ACES preset as direct mode.
  float gain=exp2(texture2D(adaptation,vec2(.5)).r);
  radiance=(radiance+.52*spill+aerialLight(z,nearGlow.a))*gain;
#else
  radiance+=spill*(1.-clamp(radiance,0.,1.));
#endif
#endif
#ifdef SCENE_HDR
  #ifdef TEMPORAL
    vec3 stable=accumulate(radiance,sourceLight,rawDepth,z,gain,clamp(1.-color.a,0.,1.));
    gl_FragColor=vec4(stable,min(z,65000.));
    return;
  #endif
  #ifdef TONE_MAPPING
    radiance=toneMapping(radiance);
  #endif
  color.rgb=linearToOutputTexel(vec4(radiance,1.)).rgb;
#else
  color.rgb=sqrt(radiance);
#endif
  gl_FragColor = vec4(printGrade(clamp(color.rgb,0.,1.)),1.);
}`;

// Cell centres are (2i+1)/(2*cells). Their smallest nonzero distance
// from a pixel edge is at least gcd(pixels,cells)/(2*pixels*cells).
// Keep four float32 steps of clearance for rounding and the one-step
// tie break. The gather pass also needs an exact half-integer product.
export function directDepthAxis(pixels, cells) {
  let a = pixels, b = cells;
  while (b) [a, b] = [b, a % b];
  return pixels * cells <= 2 ** 23 && pixels * cells <= a * 2 ** 20;
}

export function createStreetAO(T, renderer, camera, tracePass = { value: 0 }, city) {
  let meadow;
  const lighting = city && createCityLight(T, renderer, camera, city);
  const bounce = !!renderer.extensions?.has('EXT_color_buffer_float');
  function worldTarget(samples) {
    const rt = new T.WebGLRenderTarget(1,1,{
      depthTexture:new T.DepthTexture(1,1), samples:samples || 4,
      ...(samples ? { type:T.HalfFloatType, internalFormat:'RGBA16F' }
                  : { colorSpace:renderer.outputColorSpace, internalFormat:'RGBA8' }),
    });
    // The legacy target uses the display shader path. Regular offscreen
    // targets keep linear RGB and defer tone mapping until the composite.
    rt.isXRRenderTarget = !samples;
    return rt;
  }
  let scene = worldTarget(0), hdrSamples, hdr = false;
  // setSize() leaves the depth texture at its old size until the target is bound. The street capture below runs before that and reads the depth
  // through the river mirror: storage of the old size was made then, could not grow or shrink any more, and the whole picture stayed black.
  function fitDepth(width, height) {
    const depth = scene.depthTexture, image = depth.image;
    if (image.width === width && image.height === height) return;
    image.width = width; image.height = height;
    depth.needsUpdate = true;
  }
  function supportedSamples() {
    if (!bounce) return 0;
    const gl = renderer.getContext();
    const counts = gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES);
    return counts.includes(4) ? 4 : counts.includes(2) ? 2 : 0;
  }
  // Offscreen linear output selects another Three program for each
  // material. Submit the scene variants once and keep drawing the
  // display path while the driver links them in the background.
  let warming, nextProgram = 0, ready = false;
  function prepareHDR() {
    if (ready || !city || !renderer.extensions?.has('KHR_parallel_shader_compile')) return true;
    if (!warming) {
      const preview = new T.WebGLRenderTarget(1,1,{ depthBuffer:false });
      const previous = renderer.getRenderTarget();
      try {
        renderer.setRenderTarget(preview);
        const start = renderer.info.programs.length;
        renderer.compile(city.scene,camera);
        warming = renderer.info.programs.slice(start);
        // Yield before the first completion query so the command buffer flushes.
        if (warming.length) return false;
      } finally {
        renderer.setRenderTarget(previous);
        preview.dispose();
      }
    }
    // Three caches a successful link check. Resume at the first unfinished
    // program and ignore materials released while another preset was active.
    const live = new Set(renderer.info.programs);
    while (nextProgram < warming.length) {
      const program = warming[nextProgram];
      if (live.has(program) && !program.isReady()) return false;
      nextProgram++;
    }
    // Keep uniform discovery together while the GPU queue is clear. Spreading
    // these reads across city draws made the driver drain the queue repeatedly.
    for (const program of warming) if (live.has(program)) program.getUniforms();
    warming = null;
    ready = true;
    return true;
  }
  const half = new T.WebGLRenderTarget(1, 1, {
    ...(bounce && { type: T.HalfFloatType, count: 2 }),
    depthBuffer: false, minFilter: bounce ? T.LinearFilter : T.NearestFilter,
    magFilter: bounce ? T.LinearFilter : T.NearestFilter,
  });
  const clip = new T.Vector2(), projection = new T.Vector2(), gatherSize = new T.Vector2();
  function pass(fragmentShader, uniforms) {
    return new T.ShaderMaterial({
      defines: bounce ? { COLOR_BOUNCE: 1 } : {},
      vertexShader, fragmentShader, depthWrite: false, depthTest: false, toneMapped: false,
      uniforms: { sceneDepth: { value: scene.depthTexture }, clipPlanes: { value: clip }, ...uniforms },
    });
  }
  const ao = pass(occlusion, { samplePhase: { value:0 }, image: { value: scene.texture }, projection: { value: projection }, gatherSize: { value: gatherSize } });
  const sparse = { value:false };
  const resolve = pass(composite, { sparse, crisp: { value: 0 }, image: { value: scene.texture }, obscurance: { value: half.texture },
    ...(bounce && { reflections: { value: half.textures[1] } }) });
  const motion = createRush(T, camera, city?.flight);
  Object.assign(resolve.uniforms, motion.uniforms);
  ao.uniforms.nearer = motion.uniforms.nearer;
  const sunScreen = new T.Vector3(), hazeTint = new T.Vector3();
  resolve.uniforms.sunScreen = { value: sunScreen };
  resolve.uniforms.hazeTint = { value: hazeTint };
  function projectSun() {
    const sun = city?.sunPosition?.value, weather = city?.weather;
    sunScreen.z = 0;
    if (!sun || city.env.tod === 'night' || city.env.cutaway || sun.y < -.07) return;
    const e = camera.matrixWorldInverse.elements;
    const forward = -(sun.x*e[2]+sun.y*e[6]+sun.z*e[10]);
    if (forward <= .2) return;
    const x = .5 + .5*projection.x*(sun.x*e[0]+sun.y*e[4]+sun.z*e[8])/forward;
    const y = .5 + .5*projection.y*(sun.x*e[1]+sun.y*e[5]+sun.z*e[9])/forward;
    const edge = Math.min(x,y,1-x,1-y);
    const clear = 1-Math.max(weather?.cloudO || 0, weather?.wet || 0, weather?.snow || 0);
    const warm = Math.max(0, 1-3*Math.max(0,sun.y));
    hazeTint.set(.105+.135*warm,.106+.036*warm,.115-.056*warm);
    sunScreen.set(x,y,Math.min(1,edge*13)*clear*Math.min(1,(sun.y+.07)*12));
  }
  let glow, temporal, phase=0;
  function resetHistory(width,height) {
    temporal?.dispose();
    temporal = null;
    delete ao.defines.TEMPORAL;
    ao.needsUpdate = true;
    delete resolve.defines.TEMPORAL;
    resolve.needsUpdate = true;
    // Up to 128 MiB for two histories. Above 3 MP the single-sample world
    // frees more than this in MSAA colour and depth storage. Keep single-frame
    // HDR if the driver rejects an attachment or the display is larger.
    if (!hdr || width*height>8388608) return;
    const history = createTemporal(T,camera,resolve,vertexShader,display,city?.lake,motion);
    if (!history.allocate(renderer,width,height,complete)) {
      history.dispose();
      return;
    }
    temporal = history;
    ao.defines.TEMPORAL = resolve.defines.TEMPORAL = 1;
  }
  function setCinematic(active) {
    if (active === !!glow) return;
    const nextHDR = active && hdrSamples > 0;
    if (hdr !== nextHDR) {
      scene.dispose();
      hdr = nextHDR;
      scene = worldTarget(hdr ? hdrSamples : 0);
      resolve.toneMapped = hdr;
    }
    if (active) {
      glow = createGlow(T, vertexShader, hdr, scene.depthTexture, clip, sunScreen);
      resolve.uniforms.glow = { value: glow.textures };
      if (hdr) resolve.uniforms.adaptation = glow.adaptation;
    } else {
      glow.dispose();
      glow = null;
      delete resolve.uniforms.glow;
      delete resolve.uniforms.adaptation;
    }
    for (const material of [ao, resolve]) {
      material.uniforms.image.value = scene.texture;
      material.uniforms.sceneDepth.value = scene.depthTexture;
      if (active) material.defines.CINEMATIC = 1;
      else delete material.defines.CINEMATIC;
      if (hdr) material.defines.SCENE_HDR = 1;
      else delete material.defines.SCENE_HDR;
      material.needsUpdate = true;
    }
  }
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), ao);
  quad.frustumCulled = false;
  const ortho = new T.OrthographicCamera();
  const overlay = new T.Group(); // borrows the name sprites of the scene for one draw, they keep their parent
  overlay.matrixWorldAutoUpdate = false;
  // Check allocations on resize only. Low-memory devices can reject MSAA
  // attachments even if the same size worked for the default framebuffer.
  function complete() {
    const gl = renderer.getContext();
    return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  }
  // A smaller picture comes from smaller world targets (renderer.viewScale, set by the frame guard in ui/menu.js). The canvas keeps its size:
  // changing it waits for the graphics process twice, about 300 ms in one frame on the reference Mac. The check below waits as well (60 ms),
  // so a size that fits inside one that was already accepted in the same format is not asked again.
  const proven = { width:0, height:0, kind:'' };
  const known = (width, height, kind) => proven.kind === kind && width <= proven.width && height <= proven.height;
  return {
    render(draw, cinematic = city?.env.quality === 'cinematic', indoor = false) {
      const shrink = Math.min(1, renderer.viewScale || 1);
      resolve.uniforms.crisp.value = crispFor(shrink);
      const width = Math.max(1, Math.floor(renderer.domElement.width*shrink)), height = Math.max(1, Math.floor(renderer.domElement.height*shrink));
      if (cinematic) {
        hdrSamples ??= supportedSamples();
        if (hdrSamples && !prepareHDR()) cinematic = false;
      }
      const resized = scene.width !== width || scene.height !== height || cinematic !== !!glow;
      // setSize reuses the target object but replaces the attachments. A
      // switch to single sampling would read the image being drawn.
      const previous = city?.scene.userData.mirror;
      if (resized && previous) {
        previous.ready = false;
        previous.target = previous.texture = previous.depth = null;
      }
      setCinematic(cinematic);
      scene.setSize(width, height);
      fitDepth(width, height);
      sparse.value = !indoor && lighting?.update() === true;
      if (!indoor && cinematic && city?.coverAt && !meadow) meadow=createMeadow(T,camera,city);
      meadow?.update(!indoor && cinematic && !city.env.cutaway);
      const reset = renderer.info.autoReset;
      try {
        if (resized) {
          resetHistory(width,height);
          // At high density subpixel jitter replaces the multisample buffer.
          // Keep MSAA if the driver cannot allocate the history pair.
          const samples = hdr && temporal && width*height>3000000 ? 0 : hdr ? hdrSamples : 4;
          if (scene.samples !== samples) {
            scene.dispose();
            scene.samples = samples;
          }
        }
        const kind = hdr + '/' + scene.samples, seen = known(width, height, kind);
        renderer.setRenderTarget(scene);
        if (resized && !seen && !complete()) {
          if (!hdr) return false;
          // Retry the original display target before drawing anything.
          renderer.setRenderTarget(null);
          hdrSamples = 0;
          setCinematic(false);
          setCinematic(true);
          resetHistory(width,height);
          scene.setSize(width,height);
          fitDepth(width,height);
          renderer.setRenderTarget(scene);
          if (!complete()) return false;
        }
        // Scale only the lighting gather. The world, resolve and HUD keep
        // their native dimensions. Limit the temporal pass to the pixel
        // count of 1200 x 675, including on portrait and ultrawide displays.
        const density = cinematic ? (temporal ? .5625 : .75) : city?.env.quality === 'ultra' ? .55 : .5;
        const scale = temporal ? Math.min(density, Math.sqrt(810000/(width*height)))
          : Math.max(.5,Math.min(density,1920/Math.max(width,height)));
        gatherSize.set(Math.ceil(width*scale),Math.ceil(height*scale));
        if (resized || half.width!==gatherSize.x || half.height!==gatherSize.y) {
          // resetHistory already invalidates the resolve shader on resize.
          if (temporal && directDepthAxis(width, gatherSize.x) && directDepthAxis(height, gatherSize.y))
            resolve.defines.DIRECT_DEPTH = 1;
          else delete resolve.defines.DIRECT_DEPTH;
          half.setSize(gatherSize.x,gatherSize.y);
          renderer.setRenderTarget(half);
          if (!seen && !complete()) return false;
          renderer.setRenderTarget(scene);
        }
        if (!seen) Object.assign(proven, { width, height, kind:hdr + '/' + scene.samples });
        renderer.worldPass = true;
        // In flight the place names go on the finished picture, or the blur would smear them.
        const names = !indoor && city?.flight?.() ? city.labels?.filter(s => s.visible) : null;
        if (names) for (const s of names) s.visible = false;
        tracePass.value = hdr ? 2 : bounce ? 1 : 0;
        let output = null;
        if (temporal) {
          // Crossing the stairwell changes scenes even with a stationary camera.
          output = temporal.draw(draw,width,height,indoor ? 'metro' : city?.env.tod);
          phase = (phase + .618033989) % 1;
        } else draw();
        if (names) for (const s of names) s.visible = true;
        ao.uniforms.samplePhase.value = temporal ? phase : 0;
        tracePass.value = 0;
        if (city) {
          // The river reflects this frame in the next one. A single-sample
          // target would be read while it is drawn, so only resolved ones count.
          const mirror = city.scene.userData.mirror ||= { vp:new T.Matrix4() };
          mirror.target = mirror.texture = mirror.depth = null;
          mirror.ready = !indoor && scene.samples > 0;
          if (mirror.ready) Object.assign(mirror,{ target:scene, texture:scene.texture, depth:scene.depthTexture, linear:hdr, camera });
          mirror.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
          mirror.near = camera.near;
        }
        clip.set(camera.near, camera.far);
        const m = camera.projectionMatrix.elements;
        projection.set(m[0], m[5]);
        if (indoor) sunScreen.z = 0;
        else if (hdr) projectSun();
        renderer.info.autoReset = false;
        motion.update();
        glow?.draw(renderer, quad, ortho, scene);
        renderer.setRenderTarget(half);
        quad.material = ao;
        renderer.render(quad, ortho);
        renderer.setRenderTarget(output);
        quad.material = resolve;
        renderer.render(quad, ortho);
        if (temporal) {
          renderer.setRenderTarget(null);
          quad.material = temporal.present;
          renderer.render(quad, ortho);
          temporal.commit();
        }
        if (names?.length) {
          const clears = renderer.autoClear;
          overlay.children = names;
          renderer.autoClear = false;
          try { renderer.render(overlay, camera); } finally { renderer.autoClear = clears; overlay.children = []; }
        }
        return true;
      } finally {
        tracePass.value = 0;
        renderer.info.autoReset = reset;
        if (renderer.getRenderTarget()) renderer.setRenderTarget(null);
      }
    },
    dispose() {
      renderer.worldPass = false;
      if (city) delete city.scene.userData.mirror;
      temporal?.dispose();
      glow?.dispose();
      lighting?.dispose();
      meadow?.dispose();
      scene.dispose(); half.dispose();
      quad.geometry.dispose(); ao.dispose(); resolve.dispose();
    },
  };
}
