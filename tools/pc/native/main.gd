extends Node3D

const Pack = preload("res://pack.gd")
const Hud = preload("res://hud.gd")
const Simulation = preload("res://simulation.gd")
var simulation := Simulation.new()
var stone := preload("res://stone.gd").new()
var at_shore := false
var reflection := preload("res://reflection.gd").new()
var pack := Pack.new()
var hud := Hud.new()
var city := Node3D.new()
var studio := Node3D.new()
var camera := Camera3D.new()
var key := DirectionalLight3D.new()
var env := Environment.new()
var sky := ProceduralSkyMaterial.new()
var facade := ShaderMaterial.new()
var water := ShaderMaterial.new()
var road := ShaderMaterial.new()
var surface_color := StandardMaterial3D.new()
var soil := ShaderMaterial.new()
var samples: Array[Node3D] = []
var stage_tier := ""
var entrance_tier := ""
var entrance := false
var lamp := OmniLight3D.new()
var day := 0
var slot := 25
var alternate := false
var inspect := false
var auto_best := true
var playing := false
var elapsed := 0.0
var focus := Vector3.ZERO
var yaw := 0.0
var elevation := 0.0
var radius := 0.0
var loaded := false

func _ready() -> void:
	if not pack.load_data():
		_fail(pack.error)
		return
	var world := WorldEnvironment.new()
	env.sky = Sky.new()
	env.sky.sky_material = sky
	env.background_mode = Environment.BG_SKY
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_sky_contribution = 0.06
	env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	env.fog_enabled = true
	world.environment = env
	add_child(world)
	add_child(camera)
	add_child(key)
	key.shadow_enabled = true
	key.shadow_bias = 0.03
	key.shadow_normal_bias = 1.3
	camera.fov = 54
	facade.shader = preload("res://facade.gdshader")
	road.shader = preload("res://road.gdshader")
	water.shader = preload("res://water.gdshader")
	soil.shader = preload("res://soil.gdshader")
	surface_color.vertex_color_use_as_albedo = true
	surface_color.albedo_color = Color("#dededb")
	surface_color.roughness = 0.94
	surface_color.metallic_specular = 0.13
	add_child(city)
	add_child(studio)
	for entry in [pack.manifest.tile, pack.manifest.context]:
		var tile := pack.model(entry)
		if tile == null:
			_fail("Missing or invalid geometry")
			return
		city.add_child(tile)
		for node in tile.find_children("*", "MeshInstance3D", true, false):
			if node.name.begins_with("water"):
				node.material_override = water
			elif node.name == &"terrain":
				node.material_override = soil
			elif node.name.begins_with("road_"):
				node.material_override = road
			elif node.name.begins_with("wall_") or node.name.begins_with("glass_") or node.name.begins_with("shop_"):
				node.set_layer_mask_value(2, true)
				node.material_override = facade
			else:
				node.material_override = surface_color
	var banks := pack.model(pack.manifest.banks)
	if banks:
		city.add_child(banks)
		var bank_finish := surface_color.duplicate() as StandardMaterial3D
		bank_finish.cull_mode = BaseMaterial3D.CULL_DISABLED
		bank_finish.albedo_color = Color("#d1cabc")
		for node in banks.find_children("*", "MeshInstance3D", true, false):
			node.material_override = bank_finish
			node.visibility_range_end = 340.0
			node.set_layer_mask_value(2, true)
	if not pack.populate(city, surface_color):
		_fail(pack.error)
		return
	for id in [pack.manifest.light, pack.manifest.entrance]:
		for base_only in [true, false]:
			var model := pack.resolve(id, base_only)
			if not model:
				_fail(pack.error)
				return
			studio.add_child(model)
			if pack.selected[id] == "base":
				for node in model.find_children("*", "MeshInstance3D", true, false):
					node.material_override = surface_color
			samples.append(model)
	stage_tier = pack.selected[pack.manifest.light]
	entrance_tier = pack.selected[pack.manifest.entrance]
	var floor_mesh := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(450, 450)
	floor_mesh.mesh = plane
	var surface := StandardMaterial3D.new()
	surface.albedo_color = Color("#485b62")
	surface.roughness = 0.86
	surface.metallic_specular = 0.08
	floor_mesh.material_override = surface
	studio.add_child(floor_mesh)
	lamp.light_color = Color("#ffd491")
	lamp.omni_range = 1.5
	lamp.position = Vector3(0.0, 0.70, 0.14)
	lamp.light_energy = 0.17
	studio.add_child(lamp)
	city.add_child(stone)
	stone.prepare(pack.manifest.metadata.shore)
	add_child(reflection)
	reflection.setup(water, stone.shore.surface[64])
	hud.has_runtime = simulation.available()
	add_child(hud)
	hud.action.connect(_action)
	hud.scrub.connect(_scrub)
	loaded = true
	_reset()
	_refresh()
	if "--verify" in OS.get_cmdline_user_args():
		await _verify()

