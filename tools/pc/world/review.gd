# Independent check of the actual converted UE inputs. Uses the preview's
# materials for inspection. It does not measure or imitate Unreal rendering.
extends SceneTree

const SURFACES = ["soil", "water", "road", "facade", "facade", "facade", "", ""]
var base_path: String
var samples: Dictionary
var assets := {}
var displays := {}
var paints := {}
var tex := {}
var lamps: Array[WeakRef] = []
var street_heads: Array = []
var count := 0

func _initialize() -> void:
	run.call_deferred()

# UE north,east,up to preview east,up,south
func point(v, i: int) -> Vector3:
	return Vector3(v[i+1],v[i+2],-v[i])

# A worker may decode the packed arrays. Upload the actual meshes on the scene thread.
static func mesh_arrays(data: PackedByteArray, start: int, size_bytes: int) -> Array:
	var nv := data.decode_u32(start+4)
	var ni := data.decode_u32(start+8)
	assert(data.slice(start,start+4).get_string_from_ascii() == "KWM1")
	assert(nv > 0 and ni > 0 and ni % 3 == 0 and data.decode_u32(start+12) == 14)
	assert(size_bytes == 16+nv*56+ni*4)
	var first := start+16
	var floats := data.slice(first, first+nv*56).to_float32_array()
	var indices := data.slice(first+nv*56, start+size_bytes).to_int32_array()
	var vertices := PackedVector3Array()
	var normals := PackedVector3Array()
	var u0 := PackedVector2Array()
	var u1 := PackedVector2Array()
	var colors := PackedColorArray()
	vertices.resize(nv)
	normals.resize(nv)
	colors.resize(nv)
	u0.resize(nv)
	u1.resize(nv)
	for i in nv:
		var a := i*14
		vertices[i] = Vector3(floats[a+1],floats[a+2],-floats[a])*0.01
		var n := Vector3(floats[a+4],floats[a+5],-floats[a+3])
		normals[i] = n.normalized() if n.length_squared() > 0.0001 else Vector3.UP
		u0[i] = Vector2(floats[a+6],floats[a+7])
		u1[i] = Vector2(floats[a+8],floats[a+9])
		colors[i] = Color(floats[a+10],floats[a+11],floats[a+12],floats[a+13])
	for i in range(0,ni,3):
		var b := indices[i+1]
		indices[i+1] = indices[i+2]
		indices[i+2] = b
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = vertices
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_TEX_UV] = u0
	arrays[Mesh.ARRAY_TEX_UV2] = u1
	arrays[Mesh.ARRAY_COLOR] = colors
	arrays[Mesh.ARRAY_INDEX] = indices
	return arrays

func upload(arrays: Array) -> ArrayMesh:
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	count += arrays[Mesh.ARRAY_INDEX].size() / 3
	return mesh

func load_mesh(data: PackedByteArray, start: int, size_bytes: int) -> ArrayMesh:
	var arrays := mesh_arrays(data,start,size_bytes)
	# KWM stores the linear glTF vertex tint. Compatibility shades colours
	# in sRGB. Leave the UV and mask channels in packed terrain untouched.
	if RenderingServer.get_current_rendering_method()=="gl_compatibility":
		var colors: PackedColorArray = arrays[Mesh.ARRAY_COLOR]
		for i in colors.size(): colors[i]=colors[i].linear_to_srgb()
		arrays[Mesh.ARRAY_COLOR]=colors
	return upload(arrays)

# Match editor-input.mjs. The packed wrapper is only for staged files.
# Region surfaces are still unwrapped KWM1 records inside a KWR packet.
static func editor_input(data: PackedByteArray, kind: String) -> PackedByteArray:
	if kind != "KWM1" and kind != "KWT1": return PackedByteArray()
	if data.size() <= 16: return PackedByteArray()
	var tag := data.slice(0,4).get_string_from_ascii()
	if tag == kind: return data
	if tag != "KZP1" or data.slice(4,8).get_string_from_ascii() != kind: return PackedByteArray()
	var length := data.decode_u32(8)
	if length < 65536 or length > 256*1024*1024+24 or data.size()*10 > length*9 or data.decode_u32(12) != data.size()-16:
		return PackedByteArray()
	var raw := data.slice(16).decompress(length, FileAccess.COMPRESSION_DEFLATE)
	if raw.size() != length or raw.slice(0,4).get_string_from_ascii() != kind: return PackedByteArray()
	return raw

