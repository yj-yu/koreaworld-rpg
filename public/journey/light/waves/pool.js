import { tau } from './physics.js';
import { vectorAt, raster, heightAt, strength } from './tank.js';

const colours=['#ffcd7e','#83f0dc','#ff97b2','#9bbcff'];

function between(a,b,t) {
  return a.map((v,i)=>Math.round(v+(b[i]-v)*t));
}

function palette(low,mid,high) {
  return Array.from({length:257},(_,i)=>i<=128?
    between(low,mid,i/128):between(mid,high,(i-128)/128));
}

const water=palette([94,115,250],[10,26,53],[104,250,209]);
const energy=palette([8,17,37],[52,146,195],[255,221,149]);

function grid(ctx) {
  ctx.strokeStyle='#cddff52b';
  ctx.lineWidth=1.5;
  ctx.beginPath();
  for(let x=0;x<=720;x+=60) {
    ctx.moveTo(x,0);
    ctx.lineTo(x,480);
  }
  for(let y=0;y<=480;y+=60) {
    ctx.moveTo(0,y);
    ctx.lineTo(720,y);
  }
  ctx.stroke();
}

function label(ctx,x,y,caption,colour,selected) {
  // Keep marker labels readable even for a probe at the edge.
  const u=Math.max(22,Math.min(698,x));
  const v=Math.max(22,Math.min(458,y));
  ctx.beginPath();
  ctx.moveTo(x,y);
  ctx.lineTo(u,v);
  ctx.strokeStyle=colour;
  ctx.lineWidth=4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(u,v,18,0,tau);
  ctx.fillStyle=colour;
  ctx.fill();
  ctx.strokeStyle='#081223';
  ctx.lineWidth=3;
  ctx.stroke();
  if (selected) {
    ctx.beginPath();
    ctx.arc(u,v,22,0,tau);
    ctx.strokeStyle='#fff';
    ctx.stroke();
  }
  ctx.fillStyle='#081223';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.font='bold 24px system-ui,sans-serif';
  ctx.fillText(caption,u,v);
}

function markers(ctx,state,active) {
  const points=[...state.sources,state.probe].map(([x,y],i)=>({
    x:360+30*x,y:240+30*y,i:i===state.sources.length?-1:i
  }));
  // If several sources coincide, show the selected marker on top.
  points.sort((a,b)=>Number(a.i===active)-Number(b.i===active));
  for(const {x,y,i} of points) {
    label(ctx,x,y,i<0?'P':'ABCD'[i],i<0?'#fff':colours[i],i===active);
  }
}

export function poolRenderer(canvas) {
  const ctx=canvas.getContext('2d');
  const off=document.createElement('canvas');
  off.width=240;
  off.height=160;
  const pixels=off.getContext('2d');
  const frame=pixels.createImageData(off.width,off.height);
  const buffer=frame.data;
  let previous,field;

  function draw(state,active,cycle,intensity) {
    const signature=JSON.stringify([state.sources,state.wave]);
    if(signature!==previous) {
      field=raster(state,off.width,off.height);
      previous=signature;
    }
    const {real,imag}=field;
    const table=intensity?energy:water;
    const cos=Math.cos(tau*cycle),sin=Math.sin(tau*cycle);
    for(let i=0;i<real.length;i++) {
      const x=real[i],y=imag[i];
      const value=intensity?x*x+y*y:(1+x*cos+y*sin)/2;
      const colour=table[Math.round(256*value)];
      const offset=i*4;
      buffer[offset]=colour[0];
      buffer[offset+1]=colour[1];
      buffer[offset+2]=colour[2];
      buffer[offset+3]=255;
    }
    pixels.putImageData(frame,0,0);
    ctx.drawImage(off,0,0,720,480);
    grid(ctx);
    markers(ctx,state,active);
    const point=vectorAt(state,...state.probe);
    return {height:heightAt(point,cycle),strength:strength(point)};
  }
  return draw;
}
