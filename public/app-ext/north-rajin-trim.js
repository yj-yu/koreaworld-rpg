// White fanlight ribs, scalloped cornice, painted shop names and
// two recessed door pairs. The sashes open into the rooms.
import {arches,glazed,windows,piers,portals} from './north-rajin-form.js';
import {shop,salon,glass,bulb,lamp} from './north-rajin-paint.js';

const {cos,sin,PI}=Math;
const ivory=0xf5f6ea,pine=0x175760,alum=0xdce8dd,cream=0xf2dfa9;
const silver=0xa9b7b1,iron=0x39474e,foam=0x83f0e1,sea=0x299694;

function ribbon(k,u,y,z,w,h,t,left,right,n,col){
  const p=(i,s)=>{
    const a=left+(right-left)*i/n;
    return [u+(w+t*s)*cos(a),y+(h+t*s)*sin(a),z];
  };
  for(let i=0;i<n;i++)
    k.face(p(i+1,0),p(i,0),p(i,1),p(i+1,1),col);
}

export function* trim(k,block){
  const {front,box}=k;
  // Three arched fanlights. The small scrolls sit on the transom.
  for(const x of arches){
    ribbon(k,x,3.654,4.811,1.134,1.16,.147,0,PI,24,ivory);
    ribbon(k,x,3.654,4.838,1.098,1.123,.047,0,PI,24,pine);
    for(const d of [-1,1]){
      box(x+d*1.2,2.189,4.7,.146,2.942,.161,ivory);
      box(x+d*1.204,3.65,4.782,.214,.154,.241,alum);
      box(x+d*1.205,3.542,4.78,.17,.058,.239,pine);
      ribbon(k,x+d*.27,4.026,4.74,.162,.171,.044,-.88*PI,1.01*PI,12,ivory);
      ribbon(k,x+d*.54,4.099,4.739,.106,.113,.038,-PI,0,8,ivory);
    }
    ribbon(k,x,4.059,4.743,.084,.167,.055,0,PI*2,12,ivory);
    box(x,4.261,4.722,.039,.192,.048,alum);
    box(x,3.785,4.714,1.178,.054,.046,ivory);
    box(x,3.637,4.735,2.408,.153,.133,cream);
  }
  for(const x of [...arches,...glazed,...windows,22.005]){
    if(x===portals[1])continue;
    const arch=arches.includes(x),tall=glazed.includes(x);
    const w=arch?2.53:x>21?2.07:2.695;
    const top=arch?3.653:tall?3.807:x>21?2.92:3.127;
    const bottom=arch?.744:tall?.859:x>21?.954:.994;
    front(x,top-.457,4.646,w-.227,.67,0xb4c9c7,glass);
    box(x,top-.837,4.67,w,.127,.19,alum);
    for(const d of [-1,1]){
      box(x+d*(w/2-.037),(top+bottom)/2,4.606,.106,top-bottom,.204,ivory);
      box(x+d*w*.221,(bottom+top-.843)/2,4.589,.078,top-bottom-.843,.158,silver);
      box(x+d*.39,top-.432,4.754,.061,.724,.052,ivory);
    }
    box(x,bottom+.019,4.651,w,.069,.178,silver);
    box(x,bottom-.117,4.828,w+.156,.043,.124,sea);
  }
  for(const x of piers){
    block(x,4.798,x< -4?.507:.456,.58,5.12);
    box(x,.605,4.893,x< -4?.53:.446,.071,.32,foam);
    box(x,x< -4?3.027:2.814,5.059,.045,x< -4?4.765:4.301,.03,0x47c9bc);
  }
  yield;
  // The central crown has four downward arcs and upright tips.
  for(let j=0;j<4;j++){
    const x=-11.862+j*1.651;
    ribbon(k,x,6.047,4.799,.761,.469,.094,PI,2*PI,16,ivory);
    box(x-.824,6.061,4.797,.104,.275,.126,ivory);
  }
  box(-6.079,6.061,4.797,.104,.275,.126,ivory);
  for(const [x,y,w,h,mark]of [[-9.41,4.359,5.199,.842,shop],[7.293,4.232,4.291,.891,salon]]){
    box(x,y,4.836,w+.18,h+.143,.192,pine);
    front(x,y,4.941,w+.064,h+.06,0xffffff,mark);
    box(x,y+.536,4.986,w+.376,.067,.531,alum);
    for(const d of [-1,1]){
      const u=x+d*w*.343;
      box(u,y+.418,5.039,.602,.043,.162,ivory,bulb);
    }
  }
  for(const x of portals){
    // Narrow folded leaves stand to the sides of an open passage.
    for(const s of [-1,1]){
      const u=x+s*(x<0?1.036:1.238);
      for(const v of [3.651,4.461])box(u,1.246,v,.131,2.329,.093,iron);
      for(const t of [.143,.792,2.367])box(u,t,4.053,.101,.121,.891,alum);
      box(u,.465,4.064,.092,.542,.739,sea);
      box(u-s*.091,1.117,3.767,.041,.406,.048,cream);
      block(u,4.064,.173,.89,2.423);
    }
    box(x,2.52,4.553,2.217,.138,.27,pine);
    box(x,2.875,4.84,1.206,.113,.283,iron);
    box(x,2.847,4.988,1.094,.089,.046,ivory,lamp);
    box(x,.117,4.573,2.197,.059,.345,silver);
    if(x<0)ribbon(k,x,2.456,4.718,.972,.544,.114,0,PI,18,ivory);
  }
}
