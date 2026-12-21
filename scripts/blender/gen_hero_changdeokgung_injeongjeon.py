"""
scripts/blender/gen_hero_changdeokgung_injeongjeon.py
Blender 4.0.2 Headless Hero Landmark Generator (code: MIT, 3D model: CC-BY-SA-4.0)

Changdeokgung Injeongjeon (National Treasure No. 225, UNESCO World Heritage).
Three.js local frame (ry = 0.1071 rad, +Z South facing courtyard, +X East).
Blender mapping: to_b(lx, ly, lz) = (lx, -lz, ly) exported with export_yup=True.

CRITICAL CLEARANCE:
  Entire mesh remains strictly within localX in [-17.0, +17.0] to preserve
  clearance from adjacent palace-changdeokgung coll[69] at localX = +17.5 m.

5 merged vertex-colored PBR meshes (5 draw calls, 0 embedded textures):
  1. Stone_Granite    (roughness 0.86, metallic 0.02, non-emissive)
  2. Timber_Dancheong (roughness 0.68, metallic 0.04, non-emissive)
  3. Roof_Giwa        (roughness 0.78, metallic 0.06, non-emissive)
  4. Bronze_Gold      (roughness 0.34, metallic 0.82, non-emissive)
  5. Night_Emissive   (roughness 0.35, metallic 0.05, warm gold emission str 1.55)

Usage:
  /usr/bin/blender --background --python-exit-code 1 \
    --python scripts/blender/gen_hero_changdeokgung_injeongjeon.py -- \
    --raw /tmp/r6_s1_injeongjeon/raw.glb
"""

import argparse
import math
import os
import random
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_OUT_GLB = REPO_ROOT / "public" / "models" / "heroes" / "changdeokgung.glb"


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
# Authentic Changdeokgung Injeongjeon Architectural Palette
# ---------------------------------------------------------------------------
STONE_BASE    = 0xc8c1b4  # Honed granite ashlar wall
STONE_LIGHT   = 0xded8cc  # Coping slab / rank stone
STONE_MID     = 0xbeb7a9  # Ashlar mid-tone variation
STONE_DARK    = 0x9c9588  # Lower weathered skirt / shadow riser
STONE_PAVE    = 0xc4bdb1  # Courtyard bakseok flagstones
STONE_GROUT   = 0xa59e92  # Recessed granite flagstone joint bed
STONE_EODO    = 0xd4cdc1  # Central royal walkway (eodo)
STONE_DAPDO   = 0xe2dcd0  # Carved phoenix ramp slab (dapdo)
STONE_RELIEF  = 0xc9c2b4  # Sculpted phoenix relief shadow accent

RED_COL       = 0x9b2d22  # Royal vermilion column (juhong)
RED_DARK      = 0x762119  # Shadowed vermilion lintel / frame
RED_BRIGHT    = 0xb23628  # Dancheong vermilion accent
DAN_GREEN     = 0x2c6d56  # Dancheong celadon green (noerok/hayeop)
DAN_TEAL      = 0x205447  # Deep turquoise bracket shadow
DAN_COBALT    = 0x254776  # Dancheong cobalt blue (guncheong)
DAN_OCHRE     = 0xc78f3c  # Dancheong ochre / yellow band
DAN_WHITE     = 0xe6e0d2  # Crisp white dancheong line
WOOD_DOOR     = 0x7c2d20  # Vermilion-stained diagonal lattice door frame
WOOD_MULLION  = 0x62241a  # Fine diagonal bitsal lattice rib
WOOD_DARK     = 0x3b261b  # Dark timber rafter / soffit beam
WOOD_FLOOR    = 0x7a5438  # Perimeter timber umulmaru floor
WALL_PLASTER  = 0xe1d9c8  # Traditional lime plaster (hoebyeok)
WALL_HANJI    = 0xede3cc  # Warm hanji paper panel
PLAQUE_INK    = 0x181614  # Deep obsidian-ink signboard background

GIWA_MAIN     = 0x383e47  # Charcoal-slate giwa roof tile
GIWA_TROUGH   = 0x252a31  # Deep concave amkiwa trough
GIWA_CREST    = 0x464e59  # Sunlit convex sukiwa ridge
GIWA_SOFFIT   = 0x2d2018  # Shadowed eave underside
RIDGE_TILE    = 0x454b56  # Stacked jeoksae ridge tile
RIDGE_LIME    = 0xe0dbd0  # Crisp white lime mortar band (yangseongbareum)
GABLE_PANEL   = 0x8d867a  # Recessed triangular hapgak gable infill
GABLE_BRICK   = 0x6d665c  # Decorative brick trim in gable
FINIAL_SLATE  = 0x4c5360  # Chwidu / yongdu / japsang sculptural slate

BRONZE_DARK   = 0x3d3a30  # Patinated dark bronze cauldron (deumeu)
BRONZE_RIM    = 0x5c5544  # Burnished bronze rim / ring lug
BRONZE_WATER  = 0x232d2b  # Still fire-water surface inside cauldron
GOLD_ROYAL    = 0xd4a948  # Imperial plum-blossom & signboard gold
GOLD_BRIGHT   = 0xe6be5c  # Raised petal / calligraphy gold highlight
GOLD_DEEP     = 0xa88030  # Carved gold frame recess

EM_HANJI      = 0xffe4b2  # Daylight-friendly cream-gold hanji glow pane
EM_EAVE       = 0xffd286  # Warm golden under-eave bracket uplight
EM_PLAQUE     = 0xffe2a4  # Royal signboard warm accent light
EM_STONE      = 0xffd896  # Subtle woldae / eodo warm accent


class BucketBuilder:
    """Vertex-colored bmesh accumulator for a single merged PBR material bucket."""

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
        """Crisp flat-shaded box with selectable faces to minimize vertex overhead."""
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

    def chamfer_box(self, cx, y0, cz, w, h, d, bevel, hex_c, shade=1.0, cap_bottom=False):
        """Beveled-top architectural stone block (coping, plinth, rank stone)."""
        hx, hz = w * 0.5, d * 0.5
        b = min(bevel, hx * 0.35, hz * 0.35, h * 0.45)
        ym = y0 + h - b
        y1 = y0 + h
        x0, x1 = cx - hx, cx + hx
        z0, z1 = cz - hz, cz + hz
        xb0, xb1 = x0 + b, x1 - b
        zb0, zb1 = z0 + b, z1 - b
        # Vertical lower sides
        self.add_quad((x0, y0, z1), (x1, y0, z1), (x1, ym, z1), (x0, ym, z1), hex_c, shade * 1.00)
        self.add_quad((x1, y0, z0), (x0, y0, z0), (x0, ym, z0), (x1, ym, z0), hex_c, shade * 0.90)
        self.add_quad((x0, y0, z0), (x0, y0, z1), (x0, ym, z1), (x0, ym, z0), hex_c, shade * 0.88)
        self.add_quad((x1, y0, z1), (x1, y0, z0), (x1, ym, z0), (x1, ym, z1), hex_c, shade * 0.94)
        # Top bevels
        self.add_quad((x0, ym, z1), (x1, ym, z1), (xb1, y1, zb1), (xb0, y1, zb1), hex_c, shade * 1.04)
        self.add_quad((x1, ym, z0), (x0, ym, z0), (xb0, y1, zb0), (xb1, y1, zb0), hex_c, shade * 0.98)
        self.add_quad((x0, ym, z0), (x0, ym, z1), (xb0, y1, zb1), (xb0, y1, zb0), hex_c, shade * 0.96)
        self.add_quad((x1, ym, z1), (x1, ym, z0), (xb1, y1, zb0), (xb1, y1, zb1), hex_c, shade * 1.01)
        # Top cap
        self.add_quad((xb0, y1, zb1), (xb1, y1, zb1), (xb1, y1, zb0), (xb0, y1, zb0), hex_c, shade * 1.07)
        if cap_bottom:
            self.add_quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), hex_c, shade * 0.76)

    def lattice_bar(self, p0, p1, half_w, depth, out_vec, hex_c, shade=1.0):
        """Compact 2-face raised triangular ridge bar (4 tris, 6 verts) for crisp bitsal diagonal lattice."""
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

    def lathe(self, cx, cz, rings, segs, hex_c, shade=1.0, smooth=True, cap_top=False, cap_bot=False):
        """
        Smooth shared-vertex revolved solid.
        rings: list of (y, radius) or (y, radius, hex_override, shade_override).
        """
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

    def tube(self, pts, radius, segs, hex_c, shade=1.0, smooth=True, cap_start=True, cap_end=True,
             end_hex=None):
        """Smooth shared-vertex swept tube along a 3D polyline in Three.js local space."""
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
            up = right.cross(tang).normalized()
            hc = end_hex if (end_hex is not None and idx == n - 1) else hex_c
            c = hex_rgb(hc, shade)
            row = []
            for i in range(segs):
                a = (i / segs) * math.tau
                ca, sa = math.cos(a), math.sin(a)
                offset = right * (ca * radius) + up * (sa * radius)
                s = 0.90 + 0.14 * (0.5 + 0.5 * sa)
                rgba = (min(1.0, c[0] * s), min(1.0, c[1] * s), min(1.0, c[2] * s), 1.0)
                q = p + offset
                row.append(self._v((q.x, q.y, q.z), rgba))
            v_rings.append(row)

        for k in range(n - 1):
            r0, r1 = v_rings[k], v_rings[k + 1]
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    # Outward winding check: tang x radial = binormal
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
                    self.bm.faces.new((ce, re[i], re[j]))
                except ValueError:
                    pass

    def prism_beam(self, p0, p1, half_w, half_h, hex_c, shade=1.0, cap_start=True, cap_end=True):
        """Crisp oriented rectangular bar (for diagonal lattice mullions, sloped beams, rafters)."""
        v0, v1 = Vector(p0), Vector(p1)
        tang = v1 - v0
        if tang.length < 1e-6:
            return
        tang.normalize()
        ref = Vector((0, 0, 1)) if abs(tang.z) < 0.9 else Vector((1, 0, 0))
        u_ax = tang.cross(ref).normalized() * half_w
        v_ax = u_ax.cross(tang).normalized() * half_h
        # 4 corners at start and end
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
                hex_c, shade * 0.95
            )
        if cap_end:
            self.add_quad(
                (b[0].x, b[0].y, b[0].z), (b[1].x, b[1].y, b[1].z),
                (b[2].x, b[2].y, b[2].z), (b[3].x, b[3].y, b[3].z),
                hex_c, shade * 1.02
            )

    def ridge_profile(self, pts, half_w, lime_h, cap_h, lime_hex=RIDGE_LIME, cap_hex=RIDGE_TILE,
                      shade=1.0):
        """
        Shared-vertex palace roof ridge with crisp white-lime yangseongbareum sides
        and dark stacked jeoksae tile cap.
        """
        n = len(pts)
        if n < 2:
            return
        # Build side-offset vectors in XZ plane
        norms = []
        for i in range(n):
            p_prev = pts[max(0, i - 1)]
            p_next = pts[min(n - 1, i + 1)]
            dx = p_next[0] - p_prev[0]
            dz = p_next[2] - p_prev[2]
            L = math.hypot(dx, dz) or 1.0
            norms.append((-dz / L, dx / L))

        # 1) White lime body (box-like trapezoidal section)
        cL = self._rgba(lime_hex, shade * 0.95)
        cR = self._rgba(lime_hex, shade * 1.03)
        cT = self._rgba(cap_hex, shade * 0.94)
        cC = self._rgba(cap_hex, shade * 1.08)

        # Build shared rings for lime sides + cap
        rings_lime = []
        rings_cap = []
        for i, p in enumerate(pts):
            nx, nz = norms[i]
            hw = half_w
            hw_top = half_w * 0.88
            hw_cap = half_w * 1.04
            bL = self._v((p[0] + nx * hw, p[1] - 0.06, p[2] + nz * hw), cL)
            tL = self._v((p[0] + nx * hw_top, p[1] + lime_h, p[2] + nz * hw_top), cL)
            tR = self._v((p[0] - nx * hw_top, p[1] + lime_h, p[2] - nz * hw_top), cR)
            bR = self._v((p[0] - nx * hw, p[1] - 0.06, p[2] - nz * hw), cR)
            rings_lime.append((bL, tL, tR, bR))

            cL0 = self._v((p[0] + nx * hw_cap, p[1] + lime_h - 0.02, p[2] + nz * hw_cap), cT)
            cTop = self._v((p[0], p[1] + lime_h + cap_h, p[2]), cC)
            cR0 = self._v((p[0] - nx * hw_cap, p[1] + lime_h - 0.02, p[2] - nz * hw_cap), cT)
            rings_cap.append((cL0, cTop, cR0))

        for i in range(n - 1):
            a = rings_lime[i]
            b = rings_lime[i + 1]
            # Left side, right side (outward winding verified against p_prev -> p_next)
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

        # End caps
        for idx, rev in ((0, True), (n - 1, False)):
            bL, tL, tR, bR = rings_lime[idx]
            cL0, cTop, cR0 = rings_cap[idx]
            f_lime = (bR, tR, tL, bL) if rev else (bL, tL, tR, bR)
            f_cap = (cR0, cTop, cL0) if rev else (cL0, cTop, cR0)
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
# Architectural Constants (Exact INJEONGJEON_SPEC + East Clearance Guard)
# ---------------------------------------------------------------------------
SKIRT_Y = -3.50
W1 = 1.35
W2 = 2.75
L1H = 5.00
Y1_TOP = W2 + L1H        # 7.75
Y2 = 10.60
L2H = 4.25
Y2_TOP = Y2 + L2H        # 14.85

