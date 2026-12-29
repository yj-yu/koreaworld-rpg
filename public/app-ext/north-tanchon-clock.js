// The last few vertices share no indices with the platform. Rotate
// only these hands in the face plane, once per simulation minute.
const {sin,cos,PI,round,floor}=Math;
export function hands({face}){
  for(let n=0;n<2;n++){
    const h=n?.801:.554,w=n?.027:.049,z=1.803+n*.019;
    const col=n?0x141819:0x222828;
    face([-w,5.992,z],[w,5.992,z],[w,6.166+h,z],[-w,6.166+h,z],col);
  }
}

export function clock(mesh,first){
  const p=mesh.geometry.attributes.position,b=p.array;
  const {x,y}=mesh.scale;
  const offset=first*3,home=b.slice(offset);
  const centre=6.166*32767/y;
  let last;
  return hour=>{
    const minute=floor(hour*60+1e-7);
    if(last===minute)return;
    last=minute;
    for(let i=0;i<2;i++){
      const t=PI*minute/(i?30:360),s=sin(t),c=cos(t);
      for(let j=i*12;j<(i+1)*12;j+=3){
        const u=home[j],v=home[j+1]-centre;
        b[offset+j]=round(u*c+v*s*y/x);
        b[offset+j+1]=round(centre+v*c-u*s*x/y);
      }
    }
    p.clearUpdateRanges();p.addUpdateRange(offset,24);
    p.needsUpdate=true;
  };
}

// A warm pool at the entrance, two opaque lanterns on the gateposts,
// and a backlit dial. The yard and its foliage stay unlit at night.
export function lighting(mesh){
  const m=mesh.material,{x,y,z}=mesh.scale;
  m.emissive.setHex(0xffdfa8);
  m.customProgramCacheKey=()=>'kp-tanchon-lamps';
  m.onBeforeCompile=shader=>{
    const vary='varying vec3 vApron;\nvarying float vGlass;\n';
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vApron = position * vec3(${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)});
      float bulb = 1. - step(.0001,abs(uv.x - 482./512.) + abs(uv.y - 144./256.));
      vGlass = bulb + .467 * (1. - step(.248,uv.x)) * step(.5,uv.y);`);
    shader.fragmentShader=vary+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float pool = 1. - smoothstep(0.,6.,length(vApron.xz-vec2(0.,1.16)));
      float path = 1. - smoothstep(0.,5.,length(vApron.xz-vec2(-8.98,10.82)));
      float dim = .221 * pool / (1. + vApron.y * vApron.y * .028) + .135 * path;
      totalEmissiveRadiance *= diffuseColor.rgb * (vGlass + dim);`);
  };
}