func read_editor(path: String, kind: String) -> PackedByteArray:
	var data := editor_input(FileAccess.get_file_as_bytes(path),kind)
	if data.is_empty():
		printerr("Invalid ",kind," editor input ",path)
		quit(1)
	return data

func texture(row: Dictionary) -> Texture2D:
	if tex.has(row.name): return tex[row.name]
	var raw := read_editor(base_path+"/Textures/"+row.name+".kwt","KWT1")
	if raw.is_empty(): return null
	var width := raw.decode_u32(4)
	var height := raw.decode_u32(8)
	var normal := raw.decode_u32(12) == 2
	var coverage := raw.decode_u32(12) == 3
	assert(raw.slice(0,4).get_string_from_ascii() == "KWT1" and raw.size() == 24+width*height*(1 if coverage else 4))
	if coverage:
		# White + alpha for a studio view of an individual street mesh.
		var mask := PackedByteArray()
		mask.resize(width*height*2)
		mask.fill(255)
		for p in range(width*height):
			mask[2*p+1] = raw[24+p]
		var ink := Image.create_from_data(width,height,false,Image.FORMAT_LA8,mask)
		ink.generate_mipmaps()
		tex[row.name] = ImageTexture.create_from_image(ink)
		return tex[row.name]
	var bytes := raw.slice(24)
	for i in range(0,bytes.size(),4):
		var r := bytes[i]
		bytes[i] = bytes[i+2]
		bytes[i+2] = r
		if normal: bytes[i+1] = 255 - bytes[i+1]
	var image := Image.create_from_data(width,height,false,Image.FORMAT_RGBA8,bytes)
	image.generate_mipmaps(normal)
	tex[row.name] = ImageTexture.create_from_image(image)
	return tex[row.name]

func colour(part: Dictionary = {}) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.albedo_color = Color("#dededb")
	mat.roughness = part.get("roughness",.81)
	mat.metallic = part.get("metal",0)
	mat.metallic_specular = part.get("specular",.4)
	if part.get("twoSided",false): mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	var textures: Dictionary = part.get("maps",{})
	if textures.has("albedo"): mat.albedo_texture = texture(textures.albedo)
	if textures.has("normal"):
		mat.normal_enabled = true
		mat.normal_texture = texture(textures.normal)
		mat.normal_scale = part.get("normalScale",1.0)
	if textures.has("orm"):
		mat.roughness_texture = texture(textures.orm)
		mat.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_GREEN
		mat.metallic_texture = mat.roughness_texture
		mat.metallic_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_BLUE
	if textures.has("ao"):
		mat.ao_enabled = true
		mat.ao_texture = texture(textures.ao)
		mat.ao_on_uv2 = textures.ao.uv == 1
	if part.has("emission"):
		var e: Array = part.emission
		if e.max() > 0:
			mat.emission_enabled = true
			mat.emission = Color(e[0],e[1],e[2]).linear_to_srgb()
			if textures.has("glow"):
				mat.emission_operator = BaseMaterial3D.EMISSION_OP_MULTIPLY
				mat.emission_texture = texture(textures.glow)
			if not part.get("powered",false): lamps.append(weakref(mat))
	var alpha: String = part.get("alpha","")
	if alpha == "Blend":
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	elif alpha.begins_with("Mask"):
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
		mat.alpha_scissor_threshold = float(alpha.substr(4)) / 1000000.0
	return mat

