// The shallow residential slab at 36 and the two returns at 32 stand
// on different street parcels, with two independent low buildings between.
import {riverLobby,arcadeOpenings} from './yeouido-riverside-doors.mjs';
import {glazing} from './yeouido-riverside-glass.mjs';

const ivory=0xd9d5c9,porcelain=0xeeeade,shade=0x747b7c;
const silver=0xbcc6c7,steel=0x637785,navy=0x243e52;
const green=0x597f70,black=0x192c35;
const river=glazing('river'),office=glazing('combi');

function equipment(k,x,z,w,d,y,h){
  k.plant(x,z,w,d,y,h);
  k.volume(k.rect(x-w/2,x+w/2,z-d/2,z+d/2),y,y+h+.064);
}

function landing(k,x,z,w,d,y,h,turn=false){
  const [l,r,a,b]=k.helipad(x,z,w,d,y,h,green,{turn});
  k.volume(k.rect(l,r,a,b),h-.5,h,0);
  k.volume(k.rect(x-w*.32,x+w*.32,z-d*.32,z+d*.32),y,h-.47);
  for(const u of [l+1.2,r-1.2])for(const v of [a+1.2,b-1.2])
    k.volume(k.rect(u-.22,u+.22,v-.22,v+.22),y,h-.23);
  return [l,r,a,b];
}

// The street-side half stops after six storeys. The low terrace faces
// the public road, while the long glazed elevation looks over the river.
function podium(k,lobby,deck){
  const pitch=(deck-lobby)/4,blue=lobby+2*pitch;
  for(const [i,w] of k.tier(k.outline,lobby,deck,0x779189).entries()){
    const {length:l,extrusion:rib,surface}=w;
    const street=i===2,back=i===0;
    // The blue upper band turns around the two corners, ending at
    // the solid service stacks on either end of the residential slab.
    const left=i===1?l*.435:0,right=i===3?l*.565:l;
    const courses=back?4:2;
    const bays=back?14:11;
    const openings=street?arcadeOpenings(l):Array.from({length:bays},(_,j)=>({
      x:(j+.5)*l/bays,a:j%5===2?1.364:1.096,lights:4,
    }));
    const chunks=Math.ceil(l/14);
    for(let row=0;row<4;row++){
      const y=lobby+pitch*row;
      for(let j=0;j<chunks;j++){
        const a=j*l/chunks,b=(j+1)*l/chunks;
        surface(a,b,y,y+pitch,0,k.uv('stone',0,(b-a)/14));
      }
      // Each large punched opening is divided into three or four
      // smaller lights. The service windows behind the blue end are
      // much smaller. Cast shadows into the reveals with real returns.
      for(const [j,{x,a:span,lights}] of openings.entries()){
        const service=!street&&!back&&(x<left||x>right);
        if(row>=courses&&!service)continue;
        const a=service?.72:span;
        const short=street&&row===0;
        const h=y+(service?.97:short?.822:.581);
        const H=y+pitch-(service?.887:short?.844:.641);
        const start=(i*4+j)%30;
        surface(x-a,x+a,h,H,.017,navy);
        const panes=street?lights/2:1;
        surface(x-a+.083,x+a-.083,h+.075,H-.089,street?.024:.033,
          k.uv('windows',start/30,(start+panes)/30,1-row/31,1-(row+1)/31));
        surface(x-a,x+a,h+(H-h)*.396,h+(H-h)*.396+.066,.047,navy);
        if(street||!back&&!service){
          for(let p=1;p<lights;p++){
            if(p*2===lights)continue;
            const xx=x-a+2*a*p/lights;
            surface(xx-.026,xx+.026,h+.044,H-.05,.055,navy);
          }
        }
        k.detail(()=>{
          const stone=0xa6a7a3;
          w.end(x-a,h,H,.11,.032,stone);
          w.end(x+a,h,H,.032,.11,stone);
          w.cap(x-a,x+a,H,.114,.017,shade);
          w.cap(x-a,x+a,h,.01,.167,silver);
          if(!service)surface(x-.034,x+.034,h,H,.062,navy);
        });
      }
      rib(-.028,l+.028,y-.237,y,-.069,.213,ivory,porcelain,shade);
      for(const frac of [.242,.5,.758]) {
        const z=y+pitch*frac;
        const h=frac===.5?.029:.021;
        surface(0,l,z,z+h,street?.008:.012,0xbdbdb4);
      }
    }
    if(!back){
      surface(left,right,blue,deck,.266,k.uv('curtain',0,street?1:10/22));
      rib(left-.24,right+.24,blue-.13,blue+.141,-.05,.366,steel,silver,navy);
      rib(left-.25,right+.25,deck-.434,deck,-.079,.591,navy,silver,black);
      for(const x of [left,right])rib(x-.144,x+.144,blue,deck,-.11,.342,steel,silver);
      // Two dark grilles at the head and foot of the blue field. The
      // central break is offset towards the smaller shop bays.
      for(const [u,v] of street?[[.059,.542],[.697,.973]]:[[.113,.85]]){
        const a=left+(right-left)*u,b=left+(right-left)*v;
        surface(a,b,blue+.112,blue+.744,.316,k.uv('vent',0,.91,.46,.1));
        if(street)surface(a,b,deck-.85,deck-.417,.314,k.uv('vent',0,.91,.46,.1));
      }
      // Small projecting vent lights are visible on the short returns,
      // not across the main blue curtain facing the street.
      if(!street)for(const row of [1,3]){
        const span=(right-left)/10;
        const a=left+span*(i===1?7:2);
        const y=blue+row*(deck-blue)/5;
        rib(a,a+span,y,y+.974,.251,.382,navy,steel,black);
        surface(a+.083,a+span-.083,y+.096,y+.901,.396,0x132b3b);
      }
      k.detail(()=>{
        const n=street?22:10;
        for(let j=1;j<n;j++){
          const a=left+j*(right-left)/n;
          surface(a-.027,a+.027,blue+.1,deck-.358,.282,0x294457);
        }
        for(let j=1;j<=4;j++){
          const h=blue+j*(deck-blue)/5;
          surface(left,right,h-.025,h+.025,.286,navy);
        }
      });
    }
    if(i!==0)k.edge(w,0,l,deck,.94);
  }
  for(const x of [-21.8,-14,14,21.8])equipment(k,x,-15.4,6.1,4.12,deck,1.4);
  for(const x of [-11.2,10.2]){
    k.box([x-.31,x+.31,-17.8,-2.1],deck,deck+.36,shade,silver);
  }
  for(let i=0;i<6;i++){
    const x=-9.13+i*3.49;
    k.roof(k.rect(x,x+.29,-18.71,-1.1),deck+.022,0x849e94);
  }
  k.proxy([-26.45,25.86,-21.14,20.62],-7,deck,0xa4aaa2);
}

