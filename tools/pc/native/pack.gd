extends RefCounted

# The installed data folder is separate from the executable. Only read
# explicitly catalogued files inside it, with the expected byte digest.
var folder := preload("res://paths.gd").install_root().path_join("data")
var manifest: Dictionary
var replay: Array
var layout: Dictionary
var selected := {}
var error := ""
var levels := {}
var last_eye := Vector3.INF

func load_data() -> bool:
	var config = JSON.parse_string(FileAccess.get_file_as_string(folder.path_join("scene.json")))
	if not config is Dictionary or config.get("schema") != 1 or config.get("world") != "seoulworld-rpg":
		error = "Expected a staged KO-OP scene"
		return false
	manifest = config
	var days = JSON.parse_string(bytes(config.replay).get_string_from_utf8())
	var rows = JSON.parse_string(bytes(config.props).get_string_from_utf8())
	if not days is Array or days.size() != 2 or not rows is Dictionary or rows.get("schema") != 1 \
			or rows.get("world") != config.world or rows.tile != config.metadata.tile \
			or rows.anchorMetres != config.metadata.anchor or rows.units != "cm" \
			or rows.axes != ["north", "east", "up"] or rows.yawUnits != "degrees":
		error = "Invalid layout or replay"
		return false
	for day in days:
		if not valid_day(day):
			error = "Unsupported day or snapshot"
			return false
	replay = days
	layout = rows
	return true

func valid_day(day: Variant) -> bool:
	if not day is Dictionary or not day.get("samples") is Array or day.samples.size() != 48 \
			or not day.get("residents") is Array or day.residents.is_empty() \
			or not day.has_all(["sun", "offset", "wage", "alternativeEconomy"]):
		return false
	if not day.sun.get("track") is Array or day.sun.track.size() != 48:
		return false
	for sky in day.sun.track:
		if not sky is Dictionary or not sky.has_all(["sun", "moon", "phase"]):
			return false
		for body in [sky.sun, sky.moon]:
			if not body is Dictionary or not body.has_all(["az", "alt"]):
				return false
	for resident in day.residents:
		if resident.activity.size() != 48:
			return false
	for frame in day.samples:
		if frame.schema != 1 or frame.world != manifest.world:
			return false
	return true

func bytes(entry: Dictionary) -> PackedByteArray:
	var path: String = entry.path
	if path.is_absolute_path() or path.simplify_path() != path or ".." in path or ":" in path:
		return PackedByteArray()
	var file := folder.path_join(path)
	if not FileAccess.file_exists(file) or FileAccess.get_sha256(file) != entry.sha256:
		return PackedByteArray()
	return FileAccess.get_file_as_bytes(file)

func model(entry: Dictionary) -> Node3D:
	var raw := bytes(entry)
	if raw.is_empty():
		return null
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	if doc.append_from_buffer(raw, "", state) != OK:
		return null
	return doc.generate_scene(state)

func resolve(id: String, base_only := false) -> Node3D:
	var variants: Dictionary = manifest.assets.get(id, {})
	for tier in manifest.tiers:
		if not variants.has(tier) or (base_only and tier != "base"):
			continue
		var node := model(variants[tier])
		if node != null:
			selected[id] = tier
			return node
	error = "No valid model for " + id
	return null

# PC local centimetres (+north,+east,+up) to Godot metres (+east,+up,+south).
static func transform_of(row: Dictionary) -> Transform3D:
	var p: Array = row.location
	var s: Array = row.scale
	var rotation := Basis(Vector3.UP, -deg_to_rad(row.yaw))
	return Transform3D(rotation * Basis.from_scale(Vector3(s[1], s[2], s[0])),
		Vector3(p[1], p[2], -p[0]) * 0.01)

