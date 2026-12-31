import { pierSite } from './metro-clearance.js';
import { landingFinish } from './metro-architecture.js';
import { makePlate } from './metro-signs.js';
import { lineBore } from './metro-finish.js';
import { shift } from './metro-rail.js';
import { BOX } from './metro-path.js';
import { balustrade, beltSteps, LANE } from './metro-escalator.js';

// See docs/metro-platforms/transfers.tsv. The palette describes the
// photographed passage or landing, not every wall in the station.
const stone=0xddd9cf,white=0xe1e4e3,tile=0xdedccf,steel=0xb7c0c3;
const terminals={
  부산:[0xc6cacf,white,'panel',0x21a590,0x8159a1],
  수서:[stone,white,'panel',0x704361,0x704361],
  서울:[stone,white,'panel']
};
const galleries={
  // wall, ceiling, detail, optional left and right bands
  서울역:[stone,white,'panel'], 시청:[0xd4d8df,white,'ashlar'],
  종로3가:[tile,steel,'tile',0x469267,0x469267], 동대문역사문화공원:[tile,stone,'tile',0x775595,0x775595],
  왕십리:[tile,white,'tile',0x8f6298,0x319978], 공덕:[0x828a92,white,'fin'],
  옥수:[0x84c4ad,0x447f69,'arch'], 노원:[0x8bb2c2,0x45545e,'arch'],
  마곡나루:[0xb38764,stone,'fin'], 디지털미디어시티:[0xa19c90,0x817c73,'panel',0xb34e36,0xb34e36],
  김포공항:[white,white,'panel',0x304980], 신림:[white,steel,'panel',0x258963,0x258963],
  신설동:[0xc7c2b7,steel,'ashlar'], 성신여대입구:[steel,steel,'panel'],
  연신내:[stone,white,'ashlar'], 잠실:[stone,stone,'panel',0x339455,0xd13572],
  삼각지:[white,stone,'tile',0xb07b3b,0x519eca], 여의도:[tile,white,'tile',0x895699],
  보문:[white,steel,'panel',0xbb6531], 영등포구청:[tile,0xb6b198,'tile',0x388f65,0x388f65],
  충무로:[0xc2bfb5,white,'tile'], 복정:[white,0xc4a789,'panel',0xd45245],
  신길:[0xc7b8a1,stone,'tile'], 선릉:[white,steel,'panel'], 석촌:[white,white,'panel'],
  신사:[white,stone,'panel',0xa63b49], 강남:[stone,0xb7aa94,'ashlar'],
  이수:[white,steel,'tile',0x4da2bd,0x7c933d], 동작:[white,white,'panel'],
  당산:[white,steel,'panel'], 고속터미널:[white,0x929fa6,'arch'],
  샛강:[white,white,'panel'], 대방:[0xc7c3bd,white,'ashlar'],
  보라매:[white,steel,'tile'], 사당:[tile,white,'tile',0x34916d,0x34916d],
  논현:[white,white,'tile'], 노량진:[stone,white,'panel'], 종합운동장:[white,white,'panel',0x386493],
  수서:[0xc7bba7,white,'ashlar'], 온수:[stone,white,'arch'], 신도림:[tile,steel,'tile'],
  창동:[white,steel,'panel'], 천호:[0xd4c49e,0x777a6f,'tile'],
  건대입구:[tile,stone,'tile'], 군자:[0xd4c7b6,0x98836f,'tile'], 상봉:[stone,steel,'panel'], 수원:[stone,stone,'panel'],
  한대앞:[white,0x5a6268,'fin'], 초지:[white,white,'panel'], 부천종합운동장:[white,steel,'panel'],
  석남:[white,white,'panel'], 별내:[white,white,'panel',0xa94668], 구리:[white,white,'panel'],
  모란:[0xc4b9aa,white,'tile',0xaf7a54,0xaf7a54], 정자:[tile,white,'tile'],
  인천공항1터미널:[steel,0x7c858e,'arch',0xd5843b], 능곡:[stone,stone,'arch'],
  원인재:[steel,steel,'panel',0x558ecb,0xca8d36], 인천시청:[white,white,'panel'],
  대곡:[0x99b8c8,steel,'panel',0x4c90af], 판교:[stone,0x95a293,'panel'],
  소사:[0xb8b3a5,steel,'ashlar'], 인천:[white,steel,'panel'], 금정:[stone,0xb4a588,'panel'],
  신길온천:[0xb4ab9d,0x699c83,'panel'], 일산:[steel,white,'panel'],
  구성:[white,stone,'panel'], 미금:[white,white,'panel',0x995336],
  // Adjacent platform palette only. See the reference area column for these sites.
  회룡:[0xb9c8cc,steel,'panel'], 부평:[0xbac8c5,0x4e958c,'arch'], 주안:[stone,0x807369,'arch'],
  중앙:[0xb9b0a4,0x596c68,'ashlar'], 고잔:[steel,0x6d777a,'panel'],
  안산:[stone,0x6b706f,'panel',0x46847b], 정왕:[steel,0x9a7675,'panel',0xa54c59],
  오이도:[white,steel,'panel'], 부평구청:[0xa29c92,steel,'ashlar',0xb39350],
  계양:[white,steel,'arch'], 검암:[steel,stone,'arch'], 곡산:[stone,0xa28b70,'panel'],
  백마:[steel,0x777e84,'panel'], 풍산:[stone,steel,'arch'], 이매:[stone,stone,'panel'],
  기흥:[white,white,'panel',0xc5ad49], 성남:[white,stone,'panel']
};

