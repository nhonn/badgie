type Vec4 = [number, number, number, number]
type MoteIndex = 0 | 1 | 2 | 3 | 4

/** Uniforms of `RING_STAGE_SHADER`; every one is referenced by the shader, or the GPU compiler would prune it. 15 floats. */
export type RingStageUniforms = {
  /** Canvas size in points. */
  uResolution: [number, number]
  /** Seconds the haze has been drifting. */
  uTime: number
  /** Centre of the ring in points. */
  uCenter: [number, number]
  /** Radius of the ring in points. */
  uRadius: number
  /** How far below the ring's centre the floor lies, in points, seen side on. */
  uDrop: number
  /** Rotation of the ring in radians. */
  uSpin: number
  /** Camera height over the ring in radians. */
  uTilt: number
  /** Lean of the ring in radians. */
  uRoll: number
  /** Spin speed from -1 to 1. */
  uRush: number
  /** Colour of the front card, 0 to 1 per channel. */
  uTint: [number, number, number]
  /** How far into its idle show the ring is, 0 to 1. */
  uIdle: number
}

/**
 * Uniforms of `RING_STAGE_MOTES_SHADER`: one group of motes, from `ringStageMotes`. 20 floats.
 * Each mote is its position in floor points, glow size and shine.
 */
export type RingStageMoteUniforms = { [K in `uMote${MoteIndex}`]: Vec4 }

/** Motes per child shader. A node handle pools 32 uniform floats; all ten motes are 40, so they ride in two children. */
const GROUP_SIZE = 5
const MOTE_GROUPS = 2
const MOTE_COUNT = GROUP_SIZE * MOTE_GROUPS

function hash(x: number, y: number): number {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return value - Math.floor(value)
}

/** What sets each mote apart, drawn once from its seed: where it starts round the ring and in its life, and how fast it moves. */
const MOTES = Array.from({ length: MOTE_COUNT }, (_, i) => {
  const seed = i * 7.31
  return {
    seed,
    turn: hash(seed, 1) * 2 * Math.PI,
    turnSpeed: 0.04 + 0.05 * hash(seed, 2),
    life: hash(seed, 3),
    lifeSpeed: 0.015 + 0.015 * hash(seed, 4),
    orbit: 0.5 + hash(seed, 5),
  }
})

/**
 * Where one group of the idle motes stands at `time`. They are the same for every pixel, so they are
 * worked out here once a frame instead of by the shader at each of the screen's millions of pixels.
 */
export function ringStageMotes(group: number, time: number, radius: number, tilt: number, drop: number) {
  const squash = Math.max(Math.sin(tilt), 0.05)
  const rise = Math.cos(tilt) * drop * 2.4
  const motes = {} as RingStageMoteUniforms
  MOTES.slice(group * GROUP_SIZE, (group + 1) * GROUP_SIZE).forEach((mote, i) => {
    const turn = mote.turn + time * mote.turnSpeed
    const life = (mote.life + time * mote.lifeSpeed) % 1
    const orbit = radius * mote.orbit
    // Nearer motes are lower on the floor's ellipse and larger.
    const depth = Math.sin(turn)
    // Each one fades in at the floor and out at the top, and glimmers on its own beat.
    const shine = Math.sin(Math.PI * life) * (0.4 + 0.15 * Math.sin(time * 0.7 + mote.seed))
    motes[`uMote${i as MoteIndex}`] = [
      orbit * Math.cos(turn),
      orbit * depth * squash - rise * life,
      2.75 + 1.25 * depth,
      shine,
    ]
  })
  return motes
}

/**
 * One group of motes: their summed glow at a floor point, in red. The ring stage samples it at
 * floor coordinates, not screen ones.
 */
export const RING_STAGE_MOTES_SHADER = `
${Array.from({ length: GROUP_SIZE }, (_, i) => `uniform float4 uMote${i};`).join('\n')}

// One mote's glow at a point on the floor.
float mote(float2 at, float4 m) {
  float2 away = (at - m.xy) / m.z;
  float spread = dot(away, away);
  // Further out the glow is under a thousandth: most of the screen skips both exps.
  if (spread > 60.0) {
    return 0.0;
  }
  return (exp(-spread) + 0.2 * exp(-spread * 0.1)) * m.w;
}

half4 main(float2 at) {
  float light = ${Array.from({ length: GROUP_SIZE }, (_, i) => `mote(at, uMote${i})`).join(' + ')};
  return half4(light, 0.0, 0.0, 1.0);
}
`

