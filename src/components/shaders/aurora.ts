type Rgb = readonly [number, number, number]

interface AuroraPalette {
  /** The tone the flow rests on; matches the screen background. */
  base: Rgb
  /** Three tones the flow drifts through. */
  flow: readonly [Rgb, Rgb, Rgb]
  /** Overall brightness multiplier. */
  gain: number
  /** Brightness added under a pressed finger. */
  glow: number
}

const float3 = (color: Rgb) => `float3(${color.map((channel) => channel.toFixed(3)).join(', ')})`

// Domain-warped value noise: three fbm calls of three octaves per pixel.
// Uniforms are the `ShaderCanvas` contract; every one must be referenced or the GPU compiler prunes it.
const auroraSksl = ({ base, flow, gain, glow }: AuroraPalette) => `
uniform float2 uResolution;
uniform float uTime;
uniform float2 uTouch;
uniform float uPress;

float hash(float2 p) {
  return fract(sin(dot(p, float2(127.1, 311.7))) * 43758.5453);
}

float noise(float2 p) {
  float2 i = floor(p);
  float2 f = fract(p);
  float2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + float2(1.0, 0.0));
  float c = hash(i + float2(0.0, 1.0));
  float d = hash(i + float2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(float2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 3; i++) {
    value += amplitude * noise(p);
    p = p * 2.0 + float2(17.0, 9.0);
    amplitude *= 0.5;
  }
  return value;
}

half4 main(float2 pos) {
  float2 uv = pos / uResolution.y;
  float t = uTime * 0.06;
  float2 warp = float2(fbm(uv * 1.4 + float2(t, -t)), fbm(uv * 1.4 + float2(-t, t) + 5.2));
  float n = fbm(uv * 1.8 + warp * 1.6);

  float3 color = mix(${float3(base)}, ${float3(flow[0])}, smoothstep(0.25, 0.75, n));
  color = mix(color, ${float3(flow[1])}, smoothstep(0.45, 0.90, warp.x) * 0.6);
  color = mix(color, ${float3(flow[2])}, smoothstep(0.60, 0.95, warp.y) * 0.2);
  color *= ${gain.toFixed(3)};

  // Brightens under the finger while it is down.
  float reach = distance(pos, uTouch) / (0.22 * uResolution.y);
  color += uPress * exp(-reach * reach) * ${glow.toFixed(3)};

  return half4(half3(clamp(color, 0.0, 1.0)), 1.0);
}
`

/** Ink resting tone drifting through lavender, plum and mist. Stays dark enough for lavender text. */
export const AURORA_SHADER = auroraSksl({
  base: [0.047, 0.047, 0.047],
  flow: [
    [0.42, 0.34, 0.58],
    [0.2, 0.13, 0.34],
    [0.62, 0.55, 0.74],
  ],
  gain: 0.5,
  glow: 0.1,
})

/** Lavender resting tone drifting through lighter and deeper tints. Stays light enough for ink text. */
export const AURORA_LIGHT_SHADER = auroraSksl({
  base: [0.882, 0.824, 0.953],
  flow: [
    [0.945, 0.914, 0.98],
    [0.8, 0.72, 0.9],
    [0.969, 0.949, 0.988],
  ],
  gain: 1,
  glow: 0.04,
})
