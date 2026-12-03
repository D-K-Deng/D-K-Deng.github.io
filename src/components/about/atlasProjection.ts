import surface from "./atlas-surface.webp?url";

export const stations = [
  {
    lat: 30.5728,
    lng: 104.0668,
    en: "Chengdu",
    zh: "成都",
    colors: ["#e5473a", "#a91f2d"],
  },
  {
    lat: 31.3856,
    lng: 120.9807,
    en: "Kunshan",
    zh: "昆山",
    colors: ["#006633", "#003399"],
  },
  {
    lat: 36.0014,
    lng: -78.9382,
    en: "Durham",
    zh: "达勒姆",
    colors: ["#012169", "#00539b"],
  },
  {
    lat: 22.901,
    lng: 113.475,
    en: "Guangzhou",
    zh: "广州",
    colors: ["#996600", "#003366"],
  },
  {
    lat: 43.7044,
    lng: -72.2887,
    en: "Hanover",
    zh: "汉诺威",
    colors: ["#00693e", "#004c2c"],
  },
];

const rad = Math.PI / 180;
const pitch = 17 * rad;
const tilt = -8 * rad;
type GeoPoint = { lat: number; lng: number; height?: number };

function interpolateLeg(leg: number, t: number): GeoPoint {
  const a = stations[leg],
    b = stations[leg + 1];
  const longitudeDelta = ((b.lng - a.lng + 540) % 360) - 180;
  return {
    lat: a.lat + (b.lat - a.lat) * t,
    lng: a.lng + longitudeDelta * t,
    height: (leg === 0 ? 0.008 : 0.055) * Math.sin(Math.PI * t) ** 2,
  };
}

export function project(point: GeoPoint, yaw: number) {
  const lat = point.lat * rad,
    lng = (point.lng - yaw) * rad;
  const east = Math.cos(lat) * Math.sin(lng);
  const forward = Math.cos(lat) * Math.cos(lng);
  const north = Math.sin(lat) * Math.cos(pitch) - forward * Math.sin(pitch);
  const depth = Math.sin(lat) * Math.sin(pitch) + forward * Math.cos(pitch);
  const r = 212 * (1 + (point.height ?? 0));
  return {
    x: 320 + r * (east * Math.cos(tilt) - north * Math.sin(tilt)),
    y: 270 - r * (east * Math.sin(tilt) + north * Math.cos(tilt)),
    visible: depth >= 0,
  };
}

const route = Array.from({ length: 4 * 72 + 1 }, (_, i) => {
  const leg = Math.min(3, Math.floor(i / 72));
  return interpolateLeg(leg, i / 72 - leg);
});

function frontPath(points: GeoPoint[], yaw: number) {
  let path = "",
    penDown = false;
  for (const point of points) {
    const projected = project(point, yaw);
    if (projected.visible) {
      path +=
        (penDown ? "L" : "M") +
        projected.x.toFixed(1) +
        "," +
        projected.y.toFixed(1);
    }
    penDown = projected.visible;
  }
  return path;
}

export function atlasView(progress: number) {
  const s = Math.max(0, Math.min(1, progress)) * 4;
  const leg = Math.min(3, Math.floor(s));
  const local = s - leg;
  // Hold each printed stop before crossing the ocean so the adjacent note
  // and its map can be read together while the reader continues scrolling.
  const transit = Math.max(0, Math.min(1, (local - 0.23) / 0.54));
  const t = transit * transit * (3 - 2 * transit);
  const traveler = interpolateLeg(leg, t);
  const yaw = traveler.lng - 11;
  const traveled = route.slice(0, Math.floor((leg + t) * 72) + 1);
  traveled.push(traveler);
  return {
    yaw,
    leg,
    t,
    index: Math.round(s),
    nearStation: Math.abs(s - Math.round(s)) < 0.33,
    pins: stations.map((s) => project(s, yaw)),
    traveler: project(traveler, yaw),
    complete: frontPath(traveled, yaw),
    route: frontPath(route, yaw),
  };
}

// Inverse orthographic projection. One textured triangle draws the entire globe;
// route pins use the same forward projection above.
const vertex = `attribute vec2 position;
varying vec2 v;
void main() { v=position; gl_Position=vec4(position,0.,1.); }`;

const fragment = `precision highp float;
varying vec2 v;
uniform sampler2D albedo;
uniform float longitude;
uniform float pixels;
void main(){
  float dist=length(v);
  if(dist>1.0)discard;
  float z=sqrt(max(0.,1.-dot(v,v)));
  float a=radians(-8.), b=radians(17.);
  float east=v.x*cos(a)+v.y*sin(a);
  float north=-v.x*sin(a)+v.y*cos(a);
  float phi=asin(clamp(north*cos(b)+z*sin(b),-1.,1.));
  float lambda=atan(east,z*cos(b)-north*sin(b))+longitude;
  vec3 color=texture2D(albedo,vec2(fract(lambda/6.2831853+.5),.5-phi/3.14159265)).rgb;
  vec3 n=vec3(v,z);
  float light=.56+.48*max(0.,dot(n,vec3(-.54,.43,.72)));
  float glaze=pow(max(0.,dot(n,vec3(-.5,.42,.76))),12.);
  float rim=.19*pow(1.-z,4.);
  gl_FragColor=vec4(color*light+glaze*vec3(.095,.078,.052)+rim*vec3(.32,.46,.45), clamp((1.-dist)*pixels*.5,0.,1.));
}`;

export function mountAtlas(canvas: HTMLCanvasElement, onReady: () => void) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: false,
    antialias: false,
  });
  if (!gl) return;
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const longitude = gl.getUniformLocation(program, "longitude");
  const pixels = gl.getUniformLocation(program, "pixels");
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  let current = stations[0].lng - 11,
    ready = false;
  function draw(yaw: number) {
    current = yaw;
    if (!ready || !gl) return;
    gl.uniform1f(longitude, current * rad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const resize = () => {
    const side = Math.max(
      1,
      Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio, 2)),
    );
    canvas.width = canvas.height = side;
    gl.viewport(0, 0, side, side);
    gl.uniform1f(pixels, side);
    draw(current);
  };
  const image = new Image();
  image.onload = () => {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    ready = true;
    resize();
    onReady();
  };
  image.src = surface;
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  return {
    draw,
    destroy() {
      image.onload = null;
      observer.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
