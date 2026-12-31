// Openings in the deck rails where ramps join the bridges over the water. scripts/build-han-exits.mjs writes the
// rows from the same merge the road worker draws (public/structs/han-ramps.js). Estimated, like the merges.
// 한강 다리 난간을 램프가 합류하는 구간에서 여는 자리. 다리 번호: [축의 음수 쪽, 양수 쪽] 거리 구간 쌍.
export const rampExits = {"2":[[189,234,1053,1072],[164,185]],"3":[[],[188,218]],"13":[[1084,1104],[1075,1098]],"14":[[332,409,706,759],[240,311,715,786]],"17":[[122,149],[134,205]],"19":[[210,281],[156,203,1073,1121]],"21":[[40,86,953,1007],[30,59,261,332,985,1055]],"22":[[262,299,1028,1048],[1036,1088]],"24":[[368,401],[373,444]]};
// Openings fitted by hand stay as they are. d.fitted tells joinDeck where those are.
// add: the row of the bridge, handed over in data/han-river.json so that the first load does not carry the table.
export function openRails(add, d) {
  if (!add) return;
  d.fitted = d.exits || [[], []];
  d.exits = add.map((gaps, i) => {
    const all = [];
    for (const list of [d.fitted[i], gaps]) for (let j = 0; j < list.length; j += 2) all.push([list[j], list[j + 1]]);
    const out = [];
    for (const [a, b] of all.sort((p, q) => p[0] - q[0])) if (a <= out.at(-1)) out[out.length - 1] = Math.max(b, out.at(-1)); else out.push(a, b);
    return out;
  });
}
