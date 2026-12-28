import { CustomToneMapping, ShaderChunk, type WebGLRenderer } from "three";

/** Film rengi: gölgeler maviye, ışıklar sarıya döner, karşıtlık artar. Ayrı ekran geçişi değildir, her boyanın sonunda hesaplanır. */
const GRADE = `vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure;
  float light = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
  color = max( vec3( 0.0 ), mix( vec3( light ), color, 1.03 ) );
  color *= pow( max( light, 0.001 ) / 0.22, 0.16 );
  color += mix( vec3( -0.002, 0.002, 0.012 ), vec3( 0.014, 0.004, -0.006 ), smoothstep( 0.02, 0.5, light ) );
  vec3 over = max( vec3( 0.0 ), color - 0.7 );
  return max( vec3( 0.0 ), min( color, vec3( 0.7 ) ) + 0.3 * ( 1.0 - exp( -over / 0.3 ) ) );
}`;

export function gradeColors(renderer: WebGLRenderer) {
  ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace("vec3 CustomToneMapping( vec3 color ) { return color; }", GRADE);
  renderer.toneMapping = CustomToneMapping;
}
