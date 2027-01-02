// The side entrance at Nammin and neighbouring flats informed the shallow
// hood, vertical panes, stepped kerb and lime finish. The rear is inferred.
import {rough,brick,paint,rib,weave} from './north-musu-grain.js';
import {rod} from './north-moorings.js';

const {cos,sin}=Math;
const lime=0xdad6c6,lead=0x46504c,sash=0x99afa2,grey=0x858883;

function pane(k,x,dim){
  const dark=dim?0x28322e:0x405251,light=dim?0x868f80:0xb3bdae;
  k.box(x,1.68,.034,1.443,1.539,.041,lead,paint);
  for(const i of [-1,0,1]){
    const a=x+i*.441;
    k.front(a,1.62,.058,.411,1.392,dark,paint,.43);
    for(const side of [-1,1]){
      const w=.081+.015*cos(17*x+side*3+i);
      k.front(a+side*.162,1.516,.062,w,1.02,dim?0x4a5145:0x838e82,weave,.67);
    }
    k.front(a-.161,2.268,.066,.049,.248,dim?0x45524d:0x627471);
    k.front(a,2.255,.068,.407,.029,light);
    if(i<1)k.box(a+.219,1.697,.074,.04,1.481,.044,light);
  }
  for(const d of [-1,1])k.box(x+.684*d,1.688,.071,.063,1.543,.063,light,paint);
  for(const y of [.957,2.042,2.417])k.box(x,y,.077,1.344,.051,.054,light,paint);
  k.box(x,.882,.064,1.545,.113,.214,dim?0x7a7969:0xc2bfaf,rough);
  k.front(x,.794,.055,1.457,.066,0x797264);
  if(!dim){
    k.box(x,2.533,.04,1.52,.128,.12,lime,rough);
    for(const v of [-.599,.574])k.front(x+v,.728,.059,.027,.166,0x918574,paint);
  }
}

function entry(k,block){
  const x=-4.493;
  // The inward opening rear leaf stays closed.
  k.box(x,1.426,.019,1.318,2.392,.098,0x4c514b);
  for(const i of [-1,1]){
    const a=x+.278*i;
    k.box(a,1.415,.081,.535,2.181,.053,sash,paint);
    k.front(a,.805,.111,.463,.832,0x84978a,rib,.79);
    k.front(a,1.786,.111,.458,1.044,0x283c3b,paint,.53);
    k.front(a,1.774,.112,.377,.966,0x4a5c57,weave,.68);
    k.box(a,2.006,.128,.49,.042,.041,sash);
    for(const y of [.603,1.995])k.box(x+i*.549,y,.145,.031,.094,.046,0x4b4738);
    k.box(x+.604*i,1.379,.103,.081,2.377,.118,lime,paint);
  }
  k.box(x,1.318,.134,.026,2.04,.047,grey);
  for(const h of [1.043,1.199])k.box(x-.103,h,.15,.031,.031,.098,lead);
  k.box(x-.103,1.12,.202,.031,.186,.028,0x787165);
  k.box(x,2.548,.101,1.319,.112,.137,lime,rough);
  k.box(x,2.724,.539,1.683,.173,1.158,0xb8b5a7,rough);
  k.box(x,2.81,.544,1.697,.023,1.17,0x847d6e);
  k.box(x,2.636,.426,.332,.064,.194,0x546259,paint);
  k.box(x,2.599,.426,.261,.047,.139,0xccc6a7);
  let b=block(x,.539,.844,.584,2.822);
  b.low=b.top-.186;b.walkableRoof=true;
  for(let i=0;i<2;i++){
    const d=i?.507:.86;
    k.box(x,.068+i*.133,d/2-.021,1.511,.137,d,0x939285,rough);
    k.box(x,.131+i*.133,d-.049,1.532,.027,.103,0xc4c0ad,brick);
    block(x,d/2-.021,.765,d/2,.145+i*.133).walkableRoof=true;
  }
}

export function* rear(k,block){
  // Tie the thin tiled return into the existing wall. Keep the upper
  // windows, edge and roof of the building in their surveyed positions.
  k.box(-.132,1.54,-.053,10.286,3.08,.131,lime,rough);
  k.box(-.132,.431,-.024,10.293,.823,.094,0xa6a393,brick);
  k.box(-.132,3.019,.027,10.34,.108,.167,0xd2cfc4,paint);
  k.front(-.132,2.924,.019,10.279,.074,0x958e7d,rough);
  for(let i=0;i<31;i++){
    const x=-5.11+i*.332;
    k.front(x,.273,.027,.327,.548,i%3?0x9b998b:0x85887e,rough,.71);
    const h=.091+.316*(1+cos(13*i))/2;
    k.front(x,.542+h/2,.028,.32,h,0xaca490,paint);
    if(i%8===0)yield;
  }
  block(-.132,.004,5.131,.053,3.082);
  entry(k,block);
  yield;
  for(const x of [-2.76,-.807,3.091]){
    pane(k,x,x>0);
    const ledge=block(x,.073,.74,.085,2.49);
    ledge.low=ledge.top-1.714;
    yield;
  }
  // Short wall vents terminate under the sill. Capped enamel pipe.
  for(const x of [-3.062,-.485]){
    k.front(x,.386,.036,.496,.202,0x433e38);
    for(let i=0;i<5;i++)k.box(x,.306+.039*i,.048,.473,.02,.036,0x79776a);
  }
  const x=-3.642;
  k.barrel(x,.124,[[.159,.062,0x567570],[.398,.057,0x738985],[2.906,.057]],12);
  for(const h of [.281,1.342,2.761]){
    k.box(x,h,.059,.178,.049,.084,0x483e37);
    k.barrel(x,.124,[[h,.062,0x4a5652],[h+.043,.062]],13);
  }
  rod(k,[x,.208,.124],[x,.053,.287],.048,lead);
  block(x,.133,.081,.133,2.935);
}
