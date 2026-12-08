/* eslint-disable */
// copy of mapbox/earcut version 3.0.2
// https://github.com/mapbox/earcut/tree/v3.0.2 (ISC License)
// [T41] 구멍 처리 함수(eliminateHoles·eliminateHole·findHoleBridge·sectorContainsSector·compareXYSlope·getLeftmost) 제거 — 워커는 earcut(P, null, 2)만 호출

const { min, max } = Math;

export default function earcut(data) {
    let outerNode = linkedList(data);
    const triangles = [];
    if (!outerNode || outerNode.n === outerNode.p) return triangles;
    earcutLinked(outerNode, triangles, 0);
    return triangles;
}

function linkedList(data) {
    let last;
    if (signedArea(data, 0, data.length, 2) > 0) {
        for (let i = 0; i < data.length; i += 2) last = insertNode(i / 2, data[i], data[i + 1], last);
    } else {
        for (let i = data.length - 2; i >= 0; i -= 2) last = insertNode(i / 2, data[i], data[i + 1], last);
    }
    if (last && equals(last, last.n)) {
        removeNode(last);
        last = last.n;
    }
    return last;
}

function filterPoints(start, end) {
    if (!start) return start;
    if (!end) end = start;
    let p = start, again;
    do {
        again = false;
        if (equals(p, p.n) || area(p.p, p, p.n) === 0) {
            removeNode(p);
            p = end = p.p;
            if (p === p.n) break;
            again = true;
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
            else if (pass === 1) earcutLinked(cureLocalIntersections(filterPoints(ear), triangles), triangles, 2);
            else if (pass === 2) splitEarcut(ear, triangles);
            break;
        }
    }
}

function isEar(ear) {
    const a = ear.p, b = ear, c = ear.n;
    if (area(a, b, c) >= 0) return false;
    const ax = a.x, bx = b.x, cx = c.x, ay = a.y, by = b.y, cy = c.y;
    const x0 = min(ax, bx, cx), y0 = min(ay, by, cy), x1 = max(ax, bx, cx), y1 = max(ay, by, cy);
    let p = c.n;
    while (p !== a) {
        if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 &&
            !(ax === p.x && ay === p.y) &&
            (cx - p.x) * (ay - p.y) >= (ax - p.x) * (cy - p.y) &&
            (ax - p.x) * (by - p.y) >= (bx - p.x) * (ay - p.y) &&
            (bx - p.x) * (cy - p.y) >= (cx - p.x) * (by - p.y) &&
            area(p.p, p, p.n) >= 0) return false;
        p = p.n;
    }
    return true;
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

function splitEarcut(start, triangles) {
    let a = start;
    do {
        let b = a.n.n;
        while (b !== a.p) {
            if (a.i !== b.i && isValidDiagonal(a, b)) {
                let c = splitPolygon(a, b);
                a = filterPoints(a, a.n);
                c = filterPoints(c, c.n);
                earcutLinked(a, triangles, 0);
                earcutLinked(c, triangles, 0);
                return;
            }
            b = b.n;
        }
        a = a.n;
    } while (a !== start);
}

function isValidDiagonal(a, b) {
    return a.n.i !== b.i && a.p.i !== b.i && !intersectsPolygon(a, b) &&
           (locallyInside(a, b) && locallyInside(b, a) && middleInside(a, b) &&
            (area(a.p, a, b.p) || area(a, b.p, b)) ||
            equals(a, b) && area(a.p, a, a.n) > 0 && area(b.p, b, b.n) > 0);
}

const area = (p, q, r) => (q.y - p.y) * (r.x - q.x) - (q.x - p.x) * (r.y - q.y);
const equals = (a, b) => a.x === b.x && a.y === b.y;
const sign = n => n > 0 ? 1 : n < 0 ? -1 : 0;
const onSegment = (p, q, r) => q.x <= max(p.x, r.x) && q.x >= min(p.x, r.x) && q.y <= max(p.y, r.y) && q.y >= min(p.y, r.y);

function intersects(p1, q1, p2, q2) {
    const o1 = sign(area(p1, q1, p2)), o2 = sign(area(p1, q1, q2)), o3 = sign(area(p2, q2, p1)), o4 = sign(area(p2, q2, q1));
    return (o1 !== o2 && o3 !== o4) ||
        (!o1 && onSegment(p1, p2, q1)) || (!o2 && onSegment(p1, q2, q1)) ||
        (!o3 && onSegment(p2, p1, q2)) || (!o4 && onSegment(p2, q1, q2));
}

function intersectsPolygon(a, b) {
    let p = a;
    do {
        if (p.i !== a.i && p.n.i !== a.i && p.i !== b.i && p.n.i !== b.i && intersects(p, p.n, a, b)) return true;
        p = p.n;
    } while (p !== a);
    return false;
}

const locallyInside = (a, b) => area(a.p, a, a.n) < 0 ?
    area(a, b, a.n) >= 0 && area(a, a.p, b) >= 0 :
    area(a, b, a.p) < 0 || area(a, a.n, b) < 0;

function middleInside(a, b) {
    let p = a, inside = false;
    const px = (a.x + b.x) / 2, py = (a.y + b.y) / 2;
    do {
        if (((p.y > py) !== (p.n.y > py)) && p.n.y !== p.y &&
                (px < (p.n.x - p.x) * (py - p.y) / (p.n.y - p.y) + p.x)) inside = !inside;
        p = p.n;
    } while (p !== a);
    return inside;
}

function splitPolygon(a, b) {
    const a2 = createNode(a.i, a.x, a.y), b2 = createNode(b.i, b.x, b.y), an = a.n, bp = b.p;
    a.n = b; b.p = a;
    a2.n = an; an.p = a2;
    b2.n = a2; a2.p = b2;
    bp.n = b2; b2.p = bp;
    return b2;
}

function insertNode(i, x, y, last) {
    const p = createNode(i, x, y);
    if (!last) p.p = p.n = p;
    else { p.n = last.n; p.p = last; last.n.p = p; last.n = p; }
    return p;
}

const removeNode = p => { p.n.p = p.p; p.p.n = p.n; };
const createNode = (i, x, y) => ({ i, x, y, p: null, n: null });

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
