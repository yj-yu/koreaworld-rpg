"""Build two optional PC meshes for the same shared multi-family entrance.

Illustrative Korean residential details. Geometry has no actual address,
unit number, camera feed, lock or gameplay role. Blender uses -Y outwards.
"""
from pathlib import Path
from random import Random
from shutil import copyfile
import sys

import bmesh
import bpy

ROOT = Path(__file__).resolve().parents[2]
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / 'scripts/blender'))
from gen_seoul_parks_and_entries import clear_scene, make_box, make_strut


def build(tier):
    clear_scene()
    fine = tier == 'ultra'
    rng = Random(51008)
    mesh = bpy.data.meshes.new('Courtyard')
    obj = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.collection.objects.link(obj)
    obj['illustrative'] = True
    obj['assetId'] = 'models/villa-stair-entry'
    obj['attribution'] = 'KO-OP (yj-yu/koreaworld-rpg), CC-BY-SA-4.0'
    bm = bmesh.new()

    def finish(name, rgb, rough=.8, metal=0, glow=0):
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        p = mat.node_tree.nodes.get('Principled BSDF').inputs
        p['Base Color'].default_value = (*rgb, 1)
        p['Metallic'].default_value = metal
        p['Roughness'].default_value = rough
        if glow:
            p['Emission Color'].default_value = (*rgb, 1)
            p['Emission Strength'].default_value = glow
        mesh.materials.append(mat)
        return len(mesh.materials) - 1

    brick = [finish('Fired clay ' + str(i), c) for i, c in enumerate([
        (.347, .083, .039), (.263, .061, .029), (.435, .132, .067), (.386, .092, .052)])]
    grout = finish('Mortar', (.24, .209, .187), .94)
    stone = finish('Basalt', (.065, .076, .082), .7)
    slab = finish('Flamed granite', (.315, .309, .292), .89)
    frame = finish('Powder coated steel', (.022, .036, .043), .38, .28)
    steel = finish('Satin steel', (.61, .64, .65), .4, .52)
    anodized = finish('Bronze', (.563, .31, .122), .35, .62)
    glass = finish('Insulated blue glass', (.034, .099, .14), .14, .32)
    frosted = finish('Reeded stair glass', (.635, .56, .386), .36, .09, .11)
    navy = finish('Enamel', (.011, .064, .219), .46)
    led = finish('LED', (1, .728, .382), .22, 0, 1.2)

    def join(piece, mat, bevel=0, always=False):
        if bevel and (fine or always):
            bmesh.ops.bevel(piece, geom=list(piece.edges), offset=bevel,
                            segments=1, affect='EDGES', clamp_overlap=True)
        verts = {v: bm.verts.new(v.co) for v in piece.verts}
        for f in piece.faces:
            face = bm.faces.new([verts[v] for v in f.verts])
            face.material_index = mat
        piece.free()

    def box(mat, x, y, z, w, d, h, bevel=0):
        join(make_box(w, d, h, (x, y, z)), mat, bevel)

    def rod(mat, a, b, r):
        join(make_strut(a, b, r, 16 if fine else 8, cap=True), mat)

    # Recessed plinth, two slab joints and a non-slip nosing.
    box(stone, 0, -.18, -.12, 3.44, .72, .56, .006)
    box(stone, 0, -.78, -.174, 2.55, .52, .452)
    for x in (-.855, 0, .855):
        box(slab, x, -.78, .085, .85, .56, .07, .004)
    for y in (-1.02, -1.002, -.984):
        box(frame, 0, y, .12, 2.52, .006, .002)
    box(stone, 0, .05, 2.80, 2.40, .26, 5.28)
    for side in (-1, 1):
        x = 1.42 * side
        box(grout if fine else brick[0], x, -.12, 2.8, .56, .58, 5.28)
        # Stretcher bond turns at both reveals. Keep the mortar behind the face.
        for i in range(66):
            z = .20 + i * .08
            if fine:
                spans = [(-.195, .184), (0, .193), (.195, .184)]
                if i % 2:
                    spans = [(-.243, .086), (-.097, .191), (.097, .191), (.243, .086)]
                for offset, width in spans:
                    y = -.424 + rng.uniform(-.0014, .0014)
                    box(rng.choice(brick), x + offset, y, z, width - .005, .032, .072, .0025)
                for edge in (-1, 1):
                    for j in range(3):
                        box(rng.choice(brick), x + edge * .282, -.309 + j * .198, z,
                            .016, .19, .072)
            else:
                box(brick[i % 4], x, -.421, z, .58, .034, .073)
        for z in (1.35, 3.95):
            box(stone, x, -.13, z, .60, .64, .08, .004)
        box(stone, x, -.13, .28, .60, .64, .24, .004)
    box(stone, 0, -.15, 2.56, 3.48, .68, .22, .006)
    box(stone, 0, -.17, 5.50, 3.54, .74, .20, .008)
    box(frame, 0, -.468, 5.405, 3.45, .082, .031, .005)
    box(steel, -1.42, -.455, 1.82, .31, .023, .212, .005)
    box(navy, -1.42, -.467, 1.82, .297, .006, .20, .002)
    # Decorative house pictogram, no imitation of an actual street address.
    for side in (-1, 1):
        rod(steel, (-1.42, -.473, 1.878), (-1.42 + side * .072, -.473, 1.815), .007)
        box(steel, -1.42 + side * .048, -.473, 1.799, .012, .01, .063)
    box(steel, -1.42, -.473, 1.772, .096, .01, .012)

    # Fixed sidelight, self-closing door, hinges and offset pull.
    box(frame, -.31, -.16, 1.29, 1.52, .16, 2.26)
    for x, w in ((-.49, .94), (.21, .3)):
        box(glass, x, -.245, 1.31, w, .016, 1.86, .004)
        for direction in (-1, 1):
            box(steel, x + direction * (w / 2 + .012), -.247, 1.31, .023, .04, 1.91, .002)
            box(steel, x, -.247, 1.31 + direction * .947, w, .04, .031, .002)
        box(steel, x, -.257, 1.285, w, .012, .037)
    box(steel, -.31, -.25, .28, 1.42, .04, .20, .005)
    box(steel, -.31, -.261, .17, 1.48, .14, .026, .002)
    box(frame, -.27, -.283, 2.298, .38, .067, .062, .006)
    for z in (.5, 1.3, 2.1):
        rod(steel, (-.99, -.266, z - .059), (-.99, -.266, z + .059), .016)
    for z in (.90, 1.48):
        rod(steel, (-.12, -.25, z), (-.12, -.344, z), .023)
    rod(anodized, (-.12, -.341, .81), (-.12, -.341, 1.57), .021)

    # Six brushed mailboxes and the shared interphone.
    box(stone, .80, -.15, 1.28, .64, .18, 2.24)
    box(frame, .8, -.268, .85, .56, .078, .58, .004)
    for x in (.667, .933):
        for z in (.665, .85, 1.035):
            box(steel, x, -.31, z, .257, .014, .178, .003)
            box(frame, x, -.318, z + .04, .228, .008, .028)
            box(steel, x, -.325, z + .059, .23, .023, .009, .001)
            if fine:
                rod(frame, (x + .078, -.315, z - .038), (x + .078, -.326, z - .038), .012)
                box(slab, x - .035, -.319, z - .04, .098, .008, .031)
    box(steel, .68, -.274, 1.42, .24, .08, .36, .009)
    box(frame, .68, -.316, 1.48, .2, .012, .181, .006)
    rod(glass, (.68, -.322, 1.525), (.68, -.33, 1.525), .027)
    for i in range(4):
        box(steel, .68, -.323, 1.421 + i * .012, .132, .003, .004)
        for j in range(3):
            box(frame if i != 3 or j != 2 else anodized, .63 + j * .05, -.316,
                1.365 - i * .029, .042, .009, .022, .002)
    # Cantilevered steel canopy, standing seams, drip edge, tie rods and fasteners.
    box(frame, 0, -.78, 2.46, 2.84, 1.02, .097, .007)
    box(frame, 0, -1.27, 2.438, 2.84, .04, .122, .004)
    box(anodized, 0, -1.289, 2.418, 2.79, .002, .014)
    box(led, 0, -.72, 2.39, 2.20, .14, .045, .005)
    for j in range(-3, 4):
        box(frame, j * .406, -.887, 2.514, .021, .78, .018, .003)
    for x in (-1.28, 1.28):
        rod(steel, (x, -.44, 3.06), (x, -1.16, 2.50), .021)
        box(frame, x, -.451, 3.06, .139, .051, .174, .005)
        if fine:
            for dx in (-.044, .044):
                for z in (3.007, 3.113):
                    rod(steel, (x + dx, -.473, z), (x + dx, -.485, z), .012)

    box(frame, 0, -.20, 4, 2.26, .24, 2.54)
    box(stone, 0, -.34, 2.74, 2.31, .21, .07, .005)
    for x in (-.7, 0, .7):
        for z in (3.10, 3.70, 4.30, 4.90):
            box(frosted, x, -.328, z, .663, .025, .561, .005)
            if fine:
                for j in range(-9, 10):
                    box(frosted, x + j * .034, -.341, z, .008, .011, .551, .002)
    for x in (-1.05, -.35, .35, 1.05):
        box(frame, x, -.36, 4, .059, .08, 2.46, .004)
    for z in (2.8, 3.4, 4, 4.6, 5.2):
        box(frame, 0, -.356, z, 2.16, .08, .059, .004)

    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    path = ROOT / 'out/pc' / tier / (obj['assetId'] + '.glb')
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_extras=True,
                              export_animations=False, export_cameras=False,
                              export_copyright=obj['attribution'])
    if fine:
        original = ROOT / 'out/pc-staging/masters' / (obj['assetId'] + '.glb')
        original.parent.mkdir(parents=True, exist_ok=True)
        copyfile(path, original)


for level in ('detail', 'ultra'):
    build(level)
