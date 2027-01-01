import { identify } from './regional-highrises/sites.mjs';

// World metres from public/korea/m_*.bin. Suffixes describe order on the map,
// not official unit numbers. DEM sampled with modern-kit groundAt (town).
// [x, z, tile height, DEM, entrance edge in counterclockwise order]
export const groups = [
  ['goyang-baekseok','경기 고양시','고양 백석동','Baekseok, Goyang','frame',0xc6bba6,[
    [-16350,-8368,205,13.27,10],[-16239,-8348,225,11.39,10]]],
  ['paju-unjeong','경기 파주시','파주 운정역','Unjeong Station, Paju','step',0xb2c8d1,[
    [-18733,-17887,175,7.6,0],[-18757,-17819,175,7.92,0],[-18818,-17698,175,7.76,0]]],
  ['sokcho-dongmyeong','강원 속초시','속초 동명항','Dongmyeong Port, Sokcho','sail',0x9dbcc8,[
    [142564,-71560,125,12.02,11]]],
  ['cheongju-ochang','충북 청주시','청주 오창호수공원','Ochang Lake Park, Cheongju','step',0xc5af96,[
    [39240,94611,155,65.37,4],[39208,94648,155,68.34,4],[39297,94657,155,66.28,2],
    [39175,94685,155,70.23,4],[39261,94688,155,68.03,4],[39228,94724,155,69,4],[39172,94725,155,70.58,4]]],
  ['daejeon-seokbong','대전 대덕구','대전 석봉동 금강변','Geum River, Seokbong, Daejeon','frame',0x9cafc3,[
    [38984,123557,160,35.3,10],[39001,123649,160,35.55,10],[39017,123740,160,34.45,10]]],
  ['gwangju-cheomdan','광주 광산구','광주 첨단지구','Cheomdan, Gwangju','frame',0xdecab1,[
    [-11002,260667,140,24.01,0],[-10877,260668,140,24.29,4],[-11005,260854,140,22.89,0]]],
  ['yeosu-ungcheon','전남 여수시','여수 웅천','Ungcheon, Yeosu','sail',0x9cbfc1,[
    [61559,313001,155,3.34,13],[61537,313066,145,1.82,12]]],
  ['ulsan-taehwa-river','울산 남구','울산 태화로터리','Taehwa Rotary, Ulsan','step',0x8ca4b8,[
    [205758,223913,180,11.45,2]]],
  ['songdo-campustown','인천 연수구','송도 캠퍼스타운역 일대','Campus Town Station area, Songdo','lantern',0xabc4cd,[
    [-27606,19690,185,.79,4],[-27641,19735,145,1.82,4],[-27718,19856,170,2.14,3],
    [-27850,19993,250,2.29,6],[-27914,20084,170,.26,12]]],
];

export const sites = groups.flatMap(([key,gu,ko,en,style,tint,rows]) =>
  rows.map(([x,z,top,dem,entry],i) => {
    const letter = String.fromCharCode(65+i);
    return {id:key+'-rise-'+letter.toLowerCase(),gu,name:ko+' 고층동 '+letter,
      title:en+' High-rise '+letter,x,z,top,dem,entry,style,tint};
  })).map(identify);
