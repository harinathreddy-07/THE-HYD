import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { WeatherMode } from './types';

export interface AtmosphericSkyRig {
  mesh: THREE.Mesh;
  uniforms: {
    uTime: { value: number };
    uSunDir: { value: THREE.Vector3 };
    uZenithColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uGroundColor: { value: THREE.Color };
    uSunColor: { value: THREE.Color };
    uCloudOpacity: { value: number };
    uCloudColor: { value: THREE.Color };
    uCloudShade: { value: THREE.Color };
    uStarOpacity: { value: number };
    uMonsoon: { value: number };
  };
  update: (
    timeSec: number,
    sunDir: THREE.Vector3,
    hours: number,
    weather: WeatherMode,
    cameraPos: THREE.Vector3,
  ) => void;
}

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uZenithColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uGroundColor;
  uniform vec3 uSunColor;
  uniform float uCloudOpacity;
  uniform vec3 uCloudColor;
  uniform vec3 uCloudShade;
  uniform float uStarOpacity;
  uniform float uMonsoon;

  varying vec3 vWorldDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.03 + vec2(11.3, 7.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float elev = dir.y;
    vec3 sunDir = normalize(uSunDir);

    // Smooth Rayleigh sky gradient with warm horizon atmospheric scattering
    float h = clamp(elev, 0.0001, 1.0);
    vec3 sky = mix(uHorizonColor, uZenithColor, pow(h, 0.58));

    // Mie forward scatter glow toward sun
    float sunDot = max(dot(dir, sunDir), 0.0001);
    float horizonBand = exp(-abs(elev) * 6.5);
    float mieHalo = pow(sunDot, 5.0) * 0.34 + pow(sunDot, 42.0) * 0.42;
    sky += uSunColor * (mieHalo * (1.0 - uMonsoon * 0.72) + horizonBand * pow(sunDot, 2.2) * 0.25);

    // Crisp sun disc above horizon
    float sunDisc = smoothstep(0.9988, 0.9996, sunDot) * smoothstep(-0.02, 0.04, elev) * (1.0 - uMonsoon * 0.88);
    sky += uSunColor * sunDisc * 2.8;

    // Ground hemisphere fade below horizon
    if (elev < 0.0) {
      sky = mix(uHorizonColor * 0.9, uGroundColor, smoothstep(0.0, -0.25, elev));
    }

    // Drifting multi-layered volumetric-style clouds above horizon
    if (elev > 0.015) {
      vec2 cloudUv = dir.xz / (elev + 0.22);
      vec2 drift = vec2(uTime * 0.012, uTime * 0.004);
      float cBase = fbm(cloudUv * 0.95 + drift);
      float cDetail = fbm(cloudUv * 2.2 - drift * 0.7);
      float density = smoothstep(mix(0.49, 0.24, uMonsoon), mix(0.78, 0.62, uMonsoon), cBase * 0.72 + cDetail * 0.34);

      // Sun-side silver lining & underside ambient shade
      float sunLit = smoothstep(0.25, 0.85, cDetail + sunDot * 0.35);
      vec3 cCol = mix(uCloudShade, uCloudColor, sunLit);
      cCol += uSunColor * pow(sunDot, 8.0) * 0.26 * (1.0 - density * 0.55) * (1.0 - uMonsoon * 0.65);

      float fadeHorizon = smoothstep(0.015, 0.19, elev);
      sky = mix(sky, cCol, density * uCloudOpacity * fadeHorizon);
    }

    // Night stars twinkling lightly
    if (uStarOpacity > 0.01 && elev > 0.06) {
      vec2 sUv = floor(dir.xz / (elev + 0.4) * 180.0);
      float st = hash21(sUv);
      if (st > 0.9965) {
        float tw = 0.65 + 0.35 * sin(uTime * 2.5 + st * 400.0);
        sky += vec3(0.85, 0.9, 1.0) * tw * uStarOpacity * smoothstep(0.06, 0.35, elev);
      }
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export function createAtmosphericSky(): AtmosphericSkyRig {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.5, 0.55, -0.45).normalize() },
    uZenithColor: { value: new THREE.Color(0x285ea8) },
    uHorizonColor: { value: new THREE.Color(0xa9c9e3) },
    uGroundColor: { value: new THREE.Color(0x3a4035) },
    uSunColor: { value: new THREE.Color(0xfff0cc) },
    uCloudOpacity: { value: 0.78 },
    uCloudColor: { value: new THREE.Color(0xffffff) },
    uCloudShade: { value: new THREE.Color(0x91a7be) },
    uStarOpacity: { value: 0.0 },
    uMonsoon: { value: 0.0 },
  };

  const geo = new THREE.SphereGeometry(430, 32, 18);
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;

  const _tmpA = new THREE.Color();
  const _tmpB = new THREE.Color();
  const _tmpC = new THREE.Color();

  const update = (
    timeSec: number,
    sunDir: THREE.Vector3,
    hours: number,
    weather: WeatherMode,
    cameraPos: THREE.Vector3,
  ) => {
    mesh.position.copy(cameraPos);
    uniforms.uTime.value = timeSec;
    uniforms.uSunDir.value.copy(sunDir).normalize();

    const phase = ((hours - 6) / 24) * Math.PI * 2;
    const sunElev = Math.sin(phase);
    const dayT = Math.max(0, Math.min(1, (sunElev + 0.12) / 0.6));
    const goldenT = Math.max(0, 1 - Math.abs(sunElev - 0.14) / 0.34);
    const monsoon = weather === 'monsoon' ? 1.0 : 0.0;
    uniforms.uMonsoon.value = monsoon;

    // Los Santos / GTA 5 rich vibrant blue zenith fading seamlessly into hazy horizon fog
    _tmpA.setHex(0x060b16).lerp(_tmpB.setHex(0x1f62b5), dayT);
    _tmpA.lerp(_tmpC.setHex(0x2d486e), goldenT * 0.45);
    if (monsoon > 0.5) _tmpA.lerp(_tmpC.setHex(0x3a4654), 0.72);
    uniforms.uZenithColor.value.copy(_tmpA);

    _tmpA.setHex(0x0e1627).lerp(_tmpB.setHex(0x9ec0da), dayT);
    _tmpA.lerp(_tmpC.setHex(0xd48e5a), goldenT * 0.62);
    if (monsoon > 0.5) _tmpA.lerp(_tmpC.setHex(0x4b5866), 0.66);
    uniforms.uHorizonColor.value.copy(_tmpA);

    _tmpA.setHex(0x0b0f17).lerp(_tmpB.setHex(0x96b4cc), dayT);
    if (monsoon > 0.5) _tmpA.lerp(_tmpC.setHex(0x4b5866), 0.66);
    uniforms.uGroundColor.value.copy(_tmpA);

    _tmpA.setHex(0x88a5d8).lerp(_tmpB.setHex(0xfff1cf), dayT);
    _tmpA.lerp(_tmpC.setHex(0xff9b45), goldenT * 0.8);
    uniforms.uSunColor.value.copy(_tmpA);

    _tmpA.setHex(0x2d3748).lerp(_tmpB.setHex(0xfffcf5), dayT);
    _tmpA.lerp(_tmpC.setHex(0xffd2a1), goldenT * 0.65);
    if (monsoon > 0.5) _tmpA.lerp(_tmpC.setHex(0x788492), 0.68);
    uniforms.uCloudColor.value.copy(_tmpA);

    _tmpA.setHex(0x0c111d).lerp(_tmpB.setHex(0x889fb5), dayT);
    _tmpA.lerp(_tmpC.setHex(0x9e6c5c), goldenT * 0.52);
    if (monsoon > 0.5) _tmpA.lerp(_tmpC.setHex(0x36404a), 0.76);
    uniforms.uCloudShade.value.copy(_tmpA);

    uniforms.uCloudOpacity.value = monsoon > 0.5 ? 0.92 : 0.72;
    uniforms.uStarOpacity.value = (1 - dayT) * (1 - monsoon * 0.85);
  };

  return { mesh, uniforms, update };
}

