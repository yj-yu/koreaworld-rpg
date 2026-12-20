extends Node3D

# Presentation of a throw computed by the web game's skip-core.js.
# Only interpolate the flight and splash. The renderer awards no points.
var shore: Dictionary
var outcome := {}
var wind := -1
var waiting := false
var best := 0
var throws := 0
var time := -1.0
var visible_score := 0
var origin: Vector3
var direction: Vector3
var side: Vector3
var eye: Vector3
var target: Vector3
var pebble := MeshInstance3D.new()
var circles: Array[MeshInstance3D] = []
var spray := MultiMesh.new()
var simulation := preload("res://simulation.gd").new()

func prepare(profile: Dictionary) -> void:
	shore = profile
	origin = _vec(profile.origin)
	direction = _vec(profile.direction)
	side = direction.cross(Vector3.UP)
	var shape := SphereMesh.new()
	shape.radius = 0.062
	shape.height = 0.055
	shape.radial_segments = 14
	shape.rings = 6
	var material := StandardMaterial3D.new()
	material.albedo_color = Color("#635747")
	material.roughness = 0.7
	shape.material = material
	pebble.mesh = shape
	add_child(pebble)
	var mist := StandardMaterial3D.new()
	mist.albedo_color = Color("#c6eef2")
	mist.emission_enabled = true
	mist.emission = Color("#77b4bd")
	mist.emission_energy_multiplier = 0.34
	var bead := SphereMesh.new()
	bead.radius = 0.016
	bead.height = 0.048
	bead.radial_segments = 6
	bead.rings = 3
	bead.material = mist
	spray.transform_format = MultiMesh.TRANSFORM_3D
	spray.mesh = bead
	spray.instance_count = (int(shore.maximum) + 1) * 16
	var particles := MultiMeshInstance3D.new()
	particles.multimesh = spray
	particles.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(particles)
	var ring := TorusMesh.new()
	ring.inner_radius = 0.943
	ring.outer_radius = 1.0
	ring.rings = 48
	ring.ring_segments = 6
	var foam := mist.duplicate() as StandardMaterial3D
	foam.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	foam.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	ring.material = foam
	for i in int(shore.maximum) + 1:
		var circle := MeshInstance3D.new()
		circle.mesh = ring
		circle.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		circles.append(circle)
		add_child(circle)
	reset()

static func _vec(a: Array, start := 0) -> Vector3:
	return Vector3(a[start], a[start + 1], a[start + 2])

func reset() -> void:
	wind = -1
	time = -1
	pebble.visible = false
	spray.visible_instance_count = 0
	for circle in circles:
		circle.visible = false
	eye = origin - direction * 3.4 + side * 1.4 + Vector3.UP * 2.65
	target = origin + direction * 11.0 + Vector3.UP * 0.4

func power(now: int) -> float:
	if wind < 0:
		return 0
	var elapsed := (now - wind) * 0.001
	if elapsed > shore.limit:
		wind = -1
		return 0
	return 1.0 - absf(2.0 * fposmod(elapsed / shore.period, 1.0) - 1.0)

func press(now: int, roll: int) -> bool:
	if waiting or time >= 0:
		return false
	if wind < 0 or now - wind > shore.limit * 1000:
		wind = now
		return true
	waiting = simulation.start_throw(now - wind, roll, best, throws)
	wind = -1
	return waiting

func resolve() -> bool:
	var data = simulation.finish()
	waiting = false
	if not data is Dictionary or data.get("place") != shore.place or not data.get("points") is Array \
			or data.n < 0 or data.n > shore.maximum or data.points.size() != data.n + 2 \
			or data.throws != throws + 1 or data.prev != best:
		return false
	outcome = data
	best = int(data.best)
	throws = int(data.throws)
	replay()
	return true

func replay() -> void:
	if not outcome.is_empty() and not waiting:
		reset()
		time = 0
		visible_score = 0

func animate(delta: float) -> void:
	if time < 0:
		return
	# Slight slow motion keeps the diminishing bounces legible.
	time += delta * 0.68
	var points: Array = outcome.points
	var end: float = points.back()[0]
	var step := 1
	while step < points.size() - 1 and time > points[step][0]:
		step += 1
	var a: Array = points[step - 1]
	var b: Array = points[step]
	var dt: float = b[0] - a[0]
	var u := clampf((time - a[0]) / dt, 0, 1)
	var pos := _vec(a, 1).lerp(_vec(b, 1), u)
	pos.y += 0.5 * outcome.gravity * dt * dt * u * (1.0 - u)
	pebble.visible = time < end
	pebble.position = pos
	pebble.rotation = Vector3(0.18, time * 36, 0.16)
	visible_score = mini(int(outcome.n), step - 1)
	var drops := 0
	for i in range(1, points.size()):
		var age: float = time - points[i][0]
		var ring := circles[i - 1]
		ring.visible = age >= 0 and age < 1.15
		if not ring.visible:
			continue
		var contact := _vec(points[i], 1)
		var radius := 0.08 + 0.91 * sqrt(age)
		ring.position = contact + Vector3.UP * 0.02
		ring.scale = Vector3(radius, 0.27, radius)
		ring.transparency = clampf(age / 1.15, 0.0, 1.0)
		if age >= 0.57:
			continue
		for j in 16:
			var velocity := Vector3(cos(2.4 * j), 0, sin(2.4 * j)) * (0.4 + 0.23 * (j % 5))
			velocity += direction * 1.1 + Vector3.UP * (1.3 + 0.26 * (j % 7))
			var p: Vector3 = contact + velocity * age - Vector3.UP * (0.5 * outcome.gravity * age * age)
			if p.y >= contact.y:
				spray.set_instance_transform(drops, Transform3D(Basis.IDENTITY, p))
				drops += 1
	spray.visible_instance_count = drops
	var blend := smoothstep(0.0, 0.6, time) * (1.0 - smoothstep(end + 0.55, end + 1.65, time))
	eye = (origin - direction * 3.4 + side * 1.4 + Vector3.UP * 2.65).lerp(
		pos - direction * 7.4 + side * 4.1 + Vector3.UP * 3.46, blend)
	target = (origin + direction * 11.0 + Vector3.UP * 0.4).lerp(pos + direction * 0.09, blend)
	if time >= end + 1.65:
		reset()

func _exit_tree() -> void:
	if simulation.thread != null:
		simulation.finish()
