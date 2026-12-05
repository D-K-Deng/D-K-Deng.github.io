import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createGrandPiano } from "./grandPiano";
import { createTheatre } from "./pianoTheatre";
import { createPianoVoice } from "./pianoVoice";
import studioAtlas from "./silver-studio.webp?url";

type Note = [start: number, end: number, midi: number, velocity: number];
const mix = T.MathUtils.lerp;
const clamp = T.MathUtils.clamp;
const homeAngle = T.MathUtils.degToRad(-4);
const homeElevation = 0.42;
export const orbitDefaults = { distance: 11, size: 159, pitch: 16.2, offset: -2 };
type Framing = typeof orbitDefaults;

function lightStage(scene: T.Scene) {
  // Three reads the atlas height on the first frame that uses it.
  const environment = new T.TextureLoader().load(studioAtlas, (texture) => {
    scene.environment = texture;
  });
  environment.mapping = T.CubeUVReflectionMapping;
  environment.colorSpace = T.SRGBColorSpace;
  environment.generateMipmaps = false;
  environment.minFilter = environment.magFilter = T.LinearFilter;
  scene.environmentIntensity = 0.42;
  const key = new T.DirectionalLight(0xfff4e2, 2.05);
  key.position.set(5, 10, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {
    left: -7,
    right: 7,
    top: 7,
    bottom: -7,
    near: 1,
    far: 26,
  });
  key.shadow.normalBias = 0.007;
  key.shadow.bias = -0.00012;
  const rim = new T.DirectionalLight(0xffedcd, 1.3);
  rim.position.set(-4, 5, -6);
  const fill = new T.DirectionalLight(0xfff4f1, 0.74);
  fill.position.set(-3, 1, 7);
  scene.add(fill);
  const floor = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: 0.034 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -3.023;
  floor.receiveShadow = true;
  scene.add(key, rim, new T.HemisphereLight(0xf2f7ff, 0xf5e7de, 0.93), floor);

  const shade = document.createElement("canvas");
  shade.width = shade.height = 128;
  const ctx = shade.getContext("2d")!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "#39281960");
  gradient.addColorStop(0.42, "#39281924");
  gradient.addColorStop(1, "#39281900");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const shadow = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(shade),
    transparent: true,
    depthWrite: false,
  });
  for (const [x, z, width, depth] of [
    [0, 0, 10, 8],
    [-2.66, 1.96, 1.35, 0.8],
    [2.66, 1.96, 1.35, 0.8],
    [-1.54, -2.97, 1.35, 0.8],
  ]) {
    const patch = new T.Mesh(new T.PlaneGeometry(width, depth), shadow);
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(x, -3.02, z);
    scene.add(patch);
  }
  return () => {
    key.shadow.dispose();
    environment.dispose();
  };
}

// Fit the outline of the raised lid, case and feet, even when viewed end-on.
const silhouette = [
  [-3, 0.45, -2.2],
  [-2.6, 0.95, -3.15],
  [-2, 1.55, -3.5],
  [-1, 2.6, -3.1],
  [0, 3.7, -1.7],
  [1.1, 4.85, -0.45],
  [1.1, 4.85, 1.6],
  [-3, 0.45, 1.6],
  [-3, 0.1, 2.8],
  [3, 0.1, 2.8],
  [-3, -0.68, 2.8],
  [3, -0.68, 2.8],
  [-2.8, -3.04, 2],
  [2.8, -3.04, 2],
  [-1.55, -3.04, -3],
  [-1.5, -0.65, -3.5],
  [3, 0.45, 0],
  [-3, -0.7, -2.2],
].map(([x, y, z]) => new T.Vector3(x, y, z));

function disposeMeshes(root: T.Object3D) {
  root.traverse((object) => {
    if (!(object instanceof T.Mesh)) return;
    object.geometry.dispose();
    for (const material of [object.material].flat()) {
      material.map?.dispose();
      material.metalnessMap?.dispose();
      material.dispose();
    }
  });
}

