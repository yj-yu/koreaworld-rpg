// VTC1 is independent of MPT1 (transport service paint). The original
// simulation supplies linear instance colours including taxi, rental and
// parked overrides. Use the same sRGB bytes as the source palette so dark
// colours survive the round trip through FLinearColor::FromSRGBColor.
function channel(v) {
  return Math.round(255*(v<=.0031308 ? 12.92*v : 1.055*v**(1/2.4)-.055));
}

export function vehicleColour(r,g,b) {
  // src/traffic/index.js packLiv and traffic-meta.veh[1]. Only the body
  // byte belongs to this layer. Band and pattern need their own masks.
  if (r>1.5) {
    if (!(r>=2 && r<258 && g>=2 && g<258 && b>=2 && b<65538)) return;
    r=Math.floor(r-2)/255;
    g=Math.floor(g-2)/255;
    b=Math.floor((b-2)%256)/255;
  }
  if (!(r>=0 && r<=1 && g>=0 && g<=1 && b>=0 && b<=1)) return;
  return (channel(r)<<16)|(channel(g)<<8)|channel(b);
}

export function vehicleTintBlock(frame) {
  const rows=frame.vehicleTints;
  if (!rows?.length || frame.player.inside) return;
  if (!Array.isArray(rows) || rows.length>frame.actors.length || rows.length>65536)
    throw Error('Invalid traffic colour count');
  const bytes=Buffer.alloc(rows.length*8);
  let last=-1,at=0;
  for (const row of rows) {
    const [index,id,r,g,b]=row, actor=frame.actors[index];
    if (row.length!==5 || !Number.isSafeInteger(index) || index<=last ||
        actor?.[1]!=='traffic' || actor[0]!==id || !Number.isFinite(r) ||
        !Number.isFinite(g) || !Number.isFinite(b)) throw Error('Invalid traffic colour');
    last=index;
    const rgb=vehicleColour(r,g,b);
    // Unknown future colour encodings and white both keep the base finish.
    if (rgb===undefined || rgb===0xffffff) continue;
    bytes.writeUInt32LE(index,at);
    bytes.writeUInt32LE(rgb,at+4);
    at+=8;
  }
  return at ? bytes.subarray(0,at) : undefined;
}
