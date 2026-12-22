// The shopfront follows the slope. Refer all lintels and small lights
// to the threshold, including the low park end of the Lotte parcel.
import assert from 'node:assert/strict';

// Slimmer strokes leave the lower consonants open, even on the small
// six-syllable fascia. The floor numbers use the common office glyphs.
export const parkLetters={
  보:'21 25 85 81/23 83/55 59/19 99',
  라:'11 51 54 14 19 59/71 7a/75 95',
  매:'11 41 49 19 11/61 6a/65 95/91 9a',
  트:'81 21 27 87/24 84/19 99',
  옴:'31 71 82 73 33 22 31/54 55/15 95/27 87 8a 2a 27',
  니:'12 18 68/81 8a',
  파:'12 52/22 28/42 48/18 58/71 7a/75 95',
  크:'21 81 87/25 85/19 99',
  스:'51 53 26/53 86/19 99',
  퀘:'11 51 54/13 53/16 56/36 39/71 79/58 78/91 9a',
  어:'23 43 54 56 47 27 16 14 23/55 85/81 8a',
  전:'11 51/31 33 15/33 55/53 83/81 87/38 3a 8a',
  문:'21 81 84 24 21/16 96/56 58/28 2a 8a',
  건:'11 51 55/53 83/81 87/38 3a 8a',
  설:'31 33 15/33 55/53 83/81 84/26 86 88 28 2a 8a',
  회:'31 41/13 63/25 55 66 57 27 16 25/47 49/19 79/91 9a',
  관:'11 51 54/36 34/16 66/71 77/74 94/28 2a 8a',
};

const paint={
  S:[0x487f81,0xc5c9bc],L:[0xdfd6c6,0x9c7563],O:[0xc9bdaf,0x6e797d],
  P:[0x95bbb3,0x465e67],C:[0xb3a491,0x464f63],
};

export function parkEntrance(k,outline,porch){
  const {entrance:[i,mid],wing,ground,x,z,base}=k.site;
  const y=ground(...porch)-ground(x,z),top=base-.036;
  assert.ok(top-y>6.82);
  const [skin,edge]=paint[wing],marble=0xeee8da,iron=0x314452;
  const wall=k.strip(outline[i],outline[(i+1)%outline.length]);
  const {extrusion:rib,surface,p}=wall;
  const light=k.uv('light');
  for(const sign of [-1,1]){
    const a=mid+sign*5.98;
    const low=Math.min(y-.46,-.3);
    const depth=wing==='C'?.87:.752;
    const plan=[[-.4,.14],[.4,.14],[.4,depth],[-.4,depth]].map(([u,t])=>{
      const [x,,z]=p(a+u,0,t);
      return [x,z];
    });
    k.volume(plan,low,top);
    rib(a-.4,a+.4,low,top,.13,depth,skin,marble,edge);
    surface(a-.4,a+.4,y+.09,y+.46,depth+.022,edge);
    const u=a-sign*.23;
    if(wing==='P'||wing==='S'){
      rib(u-.085,u+.085,y+.53,top,.59,depth+.067,iron);
      surface(u-.049,u+.049,y+1.02,y+3.9,depth+.084,light);
      for(let j=1;j<6;j++){
        const h=y+.93+j*.48;
        surface(a-.33,a+.33,h,h+.041,depth+.115,marble);
      }
    }else{
      for(let j=1;j<10;j++){
        const h=y+(top-y)*j/10;
        surface(a-.398,a+.398,h,h+.047,depth+.023,edge);
      }
      rib(a-.15,a+.15,y+1.73,y+3.02,depth,depth+.127,iron);
      surface(a-.1,a+.1,y+1.81,y+2.94,depth+.15,light);
    }
  }
  const transom=y+4.83;
  const bays=wing==='C'?9:wing==='L'?3:6;
  for(let j=1;j<bays;j++){
    const s=mid-5.59+11.18*j/bays;
    rib(s-.078,s+.078,transom,top-.14,.14,.68,edge,marble);
  }
  for(const h of [transom,top-.51]){
    rib(mid-6.38,mid+6.38,h,h+.39,.124,.78,skin,marble,iron);
    surface(mid-5.52,mid+5.52,h+.03,h+.092,.807,light);
  }
  // The thresholds are at five different grades. Keep the lettering and
  // the details above the canopy aligned to the door, not the parcel.
  k.nameplate(wall,mid-4.46,y+1.81,.51,.43,k.site.floors+'F');
  const sill=transom+.39,crown=top-.51;
  const H=crown-sill;
  const bar=(a,b,u,v,width,d,colour)=>{
    const h=width/2/Math.hypot(u-a,v-b),dx=h*(u-a),dy=h*(v-b);
    k.face([[a-dx+dy,b-dy-dx],[a-dx-dy,b-dy+dx],[u+dx-dy,v+dy+dx],
      [u+dx+dy,v+dy-dx]].map(([x,Y])=>p(mid+x,Y,d)),colour);
  };
  if(wing==='S'){
    // Two green fins with a low link at the centre, like the roof.
    for(const sign of [-1,1]){
      for(let j=0;j<5;j++){
        const u=mid+sign*(3.18+j*.435),b=sill+H*(.08+.106*j);
        const depth=.76+.053*j;
        rib(u-.139,u+.139,b,crown,.29,depth,skin,marble,iron);
        surface(u-.031,u+.031,b+.08,crown-.05,depth+.022,light);
      }
      bar(0,sill+.23,sign*2.91,sill+.54*H,.13,.747,edge);
    }
  }else if(wing==='L'){
    // A fanlight below the curved cap on the park side.
    const arc=t=>[4.91*Math.cos(t),sill+.24+H*.79*Math.sin(t)];
    for(let j=0;j<24;j++){
      const a=arc(j*Math.PI/24),b=arc((j+1)*Math.PI/24);
      bar(...a,...b,.29,.809,marble);
      if(j>0&&j%3===0)bar(0,sill+.24,...a,.096,.75,skin);
    }
    rib(mid-5.57,mid+5.57,sill,sill+.24,.12,.88,skin,marble,iron);
  }else if(wing==='O'){
    // Horizontal strips continue the stone bands on the setback above.
    for(let j=1;j<5;j++){
      const h=sill+j*H/5;
      rib(mid-5.58,mid+5.58,h-.086,h+.096,.49,.88,skin,marble,iron);
    }
    for(const s of [-1,1]){
      const u=mid+s*4.14;
      rib(u-.19,u+.19,sill,crown,.36,.94,marble,marble,edge);
    }
  }else if(wing==='P'){
    for(let i=0;i<3;i++){
      const a=5.51-i*.49,h=crown-.19-i*.42;
      rib(mid-a,mid+a,h-.13,h+.13,.47,.84,skin,marble,iron);
      for(const v of [mid-a,mid+a]){
        rib(v-.12,v+.12,sill,h+.139,.28,.86,skin,marble);
        surface(v-.025,v+.025,sill+.01,h,.878,light);
      }
    }
  }else{
    // Broad blue centre and bevelled corners of the construction hall.
    for(const s of [-1,1]){
      bar(s*5.39,sill+.12,s*3.2,crown-.1,.44,.863,skin);
      bar(s*4.7,sill+.13,s*2.64,crown-.13,.118,.857,marble);
    }
    for(let j=-3;j<=3;j++){
      const u=mid+j*.73;
      rib(u-.101,u+.101,sill,crown,.07,.84,0x59718b,marble,iron);
    }
  }
}
