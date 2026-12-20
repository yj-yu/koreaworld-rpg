shader_type spatial;
render_mode diffuse_burley;

// Illustrative materials on reference geometry. No inferred window is a room ID.
uniform float night = 0.0;
varying vec3 world_pos;
varying vec3 face;

float hash21(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1137, 0.1379));
	q += dot(q, q.yzx + 19.19);
	return fract((q.x + q.y) * q.z);
}

void vertex() {
	world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	face = MODEL_NORMAL_MATRIX * NORMAL;
}

void fragment() {
	vec3 wall = COLOR.rgb * 0.78;
	ROUGHNESS = 0.78;
	if (abs(face.y) < 0.5) {
		vec2 edge = normalize(vec2(face.z, -face.x) + vec2(0.00001));
		vec2 grid = vec2(dot(world_pos.xz, edge) / 2.68, world_pos.y / 3.15);
		vec2 uv = fract(grid) - 0.5;
		vec2 footprint = clamp(0.55 * fwidth(grid), vec2(0.001), vec2(0.37));
		vec2 extent = vec2(0.317, 0.272);
		vec2 ramp = 1.0 - smoothstep(extent - footprint, extent + footprint, abs(uv));
		float opening = ramp.x * ramp.y;
		float frame = 1.0 - smoothstep(0.007, 0.017 + footprint.x, abs(uv.x));
		float room = hash21(floor(grid) + floor(dot(face.xz, world_pos.xz) * 0.25));
		float glass = opening * (1.0 - frame * 0.84);
		float shade = smoothstep(0.18 - footprint.y, 0.27 + footprint.y, uv.y);
		vec3 reflection = mix(vec3(0.045, 0.096, 0.134), vec3(0.18, 0.32, 0.40), room);
		wall = mix(wall, reflection * (1.0 - 0.64 * shade), glass);
		ROUGHNESS = mix(0.81, 0.24, glass);
		METALLIC = 0.31 * glass;
		vec3 lamp = mix(vec3(1.0, 0.51, 0.19), vec3(1.0, 0.83, 0.56), fract(room * 7.9));
		EMISSION = lamp * night * glass * step(0.61, room) * (0.4 + 0.72 * room) * (1.0 - shade);
	}
	ALBEDO = wall;
}
