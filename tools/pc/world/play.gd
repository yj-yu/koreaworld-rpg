# Interactive development preview of the same files read by the UE client.
# The direct player owns all movement, cameras, vehicles and persistence.
extends "res://../world/review.gd"

const KEYS = [KEY_W,KEY_A,KEY_S,KEY_D,KEY_SHIFT,KEY_SPACE,KEY_CTRL,KEY_F,KEY_G,KEY_E]
const MODES = ["", "WALK", "DRIVE", "FLIGHT"]
var session_dir: String
var session := 0
var sequence := 0
var last_frame := 0
var last_seen := 0
var taps := 0
var look := Vector2.ZERO
var stage := Node3D.new()
var actors := Node3D.new()
var grove := Node3D.new()
var last_eye := Vector3.INF
var last_direction := Vector3.ZERO
var foliage := {}
var camera := Camera3D.new()
var lighting: Node3D
var last_light := 0
var centre := Vector2i(10000,10000)
var cells := {}
var pool := {}
var reader := Thread.new()
var loading: Vector2i
var scanning := 0
var pending: Dictionary = {}
var software := false
var mode := 0
var report_at := 0
var trace := OS.get_environment("KOOP_PC_TRACE")=="1"

func run() -> void:
	root.add_child(stage)
	stage.add_child(actors)
	stage.add_child(grove)
	stage.add_child(camera)
	var args := OS.get_cmdline_user_args()
	if args.size()<2 or not args[0].is_absolute_path() or not args[1].is_absolute_path():
		printerr("Launch with npm run pc:drive -- --godot")
		quit(1)
		return
	base_path=args[0]
	session_dir=args[1]
	root.title="KO-OP   /   Godot PC   /   Loading streets"
	software=RenderingServer.get_video_adapter_name().to_lower().contains("llvmpipe")
	if software:
		root.size=Vector2i(1040,670)
		root.msaa_3d=Viewport.MSAA_DISABLED
		root.scaling_3d_scale=.60
		RenderingServer.directional_shadow_atlas_set_size(512,true)
	var world=JSON.parse_string(FileAccess.get_file_as_string(base_path+"/World.json"))
	if not world is Dictionary or not world.has("groups"):
		printerr("Missing national PC build")
		quit(1)
		return
	prepare_world(world,args.has("base"))
	for group in world.groups:
		var fallback: Dictionary=group.variants.back()
		if clustered(group.id) and complete(fallback):
			assets[group.id+"/base"]=fallback
		# Keep the buildings at their best available tier even on llvmpipe.
		# The 111k-face flight rig otherwise dominates both colour and depth.
		if software and (group.id=="crowd/sky_suit" or group.id.begins_with("traffic/")) and complete(fallback):
			assets[group.id]=fallback
	camera.make_current()
	root.window_input.connect(on_input)
	root.focus_exited.connect(release_input)
	Engine.max_fps=15

func on_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion:
		if event.button_mask & (MOUSE_BUTTON_MASK_LEFT|MOUSE_BUTTON_MASK_RIGHT):
			look+=event.relative
	elif event is InputEventKey and event.pressed and not event.echo:
		var bit:=KEYS.find(event.physical_keycode)
		if bit>=0: taps|=1<<bit

func release_input() -> void:
	taps=0
	send_input(0)

# Cumulative mouse deltas and an atomic rename match the UE controller.
func send_input(bits: int) -> void:
	if not session: return
	var packet:=PackedByteArray()
	packet.resize(24)
	packet.encode_u32(0,0x3249574b) # KWI2
	packet.encode_u32(4,session)
	sequence+=1
	packet.encode_u32(8,sequence)
	packet.encode_u32(12,bits)
	packet.encode_u32(16,roundi(look.x)&0xffffffff)
	packet.encode_u32(20,roundi(look.y)&0xffffffff)
	var path:=session_dir+"/Keys.kwi"
	var file:=FileAccess.open(path+".partial",FileAccess.WRITE)
	if file:
		file.store_buffer(packet)
		file.close()
		DirAccess.rename_absolute(path+".partial",path)

