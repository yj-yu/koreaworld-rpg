import assert from 'node:assert/strict';
import {checkHighrise} from './helpers/regional-highrise.mjs';

const west='cheongju-gwell-city',east='cheongju-gwell-cinema',store='cheongju-bokdae-store';
const near=(a,b,label,tol=.062)=>assert.ok(Math.abs(a-b)<tol,label+' actual '+a+' expected '+b);
const spans=[
  [16.03,-73.25,0,1,17,4.24,9.48],
  [30.43,-23.55,1,0,36,4.94,9.89],
  [29.92,56.04,1,0,37,4.94,9.89],
];
function circulation(blocked){
  // Test the three crossings, including the Daenong-ro centre lines.
  for(const [x,z,dx,dz,n,low,h] of spans){
    for(let i=0;i<=2*n;i++){
      const a=x+i*.5*dx,d=z+i*.5*dz;
      assert.ok(!blocked(a,d,3.8),'blocked below link at '+[a,d]);
      assert.ok(blocked(a,d,low+.49)&&blocked(a,d,h-.31),'missing link at '+[a,d]);
      assert.ok(!blocked(a,d,h+.23),'roof at '+[a,d]);
    }
  }
  for(let x=32;x<=65;x+=3){
    for(let z=-32;z<=66;z++)assert.ok(!blocked(x,z,.47),'street closed at '+[x,z]);
  }
  for(let x=-16;x<=27;x+=2){
    for(let z=-71;z<=-57;z++)assert.ok(!blocked(x,z,1.37),'north lane at '+[x,z]);
  }
  for(const [x,z,dx,dz] of [[16,-79,0,1],[16,-54,0,1],[27,-23.55,1,0],
    [25,56.04,1,0],[69,-23.55,1,0],[69,56.04,1,0]]){
    for(let i=0;i<21;i++)assert.ok(blocked(x+.13*i*dx,z+.13*i*dz,6.72),'landing seam '+[x,z,i]);
  }
  assert.ok(blocked(17.91,16.3,-.14),'basin');
  assert.ok(!blocked(25.86,16.3,.12),'walkway beside basin');
  assert.ok(!blocked(0,16.3,.54)&&blocked(-8,16.3,.54),'ground arcade');
  assert.ok(!blocked(25.41,16.3,8.63),'open court');
}

await checkHighrise({
  id:west,x:39600,z:102411,dem:64.2,top:72.5,replaced:[[39593,102428]],
  neighbours:[east,store],
  inspect(m,far){
    assert.ok(m.walkSlope);
    assert.equal(m.plat.filter(p=>p.slope.length===6).length,2);
    assert.equal(m.coll.filter(p=>p.low===4.94&&p.h===9.89).length,2);
    assert.equal(m.coll.filter(p=>p.low===4.24&&p.h===9.48).length,1);
    assert.equal(far.filter(p=>[4.94,4.24].includes(p[2])).length,3);
  },
  walk:circulation,
  visit({blocked,raycast,platformAt}){
    circulation(blocked);
    for(const [x,z,dx,dz,n,low,h] of spans){
      for(let i=0;i<n;i+=2){
        const a=x+i*dx,d=z+i*dz;
        near(raycast(a,d,0,[0,1,0]),low,'soffit');
        near(17-raycast(a,d,17),h,'bridge roof');
      }
    }
    for(let x=2;x<26;x+=.25){
      const h=platformAt(x,5,0);
      near(h,.099-.031*x,'grade');
      near(1.6-raycast(x,5,1.6),h,'paving',.077);
      assert.ok(!blocked(x,5,h+.47));
    }
    near(12-raycast(17.91,16.3,12),-.023,'pool');
    near(26-raycast(16,49.26,26),22.93,'round attic');
    for(const p of [4,9]){
      const h=p===4?4.81:9.43;
      near(platformAt(-4.43,17,h),h,'balcony');
      near(h+1-raycast(-4.43,17,h+1),h,'balcony slab');
    }
    // Sample every tread across the centre and two offset walking lines.
    for(const q of [[15.665,-8.311,12.862,-6.976],[5.33,35.28,7.527,37.347]]){
      const [x,z,u,v]=q,w=Math.hypot(u-x,v-z),dx=-(v-z)/w,dz=(u-x)/w;
      const X=(x+u)/2-11.16*dx,Z=(z+v)/2-11.16*dz;
      const y=.094+.001*Z-.031*X;
      for(const offset of [-.61,0,.61])for(let i=0;i<31;i++){
        const a=X+dx*(i+.5)*.36+dz*offset,d=Z+dz*(i+.5)*.36-dx*offset;
        const h=y+(i+1)*(4.81-y)/31;
        near(platformAt(a,d,h-.14),h,'tread '+i,.009);
        near(h+.56-raycast(a,d,h+.56),h,'step '+i,.009);
        assert.ok(!blocked(a,d,h+.43),'stair at '+[i,a,d]);
      }
      for(let i=0;i<5;i++){
        const a=(x+u)/2+.18*i*dx,d=(z+v)/2+.18*i*dz;
        near(platformAt(a,d,4.77),4.81,'top landing');
        assert.ok(!blocked(a,d,5.26),'balcony access');
      }
    }
  },
});

await checkHighrise({
  id:east,x:39696,z:102427,dem:61.22,top:25.5,replaced:[[39703,102427]],neighbours:[west],
  inspect(m){
    assert.ok(m.coll.some(p=>p.h===25.5));
    assert.equal(m.coll.filter(p=>p.h===6.84).length,3);
  },
  walk(blocked){
    assert.ok(!blocked(-28,2.7,1.63)&&blocked(-25,2.7,1.63),'entry doors');
    assert.ok(blocked(-27.7,7.16,1.61),'centre post');
    assert.ok(!blocked(26.2,26,-1.04)&&blocked(24,26,-1.04),'loading side');
  },
  visit({raycast}){
    near(35-raycast(-3.5,-1,35),25.5,'skylight');
    near(35-raycast(-16,34,35),23.64,'tiles');
    for(const x of [-16,1])for(let i=0;i<5;i++){
      const h=35-raycast(x,-63.17+4.01*i,35);
      assert.ok(h>24.13&&h<24.51,'solar panel '+[x,i,h]);
    }
    near(1.64+raycast(-27.71,2.77,1.64,[0,1,0]),5.05,'inner canopy');
    near(5.65+raycast(-29.07,2.77,5.65,[0,1,0]),6.26,'main canopy');
    const distance=y=>raycast(-37,-5.41,y,[1,0,0]);
    assert.ok(distance(18.9)+.65<distance(14.1),'display case projects from stone');
    assert.ok(distance(10.39)+.38<distance(14.1),'gallery glazing');
  },
});
console.log('[PASS] Cheongju mall, three crossings, court, balcony stairs, display wall and cinema roof');
