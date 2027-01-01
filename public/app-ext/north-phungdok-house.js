import {boards,panes,stone,cedar} from './north-phungdok-paint.js';
import {eaves} from './north-phungdok-eaves.js';

const chalk=0xfffcf4,wood=0xc68869;
// The kitchen window faces the yard. The door is recessed between
// the two projections, with a column either side of its small gable.
function windowBay(k,x,z,j,w=1.56){
  k.front(x,1.531,z,w+.29,1.855,chalk);
  k.front(x,1.511,z+.022,w,1.536,0xffffff,panes[j]);
  k.box(x,.702,z+.037,w+.28,.092,.146,chalk);
  k.box(x,2.392,z+.042,w+.34,.124,.19,chalk);
  if(w>1.47){
    k.box(x,1.49,z+.056,.062,1.504,.061,0x744233);
    k.box(x,1.537,z+.041,w,.041,.04,0x674032);
  }
}
export function* house(k){
  yield* eaves(k);
  k.place(0,0,0,0);
  k.front(0,1.45,3.212,12.82,2.9,wood,boards);
  k.front(0,-.325,3.215,12.82,.73,0xebe6dc,stone);
  for(const j of [-1,1]){
    k.place(j*4.29,0,0,0);
    k.box(0,1.02,3.66,4.23,3.79,.912,wood,boards);
    k.front(0,-.429,4.127,4.24,.898,0xeee8dc,stone);
    k.box(0,.038,4.143,4.34,.119,.134,chalk);
    windowBay(k,0,4.141,j<0?0:1,1.711);
    for(const t of [-1,1]){
      k.box(2.094*t,1.456,4.113,.147,2.895,.154,chalk);
      k.box(2.094*t,2.742,4.103,.289,.166,.269,chalk);
    }
    yield;
    k.place(j*6.4,0,0,-j*90);
    k.front(0,1.424,.024,6.38,2.95,wood,boards);
    k.front(0,-.55,.032,6.39,1.114,0xfff7ec,stone);
    windowBay(k,j*.63,.058,2,1.34);
    yield;
  }
  k.place(0,0,0,180);
  k.front(0,1.424,3.204,12.8,2.93,0xdfae82,boards);
  k.front(0,-.45,3.209,12.8,.918,0xfff7ec,stone);
  for(const j of [-1,1])windowBay(k,j*3.84,3.23,j<0?2:1,1.42);
  k.front(.489,1.97,3.241,1.01,.74,chalk);
  k.front(.489,1.97,3.26,.84,.59,0xffffff,panes[0]);
  yield;
  k.place(0,0,0,0);
  k.box(-.84,1.169,3.248,1.553,2.357,.116,chalk);
  k.front(-.84,1.134,3.316,1.364,2.229,0xba988a,cedar);
  k.box(-.84,1.159,3.353,.052,2.263,.064,0x502f28);
  k.box(-.69,1.053,3.4,.043,.296,.098,0xd6ad78);
  windowBay(k,1.094,3.245,0,1.249);
  k.box(-.84,.026,3.914,2.732,.082,1.471,0xcebfaa);
  k.box(-.84,2.641,3.92,2.715,.231,1.464,chalk);
  for(const u of [-1.976,.296]){
    k.box(u,1.317,4.447,.194,2.529,.194,chalk);
    k.box(u,.221,4.447,.336,.33,.336,0xf2eee2);
    k.box(u,2.452,4.447,.303,.184,.309,chalk);
  }
  // Glazed porch lamp and the drain spouts at the far corners.
  k.box(-.84,2.466,3.829,.292,.117,.22,0xfeefc2);
  for(const j of [-1,1]){
    k.box(j*6.532,1.291,-3.017,.081,3.11,.092,0xa6acaa);
    k.box(j*6.532,2.69,-3.28,.093,.107,.766,0x919999);
    k.box(j*6.469,1.613,-3.017,.23,.082,.12,0x6b6d69);
  }
}
