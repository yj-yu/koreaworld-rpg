// The longer northern bar and shorter southern wing have different
// roof profiles. A planted terrace sits above the southern windows.
const stone=0xe1ded4,shadow=0x4b5459,edge=0x828a8e;
const metal=0xb4bdbe,slab=0x9d9587;
function flats(k,plan,y,h,n){
  const faces=k.tier(plan,y,h,slab);
  for(const [i,w] of faces.entries()){
    const {length:l,extrusion:rib,surface,cap}=w;
    const side=i===1||i===3;
    const count=side?1:Math.round(l/4.04);
    const a=i===1||i===2?5:0;
    const pitch=(h-y)/n;
    // The end walls are predominantly solid, with openings over the
    // stair landings. Their sides return to the outer row of windows.
    if(side){
      const u=l*.31,v=l*.69;
      surface(0,l,y,h,0,shadow);
      for(const [p,q] of [[0,u],[v,l]]){
        rib(p,q,y,h,-.13,.22,stone);
        surface(p+.17,p+.22,y,h,.24,metal);
      }
      surface(u,v,y,h,.03,k.uv('rooms',a/20,(a+1)/20,1,1-n/21));
      for(let j=0;j<n;j++){
        const low=y+j*pitch;
        rib(u,v,low,low+pitch*.42,.08,.23,0x9d948d,stone,edge);
        k.detail(()=>cap(u,v,low+pitch*.42,.23,.33,metal));
      }
    }else{
      const bay=l/count;
      surface(0,l,y,h,0,k.uv('rooms',a/20,(a+count)/20,1,1-n/21));
      for(let j=1;j<count;j++){
        const p=j*bay;
        rib(p-bay*.14,p+bay*.14,y,h,-.02,.134,stone,stone,edge);
        // Small paired vents between the windows of neighbouring units.
        if(j%2===1)k.detail(()=>{
          for(let f=0;f<n;f++){
            const low=y+(f+.59)*pitch;
            for(const u of [p-.17,p+.17])
              surface(u-.062,u+.062,low,low+.19,.172,shadow);
          }
        });
      }
    }
    for(let j=0;j<n;j++){
      const low=y+j*pitch,high=low+pitch*(side?.19:.215);
      const bottom=low-(j?pitch*.18:0);
      surface(0,l,bottom,high,.16,stone);
      cap(0,l,high,0,.16,0xc9c5bc);
      k.detail(()=>{
        cap(0,l,bottom,.16,0,edge);
        surface(0,l,low+.05,low+.093,.175,0xb1b0a8);
      });
    }
    for(const u of [0,l])rib(u-.24,u+.24,y,h,-.16,.31,stone);
    rib(-.26,l+.26,h-.31,h+.15,-.05,.39,stone);
    k.edge(w,0,l,h,.86);
  }
}

function shops(k,y){
  const base=[[-11.57,-14.27],[35.62,-14.27],[35.62,13.5],
    [-.83,13.5],[-.83,3.14],[-6.72,3.14],[-6.72,-4.72],[-11.57,-4.72]];
  for(const w of k.tier(base,7.1,y,slab)){
    const {length:l,surface,extrusion:rib}=w;
    const n=Math.ceil(l/6.61);
    for(let j=0;j<n;j++){
      const a=j*l/n,b=l*(j+1)/n;
      surface(a,b,7.1,y,0,k.uv('retail',0,1,1,1/3));
      rib(a-.24,a+.24,7.1,y,-.29,.29,0x84756c);
      for(const f of [.25,.5,.75]){
        const p=a+f*(b-a);
        rib(p-.05,p+.05,7.1,y,-.02,.16,metal);
      }
    }
    for(const h of [7.1,(7.1+y)/2-.29,y-.55]){
      rib(-.24,l+.24,h,h+.55,-.15,.35,0x84756c);
      surface(.15,l-.15,h+.26,h+.33,.37,k.uv('liner'));
    }
  }
  k.proxy([-11.57,35.62,-14.27,-4.72],-7,y,0x778586,-14);
  k.proxy([-.83,35.62,-4.72,13.5],-7,y,0x778586,-14);
}

export function steppedWing(k){
  const {base:y,h}=k.site;
  const a=h-3.4,b=h-9.8;
  shops(k,y);
  const north=[-11.41,35.3,-14.08,-4.82],south=[-.68,35.3,-1.48,13.33];
  flats(k,k.rect(...north),y,a,21);
  flats(k,k.rect(...south),y,b,19);
  const joint=[1.24,31.16,-4.82,-1.48];
  k.box(joint,y,b-.4,edge,slab);
  k.proxy(north,y,a,0xc7c6c0,-14);
  k.proxy(south,y,b,0xc9c7c0,-14);
  k.proxy(joint,y,b-.4,shadow,0);

  const core=[19.72,31.98,-13.78,-5.02];
  k.shed(core,a,h-.51);
  k.block(...core,h-.51,h,shadow,stone);
  k.proxy(core,a,h,stone,0);
  k.volume(k.rect(...core),h-.51,h,0);
  for(let i=0;i<6;i++){
    const x=-8.22+i*4.56;
    k.plant(x,-9.28,3.33,3.82,a,1.39);
    k.volume(k.rect(x-1.67,x+1.67,-11.19,-7.37),a,a+1.46);
  }
  k.shed([3.37,26.2,.06,5.72],b,b+1.85);
  for(const x of [1.6,13.94,26.3])k.garden([x,x+6.85,8.38,11.8],b);
  return [25.85,-9.405];
}
