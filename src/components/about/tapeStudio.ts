import * as T from "three";
import { createTapeModel } from "./tapeModel";

function lightbox(renderer: T.WebGLRenderer) {
  const studio = new T.Scene();
  studio.background = new T.Color("#a8a29a");
  function panel(
    color: T.Color,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
  ) {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    studio.add(m);
  }
  panel(new T.Color(5.3, 4.85, 4.4), 7, 5, -3, 5, 3);
  panel(new T.Color(2.8, 3.1, 3.3), 2.6, 6, 4, 1, -2);
  panel(new T.Color(0.035, 0.035, 0.035), 4, 7, -4, -1, -2);
  const pmrem = new T.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(studio, 0.025);
  pmrem.dispose();
  studio.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.geometry.dispose();
      o.material.dispose();
    }
  });
  return environment;
}

export function mountTapeStudio(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
    preserveDrawingBuffer: false,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.07;
  renderer.setClearColor(0x000000, 0);
  const scene = new T.Scene();
  const environment = lightbox(renderer);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.85;
  const camera = new T.PerspectiveCamera(31, 1, 0.1, 50);
  camera.position.set(0, 0, 10.4);
  const { body, reels, reelRatio } = createTapeModel();
  scene.add(body);
  const key = new T.DirectionalLight(0xfff4dc, 2.1);
  key.position.set(-3.6, 5, 6);
  scene.add(key);
  const rim = new T.DirectionalLight(0xdfeaff, 1.2);
  rim.position.set(4, 0.4, -3);
  scene.add(rim);
  const fill = new T.HemisphereLight(0xe9e8df, 0x968477, 1.0);
  scene.add(fill);

  // A feathered product shadow gives the object a surface on the transparent canvas.
  const disk = document.createElement("canvas");
  disk.width = 256;
  disk.height = 128;
  const c = disk.getContext("2d")!;
  c.scale(2, 1);
  const gradient = c.createRadialGradient(64, 64, 1, 64, 64, 63);
  gradient.addColorStop(0, "rgba(22,18,15,0.53)");
  gradient.addColorStop(0.44, "rgba(22,18,15,0.22)");
  gradient.addColorStop(1, "rgba(22,18,15,0)");
  c.fillStyle = gradient;
  c.fillRect(0, 0, 128, 128);
  const shadowTexture = new T.CanvasTexture(disk);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(6.4, 1.1),
    new T.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.53,
      toneMapped: false,
    }),
  );
  shadow.position.set(0.25, -1.88, -1.4);
  scene.add(shadow);
  let progress = 0,
    playing = false,
    spoolAngle = 0,
    shown = true,
    raf = 0,
    w = 1,
    h = 1;
  let previousFrame: number | undefined;
  function paint(now: number) {
    raf = 0;
    if (!shown || document.hidden || w < 2 || h < 2) return;
    if (playing && previousFrame !== undefined) {
      spoolAngle += (now - previousFrame) * 0.0007;
    }
    previousFrame = playing ? now : undefined;
    const p = progress;
    const flip = T.MathUtils.smootherstep(p, 0.08, 0.91);
    const edgeOn = Math.sin(Math.PI * flip);
    body.rotation.set(
      -0.22 + 0.41 * flip + 0.15 * edgeOn,
      -0.48 - (Math.PI - 0.15) * flip,
      -0.16 + 0.22 * flip,
      "YXZ",
    );
    body.position.set(0, 0.1 + 0.08 * edgeOn, -0.66 * edgeOn);
    reels[0].rotation.z = -spoolAngle;
    reels[1].rotation.z = -spoolAngle * reelRatio;
    shadow.rotation.z = -0.07 + flip * 0.03;
    shadow.scale.x = 1 - 0.55 * edgeOn;
    shadow.material.opacity = 0.53 - 0.14 * edgeOn;
    renderer.render(scene, camera);
    if (playing) requestPaint();
  }
  function requestPaint() {
    if (shown && !document.hidden && !raf) raf = requestAnimationFrame(paint);
  }
  function visibilityChanged() {
    previousFrame = undefined;
    if (shown && !document.hidden) {
      requestPaint();
    } else {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (w < 2 || h < 2) return;
    camera.aspect = w / h;
    const verticalSpan = Math.max(4.86, 6.3 / camera.aspect);
    camera.position.z =
      verticalSpan / (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)));
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    requestPaint();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const io = new IntersectionObserver(([entry]) => {
    shown = entry.isIntersecting;
    visibilityChanged();
  });
  io.observe(canvas);
  document.addEventListener("visibilitychange", visibilityChanged);
  resize();
  return {
    setProgress(value: number) {
      progress = Math.min(1, Math.max(0, value));
      requestPaint();
    },
    setPlaying(value: boolean) {
      if (playing === value) return;
      playing = value;
      previousFrame = undefined;
      requestPaint();
    },
    dispose() {
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", visibilityChanged);
      cancelAnimationFrame(raf);
      const geometries = new Set<T.BufferGeometry>(),
        materials = new Set<T.Material>(),
        textures = new Set<T.Texture>();
      scene.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        geometries.add(o.geometry);
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          materials.add(m);
          if (m.map) textures.add(m.map);
          if (m.bumpMap) textures.add(m.bumpMap);
        }
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
