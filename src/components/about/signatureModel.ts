import * as T from "three";
import fullMatrix from "./signatureDotMatrix.json";
import compactMatrix from "./signatureCompactMatrix.json";

// The dots were optically sampled from frame 35 of the author's 5-mini.gif.
// Each dot stores its ink centroid, radius, palette entry and outline flag.
// Articulated dots also identify the original motif and distance along a limb or line.
const unit = 1 / 1500;
const centreX = 3595.5;
const centreY = 426.5;
const depth = 0.115;
const firstLongitude = ((104.07 + 84) * Math.PI) / 180;

function pointGeometry(matrix: typeof fullMatrix) {
  const marks: number[] = [];
  const inks: number[] = [];
  const seeds: number[] = [];
  const stamps: number[] = [];
  let state = 65045;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }

  function point(
    x: number,
    y: number,
    z: number,
    ink: number[],
    radius: number,
    wall: number,
    motif: number,
    along: number,
  ) {
    marks.push(x, y, z);
    inks.push(ink[0], ink[1], ink[2]);
    seeds.push(random(), random(), random());
    stamps.push(radius, wall, motif, along / 255);
  }
  for (const [
    sourceX,
    sourceY,
    dotRadius,
    colorIndex,
    edge,
    motif = 0,
    along = 0,
  ] of matrix.points) {
    const x = (sourceX - centreX) * unit;
    const y = (centreY - sourceY) * unit;
    const radius = dotRadius * unit;
    const ink = matrix.palette[colorIndex];
    point(x, y, depth / 2, ink, radius, 0, motif, along);
    if (edge) {
      // Three recessed rows give the letters thickness as they turn toward us.
      for (let layer = 1; layer <= 3; layer++) {
        point(x, y, depth * (0.5 - layer / 3), ink, radius * 0.73, layer / 3, motif, along);
      }
    }
  }

  const count = marks.length / 3;
  const targets = new Float32Array(count * 3);
  const order = Array.from({ length: count }, (_, i) => i);
  // Sorting by source X keeps neighbouring letters travelling in ribbons
  // instead of sending every letter indiscriminately across the whole sphere.
  order.sort((a, b) => marks[a * 3] - marks[b * 3] || marks[a * 3 + 1] - marks[b * 3 + 1]);
  const c = Math.cos(firstLongitude),
    s = Math.sin(firstLongitude);
  for (let k = 0; k < count; k++) {
    const i = order[k];
    const x = ((k + 0.5) / count) * 2 - 1;
    const ring = Math.sqrt(1 - x * x);
    const a = k * 2.399963229728653;
    const y = ring * Math.cos(a),
      z = ring * Math.sin(a);
    targets[3 * i] = c * x + s * z;
    targets[3 * i + 1] = y;
    targets[3 * i + 2] = -s * x + c * z;
  }
  const geometry = new T.InstancedBufferGeometry();
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
  );
  geometry.setAttribute("mark", new T.InstancedBufferAttribute(new Float32Array(marks), 3));
  geometry.setAttribute("ink", new T.InstancedBufferAttribute(new Uint8Array(inks), 3, true));
  geometry.setAttribute("randoms", new T.InstancedBufferAttribute(new Float32Array(seeds), 3));
  geometry.setAttribute("stamp", new T.InstancedBufferAttribute(new Float32Array(stamps), 4));
  geometry.setAttribute("earthNormal", new T.InstancedBufferAttribute(targets, 3));
  geometry.instanceCount = count;
  return geometry;
}

