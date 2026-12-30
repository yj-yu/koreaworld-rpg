// Caretaker's windows overlook the yard. A porch on the opposite wall
// faces the lane. Its two windows are offset from the recessed door.
import {roof,both,stone,milk,cream,trim} from './north-sepho-roofs.js';

export function house(m,q,bottom){
  const {block,pane,hit}=m,{width:w,depth:d}=q;
  const v=d/2,room=q.i===1?0xe9b293:cream,post=0xf3e5c8,glass=0x496672;
  block(0,bottom,0,w,3.237-bottom,d,room);
  block(0,bottom-.019,0,w+.111,.427-bottom,d+.124,stone);
  block(0,2.83,0,w+.116,.356,d+.114,trim);
  block(0,3.145,0,w+.347,.136,d+.369,0x70483c);
  roof(m,0,0,w+1.153,d+1.328,3.317,5.745,3.68,q.i===2?0x3f7880:0x4c8791);
  for(const s of both){
    block(s*(w/2-.236),.4,v,.494,2.54,.193,post);
    block(s*(w/2-.236),.4,-v,.494,2.54,.193,post);
    for(const b of both){
      pane(s*(w/2+.068),1.033,b*1.978,1.846,1.454,glass,0,-s);
      block(s*(w/2+.078),.928,b*1.978,.236,.106,2.051,trim);
      for(const u of [3.347,6.185]){
        block(s*u,.978,v*b,2.27,1.741,.251,trim);
        pane(s*u,1.108,(v+.156)*b,1.998,1.413,glass,b);
      }
    }
    block(0,.331,s*(v+.087),2.006,2.347,.201,0x824d38);
    for(const b of both)pane(.433*b,1.249,s*(v+.219),.673,1.268,glass,s);
  }
  hit(0,0,w,d,5.7);
  block(0,-.421,-v-.707,3.092,.676,1.452,stone);
  block(0,-.29,-v-1.557,3.094,.411,.299,0xa8a5a0);
  block(0,2.643,-v-.776,3.584,.207,1.853,milk);
  for(const s of both){
    block(1.339*s,.186,-v-1.163,.203,2.47,.211,post);
    hit(1.339*s,-v-1.163,.222,.225,2.87);
  }
  block(5.593,3.774,.879,.637,2.663,.635,0xaf6853);
  block(5.593,6.389,.879,.776,.156,.756,0x7d554a);
}
