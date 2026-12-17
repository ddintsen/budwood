import{c as e}from"./sim-BIgoAD9g.js";import{C as t,_ as n,b as r,c as i,g as a,l as o,m as s,n as c,o as l,p as u,r as d,s as f,x as p}from"./builder-123GxXFN.js";import{$ as m,$t as h,Dn as g,H as _,I as v,J as y,L as b,M as x,N as S,On as C,Q as w,V as T,X as ee,Y as E,_t as D,a as O,an as k,cn as A,d as j,g as M,gt as N,it as te,jn as P,l as ne,o as F,q as re,rt as I,sn as L,st as R,u as z,y as B,yn as ie}from"./three.core-GbyC0kW7.js";var V={main:0,far:1,near:2},ae=`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,oe=`
uniform sampler2D tMap;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(tMap, vUv) * 0.227027;
  c += (texture2D(tMap, vUv + uStep * 1.384615) + texture2D(tMap, vUv - uStep * 1.384615)) * 0.316216;
  c += (texture2D(tMap, vUv + uStep * 3.230769) + texture2D(tMap, vUv - uStep * 3.230769)) * 0.070270;
  gl_FragColor = c;
}`,se=`
uniform sampler2D tMap;
uniform vec2 uTexel;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tMap, vUv + uTexel * vec2(-0.5, -0.5)).rgb + texture2D(tMap, vUv + uTexel * vec2(0.5, -0.5)).rgb
         + texture2D(tMap, vUv + uTexel * vec2(-0.5, 0.5)).rgb + texture2D(tMap, vUv + uTexel * vec2(0.5, 0.5)).rgb;
  c = min(c * 0.25, vec3(14.0));
  float br = max(c.r, max(c.g, c.b));
  float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  soft = soft * soft / (4.0 * uKnee + 1e-4);
  gl_FragColor = vec4(c * max(soft, br - uThreshold) / max(br, 1e-4), 1.0);
}`,ce=`
uniform sampler2D tMap;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec3 s = texture2D(tMap, vUv).rgb * 4.0;
  s += texture2D(tMap, vUv - uTexel).rgb + texture2D(tMap, vUv + uTexel).rgb;
  s += texture2D(tMap, vUv + vec2(uTexel.x, -uTexel.y)).rgb + texture2D(tMap, vUv - vec2(uTexel.x, -uTexel.y)).rgb;
  gl_FragColor = vec4(s / 8.0, 1.0);
}`,le=`
uniform sampler2D tMap;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec2 h = uTexel;
  vec3 s = texture2D(tMap, vUv + vec2(-h.x * 2.0, 0.0)).rgb + texture2D(tMap, vUv + vec2(h.x * 2.0, 0.0)).rgb;
  s += texture2D(tMap, vUv + vec2(0.0, h.y * 2.0)).rgb + texture2D(tMap, vUv + vec2(0.0, -h.y * 2.0)).rgb;
  s += (texture2D(tMap, vUv + vec2(-h.x, h.y)).rgb + texture2D(tMap, vUv + vec2(h.x, h.y)).rgb
      + texture2D(tMap, vUv + vec2(h.x, -h.y)).rgb + texture2D(tMap, vUv + vec2(-h.x, -h.y)).rgb) * 2.0;
  gl_FragColor = vec4(s / 12.0, 1.0);
}`,ue=`
uniform sampler2D tMain;
uniform sampler2D tFar;
uniform vec2 uSun;
uniform float uAspect;
varying vec2 vUv;
void main() {
  float open = 1.0 - clamp(texture2D(tMain, vUv).a, 0.0, 1.0);
  vec3 sky = texture2D(tFar, vUv).rgb;
  float lum = dot(sky, vec3(0.299, 0.587, 0.114));
  vec2 d = (vUv - uSun) * vec2(uAspect, 1.0);
  float glow = exp(-dot(d, d) * 0.9);
  gl_FragColor = vec4(vec3(open * smoothstep(0.3, 1.1, lum) * glow), 1.0);
}`,de=`
uniform sampler2D tMap;
uniform vec2 uSun;
uniform float uReach;
varying vec2 vUv;
void main() {
  vec2 stride = (uSun - vUv) * uReach / 14.0;
  vec2 p = vUv;
  float sum = 0.0;
  float total = 0.0;
  float w = 1.0;
  for (int i = 0; i < 14; i++) {
    sum += texture2D(tMap, p).r * w;
    total += w;
    w *= 0.93;
    p += stride;
  }
  gl_FragColor = vec4(vec3(sum / total), 1.0);
}`,fe=`
uniform sampler2D tMain;
uniform sampler2D tBloom;
uniform sampler2D tShafts;
uniform sampler2D tNear;
uniform float uBloom;
uniform float uShafts;
uniform vec3 uShaftColour;
uniform float uExposure;
uniform float uContrast;
uniform float uSaturation;
uniform vec3 uShadows;
uniform vec3 uHighs;
uniform vec3 uFloor;
uniform float uVignette;
uniform float uGrain;
uniform float uSeed;
uniform float uAspect;
uniform vec3 uTint;
uniform float uMist;
uniform float uDrift;
uniform vec3 uMistColour;
varying vec2 vUv;
// Khronos PBR neutral: highlights roll off, hues below them stay what the data says
vec3 neutral(vec3 c) {
  const float start = 0.8 - 0.04;
  const float desat = 0.15;
  float x = min(c.r, min(c.g, c.b));
  c -= x < 0.08 ? x - 6.25 * x * x : 0.04;
  float peak = max(c.r, max(c.g, c.b));
  if (peak < start) return c;
  float d = 1.0 - start;
  float next = 1.0 - d * d / (peak + d - start);
  c *= next / peak;
  float g = 1.0 - 1.0 / (desat * (peak - next) + 1.0);
  return mix(c, vec3(next), g);
}
vec3 toDisplay(vec3 c) { return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, step(c, vec3(0.0031308))); }
float rnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float soft(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(rnd(i), rnd(i + vec2(1.0, 0.0)), f.x), mix(rnd(i + vec2(0.0, 1.0)), rnd(i + vec2(1.0, 1.0)), f.x), f.y);
}
// billows of cloud: four octaves of soft noise, 0..1
float billow(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    s += a * soft(p);
    p = p * 2.03 + 7.1;
    a *= 0.5;
  }
  return s / 0.9375;
}
void main() {
  vec3 c = texture2D(tMain, vUv).rgb;
  c += texture2D(tBloom, vUv).rgb * uBloom;
  c += uShaftColour * texture2D(tShafts, vUv).r * uShafts;
  vec4 n = texture2D(tNear, vUv);
  c = n.rgb + c * (1.0 - n.a);
  c = toDisplay(clamp(neutral(c * uExposure), 0.0, 1.0)) * uTint; // the hour warms or cools the picture
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c += uShadows * (1.0 - smoothstep(0.0, 0.6, l)) + uHighs * smoothstep(0.4, 1.0, l);
  c = mix(vec3(l), c, uSaturation);
  c = (c - 0.5) * uContrast + 0.5;
  c = uFloor + clamp(c, 0.0, 1.0) * (1.0 - uFloor); // the night never goes to black
  // in cloud the lens flies through it: banks
  // of cloud come at the lens out of the distance, open round it and pass, four on the way at any time, each lit from
  // above and blue in its shade; their thick billows show first, as wisps crossing the picture, and the haze closes
  // behind them last, so the frame is whole cloud only at the height of the passage
  if (uMist > 0.002) {
    vec2 q0 = vec2((vUv.x - 0.5) * uAspect, vUv.y - 0.44);
    vec3 sunlit = min(uMistColour * 1.2 + 0.04, vec3(1.0));
    vec3 shaded = uMistColour * vec3(0.7, 0.78, 0.9);
    float way = uDrift * 0.92;
    float n = floor(way);
    float r = fract(way);
    // the haze behind the banks: never one flat colour
    float far = billow(q0 * 1.3 + vec2(uDrift * 0.03, uDrift * 0.012));
    vec3 cloud = mix(shaded, sunlit, 0.42 + 0.34 * far + 0.16 * vUv.y);
    float cover = smoothstep(0.5, 1.0, uMist);
    for (int k = 0; k < 4; k++) {
      float f = (r + float(k)) * 0.25; // this bank's way from far (0) to the lens (1); k = 3 is the nearest
      float id = n - float(k);
      float z = mix(2.9, 0.3, f * f); // far banks are small, the near one fills the frame
      vec2 p = q0 * z + vec2(id * 7.31, id * 3.17);
      float b = billow(p);
      float top = billow(p + vec2(0.05, 0.2));
      float w = smoothstep(0.0, 0.2, f) * (1.0 - smoothstep(0.78, 1.0, f)); // out of the haze, and thin as it passes
      float d = smoothstep(0.12, 0.78, uMist * 2.2 - (1.0 - b) * 1.15) * w;
      float lit = clamp(0.56 + (b - top) * 3.6, 0.0, 1.0);
      cloud = mix(cloud, mix(shaded, sunlit, lit), d);
      cover += d * (1.0 - cover);
    }
    c = mix(c, cloud, cover);
  }
  vec2 q = (vUv - 0.5) * vec2(min(uAspect, 1.6), 1.0);
  c *= 1.0 - uVignette * (1.0 - 0.75 * uMist) * smoothstep(0.38, 1.02, length(q));
  c += (rnd(gl_FragCoord.xy + uSeed) - 0.5) * uGrain * (1.0 - 0.5 * l);
  gl_FragColor = vec4(c, 1.0);
}`;function H(e,t,{samples:n=0,depth:r=!1}={}){return new P(Math.max(1,e),Math.max(1,t),{type:S,magFilter:T,minFilter:T,depthBuffer:r,stencilBuffer:!1,samples:n})}function pe(e,t,n){let r=new F;r.setAttribute(`position`,new O(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),r.setAttribute(`uv`,new O(new Float32Array([0,0,2,0,0,2]),2));let i=new L,a=new te(-1,1,1,-1,0,1),o=new y(r);o.frustumCulled=!1,i.add(o);let s=(e,t,n={})=>new A({vertexShader:ae,fragmentShader:e,uniforms:t,depthTest:!1,depthWrite:!1,blending:0,...n}),c={blur:s(oe,{tMap:{value:null},uStep:{value:new g}}),bright:s(se,{tMap:{value:null},uTexel:{value:new g},uThreshold:{value:n.light.threshold},uKnee:{value:n.light.knee}}),down:s(ce,{tMap:{value:null},uTexel:{value:new g}}),up:s(le,{tMap:{value:null},uTexel:{value:new g}},{blending:2,transparent:!0}),open:s(ue,{tMain:{value:null},tFar:{value:null},uSun:{value:new g},uAspect:{value:1}}),radial:s(de,{tMap:{value:null},uSun:{value:new g},uReach:{value:.8}}),final:s(fe,{tMain:{value:null},tBloom:{value:null},tShafts:{value:null},tNear:{value:null},uBloom:{value:n.light.bloom},uShafts:{value:0},uShaftColour:{value:new j(n.light.shaftColour)},uExposure:{value:n.grade.exposure},uContrast:{value:n.grade.contrast},uSaturation:{value:n.grade.saturation},uShadows:{value:new C(...n.grade.shadows)},uHighs:{value:new C(...n.grade.highs)},uFloor:{value:new C(...[1,3,5].map(e=>parseInt(n.grade.floor.slice(e,e+2),16)/255))},uVignette:{value:window.__stillRender?0:n.grade.vignette},uGrain:{value:window.__stillRender?0:n.grade.grain},uSeed:{value:0},uAspect:{value:1.6},uTint:{value:new C(1,1,1)},uMist:{value:0},uDrift:{value:0},uMistColour:{value:new C(.81,.89,.96)}})},l=(t,n,r=!0)=>{o.material=t,e.setRenderTarget(n),e.autoClear=r,e.render(i,a),e.autoClear=!0},u=null,d={w:1,h:1,dpr:1},f={soft:1},p=new y(r,new A({uniforms:{tMap:{value:null},uSize:{value:new g(1,1)}},vertexShader:`void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`,fragmentShader:`uniform sampler2D tMap; uniform vec2 uSize; void main() { gl_FragColor = vec4(texture2D(tMap, gl_FragCoord.xy / uSize).rgb, 0.0); }`,depthTest:!1,depthWrite:!1}));p.frustumCulled=!1,p.renderOrder=-1e3;function m(){if(u){for(let e of[u.far,u.farB,u.main,u.near,u.nearB,u.nearS,u.openA,u.openB,...u.bloom])e.dispose();u=null}}function h(e,n,r){m(),d.w=Math.round(e*r),d.h=Math.round(n*r),d.dpr=r;let i=Math.round(d.w*t.farScale),a=Math.round(d.h*t.farScale),o=[];for(let e=0,n=d.w>>1,r=d.h>>1;e<t.bloomLevels;e++,n>>=1,r>>=1)o.push(H(n,r));u={far:H(i,a,{depth:!0,samples:t.farSamples}),farB:H(i,a),main:H(d.w,d.h,{depth:!0,samples:t.samples}),nearS:H(i,a,{depth:!0}),near:H(i,a),nearB:H(i,a),openA:H(d.w>>2,d.h>>2),openB:H(d.w>>2,d.h>>2),bloom:o},p.material.uniforms.tMap.value=u.far.texture,p.material.uniforms.uSize.value.set(d.w,d.h),c.final.uniforms.uAspect.value=e/n,c.open.uniforms.uAspect.value=e/n}function _(e,t,n,r){let i=c.blur.uniforms;i.tMap.value=e.texture,i.uStep.value.set(r/e.width,0),l(c.blur,t),i.tMap.value=t.texture,i.uStep.value.set(0,r/t.height),l(c.blur,n)}function v(r,i,a){if(!u)return;let o=d.h/900;if(e.setClearColor(0,0),i.layers.set(V.far),e.shadowMap.needsUpdate=!1,e.setRenderTarget(u.far),e.clear(),e.render(r,i),t.farBlur&&f.soft>.04){let e=n.lens.farBlur*f.soft*Math.max(o*t.farScale*2,.5);_(u.far,u.farB,u.far,e),_(u.far,u.farB,u.far,e*1.9)}if(i.layers.set(V.main),e.shadowMap.needsUpdate=!!a.shadows,e.setRenderTarget(u.main),e.clear(),e.render(r,i),t.near){i.layers.set(V.near),e.setRenderTarget(u.nearS),e.clear(),a.near&&e.render(r,i);let s=n.lens.nearBlur*Math.max(o*t.farScale*2,.5);_(u.nearS,u.nearB,u.near,s),_(u.near,u.nearB,u.near,s*1.8)}i.layers.set(V.main);let s=u.bloom;c.bright.uniforms.tMap.value=u.main.texture,c.bright.uniforms.uTexel.value.set(1/d.w,1/d.h),l(c.bright,s[0]);for(let e=1;e<s.length;e++)c.down.uniforms.tMap.value=s[e-1].texture,c.down.uniforms.uTexel.value.set(1/s[e-1].width,1/s[e-1].height),l(c.down,s[e]);for(let e=s.length-1;e>0;e--)c.up.uniforms.tMap.value=s[e].texture,c.up.uniforms.uTexel.value.set(.5/s[e].width,.5/s[e].height),l(c.up,s[e-1],!1);let p=0;t.shafts&&a.sun&&a.shafts>0&&(c.open.uniforms.tMain.value=u.main.texture,c.open.uniforms.tFar.value=u.far.texture,c.open.uniforms.uSun.value.copy(a.sun),l(c.open,u.openA),c.radial.uniforms.uSun.value.copy(a.sun),c.radial.uniforms.tMap.value=u.openA.texture,c.radial.uniforms.uReach.value=.72,l(c.radial,u.openB),c.radial.uniforms.tMap.value=u.openB.texture,c.radial.uniforms.uReach.value=.16,l(c.radial,u.openA),p=n.light.shafts*a.shafts);let m=c.final.uniforms;m.tMain.value=u.main.texture,m.tBloom.value=s[0].texture,m.tShafts.value=u.openA.texture,m.tNear.value=u.near.texture,m.uShafts.value=p,m.uSeed.value=a.seed??0,l(c.final,null)}let S=e.getContext(),w=S.getExtension(`KHR_parallel_shader_compile`);if(w){let e=S.deleteProgram.bind(S);S.deleteProgram=t=>{let n=()=>S.isContextLost()||S.getProgramParameter(t,w.COMPLETION_STATUS_KHR)?e(t):setTimeout(n,20);n()}}function T(...t){let n=e.compile(...t);return new Promise(t=>{let r=()=>{for(let t of n){let r=e.properties.get(t).currentProgram;(!r?.program||r.isReady())&&n.delete(t)}n.size?setTimeout(r,10):t()};setTimeout(r,10)})}let ee={0:1,1:0,2:2};function E(t,n){let r=new x;if(t.traverse(e=>{let t=e.customDepthMaterial;if(!t||!e.castShadow)return;t.side=e.material.shadowSide??ee[e.material.side],t.map=e.material.map,t.alphaTest=e.material.alphaTest;let n=e.isInstancedMesh?new b(e.geometry,t,1):new y(e.geometry,t);n.frustumCulled=!1,r.add(n)}),!r.children.length)return null;e.setRenderTarget(u.nearS),n.layers.set(V.main);let i=t.fog;t.fog=null;let a=T(r,n,t);return t.fog=i,a}function D(n,r){if(!u)return null;let s=[];for(let[i,a]of[[V.far,u.far],[V.main,u.main],...t.near?[[V.near,u.nearS]]:[]])r.layers.set(i),e.setRenderTarget(a),s.push(T(n,r));r.layers.set(V.main),s.push(E(n,r));for(let[t,n]of[[c.blur,u.farB],[c.bright,u.bloom[0]],[c.down,u.bloom[0]],[c.up,u.bloom[0]],[c.final,null]])o.material=t,e.setRenderTarget(n),s.push(T(i,a));return e.setRenderTarget(null),Promise.all(s)}function k(){m();for(let e of Object.values(c))e.dispose();p.material.dispose(),r.dispose()}let M=e=>c.final.uniforms.uExposure.value=e;function N(e){let t=c.final.uniforms;t.uExposure.value=e[0],t.uSaturation.value=e[1],t.uContrast.value=e[2],t.uTint.value.set(e[3],e[4],e[5]),t.uShadows.value.set(e[6],e[7],e[8]),t.uHighs.value.set(e[9],e[10],e[11]),window.__stillRender||(t.uVignette.value=e[12]),t.uBloom.value=e[13],t.uMistColour.value.set(e[25],e[26],e[27])}return{setSize:h,render:v,prepare:D,backdrop:p,dispose:k,size:d,exposure:M,grade:N,mist:(e,t=0)=>{c.final.uniforms.uMist.value=e,c.final.uniforms.uDrift.value=t},soften:e=>f.soft=e}}function U(e,t,r){let i=new Float32Array(e*t);for(let a=0;a<t;a++)for(let t=0;t<e;t++)i[a*e+t]=n(t,a,r);let a=e=>e*e*(3-2*e);return(n,r)=>{let o=(n*e%e+e)%e,s=(r*t%t+t)%t,c=Math.floor(o),l=Math.floor(s),u=a(o-c),d=a(s-l),f=(c+1)%e,p=(l+1)%t,m=i[l*e+c]+(i[l*e+f]-i[l*e+c])*u;return m+(i[p*e+c]+(i[p*e+f]-i[p*e+c])*u-m)*d}}function me(e,t,n){let r=new B(e,t,n,D,ie);return r.wrapS=r.wrapT=h,r.magFilter=T,r.minFilter=_,r.generateMipmaps=!0,r.anisotropy=4,r.needsUpdate=!0,r}function he(e,t,n,r){let i=new Float32Array(e*t),a=new Float32Array(e*t);for(let n=0;n<t;n++)for(let o=0;o<e;o++){let[s,c]=r(o/e,n/t);i[n*e+o]=s,a[n*e+o]=c}let o=new Uint8Array(e*t*4),s=new Uint8Array(e*t*4);for(let r=0;r<t;r++)for(let c=0;c<e;c++){let l=r*e+c,u=Math.max(0,Math.min(255,Math.round(a[l]*255)));o.set([u,u,u,255],l*4);let d=(i[r*e+(c+1)%e]-i[r*e+(c+e-1)%e])*n,f=(i[(r+1)%t*e+c]-i[(r+t-1)%t*e+c])*n,p=Math.hypot(d,f,1);s.set([Math.round(-d/p*127+128),Math.round(-f/p*127+128),Math.round(1/p*127+128),255],l*4)}return{map:me(o,e,t),normalMap:me(s,e,t)}}function ge(e=256){let t=U(6,10,1),r=U(11,4,2),i=U(48,96,3),a=U(110,220,4),o=U(5,9,5),s=[];for(let e=0;e<22;e++)for(let t=0;t<7;t++)n(t,e,7)<.45||s.push({u:(t+n(t,e,8))/7,v:(e+.2+.6*n(t,e,9))/22,w:.03+.09*n(t,e,10),t:.0035+.004*n(t,e,11)});let c=e=>e-Math.round(e);return he(e,e*2,3.4,(e,n)=>{let l=t(e,n)-.5,u=Math.abs(r(e+l*.16,n+l*.05)*2-1),d=i(e,n+l*.04),f=a(e,n),p=Math.min(u*2.2,1)*.62+d*.26+f*.12,m=.34+Math.min(u*2,1)*.2+(d-.5)*.18+(f-.5)*.1+(o(e,n)-.5)*.22;for(let t of s){let r=Math.abs(c(e-t.u))/t.w,i=Math.abs(c(n-t.v+l*.01))/t.t,a=r*r+i*i;if(a<1){let e=1-a;p+=e*.3,m+=Math.min(e*2.4,1)*.3}}return[p,m]})}function _e(e=128){let t=U(6,40,21),n=U(12,90,22),r=U(64,64,23);return he(e,e,1.6,(e,i)=>{let a=t(e,i+e*.15)*.55+n(e,i+e*.25)*.35+r(e,i)*.1;return[a,.46+(a-.5)*.75]})}var ve=16,W=256;function ye(e,t){let r=new Float32Array(e*e);for(let i=0;i<e;i++)for(let a=0;a<e;a++)r[i*e+a]=n(a,i,t);return r}function be(e,t,n,r){let i=ye(t,n),a=Array(W);for(let e=0;e<W;e++){let n=e*t/W,r=n-Math.floor(n);a[e]=[Math.floor(n)%t,(Math.floor(n)+1)%t,r*r*(3-2*r)]}for(let n=0;n<W;n++){let[o,s,c]=a[n];for(let l=0;l<W;l++){let[u,d,f]=a[l],p=i[o*t+u]+(i[o*t+d]-i[o*t+u])*f,m=i[s*t+u]+(i[s*t+d]-i[s*t+u])*f;e[n*W+l]+=(p+(m-p)*c)*r}}}var xe=null;function Se(){if(xe)return xe;let e=new Float32Array(W*W),t=new Float32Array(W*W);for(let t=0,n=.5;t<4;t++,n/=2)be(e,ve<<t,61+t,n/.9375);be(t,ve,67,1);let n=new Uint8Array(W*W*4);for(let r=0;r<W*W;r++)n[r*4]=Math.round(e[r]*255),n[r*4+1]=Math.round(t[r]*255),n[r*4+3]=255;let r=new B(n,W,W,D,ie);return r.wrapS=r.wrapT=h,r.magFilter=T,r.minFilter=_,r.generateMipmaps=!0,r.anisotropy=4,r.needsUpdate=!0,xe={value:r},xe}var Ce=`
uniform sampler2D tNoise;
float gNoise(vec2 p) { return texture2D(tNoise, p / ${ve}.0).g; }
float gFbm(vec2 p) { return texture2D(tNoise, p / ${ve}.0).r; }
`,G=Math.PI*2,we=Math.PI/180,K=e=>Math.min(Math.max(e,0),1),q=(e,t)=>n(e,t,977);function Te(e,t,n,r=h,i=h){let a=new B(e,t,n,D,ie);return a.wrapS=r,a.wrapT=i,a.magFilter=T,a.minFilter=_,a.generateMipmaps=!0,a.anisotropy=4,a.needsUpdate=!0,a}var Ee=`
uniform vec2 uPoolAt;
uniform float uPoolOn;
uniform float uLampOn; // 1 when a lantern stands at uPoolAt: the trunk, at the origin, then cuts its light
float trunkShade(vec2 g) {
  vec2 away = -uPoolAt / max(length(uPoolAt), 0.5);
  float along = dot(g, away);
  float across = abs(g.x * away.y - g.y * away.x);
  float wide = 0.34 * (1.0 + max(along, 0.0) / max(length(uPoolAt), 1.0) * 0.7);
  return smoothstep(0.0, 0.4, along) * (1.0 - smoothstep(wide * 0.7, wide * 1.15, across)) * (1.0 - smoothstep(11.0, 18.0, along));
}
float poolAt(vec2 g, float ragged) {
  // a lantern's light runs further toward the viewer (the lens sees that ground at a grazing angle)
  vec2 q = (g - uPoolAt) * mix(vec2(0.17, 0.25), vec2(0.14, g.y > uPoolAt.y ? 0.095 : 0.2), uLampOn);
  return exp(-max(dot(q, q) + ragged, 0.0) * mix(1.8, 1.4, uLampOn)) * uPoolOn * (1.0 - 0.92 * trunkShade(g) * uLampOn);
}
`,De=`
uniform vec3 uSunDir;
uniform vec3 uCrownAt;
uniform vec3 uCrownSize;
uniform float uTreeOn;
float longShadow(vec2 g, float ragged) {
  vec3 q = (vec3(g.x, 0.0, g.y) - uCrownAt) / uCrownSize;
  vec3 s = normalize(uSunDir / uCrownSize);
  float miss = length(q + s * max(-dot(q, s), 0.0)) + (ragged - 0.5) * 0.75;
  float crown = (1.0 - smoothstep(0.5, 1.12, miss)) * (0.72 + 0.28 * smoothstep(0.35, 0.65, gNoise(g * 1.9)));
  vec2 away = -normalize(uSunDir.xz);
  float along = dot(g, away);
  float across = abs(g.x * away.y - g.y * away.x);
  float reach = uCrownAt.y * length(uSunDir.xz) / max(uSunDir.y, 0.05);
  float trunk = (1.0 - smoothstep(0.1, 0.3 + max(along, 0.0) * 0.014, across)) * smoothstep(-0.1, 0.5, along) * (1.0 - smoothstep(reach * 0.75, reach * 1.1, along));
  return max(crown, trunk) * uTreeOn;
}
`;function Oe(){let e=U(5,5,31),t=U(23,23,32),n=U(97,41,33),r=U(128,128,34),{map:i}=he(256,256,1,(i,a)=>{let o=.4+(e(i,a)-.5)*.34+(t(i,a)-.5)*.3+(n(i+a*.3,a)-.5)*.34+(r(i,a)-.5)*.12;return[o,o]});return i}function ke(e,t,n,r,i){let a=e=>({value:new j(e)}),c=new w({roughness:.96,metalness:0,transparent:i,depthWrite:!0});return c.onBeforeCompile=c=>{Object.assign(c.uniforms,{tGround:t,uDeep:a(e.ground.deep),uMidG:a(e.ground.mid),uLight:a(e.ground.light),uSoil:a(e.ground.soil),uPoolDim:a(e.ground.pool),uPoolHot:a(e.ground.hot),uPoolAt:n.at,uPoolOn:n.on,uLampOn:n.lamp,uSheen:a(e.ground.sheen),uMist:{value:s(e.ground.mist)},tNoise:Se(),...r.long}),c.vertexShader=c.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vGround;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vGround = (modelMatrix * vec4(transformed, 1.0)).xyz;`),c.fragmentShader=c.fragmentShader.replace(`#include <common>`,`#include <common>\nvarying vec3 vGround;\nuniform sampler2D tGround;\nuniform vec3 uDeep;\nuniform vec3 uMidG;\nuniform vec3 uLight;\nuniform vec3 uSoil;\nuniform vec3 uPoolDim;\nuniform vec3 uPoolHot;\nuniform vec3 uSheen;\nuniform vec3 uMist;\nfloat groundPaint;\nfloat groundSunk;\nfloat groundMist;\n${Ce}${Ee}${De}`).replace(`#include <color_fragment>`,`{
  vec2 g = vGround.xz;
  vec3 p1 = texture2D(tGround, g / 3.4).rgb;
  vec3 p2 = texture2D(tGround, vec2(g.y, -g.x) / 2.3 + 0.37).rgb;
  vec3 paint = mix(p1, p2, smoothstep(0.38, 0.62, gFbm(g * 0.55 + 11.0)));
  vec3 broadly = texture2D(tGround, vec2(g.x / 15.0, g.y / 9.0) + 0.61).rgb;
  paint = mix(paint, broadly, smoothstep(9.0, 24.0, length(g)) * 0.75);
  float l = dot(paint, vec3(0.299, 0.587, 0.114));
  float broad = gFbm(g * 0.2);
  vec3 col = mix(uDeep, uMidG, smoothstep(0.22, 0.52, l + (broad - 0.5) * 0.5));
  col = mix(col, uLight, smoothstep(0.52, 0.8, l) * smoothstep(0.36, 0.72, broad));
  float umber = smoothstep(0.015, 0.1, paint.r - paint.g);
  float r = length(g);
  float n = gFbm(g * 4.4 + 3.0);
  float earth = max(1.0 - smoothstep(0.36, 1.25, r + (n - 0.5) * 0.95), umber * 0.3);
  col = mix(col, uSoil * (0.55 + l * 1.25), earth);
  // far off the meadow is read as strips of field and hedge, brushed across
  float distant = smoothstep(14.0, 58.0, r);
  float fields = gFbm(g * vec2(0.035, 0.12) + 4.0);
  col *= mix(1.0, 0.4 + 1.3 * smoothstep(0.32, 0.68, fields), distant);
  col = mix(col, uDeep * 0.55, smoothstep(0.58, 0.68, gFbm(g * vec2(0.016, 0.21) + 9.0)) * smoothstep(28.0, 52.0, r) * 0.85);
  col *= mix(vec3(1.0), vec3(0.8, 1.0, 1.16), smoothstep(2.0, 12.0, r)); // away from the lantern the ground keeps the evening's blue
  float mist = max(exp(-pow((r - 66.0 - (gFbm(g * 0.045) - 0.5) * 34.0) / 7.0, 2.0)), exp(-pow((r - 128.0 - (gFbm(g * 0.03 + 5.0) - 0.5) * 50.0) / 12.0, 2.0)));
  groundMist = mist * smoothstep(0.3, 0.7, gFbm(g * vec2(0.03, 0.11) + 31.0));
  groundSunk = longShadow(g, gFbm(g * 0.8 + 21.0));
  col *= 1.0 - groundSunk * 0.62;
  diffuseColor.rgb = col;
  diffuseColor.a = ${i?`1.0 - smoothstep(22.0, 29.0, r + (broad - 0.5) * 4.0)`:`1.0`};
  groundPaint = l;
}`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
{
  float lit = poolAt(vGround.xz, (gFbm(vGround.xz * 0.85) - 0.5) * 0.5);
  totalEmissiveRadiance += mix(uPoolDim, uPoolHot, smoothstep(0.62, 1.0, lit)) * pow(lit, mix(2.0, 1.35, uLampOn)) * clamp(groundPaint * 1.5 - 0.16, mix(0.06, 0.2, uLampOn), 0.9) * mix(1.05, 1.7, uLampOn);
  totalEmissiveRadiance += uMist * groundMist * 0.7;
  // the last of the sun grazes the meadow where the tree does not stand in its way
  totalEmissiveRadiance += uSheen * (1.0 - groundSunk) * clamp(groundPaint - 0.18, 0.0, 0.6) * 0.13 * (1.0 - smoothstep(30.0, 90.0, length(vGround.xz)) * 0.6);
}`),o(c),c.uniforms.uAirColour=r.air,c.uniforms.uAirSun=r.airSun},c.customProgramCacheKey=()=>i?`ground-near`:`ground-far`,c}function Ae(e,t,n,r){let i=new y(new ne(30,96).rotateX(-Math.PI/2),ke(e,t,n,r,!0));i.receiveShadow=!0,i.renderOrder=-2;let a=new R(520,520,130,130).rotateX(-Math.PI/2),o=a.attributes.position;for(let e=0;e<o.count;e++)o.setY(e,d(o.getX(e),o.getZ(e))-.02);a.computeVertexNormals();let s=new y(a,ke(e,t,n,r,!1));return s.layers.set(V.far),{near:i,far:s}}function je(){let e=new F,t=[-.5,0,0,.5,0,0,-.44,.36,0,.44,.36,0,-.3,.7,0,.3,.7,0,0,1,0],n=[];for(let e=0;e<7;e++)n.push(t[e*3]*.9,1,.45);return e.setAttribute(`position`,new O(new Float32Array(t),3)),e.setAttribute(`normal`,new O(new Float32Array(n),3)),e.setIndex([0,1,2,2,1,3,2,3,4,4,3,5,4,5,6]),e}function Me(e,t,n){let i=e=>({value:new j(e)}),a=new w({roughness:.84,metalness:0,side:2});return a.onBeforeCompile=a=>{Object.assign(a.uniforms,r,{uBase:i(e.grass.base),uTip:i(e.grass.tip),uWarm:i(e.grass.warm),uSheen:i(e.ground.sheen),uPoolAt:t.at,uPoolOn:t.on,uLampOn:t.lamp,tNoise:Se(),...n.long}),a.vertexShader=a.vertexShader.replace(`#include <common>`,`#include <common>\n${p}${Ee}${Ce}${De}\nattribute vec4 aBlade;\nattribute vec2 aHue;\nvarying float vUp;\nvarying vec2 vHue;\nvarying float vPool;\nvarying float vSunk;`).replace(`#include <begin_vertex>`,`float t = position.y;
vec3 transformed = vec3(position.x * aBlade.y, t * aBlade.x * (1.0 - aBlade.z * aBlade.z * 0.3 * t), aBlade.z * t * t * aBlade.x);
vec3 root = instanceMatrix[3].xyz;
float gust = sin(uWindTime * 2.0 + root.x * 0.9 + root.z * 0.6 + aBlade.w) * 0.45 + sin(uWindTime * 0.7 + root.x * 0.24 - root.z * 0.19) * 0.85;
transformed += transpose(mat3(instanceMatrix)) * (vec3(0.04, 0.0, 0.021) * gust * uWind * t * t * (0.5 + aBlade.x * 2.0));
vUp = t;
vHue = aHue;
vPool = poolAt(root.xz, 0.0) * mix(1.0, 1.9, uLampOn); // a lantern's light stands up in the blades
vSunk = longShadow(root.xz, gFbm(root.xz * 0.8 + 21.0));`),a.fragmentShader=a.fragmentShader.replace(`#include <common>`,`#include <common>
uniform vec3 uBase;
uniform vec3 uTip;
uniform vec3 uWarm;
uniform vec3 uSheen;
uniform vec3 uSunView;
uniform vec3 uSunColor;
varying float vUp;
varying vec2 vHue;
varying float vPool;
varying float vSunk;
vec3 bladeColour;`).replace(`#include <color_fragment>`,`bladeColour = mix(uBase, uTip, smoothstep(0.05, 1.0, vUp) * (0.55 + 0.45 * vHue.x)) * vHue.y; bladeColour = mix(bladeColour, uWarm * vHue.y, min(vPool, 1.0) * smoothstep(0.2, 1.0, vUp) * (0.35 + 0.65 * vHue.x)); bladeColour *= 1.0 - vSunk * 0.55; diffuseColor.rgb = bladeColour;`).replace(`#include <normal_fragment_begin>`,`#include <normal_fragment_begin>
normal = normalize(vNormal);`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
totalEmissiveRadiance += bladeColour * (uSunColor * pow(max(dot(normalize(-vViewPosition), uSunView), 0.0), 3.0) * vUp * 0.8 + vec3(0.66, 0.42, 0.15) * vPool * vUp);
totalEmissiveRadiance += uSheen * (1.0 - vSunk) * vUp * vUp * (0.3 + vHue.x) * 0.075;`),o(a),a.uniforms.uAirColour=n.air,a.uniforms.uAirSun=n.airSun},a.customProgramCacheKey=()=>`grass`,a}function Ne(e,t,n){for(let r of[0,-22,22,-42,42]){let i=Math.cos(r*we),a=Math.sin(r*we),o=e-n.D*a,s=t-n.D*i,c=-o*a-s*i,l=o*i-s*a;if(c>9&&c<62&&l>-n.left*c-.6&&l<n.right*c+.6)return!0}return!1}function Pe(e,t,n,r,i){let a=new b(je(),Me(t,n,r),e),o=new Float32Array(e*4),s=new Float32Array(e*2),c=new I,l=i?{D:33.8,left:.19,right:.19}:{D:25.64,left:.6,right:.36},u=0;for(let t=0;u<e&&t<e*3;t++){let n=q(20,t)<.66,r=.55+q(21,t)**(n?.8:1.05)*(n?15:33),i=n?(q(22,t)-.5)*Math.PI*1.5:q(22,t)*G,d=Math.sin(i)*r*1.1,f=Math.cos(i)*r;if(!Ne(d,f,l))continue;let p=q(23,t)<.05?1.45:1,m=q(24,t)**1.6,h=(.75+q(25,t)*.5)*(1+K((r-12)/20)*.45),g=7+Math.floor(q(26,t)*9);for(let n=0;n<g&&u<e;n++,u++){let e=t*17+n,r=.03+q(27,e)*.16,i=q(28,e)*G,l=d+Math.cos(i)*r,g=f+Math.sin(i)*r,_=K((Math.hypot(l,g)-.4)/1.6),v=(.19+q(29,e)**1.5*.24)*h*p*(.35+.65*_)*(Math.hypot(l,g)<4?.7:1);c.position.set(l,-.015,g),c.rotation.set(0,-i+Math.PI/2+(q(30,e)-.5)*1.4,0),c.updateMatrix(),a.setMatrixAt(u,c.matrix),o.set([v,.022+q(31,e)*.022,.2+q(32,e)*.65,q(33,e)*G],u*4),s.set([K(m+(q(34,e)-.5)*.3),.7+q(35,e)*.55],u*2)}}return a.count=u,a.geometry.setAttribute(`aBlade`,new v(o,4)),a.geometry.setAttribute(`aHue`,new v(s,2)),a.receiveShadow=!0,a.frustumCulled=!1,a}function Fe(e=64){let t=new Uint8Array(e*e*4),n=[];for(let e=0;e<26;e++)n.push({x:.5+(q(120,e)-.5)*.5,lean:(q(121,e)-.5)*.55,tall:.45+q(122,e)*.53,wide:.014+q(123,e)*.016,l:.55+q(124,e)*.45});for(let r=0;r<e;r++)for(let i=0;i<e;i++){let a=(i+.5)/e,o=(r+.5)/e,s=0,c=.6;for(let e of n){if(o>e.tall)continue;let t=o/e.tall,n=e.x+e.lean*t*t,r=K((e.wide*(1-t*.85)-Math.abs(a-n))/.012+.5);r>s&&(s=r,c=e.l*(.45+.55*t))}let l=Math.round(K(c)*255);t.set([l,l,l,Math.round(s*255)],(r*e+i)*4)}return Te(t,e,e,z,z)}function Ie(e,t,n,r,i){let a=i?{D:33.8,left:.19,right:.19}:{D:25.64,left:.6,right:.36},c=new E({map:n,alphaTest:.35,side:2});c.onBeforeCompile=e=>{e.vertexShader=e.vertexShader.replace(`#include <project_vertex>`,`vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
mvPosition.xy += position.xy * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
gl_Position = projectionMatrix * mvPosition;`),o(e),e.uniforms.uAirColour=r.air,e.uniforms.uAirSun=r.airSun},c.customProgramCacheKey=()=>`meadow`;let l=new R(1,1).translate(0,.5,0),u=new b(l,c,e),f=[`#102a30`,`#18373a`,`#224644`,`#2f5750`].map(s),p=s(`#54684f`),m=new I,h=0;for(let t=0;h<e&&t<e*9;t++){let e=9+q(130,t)**.85*35,n=q(131,t)*G,r=Math.sin(n)*e*1.2,i=Math.cos(n)*e-4;if(!Ne(r,i,a))continue;let o=Math.sin(r*.46+Math.sin(i*.31)*2.2)*Math.sin(i*.38+Math.sin(r*.17)*2.6);if(o+(q(137,t)-.5)*.7<-.05)continue;let s=.34+q(132,t)*.46+Math.max(o,0)*.22;m.position.set(r,d(r,i)-.04,i),m.scale.set(s*(1.1+q(133,t)*.6),s*(.55+q(134,t)*.35),1),m.updateMatrix(),u.setMatrixAt(h,m.matrix);let c=f[Math.floor(q(135,t)*f.length)].clone();q(136,t)<.07&&c.lerp(p,.7),u.setColorAt(h,c),h+=1}return u.count=h,u.frustumCulled=!1,u}function Le(){let e=new F;return e.setAttribute(`position`,new O(new Float32Array([0,-.5,0,-.34,-.12,.09,.34,-.12,.09,-.4,.26,.15,0,.14,.02,.4,.26,.15,-.16,.52,.2,0,.42,.12,.16,.52,.2]),3)),e.setIndex([0,2,4,0,4,1,1,4,3,2,5,4,3,4,6,4,7,6,4,5,8,4,8,7]),e.computeVertexNormals(),e}function Re(e,t,n={}){let i=new w({roughness:.7,metalness:0,side:2});return i.onBeforeCompile=e=>{Object.assign(e.uniforms,r,n),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>\n${p}\nattribute vec3 aTint;\nvarying vec3 vTint;\n${t.head??``}`).replace(`#include <beginnormal_vertex>`,t.normal??`#include <beginnormal_vertex>`).replace(`#include <begin_vertex>`,`${t.begin}\nvTint = aTint;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform vec3 uSunView;
uniform vec3 uSunColor;
varying vec3 vTint;`).replace(`#include <color_fragment>`,`diffuseColor.rgb = vTint;`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
totalEmissiveRadiance += vTint * uSunColor * (0.04 + 0.6 * pow(max(dot(normalize(-vViewPosition), uSunView), 0.0), 3.0));`),o(e)},i.customProgramCacheKey=()=>e,i}var ze=(e,t)=>{let n=new j(e[Math.floor(q(60,t)*e.length)]);return n.lerp(new j(`#fff4ee`),q(61,t)*.22),n.multiplyScalar(.8+q(59,t)*.3)};function Be(e,t,n,r){let i=new b(Le(),Re(`litter`,{begin:`vec3 transformed = vec3(position);`}),e),a=new Float32Array(e*3),o=new I;for(let s=0;s<e;s++){let e=.3+q(62,s)**.8*n*(q(63,s)<.86?1:2.4),c=q(64,s)*G;o.position.set(r+Math.cos(c)*e*1.15,.014+q(65,s)*.07*Math.min(e,1),Math.sin(c)*e*1.1+.4),o.rotation.set(-Math.PI/2+(q(66,s)-.5)*.8,0,q(67,s)*G,`YXZ`),o.scale.setScalar(.07+q(68,s)*.05),o.updateMatrix(),i.setMatrixAt(s,o.matrix),a.set(ze(t,s).toArray(),s*3)}return i.geometry.setAttribute(`aTint`,new v(a,3)),i.receiveShadow=!0,i.frustumCulled=!1,i}var Ve={head:`attribute vec4 aDrift;
attribute vec2 aFall;
uniform float uTop;`,normal:`float fallT = fract(aDrift.w + uWindTime * aFall.x);
float spin = uWindTime * aFall.y + aDrift.w * 37.0;
vec3 axis = normalize(vec3(sin(aDrift.w * 51.0), 0.35, cos(aDrift.w * 51.0)));
float cs = cos(spin), sn = sin(spin);
mat3 tumble = mat3(cs) + sn * mat3(0.0, axis.z, -axis.y, -axis.z, 0.0, axis.x, axis.y, -axis.x, 0.0) + (1.0 - cs) * outerProduct(axis, axis);
vec3 objectNormal = tumble * vec3(normal);
#ifdef USE_TANGENT
vec3 objectTangent = vec3(tangent.xyz);
#endif`,begin:`float h = uTop * (1.0 - fallT) + 0.04;
vec3 transformed = tumble * (position * aDrift.z) + vec3(
  aDrift.x + sin(uWindTime * 0.8 + aDrift.w * 20.0) * 0.3 + fallT * 1.7 - 0.7,
  h,
  aDrift.y + cos(uWindTime * 0.63 + aDrift.w * 31.0) * 0.26 + fallT * 0.6);`};function He(e,t,n){let r={value:Math.max(n.max[1],1.5)},i=Le(),a=new b(i,Re(`drift`,Ve,{uTop:r}),e),o=new Float32Array(e*4),s=new Float32Array(e*2),c=new Float32Array(e*3),l=Math.max((n.max[0]-n.min[0])/2,1)*.95,u=(n.max[0]+n.min[0])/2,d=new re;for(let n=0;n<e;n++)a.setMatrixAt(n,d),o.set([u+(q(70,n)-.5)*2*l,(q(71,n)-.5)*4.4+.6,.09+q(72,n)*.05,q(73,n)],n*4),s.set([(.35+q(74,n)*.25)/r.value,1.1+q(75,n)*2.4],n*2),c.set(ze(t,n+5e3).toArray(),n*3);return i.setAttribute(`aDrift`,new v(o,4)),i.setAttribute(`aFall`,new v(s,2)),i.setAttribute(`aTint`,new v(c,3)),a.frustumCulled=!1,a}function Ue(e=!1,t=64){let n=new Uint8Array(t*t*4),r=[],i=e?17:13;for(let t=0;t<i;t++){let n=q(80,t)*G,i=Math.sqrt(q(81,t))*.34;r.push({x:.5+Math.cos(n)*i,y:.5+Math.sin(n)*i*.86,r:e?.11+q(82,t)*.06:.1+q(82,t)*.07,turn:q(84,t)*G,l:.62+q(83,t)*.38})}for(let i=0;i<t;i++)for(let a=0;a<t;a++){let o=(a+.5)/t,s=(i+.5)/t,c=.62,l=0;for(let t of r){let n=o-t.x,r=s-t.y,i=Math.atan2(r,n)-t.turn,a;if(e){let e=Math.cos(i),o=Math.sin(i);a=Math.hypot(e*Math.hypot(n,r)/t.r,o*Math.hypot(n,r)/(t.r*.42))}else a=Math.hypot(n,r)/(t.r*(.52+.48*Math.abs(Math.cos(i*2.5))**.5));if(a<1.1){let n=Math.min(1,(1.1-a)/.22);n>l*.5&&(c=t.l*(e?1:.8+.2*Math.min(a,1))*(.92+(.5-s)*.3),!e&&a<.24&&(c*=.72)),l=Math.max(l,n)}}let u=Math.round(K(c)*255);n.set([u,u,u,Math.round(l*255)],(i*t+a)*4)}return Te(n,t,t,z,z)}function We(e,t){let n=new E({map:e,alphaTest:.4,side:2});return n.onBeforeCompile=e=>{e.vertexShader=e.vertexShader.replace(`#include <project_vertex>`,`vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
mvPosition.xy += position.xy * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
gl_Position = projectionMatrix * mvPosition;`),o(e)},n.customProgramCacheKey=()=>t,n}function Ge(e,t,n,r,i){let c=new x,l=new F;l.setAttribute(`position`,new O(i.wood.position,3)),l.setAttribute(`normal`,new O(i.wood.normal,3)),l.setIndex(new O(i.wood.index,1));let f=new E({color:s(`#0c161c`)});f.onBeforeCompile=e=>{o(e),e.uniforms.uAirColour=r.air,e.uniforms.uAirSun=r.airSun},f.customProgramCacheKey=()=>`far-wood`;let p=new y(l,f);c.add(p);let m=a(e.rim).setY(0).normalize().negate(),h=u(new E({map:n.shade,color:s(`#07151d`),transparent:!0,opacity:.7,depthWrite:!1}),`far-shadow`),g=new R(1,1).rotateX(-Math.PI/2);for(let[e,t]of i.spots)for(let[n,r,i]of[[11,2.4,4.2],[3.4,2.2,0]]){let a=new y(g,h);a.position.set(e+m.x*i,d(e,t)+.05,t+m.z*i),a.scale.set(n,1,r),a.rotation.y=Math.atan2(-m.z,m.x),c.add(a)}let _=new I,v=new j;for(let[e,r]of[[i.leaf,We(n.leaf,`tuft-leaf`)],[i.bloom,We(n.bloom,`tuft-bloom`)]]){let n=e.at.length/4,i=new b(t,r,n);for(let t=0;t<n;t++)_.position.fromArray(e.at,t*4),_.scale.setScalar(e.at[t*4+3]),_.updateMatrix(),i.setMatrixAt(t,_.matrix),i.setColorAt(t,v.fromArray(e.colour,t*3));c.add(i)}return c.traverse(e=>{e.frustumCulled=!1,e.layers.set(V.far)}),c}function Ke(e=64){let t=new Uint8Array(e*e*4);for(let n=0;n<e;n++)for(let r=0;r<e;r++){let i=Math.hypot((r+.5)/e-.5,(n+.5)/e-.5)*2;t.set([255,255,255,Math.round((1-K((i-.2)/.8))**1.4*255)],(n*e+r)*4)}return Te(t,e,e,z,z)}function qe(e=512,t=128){let n=U(61,17,41),r=U(7,5,42),i=new Uint8Array(e*t*4);for(let a=0;a<e;a++){let o=a/e,s=.56+Math.sin(o*G*1.5+.7)*.2+Math.sin(o*G*3.7+2)*.09+(r(o,.3)-.5)*.14,c=.3+Math.sin(o*G*2.2+4)*.13+Math.sin(o*G*5.1)*.05;for(let r=0;r<t;r++){let l=(r+.5)/t,u=.25+K(l<c?1-(c-l)*5:1-(s-l)*4.5)*.55+(n(o,l)-.5)*.22,d=Math.round(K(u)*255);i.set([d,d,d,l<s?255:0],(r*e+a)*4)}}return Te(i,e,t,m,z)}function Je(e,t){let n=new x,r=[{r:232,bottom:-8,height:19,colours:e.hills.far,map:t.hills,repeat:5,shift:-.21,order:-400},{r:190,bottom:-8,height:14,colours:e.hills.near,map:t.hillsNear,repeat:6,shift:-.59,order:-399}];for(let e of r){let t=new M(e.r,e.r,e.height,160,1,!0).translate(0,e.height/2+e.bottom,0),r=new y(t,new A({side:1,uniforms:{tHills:e.map,uLow:{value:s(e.colours[0])},uHigh:{value:s(e.colours[1])},uRepeat:{value:e.repeat},uShift:{value:e.shift}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`uniform sampler2D tHills; uniform vec3 uLow; uniform vec3 uHigh; uniform float uRepeat; uniform float uShift; varying vec2 vUv;
void main() {
  vec4 t = texture2D(tHills, vec2(vUv.x * uRepeat + uShift, vUv.y));
  if (t.a < 0.5) discard;
  gl_FragColor = vec4(mix(uLow, uHigh, smoothstep(0.22, 0.78, t.r)), 1.0);
}`}));r.renderOrder=e.order,r.frustumCulled=!1,r.layers.set(V.far),n.add(r)}return n}function Ye(e){let{W:t,H:n,axisX:i,horizonPx:a,f:o}=e,c=9.2/o,l=[],u=[],d=[],f=s(`#0b1c21`),p=s(`#1d4143`),m=s(`#56492a`);[{from:-.02,to:.13,warm:!0,n:90},{from:.865,to:1.02,warm:!1,n:90}].forEach((e,r)=>{for(let o=0;o<e.n;o++){let s=q(140+r,o),h=(e.from+(e.to-e.from)*s)*t,g=r===0?1-s:s,_=(36+q(142,r*500+o)*80)*(.35+g*.85),v=n+26+q(143,r*500+o)*30,y=(q(144,r*500+o)-.5)*_*.75,b=3.2+q(145,r*500+o)*4.4,x=-9.2-q(146,r*500+o)*.6,S=l.length/3,C=(e.warm&&q(147,o)<.4?m:p).clone().multiplyScalar(.7+q(148,r*500+o)*.6);[0,.4,.75,1].forEach(e=>{let t=h+y*e*e,n=v-_*e,r=b/2*(1-e*e*.95);for(let o of[-1,1]){l.push((t+o*r-i)*c,(a-n)*c,x);let s=f.clone().lerp(C,e);u.push(s.r,s.g,s.b,e)}});for(let e=0;e<3;e++){let t=S+e*2;d.push(t,t+1,t+2,t+1,t+3,t+2)}}});let h=new F;h.setAttribute(`position`,new O(new Float32Array(l),3)),h.setAttribute(`aShade`,new O(new Float32Array(u),4)),h.setIndex(d);let g=new y(h,new A({side:2,uniforms:{uWindTime:r.uWindTime,uWind:r.uWind},vertexShader:`attribute vec4 aShade; uniform float uWindTime; uniform float uWind; varying vec3 vColour;
void main() {
  vColour = aShade.rgb;
  vec3 p = position;
  p.x += sin(uWindTime * 1.5 + position.x * 4.0 + position.z * 9.0) * 0.016 * aShade.a * aShade.a * uWind;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`,fragmentShader:`varying vec3 vColour; void main() { gl_FragColor = vec4(vColour, 1.0); }`}));return g.frustumCulled=!1,g.layers.set(V.near),g}function Xe({quality:t,look:n,phone:r,art:i={},onPlanted:o=null}){let l=new x,u=new x;u.matrixAutoUpdate=!1;let f=i.ground?null:Oe(),p=i.hills&&i.hillsNear?null:qe(),m={ground:{value:i.ground??f},hills:{value:i.hills??p},hillsNear:{value:i.hillsNear??p}},h=[f,p].filter(Boolean),_={at:{value:new g(-2.3,2.9)},on:{value:1},lamp:{value:0}},y={long:{uSunDir:{value:a(n.rim)},uCrownAt:{value:new C(0,3,0)},uCrownSize:{value:new C(2,1.4,1.6)},uTreeOn:{value:0}},air:{value:s(n.ground.air)},airSun:{value:s(n.ground.airSun)}},{near:S,far:w}=Ae(n,m.ground,_,y),T=Pe(t.grass,n,_,y,r),ee=T.count;l.add(S,w,T,Je(n,m));let E={bloom:Ue(!1),leaf:Ue(!0),shade:Ke()},D=Fe();h.push(E.bloom,E.leaf,E.shade,D);let O=Ie(r?520:1700,n,D,y,r);l.add(O);let k=new R(1,1),A=null,j=null,M=null,N=null,te=``,P=e=>{e.traverse(e=>{e.geometry!==k&&e.geometry?.dispose?.(),e.material?.dispose?.()})};function ne(e){if(e.narrow!==j){let t=!!e.narrow;j=e.narrow;let r=c(t).then(e=>{M===r&&(A&&(l.remove(A),P(A)),A=Ge(n,k,E,y,e),l.add(A),M=null,o?.())});M=r,r.catch(e=>{console.warn(`the far orchard did not grow`,e),M===r&&(M=null)})}let r=t.near&&e.stage?[e.W,e.H,Math.round(e.axisX),Math.round(e.horizonPx),Math.round(e.f)].join():``;r!==te&&(N&&(u.remove(N),P(N)),N=r?Ye(e):null,N&&u.add(N),te=r)}let F=null,re=``;function L(){for(let e of F??[])l.remove(e),P(e);F=null}function z(n,r,i){let a=Math.max(r.max[1],.4);y.long.uCrownAt.value.set((r.min[0]+r.max[0])/2,a*.7,0);let o=Math.max((r.max[0]-r.min[0])/2,.3);y.long.uCrownSize.value.set(o*.92,a*.31,o*.75),y.long.uTreeOn.value=1;let s=n.flowers.map(t=>e[n.woods[t.wood].blossom]);s.length||s.push(e[n.woods[0]?.blossom??0]);let c=`${[...new Set(s)].join()}|${Math.round(r.max[1]*2)}|${Math.round((r.max[0]-r.min[0])*2)}|${Math.round(i*2)}`;if(c===re)return;re=c,L();let u=Math.max((r.max[0]-r.min[0])/2,.8)*.95,d=Math.min(n.flowers.length/120,1);F=[Be(Math.max(24,Math.round(t.litter*d)),s,u,i),He(Math.max(8,Math.round(t.drift*d)),s,r)],l.add(...F)}function B(){y.long.uTreeOn.value=0,re=``,L()}function ie(e,t,n=null,r=!1){let i=2.9;n?_.at.value.set(n[0],n[1]):_.at.value.set(-2.3*Math.cos(e)+i*Math.sin(e),2.3*Math.sin(e)+i*Math.cos(e)),_.on.value=t,_.lamp.value=+!!r}function V(e){T.count=Math.round(ee*e),O.count=Math.round(O.instanceMatrix.count*e)}function ae(){L(),P(l),P(u),h.forEach(e=>e.dispose()),k.dispose()}function oe(e){let t=e.length*11*8,n=new b(je(),T.material,t),r=new Float32Array(t*4),i=new Float32Array(t*2),a=new I,o=0;return e.forEach(([e,t,s],c)=>{for(let l=0;l<11;l++){let u=l<8,f=e+(u?(l+q(60,c*20+l))/8-.5:q(60,c*20+l)-.5)*s,p=t+(u?.24+q(61,c*20+l)*.42:-.22-q(61,c*20+l)*.3),m=q(62,c*20+l)**1.4;for(let e=0;e<8;e++,o++){let t=c*200+l*11+e,s=.02+q(63,t)*.12,h=q(64,t)*G,g=f+Math.cos(h)*s,_=p+Math.sin(h)*s*.6;a.position.set(g,d(g,_)-.015,_),a.rotation.set(0,-h+Math.PI/2+(q(65,t)-.5)*1.4,0),a.updateMatrix(),n.setMatrixAt(o,a.matrix),r.set([.09+q(66,t)**1.6*(u?.17:.25),.018+q(67,t)*.018,.2+q(68,t)*.6,q(69,t)*G],o*4),i.set([K(m+(q(70,t)-.5)*.3),.75+q(71,t)*.5],o*2)}}}),n.geometry.setAttribute(`aBlade`,new v(r,4)),n.geometry.setAttribute(`aHue`,new v(i,2)),n.receiveShadow=!0,n.frustumCulled=!1,n}return{group:l,close:u,setTree:z,clearTree:B,boots:oe,setLens:ne,setPool:ie,thin:V,dispose:ae,get planted(){return!M}}}var Ze=`
  vec3 transformed = vec3(position);
  float gk = aGrow.y > aGrow.x ? easeOut((uGrowTime - aGrow.x) / (aGrow.y - aGrow.x)) : 1.0;
  transformed = mix(aCentre, transformed, gk);
  transformed += swayAt(aCentre);
`,J=e=>`
  float gk = aStart < 0.0 ? 1.0 : easeOut((uGrowTime - aStart) / 380.0);
  vec3 transformed = vec3(position) * (aStart >= 0.0 && uGrowTime < aStart ? 0.0 : mix(0.35, 1.0, gk));
  float fl = sin(uWindTime * 2.6 + aPhase + position.x * 3.0) * ${e} * uWind;
  transformed.z += fl * length(position.xy);
  vec3 origin = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 push = swayAt(origin);
  transformed += transpose(mat3(instanceMatrix)) * push / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz);
`,Qe=`vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }`,$e=`
uniform vec3 uSunView;
uniform vec3 uSunColor;
uniform float uThrough;
vec3 lightThrough(vec3 colour, vec3 n, vec3 view) {
  float back = max(dot(-n, uSunView), 0.0);
  float halo = pow(max(dot(-view, uSunView), 0.0), 3.0);
  return colour * uSunColor * (back * 0.7 + halo * 0.85 + 0.05) * uThrough;
}
`;function Y(e,t,{vertexHead:n,begin:i,fragmentHead:a=``,colour:s=``,emissive:c=``,extra:l={}}){return e.onBeforeCompile=e=>{Object.assign(e.uniforms,r,l),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>\n${p}\n${n}`).replace(`#include <begin_vertex>`,i),a&&(e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>\n${a}`)),s&&(e.fragmentShader=e.fragmentShader.replace(`#include <color_fragment>`,s)),c&&(e.fragmentShader=e.fragmentShader.replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>\n${c}`)),o(e)},e.customProgramCacheKey=()=>t,e}function X(e,t,n){return Y(new ee({depthPacking:N,side:2}),`${e}-depth`,{vertexHead:t,begin:n})}var et=`
attribute vec3 aCentre;
attribute vec2 aGrow;
attribute vec3 aWood;
varying vec3 vWood;
varying vec3 vWorldN;
varying vec3 vWorldP;
`;function tt({map:e,normalMap:t,deep:n=`#1f1a1f`,mid:r=`#4b352c`,pale:i=`#8c6a52`,moss:a=`#6d8f7c`,roughness:o=.82}){let s=new w({map:e,normalMap:t,roughness:o,metalness:0});return s.normalScale.set(2.4,2.4),Y(s,`bark`,{vertexHead:et,begin:`${Ze}
  vWood = aWood;
  vWorldN = normalize(mat3(modelMatrix) * normal);
  vWorldP = (modelMatrix * vec4(transformed, 1.0)).xyz;`,fragmentHead:`
uniform vec3 uDeep;
uniform vec3 uMidBark;
uniform vec3 uPale;
uniform vec3 uMoss;
uniform vec3 uLichenDir;
varying vec3 vWood;
varying vec3 vWorldN;
varying vec3 vWorldP;
float h13(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.71))) * 43758.55); }
float n3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h13(i), h13(i + vec3(1,0,0)), f.x), mix(h13(i + vec3(0,1,0)), h13(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h13(i + vec3(0,0,1)), h13(i + vec3(1,0,1)), f.x), mix(h13(i + vec3(0,1,1)), h13(i + vec3(1,1,1)), f.x), f.y), f.z);
}`,colour:`
  vec3 grain = diffuseColor.rgb;
  float l = pow(clamp(dot(grain, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0), 0.4545);
  vec3 bark = mix(uDeep * 0.72, uMidBark, smoothstep(0.22, 0.45, l));
  bark = mix(bark, uPale * 1.25, smoothstep(0.47, 0.72, l));
  bark = mix(bark, bark * vec3(1.2, 0.9, 0.84), (1.0 - vWood.x) * 0.65);
  bark *= mix(0.82, 1.18, vWood.z) * vWood.y;
  float patchy = n3(vWorldP * 2.7) * 0.65 + n3(vWorldP * 9.5) * 0.35;
  float shadeSide = smoothstep(-0.15, 0.6, dot(vWorldN, uLichenDir));
  float sage = smoothstep(0.004, 0.05, grain.g - grain.r);
  float lichen = clamp(sage * 0.9 + smoothstep(0.56, 0.74, patchy) * shadeSide, 0.0, 1.0) * smoothstep(0.15, 0.8, vWood.x);
  bark = mix(bark, uMoss * (0.55 + 0.85 * l), lichen * 0.82);
  diffuseColor.rgb = bark;`,emissive:`totalEmissiveRadiance += vec3(0.012, 0.07, 0.13) * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.5) * (0.35 + 0.65 * smoothstep(0.0, 0.7, dot(vWorldN, uLichenDir)));`,extra:{uDeep:{value:new j(n)},uMidBark:{value:new j(r)},uPale:{value:new j(i)},uMoss:{value:new j(a)},uLichenDir:{value:new C(.7,.45,-.55).normalize()}}}),{material:s,depth:X(`bark`,et,Ze)}}function nt({map:e,normalMap:t,roughness:n=.62}){let r=`
