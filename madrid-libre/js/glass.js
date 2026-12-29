// What an opening is made of: a pane that shows the picture of the other place exactly where it would be seen, whatever the camera. See link.js.
import * as T from 'three';
const VS = 'uniform mat4 pv;varying vec4 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=pv*w;gl_Position=projectionMatrix*viewMatrix*w;}';
const FS = 'uniform sampler2D t;uniform float k,on;uniform vec3 no;varying vec4 vP;void main(){vec2 u=vP.xy/vP.w*.5+.5;vec3 c=on>.5?min(texture2D(t,u).rgb,vec3(40.))*k:no;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
export const glassOf = () => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { t: { value: null }, pv: { value: new T.Matrix4() }, k: { value: 1 }, on: { value: 0 }, no: { value: new T.Color('#8d8576').multiplyScalar(.5) } } });
