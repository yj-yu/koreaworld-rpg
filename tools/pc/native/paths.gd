extends RefCounted

static func install_root() -> String:
	if OS.has_feature("editor"):
		var project := ProjectSettings.globalize_path("res://")
		if not FileAccess.file_exists(project.path_join("data/scene.json")) and project.trim_suffix("/").get_file() == "source":
			return project.trim_suffix("/").get_base_dir()
		return project
	var here := OS.get_executable_path().get_base_dir()
	if OS.has_feature("macos") and here.ends_with(".app/Contents/MacOS"):
		# Keep optional packs beside the signed app bundle.
		return here.get_base_dir().get_base_dir().get_base_dir()
	return here
