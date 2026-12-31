import {tile,boards} from './north-phungdok-paint.js';

const roof=0xecaaaa,ivory=0xfff9ed,oak=0xbc8365;
export function* eaves(k){
  // Main ridge. The four smaller red ridges turn into this plane.
  for(const t of [-1,1]){
    k.place(0,0,0,t<0?180:0);
    k.face([-6.86,2.95,3.78],[6.86,2.95,3.78],[6.86,4.69,0],[-6.86,4.69,0],roof,tile);
    k.box(0,2.83,3.69,13.68,.19,.15,ivory);
    k.box(0,2.934,3.78,13.76,.071,.09,0x73332f);
    k.face([-6.85,2.78,3.72],[6.85,2.78,3.72],[6.85,2.78,3.13],
      [-6.85,2.78,3.13],0xe4d9c7);
    const side=(y,z)=>[6.42,y,z];
    k.face(side(3,3.18),side(3,-3.18),side(4.55,0),null,0xe1d4bd);
    for(const j of [-1,1]){
      const slat=(x,y,z)=>[x,y,j*z];
      k.face(slat(6.82,2.78,3.78),slat(6.82,2.97,3.78),
        slat(6.82,4.7,0),slat(6.82,4.51,0),ivory);
      k.face(slat(6.39,2.78,3.78),slat(6.82,2.78,3.78),
        slat(6.82,4.51,0),slat(6.39,4.51,0),0xe6dac4);
    }
    // Bent outer lip of each tile at the back and the open front bay.
    for(let i=0;i<31;i++){
      const x=(i+.5)*13.72/31-6.86;
      if(t>0&&(x<.65||x>1.96))continue;
      k.face([x-.186,2.948,3.768],[x,2.998,3.807],[x+.192,2.948,3.768],
        [x,3.24,3.2],0xa84240);
    }
    yield;
  }
  k.place(0,0,0,0);
  k.box(0,4.715,0,13.78,.124,.18,0x992f32);
  for(const [x,w,r,f]of [[-4.29,2.42,4.22,4.52],[4.29,2.42,4.22,4.52],[-.84,1.37,3.72,4.95]]){
    // Carry each slope inward to meet the main roof at its valley.
    const e=w<2?2.89:2.94;
    const end=(4.69-r)/1.74*3.78;
    const strip=[4,7,Math.round(w*12),49];
    k.face([x-w+.17,e-.09,f-.38],[x+w-.17,e-.09,f-.38],
      [x,r-.09,f-.38],null,w<2?0xeadec0:oak,boards);
    for(const j of [-1,1]){
      const p=(a,h,z)=>[x+j*a,h,z];
      k.face(p(w,e,f),p(w,e,3.66),p(0,r,end-.06),p(0,r,f),roof,strip);
      k.face(p(w,e-.18,f-.04),p(w,e,f-.04),p(0,r,f-.04),p(0,r-.18,f-.04),ivory);
      k.face(p(w,e-.18,f-.04),p(w,e-.18,f-.47),p(0,r-.18,f-.47),
        p(0,r-.18,f-.04),0xe9dfc9);
      k.face(p(w,e,f),p(w,e+.061,f),p(0,r+.061,f),p(0,r,f),0x802e2a);
      k.face(p(w,e-.17,f),p(w,e,f),p(w,e,3.58),p(w,e-.17,3.58),ivory);
    }
    k.box(x,r+.03,(f+end)/2,.14,.12,f-end+.32,0x88302e);
    yield;
  }
}
