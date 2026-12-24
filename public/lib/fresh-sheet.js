// A drawn sheet that changes during play (station names). Each change goes to the graphics card as a new texture, a band a frame
// (lib/strip-upload.js), and takes the place of the old one when it is whole. The old one is shown until then.
// Sent again in one piece on every change, the 3072 x 480 sheet of the stations held a phone frame for 11 to 21 ms.
import { sendInStrips } from './strip-upload.js';

// make() gives a new texture of the sheet. show(texture) puts it on the materials. first is shown until the sheet is there.
// changed() may be called after every cell: all cells drawn in one step go up together.
export function freshSheet(first, make, show, send = sendInStrips) {
  let now = first, state = 0, gone = false; // state: 1 asked, 2 on its way, 3 on its way and drawn on since
  async function go() {
    await null; // the other cells of this step
    while (!gone) {
      state = 2;
      const next = make();
      await send(next); // false (WebGPU, a lost context): it goes up whole when it is first drawn
      if (gone) return next.dispose();
      const old = now;
      show(now = next);
      old.dispose();
      if (state === 2) break;
    }
    state = 0;
  }
  return {
    changed() { if (!state) { state = 1; go(); } else if (state === 2) state = 3; },
    dispose() { gone = true; now.dispose(); },
  };
}