// On the river elevation the stone grid encloses long runs of glass.
// The upper five floors read as horizontal bands even in the distance.
function balconies(k,w,y,Y,i,rows,start){
  const {surface,extrusion:rib,length:l}=w;
  const group=start?5:6,n=4*group;
  river.panes(k,w,y,Y,n,4+i,start,rows);
  const pitch=(Y-y)/rows;
  for(let j=0;j<=n;j++){
    const a=l*j/n;
    if(j%group===0){
      const r=start?.278:.237;
      rib(a-r,a+r,y,Y,-.04,.34,ivory,porcelain,shade);
      k.detail(()=>surface(a-r+.038,a-r+.095,y,Y,.354,porcelain));
    }else{
      // A folded aluminium joint between each pair of lights. Its
      // hidden ends terminate behind the sill and the roof course.
      surface(a-.052,a+.052,y,Y,.096,steel);
      k.detail(()=>{
        w.end(a-.052,y,Y,0,.096,navy);
        w.end(a+.052,y,Y,.096,0,navy);
        surface(a-.022,a+.022,y,Y,.114,silver);
      });
    }
  }
  for(let row=0;row<=rows;row++){
    const a=y+row*pitch;
    if(start || row===0 || row===rows || row%5===0){
      const h=a-(start&&row?.695:.39);
      rib(-.09,l+.09,h,a+.05,-.04,.376,start?ivory:silver,porcelain,shade);
      if(start){
        surface(.17,l-.17,h+.058,h+.163,.392,steel);
        if(row)surface(0,l,h-.131,h,.052,navy);
      }
    }else{
      surface(.04,l-.04,a-.13,a+.06,.129,steel);
      k.detail(()=>w.cap(.04,l-.04,a+.06,.008,.129,silver));
    }
  }
}

