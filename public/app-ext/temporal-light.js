import { rushShader } from './rush-blur.js';

// The history contains scene-linear RGB and positive view depth in metres.
// Reproject pixel centres with the unjittered matrices. The taps within each
// pixel move, but the accumulated result always represents the centre.
export const accumulation = `
#ifdef TEMPORAL
uniform sampler2D previousFrame;
uniform mat4 clipToPrevious;
uniform float historyWeight;
uniform bool stationary;

vec3 accumulate(vec3 current, vec3 source, float depth, float z, float gain, float mask){
  if(historyWeight<=0.)return current;
  vec2 uv=vUv;
  vec2 size=vec2(textureSize(image,0));
  float predicted=z;
  vec4 history;
  if(stationary){
    // Histories use unjittered pixel centres. Moving objects still go
    // through the same per-pixel depth and radiance rejection below.
    history=texelFetch(previousFrame,ivec2(gl_FragCoord.xy),0);
  }else{
    vec4 old=clipToPrevious*vec4(2.*vUv-1.,2.*depth-1.,1.);
    if(old.w<=0.)return current;
    uv=.5+.5*old.xy/old.w;
    if(any(greaterThan(abs(uv-.5),.5-.5/size)))return current;
    history=textureLod(previousFrame,uv,0.);
    predicted=old.w*z;
  }
  float error=abs(predicted-history.a)/(.035+.015*predicted);
  if(error>=1.)return current;

  // Local radiance bounds limit trails on passing cars, moving leaves
  // and changing lights without requiring per-object motion vectors.
  // If history already lies inside the tightest possible bounds, none
  // of the four neighbours can change the result (smooth skies and walls).
  vec3 margin=.0018+.065*current;
  vec3 limited=max(history.rgb,vec3(0.));
  if(any(greaterThan(abs(history.rgb-current),margin))){
    vec3 low=source, high=source;
    const vec2 offset4[4]=vec2[4](vec2(0.,1.),vec2(0.,-1.),vec2(-1.,0.),vec2(1.,0.));
    for(int j=0;j<4;j++){
      vec3 c=sceneLight(textureLod(image,vUv+offset4[j]/size,0.).rgb);
      low=min(low,c);
      high=max(high,c);
    }
    limited=clamp(history.rgb,max(vec3(0.),current+gain*(low-source)-margin),
                  current+gain*(high-source)+margin);
  }
  vec3 diff=abs(limited-current)/(.018+current+limited);
  float change=max(diff.r,max(diff.g,diff.b));
  float motion=length((uv-vUv)*size);
  float stability=(1.-smoothstep(.12,1.,error))*(1.-.6*smoothstep(.1,.54,change));
  float weight=mix(.82,.37,smoothstep(.3,15.,motion))*(1.-.42*mask);
  return mix(current,limited,weight*stability*historyWeight);
}
#endif`;

// Eight centred Halton samples, in pixels.
const offsets = [
  [1/16,-1/6],[-3/16,1/6],[5/16,-7/18],[-5/16,-1/18],
  [3/16,5/18],[-1/16,-5/18],[7/16,1/18],[-7/16,7/18],
];