static func region_arrays(bytes: PackedByteArray) -> Array:
	var rows := []
	assert(bytes.slice(0,4).get_string_from_ascii() == "KWR1")
	var offset := 16
	for i in bytes.decode_u32(12):
		var surface: String = SURFACES[bytes.decode_u32(offset)]
		var length := bytes.decode_u32(offset+4)
		offset += 8
		rows.append([surface,mesh_arrays(bytes, offset, length)])
		offset += length
	assert(offset == bytes.size())
	return rows

func put_surface(stage: Node3D, row: Array) -> MeshInstance3D:
	var value := MeshInstance3D.new()
	value.mesh = upload(row[1])
	value.material_override = paints[row[0]]
	stage.add_child(value)
	return value

func add_region(stage: Node3D, bytes: PackedByteArray) -> void:
	for row in region_arrays(bytes):
		put_surface(stage,row)

func instance_group(stage: Node3D, _id: String, _index: int, part: Dictionary) -> MultiMeshInstance3D:
	var bytes := read_editor(base_path+"/Meshes/"+part.name+".kwm","KWM1")
	if bytes.is_empty(): return null
	var multi := MultiMesh.new()
	multi.transform_format = MultiMesh.TRANSFORM_3D
	multi.mesh = load_mesh(bytes, 0, bytes.size())
	if part.get("maps",{}).has("normal"):
		var tool := SurfaceTool.new()
		tool.create_from(multi.mesh,0)
		tool.generate_tangents()
		multi.mesh = tool.commit()
	var node := MultiMeshInstance3D.new()
	node.multimesh = multi
	node.material_override = colour(part)
	if part.get("han",false) and part.sourceNode == "han-water":
		node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	stage.add_child(node)
	return node

func batch(stage: Node3D, placements: Dictionary, wheels: Dictionary = {}, thrust := 0.0, elapsed := 0.0) -> void:
	for id in placements:
		if not assets.has(id):
			printerr("Missing model ",id)
			quit(1)
			return
		var variant: Dictionary = assets[id]
		for index in variant.parts.size():
			var part: Dictionary = variant.parts[index]
			var node := instance_group(stage,id,index,part)
			if not node: return
			var multi := node.multimesh
			var transforms: Array = placements[id]
			if multi.instance_count != transforms.size(): multi.instance_count = transforms.size()
			for i in transforms.size():
				var pose: Transform3D = transforms[i]
				if part.has("wheel") and wheels.has(id):
					var joint: Dictionary = part.wheel
					var pivot := point(joint.pivot,0)*.01
					var angles: Vector2 = wheels[id][i]
					var a := Basis(Vector3.UP,angles.x if joint.steer else 0.0)
					var b := Basis(Vector3.RIGHT,angles.y if joint.spin else 0.0)
					pose = pose * Transform3D(a*b,pivot-a*b*pivot)
				if part.has("flight"):
					var joint: Dictionary = part.flight
					var pivot := point(joint.pivot,0)*.01
					var motion := Basis.IDENTITY
					if joint.kind == "jet":
						var size := .71+.29*thrust if thrust > .02 else 0.0001
						var length := (.25+1.3*thrust if thrust > .02 else 0.0001)*(.9+.1*sin(elapsed*40+pivot.x*50))
						motion = Basis.from_scale(Vector3(size,length/.64,size))
					pose = pose * Transform3D(motion,pivot-motion*pivot)
				multi.set_instance_transform(i,pose)

func dress(stage: Node3D, layout: Dictionary, cell: Vector2i) -> void:
	street_heads = layout.get("lights",[])
	batch(stage,arrange(layout,cell))

func arrange(layout: Dictionary, cell: Vector2i) -> Dictionary:
	var placements := {}
	for item in layout.instances:
		if not placements.has(item.asset): placements[item.asset] = []
		var rotation := Basis(Vector3.UP,deg_to_rad(-item.yaw))
		var s := abs_scale(item.scale)
		placements[item.asset].append(Transform3D(rotation.scaled_local(s),point(item.location,0)*0.01))
	# Displays belong to the world manifest. Only join this cell, even
	# when the same review loads a neighbour or returns to a previous tile.
	for id in displays.get(cell,{}):
		placements[id] = [displays[cell][id]]
	return placements