/**
 * The room the home ring floats in: haze at two depths that part as the ring turns, and a lit
 * floor that follows the camera. Two fbm calls of three octaves per pixel, and ten motes while
 * the ring is idle, drawn by two `RING_STAGE_MOTES_SHADER` children in declaration order.
 * Dark: light only, on black, drawn with a screen blend over the backdrop, so black leaves it untouched.
 * Light: the same light turned into plum shade, on white, drawn with a multiply blend, so white leaves it untouched.
 */
const ringStageSksl = (light: boolean) => `
uniform float2 uResolution;
uniform float uTime;
uniform float2 uCenter;
uniform float uRadius;
uniform float uDrop;
uniform float uSpin;
uniform float uTilt;
uniform float uRoll;
uniform float uRush;
uniform float3 uTint;
uniform float uIdle;
uniform shader uMotesA;
uniform shader uMotesB;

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
  float2 fromCenter = pos - uCenter;
  float2 uv = fromCenter / uResolution.y;
  float t = uTime * 0.05;

  // Two depths of one haze. Both follow the ring, the far one slowly and the near one faster,
  // so a turn slides them past each other. A fast spin stretches the near one sideways.
  float deep = fbm(uv * 1.3 + float2(t - uSpin * 0.15, -t - uTilt * 0.4));
  float2 nearUv = float2(uv.x * (1.0 - 0.25 * abs(uRush)), uv.y) * 2.1;
  float front = fbm(nearUv + float2(-t - uSpin * 0.45, t * 0.7 - uTilt * 1.1) + deep * 1.4 + 7.3);

  // Lavender light, coloured by the card in front.
  float3 glow = mix(float3(0.42, 0.34, 0.58), uTint, 0.4);
  float3 color = float3(0.2, 0.13, 0.34) * smoothstep(0.3, 0.8, deep);
  color = mix(color, glow, smoothstep(0.45, 0.9, front) * 0.7);
  // Brightest round the ring, sinking to the backdrop at the screen edges.
  color *= 0.5 * mix(0.35, 1.0, 1.0 - smoothstep(0.15, 0.6, length(uv)));

  // The floor under the ring: a pool of light and the faint trace of the ring's path. Seen from
  // higher up it opens into a wider ellipse; from level with the ring it thins out and fades.
  float cr = cos(uRoll);
  float sr = sin(uRoll);
  float2 onFloor = float2(fromCenter.x * cr + fromCenter.y * sr, fromCenter.y * cr - fromCenter.x * sr);
  onFloor.y -= cos(uTilt) * uDrop;
  float squash = max(sin(uTilt), 0.05);
  float reach = length(onFloor / float2(uRadius, uRadius * squash));
  float edge = (reach - 1.0) * 7.0;
  float lit = smoothstep(-0.1, 0.3, uTilt);
  color += glow * lit * (exp(-reach * reach * 0.9) * 0.2 + exp(-edge * edge) * 0.08);

  // Left alone, the room comes alive: a light runs round the ring's path with a long tail behind
  // it, and motes rise slowly from the floor, circling the ring.
  if (uIdle > 0.0) {
    float around = atan(onFloor.y / squash, onFloor.x);
    float behind = fract((uTime * 0.3 - around) / 6.2831853);
    float tail = smoothstep(0.0, 0.04, behind) * pow(1.0 - behind, 5.0);
    float light = exp(-edge * edge) * tail * lit * 0.3;
    light += uMotesA.eval(onFloor).r + uMotesB.eval(onFloor).r;
    color += mix(glow, float3(0.88, 0.82, 0.95), 0.5) * light * uIdle;
  }

${
  light
    ? `  float amount = clamp(dot(color, float3(0.333)) * 1.8, 0.0, 1.0);
  float3 shade = mix(float3(0.357, 0.227, 0.549), uTint, 0.4);
  return half4(half3(mix(float3(1.0), shade, amount)), 1.0);`
    : '  return half4(half3(clamp(color, 0.0, 1.0)), 1.0);'
}
}
`

export const RING_STAGE_SHADER = ringStageSksl(false)
export const RING_STAGE_LIGHT_SHADER = ringStageSksl(true)