const vertex = /* glsl */ `
attribute vec3 mark, ink, randoms, earthNormal;
attribute vec4 stamp;
uniform float uTime, uEntry, uTurn, uMorph, uCompact, uApproachAngle, uDark;
uniform vec2 uPointer, uReach;
uniform vec3 uTap;
uniform float uSpeed;
uniform mat4 uEarth;
uniform sampler2D uMap;
varying vec2 vDot;
varying vec3 vInk;
varying float vAlpha;

mat2 rotate(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }

void main() {
  vec3 samplePos = mark;
  float motif = stamp.z;
  float alongMotif = stamp.w;
  float activity = smoothstep(.40,.91,uEntry)*(1.-smoothstep(.12,.74,uMorph));
  float inkSize = 1.;
  float echo = 0.;
  if (motif >= 1. && motif <= 6.) {
    // The face and mantle share one floating body; the five tips bend away
    // from their attachment points with separate phases. The black O is untagged.
    vec2 mantle = vec2(${(2318 - centreX) * unit},${(centreY - 390) * unit});
    float tide = 1.66*uTime;
    vec2 floating = rotate(.033*sin(tide-.65))*(mark.xy-mantle)+mantle;
    floating += vec2(.0054*cos(tide*.76),.0245*sin(tide));
    float bend = 2.35*uTime + (motif-2.)*1.47 - 1.55*alongMotif;
    floating += alongMotif*vec2(.0125*cos(bend+.36),.020*sin(bend));
    samplePos.xy += (floating-mark.xy)*activity;
    samplePos.z += .008*alongMotif*cos(bend)*activity;
  } else if (motif == 7.) {
    // Only the sampled pupil travels across the white of the eye.
    float angle = 1.34*uTime-.52;
    float gaze = sin(angle);
    gaze *= 1.51-.51*gaze*gaze;
    vec2 pupil = vec2(${(5377 - centreX) * unit},${(centreY - 422) * unit});
    vec2 offset = vec2(.0116*gaze-.0015, -.0021-.0036*(1.-cos(angle)));
    samplePos.xy += activity*(offset-.16*(mark.xy-pupil));
    inkSize += .05*activity;
  } else if (motif >= 8.) {
    // Each of the three original sound lines lifts from the grille in turn.
    float lane = motif-8.;
    float beat = uTime*2.76 - lane*1.34 - 1.16*alongMotif;
    float pulse = pow(.5+.5*cos(beat),2.45);
    vec2 drift = vec2(.012+.024*alongMotif,
                      .011*(1.-lane)+.007*sin(3.14159*alongMotif));
    samplePos.xy += activity*(pulse*drift+vec2(0.,.0046*sin(beat)));
    echo = (1.-pulse)*activity;
    inkSize += activity*(-.08+.40*pulse);
  }
  float word = step(.56, samplePos.x);
  samplePos.xy += uCompact * mix(vec2(.8173,.242), vec2(-1.295,-.278), word);
  float ripple = uTime*1.40 - mark.x*3.38 + mark.y*2.65;
  float wave = .76*sin(ripple) + .24*sin(uTime*.83 - mark.x*6.1 - mark.y*3.8);
  float breath = .5+.5*wave;
  vec2 mouse = uPointer * uReach;
  vec2 delta = samplePos.xy - mouse;
  float mouseLight = exp(-dot(delta,delta)*6.5);
  // A travelling ripple follows the pointer and recedes after a tap. Its
  // envelope fades before the type turns so the route remains scroll-driven.
  float pulseAge = max(0.,uTime - uTap.z);
  vec2 pulseOffset = samplePos.xy - uTap.xy * uReach;
  float band = length(pulseOffset) - pulseAge * 2.08;
  float pulse = exp(-band*band*17.) * (1.-smoothstep(.05,1.62,pulseAge));
  float spark = activity * (1.-smoothstep(.01,.62,uTurn));
  float caustic = spark * (pulse + .56 * uSpeed * mouseLight);
  samplePos.xy += spark * (.056 * pulse * pulseOffset/(.18+length(pulseOffset))
                         + .16 * delta*mouseLight*uSpeed);
  samplePos.z += .16*caustic;
  inkSize *= 1. + .34 * caustic;
  float spacing = mix(.0307,.0427,uCompact);
  samplePos.xy += spacing*vec2(.15*cos(ripple+.38), .22*wave);
  samplePos.z += .027*wave + .070*mouseLight*(length(uPointer)*.75);
  samplePos.xy += .021*delta*mouseLight*length(uPointer);
  samplePos.xy *= 1.+.0045*wave;

  float turn = smoothstep(0.,1.,uTurn);
  float yaw = .024 + 1.26*turn - .043*uPointer.x*(1.-turn);
  samplePos.xz = rotate(yaw) * samplePos.xz;
  samplePos.yz = rotate(-.255+.42*turn-.025*uPointer.y) * samplePos.yz;
  samplePos.xy = rotate(-.008+.095*turn) * samplePos.xy;

  // Each point gets a real pinhole size from its rotated camera-facing depth.
  // The physical studio uses an orthographic camera for the later exhibits.
  float depthRatio = 3.16 / max(1.05, 3.16 - samplePos.z);
  float perspective = mix(1.,depthRatio,turn);
  samplePos.xy *= perspective;
  samplePos.y += turn*(.09+.255*max(0.,samplePos.z));

  float lag = .085*randoms.y + .126*(mark.x+2.2)/4.4;
  float settled = smoothstep(lag, .80+lag, uEntry);
  float loose = 1.-settled;
  float fil = floor(randoms.y*3.);
  float along = mix(randoms.x,clamp((mark.x+2.15)/4.3,0.,1.),.28);
  float ribbon = 3.95*along + .88*fil;
  float spread = randoms.z*2.-1.;
  float width = .043+.11*pow(sin(3.14159*along),2.);
  float bandY = mix(mix(.31,-.32,step(.5,fil)),.17,step(1.5,fil));
  vec3 cloud = vec3((along-.5)*2.78 + (fil-1.)*.83,
                    (.32+.042*fil)*sin(ribbon) + bandY + spread*width,
                    .67*cos(ribbon) + .24*(fract(randoms.y*3.)-.5));
  cloud.x *= mix(1.,.64,uCompact);
  vec3 loc = mix(samplePos,cloud,loose);
  float gatherArc = sin(loose*3.14159);
  float twist = ribbon*1.26 + loose*2.2 + uApproachAngle;
  loc.yz += gatherArc*vec2(.22*sin(twist) + .055*spread,.46*cos(twist) + .19*spread);
  vec4 origin = modelMatrix * vec4(loc,1.);
  vec4 target = uEarth * vec4(earthNormal*.9345,1.);
  float laneDelay = .055*(.5-.5*sin(mark.x*1.22))+.033*randoms.y;
  float join = smoothstep(0.,1.,clamp((uMorph-laneDelay)/(1.-laneDelay),0.,1.));
  vec3 world = mix(origin.xyz,target.xyz,join);
  float arch = sin(join*3.14159);
  world.y += arch*(.05+.27*randoms.x+.24*sin(mark.x*2.6)+.039*sin(ripple+.9*earthNormal.y));
  world.x += arch*.025*cos(uTime*.78+earthNormal.y*4.4+mark.y);
  world.z += arch*(.17+.48*randoms.z);
  vec4 mv = viewMatrix*vec4(world,1.);
  float heroUnit = length(modelMatrix[0].xyz);
  float radius = stamp.x*heroUnit*perspective*(.82+.34*breath)*inkSize;
  float rim = smoothstep(.04,.76,turn);
  float wall = step(.001,stamp.y);
  float distanceToEye = smoothstep(-.85,.76,samplePos.z);
  float wallStrength = rim*mix(.49,.86,distanceToEye);
  float scatteredRadius = stamp.x*heroUnit*(.37+.52*randoms.z+.15*cos(ribbon));
  radius = mix(scatteredRadius,radius,settled);

  vec3 toward = normalize(mat3(viewMatrix)*mat3(uEarth)*earthNormal);
  float front = smoothstep(-.04,.28,toward.z);
  // A last ribbon of ink carries the eye across the folding cloud onto the atlas.
  float stripe = 1.-smoothstep(.035,.23,abs(toward.y-.30+.34*toward.x));
  float settlingInk = stripe*front*sin(3.14159*smoothstep(.32,.94,uMorph));
  float sphereUnit = length(uEarth[0].xyz);
  radius = mix(radius,(.0076+.0051*front)*sphereUnit*mix(1.,1.55,uCompact),join)*(1.-.12*arch);
  radius *= 1.+.27*settlingInk;
  float sphereCoverage = 1.-smoothstep(.83,.998,uMorph);
  vAlpha = mix(mix(.29,.74,randoms.x)*mix(1.,.17,wall),
               mix(1.,wallStrength,wall), settled);
  vAlpha = mix(vAlpha,.085+.88*front,join)*sphereCoverage*(1.-.34*arch*wall);
  vec3 stroke = ink;
  if (uDark > .5) {
    float value = max(ink.r,max(ink.g,ink.b));
    float chroma = value - min(ink.r,min(ink.g,ink.b));
    vec3 nightInk = mix(ink,vec3(.94,.97,1.),.54*(1.-value));
    // Keep the dark eyes inside the purple octopus. The black letter strokes
    // and the pupil in the open counter of the D reverse with the page.
    vec3 neutral = motif == 1. ? ink : vec3(.92,.93,.95);
    stroke = mix(neutral,nightInk,smoothstep(.06,.18,chroma));
  }
  vec3 faceInk = mix(stroke, vec3(.64,.65,.67), .145*(1.-breath));
  faceInk = mix(faceInk,mix(vec3(.08,.52,.51),vec3(.57,.31,.86),breath),.53*caustic);
  faceInk = mix(faceInk,vec3(.57,.57,.60),.67*echo);
  vInk = mix(faceInk, mix(stroke,vec3(.51,.52,.52),.60*stamp.y+.22*(1.-distanceToEye)), rim*wall);
  vInk = mix(vInk,vec3(.39,.44,.47),.23*loose);
  if (uMorph > 0.) {
    float longitude = atan(-earthNormal.z,earthNormal.x);
    vec2 mapUv = vec2(fract(longitude/6.2831853+.5),asin(earthNormal.y)/3.14159265+.5);
    vec3 paper = texture2D(uMap,mapUv).rgb;
    float land = smoothstep(-.015,.09,paper.r-paper.b);
    vec3 atlasInk = mix(vec3(.39,.50,.51),vec3(.59,.55,.45),land);
    atlasInk += (1.-front)*.10;
    atlasInk = mix(atlasInk,pow(paper,vec3(.4545)),.26+.58*smoothstep(.58,.96,uMorph));
    vInk = mix(vInk,atlasInk,smoothstep(.25,.93,join));
    vec3 ribbonInk = mix(vec3(.19,.26,.27),vec3(.68,.76,.78),uDark);
    vInk = mix(vInk,ribbonInk,.54*settlingInk);
  }
  vDot = position.xy*1.28;
  mv.xy += vDot*radius;
  gl_Position = projectionMatrix*mv;
}
`;

