// The colour of the line along the kerb, kept in the blue paint attribute of a road vertex beside its other bits (24 bits, full):
// 1 a yellow solid line is 2^23 on top, 2 a dashed one is a minus sign and a quarter, 3 a double one is both.
// 0 leaves the line as the road draws it, white outside Seoul. data/shaders/streamer-shaders/misc.gl.5.glsl reads it.
export const SOLID=1, DASHED=2, DOUBLE=3;
const TOP=8388608;

// The attribute without the kerb line, as every other reader expects it.
export const bare=blue=>{
  if(blue>=0 && blue<TOP)return blue;
  const v=Math.floor(Math.abs(blue));
  return v>=TOP?v-TOP:v;
};
export const kerbOf=blue=>(Math.abs(blue)>=TOP?1:0)+(blue<0?2:0);
export function withKerb(blue,kerb) {
  const v=Math.floor(bare(blue))+(kerb&1?TOP:0);
  return kerb===DASHED?-(v+.25):kerb===DOUBLE?-v:v;
}

// B2 types of 515: 1 solid, 2 dashed, 3 and 4 one of each, single from 111 and double from 121.
export const kerbStyle=type=>type%10===2?DASHED:type>=120?DOUBLE:SOLID;