// A door remains in sight while a straight ray can still pass through
// all the intervening cross sections. Intersect their angular ranges
// once per route, allowing for both the doorway width and camera offset.
export function doorReach(link,reverse=false) {
  const {points,length}=link;
  const start=reverse?points.at(-1):points[0];
  const yaw=start.yaw+(reverse?Math.PI:0);
  const sin=Math.sin(yaw),cos=Math.cos(yaw);
  let left=-Math.PI/2,right=Math.PI/2,low=-Infinity,high=Infinity;
  for(let i=1;i<points.length;i++) {
    const p=points[reverse?points.length-i-1:i];
    const dx=p.x-start.x,dz=p.z-start.z,dy=p.y-start.y;
    const along=dx*sin+dz*cos,across=dx*cos-dz*sin;
    const width=(start.half || 1.74)+(p.half || 1.74);
    const r=Math.hypot(dx,dz);
    if(r>width) {
      const angle=Math.atan2(across,along),spread=Math.asin(width/r);
      left=Math.max(left,angle-spread);
      right=Math.min(right,angle+spread);
      // For a stair flight, bound the possible slope through its floor
      // and soffit, including the horizontal play at both ends.
      low=Math.max(low,(dy-3.3)/(dy>3.3?r+width:r-width));
      high=Math.min(high,(dy+3.3)/(dy< -3.3?r+width:r-width));
    }
    if(along<0 || left>right || low>high) {
      const d=reverse?length-p.d:p.d;
      return Math.min(length,d+3.5);
    }
  }
  return length;
}

// Cut only past the last visible bend. Keep the original samples and
// distances so the preview matches the passage used while walking.
export function doorway(link,reverse=false) {
  const reach=doorReach(link,reverse);
  if(reverse) {
    const first=link.points.findLastIndex(p=>p.d<=link.length-reach);
    if(first<=0) return link;
    const start=link.points[first].d;
    return {points:link.points.slice(first).map(p=>({...p,d:p.d-start})),
      length:link.length-start,at:d=>link.at(start+d)};
  }
  const last=link.points.findIndex(p=>p.d>=reach);
  if(last<0 || last===link.points.length-1) return link;
  return {points:link.points.slice(0,last+1),length:link.points[last].d,at:link.at};
}

// Exit passages carry on the finish of the hall they lead to (metro-hall-look.js).
const plain={wall:0xe6e4dc,tint:0xeef0ed,floor:0xb9b7b0,accent:0x35647b};

