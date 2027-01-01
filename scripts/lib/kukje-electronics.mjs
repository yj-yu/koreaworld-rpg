// The shopping centre uses a broad north apron and a narrow upper bar.
// The two pointed arcs above the bar wrap the dark court and the helipad.
import {pad,unit} from './nambu-roofs.mjs';

const stone=0xd6c9af,light=0xe5e4dc,brass=0xab9270;
const dark=0x455256,steel=0x677876,moss=0x789588;
const ivory=0xd7d5cd,silver=0xb5bfc1;
const {round,min,max}=Math;

// A cylindrical stair projects out of the north side of the mall. The
// facade follows the survey vertices, not an idealized circle. The upper
// drum on the roof has a smaller radius and a partly clad crown.
function rotunda(k,w,i,y,h,cap=false){
  const {length:l,surface}=w;
  const pane=(i+1)%4;
  surface(0,l,y,h,0,k.uv('rotunda',pane/4,(pane+1)/4,cap?.375:1,cap?.125:0));
  k.detail(()=>{
    surface(0,.048,y,h,.023,0x315265);
    surface(.051,.096,y,h,.029,0x61869b);
  });
  const n=cap?2:8,step=(h-y)/n;
  for(let j=1;j<=n;j++){
    const end=y+step*j;
    const a=j===n&&cap?.81:.246;
    surface(0,l,end-a,end,.047,cap&&j===n?dark:light);
    if(cap&&j===n)w.cap(0,l,end,-.19,.051,light);
  }
  // The outside of the south-east sector has a light metal screen.
  if(cap&&i<8){
    surface(0,l,y+.047,h-.31,.081,light);
    surface(0,.072,y+.047,h-.31,.094,steel);
  }
}

function arcade(k,faces,y,h){
  const step=(h-y)/8;
  for(const [i,w] of faces.entries()){
    const {length:l,surface,extrusion:rib}=w;
    if(i<=8||i>=40){
      rotunda(k,w,(i+17)%57,y,h);
      continue;
    }
    if(l<.28){surface(0,l,y,h,0,dark);continue;}
    const bays=min(23,max(1,round(l/3.28)));
    if(i===11||i===15||i===18||i===14){
      // A deep arcade frame turns into narrower bands at the south annex.
      const end=i===11||i===18,band=end?.972:.753;
      for(let r=0;r<8;r++){
        const a=y+step*r;
        surface(0,l,a,a+step,.01,k.uv('hall',0,bays/24));
        surface(0,l,a,a+band,.419,ivory);
        w.cap(0,l,a,.419,.006,dark);
        k.detail(()=>{
          surface(.056,l-.056,a+.194,a+.263,.438,steel);
          w.cap(0,l,a+band,.008,.422,light);
        });
      }
      for(let p=0;p<=bays;p+=2){
        const u=.326+(l-.652)*p/bays;
        rib(u-.285,u+.285,y,h,0,.633,light,light,steel);
        surface(u-.171,u+.171,y+.02,h-.126,.655,ivory);
      }
    }else if(i>=21&&i<=37){
      const off=(i*3)%18;
      surface(0,l,y,h,0,k.uv('bay',off/24,(off+bays)/24,1,.5));
      for(let j=1;j<=8;j++){
        const t=y+j*step;
        surface(0,l,t-1.56,t,.062,ivory);
      }
      // Narrow posts follow the curved apron.
      surface(0,.38,y,h,.107,light);
      k.detail(()=>w.end(.38,y,h,.107,0,steel));
    }else{
      surface(0,l,y,h,0,k.uv('tile',0,min(1,l/8.1)));
      if(l>4.1){
        for(let j=0;j<8;j++){
          const t=y+j*step;
          surface(1.08,l-1.08,t+1.16,t+step-.51,.086,k.uv('hall',0,bays/24));
        }
        for(const p of [.815,l-.815])rib(p-.212,p+.212,y,h,0,.286,light);
      }
    }
    if(l>.34){
      surface(0,l,h-.67,h,.238,light);
      w.cap(0,l,h,-.08,.239,ivory);
    }
  }
  k.nameplate(faces[11],14,h-4.02,.89,2.86,'국제전자센터');
  k.nameplate(faces[15],16,h-4.02,.89,2.86,'국제전자센터');
}

