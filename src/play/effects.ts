import * as T from "three";
import { deutanColorMatrix } from "../preview/color-vision.ts";
import { CONDITIONS, type Condition } from "./rules.ts";

// Render into a linear color buffer with the scene's actual perspective depth.
// A short spiral kernel keeps the blur cost independent of its radius.
export function optics(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
    samples: 2,
  });
  const scene = new T.Scene();
  const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    picture: { value: target.texture },
    depthMap: { value: target.depthTexture },
    clip: { value: new T.Vector2(camera.near, camera.far) },
    ratio: { value: 1 },
    mode: { value: 0 },
    power: { value: 0 },
    deutan: { value: new T.Matrix3() },
  };
  const shader = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 coord;
      void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader: `
      uniform sampler2D picture, depthMap;
      uniform vec2 clip;
      uniform float ratio, power;
      uniform int mode;
      uniform mat3 deutan;
      varying vec2 coord;
      vec3 blur(vec2 scale) {
        vec3 sum = texture2D(picture,coord).rgb;
        vec2 p = vec2(1.,0.);
        for (int i=1;i<=24;i++) {
          p = mat2(-.73737,.67549,-.67549,-.73737)*p;
          sum += texture2D(picture,coord + p*sqrt(float(i)/24.)*scale).rgb;
        }
        return sum/25.;
      }
      void main(){
        vec3 c = texture2D(picture,coord).rgb;
        vec2 aspect = vec2(1./ratio,1.);
        if(mode<2){
          float z = texture2D(depthMap,coord).x;
          float meters = clip.x*clip.y / (clip.y - z*(clip.y-clip.x));
          float amount = mode==0 ? smoothstep(.7,6.,meters) : 1.-smoothstep(.6,2.7,meters);
          if(amount>.01) c=blur(aspect*.032*power*amount);
        } else if(mode==2) {
          c=blur(aspect*vec2(.024,.002)*power);
        } else if(mode==3) {
          c=mix(c,blur(aspect*.035*power),power*.68);
          c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),power*.52);
          c=mix(c,vec3(.82,.76,.62),power*.39);
        } else if(mode==4) {
          float r=length((coord-.5)/aspect);
          float aperture=mix(1.,.112,pow(power,.55));
          c*=1.-smoothstep(aperture,aperture+.09,r);
        } else {
          c=max(vec3(0.),deutan*c);
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }
    `,
  });
  scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), shader));
  let lastPercent = -1;
  return (world: T.Scene, condition: Condition, power: number) => {
    if (!power) {
      renderer.render(world, camera);
      return;
    }
    const { width, height } = renderer.domElement;
    target.setSize(width, height);
    uniforms.ratio.value = width / height;
    uniforms.mode.value = CONDITIONS.indexOf(condition);
    uniforms.power.value = power;
    const percent = Math.round(power * 100);
    if (condition === "color" && percent !== lastPercent) {
      const m = deutanColorMatrix(percent);
      uniforms.deutan.value.set(m[0], m[1], m[2], m[5], m[6], m[7], m[10], m[11], m[12]);
      lastPercent = percent;
    }
    renderer.setRenderTarget(target);
    renderer.render(world, camera);
    renderer.setRenderTarget(null);
    renderer.render(scene, screen);
  };
}
