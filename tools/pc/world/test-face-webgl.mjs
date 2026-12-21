// Compare posed vertices to the web game's actual eye and expression
// shaders. Only substitute the random seed to hold the same phase through
// a slot reorder. Outerwear thickness is covered by the wardrobe checks.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { create } from '../../../public/npc/npc-geo.js';
import { augment } from './faces.mjs';
import { citizenRigs } from './models.mjs';

function shaderSource() {
  const {ui}=JSON.parse(readFileSync(new URL('../../../public/data/npc/templates.json',import.meta.url)));
  const GX=create({});
  const sh={vertexShader: `#version 300 es
precision highp float;
precision highp sampler2D;
#define USE_INSTANCING_COLOR
#define attribute in
in vec3 position,normal,color;
in vec2 uv;
uniform vec3 instanceColor;
uniform float seed;
out vec3 point,direction;
out vec4 vColor;
out vec3 bend;
#include <common>
void main(){
  #include <color_vertex>
  #include <beginnormal_vertex>
  #include <begin_vertex>
  gl_Position=vec4(0,0,0,1);
  bend=vec3(_pa,_pc,_ps);
  point=transformed;
  direction=objectNormal;
}`};
  for (const pair of ui.gl.slice(0,4)) sh.vertexShader=sh.vertexShader.replace(...pair);
  GX.blink(sh);
  GX.look(sh);
  const src=sh.vertexShader.replace('#include <common>','')
    .replace('#include <beginnormal_vertex>','vec3 objectNormal=normal;')
    .replace('#include <begin_vertex>','vec3 transformed=position;')
    .replace(/_sd=fract\(sin\(float\(gl_InstanceID\)[^,]+,/,'_sd=seed,');
  for (const token of ['_sd=seed,','_mx','_ha','_pa']) assert.ok(src.includes(token));
  return src;
}

// Capture vertex shader output directly with WebGL2 transform feedback.
function capture({vertex,tex,models,pivots}) {
  const gl=document.createElement('canvas').getContext('webgl2');
  if (!gl) throw Error('WebGL2 unavailable');
  const program=gl.createProgram();
  for (const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,
    '#version 300 es\nprecision highp float; out vec4 frag; void main(){frag=vec4(0.);}']]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
  }
  gl.transformFeedbackVaryings(program,['point','direction','vColor','bend'],gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const attribute=k=>gl.getAttribLocation(program,k);
  const uniform=k=>gl.getUniformLocation(program,k);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,60,tex.length/240,0,gl.RGBA,gl.FLOAT,new Float32Array(tex));
  gl.uniform1i(uniform('uB'),0);
  gl.uniform3fv(uniform('uHP'),pivots);
  gl.enable(gl.RASTERIZER_DISCARD);
  return models.map(({arrays,anim,lk,rgb,time,id})=>{
    const n=arrays.aCls.length;
    for (const [name,data] of Object.entries(arrays)) {
      const i=attribute(name);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
      gl.vertexAttribPointer(i,data.length/n,gl.FLOAT,false,0,0);
      gl.enableVertexAttribArray(i);
    }
    gl.vertexAttrib3fv(attribute('aAnim'),anim);
    gl.vertexAttrib3fv(attribute('aLk'),lk);
    gl.uniform1f(uniform('uT'),time);
    gl.uniform1f(uniform('seed'),(Math.imul(id,2654435761)>>>8)/16777216);
    gl.uniform3fv(uniform('instanceColor'),rgb);
    const out=new Float32Array(n*13);
    gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,gl.createBuffer());
    gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,out.byteLength,gl.DYNAMIC_READ);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,gl.getParameter(gl.TRANSFORM_FEEDBACK_BUFFER_BINDING));
    gl.beginTransformFeedback(gl.POINTS);
    gl.drawArrays(gl.POINTS,0,n);
    gl.endTransformFeedback();
    gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,out);
    const err=gl.getError();
    if (err) throw Error('Feedback failed '+err);
    return Array.from(out);
  });
}

