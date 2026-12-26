// Summits of the mainland outside Seoul: the 100 famous mountains of the Korea Forest Service (산림청 100대 명산, 2002) without Bukhansan, Dobongsan and
//   Gwanaksan (public/nature/hill-tops.js has them) and without Hallasan and Seonginbong (the islands have their own files): 95. Three more high ones follow.
// Row: id, mountain, top (words on its stone), latitude, longitude, height (m), near, park, rock, what stands there
//   Height and list: Korea Forest Service, 100대 명산 (forest.go.kr, read 2026-12-26). Position: peak nodes of OpenStreetMap (contributors, ODbL 1.0), read on the
//   peak pages of hiiker.app and peakvisor.com; near 'w': coordinates given by the English Wikipedia (Manisan: data/korea-atlas.json), good to about 200 m.
//   Every position was compared with a second source: the counties named by the Forest Service (tests/mountain-peaks.mjs repeats that with the
//   game's own place names) and the height of the same OpenStreetMap node, which must agree within 25 m.
// park: 1 national park (its stones are natural rocks of at most 2 m: Korea National Park Service, Seoul Shinmun 2015-08-24), 0 not
// rock: g granite, n gneiss and schist, v volcanic, c conglomerate, l limestone, e earth with a thin cover. In capitals where the Forest Service
//   book (우리나라 100대 명산, 2023) names it, small where it is an estimate from the general geology.
// parts (hill-tops.js explains tor, sheet, cairn, flag, rail): from the same book unless marked est below.
//   bare: public/nature/rock-domes.js draws this top. Old beacon mounds belong to the registered heritage and are not drawn here.
//   sizes of rocks, cairns, decks and stones, their places round the top, and the words on stones no source quotes are ESTIMATES.
const ROWS = [
  ['gari', '가리산', '가리산', 37.8713832, 127.9564688, 1050.9, 'o', 0, 'g', { tor: 3.4, sheet: 6, rail: 7 }],
  ['gariwang', '가리왕산', '가리왕산', 37.4614337, 128.5633877, 1561.8, 'o', 0, 'n', { sheet: 3, juniper: 6 }],
  ['gaya', '가야산', '칠불봉', 35.8225637, 128.1229428, 1432.6, 'o', 1, 'G', { tor: 3.2, sheet: 8, rail: 6 }],
  ['gaji', '가지산', '가지산', 35.620285, 129.002952, 1240.9, 'o', 0, 'v', { tor: 2.2, sheet: 7 }],
  ['gamak', '감악산', '감악산', 37.941156, 126.9700763, 674.9, 'o', 0, 'n', { sheet: 3, oldstele: 1 }],
  ['gangcheon', '강천산', '왕자봉', 35.40192, 127.04838, 585.8, 'o', 0, 'v', { sheet: 4 }],
  ['gyeryong', '계룡산', '천황봉', 36.342283, 127.20587, 846.5, 'o', 1, 'g', { tor: 1.6, sheet: 6 }],
  ['gyebang', '계방산', '계방산', 37.7283389, 128.4654971, 1579.1, 'o', 1, 'n', { sheet: 3, shrubs: 8 }],
  ['gongjak', '공작산', '공작산', 37.715894, 128.010476, 887.4, 'o', 0, 'n', { tor: 2, sheet: 5, azalea: 8, rail: 5 }],
  ['gubyeong', '구병산', '구병산', 36.46944, 127.86167, 876.3, 'w', 0, 'v', { tor: 1, sheet: 4, snag: 1 }],
  ['geum', '금산', '금산', 34.753798, 127.9829362, 704.9, 'o', 1, 'g', { tor: 2.8, sheet: 7 }],
  ['geumsu', '금수산', '금수산', 36.98389, 128.25667, 1015.8, 'w', 1, 'G', { tor: 2.2, sheet: 5, rail: 6 }],
  ['geumo', '금오산', '현월봉', 36.08806, 128.30583, 976.5, 'w', 0, 'v', { tor: 1.6, sheet: 6 }],
  ['geumjeong', '금정산', '고당봉', 35.2801497, 129.0506168, 800.8, 'o', 1, 'g', { tor: 3.8, sheet: 8, rail: 8 }],
  ['gitdae', '깃대봉', '깃대봉', 34.6968754, 125.2031864, 367.8, 'o', 1, 'n', { tor: 1.2, sheet: 5 }],
  ['namsan', '경주 남산', '고위봉', 35.76756, 129.22529, 495.1, 'o', 1, 'g', { sheet: 6 }],
  ['naeyeon', '내연산', '삼지봉', 36.278685, 129.289775, 711.3, 'o', 0, 'e', {}],
  ['naejang', '내장산', '신선봉', 35.4783324, 126.8889872, 763.5, 'o', 1, 'v', { sheet: 4 }],
  ['daedun', '대둔산', '마천대', 36.124594, 127.3204771, 879.1, 'o', 0, 'G', { tor: 2.6, sheet: 9, rail: 9 }],
  ['daeam', '대암산', '대암산', 38.2110649, 128.1347132, 1312.6, 'o', 0, 'n', { tor: 2.6, sheet: 6 }],
  ['daeya', '대야산', '대야산', 36.6692579, 127.9294814, 931, 'o', 1, 'g', { tor: 2, sheet: 7, rail: 6 }],
  ['deoksung', '덕숭산', '덕숭산', 36.6717743, 126.6243386, 495.2, 'o', 0, 'g', { sheet: 5 }],
  ['deogyu', '덕유산', '향적봉', 35.8600127, 127.7465185, 1614.2, 'o', 1, 'n', { tor: 1.4, sheet: 8, yew: 9, shrubs: 10 }],
  ['deokhang', '덕항산', '덕항산', 37.308693, 129.01268, 1072.9, 'o', 0, 'l', { sheet: 3 }],
  ['dorak', '도락산', '도락산', 36.85611, 128.31167, 965.3, 'w', 1, 'g', { sheet: 6, tor: 1 }],
  ['duryun', '두륜산', '가련봉', 34.471563, 126.637005, 700, 'o', 0, 'v', { tor: 3.6, sheet: 6, rail: 8 }],
  ['duta', '두타산', '두타산', 37.4266369, 129.0044248, 1357, 'o', 0, 'g', { sheet: 3 }],
  ['mani', '마니산', '마니산', 37.6122, 126.4342, 472.1, 'w', 0, 'g', { tor: 1.4, sheet: 8 }],
  ['mai', '마이산', '암마이봉', 35.76222, 127.40472, 687.4, 'w', 0, 'C', { bare: 1 }],
  ['muhak', '무학산', '무학산', 35.210107, 128.535514, 761.4, 'o', 0, 'v', { sheet: 8, cairn: 1.7 }],
  ['mudeung', '무등산', '천왕봉', 35.1243, 127.009045, 1186.8, 'o', 1, 'V', { sheet: 5, tor: 1.4 }],
  ['minjuji', '민주지산', '민주지산', 36.039838, 127.849285, 1241.7, 'o', 0, 'n', { sheet: 4, eulalia: 16 }],
  ['myeongji', '명지산', '명지산', 37.9414798, 127.4321451, 1252.3, 'o', 0, 'n', { tor: 2.2, sheet: 5 }],
  ['moak', '모악산', '모악산', 35.729041, 127.08506, 795.2, 'o', 0, 'n', { sheet: 4, mast: 42 }],
  ['bangjang', '방장산', '방장산', 35.455563, 126.754376, 733.6, 'o', 0, 'v', { sheet: 4 }],
  ['bangtae', '방태산', '주억봉', 37.8948281, 128.3556055, 1445.7, 'o', 0, 'n', { sheet: 2, shrubs: 8 }],
  ['baekdeok', '백덕산', '백덕산', 37.3964738, 128.2935238, 1350.1, 'o', 0, 'n', { tor: 1.8, sheet: 4 }],
  ['baegun-gy', '백운산', '상봉', 35.106356, 127.621555, 1222.2, 'o', 0, 'n', { tor: 3, sheet: 6, deck: 1, rail: 5 }],
  ['biseul', '비슬산', '천왕봉', 35.715618, 128.52348, 1083.4, 'o', 0, 'V', { sheet: 6, azalea: 14, eulalia: 8 }],
  ['samak', '삼악산', '용화봉', 37.839557, 127.660183, 655.8, 'o', 0, 'n', { tor: 1.8, sheet: 6, rail: 6 }],
  ['seodae', '서대산', '서대산', 36.220632, 127.538396, 905.3, 'o', 0, 'G', { sheet: 6, cairn: 2.6 }],
  ['seonun', '선운산', '수리봉', 35.498614, 126.568986, 334.7, 'o', 0, 'v', { sheet: 4 }],
  ['seorak', '설악산', '대청봉', 38.1191725, 128.4653076, 1708.1, 'o', 1, 'g', { tor: 1.2, sheet: 9, pine: 12 }],
  ['sobaek', '소백산', '비로봉', 36.9574928, 128.4848972, 1439.7, 'o', 1, 'n', { sheet: 4, grass: 22, azalea: 6, yew: 2 }],
  ['soyo', '소요산', '의상대', 37.938482, 127.087962, 587.5, 'o', 0, 'n', { tor: 2.4, sheet: 6, rail: 6 }],
  ['songni', '속리산', '천왕봉', 36.5432287, 127.8708588, 1058.4, 'o', 1, 'G', { tor: 1.4, sheet: 7 }],
  ['sinbul', '신불산', '신불산', 35.5394127, 129.0540979, 1159.3, 'o', 0, 'v', { sheet: 4, eulalia: 20, deck: 1 }],
  ['odae', '오대산', '비로봉', 37.79446, 128.54362, 1565.4, 'o', 1, 'n', { sheet: 4, shrubs: 10 }],
  ['yonghwa', '용화산', '용화산', 38.038248, 127.747769, 877.8, 'o', 0, 'g', { tor: 1.2, sheet: 7 }],
  ['yongmun', '용문산', '가섭봉', 37.5619678, 127.5490717, 1157.1, 'o', 0, 'n', { tor: 1.6, sheet: 5, rail: 6 }],
  ['unmun', '운문산', '운문산', 35.615639, 128.959686, 1195.1, 'o', 0, 'v', { sheet: 5 }],
  ['unjang', '운장산', '운장대', 35.9113453, 127.3576515, 1125.8, 'o', 0, 'v', { sheet: 5 }],
  ['worak', '월악산', '영봉', 36.885964, 128.105845, 1095.3, 'o', 1, 'g', { tor: 4.2, sheet: 7, rail: 10 }],
  ['wolchul', '월출산', '천황봉', 34.76778, 126.70444, 810.7, 'w', 1, 'g', { tor: 1.2, sheet: 11, rail: 7 }],
  ['yumyeong', '유명산', '유명산', 37.575304, 127.486487, 864, 'o', 0, 'e', { eulalia: 26 }],
  ['jangan', '장안산', '장안산', 35.62911, 127.595117, 1237.4, 'o', 0, 'e', { eulalia: 26 }],
  ['jaeyak', '재약산', '수미봉', 35.5454243, 128.9806162, 1119.1, 'o', 0, 'v', { tor: 2, sheet: 6, eulalia: 10 }],
  ['jeombong', '점봉산', '점봉산', 38.04874, 128.425643, 1426, 'o', 1, 'n', { sheet: 2, grass: 14 }],
  ['jogye', '조계산', '장군봉', 35.0013041, 127.3136274, 887.3, 'o', 0, 'e', { sheet: 5, tor: .9 }],
  ['juheul', '주흘산', '주봉', 36.788311, 128.100873, 1108.4, 'o', 0, 'n', { sheet: 5 }],
  ['jiri', '지리산', '천왕봉', 35.3369536, 127.7305907, 1915.4, 'o', 1, 'n', { tor: 2.6, sheet: 10, carving: 1, shrubs: 8 }],
  ['cheongwan', '천관산', '연대봉', 34.53222, 126.91583, 724.3, 'w', 0, 'g', { sheet: 6, tor: 2.4, eulalia: 14 }],
  ['cheonma', '천마산', '천마산', 37.68056, 127.27278, 810.3, 'w', 0, 'n', { tor: 1.8, sheet: 6, flag: 1.5 }],
  ['cheonseong', '천성산', '천성산', 35.401318, 129.106227, 920.2, 'o', 0, 'v', { sheet: 4, eulalia: 14 }],
  ['cheongnyang', '청량산', '장인봉', 36.794185, 128.909009, 869.7, 'o', 0, 'c', { sheet: 5, pebbles: 1 }],
  ['chuwol', '추월산', '추월산', 35.39917, 126.97556, 731.2, 'w', 0, 'v', { sheet: 5 }],
  ['chungnyeong', '축령산', '축령산', 37.752627, 127.333764, 887.1, 'o', 0, 'n', { tor: 1.2, sheet: 5, cairn: 2 }],
  ['chiak', '치악산', '비로봉', 37.37167, 128.05056, 1282, 'w', 1, 'n', { sheet: 6, towers: 1, wording: '1,288m' }],
  ['chilgap', '칠갑산', '칠갑산', 36.41333, 126.88417, 559.7, 'w', 0, 'e', {}],
  ['taebaek', '태백산', '장군봉', 37.0985621, 128.9161522, 1566.7, 'o', 1, 'n', { sheet: 4, yew: 12, azalea: 6 }],
  ['taehwa', '태화산', '태화산', 37.1175851, 128.4853782, 1027.5, 'o', 0, 'l', { sheet: 2 }],
  ['palgong', '팔공산', '비로봉', 36.016558, 128.695448, 1192.3, 'o', 1, 'g', { tor: 2, sheet: 7 }],
  ['hwaak', '화악산', '화악산', 37.99478, 127.50333, 1468.3, 'o', 0, 'n', { sheet: 3, shrubs: 6 }],
  ['hwawang', '화왕산', '화왕산', 35.54778, 128.53278, 757.7, 'w', 0, 'V', { sheet: 6, eulalia: 24 }],
  ['hwangmae', '황매산', '황매산', 35.49639, 127.97444, 1113.1, 'w', 0, 'n', { tor: 3, sheet: 6, azalea: 10, rail: 5 }],
  ['hwangak', '황악산', '비로봉', 36.118504, 127.966498, 1111.4, 'o', 0, 'e', {}],
  ['hwangjang', '황장산', '황장산', 36.812774, 128.278242, 1078.9, 'o', 1, 'n', { sheet: 3 }],
  ['huiyang', '희양산', '희양산', 36.714742, 128.004969, 996.4, 'o', 0, 'G', { sheet: 13, tor: 1 }],
  ['myeongseong', '명성산', '명성산', 38.1042997, 127.3381489, 922, 'o', 0, 'n', { sheet: 4, eulalia: 12 }],
  ['mireuk', '미륵산', '미륵산', 34.8106641, 128.4161136, 458.4, 'o', 1, 'v', { tor: 1.4, sheet: 6 }],
  ['baegam', '백암산', '상왕봉', 35.4612804, 126.8684688, 741.2, 'o', 1, 'v', { sheet: 4 }],
  ['baegun-js', '백운산', '백운산', 37.27999, 128.59609, 883.5, 'o', 0, 'l', { sheet: 4 }],
  ['baegun-pc', '백운산', '백운산', 38.0749351, 127.4445315, 903, 'o', 0, 'n', { sheet: 3 }],
  ['byeon', '변산', '쌍선봉', 35.6447427, 126.5582293, 459, 'o', 1, 'v', { sheet: 4 }],
  ['yeonhwa', '연화산', '연화산', 35.0710342, 128.2650363, 524, 'o', 0, 'e', {}],
  ['obong', '오봉산', '오봉산', 38.0001701, 127.8071802, 777.9, 'o', 0, 'n', { tor: 1.4, sheet: 6 }],
  ['unak', '운악산', '만경대', 37.87869, 127.32288, 934.7, 'o', 0, 'g', { tor: 2.2, sheet: 7, rail: 7 }],
  ['eungbong', '응봉산', '응봉산', 37.0765793, 129.2305194, 999.7, 'o', 0, 'n', { sheet: 3 }],
  ['jeoksang', '적상산', '적상산', 35.94638, 127.69019, 1030.6, 'o', 1, 'v', { sheet: 4, deck: 1 }],
  ['juwang', '주왕산', '주봉', 36.3893554, 129.1623858, 722.1, 'o', 1, 'V', { sheet: 3 }],
  ['jiri-ty', '지리산(통영)', '지리산', 34.8459331, 128.182163, 399.3, 'o', 0, 'v', { tor: 2.6, sheet: 6, rail: 7 }],
  ['cheontae', '천태산', '천태산', 36.1591297, 127.5999517, 714.3, 'o', 0, 'g', { sheet: 5 }],
  ['palbong', '팔봉산', '팔봉산', 37.6958831, 127.6971195, 328.2, 'o', 0, 'n', { tor: 3.4, sheet: 6, rail: 9 }],
  ['paryeong', '팔영산', '깃대봉', 34.6171525, 127.4364443, 606.9, 'o', 1, 'v', { tor: 2.6, sheet: 6, rail: 6 }],
  ['hwangseok', '황석산', '황석산', 35.6551172, 127.7554842, 1192.5, 'o', 0, 'g', { tor: 4.4, sheet: 7, rail: 9 }],
  // not on the list of the Forest Service; heights of the OpenStreetMap nodes
  ['banya', '지리산', '반야봉', 35.3163058, 127.5694995, 1732, 'o', 1, 'n', { tor: 1.4, sheet: 5, shrubs: 8 }, 1],
  ['hambaek', '함백산', '함백산', 37.161159, 128.917602, 1572, 'o', 1, 'n', { tor: 1.4, sheet: 7, yew: 5, shrubs: 6 }, 1],
  ['yeonin', '연인산', '연인산', 37.8987656, 127.4143909, 1068, 'o', 0, 'n', { sheet: 3, azalea: 8 }, 1],
];
/** One tone pair [light, dark] of bare rock for each kind; estimates from the look of such rock when weathered */
export const TONES = { g: null, n: [[.56, .545, .51], [.455, .45, .43]], v: [[.52, .49, .455], [.4, .385, .37]], c: [[.6, .555, .48], [.49, .455, .4]], l: [[.71, .705, .68], [.58, .58, .565]], e: [[.565, .54, .49], [.45, .44, .41]] };
/** Summits that public/nature/mountain-courses.js already gives a stone, way posts and boards: here they get rocks and plants only */
const MARKED = new Set(['seorak', 'jiri', 'deogyu', 'sobaek', 'odae', 'taebaek', 'wolchul']);
export const xz = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950]; // the map origin of public/chunks/manifest.json
export const PEAKS = ROWS.map(([id, mountain, top, lat, lon, ele, near, park, rock, parts, more], i) => {
  const [x, z] = xz(lat, lon);
  return { id, i, mountain, top, lat, lon, ele, near, park, rock: rock.toLowerCase(), sure: rock !== rock.toLowerCase(), parts, x, z, listed: !more, marked: MARKED.has(id) };
});
export const byId = new Map(PEAKS.map(p => [p.id, p]));
/** Height as it is cut in a stone: whole metres with a comma */
export const metres = p => p.parts.wording || Math.round(p.ele).toLocaleString('en-US') + 'm';
