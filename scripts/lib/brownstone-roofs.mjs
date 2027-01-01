const ivory=0xd0ccc0,edge=0x8f9692,teal=0x648883,steel=0x536265;

// A slotted parapet spans each tower. The plant enclosure on 101
// opens towards a small service deck. Only 102 has a circular roof mark.
export function crown(k,building,lift){
  const {cz:z,h,roof,floors}=building;
  const {uv,rect,sides,volume,proxy,box}=k;
  const screen=roof+3.48;
  const outline=[-10.52,9.24,z-11.79,z+11.79];
  for(const w of sides(rect(...outline))){
    const {length:l,surface,extrusion}=w;
    surface(0,l,roof,screen,-.19,uv('vent'));
    extrusion(0,l,screen-.35,screen,-.24,.13,ivory,0xf0eee0);
    const n=Math.round(l/2.13);
    for(let i=0;i<=n;i++){
      const a=i*l/n;
      const rib=()=>extrusion(a-.19,a+.19,roof-.32,screen-.34,-.26,.14,ivory);
      if(i%2 && i<n)k.detail(rib);
      else rib();
    }
    surface(0,l,screen-.56,screen-.39,.143,uv('crown'));
  }
  k.roof(rect(...outline),screen,steel);
  volume(rect(...outline),roof,screen);
  proxy(outline,roof,screen,0xb9b7ac,0);
  if(building.number===102){
    const pad=k.helipad(-.58,z,15.84,18.76,screen,h,teal,{turn:true});
    const top=pad.slice(0,4);
    volume(rect(...top),h-.5,h,lift);
    volume(rect(-5.65,4.49,z-6.01,z+6.01),screen,h-.47);
    proxy(top,screen,h,ivory,0);
    for(const side of sides(rect(-8.5,7.34,z-9.38,z+9.38))){
      side.surface(.42,side.length-.42,h-1.06,h-.53,-.86,uv('crown'));
    }
    return [-.58,z,floors];
  }

  const house=[-7.73,5.26,z-8.96,z+8.55];
  const upper=h-.62;
  for(const w of box(house,screen,upper,ivory,steel)){
    const {length:l,surface,extrusion}=w;
    const opening=(l-1.6)/3;
    for(let i=0;i<3;i++){
      const a=.8+opening*i;
      surface(a+.16,a+opening-.16,screen+.41,screen+3.7,.016,uv('vent'));
      surface(a+.16,a+opening-.16,screen+4.09,upper-.4,.021,uv('reveal'));
    }
    extrusion(0,l,screen+3.7,screen+4.14,-.1,.25,ivory,edge);
    surface(0,l,upper-.38,upper-.07,.04,uv('crown'));
  }
  const cap=[-7.97,7.65,z-9.25,z+8.83];
  k.block(...cap,upper,h,ivory,teal);
  k.soffit(rect(...cap),upper,edge);
  volume(rect(...cap),upper,h,lift);
  proxy(cap,screen,h,ivory,0);
  // White flashing along the back of the service deck.
  for(const bounds of [[-7.91,-6.93,z-8.82,z+8.29],[-6.94,-4.16,z-8.85,z-7.95],[-6.94,-4.16,z+7.4,z+8.32]]){
    k.roof(rect(...bounds),h+.014,0xedebe1);
  }
  for(const a of [-7.81,6.81]){
    k.plant(6.57,z+a,1.44,1.16,screen,.81);
    volume(rect(5.85,7.29,z+a-.58,z+a+.58),screen,screen+.87);
  }
  return [.8,z,floors];
}