C1X = (-11.5, -6.9, -2.3, 2.3, 6.9, 11.5)
C1Z = (-8.6, -4.3, 0.0, 4.3, 8.6)
C2X = (-9.2, -5.52, -1.84, 1.84, 5.52, 9.2)
C2Z = (-6.6, -3.3, 0.0, 3.3, 6.6)


# ---------------------------------------------------------------------------
# 1. Monumental 2-Tier Woldae, Ashlar Courses, Stairs & Dapdo
# ---------------------------------------------------------------------------
def build_ashlar_facade(stone, rng, x0, x1, y0, y1, z_fixed, along_x, outward_sign,
                        courses=3, block_len=1.85, thickness=0.055):
    """Articulated running-bond granite ashlar courses on woldae walls."""
    span = x1 - x0
    n_blocks = max(2, int(round(span / block_len)))
    ch = (y1 - y0) / courses
    for row in range(courses):
        ry0 = y0 + row * ch + 0.015
        rh = ch - 0.030
        shift = 0.5 if (row % 2 == 1) else 0.0
        for i in range(n_blocks):
            u0 = max(0.0, (i - shift * 0.5) / n_blocks)
            u1 = min(1.0, (i + 1.0 - shift * 0.5) / n_blocks)
            if u1 - u0 < 0.02:
                continue
            p_mid = x0 + (u0 + u1) * 0.5 * span
            p_len = (u1 - u0) * span - 0.035
            sh = rng.uniform(0.93, 1.05)
            hc = STONE_BASE if rng.random() > 0.35 else STONE_MID
            if along_x:
                cz = z_fixed + outward_sign * (thickness * 0.5)
                stone.box(p_mid, ry0, cz, p_len, rh, thickness, hc, sh,
                          cap_top=True, cap_bottom=False,
                          front=(outward_sign > 0), back=(outward_sign < 0),
                          left=True, right=True)
            else:
                cx = z_fixed + outward_sign * (thickness * 0.5)
                stone.box(cx, ry0, p_mid, thickness, rh, p_len, hc, sh,
                          cap_top=True, cap_bottom=False,
                          front=True, back=True,
                          left=(outward_sign < 0), right=(outward_sign > 0))


def build_phoenix_dapdo(stone, y_top, z_top, y_bot, z_bot, half_w=1.12):
    """
    Monumental carved granite Bonghwang Dapdo (Phoenix Royal Ramp Stone)
    with raised curb borders and sculpted 3D twin-phoenix & cloud relief.
    """
    dz = z_bot - z_top
    dy = y_bot - y_top
    # Sloped main granite ramp slab (thick solid underneath)
    thick = 0.28
    # Top sloped face
    p00 = (-half_w, y_top, z_top)
    p10 = (half_w, y_top, z_top)
    p11 = (half_w, y_bot, z_bot)
    p01 = (-half_w, y_bot, z_bot)
    b00 = (-half_w, y_top - thick, z_top)
    b10 = (half_w, y_top - thick, z_top)
    b11 = (half_w, y_bot - thick, z_bot)
    b01 = (-half_w, y_bot - thick, z_bot)

    stone.add_quad(p01, p11, p10, p00, STONE_DAPDO, 1.04)  # top slope (+Y/+Z normal)
    stone.add_quad(p00, p01, b01, b00, STONE_BASE, 0.90)   # west side
    stone.add_quad(p11, p10, b10, b11, STONE_BASE, 0.94)   # east side
    stone.add_quad(b01, b11, p11, p01, STONE_BASE, 0.98)   # front nose

    # Raised beveled border frames on left, right, top, bottom of ramp
    def ramp_pt(lx, t, lift=0.0):
        return (lx, y_top + dy * t + lift, z_top + dz * t)

    for sx in (-1, 1):
        stone.prism_beam(
            ramp_pt(sx * (half_w - 0.10), 0.02, 0.045),
            ramp_pt(sx * (half_w - 0.10), 0.98, 0.045),
            0.09, 0.048, STONE_LIGHT, 1.05
        )
    for t_end in (0.04, 0.96):
        stone.prism_beam(
            ramp_pt(-half_w + 0.12, t_end, 0.045),
            ramp_pt(half_w - 0.12, t_end, 0.045),
            0.075, 0.045, STONE_LIGHT, 1.05
        )

    # Sculpted 3D bas-relief: central royal pearl/sun medallion + twin sweeping phoenixes + clouds
    # Central upper pearl boss
    pc = ramp_pt(0.0, 0.22, 0.03)
    stone.lathe(pc[0], pc[2], [
        (pc[1], 0.18), (pc[1] + 0.055, 0.14), (pc[1] + 0.08, 0.06)
    ], segs=8, hex_c=STONE_LIGHT, shade=1.08, smooth=True, cap_top=True)

    # Twin phoenixes (left & right mirrored sweeping wings, body, neck, tail feathers)
    for sx in (-1, 1):
        # Curved body + raised neck toward central pearl
        body_pts = [
            ramp_pt(sx * 0.18, 0.28, 0.055),
            ramp_pt(sx * 0.34, 0.36, 0.065),
            ramp_pt(sx * 0.38, 0.50, 0.060),
            ramp_pt(sx * 0.22, 0.68, 0.052),
            ramp_pt(sx * 0.12, 0.84, 0.042),
        ]
        stone.tube(body_pts, 0.065, 6, STONE_LIGHT, 1.06, smooth=True)
        # Sweeping outer wing arc
        wing_pts = [
            ramp_pt(sx * 0.36, 0.38, 0.060),
            ramp_pt(sx * 0.68, 0.34, 0.058),
            ramp_pt(sx * 0.80, 0.48, 0.055),
            ramp_pt(sx * 0.72, 0.64, 0.048),
        ]
        stone.tube(wing_pts, 0.055, 6, STONE_DAPDO, 1.07, smooth=True)
        # Secondary wing feathers (3 sculpted ribs)
        for k, (tk, xk) in enumerate(((0.46, 0.62), (0.55, 0.68), (0.64, 0.60))):
            stone.prism_beam(
                ramp_pt(sx * 0.34, tk - 0.04, 0.052),
                ramp_pt(sx * xk, tk + 0.04, 0.046),
                0.042, 0.032, STONE_RELIEF, 1.04
            )
        # Flowing tail plumes & corner cloud scrolls
        tail_pts = [
            ramp_pt(sx * 0.28, 0.62, 0.050),
            ramp_pt(sx * 0.55, 0.75, 0.048),
            ramp_pt(sx * 0.74, 0.86, 0.044),
        ]
        stone.tube(tail_pts, 0.042, 5, STONE_LIGHT, 1.05, smooth=True)
        # Lower & upper auspicious cloud scrolls (unmun)
        for tc, xc in ((0.14, 0.62), (0.86, 0.42)):
            cc = ramp_pt(sx * xc, tc, 0.03)
            stone.lathe(cc[0], cc[2], [
                (cc[1], 0.12), (cc[1] + 0.045, 0.08)
            ], segs=6, hex_c=STONE_RELIEF, shade=1.04, smooth=True, cap_top=True)


def build_ceremonial_stairs(stone, half_w, z_top, z_bot, y_top, y_bot, n_steps, skirt_y):
    """Grand stone staircase with nosings, central phoenix dapdo, and stepped somaetdol cheeks."""
    run_len = z_bot - z_top
    rise_tot = y_top - y_bot
    tread = run_len / n_steps
    riser = rise_tot / n_steps

    # Solid sloped/stepped masonry substructure extending cleanly into skirt
    stone.box(0.0, skirt_y, (z_top + z_bot) * 0.5, half_w * 2.0, y_bot - skirt_y + 0.05,
              run_len, STONE_DARK, 0.94, cap_top=False)

    # Individual granite steps (split left & right of central dapdo so no overlap)
    dapdo_hw = 1.15
    side_w = half_w - dapdo_hw
    for i in range(n_steps):
        sy_top = y_top - i * riser
        sz0 = z_top + i * tread
        sz1 = z_top + (i + 1) * tread
        step_h = sy_top - y_bot
        if step_h < 0.02:
            continue
        for sx in (-1, 1):
            cx = sx * (dapdo_hw + side_w * 0.5)
            stone.box(cx, y_bot, (sz0 + sz1) * 0.5, side_w, step_h, tread + 0.02,
                      STONE_BASE if i % 2 == 0 else STONE_MID, 0.99, cap_top=True)
            # Crisp beveled granite nosing lip
            stone.box(cx, sy_top - 0.06, sz1 + 0.015, side_w, 0.06, 0.04,
                      STONE_LIGHT, 1.04, cap_top=True)

    # Central sculpted Phoenix Dapdo
    build_phoenix_dapdo(stone, y_top + 0.04, z_top - 0.05, y_bot + 0.06, z_bot + 0.05, half_w=dapdo_hw)

    # Flanking stepped somaetdol (sculpted stair cheek walls) with scroll volutes
    cheek_w = 0.66
    for sx in (-1, 1):
        cx = sx * (half_w + cheek_w * 0.5)
        # Grounded cheek base wall
        stone.box(cx, skirt_y, (z_top + z_bot) * 0.5, cheek_w, y_bot - skirt_y,
                  run_len + 0.30, STONE_DARK, 0.93, cap_top=False)
        # 3 stepped sculptural cheek tiers descending smoothly with the stairs
        tiers = 3
        for k in range(tiers):
            t0 = k / tiers
            t1 = (k + 1) / tiers
            tz0 = z_top - 0.12 + t0 * (run_len + 0.28)
            tz1 = z_top - 0.12 + t1 * (run_len + 0.28)
            ty = y_top + 0.24 - k * (rise_tot * 0.32)
            stone.box(cx, y_bot, (tz0 + tz1) * 0.5, cheek_w, ty - y_bot, tz1 - tz0 + 0.02,
                      STONE_BASE, 0.98)
            stone.chamfer_box(cx, ty, (tz0 + tz1) * 0.5, cheek_w + 0.08, 0.14, tz1 - tz0 + 0.06,
                              0.045, STONE_LIGHT, 1.04)
        # Carved scroll volute drum at bottom end of somaetdol
        stone.lathe(cx, z_bot + 0.22, [
            (y_bot, 0.34), (y_bot + 0.34, 0.34), (y_bot + 0.44, 0.26)
        ], segs=8, hex_c=STONE_LIGHT, shade=1.03, smooth=True, cap_top=True)