func _fail(message: String) -> void:
	push_error(message)
	get_tree().quit(1)

func _reset() -> void:
	if at_shore:
		stone.reset()
		_follow_throw()
		return
	camera.fov = 54
	if inspect and entrance:
		focus = Vector3(0, 2.65, 0)
		yaw = 0.34
		elevation = 0.12
		radius = 8.45
	elif inspect:
		focus = Vector3(0, 0.39, 0)
		yaw = 0.42
		elevation = 0.23
		radius = 1.29
	else:
		focus = Vector3(362, 32, 536)
		yaw = 0.51
		elevation = 0.46
		radius = 415.0
	_orbit()

func _orbit() -> void:
	elevation = clampf(elevation, 0.045, 1.54)
	radius = clampf(radius, 0.18, 17.0 if entrance else 4.0) if inspect else clampf(radius, 6.0, 1150.0)
	camera.near = 0.005 if inspect else 0.25
	camera.far = 460.0 if inspect else 14500.0
	camera.position = focus + radius * Vector3(sin(yaw) * cos(elevation), sin(elevation), cos(yaw) * cos(elevation))
	camera.look_at(focus, Vector3.UP)
	if not inspect:
		pack.update_lod(camera.position)

func _follow_throw() -> void:
	camera.near = 0.07
	camera.far = 14500
	camera.fov = 51
	camera.position = stone.eye
	camera.look_at(stone.target, Vector3.UP)
	reflection.follow(camera)
	pack.update_lod(camera.position)

func _light(hour: float, sun: Dictionary) -> void:
	var sky_at: Dictionary = sun.track[roundi(hour * 2.0)]
	var light := smoothstep(-6.0, 7.0, float(sky_at.sun.alt))
	var low := smoothstep(0.0, 1.0, 1.0 - absf(light - 0.6) * 2.5)
	var source: Dictionary = sky_at.sun if sky_at.sun.alt >= 0 else sky_at.moon
	var height := deg_to_rad(float(source.alt))
	var angle := PI - deg_to_rad(float(source.az))
	var lunar := float(sky_at.phase) * smoothstep(0.0, 12.0, float(sky_at.moon.alt))
	if inspect:
		angle = 0.51
		height = 0.64
	key.shadow_enabled = inspect or height > 0
	key.rotation = Vector3(-height, angle, 0)
	key.light_color = Color("#95b7e0").lerp(Color("#fff0d7"), light).lerp(Color("#ffb16c"), low)
	key.light_energy = lerpf(0.21 if inspect else 0.25 * lunar, 0.61, light)
	key.directional_shadow_max_distance = (22.0 if entrance else 6.0) if inspect else (105.0 if at_shore else 700.0)
	env.background_energy_multiplier = 0.73
	sky.sky_top_color = Color("#101932").lerp(Color("#6b9cc8"), light)
	sky.sky_horizon_color = Color("#2b435a").lerp(Color("#d8e5e6"), light).lerp(Color("#ffce9f"), low)
	sky.ground_horizon_color = sky.sky_horizon_color
	sky.ground_bottom_color = sky.sky_horizon_color
	env.ambient_light_color = Color("#7396c2").lerp(Color("#deedff"), light)
	env.ambient_light_energy = lerpf(0.18, 0.35, light)
	env.fog_light_color = sky.sky_horizon_color
	env.fog_density = (0.008 if entrance else 0.04) if inspect else lerpf(0.00098, 0.00031, light)
	env.fog_sky_affect = 0.3
	road.set_shader_parameter("night", 1.0 - light)
	facade.set_shader_parameter("night", 1.0 - light)
	water.set_shader_parameter("night", 1.0 - light)

