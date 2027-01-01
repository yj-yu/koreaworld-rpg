// 2026 regular-season sellout, https://biz.chosun.com/sports/baseball/2026/10/12/GA3GGZTEME4DEYRUGAYDANZXGY/
// Plan and bearing estimated from Esri World Imagery and local map footprints.
// Stand depths, colours, row allocation, intermediate fence points and heights are estimates.
export default {
  id: 'daegu-suseong-baseball',
  name: '대구 삼성 라이온즈 파크',
  city: '대구',
  lat: 35.841001,
  lon: 128.681307,
  capacity: 24000,
  fence: [99.5,109,122,109,99.5],
  wall: 3.6,
  bearing: 51,
  offset: [21,2],
  stop: 17,
  rows: [21,20,11],
  trim: 1,
  bowl: [[26,63],[36,53],[46,43],[56,33],[66,23],[72,13],[76,3]],
  colors: ['#28578f','#4f91bd','#1d538d','#3279b1','#235486'],
  accent: '#1c4c83',
  roof: '#c4d9e3',
  form: 'octagon',
  cover: 10,
  screen: 31,
  hand: -1,
  facets: [[0,4],[4,6],[6,12]],
  terrace: [3,4,5,6,-2,-3],
};
