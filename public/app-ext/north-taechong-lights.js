import {boards,oak,screen,panes} from './north-taechong-paint.js';

// A small integer for each painted face. The room number and each
// household's lot stay the same when the view switches detail levels.
export function finishes(kit){
  const front=kit.front,patches=[];
  let room=0;
  kit.front=(x,y,z,w,h,col,art,shade)=>{
    const pane=panes.indexOf(art);
    const code=pane>=0?10+3*(room++)+pane:art===boards?1:art===oak?2:art===screen?3:0;
    if(code)patches.push([kit.count,code]);
    front(x,y,z,w,h,col,art,shade);
  };
  return (T,g,count)=>{
    const n=g.attributes.position.count;
    const keys=new Uint8Array(n);
    for(const [first,code]of patches)keys.fill(code,first,first+4);
    g.setAttribute('kpFinish',new T.BufferAttribute(keys,1));
    const lot=new T.InstancedBufferAttribute(new Uint8Array(count),1);
    g.setAttribute('kpLot',lot.setUsage(T.DynamicDrawUsage));
  };
}

// Light the curtain only. No point lights or new shadow passes. The
// combination of three curtains, siding and door colours is estimated.
export function windows(mat,hour){
  mat.customProgramCacheKey=()=>'kp-taechong-windows';
  mat.onBeforeCompile=s=>{
    s.uniforms.kpHour=hour;
    s.vertexShader=`
attribute float kpLot;
attribute float kpFinish;
uniform float kpHour;
varying float kpGlow;
`+s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
    kpGlow=0.;
    if (kpFinish>0.) {
      float paint=fract((kpLot+1.)*.381966);
      if(kpFinish<1.5) vColor.rgb*=mix(vec3(1.,.80,.71),vec3(.87,1.04,1.15),paint);
      else if(kpFinish<2.5) vColor.rgb*=mix(vec3(.65,.55,.47),vec3(1.08,1.,.92),paint);
      else if(kpFinish<3.5) vColor.rgb*=mix(vec3(.71,.64,.58),vec3(1.02,.97,.89),paint);
      else {
        float pane=mod(kpFinish-10.,3.);
        float room=floor((kpFinish-10.)/3.);
        float seed=fract(kpLot*.618034+room*.283);
        float next=mod(pane+floor(seed*3.),3.);
        vMapUv.x+=(next-pane)*${(panes[1][0]-panes[0][0])/512};
        float evening=smoothstep(17.4+paint,18.5+paint,kpHour)
          *(1.-smoothstep(20.4+paint*2.,21.7+paint*2.,kpHour));
        float morning=smoothstep(4.8+paint,5.9+paint,kpHour)*(1.-smoothstep(6.,7.,kpHour));
        kpGlow=step(seed,.34)*max(evening,morning)*(.63+.3*paint);
      }
    }`);
    s.fragmentShader='varying float kpGlow;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    totalEmissiveRadiance+=kpGlow*vec3(1.,.603,.279)*(.117+diffuseColor.rgb*.83);`);
  };
}