func _refresh() -> void:
	var sequence: Dictionary = pack.replay[day]
	var sample: Dictionary = sequence.samples[slot]
	var result: Dictionary = sequence.alternativeEconomy if alternate else sample.economy
	city.visible = not inspect
	stone.visible = at_shore
	reflection.render_target_update_mode = SubViewport.UPDATE_ALWAYS if at_shore else SubViewport.UPDATE_DISABLED
	water.set_shader_parameter("mirrored", at_shore)
	studio.visible = inspect
	lamp.visible = not entrance
	for i in samples.size():
		samples[i].visible = i == (2 if entrance else 0) + int(auto_best)
	var current := entrance_tier if entrance else stage_tier
	_light(sample.kst.hour, sequence.sun)
	hud.update_view(day, slot, sequence, result, alternate, playing, inspect, auto_best, current if auto_best else "base", entrance, at_shore)
	if at_shore:
		hud.show_throw(stone, stone.power(Time.get_ticks_msec()))

func _scrub(value: int) -> void:
	slot = clampi(value, 0, 47)
	playing = false
	_refresh()

func _action(id: String) -> void:
	match id:
		"model", "city", "lab", "shore":
			hud.show_lab = id == "lab" and not hud.show_lab
			if inspect != (id == "model") or at_shore != (id == "shore"):
				inspect = id == "model"
				at_shore = id == "shore"
				stone.reset()
				_reset()
		"stone":
			if at_shore and not stone.press(Time.get_ticks_msec(), randi_range(0, 999999)) and not stone.waiting and stone.time < 0:
				hud.notify(hud.t("이 동작을 시작할 수 없습니다", "Action unavailable"))
		"replay":
			stone.replay()
		"other":
			entrance = not entrance
			_reset()
		"base", "detail":
			auto_best = id == "detail"
		"weekday", "holiday":
			if not hud.busy:
				day = int(id == "holiday")
				hud.day_offset = int(pack.replay[day].offset)
				hud.wage = int(pack.replay[day].wage)
		"earlier", "later":
			hud.day_offset += 1 if id == "later" else -1
		"less", "more":
			hud.wage += 500 if id == "more" else -500
		"next":
			hud.resident = (hud.resident + 1) % pack.replay[day].residents.size()
		"calculate":
			hud.busy = simulation.start(hud.day_offset, hud.wage)
			playing = false
			if not hud.busy:
				hud.notify(hud.t("로컬 계산기를 열 수 없습니다", "Local simulation unavailable"))
		"policy":
			alternate = not alternate
		"play":
			playing = not playing
			elapsed = 0.0
		"reset":
			_reset()
		"copy":
			DisplayServer.clipboard_set(pack.link_for(focus))
			hud.notify(hud.t("중심 위치의 웹 링크를 복사했습니다", "Web link to view centre copied"))
		"paste":
			var point = pack.read_link(DisplayServer.clipboard_get())
			if point == null:
				hud.notify(hud.t("번동 구역 안의 위치 링크를 붙여넣으세요", "Paste a location inside this Beon tile"))
			else:
				focus = point
				radius = 180.0
				elevation = 0.54
				_orbit()
				hud.notify(hud.t("공유한 지점으로 이동했습니다", "Moved to the shared point"))
		"lang":
			hud.english = not hud.english
			hud.build()
		"hide":
			hud.visible = not hud.visible
	_refresh()

func _process(dt: float) -> void:
	if not loaded:
		return
	if hud.busy and not simulation.thread.is_alive():
		_finish_simulation()
	if playing:
		elapsed += dt
		if elapsed >= 0.9:
			elapsed -= 0.9
			slot = (slot + 1) % 48
			_refresh()
	if stone.waiting and not stone.simulation.thread.is_alive():
		if not stone.resolve():
			hud.notify(hud.t("다시 시도해 주세요", "Try again"))
		if not at_shore:
			stone.reset()
	if at_shore:
		stone.animate(dt)
		_follow_throw()
		hud.show_throw(stone, stone.power(Time.get_ticks_msec()))
		return
	if inspect:
		return
	var delta := Vector3(int(Input.is_physical_key_pressed(KEY_D)) - int(Input.is_physical_key_pressed(KEY_A)),
		int(Input.is_physical_key_pressed(KEY_E)) - int(Input.is_physical_key_pressed(KEY_Q)),
		int(Input.is_physical_key_pressed(KEY_S)) - int(Input.is_physical_key_pressed(KEY_W)))
	if delta.length_squared() > 0:
		var speed := maxf(10.0, radius * 0.65) * (2.0 if Input.is_key_pressed(KEY_SHIFT) else 1.0)
		focus += delta.normalized().rotated(Vector3.UP, yaw) * dt * speed
		focus = focus.clamp(Vector3(0, 23, 0), Vector3(1000, 350, 1000))
		_orbit()

