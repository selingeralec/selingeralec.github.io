// Full-screen triangle shared by both passes.
export const VERTEX = /* glsl */ `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`

/**
 * Velocity field step. State texture: rg = displacement (in uv units).
 * Each step the field is carried along itself (a little swirl and
 * follow-through), blurred with its neighbours and decayed, so any push
 * spreads out softly and fades instead of rippling.
 * Forces are soft Gaussian capsules along the pointer's path.
 */
export const SIMULATE = /* glsl */ `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 o;

uniform sampler2D u_state;
uniform vec2 u_texel;
uniform float u_aspect;
uniform float u_decay;
uniform vec4 u_seg[2];
uniform float u_radius[2];
uniform vec2 u_force[2];

float segmentDistance(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-8), 0.0, 1.0);
  return length(pa - ba * h);
}

void main() {
  vec2 v = texture(u_state, v_uv).rg;
  vec2 carried = texture(u_state, v_uv - v * 0.08).rg;
  vec2 neighbours = 0.25 * (
    texture(u_state, v_uv + vec2(u_texel.x, 0.0)).rg +
    texture(u_state, v_uv - vec2(u_texel.x, 0.0)).rg +
    texture(u_state, v_uv + vec2(0.0, u_texel.y)).rg +
    texture(u_state, v_uv - vec2(0.0, u_texel.y)).rg
  );
  vec2 next = mix(carried, neighbours, 0.4) * u_decay;

  vec2 aspect = vec2(u_aspect, 1.0);
  for (int i = 0; i < 2; i++) {
    if (u_radius[i] == 0.0) continue;
    float d = segmentDistance(v_uv * aspect, u_seg[i].xy * aspect, u_seg[i].zw * aspect);
    float falloff = exp(-(d * d) / (u_radius[i] * u_radius[i]));
    next += u_force[i] * falloff;
  }

  // Keep the smear bounded however hard the pointer is thrown around.
  float len = length(next);
  if (len > 0.35) next *= 0.35 / len;

  o = vec4(next, 0.0, 1.0);
}
`

/** Flowing gradient, displaced by the velocity field. */
export const RENDER = /* glsl */ `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 o;

uniform sampler2D u_state;
uniform vec2 u_resolution;
uniform float u_time;
uniform vec3 u_colors[4];

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}

// fbm clusters around 0.5; stretch it so every colour in the palette shows up.
float spread(float x) {
  return clamp((x - 0.5) * 2.4 + 0.5, 0.0, 1.0);
}

void main() {
  vec2 v = texture(u_state, v_uv).rg;
  vec2 uv = v_uv - v;

  float aspect = u_resolution.x / u_resolution.y;
  vec2 p = uv * vec2(aspect, 1.0) * 1.1;
  float t = u_time * 0.035;
  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3) - t));
  float f = spread(fbm(p + 2.0 * q + vec2(t * 0.6, -t * 0.4)));
  q = vec2(spread(q.x), spread(q.y));

  vec3 col = mix(u_colors[0], u_colors[1], smoothstep(0.0, 0.55, f));
  col = mix(col, u_colors[2], smoothstep(0.3, 0.85, q.x) * 0.85);
  col = mix(col, u_colors[3], smoothstep(0.55, 0.95, q.y) * 0.55);
  // Deep pools of the base colour so it reads as light, not a flat wash.
  col = mix(col, u_colors[0], smoothstep(0.55, 0.95, f) * smoothstep(0.6, 0.2, q.x) * 0.85);

  // Soft glow wherever the field has been stirred.
  col += mix(u_colors[2], vec3(1.0), 0.25) * smoothstep(0.0, 0.3, length(v)) * 0.22;

  // Vignette, and a touch of grain to avoid banding in the dark tones.
  vec2 c = v_uv - 0.5;
  col *= 1.0 - dot(c, c) * 0.9;
  col += (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) * 0.016;

  o = vec4(max(col, 0.0), 1.0);
}
`
