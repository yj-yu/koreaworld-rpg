"""Sculpt the outdoor animals in metres, nose towards +Z. Run from repository root.
Python 3.9, numpy 2.0, scikit-image 0.24, fast-simplification 0.1.12.
Reference photos: Seoul Facilities Corporation /childrenpark/guidance/animal/zone_*.jsp.
All shapes and proportions are original estimates. Only the mesh and rig ship.
"""

import json
import struct
from pathlib import Path

import fast_simplification as decimate
import numpy as np
from skimage.measure import marching_cubes

models = {}
payload = bytearray()
black, ivory, chocolate = "201b19", "f4e6cc", "513728"


def start(name, colour, resolution, faces, blend):
    global species, coat, pitch, budget, softness, bones, shapes, details
    species, coat, pitch, budget, softness = name, colour, resolution, faces, blend
    bones, shapes, details = {"body": ("", 0, 0, 0)}, [], []


def bone(key, x, y, z, parent="body"):
    bones[key] = (parent, x, y, z)
    return key


def mass(x, y, z, w, h, d, angle=0, joint="body", mix=None):
    # Ellipsoid in the sagittal plane. Blend radii are in world metres.
    shapes.append(
        (np.array([x, y, z]), np.array([w, h, d]), np.radians(angle), joint, softness if mix is None else mix)
    )


def bead(x, y, z, w, h, d, colour, joint="head", segments=7):
    details.append(((x, y, z), (w, h, d), colour, joint, segments))


def eyes(x, y, z, r):
    for s in [-1, 1]:
        bead(s * x, y, z, r, 0.85 * r, r, "171416")
        bead(s * (x + 0.56 * r), y + 0.28 * r, z + 0.74 * r, 0.21 * r, 0.21 * r, 0.21 * r, "fffbef", segments=4)


def rgb(c):
    return np.frombuffer(bytes.fromhex(c), np.uint8).astype(float)


def field(P, paint=False):
    D = np.full(P.shape[:-1], 10.0, np.float32)
    W = np.zeros((len(P), len(bones))) if paint else None
    for centre, size, angle, joint, k in shapes:
        if paint:
            region = np.s_[:]
        else:
            span = np.array([size[0], max(size[1:]), max(size[1:])]) + k + pitch * 4
            region = tuple(
                slice(max(0, int(a)), int(b) + 1)
                for a, b in zip((centre - span - origin) / pitch, (centre + span - origin) / pitch)
            )
        local = P[region] - centre
        x, y, z = np.moveaxis(local, -1, 0)
        c, s = np.cos(angle), np.sin(angle)
        q = np.stack((x, c * y + s * z, c * z - s * y), axis=-1) / size
        q2 = q * q
        # Local distance to the surface, close to one metre per metre along a normal.
        length = np.sqrt(q2.sum(axis=-1))
        dist = (length - 1) * np.maximum(length, 0.01) / np.maximum(np.sqrt((q2 / size**2).sum(axis=-1)), 0.01)
        old = D[region]
        f = np.clip(0.5 + 0.5 * (old - dist) / k, 0, 1)
        D[region] = old * (1 - f) + dist * f - k * f * (1 - f)
        if paint:
            W *= 1 - f[:, None]
            W[:, list(bones).index(joint)] += f
    return W if paint else D