// Sweep a cross-section along the very same centreline the player uses.
// One indexed mesh per visible section, no draw call per sleeper or light.
function sweep(T,curve,walk,stripe,style,range,look=plain) {
  const [wall,roof,detail,left,right]=style || [0xc5d1d8,0x566776];
  const plinth=stripe && new T.Color(wall).multiplyScalar(.72).getHex();
  const twin=!walk && !curve.single;
  let far=false;
  const joined=p=>twin && p.gap<=6.1;
  // Stage a bounded batch of corners at a time. Long tracks and short
  // passage previews need different totals but every quad has four corners.
  const chunk=2048, batches=[], color=new T.Color(), paints=new Map();
  const escalators=walk && !stripe;
  let page,count=0;
  function vertex(p) {
    const i=count++%chunk, j=i*3;
    const {position,section,daylight,glide}=page;
    position[j]=p.x; position[j+1]=p.y; position[j+2]=p.z;
    section[j]=p.d; section[j+1]=p.u; section[j+2]=p.h;
    daylight[i]=walk?p.day || 0:p.day?1:0;
    if(escalators && p.glide) glide.set(p.glide,j);
  }
  function quad(a,b,c,d,hex) {
    if(count%chunk===0) {
      page={position:new Float32Array(chunk*3),section:new Float32Array(chunk*3),
        daylight:new Float32Array(chunk),color:new Uint8Array(chunk*4),
        glide:escalators && new Float32Array(chunk*3)};
      batches.push(page);
    }
    let paint=paints.get(hex);
    if(!paint) {
      color.setHex(hex);
      paint=new Uint8Array(16);
      paint.set([Math.round(color.r*255),Math.round(color.g*255),Math.round(color.b*255),255]);
      paint.copyWithin(4,0,4);
      paint.copyWithin(8,0,8);
      paints.set(hex,paint);
    }
    page.color.set(paint,count%chunk*4);
    vertex(a); vertex(b); vertex(c); vertex(d);
  }
  function point(p,u,y) {
    // Both tracks use the same surveyed normal through a bend.
    // When there is a mate we already have both ends of that normal.
    if(stripe && p.half && Math.abs(u)>.95) u+=Math.sign(u)*(p.half-1.15);
    let x,z;
    if(twin && p.gap) {
      const f=far?1-u/p.gap:u/p.gap;
      x=p.x+(p.farX-p.x)*f;
      z=p.z+(p.farZ-p.z)*f;
    } else {
      const c=Math.cos(p.yaw)*u,s=Math.sin(p.yaw)*u;
      x=p.x+(walk?c:s);
      z=p.z+(walk?-s:c);
    }
    // A passage stores its heading here for the mirror image in the floor.
    return {x,y:p.y+y,z,day:walk?p.yaw:p.kind,d:p.d,u,h:y};
  }
  const bottom=curve.shallow?-1.7:-3.03;
  function section(a,b) {
    function strip(x,y,u,v,hex) {
      quad(point(a,x,y),point(a,u,v),point(b,u,v),point(b,x,y),hex);
    }
    if (walk) {
      const w=stripe ? 1.15 : 1.74;
      const step=b.step;
      if (b.belt) for(const strut of balustrade) strip(...strut);
      else if (step) {
        const c={...b,y:a.y};
        quad(point(a,-w,0),point(a,w,0),point(c,w,0),point(c,-w,0),stripe?0x9aa7ae:look.floor);
        quad(point(c,-w,0),point(c,w,0),point(b,w,0),point(b,-w,0),stripe?0x526473:0x7d7c77);
        const nose=shift(c,0,-.045);
        nose.d=c.d-.045;
        // Both ends of the strip follow the sides of the tread,
        // including the edge 45 mm back from the riser.
        if(stripe && (a.half || c.half)) {
          const run=Math.hypot(c.x-a.x,c.z-a.z), end=c.half || w;
          nose.half=end+((a.half || w)-end)*Math.min(1,.045/run);
        }
        quad(point(c,-w,.009),point(c,w,.009),point(nose,w,.009),point(nose,-w,.009),0xf2c253);
      } else {
        strip(-w-.01,0,w+.01,0,stripe?0x929fa8:look.floor);
        strip(-.18,.017,.18,.017,0xe4ac28);
      }
      strip(-w-.01,3.26,w+.01,3.26,stripe?roof:look.tint);
      for (const s of [-1,1]) {
        const x=s*w;
        strip(x,-.21,x,3.29,stripe?wall:look.wall);
        if(stripe) {
          const band=s<0?left:right;
          if(band) strip(x-s*.012,1.85,x-s*.012,2.01,band);
          strip(x-s*.04,.16,x-s*.04,.21,0x939da2);
          strip(x-s*.018,.21,x-s*.018,.73,plinth);
          // Recessed light troughs, end returns and rolled steel grab rail.
          const arch=detail==='arch';
          strip(x,arch?2.49:3.06,s*.91,3.23,roof);
          strip(s*.91,3.23,s*.91,3.155,0x72797b);
          strip(s*.91,3.155,s*.83,3.155,0xd5d7cf);
          strip(s*.82,3.21,s*.65,3.21,0xfaffff);
          strip(s*.65,3.21,s*.62,3.26,0x6c7174);
          strip(x-s*.16,.88,x-s*.186,.92,0x56636d);
          strip(x-s*.186,.92,x-s*.175,.945,0xb1bcc1);
          strip(x-s*.175,.945,x-s*.139,.956,0xe6ecef);
          strip(x-s*.139,.956,x-s*.119,.892,0x68747b);
          if(!step) strip(s*.38,.009,s*.46,.009,s===1?stripe:0x707a80);
        } else {
          strip(x-s*.012,2.28,x-s*.012,2.38,look.accent);
          // A round steel rail. The finish shades it from u and h.
          if(!b.belt) for(let i=0;i<4;i++) {
            const [m,n]=[i,i+1].map(k=>k*Math.PI/2);
            strip(x-s*(.085+.024*Math.cos(m)),.88+.024*Math.sin(m),x-s*(.085+.024*Math.cos(n)),.88+.024*Math.sin(n),0xb9c0c3);
          }
          // Aluminium angle under the ceiling, steel skirting with a lip.
          strip(x-s*.004,3.205,x-s*.05,3.205,0xaab0b1);
          strip(x-s*.05,3.205,x-s*.05,3.26,0xc9cdcc);
          strip(x-s*.022,.15,x,.15,0xb4bcc0);
        }
        strip(x-s*(stripe?.03:.022),stripe?.02:0,x-s*(stripe?.03:.022),stripe?.16:.15,stripe?0x4e5c65:0x8f999e);
      }
      return;
    }
    const open=a.kind || b.kind;
    const inner=p=>twin?Math.min(3.05,p.gap/2):3;
    quad(point(a,-3,-1.25),point(a,inner(a),-1.25),point(b,inner(b),-1.25),
      point(b,-3,-1.25),open?0x776d62:0x252b32);
    if(joined(a) || joined(b)) {
      const h=open?bottom:3.8;
      quad(point(a,0,h),point(a,inner(a),h),point(b,inner(b),h),point(b,0,h),
        open?0x505b64:0x212b38);
    }
    if(open && !curve.thirdRail) {
      strip(-.022,3.57,.022,3.59,0x333c42);
      strip(-.018,4.13,.018,4.15,0x373c42);
    }
    for (const s of [-1,1]) {
      strip(s*.67,-.97,s*.77,-.97,0xb8c3cc);
      strip(s*.69,-1.14,s*.69,-.97,0x5c6067);
      strip(s*.75,-1.14,s*.75,-.97,0x535658);
      if (s===1 && (joined(a) || joined(b))) continue;
      if (open) {
        if (curve.thirdRail) {
          strip(s*1.32,-.95,s*1.54,-.95,0xd0c89c);
          strip(s*1.32,-1.19,s*1.32,-.95,0x57595b);
        }
        if(open===2) {
          // Wide slab, cantilever, tapered web and bottom flange.
          strip(s*3.09,-1.24,s*3.09,-1.66,0xabb0ae);
          if(curve.shallow) strip(s*3.09,-1.66,0,bottom,0x73787d);
          else {
            strip(s*3.09,-1.66,s*1.96,-1.83,0x73787d);
            strip(s*1.96,-1.83,s*1.57,bottom,0x848d8d);
            strip(s*1.57,bottom,0,bottom,0x505b64);
          }
          strip(s*2.94,-1.25,s*2.94,-.26,0x949da0);
          strip(s*2.84,-.26,s*3.08,-.26,0xd2d7d5);
        } else {
          strip(s*2.52,-1.24,s*4.45,-4.6,0x786f5e);
        }
        for(const h of [-.18,.19,.56]) strip(s*2.9,h,s*2.9,h+.056,0xb7c1c3);
        continue;
      }
      strip(s*2.95,-1.25,s*2.95,2.18,0x35414e);
      strip(s*2.95,2.18,s*2.22,3.26,0x2c3745);
      strip(s*2.22,3.26,0,3.8,0x212b38);
      for (const h of [.2,.32,1.35,1.49]) strip(s*2.79,h,s*2.79,h+.055,0x121c24);
      strip(s*2.77,.76,s*2.77,.85,0x8d703a);
    }
  }
  // A box aligned to a section of track, optionally flaring at the top.
  function support(p,width,depth,bottom,top,cap=width) {
    const a=shift(p,-depth/2,0),b=shift(p,depth/2,0);
    a.d=b.d=p.d; a.kind=b.kind=p.kind;
    const ring=(w,h)=>[point(a,-w,h),point(b,-w,h),point(b,w,h),point(a,w,h)];
    const lo=ring(width,bottom),hi=ring(cap,top);
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      quad(lo[i],lo[j],hi[j],hi[i],i%2?0x828780:0xb1b1aa);
    }
    quad(...hi,0xc6c7bf);
    quad(...lo,0x6d6f6a);
  }
  const origin=walk?0:BOX, limit=curve.length-origin;
  const {start=origin,end=limit,first=1}=range || {};
  const sample=d=>({...curve.at(d),d});
  function tube(a,b) {
    section(a,b);
    if(twin) {
      far=true;
      section(a,b);
      far=false;
    }
  }
  // One long section is enough while a belt keeps its slope.
  const even=(points,i)=>{
    const a=points[i-1],b=points[i],c=points[i+1];
    return a.belt===b.belt && c.belt===b.belt &&
      Math.abs((b.y-a.y)*(c.run-b.run)-(c.y-b.y)*(b.run-a.run))<1e-6;
  };
  let p=sample(start);
  for (let i=first;i<curve.points.length-1;i++) {
    const next=curve.points[i];
    if(next.d>end) break;
    if(next.d<=start) continue;
    if(walk && next.belt && even(curve.points,i)) continue;
    if(!walk && !!p.kind!==!!next.kind) {
      // Cast concrete liner at the daylight end of the cut.
      const lip=p.kind?p:next;
      const centre=twin?shift(lip,0,lip.gap/2):lip;
      centre.d=lip.d; centre.kind=lip.kind;
      const width=3.34+(twin?lip.gap/2:0);
      support(centre,width+.41,1.36,3.81,4.65);
      for(const s of [-1,1]) support({...shift(centre,0,s*width),kind:1,d:lip.d},.38,1.36,-1.5,3.81);
    }
    tube(p,next);
    p=next;
  }
  if(p.d<end) {
    const last=curve.points.at(-1);
    tube(p,last.step || last.belt?last:sample(end));
  }
  if(escalators) belts();
  // Moving steps of the part shown here, and the ends of each belt.
  function belts() {
    const spans=new Map(), {points}=curve;
    for(let i=1;i<points.length;i++) {
      const {belt,run}=points[i];
      if(!belt) continue;
      const before=points[i-1].belt===belt?points[i-1].run:0;
      const span=spans.get(belt);
      if(!span) spans.set(belt,{lo:before,hi:run,from:points[i-1],to:points[i]});
      else {span.hi=run; span.to=points[i];}
    }
    for(const [belt,{lo,hi,from,to}] of spans) {
      beltSteps(belt,lo,hi,(quad4,hex,up)=>{
        // A height below the floor tells the finish that this is a step.
        for(const p of quad4) {p.d=from.d; p.h=up?-9:-8;}
        quad(...quad4,hex);
      });
      for(const [open,p,out] of [[lo===0,from,-1],[hi===belt.length,to,1]]) if(open) {
        const face=(l,r,b,t,hex,dz=0)=>{
          const q={...shift(p,0,out*dz),d:p.d};
          quad(point(q,l,b),point(q,r,b),point(q,r,t),point(q,l,t),hex);
        };
        // The rails close over the end of each balustrade.
        // Where there is floor in front they bend down round a half disc.
        const reach=p.d+out*.42, floor=reach>0 && reach<curve.length;
        if(floor) newels(p,out);
        else { face(-.35,.35,0,.86,0xb7c1c5); face(-.39,.39,.82,.94,0x1c2226); }
        for(const s of [-1,1]) {
          if(!floor) { face(s*1.39,s*1.74,0,.86,0xb7c1c5); face(s*1.35,s*1.74,.82,.94,0x1c2226); }
          // Green for the belt that leaves from this end, red for the other.
          const go=s===out, x=s*.17, low=floor?.15:0, off=floor?.362:0;
          face(x-.09,x+.09,.57-low,.75-low,0x10171b,off+.004);
          if(go) for(const k of [-1,1]) {
            const q={...shift(p,0,out*(off+.008)),d:p.d};
            quad(point(q,x,.73-low),point(q,x,.68-low),point(q,x+k*.07,.61-low),point(q,x+k*.07,.66-low),0x3dff9a);
          } else face(x-.065,x+.065,.64-low,.68-low,0xff4a35,off+.008);
          // Comb plate in front of the steps. The street lip has its own.
          const a=p.d+out*.42;
          if(a>0 && a<curve.length) {
            const u=s*LANE, q={...shift(p,0,out*.42),d:a}, r={...shift(p,0,out*.05),d:p.d};
            quad(point(p,u-.41,.012),point(p,u+.41,.012),point(q,u+.41,.012),point(q,u-.41,.012),0x68747b);
            quad(point(p,u-.41,.015),point(p,u+.41,.015),point(r,u+.41,.015),point(r,u-.41,.015),0xf0bd32);
          }
        }
      }
    }
  }
  function newels(p,out) {
    const steps=6, arc=[];
    for(let i=0;i<=steps;i++) {
      const a=Math.PI*(.5-.86*i/steps);
      arc.push([.36*Math.cos(a),.50+.43*Math.sin(a)]);
    }
    arc.push([.17,0]);
    const at=(u,[z,h])=>point({...shift(p,0,out*z),d:p.d},u,h);
    for(let i=0;i<arc.length-1;i++) {
      const a=arc[i],b=arc[i+1], rail=i<steps;
      const front=(l,r,hex)=>quad(at(l,a),at(r,a),at(r,b),at(l,b),hex);
      // The light catches the top of the bend.
      const black=rail?[0x3a4146,0x30363a,0x252a2d,0x1d2225,0x191d20,0x161a1c][i]:0x59656d;
      front(-.30,.30,rail?0xaab4b8:0x59656d);
      for(const s of [-1,1]) {
        front(s*.30,s*.39,black); front(s*1.35,s*1.44,black);
        front(s*1.44,s*1.74,rail?0xaab4b8:0x59656d);
        for(const u of [s*.385,s*1.355]) quad(at(u,[0,a[1]]),at(u,a),at(u,b),at(u,[0,b[1]]),i===steps?0x59656d:0xb7c1c5);
      }
    }
  }
  const onBelt=d=>curve.points.some((p,i)=>p.belt && d<p.d+.02 && d>curve.points[i-1]?.d-.02);
  // Keep the phase of sleepers, piers and truss diagonals across cuts.
  function firstAt(base,pitch) {
    const i=Math.max(0,Math.floor((start-base)/pitch));
    return base+i*pitch<start ? i+1 : i;
  }
  function fittings() {
    const pitch=1.35, span=walk?1.2:5.4;
    for(let j=firstAt(origin+.4,pitch);!walk;j++) {
      const d=origin+.4+j*pitch;
      if(d>=end) break;
      const u=1.18, h=-1.11, a=sample(d-.13), b=sample(d+.13);
      quad(point(a,-u,h),point(a,u,h),point(b,u,h),point(b,-u,h),0x555656);
    }
    for(let j=firstAt(origin+1,span);;j++) {
      const d=origin+1+j*span;
      if(d>=end) break;
      if (!walk && curve.outdoor(d)) {
        const high=curve.structureAt(d)===2;
        const truss=curve.truss && high;
        const mast=j%5===0;
        if (mast && high && (!far || !joined(sample(d)))) {
          const axis=sample(d);
          const p=joined(axis)?{...shift(axis,0,axis.gap/2),kind:2,d}:far?{...axis,x:axis.farX,z:axis.farZ,gap:0}:axis;
          if(pierSite(curve.streamer,p.x,p.z,p.y,2.1)) {
            const base=curve.ground(p.x,p.z)-p.y-2;
            support(p,.92,1.78,base,-4.6);
            support(p,.92,2.06,-4.61,-3.65,joined(axis)?4.5:2.46);
            support(p,joined(axis)?4.5:2.46,2.08,-3.65,-3.25);
            support(p,1.16,1.45,-3.25,bottom);
          }
        }
        for(const s of [-1,1]) {
          const a=sample(d-.074),b=sample(d+.074);
          if(s===1 && joined(a)) continue;
          const metal=truss?0x40766c:0x727e85;
          const pos=(p,h)=>point(p,s*2.88,h);
          const wire=mast && !curve.thirdRail;
          const top=wire?4.58:.66;
          quad(pos(a,-1.25),pos(b,-1.25),pos(b,top),pos(a,top),metal);
          if(wire) {
            quad(pos(a,4.38),pos(a,4.53),point(a,joined(a)?a.gap/2:0,4.53),point(a,joined(a)?a.gap/2:0,4.38),metal);
            quad(pos(a,3.28),pos(a,3.42),point(a,s*1.1,4.48),point(a,s*1.1,4.35),metal);
            quad(point(a,-.034,3.58),point(a,.034,3.58),point(a,.034,4.48),point(a,-.034,4.48),0x505458);
          }
          if(truss) {
            const c=sample(Math.min(limit,d+5.4));
            const odd=j%2;
            const l=odd?c:a,r=odd?a:c;
            quad(pos(l,-.24),pos(l,.18),pos(r,5.66),pos(r,5.24),metal);
            quad(pos(a,5.34),pos(a,5.72),pos(c,5.72),pos(c,5.34),metal);
            quad(pos(a,5.34),pos(a,5.65),point(a,joined(a)?a.gap/2:0,5.65),point(a,joined(a)?a.gap/2:0,5.34),metal);
          }
        }
        continue;
      }
      for (const s of [-1,1]) {
        if(s===1 && joined(sample(d))) continue;
        if(stripe) {
          const a=sample(d-.036),b=sample(d+.036);
          quad(point(a,s*1.13,.78),point(b,s*1.13,.78),point(b,s*.99,.90),point(a,s*.99,.90),0x687479);
          continue;
        }
        if(walk) {
          // Brackets hold the hand rail off the wall.
          if(onBelt(d)) continue;
          const a=sample(d-.014),b=sample(d+.014);
          quad(point(a,s*1.735,.80),point(b,s*1.735,.80),point(b,s*1.655,.858),point(a,s*1.655,.858),0x9aa3a7);
          continue;
        }
        const width=2.74;
        const a=sample(d-.045), b=sample(d+.045);
        quad(point(a,s*width,0),point(b,s*width,0),point(b,s*width,2.9),point(a,s*width,2.9),0x59697b);
        {
          const a=sample(d-.56), b=sample(d+.56);
          quad(point(a,s*2.65,1.9),point(b,s*2.65,1.9),point(b,s*2.65,2.09),point(a,s*2.65,2.09),0xe0f4ff);
        }
      }
    }
  }
  fittings();
  if(twin) { far=true; fittings(); }
  const geometry=new T.BufferGeometry();
  function attribute(name,width,asBytes=false) {
    const Type=asBytes?Uint8Array:Float32Array;
    const data=new Type(count*width);
    for(let i=0;i<batches.length;i++) {
      const offset=i*chunk*width;
      data.set(batches[i][name].subarray(0,data.length-offset),offset);
    }
    geometry.setAttribute(name,new T.BufferAttribute(data,width,asBytes));
  }
  attribute('position',3);
  attribute('color',4,true);
  attribute('section',3);
  attribute('daylight',1);
  if(escalators) attribute('glide',3);
  // Every face has four distinct corners. Allocate the final index
  // once, using the same primitive restart boundary as BufferGeometry.
  const Index=count>65535?Uint32Array:Uint16Array;
  const indices=new Index(count*1.5);
  for(let i=0,j=0;i<count;i+=4) {
    indices[j++]=i; indices[j++]=i+1; indices[j++]=i+2;
    indices[j++]=i+2; indices[j++]=i+3; indices[j++]=i;
  }
  geometry.setIndex(new T.BufferAttribute(indices,1));
  return geometry;
}

