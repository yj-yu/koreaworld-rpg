import { thrifty } from './metro-hall-look.js';
import { softShapes } from './soft-shapes.js';
import { PLATFORM_SPAN, WALL } from './metro-path.js';

// Rounded fittings of a subway platform: bevelled pillars, the frames of the transfer
// doors, the service door in the end wall, and the small equipment on walls and ceiling.
// What stands where is an estimate. All of it goes into one mesh with the finishes of the boxes.
const steel=0x8394a0, iron=0x40494c, ink=0x1a2023, pale=0xd4d8d6, red=0xc4281e;

// Where the cabinet with breathing masks stands. metro-walk.js keeps people out of it.
export const LOCKER={x:14.4,half:.68,depth:.62};
const SERVICE=8.05; // middle of the service door, metres from the platform edge

// soffit(d) is the height of the ceiling d metres from the middle of the platform.
export function fitPlatform({T,parent,material,profile,soffit,piers,shafts,y,platform,openings,island,accent,exitPost}) {
  const soft=thrifty(softShapes(T,{base:y,near:7,name:'metro-platform-shapes'}));
  const edge=platform+PLATFORM_SPAN, mid=platform+PLATFORM_SPAN/2;
  if(piers) pillars(soft,profile,shafts,y,platform+.46,piers,accent);
  for(const side of [-1,1]) {
    const here=openings.filter(p=>p.side===side);
    for(const p of here) portal(soft,side,y,edge-p.inset,p.half,Number.parseInt(p.line.color.slice(1),16));
    if(!here.some(p=>Math.abs(p.inset-SERVICE)<p.half+.75)) serviceDoor(soft,side,y,edge-SERVICE);
  }
  locker(soft,LOCKER.x,y,platform+(island?.13:.066));
  if(!exitPost) intercom(soft,2.13,y,platform+(island?.134:.066));
  overhead(soft,profile,y,mid,soffit);
  soft.build(material,parent);
  return soft;
}

function pillars(soft,profile,shafts,y,z,{w,colour},accent) {
  for(const x of shafts) {
    soft.object(x,z,11);
    soft.box(w,4.04,.44,x,y+2.02,z,colour,{k:32,r:.04});
    soft.box(w+.03,.18,.47,x,y+.09,z,steel,{k:3,r:.045});
    soft.box(w+.05,.15,.49,x,y+3.388,z,iron,{r:.045});
    if(profile.key.startsWith('cheongnyangni/')) soft.box(w+.008,1.28,.448,x,y+.86,z,0x9c7158,{k:8,r:.042});
    if(profile.column==='y') soft.box(w+.006,.64,.446,x,y+2.858,z,0xffbd32,{r:.042});
    else soft.box(w+.006,.1,.446,x,y+2.33,z,accent,{r:.042});
  }
}

// A steel door frame with rounded edges. The line colour runs down its inside.
function portal(soft,side,y,z,half,hex) {
  soft.place(side*WALL,y,z,-side*Math.PI/2,12);
  for(const s of [-1,1]) {
    soft.box(.13,2.74,.27,s*(half+.01),1.37,.0,steel,{k:3,r:.022});
    soft.box(.022,2.5,.05,s*(half-.062),1.35,.05,hex,{sharp:true});
    soft.box(.16,.12,.30,s*(half+.01),.06,.0,iron,{r:.02,far:false});
  }
  soft.box(half*2+.15,.13,.27,0,2.715,.0,steel,{k:3,r:.022});
  // Housing of the lit sign over the door.
  soft.box(half*2+.02,.62,.13,0,3.025,.092,0x2c3338,{r:.025});
}