export interface RealisticWaterSurface {
  material: THREE.ShaderMaterial;
  update: (
    timeSec: number,
    sunDir: THREE.Vector3,
    sunColor: number,
    skyHorizon: THREE.Color,
    skyZenith: THREE.Color,
    fogColor: number,
    fogDensity: number,
    weather: WeatherMode,
  ) => void;
}

const WATER_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uZenithColor;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform float uIsEllipse;
  uniform vec2 uCenter;
  uniform vec2 uRadii;
  uniform float uMonsoon;

  varying vec3 vWorldPos;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float waveHeight(vec2 p, float t) {
    float h = 0.0;
    h += vnoise(p * 0.42 + vec2(t * 0.36, t * 0.14)) * 0.50;
    h += vnoise(p * 0.88 - vec2(t * 0.25, -t * 0.31)) * 0.30;
    h += vnoise(p * 1.95 + vec2(-t * 0.18, t * 0.48)) * 0.20;
    return h;
  }

  void main() {
    vec2 wp = vWorldPos.xz;
    float eps = 0.35;
    float t = uTime * mix(1.0, 1.9, uMonsoon);
    float hc = waveHeight(wp, t);
    float hx = waveHeight(wp + vec2(eps, 0.0), t);
    float hz = waveHeight(wp + vec2(0.0, eps), t);
    float amp = mix(0.28, 0.46, uMonsoon);
    vec3 N = normalize(vec3((hc - hx) * amp / eps, 1.0, (hc - hz) * amp / eps));

    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 R = reflect(-V, N);
    float ndv = max(dot(N, V), 0.0);
    float fresnel = pow(1.0 - ndv, 3.6);
    fresnel = clamp(0.10 + fresnel * 0.85, 0.0, 0.94);

    // Distance to shoreline for emerald shallow tint & soft white foam edge
    float edgeDist = 0.0;
    if (uIsEllipse > 0.5) {
      vec2 rel = (wp - uCenter) / uRadii;
      float e = length(rel);
      float island = length(wp - uCenter) / 8.5;
      edgeDist = min(1.0 - e, island - 0.98);
      if (e > 1.01) discard;
    } else {
      edgeDist = 1.0 - abs(vUv.y - 0.5) * 2.0;
    }

    vec3 shallowCol = vec3(0.14, 0.38, 0.39);
    vec3 deepCol = vec3(0.04, 0.16, 0.26);
    float shallowT = 1.0 - smoothstep(0.0, 0.28, edgeDist);
    vec3 baseWater = mix(deepCol, shallowCol, shallowT);

    // Sky reflection gradient
    float refH = clamp(R.y, 0.0, 1.0);
    vec3 skyRefl = mix(uHorizonColor, uZenithColor, pow(refH, 0.65));

    // Crisp sun specular sparkle glints
    vec3 L = normalize(uSunDir);
    vec3 H = normalize(L + V);
    float ndh = max(dot(N, H), 0.0);
    float specBroad = pow(ndh, 42.0) * 0.28 * (1.0 - uMonsoon * 0.72);
    float specSpark = pow(ndh, 320.0) * 1.45 * (1.0 - uMonsoon * 0.85);

    vec3 col = mix(baseWater, skyRefl, fresnel);
    col += uSunColor * (specBroad + specSpark);

    // Subtle animated shoreline foam
    float foamMask = smoothstep(0.09, 0.0, edgeDist) * smoothstep(0.32, 0.68, hc);
    col = mix(col, mix(vec3(0.84, 0.9, 0.92), uHorizonColor, 0.35), foamMask * 0.62);

    // Raindrop ripple ring shimmer in monsoon
    if (uMonsoon > 0.2) {
      float rip = sin(vnoise(wp * 2.4 + t * 0.8) * 18.0 - t * 6.0);
      col += vec3(0.05) * smoothstep(0.92, 0.99, rip) * uMonsoon;
    }

    // Distance exponential fog matching scene.fog
    float camDist = length(cameraPosition - vWorldPos);
    float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * camDist * camDist);
    col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createRealisticWaterMaterial(
  isEllipse: boolean,
  centerX: number,
  centerZ: number,
  rx: number,
  rz: number,
): RealisticWaterSurface {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.5, 0.6, -0.4).normalize() },
    uSunColor: { value: new THREE.Color(0xfff0cc) },
    uHorizonColor: { value: new THREE.Color(0x9ec5e3) },
    uZenithColor: { value: new THREE.Color(0x1f5ca8) },
    uFogColor: { value: new THREE.Color(0x99b9d1) },
    uFogDensity: { value: 0.0042 },
    uIsEllipse: { value: isEllipse ? 1.0 : 0.0 },
    uCenter: { value: new THREE.Vector2(centerX, centerZ) },
    uRadii: { value: new THREE.Vector2(rx, rz) },
    uMonsoon: { value: 0.0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: WATER_VERTEX_SHADER,
    fragmentShader: WATER_FRAGMENT_SHADER,
    fog: false,
  });

  const update = (
    timeSec: number,
    sunDir: THREE.Vector3,
    sunColor: number,
    skyHorizon: THREE.Color,
    skyZenith: THREE.Color,
    fogColor: number,
    fogDensity: number,
    weather: WeatherMode,
  ) => {
    uniforms.uTime.value = timeSec;
    uniforms.uSunDir.value.copy(sunDir).normalize();
    uniforms.uSunColor.value.setHex(sunColor);
    uniforms.uHorizonColor.value.copy(skyHorizon);
    uniforms.uZenithColor.value.copy(skyZenith);
    uniforms.uFogColor.value.setHex(fogColor);
    uniforms.uFogDensity.value = fogDensity;
    uniforms.uMonsoon.value = weather === 'monsoon' ? 1.0 : 0.0;
  };

  return { material, update };
}

