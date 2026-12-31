import {spray,snow} from './north-pegae-snow.js';
import {racer} from './north-pegae-racer.js';

// Magenta and cyan mark the patterned jacket and contrast panels.
// One mesh shares all fittings. Only the two dyes vary by skier.
const colors=[
  [0x2475b4,0xd7f42b],[0xdeb032,0x3692c4],[0xdb514b,0xe8e6d3],
  [0x1c9d91,0xdd6634],[0x7450a2,0xffb63b],[0xdf6589,0x2c4870]
];

function tailor(shader){
  shader.vertexShader='attribute float kpFleck; attribute vec3 kpDrift;\n'+
    'attribute vec4 kpShell; attribute vec3 kpPatch; varying float kpSkier;\n'+
    shader.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      kpSkier=kpShell.w;
      if (color.b>.99 && min(color.r,color.g)<.001) {
        vColor.rgb=color.r>.99?kpShell.xyz:kpPatch;
      }
    `).replace('#include <morphtarget_vertex>',snow);
  shader.fragmentShader='varying float kpSkier;\n'+
    shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
      #include <clipping_planes_fragment>
      if (kpSkier<1. && fract(52.982 * fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>=kpSkier) discard;
    `);
}

export function* outfit(T,n){
  const g=racer(T,0),p=g.attributes.position.array;
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[];
  for(const turn of [-1,1]){
    yield;
    const b=racer(T,turn),off=b.attributes.position.array;
    for(let i=0;i<p.length;i++)off[i]-=p[i];
    g.morphAttributes.position.push(new T.BufferAttribute(off,3));
    b.dispose();
  }
  const drift=spray(T,g,g.userData.flecks,n);
  const shell=new T.InstancedBufferAttribute(new Float32Array(n*4),4);
  const patch=new T.InstancedBufferAttribute(new Float32Array(n*3),3);
  g.setAttribute('kpShell',shell.setUsage(T.DynamicDrawUsage));
  g.setAttribute('kpPatch',patch.setUsage(T.DynamicDrawUsage));
  const cloth=new T.MeshLambertMaterial({flatShading:true,vertexColors:true});
  cloth.onBeforeCompile=tailor;
  const mesh=new T.InstancedMesh(g,cloth,n);
  mesh.boundingSphere=new T.Sphere(new T.Vector3(-382,98,-55),386);
  mesh.name='KP Pegaebong downhill';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.castShadow=mesh.receiveShadow=true;
  mesh.count=0;
  const dyes=colors.map(pair=>pair.map(c=>new T.Color(c)));
  function paint(i,index,fade){
    const [body,trim]=dyes[index%dyes.length];
    shell.setXYZW(i,body.r,body.g,body.b,fade);
    patch.setXYZ(i,trim.r,trim.g,trim.b);
  }
  return {mesh,shell,patch,paint,drift};
}