func _input(event: InputEvent) -> void:
	if not loaded or not event is InputEventKey or not event.pressed or event.echo:
		return
	match event.keycode:
		KEY_SPACE:
			if at_shore:
				get_viewport().set_input_as_handled()
				_action("stone")
		KEY_R: _action("reset")
		KEY_F1: _action("hide")
		KEY_ESCAPE:
			if not hud.visible:
				_action("hide")
			elif inspect or hud.show_lab or at_shore:
				_action("city")

func _unhandled_input(event: InputEvent) -> void:
	if not loaded or at_shore:
		return
	if event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_LEFT:
		yaw -= event.relative.x * 0.005
		elevation += event.relative.y * 0.004
		_orbit()
	if event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			radius *= 0.86
		if event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			radius /= 0.86
		_orbit()

func _finish_simulation() -> void:
	var result = simulation.finish()
	hud.busy = false
	if pack.valid_day(result) and result.offset == hud.day_offset and result.wage == hud.wage:
		if pack.replay.size() == 2:
			pack.replay.append(result)
		else:
			pack.replay[2] = result
		day = 2
		alternate = true
		hud.notify(hud.t("새로운 하루를 계산했습니다", "Day simulated locally"))
	else:
		hud.notify(hud.t("계산에 실패해 기존 결과를 유지합니다", "Simulation failed, keeping last results"))
	_refresh()

func _exit_tree() -> void:
	if simulation.thread != null:
		simulation.finish()

# Check the native UI without changing the user's language or writing a save.
func _check_hud() -> bool:
	var hangul := RegEx.create_from_string("[가-힣]")
	for node in hud.find_children("*", "Control", true, false):
		if not node.is_visible_in_tree() or node.is_queued_for_deletion():
			continue
		if node is Button or node is Label:
			if node.text.is_empty() and node != hud.toast:
				return false
			if hud.english and hangul.search(node.text) != null:
				return false
	var panels: Array[Rect2] = []
	for node in hud.get_children():
		if node is PanelContainer and node.visible and not node.is_queued_for_deletion():
			var rect: Rect2 = node.get_global_rect()
			if not get_viewport().get_visible_rect().grow(1.0).encloses(rect):
				return false
			for other in panels:
				if rect.intersects(other):
					return false
			panels.append(rect)
	return not panels.is_empty()

func _capture(key: String, pair := false) -> void:
	if not "--capture" in OS.get_cmdline_user_args() or DisplayServer.get_name() == "headless":
		return
	for second in ([false, true] if pair else [false]):
		if second:
			_action("lang")
		if at_shore:
			hud.show_throw(stone, 0.0)
		await RenderingServer.frame_post_draw
		if not _check_hud():
			_fail("Invalid HUD or language in " + key)
			return
		var name_on_disk := key + ("_en" if second else "")
		if get_viewport().get_texture().get_image().save_png("user://%s.png" % name_on_disk) != OK:
			_fail("Could not save " + name_on_disk)
			return
	if pair:
		_action("lang")

# Exercise the installed data and process boundary without editing a pack.
func _check_replay() -> bool:
	var changed: Dictionary = pack.replay[1].duplicate(true)
	if not pack.valid_day(changed):
		return false
	changed.offset += 1
	if pack.valid_day(changed):
		return false
	changed.offset -= 1
	var last: Dictionary = changed.samples[47]
	last.kst.hour = 24
	if pack.valid_day(changed):
		return false
	last.kst.hour = 23.5
	last.economy.unemployment = []
	if pack.valid_day(changed):
		return false
	last.economy.unemployment = pack.replay[1].samples[47].economy.unemployment
	changed.residents[0].activity[47] = null
	return not pack.valid_day(changed)

