// The paving at the search pin is not level with the threshold on
// Yeouidong-ro. Fit the canopy, door leaves and sill flashing separately.
import assert from 'node:assert/strict';
import {signStrips} from './sign-strokes.mjs';
import {officeKit} from './teheran-office.mjs';
import {roofTerraces} from './roof-terraces.mjs';
import {shopfront} from './yeouido-facades.mjs';

const strokeRadius=.435;
const letters={
  1:'23 51 5a/2a 8a',
  2:'23 32 41 71 82 84 28 2a 8a',
  3:'21 71 82 84 75 45/75 86 89 7a 2a',
  6:'81 41 23 29 3a 7a 89 86 75 25',
  타:'51 11 19 59/15 45/71 7a/75 95',
  워:'16 66/39 36/71 7a/58 78/21 41 52 53 44 24 13 12 21',
  빌:'11 15 55 51/13 53/81 85/27 87 88 28 2a 8a',
  딩:'51 11 15 55/81 85/37 77 88 89 7a 3a 29 28 37',
  북:'21 24 84 81/22 82/16 96/56 58/28 88 8a',
  동:'81 21 24 84/54 56/16 96/37 67 78 79 6a 3a 29 28 37',
  관:'11 51 55/34 37/17 67/71 78/74 94/29 2a 8a',
  남:'11 15 55/71 76/73 93/27 87 8a 2a 27',
  서:'31 35 19/35 59/55 85/81 8a',
  리:'11 51 55 15 19 59/81 8a',
  버:'11 19 59 51/15 55/55 85/81 8a',
  콤:'21 81 84/23 83/55 56/16 96/27 87 8a 2a 27',
  비:'11 19 59 51/15 55/81 8a',
};
const round=v=>+v.toFixed(3);
const bright=0xe3dbca,dark=0x333d45;

// Follow the ivory piers of the residential podium down to a low
// lintel. The two labels face the higher side of the respective slope.
function residence(f,label,number){
  const {beam,panel,cap,post,grade,hood,glass,words,uv,high,sill,top}=f;
  const pitch=f.length/6,bed=high-.592,head=sill+2.541;
  const stone=0xdcd8c9,edge=0x6c665c,brass=0xb09c76;
  const r=pitch-.645;
  panel(-5.61,5.61,sill-1.33,top,.189,uv('lobby',.15,.85,.967,.042));
  for(const side of [-1,1]){
    const a=side*pitch,b=side*2*pitch;
    post(a,.645,bed,.512,stone);
    post(a,.248,top,.379,stone,high);
    post(b,.216,top,.345,stone);
    beam(b-.04,b+.04,grade(b,.345)-.36,top-.28,.344,.374,edge);
    // The foot of each pier follows the paving past the door. The
    // inset metal reveal continues into the underside of the lintel.
    const floor=grade(a,.512);
    panel(a-.64,a+.64,floor-.43,floor+.317,.528,0xabaa9d);
    panel(a-.64,a+.64,floor+.317,floor+.365,.534,edge);
    const outside=a+side*.573;
    panel(outside-.032,outside+.032,floor+.383,bed,.537,brass);
    const x=side*(r+.09);
    beam(x-.073,x+.073,grade(x,.52)-.42,bed,.516,.576,brass);
    panel(x-.041,x+.041,grade(x,.52)+.389,bed-.16,.586,uv('light'));
    const mid=(a+b)/2;
    beam(mid-.043,mid+.043,grade(mid,.315)-.35,top,.195,.334,dark);
    for(let i=0;i<5;i++){
      const y=bed-.126-i*.763;
      if(y>grade(a,.512))panel(a-.61,a+.61,y,y+.025,.522,0xb3b3ab);
    }
  }
  for(const h of [high,top-.79]){
    beam(-5.63,5.63,h-.16,h,.193,.37,dark,stone);
  }
  beam(-.045,.045,head,top,.194,.334,dark);
  for(const x of [-1.086,1.086])beam(x-.023,x+.023,high,top,.18,.321,edge);

  const end=pitch+.681;
  hood(-end,end,3.124,bed);
  beam(-end,end,bed,high,.124,3.124,stone,bright,edge);
  beam(-end+.08,end-.08,bed+.103,bed+.419,3.12,3.157,0xb9ad94,brass);
  panel(-end,end,high-.096,high-.069,3.138,dark);
  cap(-end+.15,end-.15,bed-.014,2.94,.592,0x9a8d76);
  for(const x of [-1.716,0,1.716]){
    cap(x-.186,x+.186,bed-.026,2.15,1.795,edge);
    cap(x-.134,x+.134,bed-.046,2.102,1.838,uv('light'));
  }
  for(const x of [-.858,.858])cap(x-.023,x+.023,bed-.027,2.93,.59,edge);

  // Sliding leaves, recessed edge guides and narrow fixed sidelights.
  glass([-r,-1.086,0,1.086,r],head,edge,.134);
  for(const e of [-1,1]){
    const x=e*1.086;
    beam(x-.056,x+.056,grade(x,.386)-.18,head,.182,.434,brass,bright);
    panel(x-.024,x+.024,grade(x,.386)+.17,head,.441,dark);
    const a=e<0?-r:.062,b=e<0?-.062:r;
    panel(a,b,sill+1.087,sill+1.175,.399,0xb7c7c8);
    panel(a,b,sill+1.22,sill+1.247,.396,0xb9b097);
  }
  beam(-.036,.036,sill-.26,head,.377,.426,edge,brass);
  panel(-.012,.012,sill+.213,head,.442,brass);
  cap(-r+.09,r-.09,head-.016,.479,.398,brass);
  beam(-r,r,head,head+.262,.184,.481,edge,brass);
  panel(-r+.12,r-.12,head+.068,head+.104,.493,brass);
  beam(-1.11,1.11,head+.265,head+.93,.2,.42,0x4f493f,brass);
  panel(-1.106,1.106,head+.883,head+.923,.431,brass);
  words(label,0,head+.349,.504,.439);
  const a=(label==='북동관'?-1:1)*(pitch+.049);
  const height=grade(a,.512)+1.373;
  beam(a-.586,a+.586,height-.065,height+.441,.506,.606,0x514a40,bright);
  words(number,a,height,.393,.628);
}