def build_woldae_and_courtyard(stone, bronze, glow, rng):
    """
    Build 2-tier honed granite woldae (strictly inside localX [-16.95, +16.95]),
    deep skirt to -3.5 m, double phoenix-dapdo staircases,
    bronze deumeu cauldrons, eodo royal walkway, bakseok paving, and 10 pumgyeseok.
    """
    # --- Tier 1 Woldae (33.4 x 27.6 m, coping 33.9 x 28.1 m -> lx in [-16.95, +16.95]) ---
    # Deep grounded foundation skirt down to SKIRT_Y = -3.50 m
    stone.box(0.0, SKIRT_Y, 0.0, 33.40, 0.0 - SKIRT_Y, 27.60, STONE_DARK, 0.90, cap_top=False)
    # Tier 1 core body (0.0 -> 1.13 m)
    stone.box(0.0, 0.0, 0.0, 33.36, 1.13, 27.56, STONE_BASE, 0.96, cap_top=False)
    # Articulated ashlar stone courses on all 4 sides of Tier 1 (max protrusion 16.68 + 0.055 = 16.735 < 16.95)
    build_ashlar_facade(stone, rng, -16.68, -5.70, -0.35, 1.12, +13.78, True, +1, courses=3, block_len=2.35)
    build_ashlar_facade(stone, rng, +5.70, +16.68, -0.35, 1.12, +13.78, True, +1, courses=3, block_len=2.35)
    build_ashlar_facade(stone, rng, -16.68, +16.68, -0.35, 1.12, -13.78, True, -1, courses=3, block_len=2.70)
    build_ashlar_facade(stone, rng, -13.78, +13.78, -0.35, 1.12, -16.68, False, -1, courses=3, block_len=2.55)
    build_ashlar_facade(stone, rng, -13.78, +13.78, -0.35, 1.12, +16.68, False, +1, courses=3, block_len=2.55)
    # Tier 1 beveled coping (lx in [-16.95, +16.95], lz in [-14.05, +14.05], y = 1.13..1.35)
    stone.chamfer_box(0.0, 1.13, 0.0, 33.90, 0.22, 28.10, 0.055, STONE_LIGHT, 1.02)

    # Tier 1 bakseok flagstone promenade paving around Tier 2 perimeter (y = 1.35..1.38)
    stone.box(0.0, W1, 0.0, 33.20, 0.015, 27.40, STONE_GROUT, 0.92, cap_top=True,
              front=False, back=False, left=False, right=False)
    # South & North Tier 1 promenade flagstones (lz = +-12.15, +-13.10)
    for ix in range(-8, 8):
        fx0 = ix * 2.00 + 0.04
        fw = 1.92
        for sz in (-1, 1):
            for iz, (fz_abs, fd) in enumerate(((12.15, 1.00), (13.10, 0.82))):
                if sz > 0 and abs(fx0 + fw * 0.5) < 5.0 and iz == 0:
                    continue
                stone.box(fx0 + fw * 0.5, W1 + 0.015, sz * fz_abs, fw, 0.024, fd,
                          STONE_PAVE, rng.uniform(0.95, 1.04),
                          cap_top=True, front=False, back=False, left=False, right=False)
    # East & West Tier 1 side promenades (lx = +-15.45, lz = -11.5..+11.5)
    for sx in (-1, 1):
        for iz in range(-5, 5):
            fz = (iz + 0.5) * 2.30
            stone.box(sx * 15.45, W1 + 0.015, fz, 1.78, 0.024, 2.22,
                      STONE_PAVE, rng.uniform(0.95, 1.04),
                      cap_top=True, front=False, back=False, left=False, right=False)

    # --- Tier 2 Woldae (28.4 x 22.4 m, coping 28.9 x 22.9 m) ---
    stone.box(0.0, W1, 0.0, 28.36, 1.18, 22.36, STONE_BASE, 0.97, cap_top=False)
    build_ashlar_facade(stone, rng, -14.18, -5.50, W1, 2.52, +11.18, True, +1, courses=3, block_len=2.25)
    build_ashlar_facade(stone, rng, +5.50, +14.18, W1, 2.52, +11.18, True, +1, courses=3, block_len=2.25)
    build_ashlar_facade(stone, rng, -14.18, +14.18, W1, 2.52, -11.18, True, -1, courses=3, block_len=2.60)
    build_ashlar_facade(stone, rng, -11.18, +11.18, W1, 2.52, -14.18, False, -1, courses=3, block_len=2.45)
    build_ashlar_facade(stone, rng, -11.18, +11.18, W1, 2.52, +14.18, False, +1, courses=3, block_len=2.45)
    stone.chamfer_box(0.0, 2.53, 0.0, 28.90, 0.22, 22.90, 0.055, STONE_LIGHT, 1.03)

    # Tier 2 bakseok flagstones around the front & side aprons (outside hall core 22.4 x 16.6)
    stone.box(0.0, W2, 0.0, 28.20, 0.015, 22.20, STONE_GROUT, 0.92, cap_top=True,
              front=False, back=False, left=False, right=False)
    for ix in range(-7, 7):
        cx = (ix + 0.5) * 1.90
        for fz in (9.65, 10.65, -9.65, -10.65):
            stone.box(cx, W2 + 0.015, fz, 1.82, 0.024, 0.92, STONE_PAVE, rng.uniform(0.95, 1.04),
                      cap_top=True, front=False, back=False, left=False, right=False)
    for sx in (-1, 1):
        for iz in range(-4, 4):
            fz = (iz + 0.5) * 2.18
            stone.box(sx * 12.95, W2 + 0.015, fz, 1.55, 0.024, 2.08, STONE_PAVE, rng.uniform(0.95, 1.04),
                      cap_top=True, front=False, back=False, left=False, right=False)

    # KHS palace guide, Injeongjeon: both terrace edges are open.
    # https://royal.khs.go.kr/ROYAL/contents/R701000000.do?schGroupCode=cdg

    # --- Grand South Double Ceremonial Staircases + Phoenix Dapdo ---
    build_ceremonial_stairs(stone, half_w=4.95, z_top=14.02, z_bot=16.65, y_top=W1, y_bot=0.0,
                            n_steps=7, skirt_y=-1.80)
    build_ceremonial_stairs(stone, half_w=4.75, z_top=11.42, z_bot=13.70, y_top=W2, y_bot=W1,
                            n_steps=7, skirt_y=W1 - 0.15)

    # --- Pair of Sculpted Bronze Deumeu (Fire Cauldrons) at (+-7.8, W2, +9.6) ---
    for sx in (-1, 1):
        dx, dz = sx * 7.80, 9.60
        # Carved 3-tier granite pedestal
        stone.chamfer_box(dx, W2, dz, 1.56, 0.22, 1.56, 0.05, STONE_BASE, 0.98)
        stone.lathe(dx, dz, [
            (W2 + 0.22, 0.56), (W2 + 0.34, 0.44), (W2 + 0.48, 0.54)
        ], segs=8, hex_c=STONE_LIGHT, shade=1.01, smooth=False, cap_top=True)
        stone.chamfer_box(dx, W2 + 0.48, dz, 1.24, 0.14, 1.24, 0.04, STONE_LIGHT, 1.04)
        # Sculpted bronze cauldron
        yb = W2 + 0.62
        bronze.lathe(dx, dz, [
            (yb, 0.44, BRONZE_DARK, 0.90),
            (yb + 0.10, 0.58, BRONZE_DARK, 0.96),
            (yb + 0.30, 0.72, BRONZE_DARK, 1.02),
            (yb + 0.46, 0.74, BRONZE_RIM, 1.05),   # decorative waist rib
            (yb + 0.52, 0.71, BRONZE_DARK, 0.98),
            (yb + 0.72, 0.66, BRONZE_DARK, 1.02),
            (yb + 0.80, 0.78, BRONZE_RIM, 1.12),   # wide flared rolled lip
            (yb + 0.86, 0.76, BRONZE_RIM, 1.06),
            (yb + 0.84, 0.64, BRONZE_DARK, 0.85),  # inner lip return
            (yb + 0.70, 0.61, BRONZE_WATER, 0.90), # interior water rim
        ], segs=16, hex_c=BRONZE_DARK, shade=1.0, smooth=True, cap_top=True)
        # 4 sculpted bronze ring handles on lugs around cauldron belly
        for k in range(4):
            ang = k * math.pi * 0.5 + math.pi * 0.25
            lx = dx + math.cos(ang) * 0.74
            lz = dz + math.sin(ang) * 0.74
            bronze.box(lx, yb + 0.46, lz, 0.14, 0.14, 0.14, BRONZE_RIM, 1.08)
            # Hanging bronze ring
            r_pts = []
            for ri in range(9):
                ra = (ri / 8) * math.tau
                # Tangent direction perpendicular to radial
                tx, tz = -math.sin(ang), math.cos(ang)
                rx, rz = math.cos(ang), math.sin(ang)
                r_pts.append((
                    lx + rx * 0.06 + tx * math.cos(ra) * 0.11,
                    yb + 0.38 + math.sin(ra) * 0.11,
                    lz + rz * 0.06 + tz * math.cos(ra) * 0.11,
                ))
            bronze.tube(r_pts, 0.022, 5, GOLD_DEEP, 1.05, smooth=True, cap_start=False, cap_end=False)

    # --- Central Eodo (Royal Spirit Road, lx = [-3.1, +3.1], lz = [16.8, 39.0]) ---
    # Deep terrain skirt underneath eodo so sloped terrain never exposes gaps
    stone.box(0.0, -0.65, 27.90, 5.64, 0.66, 22.20, STONE_DARK, 0.92, cap_top=False)
    # Slightly raised central King's lane (lx = [-1.15, +1.15]) & flanking Minister lanes
    for iz in range(11):
        zc = 17.80 + iz * 2.00
        # Center royal slab (y = +0.11 m)
        stone.chamfer_box(0.0, 0.04, zc, 2.26, 0.075, 1.94, 0.02, STONE_EODO, rng.uniform(0.97, 1.04))
        # Flanking side slabs (y = +0.08 m)
        for sx in (-1, 1):
            stone.chamfer_box(sx * 2.02, 0.01, zc, 1.66, 0.070, 1.94, 0.018, STONE_PAVE, rng.uniform(0.95, 1.03))
    # Beveled ashlar curbstones bordering eodo
    for sx in (-1, 1):
        stone.chamfer_box(sx * 2.98, -0.55, 27.90, 0.24, 0.65, 22.20, 0.03, STONE_LIGHT, 1.01)

    # Flanking courtyard bakseok flagstone belts (lx = +-3.3..+-11.5, lz = 17.0..38.0)
    for sx in (-1, 1):
        stone.box(sx * 7.40, -0.55, 27.50, 8.20, 0.56, 21.00, STONE_GROUT, 0.90, cap_top=True)
        for ix in range(3):
            fx = sx * (4.65 + ix * 2.68)
            for iz in range(8):
                fz = 18.25 + iz * 2.62
                stone.box(fx, 0.01, fz, 2.56, 0.024, 2.50, STONE_PAVE, rng.uniform(0.92, 1.04),
                          cap_top=True, front=False, back=False, left=False, right=False)

    # --- 10 Paired Pumgyeseok (Court Rank Stones) at lx = +-4.4, lz = 20, 24, 28, 32, 36 ---
    for sx in (-1, 1):
        for lz in (20.0, 24.0, 28.0, 32.0, 36.0):
            px = sx * 4.40
            # Buried plinth grounded cleanly to -0.55 m
            stone.box(px, -0.55, lz, 0.56, 0.68, 0.44, STONE_DARK, 0.93)
            stone.chamfer_box(px, 0.13, lz, 0.52, 0.14, 0.40, 0.035, STONE_BASE, 0.99)
            # Carved granite rank stele with beveled sloped cap
            stone.chamfer_box(px, 0.27, lz, 0.36, 0.86, 0.22, 0.045, STONE_LIGHT, 1.03)
            # Subtle recessed inscription plaque frame on south/inner face
            stone.box(px, 0.42, lz + 0.115, 0.22, 0.56, 0.018, STONE_MID, 0.95,
                      cap_top=False, back=False)

    # Subtle golden woldae coping & courtyard accent uplights (Night_Emissive)
    for sx in (-1, 1):
        glow.box(sx * 16.78, W1 - 0.16, 0.0, 0.08, 0.10, 26.80, EM_STONE, 0.96, cap_top=False)
        glow.box(sx * 14.32, W2 - 0.16, 0.0, 0.08, 0.10, 21.60, EM_STONE, 0.96, cap_top=False)
        for lz in (22.0, 32.0):
            glow.box(sx * 3.45, 0.06, lz, 0.32, 0.20, 0.32, EM_STONE, 1.02)
    glow.box(0.0, W1 - 0.16, +13.94, 32.20, 0.10, 0.08, EM_STONE, 0.96, cap_top=False)
    glow.box(0.0, W2 - 0.16, +11.34, 27.40, 0.10, 0.08, EM_STONE, 0.96, cap_top=False)