// A flush steel door for the staff, with a no entry disc, closer, lever and an extinguisher beside it.
function serviceDoor(soft,side,y,z) {
  soft.place(side*(WALL-.075),y,z,-side*Math.PI/2,9);
  const grey=0xa9b1b3;
  for(const s of [-1,1]) soft.box(.07,2.14,.07,s*.485,1.07,.012,0x7d878b,{r:.012});
  soft.box(1.04,.07,.07,0,2.155,.012,0x7d878b,{r:.012});
  soft.box(.9,2.1,.03,0,1.055,.005,grey,{k:8,r:.006});
  soft.box(.86,.2,.006,0,.13,.022,steel,{k:3,sharp:true});
  for(let i=0;i<5;i++) soft.box(.42,.012,.014,0,.36+i*.035,.022,0x7c8588,{sharp:true,far:false});
  soft.turn([[.115,0],[.115,.004],[0,.004]],0,1.56,.021,red,{rx:Math.PI/2,n:24});
  soft.box(.15,.036,.003,0,1.56,.0275,0xf4f6f4,{sharp:true});
  // Lever with its plate, and the closer at the top.
  soft.box(.045,.2,.012,.37,1.02,.024,steel,{k:3,r:.005,far:false});
  soft.tube([[.37,1.05,.02],[.37,1.05,.07],[.35,1.05,.078],[.25,1.05,.078]],.011,steel,{k:3,n:8});
  soft.box(.26,.055,.05,-.25,2.05,.044,0x969fa2,{r:.012,far:false});
  soft.tube([[-.18,2.09,.05],[.02,2.12,.12],[.1,2.15,.04]],.008,0x969fa2,{n:6,far:false});
  extinguisher(soft,-.86);
  // Loudspeaker, and a sealed switch box with its conduit.
  soft.box(.26,.36,.12,-.86,2.62,.06,pale,{r:.03});
  soft.box(.2,.29,.004,-.86,2.62,.121,0x6d7577,{sharp:true});
}

function extinguisher(soft,x) {
  soft.box(.34,.07,.2,x,.035,.12,0x3c4447,{r:.02});
  soft.turn([[.068,.07],[.078,.09],[.078,.42],[.066,.475],[.03,.51],[.024,.55],[0,.55]],x,0,.12,red,{k:21,n:16});
  soft.turn([[.0795,.2],[.0795,.34]],x,0,.12,0xe9ebe6,{n:16,far:false});
  soft.box(.03,.04,.13,x,.585,.14,ink,{r:.008,far:false});
  soft.tube([[x+.02,.56,.12],[x+.1,.53,.13],[x+.105,.36,.13],[x+.088,.2,.13]],.012,ink,{n:7});
  soft.box(.2,.2,.006,x,1.32,.004,red,{r:.002});
  soft.box(.05,.1,.004,x-.012,1.305,.009,0xf4f6f4,{sharp:true});
  soft.tube([[x-.012,1.36,.01],[x+.03,1.375,.01],[x+.045,1.32,.01]],.006,0xf4f6f4,{n:4,far:false});
}

// Steel cabinet with glass doors: masks, torches and water for an emergency.
function locker(soft,x,y,z) {
  soft.place(x,y,z,0,9);
  const body=0xe4e7e4, dark=0x39454a;
  soft.box(1.2,.09,.26,0,.045,.15,iron,{r:.015});
  soft.box(1.24,.24,.32,0,1.81,.16,red,{k:21,r:.025});
  soft.box(1.24,.72,.32,0,.45,.16,body,{k:21,r:.025});
  for(const s of [-1,0,1]) soft.box(s?.05:.035,.9,.3,s*.595,1.25,.15,body,{k:21,r:.012});
  soft.box(1.18,.9,.02,0,1.25,.02,0xc3c9c8,{sharp:true});
  // Two shelves with masks in sealed drums, torches and bottles.
  for(const h of [.83,1.25]) {
    if(h>1) soft.box(1.15,.018,.24,0,h,.14,pale,{sharp:true});
    for(let i=0;i<8;i++) {
      const u=(i-3.5)*.135+(i<4?-.02:.02);
      if(h>1) soft.turn([[.05,0],[.05,.16],[.042,.19],[0,.19]],u,h+.01,.15,i%4===3?0x2f6f9f:0xe07b26,{k:21,n:12});
      else soft.turn([[.034,0],[.034,.17],[.013,.215],[.013,.25],[0,.25]],u,h,.15,i>3?0x9cc6da:0xe8c23c,{k:21,n:10});
    }
  }
  for(const s of [-1,1]) {
    const c=s*.298;
    for(const e of [-1,1]) soft.box(.03,.86,.02,c+e*.262,1.25,.305,steel,{k:3,r:.006});
    for(const h of [.83,1.67]) soft.box(.55,.03,.02,c,h,.305,steel,{k:3,r:.006});
    soft.tube([[s*.05,1.15,.31],[s*.05,1.15,.34],[s*.05,1.33,.34],[s*.05,1.33,.31]],.008,dark,{n:6,far:false});
    soft.box(.5,.5,.006,s*.3,.46,.322,0xd3d8d6,{sharp:true});
    soft.box(.09,.02,.02,s*.09,.62,.33,dark,{r:.006,far:false});
  }
  // White cross on the red head.
  soft.box(.13,.04,.004,0,1.81,.322,0xf6f7f4,{sharp:true});
  soft.box(.04,.13,.005,0,1.81,.322,0xf6f7f4,{sharp:true});
}