// GTA 5 Los Santos Cinematic Color Grade ShaderPass (subtle split tone + contrast + vignette)
const GTA_COLOR_GRADE_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uContrast: { value: 1.07 },
    uSaturation: { value: 1.14 },
    uVignette: { value: 0.24 },
    uWarmth: { value: 0.045 },
    uCoolShadows: { value: 0.03 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uVignette;
    uniform float uWarmth;
    uniform float uCoolShadows;
    varying vec2 vUv;

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 c = tex.rgb;

      // Subtle warm highlight / cool shadow split-toning inspired by GTA V daylight grading
      float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c += vec3(uWarmth, uWarmth * 0.45, -uWarmth * 0.35) * smoothstep(0.35, 0.95, luma);
      c += vec3(-uCoolShadows * 0.4, uCoolShadows * 0.15, uCoolShadows) * (1.0 - smoothstep(0.0, 0.55, luma));

      // Gentle cinematic contrast around midpoint
      c = max(vec3(0.0), (c - 0.5) * uContrast + 0.5);

      // Vibrance / saturation lift
      float l2 = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l2), c, uSaturation);

      // Subtle lens vignette
      vec2 d = vUv - 0.5;
      float vig = 1.0 - dot(d, d) * uVignette * 2.2;
      c *= clamp(vig, 0.65, 1.0);

      gl_FragColor = vec4(clamp(c, 0.0, 1.0), tex.a);
    }
  `,
};

export interface PostFxPipeline {
  composer: EffectComposer;
  bloomPass: UnrealBloomPass;
  gradePass: ShaderPass;
  resize: (width: number, height: number, pixelRatio: number) => void;
}

export function createPostFxPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
): PostFxPipeline {
  const size = new THREE.Vector2();
  renderer.getSize(size);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, size.x * 0.5), Math.max(1, size.y * 0.5)),
    0.26, // subtle tasteful glow on sun glints, headlights, streetlamps, neon towers
    0.45,
    0.88,
  );
  composer.addPass(bloomPass);

  const gradePass = new ShaderPass(GTA_COLOR_GRADE_SHADER);
  composer.addPass(gradePass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  const resize = (width: number, height: number, pixelRatio: number) => {
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
    bloomPass.resolution.set(Math.max(1, width * 0.5), Math.max(1, height * 0.5));
  };

  return { composer, bloomPass, gradePass, resize };
}