def bake(markings):
    global origin
    extents = [np.array([w[0], max(w[1:]), max(w[1:])]) + k for _, w, _, _, k in shapes]
    centres = np.array([s[0] for s in shapes])
    origin = np.min(centres - extents, axis=0) - pitch * 3
    end = np.max(centres + extents, axis=0) + pitch * 3
    grid = np.stack(
        np.meshgrid(*(np.arange(a, b, pitch, dtype=np.float32) for a, b in zip(origin, end)), indexing="ij"),
        axis=-1,
    )
    verts, faces, _, _ = marching_cubes(field(grid), 0, allow_degenerate=False)
    verts, faces = decimate.simplify(verts.astype(float), faces.copy(), target_count=budget)
    verts = verts * pitch + origin
    # Orient consistently using the signed volume; accumulate area-weighted normals.
    a, b, c = verts[faces].transpose(1, 0, 2)
    if (a * np.cross(b, c)).sum() < 0:
        faces = faces[:, ::-1].copy()
    normals = np.zeros_like(verts)
    a, b, c = verts[faces].transpose(1, 0, 2)
    for ids in faces.T:
        np.add.at(normals, ids, np.cross(b - a, c - a))
    normals /= np.maximum(np.linalg.norm(normals, axis=1, keepdims=True), 1e-9)
    weights = field(verts, True)
    ids = np.argsort(-weights, axis=1)[:, :2]
    w = np.take_along_axis(weights, ids, axis=1)
    blend = w[:, 1] / w.sum(axis=1)
    colours = np.tile(rgb(coat), (len(verts), 1))

    def mark(mask, colour):
        alpha = np.clip(mask, 0, 1)[:, None]
        colours[:] = colours * (1 - alpha) + rgb(colour) * alpha

    x, y, z = verts.T
    markings(mark, abs(x), y, z)
    # Darken the underside, reveal fur round the shoulders and haunches.
    colours *= (1 + 0.09 * normals[:, 1] - 0.028 * np.cos(28 * z + 7 * y))[:, None]
    out = []

    def vertex(p, n, c, i, j, f):
        out.append(
            struct.pack(
                "<3h3b6B",
                *np.rint(p * 9000).astype(int),
                *np.rint(n * 127).astype(int),
                *np.clip(c, 0, 255).astype(int),
                int(i),
                int(j),
                round(f * 255)
            )
        )

    for p, n, col, (i, j), f in zip(verts, normals, colours, ids, blend):
        vertex(p, n, col, i, j, f)
    tris = faces.tolist()
    for centre, size, col, key, N in details:
        first = len(out)
        rows = max(3, N // 2 + 1)
        for j in range(rows + 1):
            for i in range(N):
                a, t = i * 2 * np.pi / N, j * np.pi / rows
                n = np.array([np.cos(a) * np.sin(t), np.cos(t), np.sin(a) * np.sin(t)])
                vertex(centre + n * size, n, rgb(col), list(bones).index(key), 0, 0)
                if j:
                    a = first + (j - 1) * N + i
                    b = first + (j - 1) * N + (i + 1) % N
                    if j > 1:
                        tris.append([a, b, a + N])
                    if j < rows:
                        tris.append([b, b + N, a + N])
    models[species] = [bones, len(out), len(tris)]
    payload.extend(b"".join(out))
    payload.extend(np.array(tris, dtype="<u2").tobytes())
    print(species, len(out), len(tris), flush=True)


def four_legs(x, hip, front, back, width, foot, hoof=False):
    for side in [-1, 1]:
        for ahead in [True, False]:
            z = front if ahead else back
            X = x * side
            sign = -1 if ahead else 1
            r = width
            key = bone(("front" if ahead else "rear") + str(side), X, hip, z)
            shin = bone("shin" + key, X, hip * 0.49, z + sign * r * 0.46, key)
            mass(X, hip * 0.94, z, r * 1.26, hip * 0.42, r * 1.59, 0, key)
            mass(X, hip * 0.65, z + sign * r * 0.36, r * 0.85, hip * 0.26, r * 0.99, -sign * 12, key)
            mass(X, hip * 0.42, z, r * 0.72, hip * 0.22, r * 0.73, sign * 18, shin)
            mass(X, hip * 0.23, z - sign * r * 0.35, r * 0.597, hip * 0.218, r * 0.59, -sign * 5, shin)
            mass(
                X, foot * 0.51, z + 0.19 * r, r * 0.89, foot * 0.55, r * (1.04 if hoof else 1.22), 0, shin, 0.39 * r
            )


def elephant():
    start("elephant", "87786e", 0.035, 3960, 0.164)
    mass(0, 1.69, -0.31, 0.813, 0.99, 1.35, 4)
    mass(0, 1.74, 0.69, 0.664, 0.828, 0.79, -6)
    mass(0, 1.62, -1.02, 0.683, 0.805, 0.68)
    for side in [-1, 1]:
        for ahead in [True, False]:
            X = side * 0.388
            z = 0.81 if ahead else -1.02
            key = bone(("front" if ahead else "rear") + str(side), X, 1.57, z)
            shin = bone("shin" + key, X, 0.82, z, key)
            mass(X, 1.41, z, 0.341 if ahead else 0.392, 0.784, 0.418 if ahead else 0.487, -5, key, 0.224)
            mass(X, 0.98, z, 0.261, 0.488, 0.302, 4, key)
            mass(X, 0.552, z - 0.03, 0.214, 0.52, 0.236, 3, shin, 0.077)
            mass(X, 0.144, z + 0.014, 0.252, 0.21, 0.278, 0, shin, 0.064)
            for a in [-0.78, -0.24, 0.3, 0.84]:
                bead(
                    X + 0.217 * np.sin(a),
                    0.088,
                    z + 0.024 + 0.224 * np.cos(a),
                    0.063,
                    0.061,
                    0.045,
                    "b5a18a",
                    shin,
                    5,
                )
    head = bone("head", 0, 2.04, 1.13)
    mass(0, 2.062, 1.215, 0.546, 0.656, 0.68, -4, head, 0.207)
    mass(0, 1.865, 1.542, 0.437, 0.497, 0.404, 0, head)
    mass(0, 1.54, 1.635, 0.216, 0.218, 0.225, 27, head, 0.075)
    for s in [-1, 1]:
        mass(s * 0.169, 2.386, 1.436, 0.321, 0.39, 0.388, -10, head, 0.1)
        mass(s * 0.372, 2.118, 1.726, 0.126, 0.059, 0.145, 20, head, 0.082)
        mass(s * 0.241, 1.778, 1.754, 0.143, 0.251, 0.157, 21, head, 0.074)
        ear = bone("ear" + str(s), s * 0.441, 2.28, 1.27, head)
        # An ear fans back, then folds inwards to the jaw.
        mass(s * 0.572, 2.106, 1.204, 0.147, 0.479, 0.513, 9, ear, 0.057)
        mass(s * 0.739, 2.02, 1.026, 0.121, 0.412, 0.457, 12, ear, 0.049)
        mass(s * 0.678, 1.797, 1.318, 0.113, 0.289, 0.28, 1, ear, 0.041)
        mass(s * 0.715, 2.373, 1.148, 0.089, 0.079, 0.401, -7, ear, 0.05)
    eyes(0.443, 2.048, 1.782, 0.049)
    prev = head
    curve = [
        (2.127, 1.834, 0.239),
        (1.986, 1.923, 0.212),
        (1.82, 2.003, 0.192),
        (1.653, 2.069, 0.176),
        (1.49, 2.124, 0.16),
        (1.32, 2.163, 0.149),
        (1.167, 2.182, 0.14),
        (1.019, 2.183, 0.127),
        (0.887, 2.18, 0.12),
        (0.756, 2.166, 0.112),
        (0.629, 2.145, 0.102),
        (0.51, 2.13, 0.097),
        (0.403, 2.13, 0.092),
        (0.302, 2.147, 0.086),
        (0.227, 2.196, 0.083),
        (0.19, 2.276, 0.08),
        (0.21, 2.352, 0.074),
        (0.272, 2.399, 0.071),
    ]
    for i, (y, z, r) in enumerate(curve):
        if i in [2, 6, 10, 14]:
            prev = bone("trunk" + str(i // 4), 0, y, z, prev)
        mass(0, y, z, r, r * 1.41, r * 1.08, 0, prev, r * 0.59)
    for s in [-1, 1]:
        bead(s * 0.031, 0.352, 2.405, 0.019, 0.013, 0.024, "342721", prev, 5)
    tail = bone("tail", 0, 1.924, -1.51)
    mass(0, 1.522, -1.706, 0.046, 0.55, 0.053, 9, tail, 0.041)
    mass(0, 1.015, -1.788, 0.041, 0.25, 0.052, 3, tail, 0.03)
    bead(0, 0.764, -1.805, 0.053, 0.17, 0.062, "3b3029", tail)

    def paint(m, x, y, z):
        m((0.57 - y) * 1.9, "635447")
        m((x - 0.547) * 6 * (z > 0.65), "756258")
        m((x - 0.66) * 8 * (z > 1.14) * (y < 1.83), "99786a")
        m((0.031 - abs(y - 1.537)) * 28 * (z > 1.684), "362920")
        m((z - 1.95) * 1.8 * (y < 0.48), "a77f6d")
        m((0.142 - np.hypot(y - 2.04, z - 1.78)) * 6 * (x > 0.33), "594333")

    bake(paint)


def quadruped(kind):
    # Length, withers, belly radii, ankle, coat. The hocks, muzzles and
    # necks have independent profiles; the back and pelvis blend into the legs.
    L, Y, W, H, R, C = {
        "bear": (0.835, 0.763, 0.365, 0.397, 0.134, "322922"),
        "pony": (0.766, 0.817, 0.292, 0.332, 0.078, "924421"),
        "alpaca": (0.616, 0.927, 0.273, 0.323, 0.073, "ddbd8c"),
        "fox": (0.409, 0.42, 0.112, 0.134, 0.039, "bb5126"),
    }[kind]
    bear, pony, alpaca, fox = [kind == k for k in ("bear", "pony", "alpaca", "fox")]
    start(kind, C, L / 39, 1740 if not bear else 2180, W * 0.38)
    mass(0, Y, -0.04 * L, W, H, L)
    mass(0, Y + 0.13 * H, -L * 0.613, W * 0.94, H * 1.02, L * 0.465)
    mass(0, Y + 0.14 * H, L * 0.59, W * 0.945, H * 1.06, L * 0.507)
    four_legs(W * 0.605, Y * 0.96, L * 0.64, -L * 0.666, R, R * (1.13 if bear else 1.23), pony or alpaca)
    neck, reach, w, angle = {
        "bear": (0.215, 0.527, 0.222, 13),
        "fox": (0.177, 0.236, 0.109, 7),
        "pony": (0.48, 0.327, 0.158, 36),
        "alpaca": (0.714, 0.175, 0.139, 9),
    }[kind]
    base = L * 0.57
    n = bone("neck", 0, Y + 0.15 * H, base)
    head = bone("head", 0, Y + neck, base + reach, n)
    y, z = Y + neck, base + reach
    mass(
        0,
        Y + neck * 0.48,
        base + reach * 0.46,
        W * (0.61 if alpaca else 0.788),
        np.hypot(neck, reach) * 0.689,
        W * 0.73,
        np.degrees(np.arctan2(reach, neck)),
        n,
    )
    mass(0, y, z, w, w * 1.05, w * 1.16, angle, head, w * 0.39)
    long = 1.32 if pony else 0.98
    snout = 1.34 if pony else 1.09
    m = w * (0.51 if fox else 0.626)
    mass(0, y - w * (0.764 if pony else 0.34), z + w * snout, m, m, long * w, angle, head, w * 0.26)
    tip = z + (2.34 if pony else 2.0) * w
    low = y - w * (1.43 if pony else 0.49)
    if pony:
        mass(0, low, tip - 0.182 * w, 0.083, 0.073, 0.091, angle, head, 0.034)
        for s in [-1, 1]:
            bead(s * 0.055, low + 0.018, tip + 0.034, 0.017, 0.013, 0.013, black)
        mass(0, Y + 0.35, base + 0.044, 0.087, 0.372, 0.116, 37, n, 0.028)
        mass(0, y + 0.098, z - 0.061, 0.101, 0.099, 0.134, -18, head, 0.019)
    else:
        bead(0, low + w * 0.134, tip - 0.06 * w, w * 0.329, w * 0.22, w * 0.215, black)
    for s in [-1, 1]:
        ear = bone("ear" + str(s), s * w * 0.713, y + w * 0.67, z - 0.103 * w, head)
        if bear:
            mass(s * 0.17, y + 0.185, z - 0.029, 0.078, 0.082, 0.063, 0, ear, 0.022)
            bead(s * 0.172, y + 0.187, z + 0.024, 0.048, 0.051, 0.019, "694f3a", ear)
        else:
            rise = 1.66 if alpaca else 1.48
            mass(s * w * 0.637, y + w * 0.97, z - 0.209 * w, w * 0.395, w * 0.566, w * 0.301, 9, ear, w * 0.119)
            mass(
                s * w * 0.746,
                y + w * 1.31,
                z - 0.291 * w,
                w * 0.247,
                w * (rise - 1.09),
                w * 0.18,
                12,
                ear,
                w * 0.157,
            )
            bead(s * w * 0.689, y + 1.224 * w, z - 0.038 * w, w * 0.177, w * 0.325, w * 0.073, "72493a", ear)
        if fox:
            mass(s * 0.068, y - 0.032, z - 0.031, 0.054, 0.077, 0.104, 8, head, 0.034)
    eyes(0.798 * w, y + 0.093 * w, z + 0.662 * w, w * 0.153)
    tail = bone("tail", 0, Y + 0.17 * H, -L * 0.87)
    if fox:
        mass(0, 0.356, -0.52, 0.072, 0.071, 0.25, -20, tail, 0.034)
        mass(0, 0.274, -0.718, 0.095, 0.101, 0.214, -6, tail, 0.059)
        mass(0, 0.27, -0.88, 0.059, 0.066, 0.145, 9, tail, 0.04)
    elif pony:
        mass(0, Y - 0.073, -L * 1.092, 0.085, 0.26, 0.081, 17, tail, 0.033)
        mass(0, Y - 0.385, -0.91, 0.113, 0.298, 0.079, 7, tail, 0.044)
    else:
        mass(0, Y + 0.03, -L, 0.09, 0.104, 0.104, 0, tail, 0.042)

    def paint(m, x, h, d):
        m((R * 1.27 - h) * 51, black)
        if bear:
            m((d - z - 0.107) * 14, "87654c")
            m((0.064 - abs(h - 0.642 - x * 0.667)) * 115 * (d > 0.656) * (x < 0.28), ivory)
        if fox:
            m((0.256 - h) * 19, black)
            m((0.01 - abs(h - y) + 0.093) * 12 * (d > z + 0.11) * np.clip((y - h - 0.02) * 26, 0, 1), ivory)
            m((0.331 - h) * 22 * (d > -0.361) * (d < 0.38) * (h > 0.233), ivory)
            m((0.527 - h) * 21 * (d > 0.35) * (d < 0.57) * (h > 0.26), ivory)
            m((-0.777 - d) * 21, ivory)
            m((h - 0.69) * 46, black)
        if pony:
            m((d - z - 0.19) * 11, "50352b")
            m((0.04 - x) * 55 * (d > z + 0.125) * (h > low), "ead0a0")
            m(
                (h - Y - 0.22) * 14 * (d < z - 0.01) * (d > base - 0.28) * (h > Y + 1.35 * (d - base) + 0.16),
                chocolate,
            )
            m((-d - L) * 16, chocolate)
        if alpaca:
            m((d - z - 0.08) * 12, ivory)
            m((h - y - 0.088) * 7, ivory)

    bake(paint)


def upright(roo):
    start("kangaroo" if roo else "meerkat", "ad6236" if roo else "bca076", 0.019, 1580, 0.052)
    mass(0, 0.678, -0.069, 0.235, 0.407, 0.268, 14)
    mass(0, 1.018, 0.037, 0.192, 0.343, 0.19, 13)
    mass(0, 1.29, 0.142, 0.129, 0.244, 0.135, 25)
    head = bone("head", 0, 1.427, 0.205)
    mass(0, 1.476, 0.218, 0.152 if roo else 0.179, 0.157, 0.178, 4, head)
    mass(0, 1.438, 0.371, 0.091, 0.094, 0.18, 12, head)
    bead(0, 1.432, 0.528, 0.066, 0.043, 0.038, black)
    eyes(0.116, 1.497, 0.332, 0.031)
    for s in [-1, 1]:
        if roo:
            ear = bone("ear" + str(s), s * 0.087, 1.571, 0.179, head)
            mass(s * 0.104, 1.676, 0.12, 0.06, 0.183, 0.057, -30, ear, 0.016)
            bead(s * 0.11, 1.671, 0.177, 0.031, 0.101, 0.027, "805348", ear)
            mass(s * 0.188, 0.546, -0.007, 0.147, 0.364, 0.223, -32)
            mass(s * 0.201, 0.254, -0.036, 0.073, 0.264, 0.082, 43)
            mass(s * 0.199, 0.064, 0.038, 0.076, 0.066, 0.318)
        else:
            mass(s * 0.158, 1.503, 0.145, 0.071, 0.069, 0.062, 0, head, 0.024)
            mass(s * 0.132, 0.398, -0.049, 0.109, 0.248, 0.13, 7)
            mass(s * 0.138, 0.179, -0.08, 0.059, 0.163, 0.068)
            mass(s * 0.137, 0.055, 0.048, 0.073, 0.053, 0.174)
        # Forepaws fold at the wrists.
        mass(s * 0.157, 1.007, 0.169, 0.069, 0.183, 0.081, -23)
        mass(s * 0.174, 0.896, 0.281, 0.054, 0.064, 0.141, -13)
        mass(s * 0.166, 0.826, 0.383, 0.047, 0.096, 0.037, 17)
    tail = bone("tail", 0, 0.553, -0.232)
    mass(0, 0.358, -0.445, 0.146 if roo else 0.079, 0.128, 0.418, -31, tail)
    mass(0, 0.111, -0.898, 0.079, 0.076, 0.454, -8, tail)

    def paint(m, x, y, z):
        m((z - 0.128 + x * 0.21) * 12 * (y > 0.357) * (y < 1.411) * (x < 0.15), ivory)
        m((0.12 - y) * 8 * (z > -0.33), chocolate)
        m((z - 0.348) * 18 * (y < 0.902) * (y > 0.66), chocolate)
        if not roo:
            m((0.081 - np.hypot(y - 1.49, z - 0.328)) * 35 * (x > 0.066), chocolate)
            m((x - 0.162) * 32 * (y > 1.411), chocolate)
            m((np.sin(y * 39 - abs(x) * 17) + 0.2) * 0.46 * (z < -0.181) * (y > 0.52), "765638")
        else:
            m((y - 1.731) * 12, chocolate)
            m((0.71 - y) * 3 * (z < -0.305), "998373")

    bake(paint)


def swimmer(seal):
    start("seal" if seal else "otter", "98978e" if seal else "69432c", 0.021, 1450, 0.071)
    w = 0.312 if seal else 0.247
    mass(0, 0, -0.106, w, w * 0.936, 0.765)
    mass(0, 0.099, 0.383, w * 0.747, w * 0.781, 0.384, -26)
    head = bone("head", 0, 0.224, 0.572)
    mass(0, 0.246, 0.667, 0.215, 0.198, 0.242, 7, head)
    mass(0, 0.203, 0.851, 0.14, 0.106, 0.123, 0, head, 0.033)
    for s in [-1, 1]:
        mass(s * 0.263, -0.066, 0.084, 0.113, 0.082, 0.247, -15)
        if not seal:
            mass(s * 0.182, 0.332, 0.59, 0.046, 0.047, 0.041, 0, head, 0.015)
        for j in range(3):
            bead(s * 0.087, 0.211 + j * 0.021, 0.941, 0.008, 0.007, 0.01, chocolate)
    eyes(0.139, 0.284, 0.825, 0.034)
    bead(0, 0.254, 0.951, 0.048, 0.036, 0.044, black)
    tail = bone("tail", 0, 0.012, -0.541)
    if seal:
        for s in [-1, 1]:
            mass(s * 0.109, 0, -0.913, 0.122, 0.078, 0.301, 0, tail)
    else:
        mass(0, 0.01, -0.936, 0.087, 0.092, 0.524, 0, tail)

    def paint(m, x, y, z):
        m((z - 0.794) * 11 * (y < 0.274), ivory)
        m((0.17 - y) * 9 * (z > 0.452), ivory if not seal else "cecabd")
        m((-z - 0.762) * 4, "48453e" if seal else chocolate)

    bake(paint)


def gibbon():
    start("gibbon", "bcb7a8", 0.015, 1540, 0.048)
    mass(0, 0.051, 0, 0.144, 0.283, 0.123)
    mass(0, 0.224, 0, 0.213, 0.165, 0.156)
    mass(0, -0.136, -0.023, 0.167, 0.131, 0.123)
    head = bone("head", 0, 0.315, 0)
    mass(0, 0.439, 0.022, 0.16, 0.189, 0.157, 0, head)
    mass(0, 0.415, 0.132, 0.127, 0.127, 0.089, 0, head)
    for s in [-1, 1]:
        mass(s * 0.19, 0.373, 0.009, 0.065, 0.22, 0.073)
        mass(s * 0.239, 0.599, 0.021, 0.058, 0.158, 0.061)
        mass(s * 0.283, 0.785, 0.014, 0.051, 0.173, 0.058)
        mass(s * 0.312, 0.943, 0, 0.057, 0.068, 0.065)
        leg = bone("rear" + str(s), s * 0.093, -0.131, 0)
        mass(s * 0.093, -0.247, 0.061, 0.079, 0.179, 0.09, 33, leg)
        mass(s * 0.098, -0.458, 0.083, 0.057, 0.189, 0.062, -13, leg)
        mass(s * 0.097, -0.624, 0.084, 0.052, 0.049, 0.107, 0, leg)
        bead(s * 0.055, 0.468, 0.204, 0.033, 0.022, 0.015, "755e47")
    eyes(0.055, 0.466, 0.211, 0.016)
    bead(0, 0.427, 0.221, 0.033, 0.02, 0.014, black)

    def paint(m, x, y, z):
        m((z - 0.121) * 19 * (y > 0.305), "372f2a")
        m((y - 0.496) * 84 * (y < 0.555) * (z > 0.086), ivory)
        m((y - 0.865) * 17 + (y < -0.565), black)

    bake(paint)


if __name__ == "__main__":
    elephant()
    for kind in ("bear", "fox", "pony", "alpaca"):
        quadruped(kind)
    upright(True)
    upright(False)
    swimmer(False)
    swimmer(True)
    gibbon()
    header = json.dumps(models, separators=(",", ":")).encode()
    Path("public/models/neungdong-herd.bin").write_bytes(struct.pack("<I", len(header)) + header + payload)
