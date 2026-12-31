"""Original bind poses for the indoor exhibits. Same units and toolchain as bake-neungdong.py.
Species and visual references in public/sights/neungdong/gallery.js. Individual markings,
poses, proportions and the choice of parrot species are artistic estimates.
"""

import importlib
import json
import struct
from pathlib import Path
import numpy as np

kit = importlib.import_module("bake-neungdong")
start, bone, mass, bead, bake = kit.start, kit.bone, kit.mass, kit.bead, kit.bake


def monkey(tuft):
    # Feet on the crown of a limb. Scale the smaller marmoset at placement.
    start("marmoset" if tuft else "squirrel", "826451" if tuft else "a68043", 0.005, 4260, 0.016)
    bone("head", 0, 0.284, 0.05)
    mass(0, 0.176, -0.028, 0.076, 0.148, 0.081, 24)
    mass(0, 0.115, -0.072, 0.087, 0.088, 0.084)
    mass(0, 0.266, 0.022, 0.066, 0.079, 0.066, 20)
    mass(0, 0.344, 0.068, 0.087, 0.088, 0.082, 16, "head")
    mass(0, 0.337, 0.112, 0.076, 0.066, 0.057, 10, "head")
    mass(0, 0.304, 0.154, 0.044, 0.036, 0.036, 10, "head")
    for s in (-1, 1):
        mass(s * 0.073, 0.09, -0.012, 0.041, 0.051, 0.089, -24)
        mass(s * 0.073, 0.056, -0.024, 0.026, 0.027, 0.073, 23)
        mass(s * 0.077, 0.019, -0.006, 0.025, 0.016, 0.054, 0, mix=0.007)
        mass(s * 0.067, 0.216, 0.052, 0.029, 0.075, 0.031, -1)
        mass(s * 0.066, 0.115, 0.09, 0.022, 0.086, 0.024, -32, mix=0.009)
        mass(s * 0.066, 0.048, 0.14, 0.021, 0.042, 0.023, -7, mix=0.007)
        for finger in range(4):
            bead(
                s * (0.05 + 0.0105 * finger),
                0.018,
                0.148,
                0.005,
                0.011,
                0.022,
                "4e352b" if tuft else "df9f55",
                "body",
                5,
            )
        mass(s * 0.084, 0.342, 0.057, 0.026, 0.032, 0.018, 15, "head", 0.006)
        if tuft:
            for j in range(5):
                mass(
                    s * (0.094 + 0.008 * np.sin(j * 0.74)),
                    0.349,
                    0.04 + j * 0.012,
                    0.019,
                    0.063 - 0.005 * j,
                    0.012,
                    23 - j * 10,
                    "head",
                    0.006,
                )
        else:
            bead(s * 0.091, 0.343, 0.071, 0.015, 0.02, 0.006, "a26450")
        # Almond eye sockets, iris, pupil and catchlight.
        for size, d, col in [(0.019, 0.157, "36231d"), (0.013, 0.164, "ab5e26"), (0.010, 0.168, "100d0e")]:
            bead(s * 0.033, 0.353, d, size, size * 0.92, size * 0.5, col, segments=10)
        bead(s * 0.03, 0.357, 0.173, 0.003, 0.003, 0.002, "ffffff", segments=5)
        bead(s * 0.009, 0.315, 0.188, 0.004, 0.003, 0.003, "110e0d")
    bead(0, 0.318, 0.184, 0.018, 0.01, 0.007, "251719", segments=9)
    bead(0, 0.294, 0.187, 0.021, 0.002, 0.002, "341b18")
    bone("tail", 0, 0.115, -0.129)
    bone("tip", 0, -0.116, -0.253, "tail")
    # Cubic tail bends behind the branch before dropping below the feet.
    for j in range(28):
        t = j / 27
        r = 0.023 - 0.007 * t
        mass(
            0.066 * t * t,
            0.133 - 0.49 * t * t,
            -0.112 - 0.14 * np.sin(t * 2.2),
            r,
            r,
            r,
            0,
            "tail" if t < 0.69 else "tip",
            0.009,
        )

    def face(mark, x, y, z):
        hand = (z > 0.04) & (x > 0.039) & (y < 0.21)
        mark(hand | ((y < 0.038) & (z > -0.10)), "6e4b39" if tuft else "efa334")
        mark((x < 0.052) & (z > 0.017) & (y > 0.125), "c5b8a1" if tuft else "ffe8b1")
        if tuft:
            mark((np.sin(y * 146 + z * 53 + np.cos(x * 71)) > 0.35) & (z < 0.01), "c6b29b")
            mark((np.sin(85 * y + 48 * z) > 0.0) & (z < -0.16), "292421")
        else:
            mark(y < -0.22, "302625")
        mark(y > 0.28, "342723" if tuft else "654733")
        mark((y > 0.28) & (z > 0.095), "4e3930" if tuft else "fff3ce")
        mark((z > 0.128) & (y > 0.347 + 0.055 * np.sin(26 * x + 0.48)), "2a2320" if tuft else "745030")
        mark((x < 0.023) & (z > 0.126) & (y > 0.371), "fff1d9" if tuft else "725036")
        mark((x > 0.074) & (y > 0.283), "fff4dd")
        mark((z > 0.151) & (y < 0.33) & (y > 0.25), "a86e51" if tuft else "392823")
        mark((z > 0.162) & (y < 0.29) & (y > 0.25), "d09978")

    bake(face)


