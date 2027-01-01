// The entrance-facing end of each queue rail. Keep the machine inside
// the existing 0.70 m divider so it does not narrow either walking lane.
export const kioskX=2.35, kioskZ=16.41, bagDropX=7.14;
const navy=0x203953, white=0xe3e6e1, metal=0xa7b7bf;

export function checkInKiosk(side,{b,pt,trim,light,label}) {
  const x=side*kioskX, z=kioskZ;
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
  // Both queue entrances share a single bilingual sign cell.
  b(x,z-.18,.055,.055,1.76,.47,metal);
  b(x,z-.18,1.44,.1,2.23,.36,navy);
  label('셀프 수속   Check-in',[at(-.72,-.12,2.23),at(.72,-.12,2.23),at(.72,-.12,2.59),at(-.72,-.12,2.59)],true);
}

export function bagDropKiosk(side,{b,pt,trim,light,label}) {
  const x=side*bagDropX;
  b(x,11.35,.79,.68,.12,.18,0x526273);
  b(x,11.35,.64,.53,.26,1.47,white);
  b(x,11.64,.6,.08,1.12,.59,navy);
  b(x,11.72,.6,.32,.98,.07,metal);
  // Recessed ticket slot on the front of the cabinet.
  const slot=(u,y)=>pt(x+u,11.62,y);
  trim.quad(slot(-.165,.81),slot(.165,.81),slot(.165,.875),slot(-.165,.875),navy);
  // Flush screen and suitcase glyph. Only the entrance-facing surfaces
  // are visible, leaving room for a sign in the existing mesh budget.
  const face=(u,y,w,h,z,c)=>{
    const l=x+u-w/2,r=l+w;
    light.quad(pt(l,z,y),pt(r,z,y),pt(r,z,y+h),pt(l,z,y+h),c);
  };
  face(0,1.18,.52,.46,11.685,0x187494);
  face(0,1.29,.29,.19,11.69,0xd8ffff);
  face(0,1.52,.112,.022,11.69,0xd8ffff);
  for(const edge of [-1,1]){
    face(edge*.045,1.48,.022,.04,11.69,0xd8ffff);
    face(edge*.084,1.29,.022,.19,11.695,0x187494);
  }
  b(x,11.35,.055,.055,1.73,.24,metal);
  b(x,11.35,1.04,.10,1.97,.26,navy);
  const p=(u,y)=>pt(x+u,11.41,y);
  label('수하물 위탁   Bag Drop',[p(-.52,1.97),p(.52,1.97),p(.52,2.23),p(-.52,2.23)],true);
}
