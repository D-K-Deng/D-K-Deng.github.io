import * as T from "three";

// A common screen-space pattern keeps the holes aligned through every layer of
// an exhibit, even through a lens, revolving dial or animated display.
const halftone = /* glsl */ `
  if (abs(turn.x) > .13) {
    vec2 p = (gl_FragCoord.xy - turn.yz) * turn.w;
    vec2 q = mat2(.9763, .2164, -.2164, .9763) * p;
    vec2 cell = floor(q);
    float variation = fract(52.982 * fract(dot(cell, vec2(.06711,.00584))));
    float across = clamp(-sign(turn.x) * (.0046*p.x + .0016*p.y), -.19, .19);
    float field = abs(turn.x) + across + .085*(variation-.5);
    float grain = smoothstep(.325, .785, field);
    float d = length(fract(q) - .5);
    if (d > .72 * (1. - grain)) discard;
    gl_FragColor.rgb = mix(gl_FragColor.rgb, studioPaper, .28 * grain);
  }
  gl_FragColor.rgb = mix(studioPaper, gl_FragColor.rgb, studioDevelopment);
`;

export function studioTransition(
  group: T.Group,
  paper: { value: T.Color },
  development: { value: number },
) {
  const turn = new T.Vector4();
  const materials = new Set<T.Material>();
  group.traverse((part) => {
    if (part instanceof T.Mesh) for (const mat of [part.material].flat()) materials.add(mat);
  });
  for (const material of materials) {
    const prepare = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key + "-studio-dots";
    material.onBeforeCompile = function (shader, gl) {
      prepare.call(this, shader, gl);
      shader.uniforms.turn = { value: turn };
      shader.uniforms.studioPaper = paper;
      shader.uniforms.studioDevelopment = development;
      const input =
        "uniform vec4 turn; uniform vec3 studioPaper; uniform float studioDevelopment;\n";
      shader.fragmentShader = input + shader.fragmentShader.replace(/}\s*$/, halftone + "\n}");
    };
  }
  return turn;
}