export function createPianoScene(
  canvas: HTMLCanvasElement,
  onMagnified?: (value: boolean) => void,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.91;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  // Bake the case and lid shadows once. The small key travel is shaded by the keys themselves.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 60);
  const piano = createGrandPiano();
  const theatre = createTheatre();
  scene.add(piano.group, theatre.group);
  const disposeLights = lightStage(scene);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const options = { signal: events.signal };
  // The keyboard is playable while the textured figure loads.
  new GLTFLoader().load("/models/piano-singer.glb", ({ scene: singer }) => {
    if (events.signal.aborted) disposeMeshes(singer);
    else theatre.addSinger(singer);
  });
  let width = 1,
    height = 1;
  let angle = homeAngle,
    elevation = homeElevation,
    pan = 0;
  let desiredAngle = angle,
    desiredElevation = elevation,
    scale = 1,
    desiredScale = 1;
  let orbit = !reduced.matches,
    orbitFrame = Number(orbit),
    resumeAt = 2,
    magnified = false;
  let zoomed = false,
    zoom = 0;
  let tuning: Framing | undefined;
  let adjust: (patch: Partial<Framing>) => void;
  const target = new T.Vector3();
  const bounds = new T.Box3();
  const point = new T.Vector3();
  const portrait = new T.Vector3();
  const keySpan = () => clamp(width / 240, 1.5, 4.3);
  function clampPan(x: number) {
    const limit = Math.max(0, 2.9 - keySpan() / (2 * scale));
    return clamp(x, -limit, limit);
  }
  function frameCamera() {
    pan = clampPan(pan);
    const yaw = angle * (1 - zoom);
    const framing = tuning ?? orbitDefaults;
    const tilt = T.MathUtils.degToRad(framing.pitch) - homeElevation;
    const pitch = mix(elevation + tilt * orbitFrame, 1.04, zoom);
    const radius = mix(mix(15, framing.distance, orbitFrame), 5, zoom);
    target.set(pan * zoom, 0.6 * (1 - zoom), 2.16 * zoom);
    camera.position.setFromSphericalCoords(radius, Math.PI / 2 - pitch, yaw).add(target);
    camera.lookAt(target);
    camera.aspect = width / height;
    camera.zoom = 1;
    camera.clearViewOffset();
    camera.updateMatrixWorld();
    bounds.makeEmpty();
    for (const p of silhouette) bounds.expandByPoint(point.copy(p).project(camera));
    // Move closer during the orbit while keeping the lid and feet inside the postcard.
    const narrow = camera.aspect < 1.25;
    const verticalSpan = narrow ? mix(1.45, 1.54, orbitFrame) : mix(1.82, 1.91, orbitFrame);
    const fit =
      mix(1, framing.size / 100, orbitFrame) *
      Math.min(1.87 / (bounds.max.x - bounds.min.x), verticalSpan / (bounds.max.y - bounds.min.y));
    const detail =
      (2 * radius * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect) / keySpan();
    camera.zoom = mix(fit, detail, zoom) * scale;
    // Gradually frame the singer when inspecting the miniature at high zoom.
    portrait.set(0.28, 1.27, 0.06).project(camera);
    bounds
      .getCenter(point)
      .lerp(portrait, T.MathUtils.smoothstep(scale, 1, 3.5))
      .multiplyScalar(fit * scale * (1 - zoom));
    // Keep the raised lid below the city name on narrow cards.
    if (narrow)
      point.y += 0.058 * orbitFrame * (1 - zoom) * (1 - T.MathUtils.smoothstep(scale, 1, 1.3));
    point.y += (framing.offset / 50) * orbitFrame * (1 - zoom);
    camera.setViewOffset(
      width,
      height,
      (width * point.x) / 2,
      (-height * point.y) / 2,
      width,
      height,
    );
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    frameCamera();
  }
  const size = new ResizeObserver(resize);
  size.observe(canvas);
  resize();

  let audio: HTMLAudioElement;
  let score: Note[] = [];
  let request: AbortController | undefined;
  async function follow(player: HTMLAudioElement, src: string) {
    audio = player;
    previous = -1;
    score = [];
    request?.abort();
    request = new AbortController();
    const { signal } = request;
    try {
      const response = await fetch(
        src.replace("/music/", "/music/score/").replace(".mp3", ".json"),
        { signal },
      );
      const notes = await response.json();
      if (!signal.aborted) score = notes;
    } catch (error) {
      if (!signal.aborted) console.error("Piano score", error);
    }
  }

  const levels = new Float32Array(88);
  const strengths = new Float32Array(88);
  const strikes = new Float64Array(88).fill(-1);
  const held = new Map<number, number>();
  let voice: ReturnType<typeof createPianoVoice> | undefined;
  let time = 0,
    beat = 0,
    movement = 0;
  const spark = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xffbf46 }),
    88,
  );
  spark.frustumCulled = false;
  scene.add(spark);
  const glint = new T.Object3D();
  function strike(key: number, strength: number) {
    strikes[key] = time;
    beat = Math.max(beat, strength);
    levels[key] = Math.max(levels[key], strength);
  }
  function animate(dt: number) {
    strengths.fill(0);
    // Sample intervals directly at the media time. Seeking, buffering and returning
    // from another page never require replaying missed events or a second timer.
    if (audio && !audio.paused && !audio.seeking) {
      const now = audio.currentTime;
      for (const [start, end, midi, velocity] of score) {
        if (start > now) break;
        if (end <= now) continue;
        const index = midi - 21;
        const strength = 0.4 + 0.6 * velocity;
        strengths[index] = Math.max(strengths[index], strength);
        if (start > previous && now - start < 0.16) strike(index, strength);
      }
      previous = now;
    } else previous = -1;
    for (const index of held.values()) strengths[index] = 1;
    spark.count = 0;
    for (let i = 0; i < 88; i++) {
      const speed = strengths[i] > levels[i] ? 55 : 18;
      if (time - strikes[i] > 0.065 || strengths[i] > levels[i])
        levels[i] = mix(strengths[i], levels[i], Math.exp(-speed * dt));
      const age = (time - strikes[i]) / 0.57;
      if (age >= 1 || reduced.matches) continue;
      const s = 0.047 * (1 - age);
      glint.scale.set(s, 1.85 * s, s);
      glint.position.set(piano.keys[i].position.x, 0.09 + age * 0.81, 2.12 - age * 0.22);
      glint.rotation.y = age * 5;
      glint.updateMatrix();
      spark.setMatrixAt(spark.count++, glint.matrix);
    }
    spark.instanceMatrix.needsUpdate = true;
    piano.update(levels);
    movement = mix(beat, movement, Math.exp(-dt * 24));
    beat *= Math.exp(-dt * 6);
    theatre.update(reduced.matches ? 0 : time, reduced.matches ? 0 : movement);
  }

  const ray = new T.Raycaster();
  const keyboard = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const whiteKeys = piano.keys
    .map((key, index) => ({ index, x: key.position.x }))
    .filter(({ index }) => ![1, 3, 6, 8, 10].includes((index + 21) % 12));
  function aim(event: MouseEvent) {
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (event.clientX - rect.left)) / width - 1,
        1 - (2 * (event.clientY - rect.top)) / height,
      ),
      camera,
    );
  }
  function hit(event: PointerEvent) {
    aim(event);
    const key = ray.intersectObjects(piano.keys, false)[0];
    if (key) {
      const front = ray.intersectObjects(piano.group.children, false)[0];
      return front.object === key.object
        ? piano.keys.indexOf(key.object as (typeof piano.keys)[number])
        : -1;
    }
    // Taps on a narrow seam belong to the adjacent ivory key.
    if (
      camera.position.z < 1.64 ||
      !ray.ray.intersectPlane(keyboard, point) ||
      Math.abs(point.x) > 2.78 ||
      point.z < 1.64 ||
      point.z > 2.72
    )
      return -1;
    return whiteKeys.reduce((nearest, key) =>
      Math.abs(key.x - point.x) < Math.abs(nearest.x - point.x) ? key : nearest,
    ).index;
  }
  function lift(id: number) {
    resumeAt = time + 5;
    const index = held.get(id);
    held.delete(id);
    if (index !== undefined && !Array.from(held.values()).includes(index))
      voice?.release(index + 21);
  }
  function play(id: number, index: number) {
    if (held.get(id) === index) return;
    lift(id);
    if (index < 0) return;
    held.set(id, index);
    voice ??= createPianoVoice();
    voice.press(index + 21, 0.88);
    strike(index, 1);
  }
  function zoomBy(factor: number) {
    if (tuning && !zoomed) {
      const size = clamp(Math.round(tuning.size * factor), 45, 350);
      if (size === tuning.size) return false;
      adjust({ size });
      return true;
    }
    const next = clamp(desiredScale * factor, 0.65, 3.5);
    if (next === desiredScale) return false;
    desiredScale = next;
    resumeAt = time + 5;
    return true;
  }
  canvas.addEventListener(
    "wheel",
    (event) => {
      // Let the page scroll into place before the postcard takes the wheel.
      const rect = canvas.getBoundingClientRect();
      if (!event.ctrlKey && !event.metaKey && (rect.top < 0 || rect.bottom > innerHeight)) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
      const speed = event.ctrlKey ? 0.012 : 0.002;
      if (zoomBy(Math.exp(-event.deltaY * unit * speed))) event.preventDefault();
    },
    { ...options, passive: false },
  );

  const pointers = new Map<number, { position: T.Vector2; playing: boolean }>();
  let pinch = 0;
  canvas.addEventListener(
    "touchmove",
    (event) => {
      if (event.touches.length > 1 && event.cancelable) event.preventDefault();
    },
    { ...options, passive: false },
  );
  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0) return;
      canvas.setPointerCapture(event.pointerId);
      const index = hit(event);
      pointers.set(event.pointerId, {
        position: new T.Vector2(event.clientX, event.clientY),
        playing: index >= 0,
      });
      // Two fingers on the keyboard form a chord. Elsewhere they control the lens.
      if (pointers.size === 2) {
        const [a, b] = pointers.values();
        if (!a.playing || !b.playing) {
          pinch = a.position.distanceTo(b.position);
          a.playing = b.playing = false;
          for (const id of pointers.keys()) lift(id);
          return;
        }
      }
      if (index >= 0) play(event.pointerId, index);
    },
    options,
  );
  canvas.addEventListener(
    "pointermove",
    (event) => {
      const pointer = pointers.get(event.pointerId);
      if (!pointer) return;
      const dx = event.clientX - pointer.position.x,
        dy = event.clientY - pointer.position.y;
      pointer.position.set(event.clientX, event.clientY);
      if (pinch) {
        const [a, b] = pointers.values();
        const distance = a.position.distanceTo(b.position);
        zoomBy(distance / pinch);
        pinch = distance;
        return;
      }
      if (pointer.playing) {
        play(event.pointerId, hit(event));
        return;
      }
      if (zoomed) {
        pan -= (dx * keySpan()) / (width * scale);
        frameCamera();
      } else {
        desiredAngle -= (dx * 5.3) / Math.min(width, height);
        if (tuning) {
          if (dy)
            adjust({ pitch: clamp(Math.round((tuning.pitch + dy * 0.34) * 10) / 10, -5, 75) });
        } else desiredElevation = clamp(desiredElevation + dy * 0.006, 0.12, 1.32);
      }
    },
    options,
  );
  canvas.addEventListener(
    "lostpointercapture",
    (event) => {
      lift(event.pointerId);
      pointers.delete(event.pointerId);
      pinch = 0;
    },
    options,
  );

  let selected = 39;
  canvas.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        selected = clamp(selected + (event.key === "ArrowRight" ? 1 : -1), 0, 87);
        if (zoomed) {
          pan = piano.keys[selected].position.x;
          frameCamera();
        }
        play(-1, selected);
      } else if (event.key === "+" || event.key === "-" || event.key === "=") {
        if (event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        zoomBy(event.key === "-" ? 1 / 1.22 : 1.22);
      } else if (event.code === "Space" || event.key === "Enter") {
        event.preventDefault();
        play(-1, selected);
      }
    },
    options,
  );
  canvas.addEventListener("keyup", () => lift(-1), options);
  function releaseAll() {
    for (const id of held.keys()) lift(id);
    pointers.clear();
    pinch = 0;
  }
  canvas.addEventListener("blur", releaseAll, options);
  window.addEventListener("blur", releaseAll, options);

  let previous = -1,
    frame = 0,
    last = 0;
  function smooth(current: number, goal: number, dt: number, rate: number) {
    if (reduced.matches || Math.abs(goal - current) < 0.0001) return goal;
    return mix(goal, current, Math.exp(-dt * rate));
  }
  function draw(now: number) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    time += dt;
    if (orbit && !zoomed && !held.size && !pointers.size && time > resumeAt) {
      // Linger by the keys and pass the closed side of the lid a little faster.
      const easeIn = T.MathUtils.smoothstep(time - resumeAt, 0, 1.2);
      desiredAngle += dt * easeIn * 0.14 * (1 - 0.45 * Math.cos(desiredAngle));
    }
    // Freeze the viewing angle without pulling the camera back while tuning.
    const orbitTarget = Number(orbit || !!tuning);
    if (
      orbitFrame !== orbitTarget ||
      zoom !== Number(zoomed) ||
      scale !== desiredScale ||
      angle !== desiredAngle ||
      elevation !== desiredElevation
    ) {
      orbitFrame = smooth(orbitFrame, orbitTarget, dt, 5);
      zoom = smooth(zoom, Number(zoomed), dt, 10);
      scale = smooth(scale, desiredScale, dt, 14);
      angle = smooth(angle, desiredAngle, dt, 16);
      elevation = smooth(elevation, desiredElevation, dt, 16);
      frameCamera();
    }
    const enlarged = zoomed || zoom > 0.04 || scale > 1.12 || desiredScale > 1.12;
    if (magnified !== enlarged) {
      magnified = enlarged;
      onMagnified?.(magnified);
    }
    animate(dt);
    renderer.render(scene, camera);
    frame = requestAnimationFrame(draw);
  }
  const visible = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) frame = requestAnimationFrame(draw);
    else releaseAll();
  });
  visible.observe(canvas);

  function focusKeys(value: boolean) {
    // Take the short way home even after several full turns.
    angle -= Math.round((angle - homeAngle) / (Math.PI * 2)) * Math.PI * 2;
    desiredAngle = value ? angle : homeAngle;
    desiredElevation = homeElevation;
    desiredScale = 1;
    zoomed = value;
    pan = 0;
    resumeAt = time + 3;
  }

  return {
    follow,
    focusKeys,
    tuneCamera(values: Framing, onInput: typeof adjust) {
      tuning = values;
      adjust = onInput;
      orbitFrame = 1;
      frameCamera();
    },
    viewAngle() {
      return (
        Math.round(T.MathUtils.radToDeg(Math.atan2(Math.sin(angle), Math.cos(angle))) * 10) / 10
      );
    },
    setOrbit(enabled: boolean) {
      if (enabled && !orbit) resumeAt = time;
      orbit = enabled;
    },
    resetView() {
      focusKeys(false);
    },
    dispose() {
      cancelAnimationFrame(frame);
      events.abort();
      request?.abort();
      size.disconnect();
      visible.disconnect();
      voice?.dispose();
      disposeLights();
      disposeMeshes(scene);
      spark.dispose();
      renderer.dispose();
    },
  };
}
