// In-repo coordinates from rail-data.js with rail-points.js offsets, market-data.js,
// and heroLandmarks in world-static.json. All jobs and costs are fictional.
export function expand(book){
  // Hubs are existing game markers, not post offices. Station coordinates
  // include the entrance offsets from rail-points.js. The two Jeju markers
  // are from world-static.json. Ganghwa is market-data.js market 92.
  const hubs=[
    ['ganghwa',37.74226,126.49193,'인천 강화풍물시장','Ganghwa Market','화문석','woven mat','gm'],
    ['gm',37.41664,126.884327,'경기 광명','Gwangmyeong','광산 풍경 사진','mine photograph','asan'],
    ['asan',36.793853,127.104541,'충남 천안아산','Cheonan Asan','배 한 상자','box of pears','jochi'],
    ['jochi',36.601311,127.296365,'세종 조치원','Jochiwon','복숭아 그림엽서','peach postcard','dae'],
    ['gongju',36.332248,127.096913,'충남 공주','Gongju','밤 과자','chestnut cakes','ik'],
    ['gangneung',37.764103,128.89937,'강원 강릉','Gangneung','바닷가 소리 녹음','seashore recording','wonju'],
    ['wonju',37.315841,127.9219,'강원 원주','Wonju','한지 연','paper kite','jc'],
    ['jc',37.128034,128.205353,'충북 제천','Jecheon','약초 향주머니','herb sachet','osong'],
    ['osong',36.619844,127.327815,'충북 오송','Osong','분실 승차권 수첩','lost ticket book','dae'],
    ['andong',36.574595,128.675113,'경북 안동','Andong','탈춤 대본','mask dance script','daegu'],
    ['daegu',35.879793,128.62851,'대구 동대구역','Dongdaegu','옷감 견본','fabric swatches','jinju'],
    ['gj',35.797959,129.138747,'경북 신경주','Singyeongju','돌탑 탁본 사본','pagoda print','ulsan'],
    ['ulsan',35.551136,129.138141,'울산','Ulsan','고래 그림책','whale picture book','busan'],
    ['busan',35.115271,129.041193,'부산역','Busan','등대 일지','lighthouse diary','jinju'],
    ['jinju',35.150873,128.117864,'경남 진주','Jinju','유등 도안','lantern design','sc'],
    ['sc',34.945908,127.502707,'전남 순천','Suncheon','갈대밭 스케치','reed bed sketch','gw'],
    ['jeju',33.519528,126.535039,'제주항','Jeju Port','물질 일기','diver’s diary','mok'],
    ['sgp',33.248842,126.56402,'서귀포 매일올레시장','Seogwipo Maeil Olle Market','감귤 꾸러미','tangerine parcel','jeju']
  ];
  // Fictional budget and clock used only by this challenge. Legs may
  // include transfers; they do not advertise scheduled direct services.
  book.legs.push(
    ['ganghwa','gm','bus',1500,140,2],['gm','asan','rail',1400,65,1],
    ['asan','jochi','bus',1000,65,1],['asan','gongju','bus',1300,75,1],
    ['jochi','dae','bus',1100,65,1],['gongju','ik','bus',1300,95,2],
    ['gangneung','wonju','rail',1900,105,1],['wonju','jc','rail',1200,70,1],
    ['jc','osong','bus',1700,140,2],['jc','andong','rail',1500,95,1],
    ['osong','dae','bus',1100,65,1],['osong','gongju','rail',1000,50,1],
    ['andong','daegu','bus',1700,110,2],['daegu','gj','rail',1100,45,1],
    ['daegu','jinju','bus',2100,140,2],['gj','ulsan','rail',900,45,1],
    ['ulsan','busan','rail',1000,50,1],['busan','jinju','bus',1600,105,2],
    ['jinju','sc','rail',1500,95,1],['sc','gw','bus',1500,105,2],
    ['sc','hae','bus',2200,165,2],['sgp','jeju','bus',1600,110,2],
    ['jeju','mok','boat',3900,300,2]
  );
  const points={};
  for(const [id,lat,lon,ko,en,item,goods] of hubs){
    points[id]=[lat,lon];
    book.places[id]=[ko,en,`누군가 ${item} 옆에 엽서를 두고 갔다. 번진 주소를 되살려 다음 마을로 보내자.`,
      `Someone left a card beside a ${goods}. Reconstruct the address before the next leg.`];
  }
  for(const [id,,,ko,en,item,goods,to] of hubs){
    const leg=book.legs.find(l=>l[0]===id&&l[1]===to);
    const next=book.places[to];
    const other=book.places[book.legs.find(l=>l[0]===to)?.[1]||'end'];
    // Sort by destination, then departure type, then the sum of the
    // two digits. The puzzle is reproducible on loading a saved shift.
    const digit=leg[3]/100,minutes=leg[4],sum=Math.floor(digit/10)+digit%10;
    const rail=leg[2]==='rail',boat=leg[2]==='boat';
    const mode=rail?['기차','Train']:boat?['배','Ferry']:['버스','Bus'];
    const decoy=rail?['버스','Bus']:['기차','Train'];
    const order=[digit%2,Math.floor(minutes/5)%2,(sum+minutes)%2];
    const options=(k,a,b)=>order[k]?[...b,...a]:[...a,...b];
    book.shifts[id]=[`${ko} 우편 분류`,`Sorting at ${en}`,
      `${item} / ${next[0]} / ${mode[0]} / 봉인 ${digit}. 도착지와 운송 수단을 고르고 봉인 두 자리의 합을 적으세요.`,
      `${goods} / ${next[1]} / ${mode[1]} / Seal ${digit}. Match the destination and mode, then add the seal digits.`,
      [options(0,next.slice(0,2),other.slice(0,2)),options(1,mode,decoy),
        options(2,[String(sum),String(sum)],[String(sum+1),String(sum+1)])],
      picks=>picks.map((p,i)=>p===order[i]),
      `분류를 마쳤다. ${next[0]}에 보낼 편지를 맡을 수 있다.`,
      `Sorting finished. A letter for ${next[1]} is ready.`];
    book.letters[id]=[to,minutes+120,Math.min(900,digit*30),item,goods];
  }
  book.points=points;
  return book;
}