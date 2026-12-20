"""
scripts/blender/gen_hero_jongmyo.py
Blender 4.3.2 Headless Hero Landmark Generator (code: MIT, 3D model: CC-BY-SA-4.0)

Jongmyo Shrine Jeongjeon (National Treasure No. 227, UNESCO World Heritage 1995,
Jongno-gu Hunjeong-dong, 37.574938, 126.993979).
GLB Hero Asset (public/models/heroes/jongmyo.glb) loaded via GLTFLoader.

Coordinate Frame & Clearance Envelope:
  - Local Three.js frame rotated by ry = -0.39230 rad, +X along the 101 m ESE
    shrine axis, +Z facing SSW across the 2-tier granite woldae.
  - Blender mapping: to_b(lx, ly, lz) = (lx, -lz, ly) exported with export_yup=True.
  - Strict clearance vs palace-jongmyo.glb:
      lx in [-55.0, +55.0], lz in [-11.0, +52.0],
      minY <= -9.45 m (y_skirt = -9.50 m), maxY <= 13.0 m.

4 merged vertex-colored PBR meshes (4 Draw Calls, 0 textures, BYTE_COLOR POINT):
  1. Stone_Granite    (roughness 0.88, metallic 0.02, non-emissive)
  2. Timber_Dancheong (roughness 0.70, metallic 0.04, non-emissive)
  3. Roof_Giwa        (roughness 0.80, metallic 0.05, non-emissive)
  4. Night_Emissive   (roughness 0.35, metallic 0.05, warm gold emissive 1.55)

Quantization:
  gltfpack -i <raw.glb> -o <out.glb> -kn -km -vp 14 -vt 12 -vn 8
  (KHR_mesh_quantization + KHR_materials_emissive_strength; no meshopt compression)

Usage:
  /usr/bin/blender --background --python-exit-code 1 \
    --python scripts/blender/gen_hero_jongmyo.py -- \
    [--out <path>] [--review <dir>]
"""

import argparse
import math
import os
import random
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_OUT_GLB = REPO_ROOT / "public" / "models" / "heroes" / "jongmyo.glb"


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgb(h, shade=1.0):
    r = ((h >> 16) & 255) / 255.0
    g = ((h >> 8) & 255) / 255.0
    b = (h & 255) / 255.0
    return (
        min(1.0, max(0.0, srgb_to_linear(r) * shade)),
        min(1.0, max(0.0, srgb_to_linear(g) * shade)),
        min(1.0, max(0.0, srgb_to_linear(b) * shade)),
    )


def to_b(lx, ly, lz):
    """Map Three.js local (lx, ly, lz) -> Blender (x, y, z) for export_yup=True."""
    return (lx, -lz, ly)


# ---------------------------------------------------------------------------
# Restrained Solemn Jongmyo Royal Shrine Palette
# ---------------------------------------------------------------------------
STONE_BASE    = 0xc3bcb0  # Weathered granite woldae ashlar
STONE_MID     = 0xbab3a6  # Running-bond ashlar variation
STONE_LIGHT   = 0xd9d3c7  # Coping slabs, stairs, plinth cap, somaetdol
STONE_DARK    = 0x999387  # Deep retaining skirt & lower ashlar shadow
STONE_GROUT   = 0x8e887d  # Recessed mortar joint bed beneath bakseok
STONE_PAVE_A  = 0xc1bab0  # Bakseok granite flagstone tone A
STONE_PAVE_B  = 0xcbc4b8  # Bakseok granite flagstone tone B
STONE_PAVE_C  = 0xb5aea2  # Bakseok granite flagstone tone C
STONE_PATH    = 0xd6d0c4  # Raised central Spirit Path (sinro)

RED_COL       = 0x8f291f  # Solemn deep vermilion shrine column (juhong)
RED_DARK      = 0x6c1d16  # Deep timber lintel, changbang, bargeboard trim
DAN_GREEN     = 0x2b604e  # Restrained moro-dancheong celadon green
DAN_TEAL      = 0x1f4b3f  # Shadowed celadon bracket recess
DAN_OCHRE     = 0xbd8d40  # Muted ochre-gold bracket & rafter accent
DAN_CREAM     = 0xded6c2  # Crisp cream buyeon rafter tip & lattice accent
WOOD_DOOR     = 0x5c3a22  # Dark aged pine spirit-chamber shutter (panmun)
WOOD_BATTEN   = 0x452b19  # Darker shutter battens, ttijang rails, jambs
WOOD_DARK     = 0x312015  # Exposed rafters, pungpan bargeboards, shadows
WOOD_FLOOR    = 0x734f34  # Front gallery timber maru floor
IRON_DARK     = 0x26272b  # Forged iron door strap hinges, rings, brazier cage
WALL_BRICK    = 0x7e746b  # Jongmyo brick-stone fire-barrier wall (hwabangbyeok)
WALL_BRICK_LT = 0x988e84  # Lighter brick/granite belt course on hwabangbyeok
WALL_PLASTER  = 0xdad2c2  # Traditional lime plaster upper band (hoebyeok)
WALL_HANJI    = 0xe2d7bc  # Subtle hanji transom backing frame

GIWA_MAIN     = 0x353a43  # Solemn charcoal-slate giwa roof tile
GIWA_TROUGH   = 0x242930  # Deep concave amkiwa trough
GIWA_CREST    = 0x454d58  # Convex sukiwa ridge rib & sumaksae
GIWA_SOFFIT   = 0x2a1f18  # Shadowed roof eave underside
RIDGE_MAIN    = 0x444b55  # Stacked jeoksae ridge tile (yongmaru / naerimmaru)
RIDGE_LIME    = 0xdad5ca  # Crisp white lime mortar band (yangseongbareum)
GABLE_WALL    = 0x7c746a  # Triangular gable infill wall (bakgongbyeok)

EM_WARM       = 0xffce82  # Restrained warm golden eaves & woldae uplight
EM_LANTERN    = 0xffdfa2  # Ceremonial courtyard brazier ember glow (jeongnyodae)
EM_CHAMBER    = 0xffc874  # Soft amber spirit-chamber transom glow


