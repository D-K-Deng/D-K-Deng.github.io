import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createGrandPiano } from "./grandPiano";
import { createTheatre } from "./pianoTheatre";
import { createPianoVoice } from "./pianoVoice";
import { nextFrame } from "./nextFrame";
import studioAtlas from "./silver-studio.webp?url";

type Note = [start: number, end: number, midi: number, velocity: number];
const mix = T.MathUtils.lerp;
const clamp = T.MathUtils.clamp;
const homeAngle = T.MathUtils.degToRad(-4);
const homeElevation = 0.42;
export const orbitDefaults = { distance: 11, size: 159, pitch: 16.2, offset: -2 };
type Framing = typeof orbitDefaults;

function lightStage(scene: T.Scene) {
  const environment = new T.TextureLoader().loadAsync(studioAtlas).then((map) => {
    map.mapping = T.CubeUVReflectionMapping;
    map.colorSpace = T.SRGBColorSpace;
    map.generateMipmaps = false;
    map.minFilter = map.magFilter = T.LinearFilter;
    scene.environment = map;
  });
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
  return {
    environment,
    dispose() {
      key.shadow.dispose();
      scene.environment?.dispose();
    },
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
    if (object instanceof T.InstancedMesh) object.dispose();
    object.geometry.dispose();
    for (const material of [object.material].flat()) {
      material.map?.dispose();
      material.metalnessMap?.dispose();
      material.dispose();
    }
  });
}

