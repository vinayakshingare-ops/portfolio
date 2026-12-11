import { HAIR_STRAND_COUNT } from "./verletHair";

export const STAR_VERTEX_SHADER = `
  uniform float uTime;
  uniform float uWarp;
  uniform float uPixelRatio;

  attribute float aSize;
  attribute float aSpeed;
  attribute vec3 aColor;
  attribute float aBright;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vBright;

  void main() {
    vColor = aColor;
    vBright = aBright;

    vec3 pos = position;
    float depth = 50.0;
    float travel = uTime * (0.34 * aSpeed) + uWarp * 22.0 * aSpeed;
    pos.z = mod(pos.z + travel + depth * 0.5, depth) - depth * 0.5;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.68 + 0.32 * sin(uTime * (1.1 + aSpeed * 1.7) + pos.x * 3.7 + pos.y * 2.9);
    float depthFade = smoothstep(-depth * 0.5, -6.0, pos.z) * smoothstep(2.0, -2.5, pos.z);
    vAlpha = twinkle * depthFade;

    gl_PointSize = aSize * uPixelRatio * (22.0 / -mvPosition.z) * (1.0 + uWarp * 0.9);
  }
`;

export const STAR_FRAGMENT_SHADER = `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vBright;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    float core = exp(-dist * 10.0);
    float halo = pow(max(0.0, 1.0 - dist * 2.0), 3.0) * 0.55;

    float flare = 0.0;
    if (vBright > 0.80) {
      float fx = exp(-abs(uv.x) * 28.0) * exp(-abs(uv.y) * 5.0);
      float fy = exp(-abs(uv.y) * 28.0) * exp(-abs(uv.x) * 5.0);
      flare = (fx + fy) * 0.42;
    }

    float intensity = core + halo + flare;
    gl_FragColor = vec4(vColor, intensity * vAlpha);
  }
`;

export const NEBULA_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const NEBULA_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform vec2 uMouse;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.03;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv - 0.5;
    uv += uMouse * 0.016;

    float t = uTime * 0.025;

    vec2 q = vec2(
      fbm(uv * 2.4 + vec2(t, -t * 0.6)),
      fbm(uv * 2.4 + vec2(-t * 0.5, t * 0.8) + 4.2)
    );
    vec2 r = vec2(
      fbm(uv * 3.1 + 1.4 * q + vec2(1.7, 9.2) + t * 0.4),
      fbm(uv * 3.1 + 1.4 * q + vec2(8.3, 2.8) - t * 0.3)
    );
    float f = fbm(uv * 2.6 + r * 1.2);

    float band = exp(-pow((uv.y - uv.x * 0.42) * 3.2, 2.0));

    vec3 deepVoid = vec3(0.002, 0.003, 0.009);
    vec3 indigoDust = vec3(0.012, 0.020, 0.065);
    vec3 cyanGlow = vec3(0.010, 0.105, 0.190);
    vec3 violetGlow = vec3(0.105, 0.025, 0.185);
    vec3 warmCore = vec3(0.09, 0.06, 0.13);

    vec3 col = deepVoid;
    col += indigoDust * band * (0.35 + f * 0.45);
    col += cyanGlow * smoothstep(0.45, 0.90, q.x) * (0.28 + band * 0.32);
    col += violetGlow * smoothstep(0.46, 0.92, r.y) * (0.30 + band * 0.30);
    col += warmCore * pow(f, 3.2) * band * 0.30;

    float vignette = 1.0 - smoothstep(0.28, 0.88, length(uv));
    col *= mix(0.28, 1.0, vignette);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const HOLOGRAM_VERTEX_SHADER = `
  uniform float uExplode;

  varying vec2 vUv;
  varying float vRimFactor;

  void main() {
    vUv = uv;
    vec3 pos = position;

    float distFromCenter = length((uv - vec2(0.5, 0.48)) * vec2(1.35, 1.0));
    vRimFactor = smoothstep(0.28, 0.65, distFromCenter);

    pos.z += uExplode * 0.45;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const HOLOGRAM_FRAGMENT_SHADER = `
  uniform sampler2D uTexture;
  uniform float uTime;
  uniform float uExplode;

  varying vec2 vUv;
  varying float vRimFactor;

  void main() {
    // 100% crisp, high-quality original portrait without dark crushed shades or HDR clipping
    vec4 tex = texture2D(uTexture, vUv);
    float luma = dot(tex.rgb, vec3(0.2126, 0.7152, 0.0722));

    float lumaAlpha = smoothstep(0.032, 0.145, luma);
    float coreSilhouette = 1.0 - smoothstep(0.12, 0.25, length((vUv - vec2(0.50, 0.50)) * vec2(1.75, 1.05)));
    float solidAlpha = max(lumaAlpha, coreSilhouette);
    float edgeFade = 1.0 - smoothstep(0.37, 0.50, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5) * 1.08));

    vec3 col = tex.rgb;

    // Natural traveling cosmic energy wave in lighting ONLY (no pixel movement)
    float energyWave = 0.5 + 0.5 * sin(vUv.x * 6.0 - uTime * 1.35 + vUv.y * 4.0);
    float hairAndAura = smoothstep(0.22, 0.68, vRimFactor) + smoothstep(0.68, 0.85, vUv.y) * 0.45;
    col *= 1.0 + energyWave * 0.14 * clamp(hairAndAura, 0.0, 1.0) * smoothstep(0.15, 0.65, luma);

    // Balanced blue-left / purple-right neon rim highlights
    float leftSide = smoothstep(0.56, 0.20, vUv.x);
    float rightSide = smoothstep(0.44, 0.80, vUv.x);
    float rimPulse = 0.86 + 0.14 * sin(uTime * 1.15);
    float rimIntensity = smoothstep(0.25, 0.75, luma) * smoothstep(0.25, 0.70, vRimFactor);

    vec3 cyanRim = vec3(0.08, 0.72, 1.0);
    vec3 purpleRim = vec3(0.62, 0.22, 1.0);
    col += cyanRim * leftSide * rimIntensity * 0.10 * rimPulse;
    col += purpleRim * rightSide * rimIntensity * 0.10 * rimPulse;

    // Animated cosmic reflection sweep across dark sunglasses lenses
    float lensLeft = smoothstep(0.39, 0.42, vUv.x) * (1.0 - smoothstep(0.47, 0.495, vUv.x));
    float lensRight = smoothstep(0.505, 0.53, vUv.x) * (1.0 - smoothstep(0.585, 0.61, vUv.x));
    float lensY = smoothstep(0.50, 0.525, vUv.y) * (1.0 - smoothstep(0.575, 0.60, vUv.y));
    float lensMask = (lensLeft + lensRight) * lensY * (1.0 - smoothstep(0.16, 0.36, luma));

    float sweepPos = fract(uTime * 0.14) * 1.4 - 0.2;
    float glint = exp(-pow((vUv.x - 0.5 + (vUv.y - 0.55) * 0.8 - (sweepPos - 0.5) * 0.45) * 28.0, 2.0));
    vec3 lensTint = mix(cyanRim, purpleRim, smoothstep(0.40, 0.60, vUv.x));
    col += lensTint * glint * lensMask * 0.32;

    float explodeFade = 1.0 - smoothstep(0.0, 0.14, uExplode);
    float alpha = solidAlpha * edgeFade * explodeFade * 0.96;
    if (alpha < 0.01) discard;

    gl_FragColor = vec4(col, alpha);
  }
