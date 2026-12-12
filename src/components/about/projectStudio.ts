import * as T from "three";
import type { createTravelGlobe } from "./travelGlobe";
import { studioTransition } from "./studioTransition";
import { nextFrame } from "./nextFrame";
import { createSignatureModel } from "./signatureModel";
import { handoffs, musicPhase } from "./studioSequence";
import alignmatePrint from "./shadows/alignmate.webp?url";
import studioAtlas from "./silver-studio.webp?url";
import engravedMap from "./engraved-land.webp?url";
import trainingPrint from "./shadows/training.webp?url";
import transportPrint from "./shadows/transport.webp?url";
import graspPrint from "./shadows/emopus-grasp.webp?url";
import globePrint from "./shadows/globe.webp?url";
import phonePrint from "./shadows/glitter.webp?url";
import micPrint from "./shadows/vocal.webp?url";

type Exhibit = {
  group: T.Group;
  pose(progress: number, demonstration?: boolean): void;
  animate?(seconds: number, pointerX: number, pointerY: number): void;
  tap?(seconds: number): void;
};
const smooth = T.MathUtils.smootherstep;

function floorShadow(map: T.Texture) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(6, 6).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  mesh.visible = false;
  return mesh;
}

export function startProjectStudio(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
  zh: boolean,
  signal: AbortSignal,
  showCanvas: (painted: boolean) => void,
) {
  const loader = new T.TextureLoader();
  const labelFamily = getComputedStyle(document.body).fontFamily;
  const prints = [
    globePrint,
    graspPrint,
    phonePrint,
    alignmatePrint,
    trainingPrint,
    transportPrint,
    micPrint,
  ];
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
  const pixelRatio = Math.min(1.6, devicePixelRatio);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.91;
  const scene = new T.Scene();
  const fog = new T.Fog(0xffffff, 9.3, 12.9);
  scene.fog = fog;
  scene.environmentIntensity = 2.9;
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 28);
  camera.position.set(0.08, 2.28, 7.5);
  camera.lookAt(0, -0.03, 0);
  const fill = new T.HemisphereLight(0xfffdf8, 0xc8cbcf, 0.65);
  const key = new T.DirectionalLight(0xfff6e8, 1.8);
  key.position.set(-2.8, 7.8, 3.7);
  const rim = new T.DirectionalLight(0xd8e4fa, 1.1);
  rim.position.set(2.5, 3, -4.8);
  scene.add(fill, key, rim);
  const floorY = -1.29;

  const exhibits: Exhibit[] = [];
  const mounts: T.Group[] = [];
  const shadows: ReturnType<typeof floorShadow>[] = [];
  // Measured minimum Y of each posed mesh used to bake its contact print.
  const contactY = [-1.311, -1.147, -1.096, -1.216, -1.231, -1.076, -1.26];
  const signature = createSignatureModel();
  let globe: Awaited<ReturnType<typeof createTravelGlobe>>;
  let geography: T.Texture;
  let environment: Promise<T.Texture> | undefined;
  function exhibit(index: number, model: Exhibit) {
    const plate = new T.Group();
    plate.visible = false;
    plate.add(model.group);
    mounts[index] = plate;
    exhibits[index] = model;
    scene.add(plate);
  }
  // Reveal the material beneath the dots without blending the globe's back faces.
  // Keep each material's own shader (the printed map also draws its graticules).
  const developed = { value: 1 };
  const studioPaper = { value: new T.Color(1, 1, 1) };
  const paintSample = document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true })!;
  let contactOpacity = 0.23;
  function readTheme() {
    const dark = document.documentElement.classList.contains("dark");
    const page = canvas.closest(".continuum") ?? document.body;
    // Canvas resolves the site's OKLCH background (including a custom hue)
    // into the output-space sRGB used after the globe's tone mapping.
    paintSample.fillStyle = dark ? getComputedStyle(page).backgroundColor : "#fff";
    paintSample.fillRect(0, 0, 1, 1);
    const [r, g, b] = paintSample.getImageData(0, 0, 1, 1).data;
    studioPaper.value.setRGB(r / 255, g / 255, b / 255);
    fog.color.copy(studioPaper.value).convertSRGBToLinear();
    signature.setDark(dark);
    rim.intensity = dark ? 1.55 : 1.1;
    contactOpacity = dark ? 0.52 : 0.23;
  }
  const turns: T.Vector4[] = [];

  let frame = 0,
    visible = true,
    phase = 0,
    station = 0;
  let width = 0,
    height = 0,
    lastTime = 0,
    seconds = 0;
  let entry = window.scrollY > innerHeight * 0.12 ? 1 : 0;
  let beginGlobe: (() => void) | undefined;
  const pointer = new T.Vector2();
  const aim = new T.Vector2();
  const lastFocus: number[] = [];

  function movePointer(event: PointerEvent) {
    if (!visible) return;
    const rect = canvas.getBoundingClientRect();
    aim.set(
      T.MathUtils.clamp((2 * (event.clientX - rect.left)) / rect.width - 1, -1, 1),
      T.MathUtils.clamp(1 - (2 * (event.clientY - rect.top)) / rect.height, -1, 1),
    );
  }
  function ripple(event: PointerEvent) {
    if (phase > 0.28 || event.button !== 0 || event.clientY < 64) return;
    if (event.target instanceof Element && event.target.closest("button, a, input, .sound-dock")) return;
    movePointer(event);
    signature.ripple(aim, seconds);
  }
  function leavePointer(event: PointerEvent) {
    if (!event.relatedTarget) aim.set(0, 0);
  }
  function resetAim() {
    aim.set(0, 0);
  }

  function place(subject: number, shift: number) {
    const mount = mounts[subject],
      model = exhibits[subject];
    mount.visible = true;
    const reading = phase - subject;
    let scale = 1,
      azimuth = 0,
      tilt = 0,
      lift = 0,
      focus = 0;
    switch (subject) {
      case 1:
        focus = station;
        azimuth = -0.05;
        tilt = -0.1;
        scale = 1.08;
        break;
      case 2:
        focus = 0.12 + 0.88 * smooth(reading, -0.25, 0.31);
        azimuth = -0.64 + 0.94 * smooth(reading, -0.32, 0.36);
        tilt = -0.17;
        scale = 1.14;
        lift = 0.025;
        break;
      case 3:
        focus = smooth(reading, -0.48, 0.5);
        tilt = 0.18;
        azimuth = -0.08 + 0.26 * focus;
        lift = 0.07;
        break;
      case 4:
        focus = smooth(reading, -0.4, 0.4);
        tilt = 0.04;
        azimuth = 0.13;
        scale = 1.02;
        break;
      case 5:
        focus = smooth(reading, -0.3, 0.35);
        azimuth = -0.08 + 0.29 * focus;
        break;
      case 6:
        focus = smooth(reading, -0.25, 0.4);
        azimuth = -0.09 + 0.14 * focus;
        break;
      case 7:
        focus = smooth(reading, -0.56, 0.3);
        azimuth = -0.2 + 0.48 * focus;
        tilt = 0.1;
        break;
    }
    if (focus !== lastFocus[subject]) {
      model.pose(focus, subject === 2);
      lastFocus[subject] = focus;
    }
    model.animate?.(seconds, pointer.x, pointer.y);
    const distance = Math.abs(shift),
      attention = 1 - distance;
    const sweep = Math.sin(distance * Math.PI);
    const size = scale * (1 - 0.59 * distance);
    const span = camera.right - camera.left;
    const track = Math.min(2.18, 0.366 * span);
    mount.scale.setScalar(size);
    mount.rotation.set(
      tilt + shift * 0.14 - pointer.y * 0.026 * attention,
      azimuth + shift * 0.91 + pointer.x * 0.064 * attention,
      -0.075 * shift * sweep,
      "YXZ",
    );
    mount.position.set(
      shift * track + pointer.x * 0.065 * attention,
      lift + (1 - size) * floorY + pointer.y * 0.024 * attention + 0.13 * shift * sweep,
      -4.1 * smooth(distance, 0, 1),
    );
    turns[subject].set(
      shift,
      (0.5 + mount.position.x / span) * canvas.width,
      canvas.height / 2,
      1 / (pixelRatio * Math.max(4.3, height * 0.012)),
    );
    const contact = shadows[subject - 1];
    contact.visible = true;
    contact.material.opacity = contactOpacity * attention ** 2;
    contact.scale.setScalar(size);
    contact.rotation.y = mount.rotation.y;
    contact.position.set(
      mount.position.x,
      mount.position.y + (contactY[subject - 1] - 0.005) * size,
      mount.position.z,
    );
  }

  function opening() {
    const t = globe ? smooth(phase, handoffs[0][0], handoffs[0][1]) : 0;
    const turn = T.MathUtils.clamp(phase / 0.51, 0, 1);
    if (t > 0 && globe) {
      place(1, 0);
      globe.earth.updateWorldMatrix(true, false);
      signature.setGlobeFrame(globe.earth.matrixWorld, geography);
      developed.value = smooth(t, 0.67, 0.982);
      mounts[1].visible = developed.value > 0.0001;
      shadows[0].visible = mounts[1].visible;
      shadows[0].material.opacity *= developed.value;
    }
    const title = mounts[0];
    title.visible = true;
    const compact = window.innerWidth < 761;
    const span = camera.right - camera.left;
    title.scale.setScalar(span * (compact ? 0.9 / 2.662 : 0.92 / 4.297));
    title.position.set(-0.09 * span * smooth(turn, 0, 1), -0.1 + 0.08 * turn, 0);
    const speed = Math.min(1, 3 * aim.distanceTo(pointer));
    signature.setFrame(seconds, entry, turn, t, pointer.x, pointer.y, speed, width / height);
  }

  function draw(now: number) {
    frame = 0;
    if (!visible || document.hidden || !width || !height) return;
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.08) : 0;
    lastTime = now;
    seconds += dt;
    if (entry < 1 && !document.documentElement.matches(".site-booting,.site-loader-visible"))
      entry = Math.max(Math.min(1, entry + dt / 1.85), smooth(phase, 0, 0.16));
    if (beginGlobe && (phase > 0 || entry === 1)) {
      beginGlobe();
      beginGlobe = undefined;
    }
    pointer.lerp(aim, 1 - Math.exp(-dt * 9));
    key.position.x = -3.6 + 0.78 * pointer.x + 0.82 * Math.sin(phase * Math.PI);
    rim.position.y = 3 + 0.56 * pointer.y;
    mounts.forEach((mount) => {
      mount.visible = false;
    });
    shadows.forEach((shadow) => {
      shadow.visible = false;
    });
    if (phase < handoffs[0][1] && (globe || phase < 0.62)) {
      opening();
    } else {
      developed.value = 1;
      let index = 1;
      while (index < handoffs.length && phase >= handoffs[index][1]) index++;
      const cut = handoffs[index];
      const blend = cut ? smooth(phase, cut[0], cut[1]) : 0;
      const direction = index === musicPhase - 1 ? -1 : 1;
      // During a fast jump the incoming model may still be loading. Use the
      // corresponding print instead of drawing only the disappearing side.
      if (!exhibits[blend < 0.5 ? index : index + 1]) {
        showCanvas(false);
        return;
      }
      if (exhibits[index]) place(index, -direction * blend);
      if (blend > 0 && exhibits[index + 1]) place(index + 1, direction * (1 - blend));
    }
    renderer.render(scene, camera);
    showCanvas(true);
    request();
  }
  function request() {
    if (!frame && visible && !document.hidden && width && height)
      frame = requestAnimationFrame(draw);
  }
  function wake() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    request();
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    signature.setCompact(window.innerWidth < 761);
    const aspect = width / height;
    // Preserve the scale of the globe when the wide signature framing ends,
    // including tall tablets where the narrower studio controls the camera span.
    const wideTitle = window.innerWidth >= 761 && canvas.closest(".wide-signature");
    const studioWidth = wideTitle ? Math.min(width, window.innerWidth * 0.62, 1360) : width;
    const span = Math.max(3.39, 4.48 / (studioWidth / height));
    camera.top = span / 2;
    camera.bottom = -span / 2;
    camera.right = (span * aspect) / 2;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    anticipate();
    request();
  }
  function dispose() {
    visible = false;
    cancelAnimationFrame(frame);
    const textures = new Set<T.Texture>();
    if (geography) textures.add(geography);
    if (scene.environment) textures.add(scene.environment);
    const materials = new Set<T.Material>();
    scene.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      o.geometry.dispose();
      if (o instanceof T.InstancedMesh) o.dispose();
      for (const material of Array.isArray(o.material) ? o.material : [o.material])
        materials.add(material);
    });
    for (const m of materials) {
      for (const value of Object.values(m)) if (value instanceof T.Texture) textures.add(value);
      m.dispose();
    }
    for (const t of textures) t.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  // Show the signature on its own first frame. Only the next exhibits and their
  // contact prints are prepared while the visitor reads the current chapter.
  function loadLight() {
    environment ??= loader.loadAsync(studioAtlas).then((map) => {
      map.mapping = T.CubeUVReflectionMapping;
      map.colorSpace = T.SRGBColorSpace;
      map.generateMipmaps = false;
      map.minFilter = map.magFilter = T.LinearFilter;
      if (signal.aborted) map.dispose();
      else scene.environment = map;
      return map;
    });
    return environment;
  }
  async function loadAtlas() {
    // Match the bitmap to the projected circumference of the globe. Decoding
    // and flipping a large HTML image on first use stalls the signature turn.
    const pixels = canvas.height >= 1000 ? 3072 : canvas.height >= 680 ? 2048 : 1536;
    const bitmap = await new T.ImageBitmapLoader()
      .setOptions({
        imageOrientation: "flipY",
        resizeWidth: pixels,
        resizeHeight: pixels / 2,
        resizeQuality: "high",
      })
      .loadAsync(engravedMap);
    if (signal.aborted) {
      bitmap.close();
      throw signal.reason;
    }
    const map = new T.Texture(bitmap);
    map.colorSpace = T.SRGBColorSpace;
    map.flipY = false;
    map.wrapS = T.RepeatWrapping;
    map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    map.needsUpdate = true;
    map.addEventListener("dispose", () => bitmap.close());
    return map;
  }
  const factories: (() => Promise<Exhibit>)[] = [
    async () => {
      const [module, map] = await Promise.all([import("./travelGlobe"), loadAtlas()]);
      geography = map;
      // Fetch and decode while the signature gathers. Give the moving dots
      // priority until they settle, unless the reader has already scrolled.
      if (!phase && entry < 1) await new Promise<void>((start) => (beginGlobe = start));
      if (signal.aborted) throw signal.reason;
      renderer.initTexture(scene.environment!);
      await nextFrame();
      renderer.initTexture(map);
      await nextFrame();
      globe = await module.createTravelGlobe(map);
      return globe;
    },
    async () => (await import("./emoPrototype")).createEmoPrototype(),
    async () => {
      const phone = (await import("./glitterPrototype")).createGlitterPrototype(zh);
      await phone.ready;
      return phone;
    },
    async () => (await import("./alignmateModel")).createAlignmateModel(zh, labelFamily),
    async () => (await import("./trainingModel")).createTrainingModel(zh, labelFamily),
    async () => (await import("./transportModel")).createTransportModel(),
    async () =>
      (await import("./vocalMicrophone")).createVocalMicrophone(
        document.querySelector<HTMLAudioElement>(".sound-dock audio"),
      ),
  ];
  const requested = new Set<number>();
  async function build(index: number) {
    await nextFrame();
    if (signal.aborted) return;
    const labelFont =
      index === 4 || index === 5
        ? document.fonts
            .load(`500 1em ${labelFamily}`, zh ? "写作计划正确率" : "Writing plan Correctness")
            .catch(() => [])
        : null;
    const [print] = await Promise.all([
      loader.loadAsync(prints[index - 1]),
      loadLight(),
      labelFont,
    ]);
    if (signal.aborted) return;
    const model = await factories[index - 1]();
    if (signal.aborted) return;
    renderer.initTexture(print);
    turns[index] = studioTransition(model.group, studioPaper, developed);
    exhibit(index, model);
    const shadow = floorShadow(print);
    shadows[index - 1] = shadow;
    scene.add(shadow);
    request();
    // Prepare materials and textures a few at a time in the studio's lights.
    // A whole globe has dozens of finishes and can block the next scroll frame.
    if (phase < handoffs[index - 1][0]) {
      const surfaces: T.Mesh[] = [shadow];
      model.group.traverse((object) => {
        if (object instanceof T.Mesh) surfaces.push(object);
      });
      let budgetEnd = 0;
      for (const surface of surfaces) {
        if (performance.now() >= budgetEnd) {
          await nextFrame();
          if (signal.aborted) return;
          budgetEnd = performance.now() + 5;
        }
        renderer.compile(surface, camera, scene);
        const map = (surface.material as T.MeshBasicMaterial).map;
        if (map) renderer.initTexture(map);
      }
    }
  }
  function prepare(index: number) {
    if (requested.has(index) || !factories[index - 1]) return;
    requested.add(index);
    void build(index).catch((error) => {
      if (!signal.aborted) console.warn("Using the still illustration for exhibit", index, error);
    });
  }
  function anticipate() {
    const here = Math.max(1, Math.min(musicPhase, Math.round(phase)));
    prepare(here);
    if (phase > 1 || station > 2) {
      prepare(here + 1);
      prepare(here - 1);
    }
  }

  exhibit(0, signature);
  renderer.compile(signature.group, camera, scene);
  const paletteObserver = new MutationObserver(readTheme);
  paletteObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "style"],
  });
  readTheme();
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(canvas);
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  });
  viewport.observe(canvas);
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("pointermove", movePointer, { passive: true });
  window.addEventListener("pointerdown", ripple, { passive: true });
  window.addEventListener("pointerout", leavePointer);
  window.addEventListener("pointercancel", resetAim);
  window.addEventListener("blur", resetAim);
  resize();
  // Explicitly paint the requested phase after Svelte restores the scroll position.
  return {
    tap() {
      exhibits[2]?.tap?.(seconds);
    },
    setPhase(value: number, route = 0) {
      phase = value;
      station = route;
      if (width && height) anticipate();
      request();
    },
    dispose() {
      paletteObserver.disconnect();
      sizeObserver.disconnect();
      viewport.disconnect();
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("pointermove", movePointer);
      window.removeEventListener("pointerdown", ripple);
      window.removeEventListener("pointerout", leavePointer);
      window.removeEventListener("pointercancel", resetAim);
      window.removeEventListener("blur", resetAim);
      dispose();
    },
  };
}