// Read from the return at the right of the 63-ro photograph. Three
// wide windows interrupt the narrower arcade bays. The short light
// against the chamfer and the other proportions are estimates.
export function arcadeOpenings(length){
  const widths=[.5,1,1,1,1,1.75,1.75,1.75,1,1,1,1];
  const unit=length/widths.reduce((sum,w)=>sum+w,0);
  let pos=0;
  return widths.map((w,i)=>{
    const x=pos+w*unit/2;
    pos+=w*unit;
    return {x,a:w*unit/2-(i===0?.293:.548),lights:w>1?6:i===0?2:4};
  });
}

// At 36 the street elevation has a continuous dark soffit and square
// stone columns. Keep the supports close to the building on either side
// of the route from the crossing. The blue number plate is on a pier.
function portico(f,label,number){
  const {beam,panel,cap,post,grade,hood,glass,words,uv,high,sill,top}=f;
  const stone=0xd2d1c9,soffit=0x44474c,frame=0x324451,metal=0x969fa2;
  const width=f.length/2;
  const low=high-.437,head=sill+2.717;
  const count=6,half=width/count;
  const side=half+.829;
  for(let i=-count;i<=count;i++){
    const x=half*i;
    if(i===0)continue;
    if(Math.abs(i)%2===1){
      const deep=Math.abs(i)===1,d=deep?.776:.316;
      post(x,.568,low,d,stone);
      for(let j=0;j<4;j++){
        const y=low-.79*(j+1);
        panel(x-.56,x+.56,y,y+.027,d+.011,0x989b96);
      }
      const foot=grade(x,d);
      panel(x-.563,x+.563,foot-.22,foot+.397,d+.018,0xa7a9a2);
      panel(x-.563,x+.563,foot+.398,foot+.464,d+.026,frame);
      panel(x-.544,x+.544,low-.134,low-.052,d+.017,metal);
    }
    if(Math.abs(i)<count){
      const x0=x-half*.5,x1=x+half*.5;
      panel(x0,x1,grade(x,.12)-.667,low,.137,uv('lobby',.08,.42,1,.51));
      beam(x0-.048,x0+.048,grade(x0,.174)-.37,low,.096,.179,metal);
      if(Math.abs(i)>1){
        beam(x0,x1,low-1.126,low-1.027,.074,.259,frame,metal);
        for(const a of [x-half/6,x+half/6]){
          beam(a-.046,a+.046,grade(a,.21)-.376,low,.085,.218,frame);
          panel(a-.021,a+.021,grade(a,.21)+.135,low,.227,metal);
        }
        panel(x0+.047,x1-.059,low-.246,low-.169,.161,uv('light'));
      }
    }
  }
  hood(-side,side,3.476,low);
  beam(-side,side,low,high,.088,3.476,soffit,metal,dark);
  panel(-side,side,high-.145,high-.04,3.491,metal);
  for(const a of [-width,side]){
    const b=a===side?width:-side;
    beam(a,b,low,high,.068,.665,soffit,metal,dark);
    panel(a,b,high-.145,high-.04,.681,metal);
  }
  // Align the glazed fascia with the punched openings above.
  for(let j=0;j<5;j++){
    const x=-width+2*width*j/5;
    panel(x,x+2*width/5,high,top,.179,uv('stone',0,.76));
  }
  for(const [i,{x:u,a,lights}] of arcadeOpenings(f.length).entries()){
    const x=u-width,h=high+.316;
    beam(x-a,x+a,h,top-.493,.117,.238,frame,metal);
    panel(x-a+.084,x+a-.084,h+.242,top-.607,.258,
      uv('windows',i/30,(i+lights/2)/30,1,30/31));
    panel(x-a,x+a,h+1.17,h+1.245,.274,frame);
    for(let j=1;j<lights;j++){
      const p=x-a+2*a*j/lights;
      panel(p-.034,p+.034,h+.109,top-.557,.293,frame);
    }
    panel(x-a,x+a,h+.093,h+.155,.27,metal);
  }
  for(let j=-6;j<=6;j++){
    const x=j*side/6;
    cap(x-.017,x+.017,low-.014,3.4,.513,soffit);
    if(j%3===0)cap(x-.179,x+.179,low-.022,2.2,2.023,uv('light'));
  }
  // Two outer doors flank a fixed centre mullion. House numbers on
  // the pier remain legible even from directly beneath the overhang.
  const r=half-.565;
  glass([-r,-2.193,-1.145,0,1.145,2.193,r],head,frame,.181);
  for(const x of [-r,-2.193,0,2.193,r]){
    beam(x-.078,x+.078,grade(x,.441)-.346,head,.175,.441,frame);
    panel(x-.021,x+.021,grade(x,.441)+.185,head,.453,metal);
  }
  for(const sign of [-1,1]){
    const x=sign*1.145;
    beam(x-.047,x+.047,sill-.31,head,.205,.422,frame);
    for(const a of [x-.139,x+.139]){
      beam(a-.025,a+.025,sill+.854,sill+1.749,.424,.5,metal,bright);
      for(const y of [sill+.89,sill+1.643])beam(a-.027,a+.027,y,y+.054,.38,.458,frame);
    }
    const a=sign<0?-r:.149,b=sign<0?-.149:r;
    panel(a,b,sill+1.184,sill+1.255,.402,0xaebec5);
  }
  beam(-r,r,head,low,.14,.479,soffit,metal);
  panel(-r,r,head+.032,head+.068,.49,metal);
  panel(-r,r,low-.117,low-.058,.491,frame);
  for(const e of [-1,1]){
    const a=e<0?-r:1.265,b=e<0?-1.265:r;
    panel(a,b,head+.254,low-.286,.497,frame);
    for(const y of [head+.368,head+.482,head+.596])panel(a,b,y,y+.026,.514,metal);
  }
  cap(-r+.11,r-.11,head-.018,.463,.398,uv('light'));
  words(label,0,head+.098,.576,.496);
  const y=grade(-half,.776)+1.576;
  beam(-half-.456,-half+.456,y-.039,y+.488,.786,.832,0x233e5b,bright);
  words(number,-half,y,.437,.851);
}

