import * as T from "three";
import { makeFoldedRibbon, afterPaint } from "./foldedGeometry";
import etchedLand from "./engraved-land.webp?url";

import studioAtlas from "./silver-studio.webp?url";

function makeSoftShadow() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.scale(2, 1);
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 62);
  gradient.addColorStop(0, "rgba(28,31,32,.64)");
  gradient.addColorStop(0.32, "rgba(35,38,40,.34)");
  gradient.addColorStop(0.72, "rgba(40,43,46,.07)");
  gradient.addColorStop(1, "rgba(40,43,46,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}

export async function startFoldedStudio(
  canvas: HTMLCanvasElement,
  signal?: AbortSignal,
) {
  const loader = new T.TextureLoader();
  const [environment, geography, geometry] = await Promise.all([
    loader.loadAsync(studioAtlas),
    loader.loadAsync(etchedLand),
    makeFoldedRibbon(signal),
  ]);
  await afterPaint();
  if (!geometry || signal?.aborted) {
    geometry?.dispose();
    environment.dispose();
    geography.dispose();
    return;
  }
  // An offline-prefiltered CubeUV atlas of the six studio light cards.
  // The linear range [0,4.2] was encoded as sRGB for storage.
  environment.mapping = T.CubeUVReflectionMapping;
  environment.colorSpace = T.SRGBColorSpace;
  environment.generateMipmaps = false;
  environment.minFilter = T.LinearFilter;
  environment.magFilter = T.LinearFilter;
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(1.65, Math.max(1.25, devicePixelRatio)));
  renderer.setClearColor(0xffffff, 0);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.91;
  const scene = new T.Scene();
  scene.environment = environment;
  scene.environmentIntensity = 1.05 * 4.2;
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 35);
  camera.position.set(0.19, 0.48, 7);
  camera.lookAt(0, 0, 0);
  const poses = geometry.morphAttributes.position!;
  const material = new T.MeshStandardMaterial({
    color: 0xcdcfd1,
    metalness: 0.91,
    roughness: 0.29,
    vertexColors: true,
  });
  // Natural Earth's coastlines are etched into the same sheets that form the
  // opening sculpture. Sample the globe pose to keep the finish fixed to metal.
  geometry.setAttribute("engravingDirection", poses[0]);
  const engraving = { value: 0 };
  geography.wrapS = T.RepeatWrapping;
  geography.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  material.onBeforeCompile = (shader) => {
    shader.uniforms.engraving = engraving;
    shader.uniforms.geography = { value: geography };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute vec3 engravingDirection;
        varying vec3 atlasDirection;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        atlasDirection = engravingDirection * vec3(1.0, 1.22, 1.0);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float engraving;
        uniform sampler2D geography;
        varying vec3 atlasDirection;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec3 etch = vec3(0.);
        if (engraving > 0.001) {
          vec3 d = normalize(atlasDirection);
          vec2 atlasUv = vec2(.5 + atan(d.x, d.z) / 6.2831853 + 118.0/360.0, .5 + asin(d.y) / 3.14159265);
          etch = texture2D(geography, atlasUv).rgb * engraving;
          diffuseColor.rgb *= 1. - .53*etch.r - .24*etch.g;
        }`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        roughnessFactor += .19*etch.r;`,
      )
      .replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
        reflectedLight.indirectSpecular *= 1. - .32*etch.r;`,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      vec3 inlay = mix(vec3(.035,.039,.041),vec3(.73,.75,.76),etch.r);
      outgoingLight = mix(outgoingLight,inlay,smoothstep(.12,.78,etch.b)*engraving);
      #include <opaque_fragment>`,
    );
  };
  const sculpture = new T.Mesh(geometry, material);
  scene.add(sculpture);
  const sky = new T.HemisphereLight(0xf9fcff, 0xc9c7c2, 0.66);
  scene.add(sky);
  const main = new T.DirectionalLight(0xfffcf6, 1.25);
  main.position.set(-3.6, 5.2, 4.7);
  scene.add(main);
  const rim = new T.DirectionalLight(0xf3f8ff, 0.85);
  rim.position.set(3.2, 3.6, -4);
  scene.add(rim);
  const shadowTexture = makeSoftShadow();
  const shadow = new T.Mesh(
    new T.PlaneGeometry(3.4, 0.29),
    new T.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      opacity: 0.4,
    }),
  );
  shadow.quaternion.copy(camera.quaternion);
  scene.add(shadow);

  const surface = [geometry.getAttribute("position"), ...poses];
  const weights = new Float32Array(5);
  const screenUp = new T.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const yaw = [-0.27, 0.26, -0.3, 0.14, -0.33],
    pitch = [-0.13, 0.17, -0.08, -0.13, -0.12],
    bank = [-0.18, 0.19, 0.14, -0.16, 0.27];
  const mean = (values: number[]) =>
    values.reduce((sum, v, i) => sum + v * weights[i], 0);
  const up = new T.Vector3();
  const inverse = new T.Quaternion();
  let phase = 0,
    routePosition = 0,
    visible = true,
    raf = 0,
    width = 0,
    height = 0;
  function draw() {
    raf = 0;
    if (!visible || document.hidden || !width || !height) return;
    // Keep the latitudes coherent through the place notes while allowing
    // the terrestrial engraving and bearing to travel independently.
    const globe =
      T.MathUtils.smoothstep(phase, 0.57, 0.94) *
      (1 - T.MathUtils.smoothstep(phase, 1.4, 1.85));
    const foldPhase = T.MathUtils.lerp(phase, 1, globe * 0.97);
    engraving.value = globe;
    const leg = Math.min(3, Math.floor(foldPhase)),
      t = foldPhase - leg;
    // A common tangent on both sides of each chapter keeps the model
    // moving through the keyed poses as the reader scrolls past them.
    const t2 = t * t,
      t3 = t * t2,
      h10 = t3 - 2 * t2 + t,
      h11 = t3 - t2;
    const slope = 0.24;
    weights.fill(0);
    weights[Math.max(0, leg - 1)] -= slope * h10;
    weights[leg] += 2 * t3 - 3 * t2 + 1 - slope * h11;
    weights[leg + 1] += -2 * t3 + 3 * t2 + slope * h10;
    weights[Math.min(4, leg + 2)] += slope * h11;
    const influences = sculpture.morphTargetInfluences!;
    for (let i = 0; i < 4; i++) influences[i] = weights[i + 1];
    const stops = [104.0668, 120.9807, 281.0618, 113.475, 287.7113];
    const segment = Math.min(3, Math.floor(routePosition));
    const across = T.MathUtils.smootherstep(routePosition - segment, 0, 1);
    const longitude = T.MathUtils.lerp(
      stops[segment],
      stops[segment + 1],
      across,
    );
    sculpture.rotation.set(
      mean(pitch) + globe * 0.16,
      T.MathUtils.lerp(mean(yaw), T.MathUtils.degToRad(118 - longitude), globe),
      mean(bank),
      "ZXY",
    );
    const framing = 1 + 0.19 * Math.sin(Math.PI * t) ** 2;
    sculpture.scale.setScalar(framing);

    // Follow the lowest point of the folded leaves, including between the
    // authored shapes. Sampling the contour keeps the shadow in contact.
    up.copy(screenUp).applyQuaternion(
      inverse.copy(sculpture.quaternion).invert(),
    );
    let low = Infinity;
    for (let i = 0; i < surface[0].count; i += 43) {
      let projected = 0;
      for (let j = 0; j < surface.length; j++) {
        if (!weights[j]) continue;
        const v = surface[j];
        projected +=
          weights[j] * (v.getX(i) * up.x + v.getY(i) * up.y + v.getZ(i) * up.z);
      }
      low = Math.min(low, projected);
    }
    shadow.position.copy(screenUp).multiplyScalar(low * framing - 0.055);
    shadow.position.z -= 0.22;
    renderer.render(scene, camera);
  }
  function request() {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(draw);
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const aspect = width / height;
    const h = Math.max(3.88, 3.98 / aspect);
    camera.top = h / 2;
    camera.bottom = -h / 2;
    camera.right = (h * aspect) / 2;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    request();
  }
  await afterPaint();
  await renderer.compileAsync(scene, camera);
  await afterPaint();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) request();
  });
  visibility.observe(canvas);
  document.addEventListener("visibilitychange", request);
  resize();
  draw();
  return {
    setPhase(value: number, stop = 0) {
      phase = Math.min(4, Math.max(0, value));
      routePosition = Math.max(0, Math.min(4, stop));
      request();
    },
    dispose() {
      visible = false;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", request);
      geometry.dispose();
      material.dispose();
      geography.dispose();
      environment.dispose();
      shadowTexture.dispose();
      shadow.geometry.dispose();
      shadow.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
