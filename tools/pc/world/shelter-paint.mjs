// The six surfaces below use authored UV artwork. Run the original
// colour fragment offline, without lighting, so mobile has nothing new to
// compile and changing the bus icon or the poster updates both clients.
import { paintDocument } from './transport-paint.mjs';

const sheets=[[3,1024,256],[4,2048,128],[5,512,1024],[6,512,512],[8,512,1024],[9,1536,1024]];
export async function shelterPaint(meta) {
  const [a,,,,b]=meta.shelterFrag;
  if (!a.includes('#include <common>') || !b.includes('#include <color_fragment>'))
    throw Error('Shelter shader format changed');
  const results=await paintDocument(()=>{},page=>page.evaluate(({a,b,sheets})=>{
    const canvas=document.createElement('canvas');
    const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true});
    if (!gl) return [];
    const program=gl.createProgram();
    function add(kind,source) {
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    add(gl.VERTEX_SHADER,`out vec2 coord;
    void main(){
      vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2);
      coord=p;gl_Position=vec4(p*2.-1.,0.,1.);
    }`);
    const common=a.replace('#include <common>','').replaceAll('varying ','uniform ');
    const paint=b.replace('#include <color_fragment>','');
    // vBisUv comes from a full-screen triangle with the same UVs as the
    // front face. Convert linear pigment to sRGB exactly once.
    add(gl.FRAGMENT_SHADER,`
    in vec2 coord;
    out vec4 outColor;
    ${common.replace('uniform vec2 vBisUv;','')}
    void main(){
      vec2 vBisUv=coord;
      vec3 vNormal=vec3(0,0,1),vViewPosition=vNormal;
      vec4 diffuseColor=vec4(1);
      ${paint}
      vec3 x=clamp(diffuseColor.rgb,0.,1.);
      outColor=vec4(mix(12.92*x,1.055*pow(x,vec3(1./2.4))-.055,step(vec3(.0031308),x)),1.);
    }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.disable(gl.DITHER);
    gl.uniform4f(gl.getUniformLocation(program,'vStop'),0,1,0,1);
    const output=[];
    for (const [kind,w,h] of sheets) {
      canvas.width=w;canvas.height=h;
      gl.viewport(0,0,w,h);
      gl.uniform1f(gl.getUniformLocation(program,'vKind'),kind);
      gl.drawArrays(gl.TRIANGLES,0,3);
      if (gl.getError() || gl.isContextLost()) throw Error('Failed to shade bus artwork');
      output.push([kind,canvas.toDataURL('image/png').split(',')[1]]);
    }
    gl.deleteProgram(program);
    return output;
  },{a,b,sheets}));
  if (!results.length) console.warn('정류장 원본 색 사용 / Keeping the shelter vertex colours');
  return new Map(results.map(([kind,png])=>[kind,Buffer.from(png,'base64')]));
}