def waterbird(kind):
    crane, pelican = kind == "crane", kind == "pelican"
    start(kind, "faf5ea" if crane else "f7dad1" if pelican else "c1c7c9", 0.012, 4680, 0.042)
    h = 0.68 if crane else 0.34 if pelican else 0.235
    r = 1 if crane else 1.22 if pelican else 0.58
    mass(0, h, 0, 0.181 * r, 0.22 * r, 0.392 * r, 6)
    mass(0, h + 0.008 * r, 0.235 * r, 0.162 * r, 0.192 * r, 0.196 * r, 10)
    mass(0, h + 0.044 * r, -0.349 * r, 0.132 * r, 0.056 * r, 0.184 * r, 2)
    for s in [-1, 1]:
        mass(0.146 * r * s, h + 0.032 * r, -0.036 * r, 0.083 * r, 0.142 * r, 0.313 * r, -7)
        for i in range(5):
            mass(
                s * (0.163 - 0.019 * i) * r,
                h + (0.055 - 0.022 * i) * r,
                (-0.26 - 0.021 * i) * r,
                0.034 * r,
                0.041 * r,
                0.21 * r,
                -24 + i * 4 if crane else 4,
                mix=0.015,
            )
        # The bare tarsus and the web or three separate toes remain slender.
        leg = "363339" if crane else "cb7960" if pelican else "ceaf48"
        x = s * 0.087 * r
        z = s * 0.073 * r
        mass(x, h - 0.163 * r, z, 0.048 * r, 0.121 * r, 0.055 * r, -11)
        top = h - 0.17 * r
        bead(x, top * 0.65, z, 0.014 * r, top * 0.39, 0.014 * r, leg, "body")
        bead(x, top * 0.29, z, 0.011 * r, top * 0.31, 0.011 * r, leg, "body")
        bead(x, top * 0.51, z, 0.019 * r, 0.024 * r, 0.019 * r, leg, "body")
        if pelican:
            bead(x, 0.013, z + 0.053, 0.062, 0.016, 0.098, leg, "body")
        for i in (-1, 0, 1):
            bead(x + i * 0.024 * r, 0.009, z + 0.051 * r, 0.008 * r, 0.009, 0.072 * r, leg, "body")
    bone("neck", 0, h + 0.077 * r, 0.238 * r)
    if crane:
        mass(0, 0.896, 0.326, 0.089, 0.174, 0.089, 29, "neck")
        mass(0, 1.091, 0.345, 0.058, 0.174, 0.057, -17, "neck", 0.024)
        mass(0, 1.26, 0.312, 0.051, 0.135, 0.054, 12, "neck", 0.025)
        Y, Z = 1.384, 0.375
    elif pelican:
        mass(0, 0.565, 0.39, 0.152, 0.245, 0.139, 25, "neck")
        mass(0, 0.756, 0.372, 0.102, 0.204, 0.11, -36, "neck")
        Y, Z = 0.905, 0.326
    else:
        mass(0, 0.337, 0.173, 0.096, 0.15, 0.091, -8, "neck")
        Y, Z = 0.446, 0.181
    bone("head", 0, Y - 0.045, Z, "neck")
    mass(0, Y, Z, 0.075 * r, 0.079 * r, 0.116 * r, 6, "head", 0.017)
    if pelican:
        mass(0, Y - 0.089, Z + 0.254, 0.084, 0.086, 0.23, 12, "head", 0.015)
        mass(0, Y - 0.042, Z + 0.269, 0.056, 0.036, 0.255, 10, "head", 0.012)
        bead(0, Y - 0.094, Z + 0.516, 0.019, 0.024, 0.015, "c45332")
    else:
        mass(0, Y - 0.009, Z + 0.171 * r, 0.025 * r, 0.028 * r, 0.136 * r, 5, "head", 0.007)
        mass(0, Y - 0.017, Z + 0.277 * r, 0.014 * r, 0.013 * r, 0.092 * r, 5, "head", 0.008)
    for s in (-1, 1):
        for c, rad, dx in [
            ("e0a471" if pelican else "b12b13", 0.016, 0.065),
            ("140f13", 0.011, 0.073),
            ("ffffee", 0.0027, 0.083),
        ]:
            bead(
                s * dx * r,
                Y + (0.022 if rad < 0.003 else 0.018) * r,
                Z + 0.047 * r,
                0.74 * rad * r,
                rad * r,
                rad * r,
                c,
            )

    def plumage(mark, x, y, z):
        outer = (x > 0.1 * r) & (z < -0.18 * r + 0.025 * np.cos(165 * x))
        mark(outer, "24242a" if crane else "bd9e96" if pelican else "757f91")
        mark(
            outer & (np.cos(x * 224 + z * 17 - y * 36) > 0.64),
            "50484b" if crane else "e9ddce" if pelican else "949ca8",
        )
        if crane:
            mark((y > 0.939) & (z > 0.215), "241e20")
            mark((y > 1.09) & (z < 0.335 - 0.022 * np.sin(24 * y)), "f6eee6")
            mark((y > 1.37) & (z < 0.40), "f4ecdc")
            mark(y > 1.442, "c51e20")
            mark(z > 0.464, "94744d")
        elif pelican:
            mark((z > 0.444) & (y > 0.645), "f5b457")
            mark((z > 0.45) & (y > 0.68) & (y < 0.869 - (z - 0.423) * 0.19), "ee9373")
            mark((z > 0.438) & (y > 0.68) & (y < 0.824 - (z - 0.423) * 0.19), "ffd482")
            mark((y > 0.857) & (z > 0.376), "f3d0bc")
        else:
            mark((z > 0.1) & (x < 0.081), "f1e9d7")
            mark(((y > 0.304) & (z < 0.12)) | (y > 0.46), "232b36")
            mark((z > 0.237) & (y > 0.397), "343035")

    bake(plumage)