// A low green metal fascia returns towards the re-entrant bay at 32.
// Its side panel, top light and short push bars use the same green frame.
function combiLobby(f,label,number){
  const {beam,panel,cap,post,grade,hood,glass,words,uv,high,sill,top}=f;
  const metal=0x3c655e,green=0x5c8476,trim=0xadc2b4;
  const head=sill+2.336,ceil=high-.35;
  panel(-5.97,5.97,sill-.37,top,.189,uv('lobby'));
  for(const x of [-5.7,5.7])post(x,.453,top,.434,bright);
  for(const x of [-4.484,-3.283,-2.066,2.066,3.283,4.484]){
    beam(x-.052,x+.052,grade(x,.36)-.27,top,.159,.377,metal);
    panel(x-.036,x+.036,grade(x,.36)+.231,top,.388,trim);
  }
  beam(-.489,.489,high,top,.194,.45,bright);
  for(const x of [-1.028,1.028])beam(x-.039,x+.039,head,top,.161,.369,metal);
  for(const y of [high,top-.417])beam(-5.48,5.48,y-.204,y,.083,.411,metal,trim);
  // The number sits against an upright jamb. The outer opening remains
  // continuous under the unevenly projecting end of the upper storeys.
  const left=-3.342,right=4.481;
  hood(left,right,2.912,ceil-.078);
  beam(left,right,ceil,high,.163,2.912,metal,trim,green);
  for(const y of [high-.242,high-.153])panel(left,right,y,y+.031,2.926,trim);
  for(const x of [-3.241,-2.063,-1.028,0,1.028,2.063,3.243,4.394]){
    beam(x-.038,x+.038,ceil-.078,ceil,.436,2.758,metal);
  }
  cap(-1.82,1.82,ceil-.091,2.123,2.046,uv('light'));
  beam(-3.222,-2.128,sill-.34,ceil,.211,.443,metal,bright);
  words(number,-2.675,sill+1.615,.516,.458);
  panel(-3.197,-2.156,sill+1.482,sill+1.542,.454,trim);
  beam(-1.993,1.993,head+.428,head+1.044,.174,.467,metal,green);
  words(label,0,head+.484,.492,.485);
  // A single pair of swing doors below a narrow glazed transom.
  glass([-2.066,-1.028,0,1.028,2.066],head,metal,.273);
  for(const e of [-1,1]){
    const x=e*.526;
    beam(x-.459,x+.459,sill+.927,sill+1.057,.454,.522,trim,bright,green);
    for(const a of [x-.393,x+.393])beam(a-.032,a+.032,sill+.941,sill+1.032,.381,.465,metal);
    beam(e*1.028-.058,e*1.028+.058,sill-.174,head,.145,.425,metal);
    const a=e<0?-2.03:1.106;
    for(const y of [sill+1.12,sill+1.279])panel(a,a+.924,y,y+.067,.398,0x93b8af);
  }
  // The upper glass stays clear between the deep door head and the
  // name strip. Narrow transom caps meet the two swing-door stiles.
  for(const x of [-1.027,0,1.027]){
    beam(x-.037,x+.037,head+.139,head+.451,.143,.371,metal,trim);
    panel(x-.022,x+.022,head+.168,head+.41,.385,trim);
  }
  beam(-.063,.063,sill-.174,head,.135,.428,green);
  panel(-.019,.019,sill+.148,head,.443,trim);
  for(const x of [-1.028,1.028])panel(x-.035,x+.035,sill+.195,head,.442,trim);
  panel(-1.926,1.926,head+.45,head+.471,.486,trim);
  beam(-2.08,2.08,head,head+.149,.131,.434,metal,trim);
}