const fragment = /* glsl */ `
varying vec2 vDot;
varying vec3 vInk;
varying float vAlpha;
void main() {
  float radius = length(vDot);
  float aa = clamp(fwidth(radius)*.5, .018, .62);
  float a = 1.-smoothstep(1.-aa,1.+aa,radius);
  if (a*vAlpha < .008) discard;
  float glaze = .037*exp(-6.*dot(vDot-vec2(-.28,.36), vDot-vec2(-.28,.36)));
  gl_FragColor=vec4(vInk + glaze,a*vAlpha);
}
`;

export function createSignatureModel() {
  const uniforms = {
    uTime: { value: 0 },
    uEntry: { value: 1 },
    uApproachAngle: { value: Math.random() * 2 * Math.PI },
    uTurn: { value: 0 },
    uMorph: { value: 0 },
    uCompact: { value: 0 },
    uDark: { value: 0 },
    uPointer: { value: new T.Vector2() },
    uReach: { value: new T.Vector2() },
    uTap: { value: new T.Vector3(0, 0, -3) },
    uSpeed: { value: 0 },
    uEarth: { value: new T.Matrix4() },
    uMap: { value: null as T.Texture | null },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  let small = window.innerWidth < 761;
  uniforms.uCompact.value = Number(small);
  const cloud = new T.Mesh(pointGeometry(small ? compactMatrix : fullMatrix), material);
  cloud.name = "signature-dot-matrix";
  cloud.frustumCulled = false;
  cloud.renderOrder = 4;
  const group = new T.Group();
  group.add(cloud);
  function setFrame(
    seconds: number,
    entry: number,
    turn: number,
    morph: number,
    pointerX: number,
    pointerY: number,
    speed: number,
    aspect: number,
  ) {
    uniforms.uTime.value = seconds;
    uniforms.uEntry.value = entry;
    uniforms.uTurn.value = turn;
    uniforms.uMorph.value = morph;
    uniforms.uPointer.value.set(pointerX, pointerY);
    uniforms.uSpeed.value = speed;
    const reach = small ? 2.662 / 1.8 : 4.297 / 1.84;
    uniforms.uReach.value.set(reach, reach / aspect);
  }
  function setGlobeFrame(matrixWorld: T.Matrix4, map: T.Texture) {
    uniforms.uEarth.value.copy(matrixWorld);
    uniforms.uMap.value = map;
  }
  function setCompact(compact: boolean) {
    if (compact === small) return;
    small = compact;
    uniforms.uCompact.value = Number(compact);
    cloud.geometry.dispose();
    cloud.geometry = pointGeometry(compact ? compactMatrix : fullMatrix);
  }
  function pose(turn: number) {
    uniforms.uTurn.value = turn;
  }
  function setDark(dark: boolean) {
    uniforms.uDark.value = Number(dark);
  }
  function ripple(point: T.Vector2, seconds: number) {
    uniforms.uTap.value.set(point.x, point.y, seconds);
  }
  return { group, pose, setFrame, setCompact, setGlobeFrame, setDark, ripple };
}