`;

// Ambient floating blue & purple particles with depth and subtle motion trails
export const AMBIENT_PARTICLE_VERTEX_SHADER = `
  uniform float uTime;
  uniform float uExplode;
  uniform float uPixelRatio;

  attribute float aSize;
  attribute float aSpeed;
  attribute float aPhase;
  attribute float aTrailOffset;
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vTrail;

  vec3 computeDrift(vec3 basePos, float t, float speed, float phase) {
    vec3 p = basePos;
    float s = speed * 0.85;
    // Smooth, continuous sine & cosine traveling wave motion across 3D space
    p.x += cos(basePos.y * 0.95 + t * 0.75 * s + phase) * 0.36
         + sin(basePos.z * 0.70 - t * 0.45 * s + phase * 1.3) * 0.18;
    p.y += sin(basePos.x * 0.85 - t * 0.90 * s + phase) * 0.32
         + cos(basePos.z * 0.65 + t * 0.55 * s + phase * 0.7) * 0.16;
    p.z += sin(basePos.x * 0.60 + basePos.y * 0.60 - t * 0.65 * s + phase) * 0.28;
    return p;
  }

  void main() {
    vColor = aColor;
    vTrail = aTrailOffset;

    // Sample slightly behind in time for trail nodes to form organic wisps
    float tSample = uTime - aTrailOffset * 0.28;
    vec3 pos = computeDrift(position, tSample, aSpeed, aPhase);

    if (uExplode > 0.001) {
      float easeOut = 1.0 - pow(1.0 - uExplode, 2.2);
      vec3 dir = normalize(pos + vec3(0.001, 0.001, 0.5));
      pos += dir * easeOut * (4.5 + aSpeed * 4.0);
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float sparkle = 0.55 + 0.45 * sin(uTime * (2.0 + aSpeed * 2.2) + aPhase * 8.0);
    float trailShrink = mix(1.0, 0.35, aTrailOffset);
    float explodeFade = 1.0 - smoothstep(0.35, 0.95, uExplode);

    gl_PointSize = aSize * trailShrink * uPixelRatio * (10.5 / -mvPosition.z) * (0.75 + 0.3 * sparkle);
    vAlpha = sparkle * mix(0.78, 0.12, aTrailOffset) * explodeFade;
  }
`;

export const AMBIENT_PARTICLE_FRAGMENT_SHADER = `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vTrail;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;

    // Smooth circular Gaussian glow (no sharp edges)
    float glow = exp(-dist * dist * 18.0) * smoothstep(0.5, 0.25, dist);

    gl_FragColor = vec4(vColor * 1.05, glow * vAlpha);
  }