func _check_previous_throw() -> bool:
	var saved := stone.outcome
	var bad := saved.duplicate(true)
	bad.prev = stone.best
	bad.throws = stone.throws + 1
	bad.rec = false
	if not Pack.Replay.valid_throw(bad, stone.shore, stone.best, stone.throws):
		return false
	bad.points[2][0] = bad.points[1][0]
	if stone.accept_result(bad):
		return false
	bad.points[2][0] = saved.points[2][0]
	bad.points[1][2] += 1.0
	if stone.accept_result(bad):
		return false
	bad.points[1][2] = saved.points[1][2]
	bad.erase("best")
	return not stone.accept_result(bad) and is_same(saved, stone.outcome) \
			and stone.best == saved.best and stone.throws == saved.throws

func _verify() -> void:
	if not _check_replay():
		_fail("Invalid replay accepted or valid replay rejected")
		return
	var home := focus
	var link := pack.link_for(home)
	var point = pack.read_link(link)
	if point == null or Vector2(point.x - home.x, point.z - home.z).length() > 0.8 \
			or pack.read_link("?lat=0&lon=0") != null or pack.read_link("invalid") != null:
		_fail("Location round-trip")
		return
	if samples.size() != 4 or pack.layout.instances.is_empty() or pack.layout.trees.is_empty():
		_fail("Missing scene content")
		return
	if pack.levels.has(pack.manifest.entrance):
		var group: Dictionary = pack.levels[pack.manifest.entrance]
		var near: Vector3 = group.poses[0].origin
		for distance in [3, 65, 240]:
			pack.update_lod(near + Vector3.UP * distance)
			var expected := "base"
			if distance < 40 and group.batches.has("ultra"):
				expected = "ultra"
			elif distance < 110 and group.batches.has("detail"):
				expected = "detail"
			var total := 0
			for parts in group.batches.values():
				total += parts[0].multi.visible_instance_count
			if group.active[0] != expected or total != group.poses.size():
				_fail("Distance-dependent model fallback or placement count")
				return
			print("Verified ", total, " entrances, ", expected, " at ", distance, " m")
		pack.update_lod(camera.position)
	if "--require-simulation" in OS.get_cmdline_user_args() and not hud.has_runtime:
		_fail("Expected local simulation runtime")
		return
	if hud.has_runtime:
		_action("lab")
		_action("later")
		_action("less")
		_action("calculate")
		if not hud.busy:
			_fail("Simulation start")
			return
		_finish_simulation()
		if day != 2 or pack.replay[2].samples[25].kst.date != "2026-12-16" or pack.replay[2].alternativeEconomy.minWage != 11500:
			_fail("Local simulation result")
			return
		_action("weekday")
		_action("policy")
		_action("city")
		hud.toast.text = ""
		print("Verified local day and policy change")
		_action("shore")
		if not stone.press(0, 0) or stone.power(600) < 0.999 or not stone.press(600, 999999) or not stone.resolve():
			_fail("Local skip command")
			return
		stone.animate(1.4)
		_follow_throw()
		hud.show_throw(stone, 0.0)
		if stone.best != 12 or stone.throws != 1 or stone.visible_score != 2:
			_fail("Skip result and presentation")
			return
		await _capture("throw")
		if not _check_previous_throw():
			_fail("Damaged throw replaced last result")
			return
		_action("replay")
		stone.animate(9.0)
		_follow_throw()
		hud.show_throw(stone, 0.0)
		if stone.throws != 1 or stone.time >= 0 or stone.visible_score != 12:
			_fail("Repeated playback changed score")
			return
		await _capture("shore", true)
		_action("city")
		print("Verified web throw rule, 12 skips, replay kept 1 throw")
	for event in ["city", "holiday", "weekday", "lab", "next", "city", "policy", "night", "model", "base", "detail", "other", "base", "detail", "other", "lang", "city"]:
		if event == "night":
			_scrub(37)
		elif event == "model":
			_scrub(25)
			_action(event)
		else:
			_action(event)
		if event in ["weekday", "lab", "night", "base", "detail", "lang", "city"]:
			var shot: String = "english" if event == "city" and hud.english else event
			if inspect and entrance:
				shot = "entry_" + shot
			await _capture(shot, shot in ["city", "lab", "entry_detail", "detail"])
	if inspect or not hud.english or not alternate or not auto_best or day != 0 or slot != 25 \
			or not city.visible or studio.visible or not samples[1].visible:
		_fail("Native controls")
		return
	print("Verified ", pack.layout.instances.size(), " placements, ", pack.layout.trees.size(),
		" trees, ", stage_tier, " light, ", entrance_tier, " entrance, ", link)
	get_tree().quit()