// Help point: steel plate, loudspeaker holes, camera and one red button.
function intercom(soft,x,y,z) {
  soft.place(x,y,z,0,6);
  soft.box(.24,.44,.05,0,1.3,.025,0xe0b429,{k:21,r:.018});
  soft.box(.2,.4,.008,0,1.3,.051,steel,{k:3,r:.003});
  for(let i=0;i<4;i++) soft.box(.1,.006,.004,0,1.4-i*.018,.056,ink,{sharp:true,far:false});
  soft.turn([[.034,0],[.034,.012],[.026,.013],[.026,.022],[0,.025]],0,1.235,.055,red,{k:21,rx:Math.PI/2,n:16});
  soft.turn([[.014,0],[.014,.006],[0,.01]],0,1.455,.055,ink,{k:21,rx:Math.PI/2,n:10,far:false});
}

function overhead(soft,profile,y,mid,soffit) {
  const {roof}=profile, exposed='238'.includes(roof), top=d=>y+soffit(d)-.066;
  // Sloping and curved soffits: the plate of a fitting would stick out of them.
  if('45'.includes(roof)) return;
  if(exposed) {
    // Air duct with its clamps, sprinkler main and cable pipes under the slab.
    for(const s of [-1,1]) {
      const z=mid+s*3.85, h=y+3.79;
      soft.object(0,z,Infinity);
      soft.tube([[-WALL,h,z],[WALL,h,z]],.19,0x8f979a,{k:3,n:12});
      soft.tube([[-WALL,y+3.68,z-s*.42],[WALL,y+3.68,z-s*.42]],.035,s>0?0xa8352c:0x9aa1a3,{k:3,n:6});
      for(let x=-15;x<=15;x+=3) {
        soft.object(x,z,9);
        soft.turn([[.198,-.03],[.21,0],[.198,.03]],x,h,z,0xa9b0b2,{k:3,n:12,rz:Math.PI/2,far:false});
      }
    }
  }
  for(let i=-3;i<=3;i++) for(const s of [-1,1]) {
    const x=i*4.8+2.4*s, d=s*3.05, z=mid+d, h=exposed?y+3.38:top(d);
    if(Math.abs(x)>WALL-1) continue;
    soft.object(x,z,9);
    if((i+(s>0))%2===0) {
      // Dome camera.
      soft.turn([[.085,-.014],[.105,-.01],[.105,0]],x,h,z,0xe4e6e3,{n:14});
      soft.turn([[0,-.075],[.05,-.066],[.075,-.03],[.082,-.012]],x,h,z,0x15191b,{k:21,n:14,far:false});
    } else {
      soft.turn([[0,-.015],[.095,-.015],[.12,-.012],[.13,0]],x,h,z,pale,{n:16});
      soft.turn([[0,-.018],[.088,-.0175]],x,h,z,0x767d7e,{n:16,far:false});
    }
    if(!exposed) soft.turn([[0,-.075],[.014,-.074],[.034,-.05],[.01,-.045],[.012,0]],x-s*1.2,h,z,0xc7a64e,{k:3,n:8,far:false});
  }
}
