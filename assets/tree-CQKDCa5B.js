import{m as e,t}from"./look-DdvszI4b.js";import{$ as n,$t as r,Dn as i,H as a,I as o,J as s,L as c,M as l,N as u,On as d,Q as f,V as p,X as m,Y as h,_t as g,a as _,an as v,cn as y,d as b,g as x,gt as S,it as C,jn as w,l as T,o as E,q as D,rt as O,sn as ee,st as k,u as A,y as j,yn as M}from"./three.core-GbyC0kW7.js";import{_ as N,b as P,c as F,g as te,l as I,m as L,n as ne,o as R,p as re,r as ie,s as ae,x as oe}from"./builder-dewOGZIf.js";var z={main:0,far:1,near:2},se=`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,ce=`
uniform sampler2D tMap;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(tMap, vUv) * 0.227027;
  c += (texture2D(tMap, vUv + uStep * 1.384615) + texture2D(tMap, vUv - uStep * 1.384615)) * 0.316216;
  c += (texture2D(tMap, vUv + uStep * 3.230769) + texture2D(tMap, vUv - uStep * 3.230769)) * 0.070270;
  gl_FragColor = c;
}`,le=`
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
}`,ue=`
uniform sampler2D tMap;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec3 s = texture2D(tMap, vUv).rgb * 4.0;
  s += texture2D(tMap, vUv - uTexel).rgb + texture2D(tMap, vUv + uTexel).rgb;
  s += texture2D(tMap, vUv + vec2(uTexel.x, -uTexel.y)).rgb + texture2D(tMap, vUv - vec2(uTexel.x, -uTexel.y)).rgb;
  gl_FragColor = vec4(s / 8.0, 1.0);
}`,de=`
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
}`,fe=`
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
}`,pe=`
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
}`,me=`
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
  // in cloud the lens flies through it (owner, 10 Dec 2026: «не хватает каких-то облаков... летающих, парящих»): banks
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
}`;function B(e,t,{samples:n=0,depth:r=!1}={}){return new w(Math.max(1,e),Math.max(1,t),{type:u,magFilter:p,minFilter:p,depthBuffer:r,stencilBuffer:!1,samples:n})}function he(e,t,n){let r=new E;r.setAttribute(`position`,new _(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),r.setAttribute(`uv`,new _(new Float32Array([0,0,2,0,0,2]),2));let a=new ee,o=new C(-1,1,1,-1,0,1),u=new s(r);u.frustumCulled=!1,a.add(u);let f=(e,t,n={})=>new y({vertexShader:se,fragmentShader:e,uniforms:t,depthTest:!1,depthWrite:!1,blending:0,...n}),p={blur:f(ce,{tMap:{value:null},uStep:{value:new i}}),bright:f(le,{tMap:{value:null},uTexel:{value:new i},uThreshold:{value:n.light.threshold},uKnee:{value:n.light.knee}}),down:f(ue,{tMap:{value:null},uTexel:{value:new i}}),up:f(de,{tMap:{value:null},uTexel:{value:new i}},{blending:2,transparent:!0}),open:f(fe,{tMain:{value:null},tFar:{value:null},uSun:{value:new i},uAspect:{value:1}}),radial:f(pe,{tMap:{value:null},uSun:{value:new i},uReach:{value:.8}}),final:f(me,{tMain:{value:null},tBloom:{value:null},tShafts:{value:null},tNear:{value:null},uBloom:{value:n.light.bloom},uShafts:{value:0},uShaftColour:{value:new b(n.light.shaftColour)},uExposure:{value:n.grade.exposure},uContrast:{value:n.grade.contrast},uSaturation:{value:n.grade.saturation},uShadows:{value:new d(...n.grade.shadows)},uHighs:{value:new d(...n.grade.highs)},uFloor:{value:new d(...[1,3,5].map(e=>parseInt(n.grade.floor.slice(e,e+2),16)/255))},uVignette:{value:window.__stillRender?0:n.grade.vignette},uGrain:{value:window.__stillRender?0:n.grade.grain},uSeed:{value:0},uAspect:{value:1.6},uTint:{value:new d(1,1,1)},uMist:{value:0},uDrift:{value:0},uMistColour:{value:new d(.81,.89,.96)}})},m=(t,n,r=!0)=>{u.material=t,e.setRenderTarget(n),e.autoClear=r,e.render(a,o),e.autoClear=!0},h=null,g={w:1,h:1,dpr:1},v={soft:1},x=new s(r,new y({uniforms:{tMap:{value:null},uSize:{value:new i(1,1)}},vertexShader:`void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`,fragmentShader:`uniform sampler2D tMap; uniform vec2 uSize; void main() { gl_FragColor = vec4(texture2D(tMap, gl_FragCoord.xy / uSize).rgb, 0.0); }`,depthTest:!1,depthWrite:!1}));x.frustumCulled=!1,x.renderOrder=-1e3;function S(){if(h){for(let e of[h.far,h.farB,h.main,h.near,h.nearB,h.nearS,h.openA,h.openB,...h.bloom])e.dispose();h=null}}function w(e,n,r){S(),g.w=Math.round(e*r),g.h=Math.round(n*r),g.dpr=r;let i=Math.round(g.w*t.farScale),a=Math.round(g.h*t.farScale),o=[];for(let e=0,n=g.w>>1,r=g.h>>1;e<t.bloomLevels;e++,n>>=1,r>>=1)o.push(B(n,r));h={far:B(i,a,{depth:!0,samples:t.farSamples}),farB:B(i,a),main:B(g.w,g.h,{depth:!0,samples:t.samples}),nearS:B(i,a,{depth:!0}),near:B(i,a),nearB:B(i,a),openA:B(g.w>>2,g.h>>2),openB:B(g.w>>2,g.h>>2),bloom:o},x.material.uniforms.tMap.value=h.far.texture,x.material.uniforms.uSize.value.set(g.w,g.h),p.final.uniforms.uAspect.value=e/n,p.open.uniforms.uAspect.value=e/n}function T(e,t,n,r){let i=p.blur.uniforms;i.tMap.value=e.texture,i.uStep.value.set(r/e.width,0),m(p.blur,t),i.tMap.value=t.texture,i.uStep.value.set(0,r/t.height),m(p.blur,n)}function D(r,i,a){if(!h)return;let o=g.h/900;if(e.setClearColor(0,0),i.layers.set(z.far),e.shadowMap.needsUpdate=!1,e.setRenderTarget(h.far),e.clear(),e.render(r,i),t.farBlur&&v.soft>.04){let e=n.lens.farBlur*v.soft*Math.max(o*t.farScale*2,.5);T(h.far,h.farB,h.far,e),T(h.far,h.farB,h.far,e*1.9)}if(i.layers.set(z.main),e.shadowMap.needsUpdate=!!a.shadows,e.setRenderTarget(h.main),e.clear(),e.render(r,i),t.near){i.layers.set(z.near),e.setRenderTarget(h.nearS),e.clear(),a.near&&e.render(r,i);let s=n.lens.nearBlur*Math.max(o*t.farScale*2,.5);T(h.nearS,h.nearB,h.near,s),T(h.near,h.nearB,h.near,s*1.8)}i.layers.set(z.main);let s=h.bloom;p.bright.uniforms.tMap.value=h.main.texture,p.bright.uniforms.uTexel.value.set(1/g.w,1/g.h),m(p.bright,s[0]);for(let e=1;e<s.length;e++)p.down.uniforms.tMap.value=s[e-1].texture,p.down.uniforms.uTexel.value.set(1/s[e-1].width,1/s[e-1].height),m(p.down,s[e]);for(let e=s.length-1;e>0;e--)p.up.uniforms.tMap.value=s[e].texture,p.up.uniforms.uTexel.value.set(.5/s[e].width,.5/s[e].height),m(p.up,s[e-1],!1);let c=0;t.shafts&&a.sun&&a.shafts>0&&(p.open.uniforms.tMain.value=h.main.texture,p.open.uniforms.tFar.value=h.far.texture,p.open.uniforms.uSun.value.copy(a.sun),m(p.open,h.openA),p.radial.uniforms.uSun.value.copy(a.sun),p.radial.uniforms.tMap.value=h.openA.texture,p.radial.uniforms.uReach.value=.72,m(p.radial,h.openB),p.radial.uniforms.tMap.value=h.openB.texture,p.radial.uniforms.uReach.value=.16,m(p.radial,h.openA),c=n.light.shafts*a.shafts);let l=p.final.uniforms;l.tMain.value=h.main.texture,l.tBloom.value=s[0].texture,l.tShafts.value=h.openA.texture,l.tNear.value=h.near.texture,l.uShafts.value=c,l.uSeed.value=a.seed??0,m(p.final,null)}let O=e.getContext(),k=O.getExtension(`KHR_parallel_shader_compile`);if(k){let e=O.deleteProgram.bind(O);O.deleteProgram=t=>{let n=()=>O.isContextLost()||O.getProgramParameter(t,k.COMPLETION_STATUS_KHR)?e(t):setTimeout(n,20);n()}}function A(...t){let n=e.compile(...t);return new Promise(t=>{let r=()=>{for(let t of n){let r=e.properties.get(t).currentProgram;(!r?.program||r.isReady())&&n.delete(t)}n.size?setTimeout(r,10):t()};setTimeout(r,10)})}let j={0:1,1:0,2:2};function M(t,n){let r=new l;if(t.traverse(e=>{let t=e.customDepthMaterial;if(!t||!e.castShadow)return;t.side=e.material.shadowSide??j[e.material.side],t.map=e.material.map,t.alphaTest=e.material.alphaTest;let n=e.isInstancedMesh?new c(e.geometry,t,1):new s(e.geometry,t);n.frustumCulled=!1,r.add(n)}),!r.children.length)return null;e.setRenderTarget(h.nearS),n.layers.set(z.main);let i=t.fog;t.fog=null;let a=A(r,n,t);return t.fog=i,a}function N(n,r){if(!h)return null;let i=[];for(let[a,o]of[[z.far,h.far],[z.main,h.main],...t.near?[[z.near,h.nearS]]:[]])r.layers.set(a),e.setRenderTarget(o),i.push(A(n,r));r.layers.set(z.main),i.push(M(n,r));for(let[t,n]of[[p.blur,h.farB],[p.bright,h.bloom[0]],[p.down,h.bloom[0]],[p.up,h.bloom[0]],[p.final,null]])u.material=t,e.setRenderTarget(n),i.push(A(a,o));return e.setRenderTarget(null),Promise.all(i)}function P(){S();for(let e of Object.values(p))e.dispose();x.material.dispose(),r.dispose()}let F=e=>p.final.uniforms.uExposure.value=e;function te(e){let t=p.final.uniforms;t.uExposure.value=e[0],t.uSaturation.value=e[1],t.uContrast.value=e[2],t.uTint.value.set(e[3],e[4],e[5]),t.uShadows.value.set(e[6],e[7],e[8]),t.uHighs.value.set(e[9],e[10],e[11]),window.__stillRender||(t.uVignette.value=e[12]),t.uBloom.value=e[13],t.uMistColour.value.set(e[25],e[26],e[27])}return{setSize:w,render:D,prepare:N,backdrop:x,dispose:P,size:g,exposure:F,grade:te,mist:(e,t=0)=>{p.final.uniforms.uMist.value=e,p.final.uniforms.uDrift.value=t},soften:e=>v.soft=e}}function V(e,t,n){let r=new Float32Array(e*t);for(let i=0;i<t;i++)for(let t=0;t<e;t++)r[i*e+t]=N(t,i,n);let i=e=>e*e*(3-2*e);return(n,a)=>{let o=(n*e%e+e)%e,s=(a*t%t+t)%t,c=Math.floor(o),l=Math.floor(s),u=i(o-c),d=i(s-l),f=(c+1)%e,p=(l+1)%t,m=r[l*e+c]+(r[l*e+f]-r[l*e+c])*u;return m+(r[p*e+c]+(r[p*e+f]-r[p*e+c])*u-m)*d}}function ge(e,t,n){let i=new j(e,t,n,g,M);return i.wrapS=i.wrapT=r,i.magFilter=p,i.minFilter=a,i.generateMipmaps=!0,i.anisotropy=4,i.needsUpdate=!0,i}function _e(e,t,n,r){let i=new Float32Array(e*t),a=new Float32Array(e*t);for(let n=0;n<t;n++)for(let o=0;o<e;o++){let[s,c]=r(o/e,n/t);i[n*e+o]=s,a[n*e+o]=c}let o=new Uint8Array(e*t*4),s=new Uint8Array(e*t*4);for(let r=0;r<t;r++)for(let c=0;c<e;c++){let l=r*e+c,u=Math.max(0,Math.min(255,Math.round(a[l]*255)));o.set([u,u,u,255],l*4);let d=(i[r*e+(c+1)%e]-i[r*e+(c+e-1)%e])*n,f=(i[(r+1)%t*e+c]-i[(r+t-1)%t*e+c])*n,p=Math.hypot(d,f,1);s.set([Math.round(-d/p*127+128),Math.round(-f/p*127+128),Math.round(1/p*127+128),255],l*4)}return{map:ge(o,e,t),normalMap:ge(s,e,t)}}function ve(e=256){let t=V(6,10,1),n=V(11,4,2),r=V(48,96,3),i=V(110,220,4),a=V(5,9,5),o=[];for(let e=0;e<22;e++)for(let t=0;t<7;t++)N(t,e,7)<.45||o.push({u:(t+N(t,e,8))/7,v:(e+.2+.6*N(t,e,9))/22,w:.03+.09*N(t,e,10),t:.0035+.004*N(t,e,11)});let s=e=>e-Math.round(e);return _e(e,e*2,3.4,(e,c)=>{let l=t(e,c)-.5,u=Math.abs(n(e+l*.16,c+l*.05)*2-1),d=r(e,c+l*.04),f=i(e,c),p=Math.min(u*2.2,1)*.62+d*.26+f*.12,m=.34+Math.min(u*2,1)*.2+(d-.5)*.18+(f-.5)*.1+(a(e,c)-.5)*.22;for(let t of o){let n=Math.abs(s(e-t.u))/t.w,r=Math.abs(s(c-t.v+l*.01))/t.t,i=n*n+r*r;if(i<1){let e=1-i;p+=e*.3,m+=Math.min(e*2.4,1)*.3}}return[p,m]})}function ye(e=128){let t=V(6,40,21),n=V(12,90,22),r=V(64,64,23);return _e(e,e,1.6,(e,i)=>{let a=t(e,i+e*.15)*.55+n(e,i+e*.25)*.35+r(e,i)*.1;return[a,.46+(a-.5)*.75]})}var be=16,H=256;function xe(e,t){let n=new Float32Array(e*e);for(let r=0;r<e;r++)for(let i=0;i<e;i++)n[r*e+i]=N(i,r,t);return n}function Se(e,t,n,r){let i=xe(t,n),a=Array(H);for(let e=0;e<H;e++){let n=e*t/H,r=n-Math.floor(n);a[e]=[Math.floor(n)%t,(Math.floor(n)+1)%t,r*r*(3-2*r)]}for(let n=0;n<H;n++){let[o,s,c]=a[n];for(let l=0;l<H;l++){let[u,d,f]=a[l],p=i[o*t+u]+(i[o*t+d]-i[o*t+u])*f,m=i[s*t+u]+(i[s*t+d]-i[s*t+u])*f;e[n*H+l]+=(p+(m-p)*c)*r}}}var Ce=null;function we(){if(Ce)return Ce;let e=new Float32Array(H*H),t=new Float32Array(H*H);for(let t=0,n=.5;t<4;t++,n/=2)Se(e,be<<t,61+t,n/.9375);Se(t,be,67,1);let n=new Uint8Array(H*H*4);for(let r=0;r<H*H;r++)n[r*4]=Math.round(e[r]*255),n[r*4+1]=Math.round(t[r]*255),n[r*4+3]=255;let i=new j(n,H,H,g,M);return i.wrapS=i.wrapT=r,i.magFilter=p,i.minFilter=a,i.generateMipmaps=!0,i.anisotropy=4,i.needsUpdate=!0,Ce={value:i},Ce}var Te=`
uniform sampler2D tNoise;
float gNoise(vec2 p) { return texture2D(tNoise, p / ${be}.0).g; }
float gFbm(vec2 p) { return texture2D(tNoise, p / ${be}.0).r; }
`,U=Math.PI*2,Ee=Math.PI/180,W=e=>Math.min(Math.max(e,0),1),G=(e,t)=>N(e,t,977);function K(e,t,n,i=r,o=r){let s=new j(e,t,n,g,M);return s.wrapS=i,s.wrapT=o,s.magFilter=p,s.minFilter=a,s.generateMipmaps=!0,s.anisotropy=4,s.needsUpdate=!0,s}var De=`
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
`,Oe=`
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
`;function ke(){let e=V(5,5,31),t=V(23,23,32),n=V(97,41,33),r=V(128,128,34),{map:i}=_e(256,256,1,(i,a)=>{let o=.4+(e(i,a)-.5)*.34+(t(i,a)-.5)*.3+(n(i+a*.3,a)-.5)*.34+(r(i,a)-.5)*.12;return[o,o]});return i}function Ae(e,t,n,r,i){let a=e=>({value:new b(e)}),o=new f({roughness:.96,metalness:0,transparent:i,depthWrite:!0});return o.onBeforeCompile=o=>{Object.assign(o.uniforms,{tGround:t,uDeep:a(e.ground.deep),uMidG:a(e.ground.mid),uLight:a(e.ground.light),uSoil:a(e.ground.soil),uPoolDim:a(e.ground.pool),uPoolHot:a(e.ground.hot),uPoolAt:n.at,uPoolOn:n.on,uLampOn:n.lamp,uSheen:a(e.ground.sheen),uMist:{value:L(e.ground.mist)},tNoise:we(),...r.long}),o.vertexShader=o.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vGround;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vGround = (modelMatrix * vec4(transformed, 1.0)).xyz;`),o.fragmentShader=o.fragmentShader.replace(`#include <common>`,`#include <common>\nvarying vec3 vGround;\nuniform sampler2D tGround;\nuniform vec3 uDeep;\nuniform vec3 uMidG;\nuniform vec3 uLight;\nuniform vec3 uSoil;\nuniform vec3 uPoolDim;\nuniform vec3 uPoolHot;\nuniform vec3 uSheen;\nuniform vec3 uMist;\nfloat groundPaint;\nfloat groundSunk;\nfloat groundMist;\n${Te}${De}${Oe}`).replace(`#include <color_fragment>`,`{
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
}`),I(o),o.uniforms.uAirColour=r.air,o.uniforms.uAirSun=r.airSun},o.customProgramCacheKey=()=>i?`ground-near`:`ground-far`,o}function je(e,t,n,r){let i=new s(new T(30,96).rotateX(-Math.PI/2),Ae(e,t,n,r,!0));i.receiveShadow=!0,i.renderOrder=-2;let a=new k(520,520,130,130).rotateX(-Math.PI/2),o=a.attributes.position;for(let e=0;e<o.count;e++)o.setY(e,ie(o.getX(e),o.getZ(e))-.02);a.computeVertexNormals();let c=new s(a,Ae(e,t,n,r,!1));return c.layers.set(z.far),{near:i,far:c}}function Me(){let e=new E,t=[-.5,0,0,.5,0,0,-.44,.36,0,.44,.36,0,-.3,.7,0,.3,.7,0,0,1,0],n=[];for(let e=0;e<7;e++)n.push(t[e*3]*.9,1,.45);return e.setAttribute(`position`,new _(new Float32Array(t),3)),e.setAttribute(`normal`,new _(new Float32Array(n),3)),e.setIndex([0,1,2,2,1,3,2,3,4,4,3,5,4,5,6]),e}function Ne(e,t,n){let r=e=>({value:new b(e)}),i=new f({roughness:.84,metalness:0,side:2});return i.onBeforeCompile=i=>{Object.assign(i.uniforms,P,{uBase:r(e.grass.base),uTip:r(e.grass.tip),uWarm:r(e.grass.warm),uSheen:r(e.ground.sheen),uPoolAt:t.at,uPoolOn:t.on,uLampOn:t.lamp,tNoise:we(),...n.long}),i.vertexShader=i.vertexShader.replace(`#include <common>`,`#include <common>\n${oe}${De}${Te}${Oe}\nattribute vec4 aBlade;\nattribute vec2 aHue;\nvarying float vUp;\nvarying vec2 vHue;\nvarying float vPool;\nvarying float vSunk;`).replace(`#include <begin_vertex>`,`float t = position.y;
vec3 transformed = vec3(position.x * aBlade.y, t * aBlade.x * (1.0 - aBlade.z * aBlade.z * 0.3 * t), aBlade.z * t * t * aBlade.x);
vec3 root = instanceMatrix[3].xyz;
float gust = sin(uWindTime * 2.0 + root.x * 0.9 + root.z * 0.6 + aBlade.w) * 0.45 + sin(uWindTime * 0.7 + root.x * 0.24 - root.z * 0.19) * 0.85;
transformed += transpose(mat3(instanceMatrix)) * (vec3(0.04, 0.0, 0.021) * gust * uWind * t * t * (0.5 + aBlade.x * 2.0));
vUp = t;
vHue = aHue;
vPool = poolAt(root.xz, 0.0) * mix(1.0, 1.9, uLampOn); // a lantern's light stands up in the blades
vSunk = longShadow(root.xz, gFbm(root.xz * 0.8 + 21.0));`),i.fragmentShader=i.fragmentShader.replace(`#include <common>`,`#include <common>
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
totalEmissiveRadiance += uSheen * (1.0 - vSunk) * vUp * vUp * (0.3 + vHue.x) * 0.075;`),I(i),i.uniforms.uAirColour=n.air,i.uniforms.uAirSun=n.airSun},i.customProgramCacheKey=()=>`grass`,i}function Pe(e,t,n){for(let r of[0,-22,22,-42,42]){let i=Math.cos(r*Ee),a=Math.sin(r*Ee),o=e-n.D*a,s=t-n.D*i,c=-o*a-s*i,l=o*i-s*a;if(c>9&&c<62&&l>-n.left*c-.6&&l<n.right*c+.6)return!0}return!1}function Fe(e,t,n,r,i){let a=new c(Me(),Ne(t,n,r),e),s=new Float32Array(e*4),l=new Float32Array(e*2),u=new O,d=i?{D:33.8,left:.19,right:.19}:{D:25.64,left:.6,right:.36},f=0;for(let t=0;f<e&&t<e*3;t++){let n=G(20,t)<.66,r=.55+G(21,t)**(n?.8:1.05)*(n?15:33),i=n?(G(22,t)-.5)*Math.PI*1.5:G(22,t)*U,o=Math.sin(i)*r*1.1,c=Math.cos(i)*r;if(!Pe(o,c,d))continue;let p=G(23,t)<.05?1.45:1,m=G(24,t)**1.6,h=(.75+G(25,t)*.5)*(1+W((r-12)/20)*.45),g=7+Math.floor(G(26,t)*9);for(let n=0;n<g&&f<e;n++,f++){let e=t*17+n,r=.03+G(27,e)*.16,i=G(28,e)*U,d=o+Math.cos(i)*r,g=c+Math.sin(i)*r,_=W((Math.hypot(d,g)-.4)/1.6),v=(.19+G(29,e)**1.5*.24)*h*p*(.35+.65*_)*(Math.hypot(d,g)<4?.7:1);u.position.set(d,-.015,g),u.rotation.set(0,-i+Math.PI/2+(G(30,e)-.5)*1.4,0),u.updateMatrix(),a.setMatrixAt(f,u.matrix),s.set([v,.022+G(31,e)*.022,.2+G(32,e)*.65,G(33,e)*U],f*4),l.set([W(m+(G(34,e)-.5)*.3),.7+G(35,e)*.55],f*2)}}return a.count=f,a.geometry.setAttribute(`aBlade`,new o(s,4)),a.geometry.setAttribute(`aHue`,new o(l,2)),a.receiveShadow=!0,a.frustumCulled=!1,a}function Ie(e=64){let t=new Uint8Array(e*e*4),n=[];for(let e=0;e<26;e++)n.push({x:.5+(G(120,e)-.5)*.5,lean:(G(121,e)-.5)*.55,tall:.45+G(122,e)*.53,wide:.014+G(123,e)*.016,l:.55+G(124,e)*.45});for(let r=0;r<e;r++)for(let i=0;i<e;i++){let a=(i+.5)/e,o=(r+.5)/e,s=0,c=.6;for(let e of n){if(o>e.tall)continue;let t=o/e.tall,n=e.x+e.lean*t*t,r=W((e.wide*(1-t*.85)-Math.abs(a-n))/.012+.5);r>s&&(s=r,c=e.l*(.45+.55*t))}let l=Math.round(W(c)*255);t.set([l,l,l,Math.round(s*255)],(r*e+i)*4)}return K(t,e,e,A,A)}function Le(e,t,n,r,i){let a=i?{D:33.8,left:.19,right:.19}:{D:25.64,left:.6,right:.36},o=new h({map:n,alphaTest:.35,side:2});o.onBeforeCompile=e=>{e.vertexShader=e.vertexShader.replace(`#include <project_vertex>`,`vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
mvPosition.xy += position.xy * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
gl_Position = projectionMatrix * mvPosition;`),I(e),e.uniforms.uAirColour=r.air,e.uniforms.uAirSun=r.airSun},o.customProgramCacheKey=()=>`meadow`;let s=new k(1,1).translate(0,.5,0),l=new c(s,o,e),u=[`#102a30`,`#18373a`,`#224644`,`#2f5750`].map(L),d=L(`#54684f`),f=new O,p=0;for(let t=0;p<e&&t<e*9;t++){let e=9+G(130,t)**.85*35,n=G(131,t)*U,r=Math.sin(n)*e*1.2,i=Math.cos(n)*e-4;if(!Pe(r,i,a))continue;let o=Math.sin(r*.46+Math.sin(i*.31)*2.2)*Math.sin(i*.38+Math.sin(r*.17)*2.6);if(o+(G(137,t)-.5)*.7<-.05)continue;let s=.34+G(132,t)*.46+Math.max(o,0)*.22;f.position.set(r,ie(r,i)-.04,i),f.scale.set(s*(1.1+G(133,t)*.6),s*(.55+G(134,t)*.35),1),f.updateMatrix(),l.setMatrixAt(p,f.matrix);let c=u[Math.floor(G(135,t)*u.length)].clone();G(136,t)<.07&&c.lerp(d,.7),l.setColorAt(p,c),p+=1}return l.count=p,l.frustumCulled=!1,l}function Re(){let e=new E;return e.setAttribute(`position`,new _(new Float32Array([0,-.5,0,-.34,-.12,.09,.34,-.12,.09,-.4,.26,.15,0,.14,.02,.4,.26,.15,-.16,.52,.2,0,.42,.12,.16,.52,.2]),3)),e.setIndex([0,2,4,0,4,1,1,4,3,2,5,4,3,4,6,4,7,6,4,5,8,4,8,7]),e.computeVertexNormals(),e}function ze(e,t,n={}){let r=new f({roughness:.7,metalness:0,side:2});return r.onBeforeCompile=e=>{Object.assign(e.uniforms,P,n),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>\n${oe}\nattribute vec3 aTint;\nvarying vec3 vTint;\n${t.head??``}`).replace(`#include <beginnormal_vertex>`,t.normal??`#include <beginnormal_vertex>`).replace(`#include <begin_vertex>`,`${t.begin}\nvTint = aTint;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform vec3 uSunView;
uniform vec3 uSunColor;
varying vec3 vTint;`).replace(`#include <color_fragment>`,`diffuseColor.rgb = vTint;`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
totalEmissiveRadiance += vTint * uSunColor * (0.04 + 0.6 * pow(max(dot(normalize(-vViewPosition), uSunView), 0.0), 3.0));`),I(e)},r.customProgramCacheKey=()=>e,r}var Be=(e,t)=>{let n=new b(e[Math.floor(G(60,t)*e.length)]);return n.lerp(new b(`#fff4ee`),G(61,t)*.22),n.multiplyScalar(.8+G(59,t)*.3)};function Ve(e,t,n,r){let i=new c(Re(),ze(`litter`,{begin:`vec3 transformed = vec3(position);`}),e),a=new Float32Array(e*3),s=new O;for(let o=0;o<e;o++){let e=.3+G(62,o)**.8*n*(G(63,o)<.86?1:2.4),c=G(64,o)*U;s.position.set(r+Math.cos(c)*e*1.15,.014+G(65,o)*.07*Math.min(e,1),Math.sin(c)*e*1.1+.4),s.rotation.set(-Math.PI/2+(G(66,o)-.5)*.8,0,G(67,o)*U,`YXZ`),s.scale.setScalar(.07+G(68,o)*.05),s.updateMatrix(),i.setMatrixAt(o,s.matrix),a.set(Be(t,o).toArray(),o*3)}return i.geometry.setAttribute(`aTint`,new o(a,3)),i.receiveShadow=!0,i.frustumCulled=!1,i}var He={head:`attribute vec4 aDrift;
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
  aDrift.y + cos(uWindTime * 0.63 + aDrift.w * 31.0) * 0.26 + fallT * 0.6);`};function Ue(e,t,n){let r={value:Math.max(n.max[1],1.5)},i=Re(),a=new c(i,ze(`drift`,He,{uTop:r}),e),s=new Float32Array(e*4),l=new Float32Array(e*2),u=new Float32Array(e*3),d=Math.max((n.max[0]-n.min[0])/2,1)*.95,f=(n.max[0]+n.min[0])/2,p=new D;for(let n=0;n<e;n++)a.setMatrixAt(n,p),s.set([f+(G(70,n)-.5)*2*d,(G(71,n)-.5)*4.4+.6,.09+G(72,n)*.05,G(73,n)],n*4),l.set([(.35+G(74,n)*.25)/r.value,1.1+G(75,n)*2.4],n*2),u.set(Be(t,n+5e3).toArray(),n*3);return i.setAttribute(`aDrift`,new o(s,4)),i.setAttribute(`aFall`,new o(l,2)),i.setAttribute(`aTint`,new o(u,3)),a.frustumCulled=!1,a}function We(e=!1,t=64){let n=new Uint8Array(t*t*4),r=[],i=e?17:13;for(let t=0;t<i;t++){let n=G(80,t)*U,i=Math.sqrt(G(81,t))*.34;r.push({x:.5+Math.cos(n)*i,y:.5+Math.sin(n)*i*.86,r:e?.11+G(82,t)*.06:.1+G(82,t)*.07,turn:G(84,t)*U,l:.62+G(83,t)*.38})}for(let i=0;i<t;i++)for(let a=0;a<t;a++){let o=(a+.5)/t,s=(i+.5)/t,c=.62,l=0;for(let t of r){let n=o-t.x,r=s-t.y,i=Math.atan2(r,n)-t.turn,a;if(e){let e=Math.cos(i),o=Math.sin(i);a=Math.hypot(e*Math.hypot(n,r)/t.r,o*Math.hypot(n,r)/(t.r*.42))}else a=Math.hypot(n,r)/(t.r*(.52+.48*Math.abs(Math.cos(i*2.5))**.5));if(a<1.1){let n=Math.min(1,(1.1-a)/.22);n>l*.5&&(c=t.l*(e?1:.8+.2*Math.min(a,1))*(.92+(.5-s)*.3),!e&&a<.24&&(c*=.72)),l=Math.max(l,n)}}let u=Math.round(W(c)*255);n.set([u,u,u,Math.round(l*255)],(i*t+a)*4)}return K(n,t,t,A,A)}function Ge(e,t){let n=new h({map:e,alphaTest:.4,side:2});return n.onBeforeCompile=e=>{e.vertexShader=e.vertexShader.replace(`#include <project_vertex>`,`vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
mvPosition.xy += position.xy * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
gl_Position = projectionMatrix * mvPosition;`),I(e)},n.customProgramCacheKey=()=>t,n}function Ke(e,t,n,r,i){let a=new l,o=new E;o.setAttribute(`position`,new _(i.wood.position,3)),o.setAttribute(`normal`,new _(i.wood.normal,3)),o.setIndex(new _(i.wood.index,1));let u=new h({color:L(`#0c161c`)});u.onBeforeCompile=e=>{I(e),e.uniforms.uAirColour=r.air,e.uniforms.uAirSun=r.airSun},u.customProgramCacheKey=()=>`far-wood`;let d=new s(o,u);a.add(d);let f=te(e.rim).setY(0).normalize().negate(),p=re(new h({map:n.shade,color:L(`#07151d`),transparent:!0,opacity:.7,depthWrite:!1}),`far-shadow`),m=new k(1,1).rotateX(-Math.PI/2);for(let[e,t]of i.spots)for(let[n,r,i]of[[11,2.4,4.2],[3.4,2.2,0]]){let o=new s(m,p);o.position.set(e+f.x*i,ie(e,t)+.05,t+f.z*i),o.scale.set(n,1,r),o.rotation.y=Math.atan2(-f.z,f.x),a.add(o)}let g=new O,v=new b;for(let[e,r]of[[i.leaf,Ge(n.leaf,`tuft-leaf`)],[i.bloom,Ge(n.bloom,`tuft-bloom`)]]){let n=e.at.length/4,i=new c(t,r,n);for(let t=0;t<n;t++)g.position.fromArray(e.at,t*4),g.scale.setScalar(e.at[t*4+3]),g.updateMatrix(),i.setMatrixAt(t,g.matrix),i.setColorAt(t,v.fromArray(e.colour,t*3));a.add(i)}return a.traverse(e=>{e.frustumCulled=!1,e.layers.set(z.far)}),a}function qe(e=64){let t=new Uint8Array(e*e*4);for(let n=0;n<e;n++)for(let r=0;r<e;r++){let i=Math.hypot((r+.5)/e-.5,(n+.5)/e-.5)*2;t.set([255,255,255,Math.round((1-W((i-.2)/.8))**1.4*255)],(n*e+r)*4)}return K(t,e,e,A,A)}function Je(e=512,t=128){let r=V(61,17,41),i=V(7,5,42),a=new Uint8Array(e*t*4);for(let n=0;n<e;n++){let o=n/e,s=.56+Math.sin(o*U*1.5+.7)*.2+Math.sin(o*U*3.7+2)*.09+(i(o,.3)-.5)*.14,c=.3+Math.sin(o*U*2.2+4)*.13+Math.sin(o*U*5.1)*.05;for(let i=0;i<t;i++){let l=(i+.5)/t,u=.25+W(l<c?1-(c-l)*5:1-(s-l)*4.5)*.55+(r(o,l)-.5)*.22,d=Math.round(W(u)*255);a.set([d,d,d,l<s?255:0],(i*e+n)*4)}}return K(a,e,t,n,A)}function Ye(e,t){let n=new l,r=[{r:232,bottom:-8,height:19,colours:e.hills.far,map:t.hills,repeat:5,shift:-.21,order:-400},{r:190,bottom:-8,height:14,colours:e.hills.near,map:t.hillsNear,repeat:6,shift:-.59,order:-399}];for(let e of r){let t=new x(e.r,e.r,e.height,160,1,!0).translate(0,e.height/2+e.bottom,0),r=new s(t,new y({side:1,uniforms:{tHills:e.map,uLow:{value:L(e.colours[0])},uHigh:{value:L(e.colours[1])},uRepeat:{value:e.repeat},uShift:{value:e.shift}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`uniform sampler2D tHills; uniform vec3 uLow; uniform vec3 uHigh; uniform float uRepeat; uniform float uShift; varying vec2 vUv;
void main() {
  vec4 t = texture2D(tHills, vec2(vUv.x * uRepeat + uShift, vUv.y));
  if (t.a < 0.5) discard;
  gl_FragColor = vec4(mix(uLow, uHigh, smoothstep(0.22, 0.78, t.r)), 1.0);
}`}));r.renderOrder=e.order,r.frustumCulled=!1,r.layers.set(z.far),n.add(r)}return n}function Xe(e){let{W:t,H:n,axisX:r,horizonPx:i,f:a}=e,o=9.2/a,c=[],l=[],u=[],d=L(`#0b1c21`),f=L(`#1d4143`),p=L(`#56492a`);[{from:-.02,to:.13,warm:!0,n:90},{from:.865,to:1.02,warm:!1,n:90}].forEach((e,a)=>{for(let s=0;s<e.n;s++){let m=G(140+a,s),h=(e.from+(e.to-e.from)*m)*t,g=a===0?1-m:m,_=(36+G(142,a*500+s)*80)*(.35+g*.85),v=n+26+G(143,a*500+s)*30,y=(G(144,a*500+s)-.5)*_*.75,b=3.2+G(145,a*500+s)*4.4,x=-9.2-G(146,a*500+s)*.6,S=c.length/3,C=(e.warm&&G(147,s)<.4?p:f).clone().multiplyScalar(.7+G(148,a*500+s)*.6);[0,.4,.75,1].forEach(e=>{let t=h+y*e*e,n=v-_*e,a=b/2*(1-e*e*.95);for(let s of[-1,1]){c.push((t+s*a-r)*o,(i-n)*o,x);let u=d.clone().lerp(C,e);l.push(u.r,u.g,u.b,e)}});for(let e=0;e<3;e++){let t=S+e*2;u.push(t,t+1,t+2,t+1,t+3,t+2)}}});let m=new E;m.setAttribute(`position`,new _(new Float32Array(c),3)),m.setAttribute(`aShade`,new _(new Float32Array(l),4)),m.setIndex(u);let h=new s(m,new y({side:2,uniforms:{uWindTime:P.uWindTime,uWind:P.uWind},vertexShader:`attribute vec4 aShade; uniform float uWindTime; uniform float uWind; varying vec3 vColour;
void main() {
  vColour = aShade.rgb;
  vec3 p = position;
  p.x += sin(uWindTime * 1.5 + position.x * 4.0 + position.z * 9.0) * 0.016 * aShade.a * aShade.a * uWind;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`,fragmentShader:`varying vec3 vColour; void main() { gl_FragColor = vec4(vColour, 1.0); }`}));return h.frustumCulled=!1,h.layers.set(z.near),h}function Ze({quality:t,look:n,phone:r,art:a={},onPlanted:s=null}){let u=new l,f=new l;f.matrixAutoUpdate=!1;let p=a.ground?null:ke(),m=a.hills&&a.hillsNear?null:Je(),h={ground:{value:a.ground??p},hills:{value:a.hills??m},hillsNear:{value:a.hillsNear??m}},g=[p,m].filter(Boolean),_={at:{value:new i(-2.3,2.9)},on:{value:1},lamp:{value:0}},v={long:{uSunDir:{value:te(n.rim)},uCrownAt:{value:new d(0,3,0)},uCrownSize:{value:new d(2,1.4,1.6)},uTreeOn:{value:0}},air:{value:L(n.ground.air)},airSun:{value:L(n.ground.airSun)}},{near:y,far:b}=je(n,h.ground,_,v),x=Fe(t.grass,n,_,v,r),S=x.count;u.add(y,b,x,Ye(n,h));let C={bloom:We(!1),leaf:We(!0),shade:qe()},w=Ie();g.push(C.bloom,C.leaf,C.shade,w);let T=Le(r?520:1700,n,w,v,r);u.add(T);let E=new k(1,1),D=null,ee=null,A=null,j=null,M=``,N=e=>{e.traverse(e=>{e.geometry!==E&&e.geometry?.dispose?.(),e.material?.dispose?.()})};function P(e){if(e.narrow!==ee){let t=!!e.narrow;ee=e.narrow;let r=ne(t).then(e=>{A===r&&(D&&(u.remove(D),N(D)),D=Ke(n,E,C,v,e),u.add(D),A=null,s?.())});A=r,r.catch(e=>{console.warn(`the far orchard did not grow`,e),A===r&&(A=null)})}let r=t.near&&e.stage?[e.W,e.H,Math.round(e.axisX),Math.round(e.horizonPx),Math.round(e.f)].join():``;r!==M&&(j&&(f.remove(j),N(j)),j=r?Xe(e):null,j&&f.add(j),M=r)}let F=null,I=``;function R(){for(let e of F??[])u.remove(e),N(e);F=null}function re(n,r,i){let a=Math.max(r.max[1],.4);v.long.uCrownAt.value.set((r.min[0]+r.max[0])/2,a*.7,0);let o=Math.max((r.max[0]-r.min[0])/2,.3);v.long.uCrownSize.value.set(o*.92,a*.31,o*.75),v.long.uTreeOn.value=1;let s=n.flowers.map(t=>e[n.woods[t.wood].blossom]);s.length||s.push(e[n.woods[0]?.blossom??0]);let c=`${[...new Set(s)].join()}|${Math.round(r.max[1]*2)}|${Math.round((r.max[0]-r.min[0])*2)}|${Math.round(i*2)}`;if(c===I)return;I=c,R();let l=Math.max((r.max[0]-r.min[0])/2,.8)*.95,d=Math.min(n.flowers.length/120,1);F=[Ve(Math.max(24,Math.round(t.litter*d)),s,l,i),Ue(Math.max(8,Math.round(t.drift*d)),s,r)],u.add(...F)}function ae(){v.long.uTreeOn.value=0,I=``,R()}function oe(e,t,n=null,r=!1){let i=2.9;n?_.at.value.set(n[0],n[1]):_.at.value.set(-2.3*Math.cos(e)+i*Math.sin(e),2.3*Math.sin(e)+i*Math.cos(e)),_.on.value=t,_.lamp.value=+!!r}function z(e){x.count=Math.round(S*e),T.count=Math.round(T.instanceMatrix.count*e)}function se(){R(),N(u),N(f),g.forEach(e=>e.dispose()),E.dispose()}function ce(e){let t=e.length*11*8,n=new c(Me(),x.material,t),r=new Float32Array(t*4),i=new Float32Array(t*2),a=new O,s=0;return e.forEach(([e,t,o],c)=>{for(let l=0;l<11;l++){let u=l<8,d=e+(u?(l+G(60,c*20+l))/8-.5:G(60,c*20+l)-.5)*o,f=t+(u?.24+G(61,c*20+l)*.42:-.22-G(61,c*20+l)*.3),p=G(62,c*20+l)**1.4;for(let e=0;e<8;e++,s++){let t=c*200+l*11+e,o=.02+G(63,t)*.12,m=G(64,t)*U,h=d+Math.cos(m)*o,g=f+Math.sin(m)*o*.6;a.position.set(h,ie(h,g)-.015,g),a.rotation.set(0,-m+Math.PI/2+(G(65,t)-.5)*1.4,0),a.updateMatrix(),n.setMatrixAt(s,a.matrix),r.set([.09+G(66,t)**1.6*(u?.17:.25),.018+G(67,t)*.018,.2+G(68,t)*.6,G(69,t)*U],s*4),i.set([W(p+(G(70,t)-.5)*.3),.75+G(71,t)*.5],s*2)}}}),n.geometry.setAttribute(`aBlade`,new o(r,4)),n.geometry.setAttribute(`aHue`,new o(i,2)),n.receiveShadow=!0,n.frustumCulled=!1,n}return{group:u,close:f,setTree:re,clearTree:ae,boots:ce,setLens:P,setPool:oe,thin:z,dispose:se,get planted(){return!A}}}var q=`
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
`;function Y(e,t,{vertexHead:n,begin:r,fragmentHead:i=``,colour:a=``,emissive:o=``,extra:s={}}){return e.onBeforeCompile=e=>{Object.assign(e.uniforms,P,s),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>\n${oe}\n${n}`).replace(`#include <begin_vertex>`,r),i&&(e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>\n${i}`)),a&&(e.fragmentShader=e.fragmentShader.replace(`#include <color_fragment>`,a)),o&&(e.fragmentShader=e.fragmentShader.replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>\n${o}`)),I(e)},e.customProgramCacheKey=()=>t,e}function X(e,t,n){return Y(new m({depthPacking:S,side:2}),`${e}-depth`,{vertexHead:t,begin:n})}var et=`
attribute vec3 aCentre;
attribute vec2 aGrow;
attribute vec3 aWood;
varying vec3 vWood;
varying vec3 vWorldN;
varying vec3 vWorldP;
`;function tt({map:e,normalMap:t,deep:n=`#1f1a1f`,mid:r=`#4b352c`,pale:i=`#8c6a52`,moss:a=`#6d8f7c`,roughness:o=.82}){let s=new f({map:e,normalMap:t,roughness:o,metalness:0});return s.normalScale.set(2.4,2.4),Y(s,`bark`,{vertexHead:et,begin:`${q}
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
  diffuseColor.rgb = bark;`,emissive:`totalEmissiveRadiance += vec3(0.012, 0.07, 0.13) * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.5) * (0.35 + 0.65 * smoothstep(0.0, 0.7, dot(vWorldN, uLichenDir)));`,extra:{uDeep:{value:new b(n)},uMidBark:{value:new b(r)},uPale:{value:new b(i)},uMoss:{value:new b(a)},uLichenDir:{value:new d(.7,.45,-.55).normalize()}}}),{material:s,depth:X(`bark`,et,q)}}function nt({map:e,normalMap:t,roughness:n=.62}){let r=`
attribute vec3 aCentre;
attribute vec2 aGrow;
attribute vec3 aTone;
varying vec3 vTone;
`,i=new f({map:e,normalMap:t,roughness:n,metalness:0,side:2});return Y(i,`fibre`,{vertexHead:r,begin:`${q}\n  vTone = aTone;`,fragmentHead:`varying vec3 vTone;\n${Qe}`,colour:`diffuseColor.rgb = (0.45 + diffuseColor.rgb * 1.15) * lin(vTone);`,emissive:`totalEmissiveRadiance += lin(vTone) * 0.03;`}),{material:i,depth:X(`fibre`,r,q)}}var Z=()=>`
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
  vPart = aPart; vBase = aBase; vHeart = aHeart; vPhase = aPhase; vShade = aShade;`,rt=`varying vec3 vPart;\nvarying vec3 vBase;\nvarying vec3 vHeart;\nvarying float vPhase;\nvarying float vShade;\n${Qe}\n${$e}`;function it(){let e=new j(new Uint8Array([218,218,218,255]),1,1,g);return e.needsUpdate=!0,e}function at({roughness:e=.62,transmit:t=.55,pale:n=.2,stamen:r=`#f0b443`}={}){let i=new f({roughness:e,metalness:0,side:2}),a={value:it()};return Y(i,`petal`,{vertexHead:Z(),begin:J(`0.04`)+Q,fragmentHead:rt+`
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
  diffuseColor.rgb = petalColour;`,emissive:`totalEmissiveRadiance += lightThrough(petalColour, normal, normalize(vViewPosition)) * (0.7 + 0.5 * petalThin) + petalColour * vec3(0.022, 0.062, 0.13) * (0.45 + 0.55 * vShade);`,extra:{uThrough:{value:t},uPale:{value:n},tPetal:a,uStamen:{value:new b(r)}}}),{material:i,depth:X(`petal`,Z(),J(`0.04`)+Q),painted:a}}function ot({roughness:e=.58,transmit:t=.35,calyx:n=`#6a3b2c`}={}){let r=new f({roughness:e,metalness:0});return Y(r,`bud`,{vertexHead:Z(),begin:J(`0.0`)+Q,fragmentHead:rt+`
uniform vec3 uCalyx;
vec3 budColour;`,colour:`budColour = (vPart.y > 1.5 ? uCalyx : mix(lin(vBase) * 0.82, lin(vBase) * 1.06, smoothstep(0.3, 0.9, vPart.x))) * mix(1.0, vShade, 0.6); diffuseColor.rgb = budColour;`,emissive:`totalEmissiveRadiance += lightThrough(budColour, normal, normalize(vViewPosition)) * 0.9 + budColour * vec3(0.04, 0.09, 0.17);`,extra:{uThrough:{value:t},uCalyx:{value:new b(n)}}}),{material:r,depth:X(`bud`,Z(),J(`0.0`)+Q)}}function st({roughness:e=.52,transmit:t=.35,lit:n=`#b4c650`,shade:r=`#2a5249`}={}){let i=new f({roughness:e,metalness:0,side:2});return Y(i,`leaf`,{vertexHead:Z(),begin:J(`0.08`)+Q,fragmentHead:rt+`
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
  diffuseColor.rgb = leafColour;`,emissive:`totalEmissiveRadiance += lightThrough(leafColour * vec3(1.2, 1.35, 0.55), normal, normalize(vViewPosition));`,extra:{uThrough:{value:t},uLit:{value:new b(n)},uShadeLeaf:{value:new b(r)}}}),{material:i,depth:X(`leaf`,Z(),J(`0.08`)+Q)}}var $=(e,t)=>new _(e,t),ct=e=>e?{per:5,fine:.72,counts:{open:3,buds:1,leaves:3,scale:1.12}}:{per:7.5,fine:1,counts:{open:7,buds:1,leaves:5,scale:1}};function lt(e,t){let n=new E;return n.setAttribute(`position`,$(e.position,3)),n.setAttribute(`normal`,$(e.normal,3)),n.setAttribute(`uv`,$(e.uv,2)),n.setAttribute(t,$(e.color,3)),n.setAttribute(`aCentre`,$(e.centre,3)),n.setAttribute(`aGrow`,$(e.grow,2)),n.setIndex($(e.index,1)),n}function ut(e,t,{material:n,depth:r}){if(!t.count)return null;let i=new E;i.setAttribute(`position`,$(e.position,3)),i.setAttribute(`normal`,$(e.normal,3)),i.setAttribute(`aPart`,$(e.part,3)),i.setIndex($(e.index,1)),i.setAttribute(`aBase`,new o(t.base,3)),i.setAttribute(`aHeart`,new o(t.heart,3)),i.setAttribute(`aStart`,new o(t.start,1)),i.setAttribute(`aPhase`,new o(t.phase,1)),i.setAttribute(`aShade`,new o(t.shade??new Float32Array(t.count).fill(1),1));let a=new c(i,n,t.count);return a.instanceMatrix.array.set(t.matrix),a.customDepthMaterial=r,a.frustumCulled=!1,a}function dt(e=t,n={}){let r=n.bark&&n.barkNormal?null:ve(256);r&&(r.map.colorSpace=v);let i=ye(128),a={bark:tt({map:n.bark??r.map,normalMap:n.barkNormal??r.normalMap,...e.bark}),fibre:nt({map:i.map,normalMap:i.normalMap}),petal:at({stamen:e.stamen}),bud:ot(),leaf:st(e.leaf),meshes:{flower:ae(),bud:R(),leaf:F()},fibreMaps:i};return n.petal&&(a.petal.painted.value=n.petal),a.dispose=()=>{for(let e of[`bark`,`fibre`,`petal`,`bud`,`leaf`])a[e].material.dispose(),a[e].depth.dispose();[r?.map,r?.normalMap,i.map,i.normalMap].forEach(e=>e?.dispose())},a}function ft(e,t){let n=new l,r=[],i=e=>{e&&(e.castShadow=!0,e.receiveShadow=!0,e.frustumCulled=!1,r.push(e.geometry),n.add(e))},a=new s(lt(e.wood,`aWood`),t.bark.material);a.customDepthMaterial=t.bark.depth,i(a);for(let n of[e.cord,e.face]){if(!n.index.length)continue;let e=new s(lt(n,`aTone`),t.fibre.material);e.customDepthMaterial=t.fibre.depth,i(e)}return i(ut(t.meshes.flower,e.flora.flowers,t.petal)),i(ut(t.meshes.bud,e.flora.buds,t.bud)),i(ut(t.meshes.leaf,e.flora.leaves,t.leaf)),{group:n,dispose(){r.forEach(e=>e.dispose())}}}export{z as a,Ze as i,ft as n,he as o,ct as r,dt as t};