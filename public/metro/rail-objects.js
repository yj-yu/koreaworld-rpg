// The single objects of a mainline waiting hall, from the chair to the coffee machine, in rounded shapes (soft-shapes.js).
// Dimensions follow ordinary public furniture. Makes, colours and prints are generic. Every object is built facing +z of its own place.
const steel=0xa6b1b9,dark=0x253647,ink=0x1d262d,white=0xeceeea,rubber=0x2a2f33,wood=0xa87a50;
// Finishes of metro-finish.js: polished floor, wall tiles, brushed steel, enamel on a round shaft, timber, satin plastic.
export const FLOOR=1,TILE=2,STEEL=3,SHAFT=16,TIMBER=20,SATIN=21;
const {PI,sin,cos,asin,min,max,round}=Math;

// From the front edge of the seat over the pan and up the back: [towards the front, height].
const chair=[[.59,.39],[.582,.43],[.53,.45],[.36,.437],[.23,.432],[.155,.468],[.12,.58],[.075,.84],[.055,.925],[.033,.94]];
const plainChair=[[.585,.42],[.22,.432],[.14,.49],[.05,.93]];

export function railObjects({soft,lights,print,H,floor}) {
  const s=soft, still={far:false}, afar={only:'far',sharp:true};
  // Shades of neighbours overlap: a hair apart in height, so that they do not flicker.
  let turnOf=0;
  const shade=(w,d,o,z=0)=>s.shade(w,d,0,.0042+.0006*(turnOf++%5),z,floor,o);

  function bench(x,z,n,pitch,tone) {
    const w=n*pitch;
    s.place(x,H,z,0,8.5);
    shade(w-.1,.75,{dark:.55,spread:.4});
    for(const k of n>5?[-.4,0,.4]:[-.36,.36]) {
      const u=k*w;
      s.box(.075,.3,.1,u,.2,0,steel,{r:.02,k:STEEL,...still}); s.box(.07,.3,.09,u,.2,0,steel,{...afar,k:STEEL});
      s.tube([[u,.022,.52],[u,.034,.4],[u,.062,.2],[u,.074,0],[u,.062,-.2],[u,.034,-.4],[u,.022,-.52]],t=>.022+.014*sin(PI*t),steel,{k:STEEL,n:6,cap:true,far:false});
      s.box(.06,.05,1.04,u,.04,0,steel,{k:STEEL,only:'far',sharp:true});
      for(const q of [-1,1]) s.turn([[.03,0],[.03,.016],[0,.018]],u,0,q*.49,rubber,{n:8,...still});
      s.box(.055,.06,.62,u,.335,0,steel,{r:.015,k:STEEL,...still});
    }
    for(const turn of [0,PI]) {
      s.place(x,H,z,turn,8.5);
      s.box(w,.055,.085,0,.375,.33,steel,{r:.018,k:STEEL,...still});
      for(let j=0;j<n;j++) {
        const u=(j-(n-1)/2)*pitch;
        s.stamp('rail-chair',seat,u,0,0);
        s.sheet(plainChair,pitch-.055,.03,u,0,0,tone,{k:SATIN,only:'far'});
        if(j%2===0) s.box(.05,.03,.36,u-pitch/2,.642,.32,rubber,{sharp:true,only:'far'});
      }
      arm(s,n/2*pitch); // every chair brings its left arm rest
    }
    function seat(q) {
      q.sheet(chair,pitch-.055,.026,0,0,0,tone,{k:SATIN,across:2,dish:.012,round:.045});
      // A padded insert on the pan
      q.box(pitch-.17,.012,.3,0,.45,.39,tone,{k:SATIN,r:.006,rx:.04});
      arm(q,-pitch/2);
    }
    function arm(q,u) {
      q.tube([[u,.38,.32],[u,.47,.41],[u,.575,.43],[u,.628,.4]],.014,steel,{k:STEEL,n:5,...still});
      q.tube([[u,.38,.24],[u,.52,.2],[u,.628,.25]],.012,steel,{k:STEEL,n:5,...still});
      q.box(.05,.028,.36,u,.642,.32,rubber,{r:.013,...still});
    }
  }

  function column(x,z,top,timber,tone) {
    s.place(x,H,z,0,16);
    shade(.6,.6,{dark:.5,spread:.5,fill:false});
    const R=.32;
    if(timber) {
      for(const o of [{n:20,...still},{n:10,only:'far'}]) s.turn([[R,.24],[R-.02,top-.6]],0,0,0,tone,{k:TIMBER,...o});
      s.turn([[R+.06,0],[R+.06,.2],[R+.02,.24]],0,0,0,0x2d3338,{n:20,k:STEEL});
      s.turn([[R,top-.62],[R+.02,top-.5],[R+.02,top-.42],[R-.03,top-.4]],0,0,0,0x2d3338,{n:16,k:STEEL});
      // Four branches carry the roof beams
      for(let i=0;i<4;i++) { const a=PI/4+i*PI/2; s.tube([[sin(a)*.2,top-.75,cos(a)*.2],[sin(a)*.42,top-.38,cos(a)*.42],[sin(a)*.86,top-.06,cos(a)*.86]],.075,tone,{k:TIMBER,n:7}); }
    } else {
      for(const o of [{n:26,...still},{n:12,only:'far'}]) s.turn([[R,.3],[R,top-.34]],0,0,0,tone,{k:SHAFT,...o});
      for(const o of [{n:26,...still},{n:12,only:'far'}]) {
        s.turn([[R+.045,0],[R+.045,.25],[R+.012,.3],[R,.3]],0,0,0,steel,{k:STEEL,...o});
        s.turn([[R,top-.36],[R+.03,top-.34],[R+.05,top-.27],[R+.16,top-.1],[R+.24,top]],0,0,0,steel,{k:STEEL,...o});
      }
      s.turn([[R+.004,1.02],[R+.012,1.03],[R+.012,1.09],[R+.004,1.1]],0,0,0,steel,{k:STEEL,n:26,...still});
    }
  }
  // A lit display in a slim case with rounded corners
  function screen(w,h,x,y,z,yaw,deep=.1) {
    s.place(x,H,z,yaw,14);
    s.box(w+.09,h+.12,deep,0,y,0,ink,{r:.028});
    s.box(w+.12,.03,deep+.02,0,y-h/2-.055,0,steel,{r:.012,k:STEEL,...still});
  }

  function kiosk(x,z,tone,yaw,alone=true) {
    s.place(x,H,z,yaw,8);
    if(alone) shade(.62,.46,{dark:.5});
    s.box(.58,.1,.4,0,.05,-.01,ink,{r:.02,...still});
    s.box(.64,.9,.46,0,.55,0,white,{r:.045,k:SATIN,...still});
    s.box(.64,.98,.2,0,1.46,-.12,white,{r:.05,k:SATIN,...still});
    // Sloping desk between body and screen
    s.sheet([[.235,.96],[.225,1.0],[.19,1.03],[.03,1.12],[-.02,1.18]],.62,.05,0,0,0,0xd4d9da,{k:SATIN,...still});
    s.box(.58,.66,.04,0,1.5,.0,ink,{r:.018,rx:-.1,...still});
    s.box(.64,.17,.24,0,1.93,-.1,tone,{r:.04,k:SATIN,...still});
    print('kiosk',.52,.56,x+sin(yaw)*.036,H+1.505,z+cos(yaw)*.036,yaw,kioskScreen,-.1);
    // Card slot with its pad, note slot, tray, receipt
    s.box(.13,.045,.1,.19,1.075,.12,ink,{r:.012,rx:.45,...still});
    for(let i=0;i<9;i++) s.box(.017,.008,.014,.165+(i%3)*.026,1.092+(i/3|0)*-.009,.105+(i/3|0)*.022,0xc3cace,{r:.003,rx:.45,...still});
    s.box(.17,.11,.03,-.16,.83,.235,dark,{r:.01,...still}); s.box(.13,.012,.012,-.16,.85,.252,0x4fc37b,{r:.004,...still});
    s.box(.2,.15,.05,.14,.62,.225,dark,{r:.03,...still}); s.sheet([[.262,.56],[.275,.6],[.255,.66]],.17,.008,.14,0,0,0x9fb0b8,{k:STEEL,...still});
    s.box(.11,.02,.02,.17,.84,.236,ink,{r:.006,...still});
    s.box(.44,.016,.012,0,.3,.232,0xc2c9cb,{r:.004,...still});
    s.box(.64,.98,.44,0,.55,0,white,{...afar,k:SATIN}); s.box(.62,.96,.16,0,1.5,-.1,white,{...afar,k:SATIN}); s.box(.6,.15,.22,0,1.94,-.1,tone,{...afar,k:SATIN});
    s.box(.34,.2,.02,0,.74,.225,dark,afar);
  }

  function vending(x,z,i,yaw) {
    const tone=[0xa8332b,0x2f5b8f,0xdfe3e1][i%3];
    s.place(x,H,z,yaw,9);
    shade(1,.72,{dark:.45});
    for(const k of [-1,1]) s.box(.09,.09,.6,k*.42,.045,0,ink,{r:.02});
    s.box(1.02,1.78,.72,0,.97,0,tone,{r:.045,k:SATIN});
    s.box(.74,1.12,.03,-.1,1.24,.365,0x13191e,{r:.02}); // window frame
    print('vend-'+i%2,.68,1.06,x+cos(yaw)*-.1+sin(yaw)*.384,H+1.24,z-sin(yaw)*-.1+cos(yaw)*.384,yaw,vendFront(i%2));
    s.box(.17,1.12,.026,.4,1.24,.362,0xc7cdd0,{r:.012,k:STEEL});
    s.box(.11,.06,.02,.4,1.62,.38,0x10261c,{r:.006}); s.box(.08,.012,.006,.4,1.62,.392,0x54e08a,{r:.002,...still});
    s.box(.11,.15,.03,.4,1.4,.382,ink,{r:.01,...still}); s.box(.07,.012,.012,.4,1.26,.38,ink,{r:.003,...still}); s.box(.012,.05,.014,.4,1.18,.38,ink,{r:.003,...still});
    s.turn([[.028,0],[.026,.012],[0,.014]],.4,1.08,.375,0xd9dde0,{n:12,k:STEEL,rx:PI/2,...still});
    s.box(.64,.24,.03,-.1,.36,.362,ink,{r:.03}); s.sheet([[.37,.3],[.395,.36],[.372,.44]],.56,.012,-.1,0,0,0x5b656b,{k:SATIN,...still});
    s.box(.13,.13,.05,.4,.7,.36,ink,{r:.03,...still});
  }

  function monitor(x,y,z,yaw) {
    s.place(x,H+y,z,yaw,9);
    s.box(.5,.3,.028,0,.27,0,ink,{r:.012,...still}); s.box(.24,.16,.03,0,.27,-.025,ink,{r:.014,...still});
    s.tube([[0,.02,-.06],[0,.14,-.05],[0,.24,-.03]],.016,steel,{k:STEEL,...still});
    s.box(.22,.012,.16,0,.006,-.04,steel,{r:.005,k:STEEL,...still}); s.box(.38,.014,.13,0,.01,.2,rubber,{r:.005,...still});
    s.box(.5,.3,.03,0,.27,0,ink,afar); s.box(.05,.13,.03,0,.06,-.04,steel,afar);
  }
  function officeChair(x,z,yaw,tone) {
    s.place(x,H,z,yaw,7.5);
    for(let i=0;i<5;i++) { const a=i*PI*.4; s.tube([[0,.09,0],[sin(a)*.16,.085,cos(a)*.16],[sin(a)*.29,.06,cos(a)*.29]],t=>.024-.01*t,rubber,{n:5,...still}); s.turn([[0,0],[.026,.012],[.026,.04],[0,.052]],sin(a)*.29,0,cos(a)*.29,ink,{n:7,...still}); }
    s.turn([[.026,.08],[.026,.42]],0,0,0,steel,{n:8,k:STEEL});
    s.box(.48,.09,.46,0,.47,0,tone,{r:.04,k:SATIN});
    s.sheet([[-.17,.62],[-.2,.72],[-.215,.86],[-.2,1],[-.18,1.06]],.44,.05,0,0,0,tone,{k:SATIN,across:4,dish:.012,round:.05,...still});
    s.box(.42,.46,.06,0,.84,-.22,tone,{k:SATIN,only:'far',sharp:true});
    s.tube([[0,.45,-.1],[0,.5,-.25],[0,.8,-.26]],.018,ink,{n:5,...still});
  }
  function stanchions(x,z,yaw,n,gap,tone) {
    s.place(x,H,z,yaw,9);
    for(let i=0;i<n;i++) {
      const v=i*gap;
      shade(.3,.3,{dark:.6,spread:.12,fill:false},v);
      s.turn([[.165,0],[.165,.012],[.12,.03],[.026,.05],[.024,.86],[.034,.87],[.034,.95],[0,.968]],0,0,v,steel,{n:12,k:STEEL,...still});
      s.turn([[.16,.0],[.12,.03],[.028,.05],[.028,.96]],0,0,v,steel,{n:5,k:STEEL,only:'far'});
      if(i) s.sheet([[v-gap,.925],[v-gap*.5,.915],[v,.925]],.004,.045,0,0,0,tone,{});
      if(i) s.box(.006,.046,gap,0,.9,v-gap/2,tone,{sharp:true});
    }
  }
  function lamp(x,y,z,tone,rod) {
    s.place(x,H,z,0,11);
    s.tube([[0,y+.2,0],[0,y+.2+rod,0]],.006,ink,{n:4});
    for(const o of [{n:18,...still},{n:8,only:'far'}]) s.turn([[.15,0],[.145,.03],[.1,.1],[.04,.15],[.022,.16],[.022,.21],[0,.212]],0,y,0,tone,{k:SATIN,...o});
    s.turn([[0,0],[.14,.002]],0,y+.012,0,0xfff0cf,{n:12,rx:0});
    lights.push([.13,.02,.13,x,H+y+.004,z,0xffdca0]);
  }

  // The coffee bar: machine with two groups, grinder, stacked cups.
  function coffeeBar(x,y,z,yaw) {
    s.place(x,H+y,z,yaw,8.5);
    for(const k of [-1,1]) for(const q of [-1,1]) s.turn([[.022,0],[.018,.05]],k*.36,0,q*.16,ink,{n:7,...still});
    s.box(.88,.09,.46,0,.1,0,0xc3c9cc,{r:.02,k:STEEL}); s.box(.84,.012,.24,0,.15,.12,ink,{r:.004,...still});
    s.box(.88,.3,.24,0,.29,-.11,0xc9cfd2,{r:.03,k:STEEL}); s.box(.92,.12,.48,0,.46,0,0xc9cfd2,{r:.045,k:STEEL});
    for(const k of [-.22,.2]) {
      s.turn([[.036,.0],[.04,.01],[.04,.07],[.03,.08]],k,.31,.12,steel,{n:12,k:STEEL,...still});
      s.tube([[k,.33,.14],[k,.325,.22],[k,.31,.31]],.013,ink,{n:6,cap:true,...still});
      s.turn([[.0,0],[.026,.002],[.036,.055],[.032,.055],[.024,.01],[0,.008]],k,.156,.12,0xf1efe8,{n:10,...still});
    }
    for(const k of [-.4,.4]) s.tube([[k,.4,.14],[k*1.03,.36,.22],[k*1.02,.2,.23]],.007,steel,{n:5,k:STEEL,...still});
    for(let i=0;i<7;i++) for(let j=0;j<(i%2?2:3);j++) s.turn([[.028,0],[.038,.05]],-.36+i*.12,.52+j*.022,-.05,0xf3f1ea,{n:9,...still});
    // Grinder
    s.box(.17,.3,.26,.66,.17,0,ink,{r:.03}); s.turn([[.05,.32],[.1,.42],[.1,.54],[.104,.545],[.104,.56],[0,.565]],.66,0,0,0x6b4a34,{n:14,k:SATIN});
    s.tube([[.66,.22,.13],[.66,.2,.17]],.02,steel,{n:7,...still});
  }
  const crust=[0xb97a3c,0xcf9850,0x9a6230,0xdcb06c];
  // Something to eat on a tray: kind bread, cake or dish
  function treats(x,y,z,w,d,kind,seed,yaw=0) {
    s.place(x,H+y,z,yaw,6.5);
    const step=kind==='cake'?.24:.15, n=max(1,Math.floor(w/step)), rows=max(1,Math.floor(d/step));
    s.box(w,.012,d,0,.006,0,kind==='bread'?0x8d6238:0xe7e9e8,{r:.005,k:kind==='bread'?TIMBER:0});
    for(let i=0;i<n;i++) for(let j=0;j<rows;j++) {
      const u=(i-(n-1)/2)*step+((i*7+seed)%3-1)*.008,v=(j-(rows-1)/2)*step, t=(i*3+j+seed)%4;
      if(kind==='cake') { const c=[0xf1e4cd,0x5a3826,0xf4efe6,0xc9566a][t]; s.turn([[.09,0],[.09,.075],[.082,.085],[0,.087]],u,.012,v,c,{n:12,...still}); for(let q=0;q<5;q++) s.turn([[.013,0],[0,.022]],u+sin(q*1.257)*.065,.097,v+cos(q*1.257)*.065,t===1?0xf4efe6:0xc23a3a,{n:5,...still}); }
      else if(kind==='dish') { s.turn([[.03,0],[.064,.03],[.058,.034]],u,.012,v,0xf2f0ea,{n:10,...still}); s.turn([[.058,.03],[.03,.045],[0,.048]],u,.012,v,[0xb5532f,0x6f8f3e,0xd9b256,0x8c4a2f][t],{n:8,...still}); }
      else s.turn([[.04,0],[.058,.024],[.04,.054],[0,.063]],u,.012,v,crust[t],{n:7,k:SATIN,...still,sx:t%2?1.15:.92,sz:t%2?.72:.95,ry:(i*2+j)*.7});
    }
    s.box(w*.92,.05,d*.8,0,.035,0,kind==='cake'?0xe6d6be:kind==='dish'?0xc9b79a:crust[seed%4],afar);
  }
  function pot(x,y,z,r,h) {
    s.place(x,H+y,z,0,8);
    s.turn([[r*.94,0],[r,.02],[r,h],[r+.012,h+.006],[r+.012,h+.014],[r*.6,h+.045],[.02,h+.055],[.02,h+.075],[.028,h+.09],[0,h+.095]],0,0,0,0xb7bec2,{n:16,k:STEEL});
    for(const k of [-1,1]) s.tube([[k*r,h*.7,-.04],[k*(r+.04),h*.72,-.02],[k*(r+.04),h*.72,.02],[k*r,h*.7,.04]],.007,steel,{n:5,...still});
  }
  function bowls(x,y,z,n,tone) { s.place(x,H+y,z,0,7); for(let i=0;i<n;i++) s.turn([[.035,0],[.085,.06]],0,i*.022,0,tone,{n:9,far:i===n-1}); }
  function basin(x,y,z,yaw) {
    s.place(x,H+y,z,yaw,8);
    s.turn([[.09,-.12],[.19,-.05],[.225,.015],[.22,.03],[.195,.028],[.15,-.05],[.03,-.08],[0,-.08]],0,0,.02,0xf4f6f5,{n:16,sz:.8,k:SATIN,...still}); s.box(.42,.1,.32,0,-.03,.02,0xf4f6f5,{sharp:true,only:'far'});
    s.tube([[0,0,-.17],[0,.13,-.17],[0,.18,-.14],[0,.185,-.08],[0,.16,-.05]],.013,steel,{n:6,k:STEEL,...still});
    s.box(.06,.012,.02,.0,.195,-.15,steel,{r:.005,k:STEEL,...still});
    s.turn([[.03,0],[.03,.1],[.012,.115],[.012,.14]],.19,.03,-.13,0xdfe6e2,{n:8,...still});
  }
  // Presents wrapped for the way home
  function parcel(x,y,z,w,h,d,tone,band) {
    s.place(x,H+y,z,0,7);
    s.box(w,h,d,0,h/2,0,tone,{sharp:true});
    if(band) { s.box(.022,h+.004,d+.004,w*.18,h/2,0,band,{r:.002,...still}); s.box(w+.004,h+.004,.02,0,h/2,0,band,{r:.002,...still}); for(const k of [-1,1]) s.tube([[w*.18,h,0],[w*.18+k*.03,h+.03,.01],[w*.18+k*.05,h+.012,0],[w*.18,h+.002,0]],.006,band,{n:4,...still}); }
  }

  function desk(x,z,tone,timber) {
    // A bowed counter of 3.2 m, its front to the doors.
    const R=3.83, a=asin(1.5/R), centre=2.98, arc={from:PI-a,arc:2*a,n:16};
    s.place(x,H,z,0,12);
    shade(3.2,1.5,{dark:.5,spread:.45});
    s.turn([[R-.06,0],[R-.06,.12]],0,0,centre,ink,arc);
    s.turn([[R,.12],[R,.99]],0,0,centre,tone,{...arc,k:timber?TIMBER:SATIN});
    s.turn([[R-.52,1],[R+.05,1],[R+.07,1.02],[R+.07,1.045],[R+.05,1.065],[R-.52,1.065],[R-.52,1]],0,0,centre,0x46535c,{...arc,k:SATIN});
    s.turn([[R-.44,1],[R-.44,.1]],0,0,centre,0xb6bcbd,{...arc,far:false});
    s.turn([[R-.95,.7],[R-.44,.7],[R-.44,.74],[R-.95,.74]],0,0,centre,0xcfd3d2,{...arc,n:8,far:false});
    for(const k of [-1,1]) { s.box(.09,1.0,1.36,k*1.55,.55,.16,tone,{r:.04,k:timber?TIMBER:SATIN}); s.box(.16,.06,1.42,k*1.55,1.035,.16,0x46535c,{r:.025,k:SATIN}); }
    for(let i=0;i<16;i++) { const q=PI-a+2*a*(i+.5)/16; lights.push([2*a*R/16+.004,.035,.012,x+sin(q)*(R-.045),H+.105,z+centre+cos(q)*(R-.045),0xffe3b0,0,q]); }
    // Leaflet stand
    for(let i=0;i<5;i++) { s.box(.105,.19,.02,-1.15+i*.12,1.17,-.62+.02*i,[0x3f7fa8,0xd9a441,0x6f9a5a,0xb7503f,0x6c6fa3][i],{r:.004,rx:-.25,...still}); s.box(.11,.07,.05,-1.15+i*.12,1.1,-.63+.02*i,0xd9e2e6,{r:.006,...still}); }
    monitor(x-.55,1.065,z-.42,0); monitor(x+.85,1.065,z-.36,0);
    officeChair(x,z+.35,PI,0x37444d); officeChair(x+.7,z+.45,PI-.3,0x37444d);
    s.place(x,H,z-.1,0,20);
    for(const k of [-1,1]) s.tube([[k*1.5,1.06,0],[k*1.5,2.44,0]],.035,steel,{n:10,k:STEEL});
    s.box(3.34,.68,.2,0,2.72,0,0xc98a12,{r:.05,k:SATIN});
  }
  function bins(x,z) {
    for(const [j,c] of [0x3f7d5b,0x4d7fae,0x6e767c].entries()) {
      s.place(x+(j-1)*.415,H,z,0,8);
      shade(.38,.38,{dark:.5,spread:.2});
      s.box(.34,.05,.34,0,.025,0,ink,{r:.012,...still}); s.box(.39,.74,.4,0,.42,0,0xbcc4c7,{r:.045,k:STEEL,...still}); s.box(.4,.2,.41,0,.87,0,c,{r:.075,k:SATIN,...still});
      s.box(.38,.78,.39,0,.4,0,0xbcc4c7,{...afar,k:STEEL}); s.box(.39,.18,.4,0,.88,0,c,{...afar,k:SATIN});
      for(const [yaw,q] of [[0,.206],[PI,-.206]]) { s.turn([[.098,0],[.09,.012],[.082,.002]],0,.87,q,steel,{n:16,k:STEEL,rx:yaw?-PI/2:PI/2,...still}); s.turn([[.09,0],[0,.003]],0,.87,q,0x0e1214,{n:14,rx:yaw?-PI/2:PI/2,...still}); }
    }
  }
  function plant(x,z,timber) {
    s.place(x,H,z,0,10);
    shade(.56,1.24,{dark:.42});
    s.box(.52,.06,1.16,0,.03,0,ink,{r:.01}); s.box(.58,.46,1.24,0,.29,0,timber?0x7a5539:0xdcddd8,{r:.05,k:timber?TIMBER:SATIN}); s.box(.5,.02,1.16,0,.515,0,0x3b2d22,{r:.005});
    const green=[0x3d6b41,0x4f8450,0x335f3b,0x5c9156];
    let i=0;
    for(const c of [-.4,0,.4]) for(let j=0;j<13;j++,i++) {
      const a=j*2.4+c*3, h=.5+.42*((i*5)%7)/6, out=.16+.2*((i*3)%5)/4;
      const p=t=>[sin(a)*out*t**1.6,.52+h*(1.35*t-.42*t*t*t),c+cos(a)*out*t**1.6];
      s.leaf([0,.25,.5,.75,1].map(p),.034+.012*(i%3),green[i%4],{far:j<4});
    }
  }
  function guideFrame(x,z) {
    s.place(x,H,z,0,12);
    shade(2.1,.1,{dark:.65,spread:.25});
    for(const k of [-.86,.86]) { s.turn([[.1,0],[.1,.012],[.04,.02]],k,0,0,steel,{n:14,k:STEEL,...still}); s.tube([[k,0,0],[k,2.46,0]],.03,steel,{n:10,k:STEEL,cap:true}); }
    s.box(2.1,1.62,.09,0,1.6,0,0x36454f,{r:.03,k:SATIN});
  }
  function atm(x,z) {
    s.place(x,H,z,0,8);
    shade(.86,.6,{dark:.5});
    s.box(.88,1.94,.58,0,.97,0,0x2f5f86,{r:.05,k:SATIN}); s.box(.74,.68,.04,0,1.3,.285,0x18222a,{r:.03});
    s.sheet([[.44,.93],[.445,.96],[.42,.985],[.3,1.03]],.74,.06,0,0,0,0xc3cacd,{k:STEEL});
    lights.push([.5,.34,.012,x,H+1.36,z+.312,0x7fb7cf]);
    for(let i=0;i<12;i++) s.box(.03,.01,.024,-.12+(i%3)*.042,1.012-(i/3|0)*.0085,.345+(i/3|0)*.03,0xe5e8e9,{r:.004,rx:.3,...still});
    s.box(.2,.03,.03,.18,1.15,.3,ink,{r:.008,...still}); s.box(.3,.05,.03,0,.78,.29,ink,{r:.012,...still});
    for(const k of [-1,1]) s.box(.03,.8,.34,k*.44,1.35,.35,0x9fb4c0,{r:.014});
  }
  function aed(x,z) {
    s.place(x,H,z,0,8);
    shade(.34,.16,{dark:.6});
    s.box(.34,1,.14,0,.5,-.02,0xc33a30,{r:.03,k:SATIN}); s.box(.48,.68,.22,0,1.33,0,0xe3e6e4,{r:.04,k:SATIN});
    s.turn([[.045,0],[.045,.03],[.03,.055],[0,.06]],0,1.67,0,0xd23b2f,{n:12}); s.box(.03,.12,.03,.2,1.32,.115,ink,{r:.008,...still});
  }
  function phone(x,z) {
    s.place(x,H,z,0,8);
    s.tube([[0,0,-.03],[0,1.05,-.03]],.045,steel,{n:10,k:STEEL}); s.turn([[.17,0],[.17,.012],[.05,.03]],0,0,-.03,steel,{n:14,k:STEEL});
    s.turn([[.29,1.02],[.29,1.66]],0,0,.0,0xc7d0d3,{from:PI*.5,arc:PI,n:12,k:SATIN}); s.turn([[.272,1.66],[.272,1.02]],0,0,.0,0xb4bfc3,{from:PI*.5,arc:PI,n:12});
    s.turn([[.29,1.66],[0,1.68]],0,0,0,0xc7d0d3,{from:PI*.5,arc:PI,n:12});
    s.box(.25,.36,.1,.02,1.34,-.16,0x3d6793,{r:.02,k:SATIN}); s.box(.5,.03,.24,0,1.03,-.1,steel,{r:.012,k:STEEL});
    s.tube([[-.07,1.46,-.08],[-.07,1.45,-.05],[-.07,1.34,-.045],[-.07,1.23,-.05],[-.07,1.22,-.08]],t=>.013+.012*Math.abs(2*t-1),ink,{n:7,cap:true,...still});
    for(let i=0;i<12;i++) s.box(.022,.018,.01,.045+(i%3)*.03,1.4-(i/3|0)*.028,-.107,0xdfe4e6,{r:.004,...still});
  }
  return {bench,column,screen,kiosk,vending,monitor,officeChair,stanchions,lamp,coffeeBar,treats,pot,bowls,basin,parcel,desk,bins,plant,guideFrame,atm,aed,phone};
}

