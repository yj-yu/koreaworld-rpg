// Low-order daylight probes for the Gangnam blocks. Reuse the four depth
// elevations of the actual GLBs, including alleys. The diffuse wall return
// is estimated from the elevation luminance, not a measured light level.
export function bakeStreetLight(depth, tone, width, height, verticalScale) {
  const roofs = new Float32Array(4*width), walls = new Float32Array(4*width);
  const size = 192, step = 2.5, samples = 32;
  for (let side=0; side<4; side++) for (let col=0; col<width; col++) {
    const i = side*width+col;
    // Ignore antennas and other sub-metre strips.
    for (let row=0; row<height-2; row++) {
      const k = (side*height+row)*width+col;
      if (!Number.isFinite(depth[k]+depth[k+width])) continue;
      roofs[i] = (height-16-row)/verticalScale;
      walls[i] = depth[k];
      break;
    }
  }
  const atlas = Buffer.alloc(size*size*3);
  const directions = Array.from({length:samples}, (_,i)=>{
    const a = (i+.5)*Math.PI*2/samples;
    return [Math.cos(a),Math.sin(a)];
  });
  // Integrate azimuth around a cosine-weighted upper hemisphere. A blocker
  // subtending angle h takes sin(h)^2 of its sector. Recover a fraction
  // through one diffuse bounce, sampled halfway up the visible wall.
  for (let j=0; j<size; j++) for (let i=0; i<size; i++) {
    const x = (i+.5-size/2)*step, z = (j+.5-size/2)*step;
    const out = (j*size+i)*3;
    for (const [channel,y] of [2,15,45].entries()) {
      let energy = 0;
      for (const [dx,dz] of directions) {
        let loss = 0;
        for (let side=0; side<4; side++) {
          const sign = side%2 ? -1 : 1;
          const dot = sign*(side<2 ? dx : dz);
          if (dot <= .04) continue;
          const origin = sign*(side<2 ? x : z);
          // Intersect the facade, then refine the setback at that column.
          let d = 33, col, k;
          for (let pass=0; pass<2; pass++) {
            const t = (d-origin)/dot;
            col = Math.floor(width/2+(side<2 ? z+dz*t : x+dx*t));
            if (col<0 || col>=width) { d = 0; break; }
            k = side*width+col;
            d = walls[k];
            if (!d) break;
          }
          if (!d || d < origin-1) continue;
          const h = roofs[k]-y;
          if (h <= 0) continue;
          const distance = Math.max(1,d-origin)/dot;
          const row = Math.max(0,Math.floor(height-16-(y+.5*h)*verticalScale));
          const albedo = tone[(side*height+row)*width+col]/255;
          loss = Math.max(loss, h*h/(distance*distance+h*h) * (1-.48*albedo));
        }
        energy += 1-loss;
      }
      atlas[out+channel] = Math.round(255*energy/samples);
    }
  }
  return { atlas, size };
}