// Score the exposed apron and the straight rear terrace. All seams and
// drain covers are flush with the same collision plane as the mall roof.
function mallTerrace(k,faces,h){
  for(const [i,w] of faces.entries()){
    if(w.length<.32||i===11||i===18)continue;
    const curved=i<9||i>39;
    const depth=curved?.42:.672;
    w.cap(0,w.length,h+.024,-depth,0,silver);
    w.cap(0,w.length,h+.041,-.157,-.077,light);
    if(!curved&&w.length>2.36){
      w.cap(.066,w.length-.066,h+.017,-1.237,-depth-.09,0x617d74);
      k.detail(()=>{
        const n=max(1,round(w.length/7.4));
        for(let j=0;j<n;j++){
          const t=w.length*(j+.5)/n;
          w.cap(t-.252,t+.252,h+.029,-1.171,-.848,0x394e50);
          for(let q=-1;q<=1;q++){
            const x=t+q*.119;
            w.cap(x-.02,x+.02,h+.043,-1.155,-.868,steel);
          }
        }
      });
    }
  }
  // The footprint has a concave join between the retail wing and the
  // drum. Shorten the transverse joints to the actual outline.
  const rows=[];
  for(let z=-11;z<=50;z+=2.4){
    if(z>=11.5&&z<40.2)continue;
    const edges=[];
    for(const [i,[a,b]] of k.outline.entries()){
      const [u,v]=k.outline[(i+1)%k.outline.length];
      if(z<min(b,v)||z>=max(b,v))continue;
      edges.push(a+(u-a)*(z-b)/(v-b));
    }
    edges.sort((a,b)=>a-b);
    const [left,right]=edges;
    if(edges.length<2||right-left<4.5)continue;
    const l=left+1.44,r=min(right-1.44,z<0?7.19:17.09);
    if(l+.3<r)rows.push([l,r,z]);
  }
  for(const [l,r,z] of rows){
    k.roof(k.rect(l,r,z-.046,z+.046),h+.015,0x5d7d72);
    k.detail(()=>{
      for(let x=-38;x<r-1.06;x+=3.9){
        if(x<l+1.06||z<1&&x>7)continue;
        k.roof(k.rect(x-.037,x+.037,z-1.151,z+1.151),h+.026,0x637d74);
      }
    });
  }
}

function stoneEnd(k,w,y,h){
  const {length:l,surface,extrusion:rib}=w;
  const at=i=>y+(h-y)*i/16;
  for(let i=0;i<4;i++)surface(l*i/4,l*(i+1)/4,y,h,0,k.uv('tile'));
  // The square windows to the side of the lifts are much narrower
  // than the continuous glazing in the two blue slots.
  const left=l*.301,right=l*.677;
  for(const [p,width] of [[left,.956],[right,1.184]]){
    const a=p-width,b=p+width;
    surface(a,b,y,h,.049,k.uv('bay',15/24,16/24));
    for(const x of [a,b]){
      rib(x-.081,x+.081,y,h,-.01,.23,silver,light,steel);
    }
    surface(a-.791,b+.791,at(13.89),at(15.52),.265,k.uv('bay',4/24,6/24,.125,.022));
    w.cap(a-.791,b+.791,at(13.89),.265,0,dark);
    for(let j=1;j<14;j++){
      const t=at(j);
      surface(a,b,t-.24,t+.252,.069,0x234457);
      if(j%3===0)surface(a-.84,b+.64,t-.09,t+.145,.266,steel);
    }
  }
  for(let j=0;j<15;j++){
    const x=l*.535;
    surface(x-.697,x+.697,at(j+.214),at(j+.614),.061,0x344855);
    // Side casements are interleaved with the return of the long strip.
    if(j!==14){
      const q=l*.814;
      surface(q-.656,q+.656,at(j+.61),at(j+.809),.045,k.uv('bay',1/24,2/24,.275,.243));
    }
    k.detail(()=>w.cap(x-.693,x+.693,at(j+.214),.051,.286,silver));
  }
  for(const p of [.482,l-.482])rib(p-.118,p+.118,y,h,0,.41,light);
}