class BucketBuilder:
    """Vertex-colored bmesh accumulator for one merged PBR material draw call."""

    def __init__(self, name, roughness, metallic, emissive_rgb=None, emissive_strength=0.0):
        self.name = name
        self.roughness = roughness
        self.metallic = metallic
        self.emissive_rgb = emissive_rgb
        self.emissive_strength = emissive_strength
        self.bm = bmesh.new()
        self.vcols = {}

    def _v(self, pt, rgba):
        v = self.bm.verts.new(to_b(*pt))
        self.vcols[v] = rgba
        return v

    def _rgba(self, hex_c, shade=1.0):
        c = hex_rgb(hex_c, shade)
        return (c[0], c[1], c[2], 1.0)

    def add_quad(self, p0, p1, p2, p3, hex_c, shade=1.0, smooth=False):
        rgba = self._rgba(hex_c, shade)
        vs = [self._v(p, rgba) for p in (p0, p1, p2, p3)]
        try:
            f = self.bm.faces.new(vs)
            f.smooth = smooth
            return f
        except ValueError:
            return None

    def add_tri(self, p0, p1, p2, hex_c, shade=1.0, smooth=False):
        rgba = self._rgba(hex_c, shade)
        vs = [self._v(p, rgba) for p in (p0, p1, p2)]
        try:
            f = self.bm.faces.new(vs)
            f.smooth = smooth
            return f
        except ValueError:
            return None

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0,
            cap_top=True, cap_bottom=False,
            front=True, back=True, left=True, right=True):
        """Crisp flat-shaded box with selectable faces to keep v/t compact."""
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1 = cx - hx, cx + hx
        z0, z1 = cz - hz, cz + hz
        if front:
            self.add_quad((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), hex_c, shade * 1.02)
        if back:
            self.add_quad((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), hex_c, shade * 0.90)
        if left:
            self.add_quad((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), hex_c, shade * 0.88)
        if right:
            self.add_quad((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), hex_c, shade * 0.94)
        if cap_top:
            self.add_quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), hex_c, shade * 1.06)
        if cap_bottom:
            self.add_quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), hex_c, shade * 0.76)

    def slim_box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0,
                 cap_top=True, cap_bottom=False,
                 front=True, back=True, left=True, right=True):
        """Shared-vertex flat-shaded box (8 verts instead of 20-24) for dense trim."""
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1 = cx - hx, cx + hx
        z0, z1 = cz - hz, cz + hz
        r0 = self._rgba(hex_c, shade * 0.92)
        r1 = self._rgba(hex_c, shade * 1.04)
        b00 = self._v((x0, y0, z0), r0)
        b10 = self._v((x1, y0, z0), r0)
        b11 = self._v((x1, y0, z1), r0)
        b01 = self._v((x0, y0, z1), r0)
        t00 = self._v((x0, y1, z0), r1)
        t10 = self._v((x1, y1, z0), r1)
        t11 = self._v((x1, y1, z1), r1)
        t01 = self._v((x0, y1, z1), r1)
        faces = []
        if front:
            faces.append((b01, b11, t11, t01))
        if back:
            faces.append((b10, b00, t00, t10))
        if left:
            faces.append((b00, b01, t01, t00))
        if right:
            faces.append((b11, b10, t10, t11))
        if cap_top:
            faces.append((t01, t11, t10, t00))
        if cap_bottom:
            faces.append((b00, b10, b11, b01))
        for vs in faces:
            try:
                f = self.bm.faces.new(vs)
                f.smooth = False
            except ValueError:
                pass

    def chamfer_box(self, cx, y0, cz, w, h, d, bevel, hex_c, shade=1.0, cap_bottom=False):
        """Beveled-top architectural stone block (coping, plinth, juchoseok, somaetdol)."""
        hx, hz = w * 0.5, d * 0.5
        b = min(bevel, hx * 0.35, hz * 0.35, h * 0.45)
        ym = y0 + h - b
        y1 = y0 + h
        x0, x1 = cx - hx, cx + hx
        z0, z1 = cz - hz, cz + hz
        xb0, xb1 = x0 + b, x1 - b
        zb0, zb1 = z0 + b, z1 - b
        self.add_quad((x0, y0, z1), (x1, y0, z1), (x1, ym, z1), (x0, ym, z1), hex_c, shade * 1.00)
        self.add_quad((x1, y0, z0), (x0, y0, z0), (x0, ym, z0), (x1, ym, z0), hex_c, shade * 0.90)
        self.add_quad((x0, y0, z0), (x0, y0, z1), (x0, ym, z1), (x0, ym, z0), hex_c, shade * 0.88)
        self.add_quad((x1, y0, z1), (x1, y0, z0), (x1, ym, z0), (x1, ym, z1), hex_c, shade * 0.94)
        self.add_quad((x0, ym, z1), (x1, ym, z1), (xb1, y1, zb1), (xb0, y1, zb1), hex_c, shade * 1.04)
        self.add_quad((x1, ym, z0), (x0, ym, z0), (xb0, y1, zb0), (xb1, y1, zb0), hex_c, shade * 0.98)
        self.add_quad((x0, ym, z0), (x0, ym, z1), (xb0, y1, zb1), (xb0, y1, zb0), hex_c, shade * 0.96)
        self.add_quad((x1, ym, z1), (x1, ym, z0), (xb1, y1, zb0), (xb1, y1, zb1), hex_c, shade * 1.01)
        self.add_quad((xb0, y1, zb1), (xb1, y1, zb1), (xb1, y1, zb0), (xb0, y1, zb0), hex_c, shade * 1.07)
        if cap_bottom:
            self.add_quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), hex_c, shade * 0.76)

    def lathe(self, cx, cz, rings, segs, hex_c, shade=1.0, smooth=True, cap_top=False, cap_bot=False):
        """Smooth shared-vertex revolved solid with verified outward winding."""
        v_rings = []
        for ring in rings:
            if len(ring) == 2:
                y, r = ring
                hc, sh = hex_c, shade
            else:
                y, r, hc, sh = ring
            c = hex_rgb(hc, sh)
            row = []
            for i in range(segs):
                a = (i / segs) * math.tau
                ca, sa = math.cos(a), math.sin(a)
                s = 0.92 + 0.10 * ca
                rgba = (min(1.0, c[0] * s), min(1.0, c[1] * s), min(1.0, c[2] * s), 1.0)
                row.append(self._v((cx + ca * r, y, cz + sa * r), rgba))
            v_rings.append(row)

        for k in range(len(v_rings) - 1):
            r0, r1 = v_rings[k], v_rings[k + 1]
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    f = self.bm.faces.new((r0[j], r0[i], r1[i], r1[j]))
                    f.smooth = smooth
                except ValueError:
                    pass

        if cap_top and v_rings:
            y_t = rings[-1][0]
            hc_t = rings[-1][2] if len(rings[-1]) > 2 else hex_c
            sh_t = rings[-1][3] if len(rings[-1]) > 2 else shade
            ct = self._v((cx, y_t, cz), self._rgba(hc_t, sh_t * 1.05))
            top_r = v_rings[-1]
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((ct, top_r[j], top_r[i]))
                except ValueError:
                    pass

        if cap_bot and v_rings:
            y_b = rings[0][0]
            hc_b = rings[0][2] if len(rings[0]) > 2 else hex_c
            sh_b = rings[0][3] if len(rings[0]) > 2 else shade
            cb = self._v((cx, y_b, cz), self._rgba(hc_b, sh_b * 0.78))
            bot_r = v_rings[0]
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((cb, bot_r[i], bot_r[j]))
                except ValueError:
                    pass

    def tube(self, pts, radius, segs, hex_c, shade=1.0, smooth=True,
             cap_start=False, cap_end=False, end_hex=None):
        """Smooth shared-vertex swept tube with strictly right-handed outward frame."""
        if len(pts) < 2:
            return
        vecs = [Vector(p) for p in pts]
        v_rings = []
        n = len(vecs)
        prev_right = None
        for idx, p in enumerate(vecs):
            if idx == 0:
                tang = (vecs[1] - vecs[0]).normalized()
            elif idx == n - 1:
                tang = (vecs[-1] - vecs[-2]).normalized()
            else:
                tang = (vecs[idx + 1] - vecs[idx - 1]).normalized()
            if tang.length < 1e-6:
                tang = Vector((0, 0, 1))
            if prev_right is None:
                ref = Vector((0, 1, 0)) if abs(tang.y) < 0.98 else Vector((1, 0, 0))
                right = tang.cross(ref).normalized()
            else:
                cand = prev_right - tang * prev_right.dot(tang)
                if cand.length > 1e-4:
                    right = cand.normalized()
                else:
                    ref = Vector((0, 1, 0)) if abs(tang.y) < 0.98 else Vector((1, 0, 0))
                    right = tang.cross(ref).normalized()
            prev_right = right
            # Strictly right-handed basis: right x up == +tang
            up = tang.cross(right).normalized()
            hc = end_hex if (end_hex is not None and idx == n - 1) else hex_c
            c = hex_rgb(hc, shade)
            row = []
            for i in range(segs):
                a = (i / segs) * math.tau
                ca, sa = math.cos(a), math.sin(a)
                offset = right * (ca * radius) + up * (sa * radius)
                s = 0.90 + 0.14 * (0.5 + 0.5 * ca)
                rgba = (min(1.0, c[0] * s), min(1.0, c[1] * s), min(1.0, c[2] * s), 1.0)
                q = p + offset
                row.append(self._v((q.x, q.y, q.z), rgba))
            v_rings.append(row)

        for k in range(n - 1):
            r0, r1 = v_rings[k], v_rings[k + 1]
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    f = self.bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
                    f.smooth = smooth
                except ValueError:
                    pass

        if cap_start:
            p0 = vecs[0]
            cs = self._v((p0.x, p0.y, p0.z), self._rgba(hex_c, shade * 0.95))
            r0 = v_rings[0]
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((cs, r0[j], r0[i]))
                except ValueError:
                    pass

        if cap_end:
            pe = vecs[-1]
            ehc = end_hex if end_hex is not None else hex_c
            ce = self._v((pe.x, pe.y, pe.z), self._rgba(ehc, shade * 1.05))
            re = v_rings[-1]
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    f = self.bm.faces.new((ce, re[i], re[j]))
                    f.smooth = smooth
                except ValueError:
                    pass

    def lattice_bar(self, p0, p1, half_w, depth, out_vec, hex_c, shade=1.0):
        """Compact 2-face raised beveled ridge bar (4 tris, 8 verts) for crisp muntins & battens."""
        v0, v1 = Vector(p0), Vector(p1)
        tang = v1 - v0
        if tang.length < 1e-6:
            return
        tang.normalize()
        ov = Vector(out_vec).normalized()
        side = tang.cross(ov)
        if side.length < 1e-6:
            return
        side.normalize()
        sw = side * half_w
        od = ov * depth
        aL = v0 - sw
        aC = v0 + od
        aR = v0 + sw
        bL = v1 - sw
        bC = v1 + od
        bR = v1 + sw
        self.add_quad((aL.x, aL.y, aL.z), (aC.x, aC.y, aC.z), (bC.x, bC.y, bC.z), (bL.x, bL.y, bL.z),
                      hex_c, shade * 0.94)
        self.add_quad((aC.x, aC.y, aC.z), (aR.x, aR.y, aR.z), (bR.x, bR.y, bR.z), (bC.x, bC.y, bC.z),
                      hex_c, shade * 1.06)

    def prism_beam(self, p0, p1, half_w, half_h, hex_c, shade=1.0, cap_start=True, cap_end=True):
        """Crisp oriented rectangular bar with verified outward winding."""
        v0, v1 = Vector(p0), Vector(p1)
        tang = v1 - v0
        if tang.length < 1e-6:
            return
        tang.normalize()
        ref = Vector((0, 1, 0)) if abs(tang.y) < 0.95 else Vector((1, 0, 0))
        u_ax = tang.cross(ref).normalized() * half_w
        v_ax = tang.cross(u_ax).normalized() * half_h

        def corners(c):
            return [
                c - u_ax - v_ax,
                c + u_ax - v_ax,
                c + u_ax + v_ax,
                c - u_ax + v_ax,
            ]

        a = corners(v0)
        b = corners(v1)
        shades = (0.86, 0.96, 1.04, 0.92)
        for i in range(4):
            j = (i + 1) % 4
            self.add_quad(
                (a[i].x, a[i].y, a[i].z),
                (a[j].x, a[j].y, a[j].z),
                (b[j].x, b[j].y, b[j].z),
                (b[i].x, b[i].y, b[i].z),
                hex_c, shade * shades[i], smooth=False
            )
        if cap_start:
            self.add_quad(
                (a[3].x, a[3].y, a[3].z), (a[2].x, a[2].y, a[2].z),
                (a[1].x, a[1].y, a[1].z), (a[0].x, a[0].y, a[0].z),
                hex_c, shade * 0.94
            )
        if cap_end:
            self.add_quad(
                (b[0].x, b[0].y, b[0].z), (b[1].x, b[1].y, b[1].z),
                (b[2].x, b[2].y, b[2].z), (b[3].x, b[3].y, b[3].z),
                hex_c, shade * 1.02
            )

    def ridge_profile(self, pts, half_w, lime_h, cap_h,
                      lime_hex=RIDGE_LIME, cap_hex=RIDGE_MAIN, shade=1.0,
                      cap_start=True, cap_end=True):
        """
        Shared-vertex roof ridge with white-lime yangseongbareum sides
        and dark stacked jeoksae tile cap, with verified outward winding.
        """
        n = len(pts)
        if n < 2:
            return
        norms = []
        for i in range(n):
            p_prev = pts[max(0, i - 1)]
            p_next = pts[min(n - 1, i + 1)]
            dx = p_next[0] - p_prev[0]
            dz = p_next[2] - p_prev[2]
            L = math.hypot(dx, dz) or 1.0
            norms.append((-dz / L, dx / L))

        cL = self._rgba(lime_hex, shade * 0.95)
        cR = self._rgba(lime_hex, shade * 1.03)
        cT = self._rgba(cap_hex, shade * 0.94)
        cC = self._rgba(cap_hex, shade * 1.08)

        rings_lime = []
        rings_cap = []
        for i, p in enumerate(pts):
            nx, nz = norms[i]
            hw = half_w
            hw_top = half_w * 0.90
            hw_cap = half_w * 1.06
            bL = self._v((p[0] + nx * hw, p[1] - 0.02, p[2] + nz * hw), cL)
            tL = self._v((p[0] + nx * hw_top, p[1] + lime_h, p[2] + nz * hw_top), cL)
            tR = self._v((p[0] - nx * hw_top, p[1] + lime_h, p[2] - nz * hw_top), cR)
            bR = self._v((p[0] - nx * hw, p[1] - 0.02, p[2] - nz * hw), cR)
            rings_lime.append((bL, tL, tR, bR))

            cL0 = self._v((p[0] + nx * hw_cap, p[1] + lime_h, p[2] + nz * hw_cap), cT)
            cTop = self._v((p[0], p[1] + lime_h + cap_h, p[2]), cC)
            cR0 = self._v((p[0] - nx * hw_cap, p[1] + lime_h, p[2] - nz * hw_cap), cT)
            rings_cap.append((cL0, cTop, cR0))

        for i in range(n - 1):
            a = rings_lime[i]
            b = rings_lime[i + 1]
            for vs in ((a[0], b[0], b[1], a[1]), (a[2], b[2], b[3], a[3])):
                try:
                    f = self.bm.faces.new(vs)
                    f.smooth = False
                except ValueError:
                    pass
            ca = rings_cap[i]
            cb = rings_cap[i + 1]
            for vs in ((ca[0], cb[0], cb[1], ca[1]), (ca[1], cb[1], cb[2], ca[2])):
                try:
                    f = self.bm.faces.new(vs)
                    f.smooth = True
                except ValueError:
                    pass

        for idx, is_start, do_cap in ((0, True, cap_start), (n - 1, False, cap_end)):
            if not do_cap:
                continue
            bL, tL, tR, bR = rings_lime[idx]
            cL0, cTop, cR0 = rings_cap[idx]
            f_lime = (bL, tL, tR, bR) if is_start else (bR, tR, tL, bL)
            f_cap = (cL0, cTop, cR0) if is_start else (cR0, cTop, cL0)
            try:
                self.bm.faces.new(f_lime)
            except ValueError:
                pass
            try:
                self.bm.faces.new(f_cap)
            except ValueError:
                pass

    def to_object(self):
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces)
        mesh = bpy.data.meshes.new(self.name)
        self.bm.verts.ensure_lookup_table()
        cols = [self.vcols.get(v, (0.5, 0.5, 0.5, 1.0)) for v in self.bm.verts]
        self.bm.to_mesh(mesh)
        self.bm.free()

        col_attr = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
        for vi, rgba in enumerate(cols):
            col_attr.data[vi].color = rgba
        mesh.color_attributes.active_color = col_attr

        mat = bpy.data.materials.new(name=self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        bsdf = nt.nodes.get("Principled BSDF")
        bsdf.inputs["Roughness"].default_value = self.roughness
        bsdf.inputs["Metallic"].default_value = self.metallic
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Color"
        nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
        if self.emissive_rgb is not None:
            bsdf.inputs["Emission Color"].default_value = (*self.emissive_rgb, 1.0)
            bsdf.inputs["Emission Strength"].default_value = self.emissive_strength
        else:
            bsdf.inputs["Emission Color"].default_value = (0.0, 0.0, 0.0, 1.0)
            bsdf.inputs["Emission Strength"].default_value = 0.0
        mesh.materials.append(mat)

        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


# ---------------------------------------------------------------------------
# Architectural Constants (Verified Clearance Envelope & HDEM Grounding)
# ---------------------------------------------------------------------------
Y_UP     =  1.40  # Upper Woldae surface (clears NW hillside +1.02 m)
Y_LOW    = -0.55  # Lower Woldae surface (clears mid slope -0.84..-5.87 m)
Y_SKIRT  = -9.50  # Deep ashlar retaining skirt (below SE terrain -8.0 m)
Y_PLINTH =  2.00  # Main shrine granite plinth top
Y_EAVE   =  6.75  # Main shrine colonnade eave line

N_CHAMBERS = 19
X_SPAN = 93.10
BAY_W = X_SPAN / N_CHAMBERS  # 4.90 m per spirit chamber
COL_XS = [-X_SPAN * 0.5 + i * BAY_W for i in range(N_CHAMBERS + 1)]
Z_FRONT_COL = 7.45
Z_REAR_COL  = -7.85
Z_CHAMBER   = 4.45


# ---------------------------------------------------------------------------
# 1. Granite Woldae, Ashlar Retaining Courses, Bakseok, Sinro, Stairs & Jeongnyodae
# ---------------------------------------------------------------------------
def build_ashlar_courses(stone, rng, u0, u1, y0, y1, fixed_coord, along_x, outward_sign,
                         courses=3, block_len=3.2, depth=0.055, base_hex=STONE_BASE):
    """Articulated running-bond granite ashlar courses protruding cleanly from retaining walls."""
    span = u1 - u0
    n_blocks = max(2, int(round(span / block_len)))
    ch = (y1 - y0) / courses
    for row in range(courses):
        ry0 = y0 + row * ch + 0.03
        rh = ch - 0.06
        if rh < 0.08:
            continue
        shift = 0.5 if (row % 2 == 1) else 0.0
        for i in range(n_blocks):
            t0 = max(0.0, (i - shift * 0.5) / n_blocks)
            t1 = min(1.0, (i + 1.0 - shift * 0.5) / n_blocks)
            if t1 - t0 < 0.03:
                continue
            a0 = u0 + t0 * span + 0.035
            a1 = u0 + t1 * span - 0.035
            blen = a1 - a0
            if blen < 0.25:
                continue
            mid = (a0 + a1) * 0.5
            shade = rng.uniform(0.93, 1.05)
            hc = base_hex if (row + i) % 3 != 0 else STONE_MID
            if along_x:
                cz = fixed_coord + outward_sign * (depth * 0.5)
                stone.box(mid, ry0, cz, blen, rh, depth, hc, shade,
                          cap_top=True, cap_bottom=False,
                          front=(outward_sign > 0), back=(outward_sign < 0),
                          left=True, right=True)
            else:
                cx = fixed_coord + outward_sign * (depth * 0.5)
                stone.box(cx, ry0, mid, depth, rh, blen, hc, shade,
                          cap_top=True, cap_bottom=False,
                          front=True, back=True,
                          left=(outward_sign < 0), right=(outward_sign > 0))


def build_coping_strip(stone, x0, x1, z0, z1, y0, h, seg_len=6.2, cap_bottom=False):
    """Segmented beveled granite coping stones (gapseok) with clean joints."""
    along_x = (x1 - x0) >= (z1 - z0)
    span = (x1 - x0) if along_x else (z1 - z0)
    n_seg = max(1, int(round(span / seg_len)))
    step = span / n_seg
    for i in range(n_seg):
        s0 = (x0 if along_x else z0) + i * step + 0.025
        s1 = (x0 if along_x else z0) + (i + 1) * step - 0.025
        slen = s1 - s0
        if slen < 0.20:
            continue
        sh = 1.02 if i % 2 == 0 else 0.99
        if along_x:
            stone.chamfer_box((s0 + s1) * 0.5, y0, (z0 + z1) * 0.5,
                              slen, h, z1 - z0, 0.05, STONE_LIGHT, sh, cap_bottom=cap_bottom)
        else:
            stone.chamfer_box((x0 + x1) * 0.5, y0, (s0 + s1) * 0.5,
                              x1 - x0, h, slen, 0.05, STONE_LIGHT, sh, cap_bottom=cap_bottom)


def add_jeongnyodae(stone, timber, em, x, y0, z):
    """Sculpted ceremonial Jongmyo stone fire stand (jeongnyodae) with iron brazier & ember glow."""
    # Beveled square granite base
    stone.chamfer_box(x, y0, z, 1.02, 0.24, 1.02, 0.05, STONE_BASE, 0.98)
    # Carved octagonal lotus plinth + tapered shaft + flared lotus capital
    stone.lathe(x, z, [
        (y0 + 0.24, 0.44, STONE_MID,   0.98),
        (y0 + 0.36, 0.36, STONE_LIGHT, 1.02),
        (y0 + 0.44, 0.26, STONE_LIGHT, 1.00),
        (y0 + 1.18, 0.21, STONE_LIGHT, 1.02),
        (y0 + 1.32, 0.34, STONE_LIGHT, 1.05),
        (y0 + 1.46, 0.44, STONE_LIGHT, 1.04),
    ], segs=8, hex_c=STONE_LIGHT, shade=1.0, smooth=False, cap_top=True)
    # Beveled granite platform & octagonal stone hearth rim
    stone.chamfer_box(x, y0 + 1.46, z, 0.84, 0.14, 0.84, 0.04, STONE_LIGHT, 1.04)
    stone.lathe(x, z, [
        (y0 + 1.60, 0.36, STONE_BASE, 0.96),
        (y0 + 1.70, 0.40, STONE_LIGHT, 1.02),
    ], segs=8, hex_c=STONE_LIGHT, shade=1.0, smooth=False, cap_top=True)

    # Forged iron brazier cage (base ring, top flame ring, 6 curved vertical iron bars)
    yb = y0 + 1.70
    timber.lathe(x, z, [
        (yb,        0.35, IRON_DARK, 0.95),
        (yb + 0.08, 0.38, IRON_DARK, 1.02),
    ], segs=8, hex_c=IRON_DARK, shade=1.0, smooth=False, cap_top=False)
    timber.lathe(x, z, [
        (yb + 0.38, 0.45, IRON_DARK, 0.96),
        (yb + 0.46, 0.47, IRON_DARK, 1.06),
    ], segs=8, hex_c=IRON_DARK, shade=1.0, smooth=False, cap_top=False)
    for k in range(6):
        ang = (k / 6.0) * math.tau
        ca, sa = math.cos(ang), math.sin(ang)
        pts = [
            (x + ca * 0.34, yb + 0.04, z + sa * 0.34),
            (x + ca * 0.42, yb + 0.22, z + sa * 0.42),
            (x + ca * 0.45, yb + 0.44, z + sa * 0.45),
        ]
        timber.tube(pts, 0.032, 4, IRON_DARK, 1.02, smooth=False, cap_start=False, cap_end=True)

    # Warm glowing ember core nestled cleanly inside the iron brazier cage
    em.lathe(x, z, [
        (yb + 0.06, 0.24, EM_LANTERN, 0.95),
        (yb + 0.20, 0.29, EM_LANTERN, 1.05),
        (yb + 0.34, 0.22, EM_LANTERN, 1.02),
        (yb + 0.42, 0.11, EM_LANTERN, 1.08),
    ], segs=8, hex_c=EM_LANTERN, shade=1.0, smooth=True, cap_top=True)


def add_stair_flight(stone, cx, z_top, z_bot, y_top, y_bot, width, steps,
                     omit_bottom_tread=False):
    """
    Granite ceremonial staircase (singye / donggye / seogye) with non-overlapping
    treads, beveled nosing lips, deep skirt foundation, and 3-tier carved somaetdol.
    When omit_bottom_tread=True (upper flights descending onto paved Lower Woldae),
    steps risers span (steps - 1) elevated treads so no flush tread Z-fights with y_bot.
    """
    run_len = z_bot - z_top
    rise_tot = y_top - y_bot
    n_treads = (steps - 1) if (omit_bottom_tread and steps > 1) else steps
    dz = run_len / n_treads
    dy = rise_tot / steps
    skirt = Y_SKIRT

    # Deep grounded masonry substructure tucked strictly below y_bot & inside cheek walls
    sub_h = y_bot - skirt - 0.06
    if sub_h > 0.10:
        stone.box(cx, skirt, (z_top + z_bot) * 0.5, width - 0.08, sub_h,
                  run_len - 0.04, STONE_DARK, 0.92, cap_top=False, left=False, right=False)

    # Individual non-overlapping granite steps + protruding nosing lips
    for i in range(n_treads):
        sy_top = y_top - (i + 1) * dy
        sy_prev = y_top - i * dy
        sz0 = z_top + i * dz
        sz1 = z_top + (i + 1) * dz
        # Solid step block extending cleanly 0.22 m into substructure
        y_step_bot = y_bot - 0.22
        step_h = sy_top - y_step_bot
        if step_h > 0.03:
            hc = STONE_BASE if i % 2 == 0 else STONE_MID
            stone.box(cx, y_step_bot, (sz0 + sz1) * 0.5, width, step_h, dz - 0.01,
                      hc, 1.00, cap_top=True, cap_bottom=False,
                      front=True, back=False, left=False, right=False)
        # Beveled front granite nosing lip protruding cleanly (+0.045 m) in front of riser
        nose_h = min(0.085, dy * 0.35)
        stone.box(cx, sy_top - nose_h, sz1 + 0.022, width - 0.02, nose_h, 0.044,
                  STONE_LIGHT, 1.05, cap_top=True, cap_bottom=True,
                  front=True, back=False, left=True, right=True)
        # Top riser drop at i == 0 (connects terrace lip to first tread)
        if i == 0 and sy_prev > sy_top + 0.04:
            stone.box(cx, sy_top, sz0 - 0.02, width, sy_prev - sy_top, 0.04,
                      STONE_MID, 0.96, cap_top=False, back=False, left=False, right=False)

    # Flanking 3-tier carved granite cheek walls (somaetdol) with beveled caps & scroll volutes
    cheek_w = 0.64
    for side in (-1, 1):
        wx = cx + side * (width * 0.5 + cheek_w * 0.5 + 0.02)
        # Deep grounded foundation wall beneath somaetdol
        stone.box(wx, skirt, (z_top + z_bot) * 0.5, cheek_w, y_bot - skirt,
                  run_len + 0.24, STONE_DARK, 0.92, cap_top=False)
        # 3 stepped sculptural cheek tiers descending cleanly with the flight
        n_tiers = 3
        tier_len = (run_len + 0.16) / n_tiers
        for k in range(n_tiers):
            tz0 = z_top - 0.08 + k * tier_len + 0.015
            tz1 = z_top - 0.08 + (k + 1) * tier_len - 0.015
            ty = y_top + 0.34 - k * (rise_tot * 0.32)
            stone.box(wx, y_bot, (tz0 + tz1) * 0.5, cheek_w, ty - y_bot, tz1 - tz0,
                      STONE_BASE, 0.98, cap_top=False)
            stone.chamfer_box(wx, ty, (tz0 + tz1) * 0.5, cheek_w + 0.08, 0.14, tz1 - tz0 + 0.04,
                              0.045, STONE_LIGHT, 1.05, cap_bottom=True)
        # Carved bottom scroll volute drum terminating each somaetdol
        stone.lathe(wx, z_bot + 0.24, [
            (y_bot,        0.34, STONE_BASE,  0.96),
            (y_bot + 0.32, 0.34, STONE_LIGHT, 1.02),
            (y_bot + 0.44, 0.25, STONE_LIGHT, 1.06),
        ], segs=8, hex_c=STONE_LIGHT, shade=1.0, smooth=True, cap_top=True)


def build_bakseok_grid(stone, rng, x0, x1, z0, z1, y_bed, nx, nz, cutouts=None):
    """
    Individually articulated granite bakseok flagstones elevated cleanly (+0.038 m)
    above the recessed dark grout deck, with exact 2D (X and Z) cutout subtraction
    so flagstones butt tightly up to curbs and stair landings with zero missing holes.
    cutouts: list of (cx0, cx1, cz0, cz1) forbidden rectangles.
    """
    dx = (x1 - x0) / nx
    dz = (z1 - z0) / nz
    tones = (STONE_PAVE_A, STONE_PAVE_B, STONE_PAVE_C)
    slab_h = 0.038
    joint = 0.04
    cutouts = cutouts or []

    for iz in range(nz):
        stagger = (dx * 0.38) if (iz % 2 == 1) else 0.0
        rz0 = z0 + iz * dz + joint
        rz1 = z0 + (iz + 1) * dz - joint
        if rz1 - rz0 < 0.30:
            continue
        for ix in range(-1, nx + 1):
            fx0 = max(x0, x0 + ix * dx + stagger) + joint
            fx1 = min(x1, x0 + (ix + 1) * dx + stagger) - joint
            if fx1 - fx0 < 0.35:
                continue
            # Exact 2D rectangle subtraction against all cutouts in both X and Z
            rects = [(fx0, fx1, rz0, rz1)]
            for cx0, cx1, cz0, cz1 in cutouts:
                px0, px1 = cx0 - joint, cx1 + joint
                pz0, pz1 = cz0 - joint, cz1 + joint
                next_rects = []
                for ax0, ax1, az0, az1 in rects:
                    if ax1 <= px0 or ax0 >= px1 or az1 <= pz0 or az0 >= pz1:
                        next_rects.append((ax0, ax1, az0, az1))
                        continue
                    if az1 > pz1:
                        next_rects.append((ax0, ax1, pz1, az1))
                    if az0 < pz0:
                        next_rects.append((ax0, ax1, az0, pz0))
                    mz0 = max(az0, pz0)
                    mz1 = min(az1, pz1)
                    if mz1 > mz0:
                        if ax0 < px0:
                            next_rects.append((ax0, px0, mz0, mz1))
                        if ax1 > px1:
                            next_rects.append((px1, ax1, mz0, mz1))
                rects = next_rects
            for s0, s1, sz0, sz1 in rects:
                fw = s1 - s0
                fd = sz1 - sz0
                if fw < 0.30 or fd < 0.30:
                    continue
                cx = (s0 + s1) * 0.5
                cz = (sz0 + sz1) * 0.5
                hc = tones[(ix * 3 + iz * 5) % 3]
                sh = rng.uniform(0.95, 1.05)
                stone.slim_box(cx, y_bed + 0.008, cz, fw, slab_h, fd, hc, sh,
                               cap_top=True, cap_bottom=False)


def build_woldae_terrace(stone, timber, em, rng):
    """Vast 2-Tier Monumental Granite Woldae (sangwoldae + hawoldae) with bakseok, sinro & 3 stair pairs."""
    # --- Upper Woldae (sangwoldae): lx in [-53..+53], lz in [-10.5..+20.0], y = +1.40 ---
    w_up, d_up, z_up = 106.0, 30.5, 4.75
    # Deep grounded masonry core (no top cap so grout bed is never coplanar with core top)
    stone.box(0.0, Y_SKIRT, z_up, w_up, Y_UP - 0.24 - Y_SKIRT, d_up, STONE_BASE, 0.96, cap_top=False)
    # Recessed dark mortar bed across Upper Woldae courtyard surface (y = Y_UP - 0.01)
    stone.box(0.0, Y_UP - 0.24, z_up, w_up - 0.04, 0.23, d_up - 0.04, STONE_GROUT, 0.90,
              cap_top=True, front=False, back=False, left=False, right=False)

    # Articulated running-bond ashlar courses on exposed Upper Woldae retaining walls
    # South face (between Lower Woldae y_low=-0.55 and Upper coping y_up-0.24=+1.16, skipping 3 stairs)
    for sx0, sx1 in ((-53.0, -37.2), (-30.8, -4.4), (4.4, 30.8), (37.2, 53.0)):
        build_ashlar_courses(stone, rng, sx0, sx1, Y_LOW + 0.05, Y_UP - 0.24, +20.0,
                             True, +1, courses=2, block_len=4.6)
    # East & West Upper Woldae retaining walls (exposed upper zone y=-1.6..+1.16)
    for sx in (-1, 1):
        build_ashlar_courses(stone, rng, -10.5, +20.0, -1.60, Y_UP - 0.24, sx * 53.0,
                             False, sx, courses=3, block_len=4.8)
    # North rear wall upper ashlar courses
    build_ashlar_courses(stone, rng, -53.0, +53.0, -0.40, Y_UP - 0.24, -10.5,
                         True, -1, courses=2, block_len=6.0)

    # Segmented beveled coping stones (gapseok) framing Upper Woldae edges (protruding to +-53.30, -10.80..+20.30)
    build_coping_strip(stone, -53.30, +53.30, -10.80, -9.95, Y_UP - 0.24, 0.25, seg_len=6.6)
    for sx in (-1, 1):
        cx0 = (52.45 if sx > 0 else -53.30)
        cx1 = (53.30 if sx > 0 else -52.45)
        build_coping_strip(stone, cx0, cx1, -9.95, +19.50, Y_UP - 0.24, 0.25, seg_len=6.2)
    # South edge coping skipping the 3 Upper stair openings
    for sx0, sx1 in ((-53.30, -37.15), (-30.85, -4.35), (4.35, 30.85), (37.15, 53.30)):
        build_coping_strip(stone, sx0, sx1, +19.45, +20.30, Y_UP - 0.24, 0.25, seg_len=5.8)

    # Articulated bakseok flagstones across Upper Woldae forecourt, gable aprons & rear corridor
    upper_cutouts = [
        (-2.98, +2.98, 8.40, 19.60),   # Central sinro + curbs
        (-53.0, -44.50, 8.45, 19.30),  # Seowollang plinth
        (+44.50, +53.0, 8.45, 19.30),  # Dongwollang plinth
    ]
    build_bakseok_grid(stone, rng, -44.45, +44.45, 8.55, 19.40, Y_UP - 0.01, 20, 4, cutouts=upper_cutouts)
    # West & East gable apron bakseok paving (between main plinth coping +-48.05 and woldae coping +-52.45)
    build_bakseok_grid(stone, rng, -52.40, -48.10, -9.90, +8.40, Y_UP - 0.01, 2, 7)
    build_bakseok_grid(stone, rng, +48.10, +52.40, -9.90, +8.40, Y_UP - 0.01, 2, 7)
    # Rear corridor bakseok strip (between main rear coping -8.85 and woldae north coping -9.95)
    build_bakseok_grid(stone, rng, -48.05, +48.05, -9.90, -8.90, Y_UP - 0.01, 24, 1)

    # --- Lower Woldae (hawoldae): lx in [-54.5..+54.5], lz in [+20.0..+42.5], y = -0.55 ---
    w_low, d_low, z_low = 109.0, 22.5, 31.25
    stone.box(0.0, Y_SKIRT, z_low, w_low, Y_LOW - 0.26 - Y_SKIRT, d_low, STONE_BASE, 0.95, cap_top=False)
    # Stepped wider weathered granite footing course along deep retaining skirt (y=-9.50..-4.80)
    stone.box(0.0, Y_SKIRT, z_low + 0.10, w_low + 0.36, 4.70, d_low + 0.36, STONE_DARK, 0.90,
              cap_top=True, back=False)
    # Recessed dark mortar bed across Lower Woldae courtyard surface (y = Y_LOW - 0.01)
    stone.box(0.0, Y_LOW - 0.26, z_low, w_low - 0.04, 0.25, d_low - 0.04, STONE_GROUT, 0.90,
              cap_top=True, front=False, back=False, left=False, right=False)

    # Articulated ashlar courses on tall South, East, West Lower Woldae retaining walls
    for sx0, sx1 in ((-54.5, -37.3), (-30.7, -4.6), (4.6, 30.7), (37.3, 54.5)):
        build_ashlar_courses(stone, rng, sx0, sx1, -4.75, Y_LOW - 0.26, +42.5,
                             True, +1, courses=3, block_len=4.8)
    for sx in (-1, 1):
        build_ashlar_courses(stone, rng, +20.0, +42.5, -4.75, Y_LOW - 0.26, sx * 54.5,
                             False, sx, courses=3, block_len=4.8)

    # Segmented beveled coping stones framing Lower Woldae (protruding to +-54.82, lz=+42.82)
    for sx in (-1, 1):
        cx0 = (53.95 if sx > 0 else -54.82)
        cx1 = (54.82 if sx > 0 else -53.95)
        build_coping_strip(stone, cx0, cx1, +20.05, +41.95, Y_LOW - 0.26, 0.27, seg_len=5.8)
    for sx0, sx1 in ((-54.82, -37.25), (-30.75, -4.55), (4.55, 30.75), (37.25, 54.82)):
        build_coping_strip(stone, sx0, sx1, +41.95, +42.82, Y_LOW - 0.26, 0.27, seg_len=5.8)

    # Articulated bakseok flagstones across Lower Woldae (2D clipped tightly around sinro & stair volutes)
    lower_cutouts = [
        (-3.08, +3.08, 24.20, 42.10),   # Central sinro + curbs
        (-4.38, +4.38, 19.90, 24.88),   # Center upper stair landing + scroll volutes
        (-37.20, -30.80, 19.90, 24.64), # West upper stair landing + scroll volutes
        (+30.80, +37.20, 19.90, 24.64), # East upper stair landing + scroll volutes
    ]
    build_bakseok_grid(stone, rng, -53.90, +53.90, 20.50, 41.90, Y_LOW - 0.01, 22, 6, cutouts=lower_cutouts)

    # --- Raised Central Spirit Path (sinro) with Segmented Slabs & Beveled Curbs ---
    # Upper Woldae Sinro (lz = +8.55..+19.75)
    for iz in range(6):
        sz0 = 8.60 + iz * 1.85
        stone.chamfer_box(0.0, Y_UP, sz0 + 0.90, 5.05, 0.14, 1.78, 0.035, STONE_PATH,
                          1.04 if iz % 2 == 0 else 1.01)
    for sx in (-2.74, 2.74):
        for iz in range(4):
            sz0 = 8.60 + iz * 2.78
            stone.chamfer_box(sx, Y_UP, sz0 + 1.37, 0.34, 0.18, 2.70, 0.04, STONE_LIGHT, 1.06)

    # Lower Woldae Sinro (lz = +24.30..+42.20)
    for iz in range(9):
        sz0 = 24.35 + iz * 1.98
        stone.chamfer_box(0.0, Y_LOW, sz0 + 0.96, 5.25, 0.14, 1.90, 0.035, STONE_PATH,
                          1.04 if iz % 2 == 0 else 1.01)
    for sx in (-2.84, 2.84):
        for iz in range(6):
            sz0 = 24.35 + iz * 2.98
            stone.chamfer_box(sx, Y_LOW, sz0 + 1.46, 0.36, 0.18, 2.90, 0.04, STONE_LIGHT, 1.06)

    # --- 3 Grand Pairs of Ceremonial Stone Staircases (singye, seogye, donggye) ---
    # Upper flights (Upper Woldae +1.40 -> Lower Woldae -0.55; omit flush bottom tread on paved deck)
    add_stair_flight(stone,   0.0, 19.95, 24.25, Y_UP, Y_LOW, 7.2, 7, omit_bottom_tread=True)
    add_stair_flight(stone, -34.0, 19.95, 24.00, Y_UP, Y_LOW, 4.8, 7, omit_bottom_tread=True)
    add_stair_flight(stone, +34.0, 19.95, 24.00, Y_UP, Y_LOW, 4.8, 7, omit_bottom_tread=True)

    # Lower flights anchored to real Seoul HDEM terrain depths (W -3.8 m, C -7.0 m, E -7.2 m)
    add_stair_flight(stone,   0.0, 42.45, 51.20, Y_LOW, -7.00, 7.6, 10)
    add_stair_flight(stone, -34.0, 42.45, 48.35, Y_LOW, -3.80, 5.0, 7)
    add_stair_flight(stone, +34.0, 42.45, 51.35, Y_LOW, -7.20, 5.0, 10)

    # --- 6 Sculpted Ceremonial Courtyard Fire Stands (jeongnyodae) ---
    for sx in (-6.5, +6.5):
        add_jeongnyodae(stone, timber, em, sx, Y_UP, 17.8)
    for sx in (-12.5, +12.5, -39.0, +39.0):
        add_jeongnyodae(stone, timber, em, sx, Y_LOW, 37.5)



# ---------------------------------------------------------------------------
# 2. Architectural Timber Helpers (Entasis Columns, Ikgong Brackets, Hwaban)
# ---------------------------------------------------------------------------
def build_juchoseok(stone, cx, cz, y0, size=0.84, h_base=0.18, h_drum=0.10):
    """Chamfered square granite base + sculpted octagonal drum column stone (juchoseok)."""
    stone.slim_box(cx, y0, cz, size, h_base, size, STONE_LIGHT, 1.03, cap_top=True, cap_bottom=False)
    r_bot = size * 0.43
    r_top = size * 0.36
    stone.lathe(cx, cz, [
        (y0 + h_base,          r_bot, STONE_LIGHT, 1.02),
        (y0 + h_base + h_drum, r_top, STONE_LIGHT, 1.06),
    ], segs=8, hex_c=STONE_LIGHT, shade=1.0, smooth=True, cap_top=True)


def build_entasis_column(timber, cx, cz, y0, y1, r_base=0.315, segs=12):
    """Smooth turned Korean baehullim entasis vermilion column (4-ring shared-vertex lathe)."""
    h = y1 - y0
    rings = [
        (y0,            r_base * 1.00, RED_COL, 0.94),
        (y0 + h * 0.32, r_base * 1.08, RED_COL, 1.02),  # Classic lower-third entasis swell
        (y0 + h * 0.72, r_base * 0.98, RED_COL, 1.00),
        (y1,            r_base * 0.88, RED_COL, 0.95),
    ]
    timber.lathe(cx, cz, rings, segs=segs, hex_c=RED_COL, shade=1.0, smooth=True)


def build_ikgong_bracket(timber, cx, cz, y_cap, out_axis, out_sign, two_tier=True):
    """
    Sculpted Korean ikgong / jusimpo bracket assembly:
    flared judu capital, 2-tier carved curved ikgong bracket arms, haenggong, twin soro.
    out_axis: 'z' (main hall front/rear) or 'x' (flanking wings).
    """
    # Flared judu main capital block
    timber.slim_box(cx, y_cap, cz, 0.66, 0.22, 0.66, DAN_GREEN, 1.01, cap_top=True, cap_bottom=True)

    # Helper to place box oriented along bracket outward direction
    def place_arm(off_out, y0, w_par, h, d_out, hc, sh=1.0):
        if out_axis == "z":
            timber.slim_box(cx, y0, cz + out_sign * off_out, w_par, h, d_out, hc, sh,
                            cap_top=True, cap_bottom=True,
                            front=(out_sign > 0), back=(out_sign < 0))
        else:
            timber.slim_box(cx + out_sign * off_out, y0, cz, d_out, h, w_par, hc, sh,
                            cap_top=True, cap_bottom=True,
                            right=(out_sign > 0), left=(out_sign < 0))

    # Tier 1 carved cho-ikgong projecting arm (stepped bird-wing profile, zero coplanar planes)
    place_arm(0.42, y_cap + 0.16, 0.22, 0.20, 0.86, RED_DARK, 0.98)
    place_arm(0.88, y_cap + 0.22, 0.15, 0.17, 0.22, DAN_OCHRE, 1.05)  # Upturned carved beak tip (+3 cm clear)

    if two_tier:
        # Tier 2 projecting i-ikgong upper bracket arm + transverse haenggong + twin soro
        place_arm(0.60, y_cap + 0.36, 0.20, 0.18, 1.12, DAN_GREEN, 1.00)
        # Transverse haenggong cross-arm & twin soro bearing blocks
        if out_axis == "z":
            timber.slim_box(cx, y_cap + 0.24, cz + out_sign * 0.42, 1.18, 0.14, 0.22, DAN_GREEN, 0.98, cap_bottom=True)
            for sx in (-0.42, 0.42):
                timber.slim_box(cx + sx, y_cap + 0.38, cz + out_sign * 0.42, 0.22, 0.12, 0.22, DAN_OCHRE, 1.04)
        else:
            timber.slim_box(cx + out_sign * 0.42, y_cap + 0.24, cz, 0.22, 0.14, 1.18, DAN_GREEN, 0.98, cap_bottom=True)
            for sz in (-0.42, 0.42):
                timber.slim_box(cx + out_sign * 0.42, y_cap + 0.38, cz + sz, 0.22, 0.12, 0.22, DAN_OCHRE, 1.04)
        # Outer soro supporting oemokdori purlin
        place_arm(0.88, y_cap + 0.54, 0.26, 0.10, 0.26, DAN_OCHRE, 1.04)
    else:
        place_arm(0.56, y_cap + 0.36, 0.24, 0.12, 0.24, DAN_OCHRE, 1.04)


def build_hwaban(timber, cx, cz, y0, axis="z"):
    """Carved inter-columnar lotus/cloud hwaban strut + soro block between changbang and pyeongbang."""
    if axis == "z":
        timber.slim_box(cx, y0 + 0.04, cz, 0.46, 0.26, 0.22, DAN_OCHRE, 1.02, cap_top=False)
        timber.slim_box(cx, y0 + 0.30, cz, 0.52, 0.14, 0.28, DAN_GREEN, 1.04, cap_top=True)
    else:
        timber.slim_box(cx, y0 + 0.04, cz, 0.22, 0.26, 0.46, DAN_OCHRE, 1.02, cap_top=False)
        timber.slim_box(cx, y0 + 0.30, cz, 0.28, 0.14, 0.52, DAN_GREEN, 1.04, cap_top=True)


# ---------------------------------------------------------------------------
# 3. Corrugated Matbae Roof Builder (Sukiwa/Amkiwa + Sumaksae + Gyeopcheoma)
# ---------------------------------------------------------------------------
def build_corrugated_slope(roof, timber, surface_fn, n_ribs, n_rows, flip_winding,
                           add_rafters=True, n_rafters=100, double_eave=True,
                           sumaksae_r=0.095, sumaksae_len=0.085,
                           eave_soffit_drop=0.13):
    """
    Continuous smooth shared-vertex corrugated giwa roof slope with alternating
    amkiwa troughs and sukiwa crests, thin curved soffit, sumaksae medallions,
    and clearly exposed gyeopcheoma double rafters (seokkarae + buyeon + pyeonggodae).
    """
    n_u = n_ribs * 2 + 1
    crest_h = 0.095
    grid = []
    for iu in range(n_u):
        u = -1.0 + 2.0 * iu / (n_u - 1)
        is_crest = (iu % 2 == 1)
        col = []
        for ir in range(n_rows + 1):
            t = ir / n_rows
            px, py, pz = surface_fn(u, t)
            if is_crest:
                py += crest_h
                hc = GIWA_CREST
                sh = 0.94 + 0.14 * t
            else:
                hc = GIWA_TROUGH
                sh = 0.88 + 0.12 * t
            col.append(roof._v((px, py, pz), roof._rgba(hc, sh)))
        grid.append(col)

    for iu in range(n_u - 1):
        for ir in range(n_rows):
            v00 = grid[iu][ir]
            v10 = grid[iu + 1][ir]
            v11 = grid[iu + 1][ir + 1]
            v01 = grid[iu][ir + 1]
            vs = (v00, v10, v11, v01) if not flip_winding else (v10, v00, v01, v11)
            try:
                f = roof.bm.faces.new(vs)
                f.smooth = True
            except ValueError:
                pass

    # Matching thin curved dark soffit beneath roof slope (zero poke-through, clears rafters)
    s_u = max(10, n_ribs // 5)
    sgrid = []
    for iu in range(s_u + 1):
        u = -1.0 + 2.0 * iu / s_u
        col = []
        for ir in range(n_rows + 1):
            t = ir / n_rows
            px, py, pz = surface_fn(u, t)
            col.append(roof._v((px, py - eave_soffit_drop, pz), roof._rgba(GIWA_SOFFIT, 0.88)))
        sgrid.append(col)
    for iu in range(s_u):
        for ir in range(n_rows):
            v00 = sgrid[iu][ir]
            v10 = sgrid[iu + 1][ir]
            v11 = sgrid[iu + 1][ir + 1]
            v01 = sgrid[iu][ir + 1]
            vs = (v00, v01, v11, v10) if not flip_winding else (v00, v10, v11, v01)
            try:
                roof.bm.faces.new(vs)
            except ValueError:
                pass

    # Eave fascia edge strip closing between roof edge and soffit along t = 0
    e_top = []
    e_bot = []
    for iu in range(n_u):
        u = -1.0 + 2.0 * iu / (n_u - 1)
        is_crest = (iu % 2 == 1)
        px, py, pz = surface_fn(u, 0.0)
        e_top.append(roof._v((px, py + (crest_h if is_crest else 0.0), pz),
                             roof._rgba(GIWA_CREST if is_crest else GIWA_MAIN, 1.00)))
        e_bot.append(roof._v((px, py - eave_soffit_drop, pz), roof._rgba(GIWA_SOFFIT, 0.84)))
    for iu in range(n_u - 1):
        vs = (e_bot[iu], e_bot[iu + 1], e_top[iu + 1], e_top[iu]) if not flip_winding else \
             (e_bot[iu + 1], e_bot[iu], e_top[iu], e_top[iu + 1])
        try:
            roof.bm.faces.new(vs)
        except ValueError:
            pass

    # Smooth shared-vertex hexagonal sumaksae eave-end medallions on every sukiwa crest
    for iu in range(1, n_u, 2):
        u = -1.0 + 2.0 * iu / (n_u - 1)
        p_e = Vector(surface_fn(u, 0.0))
        p_in = Vector(surface_fn(u, 0.08))
        out_dir = p_e - p_in
        out_dir.y = 0.0
        if out_dir.length > 1e-5:
            out_dir.normalize()
        p0 = p_e + Vector((0.0, 0.025, 0.0))
        p1 = p0 + out_dir * sumaksae_len
        roof.tube([(p0.x, p0.y, p0.z), (p1.x, p1.y, p1.z)], sumaksae_r, 6,
                  GIWA_CREST, 1.12, smooth=True, cap_start=False, cap_end=True)

    # Exposed Double Eaves (gyeopcheoma: round seokkarae + square buyeon + pyeonggodae cleanly below soffit)
    if add_rafters:
        f_pts_u = [-0.985 + 1.97 * (i / 14.0) for i in range(15)]
        # Outer pyeonggodae tucked flush against soffit strictly ABOVE buyeon/seokkarae tips
        timber.tube([tuple(Vector(surface_fn(u, 0.015)) + Vector((0.0, -(eave_soffit_drop + 0.035), 0.0))) for u in f_pts_u],
                    0.035, 4, RED_DARK, 0.96, smooth=True)
        if double_eave:
            # Inner pyeonggodae tie-bar stepping cleanly between buyeon and seokkarae
            timber.tube([tuple(Vector(surface_fn(u, 0.135)) + Vector((0.0, -(eave_soffit_drop + 0.205), 0.0))) for u in f_pts_u],
                        0.044, 4, DAN_GREEN, 0.98, smooth=True)

        for i in range(n_rafters):
            u = -0.975 + 1.95 * (i / max(1, n_rafters - 1))
            if double_eave:
                # Outer square buyeon flying rafters cleanly BELOW pyeonggodae & fascia with exposed cream tips
                p_buy_out = Vector(surface_fn(u, 0.012)) + Vector((0.0, -(eave_soffit_drop + 0.130), 0.0))
                p_buy_in  = Vector(surface_fn(u, 0.165)) + Vector((0.0, -(eave_soffit_drop + 0.160), 0.0))
                timber.tube(
                    [(p_buy_in.x, p_buy_in.y, p_buy_in.z),
                     (p_buy_out.x, p_buy_out.y, p_buy_out.z)],
                    0.068, 4, DAN_GREEN, 1.00, smooth=True,
                    cap_start=False, cap_end=True, end_hex=DAN_CREAM
                )
                # Inner round seokkarae rafters stepped boldly BELOW buyeon & projecting past oemokdori
                p_seo_out = Vector(surface_fn(u, 0.095)) + Vector((0.0, -(eave_soffit_drop + 0.320), 0.0))
                p_seo_in  = Vector(surface_fn(u, 0.300)) + Vector((0.0, -(eave_soffit_drop + 0.600), 0.0))
                timber.tube(
                    [(p_seo_in.x, p_seo_in.y, p_seo_in.z),
                     (p_seo_out.x, p_seo_out.y, p_seo_out.z)],
                    0.082, 6, WOOD_FLOOR, 0.96, smooth=True,
                    cap_start=False, cap_end=True, end_hex=DAN_OCHRE
                )
            else:
                p_out = Vector(surface_fn(u, 0.018)) + Vector((0.0, -(eave_soffit_drop + 0.125), 0.0))
                p_in  = Vector(surface_fn(u, 0.280)) + Vector((0.0, -(eave_soffit_drop + 0.220), 0.0))
                timber.tube(
                    [(p_in.x, p_in.y, p_in.z),
                     (p_out.x, p_out.y, p_out.z)],
                    0.062, 5, WOOD_FLOOR, 0.96, smooth=True,
                    cap_start=False, cap_end=True, end_hex=DAN_OCHRE
                )


def build_mangwa(roof, x, y, z, axis="x", side=1, scale=1.0):
    """Sculpted mangwa end-finial tile terminating main yongmaru ridge."""
    s = scale
    if axis == "x":
        roof.chamfer_box(x, y, z, 0.28 * s, 0.72 * s, 0.62 * s, 0.05 * s, RIDGE_MAIN, 1.06)
        roof.slim_box(x + side * 0.14 * s, y + 0.14 * s, z, 0.10 * s, 0.44 * s, 0.42 * s,
                      GIWA_CREST, 1.10)
    else:
        roof.chamfer_box(x, y, z, 0.62 * s, 0.72 * s, 0.28 * s, 0.05 * s, RIDGE_MAIN, 1.06)
        roof.slim_box(x, y + 0.14 * s, z + side * 0.14 * s, 0.42 * s, 0.44 * s, 0.10 * s,
                      GIWA_CREST, 1.10)


def build_main_matbae_roof(roof, timber):
    """
    Iconic 101.4 m unbroken Jongmyo horizontal sweeping matbae gable roof:
    continuous corrugated sukiwa/amkiwa slopes, sumaksae medallions, double eaves,
    carved layered pungpan bargeboards, hyeoneo pendants, hwabangbyeok gable infill,
    crisp white-lime yongmaru & naerimmaru ridges, and twin mangwa finials.
    """
    cx, cz = 0.0, -0.20
    w, d, h = 101.4, 19.8, 4.64
    hw, hd = w * 0.5, d * 0.5
    y0 = Y_EAVE + 0.44  # 7.19 m (boldly exposes both gyeopcheoma rafter tiers; ridge top ~ 12.50 m)
    lift = 0.44

    def slope_pt(side_z, u, t):
        lx = cx + u * hw
        lz = cz + side_z * hd * (1.0 - t)
        end_lift = lift * (abs(u) ** 3.2) * (1.0 - t)
        sag = (t ** 1.46) * h
        return (lx, y0 + sag + end_lift, lz)

    # Front (+Z) & Rear (-Z) smooth corrugated giwa slopes + 80 double-eave rafters per side
    build_corrugated_slope(
        roof, timber, lambda u, t: slope_pt(+1, u, t),
        n_ribs=112, n_rows=5, flip_winding=False,
        add_rafters=True, n_rafters=80, double_eave=True,
        eave_soffit_drop=0.12
    )
    build_corrugated_slope(
        roof, timber, lambda u, t: slope_pt(-1, u, t),
        n_ribs=112, n_rows=5, flip_winding=True,
        add_rafters=True, n_rafters=80, double_eave=True,
        eave_soffit_drop=0.12
    )

    # East & West Gable End Walls (bakgongbyeok), Carved Layered Pungpan, Hyeoneo & Naerimmaru
    for sx in (-1, 1):
        gx_wall = cx + sx * 47.65  # Recessed gable infill aligned cleanly above hwabangbyeok wall
        p_f = slope_pt(+1, float(sx), 0.0)
        p_b = slope_pt(-1, float(sx), 0.0)
        p_t = slope_pt(+1, float(sx), 1.0)

        # Subdivided triangular gable wall (4 horizontal courses with decorative timber strips)
        n_g = 4
        for gi in range(n_g):
            t0 = gi / n_g
            t1 = (gi + 1) / n_g
            pf0 = slope_pt(+1, float(sx), t0)
            pf1 = slope_pt(+1, float(sx), t1)
            pb0 = slope_pt(-1, float(sx), t0)
            pb1 = slope_pt(-1, float(sx), t1)
            y_f0 = min(pf0[1] - 0.30, 6.95) if gi == 0 else (pf0[1] - 0.30)
            y_b0 = min(pb0[1] - 0.30, 6.95) if gi == 0 else (pb0[1] - 0.30)
            hc = GABLE_WALL if gi % 2 == 0 else WALL_BRICK
            if gi < n_g - 1:
                pts_q = (
                    (gx_wall, y_f0, pf0[2] * 0.94),
                    (gx_wall, y_b0, pb0[2] * 0.94),
                    (gx_wall, pb1[1] - 0.30, pb1[2] * 0.94),
                    (gx_wall, pf1[1] - 0.30, pf1[2] * 0.94),
                )
                if sx < 0:
                    pts_q = pts_q[::-1]
                roof.add_quad(*pts_q, hc, 0.96)
            else:
                pts_t = (
                    (gx_wall, y_f0, pf0[2] * 0.94),
                    (gx_wall, y_b0, pb0[2] * 0.94),
                    (gx_wall, p_t[1] - 0.28, cz),
                )
                if sx < 0:
                    pts_t = pts_t[::-1]
                roof.add_tri(*pts_t, WALL_PLASTER, 0.96)

        # Carved vertical timber gable king-post & struts on recessed bakgongbyeok
        for kz, kh_f in ((0.0, 0.88), (-3.8, 0.50), (+3.8, 0.50)):
            h_p = (p_t[1] - y0 - 0.45) * kh_f
            timber.slim_box(gx_wall + sx * 0.12, y0 - 0.10, cz + kz, 0.18, h_p, 0.24, RED_DARK, 0.96)
        # Protruding round dori purlin ends projecting cleanly out of the gable wall
        for t_dori in (0.28, 0.62):
            for sz in (-1, 1):
                pd = slope_pt(sz, float(sx), t_dori)
                timber.tube(
                    [(gx_wall, pd[1] - 0.42, pd[2]),
                     (cx + sx * (hw - 0.35), pd[1] - 0.42, pd[2])],
                    0.18, 6, WOOD_DARK, 0.96, smooth=True,
                    cap_start=False, cap_end=True, end_hex=DAN_OCHRE
                )
        # Ridge purlin (jongdori) end projecting at apex
        timber.tube(
            [(gx_wall, p_t[1] - 0.42, cz),
             (cx + sx * (hw - 0.25), p_t[1] - 0.42, cz)],
            0.22, 6, RED_DARK, 0.98, smooth=True,
            cap_start=False, cap_end=True, end_hex=DAN_OCHRE
        )

        # Continuous sloped Pungpan vertical wooden wind-shield planks under gable rake
        pung_x = cx + sx * (hw - 0.44)
        for sz in (-1, 1):
            rake = [slope_pt(sz, float(sx), k / 6.0) for k in range(7)]
            # Carved Bakgong outer bargeboard beam along exact roof rake
            for k in range(6):
                a, b = rake[k], rake[k + 1]
                timber.prism_beam(
                    (cx + sx * (hw - 0.08), a[1] - 0.34, a[2]),
                    (cx + sx * (hw - 0.08), b[1] - 0.34, b[2]),
                    0.10, 0.24, WOOD_DARK, 0.95
                )
                # Decorative lower red-trimmed edge bead on bargeboard
                timber.prism_beam(
                    (cx + sx * (hw - 0.04), a[1] - 0.56, a[2]),
                    (cx + sx * (hw - 0.04), b[1] - 0.56, b[2]),
                    0.07, 0.09, RED_DARK, 0.98
                )
            # Continuous trapezoidal pungpan plank courses tightly following rake slope down to clean hem
            y_hem = y0 + 0.22
            for k in range(6):
                a, b = rake[k], rake[k + 1]
                ya_top = a[1] - 0.32
                yb_top = b[1] - 0.32
                ya_bot = min(ya_top - 0.45, y_hem + 0.90 * (k / 6.0))
                yb_bot = min(yb_top - 0.45, y_hem + 0.90 * ((k + 1) / 6.0))
                hc = WOOD_DARK if k % 2 == 0 else WOOD_BATTEN
                # Outer face of pungpan shield (outward normal = sx)
                q_out = (
                    (pung_x + sx * 0.06, ya_bot, a[2]),
                    (pung_x + sx * 0.06, yb_bot, b[2]),
                    (pung_x + sx * 0.06, yb_top, b[2]),
                    (pung_x + sx * 0.06, ya_top, a[2]),
                )
                # Inner face of pungpan shield (outward normal = -sx)
                q_in = (
                    (pung_x - sx * 0.06, yb_bot, b[2]),
                    (pung_x - sx * 0.06, ya_bot, a[2]),
                    (pung_x - sx * 0.06, ya_top, a[2]),
                    (pung_x - sx * 0.06, yb_top, b[2]),
                )
                if sx * sz < 0:
                    q_out = q_out[::-1]
                    q_in = q_in[::-1]
                timber.add_quad(*q_out, hc, 0.95)
                timber.add_quad(*q_in, hc, 0.85)
                # Raised vertical plank seam batten along joint
                if k > 0:
                    timber.lattice_bar(
                        (pung_x + sx * 0.065, ya_bot + 0.03, a[2]),
                        (pung_x + sx * 0.065, ya_top - 0.03, a[2]),
                        0.04, 0.038, (float(sx), 0.0, 0.0), RED_DARK, 0.94
                    )
            # Crisp white-lime Naerimmaru gable verge ridge atop roof rake
            ridge_rake = [(p[0] - sx * 0.10, p[1] + 0.08, p[2]) for p in rake]
            p0_r, p1_r = Vector(ridge_rake[0]), Vector(ridge_rake[1])
            ridge_rake[0] = tuple(p0_r + (p1_r - p0_r).normalized() * 0.035)
            roof.ridge_profile(ridge_rake, half_w=0.25, lime_h=0.24, cap_h=0.16, cap_end=False)

        # Sculpted Hyeoneo (carved lotus/fish gable apex pendant)
        timber.slim_box(cx + sx * (hw - 0.04), p_t[1] - 1.35, cz, 0.20, 0.96, 0.58, DAN_GREEN, 1.02)
        timber.slim_box(cx + sx * (hw - 0.01), p_t[1] - 1.18, cz, 0.24, 0.48, 0.36, DAN_OCHRE, 1.06)

    # Unbroken 101.6 m horizontal Main Yongmaru Ridge with crisp white-lime band
    main_ridge = [slope_pt(+1, -1.0 + 2.0 * (i / 24.0), 1.0) for i in range(25)]
    main_ridge = [(p[0], p[1] + 0.04, p[2]) for p in main_ridge]
    roof.ridge_profile(main_ridge, half_w=0.36, lime_h=0.40, cap_h=0.22)

    # Twin sculpted Mangwa ridge-end finials
    for sx in (-1, 1):
        pe = main_ridge[0 if sx < 0 else -1]
        build_mangwa(roof, pe[0] + sx * 0.10, pe[1] + 0.02, pe[2], axis="x", side=sx, scale=1.08)


# ---------------------------------------------------------------------------
# 4. Main 101 m 19-Bay Spirit Shrine (Jeongjeon)
# ---------------------------------------------------------------------------
def build_spirit_chamber(timber, bx, y0, z_wall):
    """Closed red panmun and rolled blind, based on 종묘 정전 신실 (2013)."""
    def face(x0, y1, x1, y2, z, color, shade=1):
        timber.add_quad((bx+x0, y0+y1, z_wall+z), (bx+x1, y0+y1, z_wall+z),
                        (bx+x1, y0+y2, z_wall+z), (bx+x0, y0+y2, z_wall+z), color, shade)

    timber.slim_box(bx, y0, z_wall, 4.04, .22, .42, RED_COL)
    timber.slim_box(bx, y0+3.7, z_wall, 4.04, .16, .42, RED_DARK)
    face(-1.85, .22, 1.85, 3.7, .025, WOOD_DARK)
    for i in range(12):
        x = (i-6)*.3066
        face(x+.007, .22, x+.3, 3.7, .06, 0xb5462e, (.94, .88, 1, .97, .91)[i%5])
        for y in (.56, 1.66, 2.78):
            u = x+.153
            timber.add_quad((bx+u-.047,y0+y,z_wall+.083), (bx+u,y0+y-.06,z_wall+.10),
                            (bx+u+.047,y0+y,z_wall+.083), (bx+u,y0+y+.06,z_wall+.10), IRON_DARK)

    # Faceted reed roll, shaded binding bands, and suspension cords.
    section = [(2.89,.08), (2.84,.23), (2.94,.355), (3.1,.37), (3.34,.18)]
    for k, ((ya, za), (yb, zb)) in enumerate(zip(section, section[1:])):
        timber.add_quad((bx-1.83,y0+ya,z_wall+za), (bx+1.83,y0+ya,z_wall+za),
                        (bx+1.83,y0+yb,z_wall+zb), (bx-1.83,y0+yb,z_wall+zb),
                        0xb18a64, (.52,.72,1,.88)[k])
    for side in (-1, 1):
        x = bx+side*1.94
        timber.slim_box(x, y0, z_wall+.03, .2, 3.7, .34, RED_COL)
        face(side*1.94-.022, .26, side*1.94+.022, 3.68, .22, DAN_GREEN)
        # Projecting rounded sill ends with a recessed centre.
        for r, z, col in ((.165,.40,RED_COL),(.096,.42,RED_DARK)):
            def rim(i):
                a = i*math.pi/3
                return (x+r*math.cos(a), y0+.17+r*math.sin(a), z_wall+z)
            for i in range(6):
                timber.add_tri((x,y0+.17,z_wall+z), rim(i), rim(i+1), col)
                if z == .40:
                    a,b = rim(i),rim(i+1)
                    timber.add_quad(a, (*a[:2],z_wall+.18), (*b[:2],z_wall+.18), b, col, .84)
        for u in (.48, 1.41):
            h = u*side
            face(h-.045,3.31,h+.045,3.41,.21,DAN_OCHRE)
            face(h-.016,2.88,h+.016,3.32,.385,0xe2c397)
        h = 1.75*side
        timber.add_quad((bx+h-.014,y0+1.6,z_wall+.28), (bx+h+.014,y0+1.6,z_wall+.28),
                        (bx+h+.014,y0+3.24,z_wall+.39), (bx+h-.014,y0+3.24,z_wall+.39), DAN_CREAM)
        for offset in (-.038,.038):
            def loop(i,r):
                a = i*math.pi/3
                return (bx+h+offset+r*math.cos(a), y0+1.49+2.6*r*math.sin(a), z_wall+.29+offset*.3)
            for i in range(6):
                timber.add_quad(loop(i,.063),loop(i+1,.063),loop(i+1,.035),loop(i,.035),DAN_CREAM)


def build_main_shrine(stone, timber, roof, em, rng):
    """
    101 m 19-Bay Unbroken Horizontal Jongmyo Jeongjeon:
    granite plinth with segmented coping, 40 turned entasis columns on chamfered juchoseok,
    40 2-tier ikgong brackets, 38 inter-columnar hwaban, 19 spirit chambers, patterned
    hwabangbyeok brick-and-granite walls, and unbroken 101.4 m corrugated matbae roof.
    """
    # --- Main Granite Plinth (gidan): 95.6 x 16.8 m, y = +1.40..+2.00 m ---
    stone.box(0.0, Y_UP - 0.04, -0.20, 95.6, 0.44, 16.8, STONE_BASE, 0.97, cap_top=False)
    # Segmented myeonseok vertical ashlar panels along front (+Z) & rear (-Z) plinth
    build_ashlar_courses(stone, rng, -47.7, +47.7, Y_UP, Y_PLINTH - 0.20, +8.20,
                         True, +1, courses=1, block_len=4.9, depth=0.05)
    build_ashlar_courses(stone, rng, -47.7, +47.7, Y_UP, Y_PLINTH - 0.20, -8.60,
                         True, -1, courses=1, block_len=4.9, depth=0.05)
    # Plinth top platform deck & perimeter beveled coping (gapseok)
    stone.box(0.0, Y_PLINTH - 0.20, -0.20, 95.5, 0.20, 16.7, STONE_MID, 0.98,
              cap_top=True, front=False, back=False, left=False, right=False)
    build_coping_strip(stone, -48.05, +48.05, +7.65, +8.45, Y_PLINTH - 0.20, 0.23, seg_len=4.9)
    build_coping_strip(stone, -48.05, +48.05, -8.85, -8.05, Y_PLINTH - 0.20, 0.23, seg_len=4.9)
    for sx in (-1, 1):
        cx0 = (47.25 if sx > 0 else -48.05)
        cx1 = (48.05 if sx > 0 else -47.25)
        build_coping_strip(stone, cx0, cx1, -8.05, +7.65, Y_PLINTH - 0.20, 0.23, seg_len=3.9)

    # Stone gallery paving with narrow recessed joints.
    stone.box(0, Y_PLINTH, 6, 93.8, .10, 3.05, STONE_GROUT, .84, back=False)
    for i in range(57):
        x = COL_XS[0] + i*BAY_W/3
        for j in range(3):
            z = 4.49+j
            y = Y_PLINTH+.13
            end = x+BAY_W/3-.025
            stone.add_quad((x,y,z), (x,y,z+.975), (end,y,z+.975), (end,y,z),
                           STONE_PAVE_A, (.88, .95, .92, 1)[(i+3*j)%4])

    # --- 40 Turned Entasis Main Columns (20 Front + 20 Rear) on Chamfered Juchoseok ---
    y_col0 = Y_PLINTH + 0.28
    y_col1 = Y_EAVE - 0.62  # 6.13 m
    for cx in COL_XS:
        # Front colonnade column (lz = +7.45)
        build_juchoseok(stone, cx, Z_FRONT_COL, Y_PLINTH, size=0.84, h_base=0.18, h_drum=0.10)
        build_entasis_column(timber, cx, Z_FRONT_COL, y_col0, y_col1, r_base=0.315, segs=12)
        build_ikgong_bracket(timber, cx, Z_FRONT_COL, y_col1 - 0.02, "z", +1, two_tier=True)

        # Rear colonnade column (lz = -7.85)
        build_juchoseok(stone, cx, Z_REAR_COL, Y_PLINTH, size=0.82, h_base=0.18, h_drum=0.10)
        build_entasis_column(timber, cx, Z_REAR_COL, y_col0, y_col1, r_base=0.305, segs=12)
        build_ikgong_bracket(timber, cx, Z_REAR_COL, y_col1 - 0.02, "z", -1, two_tier=True)

        # Recessed chamber partition pilaster (lz = +4.42) & transverse gallery tie-beam (toebo)
        timber.slim_box(cx, Y_PLINTH + 0.13, Z_CHAMBER - 0.02, 0.34,
                        (y_col1 - 0.30) - (Y_PLINTH + 0.13), 0.32,
                        RED_COL, 0.95, cap_top=False)
        timber.slim_box(cx, y_col1 - 0.22, (Z_CHAMBER + Z_FRONT_COL) * 0.5, 0.28, 0.32,
                        Z_FRONT_COL - Z_CHAMBER - 0.30, RED_DARK, 0.96, cap_bottom=True)

    # --- 38 Inter-Columnar Carved Hwaban (19 Front + 19 Rear) ---
    for i in range(N_CHAMBERS):
        bx = (COL_XS[i] + COL_XS[i + 1]) * 0.5
        build_hwaban(timber, bx, Z_FRONT_COL, y_col1 - 0.06, axis="z")
        build_hwaban(timber, bx, Z_REAR_COL,  y_col1 - 0.06, axis="z")

    # --- Continuous 95 m Moro-Dancheong Friezes (Changbang, Pyeongbang, Dori) ---
    for z_line, out_s in ((Z_FRONT_COL, +1), (Z_REAR_COL, -1)):
        # Changbang (deep vermilion tie-beam linking column tops)
        timber.slim_box(0.0, y_col1 - 0.34, z_line, 94.6, 0.30, 0.42, RED_DARK, 0.96, cap_bottom=True)
        # Pyeongbang (celadon plate beam above changbang)
        timber.slim_box(0.0, y_col1 + 0.06, z_line, 95.0, 0.24, 0.48, DAN_GREEN, 0.98, cap_bottom=True)
        # Inner & outer dori purlins (jusimdori & oemokdori)
        timber.slim_box(0.0, y_col1 + 0.46, z_line, 95.8, 0.26, 0.46, DAN_OCHRE, 1.00, cap_bottom=True)
        timber.slim_box(0.0, y_col1 + 0.58, z_line + out_s * 0.86, 96.4, 0.22, 0.40, RED_DARK, 0.97, cap_bottom=True)
    # Recessed front chamber header beam along lz = +4.42
    timber.slim_box(0.0, y_col1 - 0.30, Z_CHAMBER - 0.02, 94.2, 0.32, 0.34, DAN_GREEN, 0.96, cap_bottom=True)

    # --- Patterned Brick-and-Granite Hwabangbyeok Core, Rear & Gable Walls ---
    # Core wall envelope: lx in [-47.4, +47.4] (w=94.8), lz in [-7.35, +4.35] (d=11.7, cz=-1.50)
    core_w, core_d, core_z = 94.8, 11.7, -1.50
    # Lower granite base wall (y = 2.00..3.15 m)
    stone.box(0.0, Y_PLINTH, core_z, core_w, 1.15, core_d, STONE_BASE, 0.95, cap_top=False)
    # Middle brick hwabangbyeok masonry (y = 3.15..5.45 m)
    timber.box(0.0, Y_PLINTH + 1.15, core_z, core_w - 0.06, 2.30, core_d - 0.06, WALL_BRICK, 0.95, cap_top=False)
    # Upper hoebyeok lime plaster band (y = 5.45..7.05 m, cleanly meeting gable wall infill)
    timber.box(0.0, Y_PLINTH + 3.45, core_z, core_w - 0.10, 1.60, core_d - 0.10, WALL_PLASTER, 0.98, cap_top=False)

    # Patterned horizontal stone/brick relief belt courses on East & West gable hwabangbyeok walls
    for sx in (-1, 1):
        gx = sx * (core_w * 0.5)
        for bi, by in enumerate((Y_PLINTH + 1.55, Y_PLINTH + 2.15, Y_PLINTH + 2.75, Y_PLINTH + 3.30)):
            hc = WALL_BRICK_LT if bi % 2 == 0 else STONE_LIGHT
            timber.box(gx + sx * 0.045, by, core_z, 0.09, 0.16, core_d - 0.16, hc, 0.98,
                       cap_top=True, cap_bottom=False,
                       left=(sx < 0), right=(sx > 0), front=True, back=True)
        # Authentic Jongmyo front-gallery enclosing brick-and-granite buttress end walls (lx = +-47.25)
        ex = sx * 47.25
        stone.slim_box(ex, Y_PLINTH, 6.05, 0.72, 1.15, 3.40, STONE_BASE, 0.96, cap_top=False)
        timber.slim_box(ex, Y_PLINTH + 1.15, 6.05, 0.66, 2.30, 3.30, WALL_BRICK, 0.96, cap_top=False)
        timber.slim_box(ex, Y_PLINTH + 3.45, 6.00, 0.62, 1.25, 3.10, WALL_PLASTER, 0.98, cap_top=False)
        for bi, by in enumerate((Y_PLINTH + 1.55, Y_PLINTH + 2.25, Y_PLINTH + 2.95)):
            timber.box(ex + sx * 0.36, by, 6.05, 0.08, 0.15, 3.25, WALL_BRICK_LT, 0.99,
                       cap_top=True, left=(sx < 0), right=(sx > 0))

    # Rear (-Z) articulated brick-and-granite belt courses + 19 bay vertical blind framing
    for by in (Y_PLINTH + 1.65, Y_PLINTH + 2.45, Y_PLINTH + 3.25):
        timber.box(0.0, by, -7.39, core_w - 0.30, 0.16, 0.08, WALL_BRICK_LT, 0.95,
                   cap_top=True, front=False, back=True)
    for cx in COL_XS:
        timber.box(cx, Y_PLINTH + 1.15, -7.40, 0.24, 3.55, 0.08, RED_DARK, 0.92,
                   cap_top=False, front=False, back=True)

    # --- All 19 Individual Spirit Chambers (19-sil) along Recessed Gallery Wall (lz = +4.45) ---
    for i in range(N_CHAMBERS):
        bx = (COL_XS[i] + COL_XS[i + 1]) * 0.5
        build_spirit_chamber(timber, bx, Y_PLINTH, Z_CHAMBER)

    # --- Unbroken 101.4 m Corrugated Matbae Roof + Double Eaves ---
    build_main_matbae_roof(roof, timber)



# ---------------------------------------------------------------------------
# 5. Flanking Colonnaded Courtyard Wings (Dongwollang & Seowollang)
# ---------------------------------------------------------------------------
def build_flanking_pavilions(stone, timber, roof, em):
    """
    Dongwollang (East, lx=+48.60) & Seowollang (West, lx=-48.60) flanking wings:
    positioned strictly south of the main shrine front colonnade & buttress end walls
    (z >= 8.30 m) so Bay 0 and Bay 18 spirit chambers are 100% unobstructed, with
    beveled granite plinths, 14 turned entasis columns (7 per wing), 14 ikgong brackets,
    3 courtyard bays per wing with proud panmun shutters & visibly glowing gyochang
    windows, exposed seokkarae rafters, and lower corrugated matbae roofs tucking cleanly
    underneath Jeongjeon's sweeping eaves.
    """
    y_plinth = Y_UP + 0.44      # 1.84 m
    y_eave   = y_plinth + 3.10  # 4.94 m (tucks wing ridge cleanly below main eave buyeon)
    pw, pd = 7.80, 10.40
    wz = 13.85                  # Spans z in [8.65, 19.05] (plinth coping 8.47..19.23)

    # 4 inner courtyard columns (3 unobstructed bays south of main shrine) + 3 outer columns = 7 per wing
    inner_zs = (9.05, 12.25, 15.45, 18.65)
    outer_zs = (9.05, 13.85, 18.65)

    for side in (-1, 1):
        wx = side * 48.60
        inner_x = wx - side * 3.35   # +-45.25 m (faces courtyard inward)
        outer_x = wx + side * 3.35   # +-51.95 m (outer perimeter wall)
        wall_in_x = wx - side * 1.45 # +-47.15 m (recessed chamber front wall inside veranda)
        in_dir = -side

        # Wing granite plinth with beveled coping (strictly z >= 8.47 m, inside coll bounds)
        stone.box(wx, Y_UP - 0.04, wz, pw + 0.20, 0.30, pd + 0.20, STONE_BASE, 0.96, cap_top=False)
        stone.chamfer_box(wx, y_plinth - 0.18, wz, pw + 0.36, 0.19, pd + 0.36, 0.045, STONE_LIGHT, 1.04)

        # Open veranda timber floor along courtyard side
        timber.box(wx - side * 2.40, y_plinth + 0.02, wz, 1.95, 0.08, pd - 0.30, WOOD_FLOOR, 0.95)

        # Enclosed wing masonry body (granite base + patterned brick + lime plaster)
        body_x = wx + side * 0.95
        body_w = 4.80
        stone.box(body_x, y_plinth, wz, body_w, 0.70, pd - 0.50, STONE_BASE, 0.94, cap_top=False)
        timber.box(body_x, y_plinth + 0.70, wz, body_w - 0.06, 1.45, pd - 0.56, WALL_BRICK, 0.96, cap_top=False)
        timber.box(body_x, y_plinth + 2.15, wz, body_w - 0.10, 0.80, pd - 0.60, WALL_PLASTER, 0.98, cap_top=False)
        # Decorative brick belt courses on outer wing wall
        for by in (y_plinth + 1.10, y_plinth + 1.72):
            timber.box(body_x + side * (body_w * 0.5 + 0.04), by, wz, 0.08, 0.13, pd - 0.70,
                       WALL_BRICK_LT, 0.98, cap_top=True, left=(side < 0), right=(side > 0))

        # 7 turned entasis columns per wing (4 inner courtyard + 3 outer wall columns)
        y_c0 = y_plinth + 0.22
        y_c1 = y_eave - 0.48
        for cz in inner_zs:
            build_juchoseok(stone, inner_x, cz, y_plinth, size=0.62, h_base=0.14, h_drum=0.08)
            build_entasis_column(timber, inner_x, cz, y_c0, y_c1, r_base=0.22, segs=10)
            build_ikgong_bracket(timber, inner_x, cz, y_c1 - 0.02, "x", in_dir, two_tier=False)
            # Transverse tie-beam into recessed chamber wall
            timber.slim_box((inner_x + wall_in_x) * 0.5, y_c1 - 0.16, cz,
                            abs(inner_x - wall_in_x), 0.20, 0.20, RED_DARK, 0.96, cap_bottom=True)

        for cz in outer_zs:
            build_juchoseok(stone, outer_x, cz, y_plinth, size=0.58, h_base=0.14, h_drum=0.08)
            build_entasis_column(timber, outer_x, cz, y_c0, y_c1, r_base=0.20, segs=10)
            build_ikgong_bracket(timber, outer_x, cz, y_c1 - 0.02, "x", side, two_tier=False)

        # Wing changbang, pyeongbang & dori friezes along courtyard & outer faces (z in [8.50, 19.20])
        for fx in (inner_x, outer_x):
            timber.slim_box(fx, y_c1 - 0.22, wz, 0.28, 0.22, pd - 0.30, RED_DARK, 0.96, cap_bottom=True)
            timber.slim_box(fx, y_c1 + 0.04, wz, 0.34, 0.18, pd + 0.05, DAN_GREEN, 0.98, cap_bottom=True)
            timber.slim_box(fx, y_c1 + 0.32, wz, 0.32, 0.18, pd + 0.25, DAN_OCHRE, 1.00, cap_bottom=True)

        # 3 unobstructed courtyard-facing wing chamber bays with proud shutters & glowing gyochang windows
        for bi in range(3):
            bz = (inner_zs[bi] + inner_zs[bi + 1]) * 0.5
            # Recessed backing frame embedded into masonry wall (courtyard face at wall_in_x + in_dir * 0.05)
            timber.slim_box(wall_in_x + in_dir * 0.015, y_plinth + 0.10, bz, 0.07, 2.30, 2.36,
                            WOOD_BATTEN, 0.94, cap_bottom=True)
            # Dark pine double shutter clearly proud (+5.0 cm ahead of frame, front at +0.10)
            timber.box(wall_in_x + in_dir * 0.075, y_plinth + 0.16, bz, 0.05, 1.50, 2.08,
                       WOOD_DOOR, 0.95, cap_top=True, cap_bottom=True,
                       left=(in_dir < 0), right=(in_dir > 0))
            # 2 horizontal ttijang rails proud of shutter (+4.0 cm ahead, front at +0.14)
            timber.box(wall_in_x + in_dir * 0.120, y_plinth + 0.50, bz, 0.04, 0.08, 2.04,
                       WOOD_BATTEN, 0.90, cap_top=True, cap_bottom=True,
                       left=(in_dir < 0), right=(in_dir > 0))
            timber.box(wall_in_x + in_dir * 0.120, y_plinth + 1.30, bz, 0.04, 0.08, 2.04,
                       WOOD_BATTEN, 0.90, cap_top=True, cap_bottom=True,
                       left=(in_dir < 0), right=(in_dir > 0))
            # Upper gyochang warm night-glow pane clearly proud of frame (+5.0 cm ahead, front at +0.10)
            em.box(wall_in_x + in_dir * 0.075, y_plinth + 1.78, bz, 0.05, 0.54, 2.08,
                   EM_CHAMBER, 0.92, cap_top=False, cap_bottom=False,
                   front=False, back=False, left=(in_dir < 0), right=(in_dir > 0))
            # Wooden mullions seated into backing frame (+0.05) & proud of glowing pane (+0.15)
            for mz_off in (-0.64, 0.0, +0.64):
                timber.box(wall_in_x + in_dir * 0.10, y_plinth + 1.76, bz + mz_off, 0.10, 0.58, 0.06,
                           WOOD_BATTEN, 0.98, cap_top=True, cap_bottom=True,
                           left=(in_dir < 0), right=(in_dir > 0))

        # --- Flanking Wing Corrugated Matbae Roof (N-S ridge along Z, tucked cleanly under main eave) ---
        hw_r, hd_r, rh = 4.65, 5.55, 1.70
        y_r0 = y_eave + 0.16  # 5.10 m -> ridge base 6.80 m, ridge top 7.18 m < 7.22 m main buyeon

        def wing_slope(sx_loc, u, t):
            # u runs along Z (-1..+1 -> north..south), t runs eave (0) -> ridge (1)
            lx = wx + sx_loc * hw_r * (1.0 - t)
            lz = wz + u * hd_r
            ly = y_r0 + (t ** 1.42) * rh + 0.12 * (abs(u) ** 2.6) * (1.0 - t)
            return (lx, ly, lz)

        # East (+1) & West (-1) corrugated slopes with 18 tile courses & exposed seokkarae rafters
        build_corrugated_slope(
            roof, timber, lambda u, t: wing_slope(+1, u, t),
            n_ribs=18, n_rows=4, flip_winding=True,
            add_rafters=True, n_rafters=12, double_eave=False,
            sumaksae_r=0.075, sumaksae_len=0.065, eave_soffit_drop=0.13
        )
        build_corrugated_slope(
            roof, timber, lambda u, t: wing_slope(-1, u, t),
            n_ribs=18, n_rows=4, flip_winding=False,
            add_rafters=True, n_rafters=12, double_eave=False,
            sumaksae_r=0.075, sumaksae_len=0.065, eave_soffit_drop=0.13
        )

        # South (+Z) & North (-Z) closed gable walls, carved bargeboards & naerimmaru verge ridges
        for g_sign in (-1, 1):
            gz = wz + g_sign * (hd_r - 0.28)
            p_t = wing_slope(+1, float(g_sign), 1.0)
            g_pts = (
                (wx - hw_r + 0.25, y_r0 - 0.15, gz),
                (wx + hw_r - 0.25, y_r0 - 0.15, gz),
                (wx, p_t[1] - 0.18, gz),
            )
            if g_sign < 0:
                g_pts = g_pts[::-1]
            roof.add_tri(*g_pts, GABLE_WALL, 0.96)
            timber.slim_box(wx, y_r0 - 0.15, gz + g_sign * 0.08, 0.16, rh - 0.20, 0.12, RED_DARK, 0.96)
            for sx_loc in (-1, 1):
                rake = [wing_slope(sx_loc, float(g_sign), k / 5.0) for k in range(6)]
                for k in range(5):
                    a, b = rake[k], rake[k + 1]
                    timber.prism_beam(
                        (a[0], a[1] - 0.22, wz + g_sign * (hd_r - 0.06)),
                        (b[0], b[1] - 0.22, wz + g_sign * (hd_r - 0.06)),
                        0.07, 0.14, WOOD_DARK, 0.95
                    )
                ridge_rake = [(p[0], p[1] + 0.06, p[2] - g_sign * 0.08) for p in rake]
                p0_r, p1_r = Vector(ridge_rake[0]), Vector(ridge_rake[1])
                ridge_rake[0] = tuple(p0_r + (p1_r - p0_r).normalized() * 0.035)
                roof.ridge_profile(ridge_rake, half_w=0.16, lime_h=0.16, cap_h=0.11, cap_end=False)

        # Wing N-S main yongmaru ridge with white-lime band & south mangwa finial
        w_ridge = [wing_slope(+1, -1.0 + 2.0 * (i / 10.0), 1.0) for i in range(11)]
        w_ridge = [(p[0], p[1] + 0.03, p[2]) for p in w_ridge]
        roof.ridge_profile(w_ridge, half_w=0.24, lime_h=0.24, cap_h=0.14)
        build_mangwa(roof, w_ridge[-1][0], w_ridge[-1][1] + 0.02, w_ridge[-1][2] + 0.06,
                     axis="z", side=+1, scale=0.72)



# ---------------------------------------------------------------------------
# Scene Assembly, Quantization Pipeline & Optional Multi-Angle Cycles Review
# ---------------------------------------------------------------------------
def build_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    rng = random.Random(227)  # National Treasure No. 227 deterministic seed

    stone  = BucketBuilder("Stone_Granite",    roughness=0.88, metallic=0.02)
    timber = BucketBuilder("Timber_Dancheong", roughness=0.70, metallic=0.04)
    roof   = BucketBuilder("Roof_Giwa",        roughness=0.80, metallic=0.05)
    em     = BucketBuilder("Night_Emissive",   roughness=0.35, metallic=0.05,
                           emissive_rgb=(1.0, .55, .22), emissive_strength=1.55)

    build_woldae_terrace(stone, timber, em, rng)
    build_main_shrine(stone, timber, roof, em, rng)
    build_flanking_pavilions(stone, timber, roof, em)

    objs = [b.to_object() for b in (stone, timber, roof, em)]
    return objs


def export_raw_glb(raw_path):
    os.makedirs(os.path.dirname(os.path.abspath(raw_path)), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(raw_path),
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_normals=True,
        export_attributes=True,
        export_materials="EXPORT",
        export_texcoords=False,
        export_tangents=False,
        export_lights=False,
        export_cameras=False,
        export_animations=False,
    )


def quantize_glb(raw_path, out_path):
    """Quantize with gltfpack -kn -km -vp 14 -vt 12 -vn 8 (strictly without -c/-cc)."""
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    local_bin = REPO_ROOT / "node_modules" / ".bin" / "gltfpack"
    if local_bin.exists():
        cmd = [str(local_bin)]
    else:
        npx = shutil.which("npx")
        if not npx:
            raise RuntimeError("Neither node_modules/.bin/gltfpack nor npx was found in PATH")
        cmd = [npx, "gltfpack"]
    cmd += [
        "-i", str(raw_path),
        "-o", str(out_path),
        "-kn", "-km", "-vp", "14", "-vt", "12", "-vn", "8",
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, check=False)
    if res.returncode != 0:
        raise RuntimeError(f"gltfpack failed ({res.returncode}): {res.stderr or res.stdout}")


def render_review_views(glb_path, review_dir):
    """Re-import the final quantized GLB, run ray-cast probes, and render 5 Cycles PNG views."""
    os.makedirs(review_dir, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb_path))

    # Measure imported bounding box & mesh summary in Three.js local coordinates
    depsgraph = bpy.context.evaluated_depsgraph_get()
    bb_min = [1e9, 1e9, 1e9]
    bb_max = [-1e9, -1e9, -1e9]
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH":
            continue
        mw = obj.matrix_world
        for corner in obj.bound_box:
            bw = mw @ Vector(corner)
            # Blender (bx, by, bz) -> Three.js (lx=bx, ly=bz, lz=-by)
            lx, ly, lz = bw.x, bw.z, -bw.y
            bb_min[0] = min(bb_min[0], lx)
            bb_min[1] = min(bb_min[1], ly)
            bb_min[2] = min(bb_min[2], lz)
            bb_max[0] = max(bb_max[0], lx)
            bb_max[1] = max(bb_max[1], ly)
            bb_max[2] = max(bb_max[2], lz)
    print(f"[review] Imported Three.js bbox: X=[{bb_min[0]:.3f}, {bb_max[0]:.3f}], "
          f"Y=[{bb_min[1]:.3f}, {bb_max[1]:.3f}], Z=[{bb_min[2]:.3f}, {bb_max[2]:.3f}]")

    # Ray-cast structural checks (in Blender coords: bx=lx, by=-lz, bz=ly)
    # 1) Ridge height along central X axis (lz = -0.2 -> by = +0.2)
    ok_ridge, loc_r, _, _, obj_r, _ = bpy.context.scene.ray_cast(
        depsgraph, Vector((0.0, 0.20, 25.0)), Vector((0.0, 0.0, -1.0))
    )
    print(f"[review] Ridge probe: hit={ok_ridge}, y={loc_r.z if ok_ridge else -999.0:.3f}, obj={obj_r.name if ok_ridge else None}")

    # 2) Upper Woldae Sinro & Lower Woldae Bakseok probes
    ok_up, loc_up, _, _, obj_up, _ = bpy.context.scene.ray_cast(
        depsgraph, Vector((0.0, -14.0, 10.0)), Vector((0.0, 0.0, -1.0))
    )
    ok_lo, loc_lo, _, _, obj_lo, _ = bpy.context.scene.ray_cast(
        depsgraph, Vector((20.0, -32.0, 10.0)), Vector((0.0, 0.0, -1.0))
    )
    print(f"[review] Upper Sinro probe: hit={ok_up}, y={loc_up.z if ok_up else -999.0:.3f}")
    print(f"[review] Lower Bakseok probe: hit={ok_lo}, y={loc_lo.z if ok_lo else -999.0:.3f}")

    # Ground plane approximating sloping courtyard terrain around lower stairs (Blender Z = -5.5)
    bpy.ops.mesh.primitive_plane_add(size=360.0, location=(0.0, -20.0, -5.80))
    gnd = bpy.context.object
    gmat = bpy.data.materials.new("GroundPreview")
    gmat.use_nodes = True
    gmat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.36, 0.35, 0.30, 1.0)
    gmat.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.94
    gnd.data.materials.append(gmat)

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 640
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    scene.world = bpy.data.worlds.new("SeoulDaylight")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes["Background"]

    # Daylight key + fill lights
    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(48), math.radians(-16), math.radians(-36)))
    sun_key = bpy.context.object
    sun_key.data.energy = 2.8
    sun_key.data.color = (1.0, 0.96, 0.89)

    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(64), math.radians(18), math.radians(144)))
    sun_fill = bpy.context.object
    sun_fill.data.energy = 0.75
    sun_fill.data.color = (0.82, 0.88, 1.0)

    def set_lighting(night=False):
        for mat in bpy.data.materials:
            if "emissive" in mat.name.lower() and mat.use_nodes:
                bsdf = mat.node_tree.nodes.get("Principled BSDF")
                if bsdf and "Emission Strength" in bsdf.inputs:
                    bsdf.inputs["Emission Strength"].default_value = 1.55 if night else 0.12
        if night:
            bg.inputs[0].default_value = (0.04, 0.06, 0.12, 1.0)
            bg.inputs[1].default_value = 0.22
            sun_key.data.energy = 0.25
            sun_key.data.color = (0.55, 0.65, 0.90)
            sun_fill.data.energy = 0.12
        else:
            bg.inputs[0].default_value = (0.64, 0.76, 0.90, 1.0)
            bg.inputs[1].default_value = 0.78
            sun_key.data.energy = 2.8
            sun_key.data.color = (1.0, 0.96, 0.89)
            sun_fill.data.energy = 0.75

    # Remember: Blender coords (bx, by, bz) = (lx, -lz, ly), so South (+Z) is Blender -Y!
    views = [
        ("01_hero_sw.png",               False, (-56.0, -82.0, 21.0), (0.0, -14.0, 4.2),  34),
        ("02_closeup_front_bays.png",    False, (-13.5, -24.5,  5.6), (0.0,  -4.5, 4.8),  42),
        ("03_rear_gable_hwabangbyeok.png", False, (68.0,  +24.0, 13.5), (34.0,  0.0, 5.8), 38),
        ("04_top_woldae_sinro.png",      False, ( 22.0, -88.0, 58.0), (0.0, -18.0, 2.0),  30),
        ("05_night_emissive.png",        True,  (-44.0, -72.0, 16.5), (0.0, -12.0, 4.5),  36),
    ]

    for fname, is_night, loc, aim, lens in views:
        set_lighting(night=is_night)
        bpy.ops.object.camera_add(location=loc)
        cam = bpy.context.object
        cam.rotation_euler = (Vector(aim) - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam.data.lens = lens
        scene.camera = cam
        out_png = str(Path(review_dir) / fname)
        scene.render.filepath = out_png
        bpy.ops.render.render(write_still=True)
        bpy.data.objects.remove(cam, do_unlink=True)
        print(f"[review] Rendered {out_png}")


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser(description="Generate Jongmyo Jeongjeon UNESCO hero GLB")
    p.add_argument("--out", default=str(DEFAULT_OUT_GLB), help="Output quantized GLB path")
    p.add_argument("--review", default=None, help="Optional directory to render 5 multi-angle Cycles PNGs")
    return p.parse_args(argv)


def main():
    args = parse_args()
    out_path = Path(args.out).resolve()
    objs = build_scene()

    total_tris = 0
    total_verts = 0
    print(f"[jongmyo] Built {len(objs)} meshes:")
    for obj in objs:
        m = obj.data
        nt = len(m.polygons)
        nv = len(m.vertices)
        total_tris += nt
        total_verts += nv
        print(f"  - {obj.name:18s}: {nt:6d} tris, {nv:6d} verts")
    print(f"[jongmyo] Raw total: {total_tris} tris, {total_verts} verts (v/t={total_verts/max(1,total_tris):.3f})")

    with tempfile.TemporaryDirectory(prefix="jongmyo_raw_") as tmpd:
        raw_path = Path(tmpd) / "raw.glb"
        export_raw_glb(raw_path)
        quantize_glb(raw_path, out_path)

    size = out_path.stat().st_size
    print(f"[jongmyo] Exported quantized GLB: {out_path} ({size:,} B / {size/1024:.1f} KiB)")

    if args.review:
        render_review_views(out_path, Path(args.review).resolve())


if __name__ == "__main__":
    main()
