import * as T from "three";
import { createSignatureModel } from "./signatureModel";
import { createAlignmateModel } from "./alignmateModel";
import { handoffs, musicPhase } from "./studioSequence";
import alignmatePrint from "./shadows/alignmate.webp?url";
import { createTrainingModel } from "./trainingModel";
import { createTransportModel } from "./transportModel";
import { createEmoPrototype } from "./emoPrototype";
import { createTravelGlobe } from "./travelGlobe";
import { createGlitterPrototype } from "./glitterPrototype";
import { createVocalMicrophone } from "./vocalMicrophone";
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
};
const smooth = T.MathUtils.smootherstep;
const afterPaint = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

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

export async function startProjectStudio(
  canvas: HTMLCanvasElement,
  zh: boolean,
  signal: AbortSignal,
) {
  const loader = new T.TextureLoader();
  const labelFamily = getComputedStyle(document.body).fontFamily;
  // Canvas bakes glyphs into the texture on its first draw. If the webfont is
  // unavailable, the texture follows the body's regular font fallback.
  const labelFont = document.fonts
    .load(`500 1em ${labelFamily}`, zh ? "写作计划正确率" : "Writing plan Correctness")
    .catch(() => []);
  const [textures] = await Promise.all([
    Promise.all([
      studioAtlas,
      engravedMap,
      globePrint,
      graspPrint,
      phonePrint,
      alignmatePrint,
      trainingPrint,
      transportPrint,
      micPrint,
    ].map((url) => loader.loadAsync(url))),
    labelFont,
  ]);
  const [environment, geography, ...prints] = textures;
  environment.mapping = T.CubeUVReflectionMapping;
  environment.colorSpace = T.SRGBColorSpace;
  environment.generateMipmaps = false;
  environment.minFilter = environment.magFilter = T.LinearFilter;
  geography.wrapS = T.RepeatWrapping;
  if (signal.aborted) {
    textures.forEach((texture) => texture.dispose());
    return;
  }

  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  const pixelRatio = Math.min(1.6, devicePixelRatio);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.91;
  geography.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const scene = new T.Scene();
  const fog = new T.Fog(0xffffff, 9.3, 12.9);
  scene.fog = fog;
  scene.environment = environment;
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
  const shadows = prints.map(floorShadow);
  // Measured minimum Y of each posed mesh used to bake its contact print.
  const contactY = [-1.311, -1.147, -1.096, -1.216, -1.231, -1.076, -1.26];
  scene.add(...shadows);
  function exhibit(model: Exhibit) {
    const plate = new T.Group();
    plate.visible = false;
    plate.add(model.group);
    mounts.push(plate);
    exhibits.push(model);
    scene.add(plate);
  }
  const signature = createSignatureModel();
  const globe = createTravelGlobe(geography);
  // Reveal the material beneath the dots without blending the globe's back faces.
  // Keep each material's own shader (the printed map also draws its graticules).
  const developed = {value: 1};
  const studioPaper = {value: new T.Color(1, 1, 1)};
  const paintSample = document.createElement("canvas").getContext("2d", {willReadFrequently: true})!;
  let contactOpacity = .23;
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
    contactOpacity = dark ? .52 : .23;
  }
  const globeMaterials = new Set<T.Material>();
  globe.group.traverse(object => {
    if (!(object instanceof T.Mesh)) return;
    for (const material of Array.isArray(object.material) ? object.material : [object.material])
      globeMaterials.add(material);
  });
  for (const material of globeMaterials) {
    const prepare = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key + "-globe-develop";
    material.onBeforeCompile = function(shader, gl) {
      prepare.call(this,shader,gl);
      shader.uniforms.studioDevelopment = developed;
      shader.uniforms.studioPaper = studioPaper;
      shader.fragmentShader = "uniform float studioDevelopment;\nuniform vec3 studioPaper;\n" + shader.fragmentShader.replace(
        "#include <fog_fragment>",
        "#include <fog_fragment>\n gl_FragColor.rgb = mix(studioPaper, gl_FragColor.rgb, studioDevelopment);",
      );
    };
  }

  let frame = 0, visible = true, phase = 0, station = 0;
  let width = 0, height = 0, lastTime = 0, seconds = 0;
  let entry = window.scrollY > innerHeight * .12 ? 1 : 0;
  const pointer = new T.Vector2();
  const aim = new T.Vector2();
  const lastFocus: number[] = [];

  function movePointer(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    aim.set(
      T.MathUtils.clamp(2 * (event.clientX - rect.left) / rect.width - 1, -1, 1),
      T.MathUtils.clamp(1 - 2 * (event.clientY - rect.top) / rect.height, -1, 1),
    );
  }
  function leavePointer(event: PointerEvent) {
    if (!event.relatedTarget) aim.set(0,0);
  }
  function resetAim() { aim.set(0,0); }

  function place(subject: number, shift: number) {
    const mount = mounts[subject], model = exhibits[subject];
    mount.visible = true;
    const reading = phase - subject;
    let scale = 1, azimuth = 0, tilt = 0, lift = 0, focus = 0;
    switch (subject) {
      case 1:
        focus = station; azimuth = -0.05; tilt = -0.10; scale = 1.08; break;
      case 2:
        focus = .12 + .88 * smooth(reading,-.25,.31);
        azimuth = -.64 + .94 * smooth(reading,-.32,.36);
        tilt = -.17; scale = 1.14; lift = .025; break;
      case 3:
        focus = smooth(reading,-.48,.50);
        tilt = .18; azimuth = -.08 + .26*focus; lift = .07; break;
      case 4:
        focus = smooth(reading,-.40,.40);
        tilt = .04; azimuth = .13; scale = 1.02; break;
      case 5:
        focus = smooth(reading,-.30,.35); azimuth = -.08 + .29*focus; break;
      case 6:
        focus = smooth(reading,-.25,.40); azimuth = -.09 + .14*focus; break;
      case 7:
        focus = smooth(reading,-.56,.30); azimuth = -.20 + .48*focus; tilt = .10; break;
    }
    if (focus !== lastFocus[subject]) {
      model.pose(focus,subject === 2);
      lastFocus[subject] = focus;
    }
    model.animate?.(seconds,pointer.x,pointer.y);
    const distance = Math.abs(shift), size = scale * (1 - .64*distance);
    const attention = 1-distance;
    mount.scale.setScalar(size);
    mount.rotation.set(
      tilt + shift*.035 - pointer.y*.016*attention,
      azimuth + shift*.39 + pointer.x*.048*attention, -shift*.025, "YXZ",
    );
    const track = Math.min(2.8, .51*(camera.right-camera.left));
    mount.position.set(
      shift*track + pointer.x*.065*attention,
      lift + (1-size)*floorY + pointer.y*.024*attention,
      -6.15*smooth(distance,0,1),
    );
    const contact = shadows[subject-1];
    contact.visible = true;
    contact.material.opacity = contactOpacity * attention**2;
    contact.scale.setScalar(size);
    contact.rotation.y = mount.rotation.y;
    contact.position.set(
      mount.position.x, mount.position.y+(contactY[subject-1]-.005)*size, mount.position.z,
    );
  }

  function opening() {
    const t = smooth(phase, handoffs[0][0], handoffs[0][1]);
    const turn = T.MathUtils.clamp(phase/.51,0,1);
    if (t > 0) {
      place(1,0);
      globe.earth.updateWorldMatrix(true,false);
      signature.setGlobeFrame(globe.earth.matrixWorld,geography);
      developed.value = smooth(t,.67,.982);
      mounts[1].visible = developed.value > .0001;
      shadows[0].visible = mounts[1].visible;
      shadows[0].material.opacity *= developed.value;
    }
    const title = mounts[0];
    title.visible = true;
    const compact = window.innerWidth < 761;
    const span = camera.right - camera.left;
    title.scale.setScalar(span * (compact ? .90/2.662 : .92/4.297));
    title.position.set(-.09*span*smooth(turn,0,1),-.1+.08*turn,0);
    signature.setFrame(seconds,entry,turn,t,pointer.x,pointer.y);
  }

  function draw(now: number) {
    frame = 0;
    if (!visible || document.hidden || !width || !height) return;
    const dt = lastTime ? Math.min((now-lastTime)/1000,.08) : 0;
    lastTime = now;
    seconds += dt;
    if (entry < 1 && !document.documentElement.matches(".site-booting,.site-loader-visible"))
      entry = Math.max(Math.min(1,entry+dt/1.85),smooth(phase,0,.16));
    pointer.lerp(aim,1-Math.exp(-dt*9));
    mounts.forEach(mount => { mount.visible = false; });
    shadows.forEach(shadow => { shadow.visible = false; });
    if (phase < handoffs[0][1]) {
      opening();
    } else {
      developed.value = 1;
      let index = 1;
      while (index < handoffs.length && phase >= handoffs[index][1]) index++;
      const cut = handoffs[index];
      const blend = cut ? smooth(phase,cut[0],cut[1]) : 0;
      const direction = index === musicPhase - 1 ? -1 : 1;
      place(index,-direction*blend);
      if (blend > 0) place(index+1,direction*(1-blend));
    }
    renderer.render(scene,camera);
    request();
  }
  function request() {
    if (!frame && visible && !document.hidden && width && height)
      frame = requestAnimationFrame(draw);
  }
  function wake() {
    cancelAnimationFrame(frame);
    frame = 0; lastTime = 0;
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
    const wideTitle =
      window.innerWidth >= 761 && canvas.closest(".wide-signature");
    const studioWidth = wideTitle
      ? Math.min(width, window.innerWidth * 0.62, 1360)
      : width;
    const span = Math.max(3.39, 4.48 / (studioWidth / height));
    camera.top = span / 2;
    camera.bottom = -span / 2;
    camera.right = (span * aspect) / 2;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    request();
  }
  function dispose() {
    visible = false;
    cancelAnimationFrame(frame);
    const textures = new Set<T.Texture>([environment, geography]);
    const materials = new Set<T.Material>();
    scene.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      o.geometry.dispose();
      if (o instanceof T.InstancedMesh) o.dispose();
      for (const material of Array.isArray(o.material)
        ? o.material
        : [o.material])
        materials.add(material);
    });
    for (const m of materials) {
      for (const value of Object.values(m))
        if (value instanceof T.Texture) textures.add(value);
      m.dispose();
    }
    for (const t of textures) t.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  exhibit(signature);
  for (const create of [
    () => globe,
    createEmoPrototype,
    () => {
      const model = createGlitterPrototype(zh);
      void model.ready.then(request);
      return model;
    },
    () => createAlignmateModel(zh, labelFamily),
    () => createTrainingModel(zh, labelFamily),
    createTransportModel,
    () => createVocalMicrophone(document.querySelector<HTMLAudioElement>(".sound-dock audio")),
  ]) {
    await afterPaint();
    if (signal.aborted) {
      dispose();
      return;
    }
    exhibit(create());
  }
  mounts.forEach((mount) => {
    mount.visible = true;
  });
  shadows.forEach((shadow) => {
    shadow.visible = true;
  });
  globe.earth.updateWorldMatrix(true,false);
  signature.setGlobeFrame(globe.earth.matrixWorld,geography);
  readTheme();
  await renderer.compileAsync(scene, camera);
  if (signal.aborted) {
    dispose();
    return;
  }
  // Upload the map, letter contours and mesh buffers while the opening still is
  // on screen. Compiling shaders alone leaves these uploads until the first turn.
  renderer.setSize(8, 8, false);
  renderer.render(scene, camera);
  const paletteObserver = new MutationObserver(readTheme);
  paletteObserver.observe(document.documentElement, {attributes: true, attributeFilter: ["class", "style"]});
  readTheme();
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(canvas);
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  });
  viewport.observe(canvas);
  document.addEventListener("visibilitychange",wake);
  window.addEventListener("pointermove",movePointer,{passive:true});
  window.addEventListener("pointerout",leavePointer);
  window.addEventListener("pointercancel",resetAim);
  window.addEventListener("blur",resetAim);
  resize();
  cancelAnimationFrame(frame);
  draw(performance.now());
  return {
    setPhase(value: number, route = 0) {
      phase = value;
      station = route;
      request();
    },
    dispose() {
      paletteObserver.disconnect();
      sizeObserver.disconnect();
      viewport.disconnect();
      document.removeEventListener("visibilitychange",wake);
      window.removeEventListener("pointermove",movePointer);
      window.removeEventListener("pointerout",leavePointer);
      window.removeEventListener("pointercancel",resetAim);
      window.removeEventListener("blur",resetAim);
      dispose();
    },
  };
}