export async function compareFaces(game,frame,extra,data) {
  const models=[],pivots=Array(48).fill(0);
  let tex;
  for await (const {prim,poses,index:i} of citizenRigs()) {
    tex??=Array.from({length:poses.length/2},(_,j)=>poses.readInt16LE(j*2)/2048);
    const a=game.npc.active[i],g=augment(prim);
    const [pose,mood,time]=game.npc.visualPose(a);
    const anim=[(a.gaitMode>0?a.p:a.idlePhase)+1+Math.round((a.hdY+1.2)*100),pose,mood];
    const packed=extra.readUInt32LE(i*44+32);
    const rgb=[16,8,0].map(s=>((packed>>s)&255)/255);
    const base=prim.getAttribute('POSITION').getCount();
    const arrays=Object.fromEntries(Object.entries(g.attributes).map(([name,attr])=>[name,Array.from(attr.array)]));
    pivots.splice(i*3,3,...g.userData.headPivot);
    models.push({arrays,anim,lk:a.lk,rgb,time,id:frame.actors[i][0],base});
    g.dispose();
  }
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,
    args:['--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage();
    const positions=await page.evaluate(capture,{vertex:shaderSource(),tex,models,pivots});
    let at=0,compared=0,heads=0,colours=0,rawMm=0,maxDriver=0,maxMm=0,maxNormal=0,maxDye=0;
    for(const [i,batch] of positions.entries()) {
      const n=data.readUInt32LE(at);
      at+=12;
      const {arrays,base}=models[i];
      let cursor=0;
      for (let j=0;j<batch.length/13;j++) {
        const bone=arrays.uv[j*2]>>8;
        if (j>=base && bone!==5) continue;
        const v=at+56*cursor++;
        if (!data.readFloatLE(v+52)) continue;
        const cls=arrays.aCls[j];
        const packed=extra.readUInt32LE(i*44+40);
        const padded=packed&96;
        const arm=[7,8,9,11,12,13].includes(bone);
        const covered=cls===1 && arm && (packed&16);
        const tights=cls===1 && [14,15,17,18].includes(bone) && (packed&32);
        if (padded && (cls===3 || covered)) continue;
        // WebGL permits implementation-dependent sin/cos accuracy. Measure
        // the actual rotation returned by this GPU, then undo only the
        // numeric error of this final rotation at the emitted bend angle.
        // The raw position, normals and colours are always checked too.
        const t=j*13;
        const angle=batch[t+10],c=batch[t+11],s=batch[t+12],det=c*c+s*s;
        const y=batch[t+1]-pivots[3*i+2],z=batch[t+2]-pivots[3*i+1];
        const dy=(y*c+z*s)/det,dz=(z*c-y*s)/det;
        const drift=[0,dy*(Math.cos(angle)-c)-dz*(Math.sin(angle)-s),
          dy*(Math.sin(angle)-s)+dz*(Math.cos(angle)-c)];
        for (let k=0;k<3;k++) {
          const axis=(k+1)%3,sign=k===2?-1:1;
          const diff=sign*data.readFloatLE(v+4*axis)*10-batch[t+k]*1000;
          rawMm=Math.max(rawMm,Math.abs(diff));
          maxDriver=Math.max(maxDriver,Math.abs(drift[k]*1000));
          maxMm=Math.max(maxMm,Math.abs(diff-drift[k]*1000));
          maxNormal=Math.max(maxNormal,Math.abs(data.readFloatLE(v+12+4*axis)-sign*batch[t+3+k]));
          if (!covered && !tights) {
            maxDye=Math.max(maxDye,Math.abs(data.readFloatLE(v+40+4*k)-batch[t+6+k]));
            colours++;
          }
        }
        compared++;
        if(j>=base) heads++;
      }
      assert.equal(cursor,n);
      at+=56*n;
      at+=4+4*data.readUInt32LE(at);
    }
    assert.equal(at,data.length);
    console.log('WebGL2 and C++', {compared,heads,colours,rawMm,maxDriver,maxMm,maxNormal,maxDye});
    assert.ok(compared>5000 && heads>900 && colours>15000);
    assert.ok(rawMm<.25 && maxDriver<.25);
    assert.ok(maxMm<.1 && maxNormal<.001 && maxDye<.0001);
  } finally {await browser.close();}
}
