extends SceneTree

# Capture the license information compiled into the local Godot build.
func _initialize() -> void:
	var file := FileAccess.open(OS.get_cmdline_user_args()[0], FileAccess.WRITE)
	if file == null:
		quit(1)
		return
	file.store_line(Engine.get_license_text())
	file.store_line(JSON.stringify(Engine.get_copyright_info(), "  "))
	var licenses := Engine.get_license_info()
	for title in licenses:
		file.store_line(title)
		file.store_line(licenses[title])
	file.close()
	quit()
