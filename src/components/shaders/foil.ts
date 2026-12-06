/** Uniforms of `FOIL_SHADER`. Its one child shader, `image`, is the card as printed, sized in points. */
export type FoilUniforms = {
  /** Size of the card in points. */
  size: [number, number]
  /** Where the light stands over the card: 0 to 1 across and down it, and beyond for a light off the edge. */
  light: [number, number]
  /** How much of the stamp is there: 0 leaves the card as printed, 1 is the full foil. */
  amount: number
  /** Colour of the metal. */
  metal: [number, number, number]
  /** Height of the picture at the top of the card, in points; 0 when the card has none. */
  picture: number
}

// Hot foil stamping: the metal is pressed into the card where the picture is dark or finely drawn,
// so the card's own artwork decides where it shines.
// The stamp is lit like metal: broad bright and dark bands that slide as the light moves, a tight
// highlight near the light, a brushed grain, and a pressed rim where foil meets paper.
// Nothing here runs on a clock: a light held still gives a still frame.
export const FOIL_SHADER = `
uniform shader image;
uniform float2 size;
uniform float2 light;
uniform float amount;
uniform float3 metal;
uniform float picture;

float luma(float2 p) {
  return dot(image.eval(p).rgb, float3(0.299, 0.587, 0.114));
}

float hash(float2 p) {
  return fract(sin(dot(p, float2(127.1, 311.7))) * 43758.5453);
}

// Share of the foil that takes at a given brightness of the print: its dark detail.
float stamp(float l) {
  return 1.0 - smoothstep(0.18, 0.42, l);
}

half4 main(float2 xy) {
  float4 base = image.eval(xy);
  if (amount <= 0.0) {
    return half4(base);
  }

  float k = size.x / 320.0;
  float e = 0.9 * k;
  float lC = dot(base.rgb, float3(0.299, 0.587, 0.114));
  float lL = luma(xy - float2(e, 0.0));
  float lR = luma(xy + float2(e, 0.0));
  float lU = luma(xy - float2(0.0, e));
  float lD = luma(xy + float2(0.0, e));

  // Dark areas take the foil whole; so do drawn lines, found where the brightness changes fast.
  float lines = smoothstep(0.10, 0.30, length(float2(lR - lL, lD - lU)));
  // Only the picture is stamped; it stops short of the panel, whose edge is not a drawn line.
  float inPicture = 1.0 - smoothstep(picture - 6.0 * k, picture - 2.0 * k, xy.y);
  float mask = max(stamp(lC), lines) * inPicture * amount;

  // The stamp is pressed in: its slope turns the surface toward or away from the light.
  float2 slope = float2(stamp(lR) - stamp(lL), stamp(lD) - stamp(lU)) * inPicture;
  float2 cell = floor(xy / (0.7 * k));
  float2 grain = float2(hash(cell), hash(cell + 7.0)) - 0.5;
  float3 n = normalize(float3(-slope * 2.5 + grain * 0.3, 1.0));

  float2 uv = xy / size;
  float2 toLight = (light - uv) * float2(1.0, size.y / size.x);
  float3 h = normalize(normalize(float3(toLight, 0.55)) + float3(0.0, 0.0, 1.0));
  float facing = max(dot(n, h), 0.0);
  float sheen = pow(facing, 18.0);
  float glint = pow(facing, 90.0);
  // A metal mirrors the room in broad bands, dark where it faces away from the light.
  float bands = 0.5 + 0.5 * cos(6.283185 * dot(uv - light, float2(0.8, 0.6)) * 1.3);

  float3 foil = metal * (0.30 + 0.55 * bands + 0.7 * sheen) + float3(glint * 0.6);
  // The paper gives a little at the rim of the stamp and takes a trace of the light itself.
  float rim = length(slope) * (1.0 - mask) * amount;
  float3 paper = base.rgb * (1.0 - 0.25 * rim) + float3(sheen * 0.05 * amount);
  return half4(half3(mix(paper, foil, mask)), half(base.a));
}
`
