// The entrance-facing end of each queue rail. Keep the machine inside
// the existing 0.70 m divider so it does not narrow either walking lane.
export const kioskX=2.35, kioskZ=16.41;

export function checkInKiosk(side,{b,pt,trim,light,label}) {
  const x=side*kioskX, z=kioskZ;
  const navy=0x203953, white=0xe3e6e1, metal=0xa7b7bf;
  const at=(u,k,y)=>pt(x+u,z+k,y);
  const face=(batch,k,y,w,h,c,u=0,tilt=0)=>{
    const l=u-w/2,r=u+w/2;
    batch.quad(at(l,k,y),at(r,k,y),at(r,k-tilt,y+h),at(l,k-tilt,y+h),c);
  };
  b(x,z,.64,.61,.12,.13,navy);
  b(x,z-.04,.56,.46,.25,.91,white);
  b(x,z-.17,.54,.14,1.16,.6,navy);
  // A shallow wedge holds the angled touch panel. Draw the controls
  // directly in the light batch instead of creating a texture per screen.
  for(const edge of [-.27,.27])
    trim.quad(at(edge,-.1,1.16),at(edge,.12,1.16),at(edge,-.04,1.76),at(edge,-.1,1.76),navy);
  face(trim,.12,1.16,.54,.6,navy,0,.16);
  face(light,.11,1.22,.46,.48,0x187494,0,.128);
  const row=(u,h,w,height,c)=>face(light,.12-h*.16/.6+.014,1.16+h,w,height,c,u,height*.16/.6);
  row(0,.46,.34,.035,0xd8ffff);
  row(-.066,.35,.21,.026,0x9fcbd9);
  row(-.091,.29,.16,.026,0x9fcbd9);
  row(0,.13,.33,.091,0x54edc6);
  // Document reader, status light and a recessed thermal ticket slot.
  b(x,z+.12,.59,.39,1.08,.08,metal);
  b(x-.075,z+.219,.27,.151,1.16,.013,navy);
  b(x+.15,z+.237,.088,.043,1.16,.014,0x54edc6,light);
  face(trim,.195,.81,.36,.092,navy);
  face(light,.201,.824,.29,.012,0xffc34b);
  // Reuse the two overhead check-in sign cells from the back wall.
  b(x,z-.18,.055,.055,1.76,.47,metal);
  b(x,z-.18,1.44,.1,2.23,.36,navy);
  label('셀프 수속',[at(-.72,-.12,2.23),at(.72,-.12,2.23),at(.72,-.12,2.59),at(-.72,-.12,2.59)],true);
}