def parrot():
    start("macaw", "cf271d", 0.006, 3300, 0.017)
    bone("head", 0, 0.293, 0.071)
    mass(0, 0.181, -0.012, 0.092, 0.212, 0.099, 39)
    mass(0, 0.36, 0.114, 0.087, 0.099, 0.091, 10, "head")
    mass(0, 0.352, 0.207, 0.05, 0.059, 0.048, 16, "head", 0.009)
    mass(0, 0.313, 0.236, 0.026, 0.054, 0.024, -18, "head", 0.005)
    for s in [-1, 1]:
        mass(0.072 * s, 0.174, -0.021, 0.046, 0.193, 0.081, 43)
        for i in range(4):
            mass(s * (0.081 - 0.006 * i), 0.075, -0.117 - 0.023 * i, 0.019, 0.17, 0.025, 44, mix=0.005)
        mass(0.046 * s, 0.068, 0.042, 0.024, 0.084, 0.029, -22)
        for j in [-1, 1]:
            bead(s * 0.047, 0.01, 0.063 + 0.025 * j, 0.021, 0.017, 0.027, "4a4142", "body")
        bead(s * 0.076, 0.371, 0.153, 0.014, 0.015, 0.016, "e9bc5e")
        bead(s * 0.084, 0.372, 0.158, 0.009, 0.01, 0.01, "160f0d")
        bead(s * 0.091, 0.374, 0.159, 0.002, 0.003, 0.003, "ffffff")
    bone("tail", 0, 0.059, -0.125)
    for i in range(-2, 3):
        mass(0.019 * i, -0.098, -0.222, 0.02, 0.299 - abs(i) * 0.033, 0.018, 26, "tail", 0.004)

    def colour(mark, x, y, z):
        mark((y < 0.207) & (x > 0.077), "efb51b")
        mark((y < 0.15) & (x > 0.069), "18529e")
        mark((x > 0.04) & (y < 0.1) & (z > 0), "645c58")
        mark((x > 0.046) & (z > 0.124) & (y > 0.307) & (y < 0.4), "fff5db")
        mark(z > 0.193, "ffe3bc")
        mark((z > 0.186) & (y < 0.331), "221e23")
        mark(y < -0.252, "184490")

    bake(colour)


def write(name):
    header = json.dumps(kit.models, separators=(",", ":")).encode()
    Path(f"public/models/neungdong-{name}.bin").write_bytes(struct.pack("<I", len(header)) + header + kit.payload)
    kit.models.clear()
    kit.payload.clear()


if __name__ == "__main__":
    monkey(False)
    monkey(True)
    parrot()
    write("tropical")
    for bird in ("crane", "pelican", "heron"):
        waterbird(bird)
    write("aviary")
