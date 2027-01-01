shader_type spatial;

// The worker supplies the same road ribbon, junction mask and crosswalk
// footprint as the web shader. Lane counts without tags are estimates.
uniform float night = 0.0;

float paint(float d, float half_width, float aa) {
	return (1.0 - smoothstep(half_width - aa, half_width + aa, abs(d))) * min(1.0, half_width * 1.5 / aa);
}

void fragment() {
	float tag = UV2.x;
	vec3 col = COLOR.rgb * 0.8;
	ROUGHNESS = 0.84;
	SPECULAR = 0.18;
	float fw = clamp(fwidth(UV.x), 0.016, 1.2);
	vec3 white = vec3(0.71, 0.72, 0.69);
	if (tag >= 9.5) {
		float bits = floor(tag + 0.5);
		float half_width = max(0.1, floor(bits / 16.0) * 0.1);
		float x = UV.x * 5.0;
		float y = UV.y * 5.0;
		float a = abs(x);
		float aa = fw * 5.0;
		float mask = smoothstep(0.22, 0.63, UV2.y);
		bool one_way = mod(bits, 2.0) > 0.5 || floor(mod(bits, 8.0) / 2.0) == 2.0;
		float road = max(2.2, half_width - 0.5);
		float span = one_way ? road * 2.0 : road;
		float lanes = floor((tag - bits) * 32.0 + 0.5);
		if (lanes < 0.5 || lanes > 11.5) {
			lanes = max(1.0, floor(span / 3.15 + 0.35));
		}
		float width = span / lanes;
		float p = one_way ? x + road : a;
		float within = step(width * 0.5, p) * step(p, span - width * 0.5);
		float line = paint((fract(p / width + 0.5) - 0.5) * width, 0.076, aa);
		float stripe = line * within * step(0.48, fract(y * 0.13));
		float edge = paint(a - half_width + 0.32, 0.067, aa);
		float yellow = one_way ? 0.0 : paint(a, 0.096, aa);
		col = vec3(0.94, 0.97, 1.02) * COLOR.r * 0.72;
		col = mix(col, white, max(stripe, edge) * mask);
		col = mix(col, vec3(0.89, 0.56, 0.08), yellow * mask);
		float pool = sin(y * 0.18) * 0.5 + 0.5;
		EMISSION = vec3(0.99, 0.6, 0.24) * night * (0.035 + 0.15 * pool * pool) * smoothstep(2.0, 8.0, half_width);
	} else if (abs(tag - 6.25) < 0.0625) {
		col = COLOR.rgb;
	} else if (abs(tag - 7.25) < 0.0625) {
		float gap = min(min(UV.x, UV.y), (UV2.y - UV.x - UV.y) * 0.707107);
		float blur = clamp(fwidth(gap), 0.012, 0.09);
		float line = 1.0 - smoothstep(0.145 - blur, 0.145 + blur, abs(fract((gap - 0.09) * 0.96 + 0.5) - 0.5));
		col = mix(vec3(0.041, 0.046, 0.059), vec3(0.74, 0.43, 0.045), line);
	} else if (abs(tag - 2.0) < 0.1) {
		float h = mod(UV2.y, 32.0);
		float z = (fract(abs(UV.x) / 0.96 + 0.5 * floor((h - 0.275) / 0.48)) - 0.5);
		float line = paint(z, 0.24, fw) * step(UV.y, 3.6);
		if (UV2.y >= 64.0 && (UV.x > 0.24 || UV2.y >= 96.0)) {
			line = max(line, paint(UV.y - 5.285, 0.235, max(0.01, fwidth(UV.y))));
		}
		col = mix(col, white, line * step(abs(UV.x), h - 0.5));
	}
	ALBEDO = col;
}
