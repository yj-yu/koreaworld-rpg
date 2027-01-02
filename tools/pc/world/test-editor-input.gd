# Exercise the independent Godot preview without requiring a national bake.
extends "res://../world/review.gd"

func _initialize() -> void:
	for kind in ["KWM1","KWT1"]:
		var raw: PackedByteArray = kind.to_ascii_buffer()
		raw.resize(65536)
		raw.fill(0)
		raw.encode_u32(0,kind.to_ascii_buffer().decode_u32(0))
		raw[65535] = 17
		var stream := raw.compress(FileAccess.COMPRESSION_DEFLATE)
		var packed := "KZP1".to_ascii_buffer()
		packed.append_array(kind.to_ascii_buffer())
		packed.resize(16)
		packed.encode_u32(8,raw.size())
		packed.encode_u32(12,stream.size())
		packed.append_array(stream)
		assert(editor_input(raw,kind) == raw)
		assert(editor_input(packed,kind) == raw)
		assert(editor_input(packed,"KWM1" if kind == "KWT1" else "KWT1").is_empty())
		assert(editor_input(packed.slice(0,packed.size()-1),kind).is_empty())
		packed.encode_u32(8,0xffffffff)
		assert(editor_input(packed,kind).is_empty())
	print("Verified raw and packed KWM1 and KWT1")
	quit(0)
