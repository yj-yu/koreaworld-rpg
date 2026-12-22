// Tower Palace I and II. The street slab retains the original shop
// arrangement and terrain. The tower follows the same local axes.
import assert from 'node:assert/strict';
import { officeKit } from './teheran-office.mjs';
import { shopfront,soffit } from './yeouido-facades.mjs';
import { palaceGlass } from './dogok-glass.mjs';
import { dogokPlans } from './dogok-plans.mjs';
import { elevation,parapets } from './dogok-facades.mjs';
import { crown } from './dogok-crown.mjs';

const { round,min,max,cos,sin }=Math;
const fixed=n=>+n.toFixed(2);
const steel=0x536773,bronze=0x9f876f,pale=0xe1d7c0,slate=0x617883;

export function dogokPodium(kit,site,base,coll){
  const {x,z,ry,ground,phase,wing,entrance:[index,offset]}=site;
  const c=cos(ry),s=sin(ry),datum=ground(x,z);
  const world=([u,,v])=>[x+c*u+s*v,z+c*v-s*u];
  const relative=p=>ground(...world(p))-datum;
  const shop=shopfront(kit,site,base);
  const sides=kit.sides(shop.pts);
  const door=sides[index];
  const width=6.41;
  assert.ok(offset>width&&offset+width<door.length);
  const point=u=>{
    const [a,,b]=door.p(offset+u,0,.071);
    return [a,b];
  };
  const porch=[...world(door.p(offset,0,1.77)).map(fixed),6.81];
  const y=fixed(ground(...porch)-datum);
  assert.ok(y+4.45<base);
  coll.push(shop,...kit.entry(point(-width),point(width),y,base));

  for(const [i,w] of sides.entries()){
    const {length:l,extrusion:rib,surface,p}=w;
    const stone=phase===2?0xd0c7b1:0xb69c87;
    const arc=wing==='F'&&i>=2&&i<=13 || site.arc && i>=site.arc[0] && i<=site.arc[1];
    if(l<1.66&&!arc){
      surface(0,l,min(relative(p(0,0)),relative(p(l,0)))-.4,base,.105,stone);
      continue;
    }
    const n=max(1,round(l/3.27)),pitch=l/n;
    const head=arc?6.88:min(base-1.5,max(4.81,relative(p(l/2,0))+4.18));
    // Subdivide at every window mullion so that the stone jambs follow
    // the grade, even at the high end of D and the curved end of F.
    for(let j=0;j<n;j++){
      const a=pitch*j,b=pitch*(j+1);
      if(i===index&&Math.abs((a+b)/2-offset)<width)continue;
      const foot=min(relative(p(a,0)),relative(p(b,0)));
      const size=min(j===0?.43:.206,pitch*.24);
      rib(a,a+size,foot-.35,base-.19,.061,.24,stone,pale,steel);
      if(b-a>1.18){
        surface(a+size,b,foot-.26,foot+.27,.084,steel);
        surface(a+size,b,head-.53,head-.46,.14,kit.uv('liner'));
      }
    }
    // One continuous band per storey. The uprights close its returns.
    function clerestory(a,b){
      if(b-a<.16)return;
      const bays=max(1,round((b-a)/3.27));
      for(let t=head;t<base-.93;t+=arc?3.23:3.61){
        surface(a,b,t-.16,t+.28,.293,stone);
        w.cap(a,b,t+.28,.058,.293,pale);
        w.cap(a,b,t-.16,.293,.058,steel);
        surface(a,b,t-.25,t-.16,.154,slate);
        const h=min(base-.49,t+3.12);
        if(h<=t+.48)continue;
        for(let j=0;j<bays;j+=6){
          const step=min(6,bays-j);
          surface(a+(b-a)*j/bays,a+(b-a)*(j+step)/bays,t+.29,h,.089,
            kit.uv('lobby',0,step/6,.44,.032));
        }
      }
    }
    if(i===index){
      clerestory(0,offset-width);
      clerestory(offset+width,l);
    }else clerestory(0,l);
    rib(0,l,base-.47,base,.076,.32,stone,pale,steel);
  }
  // Continuous architrave, recessed lift entrance and paired brass piers.
  const front=kit.strip(point(-width),point(width)),l=front.length;
  for(const u of [0,l]){
    front.extrusion(u-.19,u+.19,y-.29,base,-.06,.53,bronze,pale);
    for(let k=1;k<8;k++){
      const at=y+(base-y)*k/8;
      front.surface(u-.19,u+.19,at,at+.036,.55,pale);
    }
  }
  front.extrusion(0,l,base-.67,base-.19,.08,.51,steel,pale);
  front.surface(.09,l-.09,base-.61,base-.54,.53,kit.uv('liner'));
  return porch;
}

export async function palaceTower(site){
  const kit=officeKit(site,palaceGlass(site.wing));
  const {tiers,far,roof,base}=dogokPlans(site);
  const coll=[],walls=far.map(()=>-14);
  const porch=dogokPodium(kit,site,base,coll);
  const two=site.phase===2;
  for(const [level,tier] of tiers.entries()){
    const {plan,low,high}=tier;
    soffit(kit,plan,low,pale);
    kit.roof(plan,high,two?0x718f82:0x879891);
    for(const [i,w] of kit.sides(plan).entries())elevation(kit,w,site,tier,i,level);
    coll.push({pts:plan,h:high,low});
    parapets(kit,coll,plan,high,site.phase);
  }
  crown(kit,site,coll,roof,far);
  walls.push(0);
  return {asset:await kit.finish(),coll,far,walls,porch};
}