// Both street photographs show tall, almost uninterrupted stone ends.
// Only the lower retail returns have stacks of punched service windows.
function ends(k,w,y,Y,rows,start){
  const {surface,extrusion:rib,length:l}=w;
  surface(0,l,y,Y,0,ivory);
  if(l<4.7){
    surface(.17,l-.17,y+.074,Y-.29,.024,0xc8c8bf);
    return;
  }
  const pitch=(Y-y)/rows;
  for(let j=0;j<rows;j++){
    const a=y+j*pitch;
    k.detail(()=>surface(0,l,a+.075,a+.113,.025,0xacafa8));
  }
  // The thin vertical returns continue to either side of the inset
  // crown. A shadow joint separates each reveal from the centre panel.
  for(const side of [-1,1]){
    const c=l/2+side*(l/2-1.13);
    rib(c-.46,c+.46,y,Y,-.043,.194,0xe2dfd6,porcelain,shade);
    surface(c-.359,c-.295,y+.077,Y-.158,.216,0xb4b9b4);
    const x=c-side*.566;
    surface(x-.066,x+.066,y,Y,.052,shade);
  }
  for(let j=1;j<5;j++){
    const x=1.64+(l-3.28)*j/5;
    k.detail(()=>surface(x-.024,x+.024,y,Y,.033,0xbfc0bb));
  }
  if(start){
    rib(-.046,l+.046,Y-.783,Y-.192,-.05,.318,porcelain,ivory,shade);
    surface(.154,l-.154,Y-.424,Y-.288,.34,steel);
  }
}

function riverRoof(k,y){
  const h=k.site.h;
  const foot=[-6.87,5.57,3.41,17.31];
  k.shed(foot,y,h-2.02);
  k.proxy(foot,y,h-2.02,shade,0);
  const pad=landing(k,-.65,10.36,14.71,14.84,h-2.02,h);
  k.proxy(pad,h-2.02,h,steel,0);
  // Open beam frames step down on both sides of the landing square.
  // Their legs, air handlers and horizontal beams have separate tops.
  for(const side of [-1,1]){
    const X=-.65+side*15.41,H=h-(side<0?2.18:1.04);
    const bounds=[X-6.69,X+6.69,4.37,16.33];
    for(const x of [X-6.33,X,X+6.33]){
      for(const z of [4.68,16.02])
        k.box([x-.28,x+.28,z-.27,z+.27],y,H-.61,ivory);
      k.box([x-.29,x+.29,4.97,15.75],H-.62,H,shade,silver);
    }
    for(const z of [4.68,16.02]){
      k.box([bounds[0],bounds[1],z-.31,z+.31],H-.64,H,ivory);
      const w=k.strip([bounds[0],z],[bounds[1],z]);
      const north=z<10;
      w.surface(north?.27:13.11,north?13.11:.27,H-.45,H-.34,north?.327:-.327,k.uv('liner'));
    }
    k.proxy(bounds,H-.64,H,ivory,0);
    // Two outer stacks, with exposed aerials over the eastern frame.
    const m=X+side*6.15,n=10.37;
    const shaft=[m-1.32,m+1.32,n-3.01,n+3.01];
    k.shed(shaft,y,H+.61);
    k.proxy(shaft,y,H+.61,shade,0);
    for(const [dz,height] of [[-1.68,2.91],[.9,side===1?6.14:3.86]]){
      k.block(m-.23,m+.23,n+dz-.23,n+dz+.23,H+.61,H+1.09,steel,silver);
      k.block(m-.083,m+.083,n+dz-.083,n+dz+.083,H+1.09,H+height,steel);
      k.detail(()=>{
        for(const dh of [.14,.86])k.block(m-.46,m+.46,n+dz-.07,n+dz+.07,
          H+height-dh,H+height-dh+.074,steel,silver);
      });
    }
    for(const x of [X-3.11,X+3.11]){
      equipment(k,x,8.07,4.1,3.68,y,1.61);
      equipment(k,x,12.5,3.74,3.41,y,1.17);
    }
  }
  return [-.65,10.36];
}

export async function riverTower(site){
  const lobby=7.32,deck=20.9,top=site.h-8.12,step=top-(top-deck)*5/31;
  const k=riverLobby(site,lobby,river.atlas);
  k.entrance(2,'36');
  podium(k,lobby,deck);
  // Preserve the narrow end piers below the inset penthouse storeys.
  for(const [y,Y,left,right,a,b,rows] of [
    [deck,step,-26.06,25.06,-.27,20.16,26],
    [step,top,-24.55,23.36,.67,19.31,5],
  ]){
    const plan=[[left+1.35,a],[right-1.35,a],[right,a+1.35],[right,b-1.35],
      [right-1.35,b],[left+1.35,b],[left,b-1.35],[left,a+1.35]];
    for(const [i,w] of k.tier(plan,y,Y,0x698676).entries()){
      if(i===0||i===4)balconies(k,w,y,Y,i,rows,rows===26?0:26);
      else ends(k,w,y,Y,rows,rows===26?0:26);
      k.edge(w,0,w.length,Y,.81);
    }
    k.proxy([left,right,a,b],y,Y,rows===26?0x608398:0x829daa);
  }
  return k.finish([riverRoof(k,top)]);
}