export function createTemporal(T, camera, resolve, vertexShader, display, lake, motion) {
  const frames = [0,1].map(() => new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType, depthBuffer:false,
  }));
  const previousFrame = { value:null }, historyWeight = { value:0 };
  const clipToPrevious = { value:new T.Matrix4() };
  const stationary = { value:false }, lens = new T.Matrix4();
  Object.assign(resolve.uniforms, { previousFrame, historyWeight, clipToPrevious, stationary });
  const source = { value:null };
  const present = new T.ShaderMaterial({
    vertexShader, depthWrite:false, depthTest:false, toneMapped:true,
    uniforms:{ source, ...motion.uniforms },
    fragmentShader:display+`
      varying vec2 vUv;
      uniform sampler2D source;
      ${rushShader}
      void main(){
        vec4 here=texture2D(source,vUv);
        vec3 c=here.rgb;
        if(rush!=vec3(0.)){
          vec2 shift=rushShift(vUv,here.a), run=shift*vec2(textureSize(source,0));
          if(dot(run,run)>1.){
            vec4 sum=vec4(c,1.);
            float phase=rushPhase();
            int looks=rushLooks(run);
            for(int i=0;i<looks;i++){
              vec2 uv=vUv+shift*((float(i)+phase)/float(looks)-.5);
              vec4 look=textureLod(source,uv,0.);
              if(!onFlyer(uv,look.a)) sum+=vec4(look.rgb,1.);
            }
            c=sum.rgb/sum.a;
          }
        }
        #ifdef TONE_MAPPING
          c=toneMapping(c);
        #endif
        c=linearToOutputTexel(vec4(c,1.)).rgb;
        gl_FragColor=vec4(printGrade(clamp(c,0.,1.)),1.);
      }`,
  });
  const previous = new T.Matrix4(), world = new T.Matrix4(), inverse = new T.Matrix4();
  let index=0, sample=0, last=-Infinity, fov, preset;
  return {
    present,
    allocate(renderer, width, height, complete) {
      for (const frame of frames) {
        frame.setSize(width,height);
        renderer.setRenderTarget(frame);
        if (!complete()) return false;
      }
      return true;
    },
    draw(draw, width, height, tod) {
      const now=performance.now(), elapsed=now-last;
      last=-Infinity; // A failed frame must never seed the next one.
      const proj=camera.projectionMatrix, inv=camera.projectionMatrixInverse;
      const e=proj.elements, x=e[8], y=e[9], jitter=offsets[sample];
      // Water reads only the last completed frame. Reject a teleport,
      // a lens change, or a new sky before any world material can sample it.
      if (lake) {
        camera.updateMatrixWorld();
        const a=world.elements, b=camera.matrixWorld.elements;
        const close=(a[12]-b[12])**2+(a[13]-b[13])**2+(a[14]-b[14])**2 < 36;
        const aligned=a[8]*b[8]+a[9]*b[9]+a[10]*b[10]>.91;
        lake.uLakeValid.value=+(elapsed<180 && close && aligned && fov===e[5] && tod===preset);
        lake.uLakeFrame.value=frames[1-index].texture;
        lake.uLakeClip.value.copy(previous);
      }
      inverse.copy(inv);
      try {
        e[8]+=2*jitter[0]/width;
        e[9]+=2*jitter[1]/height;
        inv.copy(proj).invert();
        draw();
      } finally {
        if (lake) {
          lake.uLakeValid.value=0;
          lake.uLakeFrame.value=null;
        }
        e[8]=x;
        e[9]=y;
        inv.copy(inverse);
      }
      const a=world.elements, b=camera.matrixWorld.elements;
      const facing=a[8]*b[8]+a[9]*b[9]+a[10]*b[10];
      const distance=(a[12]-b[12])**2+(a[13]-b[13])**2+(a[14]-b[14])**2;
      const stable=elapsed<180 && facing>.91 && distance<36 && fov===e[5] && tod===preset;
      historyWeight.value=stable ? 1 : 0;
      stationary.value=stable && lens.equals(proj) && world.equals(camera.matrixWorld);
      if (!stationary.value) clipToPrevious.value.multiplyMatrices(previous,camera.matrixWorld).multiply(inv);
      lens.copy(proj);
      previous.multiplyMatrices(proj,camera.matrixWorldInverse);
      world.copy(camera.matrixWorld);
      preset=tod;
      fov=e[5];
      previousFrame.value=frames[1-index].texture;
      source.value=frames[index].texture;
      return frames[index];
    },
    commit() {
      last=performance.now();
      sample=(sample+1)%offsets.length;
      index=1-index;
    },
    dispose() {
      for (const frame of frames) frame.dispose();
      present.dispose();
      for (const key of ['previousFrame','historyWeight','clipToPrevious']) delete resolve.uniforms[key];
    },
  };
}