# ---------------------------------------------------------------------------
# 2. Turned Entasis Columns, Bitsal Diagonal Lattice Doors & Dapo Gongpo
# ---------------------------------------------------------------------------
def build_entasis_column(stone, timber, x, y_base, z, h_tot, r_base, has_juchoseok=True, segs=10):
    """Turned vermilion baeheullim entasis column on chamfered granite juchoseok."""
    y_col0 = y_base
    if has_juchoseok:
        stone.box(x, y_base, z, r_base * 3.0, 0.22, r_base * 3.0, STONE_BASE, 0.98)
        stone.lathe(x, z, [
            (y_base + 0.22, r_base * 1.40),
            (y_base + 0.38, r_base * 1.18),
        ], segs=8, hex_c=STONE_LIGHT, shade=1.03, smooth=False, cap_top=True)
        y_col0 = y_base + 0.36
    h_col = h_tot - (y_col0 - y_base)
    # 6-ring smooth entasis profile with top dancheong meoricho collar bands
    timber.lathe(x, z, [
        (y_col0,                   r_base * 1.00, RED_DARK,   0.94),
        (y_col0 + h_col * 0.34,    r_base * 1.06, RED_COL,    1.02),  # baeheullim swell
        (y_col0 + h_col * 0.85,    r_base * 0.91, RED_COL,    1.00),
        (y_col0 + h_col * 0.89,    r_base * 0.92, DAN_WHITE,  1.00),  # white collar line
        (y_col0 + h_col * 0.94,    r_base * 0.90, DAN_GREEN,  1.02),  # celadon meoricho
        (y_col0 + h_col,           r_base * 0.88, DAN_OCHRE,  1.00),  # ochre neck band
    ], segs=segs, hex_c=RED_COL, shade=1.0, smooth=True, cap_top=False, cap_bot=False)


def build_bitsal_bay(timber, bronze, glow, cx, cz, y_bot, bay_w, bay_h,
                     axis, outward_sign, is_upper=False):
    """
    Sabunhap Bitsal Changho (4-leaf diagonal diamond lattice palace doors/windows)
    with lower meoreum wainscot, hanji paper, crisp diagonal timber ribs,
    transom, bronze hardware, and recessed Night_Emissive glow pane.
    axis: 'Z' (front/rear wall, spans X) or 'X' (east/west wall, spans Z).
    """
    meoreum_h = bay_h * (0.24 if is_upper else 0.21)
    win_y0 = y_bot + meoreum_h
    win_h = bay_h - meoreum_h - 0.18
    win_w = bay_w - 0.38
    out_vec = (0.0, 0.0, float(outward_sign)) if axis == 'Z' else (float(outward_sign), 0.0, 0.0)

    def place_relief(along_off, y0, out_off, w_along, h, t_out, hc, sh=1.0, bkt=timber, cap_top=True):
        """Back-culled wall-mounted relief box (no hidden wall-facing quad)."""
        if axis == 'Z':
            bkt.box(cx + along_off, y0, cz + outward_sign * out_off, w_along, h, t_out, hc, sh,
                    cap_top=cap_top, cap_bottom=False,
                    front=(outward_sign > 0), back=(outward_sign < 0))
        else:
            bkt.box(cx + outward_sign * out_off, y0, cz + along_off, t_out, h, w_along, hc, sh,
                    cap_top=cap_top, cap_bottom=False,
                    left=(outward_sign < 0), right=(outward_sign > 0))

    def place_face(along_off, y0, out_off, w_along, h, hc, sh=1.0, bkt=timber):
        """Single outward-facing quad (2 tris, 4 verts) for flat inset panels/hanji."""
        x0_a, x1_a = along_off - w_along * 0.5, along_off + w_along * 0.5
        y1 = y0 + h
        if axis == 'Z':
            z = cz + outward_sign * out_off
            if outward_sign > 0:
                bkt.add_quad((cx + x0_a, y0, z), (cx + x1_a, y0, z),
                             (cx + x1_a, y1, z), (cx + x0_a, y1, z), hc, sh)
            else:
                bkt.add_quad((cx + x1_a, y0, z), (cx + x0_a, y0, z),
                             (cx + x0_a, y1, z), (cx + x1_a, y1, z), hc, sh)
        else:
            x = cx + outward_sign * out_off
            if outward_sign > 0:
                bkt.add_quad((x, y0, cz + x1_a), (x, y0, cz + x0_a),
                             (x, y1, cz + x0_a), (x, y1, cz + x1_a), hc, sh)
            else:
                bkt.add_quad((x, y0, cz + x0_a), (x, y0, cz + x1_a),
                             (x, y1, cz + x1_a), (x, y1, cz + x0_a), hc, sh)

    def pt3(along_off, y_val, out_off):
        if axis == 'Z':
            return (cx + along_off, y_val, cz + outward_sign * out_off)
        return (cx + outward_sign * out_off, y_val, cz + along_off)

    # Lower meoreum timber wainscot with celadon-framed vermilion inset panels
    place_relief(0.0, y_bot, 0.04, win_w + 0.16, meoreum_h, 0.12, RED_DARK, 0.96)
    n_pan = 4 if (not is_upper and axis == 'Z' and outward_sign > 0) else 2
    pw = win_w / n_pan
    for k in range(n_pan):
        ax = -win_w * 0.5 + (k + 0.5) * pw
        place_face(ax, y_bot + 0.10, 0.115, pw - 0.14, meoreum_h - 0.20, DAN_GREEN, 0.98)
        place_face(ax, y_bot + 0.16, 0.130, pw - 0.26, meoreum_h - 0.32, RED_COL, 1.02)

    # Perimeter timber door frame (sill, lintel, side jambs)
    place_relief(0.0, win_y0 - 0.04, 0.07, win_w + 0.20, 0.10, 0.12, WOOD_DOOR, 1.00)
    place_relief(0.0, win_y0 + win_h, 0.07, win_w + 0.20, 0.11, 0.12, WOOD_DOOR, 1.00)
    for sa in (-1, 1):
        place_relief(sa * (win_w * 0.5 + 0.06), win_y0, 0.07, 0.11, win_h + 0.06, 0.12, WOOD_DOOR, 0.96, cap_top=False)

    # Warm cream hanji paper backing (Night_Emissive, single outward quad cleanly behind mullions)
    place_face(0.0, win_y0 + 0.04, 0.032, win_w - 0.04, win_h - 0.06,
               EM_HANJI, 0.96 if not is_upper else 0.92, bkt=glow)

    # 4-leaf folding door stiles (sabunhap) & horizontal transom rail
    transom_y = win_y0 + win_h * 0.76
    place_relief(0.0, transom_y - 0.035, 0.072, win_w, 0.070, 0.050, WOOD_DOOR, 1.02)
    for k in range(1, 4):
        sx_leaf = -win_w * 0.5 + k * (win_w / 4.0)
        place_relief(sx_leaf, win_y0 + 0.02, 0.072, 0.060, win_h - 0.04, 0.050, WOOD_DOOR, 1.00, cap_top=False)

    # Diagonal bitsal (diamond lattice) fine timber mullions (2-face raised ridge bars, zero Z-fighting!)
    diag_h = transom_y - win_y0 - 0.08
    diag_y0 = win_y0 + 0.04
    n_diag = 4 if (not is_upper and outward_sign > 0) else 3
    step_a = win_w / n_diag
    lo, hi = -win_w * 0.49, win_w * 0.49
    for i in range(-1, n_diag + 1):
        x_start = -win_w * 0.5 + i * step_a
        for slope_dir in (1, -1):
            a0 = x_start
            y0_d = diag_y0
            a1 = x_start + slope_dir * diag_h * 0.72
            y1_d = diag_y0 + diag_h
            if max(a0, a1) < lo or min(a0, a1) > hi:
                continue
            u0, v0, u1, v1 = a0, y0_d, a1, y1_d
            valid = True
            for bound, keep_gt in ((lo, True), (hi, False)):
                c0 = (u0 >= bound) if keep_gt else (u0 <= bound)
                c1 = (u1 >= bound) if keep_gt else (u1 <= bound)
                if not c0 and not c1:
                    valid = False
                    break
                if c0 != c1:
                    t = (bound - u0) / (u1 - u0)
                    vm = v0 + t * (v1 - v0)
                    if not c0:
                        u0, v0 = bound, vm
                    else:
                        u1, v1 = bound, vm
            if not valid or math.hypot(u1 - u0, v1 - v0) < 0.28:
                continue
            timber.lattice_bar(
                pt3(u0, v0, 0.052), pt3(u1, v1, 0.052),
                0.024, 0.028, out_vec, WOOD_MULLION, 0.98
            )

    # Upper transom vertical lattice muntins (gyochang) as compact raised ridge bars
    tr_h = win_y0 + win_h - transom_y - 0.05
    if tr_h > 0.15:
        n_tr = 5 if not is_upper else 4
        for k in range(1, n_tr):
            ax = -win_w * 0.5 + k * (win_w / n_tr)
            timber.lattice_bar(
                pt3(ax, transom_y + 0.03, 0.052), pt3(ax, transom_y + 0.03 + tr_h, 0.052),
                0.022, 0.025, out_vec, WOOD_MULLION, 0.98
            )

    # Burnished bronze door hardware (hinge bosses & ring pulls on 1st floor front)
    if not is_upper and axis == 'Z' and outward_sign > 0:
        for sx in (-0.12, 0.12):
            place_relief(sx, win_y0 + diag_h * 0.48, 0.095, 0.075, 0.13, 0.028, GOLD_ROYAL, 1.06, bkt=bronze)


