extends RefCounted

# Keep the runtime and scripts outside of swappable data packs. Launch a
# fixed entry point with numeric arguments. No connections or shell commands.
var thread: Thread
var folder := preload("res://paths.gd").install_root().path_join("simulation")
var runtime := OS.get_environment("KOOP_NODE") if OS.has_feature("editor") else folder.path_join(
	"node.exe" if OS.has_feature("windows") else "node")
var entry := folder.path_join("tools/pc/day.mjs")

func available() -> bool:
	return runtime.is_absolute_path() and FileAccess.file_exists(runtime) and FileAccess.file_exists(entry)

func _run(args: Array) -> Variant:
	var output := []
	var result := OS.execute(runtime, args, output, false)
	if result != 0 or output.is_empty():
		return null
	return JSON.parse_string("".join(output))

func start(offset: int, wage: int) -> bool:
	return _start([entry, str(offset), str(wage)])

func start_throw(elapsed: int, roll: int, best: int, throws: int) -> bool:
	var path := folder.path_join("tools/pc/throw.mjs")
	return FileAccess.file_exists(path) and _start([path, str(elapsed), str(roll), str(best), str(throws)])

func _start(args: Array) -> bool:
	if not available() or thread != null:
		return false
	thread = Thread.new()
	if thread.start(_run.bind(args)) != OK:
		thread = null
		return false
	return true

func finish() -> Variant:
	var result = thread.wait_to_finish()
	thread = null
	return result
