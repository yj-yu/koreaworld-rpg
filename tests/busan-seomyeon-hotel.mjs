import assert from 'node:assert/strict';
import {checkHighrise} from './helpers/regional-highrise.mjs';

await checkHighrise({
  id:'busan-seomyeon-hotel',x:183359,z:267373,top:172.8,dem:51.99,
  replaced:[[183359,267363]],
  inspect(m){
    assert.equal(m.coll[0].pts.length,12);
    assert.equal(m.coll[0].h,159.42);
    assert.equal(m.coll.filter(c=>c.h===169.74).length,2);
  },
  walk(blocked){
    for(let d=-61;d<-45;d+=.5){
      assert.ok(!blocked(-45,d,4.6)&&!blocked(-45,d,7.6),'hotel driveway');
    }
    assert.ok(blocked(-45,-42,4)&&blocked(-45,-50,10),'lobby and canopy');
    assert.ok(!blocked(-45,-50,12)&&blocked(-51.66,-56.6,4),'outer pier and canopy roof');
    assert.ok(blocked(-65,-46,3.91)&&blocked(-25,-46,2.31),'plinths follow the slope');
    assert.ok(!blocked(36,-77,1)&&blocked(36,-72,1),'department store door');
    for(const [x,y] of [[19.5,.32],[56.32,-1.26]]){
      assert.ok(!blocked(x,-77,y+2)&&blocked(x,-77,y+6.8),'arched shop awning');
      assert.ok(!blocked(x,-81,y+6)&&blocked(x+7,x<30 ? -79.52 : -79.91,y+2),'end post');
    }
    assert.ok(!blocked(101,56,-3)&&blocked(97,56,-3),'glass corner');
    assert.ok(blocked(-64,71,9)&&!blocked(-64,78,3),'garage and rear street');
    assert.ok(!blocked(-30,-16,123)&&blocked(-17,-21,123),'recess in the middle');
  },
  visit({raycast,blocked}){
    for(const a of [-53,-10]){
      const roof=179-raycast(a,-31,179);
      assert.ok(roof>=172.16&&roof<172.83);
      assert.ok(blocked(a,-31,170)&&!blocked(a,-31,173));
    }
    const back=raycast(-94,28,9,[0,0,1]);
    assert.ok(back>7&&back<7.9,'garage return facing the side street '+back);
    const fascia=raycast(-42,31.6,19.63,[0,0,1]);
    assert.ok(fascia>2.9&&fascia<3.8,'garage fascia '+fascia);
    const cover=18-raycast(-45,-51,18);
    assert.ok(cover>11.08&&cover<11.6);
    const door=raycast(-45,-61,4.57,[0,0,1]);
    assert.ok(door>16.1&&door<17.7);
    for(const [x,y] of [[19.5,.32],[56.32,-1.26]]){
      const h=15-raycast(x,x<30 ? -76.55 : -76.94,15);
      assert.ok(h-y>7.69&&h-y<7.96,'glazed shop canopy');
    }
    const pool=44-raycast(-48,12,44);
    assert.ok(pool>32.5&&pool<32.8);
    const shade=raycast(38,-83,49,[0,0,1]);
    const bay=raycast(38,-83,14,[0,0,1]);
    assert.ok(bay-shade>2.7&&bay-shade<4.2,'projecting metal screen '+[bay,shade]);
  },
});
console.log('[PASS] Seomyeon, twin hotel wings, lobby driveway, shop and garage, pool deck and night lights');