function offices(k,w,y,h,lateral){
  const {length:l,surface,extrusion:rib}=w;
  if(lateral)stoneEnd(k,w,y,h);
  else{
    const band=3.265,count=22;
    surface(0,band,y,h,0,k.uv('tile',0,.476));
    surface(l-band,l,y,h,0,k.uv('tile',0,.476));
    surface(band,l-band,y,h,0,k.uv('bay',0,count/24));
    for(let j=0;j<=count;j++){
      const x=band+(l-band*2)*j/count;
      const major=j%4===0||j===count;
      if(major)rib(x-.099,x+.099,y,h,-.022,.296,silver,light,steel);
      else surface(x-.056,x+.056,y,h,.09,steel);
    }
    k.detail(()=>{
      for(let i=0;i<count;i++){
        const x=band+(l-2*band)*(i+.5)/count;
        surface(x-.038,x+.038,y,h,.081,dark);
      }
    });
    for(let j=1;j<16;j++){
      const t=y+(h-y)*j/16;
      rib(band-.41,l-band+.41,t-.952,t+.28,0,.63,light,ivory,dark);
      k.detail(()=>{
        surface(band-.36,l-band+.36,t-.64,t-.55,.647,ivory);
        surface(band-.24,l-band+.24,t+.314,t+.41,.432,steel);
      });
    }
    for(const s of [1.25,l-1.25])rib(s-.53,s+.53,y,h,0,.82,ivory,light,dark);
  }
  rib(0,l,h-.82,h,-.05,.89,light,ivory,dark);
}

// A darker inset surface in the centre of the pointed roof contrasts
// with the green perimeter and the nearly black skylight.
function deckCladding(k,x,z,y,loop){
  const north=loop(30.22,-12.08),south=loop(30.22,12.08);
  k.roof(north.concat(south.slice(1,-1).reverse()),y+.018,0xa79b80);
  k.detail(()=>{
    for(let j=1;j<24;j++){
      const X=x+30.22*(j-12)/12;
      const a=north[j][1]+.56,b=south[j][1]-.56;
      k.roof(k.rect(X-.041,X+.041,a,b),y+.036,0x746d5e);
    }
    for(let d=-9;d<=9;d+=3){
      const w=29.74*Math.sqrt(1-Math.abs(d)/11.6);
      k.roof(k.rect(x-w,x+w,z+d-.04,z+d+.04),y+.047,0x807468);
    }
  });
}

function topScreen(k,plan,h){
  const x=15.13,z=-8.03;
  const inner=k.circle(x,z,5.75,24);
  k.roof(inner,h+.018,0x24495a);
  for(const [i,p] of plan.entries()){
    const j=(i+1)%plan.length;
    const skin=i<8?light:i<14?0x65818a:0x254b5d;
    k.face([p,inner[i],inner[j],plan[j]].map(([a,b])=>[a,h+.034,b]),skin);
    if(i<8){
      const t=inner[i],u=inner[j];
      k.face([[x-2,h+.047,z-1],[u[0],h+.047,u[1]],[t[0],h+.047,t[1]]],
        i%2===0?0xb7a693:0x978d7c);
    }
  }
}

