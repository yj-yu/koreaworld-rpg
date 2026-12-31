// 2026 regular-season sellout, https://love.seoul.go.kr/articles/10699
// Plan and bearing estimated from Esri World Imagery and local map footprints.
// Stand depths, colours, row allocation, intermediate fence points and heights are estimates.
export default {
  id: 'jamsil-baseball',
  name: '잠실야구장',
  city: '잠실',
  lat: 37.51221,
  lon: 127.07193,
  capacity: 23750,
  fence: [100,117,125,117,100],
  wall: 2.6,
  bearing: 194,
  offset: [-11,6],
  stop: 18,
  rows: [20,17,13],
  trim: 1,
  bowl: [[24,66],[34,59],[44,50],[53,40],[62,29],[69,17],[74,5]],
  colors: ['#253e66','#eb6746','#335e8c','#296754','#236043'],
  accent: '#16384e',
  roof: '#728c8c',
  form: 'cantilever',
  cover: 10,
  screen: 34,
  hand: 0,
};
