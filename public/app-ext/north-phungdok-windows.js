// One household code selects the stain, tiles, curtains and evening light.
// Each pane uses four vertices. Its left and right jamb always agree.
export function finishes(T,g,lots){
  const lot=new T.InstancedBufferAttribute(new Uint8Array(lots.map((p,i)=>p[2]+4*i)),1);
  g.setAttribute('kpPhungdok',lot);
}
export function lights(mat,hour){
  mat.customProgramCacheKey=()=>'kp-phungdok-glass';
  mat.onBeforeCompile=s=>{
    s.uniforms.kpHour=hour;
    s.vertexShader=`
#ifdef USE_INSTANCING
  attribute float kpPhungdok;
#endif
uniform float kpHour;
varying float kpRoom;
`+s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
    kpRoom=0.;
    vec2 spot=vec2(vMapUv.x,1.-vMapUv.y)*vec2(512.,256.);
    float home=1.;
    #ifdef USE_INSTANCING
      home=kpPhungdok;
      float tone=mod(home,4.);
      if (spot.x<159.) {
        if (spot.y<63.) {
          if(tone>2.5)vColor.rgb*=vec3(.117,.51,1.33);
          else vColor.rgb*=tone>1.5?vec3(.76,.69,.58):
            tone<.5?vec3(.95,.56,.55):vec3(.64,.41,.54);
        } else {
          vColor.rgb*=tone>2.5?vec3(.51,1.12,1.95):
            tone>1.5?vec3(1.02,1.03,.81):
            tone<.5?vec3(.96,.61,.57):vec3(1.34,1.76,1.27);
        }
      }
    #endif
    if (spot.x>161. && spot.x<319. && spot.y<63.) {
      float pane=floor((spot.x-161.)/53.);
      float seed=fract(home*.38196+pane*.4815);
      float next=mod(pane+floor(home*.77),3.);
      vMapUv.x+=(next-pane)*53./512.;
      float am=smoothstep(4.7+seed,5.5+seed,kpHour)*(1.-smoothstep(6.,7.,kpHour));
      float pm=smoothstep(17.2+seed,18.2+seed,kpHour)
        *(1.-smoothstep(20.+seed*2.,21.2+seed*2.,kpHour));
      kpRoom=step(seed,.58)*max(pm,am)*(.88-.29*seed);
    }`);
    s.fragmentShader='varying float kpRoom;\n'+s.fragmentShader.replace(
      '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=kpRoom*vec3(1.,.62,.33)*(.127+diffuseColor.rgb);`);
  };
}