function roofArcs(k,roof,h){
  const x=-10.67,z=25.99;
  const loop=(width,depth)=>Array.from({length:25},(_,j)=>{
    const v=(j-12)/12;
    return [x+width*v,z+depth*(1-v*v)*(.97+.03*(1-v*v))];
  });
  deckCladding(k,x,z,roof,loop);
  for(const sign of [-1,1]){
    const row=loop(30.66,12.27*sign);
    if(sign>0)row.reverse();
    for(let i=0;i<row.length-1;i++){
      const w=k.strip(row[i],row[i+1]);
      const top=h-.69,d=l=>w.p(l,top,-.86),p=u=>[u[0],u[2]],l=w.length;
      w.surface(0,l,roof,top,0,0xa2937e);
      w.surface(0,l,roof,roof+1.094,.032,light);
      w.surface(l,0,roof,top,-.86,dark);
      w.cap(0,l,top,-.86,0,light);
      w.surface(0,l,top-1.118,top-.556,.049,k.uv('vent',0,.263));
      w.surface(0,l,top-.377,top,.052,light);
      k.volume([row[i],row[i+1],p(d(l)),p(d(0))],roof,top);
      k.detail(()=>w.surface(0,.133,roof+.711,top,.131,silver));
    }
  }
  const sky=[-26.3,-6.32,19.5,32.68];
  const a=roof+.66;
  k.box(sky,roof,a,dark,0x192a30);
  // Six framed panels in the recess between the curved parapets.
  for(let i=0;i<6;i++){
    const l=sky[0]+(sky[1]-sky[0])*i/6,r=l+(sky[1]-sky[0])/6;
    const y=a+.024;
    k.face([[l,y,sky[2]],[l,y,sky[3]],[r,y,sky[3]],[r,y,sky[2]]],k.uv('skylight'));
  }
  for(let i=0;i<=6;i++){
    const p=sky[0]+(sky[1]-sky[0])*i/6;
    k.block(p-.12,p+.12,sky[2],sky[3],a,a+.087,steel);
  }
  for(const q of [19.6,26,32.55])k.block(-26.42,-6.24,q-.12,q+.12,a,a+.1,light);
  for(const q of [22.82,29.34])k.block(-26.3,-6.32,q-.04,q+.04,a+.03,a+.07,steel);
  for(let z of [16.18,35.82]){
    for(let x of [-38.2,16.57])unit(k,x,z,roof,3.62,2.75,1.53);
  }
}

export function electronics(k){
  const {base,h}=k.site,deck=44.28,roof=h-6.7;
  const podium=k.tier(k.outline,base,deck,moss);
  arcade(k,podium,base,deck);
  mallTerrace(k,podium,deck);
  k.proxy([-44.17,22.77,12.42,40.01],base,deck,stone);
  k.proxy([-40.35,18.73,40.01,51.63],base,deck,brass);
  k.proxy([-29.74,18.54,-4.18,12.42],base,deck,dark);
  k.proxy([-17.27,16.24,-13.23,-4.18],base,deck,stone);
  const plan=[-43.83,22.54,12.27,39.86];
  const faces=k.tier(k.rect(...plan),deck,roof,moss);
  for(const [i,w] of faces.entries()){
    offices(k,w,deck,roof,i%2===1);
    k.edge(w,0,w.length,roof,.92);
  }
  // A small circular volume at the north corner faces Hyoryeong-ro.
  const cap=k.circle(15.13,-8.03,6.96,24);
  for(const [i,w] of k.tier(cap,deck,deck+7.62,0x5e7a86).entries()){
    rotunda(k,w,i,deck,deck+7.62,true);
  }
  topScreen(k,cap,deck+7.62);
  k.proxy([8.32,21.93,-14.54,-1.32],base,deck+7.62,steel);
  k.proxy(plan,deck,roof,0xa1b1ad);
  roofArcs(k,roof,h);
  k.proxy([-32,11.1,16.28,35.72],roof,h-.69,brass,0);
  pad(k,roof,12.49);
}