func controls(delta: float) -> void:
	if not root.has_focus() or not cells.has(centre) or Time.get_ticks_msec()-last_seen>=500:
		taps=0
		return
	var bits:=taps
	taps=0
	for i in KEYS.size():
		if Input.is_physical_key_pressed(KEYS[i]): bits|=1<<i
	var turn:=Vector2(int(Input.is_key_pressed(KEY_RIGHT))-int(Input.is_key_pressed(KEY_LEFT)),
		int(Input.is_key_pressed(KEY_DOWN))-int(Input.is_key_pressed(KEY_UP)))
	look+=turn*minf(delta,.1)*390.
	send_input(bits)

# Keep actor batches for repeat frames. The only per-frame work is a pose
# update. Static props stay owned by the 1 km region and die with it.
func instance_group(parent: Node3D, id: String, index: int, part: Dictionary) -> MultiMeshInstance3D:
	if parent!=actors and parent!=grove: return super.instance_group(parent,id,index,part)
	var groups:=pool if parent==actors else foliage
	var key:=id+"#"+str(index)
	if not groups.has(key):
		var created:=super.instance_group(parent,id,index,part)
		if not created: return null
		groups[key]=created
		if software and (id.ends_with("/base") or id.begins_with("traffic/")):
			groups[key].cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var node: MultiMeshInstance3D=groups[key]
	node.show()
	return node

# A nationwide street tile can carry tens of millions of foliage triangles.
# Share the original transforms. Upload just the visible neighbourhood on
# movement, with the original low-detail tree from the same group at range.
func clustered(id: String) -> bool:
	return id.begins_with("models/tree-") or id.begins_with("fixtures/")

func sees_actor(position: Vector3) -> bool:
	# Cull visual instances only. Cars and people still run their full
	# schedules and contacts regardless of whether the camera faces them.
	var delta:=position-camera.position
	if delta.length_squared()<256.: return true
	if software and delta.length_squared()>105.*105.: return false
	return -delta.dot(camera.basis.z)>delta.length()*.53-8.

func cluster(groups: Dictionary) -> Dictionary:
	var bins: Dictionary={}
	for id in groups.keys():
		if not clustered(id): continue
		for pose: Transform3D in groups[id]:
			var key:=Vector2i(floori(pose.origin.x/32.),floori(pose.origin.z/32.))
			if not bins.has(key): bins[key]={}
			if not bins[key].has(id): bins[key][id]=[]
			bins[key][id].append(pose)
		groups.erase(id)
	return bins

func vegetation() -> void:
	var eye:=camera.position
	var direction:=-camera.basis.z
	if eye.distance_squared_to(last_eye)<36. and direction.dot(last_direction)>.98: return
	last_eye=eye
	last_direction=direction
	var reach:=50. if software else 680.
	var detail:=10. if software else 125.
	var visible: Dictionary={}
	for node: Node3D in cells.values():
		var delta:=node.position-eye
		if absf(delta.x+500.)>reach+500. or absf(delta.z+500.)>reach+500.: continue
		var bins: Dictionary=node.get_meta("bins")
		for key: Vector2i in bins:
			var dx:=delta.x+key.x*32.+16.
			var dz:=delta.z+key.y*32.+16.
			if dx*dx+dz*dz>(reach+24.)*(reach+24.): continue
			for id in bins[key]:
				if not assets.has(id): continue
				for pose: Transform3D in bins[key][id]:
					pose.origin+=node.position
					var d:=pose.origin.distance_squared_to(eye)
					if d>reach*reach: continue
					if d>detail*detail and (pose.origin-eye).dot(direction)<sqrt(d)*.50-9.: continue
					var level: String=id if d<detail*detail or not assets.has(id+"/base") else id+"/base"
					if not visible.has(level): visible[level]=[]
					visible[level].append(pose)
	for node in foliage.values(): node.hide()
	batch(grove,visible)

