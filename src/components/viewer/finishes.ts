import * as THREE from "three";

// World-space board joints work on both single-piece and batched models,
// including the early CAD exports without UV coordinates.
export function applyFinish(mat: THREE.MeshStandardMaterial) {
  const name = mat.name.toLowerCase();
  const siding =
    name === "mat_siding" || name === "pbr_charcoal" || name === "pbr_galv";
  const roof = name === "mat_roofing";
  if (name === "mat_glazing") {
    mat.color.set("#7599a4");
    mat.roughness = 0.18;
    mat.opacity = 0.37;
  }
  if (name === "mat_framing") mat.color.set("#bb8150");
  if (name === "mat_sheathing") mat.color.set("#c69163");
  if (!siding && !roof) return;
  if (name === "mat_siding") mat.color.set("#865236");
  if (name === "pbr_charcoal") mat.color.set("#333839");
  if (roof) mat.color.set("#484a49");
  mat.roughness = name === "mat_siding" ? 0.76 : 0.46;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 panelPosition;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
       panelPosition = (modelMatrix * vec4(position, 1.)).xyz;`,
      );
    shader.fragmentShader =
      "varying vec3 panelPosition;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
       vec3 face = abs(cross(dFdx(panelPosition), dFdy(panelPosition)));
       float along = face.x > face.z ? panelPosition.z : panelPosition.x;
       float u = face.y > max(face.x,face.z) ? panelPosition.z / .41 : along / .185;
       float aa = max(fwidth(u), .0001);
       float groove = 1. - smoothstep(.016, .016 + aa, abs(fract(u) - .5));
       float variation = fract(sin(floor(u + .5)*89.34)*4281.23);
       diffuseColor.rgb *= 1.0 - (1.0 - smoothstep(.14,.6,aa)) * (.38 * groove + .14 * variation);`,
      );
  };
}
