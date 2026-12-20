// Meter the world before glare, tone mapping and HUD composition. A pair of
// one-pixel textures keeps the adaptation history entirely on the GPU.
const meter = `
uniform sampler2D source, history;
uniform float exposure, dt;
void main(){
  float logSum=0., weights=0.;
  for(int y=0;y<8;y++) for(int x=0;x<12;x++){
    vec2 uv=(vec2(x,y)+.5)/vec2(12.,8.);
    vec2 offset=uv-.5;
    float weight=1./(1.+12.*dot(offset,offset));
    float luma=dot(texture2D(source,uv).rgb,vec3(.2126,.7152,.0722))*exposure;
    logSum+=log2(clamp(luma,.008,2.))*weight;
    weights+=weight;
  }
  // Preserve the time-of-day exposure. A dark street should still read as night.
  float target=clamp((log2(.13)-logSum/weights)*.19,-.46,.38);
  float ev=target;
  if(dt>0.){
    float previous=texture2D(history,vec2(.5)).r;
    float rate=target<previous?3.8:1.45;
    ev=mix(previous,target,1.-exp(-rate*dt));
  }
  gl_FragColor=vec4(ev,0.,0.,1.);
}`;

const filter = `
varying vec2 vUv;
uniform sampler2D source;
uniform bool extract;
#ifdef SCENE_HDR
uniform float exposure;
uniform sampler2D adaptation;
uniform highp sampler2D sceneDepth;
uniform vec2 clipPlanes;
uniform vec3 sunScreen;
// Store the slowly varying sun visibility in the first glow level's
// unused alpha. The full-size composite still evaluates the exact surface
// depth and angular falloff. No additional targets or world draws.
float visibleSky(){
  if(!extract || sunScreen.z<=0.)return 0.;
  vec2 ray=sunScreen.xy-vUv;
  vec2 size=vec2(textureSize(sceneDepth,0));
  if(length(ray*size/size.y)>.65)return 0.;
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  float visibility=0.;
  const int taps=20;
  for(int i=0;i<taps;i++){
    float t=(float(i)+jitter)/float(taps);
    float d=textureLod(sceneDepth,vUv+ray*(t*t),0.).x;
    float z=clipPlanes.x*clipPlanes.y/mix(clipPlanes.y,clipPlanes.x,d);
    visibility+=smoothstep(125.,1100.,z)*(1.5-t);
  }
  return visibility/float(taps);
}
#endif
float peakScale;
vec3 lightAt(vec2 uv) {
  vec3 c=texture2D(source,uv).rgb;
  if(!extract)return c;
#ifdef SCENE_HDR
  // Keep the hue of highlights above white. Bound fireflies from the sun disc.
  c=clamp(c,0.,32.);
  float peak=max(c.r,max(c.g,c.b))*peakScale;
  return c*smoothstep(.52,1.65,peak);
#else
  float peak=max(c.r,max(c.g,c.b));
  return c*c*smoothstep(.65,1.,peak);
#endif
}
void main(){
#ifdef SCENE_HDR
  // All nine taps share one exposure reading.
  if(extract)peakScale=exposure*exp2(texture2D(adaptation,vec2(.5)).r);
#endif
  vec2 texel=1./vec2(textureSize(source,0));
  vec2 d=texel*(extract?1.:1.55);
  vec3 c=lightAt(vUv)*4.;
  c+=2.*(lightAt(vUv+vec2(d.x,0.))+lightAt(vUv-vec2(d.x,0.))
        +lightAt(vUv+vec2(0.,d.y))+lightAt(vUv-vec2(0.,d.y)));
  c+=lightAt(vUv+d)+lightAt(vUv-d)+lightAt(vUv+vec2(d.x,-d.y))+lightAt(vUv+vec2(-d.x,d.y));
  float visibility=1.;
#ifdef SCENE_HDR
  visibility=visibleSky();
#endif
  gl_FragColor=vec4(c/16.,visibility);
}`;

export function createGlow(T, vertexShader, hdr, sceneDepth, clipPlanes, sunScreen) {
  const target = (format=T.RGBAFormat) => new T.WebGLRenderTarget(1,1,{ format, depthBuffer:false, ...(hdr && { type:T.HalfFloatType }) });
  const levels = [target(),target(),target()];
  const adaptation = { value:null }, exposure = { value:1 };
  const pass = (fragmentShader, uniforms) => new T.ShaderMaterial({
    defines: hdr ? { SCENE_HDR:1 } : {}, uniforms, vertexShader, fragmentShader,
    depthTest:false, depthWrite:false, toneMapped:false,
  });
  const uniforms = { source:{ value:null }, extract:{ value:false }, exposure, adaptation };
  if (hdr) Object.assign(uniforms, {
    sceneDepth:{ value:sceneDepth }, clipPlanes:{ value:clipPlanes }, sunScreen:{ value:sunScreen },
  });
  const material = pass(filter,uniforms);
  const metering = hdr && pass(meter,{ source:uniforms.source, exposure, history:{ value:null }, dt:{ value:0 } });
  let previousEV = hdr && target(T.RedFormat), nextEV = hdr && target(T.RedFormat), last;
  return {
    adaptation,
    textures: levels.map(rt => rt.texture),
    draw(renderer, quad, camera, scene, now=performance.now()) {
      if (hdr) {
        const elapsed=(now-last)*.001;
        last=now;
        metering.uniforms.dt.value=elapsed>0 && elapsed<1 ? Math.min(.1,elapsed) : 0;
        metering.uniforms.history.value=previousEV.texture;
        exposure.value=renderer.toneMappingExposure;
        uniforms.source.value=scene.texture;
        quad.material=metering;
        renderer.setRenderTarget(nextEV);
        renderer.render(quad,camera);
        adaptation.value=nextEV.texture;
        [previousEV,nextEV]=[nextEV,previousEV];
      }
      quad.material = material;
      let previous = scene;
      for (const target of levels) {
        const first = previous === scene;
        const divisor = first ? 4 : 2;
        target.setSize(Math.ceil(previous.width/divisor), Math.ceil(previous.height/divisor));
        uniforms.source.value = previous.texture;
        uniforms.extract.value = first;
        material.uniformsNeedUpdate = true;
        renderer.setRenderTarget(target);
        renderer.render(quad,camera);
        previous = target;
      }
    },
    dispose() {
      if (hdr) { metering.dispose(); previousEV.dispose(); nextEV.dispose(); }
      material.dispose();
      for (const target of levels) target.dispose();
    },
  };
}
