// The observatories outside Seoul whose domes turn: [id of the landmark, latitude, longitude, metres at which it wakes, loader]. This list is all that the rest of the game
// loads. Figures and sources: public/data/skywatch/sites.json.
const dome = id => () => import('./site.js').then(m => m.open(id));
const WAKE = 800;
export const SKYWATCH = [
  ['astro-yeongwol-byeolmaro', 37.19831, 128.486707],
  ['astro-hwacheon-chokyungchul', 38.11868, 127.43395],
  ['astro-yanggu-center', 38.068922, 128.02973],
  ['astro-jeungpyeong-jwagusan', 36.703754, 127.65304],
  ['astro-gimhae', 35.252968, 128.8876425],
  ['astro-daejeon-citizen', 36.381598, 127.353684],
  ['astro-gokseong-seomjingang', 35.2266, 127.36915],
  ['astro-cheongyang-chilgapsan', 36.433747, 126.889907],
  ['astro-chungju-goguryeo', 37.04032, 127.84837],
  ['astro-miryang-arirang', 35.502514, 128.761109],
  ['astro-muju-bandibyeol', 36.012034, 127.758858],
  ['astro-jeju-starlight', 33.444553, 126.549179],
  ['astro-yangju-songam', 37.740994, 126.9420222],
  ['astro-danyang-sobaeksan', 36.934485, 128.457385],
  ['astro-yeongcheon-bohyunsan', 36.164358, 128.977031],
].map(([id, lat, lon]) => ['sky-' + id.slice(6), lat, lon, WAKE, dome(id)]);