export async function createPianoScene(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
  onMagnified?: (value: boolean) => void,
) {
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.91;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  // Bake the case and lid shadows once. The small key travel is shaded by the keys themselves.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 60);
  const lights = lightStage(scene);
  const singerAsset = new GLTFLoader().loadAsync("/models/piano-singer.glb").catch((error) => {
    console.warn("Could not load the singer", error);
    return null;
  });
  await nextFrame();
  const piano = await createGrandPiano();
  await nextFrame();
  const theatre = await createTheatre();
  scene.add(piano.group, theatre.group);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const options = { signal: events.signal };
  let inView = false,
    front = true,
    frame = 0,
    last = 0;
  function requestDraw() {
    if (!frame && inView && front && !document.hidden) frame = requestAnimationFrame(draw);
  }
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
    // Keep the desktop framing. On portrait cards the 88 keys need the full width.
    const narrow = camera.aspect < 1.25;
    const verticalSpan = narrow ? mix(1.45, 1.54, orbitFrame) : mix(1.82, 1.91, orbitFrame);
    const orbitSize = narrow && !tuning ? 1.1 : framing.size / 100;
    const fit =
      mix(1, orbitSize, orbitFrame) *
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
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  function resize() {
    if (width === canvas.clientWidth && height === canvas.clientHeight) return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    renderer.setSize(width, height, false);
    frameCamera();
    requestDraw();
  }
  const size = new ResizeObserver(resize);
  size.observe(canvas);
  resize();

  let audio: HTMLAudioElement;
  let score: Note[] = [];
  let previous = -1;
  let firstNote = 0;
  let longestNote = 0;
  let request: AbortController | undefined;
  async function follow(player: HTMLAudioElement, src: string) {
    audio = player;
    previous = -1;
    firstNote = 0;
    score = [];
    request?.abort();
    request = new AbortController();
    const { signal } = request;
    player.addEventListener("play", requestDraw, { signal });
    requestDraw();
    try {
      const response = await fetch(
        src.replace("/music/", "/music/score/").replace(".mp3", ".json"),
        { signal },
      );
      const notes: Note[] = await response.json();
      if (signal.aborted) return;
      score = notes;
      longestNote = notes.reduce((longest, [a, b]) => Math.max(longest, b - a), 0);
      previous = -1;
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
    new T.MeshBasicMaterial({ toneMapped: false }),
    88,
  );
  spark.frustumCulled = false;
  spark.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const amber = new T.Color(0xf6a738),
    seaGlass = new T.Color(0x29b69f);
  spark.setColorAt(0, amber);
  spark.count = 0;
  scene.add(spark);
  // Compile only the final, lit material variants before the card arrives.
  // The character can finish loading separately on a slower connection.
  function uploadPrints(model: T.Group) {
    model.traverse((part) => {
      if (part instanceof T.Mesh && part.material.map) renderer.initTexture(part.material.map);
    });
  }
  await lights.environment;
  await nextFrame();
  renderer.initTexture(scene.environment!);
  await nextFrame();
  uploadPrints(theatre.group);
  await nextFrame();
  await renderer.compileAsync(scene, camera);
  void singerAsset.then(async (asset) => {
    if (!asset) return;
    const singer = asset.scene;
    await nextFrame();
    if (!events.signal.aborted) {
      uploadPrints(singer);
      await renderer.compileAsync(singer, camera, scene);
    }
    if (events.signal.aborted) disposeMeshes(singer);
    else {
      theatre.addSinger(singer);
      requestDraw();
    }
  });
  const glint = new T.Object3D();
  const velocity = new Float32Array(88);
  function strike(key: number, strength: number) {
    strikes[key] = time;
    velocity[key] = strength;
    beat = Math.max(beat, strength);
    levels[key] = Math.max(levels[key], strength);
  }
  function sampleScore(now: number) {
    // Seek to the earliest possible sustained note, then move only forwards
    // while playing. Overlapping voices can end in a different order.
    if (previous < 0 || now < previous || now - previous > 0.5) {
      let low = 0,
        high = score.length;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (score[mid][0] < now - longestNote) low = mid + 1;
        else high = mid;
      }
      firstNote = low;
      previous = now - 0.16;
    }
    while (firstNote < score.length && score[firstNote][1] <= now) firstNote++;
    for (let i = firstNote; i < score.length; i++) {
      const [start, end, midi, velocity] = score[i];
      if (start > now) break;
      if (end <= now) continue;
      const index = midi - 21;
      const strength = 0.4 + 0.6 * velocity;
      strengths[index] = Math.max(strengths[index], strength);
      if (start > previous && now - start < 0.16) strike(index, strength);
    }
    previous = now;
  }
  function animate(dt: number) {
    strengths.fill(0);
    if (audio && !audio.paused && !audio.seeking) sampleScore(audio.currentTime);
    else previous = -1;
    for (const index of held.values()) strengths[index] = 1;
    spark.count = 0;
    for (let i = 0; i < 88; i++) {
      if (reduced.matches) {
        levels[i] = strengths[i];
        continue;
      }
      const speed = strengths[i] > levels[i] ? 55 : 18;
      if (time - strikes[i] > 0.065 || strengths[i] > levels[i])
        levels[i] = mix(strengths[i], levels[i], Math.exp(-speed * dt));
      const age = (time - strikes[i]) / 0.72;
      if (age >= 1) continue;
      const { x, accidental } = piano.keys[i];
      const rise = age * (1.7 - 0.7 * age);
      const s = (0.022 + 0.028 * velocity[i]) * (1 - age * age);
      glint.scale.set(s, (2.3 - 1.2 * age) * s, s * 0.68);
      glint.position.set(
        x + 0.084 * age * Math.sin(i * 7 + age * 4),
        0.09 + rise * (0.32 + 0.64 * velocity[i]),
        (accidental ? 2.05 : 2.37) - rise * 0.47,
      );
      glint.rotation.set(0, age * 5 + i, 0.22 * Math.sin(age * 5 + i));
      glint.updateMatrix();
      spark.setColorAt(spark.count, accidental ? amber : seaGlass);
      spark.setMatrixAt(spark.count++, glint.matrix);
    }
    spark.visible = spark.count > 0;
    if (spark.visible) spark.instanceMatrix.needsUpdate = spark.instanceColor!.needsUpdate = true;
    piano.update(levels);
    movement = mix(beat, movement, Math.exp(-dt * 24));
    beat *= Math.exp(-dt * 6);
    theatre.update(reduced.matches ? 0 : time, reduced.matches ? 0 : movement);
  }

  const ray = new T.Raycaster();
  const keyboard = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const whiteKeys = piano.keys
    .map((key, index) => ({ ...key, index }))
    .filter((key) => !key.accidental);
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
    const hit = ray.intersectObjects(piano.group.children, false)[0];
    if (hit?.instanceId !== undefined) return hit.object.userData.keys[hit.instanceId];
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
    requestDraw();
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
    requestDraw();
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
      requestDraw();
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
  // A–K is the octave above middle C. Each key gets its own voice, just
  // like each finger on a touch screen. Reserve -1 for the arrow-key cursor.
  const octave = Array.from("AWSEDFTGYHUJK", (letter) => "Key" + letter);
  function selectNote(index: number, id: number) {
    selected = index;
    if (zoomed && Math.abs(piano.keys[index].x - pan) > keySpan() / (2 * scale) - 0.08) {
      pan = piano.keys[index].x;
      frameCamera();
    }
    play(id, index);
  }
  canvas.addEventListener(
    "keydown",
    (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const semitone = octave.indexOf(event.code);
      if (semitone >= 0) {
        event.preventDefault();
        if (!event.repeat) selectNote(39 + semitone, -2 - semitone);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        selectNote(clamp(selected + (event.key === "ArrowRight" ? 1 : -1), 0, 87), -1);
      } else if (event.key === "+" || event.key === "-" || event.key === "=") {
        event.preventDefault();
        zoomBy(event.key === "-" ? 1 / 1.22 : 1.22);
      } else if (event.code === "Space" || event.key === "Enter") {
        event.preventDefault();
        play(-1, selected);
      }
    },
    options,
  );
  canvas.addEventListener(
    "keyup",
    (event) => {
      const semitone = octave.indexOf(event.code);
      if (semitone >= 0) lift(-2 - semitone);
      else if (["ArrowLeft", "ArrowRight", "Space", "Enter"].includes(event.code)) lift(-1);
    },
    options,
  );
  function releaseAll() {
    for (const id of held.keys()) lift(id);
    pointers.clear();
    pinch = 0;
  }
  canvas.addEventListener("blur", releaseAll, options);
  window.addEventListener("blur", releaseAll, options);

  function smooth(current: number, goal: number, dt: number, rate: number) {
    if (reduced.matches || Math.abs(goal - current) < 0.0001) return goal;
    return mix(goal, current, Math.exp(-dt * rate));
  }
  function draw(now: number) {
    frame = 0;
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
    // With reduced motion a paused instrument is a still life. Input, playback
    // or an arriving model wakes it without a permanent rendering loop.
    if (!reduced.matches || (orbit && !zoomed) || (audio && !audio.paused)) requestDraw();
  }
  function syncRendering() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (inView && front && !document.hidden) {
      last = performance.now();
      requestDraw();
    } else {
      releaseAll();
      previous = -1;
      levels.fill(0);
      strikes.fill(-1);
    }
  }
  const visible = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncRendering();
  });
  visible.observe(canvas);
  document.addEventListener("visibilitychange", syncRendering, options);
  reduced.addEventListener("change", requestDraw, options);

  function focusKeys(value: boolean) {
    // Take the short way home even after several full turns.
    angle -= Math.round((angle - homeAngle) / (Math.PI * 2)) * Math.PI * 2;
    desiredAngle = value ? angle : homeAngle;
    desiredElevation = homeElevation;
    desiredScale = 1;
    zoomed = value;
    pan = 0;
    resumeAt = time + 3;
    requestDraw();
  }

  return {
    follow,
    focusKeys,
    setFront(value: boolean) {
      if (front === value) return;
      front = value;
      syncRendering();
    },
    tuneCamera(values: Framing, onInput: typeof adjust) {
      tuning = values;
      adjust = onInput;
      orbitFrame = 1;
      frameCamera();
      requestDraw();
    },
    viewAngle() {
      return (
        Math.round(T.MathUtils.radToDeg(Math.atan2(Math.sin(angle), Math.cos(angle))) * 10) / 10
      );
    },
    setOrbit(enabled: boolean) {
      if (enabled && !orbit) resumeAt = time;
      orbit = enabled;
      requestDraw();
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
      lights.dispose();
      disposeMeshes(scene);
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
