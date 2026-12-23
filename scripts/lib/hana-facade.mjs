// Euljiro 1-ga, Hana Bank. Visual references (no photo pixels in the model):
// https://commons.wikimedia.org/wiki/File:Seoul_CBD_along_Euljiro_near_Lotte_Hotel_Seoul.jpg
// https://commons.wikimedia.org/wiki/File:Seoul_CBD_along_Euljiro_near_Euljiro_1-ga_Station.jpg
// https://commons.wikimedia.org/wiki/File:KEB하나은행_을지로_신축본점.png
// Blue glazing, fluted spine facing Lotte, rounded southern corner and
// sloping crown are visible. Bay sizing, apparent reflections and office
// occupancy are estimates. Do not reproduce the adjacent branch, ad or signs.
// Second pass against the Euljiro 1-ga Station picture and Esri World Imagery
// (looked at only): grey blue mirror panes about 1.5 m wide with thin dark
// mullions, a close pair of lines at every floor, a dark upright slot with one
// pale fin before the south-east curve, a grey green double height lobby with
// slim dark fins under a pale band. The slot position (read off the satellite
// view), all depths and the pane pitch on the hidden sides are estimates.
// Left out: the advertising screen of floors 5 to 15 and the helipad.
import { Color } from 'three';

// Left and right halves of one texture describe the same surfaces by day
// and in emission. Dark offices retain a little reflected light at night.
function glass() {
  const side = 256, rgb = Buffer.alloc(3*side*side);
  const paint = (x,y,w,h,c) => {
    const ink = Buffer.from(c,'hex');
    for (let j=y;j<y+h;j++) rgb.fill(ink,(j*side+x)*3,(j*side+x+w)*3);
  };
  const pair = (x,y,w,h,d,n) => {
    paint(4+x,y,w,h,d);
    paint(132+x,y,w,h,n);
  };
  paint(0,0,128,256,'30536b');
  paint(128,0,128,256,'122134');
  // Twenty narrow panes by eleven floors. Furniture is cut into the
  // occupied bands. The adjacent panes in an office share ceiling strips.
  const runs = [0x8e301,0x00e30,0x0700f,0x07f8c,0x30000,0xc0fc3,0x03c60,0xe001c,0x11e1e,0x3c003,0x00f80];
  const blues = ['284459','36566f','416480','4d7695','527d9b','6598b3','80a6bc'];
  const dark = ['0c1726','101e2e','172337','15273a','1c3043','1f3448','243951'];
  for (let j=0;j<11;j++) {
    const y=4+j*16;
    for (let i=0;i<20;i++) {
      const x=i*6, seed=(i*37+13*j+7*j*i)%71;
      const on=runs[j]&(1<<i), warm=(j+Math.floor(i/6))%3===1;
      const tint=Math.max(0,Math.min(6, 4+(i%9===4?1:0)+(seed%4===0?1:0)
        - (i<4 || (i>9 && i<16 && j>1+Math.floor((i-10)/2)) ? 2 : 0)));
      const face=blues[tint], inner=on ? (warm?'a3744b':'577590') : dark[tint];
      pair(x,y,6,16,'1a2e3e','080f18');
      pair(x+1,y+1,5,14,face,inner);
      pair(x+1,y+11,5,4,blues[Math.max(0,tint-1)],dark[Math.max(0,tint-1)]);
      pair(x+1,y+12,5,1,'273e53','111921');
      if (on) {
        pair(x+1,y+2,5,3,face,warm?'e9b773':'9db3cb');
        pair(x+1,y+3,4,1,'7692a4',warm?'fff2ca':'edf7ff');
        if (seed%3) pair(x+1+seed%2,y+8,3,3,'27435a',warm?'47322c':'21384d');
        if (seed%5<2) pair(x+1+seed%3,y+1,2,10,'456278',warm?'926542':'375266');
      } else if (seed%6===0) {
        pair(x+1,y+2,5,2,'5f88a5','27394a');
      }
      if (seed%11===0) pair(x+1,y+8,5,2,'152431','09111b');
      if (seed%3) pair(x+1,y+1,1,10,blues[Math.max(0,tint-1)],on?'283746':'101f2c');
    }
  }
  // Lobby. Double height glazing behind the bright lintel, a staircase,
  // ceiling coves and a reflected blue transom above the street shops.
  pair(0,184,120,44,'223947','162539');
  for (let i=0;i<10;i++) {
    const x=i*12, glass=i%5<2;
    pair(x+1,185,11,39,glass?'60818b':'476277',glass?'796c55':'455567');
    pair(x+1,187,11,3,'a3b9be',glass?'f1deaa':'ccb893');
    pair(x+3,191,7,1,'c0cac2','fff9da');
    pair(x+1,195,11,2,'394d56','2b333a');
    pair(x+1,198,11,11,'70888b',glass?'b18c56':'7b6b56');
    pair(x+3,199,8,1,'9eb3ad',glass?'ffe4ac':'fbeed2');
    pair(x+1,210,11,10,'32505b',glass?'6a594a':'303947');
    pair(x+1,210-(i%5)*2,11,2,'2c3843','162432');
    pair(x+1,185,1,39,'859ca3','474948');
    // Light behind taller interior columns is mostly indirect.
    if (i%3===1) {
      pair(x+4,190,4,33,'9eada8','9d8866');
      pair(x+5,190,1,33,'ced3ca','debd88');
      pair(x+7,190,1,33,'526c75','4a4645');
    } else {
      pair(x+2,215,3,7,'293f54','15232f');
      pair(x+2,215,3,1,'93b4c7','90b7ca');
    }
    pair(x+1,223,11,2,'b8c3c5','ffe0a2');
  }
  // At most 84 columns of the lobby UVs are used. The remaining
  // strip holds seven folded flutes, including gutters on all sides.
  pair(84,184,36,44,'324557','122033');
  for (let f=0;f<2;f++) {
    const y=190+16*f;
    pair(84,y,36,1,'162738','0b121e');
    pair(84,y+11,36,4,'263b4c','0e1724');
    for (let i=0;i<9;i++) {
      const x=84+4*i;
      pair(x,y,1,16,'8196a8','253649');
      pair(x+1,y,1,16,'394860','142639');
      pair(x+2,y,1,16,'132332','0b121f');
      pair(x+3,y+2,1,7,'405d74',i%4===1?'394759':'16283a');
    }
  }
  // By day the panes mirror a pale sky. Each one leans a little, so the tone
  // steps from pane to pane and a faint slanted edge crosses some of them.
  const hex=c=>[0,2,4].map(k=>parseInt(c.slice(k,k+2),16));
  const put=(x,y,c,k=1)=>rgb.set(c.map(v=>Math.min(255,Math.round(v*k))),3*(y*side+x));
  const sky=hex('7f98ab'), deep=hex('4f6a7b'), rail=hex('2f3f4a');
  for (let j=0;j<11;j++) for (let i=0;i<20;i++) {
    const seed=(i*37+j*61+i*j*7)%17/16;
    const drift=.5+.28*Math.sin(i*.31+j*.45)+.22*Math.sin(i*.63-j*.27+2);
    const mix=.18+.5*drift+.24*seed;
    for (let y=0;y<16;y++) for (let x=0;x<6;x++) {
      const edge=seed>.55 && x+y*.4<4 ? .10 : 0, m=Math.max(0,Math.min(1,mix+edge-.012*y));
      let c=sky.map((v,q)=>deep[q]+(v-deep[q])*m), k=1;
      if (y>11) k=.84;
      if (y===0 || y===11) { c=rail; k=1.2; }
      if (x===0) k*=.86;
      put(4+i*6+x,4+j*16+y,c,k);
    }
  }
  // Daylight leaves the lobby behind its grey green glass in shade.
  for (let y=184;y<228;y++) for (let x=0;x<88;x++) {
    const q=3*(y*side+x);
    [.70,.70,.68].forEach((k,c)=>{ rgb[q+c]=Math.round(rgb[q+c]*k); });
  }
  // Recesses of the rooftop screen, with a metal back and fine rails.
  pair(0,232,120,21,'446377','132134');
  for (let x=0;x<120;x+=10) {
    pair(x+2,235,5,16,'233946','0c1424');
    pair(x,232,2,21,'a1b3bb','273b49');
    pair(x+1,236,9,1,'708697','475666');
    pair(x+1,246,9,1,'607680','243548');
  }
  const uv=(x,y,w,h,nx=x,ny=y,reverse=false)=>[[x+4,y],[nx+132,ny]].map(([u,v],i)=>{
    const l=(u+.5)/side, r=(u+w-.5)/side, t=(v+.5)/side, b=(v+h-.5)/side;
    return i && reverse ? [[r,b],[r,t],[l,t],[l,b]] : [[l,b],[l,t],[r,t],[r,b]];
  });
  return {side,rgb,uv};
}