func abs_scale(v: Array) -> Vector3:
	return Vector3(v[1],v[2],v[0])

func vector(bytes: PackedByteArray, offset: int) -> Vector3:
	return Vector3(bytes.decode_float(offset+4),bytes.decode_float(offset+8),-bytes.decode_float(offset))

func sees_actor(_position: Vector3) -> bool:
	return true

func bodies(stage: Node3D, bytes: PackedByteArray) -> void:
	var placements := {}
	var wheels := {}
	var driver := bytes.decode_u32(20) == 2
	var who := bytes.slice(128,160).get_string_from_ascii()
	if who != "":
		var id := ("fleet/" if driver else "crowd/")+who
		var angle := deg_to_rad(-bytes.decode_float(44))
		var rotation := Basis.from_euler(Vector3(deg_to_rad(bytes.decode_float(160)),angle,deg_to_rad(bytes.decode_float(164))))
		if driver: rotation = rotation * Basis(Vector3.UP,PI)
		placements[id] = [Transform3D(rotation.scaled(Vector3.ONE*bytes.decode_float(212)),vector(bytes,32)*.01)]
		if driver and bytes.decode_u32(204):
			wheels[id] = [Vector2(bytes.decode_float(192),bytes.decode_float(196))]
	for i in bytes.decode_u32(24):
		var at := 224+i*84
		var position:=vector(bytes,at+8)*.01
		if not sees_actor(position): continue
		var prefix := "crowd/" if bytes.decode_u32(at+4) == 1 else "traffic/"
		var key := prefix + bytes.slice(at+32,at+64).get_string_from_ascii()
		if not placements.has(key): placements[key] = []
		var facing := Basis.from_euler(Vector3(deg_to_rad(bytes.decode_float(at+64)),
			deg_to_rad(-bytes.decode_float(at+20)),deg_to_rad(bytes.decode_float(at+68))))
		if prefix == "traffic/":
			if not wheels.has(key): wheels[key] = []
			wheels[key].append(Vector2(bytes.decode_float(at+76),bytes.decode_float(at+72)))
		placements[key].append(Transform3D(facing.scaled(Vector3.ONE*bytes.decode_float(at+28)),position))
	batch(stage,placements,wheels,bytes.decode_float(208),float(bytes.decode_u32(28))/60.0)

func dim_lamps(strength: float) -> void:
	for i in range(lamps.size()-1,-1,-1):
		var lamp: StandardMaterial3D = lamps[i].get_ref()
		if lamp: lamp.emission_energy_multiplier = strength
		else: lamps.remove_at(i)