// Prints for the shared sheet of the hall (rail-fittings.js), in fractions of the board.
function kioskScreen(b) {
  b.fill(0,0,1,1,'#e9f0f3'); b.fill(0,0,1,.17,'#1f4f86'); b.text('승차권 발매',.5,.09,.085,'#fff',.8,800);
  for(const [i,[ko,en,c]] of [['바로 예매','Buy now','#2b78b5'],['예매 승차권 찾기','Collect','#3b8f6a'],['시간 변경','Change','#c98a2c'],['반환','Refund','#7c5a86']].entries()) {
    const x=.06+(i%2)*.46,y=.23+(i>>1)*.3; b.fill(x,y,.42,.26,c); b.text(ko,x+.21,y+.1,.07,'#fff',.38,800); b.text(en,x+.21,y+.19,.045,'#e8f0f4',.36,600);
  }
  b.fill(.06,.85,.88,.1,'#cfdade'); b.text('한국어   English   中文   日本語',.5,.902,.045,'#33424c',.82,600);
}
// One product seen from the front, u and v its middle foot, w and h its size, all in pixels.
export function product(c,kind,u,v,w,h,tone,k) {
  const glow=(x0,x1)=>{ const g=c.createLinearGradient?.(x0,0,x1,0); if(!g) return tone; g.addColorStop(0,'rgba(0,0,0,.42)'); g.addColorStop(.28,'rgba(255,255,255,.34)'); g.addColorStop(.55,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,.46)'); return g; };
  const l=u-w/2,t=v-h;
  c.fillStyle=tone; c.beginPath();
  if(kind==='bottle') { c.moveTo(l,v); c.lineTo(l,t+h*.36); c.quadraticCurveTo(l,t+h*.2,u-w*.17,t+h*.13); c.lineTo(u-w*.17,t+h*.05); c.lineTo(u+w*.17,t+h*.05); c.lineTo(u+w*.17,t+h*.13); c.quadraticCurveTo(l+w,t+h*.2,l+w,t+h*.36); c.lineTo(l+w,v); }
  else if(kind==='can') c.roundRect(l,t+h*.36,w,h*.64,w*.12);
  else if(kind==='bag') { c.moveTo(l+w*.04,v); c.quadraticCurveTo(l-w*.03,v-h*.5,l+w*.05,t+h*.06); c.lineTo(l+w*.95,t+h*.06); c.quadraticCurveTo(l+w*1.03,v-h*.5,l+w*.96,v); }
  else c.rect(l,t+h*.12,w,h*.88);
  c.fill(); c.fillStyle=glow(l,l+w); if(kind!=='box') c.fill(); else { c.globalAlpha=.4; c.fill(); c.globalAlpha=1; }
  const pale=k%3?'#f3efe4':'#20262b';
  if(kind==='bottle') { c.fillStyle=pale; c.fillRect(l,t+h*.46,w,h*.27); c.fillStyle=k%2?'#c8382d':'#2a5d95'; c.fillRect(l,t+h*.52,w,h*.1); c.fillStyle='#e9ecec'; c.fillRect(u-w*.2,t,w*.4,h*.07); }
  else if(kind==='can') { c.fillStyle=pale; c.fillRect(l+w*.2,t+h*.52,w*.6,h*.2); c.fillStyle='#cfd5d8'; c.fillRect(l+w*.06,t+h*.35,w*.88,h*.04); }
  else if(kind==='bag') { c.fillStyle='rgba(255,255,255,.5)'; c.fillRect(l+w*.05,t+h*.05,w*.9,h*.05); c.fillStyle=pale; c.fillRect(l+w*.16,t+h*.24,w*.68,h*.2); c.fillStyle=k%2?'#e2a93a':'#8c4a2a'; c.beginPath(); c.ellipse(u,v-h*.27,w*.27,h*.15,.3,0,7); c.fill(); }
  else { c.fillStyle=pale; c.fillRect(l+w*.14,t+h*.3,w*.72,h*.16); c.fillStyle='rgba(255,255,255,.35)'; c.fillRect(l+w*.14,t+h*.54,w*.5,h*.06); c.fillRect(l+w*.14,t+h*.65,w*.6,h*.06); c.fillStyle='rgba(0,0,0,.3)'; c.fillRect(l+w-1,t+h*.12,1,h*.88); }
}
const drinks=['#5b8f4e','#b5483a','#8a5a34','#3d6793','#d8a23a','#dfe6e6','#4a7f8f'], snacks=['#d8a23a','#b5483a','#3f7f6a','#e0a95a','#3d6793','#c9682f','#8a4a6b'], pills=['#e9ece8','#7fb08e','#dfe8f0','#d98a4a','#7a9dbd'];
// A shelf of 1.5 m with goods on it, a price strip along its edge, dark behind.
export const shelfRow=(kind,seed)=>b=>{
  const {c,W,H}=b, g=c.createLinearGradient?.(0,0,0,H);
  if(g) { g.addColorStop(0,'#2b2f31'); g.addColorStop(.5,'#59605f'); g.addColorStop(1,'#7b8280'); }
  c.fillStyle=g||'#555'; c.fillRect(0,0,W,H);
  const list=kind==='drinks'?drinks:kind==='pharmacy'?pills:snacks, foot=H*.88;
  let x=2,i=seed*3;
  while(x<W-4) {
    const type=kind==='drinks'?(i%5>2?'can':'bottle'):kind==='pharmacy'?'box':['bag','bag','box','can'][i%4];
    const w=(kind==='drinks'?.066:kind==='pharmacy'?.075+.03*(i%3):type==='bag'?.15:type==='box'?.11:.07)*W/1.5, h=H*(type==='bag'?.68:type==='can'?.62:kind==='pharmacy'?.4+.12*(i%3):.74), many=kind==='drinks'?3:type==='bag'?2:3;
    for(let j=0;j<many && x+w<W;j++) { product(c,type,x+w/2,foot,w*.94,h,list[(i*5+seed)%list.length],i); x+=w; }
    i++; x+=1;
  }
  b.fill(0,.88,1,.12,'#eef0ec');
  for(let j=0;j<12;j++) { b.fill(.02+j*.083,.9,.05,.08,j%4===1?'#f2c94c':'#ffffff'); b.fill(.025+j*.083,.925,.026,.03,'#3a4247'); }
};
const vendFront=seed=>b=>{
  const {c,W,H}=b; b.fill(0,0,1,1,'#dfe7e8');
  for(let r=0;r<4;r++) {
    const y=(r+.92)/4.05*H;
    for(let i=0;i<6;i++) product(c,(i+r+seed)%3?'can':'bottle',W*(.1+i*.16),y,W*.105,H*.2,drinks[(i*3+r+seed)%drinks.length],i+r);
    b.fill(0,(r+.92)/4.05,1,.035,'#303a40');
    for(let i=0;i<6;i++) b.fill(.06+i*.16,(r+.927)/4.05,.08,.022,(i+r+seed)%5?'#5fd08a':'#d8584a');
  }
};