# A road batch can span a whole kilometre, including thousands of decals
# behind the camera. On a CPU rasterizer split those exact triangles by
# centroid in the loader. Do not simplify or change the source region.
static func street_patches(rows: Array) -> Array:
	var out: Array=[]
	for row in rows:
		var source: Array=row[1]
		var indices: PackedInt32Array=source[Mesh.ARRAY_INDEX]
		if row[0] not in ["road","soil",""] or indices.size()<1500:
			out.append(row)
			continue
		var vertices: PackedVector3Array=source[Mesh.ARRAY_VERTEX]
		var pieces: Dictionary={}
		var normals: PackedVector3Array=source[Mesh.ARRAY_NORMAL]
		var uv: PackedVector2Array=source[Mesh.ARRAY_TEX_UV]
		var uv2: PackedVector2Array=source[Mesh.ARRAY_TEX_UV2]
		var colors: PackedColorArray=source[Mesh.ARRAY_COLOR]
		for i in range(0,indices.size(),3):
			var sum:=vertices[indices[i]]+vertices[indices[i+1]]+vertices[indices[i+2]]
			var key:=Vector2i(floori(sum.x/375.),floori(sum.z/375.))
			if not pieces.has(key):
				var arrays: Array=[]
				arrays.resize(Mesh.ARRAY_MAX)
				arrays[Mesh.ARRAY_VERTEX]=PackedVector3Array()
				arrays[Mesh.ARRAY_NORMAL]=PackedVector3Array()
				arrays[Mesh.ARRAY_TEX_UV]=PackedVector2Array()
				arrays[Mesh.ARRAY_TEX_UV2]=PackedVector2Array()
				arrays[Mesh.ARRAY_COLOR]=PackedColorArray()
				arrays[Mesh.ARRAY_INDEX]=PackedInt32Array()
				pieces[key]=[arrays,{}]
				out.append([row[0],arrays])
			var batch_data: Array=pieces[key][0]
			var map: Dictionary=pieces[key][1]
			for k in range(i,i+3):
				var index:=indices[k]
				if not map.has(index):
					map[index]=map.size()
					batch_data[Mesh.ARRAY_VERTEX].append(vertices[index])
					batch_data[Mesh.ARRAY_NORMAL].append(normals[index])
					batch_data[Mesh.ARRAY_TEX_UV].append(uv[index])
					batch_data[Mesh.ARRAY_TEX_UV2].append(uv2[index])
					batch_data[Mesh.ARRAY_COLOR].append(colors[index])
				batch_data[Mesh.ARRAY_INDEX].append(map[index])
	return out

static func decode_cell(path: String, cell: Vector2i, split_roads: bool) -> Dictionary:
	var bytes:=FileAccess.get_file_as_bytes(path+".kwr")
	if bytes.size()<16 or bytes.decode_s32(4)!=cell.x or bytes.decode_s32(8)!=cell.y: return {}
	var row=JSON.parse_string(FileAccess.get_file_as_string(path+".json"))
	if not row is Dictionary or not row.has("layout"): return {}
	var surfaces:=region_arrays(bytes)
	return {"surfaces":street_patches(surfaces) if split_roads else surfaces,"layout":row.layout}

func offset(cell: Vector2i) -> Vector3:
	return Vector3(cell.x-centre.x,0,cell.y-centre.y)*1000.

func near(cell: Vector2i) -> bool:
	return absi(cell.x-centre.x)<=1 and absi(cell.y-centre.y)<=1

func move_origin(cell: Vector2i) -> void:
	centre=cell
	last_eye=Vector3.INF
	scanning=0
	last_light=0
	for old in cells.keys():
		if near(old): cells[old].position=offset(old)
		else:
			cells[old].queue_free()
			cells.erase(old)