export function hanaFacade({pts,ox,oz}) {
  const skin=glass(), buckets=[[],[]], tint=c=>new Color(c).toArray();
  const lobby=11.6, roof=103.6;
  // Step over the existing 13-sided prism at its original mitres, even
  // along the south-east curve. The old flat panels had open corner seams.
  const edges=pts.map(([x,z],i)=>{
    const [x1,z1]=pts[(i+1)%pts.length], dx=x1-x, dz=z1-z, len=Math.hypot(dx,dz);
    return {x:x-ox,z:z-oz,len,u:dx/len,v:dz/len};
  });
  const mitre=edges.map(({u,v},i)=>{
    const p=edges.at(i-1), div=1+p.u*u+p.v*v;
    return [(p.v+v)/div,-(p.u+u)/div];
  });
  // Silvery frame of the rooftop screen, cresting at the curved corner.
  // The actual flat roof and space for its existing name remain untouched.
  const crest=[105,105,105.6,106.3,106.4,107.25,107.55,107.4,106.65,105.7,105,105,105];
  for (const [i,{x,z,len,u,v}] of edges.entries()) {
    const end=(i+1)%edges.length, normal=[v,0,-u];
    // Blend normals only across the rounded part, not the square
    // re-entrant corners. Reflected highlights follow the whole curve.
    const radial=j=>{
      const [x,z]=mitre[j], r=Math.hypot(x,z);
      return [x/r,0,z/r];
    };
    const left=i===4 ? normal : radial(i), right=i===8 ? normal : radial(end);
    const paneNormal=i>=4 && i<=8 ? [left,left,right,right] : normal;
    const pt=(a,y,d)=>{
      const m=a===0 ? mitre[i] : a===len ? mitre[end] : [v,-u];
      return [x+u*a+d*m[0],y,z+v*a+d*m[1]];
    };
    const quad=(p,c,n=normal,uv)=>buckets[uv?1:0].push([p,n,tint(c),uv]);
    const panel=(a,b,y,Y,d,c,uv)=>quad([pt(a,y,d),pt(a,Y,d),pt(b,Y,d),pt(b,y,d)],c,uv ? paneNormal : normal,uv);
    const flute=(a,b,lo,hi,base,d,c)=>{
      panel(a,b,lo,hi,d,c);
      quad([pt(a,lo,base),pt(a,hi,base),pt(a,hi,d),pt(a,lo,d)],'#4a5860',[-u,0,-v]);
      quad([pt(b,lo,d),pt(b,hi,d),pt(b,hi,base),pt(b,lo,base)],'#28343b',[u,0,v]);
    };
    const div=Math.ceil(len/21);
    for (let b=0;b<div;b++) {
      const l=b*len/div, r=b===div-1 ? len : (b+1)*len/div;
      const count=Math.max(1,Math.round((r-l)/1.54)), token=i*31+b*5;
      const width=count*6;
      // Different portions of the same atlas cover different wings.
      // Room lighting is independent of the reflected daylight silhouettes.
      panel(l,r,4.82,lobby,.13,'#f9fbff',skin.uv(0,184,12*Math.ceil(count/2),43));
      for (const f of [0,8,15]) {
        const rows=f===8 ? 7 : 8;
        const day=(token+f*3)%(21-count), night=(token*7+f*11)%(21-count);
        const sky=f===0?'#cfd8dd':f===8?'#e3eaee':'#fbfdff';
        panel(l,r,lobby+4*f,lobby+4*(f+rows),.13,sky,
          skin.uv(day*6,4+16*((token+f)%(12-rows)),width,rows*16,night*6,4+16*((token+f*2+1)%(12-rows)),!!((token+f)&1)));
      }
      panel(l,r,roof,107.65,.13,'#c9c8c2',skin.uv(0,232,10*Math.max(1,Math.round((r-l)/2)),21));
    }
    // Broad glazed transom over the retail strip. The projecting
    // metal cap and dark underside only extend 12 cm past the pane.
    panel(0,len,4.82,4.94,.25,'#4e6674');
    panel(0,len,4.94,5.04,.25,'#a8b4b3');
    quad([pt(0,5.04,.25),pt(0,5.04,.13),pt(len,5.04,.13),pt(len,5.04,.25)],'#95adb5',[0,1,0]);
    panel(0,len,8.56,8.70,.155,'#26322f');
    // Pale band and shadow gap between the lobby and the office floors.
    panel(0,len,lobby-.52,lobby+.02,.44,'#a9b1ae');
    quad([pt(0,lobby-.52,.13),pt(0,lobby-.52,.44),pt(len,lobby-.52,.44),pt(len,lobby-.52,.13)],'#39443f',[0,-1,0]);
    quad([pt(0,lobby+.02,.44),pt(0,lobby+.02,.13),pt(len,lobby+.02,.13),pt(len,lobby+.02,.44)],'#8d9794',[0,1,0]);
    panel(0,len,roof-.11,roof+.09,.17,'#698692');
    const cap=a=>crest[i]+(crest[end]-crest[i])*a/len;
    quad([pt(0,cap(0)-.15,.25),pt(0,cap(0),.25),pt(len,cap(len),.25),pt(len,cap(len)-.15,.25)],'#bac8d1');
    const n=Math.max(1,Math.round(len/1.9));
    for (let j=0;j<n;j++) {
      const a=(j+.5)*len/n;
      panel(a-.081,a+.081,roof,cap(a),.24,'#b0c4cb');
    }
    // One slim cap per pane joint and one rail per floor, on the grid that the
    // glass picture draws. The fluted spine and the slot keep their own surface.
    const covered=i===9 ? [1.6,15.2] : i===7 ? [1.5,4.55] : [0,0];
    const free=a=>a<covered[0]+.02 || a>covered[1]-.02;
    if (len>2) {
      for (let b=0;b<div;b++) {
        const l=b*len/div, step=len/div/Math.max(1,Math.round(len/div/1.54));
        for (let a=l;a<(b+1)*len/div-.1;a+=step) {
          if (a===0) { panel(0,.09,lobby,roof,.20,'#26343d'); continue; }
          if (free(a)) flute(a-.035,a+.035,lobby+.02,roof,.13,.215,'#30404a');
          flute(a-.045,a+.045,5.04,lobby-.52,.13,.40,'#2b3230');
        }
      }
      for (let f=1;f<23;f++) {
        for (const [a,b] of covered[1] ? [[0,covered[0]],[covered[1],len]] : [[0,len]]) {
          if (b-a>.3) panel(a,b,lobby+4*f-.05,lobby+4*f+.05,.165,'#2b3943');
        }
      }
    }
    if (i===7) {
      // Dark glazed slot. A single pale blade runs its full height on the west.
      const [a,b]=covered;
      for (const [lo,rows] of [[0,8],[8,8],[16,7]])
        panel(a,b,lobby+4*lo,lobby+4*(lo+rows),.17,'#59666d',skin.uv(66,68,12,rows*16,30,4,true));
      for (let f=1;f<23;f++) panel(a,b,lobby+4*f-.16,lobby+4*f+.16,.185,'#161f25');
      flute(a-.10,a+.06,lobby+.02,roof,.13,.34,'#1d282f');
      flute(b-.02,b+.16,lobby+.02,107.6,.13,.62,'#c3cbce');
    }
    // The close-spaced vertical aluminium blades are concentrated on
    // the south wing. Let sunlight catch an edge of their folded section.
    if (i===9) {
      // Keep the two framing blades as folded metal. The inner flutes
      // are smaller than a pixel from the station and need mip filtering.
      const a=1.6, w=13.6;
      for (let j=0;j<4;j++) {
        for (let f=0;f<23;f+=2) {
          const rows=Math.min(2,23-f), lo=lobby+4*f;
          const tint=f<16?'#c9c6bd':'#e9e5db';
          panel(a+w*j/4,a+w*(j+1)/4,lo,lo+4*rows,.16,tint,skin.uv(88,190,28,rows*16));
        }
      }
      flute(a,a+.15,lobby,roof,.16,.32,'#5a6d81');
      flute(a+w-.27,a+w,lobby,roof,.16,.34,'#122335');
    }
    if (i===2 || i===4) flute(.145,.44,lobby,roof,.13,.325,'#122438');
  }
  return {buckets,skin};
}