`;

// Click-to-vanish spark burst + subtle outer aura wisps
export const PORTRAIT_SPARK_VERTEX_SHADER = `
  uniform float uTime;
  uniform float uExplode;
  uniform float uPixelRatio;

  attribute vec3 aColor;
  attribute float aSize;
  attribute float aLuma;
  attribute vec2 aUv;
  attribute vec3 aBurstDir;
  attribute float aSeed;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vExplode;

  void main() {
    vColor = aColor;
    vExplode = uExplode;

    vec3 pos = position;

    float distFromCenter = length((aUv - vec2(0.5, 0.48)) * vec2(1.35, 1.0));
    float isBorder = smoothstep(0.24, 0.48, distFromCenter) * (1.0 - smoothstep(0.52, 0.90, aLuma));
    float borderWeight = clamp(isBorder, 0.0, 1.0);

    // Smooth, flowing sine & cosine traveling wave on outer energy & border particles
    float waveY = sin(pos.x * 1.45 - uTime * 1.55 + pos.y * 0.75 + aSeed * 1.5);
    float waveX = cos(pos.y * 1.35 + uTime * 1.20 - pos.x * 0.65 + aSeed * 1.2);
    float waveZ = sin(pos.x * 1.15 + pos.y * 1.05 - uTime * 1.35);

    pos.x += waveX * 0.105 * borderWeight;
    pos.y += waveY * 0.135 * borderWeight;
    pos.z += waveZ * 0.150 * borderWeight;

    // Whole character separates into expanding small particles while zooming in
    if (uExplode > 0.001) {
      float easeExpand = pow(uExplode, 1.35);
      float swirlAngle = uExplode * (0.45 + (aSeed - 0.5) * 1.4);
      vec3 burst = aBurstDir;
      float s = sin(swirlAngle);
      float c = cos(swirlAngle);
      burst.xy = mat2(c, -s, s, c) * burst.xy;

      // Separate particles outward radially with staggered depth so the silhouette visibly breaks apart
      pos.xy += burst.xy * easeExpand * (1.2 + aSeed * 3.4);
      pos.z += burst.z * easeExpand * (0.25 + aSeed * 1.35);

      // Keep original character colors vibrant on the separating particles, with subtle electric spark boost
      vec3 sparkTint = mix(vec3(0.35, 0.92, 1.0), vec3(0.82, 0.48, 1.0), aSeed);
      vColor = mix(vColor * 1.35, sparkTint * 1.45, smoothstep(0.15, 0.75, uExplode));
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float idleSize = aSize * (0.65 + 0.3 * sin(uTime * 1.8 + aSeed * 10.0));
    float sparkSize = aSize * (0.85 + aSeed * 0.65);
    gl_PointSize = mix(idleSize, sparkSize, smoothstep(0.0, 0.15, uExplode)) * uPixelRatio * (11.5 / -mvPosition.z);

    float idleAlpha = borderWeight * clamp(aLuma * 0.95, 0.0, 0.55) * (0.65 + 0.35 * sin(uTime * 2.0 + aSeed * 15.0));
    float burstReveal = smoothstep(0.0, 0.06, uExplode);
    float burstFadeOut = 1.0 - smoothstep(0.68, 1.0, uExplode);
    float sparkFlicker = mix(1.0, 0.7 + 0.3 * sin(uTime * 20.0 + aSeed * 50.0), smoothstep(0.25, 0.95, uExplode));
    float burstAlpha = clamp(aLuma * 1.65, 0.35, 1.0) * burstFadeOut * sparkFlicker;

    vAlpha = mix(idleAlpha, burstAlpha, burstReveal);
  }
`;

export const PORTRAIT_SPARK_FRAGMENT_SHADER = `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vExplode;

  void main() {
    if (vAlpha < 0.01) discard;
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;

    float core = smoothstep(0.5, 0.04, dist);
    float glow = pow(core, mix(2.1, 2.7, vExplode));

    gl_FragColor = vec4(vColor * (1.1 + vExplode * 0.65), glow * vAlpha);
  }
`;