def build_dapo_gongpo(timber, x, y_base, z, axis, outward_sign, scale=1.0):
    """
    Authentic Joseon 3-tier Dapo Gongpo (jusimpo / juganpo) bracket assembly
    with judu capital, stepped salmi/cheomcha arms, and rich dancheong color banding
    (celadon green, vermilion, cobalt, ochre, white), optimized with back-culling.
    """
    s = scale
    # Judu capital block (ochre/gold)
    timber.box(x, y_base, z, 0.42 * s, 0.16 * s, 0.42 * s, DAN_OCHRE, 1.02, cap_top=False)
    # 3 stepped projecting bracket tiers (chulmok)
    tiers = (
        (0.16 * s, 0.48 * s, 0.54 * s, DAN_GREEN, RED_BRIGHT),
        (0.36 * s, 0.78 * s, 0.76 * s, DAN_TEAL,  DAN_COBALT),
        (0.56 * s, 1.08 * s, 0.98 * s, DAN_GREEN, DAN_WHITE),
    )
    for dy, reach, cross_w, arm_hc, tip_hc in tiers:
        ty = y_base + dy
        if axis == 'Z':
            f_on, b_on = (outward_sign > 0), (outward_sign < 0)
            # Transverse cheomcha beam with top ochre soro trim integrated cleanly
            timber.box(x, ty, z + outward_sign * (reach * 0.44), cross_w, 0.14 * s, 0.16 * s,
                       arm_hc, 1.00, cap_top=True, front=f_on, back=b_on)
            # Outward projecting salmi arm + contrasting upturned carved tip (soeseo)
            timber.box(x, ty + 0.02 * s, z + outward_sign * (reach * 0.54), 0.16 * s, 0.14 * s, reach * 0.92,
                       tip_hc, 1.04, cap_top=True, front=f_on, back=b_on)
        else:
            l_on, r_on = (outward_sign < 0), (outward_sign > 0)
            timber.box(x + outward_sign * (reach * 0.44), ty, z, 0.16 * s, 0.14 * s, cross_w,
                       arm_hc, 1.00, cap_top=True, left=l_on, right=r_on)
            timber.box(x + outward_sign * (reach * 0.54), ty + 0.02 * s, z, reach * 0.92, 0.14 * s, 0.16 * s,
                       tip_hc, 1.04, cap_top=True, left=l_on, right=r_on)


def build_signboard(timber, bronze, glow):
    """
    Iconic gold-framed Injeongjeon royal signboard (pyeonaek) at (0, 13.93, +7.25)
    with slight downward courtyard tilt, carved golden cloud corners, deep ink panel,
    and raised embossed gold geometric calligraphic strokes.
    """
    cx, cy, cz = 0.0, 13.93, 7.25
    w, h = 3.40, 1.48
    tilt = math.radians(8.5)
    ct, st = math.cos(tilt), math.sin(tilt)

    def sp(lx, ly_rel, lz_rel):
        # Tilt top slightly forward (+Z), bottom slightly back (-Z)
        return (
            cx + lx,
            cy + ly_rel * ct - lz_rel * st,
            cz + ly_rel * st + lz_rel * ct,
        )

    def tilted_box(lx, ly_rel, lz_rel, bw, bh, bd, bkt, hc, sh=1.0):
        hx, hy, hz = bw * 0.5, bh * 0.5, bd * 0.5
        p000 = sp(lx - hx, ly_rel - hy, lz_rel - hz)
        p100 = sp(lx + hx, ly_rel - hy, lz_rel - hz)
        p110 = sp(lx + hx, ly_rel + hy, lz_rel - hz)
        p010 = sp(lx - hx, ly_rel + hy, lz_rel - hz)
        p001 = sp(lx - hx, ly_rel - hy, lz_rel + hz)
        p101 = sp(lx + hx, ly_rel - hy, lz_rel + hz)
        p111 = sp(lx + hx, ly_rel + hy, lz_rel + hz)
        p011 = sp(lx - hx, ly_rel + hy, lz_rel + hz)
        bkt.add_quad(p001, p101, p111, p011, hc, sh * 1.04)  # front
        bkt.add_quad(p100, p000, p010, p110, hc, sh * 0.85)  # back
        bkt.add_quad(p000, p001, p011, p010, hc, sh * 0.90)  # left
        bkt.add_quad(p101, p100, p110, p111, hc, sh * 0.94)  # right
        bkt.add_quad(p011, p111, p110, p010, hc, sh * 1.06)  # top
        bkt.add_quad(p000, p100, p101, p001, hc, sh * 0.78)  # bottom

    # Dark timber backplate & deep obsidian-ink central field
    tilted_box(0.0, 0.0, -0.04, w + 0.08, h + 0.08, 0.10, timber, WOOD_DARK, 0.92)
    tilted_box(0.0, 0.0, +0.03, w - 0.34, h - 0.34, 0.05, timber, PLAQUE_INK, 0.95)

    # Layered carved gold outer border rails (Bronze_Gold)
    fw = 0.17
    tilted_box(0.0, +h * 0.5 - fw * 0.5, +0.06, w, fw, 0.11, bronze, GOLD_ROYAL, 1.05)
    tilted_box(0.0, -h * 0.5 + fw * 0.5, +0.06, w, fw, 0.11, bronze, GOLD_ROYAL, 1.00)
    tilted_box(-w * 0.5 + fw * 0.5, 0.0, +0.06, fw, h - fw * 2, 0.11, bronze, GOLD_ROYAL, 1.02)
    tilted_box(+w * 0.5 - fw * 0.5, 0.0, +0.06, fw, h - fw * 2, 0.11, bronze, GOLD_ROYAL, 1.02)
    # Inner stepped gold fillet molding
    tilted_box(0.0, +h * 0.5 - fw - 0.03, +0.075, w - fw * 1.8, 0.05, 0.04, bronze, GOLD_BRIGHT, 1.08)
    tilted_box(0.0, -h * 0.5 + fw + 0.03, +0.075, w - fw * 1.8, 0.05, 0.04, bronze, GOLD_BRIGHT, 1.08)
    # 4 carved corner gold medallions
    for sx in (-1, 1):
        for sy in (-1, 1):
            tilted_box(sx * (w * 0.5 - 0.10), sy * (h * 0.5 - 0.10), +0.10, 0.24, 0.24, 0.06,
                       bronze, GOLD_BRIGHT, 1.10)

    # Raised embossed gold calligraphic strokes evoking the 3 classic horizontal Hanja characters (仁 政 殿)
    # (Clean sculptural relief strokes readable from courtyard)
    def stroke(x0, y0, x1, y1, th=0.042):
        bronze.prism_beam(sp(x0, y0, 0.078), sp(x1, y1, 0.078), th, 0.025, GOLD_BRIGHT, 1.12)

    # Right character (仁): person radical + two horizontal strokes
    rx = +0.92
    stroke(rx - 0.16, +0.34, rx - 0.28, +0.04)
    stroke(rx - 0.20, +0.14, rx - 0.20, -0.32)
    stroke(rx - 0.04, +0.20, rx + 0.26, +0.20)
    stroke(rx - 0.08, -0.22, rx + 0.30, -0.22)
    # Center character (政): 正 + 攵
    stroke(-0.34, +0.28, -0.04, +0.28)
    stroke(-0.19, +0.26, -0.19, -0.24)
    stroke(-0.19, +0.02, -0.05, +0.02)
    stroke(-0.32, +0.08, -0.32, -0.24)
    stroke(-0.38, -0.24, -0.02, -0.18)
    stroke(+0.08, +0.34, +0.04, +0.04)
    stroke(+0.06, +0.18, +0.34, +0.18)
    stroke(+0.26, +0.16, +0.04, -0.28)
    stroke(+0.06, +0.08, +0.32, -0.28)
    # Left character (殿): structured palace-hall strokes
    lx = -0.92
    stroke(lx - 0.28, +0.30, lx - 0.02, +0.30)
    stroke(lx - 0.28, +0.30, lx - 0.30, -0.28)
    stroke(lx - 0.26, +0.12, lx - 0.02, +0.12)
    stroke(lx - 0.24, -0.04, lx - 0.02, -0.04)
    stroke(lx - 0.14, +0.10, lx - 0.14, -0.24)
    stroke(lx - 0.26, -0.24, lx - 0.02, -0.20)
    stroke(lx + 0.06, +0.30, lx + 0.26, +0.30)
    stroke(lx + 0.08, +0.30, lx + 0.06, +0.04)
    stroke(lx + 0.24, +0.30, lx + 0.26, +0.04)
    stroke(lx + 0.06, -0.04, lx + 0.28, -0.04)
    stroke(lx + 0.24, -0.04, lx + 0.04, -0.28)
    stroke(lx + 0.06, -0.06, lx + 0.30, -0.28)

    # Supporting suspension struts from upper lintel (z = +6.6)
    for sx in (-1.15, 1.15):
        timber.prism_beam((sx, 14.55, 6.60), sp(sx, +0.55, -0.08), 0.07, 0.07, RED_DARK, 0.95)
        timber.prism_beam((sx, 13.55, 6.60), sp(sx, -0.45, -0.08), 0.06, 0.06, RED_DARK, 0.92)

    # Restrained golden signboard uplight strip (Night_Emissive)
    glow.box(0.0, cy - 0.84, cz + 0.08, 2.75, 0.06, 0.08, EM_PLAQUE, 1.00)


