// 서울시 가로수 위치정보 2026 (서울 열린데이터광장 OA-22904, 공공누리 제1유형) → public/data/seoul-street-trees.bin
// 원본 xlsx 28만 7천 그루(자치구, 노선, 수종, 경위도)를 50 m 칸마다 가장 많은 수종군 4비트로 줄인다.
//   0 = 가로수 없음, 1 = 은행나무(암나무 포함), 2 = 그 밖의 활엽수(느티, 이팝 등), 3 = 침엽수(소나무, 반송, 메타세쿼이아 등),
//   4 = 양버즘나무, 5 = 벚나무
// 입력: raw/seoul-street-trees/grid.bin (같은 규칙으로 만든 780x720 칸 4비트 격자, 브라우저에서 xlsx를 읽어 만든 것)
// 출력 형식 SSTG v2: 'SSTG', u16 ver, u16 cellM, i32 x0, i32 z0, u16 W, u16 H, 4비트 격자 (칸 k = j*W+i, 바이트 k>>1, 비트 (k&1)*4)
// 사용: node scripts/build-seoul-street-trees.mjs
import fs from 'node:fs';
const IN = process.argv[2] || 'raw/seoul-street-trees/grid.bin', OUT = 'public/data/seoul-street-trees.bin';
const CS = 50, X0 = -19000, Z0 = -18000, W = 780, H = 720;
const g = fs.readFileSync(IN);
if (g.length !== W * H / 2) throw new Error(`grid size ${g.length} != ${W * H / 2}`);
const hdr = Buffer.alloc(20);
hdr.write('SSTG', 0, 'latin1'); hdr.writeUInt16LE(2, 4); hdr.writeUInt16LE(CS, 6); hdr.writeInt32LE(X0, 8); hdr.writeInt32LE(Z0, 12); hdr.writeUInt16LE(W, 16); hdr.writeUInt16LE(H, 18);
fs.writeFileSync(OUT, Buffer.concat([hdr, g]));
const n = [0, 0, 0, 0, 0, 0]; for (let k = 0; k < W * H; k++) n[(g[k >> 1] >> ((k & 1) * 4)) & 15]++;
console.log(`[street-trees] ${OUT} ${hdr.length + g.length} B, cells ginkgo ${n[1]}, broadleaf ${n[2]}, conifer ${n[3]}, plane ${n[4]}, cherry ${n[5]}`);
