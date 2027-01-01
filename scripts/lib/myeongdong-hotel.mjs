// A small paired atlas for Myeongdong's hotel curtain wall. Windows that
// are dark at night still reflect the street by day. All light is painted
// here at build time. No labels or photos are sampled.
export function hotelSkin() {
  const side = 256, rgb = Buffer.alloc(3*side*side);
  const fill = (x,y,w,h,color) => {
    if (x<0 || y<0 || x+w>side || y+h>side || w<=0 || h<=0) throw Error('outside hotel atlas '+[x,y,w,h]);
    const band = Buffer.from(color, 'hex');
    for (let j=y;j<y+h;j++) rgb.fill(band,(j*side+x)*3,(j*side+x+w)*3);
  };
  const patches = {};
  const pane = (key,x,y,w,h,nx,ny) => {
    patches[key] = [x,y,w,h,nx,ny];
  };
  const coat = (x,y,w,h,lit,d,n) => fill(x,y,w,h,lit?n:d);
  // Four rooms by seven floors. Curtains, a ceiling trough and a dark
  // recess fit in each room. Alternate the occupied rooms between stacks.
  for (const lamp of [0,1]) {
    const base = lamp*96;
    const put = (x,y,w,h,d,n) => coat(base+x,y,w,h,lamp,d,n);
    put(0,0,96,144,'b5bec2','05090e');
    for (let j=0;j<7;j++) for (let i=0;i<4;i++) {
      const x = 4+22*i, y = 4+19*j;
      const seed = i*11+j*7+i*j*3;
      const lit = [6,8,11,4,3,9,2][j] & (1<<i);
      const cool = seed%6<2;
      const pane = lit ? (cool?'837950':'9a6034') : '09111f';
      const lampTone = lit ? (cool?'eeeacf':'ffdf99') : '142131';
      put(x,y,22,19,'93a4a9','04090e');
      put(x,y,22,3,'c7d4d9','0c1015');
      put(x,y+3,22,1,'7b8588','111a21');
      put(x,y+4,22,14,'1d2f3a','030506');
      put(x+1,y+4,20,1,'374957','090c0f');
      put(x+1,y+5,20,12,j<4?'476985':'345372',pane);
      put(x+1,y+5,20,2,j<3?'7697ae':'5b7e99',lampTone);
      put(x+1,y+7,20,1,'486c86',lit?(cool?'b3aa87':'cca35f'):'101e2a');
      put(x+1,y+14,20,3,'2c4258',lit?'442f27':'070f18');
      const offset = seed%3;
      for (const col of [1,17-offset]) {
        put(x+col,y+5,4+offset,12,'6e8394',lit?(cool?'b08d53':'754227'):'101822');
        put(x+col,y+5,1,12,'385064',lit?'4a392f':'0a101b');
        put(x+col+2,y+5,1,12,'8295a8',lit?(cool?'d6ae6d':'a77343'):'172238');
      }
      if (lit && (i+j)%3) {
        put(x+12,y+12,4,2,'6b7780','ffe2aa');
        put(x+13,y+14,2,2,'3e4d58','aa6e3a');
      }
      put(x+9,y+4,1,14,'203443','07080b');
      put(x+10,y+4,1,14,'577188','17212a');
      put(x,y+18,22,1,'d9e1e8','11181d');
      put(x,y,1,19,'7a858b','0c151d');
    }
    // Trade floors. Keep the long windows on one horizontal rhythm while
    // groups of shops use different temperatures and positions of lights.
    put(0,144,96,112,'93a4a9','04090e');
    for (let j=0;j<3;j++) for (let i=0;i<4;i++) {
      const x=4+i*22, y=148+j*34;
      const warm=(i+3*j)%5!==1;
      put(x,y,22,34,'afbec8','0b121c');
      put(x,y,22,2,'c7cfd6','19232e');
      put(x,y+4,22,28,'293b53','10121d');
      put(x+1,y+5,20,26,'466887',warm ? '775846':'293950');
      put(x+1,y+5,20,3,'89a6ae',warm ? 'ac8351':'557084');
      put(x+1,y+8,20,1,'b6c0ba',warm ? 'ffe1a7':'9cc2d6');
      for (let k=0;k<3;k++) {
        put(x+3+k*6,y+6,3,1,'cdb994',warm ? 'fff7e7':'bbd3e6');
        put(x+3+k*6,y+14,4,11,'54778a',warm ? 'a87748':'374959');
        put(x+3+k*6,y+14,4,1,'81949d',warm ? 'e8cd97':'617484');
      }
      put(x+1,y+25,20,6,'324c60',warm ? '503722':'222932');
      for (const k of [0,10,21]) put(x+k,y+4,1,27,'233449','060910');
      put(x,y+31,22,1,'e0e3db','38404a');
      put(x,y+32,22,2,'859497','151b21');
    }
  }
  pane('rooms',4,4,88,133,100,4);
  pane('retail',4,148,88,102,100,148);
  // One wide curved bay. Preserve the pale horizontal bands and narrow
  // central strip visible above exit 6 when seen from across Toegye-ro.
  for (const lit of [0,1]) {
    const base=192+32*lit;
    const put=(x,y,w,h,d,n)=>coat(base+x,y,w,h,lit,d,n);
    put(0,0,32,256,'acb9bf','0c1019');
    for(let j=0;j<14;j++) {
      const y = 9+j*17, warm=(j*7+2)%11<3;
      put(2,y,28,17,'426887','101f32');
      put(2,y+1,28,2,'6787a3',warm?'bda587':'183347');
      put(2,y+3,28,8,'54788d',warm?'765642':'132236');
      put(2,y+11,28,4,'315775','0b192a');
      put(2,y+15,28,2,'b4c2c3','1a242c');
      for (const k of [2,15,29]) put(k,y,1,15,'354f61','070f1b');
      put(14,y,1,15,'89a8b5','223345');
      put(27,y,1,15,'78a0b4','213a4a');
      if (warm) for (const k of [5,18]) put(k,y+3,7,1,'afc5ca','ffe4af');
    }
  }
  pane('curve',194,9,28,238,226,9);
  // Both UV sets use the same source image. Crop at half texels to keep
  // the neighbouring casing away from the highlights.
  const coords = (key,part=0,count=1,from=0,rows=1,reverse=false) => {
    const [x,y,w,h,nx,ny] = patches[key];
    return [[x,y],[nx,ny]].map(([u,v],lamp)=>{
      const l=(u+w*part/count+.5)/side,r=(u+w*(part+1)/count-.5)/side;
      const t=(v+h*from/rows+.5)/side,b=(v+h*(from+1)/rows-.5)/side;
      return lamp&&reverse ? [[r,b],[r,t],[l,t],[l,b]] : [[l,b],[l,t],[r,t],[r,b]];
    });
  };
  return { rgb, side, coords };
}