def build_two_stories(stone, timber, bronze, glow):
    """Build 5x4 Ground Floor & 5x4 Upper Story with entasis columns, bitsal doors & dapo gongpo."""
    # ======================== GROUND FLOOR (W2=2.75 .. Y1_TOP=7.75) ========================
    # Perimeter timber deck / stone stylobate sill under colonnade
    stone.chamfer_box(0.0, W2, 0.0, 24.40, 0.24, 18.60, 0.04, STONE_BASE, 0.98)
    timber.box(0.0, W2 + 0.24, 0.0, 23.40, 0.14, 17.60, WOOD_FLOOR, 0.95)
    # Core inner wall block (21.8 x 16.0 m)
    timber.box(0.0, W2 + 0.36, 0.0, 21.80, L1H - 0.65, 16.00, RED_DARK, 0.92, cap_top=False)

    # 18 Perimeter Turned Vermilion Entasis Columns on Chamfered Juchoseok
    for ix, lx in enumerate(C1X):
        for iz, lz in enumerate(C1Z):
            if 0 < ix < len(C1X) - 1 and 0 < iz < len(C1Z) - 1:
                continue
            build_entasis_column(stone, timber, lx, W2 + 0.22, lz, L1H - 0.35, 0.34,
                                 has_juchoseok=True, segs=10)

    # Sabunhap Bitsal Diagonal Lattice Doors across all 5 front, 5 rear, 4 east, 4 west bays
    for k in range(5):
        bx = (C1X[k] + C1X[k + 1]) * 0.5
        bw = C1X[k + 1] - C1X[k]
        build_bitsal_bay(timber, bronze, glow, bx, +8.00, W2 + 0.38, bw, 3.85, 'Z', +1, is_upper=False)
        build_bitsal_bay(timber, bronze, glow, bx, -8.00, W2 + 0.38, bw, 3.85, 'Z', -1, is_upper=False)
    for k in range(4):
        bz = (C1Z[k] + C1Z[k + 1]) * 0.5
        bd = C1Z[k + 1] - C1Z[k]
        build_bitsal_bay(timber, bronze, glow, +10.90, bz, W2 + 0.38, bd, 3.85, 'X', +1, is_upper=False)
        build_bitsal_bay(timber, bronze, glow, -10.90, bz, W2 + 0.38, bd, 3.85, 'X', -1, is_upper=False)

    # Continuous Changbang (vermilion) + Pyeongbang (celadon/cobalt/ochre) Perimeter Architrave
    for lz in (C1Z[0], C1Z[-1]):
        timber.box(0.0, Y1_TOP - 0.92, lz, 23.60, 0.38, 0.48, RED_COL, 0.98)
        timber.box(0.0, Y1_TOP - 0.54, lz, 23.80, 0.24, 0.56, DAN_GREEN, 1.00)
        timber.box(0.0, Y1_TOP - 0.30, lz, 24.00, 0.14, 0.60, DAN_COBALT, 1.02)
    for lx in (C1X[0], C1X[-1]):
        timber.box(lx, Y1_TOP - 0.92, 0.0, 0.48, 0.38, 17.80, RED_COL, 0.96)
        timber.box(lx, Y1_TOP - 0.54, 0.0, 0.56, 0.24, 18.00, DAN_GREEN, 0.98)
        timber.box(lx, Y1_TOP - 0.30, 0.0, 0.60, 0.14, 18.20, DAN_COBALT, 1.00)

    # Lower-Story Multi-Tier Dapo Gongpo (Jusimpo on columns + Juganpo inter-columnar)
    y_br1 = Y1_TOP - 0.16
    for sz in (-1, 1):
        lz = sz * 8.60
        for lx in C1X:
            build_dapo_gongpo(timber, lx, y_br1, lz, 'Z', sz, scale=1.02)
        for k in range(5):
            fracs = (0.33, 0.67) if sz > 0 else (0.50,)
            for f in fracs:
                bx = C1X[k] + (C1X[k + 1] - C1X[k]) * f
                build_dapo_gongpo(timber, bx, y_br1, lz, 'Z', sz, scale=0.92)
    for sx in (-1, 1):
        lx = sx * 11.50
        for lz in C1Z:
            build_dapo_gongpo(timber, lx, y_br1, lz, 'X', sx, scale=1.02)
        for k in range(4):
            bz = (C1Z[k] + C1Z[k + 1]) * 0.5
            build_dapo_gongpo(timber, lx, y_br1, bz, 'X', sx, scale=0.92)

    # Upper eave purlin (oedori) supported by lower dapo brackets
    for sz in (-1, 1):
        timber.box(0.0, y_br1 + 0.72, sz * 9.55, 25.40, 0.24, 0.26, DAN_GREEN, 1.00)
        glow.box(0.0, y_br1 + 0.50, sz * 9.30, 24.40, 0.09, 0.09, EM_EAVE, 0.98, cap_top=False)
    for sx in (-1, 1):
        timber.box(sx * 12.45, y_br1 + 0.72, 0.0, 0.26, 0.24, 19.40, DAN_GREEN, 0.98)
        glow.box(sx * 12.20, y_br1 + 0.50, 0.0, 0.09, 0.09, 18.40, EM_EAVE, 0.98, cap_top=False)

    # ======================== UPPER STORY (Y2=10.60 .. Y2_TOP=14.85) ========================
    # Solid recessed core wall & lower transition skirt intersecting roof1 cleanly
    timber.box(0.0, Y2 - 0.10, 0.0, 17.80, L2H - 0.25, 12.60, RED_DARK, 0.92, cap_top=False)
    # Decorative dancheong base sill wrapping upper story above roof1 junction (y = 11.40..11.68)
    timber.box(0.0, 11.38, 0.0, 18.90, 0.28, 13.70, RED_COL, 0.96)
    timber.box(0.0, 11.66, 0.0, 19.05, 0.14, 13.85, DAN_GREEN, 1.00)

    # 18 Perimeter Turned Vermilion Entasis Columns (upper story)
    for ix, lx in enumerate(C2X):
        for iz, lz in enumerate(C2Z):
            if 0 < ix < len(C2X) - 1 and 0 < iz < len(C2Z) - 1:
                continue
            build_entasis_column(stone, timber, lx, Y2 + 0.45, lz, L2H - 0.65, 0.28,
                                 has_juchoseok=False, segs=8)

    # Upper Story Bitsal Clerestory Lattice Windows (all 4 elevations)
    for k in range(5):
        bx = (C2X[k] + C2X[k + 1]) * 0.5
        bw = C2X[k + 1] - C2X[k]
        build_bitsal_bay(timber, bronze, glow, bx, +6.30, 11.68, bw, 2.35, 'Z', +1, is_upper=True)
        build_bitsal_bay(timber, bronze, glow, bx, -6.30, 11.68, bw, 2.35, 'Z', -1, is_upper=True)
    for k in range(4):
        bz = (C2Z[k] + C2Z[k + 1]) * 0.5
        bd = C2Z[k + 1] - C2Z[k]
        build_bitsal_bay(timber, bronze, glow, +8.90, bz, 11.68, bd, 2.35, 'X', +1, is_upper=True)
        build_bitsal_bay(timber, bronze, glow, -8.90, bz, 11.68, bd, 2.35, 'X', -1, is_upper=True)

    # Upper Changbang + Pyeongbang Architrave
    for lz in (C2Z[0], C2Z[-1]):
        timber.box(0.0, Y2_TOP - 0.80, lz, 19.00, 0.34, 0.44, RED_COL, 0.98)
        timber.box(0.0, Y2_TOP - 0.46, lz, 19.20, 0.22, 0.52, DAN_GREEN, 1.00)
        timber.box(0.0, Y2_TOP - 0.24, lz, 19.40, 0.14, 0.56, DAN_COBALT, 1.02)
    for lx in (C2X[0], C2X[-1]):
        timber.box(lx, Y2_TOP - 0.80, 0.0, 0.44, 0.34, 13.80, RED_COL, 0.96)
        timber.box(lx, Y2_TOP - 0.46, 0.0, 0.52, 0.22, 14.00, DAN_GREEN, 0.98)
        timber.box(lx, Y2_TOP - 0.24, 0.0, 0.56, 0.14, 14.20, DAN_COBALT, 1.00)

    # Upper-Story Multi-Tier Dapo Gongpo (18 jusimpo + 21 juganpo)
    y_br2 = Y2_TOP - 0.12
    for sz in (-1, 1):
        lz = sz * 6.60
        for lx in C2X:
            build_dapo_gongpo(timber, lx, y_br2, lz, 'Z', sz, scale=0.92)
        for k in range(5):
            fracs = (0.34, 0.66) if sz > 0 else (0.50,)
            for f in fracs:
                bx = C2X[k] + (C2X[k + 1] - C2X[k]) * f
                build_dapo_gongpo(timber, bx, y_br2, lz, 'Z', sz, scale=0.84)
    for sx in (-1, 1):
        lx = sx * 9.20
        for lz in C2Z:
            build_dapo_gongpo(timber, lx, y_br2, lz, 'X', sx, scale=0.92)
        for k in range(4):
            bz = (C2Z[k] + C2Z[k + 1]) * 0.5
            build_dapo_gongpo(timber, lx, y_br2, bz, 'X', sx, scale=0.84)

    # Upper eave purlins + restrained night under-eave uplight strips
    for sz in (-1, 1):
        timber.box(0.0, y_br2 + 0.68, sz * 7.45, 20.80, 0.22, 0.24, DAN_GREEN, 1.00)
        glow.box(0.0, y_br2 + 0.48, sz * 7.25, 19.60, 0.09, 0.09, EM_EAVE, 0.98, cap_top=False)
    for sx in (-1, 1):
        timber.box(sx * 10.05, y_br2 + 0.68, 0.0, 0.24, 0.22, 15.20, DAN_GREEN, 0.98)
        glow.box(sx * 9.85, y_br2 + 0.48, 0.0, 0.09, 0.09, 14.20, EM_EAVE, 0.98, cap_top=False)

    # Recessed dark timber attic roof-truss drums tucked cleanly inside roof1 & roof2
    # so zero daylight leaks between dapo gongpo brackets and the curved roof soffits
    timber.box(0.0, Y1_TOP - 0.15, 0.0, 21.60, 1.65, 15.80, WOOD_DARK, 0.80, cap_top=True)
    timber.box(0.0, Y2_TOP - 0.15, 0.0, 17.20, 1.65, 12.00, WOOD_DARK, 0.80, cap_top=True)

    # Carved Gold-Framed Injeongjeon Royal Signboard
    build_signboard(timber, bronze, glow)


# ---------------------------------------------------------------------------
# 3. Corrugated Sweeping Double Paljak Roofs, Gyeopcheoma & 5 Gold Ihwamun
# ---------------------------------------------------------------------------
def build_corrugated_slope(roof, timber, surface_fn, n_ribs, n_rows, flip_winding=False,
                           eave_caps=True, add_rafters=True, n_rafters=24):
    """
    Shared-vertex smooth corrugated sukiwa/amkiwa roof skin with dark soffit,
    eave-end sumaksae medallions, and double gyeopcheoma (seokkarae + buyeon).
    surface_fn(u, t) returns (lx, ly, lz) for u in [-1, 1], t in [0, 1].
    """
    n_u = n_ribs * 2 + 1
    grid = []
    for iu in range(n_u):
        u = -1.0 + 2.0 * iu / (n_u - 1)
        is_crest = (iu % 2 == 1)
        dy_rib = 0.085 if is_crest else 0.0
        col = []
        for ir in range(n_rows + 1):
            t = ir / n_rows
            px, py, pz = surface_fn(u, t)
            hc = GIWA_CREST if is_crest else GIWA_TROUGH
            sh = (0.94 + 0.10 * t) * (1.05 if is_crest else 0.90)
            col.append(roof._v((px, py + dy_rib, pz), roof._rgba(hc, sh)))
        grid.append(col)

    for iu in range(n_u - 1):
        for ir in range(n_rows):
            v00 = grid[iu][ir]
            v10 = grid[iu + 1][ir]
            v11 = grid[iu + 1][ir + 1]
            v01 = grid[iu][ir + 1]
            vs = (v00, v01, v11, v10) if flip_winding else (v00, v10, v11, v01)
            try:
                f = roof.bm.faces.new(vs)
                f.smooth = True
            except ValueError:
                pass

    # Underside dark soffit (matches slope row subdivision so curved soffit never pokes through!)
    s_u = 12
    s_r = n_rows
    sgrid = []
    for iu in range(s_u + 1):
        u = -1.0 + 2.0 * iu / s_u
        col = []
        for ir in range(s_r + 1):
            t = ir / s_r
            px, py, pz = surface_fn(u, t)
            col.append(roof._v((px, py - 0.24, pz), roof._rgba(GIWA_SOFFIT, 0.88)))
        sgrid.append(col)
    for iu in range(s_u):
        for ir in range(s_r):
            v00 = sgrid[iu][ir]
            v10 = sgrid[iu + 1][ir]
            v11 = sgrid[iu + 1][ir + 1]
            v01 = sgrid[iu][ir + 1]
            vs = (v00, v10, v11, v01) if flip_winding else (v00, v01, v11, v10)
            try:
                roof.bm.faces.new(vs)
            except ValueError:
                pass

    # Eave fascia thickness strip & crisp sumaksae eave-end medallions along t = 0
    if eave_caps:
        e_top = []
        e_bot = []
        for iu in range(n_u):
            u = -1.0 + 2.0 * iu / (n_u - 1)
            is_crest = (iu % 2 == 1)
            px, py, pz = surface_fn(u, 0.0)
            e_top.append(roof._v((px, py + (0.085 if is_crest else 0.0), pz),
                                 roof._rgba(GIWA_CREST if is_crest else GIWA_MAIN, 1.00)))
            e_bot.append(roof._v((px, py - 0.24, pz), roof._rgba(GIWA_SOFFIT, 0.85)))
        for iu in range(n_u - 1):
            vs = (e_bot[iu], e_bot[iu + 1], e_top[iu + 1], e_top[iu]) if not flip_winding else \
                 (e_bot[iu + 1], e_bot[iu], e_top[iu], e_top[iu + 1])
            try:
                roof.bm.faces.new(vs)
            except ValueError:
                pass

        # Compact hexagonal sumaksae eave-end bosses on every sukiwa rib
        for iu in range(1, n_u, 2):
            u = -1.0 + 2.0 * iu / (n_u - 1)
            p_e = Vector(surface_fn(u, 0.0))
            p_in = Vector(surface_fn(u, 0.06))
            out_dir = (p_e - p_in)
            out_dir.y = 0.0
            if out_dir.length > 1e-5:
                out_dir.normalize()
            p0 = p_e + Vector((0.0, 0.015, 0.0))
            p1 = p0 + out_dir * 0.055
            roof.tube([(p0.x, p0.y, p0.z), (p1.x, p1.y, p1.z)], 0.075, 4,
                      GIWA_CREST, 1.10, smooth=False, cap_start=False, cap_end=True)

    # Double Gyeopcheoma Eaves: smooth round seokkarae + square buyeon flying rafters + pyeonggodae
    if add_rafters:
        fascia_u = [-1.0 + 2.0 * i / 12 for i in range(13)]
        timber.tube([tuple(Vector(surface_fn(u, 0.015)) + Vector((0, -0.17, 0))) for u in fascia_u],
                    0.075, 4, RED_DARK, 0.96, smooth=True)
        timber.tube([tuple(Vector(surface_fn(u, 0.07)) + Vector((0, -0.24, 0))) for u in fascia_u],
                    0.068, 4, DAN_GREEN, 0.98, smooth=True)

        # Exposed round seokkarae (inner rafters) & square buyeon (outer flying rafters)
        for i in range(n_rafters):
            u = -0.96 + 1.92 * (i / max(1, n_rafters - 1))
            p_outer = Vector(surface_fn(u, 0.02)) + Vector((0.0, -0.25, 0.0))
            p_mid = Vector(surface_fn(u, 0.24)) + Vector((0.0, -0.34, 0.0))
            p_inner = Vector(surface_fn(u, 0.44)) + Vector((0.0, -0.42, 0.0))
            # Outer square buyeon flying rafter (4-seg smooth/crisp tube, celadon tip)
            timber.tube(
                [(p_mid.x, p_mid.y + 0.05, p_mid.z),
                 (p_outer.x, p_outer.y + 0.04, p_outer.z)],
                0.056, 4, DAN_GREEN, 0.98, smooth=False, cap_start=False, cap_end=True,
                end_hex=DAN_WHITE
            )
            # Lower round seokkarae rafter (smooth 5-seg tube, warm ochre-painted tip)
            timber.tube(
                [(p_inner.x, p_inner.y, p_inner.z),
                 (p_mid.x, p_mid.y - 0.07, p_mid.z)],
                0.068, 5, WOOD_DARK, 0.96, smooth=True, cap_start=False, cap_end=True,
                end_hex=DAN_OCHRE
            )


