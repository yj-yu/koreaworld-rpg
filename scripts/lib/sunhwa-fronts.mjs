// The same door leaves fit six different surrounds. Only the spaces
// beside the fixed sidelights can carry load-bearing piers. Keep the
// centre of the pavement and the door swing free.
const steel=0x72828f,shadow=0x303c49,pale=0xd9dcda,bronze=0x80634e;
const granite=0xb9af9e,blue=0x334862;

export function entranceFrame(k,w,y,tint){
  const {site,face,uv,volume}=k;
  const {wing,base}=site;
  const {p,surface,extrusion:rib}=w;
  const light=uv('light');
  const lintel=y+4.72;
  const plane=(t,d)=>{const [x,,z]=p(t,0,d);return [x,z];};
  const pier=(a,b,d,top,color)=>{
    rib(a,b,y-.72,top,-.56,d,color,pale);
    volume([plane(a,-.47),plane(b,-.47),plane(b,d),plane(a,d)],y-.72,top);
  };
  const corners=(f)=>{for(const a of [.75,10.85])f(a);};

  if(wing==='A'){
    // Stainless suspenders meet the existing canopy beam, clear of
    // the door head. The two glazed sidelights stay exposed.
    for(const a of [2.28,4.06,7.54,9.32]){
      const low=y+4.23,high=base-.61;
      const pins=[p(a,high,.29),p(a,low,3.36)];
      for(const [x,Y,z] of pins){
        const size=.112;
        k.block(x-size,x+size,z-size,z+size,Y-.11,Y+.11,steel);
      }
      for(const side of [-1,1]){
        const t=a+side*.051;
        const edge=[p(t,low,3.24),p(t,high,.19),p(t,high,.31),p(t,low,3.36)];
        face(side<0?edge:edge.reverse(),steel);
      }
      face([p(a-.051,low,3.36),p(a-.051,high,.31),
        p(a+.051,high,.31),p(a+.051,low,3.36)],pale);
    }
    corners(a=>{
      pier(a-.33,a+.33,.44,base,steel);
      surface(a-.079,a+.079,y+.51,base-.6,.459,light);
    });
    rib(0,11.6,base-.64,base-.37,-.15,.48,pale);
  }else if(wing==='P'){
    corners(a=>{
      pier(a-.736,a+.736,1.09,base-.32,shadow);
      for(const x of [a-.52,a,a+.52]){
        rib(x-.16,x+.16,y-.58,base-.32,.71,1.31,granite);
        surface(x-.082,x+.082,y+.25,base-.47,1.326,pale);
      }
    });
    rib(-.36,11.96,base-.95,base-.26,-.23,1.31,granite,pale);
    for(let i=0;i<6;i++){
      const t=lintel+i*(base-.95-lintel)/6;
      rib(1.48,10.12,t,t+.154,.16,.9,steel,pale);
    }
    surface(.21,11.39,base-.81,base-.734,1.329,light);
  }else if(wing==='S'){
    corners(a=>{
      pier(a-.71,a+.71,.66,base-.77,tint);
      for(let i=0;i<9;i++){
        const Y=y+.47+(base-.94-y-.47)*i/9;
        surface(a-.7,a+.7,Y,Y+.052,.681,bronze);
      }
      rib(a-.252,a+.252,y+.89,y+3.63,.65,.78,bronze);
      surface(a-.148,a+.148,y+1.02,y+3.48,.792,light);
    });
    for(let i=0;i<3;i++){
      const a=.13*i,Y=lintel+.38*i;
      rib(-a,11.6+a,Y,Y+.38,-.22,.46+a,tint,granite);
    }
  }else if(wing==='O'){
    corners(a=>{
      pier(a-.69,a+.69,.61,base,shadow);
      for(const b of [-.56,.31])rib(a+b,a+b+.25,y-.27,base,.31,.94,pale);
      surface(a-.12,a+.12,y+.41,base-.83,.627,light);
    });
    rib(0,11.6,base-.88,base,-.1,.97,pale);
    rib(1.31,10.29,lintel,lintel+.47,-.09,.83,pale);
    for(let i=0;i<8;i++){
      const x=2.24+i*1.016;
      rib(x-.059,x+.059,lintel+.47,base-.88,.14,.64,bronze);
    }
  }else if(wing==='F'){
    for(let j=0;j<2;j++){
      const left=j?10.19:.03;
      pier(left,left+1.38,.63,base,blue);
      for(let i=0;i<7;i++){
        const a=left+.191*i;
        rib(a,a+.106,y+.23,base,.615,.69+.084*i,steel);
        surface(a,a+.105,y+1,y+3.61,.702+.084*i,i%3===0?light:pale);
      }
    }
    for(const a of [lintel,base-.68])rib(-.17,11.77,a,a+.46,-.12,.94,steel,pale);
    surface(.05,11.55,lintel+.15,lintel+.22,.957,light);
  }else{
    // Rounded piers and a double stone beam on the bank frontage.
    corners(a=>{
      const [x,z]=plane(a,.57);
      const sides=k.tier(k.circle(x,z,.59,16),y-.86,base-.79,granite);
      for(const [i,f] of sides.entries()){
        f.surface(0,f.length,y-.86,base-.79,0,i%2?granite:pale);
      }
      for(const t of [y,base-1.25])rib(a-.68,a+.68,t,t+.47,-.29,1.24,tint,pale);
    });
    rib(-.23,11.83,base-.85,base-.17,-.11,1.31,pale);
    rib(-.11,11.71,lintel,lintel+.46,-.16,1.18,blue,pale);
    surface(.03,11.57,lintel+.14,lintel+.21,1.197,light);
  }
}
