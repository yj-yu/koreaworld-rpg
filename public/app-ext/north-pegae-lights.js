// The dial and lit enamel share the same batch as the unlit steps.
// Only two hand directions change with the clock.
export function lamps(mat){
  const lamp={value:0},arms={value:[0,1,0,1]};
  mat.customProgramCacheKey=()=>'pegae-dial';
  mat.onBeforeCompile=s=>{
    s.uniforms.kpLamp=lamp;s.uniforms.kpHands=arms;
    s.vertexShader='varying vec3 kpPlate;\n'+s.vertexShader.replace(
      '#include <uv_vertex>',`#include <uv_vertex>
      vec2 at=vec2(vMapUv.x*512.0,(1.0-vMapUv.y)*128.0);
      kpPlate.xy=vec2(9.);
      if(at.x>275.&&at.x<326.&&at.y>75.){
        kpPlate.xy=(at-vec2(300.5,100.5))/24.5;
      }
      kpPlate.z=at.y<71.1 && at.x>8.?0.43:0.;
      if(at.x>404.9&&at.y>108.9)kpPlate.z=1.19;`);
    s.fragmentShader='varying vec3 kpPlate; uniform vec4 kpHands; uniform float kpLamp;\n'+
      s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*kpLamp*kpPlate.z;
      if(kpPlate.x<2.){
        vec2 v=kpPlate.xy;
        float h=length(v-kpHands.xy*clamp(dot(v,kpHands.xy),0.,.52));
        float m=length(v-kpHands.zw*clamp(dot(v,kpHands.zw),0.,.77));
        float ink=smoothstep(.016,.06,min(h-.026,m));
        diffuseColor.rgb*=ink;
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(.71,.62,.436)*kpLamp;
      }`);
  };
  let prior=-1;
  return (sky,hour)=>{
    lamp.value=sky>=17.2||sky<6.91?1:0;
    const minute=Math.floor(hour*60);
    if(prior===minute)return;
    prior=minute;
    const t=minute*Math.PI/360,a=arms.value;
    a[0]=Math.sin(t);a[1]=-Math.cos(t);
    a[2]=Math.sin(12*t);a[3]=-Math.cos(12*t);
  };
}