func stream() -> void:
	if reader.is_started():
		if reader.is_alive(): return
		pending=reader.wait_to_finish()
		if pending.is_empty(): return
		pending.node=Node3D.new()
		pending.groups=arrange(pending.layout,loading)
		pending.node.set_meta("bins",cluster(pending.groups))
		pending.ids=pending.groups.keys()
	if not pending.is_empty():
		if not near(loading) or (not cells.has(centre) and loading!=centre):
			pending.node.free()
			pending={}
			return
		var until:=Time.get_ticks_usec()+4000
		while not pending.surfaces.is_empty():
			var surface:=put_surface(pending.node,pending.surfaces.pop_back())
			if software:
				if surface.material_override in [paints.road,paints[""]]:
					surface.visibility_range_end=210.+surface.get_aabb().size.length()*.5
				if surface.material_override!=paints.facade:
					surface.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			if Time.get_ticks_usec()>=until: return
		while not pending.ids.is_empty():
			var id: String=pending.ids.pop_back()
			if assets.has(id): batch(pending.node,{id:pending.groups[id]})
			if Time.get_ticks_usec()>=until: return
		pending.node.position=offset(loading)
		pending.node.set_meta("lights",pending.layout.get("lights",[]))
		cells[loading]=pending.node
		stage.add_child(pending.node)
		last_eye=Vector3.INF
		if trace: print("KOOP_PC_REGION ",loading," groups=",pending.groups.size())
		pending={}
		tex.clear()
		last_light=0
	var now:=Time.get_ticks_msec()
	if now<scanning: return
	scanning=now+240
	for diff in [Vector2i.ZERO,Vector2i.UP,Vector2i.DOWN,Vector2i.LEFT,Vector2i.RIGHT,
			Vector2i(-1,-1),Vector2i(1,-1),Vector2i(-1,1),Vector2i(1,1)]:
		var cell: Vector2i=centre+diff
		if cells.has(cell): continue
		var path:=session_dir+"/Regions/%d_%d"%[cell.x,cell.y]
		if not FileAccess.file_exists(path+".kwr") or not FileAccess.file_exists(path+".json"): continue
		loading=cell
		reader.start(decode_cell.bind(path,cell,software))
		return

func illuminate(frame: PackedByteArray) -> void:
	var now:=Time.get_ticks_msec()
	if last_light and now-last_light<(30000 if frame.decode_float(92)>7. else 5000): return
	if lighting: lighting.free()
	lighting=Node3D.new()
	stage.add_child(lighting)
	street_heads=cells[centre].get_meta("lights")
	light_scene(lighting,frame)
	if software:
		for item in lighting.get_children():
			if item is DirectionalLight3D:
				item.directional_shadow_max_distance=30.
				item.directional_shadow_mode=DirectionalLight3D.SHADOW_ORTHOGONAL
			if item is SpotLight3D: item.shadow_enabled=false
	last_light=now

func _process(delta: float) -> bool:
	if not stage.is_inside_tree(): return false
	var file:=FileAccess.open(session_dir+"/Latest.kwf",FileAccess.READ)
	if not file: return false
	var bytes:=file.get_buffer(file.get_length())
	file.close()
	if bytes.size()<224 or bytes.decode_u32(0)!=0x3446574b or bytes.size()!=224+84*bytes.decode_u32(24):
		return false
	if not session: session=bytes.decode_u32(4)
	if session!=bytes.decode_u32(4): return false
	var fresh:=last_frame!=bytes.decode_u32(8)
	if fresh:
		last_frame=bytes.decode_u32(8)
		last_seen=Time.get_ticks_msec()
		var cell:=Vector2i(bytes.decode_s32(12),bytes.decode_s32(16))
		if cell!=centre: move_origin(cell)
	stream()
	if fresh and cells.has(centre):
		point_camera(camera,bytes)
		if software: camera.far=maxf(580.,camera.position.y+480.)
		vegetation()
		for node in pool.values(): node.hide()
		bodies(actors,bytes)
		illuminate(bytes)
		if mode!=bytes.decode_u32(20):
			mode=bytes.decode_u32(20)
			Engine.max_fps=60
			root.title="KO-OP   /   Godot PC   /   "+MODES[mode]+"     WASD    F  Car    G  Suit    Space / Ctrl    Drag to look"
			if trace: print("KOOP_PC_MODE ",MODES[mode]," ",centre," ",vector(bytes,32)*.01)
		if trace and last_seen>=report_at:
			print("KOOP_PC_DRAW ",Engine.get_frames_per_second()," fps, ",
				RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)," triangles")
			report_at=last_seen+3000
	controls(delta)
	return false

func _finalize() -> void:
	if reader.is_started(): reader.wait_to_finish()
	if not pending.is_empty(): pending.node.free()
