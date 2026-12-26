// RMK1: road markings of the NGII HD road map outside Seoul, one pack for each 8 km square.
// Shared by the builder (scripts/build-regional-marks.mjs) and the game. Little endian after the magic:
//   'RMK1', u16 size of each 500 m cell in steps of 2 bytes, row by row from the north west,
//   then per cell that is not empty u16 number of arrows, arrows of i16 x, i16 z, u16 heading in 1/4096 turns << 4 | kind,
//   and lines of u8 code, u8 number of points, points of i16 x, i16 z.
// Positions are centimetres from the middle of the cell. A line never leaves its cell.
export const CELL=500, SIDE=16, CELLS=SIDE*SIDE, HEAD=4+2*CELLS;
export const MAGIC=0x524d4b31;

// A line's code is its place in this list: [B2 kind, B2 type]. Kerb lines (515, and 505 where it is yellow) only colour the line
// that the road draws along its kerb. The others are laid on the road where they were surveyed.
export const LINES=[
  [506,211],[506,221],[506,223],[506,224],[506,111],
  [504,311],[504,312],[504,321],[504,322],[504,323],[504,324],
  [5011,111],[5011,112],[5011,121],[5011,122],
  [515,111],[515,112],[515,121],[515,122],[515,123],[515,124],
];
const byType=new Map(LINES.map(([kind,type],code)=>[kind+'/'+type,code]));
// Code of a surveyed line, or undefined for one that the packs do not carry. A yellow edge line says the same as a kerb line.
export function lineCode(kind,type) {
  return byType.get((kind===505 && type<200?515:kind)+'/'+type);
}
export const packOf=(i,j)=>Math.floor(i/SIDE)+'_'+Math.floor(j/SIDE);
export const isKerb=code=>LINES[code][0]===515;

// cells: 256 lists of {arrows:[[x,z,turn,kind]], lines:[[code,x,z,x,z,...]]}, in centimetres from the middle of each cell.
export function encodePack(cells) {
  const parts=[],table=new Uint16Array(CELLS);
  let at=0;
  for(let i=0;i<CELLS;i++) {
    const {arrows=[],lines=[]}=cells[i]||{};
    if(!arrows.length && !lines.length)continue;
    const size=2+6*arrows.length+lines.reduce((s,l)=>s+2*l.length,0);
    const b=new DataView(new ArrayBuffer(size));
    let o=2;
    b.setUint16(0,arrows.length,true);
    for(const [x,z,turn,kind] of arrows) {
      b.setInt16(o,x,true);b.setInt16(o+2,z,true);
      b.setUint16(o+4,(turn&4095)<<4|kind,true);
      o+=6;
    }
    for(const [code,...points] of lines) {
      if(!LINES[code] || points.length<4 || points.length>510 || points.length%2)throw Error('Invalid line');
      b.setUint8(o,code);b.setUint8(o+1,points.length/2);
      o+=2;
      for(const v of points) {b.setInt16(o,v,true);o+=2;}
    }
    if(o!==size || size>131070)throw Error('Invalid cell size');
    table[i]=size/2;
    parts.push([at,b]);
    at+=size;
  }
  const out=new Uint8Array(HEAD+at),d=new DataView(out.buffer);
  d.setUint32(0,MAGIC);
  table.forEach((v,i)=>d.setUint16(4+2*i,v,true));
  for(const [o,b] of parts)out.set(new Uint8Array(b.buffer),HEAD+o);
  return out;
}

// Check a downloaded pack once, so that reading a cell needs no further tests. starts holds where each cell begins, and the end.
export function openPack(bytes) {
  const d=new DataView(bytes);
  if(bytes.byteLength<HEAD || d.getUint32(0)!==MAGIC)throw Error('Invalid RMK1');
  const starts=new Uint32Array(CELLS+1).fill(HEAD);
  for(let i=0;i<CELLS;i++)starts[i+1]=starts[i]+2*d.getUint16(4+2*i,true);
  if(starts[CELLS]!==bytes.byteLength)throw Error('Truncated RMK1');
  for(let i=0;i<CELLS;i++) {
    let o=starts[i];
    const end=starts[i+1];
    if(o===end)continue;
    o+=2+6*d.getUint16(o,true);
    while(o+1<end) {
      if(!LINES[d.getUint8(o)] || d.getUint8(o+1)<2)throw Error('Invalid RMK1 line');
      o+=2+4*d.getUint8(o+1);
    }
    if(o!==end)throw Error('Truncated RMK1 cell');
  }
  return {d,starts};
}

// Calls arrow(x, z, turn, kind) and line(code, points) with positions in game metres for the 500 m cell (i, j).
export function readCell({d,starts},i,j,arrow,line) {
  const k=(i&SIDE-1)+SIDE*(j&SIDE-1),end=starts[k+1];
  let o=starts[k];
  if(o===end)return;
  const x=CELL*i+CELL/2,z=CELL*j+CELL/2;
  const at=k=>[x+d.getInt16(k,true)/100,z+d.getInt16(k+2,true)/100];
  let n=d.getUint16(o,true);
  for(o+=2;n--;o+=6) {
    const code=d.getUint16(o+4,true);
    arrow(...at(o),code>>4,code&15);
  }
  while(o<end) {
    const code=d.getUint8(o),points=[];
    n=d.getUint8(o+1);
    for(o+=2;n--;o+=4)points.push(at(o));
    line(code,points);
  }
}
