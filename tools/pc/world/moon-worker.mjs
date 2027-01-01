// A single, fixed-size image shared by the linked session. The original
// telescope painter is relatively expensive. Run it off the input path.
import { parentPort,workerData } from 'node:worker_threads';
import { createField } from '../../../public/skywatch/field.js';
import { drawMoon } from '../../../public/skywatch/draw-moon.js';
import { publishFrame } from './protocol.mjs';

const size=192;
const toByte=v=>Math.round(255*Math.min(1,v<=.0031308 ? v*12.92 : 1.055*v**(1/2.4)-.055));

function sheet(surface,serial) {
  let field;
  // Ask the painter for its exact radius. Fit a 2% border regardless
  // of lunar distance, retaining the field's east and north order.
  const target={
    *sweep(radius,paint) {
      field=createField(size,radius/30,0);
      yield* field.sweep(radius,paint);
    },
    add(x,y,r,g,b) {field.add(x,y,r,g,b);}
  };
  for (const _ of drawMoon(target,surface)) { /* finish this observation */ }
  const data=Buffer.alloc(16+6*size*size);
  data.write('KML1');
  data.writeUInt32LE(workerData.session,4);
  data.writeUInt32LE(serial,8);
  data.writeUInt32LE(size,12);

  // Mips in the bottom half, from left to right. Filter linear light
  // and coverage together. The renderer handles the final silhouette.
  const pixels=new Float32Array(size*size*4);
  for (let i=0;i<size*size;i++) {
    for (let j=0;j<3;j++) pixels[4*i+j]=field.light[3*i+j];
    pixels[4*i+3]=field.light[3*i+1]>0 ? 1 : 0;
  }
  for (let n=size;n>=6;n/=2) {
    const offset=n===size ? 0 : size*size+size-2*n;
    for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
      const dst=16+4*(offset+size*y+x),src=4*(n*y+x);
      if (n!==size) {
        const a=4*(2*n*2*y+2*x),b=a+8*n;
        for (let j=0;j<4;j++)
          pixels[src+j]=(pixels[a+j]+pixels[a+4+j]+pixels[b+j]+pixels[b+4+j])*.25;
      }
      for (let j=0;j<3;j++) data[dst+j]=toByte(pixels[src+j]);
      data[dst+3]=Math.round(pixels[src+3]*255);
    }
  }
  return data;
}
parentPort.on('message',async job=>{
  await publishFrame(workerData.file,sheet(job.surface,job.serial));
  parentPort.postMessage(job);
});