func populate(parent: Node3D, vertex_color: Material) -> bool:
	var groups := {}
	for row in layout.instances + layout.trees:
		if not groups.has(row.asset):
			groups[row.asset] = []
		groups[row.asset].append(transform_of(row))
	for id in groups:
		var batches := {}
		for tier in manifest.tiers:
			if not manifest.assets[id].has(tier):
				continue
			var root := model(manifest.assets[id][tier])
			if root == null:
				continue
			var parts := []
			_batch(root, parent, Transform3D.IDENTITY, groups[id], vertex_color if tier == "base" else null, parts)
			root.free()
			if not parts.is_empty():
				batches[tier] = parts
		if not batches.has("base"):
			error = "Missing required model " + id
			return false
		if batches.size() > 1:
			levels[id] = {"poses": groups[id], "batches": batches, "active": []}
		else:
			_fill(batches.base, groups[id])
	return true

func _batch(node: Node3D, parent: Node3D, base: Transform3D, poses: Array,
		vertex_color: Material, parts: Array) -> void:
	var local := base * node.transform
	if node is MeshInstance3D:
		var multi := MultiMesh.new()
		multi.transform_format = MultiMesh.TRANSFORM_3D
		multi.mesh = node.mesh
		multi.instance_count = poses.size()
		multi.visible_instance_count = 0
		var batch := MultiMeshInstance3D.new()
		batch.multimesh = multi
		batch.set_layer_mask_value(2, true)
		if vertex_color and multi.mesh.get_surface_count() == 1 and multi.mesh.surface_get_format(0) & Mesh.ARRAY_FORMAT_COLOR:
			var mat := multi.mesh.surface_get_material(0)
			if not mat or (mat is StandardMaterial3D and not mat.albedo_texture):
				batch.material_override = vertex_color
		parent.add_child(batch)
		parts.append({"multi": multi, "local": local})
	for child in node.get_children():
		if child is Node3D:
			_batch(child, parent, local, poses, vertex_color, parts)

func _fill(parts: Array, poses: Array) -> void:
	for part in parts:
		var multi: MultiMesh = part.multi
		for i in poses.size():
			multi.set_instance_transform(i, poses[i] * part.local)
		multi.visible_instance_count = poses.size()

# Reuse buffers, only redistribute upgraded props after camera travel.
# A little hysteresis avoids flicker when the camera rests near a boundary.
func update_lod(eye: Vector3) -> void:
	if eye.distance_squared_to(last_eye) < 9:
		return
	last_eye = eye
	for group in levels.values():
		var next := []
		var poses := {"base": [], "detail": [], "ultra": []}
		for i in group.poses.size():
			var pose: Transform3D = group.poses[i]
			var previous: String = group.active[i] if group.active.size() > i else "base"
			var distance := eye.distance_to(pose.origin)
			var tier := "base"
			if group.batches.has("ultra") and distance < (47.0 if previous == "ultra" else 40.0):
				tier = "ultra"
			elif group.batches.has("detail") and distance < (120.0 if previous != "base" else 110.0):
				tier = "detail"
			poses[tier].append(pose)
			next.append(tier)
		if next != group.active:
			for tier in group.batches:
				_fill(group.batches[tier], poses[tier])
			group.active = next

# Copy and paste coordinates only. Never open links or run clipboard contents.
func link_for(point: Vector3) -> String:
	var o: Dictionary = manifest.metadata.origin
	var a: Array = manifest.metadata.anchor
	return "%s?lat=%.5f&lon=%.5f" % [manifest.share,
		o.lat - (a[2] + point.z) / o.kz, o.lon + (a[0] + point.x) / o.kx]

func read_link(text: String) -> Variant:
	var values := {}
	for part in text.strip_edges().split("?", true, 1)[-1].split("#", true, 1)[0].split("&"):
		var pair := part.split("=", true, 1)
		if pair.size() == 2 and pair[0] in ["lat", "lon"] and pair[1].is_valid_float():
			values[pair[0]] = pair[1].to_float()
	if not values.has_all(["lat", "lon"]):
		return null
	var o: Dictionary = manifest.metadata.origin
	var a: Array = manifest.metadata.anchor
	var x: float = (values.lon - o.lon) * o.kx - a[0]
	var z: float = (o.lat - values.lat) * o.kz - a[2]
	if x >= -0.6 and x <= 1000.6 and z >= -0.6 and z <= 1000.6:
		return Vector3(clampf(x, 0, 1000), 30.0, clampf(z, 0, 1000))
	return null