// Cut on surveyed vertices so both meshes share the same rail edges,
// portal transitions and normals. Do not bake an entire KTX leg at once.
const cuts=new WeakMap();
function sections(curve) {
  if(cuts.has(curve)) return cuts.get(curve);
  const ranges=[],limit=curve.length-BOX;
  let start=BOX,first=1;
  for(let j=1;j<curve.points.length-1;j++) {
    const end=curve.points[j].d;
    if(end-start<432 || limit-end<108) continue;
    ranges.push({start,end,first});
    start=end;
    first=j+1;
  }
  ranges.push({start,end:limit,first});
  cuts.set(curve,ranges);
  return ranges;
}

export function createTunnels(T,scene,finishes,look) {
  const material=walk=>lineBore(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),finishes,walk,null,look?.tile);
  const bore=material(false), hall=material(true);
  const meshes=new Map();
  let centre=Infinity;
  function add(curve,name,range) {
    const key=range || curve;
    if(!curve || meshes.has(key)) return;
    const m=new T.Mesh(sweep(T,curve,!range,null,null,range,look),range?bore:hall);
    m.name=name;
    scene.add(m);
    meshes.set(key,m);
  }
  function remove(key,m) {
    m.geometry.dispose();
    scene.remove(m);
    meshes.delete(key);
  }
  function update(passage,opposite) {
    for(const [key,m] of meshes) if(m.name!=='metro-track' && key!==passage && key!==opposite) remove(key,m);
    add(passage,'metro-concourse');
    add(opposite,'metro-opposite-exit');
    centre=Infinity;
  }
  function follow(run,index,distance,shown) {
    const {tracks,metres,platforms}=run;
    const pos=metres[index]+distance;
    if(Math.abs(pos-centre)<100) return;
    centre=pos;
    // More than twice the outdoor fade range, including the rear view.
    const low=pos-1450, high=pos+1450, keep=new Set();
    let i=index;
    while(i>0 && metres[i]>low) i--;
    const nearby=[];
    for(;i<metres.length && metres[i]<=high;i++) {
      if(i!==shown && metres[i]>=low) {
        const paired=tracks[i-1]?.single===false || tracks[i]?.single===false;
        nearby.push({deck:platforms[i],paired});
      }
      if(!tracks[i]) break;
      for(const range of sections(tracks[i])) {
        if(metres[i]+range.start>high) break;
        if(metres[i]+range.end<low) continue;
        keep.add(range);
        add(tracks[i],'metro-track',range);
      }
    }
    for(const [key,m] of meshes) if(m.name==='metro-track' && !keep.has(key)) remove(key,m);
    return nearby;
  }
  function visible(access,rail) {
    let corridor;
    for(const m of meshes.values()) {
      if(m.name==='metro-concourse') {
        m.visible=access;
        corridor=m;
      } else m.visible=rail;
    }
    return corridor;
  }
  return {update,follow,visible,dispose(){
    for(const [key,m] of meshes) remove(key,m);
    hall.dispose(); bore.dispose();
  }};
}