func light_scene(stage: Node3D, frame: PackedByteArray) -> void:
	var sky := ProceduralSkyMaterial.new()
	var env := Environment.new()
	var world := WorldEnvironment.new()
	var key := DirectionalLight3D.new()
	env.sky = Sky.new()
	env.sky.sky_material = sky
	env.background_mode = Environment.BG_SKY
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	env.fog_enabled = true
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	world.environment = env
	stage.add_child(world)
	stage.add_child(key)
	var sun := frame.decode_float(92)
	var light := smoothstep(-6.0, 7.0, sun)
	var low := smoothstep(0.0, 1.0, 1.0 - absf(light - 0.66) * 2.5)
	var elevation := sun if sun >= 0 else frame.decode_float(168)
	var az := frame.decode_float(96 if sun >= 0 else 172)
	var lunar := frame.decode_float(176) * smoothstep(0.0, 12.0, frame.decode_float(168))
	key.shadow_enabled = elevation > 0
	key.shadow_bias = 0.03
	key.shadow_normal_bias = 1.3
	key.rotation = Vector3(-deg_to_rad(elevation),PI-deg_to_rad(az),0)
	key.light_color = Color("#95b7e0").lerp(Color("#fff0d7"), light).lerp(Color("#ffb16c"), low)
	key.light_energy = lerpf(0.25*lunar, 0.59, light)
	key.directional_shadow_max_distance = 640
	env.background_energy_multiplier = 0.82
	sky.sky_top_color = Color("#101932").lerp(Color("#6299cc"), light)
	sky.sky_horizon_color = Color("#2b435a").lerp(Color("#d8e5e6"),light).lerp(Color("#ffce9f"),low)
	sky.ground_horizon_color = sky.sky_horizon_color
	sky.ground_bottom_color = sky.sky_horizon_color
	env.ambient_light_color = Color("#a1bada").lerp(Color("#deedff"),light)
	env.ambient_light_energy = lerpf(0.55, 0.44, light)
	env.fog_light_color = sky.sky_horizon_color
	env.fog_density = lerpf(0.00098, 0.00043, light)
	env.fog_sky_affect = 0.3
	for shader in ["facade","road","water"]:
		paints[shader].set_shader_parameter("night",1.0-light)
	dim_lamps(lerpf(1.0,.12,light))
	if frame.decode_u32(124) == 0 and light < 1.0:
		var eye := vector(frame,48)*.01
		var nearby := street_heads.duplicate()
		nearby.sort_custom(func(a,b): return (point(a,0)*.01).distance_squared_to(eye)<(point(b,0)*.01).distance_squared_to(eye))
		# Compatibility only supports eight spot lights per draw call. Check
		# the nearest real anchors. The UE view has its own distance control.
		for source in nearby.slice(0,8):
			var pos := point(source,0)*.01
			if eye.distance_to(pos) > 120: break
			var alley: bool = source[3] == 1
			var street := SpotLight3D.new()
			street.position = pos
			street.rotation.x = -PI/2
			street.spot_angle = 64
			street.spot_angle_attenuation = .65
			street.spot_range = 15 if alley else 26
			street.light_color = Color("#ffcc98" if alley else "#ffe3bb")
			street.light_energy = (20 if alley else 49)*(1.0-light)
			street.shadow_enabled = eye.distance_to(pos)<32
			stage.add_child(street)
	if frame.decode_u32(124) != 0:
		var room := 224+frame.decode_u32(24)*84
		var ambient := frame.decode_float(room+8)
		key.light_energy = ambient*.5
		key.shadow_enabled = false
		env.fog_enabled = false
		env.ambient_light_energy = ambient
		for i in frame.decode_u32(room+4):
			var at := room+16+i*32
			var bulb := OmniLight3D.new()
			bulb.position = vector(frame,at)*.01
			bulb.light_color = Color(frame.decode_float(at+12),frame.decode_float(at+16),frame.decode_float(at+20))
			bulb.omni_range = frame.decode_float(at+28)*.01
			# Approximate preview renderer energy from the recorded candela.
			bulb.light_energy = frame.decode_float(at+24)*.095
			stage.add_child(bulb)

