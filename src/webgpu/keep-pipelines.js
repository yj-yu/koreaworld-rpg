// A shader that nobody uses at the moment rests for a while before it is thrown away.
// Three throws a pipeline away with the last object that uses it. An object whose material or light has changed is dropped and
// made anew in the same picture, very often with the same shader text: the whole street was then built a second time, and
// inside the picture. Safari builds one after the other, so each of them holds up the drawing.
export const HOLD = 20000; // ms

export function keepPipelines(pipelines, hold = HOLD, now = () => performance.now()) {
  const resting = new Map(), { _releasePipeline: dropPipeline, _releaseProgram: dropProgram } = pipelines, stats = { saved: 0 };
  let next = 0;
  pipelines._releasePipeline = p => { resting.set(p, now()); };
  pipelines._releaseProgram = p => { resting.set(p, now()); };
  // Called once a picture. Whatever is in use again leaves the list.
  function sweep() {
    const t = now();
    if (t < next || !resting.size) return;
    next = t + 1000;
    for (const [p, since] of resting) {
      if (p.usedTimes > 0) { resting.delete(p); stats.saved++; } else if (t - since > hold) {
        resting.delete(p);
        (p.cacheKey === undefined ? dropProgram : dropPipeline).call(pipelines, p);
      }
    }
  }
  return { sweep, stats, get resting() { return resting.size; } };
}
