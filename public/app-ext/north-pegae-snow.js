// Snow leaving the loaded edge. Keep the dormant triangles inside
// the boot so a depth pass never projects a second skirt of shadows.
export function flakes(k){
  for(let i=0;i<42;i++){
    const a=[.175,.121,.021],b=[.176,.121,.021],c=[.175,.122,.021];
    k.face(a,b,c,null,0xf4fcff);
    k.face(c,b,a,null,0xf4fcff);
  }
}

export function spray(T,g,start,n){
  const drift=new T.InstancedBufferAttribute(new Float32Array(n*3),3);
  g.setAttribute('kpDrift',drift.setUsage(T.DynamicDrawUsage));
  const tag=new Uint8Array(g.attributes.position.count);
  for(let i=start;i<tag.length;i++)tag[i]=1+Math.floor((i-start)/6);
  g.setAttribute('kpFleck',new T.BufferAttribute(tag,1));
  return drift;
}

export const snow=`
  #include <morphtarget_vertex>
  if(kpFleck>0.){
    float cut=abs(kpDrift.z);
    float seed=fract(kpFleck*.61803399);
    float noise=fract(kpFleck*.413091);
    float t=fract(kpDrift.x*(2.45+noise*1.68)+seed);
    float impact=smoothstep(.18,.91,cut)*smoothstep(3.,8.,kpDrift.y);
    float speed=kpDrift.y*(.091+noise*.149);
    float reach=.047+(.37+.33*noise)*t;
    float h=4.*t*(1.-t)*(.06+.175*seed);
    float rad=(.42+noise)*(.68-t*.52)*impact;
    vec2 corner=(position.xy-vec2(.17534,.12133))*74.;
    vec3 flake=vec3(corner.x,corner.y,corner.x*(noise-.5)*2.+corner.y*.41);
    transformed=vec3(-sign(kpDrift.z)*(.182+reach*impact),
      .025+h*impact,-.231-speed*t)+flake*rad;
    kpSkier*=impact*(1.-t*t)*.94;
  }
`;