function combiWall(k,w,index,y,Y){
  const {length:l,surface,extrusion:rib}=w;
  if(l<2.9){
    surface(0,l,y,Y,0,ivory);
    return;
  }
  // Put each primary stone fin on a full mullion joint. The two
  // broad elevations have the same number of bays despite the return.
  const end=l<16,n=end?Math.round(l/2.78):4*Math.floor(l/7.12),pitch=l/n;
  const level=(Y-y)/22;
  office.panes(k,w,y,Y,n,index);
  for(let i=0;i<=n;i++){
    const x=i*pitch;
    const frame=i===0||i===n||end&&i===Math.floor(n/2);
    if(!frame&&!end&&i%(n/4)===0)continue;
    const half=frame?.48:.075;
    const tint=frame?ivory:steel;
    rib(x-half,x+half,y,Y,-.02,frame?.45:.146,tint,porcelain,shade);
    if(frame&&end){
      const s=i===n?-.31:.31;
      surface(x+s-.037,x+s+.037,y+.17,Y-.16,.467,0xb7b8ae);
      k.detail(()=>{
        for(let j=3;j<22;j+=3){
          const h=y+j*level;
          surface(x-.469,x+.469,h-.021,h+.025,.481,0xafb3af);
        }
      });
    }
    if(!frame)k.detail(()=>surface(x-.026,x+.026,y,Y,.16,silver));
    if(end&&i<n)k.detail(()=>{
      const p=x+pitch/2;
      rib(p-.06,p+.06,y,Y,-.01,.136,silver);
    });
  }
  for(let j=0;j<=22;j++){
    const h=y+level*j;
    if(j===0 || j===22 || j===18 || j===9){
      rib(-.14,l+.14,h-.4,h+.12,-.09,.34,end?ivory:silver,porcelain,shade);
    }else{
      surface(0,l,h-.19,h+.07,.19,navy);
      k.detail(()=>{
        w.cap(0,l,h+.07,0,.19,steel);
        w.cap(0,l,h-.19,.19,0,black);
      });
    }
  }
  if(!end)for(let j=1;j<4;j++){
    const x=j*l/4;
    rib(x-.226,x+.226,y,Y,-.04,.38,ivory,porcelain,shade);
    surface(x-.057,x+.057,y+.32,Y-.31,.399,0x9ea9a9);
  }
  // Behind the two bright projecting ends the central strip is recessed.
  // Its darker spandrels run floor to floor with a deep crossbeam halfway.
  if(index===7){
    for(const x of [.82,l-.82]){
      rib(x-.38,x+.38,y,Y,-.1,.67,shade,ivory,navy);
      surface(x-.18,x+.18,y,Y,.68,k.uv('reveal'));
    }
    for(let j=1;j<22;j++){
      const h=y+level*j;
      surface(1.21,l-1.21,h-.67,h-.02,.235,navy);
      surface(1.21,l-1.21,h-.68,h-.586,.259,steel);
      k.detail(()=>{
        w.cap(1.21,l-1.21,h-.679,.256,0,black);
        w.cap(1.21,l-1.21,h-.018,0,.245,silver);
      });
    }
    const line=y+12*level;
    rib(-.03,l+.03,line-.92,line+.24,-.1,1.04,ivory,porcelain,shade);
    surface(.15,l-.15,line-.48,line-.18,1.055,k.uv('liner'));
  }
}