export function transferMesh(T,curve,color,finishes,station,look) {
  const style=color && ((station?.intercity && terminals[station.name]) || galleries[station?.name] || (station && landingFinish(station)) ||
    [stone,white,'panel']);
  const mesh=new T.Mesh(sweep(T,curve,true,color && Number.parseInt(color.slice(1),16),style,undefined,look),
    lineBore(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),finishes,true,style?.[2],look?.tile));
  mesh.name='metro-transfer';
  return mesh;
}

// Use the longest view down each straight. A sign on the first flat
// tread would be behind the player by the time they clear the corner.
function signLocations(link) {
  const places=[];
  let start;
  function finish(end) {
    if(!start || end.d-start.d<3) return;
    const length=end.d-start.d;
    const count=Math.ceil(length/26);
    for(let i=0;i<count;i++) {
      const d=start.d+(i+.65)*length/count;
      if(!places.length || d-places.at(-1).d>14) places.push({...link.at(d),d});
    }
  }
  for(const [i,p] of link.points.entries()) {
    if(p.step || (start && Math.cos(start.yaw-p.yaw)<.96)) {
      finish(link.points[i-1]);
      start=null;
    }
    if(!p.step) start ||= p;
  }
  finish(link.points.at(-1));
  return places;
}

// Back-to-back light boxes share two textures along the whole walk.
export function wayfinding(T,mesh,link,from,to,limit=link.length) {
  const places=signLocations(link).filter(p=>p.d<=limit);
  if(!places.length) return;
  const frame=new T.BoxGeometry(2.05,.45,.094);
  const steel=new T.MeshBasicMaterial({color:0x3a4046});
  const rod=new T.BoxGeometry(.035,.5,.035);
  const faces=[to,from].map(line=>{
    const plate=makePlate(T,mesh,'change',2.02,.42,0,0,0);
    plate.paint(line.name,/^\d$/.test(line.id)?'Line '+line.id:'',line);
    return plate.panel;
  });
  for(const p of places) {
    const box=new T.Mesh(frame,steel);
    box.position.set(p.x,p.y+2.55,p.z);
    box.rotation.y=p.yaw;
    mesh.add(box);
    for(const [i,sign] of faces.entries()) {
      const panel=p===places[0]?sign:new T.Mesh(sign.geometry,sign.material);
      panel.name=sign.name;
      box.add(panel);
      panel.position.z=i ? .061 : -.061;
      panel.rotation.y=i?0:Math.PI;
      const hanger=new T.Mesh(rod,steel);
      hanger.position.set(i ? .74 : -.74,.47,0);
      box.add(hanger);
    }
  }
}

export function removeTransfer(mesh) {
  mesh.removeFromParent();
  const disposed=new Set();
  mesh.traverse(m=>{
    for(const item of [m.geometry,m.material.map,m.material]) if(item && !disposed.has(item)) {
      disposed.add(item);
      item.dispose();
    }
  });
}
