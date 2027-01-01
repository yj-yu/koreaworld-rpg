shader_type spatial;
varying vec3 place;

void vertex() {
	place = (MODEL_MATRIX * vec4(VERTEX, 1)).xyz;
}

float hash(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1137, 0.1379));
	q += dot(q, q.yzx + 19.19);
	return fract((q.x + q.y) * q.z);
}

float patch_noise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f*f*(3.0-2.0*f);
	return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
		mix(hash(i+vec2(0,1)), hash(i+vec2(1)), f.x), f.y) - 0.5;
}

void fragment() {
	vec2 p = place.xz;
	// UV.x is the signed vertical water to bed difference in metres.
	float mask = smoothstep(0.05, 0.94, UV.y);
	float near_bank = mask * smoothstep(-0.38, -0.12, UV.x);
	float wet = mask * smoothstep(-0.095, 0.012, UV.x);
	float close = (1.0 - smoothstep(35.0, 95.0, length(VERTEX))) * near_bank;
	float fine = 1.0 - smoothstep(0.012, 0.08, length(fwidth(p)));
	vec3 ground = COLOR.rgb * 0.73;
	if (close > 0.0) {
		float stones = patch_noise(p*16.0) * fine;
		float grain = 0.26 * patch_noise(p*3.6) + 0.20 * patch_noise(p*0.61) + 0.46 * stones;
		vec3 gravel = mix(ground, vec3(.32, .279, .208), 0.66);
		ground = mix(ground, gravel * (1.0 + grain), close);
		NORMAL = normalize(NORMAL + vec3(stones, 0, grain) * close * 0.23);
	}
	ALBEDO = ground * (1.0 - 0.39 * wet);
	ROUGHNESS = mix(0.93, 0.36, wet);
	SPECULAR = mix(0.16, 0.255, wet);
}