attribute vec3 aCentre;
attribute vec2 aGrow;
attribute vec3 aTone;
varying vec3 vTone;
`,i=new w({map:e,normalMap:t,roughness:n,metalness:0,side:2});return Y(i,`fibre`,{vertexHead:r,begin:`${Ze}\n  vTone = aTone;`,fragmentHead:`varying vec3 vTone;\n${Qe}`,colour:`diffuseColor.rgb = (0.45 + diffuseColor.rgb * 1.15) * lin(vTone);`,emissive:`totalEmissiveRadiance += lin(vTone) * 0.03;`}),{material:i,depth:X(`fibre`,r,Ze)}}var Z=()=>`
attribute vec3 aPart;
attribute vec3 aBase;
attribute vec3 aHeart;
attribute float aStart;
attribute float aPhase;
attribute float aShade;
varying vec3 vPart;
varying vec3 vBase;
varying vec3 vHeart;
varying float vPhase;
varying float vShade;
`,Q=`
  vPart = aPart; vBase = aBase; vHeart = aHeart; vPhase = aPhase; vShade = aShade;`,rt=`varying vec3 vPart;\nvarying vec3 vBase;\nvarying vec3 vHeart;\nvarying float vPhase;\nvarying float vShade;\n${Qe}\n${$e}`;function it(){let e=new B(new Uint8Array([218,218,218,255]),1,1,D);return e.needsUpdate=!0,e}function at({roughness:e=.62,transmit:t=.55,pale:n=.2,stamen:r=`#f0b443`}={}){let i=new w({roughness:e,metalness:0,side:2}),a={value:it()};return Y(i,`petal`,{vertexHead:Z(),begin:J(`0.04`)+Q,fragmentHead:rt+`
