// Local metres. Shopfront keeps the streamed lot, including the uneven
// ground and the entrances of the street shops, below the office floors.
import assert from 'node:assert/strict';
import {officeKit} from './teheran-office.mjs';
import {signStrips} from './sign-strokes.mjs';
import {shopfront,soffit} from './yeouido-facades.mjs';
import {roofTerraces} from './roof-terraces.mjs';

const strokeRadius=.472;
const letters={
  7:'21 81 82 3a',
  0:'31 71 82 89 7a 3a 29 22 31',
  8:'35 24 22 31 71 82 84 75 35 26 29 3a 7a 89 86 75',
  3:'21 71 82 84 75 45/75 86 89 7a 2a',
  센:'31 34 16/34 56/44 64/62 66/81 88/28 2a 8a',
  타:'51 11 19 59/15 45/71 7a/75 95',
  워:'16 66/39 36/71 7a/58 78/21 41 52 53 44 24 13 12 21',
  오:'31 71 82 85 76 36 25 22 31/58 5a/1a 9a',
  투:'81 21 25 85/23 83/17 97/57 5a',
  원:'21 41 52 53 44 24 13 12 21/16 56/36 37/81 88/58 78/29 2a 8a',
  티:'51 11 19 59/15 55/81 8a',
  널:'11 15 55/81 85/53 83/27 87 88 28 2a 8a',
};
const fix=n=>+n.toFixed(3);

// Offset adjacent faces by the same distance at a rounded or mitred
// corner. Keeping the joint shared avoids cracks in the silver courses.
export function offset(path,d){
  const edges=path.map(([x,z],i)=>{
    const [u,v]=path[(i+1)%path.length],l=Math.hypot(x-u,z-v);
    return [(v-z)/l,(x-u)/l];
  });
  return path.map(([x,z],i)=>{
    const [p,q]=edges[i],[u,v]=edges[(i+edges.length-1)%edges.length];
    const t=d/(1+p*u+q*v);
    return [x+(p+u)*t,z+(q+v)*t];
  });
}

