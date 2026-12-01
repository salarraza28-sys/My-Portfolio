import * as THREE from 'three';

let cachedGlowTexture: THREE.CanvasTexture | null = null;

export function getGlowTexture(): THREE.CanvasTexture {
  if (cachedGlowTexture) return cachedGlowTexture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(226, 232, 240, 0.95)');
    grad.addColorStop(0.3, 'rgba(148, 163, 184, 0.3)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  cachedGlowTexture = new THREE.CanvasTexture(canvas);
  return cachedGlowTexture;
}

export function measureWord(word: string, font = '800 180px "Inter Tight", "Inter", sans-serif'): number {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return 1000;
  ctx.font = font;
  return Math.max(1, ctx.measureText(word).width);
}

export function sampleWord(
  word: string,
  count: number,
  normWidth: number,
  font = '800 180px "Inter Tight", "Inter", sans-serif'
): Float32Array {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return new Float32Array(count * 3);

  ctx.font = font;
  const w = Math.ceil(ctx.measureText(word).width) + 48;
  const h = 240;
  canvas.width = w;
  canvas.height = h;

  ctx.font = font;
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(word, w / 2, h / 2 + 6);

  const data = ctx.getImageData(0, 0, w, h).data;
  const pts: Array<[number, number]> = [];
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      if (data[(y * w + x) * 4 + 3] > 140) {
        pts.push([x, y]);
      }
    }
  }

  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const p = pts[Math.floor(Math.random() * pts.length)] ?? [w / 2, h / 2];
    out[i * 3] = (p[0] + Math.random() * 1.8 - w / 2) / normWidth;
    out[i * 3 + 1] = -(p[1] + Math.random() * 1.8 - h / 2) / normWidth;
    out[i * 3 + 2] = (Math.random() - 0.5) * 0.03;
  }
  return out;
}

export const HERO_POINTS_VERT = /* glsl */ `
attribute vec3 aTarget;
attribute vec3 aRandom;
attribute float aRand;
uniform float uAssemble;
uniform float uTime;
uniform float uSize;
uniform float uPR;
uniform vec2 uMouse;
varying float vAlpha;
varying float vBright;

void main() {
  float a = smoothstep(aRand * 0.42, aRand * 0.42 + 0.58, uAssemble);
  vec3 p = mix(aRandom, aTarget, a);

  float swirl = 1.0 - a;
  p.xy += vec2(sin(uTime * 1.2 + aRand * 28.0), cos(uTime * 1.05 + aRand * 22.0)) * 0.07 * swirl;

  // Subtle ambient drift
  p += vec3(
    sin(uTime * 1.5 + aRand * 45.0),
    cos(uTime * 1.2 + aRand * 62.0),
    sin(uTime * 0.9 + aRand * 11.0)
  ) * 0.003;

  // Mouse repel in local space
  vec2 d = p.xy - uMouse;
  float f = smoothstep(0.14, 0.0, length(d));
  p.xy += normalize(d + 1e-5) * f * 0.045;
  p.z += f * 0.1;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float s = uSize * (0.55 + aRand * 0.85) * (1.0 + f * 0.5);
  gl_PointSize = s * uPR * (8.0 / max(1.0, -mv.z));
  vAlpha = (0.35 + 0.65 * fract(aRand * 7.13)) * (0.3 + 0.7 * a);
  vBright = 0.78 + 0.22 * sin(uTime * 1.8 + aRand * 55.0) + f * 0.45;
}
`;

export const HERO_POINTS_FRAG = /* glsl */ `
uniform float uOpacity;
uniform vec3 uColor;
varying float vAlpha;
varying float vBright;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(uColor * vBright, a * a * vAlpha * uOpacity);
}
`;

export const PORTRAIT_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/**
 * Smoke-condense shader with red-backdrop chroma key & edge despill
 * for character.png.png (which has a solid crimson/red background).
 */
