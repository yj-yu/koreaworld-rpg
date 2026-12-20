extends SubViewport

# Mirror only the opaque city at the practice site. Layer 2 excludes the
# water itself, particles, sky UI and submerged terrain.
var mirror := Camera3D.new()
var plane := 0.0

func setup(surface: ShaderMaterial, water_level: float) -> void:
	plane = water_level
	render_target_update_mode = SubViewport.UPDATE_DISABLED
	size = Vector2i(800, 500)
	mirror.cull_mask = 2
	mirror.near = 0.4
	mirror.far = 4600
	add_child(mirror)
	surface.set_shader_parameter("bank_view", get_texture())

func follow(view: Camera3D) -> void:
	var shape := view.get_viewport().get_visible_rect().size
	var width := clampi(roundi(500.0 * shape.x / shape.y), 500, 1600)
	if size.x != width:
		size = Vector2i(width, 500)
	mirror.fov = view.fov
	mirror.position = view.position
	mirror.position.y = 2.0 * plane - view.position.y
	var forward := -view.transform.basis.z
	forward.y *= -1.0
	mirror.look_at(mirror.position + forward, Vector3.UP)