uniform float uPale;
uniform sampler2D tPetal;
uniform vec3 uStamen;
vec3 petalColour;
float petalThin;`,colour:`
  vec3 base = lin(vBase);
  vec3 heart = lin(vHeart);
  petalThin = 0.0;
  if (vPart.y < 0.5) {
    float u = vPart.x;
    float v = vPart.z;
    float paint = texture2D(tPetal, vec2(0.5 + v * 0.44, 0.05 + u * 0.9)).r;
    vec3 deep = mix(base, heart, 0.22) * 0.86;
    vec3 light = mix(base, vec3(0.96, 0.93, 0.88), uPale);
    petalColour = mix(deep, light, smoothstep(0.06, 0.74, u));
    petalColour = mix(petalColour, heart, (1.0 - smoothstep(0.07, 0.34, u)) * 0.82);
    petalColour *= mix(0.68, 1.1, smoothstep(0.55, 0.93, paint));
    petalColour *= 1.0 - 0.2 * smoothstep(0.5, 1.0, abs(v)) * (1.0 - u * 0.5); // each petal shades its neighbour's edge
    petalThin = smoothstep(0.55, 1.0, max(abs(v), u));
  } else if (vPart.y < 1.5) {
    petalColour = mix(heart, vec3(0.85, 0.8, 0.55), vPart.x);
  } else {
    petalColour = uStamen;
  }
  petalColour *= vShade;
  diffuseColor.rgb = petalColour;`,emissive:`totalEmissiveRadiance += lightThrough(petalColour, normal, normalize(vViewPosition)) * (0.7 + 0.5 * petalThin) + petalColour * vec3(0.022, 0.062, 0.13) * (0.45 + 0.55 * vShade);`,extra:{uThrough:{value:t},uPale:{value:n},tPetal:a,uStamen:{value:new j(r)}}}),{material:i,depth:X(`petal`,Z(),J(`0.04`)+Q),painted:a}}function ot({roughness:e=.58,transmit:t=.35,calyx:n=`#6a3b2c`}={}){let r=new w({roughness:e,metalness:0});return Y(r,`bud`,{vertexHead:Z(),begin:J(`0.0`)+Q,fragmentHead:rt+`
