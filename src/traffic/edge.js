// One direction of a road between two junctions, for the traffic graph. Seoul has about 26,000 of them and a phone keeps eight bytes for
// every field of every object, used or not. Most fields hold their empty value on all but a few hundred edges (survey records, forks,
// measured kerbs, bridges), so those live in a second object that an edge gets with its first real value. Reading and writing look the
// same from outside (e.hd, e.cr = 4), and every edge keeps one object shape, so the per-car code stays fast (tests/traffic-shapes.mjs).
// A new field: one that most edges use goes in the constructor, any other one in Rare and in the pairs below. Copy an edge with
// copyEdge, because { ...e } takes only the fields of the object itself.
class Rare {
  constructor() {
    this.ys = null; this.ring = 0; this.bridge = false; this.crA = null; this.crRaw = null; this.clA = null; this.cr = 0; this.cl = 0; this.ib = false; this.ibL = null; this.ibR = 0; this.icr = null;
    this.sr = this.cvc = this.hd = this.hdDivider = this.szV = this.sz = this.szR = this.sh = this.cf = undefined;
    this.fitted = this.fitLanes = this.laneRoutes = this.deckLanes = this.forkStart = this.forkEnd = this.forkFrom = this.forkExit = this.forkOuter = undefined;
    this.ly = this.taperEnd = this.slipRight = this.slipLimit = this.krSeed = this.afterFit = this.gk = this.tun = undefined;
    this.rb = 0; this.bv = undefined;
  }
}

