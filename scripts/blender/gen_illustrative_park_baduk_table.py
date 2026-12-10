"""Build an original, unplaced Seoul park baduk table in Blender (ISC)."""
from pathlib import Path
import sys

import bmesh
import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import OUT_DIR, clear_scene, srgb_to_linear

FILENAME = "park-baduk-table-illustrative.glb"
WIDTH = 0.78
HEIGHT = 0.75
STONE = (0.53, 0.53, 0.50)
BOARD = (0.73, 0.64, 0.48)
INK = (0.19, 0.16, 0.13)
IMAGE_SIZE = 256
GRID_MARGIN = 38
GRID_STEP = 10
LAST_LINE = GRID_MARGIN + 18 * GRID_STEP
STAR_POINTS = tuple(GRID_MARGIN + index * GRID_STEP for index in (3, 9, 15))


def board_image():
    """Paint the grid on the slab itself, with a margin for the players' hands."""
    image = bpy.data.images.new("Baduk board", width=IMAGE_SIZE, height=IMAGE_SIZE,
                                alpha=False)
    palette = [(*color, 1.0) for color in (STONE, BOARD, INK)]
    pixels = []
    for y in range(IMAGE_SIZE):
        for x in range(IMAGE_SIZE):
            grid = (
                GRID_MARGIN <= x <= LAST_LINE and GRID_MARGIN <= y <= LAST_LINE
                and ((x - GRID_MARGIN) % GRID_STEP == 0 or (y - GRID_MARGIN) % GRID_STEP == 0)
            )
            star = any((x - cx) ** 2 + (y - cy) ** 2 <= 4
                       for cx in STAR_POINTS for cy in STAR_POINTS)
            panel = all(GRID_MARGIN - 8 <= axis <= LAST_LINE + 8 for axis in (x, y))
            pixels.extend(palette[2 if grid or star else int(panel)])
    image.pixels.foreach_set(pixels)
    image.pack()
    return image


def export_table(path, *, marked=True):
    clear_scene()
    stone = bpy.data.materials.new("Honed stone")
    stone.use_nodes = True
    shader = stone.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*map(srgb_to_linear, STONE), 1.0)
    shader.inputs["Roughness"].default_value = 0.81

    mesh = bmesh.new()
    # Two cast supports leave an open span between them for opposite seats.
    boxes = (
        ((0.12, 0.43, 0.685), (-0.245, 0, 0.3425)),
        ((0.12, 0.43, 0.685), (0.245, 0, 0.3425)),
        ((WIDTH, WIDTH, 0.075), (0, 0, HEIGHT - 0.0375)),
    )
    for dimensions, center in boxes:
        for vertex in bmesh.ops.create_cube(mesh, size=1.0)["verts"]:
            vertex.co = tuple(unit * size + offset
                              for unit, size, offset in zip(vertex.co, dimensions, center))

    # Ease the exposed stone edges while keeping the supports grounded.
    bmesh.ops.bevel(mesh, geom=list(mesh.edges), offset=0.006, segments=1, affect='EDGES')
    mesh.normal_update()
    if marked:
        uv = mesh.loops.layers.uv.new("Board")
        top = next(face for face in mesh.faces
                   if all(vertex.co.z > HEIGHT - 1e-5 for vertex in face.verts))
        top.material_index = 1
        for loop in top.loops:
            loop[uv].uv = (loop.vert.co.x / WIDTH + 0.5, loop.vert.co.y / WIDTH + 0.5)

    data = bpy.data.meshes.new("Baduk table")
    mesh.to_mesh(data)
    mesh.free()
    data.materials.append(stone)
    if marked:
        painted = stone.copy()
        painted.name = "Painted baduk grid"
        texture = painted.node_tree.nodes.new("ShaderNodeTexImage")
        texture.image = board_image()
        shader = painted.node_tree.nodes.get("Principled BSDF")
        painted.node_tree.links.new(texture.outputs["Color"], shader.inputs["Base Color"])
        data.materials.append(painted)

    table = bpy.data.objects.new("Illustrative park baduk table", data)
    bpy.context.collection.objects.link(table)
    table["provenance"] = "illustrative"
    table["placement"] = "unplaced"
    table.select_set(True)
    bpy.context.view_layer.objects.active = table
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", use_selection=True,
                              export_extras=True, export_animations=False)


if __name__ == "__main__":
    export_table(Path(OUT_DIR) / FILENAME)