# Controlled inspection of actor geometry. Both tiers share the same lens,
# bounds, sunlight and exposure. Only render an existing packet or a rest pose.
func studio(document: Dictionary, dest: String, ids: Array, close_up: bool, reverse: bool) -> void:
	var studio_root := Node3D.new()
	root.add_child(studio_root)
	var floor_mesh := PlaneMesh.new()
	floor_mesh.size = Vector2(300,300)
	var ground := MeshInstance3D.new()
	ground.mesh = floor_mesh
	var paint := StandardMaterial3D.new()
	paint.albedo_color = Color("#424a54")
	paint.metallic = 0.04
	paint.roughness = 0.68
	ground.material_override = paint
	studio_root.add_child(ground)
	var environment := Environment.new()
	environment.background_mode = Environment.BG_SKY
	var background := ProceduralSkyMaterial.new()
	background.sky_top_color = Color("#547296")
	background.sky_horizon_color = Color("#98a5b4")
	background.ground_horizon_color = background.sky_horizon_color
	background.ground_bottom_color = Color("#656c72")
	environment.sky = Sky.new()
	environment.sky.sky_material = background
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	environment.ambient_light_energy = .45
	environment.tonemap_mode = Environment.TONE_MAPPER_ACES
	var world := WorldEnvironment.new()
	world.environment = environment
	studio_root.add_child(world)
	var key := DirectionalLight3D.new()
	key.rotation_degrees = Vector3(-47,42,0)
	key.light_energy = .68
	key.light_color = Color("#ffefde")
	key.shadow_enabled = true
	key.shadow_bias = 0.006
	key.shadow_normal_bias = 0.7
	key.directional_shadow_max_distance = 26
	studio_root.add_child(key)
	var fill := DirectionalLight3D.new()
	fill.light_color = Color("#b2d7ff")
	fill.light_energy = .25
	fill.rotation_degrees = Vector3(-35,-125,0)
	studio_root.add_child(fill)
	var lens := Camera3D.new()
	lens.near = .01
	lens.fov = 29 if not close_up else 34
	studio_root.add_child(lens)
	lens.make_current()
	var shots := 0
	for entry in document.groups:
		if entry.id not in ids and not ("all" in ids and (entry.id.begins_with("fleet/") or entry.id.begins_with("traffic/"))):
			continue
		var fallback: Dictionary = entry.variants[-1]
		var ref: Dictionary = fallback.parts[0]
		var bytes := read_editor(base_path+"/Meshes/"+ref.name+".kwm","KWM1")
		if bytes.is_empty(): return
		var bounds := load_mesh(bytes,0,bytes.size()).get_aabb()
		var focus := bounds.get_center()
		var range_m := maxf(bounds.size.length()*1.41,bounds.size.y*2.55)
		var aim := Vector3(.85,.33,1.0).normalized()
		if reverse:
			aim = Vector3(-.33,.23,-1.0).normalized()
			key.rotation_degrees = Vector3(-42,-128,0)
		if close_up:
			var hit := false
			for part in entry.variants[0].parts:
				if part.has("wheel") and part.wheel.steer and part.wheel.pivot[1] > 0:
					focus = point(part.wheel.pivot,0)*.01
					range_m = maxf(1.3,focus.y*4.25)
					aim = Vector3(1,.17,.34).normalized()
					hit = true
					break
			if not hit: continue
		lens.position = focus+aim*range_m
		lens.look_at(focus,Vector3.UP)
		for variant in entry.variants:
			if variant.parts.is_empty(): continue
			assets[entry.id] = variant
			var stage := Node3D.new()
			studio_root.add_child(stage)
			count = 0
			var pose := {}
			pose[entry.id] = [Transform3D.IDENTITY]
			batch(stage,pose)
			dim_lamps(.31)
			for i in 4: await RenderingServer.frame_post_draw
			var angle := "-rear" if reverse else ("-wheel" if close_up else "")
			var file: String = entry.id.replace("/","-")+angle+"-"+variant.tier+".png"
			if root.get_texture().get_image().save_png(dest+"/"+file) != OK:
				quit(1)
				return
			print(file, " ",count," source faces")
			shots += 1
			stage.queue_free()
			lamps.clear()
			await process_frame
	quit(0 if shots>0 else 1)

func complete(variant: Dictionary) -> bool:
	if variant.parts.is_empty(): return false
	for part in variant.parts:
		if not FileAccess.file_exists(base_path+"/Meshes/"+part.name+".kwm"): return false
		for ref in part.get("maps",{}).values():
			if not FileAccess.file_exists(base_path+"/Textures/"+ref.name+".kwt"): return false
	return true

