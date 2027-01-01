// Paint the two halves of a single image in sRGB. The left half is seen
// by sunlight, the right half supplies independent night-time illumination.
// Nothing in this file runs in the browser.
import sharp from 'sharp';

const W = 512, H = 256;
const scale = (rgb, gain) => rgb.map(c => Math.max(0, Math.min(255, Math.round(c * gain))));
const amber = [255, 207, 140], ivory = [255, 241, 202], foyer = [248, 211, 161];
const blue = [55, 87, 121], sky = [108, 144, 175], shade = [10, 18, 30];
const dark = [4, 7, 12], mullion = [21, 33, 47], ledge = [74, 84, 94];

export async function makeWindows() {
  const rgb = Buffer.alloc(W*H*3);
  const rects = {};
  // Duplicate two texels on each edge. Adjacent strips can then have
  // different amounts of light behind the same vertical frame.
  function tile(name, x0, y0, width, height, sample) {
    if (rects[name] || x0+width>W/2 || y0+height>H) throw Error(name);
    const w = width-4, h = height-4;
    // The tall slabs read through shaded glass. The low galleries are open
    // to the street. Hold the warm colour of the lamps as they approach
    // white and let the cool western ribs catch more of the sky.
    const room=name.startsWith('rooms');
    const daytime=room ? 1.34 : name.startsWith('foyer') ? 1.22 : 1;
    const exposure=room ? 1.40 : name==='endcap' ? 1.31 :
      name.startsWith('wash') ? 1.79 : 1.64;
    rects[name] = [x0+2, y0+2, w, h];
    for (let y=-2;y<h+2;y++) for (let x=-2;x<w+2;x++) {
      const i=Math.max(0,Math.min(w-1,x)), j=Math.max(0,Math.min(h-1,y));
      const [day,night]=sample(i,j,(i+.5)/w,(j+.5)/h);
      const off=3*((y0+2+y)*W + x0+2+x);
      const peak=Math.max(...night);
      const boost=Math.min(exposure,255/Math.max(1,peak));
      rgb.set(scale(day,daytime),off);
      rgb.set(scale(night,boost),off+W/2*3);
    }
  }

  // Seven storeys of guest rooms. Full-width dark spandrels separate
  // the floors. Curtains screen the bedside lamps and ceiling recesses.
  for (let k=0;k<12;k++) tile('rooms'+k,20*k,0,20,116,(x,y)=>{
    const row=Math.floor(y/16), v=y%16;
    const seed=(37*k+17*row+11*k*row+13*row*row+9)%101;
    const lit=seed<25, warm=seed%4;
    const lamp=warm?amber:ivory;
    const tint=.68+.08*(k%4)+.018*(6-row);
    if (v===12 || v===15) return [mullion,dark];
    if (v>12) return [[41,56,79],[6,10,16]];
    if (x===7 || x===8) return [v===0?ledge:mullion,dark];
    const curtain=x<seed%4 || x>=15-(seed*5%4);
    const skyLine=v<(k+row)%5+3;
    const daylight=scale(curtain?sky:blue,tint*(skyLine?1.19:.91));
    if (!lit) return [daylight,skyLine?[15,23,35]:shade];
    if (curtain) return [daylight,scale(lamp,(x%2 ? .26 : .32))];
    const side=(x<8)===(seed%2===0);
    let gain=side ? .42 : .16;
    if (v===1) gain+=.33;
    if (v===2) gain+=.13;
    if (side && v>=6 && v<8 && x%8>=3 && x%8<=5) gain=.94;
    if (v>=9) gain*=.31;
    return [daylight,scale(lamp,gain*(.84+seed%4*.08))];
  });
  tile('endcap',240,0,16,116,(x,y,u,v)=>{
    const joint=y%14===0 || x===2 || x===9;
    return [scale([154,169,181],joint ? .65 : .75+v*.15+u*.1),
      scale([64,77,107],joint ? .39 : .52+u*.27)];
  });

  // Set-back glazing of the top galleries, one panel per column bay.
  for (let k=0;k<3;k++) tile('lounge'+k,32*k,116,32,56,(x,y,u)=>{
    const row=Math.floor(y/13), v=y%13;
    const open=(k+row*2)%4===0 || (k===2&&row===3);
    if (v===0||v>10) return [v===11?ledge:mullion,dark];
    if (x%7===6) return [mullion,dark];
    const reflection=scale(blue,.72+Math.abs(u-.34)*.7);
    if (!open) return [reflection,scale(blue,v<3 ? .29 : .13)];
    const glow=v===2 ? .94 : v===3 ? .61 : v>8 ? .13 : x%7<2 ? .24 : .38;
    return [reflection,scale(k===1?ivory:amber,glow)];
  });

  // Above the department store's entrance, framed vertical recesses and
  // broad pools of warm light. There is no seasonal campaign or lettering.
  for (let k=0;k<2;k++) tile('slots'+k,96+40*k,116,40,56,(x,y,u,v)=>{
    const c=Math.abs(u-.5), t=y%8;
    if (c>.39) return [scale([154,135,112],.9+v*.08),scale(foyer,.11+.24*v)];
    if (c>.33||t===0) return [mullion,dark];
    if (t===1) return [ledge,[65,48,32]];
    const on=(Math.floor(y/8)+k*2)%5!==1;
    const gain=on?(t===2 ? .89 : t>5 ? .37 : .61):.1;
    return [scale([151,152,149],.88-v*.21),scale(k?ivory:amber,gain*(1-c*.97))];
  });
  for (let k=0;k<2;k++) tile('wash'+k,176+40*k,116,40,56,(x,y,u,v)=>{
    const joint=y%8===0 || x%12===0;
    const c=Math.abs(u-.5), cone=Math.exp(-(.4+4*v)*c*c*11);
    const down=Math.exp(-(4.8-3.8*v)*c*c*10);
    const spill=.14 + .28*v + .48*cone*v*v + .25*down*(1-v)**3;
    return [scale([205,190,175],(.90+.06*u-.09*c)*(joint ? .85 : 1)),
      scale(k?ivory:foyer,spill*(joint ? .83 : 1))];
  });

  // Foyer windows seen from the opposite side of the intersection. Narrow
  // lines of downlights recede behind the thicker front window frames.
  for (let k=0;k<4;k++) tile('foyer'+k,64*k,172,64,40,(x,y,u,v)=>{
    const frame=x%15===0||x===59||y===9||y===31;
    if (frame) return [x%15===0?ledge:mullion,dark];
    const depth=Math.abs(u-.5);
    const ceiling=7.5-6*depth;
    const lamp=k===3?ivory:amber;
    const reflection=scale(sky,.59+.36*(1-v)-.22*depth);
    if (y<ceiling) {
      const led=y===2&&x%10<3 || y===5&&x%6===3;
      return [led?[189,183,159]:reflection,led?ivory:scale(lamp,.53)];
    }
    if (y<ceiling+1) return [ledge,scale(lamp,.96)];
    if (v>.89) return [scale(reflection,.62),scale(lamp,.19+.13*depth)];
    const arch=x%19<3||x%19>16;
    if (k===1&&y>=17&&y<29) {
      const shelf=y%6===0;
      return [scale(reflection,shelf?1:.78),scale(foyer,shelf ? .65 : .29+(x%4)*.058)];
    }
    const door=k===2&&u>.34&&u<.66;
    const side=(x%19<5||x%19>14)&&y>14&&y<28;
    return [scale(reflection,door ? .76 : arch ? .84 : 1),
      scale(lamp,door ? .27 : arch ? .25 : side ? .48 : .72-.27*v)];
  });

  for (let k=0;k<2;k++) tile('clerestory'+k,48*k,212,48,44,(x,y,u,v)=>{
    if (x%11===0||y===11||y===36) return [mullion,dark];
    const blind=(Math.floor(x/11)+k)%3===1;
    const gain=blind ? .10 : y<8 ? .81 : .61-.31*v;
    return [scale(sky,.65+.36*Math.abs(.5-u)),scale(ivory,gain)];
  });
  for (let k=0;k<2;k++) tile('bronze'+k,96+40*k,212,40,44,(x,y,u,v)=>{
    const join=y%8===0||x%9===0;
    const pool=Math.exp(-((u-.5)**2*18*(.5+v*2)));
    const light=.11+.26*v+.5*pool*v*v+(k?.19*(1-v)**2:0);
    return [scale([160,121,93],(join ? .82 : 1)*(.84+.14*v)),
      scale([255,148,85],light*(join ? .76 : 1))];
  });
  const trims=[
    ['cove',[228,220,196],[247,210,151]],
    ['cool',[155,183,211],[110,150,197]],
    ['silver',[207,206,190],[65,83,109]],
    ['beacon',[126,65,57],[238,60,31]],
    ['warm',[201,182,149],[137,89,56]],
    ['inside',[161,168,159],[180,139,89]],
    ['liner',[80,96,108],[42,51,61]],
    ['lamp',[244,230,208],[255,240,207]],
  ];
  for (const [i,[key,day,night]] of trims.entries()) {
    tile(key,176+20*(i%4),212+22*Math.floor(i/4),20,22,()=>[day,night]);
  }

  const png=await sharp(rgb,{raw:{width:W,height:H,channels:3}})
    .png({palette:true,colours:128,dither:0,compressionLevel:9}).toBuffer();
  function panel(key,u0=0,u1=1,v0=0,v1=1) {
    const [x,y,w,h]=rects[key];
    return [[u0,v1],[u0,v0],[u1,v0],[u1,v1]].map(([u,v])=>{
      const day=(x+u*w)/W;
      return [day,(y+v*h)/H,day+.5];
    });
  }
  return {png,panel};
}
