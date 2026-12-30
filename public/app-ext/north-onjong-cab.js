// High bonnet and paired round lamps. Narrow wipers sit on top
// of the split, raked windscreen. Leave the badge panel plain.
import {sides} from './north-onjong-plots.js';
import {rod} from './north-moorings.js';

const leaf=0x68734d,edge=0x85895f,moss=0x536143,seam=0x424e3b;
const oil=0x252d2f,steel=0xa8abaa,glass=0x426078,silver=0x748ea1;

function light(k,x,y,z){
  const rim=(i,r,v)=>[x+Math.sin(Math.PI*i/6)*r,y+Math.cos(Math.PI*i/6)*r,z+v];
  for(let i=0;i<12;i++){
    k.face(rim(i,.121,.002),rim(i+1,.121,.002),rim(i+1,.101,.033),
      rim(i,.101,.033),steel);
    k.face(rim(i,.101,.033),rim(i+1,.101,.033),[x,y,z+.058],null,
      i<3||i>9?0xfff1c4:0xcfcbb1);
  }
}

function visor(k,s){
  const X=.878*s;
  k.face([X,1.817,2.132],[0,1.817,2.132],[0,2.606,1.963],[X,2.606,1.963],glass,null,.61);
  k.face([X,2.38,2.026],[0,2.309,2.041],[0,2.587,1.981],[X,2.587,1.981],silver);
  rod(k,[X,1.819,2.124],[X,2.643,1.963],.047,edge);
  rod(k,[.726*s,1.859,2.147],[.32*s,2.007,2.123],.017,oil);
  rod(k,[.51*s,1.932,2.123],[.173*s,2.178,2.092],.014,oil);
  const p=[s*.988,2.344,1.828],q=[1.245*s,2.313,1.906];
  rod(k,p,q,.024,oil);
  rod(k,[s*.984,1.837,1.867],q,.018,oil);
  k.box(s*1.245,2.21,1.924,.175,.34,.094,oil);
  k.box(s*1.245,2.21,1.866,.149,.302,.024,steel);
}

export function* cab(k){
  k.box(0,1.293,1.396,1.989,.986,1.424,leaf);
  k.box(0,2.174,1.378,1.933,.77,1.087,glass);
  k.box(0,2.175,.809,2.034,.824,.204,moss);
  k.box(0,2.616,1.417,2.138,.118,1.518,edge);
  k.box(0,2.702,1.379,1.933,.092,1.324,leaf);
  rod(k,[0,1.792,2.153],[0,2.617,1.966],.025,oil);
  k.box(0,1.298,2.78,1.487,.943,1.489,leaf);
  k.box(0,1.751,2.762,1.581,.126,1.571,edge);
  k.box(0,.997,3.401,2.229,.491,.221,moss);
  k.box(0,1.32,3.53,1.285,.652,.079,oil);
  for(let j=0;j<7;j++)k.box(0,1.067+.084*j,3.587,1.271,.031,.052,0x758073);
  for(const s of sides){
    visor(k,s);
    k.box(s*.787,1.082,3.506,.664,.389,.127,oil);
    light(k,s*.658,1.075,3.575);light(k,s*.93,1.075,3.575);
    k.box(s*1.021,1.295,3.509,.152,.082,.059,0xe7a134);
    k.box(s*.977,1.389,1.287,.093,.797,1.021,moss);
    k.box(s*.994,2.159,1.394,.04,.824,.068,leaf);
    k.box(s*1.04,1.64,1.123,.047,.047,.181,steel);
    k.box(s*1.03,.689,1.158,.324,.089,.788,seam);
    k.box(s*.796,1.228,2.538,.646,.103,1.39,moss);
    rod(k,[s*1.118,1.238,3.173],[s*1.118,.864,3.45],.053,moss);
    yield;
  }
}