export function office(site,top,painter){
  const k=officeKit({...site,letters,joinLetters:true,strokeRadius},painter);
  const {x,z,ry,ground}=site;
  const c=Math.cos(ry),s=Math.sin(ry),base=ground(x,z);
  const sitePoint=([a,,b])=>[x+a*c+b*s,z+b*c-a*s];
  const grade=p=>ground(...sitePoint(p))-base;
  const coll=[],far=[],walls=[];
  const deck=roofTerraces(k,coll,far,walls);
  const skin=shopfront(k,site,top,{flushCap:true});
  const outline=skin.pts;
  coll.push({...skin,lift:false});
  let porch;

  function entrance(w,number,sign,finish,trim){
    const m=w.length/2;
    assert.ok(m>6.35);
    const p=(a,d,y=0)=>w.p(m+a,y,d);
    const plan=(a,d)=>{
      const [u,,v]=p(a,d);
      return [fix(u),fix(v)];
    };
    const walk=grade(p(0,2.49)),sill=grade(p(0,.386));
    porch=[...sitePoint(p(0,2.49)).map(fix),6.5];
    const high=walk+4.27,blue=site.index===17;
    const contact=(pts,low,h)=>({pts,low:fix(low),h:fix(h),lift:0});
    const door=contact([plan(-5.6,-.52),plan(5.6,-.52),plan(5.6,.386),plan(-5.6,.386)],walk-.38,top);
    const beam=(a,b,y,h,d,D,color,next=color,bottom=color)=>
      w.extrusion(m+a,m+b,y,h,d,D,color,next,bottom);
    const panel=(a,b,y,h,d,material)=>w.surface(m+a,m+b,y,h,d,material);
    const soffitLight=(a,b,y,d,D)=>w.cap(m+a,m+b,y,D,d,k.uv('light'));
    const metal=blue?0xbbc9d2:0xb39973;
    const frame=blue?0x3c3e4d:0x584836;
    const beamLow=high-(blue?.705:.22);

    // The data plate is set into the fascia at 83. At 70 the street
    // number is lower, on the pier between the entrance and shop glass.
    function address(value,u,y,h,d){
      const advance=h/11;
      [...value].forEach((glyph,i)=>{
        for(const path of letters[glyph].split('/')){
          for(const quad of signStrips(path,strokeRadius)){
            const x=u+((value.length-1)*5.5+5-11*i)*advance;
            k.face(quad.map(([a,b])=>p(x-a*advance,d,y+h+b*advance)),k.uv('letter'));
          }
        }
      });
    }

    // Cut each kick plate to the outer lip. At 83 the two ends of the
    // central doors differ by 24 cm in height. A level cover disappears
    // behind the pavement at one jamb and sticks up at the other.
    function kickPlate(a,b){
      const d=blue?.408:.417;
      const height=blue?.132:.112;
      const y=t=>grade(p(t,.45))+.078;
      const strip=(l,h,depth,tint,u=a,v=b)=>{
        k.face([p(u,depth,y(u)+l),p(u,depth,y(u)+h),
          p(v,depth,y(v)+h),p(v,depth,y(v)+l)],tint);
      };
      strip(-.22,height,d,blue?frame:finish);
      // Stop the polished edge at the dark meeting stile of no. 83.
      k.detail(()=>strip(height-.035,height,d+.008,metal,
        blue&&a===0?.029:a,blue&&b===0?-.029:b));
    }

    // Keep the correct contact plane even when the upper beam changes
    // depth. The common canopy probe lands on the roof of both hoods.
    let hood;
    if(blue){
      // Rounded metal nosing with two silver reveals following the
      // horizontal bands on the curved office floors.
      const r=1.25,ends=[];
      for(let i=0;i<=6;i++){
        const a=i*Math.PI/12;
        ends.push([3.49+r*Math.sin(a),2.33+r*Math.cos(a)]);
      }
      const shape=[[-4.74,.136],...ends.map(([x,d])=>[-x,d]).reverse(),
        ...ends,[4.74,.136]].map(([a,d])=>plan(a,d));
      hood=contact(shape,beamLow,high);
      k.roof(shape,high,0x727988);
      soffit(k,shape,beamLow,0x464857);
      for(const t of k.sides(shape)){
        t.surface(0,t.length,beamLow,high,0,frame);
        t.surface(0,t.length,high-.085,high,.009,metal);
        t.surface(0,t.length,beamLow,beamLow+.062,.009,metal);
      }
      for(const d of [1.06,2.87])soffitLight(-3.55,3.55,beamLow-.012,d,d+.072);
      address(number,0,beamLow+.058,.574,3.608);
      // Smoked transom and a pair of sliding leaves with narrower
      // swing doors at the sides. The floor lip follows the crossfall.
      panel(-5.65,5.65,walk-.54,top,.173,k.uv('smoked',.18,.58,.48,0));
      // Keep reflections of the lobby behind the fixed sidelights.
      // The occupied office bays only start above the metal canopy.
      panel(-5.54,-2.77,sill-.74,beamLow,.192,k.uv('vestibule',.04,.352));
      panel(2.77,5.54,sill-.74,beamLow,.192,k.uv('vestibule',.648,.96));
      for(let i=-4;i<=4;i++){
        const x=i*1.385;
        beam(x-.051,x+.051,walk-.52,top-.17,.173,.313,finish);
        panel(x-.02,x+.02,high,top,.325,metal);
      }
      // Seat the lower cross rail in the canopy, below its exposed lid.
      for(const y of [high-.04,top-1.15])beam(-5.6,5.6,y-.09,y,.183,.324,finish,metal);
      beam(-2.97,2.97,sill+2.52,sill+2.84,.212,.474,finish,metal);
      panel(-2.93,2.93,sill+2.79,sill+2.825,.485,k.uv('liner'));
      for(const e of [-1,1]){
        // Narrow aluminium guide channels at the sliding tracks.
        for(const a of [1.385,2.77]){
          const x=e*a;
          beam(x-.076,x+.076,sill-.4,beamLow,.208,.439,metal);
          panel(x-.022,x+.022,sill+.14,sill+2.54,.447,frame);
        }
        const handle=e*1.65;
        beam(handle-.027,handle+.027,sill+.67,sill+1.86,.441,.494,metal,trim);
        for(const y of [sill+.761,sill+1.709])
          beam(handle-.016,handle+.016,y,y+.058,.377,.454,finish);
        const edge=3.06*e;
        panel(edge-.038,edge+.038,sill+.19,beamLow,.327,metal);
      }
      for(const a of [-2.77,-1.385,0,1.385]){
        const b=a+1.385;
        panel(a,b,sill-.41,sill+2.52,.386,k.uv('vestibule',.5+a/6,.5+b/6,1,.03));
        panel(a+.055,b-.055,sill+1.09,sill+1.164,.398,0x9bb9c9);
        panel(a+.055,b-.055,sill+1.202,sill+1.228,.399,metal);
        kickPlate(a,b);
      }
      panel(-.029,.029,sill-.26,sill+2.55,.417,frame);
      panel(-.011,.011,sill+.19,sill+2.52,.428,metal);
      panel(-2.907,2.907,sill+2.581,sill+2.621,.487,metal);
      beam(-5.122,-3.06,sill+1.46,sill+2.016,.231,.366,frame,metal);
      address(sign,-4.091,sill+1.49,.486,.393);
    }else{
      // Continue the renovated bronze shop grid across the wide
      // double-height entrance facing Yeoui-daero.
      const l=3.29,D=3.33;
      hood=contact([plan(-l,.13),plan(l,.13),plan(l,D),plan(-l,D)],beamLow,high);
      beam(-l,l,beamLow+.04,high-.034,.13,D-.045,frame,0x817870,0x755d4a);
      for(let i=-3;i<3;i++){
        const x=i*l/3;
        w.cap(m+x+.039,m+x+l/3-.039,beamLow+.021,D-.11,.36,k.uv('canopy'));
      }
      for(let i=-3;i<=3;i++){
        const x=i*l/3;
        // Recess the rib soffits like their top edges. Keeping the
        // ends inside the fascia closes the joint after quantisation.
        beam(x-.039,x+.039,beamLow+.014,high-.014,.134,D-.047,frame,metal);
      }
      beam(-l,l,beamLow,high,D-.11,D,finish,metal);
      soffitLight(-l+.14,l-.14,beamLow-.007,D-.28,D-.222);
      for(const a of [-6.3,0]){
        panel(a,a+6.3,walk-.51,top-.37,.161,k.uv('arcade',0,.75));
      }
      for(let i=-3;i<=3;i++){
        const x=i*2.1;
        // The portal is square to the street. Its outer two bronze
        // returns reach back to the slightly skewed shop glazing.
        const back=Math.abs(i)===3?-.237:.168;
        beam(x-.076,x+.076,walk-.51,top-.17,back,.332,frame,metal);
        panel(x-.03,x+.03,high,top,.343,metal);
        if(i!==3)beam(x+1.028,x+1.072,high,top-.17,.164,.245,finish);
      }
      for(const y of [high,6.11,top-.53])beam(-6.3,6.3,y-.093,y,.166,.352,finish,metal);
      // Two pairs of tall bronze-framed doors. A stone pier carries
      // the number low enough to read when standing under the canopy.
      beam(-4.03,-2.56,walk-.53,beamLow,.135,.407,finish,metal);
      panel(-3.95,-2.64,sill+.135,sill+2.78,.417,frame);
      address(number,-3.295,sill+1.472,.619,.445);
      beam(-3.954,-2.632,sill+1.347,sill+1.38,.414,.466,metal);
      beam(-2.55,2.55,sill+2.705,sill+3.483,.178,.421,frame,metal);
      // Keep both inside corners of the final letter on distinct
      // vertices after quantisation at 180 units per metre.
      address(sign,0,sill+2.777,.598,.443);
      for(let i=-2;i<2;i++){
        const a=i*1.105,b=a+1.105;
        panel(a,b,sill-.3,sill+2.71,.386,k.uv('vestibule',.5+a/4.5,.5+b/4.5));
        const t=(i<0?-1:1)*1.105+(i%2===0?-.157:.157);
        beam(t-.021,t+.021,sill+.43,sill+2.22,.45,.505,metal);
        for(const y of [sill+.59,sill+2.05])beam(t-.011,t+.011,y,y+.046,.385,.472,finish);
        kickPlate(a,b);
        for(let j=1;j<=7;j++){
          const x=a+j*(b-a)/8;
          panel(x-.018,x+.018,sill+1.17,sill+1.225,.396,0xddd4c2);
        }
      }
      for(let i=-2;i<=2;i++){
        const x=1.105*i,b=i%2?.033:.077;
        beam(x-b,x+b,sill-.3,sill+2.75,.158,.434,finish,metal);
        panel(x-.016,x+.016,sill+.17,sill+2.69,.447,metal);
      }
      panel(-2.515,2.515,sill+2.73,sill+2.768,.438,metal);
    }
    coll.unshift(door,hood);
    // The walking pin is 2.1 metres in front of the door leaves.
    // Sample along the lip itself, including both sloping sidelights.
    for(let i=-6;i<6;i++){
      const a=5.6*i/6,b=5.6*(i+1)/6;
      const at=(u,d,v=0)=>p(u,d,grade(p(u,.45))+.078+v);
      k.face([at(a,.45,-.42),at(a,.45),at(b,.45),at(b,.45,-.42)],finish);
      k.face([at(a,.105),at(b,.105),at(b,.45),at(a,.45)],trim);
    }
    if(blue)for(const n of [-5.97,5.97]){
      const a=m+n,y=grade(p(n,.44));
      w.extrusion(a-.346,a+.346,y-.6,top-.17,-.05,.45,finish,trim);
      w.surface(a-.09,a+.09,y+.5,top-.81,.457,k.uv('liner'));
      deck.volume([plan(n-.346,0),plan(n+.346,0),plan(n+.346,.45),plan(n-.346,.45)],y-.6,top);
      k.detail(()=>{
        for(const dx of [-.145,.145])
          w.extrusion(a+dx-.026,a+dx+.026,y-.2,top-.58,.45,.516,trim);
      });
    }
    // Set the lintel into the outside face of the podium. Its posts
    // end inside the beam rather than on its exposed upper surface.
    w.extrusion(m-6.32,m+6.32,top-.54,top-.066,-.11,.49,finish,trim);
    w.surface(m-6.3,m+6.3,top-.46,top-.392,.497,k.uv('light'));
  }

  async function finish(landing){
    assert.ok(porch);
    assert.equal(Math.max(...coll.map(t=>t.h)),site.h);
    return {asset:await k.finish(),porch,coll,far,walls,landing};
  }
  return {...k,...deck,outline,grade,entrance,finish};
}