export function riverLobby(site,top,atlas){
  const kit=officeKit({...site,letters,joinLetters:true,strokeRadius},atlas);
  const {ry,x,z,ground}=site,c=Math.cos(ry),s=Math.sin(ry);
  const far=[],walls=[],doors=[],coll=[];
  const skin=shopfront(kit,site,top),base=ground(x,z);
  const deck=roofTerraces(kit,coll,far,walls);
  // Wrap the first two storeys with a stone spandrel. The front of
  // the doors and their overhead sign both stand proud of this strip.
  for(const [i,w] of kit.sides(skin.pts).entries()){
    const l=w.length;
    if(l<2.7)continue;
    // Subdivide the tall glass below the connecting wing. Each
    // upright lines up with a stone pier in the next six storeys.
    const arc=(i>=8&&i<=16)||(i>=35&&i<=44);
    if(site.index===13&&arc){
      const bays=Math.ceil(l/3.1);
      for(let j=0;j<=bays;j++){
        const a=l*j/bays;
        const left=Math.max(0,a-.147),right=Math.min(l,a+.147);
        const [u,,v]=w.p(a,0,.107);
        const y=ground(x+c*u+s*v,z+c*v-s*u)-base-.49;
        w.surface(left,right,y,top-.31,.107,bright);
        kit.detail(()=>w.end(right,y,top-.31,.107,.046,dark));
      }
      w.surface(0,l,top-2.843,top-2.666,.081,0x77858c);
    }
    const n=Math.ceil(l/14);
    for(let j=0;j<n;j++){
      const a=l*j/n,b=l*(j+1)/n;
      w.surface(a,b,top-1.04,top-.36,.127,kit.uv('stone',0,(b-a)/14));
    }
    kit.detail(()=>{
      w.cap(0,l,top-1.04,.127,.05,0x595a55);
      if(l<6)return;
      const count=Math.ceil(l/6.6);
      for(let j=0;j<count;j++){
        const u=l*j/count;
        w.surface(u+.18,u+1.44,top-1.23,top-1.15,.086,kit.uv('light'));
      }
    });
  }

  function entrance(which,number,label=site.name){
    const w=kit.sides(skin.pts)[which],m=w.length/2;
    assert.ok(m>6.3,site.id+' doorway clearance');
    const local=(a,d)=>{
      const [u,,v]=w.p(m+a,0,d);
      return [u,v];
    };
    const world=([u,v])=>[x+c*u+s*v,z+c*v-s*u];
    const grade=(a,d)=>ground(...world(local(a,d)))-base;
    const [X,Z]=world(local(0,2.49));
    const lift=doors.push([round(X),round(Z),6.5])-1;
    const walk=grade(0,2.49),sill=grade(0,.386);
    const high=walk+4.27;
    const box=(a,b,d,D,y,h,stop=false)=>{
      const pts=[[a,d],[b,d],[b,D],[a,D]].map(([u,v])=>local(u,v));
      deck.volume(pts,y,h,stop);
    };
    const beam=(a,b,...v)=>w.extrusion(m+a,m+b,...v);
    const panel=(a,b,...v)=>w.surface(m+a,m+b,...v);
    const cap=(a,b,...v)=>w.cap(m+a,m+b,...v);
    const hood=(a,b,d,y)=>box(a,b,.128,d,y,high,lift);
    box(-5.6,5.6,-.52,.386,walk-.38,top,lift);
    function post(x,r,h,d,tint,y=grade(x,d)-.53){
      beam(x-r,x+r,y,h,-.052,d,tint,bright);
      box(x-r,x+r,-.052,d,y,h);
    }
    function words(text,x,y,height,d){
      const k=height/11;
      [...text].forEach((letter,i)=>{
        const at=m+x+((text.length-1)*5.5+5-11*i)*k;
        for(const stroke of letters[letter].split('/')){
          for(const path of signStrips(stroke,strokeRadius))
            kit.face(path.map(([a,b])=>w.p(at-k*a,y+height+k*b,d)),kit.uv('letter'));
        }
      });
    }
    function glass(spans,head,frame,toe){
      const r=spans.at(-1);
      const foot=a=>grade(a,.446)+.074;
      const p=(x,y,d)=>w.p(m+x,y,d);
      for(let i=1;i<spans.length;i++){
        const a=spans[i-1],b=spans[i],u=foot(a),v=foot(b);
        // Cut each sill to its own grade. A horizontal rectangle would
        // float at the downhill ends of both Yeouidong-ro entrances.
        kit.face([p(a,u-.083,.386),p(a,head,.386),p(b,head,.386),p(b,v-.083,.386)],
          kit.uv('hall',.5+a/(2*r),.5+b/(2*r)));
        kit.face([p(a,u-.103,.401),p(a,u+toe,.401),p(b,v+toe,.401),p(b,v-.103,.401)],frame);
        kit.detail(()=>{
          // The upper edge of each kick plate is cut to the same
          // crossfall as its sill. Keep both steel edges over the lip.
          const tint=site.index===13?0xc3b596:site.index===11?0xabb6bc:0xadc2b4;
          kit.face([p(a,u+toe-.046,.414),p(a,u+toe,.414),
            p(b,v+toe,.414),p(b,v+toe-.046,.414)],tint);
        });
      }
    }
    const facing={beam,panel,cap,post,grade,hood,glass,words,uv:kit.uv,high,sill,top,length:w.length};
    const build=site.index===13?residence:site.index===11?portico:combiLobby;
    build(facing,label,number);
    // The lip follows the crossfall, including the fixed sidelights.
    // Its leading edge projects just 6 cm past the moving door face.
    for(let i=-6;i<6;i++){
      const a=5.6*i/6,b=5.6*(i+1)/6;
      const h=t=>grade(t,.446)+.074;
      const p=(t,d,y)=>w.p(m+t,h(t)+y,d);
      kit.face([p(a,.446,-.36),p(a,.446,0),p(b,.446,0),p(b,.446,-.36)],0x697278);
      kit.face([p(a,.128,0),p(b,.128,0),p(b,.446,0),p(a,.446,0)],bright);
    }
  }
  async function finish(landings){
    coll.push({...skin,lift:false});
    assert.equal(Math.max(...coll.map(t=>t.h)),site.h);
    assert.equal(landings.length,doors.length);
    return {asset:await kit.finish(),coll,far,walls,doors,landings};
  }
  return {...kit,...deck,site,far,walls,entrance,finish,outline:skin.pts};
}
