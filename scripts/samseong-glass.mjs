// Samseong Station. Original miniature drawings, made offline.
// One repeated facade on the long walls. The name sits on its own UVs once.
// No photographs, downloaded fonts, signs or reference pixels are embedded.
import sharp from 'sharp';

export const W = 256, H = 416;
const BAYS = 32, PITCH = W/BAYS;
export const FLOOR = [0, 308], CAP = [308, 340], TRUSS = [340, 360], LOBBY = [360, 416];

const glyph = {
  G:'M9 4V1Q0 -2 0 7T9 13V8H6M9 8h1',
  L:'M1 0V14H9V11M0 0H3',
  A:'M0 14L5 0L10 14M2 9H8M0 14H2M8 14H10',
  S:'M9 3V1Q1 -2 1 3Q1 5 5 7T9 11Q9 16 1 13V11',
  T:'M0 3V0H10V3M5 0V14M3 14H7',
  O:'M5 0Q.5 0 .5 7T5 14T9.5 7T5 0Z',
  W:'M0 0L2.5 14L5 4L7.5 14L10 0M0 0H2M8 0H10',
  E:'M9 3V0H1V14H9V11M1 7H7V5M7 7V9',
  R:'M0 0H5Q9 0 9 3.5T5 7H1M1 0V14M0 14H3M5 7L9 14H10',
  P:'M0 0H5Q9 0 9 4T5 8H1M1 0V14M0 14H3',
  K:'M1 0V14M0 14H3M0 0H3M9 0L1 9M4 6L9 14H10M7 0H10',
  H:'M1 0V14M9 0V14M1 7H9M0 0H3M7 0H10M0 14H3M7 14H10',
  Y:'M0 0L5 7L10 0M5 7V14M3 14H7M0 0H2M8 0H10',
};