uniform vec3 uCalyx;
vec3 budColour;`,colour:`budColour = (vPart.y > 1.5 ? uCalyx : mix(lin(vBase) * 0.82, lin(vBase) * 1.06, smoothstep(0.3, 0.9, vPart.x))) * mix(1.0, vShade, 0.6); diffuseColor.rgb = budColour;`,emissive:`totalEmissiveRadiance += lightThrough(budColour, normal, normalize(vViewPosition)) * 0.9 + budColour * vec3(0.04, 0.09, 0.17);`,extra:{uThrough:{value:t},uCalyx:{value:new j(n)}}}),{material:r,depth:X(`bud`,Z(),J(`0.0`)+Q)}}function st({roughness:e=.52,transmit:t=.35,lit:n=`#b4c650`,shade:r=`#2a5249`}={}){let i=new w({roughness:e,metalness:0,side:2});return Y(i,`leaf`,{vertexHead:Z(),begin:J(`0.08`)+Q,fragmentHead:rt+`
uniform vec3 uLit;
uniform vec3 uShadeLeaf;
vec3 leafColour;`,colour:`
  vec3 own = lin(vBase);
  float mixIn = 0.5 + 0.5 * sin(vPhase * 3.0);
  leafColour = mix(mix(own, uShadeLeaf, 0.45), mix(own, uLit, 0.6), mixIn);
  float rib = 1.0 - smoothstep(0.015, 0.09, abs(vPart.y));
  float veins = smoothstep(0.82, 1.0, sin((vPart.x * 9.0 - abs(vPart.y) * 4.2) * 3.14159)) * (1.0 - rib);
  leafColour *= 0.8 + 0.2 * vPart.x - 0.12 * smoothstep(0.55, 1.0, abs(vPart.y));
  leafColour = mix(leafColour, leafColour * 1.8 + vec3(0.03), rib * 0.65 + veins * 0.22);
  leafColour *= vShade;
  diffuseColor.rgb = leafColour;`,emissive:`totalEmissiveRadiance += lightThrough(leafColour * vec3(1.2, 1.35, 0.55), normal, normalize(vViewPosition));`,extra:{uThrough:{value:t},uLit:{value:new j(n)},uShadeLeaf:{value:new j(r)}}}),{material:i,depth:X(`leaf`,Z(),J(`0.08`)+Q)}}var $=(e,t)=>new O(e,t),ct=e=>e?{per:5,fine:.72,counts:{open:3,buds:1,leaves:3,scale:1.12}}:{per:7.5,fine:1,counts:{open:7,buds:1,leaves:5,scale:1}};function lt(e,t){let n=new F;return n.setAttribute(`position`,$(e.position,3)),n.setAttribute(`normal`,$(e.normal,3)),n.setAttribute(`uv`,$(e.uv,2)),n.setAttribute(t,$(e.color,3)),n.setAttribute(`aCentre`,$(e.centre,3)),n.setAttribute(`aGrow`,$(e.grow,2)),n.setIndex($(e.index,1)),n}function ut(e,t,{material:n,depth:r}){if(!t.count)return null;let i=new F;i.setAttribute(`position`,$(e.position,3)),i.setAttribute(`normal`,$(e.normal,3)),i.setAttribute(`aPart`,$(e.part,3)),i.setIndex($(e.index,1)),i.setAttribute(`aBase`,new v(t.base,3)),i.setAttribute(`aHeart`,new v(t.heart,3)),i.setAttribute(`aStart`,new v(t.start,1)),i.setAttribute(`aPhase`,new v(t.phase,1)),i.setAttribute(`aShade`,new v(t.shade??new Float32Array(t.count).fill(1),1));let a=new b(i,n,t.count);return a.instanceMatrix.array.set(t.matrix),a.customDepthMaterial=r,a.frustumCulled=!1,a}function dt(e=t,n={}){let r=n.bark&&n.barkNormal?null:ge(256);r&&(r.map.colorSpace=k);let a=_e(128),o={bark:tt({map:n.bark??r.map,normalMap:n.barkNormal??r.normalMap,...e.bark}),fibre:nt({map:a.map,normalMap:a.normalMap}),petal:at({stamen:e.stamen}),bud:ot(),leaf:st(e.leaf),meshes:{flower:f(),bud:l(),leaf:i()},fibreMaps:a};return n.petal&&(o.petal.painted.value=n.petal),o.dispose=()=>{for(let e of[`bark`,`fibre`,`petal`,`bud`,`leaf`])o[e].material.dispose(),o[e].depth.dispose();[r?.map,r?.normalMap,a.map,a.normalMap].forEach(e=>e?.dispose())},o}function ft(e,t){let n=new x,r=[],i=e=>{e&&(e.castShadow=!0,e.receiveShadow=!0,e.frustumCulled=!1,r.push(e.geometry),n.add(e))},a=new y(lt(e.wood,`aWood`),t.bark.material);a.customDepthMaterial=t.bark.depth,i(a);for(let n of[e.cord,e.face]){if(!n.index.length)continue;let e=new y(lt(n,`aTone`),t.fibre.material);e.customDepthMaterial=t.fibre.depth,i(e)}return i(ut(t.meshes.flower,e.flora.flowers,t.petal)),i(ut(t.meshes.bud,e.flora.buds,t.bud)),i(ut(t.meshes.leaf,e.flora.leaves,t.leaf)),{group:n,dispose(){r.forEach(e=>e.dispose())}}}export{V as a,Xe as i,ft as n,pe as o,ct as r,dt as t};