def build_chwidu(roof, x, y, z, side_x):
    """Sculpted Chwidu (dragon-tail roof ridge finial) at each end of main yongmaru."""
    pts = [
        (x,                   y + 0.04, z),
        (x - side_x * 0.06,   y + 0.24, z),
        (x - side_x * 0.14,   y + 0.46, z),
        (x - side_x * 0.04,   y + 0.68, z),
        (x + side_x * 0.10,   y + 0.78, z),
    ]
    roof.tube(pts, 0.22, 6, FINIAL_SLATE, 1.04, smooth=True)
    roof.box(x - side_x * 0.24, y + 0.02, z, 0.34, 0.40, 0.36, RIDGE_TILE, 1.02)
    roof.box(x + side_x * 0.07, y + 0.18, z, 0.14, 0.56, 0.12, FINIAL_SLATE, 1.10)


def build_yongdu_and_japsang(roof, hip_pts, n_japsang=6):
    """Sculpted Yongdu (dragon head) + row of Japsang guardian figurines along hip ridge."""
    p0 = Vector(hip_pts[1])
    p1 = Vector(hip_pts[0])
    out = (p1 - p0)
    if out.length > 1e-5:
        out.normalize()
    yh = p1 + Vector((0.0, 0.44, 0.0))
    roof.tube([
        (p1.x, p1.y + 0.24, p1.z),
        (yh.x + out.x * 0.14, yh.y + 0.14, yh.z + out.z * 0.14),
        (yh.x + out.x * 0.28, yh.y + 0.22, yh.z + out.z * 0.28),
    ], 0.14, 5, FINIAL_SLATE, 1.08, smooth=True)

    n_pts = len(hip_pts)
    for k in range(n_japsang):
        frac = 0.08 + 0.28 * (k / max(1, n_japsang - 1))
        idx = min(n_pts - 2, int(frac * (n_pts - 1)))
        loc_t = frac * (n_pts - 1) - idx
        pa, pb = Vector(hip_pts[idx]), Vector(hip_pts[idx + 1])
        jp = pa.lerp(pb, loc_t)
        h_fig = 0.30 - 0.015 * k
        roof.lathe(jp.x, jp.z, [
            (jp.y + 0.32, 0.095),
            (jp.y + 0.32 + h_fig * 0.65, 0.075),
            (jp.y + 0.32 + h_fig, 0.032),
        ], segs=5, hex_c=FINIAL_SLATE, shade=1.06, smooth=True, cap_top=True)


def build_ihwamun_medallion(bronze, x, y_ridge_center, z_half_thick):
    """
    Injeongjeon's world-famous Imperial Gold Ihwamun (5-petal Plum Blossom)
    ridge medallion sculpted in 3D on both front (+Z) and rear (-Z) faces
    of the main ridge plus a raised golden crest cap on top.
    """
    bronze.chamfer_box(x, y_ridge_center + 0.32, 0.0, 0.72, 0.24, z_half_thick * 2.25, 0.05,
                       GOLD_ROYAL, 1.06)
    bronze.lathe(x, 0.0, [
        (y_ridge_center + 0.56, 0.22),
        (y_ridge_center + 0.68, 0.16),
        (y_ridge_center + 0.78, 0.06),
    ], segs=8, hex_c=GOLD_BRIGHT, shade=1.12, smooth=True, cap_top=True)

    # Sculpted 5-petal Plum Blossom emblem on BOTH front (+Z) and rear (-Z) faces of the ridge
    for sz in (-1, 1):
        zc = sz * (z_half_thick + 0.035)
        yc = y_ridge_center + 0.16
        bronze.tube([(x, yc, zc - sz * 0.02), (x, yc, zc + sz * 0.04)], 0.31, 8,
                    GOLD_DEEP, 1.02, smooth=False, cap_start=False, cap_end=True)
        bronze.tube([(x, yc, zc + sz * 0.03), (x, yc, zc + sz * 0.095)], 0.088, 6,
                    GOLD_BRIGHT, 1.15, smooth=True, cap_start=False, cap_end=True)
        for p in range(5):
            pa = math.pi * 0.5 + p * (math.tau / 5.0)
            px = x + math.cos(pa) * 0.175
            py = yc + math.sin(pa) * 0.175
            bronze.tube([(px, py, zc + sz * 0.025), (px, py, zc + sz * 0.085)], 0.108, 6,
                        GOLD_BRIGHT, 1.12, smooth=True, cap_start=False, cap_end=True)