// Draw a coverage mask for the dark office letters and evening edge
// light. The hotel name remains between the two west roof rails.
async function letters(text) {
  const hotel = text[0] === 'P';
  const stride = hotel ? 25 : 22;
  const paths = [...text].map((c,i) => {
    const x = (W-14-stride*(text.length-1))/2 + stride*i;
    return c === ' ' ? '' : `<path transform="translate(${x},6) scale(1.4 1.42)" d="${glyph[c]}"/>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="32" fill="none" stroke="#fff" stroke-width="1.24" stroke-linecap="square">${paths}</svg>`;
  return sharp(Buffer.from(svg)).ensureAlpha().extractChannel('alpha').raw().toBuffer();
}

function paint(hotel) {
  const data = Buffer.alloc(W*H*3);
  function rect(x,y,w,h,c) {
    for(let b=y;b<y+h;b++) for(let a=x;a<x+w;a++){
      const t = (b*W+a)*3;
      data[t] = c>>16; data[t+1] = c>>8; data[t+2] = c;
    }
  }
  const encode = () => sharp(data,{raw:{width:W,height:H,channels:3}})
    .png({palette:true,colours:hotel?56:64,dither:0,compressionLevel:9,effort:7}).toBuffer();
  return { rect, encode };
}

// Each office spans several panes. Long cool ceiling lights alternate with
// amber suites above the junction. At lower levels desks and the reflected
// street dominate. The lighting pattern is illustrative.
function offices(d, n) {
  const off = 0x0a1019, frame = 0x192b30;
  const cool = [0x84a887,0x384f41,0xebfff4], warm = [0xb47e38,0x5b391c,0xffdf81];
  // By day: grey-blue glass, a little lighter near the sky. The bands and
  // mullions are real geometry, so the panes stay calm.
  const mix = (a, b, t) => [16, 8, 0].reduce((c, k) =>
    c | Math.round((a >> k & 255) * (1 - t) + (b >> k & 255) * t) << k, 0);
  const pane = [0, .07, .03, .11, .05];
  for (let f = 0; f < 28; f++) {
    const y = f * 11;
    // A narrow highlight changes sides on the horizontal slab once it
    // drops below the reflected skyline. Keep the spandrel itself dark.
    d(0,y,W,11,0x25333b);
    d(0,y,W,1,0x5c6d75);
    d(0,y+1,W,2,0x2f3f48);
    n(0,y,W,11,off);
    n(0,y+1,W,2,f < 9 ? 0x243547 : 0x142338);
    n(0,y+(f < 9 ? 0 : 3),W,1,f < 9 ? 0x304155 : 0x52637b);
    // A few dark storeys between lit ones prevent a repeating checkerboard.
    const row = (f*37 + f*f*3 + 13) % 47;
    let end = 0, lit, tone;
    for (let b = 0; b < BAYS; b++) {
      const x = b * PITCH;
      if (b === end) {
        const suite = (row*17 + b*b*7 + f*b*3 + b*11) % 97;
        end += 3 + suite % 4;
        lit = suite % 11 < (f < 9 ? 5 : 6);
        tone = suite % 5 < 3 ? cool : warm;
      }
      // The long arc facing the crossing includes bays 13 through 25.
      const front = b >= 6 && b <= 24;
      const ribbon = front && f < 8;
      const on = ribbon ? (f === 0 ? b >= 13 : f !== 3 || b >= 10)
        : (lit || (front && f % 4 === 0 && b < 16)) && f !== 11 && f !== 19;
      const [back, shadow, strip] = ribbon ? (f === 1 || f >= 6 ? warm : cool) : tone;
      const k = (b*3 + ((b>>2)*f + row) % 7) % 5; // five desk and blind layouts
      const reflected = f >= (b >> 2) % 4 * 3 + 8;
      const rim = b >= 22 && b <= 24;
      // Three tones per pane: ceiling edge, sky, and the lower room behind.
      const tone0 = mix(0x7d9cab, 0x587481, f / 27);
      const glass = mix(tone0, 0x9fb6bf, pane[(b*7 + f*3 + (b>>2)*f) % 5]);
      d(x,y+4,1,6,0x33444d);
      d(x+1,y+4,7,6,glass);
      d(x+1,y+4,7,1,mix(glass, 0x24333b, .5));
      d(x+1,y+8,7,2,mix(glass, 0x2b3d46, .28));
      // Roller blinds, lowered by different amounts in about one bay in five.
      const drop = (b*5 + f*11 + (b>>1)*f) % 19;
      if (drop < 4) d(x+1,y+4,7,1 + drop,mix(glass, 0xc3c8c2, .5));
      // Keep a faint reflection in empty rooms.
      n(x+1,y+4,7,6,reflected ? 0x242f38 : 0x29364a);
      if (on) {
        n(x+1,y+4,7,6,shadow);
        n(x+1,y+5,7,4,back);
        if (f < 6) {
          if (k !== 3) n(x+2,y+4,5,1,strip);
          if (k < 3) n(x+1,y+6,5,1,strip);
          if (k === 1 || k === 2) n(x+3,y+8,3,2,off);
          if (k === 2) n(x+5,y+7,1,2,off);
          if (k === 3) {
            n(x+2,y+5,2,5,off);
            n(x+5,y+7,2,1,strip);
          }
        } else {
          if (k === 1 || k === 4) n(x+2,y+5,5,1,strip);
          n(x+1,y+8,5,2,frame);
          if (k === 3) {
            n(x+2,y+6,3,2,off);
            n(x+6,y+5,2,4,shadow);
          }
          if (k === 2 || k === 4) n(x+3,y+7,3,1,strip);
          if (k === 0) n(x+2,y+8,3,1,strip);
        }
        if (k === 0) n(x+1,y+4,7,3,shadow); // blind
        if (k === 1 && f % 2) n(x+1,y+4,2,6,frame);
        if (k === 4) {
          // A chair, desktop and monitor read against the back wall.
          n(x+2,y+8,5,1,off);
          n(x+4,y+6,2,2,frame);
          n(x+2,y+7,1,3,off);
        }
        if (b === end-1 && !ribbon) n(x+6,y+4,2,6,off); // partition
      } else if (b % 5 === 3) {
        n(x+2,y+4,4,6,shadow);
        if (f % 3 === 1) n(x+2,y+5,3,1,back);
      }
      // A thin tint from the bright sky bends into the corner and a much
      // narrower cool return catches street light lower down the pane.
      if (rim && f < 6) {
        const drift = b === 22 ? 5 : b === 24 ? 3 : 1;
        n(x+drift,y+4,8-drift,6,f < 4 ? 0x72808c : 0x776556);
        n(x+drift,y+1,8-drift,2,0x354154);
        n(x+6,y+4,1,6,0x464f61);
        if (k < 3) n(x+3,y+6,3,1,0xabb8ba);
      }
      // The pale sign and blue reflection are broken by the floor
      // bands. They follow the bend across several storeys.
      if (b === 22 && f >= 6 && f <= 17 && f !== 12) {
        n(x+3,y+4,2,6,f<13 ? 0xb8d2e1 : 0x41637d);
        if (f===9 || f===10 || f===14) n(x+2,y+4,3,5,0xf0fcff);
      }
      if (b === 18 && f >= 9 && f <= 22 && k !== 1) {
        n(x+1,y+4,6,6,f === 13 || f === 14 ? 0x207fa8 : 0x234366);
        if (k === 0 || k === 4) n(x+2,y+4,4,k === 0 ? 2 : 5,0x8ed8f2);
        if (k === 3) n(x+3,y+4,4,4,0xe8fff8);
        if (f === 14) n(x+2,y+5,2,5,0x8ed8f2);
      }
    }
  }
}

function hotelRooms(d,n) {
  const levels = 21, h = 14;
  const curtain = [0x6c5745,0x95735b,0x544733];
  const lights = [0xffd497,0xe9b27b,0xe6caaa];
  for(let f=0;f<levels;f++){
    const y = h*f, hash = (f*47+f*f*5+17)%83;
    for(let bay=0;bay<BAYS;bay++){
      const x = PITCH*bay, room = Math.floor((bay+hash%3)/3);
      const key = (hash+room*19+f*room*7+room*room)%53;
      const blind = key%4 === 0;
      const on = key%7<2;
      const tone = lights[(room+hash)%lights.length];
      // Tint by vertical reflections, medium-distance neighbours and blinds.
      const wall = f>levels-4-((bay*9>>3)%6);
      const stripe = ((bay>>2)+1)%3;
      const blue = wall ? 0x627b7f : blind ? 0xa3b2af : [0x89a3a5,0x789598,0x91a8a7][stripe];
      d(x,y,8,h,blue);
      n(x,y,8,h,0x101b2a);
      d(x,y,1,h,0x4b5e61);
      n(x,y,1,h,0x080e1c);
      d(x,y,8,1,0xd3dae1);
      d(x+1,y+1,7,2,0x5a7073);
      d(x+1,y+3,7,1,0x3f5356);
      d(x+1,y+h-1,7,1,0x5c7376);
      if(!wall && (bay*5+f*3)%7<2) d(x+(bay%2?5:1),y+4,2,h-5,0xb9c5bd); // drawn curtain
      n(x,y,8,1,0x303d50);
      n(x+1,y+1,7,2,0x08101d);
      if(on){
        n(x+1,y+4,7,9,key%3===0?0x382e2c:0x594230);
        n(x+1,y+4,7,2,0xac7958);
        n(x+1,y+4,2,9,curtain[key%3]);
        if((bay+hash%3)%3===1){
          n(x+4,y+7,2,3,0xb46a42);
          n(x+3,y+7,4,2,tone);
          n(x+1,y+11,7,2,0xc28b59);
        }
        n(x+1,y+12,7,1,0x382c26);
      }
    }
  }
}

// A mezzanine and a strip of recessed lobby light, above existing shops.
function arcade(d,n,hotel) {
  const y = LOBBY[0];
  d(0,y,W,56,0x364759);
  n(0,y,W,56,0x101724);
  for(let x=0;x<W;x+=32){
    const k=x/32, quiet=k%3===1;
    d(x,y,32,5,hotel?0xacb8bc:0x506067);
    n(x,y,32,4,0x272527);
    d(x+1,y+6,31,48,hotel?0x72898c:0x587988);
    n(x+1,y+6,31,48,quiet?0x413023:0x66523c);
    for(let i=0;i<4;i++){
      const a=x+i*8, step=(k*7+i*5)%9;
      d(a,y+27+step,8,23-step,0x435f6b);
      d(a+3,y+6,1,43,0x617585);
      d(a,y+6,1,48,0x203342);
      n(a+1,y+6,7,9,quiet?0x694a33:0x99764c);
      n(a+1,y+7,7,2,quiet?0xb9835c:0xffdf9d);
      n(a+4,y+12,2,1,0xffe9b8);
      n(a+1,y+16,7,1,0xebc488);
      n(a+1,y+40+step,7,12-step,0x2b2826);
      n(a,y+6,1,48,0x0c1016);
    }
    for(const a of [x+6,x+20]){
      d(a,y+16,3,34,0x6e777a);
      n(a,y+17,3,34,quiet?0x6f5340:0x9f7d55);
      n(a,y+17,1,34,quiet?0xb1845c:0xe2b57b);
    }
    // Deep reveals behind the tinted glass. Alternating tables, a planted
    // niche and an unlit reflection interrupt the pace of the glazing.
    d(x+20,y+16,1,34,0x96958a);
    if(k%2===0){
      for(const c of [d,n]){
        c(x+13,y+38,2,9,0x322a24);
        c(x+9,y+38,10,2,0x392d28);
        c(x+10,y+41,2,5,0x302420);
        c(x+17,y+41,2,5,0x302420);
      }
      n(x+9,y+37,10,1,0xcd975b);
      n(x+14,y+19,1,6,0x231b1b);
      n(x+12,y+25,5,2,0xffe8bc);
    }else{
      for(const c of [d,n]){
        c(x+12,y+42,5,5,0x463832);
        c(x+14,y+33,1,9,0x1c2328);
        c(x+11,y+31,7,5,0x293631);
        c(x+12,y+28,4,10,0x21312f);
        c(x+17,y+32,2,2,0x273336);
      }
      n(x+12,y+42,5,1,0xb5835b);
    }
    d(x,y+21,32,1,0x2b3940);
    n(x,y+21,32,1,0x191819);
    for(const c of [d,n]){
      c(x+24,y+17,1,33,0x2e353e);
      c(x+16,y+17,1,33,0x202732);
      c(x,y+48,32,1,0x2e3a42);
    }
  }
}


export async function stationGlass(hotel) {
  const day = paint(hotel), night = paint(hotel), d = day.rect, n = night.rect;
  if (hotel) hotelRooms(d,n);
  else offices(d,n);
  arcade(d,n,hotel);
  const y = CAP[0], l = TRUSS[0], mask = await letters(hotel?'PARK HYATT':'GLASS TOWER');
  for(let x=0;x<W;x++){
    const line = x%12===2;
    d(x,y,1,32,hotel ? (line ? 0x667d85 : 0x97a8ac) : (line ? 0x939b99 : 0xbac2bf));
    n(x,y,1,32,hotel ? (line ? 0x57483e : 0x81725d) : (line ? 0x0f1620 : 0x202632));
    for(let j=2;j<30;j++){
      const k = mask[j*W+x];
      if(k<48)continue;
      const edge = k<154;
      d(x,y+j,1,1,hotel ? (edge?0x425363:0x102336) : (edge?0x43565f:0x18262c));
      n(x,y+j,1,1,hotel ? (edge?0x3e3a36:0x0b1220) : (edge?0xeffffb:0xacd1d4));
    }
    d(x,l,1,20,hotel?0x6f8a8e:0x1c2d3b);
    n(x,l,1,20,hotel?0x765238:0x0a1220);
    if(hotel){
      d(x,l+1,1,2,0xc8ced2);
      n(x,l+3,1,2,0xf5ce90);
    }else{
      const row = l+3+(x%26<13?x%26:25-x%26);
      d(x,row,1,3,0x61717b);
      n(x,row,1,3,0x283749);
    }
    if(x%8===0){
      d(x,l,1,20,0x192637);
      n(x,l,1,20,0x0e1722);
    }
  }
  return [await day.encode(),await night.encode()];
}
