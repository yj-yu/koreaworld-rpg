// Chongjin Youth Park. Metres east and south of the NW corner of
// the 1 km tile. Water outline from OpenStreetMap way 134112903.
// Three leafy islands estimated from the September 2023 view in
// NORTH_PHOTOS.md. The 40 m cover originally joined them to the lake.
const rims=[
  [
    308.3,324.4,336.8,353.7,349.3,387.8,370.5,386.3,438.9,446.9,433.2,458,
    433.2,471.4,435.5,479.9,441.4,488.3,451.7,493.1,456.6,501.2,459.7,501.6,
    469.2,495.2,473.6,494.5,483,490.5,491,494.7,567.9,562.5,571.3,570,
    572,580.2,569.1,583.6,567.7,600.1,567.2,605.8,559,611.3,495.1,636.3,
    462.1,644.5,452.5,646.3,435.3,645.3,412.3,630.7,405.3,623.7,361.5,560.4,
    357.3,558.7,328.4,567.3,312.3,566.7,285.9,555.7,273.4,542.6,263.5,504.1,
    218.9,452.8,176.6,391.9,172.9,384.4,173.4,371.5,178.4,361.4,184.8,353.2,
    223.2,332.5,230.3,332.4,233.8,328,238.3,324,239.8,319.4,256.3,306.4,
    273.9,304.7
  ],
  [
    234.5,333.2,251.1,346.3,256.4,365.8,252.1,391.2,271.4,410.8,272.3,428.8,
    255.3,436.8,234.5,436.3,210,400.4,197.9,396.6,187.7,385.8,188.6,376.8,
    197,365.8,209.3,347.2
  ],
  [
    284.8,460.8,302.3,465,319.7,478.7,331.1,505.6,341.2,535.6,324.1,543.6,
    297.6,521.1,283.4,503.7,259.3,476.7,271.3,460.1
  ],
  [
    452.3,544.2,463,544.7,474.8,556.9,474.7,569.7,465.7,581.4,453,584.6,
    441.2,578.8,435.9,568.9,438.4,558.1
  ]
];

const {min,max,sqrt,floor}=Math;
// Use a signed distance so the height field meets the water between
// survey points. An island contributes its dry side to the same field.
function edge(line,x,z){
  let best=Infinity,inside=false;
  for(let i=0,j=line.length-2;i<line.length;j=i,i+=2){
    const a=line[j],b=line[j+1],u=line[i]-a,v=line[i+1]-b;
    const dx=x-a,dz=z-b;
    if((z<b)!==(z<line[i+1]) && dx<dz*u/v)inside=!inside;
    const t=max(0,min(1,(dx*u+dz*v)/(u*u+v*v)));
    best=min(best,(dx-t*u)**2+(dz-t*v)**2);
  }
  return inside?-sqrt(best):sqrt(best);
}

// Round the bends rather than taking horses round hard corners. Work
// once on this tile. The sand, both rails and the grade share this loop.
export function circuit(park){
  if(park.ring)return park.ring;
  let points=park.course;
  for(let k=0;k<3;k++){
    const fine=[];
    for(let i=0;i<points.length;i+=2){
      const j=(i+2)%points.length,x=points[i],z=points[i+1],a=points[j],b=points[j+1];
      fine.push(.75*x+.25*a,.75*z+.25*b,.25*x+.75*a,.25*z+.75*b);
    }
    points=fine;
  }
  park.ring=points;
  return points;
}

export function lakebed(n,h,cover,wet,park){
  const {spans}=park;
  // The inlet is separate from the sea. Keep the old grade along
  // the beach road. On the park side remove the old raised water cells.
  const datum=1.5;
  for(let z=240;z<=710;z+=10){
    for(let x=110;x<=630;x+=10){
      const k=(z/10+2)*n+x/10+2;
      let d=edge(rims[0],x,z);
      if(d>52)continue;
      for(let i=1;i<rims.length;i++)d=max(d,-edge(rims[i],x,z));
      if(d<0){
        wet[k]=datum;
        h[k]=max(.3,datum+.145*d);
        cover[k]=3;
        continue;
      }
      const bank=min(2.8,datum+.145*d);
      const a=min(1,max(0,(d-14)/26));
      if(cover[k]===3 || d<=14){
        cover[k]=2;
        h[k]=bank;
      }else h[k]=bank+(max(2.1,h[k])-bank)*a*a*(3-2*a);
      wet[k]=0;
    }
  }
  // Retain the water cells. On dry land the loop rises a little over
  // a metre from the sea wall to the older, higher northern entrance.
  const loop=circuit(park);
  for(let z=210;z<=680;z+=10){
    for(let x=130;x<=610;x+=10){
      const k=(z/10+2)*n+x/10+2;
      if(cover[k]===3)continue;
      const v=Math.abs(edge(loop,x,z));
      if(v>22)continue;
      const b=max(0,min(1,(v-11)/11)),a=max(0,min(1,(412-z)/116));
      const target=2.8+a*a*(3-2*a)*1.2;
      h[k]=target+(h[k]-target)*b*b*(3-2*b);
      if(v<10)cover[k]=2;
    }
  }
  // Level the dry corners beside each landing. A single low
  // shoreline vertex otherwise leaves a high step off the last slab.
  for(const [x,z,angle,a,b]of spans){
    const t=angle*Math.PI/180;
    for(const u of [a,b]){
      const i=floor((x+u*Math.cos(t))/10)+2,j=floor((z+u*Math.sin(t))/10)+2;
      for(const k of [j*n+i,j*n+i+1,(j+1)*n+i,(j+1)*n+i+1])
        if(cover[k]!==3)h[k]=2.8;
    }
  }
}
