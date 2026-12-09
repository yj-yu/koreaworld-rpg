/* eslint-disable */
// copy of mapbox/earcut version 3.0.2
// https://github.com/mapbox/earcut/tree/v3.0.2 (ISC License)
// [T41] 구멍 처리 함수(eliminateHoles,eliminateHole,findHoleBridge,sectorContainsSector,compareXYSlope,getLeftmost) 제거 — 워커는 earcut(P, null, 2)만 호출

const { min, max, sign } = Math;

export default function earcut(data) {
    let outerNode = linkedList(data);
    const triangles = [];
    if (outerNode && outerNode.n !== outerNode.p) earcutLinked(outerNode, triangles, 0);
    return triangles;
}

function linkedList(data) {
    let last, n = data.length, s = 0;
    for (let i = 0, j = n - 2; i < n; j = i, i += 2) s += (data[j] - data[i]) * (data[i + 1] + data[j + 1]);
    for (let i = s > 0 ? 0 : n - 2; s > 0 ? i < n : i >= 0; i += s > 0 ? 2 : -2) last = insertNode(i / 2, data[i], data[i + 1], last);
    if (last && equals(last, last.n)) { removeNode(last); last = last.n; }
    return last;
}

function filterPoints(start, end = start) {
    if (!start) return start;
    let p = start, again;
    do {
        again = 0;
        if (equals(p, p.n) || !area(p.p, p, p.n)) {
            removeNode(p);
            p = end = p.p;
            if (p === p.n) break;
            again = 1;
        } else p = p.n;
    } while (again || p !== end);
    return end;
}

function earcutLinked(ear, triangles, pass) {
    if (!ear) return;
    let stop = ear;
    while (ear.p !== ear.n) {
        const prev = ear.p, next = ear.n;
        if (isEar(ear)) {
            triangles.push(prev.i, ear.i, next.i);
            removeNode(ear);
            ear = stop = next.n;
            continue;
        }
        ear = next;
        if (ear === stop) {
            if (!pass) earcutLinked(filterPoints(ear), triangles, 1);
            else if (pass < 2) earcutLinked(cureLocalIntersections(filterPoints(ear), triangles), triangles, 2);
            else {
                let A = 0, p = ear;
                do A += area(ear, p, p.n), p = p.n; while (p !== ear);
                if (A < 0) for (p = ear.n; p.n !== ear; p = p.n) triangles.push(ear.i, p.i, p.n.i);
            }
            break;
        }
    }
}

function isEar(b) {
    const a = b.p, c = b.n;
    if (area(a, b, c) >= 0) return 0;
    const x0 = min(a.x, b.x, c.x), y0 = min(a.y, b.y, c.y), x1 = max(a.x, b.x, c.x), y1 = max(a.y, b.y, c.y);
    for (let p = c.n; p !== a; p = p.n)
        if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 && !equals(a, p) &&
            area(c, p, a) >= 0 && area(a, p, b) >= 0 && area(b, p, c) >= 0 && area(p.p, p, p.n) >= 0) return 0;
    return 1;
}

function cureLocalIntersections(start, triangles) {
    let p = start;
    do {
        const a = p.p, b = p.n.n;
        if (!equals(a, b) && intersects(a, p, p.n, b) && locallyInside(a, b) && locallyInside(b, a)) {
            triangles.push(a.i, p.i, b.i);
            removeNode(p);
            removeNode(p.n);
            p = start = b;
        }
        p = p.n;
    } while (p !== start);
    return filterPoints(p);
}

const area = (p, q, r) => (q.y - p.y) * (r.x - q.x) - (q.x - p.x) * (r.y - q.y);
const equals = (a, b) => a.x === b.x && a.y === b.y;
const onSegment = (p, q, r) => q.x <= max(p.x, r.x) && q.x >= min(p.x, r.x) && q.y <= max(p.y, r.y) && q.y >= min(p.y, r.y);

function intersects(p1, q1, p2, q2) {
    const o = (a, b, c) => sign(area(a, b, c)),
        o1 = o(p1, q1, p2), o2 = o(p1, q1, q2), o3 = o(p2, q2, p1), o4 = o(p2, q2, q1);
    return o1 !== o2 && o3 !== o4 ||
        !o1 && onSegment(p1, p2, q1) || !o2 && onSegment(p1, q2, q1) ||
        !o3 && onSegment(p2, p1, q2) || !o4 && onSegment(p2, q1, q2);
}

const locallyInside = (a, b) => area(a.p, a, a.n) < 0 ?
    area(a, b, a.n) >= 0 && area(a, a.p, b) >= 0 :
    area(a, b, a.p) < 0 || area(a, a.n, b) < 0;

function insertNode(i, x, y, last) {
    const p = { i, x, y };
    if (!last) p.p = p.n = p;
    else { p.n = last.n; p.p = last; last.n.p = p; last.n = p; }
    return p;
}

const removeNode = p => { p.n.p = p.p; p.p.n = p.n; };

// return a percentage difference between the polygon area and its triangulation area;
// used to verify correctness of triangulation
export function deviation(data, holeIndices, dim, triangles) {
    const hasHoles = holeIndices && holeIndices.length;
    const outerLen = hasHoles ? holeIndices[0] * dim : data.length;

    let polygonArea = Math.abs(signedArea(data, 0, outerLen, dim));
    if (hasHoles) {
        for (let i = 0, len = holeIndices.length; i < len; i++) {
            const start = holeIndices[i] * dim;
            const end = i < len - 1 ? holeIndices[i + 1] * dim : data.length;
            polygonArea -= Math.abs(signedArea(data, start, end, dim));
        }
    }

    let trianglesArea = 0;
    for (let i = 0; i < triangles.length; i += 3) {
        const a = triangles[i] * dim;
        const b = triangles[i + 1] * dim;
        const c = triangles[i + 2] * dim;
        trianglesArea += Math.abs(
            (data[a] - data[c]) * (data[b + 1] - data[a + 1]) -
            (data[a] - data[b]) * (data[c + 1] - data[a + 1]));
    }

    return polygonArea === 0 && trianglesArea === 0 ? 0 :
        Math.abs((trianglesArea - polygonArea) / polygonArea);
}

function signedArea(data, start, end, dim) {
    let sum = 0;
    for (let i = start, j = end - dim; i < end; i += dim) {
        sum += (data[j] - data[i]) * (data[i + 1] + data[j + 1]);
        j = i;
    }
    return sum;
}

// turn a polygon in a multi-dimensional array form (e.g. as in GeoJSON) into a form Earcut accepts
export function flatten(data) {
    const vertices = [];
    const holes = [];
    const dimensions = data[0][0].length;
    let holeIndex = 0;
    let prevLen = 0;

    for (const ring of data) {
        for (const p of ring) {
            for (let d = 0; d < dimensions; d++) vertices.push(p[d]);
        }
        if (prevLen) {
            holeIndex += prevLen;
            holes.push(holeIndex);
        }
        prevLen = ring.length;
    }
    return {vertices, holes, dimensions};
}
