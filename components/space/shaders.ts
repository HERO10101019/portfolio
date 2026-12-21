/** Soft, twinkling star sprites with distance attenuation. */
export const starVertex = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
uniform float uMinSize;
  uniform float uPixelRatio;
  uniform float uTwinkle;
  attribute vec3 aColor;
  attribute float aRand;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;

    float phase = aRand * 6.2831;
    float speed = 0.6 + aRand * 2.2;
    float tw = 1.0 - uTwinkle + uTwinkle * (0.5 + 0.5 * sin(uTime * speed + phase));
    float sizeVar = 0.55 + aRand * aRand * 1.6;

    gl_PointSize = clamp(uSize * sizeVar * uPixelRatio * (10.0 / -mv.z), (uMinSize + aRand * 0.9) * uPixelRatio, 9.0 * uPixelRatio);
    vColor = aColor;
    vAlpha = tw * (0.45 + 0.55 * aRand);
  }
`

export const starFragment = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.0, d);
    float glow = pow(core, 2.6);
    gl_FragColor = vec4(vColor * (0.55 + glow * 1.4), glow * vAlpha * uOpacity);
    #include <colorspace_fragment>
  }
`

/** Orbiting accretion particles — angular velocity follows a Keplerian falloff. */
export const diskVertex = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
uniform float uMinSize;
  uniform float uPixelRatio;
  attribute float aRadius;
  attribute float aAngle;
  attribute float aHeight;
  attribute float aRand;
  varying float vHeat;
  varying float vRand;

  void main() {
    float omega = 0.9 / pow(aRadius, 1.5);
    float a = aAngle + uTime * omega;
    float wobble = sin(uTime * 0.7 + aRand * 20.0) * 0.015;
    vec3 p = vec3(cos(a) * (aRadius + wobble), aHeight, sin(a) * (aRadius + wobble));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(uSize * (0.4 + aRand) * uPixelRatio * (10.0 / -mv.z), 0.0, 6.0 * uPixelRatio);
    vHeat = 1.0 - smoothstep(1.0, 3.2, aRadius);
    vRand = aRand;
  }
`

export const diskFragment = /* glsl */ `
  uniform float uOpacity;
  varying float vHeat;
  varying float vRand;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float a = pow(smoothstep(0.5, 0.0, d), 2.0);
    vec3 hot = vec3(1.0, 0.92, 0.78);
    vec3 cool = vec3(0.95, 0.55, 0.25);
    vec3 col = mix(cool, hot, vHeat);
    gl_FragColor = vec4(col * (0.6 + vHeat), a * uOpacity * (0.35 + 0.65 * vRand));
    #include <colorspace_fragment>
  }
`

/** Faint procedural nebula on the inside of a large sphere. */
export const nebulaVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const nebulaFragment = /* glsl */ `
  uniform vec3 uTintA;
  uniform vec3 uTintB;
  uniform float uIntensity;
  uniform float uTime;
  varying vec3 vDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                   mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                   mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p *= 2.03;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 p = vDir * 2.4 + vec3(0.0, uTime * 0.004, 0.0);
    float n = fbm(p);
    float m = fbm(p * 1.7 + n * 1.3);
    float cloud = smoothstep(0.42, 0.85, m);
    float band = smoothstep(0.75, 0.0, abs(vDir.y + 0.15 * sin(vDir.x * 3.0)));
    vec3 col = mix(uTintA, uTintB, smoothstep(0.3, 0.8, n));
    float alpha = cloud * (0.35 + 0.65 * band) * uIntensity;
    gl_FragColor = vec4(col * alpha, 1.0);
    #include <colorspace_fragment>
  }
`