func prepare_world(document: Dictionary, base_only := false) -> void:
	displays.clear()
	for entry in document.groups:
		for variant in entry.variants:
			if (not base_only or variant.tier == "base") and complete(variant):
				assets[entry.id] = variant
				if entry.has("display"):
					var p: Array = entry.display
					var key := Vector2i(int(p[0]),int(p[1]))
					if not displays.has(key): displays[key] = {}
					displays[key][entry.id] = Transform3D(Basis.IDENTITY,point(p,2)*0.01)
				break
	paints[""] = colour()
	for shader in ["soil","water","road","facade"]:
		paints[shader] = ShaderMaterial.new()
		paints[shader].shader = load("res://"+shader+".gdshader")

func point_camera(camera: Camera3D, bytes: PackedByteArray) -> void:
	camera.fov = bytes.decode_float(84)
	camera.near = .08
	camera.far = 4000
	camera.position = vector(bytes,48)*.01
	camera.look_at(camera.position+vector(bytes,60),vector(bytes,72))

func run() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() < 4:
		printerr("Pass absolute pack and output directories, period and site(s)")
		quit(1)
		return
	base_path = args[0]
	var dest := args[1]
	var period := args[2]
	DirAccess.make_dir_recursive_absolute(dest)
	var document: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(base_path+"/World.json"))
	if period in ["studio","rear","wheel"]:
		await studio(document,dest,Array(args.slice(3)),period == "wheel",period == "rear")
		return
	prepare_world(document)
	var visits := base_path+"/Visits/"
	if period != "record":
		samples = JSON.parse_string(FileAccess.get_file_as_string(visits+"Index.json"))
	var places: Array = Array(args.slice(3))
	if places == ["all"] and period != "record":
		places = samples.places.map(func(row): return row.key)
	for place in places:
		var stage := Node3D.new()
		root.add_child(stage)
		count = 0
		var periods := ["day","evening","night"] if period == "all" else [period]
		for time in periods:
			var path: String = visits+place+"-"+time+".kwf"
			if period == "record": path = dest+"/"+place+".kwf"
			var bytes := FileAccess.get_file_as_bytes(path)
			if bytes.size() < 224 or bytes.slice(0,4).get_string_from_ascii() != "KWF4":
				printerr("No current frame at ",path)
				quit(1)
				return
			var start := 224+84*bytes.decode_u32(24)
			var inside := bytes.decode_u32(124) != 0
			if bytes.size() < start+(16 if inside else 0):
				quit(1)
				return
			var extra := 16+32*bytes.decode_u32(start+4) if inside else 0
			if bytes.size() != start+extra:
				quit(1)
				return
			if inside:
				add_region(stage,FileAccess.get_file_as_bytes(dest+"/"+place+".kwr"))
			elif time == periods[0]:
				var tile_path := "Regions/%d_%d" % [bytes.decode_s32(12),bytes.decode_s32(16)]
				var name := visits+tile_path
				if period == "record" and FileAccess.file_exists(dest+"/"+tile_path+".kwr"):
					name = dest+"/"+tile_path
				if not FileAccess.file_exists(name+".kwr") or not FileAccess.file_exists(name+".json"):
					printerr("Missing region ",name)
					quit(1)
					return
				add_region(stage,FileAccess.get_file_as_bytes(name+".kwr"))
				var cell := Vector2i(bytes.decode_s32(12),bytes.decode_s32(16))
				dress(stage,JSON.parse_string(FileAccess.get_file_as_string(name+".json")).layout,cell)
			var shot := Node3D.new()
			stage.add_child(shot)
			bodies(shot,bytes)
			light_scene(shot,bytes)
			var camera := Camera3D.new()
			shot.add_child(camera)
			point_camera(camera,bytes)
			camera.make_current()
			for i in 3: await RenderingServer.frame_post_draw
			var image := root.get_texture().get_image()
			var output: String = dest+"/"+place+"-"+time+".png"
			if image.save_png(output) != OK:
				quit(1)
				return
			print("Checked ",place," ",time," ",image.get_size()," ",count," source faces")
			shot.queue_free()
			await process_frame
		stage.queue_free()
		await process_frame
		tex.clear()
		lamps.clear()
		street_heads.clear()
	quit(0)