// Two circular mechanical units are visible beside the H, on the
// river side of the roof. The fan blades sit below a raised rim.
function fan(k,x,z,y){
  const n=24,h=y+1.92;
  const ring=r=>k.circle(x,z,r,n);
  const outer=ring(3.25),inner=ring(2.95),foot=ring(2.77);
  const grille=ring(3.16),lip=ring(2.845),band=ring(3.196);
  k.volume(outer,y,h);
  const p=(r,i,Y)=>[r[i][0],Y,r[i][1]];
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    k.face([p(foot,i,y),p(outer,i,h),p(outer,j,h),p(foot,j,y)],i%3?steel:shade);
    k.face([p(outer,i,h),p(inner,i,h),p(inner,j,h),p(outer,j,h)],silver);
    k.face([p(inner,j,h-.19),p(inner,j,h),p(inner,i,h),p(inner,i,h-.19)],navy);
    // A folded rim shades the intake. Its outside edge stays inside
    // the diameter of the original collision drum.
    k.face([p(band,i,h-.591),p(band,i,h-.429),p(band,j,h-.429),p(band,j,h-.591)],silver);
    k.detail(()=>{
      if(i%3===0)return;
      k.face([p(lip,i,y+.08),p(grille,i,h-.59),p(grille,j,h-.59),p(lip,j,y+.08)],k.uv('vent',0,.28));
    });
  }
  k.roof(inner,h-.19,black);
  k.roof(ring(.61),h-.044,silver);
  k.detail(()=>{
    const tip=ring(2.74),hub=ring(.48);
    for(let i=0;i<n;i+=2){
      const j=(i+1)%n,q=(i+2)%n;
      k.face([p(hub,i,h-.11),p(hub,j,h-.17),p(tip,q,h-.17),p(tip,j,h-.11)],steel);
    }
    for(let j=-4;j<=4;j++){
      const u=j*.61,d=Math.sqrt(2.94**2-u**2);
      k.roof(k.rect(x+u-.042,x+u+.042,z-d,z+d),h-.024,shade);
    }
  });
}

export async function combi(site){
  const lobby=7.11,top=site.h-5.32;
  const k=riverLobby(site,lobby,office.atlas);
  k.entrance(5,'32');
  // Two side wings open towards the parking area. Keep both recesses
  // below the emergency deck and the taller return around the far well.
  const plan=[[-11.94,-17.13],[33.68,-17.13],[34.97,-15.84],[34.97,16.54],
    [33.87,17.64],[-12.5,17.64],[-12.5,6.15],[-9.72,6.15],[-9.72,-5.51],[-11.94,-5.51]];
  for(const [i,w] of k.tier(plan,lobby,top,green).entries()){
    combiWall(k,w,i,lobby,top);
    k.edge(w,0,w.length,top,.84);
  }
  k.proxy([-12.23,34.82,-17.05,17.56],-7,top,0x6d8889);
  const side=[-11.99,33.1,-16.76,-6.39],rear=[23.61,34.62,-6.39,6.1];
  const lip=[-12.15,33.77,6.1,8.11];
  for(const bounds of [side,rear,lip]){
    const H=top+(bounds===lip?1.34:2.62);
    k.shed(bounds,top,H);
    k.roof(k.rect(...bounds),H+.023,green);
    k.proxy(bounds,top,H,0x838b88,0);
    for(const w of k.sides(k.rect(...bounds)))k.edge(w,0,w.length,H,.24);
  }
  // Ventilated space beneath the raised landing, with an exposed
  // underside and a solid independent roof for the middle of the H.
  const pad=[-1.66,11.09,-6.02,5.92];
  for(const w of k.box(pad,top,site.h-2.4,shade,green)){
    const span=(w.length-1.18)/3;
    for(let j=0;j<3;j++){
      const a=.59+j*span,b=a+span-.15;
      w.surface(a,b,top+.468,top+2.423,.032,k.uv('vent'));
      k.detail(()=>{
        w.surface(a,b,top+1.405,top+1.51,.055,steel);
        w.cap(a,b,top+.468,0,.073,silver);
      });
    }
  }
  const landingBox=landing(k,4.7,-.05,13.67,13.64,site.h-2.4,site.h,true);
  k.proxy(landingBox,top,site.h,steel,0);
  for(const x of [-3.77,10.96])fan(k,x,12.65,top);
  for(const x of [16.42,20.77])equipment(k,x,-2.1,3.23,5.71,top,1.12);
  k.shed([24.82,32.1,9.21,15.04],top,top+2.56);
  // Connect the drum housings to the service room with parallel pipes.
  for(const z of [12.16,13.03]){
    for(const [l,r] of [[-.83,8.01],[13.91,24.82]])
      k.box([l,r,z-.14,z+.14],top+.22,top+.49,steel,silver);
  }
  for(const x of [1.54,5.61,16.7,21.9])
    k.box([x-.16,x+.16,11.49,13.67],top,top+.22,shade,silver);
  k.detail(()=>{
    for(const x of [2.46,6.2,16.23,19.14,23.56]){
      for(const z of [12.16,13.03])
        k.block(x-.072,x+.072,z-.192,z+.192,top+.18,top+.547,shade);
    }
  });
  return k.finish([[4.7,-.05]]);
}