def build_double_paljak_roofs(roof, timber, bronze):
    """Build sweeping lower hip-skirt roof1 and grand upper paljak roof2."""
    # ======================== LOWER ROOF (roof1) ========================
    # Strictly inside localX [-16.25, +16.25] (well clear of coll[69] at +17.5!)
    hw1, hd1 = 16.20, 13.00
    iw1, id1 = 8.85, 6.25
    y1_eave = 8.42
    h1_rise = 3.05
    lift1 = 0.78

    def r1_z_slope(side_z, u, t):
        lx = u * (hw1 + (iw1 - hw1) * t)
        flare = 0.972 + 0.028 * (u * u)
        lz = side_z * (hd1 * flare * (1.0 - t) + id1 * t)
        ly = y1_eave + h1_rise * (0.35 * t + 0.65 * (t ** 1.55)) + lift1 * (abs(u) ** 2.35) * ((1.0 - t) ** 1.25)
        return (lx, ly, lz)

    def r1_x_slope(side_x, u, t):
        flare = 0.972 + 0.028 * (u * u)
        lx = side_x * (hw1 * flare * (1.0 - t) + iw1 * t)
        lz = u * (hd1 + (id1 - hd1) * t)
        ly = y1_eave + h1_rise * (0.35 * t + 0.65 * (t ** 1.55)) + lift1 * (abs(u) ** 2.35) * ((1.0 - t) ** 1.25)
        return (lx, ly, lz)

    # Front (+Z) & Rear (-Z) slopes of roof1
    build_corrugated_slope(roof, timber, lambda u, t: r1_z_slope(+1, u, t),
                           n_ribs=42, n_rows=4, flip_winding=False, n_rafters=24)
    build_corrugated_slope(roof, timber, lambda u, t: r1_z_slope(-1, u, t),
                           n_ribs=42, n_rows=4, flip_winding=True, n_rafters=24)
    # East (+X) & West (-X) slopes of roof1
    build_corrugated_slope(roof, timber, lambda u, t: r1_x_slope(+1, u, t),
                           n_ribs=32, n_rows=4, flip_winding=True, n_rafters=20)
    build_corrugated_slope(roof, timber, lambda u, t: r1_x_slope(-1, u, t),
                           n_ribs=32, n_rows=4, flip_winding=False, n_rafters=20)

    # Lower roof 4 hip ridges (chunyeomaru), corner beams (chunyeo), yongdu & 5 japsang each
    for sx in (-1, 1):
        for sz in (-1, 1):
            hip1 = [r1_z_slope(sz, float(sx), i / 14.0) for i in range(15)]
            roof.ridge_profile(hip1, half_w=0.22, lime_h=0.22, cap_h=0.14)
            build_yongdu_and_japsang(roof, hip1, n_japsang=5)
            timber.tube([(p[0], p[1] - 0.26, p[2]) for p in hip1[:8]], 0.14, 5, WOOD_DARK, 0.94)

    # ======================== UPPER ROOF (roof2, Paljak-jibung) ========================
    hw2, hd2 = 14.20, 11.00
    gw2, gd2 = 8.15, 5.15
    y2_eave = 15.28
    lift2 = 1.12
    t_split = 0.46

    def r2_long(side_z, u, t):
        if t <= t_split:
            p = t / t_split
            lx = u * (hw2 + (gw2 - hw2) * p)
            flare = 0.970 + 0.030 * (u * u)
            lz = side_z * (hd2 * flare * (1.0 - p) + gd2 * p)
            ly = (y2_eave + 2.38 * (p ** 1.45)
                  + lift2 * (abs(u) ** 2.35) * ((1.0 - p) ** 1.15)
                  + 0.30 * (abs(u) ** 2.2) * p)
            return (lx, ly, lz)
        q = (t - t_split) / (1.0 - t_split)
        lx = u * gw2
        lz = side_z * gd2 * (1.0 - q)
        y_sh = y2_eave + 2.38 + 0.30 * (abs(u) ** 2.2)
        y_rg = 21.15 + 0.24 * (u * u)
        ly = y_sh + (y_rg - y_sh) * (0.42 * q + 0.58 * (q ** 1.38))
        return (lx, ly, lz)

    def r2_hip(side_x, u, t):
        p = t
        flare = 0.972 + 0.028 * (u * u)
        lx = side_x * (hw2 * flare * (1.0 - p) + gw2 * p)
        lz = u * (hd2 + (gd2 - hd2) * p)
        ly = (y2_eave + 2.38 * (p ** 1.45)
              + lift2 * (abs(u) ** 2.35) * ((1.0 - p) ** 1.15)
              + 0.30 * (abs(u) ** 2.2) * p)
        return (lx, ly, lz)

    # Upper Front (+Z) & Rear (-Z) full paljak slopes
    build_corrugated_slope(roof, timber, lambda u, t: r2_long(+1, u, t),
                           n_ribs=40, n_rows=8, flip_winding=False, n_rafters=22)
    build_corrugated_slope(roof, timber, lambda u, t: r2_long(-1, u, t),
                           n_ribs=40, n_rows=8, flip_winding=True, n_rafters=22)
    # Upper East (+X) & West (-X) lower hip skirts
    build_corrugated_slope(roof, timber, lambda u, t: r2_hip(+1, u, t),
                           n_ribs=28, n_rows=4, flip_winding=True, n_rafters=18)
    build_corrugated_slope(roof, timber, lambda u, t: r2_hip(-1, u, t),
                           n_ribs=28, n_rows=4, flip_winding=False, n_rafters=18)

    # Recessed East & West Hapgakbyeok (Triangular Paljak Gables) + Carved Bargeboards & Hyeoneo
    for sx in (-1, 1):
        gx_in = sx * (gw2 - 0.54)
        p_s0 = r2_long(+1, float(sx), t_split)
        p_pk = r2_long(+1, float(sx), 1.0)
        y_base_g = p_s0[1] - 0.14
        n_g = 6
        for i in range(n_g):
            q0 = i / n_g
            q1 = (i + 1) / n_g
            ps0 = r2_long(+1, float(sx), t_split + q0 * (1.0 - t_split))
            ps1 = r2_long(+1, float(sx), t_split + q1 * (1.0 - t_split))
            pn0 = r2_long(-1, float(sx), t_split + q0 * (1.0 - t_split))
            pn1 = r2_long(-1, float(sx), t_split + q1 * (1.0 - t_split))
            if i < n_g - 1:
                pts_q = (
                    (gx_in, ps0[1] - 0.22, ps0[2]),
                    (gx_in, pn0[1] - 0.22, pn0[2]),
                    (gx_in, pn1[1] - 0.22, pn1[2]),
                    (gx_in, ps1[1] - 0.22, ps1[2]),
                )
                if sx < 0:
                    pts_q = pts_q[::-1]
                roof.add_quad(*pts_q, GABLE_PANEL, 0.96 if i % 2 == 0 else 1.02)
            else:
                pts_t = (
                    (gx_in, ps0[1] - 0.22, ps0[2]),
                    (gx_in, pn0[1] - 0.22, pn0[2]),
                    (gx_in, p_pk[1] - 0.20, 0.0),
                )
                if sx < 0:
                    pts_t = pts_t[::-1]
                roof.add_tri(*pts_t, GABLE_PANEL, 1.04)

        # Decorative celadon & vermilion frame tucked cleanly inside gable triangle (zero tile poke-through!)
        timber.box(gx_in + sx * 0.05, y_base_g - 0.06, 0.0, 0.10, 0.18, gd2 * 1.72, DAN_GREEN, 0.98)
        for kz in (-2.2, 0.0, 2.2):
            h_post = (p_pk[1] - y_base_g - 0.25) * (1.0 - abs(kz) / gd2) * 0.80
            timber.box(gx_in + sx * 0.05, y_base_g + 0.10, kz, 0.10, h_post, 0.14, RED_DARK, 0.96)
        # Carved outer Bakgong (bargeboard) & gable soffit tucked cleanly beneath verge tiles
        for sz in (-1, 1):
            rake = [r2_long(sz, float(sx), t_split + (i / 8.0) * (1.0 - t_split)) for i in range(9)]
            for i in range(8):
                a, b = rake[i], rake[i + 1]
                timber.prism_beam(
                    (a[0], a[1] - 0.34, a[2]),
                    (b[0], b[1] - 0.34, b[2]),
                    0.08, 0.15, RED_DARK, 0.98
                )
                p00 = (gx_in, a[1] - 0.22, a[2])
                p10 = (a[0], a[1] - 0.22, a[2])
                p11 = (b[0], b[1] - 0.22, b[2])
                p01 = (gx_in, b[1] - 0.22, b[2])
                if sx * sz > 0:
                    timber.add_quad(p00, p01, p11, p10, WOOD_DARK, 0.84)
                else:
                    timber.add_quad(p00, p10, p11, p01, WOOD_DARK, 0.84)
            # Crisp white-lime Naerimmaru (gable verge ridge)
            roof.ridge_profile(rake, half_w=0.22, lime_h=0.24, cap_h=0.14)

        # Sculpted Hyeoneo (carved gable pendant) hanging at apex of bargeboards
        timber.box(sx * (gw2 - 0.04), p_pk[1] - 1.15, 0.0, 0.18, 0.82, 0.52, DAN_GREEN, 1.02)
        timber.box(sx * (gw2 - 0.02), p_pk[1] - 1.05, 0.0, 0.20, 0.42, 0.34, DAN_OCHRE, 1.06)

    # Upper roof 4 curved hip ridges (chunyeomaru) + corner beams + yongdu + 7 japsang each
    for sx in (-1, 1):
        for sz in (-1, 1):
            hip2 = [r2_long(sz, float(sx), (i / 14.0) * t_split) for i in range(15)]
            roof.ridge_profile(hip2, half_w=0.24, lime_h=0.26, cap_h=0.16)
            build_yongdu_and_japsang(roof, hip2, n_japsang=7)
            timber.tube([(p[0], p[1] - 0.28, p[2]) for p in hip2[:8]], 0.16, 5, WOOD_DARK, 0.94)

    # Monumental Main Yongmaru Ridge (lx = -8.15 .. +8.15) with Crisp White-Lime Band
    main_ridge = [r2_long(+1, -1.0 + 2.0 * (i / 20.0), 1.0) for i in range(21)]
    roof.ridge_profile(main_ridge, half_w=0.34, lime_h=0.42, cap_h=0.22)

    # Twin Sculpted Chwidu (Dragon-Tail Finials) at ends of main ridge
    for sx in (-1, 1):
        pe = r2_long(+1, float(sx), 1.0)
        build_chwidu(roof, pe[0] - sx * 0.10, pe[1] + 0.12, 0.0, sx)

    # Injeongjeon's World-Famous 5 Imperial Gold Ihwamun (Plum Blossom) Medallions
    for ix in (-5.6, -2.8, 0.0, +2.8, +5.6):
        u_m = ix / gw2
        pm = r2_long(+1, u_m, 1.0)
        build_ihwamun_medallion(bronze, ix, pm[1] + 0.14, 0.33)


# ---------------------------------------------------------------------------
# Scene Assembly, Export & Optional Visual Inspection Render Mode
# ---------------------------------------------------------------------------
def build_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    rng = random.Random(225)  # National Treasure No. 225 deterministic seed

    stone  = BucketBuilder("Stone_Granite",    roughness=0.86, metallic=0.02)
    timber = BucketBuilder("Timber_Dancheong", roughness=0.68, metallic=0.04)
    roof   = BucketBuilder("Roof_Giwa",        roughness=0.78, metallic=0.06)
    bronze = BucketBuilder("Bronze_Gold",      roughness=0.34, metallic=0.82)
    glow   = BucketBuilder("Night_Emissive",   roughness=0.35, metallic=0.05,
                           emissive_rgb=(1.0, 0.78, 0.44), emissive_strength=1.55)

    build_woldae_and_courtyard(stone, bronze, glow, rng)
    build_two_stories(stone, timber, bronze, glow)
    build_double_paljak_roofs(roof, timber, bronze)

    objs = [b.to_object() for b in (stone, timber, roof, bronze, glow)]
    return objs


def export_raw_glb(raw_path):
    os.makedirs(os.path.dirname(os.path.abspath(raw_path)), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(raw_path),
        export_format="GLB",
        export_yup=True,
        export_normals=True,
        export_attributes=True,
        export_materials="EXPORT",
        export_texcoords=False,
        export_tangents=False,
        export_lights=False,
        export_cameras=False,
        export_animations=False,
    )


def render_inspection_views(glb_path, render_dir):
    """Re-import the final quantized GLB and render 4 crisp multi-angle Cycles PNGs."""
    os.makedirs(render_dir, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb_path))

    # In daylight preview, tone Night_Emissive down to 0.15 (matching Three.js daylight TOD)
    for mat in bpy.data.materials:
        if "emissive" in mat.name.lower() and mat.use_nodes:
            bsdf = mat.node_tree.nodes.get("Principled BSDF")
            if bsdf and "Emission Strength" in bsdf.inputs:
                bsdf.inputs["Emission Strength"].default_value = 0.15

    # Subtle neutral courtyard ground plane at Blender Z = -0.02 (Three.js y = -0.02)
    bpy.ops.mesh.primitive_plane_add(size=180.0, location=(0.0, -10.0, -0.02))
    gnd = bpy.context.object
    gmat = bpy.data.materials.new("GroundPreview")
    gmat.use_nodes = True
    gmat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.48, 0.45, 0.40, 1.0)
    gmat.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.92
    gnd.data.materials.append(gmat)

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 12
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 960
    scene.render.resolution_y = 640
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    scene.world = bpy.data.worlds.new("SeoulDaylight")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.64, 0.76, 0.90, 1.0)
    bg.inputs[1].default_value = 0.75

    # Warm sunlit key light + soft cool fill
    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(52), math.radians(-18), math.radians(-38)))
    bpy.context.object.data.energy = 2.6
    bpy.context.object.data.color = (1.0, 0.96, 0.89)
    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(65), math.radians(20), math.radians(145)))
    bpy.context.object.data.energy = 0.75
    bpy.context.object.data.color = (0.82, 0.88, 1.0)

    # Note: In Blender space after import_scene.gltf, Three.js (lx, ly, lz) is at Blender (lx, -lz, ly).
    # So South front (+Z in Three.js) is Blender -Y!
    views = [
        ("front_34.png",            (28.0, -48.0, 16.5), (0.0, -4.0, 8.5),  36),
        ("rear_34.png",             (-26.0, +32.0, 15.0), (0.0, 0.0, 9.5),  34),
        ("closeup_woldae_dapdo.png", (10.5, -26.0, 6.2), (1.8, -11.5, 3.0), 42),
        ("closeup_roof_ihwamun.png", (10.5, -25.0, 20.8), (0.0, -2.5, 17.6), 44),
    ]
    for fname, loc, aim, lens in views:
        bpy.ops.object.camera_add(location=loc)
        cam = bpy.context.object
        cam.rotation_euler = (Vector(aim) - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam.data.lens = lens
        scene.camera = cam
        scene.render.filepath = str(Path(render_dir) / fname)
        bpy.ops.render.render(write_still=True)
        bpy.data.objects.remove(cam, do_unlink=True)


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser(description="Generate Changdeokgung Injeongjeon hero GLB")
    p.add_argument("--raw", default=str(DEFAULT_OUT_GLB), help="Output raw GLB path")
    p.add_argument("--render-glb", default=None, help="Existing GLB path to render inspection PNGs from")
    p.add_argument("--render-dir", default=None, help="Directory to write 4 inspection PNGs")
    return p.parse_args(argv)


def main():
    args = parse_args()
    if args.render_glb and args.render_dir:
        render_inspection_views(args.render_glb, args.render_dir)
        return

    objs = build_scene()
    tot_tris = 0
    tot_verts = 0
    for obj in objs:
        m = obj.data
        nt = len(m.polygons)
        nv = len(m.vertices)
        tot_tris += nt
        tot_verts += nv
        print(f"  Mesh {obj.name:18s}: {nt:6d} tris, {nv:6d} verts")
    print(f"TOTAL raw meshes: {len(objs)}, {tot_tris} tris, {tot_verts} verts")
    export_raw_glb(args.raw)
    print(f"Wrote raw GLB: {args.raw}")


if __name__ == "__main__":
    main()