export class Edge {
  constructor(id, u, v, c, w, pts, cumLen, L, mx, mz, dx0, dz0, dx1, dz1, b) {
    this.id = id; this.u = u; this.v = v; this.c = c; this.w = w; this.pts = pts; this.cumLen = cumLen; this.L = L; this.mx = mx; this.mz = mz;
    this.dx0 = dx0; this.dz0 = dz0; this.dx1 = dx1; this.dz1 = dz1; this.b = b;
    this.el = -1; this.ea = 0; this.stopS = -1; this.sn = ''; this.ri = -1; this.sep = 0; this.ow = 0;
    this.j0 = this.j1 = this.vl = this.vo = this.nl = this.vc = this.ms = undefined;
    this.rare = null;
  }
  get ys() { const r = this.rare; return r === null ? null : r.ys; } set ys(v) { if (this.rare !== null || v !== null) (this.rare ??= new Rare()).ys = v; }
  get ring() { const r = this.rare; return r === null ? 0 : r.ring; } set ring(v) { if (this.rare !== null || v !== 0) (this.rare ??= new Rare()).ring = v; }
  get bridge() { const r = this.rare; return r === null ? false : r.bridge; } set bridge(v) { if (this.rare !== null || v !== false) (this.rare ??= new Rare()).bridge = v; }
  get crA() { const r = this.rare; return r === null ? null : r.crA; } set crA(v) { if (this.rare !== null || v !== null) (this.rare ??= new Rare()).crA = v; }
  get crRaw() { const r = this.rare; return r === null ? null : r.crRaw; } set crRaw(v) { if (this.rare !== null || v !== null) (this.rare ??= new Rare()).crRaw = v; }
  get clA() { const r = this.rare; return r === null ? null : r.clA; } set clA(v) { if (this.rare !== null || v !== null) (this.rare ??= new Rare()).clA = v; }
  get cr() { const r = this.rare; return r === null ? 0 : r.cr; } set cr(v) { if (this.rare !== null || v !== 0) (this.rare ??= new Rare()).cr = v; }
  get cl() { const r = this.rare; return r === null ? 0 : r.cl; } set cl(v) { if (this.rare !== null || v !== 0) (this.rare ??= new Rare()).cl = v; }
  get ib() { const r = this.rare; return r === null ? false : r.ib; } set ib(v) { if (this.rare !== null || v !== false) (this.rare ??= new Rare()).ib = v; }
  get ibL() { const r = this.rare; return r === null ? null : r.ibL; } set ibL(v) { if (this.rare !== null || v !== null) (this.rare ??= new Rare()).ibL = v; }
  get ibR() { const r = this.rare; return r === null ? 0 : r.ibR; } set ibR(v) { if (this.rare !== null || v !== 0) (this.rare ??= new Rare()).ibR = v; }
  get icr() { const r = this.rare; return r === null ? null : r.icr; } set icr(v) { if (this.rare !== null || v !== null) (this.rare ??= new Rare()).icr = v; }
  get sr() { const r = this.rare; return r === null ? undefined : r.sr; } set sr(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).sr = v; }
  get cvc() { const r = this.rare; return r === null ? undefined : r.cvc; } set cvc(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).cvc = v; }
  get hd() { const r = this.rare; return r === null ? undefined : r.hd; } set hd(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).hd = v; }
  get hdDivider() { const r = this.rare; return r === null ? undefined : r.hdDivider; } set hdDivider(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).hdDivider = v; }
  get szV() { const r = this.rare; return r === null ? undefined : r.szV; } set szV(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).szV = v; }
  get sz() { const r = this.rare; return r === null ? undefined : r.sz; } set sz(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).sz = v; }
  get szR() { const r = this.rare; return r === null ? undefined : r.szR; } set szR(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).szR = v; }
  get sh() { const r = this.rare; return r === null ? undefined : r.sh; } set sh(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).sh = v; }
  get cf() { const r = this.rare; return r === null ? undefined : r.cf; } set cf(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).cf = v; }
  get fitted() { const r = this.rare; return r === null ? undefined : r.fitted; } set fitted(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).fitted = v; }
  get fitLanes() { const r = this.rare; return r === null ? undefined : r.fitLanes; } set fitLanes(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).fitLanes = v; }
  get laneRoutes() { const r = this.rare; return r === null ? undefined : r.laneRoutes; } set laneRoutes(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).laneRoutes = v; }
  get deckLanes() { const r = this.rare; return r === null ? undefined : r.deckLanes; } set deckLanes(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).deckLanes = v; }
  get forkStart() { const r = this.rare; return r === null ? undefined : r.forkStart; } set forkStart(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).forkStart = v; }
  get forkEnd() { const r = this.rare; return r === null ? undefined : r.forkEnd; } set forkEnd(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).forkEnd = v; }
  get forkFrom() { const r = this.rare; return r === null ? undefined : r.forkFrom; } set forkFrom(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).forkFrom = v; }
  get forkExit() { const r = this.rare; return r === null ? undefined : r.forkExit; } set forkExit(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).forkExit = v; }
  get forkOuter() { const r = this.rare; return r === null ? undefined : r.forkOuter; } set forkOuter(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).forkOuter = v; }
  get ly() { const r = this.rare; return r === null ? undefined : r.ly; } set ly(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).ly = v; }
  get taperEnd() { const r = this.rare; return r === null ? undefined : r.taperEnd; } set taperEnd(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).taperEnd = v; }
  get slipRight() { const r = this.rare; return r === null ? undefined : r.slipRight; } set slipRight(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).slipRight = v; }
  get slipLimit() { const r = this.rare; return r === null ? undefined : r.slipLimit; } set slipLimit(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).slipLimit = v; }
  get krSeed() { const r = this.rare; return r === null ? undefined : r.krSeed; } set krSeed(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).krSeed = v; }
  get afterFit() { const r = this.rare; return r === null ? undefined : r.afterFit; } set afterFit(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).afterFit = v; }
  get gk() { const r = this.rare; return r === null ? undefined : r.gk; } set gk(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).gk = v; }
  get tun() { const r = this.rare; return r === null ? undefined : r.tun; } set tun(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).tun = v; }
  get rb() { const r = this.rare; return r === null ? 0 : r.rb; } set rb(v) { if (this.rare !== null || v !== 0) (this.rare ??= new Rare()).rb = v; }
  get bv() { const r = this.rare; return r === null ? undefined : r.bv; } set bv(v) { if (this.rare !== null || v !== undefined) (this.rare ??= new Rare()).bv = v; }
}

// A copy with some fields changed, for tests and what-if checks. The original keeps its own.
export function copyEdge(e, more) {
  const o = Object.assign(Object.create(Object.getPrototypeOf(e)), e);
  if (o.rare) o.rare = Object.assign(new Rare(), o.rare);
  return Object.assign(o, more);
}
