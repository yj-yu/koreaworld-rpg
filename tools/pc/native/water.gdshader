shader_type spatial;
render_mode diffuse_burley;

uniform float night = 0.0;
uniform bool mirrored = false;
uniform sampler2D bank_view : source_color, filter_linear, repeat_disable;
varying vec2 world;

void vertex() {
	world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}

float hash(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1137, 0.1379));
	q += dot(q, q.yzx + 19.19);
	return fract((q.x + q.y) * q.z);
}

float ripple(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
		mix(hash(i + vec2(0, 1)), hash(i + vec2(1)), f.x), f.y) - 0.5;
}

void fragment() {
	// Uneven wind ripples riding on a slower current. Fade subpixel bands.
	vec2 p = world;
	float t = TIME;
	float footprint = length(fwidth(p));
	float fine = 1.0 - smoothstep(0.023, 0.14, footprint);
	float middle = 1.0 - smoothstep(0.10, 1.2, footprint);
	vec2 current = p - vec2(0.14, 0.38) * t;
	vec2 a = vec2(0.91 * current.x + 0.41 * current.y, 0.91 * current.y - 0.41 * current.x);
	float body = ripple(a * vec2(0.34, 0.82));
	vec2 n = vec2(0);
	if (middle > 0.0) {
		n = vec2(ripple(a * vec2(1.2, 4.5) + body * 1.3), ripple(a.yx * vec2(1.9, 2.7) + body)) * middle;
	}
	if (fine > 0.0) {
		n += vec2(ripple(p * vec2(3.6, 13.0) - vec2(t, t * 2.0)),
			ripple(a * vec2(5.0, 24.0) + n)) * fine * 0.48;
	}
	float depth = max(0.0, UV.x);
	float valid = smoothstep(0.0, 0.94, UV.y);
	n *= mix(1.0, smoothstep(0.003, 0.13, depth), valid);
	NORMAL = normalize(mat3(VIEW_MATRIX) * vec3(n.x * 0.106, 1.0, n.y * 0.08));
	float facing = clamp(dot(VIEW, NORMAL), 0.0, 1.0);
	float fresnel = 0.045 + 0.92 * pow(1.0 - facing, 4.0);
	vec3 bottom = mix(vec3(0.030, 0.154, 0.177), vec3(0.066, 0.232, 0.275), 0.52 + body);
	vec3 sediment = vec3(0.245, 0.217, 0.149) * (1.0 + body * 0.3);
	bottom = mix(bottom, sediment, valid * exp(-depth * vec3(10.0, 6.0, 5.0)));
	vec3 reflected = mix(vec3(0.31, 0.54, 0.63), vec3(0.036, 0.092, 0.14), night);
	if (mirrored) {
		vec2 coord = vec2(SCREEN_UV.x, 1.0 - SCREEN_UV.y) + n * vec2(0.018, 0.065);
		reflected = texture(bank_view, clamp(coord, vec2(0.002), vec2(0.998))).rgb;
		fresnel = min(0.9, 0.19 + fresnel);
	}
	ALBEDO = bottom * (1.0 - fresnel) * (0.98 + 0.085 * body);
	ROUGHNESS = 0.16 + valid * 0.11 * (1.0 - smoothstep(0.006, 0.12, depth)) + 0.065 * (1.0 - middle);
	METALLIC = 0.0;
	SPECULAR = 0.255;
	EMISSION = reflected * fresnel + bottom * mix(0.14, 0.04, night);
}