export const PORTRAIT_FRAG = /* glsl */ `
uniform sampler2D uTex;
uniform float uProgress;
uniform float uTime;
uniform float uLightMode;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(3.1, 1.7);
    a *= 0.5;
  }
  return v;
}

float keyRedBackground(vec3 c) {
  float maxGB = max(c.g, c.b);
  // Pure crimson backdrop has very low green/blue relative to red (ratio < 0.30),
  // whereas skin tones have significant green & blue (ratio > 0.50).
  float gbRatio = maxGB / max(0.001, c.r);
  float isRed = smoothstep(0.34, 0.17, gbRatio) * smoothstep(0.16, 0.36, c.r);
  return 1.0 - isRed;
}

void main() {
  vec2 uv = vUv;
  float t = uTime * 0.12;
  float n = fbm(uv * vec2(3.2, 4.5) + vec2(t * 0.5, -t));
  float n2 = fbm(uv * 8.5 - vec2(0.0, t * 1.8));

  // Condense outward from center-face
  float distFromFace = length((uv - vec2(0.5, 0.62)) * vec2(1.0, 0.82));
  float d = n * 0.58 + n2 * 0.18 + distFromFace * 0.60;
  float thr = uProgress * 1.42 - 0.04;
  float edge = thr - d;

  vec2 warp = vec2(n - 0.5, n2 - 0.5) * 0.045 * (1.0 - smoothstep(0.0, 0.25, edge));
  warp.y -= 0.025 * (1.0 - smoothstep(0.0, 0.3, edge));

  vec4 tex = texture2D(uTex, clamp(uv + warp, 0.002, 0.998));
  float keyedAlpha = keyRedBackground(tex.rgb) * tex.a;

  // Despill only on semi-transparent edge pixels where red backdrop meets hair/suit
  float spill = max(0.0, tex.r - max(tex.g, tex.b) - 0.12);
  vec3 despilled = tex.rgb;
  despilled.r -= spill * (1.0 - keyedAlpha) * 0.7;

  // Gentle contrast & studio grade while keeping natural skin tones
  vec3 graded = mix(despilled, vec3(dot(despilled, vec3(0.299, 0.587, 0.114))), 0.08);

  float solid = smoothstep(0.0, 0.18, edge);
  float wisp = smoothstep(-0.14, 0.0, edge) * (1.0 - solid);
  vec3 darkSmoke = vec3(0.66, 0.70, 0.78) * (0.52 + n2 * 0.85);
  vec3 lightSmoke = vec3(0.76, 0.82, 0.90) * (0.78 + n2 * 0.22);
  vec3 smokeCol = mix(darkSmoke, lightSmoke, uLightMode);
  vec3 col = mix(smokeCol, graded, solid);
  col += mix(vec3(0.88, 0.92, 1.0), vec3(0.35, 0.55, 0.95), uLightMode) * wisp * 0.25;

  // Soft edge vignette on bottom & sides so shoulders blend into mist
  float bottomFade = smoothstep(0.0, 0.14, uv.y);
  float sideFade = smoothstep(0.0, 0.08, uv.x) * smoothstep(1.0, 0.92, uv.x);
  float alpha = keyedAlpha * (solid + wisp * 0.7 * n2) * bottomFade * sideFade;

  if (alpha < 0.004) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

export const VEIL_FRAG = /* glsl */ `
uniform float uTime;
uniform float uAmount;
uniform float uSeed;
uniform float uLightMode;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 p = vUv * vec2(3.2, 2.2) + uSeed;
  float t = uTime * 0.08;
  vec2 q = vec2(fbm(p + vec2(0.0, -t * 1.8)), fbm(p + vec2(5.2, 1.3) - vec2(t * 0.35, t * 1.4)));
  float n = fbm(p + 2.2 * q);
  float dens = smoothstep(0.40, 0.94, n);
  float sx = smoothstep(0.5, 0.16, abs(vUv.x - 0.5));
  float sy = smoothstep(1.0, 0.65, vUv.y) * smoothstep(0.0, 0.18, vUv.y);
  vec3 darkCol = vec3(0.58, 0.62, 0.70) * (0.48 + 0.7 * n);
  vec3 lightCol = vec3(0.78, 0.84, 0.94) * (0.65 + 0.35 * n);
  vec3 col = mix(darkCol, lightCol, uLightMode);
  gl_FragColor = vec4(col, dens * sx * sy * uAmount);
}
`;

export const DUST_VERT = /* glsl */ `
attribute float aRand;
uniform float uTime;
uniform float uPR;
varying float vAlpha;

void main() {
  vec3 p = position;
  p.y += sin(uTime * 0.25 + aRand * 40.0) * 0.25;
  p.x += cos(uTime * 0.18 + aRand * 30.0) * 0.25;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = (1.1 + aRand * 2.0) * uPR * (8.0 / max(1.0, -mv.z));
  vAlpha = (0.18 + aRand * 0.45) * smoothstep(22.0, 4.0, -mv.z);
}
`;

export const DUST_FRAG = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  gl_FragColor = vec4(uColor, smoothstep(0.5, 0.0, d) * vAlpha);
}
`;
