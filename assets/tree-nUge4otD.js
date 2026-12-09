import{p as e,t}from"./look-C0LCtaXa.js";import{$ as n,An as r,B as i,E as a,H as o,J as s,L as c,N as l,P as u,Pn as d,R as f,Sn as p,U as m,X as h,Y as g,Z as _,_n as v,a as y,at as b,c as x,d as S,dn as C,et as w,g as T,gn as ee,i as E,jn as D,l as te,ln as O,lt as k,o as A,ot as ne,sn as j,tn as M,tt as N,u as P,un as F,ut as re,vt as ie,y as ae,yt as oe}from"./three.core-BW2KqFU_.js";import{S as se,_ as ce,c as le,h as I,i as L,l as ue,m as de,n as fe,s as pe,u as R,v as z,x as me}from"./builder-CjuF6khV.js";var B={main:0,far:1,near:2},he=`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,ge=`
uniform sampler2D tMap;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(tMap, vUv) * 0.227027;
  c += (texture2D(tMap, vUv + uStep * 1.384615) + texture2D(tMap, vUv - uStep * 1.384615)) * 0.316216;
  c += (texture2D(tMap, vUv + uStep * 3.230769) + texture2D(tMap, vUv - uStep * 3.230769)) * 0.070270;
  gl_FragColor = c;
}`,_e=`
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
}`,ve=`
uniform sampler2D tMap;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec3 s = texture2D(tMap, vUv).rgb * 4.0;
  s += texture2D(tMap, vUv - uTexel).rgb + texture2D(tMap, vUv + uTexel).rgb;
  s += texture2D(tMap, vUv + vec2(uTexel.x, -uTexel.y)).rgb + texture2D(tMap, vUv - vec2(uTexel.x, -uTexel.y)).rgb;
  gl_FragColor = vec4(s / 8.0, 1.0);
}`,ye=`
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
}`,be=`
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
}`,xe=`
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
}`,Se=`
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
void main() {
  vec3 c = texture2D(tMain, vUv).rgb;
  c += texture2D(tBloom, vUv).rgb * uBloom;
  c += uShaftColour * texture2D(tShafts, vUv).r * uShafts;
  vec4 n = texture2D(tNear, vUv);
  c = n.rgb + c * (1.0 - n.a);
  c = toDisplay(clamp(neutral(c * uExposure), 0.0, 1.0));
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c += uShadows * (1.0 - smoothstep(0.0, 0.6, l)) + uHighs * smoothstep(0.4, 1.0, l);
  c = mix(vec3(l), c, uSaturation);
  c = (c - 0.5) * uContrast + 0.5;
  c = uFloor + clamp(c, 0.0, 1.0) * (1.0 - uFloor); // the night never goes to black
  vec2 q = (vUv - 0.5) * vec2(min(uAspect, 1.6), 1.0);
  c *= 1.0 - uVignette * smoothstep(0.38, 1.02, length(q));
  c += (rnd(gl_FragCoord.xy + uSeed) - 0.5) * uGrain * (1.0 - 0.5 * l);
  gl_FragColor = vec4(c, 1.0);
}`;function V(e,t,{samples:n=0,depth:r=!1}={}){return new d(Math.max(1,e),Math.max(1,t),{type:u,magFilter:o,minFilter:o,depthBuffer:r,stencilBuffer:!1,samples:n})}function Ce(e,t,n){let i=new A;i.setAttribute(`position`,new y(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),i.setAttribute(`uv`,new y(new Float32Array([0,0,2,0,0,2]),2));let a=new O,o=new ne(-1,1,1,-1,0,1),s=new g(i);s.frustumCulled=!1,a.add(s);let c=(e,t,n={})=>new F({vertexShader:he,fragmentShader:e,uniforms:t,depthTest:!1,depthWrite:!1,blending:0,...n}),u={blur:c(ge,{tMap:{value:null},uStep:{value:new r}}),bright:c(_e,{tMap:{value:null},uTexel:{value:new r},uThreshold:{value:n.light.threshold},uKnee:{value:n.light.knee}}),down:c(ve,{tMap:{value:null},uTexel:{value:new r}}),up:c(ye,{tMap:{value:null},uTexel:{value:new r}},{blending:2,transparent:!0}),open:c(be,{tMain:{value:null},tFar:{value:null},uSun:{value:new r},uAspect:{value:1}}),radial:c(xe,{tMap:{value:null},uSun:{value:new r},uReach:{value:.8}}),final:c(Se,{tMain:{value:null},tBloom:{value:null},tShafts:{value:null},tNear:{value:null},uBloom:{value:n.light.bloom},uShafts:{value:0},uShaftColour:{value:new S(n.light.shaftColour)},uExposure:{value:n.grade.exposure},uContrast:{value:n.grade.contrast},uSaturation:{value:n.grade.saturation},uShadows:{value:new D(...n.grade.shadows)},uHighs:{value:new D(...n.grade.highs)},uFloor:{value:new D(...[1,3,5].map(e=>parseInt(n.grade.floor.slice(e,e+2),16)/255))},uVignette:{value:window.__stillRender?0:n.grade.vignette},uGrain:{value:window.__stillRender?0:n.grade.grain},uSeed:{value:0},uAspect:{value:1.6}})},d=(t,n,r=!0)=>{s.material=t,e.setRenderTarget(n),e.autoClear=r,e.render(a,o),e.autoClear=!0},p=null,m={w:1,h:1,dpr:1},h=new g(i,new F({uniforms:{tMap:{value:null},uSize:{value:new r(1,1)}},vertexShader:`void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`,fragmentShader:`uniform sampler2D tMap; uniform vec2 uSize; void main() { gl_FragColor = vec4(texture2D(tMap, gl_FragCoord.xy / uSize).rgb, 0.0); }`,depthTest:!1,depthWrite:!1}));h.frustumCulled=!1,h.renderOrder=-1e3;function _(){if(p){for(let e of[p.far,p.farB,p.main,p.near,p.nearB,p.nearS,p.openA,p.openB,...p.bloom])e.dispose();p=null}}function v(e,n,r){_(),m.w=Math.round(e*r),m.h=Math.round(n*r),m.dpr=r;let i=Math.round(m.w*t.farScale),a=Math.round(m.h*t.farScale),o=[];for(let e=0,n=m.w>>1,r=m.h>>1;e<t.bloomLevels;e++,n>>=1,r>>=1)o.push(V(n,r));p={far:V(i,a,{depth:!0,samples:t.farSamples}),farB:V(i,a),main:V(m.w,m.h,{depth:!0,samples:t.samples}),nearS:V(i,a,{depth:!0}),near:V(i,a),nearB:V(i,a),openA:V(m.w>>2,m.h>>2),openB:V(m.w>>2,m.h>>2),bloom:o},h.material.uniforms.tMap.value=p.far.texture,h.material.uniforms.uSize.value.set(m.w,m.h),u.final.uniforms.uAspect.value=e/n,u.open.uniforms.uAspect.value=e/n}function b(e,t,n,r){let i=u.blur.uniforms;i.tMap.value=e.texture,i.uStep.value.set(r/e.width,0),d(u.blur,t),i.tMap.value=t.texture,i.uStep.value.set(0,r/t.height),d(u.blur,n)}function x(r,i,a){if(!p)return;let o=m.h/900;if(e.setClearColor(0,0),i.layers.set(B.far),e.shadowMap.needsUpdate=!1,e.setRenderTarget(p.far),e.clear(),e.render(r,i),t.farBlur){let e=n.lens.farBlur*Math.max(o*t.farScale*2,.5);b(p.far,p.farB,p.far,e),b(p.far,p.farB,p.far,e*1.9)}if(i.layers.set(B.main),e.shadowMap.needsUpdate=!!a.shadows,e.setRenderTarget(p.main),e.clear(),e.render(r,i),t.near){i.layers.set(B.near),e.setRenderTarget(p.nearS),e.clear(),a.near&&e.render(r,i);let s=n.lens.nearBlur*Math.max(o*t.farScale*2,.5);b(p.nearS,p.nearB,p.near,s),b(p.near,p.nearB,p.near,s*1.8)}i.layers.set(B.main);let s=p.bloom;u.bright.uniforms.tMap.value=p.main.texture,u.bright.uniforms.uTexel.value.set(1/m.w,1/m.h),d(u.bright,s[0]);for(let e=1;e<s.length;e++)u.down.uniforms.tMap.value=s[e-1].texture,u.down.uniforms.uTexel.value.set(1/s[e-1].width,1/s[e-1].height),d(u.down,s[e]);for(let e=s.length-1;e>0;e--)u.up.uniforms.tMap.value=s[e].texture,u.up.uniforms.uTexel.value.set(.5/s[e].width,.5/s[e].height),d(u.up,s[e-1],!1);let c=0;t.shafts&&a.sun&&a.shafts>0&&(u.open.uniforms.tMain.value=p.main.texture,u.open.uniforms.tFar.value=p.far.texture,u.open.uniforms.uSun.value.copy(a.sun),d(u.open,p.openA),u.radial.uniforms.uSun.value.copy(a.sun),u.radial.uniforms.tMap.value=p.openA.texture,u.radial.uniforms.uReach.value=.72,d(u.radial,p.openB),u.radial.uniforms.tMap.value=p.openB.texture,u.radial.uniforms.uReach.value=.16,d(u.radial,p.openA),c=n.light.shafts*a.shafts);let l=u.final.uniforms;l.tMain.value=p.main.texture,l.tBloom.value=s[0].texture,l.tShafts.value=p.openA.texture,l.tNear.value=p.near.texture,l.uShafts.value=c,l.uSeed.value=a.seed??0,d(u.final,null)}let C={0:1,1:0,2:2};function w(t,n){let r=new l;if(t.traverse(e=>{let t=e.customDepthMaterial;if(!t||!e.castShadow)return;t.side=e.material.shadowSide??C[e.material.side],t.map=e.material.map,t.alphaTest=e.material.alphaTest;let n=e.isInstancedMesh?new f(e.geometry,t,1):new g(e.geometry,t);n.frustumCulled=!1,r.add(n)}),!r.children.length)return null;e.setRenderTarget(p.nearS),n.layers.set(B.main);let i=t.fog;t.fog=null;let a=e.compileAsync(r,n,t);return t.fog=i,a}function T(n,r){if(!p)return null;let i=[];for(let[a,o]of[[B.far,p.far],[B.main,p.main],...t.near?[[B.near,p.nearS]]:[]])r.layers.set(a),e.setRenderTarget(o),i.push(e.compileAsync(n,r));r.layers.set(B.main),i.push(w(n,r));for(let[t,n]of[[u.blur,p.farB],[u.bright,p.bloom[0]],[u.down,p.bloom[0]],[u.up,p.bloom[0]],[u.final,null]])s.material=t,e.setRenderTarget(n),i.push(e.compileAsync(a,o));return e.setRenderTarget(null),Promise.all(i)}function ee(){_();for(let e of Object.values(u))e.dispose();h.material.dispose(),i.dispose()}return{setSize:v,render:x,prepare:T,backdrop:h,dispose:ee,size:m,exposure:e=>u.final.uniforms.uExposure.value=e}}function H(e,t,n){let r=new Float32Array(e*t);for(let i=0;i<t;i++)for(let t=0;t<e;t++)r[i*e+t]=z(t,i,n);let i=e=>e*e*(3-2*e);return(n,a)=>{let o=(n*e%e+e)%e,s=(a*t%t+t)%t,c=Math.floor(o),l=Math.floor(s),u=i(o-c),d=i(s-l),f=(c+1)%e,p=(l+1)%t,m=r[l*e+c]+(r[l*e+f]-r[l*e+c])*u;return m+(r[p*e+c]+(r[p*e+f]-r[p*e+c])*u-m)*d}}function we(e,t,n){let r=new ae(e,t,n,oe,p);return r.wrapS=r.wrapT=M,r.magFilter=o,r.minFilter=m,r.generateMipmaps=!0,r.anisotropy=4,r.needsUpdate=!0,r}function Te(e,t,n,r){let i=new Float32Array(e*t),a=new Float32Array(e*t);for(let n=0;n<t;n++)for(let o=0;o<e;o++){let[s,c]=r(o/e,n/t);i[n*e+o]=s,a[n*e+o]=c}let o=new Uint8Array(e*t*4),s=new Uint8Array(e*t*4);for(let r=0;r<t;r++)for(let c=0;c<e;c++){let l=r*e+c,u=Math.max(0,Math.min(255,Math.round(a[l]*255)));o.set([u,u,u,255],l*4);let d=(i[r*e+(c+1)%e]-i[r*e+(c+e-1)%e])*n,f=(i[(r+1)%t*e+c]-i[(r+t-1)%t*e+c])*n,p=Math.hypot(d,f,1);s.set([Math.round(-d/p*127+128),Math.round(-f/p*127+128),Math.round(1/p*127+128),255],l*4)}return{map:we(o,e,t),normalMap:we(s,e,t)}}function Ee(e=256){let t=H(6,10,1),n=H(11,4,2),r=H(48,96,3),i=H(110,220,4),a=H(5,9,5),o=[];for(let e=0;e<22;e++)for(let t=0;t<7;t++)z(t,e,7)<.45||o.push({u:(t+z(t,e,8))/7,v:(e+.2+.6*z(t,e,9))/22,w:.03+.09*z(t,e,10),t:.0035+.004*z(t,e,11)});let s=e=>e-Math.round(e);return Te(e,e*2,3.4,(e,c)=>{let l=t(e,c)-.5,u=Math.abs(n(e+l*.16,c+l*.05)*2-1),d=r(e,c+l*.04),f=i(e,c),p=Math.min(u*2.2,1)*.62+d*.26+f*.12,m=.34+Math.min(u*2,1)*.2+(d-.5)*.18+(f-.5)*.1+(a(e,c)-.5)*.22;for(let t of o){let n=Math.abs(s(e-t.u))/t.w,r=Math.abs(s(c-t.v+l*.01))/t.t,i=n*n+r*r;if(i<1){let e=1-i;p+=e*.3,m+=Math.min(e*2.4,1)*.3}}return[p,m]})}function De(e=128){let t=H(6,40,21),n=H(12,90,22),r=H(64,64,23);return Te(e,e,1.6,(e,i)=>{let a=t(e,i+e*.15)*.55+n(e,i+e*.25)*.35+r(e,i)*.1;return[a,.46+(a-.5)*.75]})}var Oe=16,U=256;function ke(e,t){let n=new Float32Array(e*e);for(let r=0;r<e;r++)for(let i=0;i<e;i++)n[r*e+i]=z(i,r,t);return n}function Ae(e,t,n,r){let i=ke(t,n),a=Array(U);for(let e=0;e<U;e++){let n=e*t/U,r=n-Math.floor(n);a[e]=[Math.floor(n)%t,(Math.floor(n)+1)%t,r*r*(3-2*r)]}for(let n=0;n<U;n++){let[o,s,c]=a[n];for(let l=0;l<U;l++){let[u,d,f]=a[l],p=i[o*t+u]+(i[o*t+d]-i[o*t+u])*f,m=i[s*t+u]+(i[s*t+d]-i[s*t+u])*f;e[n*U+l]+=(p+(m-p)*c)*r}}}var je=null;function Me(){if(je)return je;let e=new Float32Array(U*U),t=new Float32Array(U*U);for(let t=0,n=.5;t<4;t++,n/=2)Ae(e,Oe<<t,61+t,n/.9375);Ae(t,Oe,67,1);let n=new Uint8Array(U*U*4);for(let r=0;r<U*U;r++)n[r*4]=Math.round(e[r]*255),n[r*4+1]=Math.round(t[r]*255),n[r*4+3]=255;let r=new ae(n,U,U,oe,p);return r.wrapS=r.wrapT=M,r.magFilter=o,r.minFilter=m,r.generateMipmaps=!0,r.anisotropy=4,r.needsUpdate=!0,je={value:r},je}var Ne=`
uniform sampler2D tNoise;
float gNoise(vec2 p) { return texture2D(tNoise, p / ${Oe}.0).g; }
float gFbm(vec2 p) { return texture2D(tNoise, p / ${Oe}.0).r; }
`,W=Math.PI*2,Pe=Math.PI/180,G=e=>Math.min(Math.max(e,0),1),K=(e,t)=>z(e,t,977);function Fe(e,t,n,r=M,i=M){let a=new ae(e,t,n,oe,p);return a.wrapS=r,a.wrapT=i,a.magFilter=o,a.minFilter=m,a.generateMipmaps=!0,a.anisotropy=4,a.needsUpdate=!0,a}var Ie=`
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
`,Le=`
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
`;function Re(){let e=H(5,5,31),t=H(23,23,32),n=H(97,41,33),r=H(128,128,34),{map:i}=Te(256,256,1,(i,a)=>{let o=.4+(e(i,a)-.5)*.34+(t(i,a)-.5)*.3+(n(i+a*.3,a)-.5)*.34+(r(i,a)-.5)*.12;return[o,o]});return i}function ze(e,t,n,r,i){let a=e=>({value:new S(e)}),o=new w({roughness:.96,metalness:0,transparent:i,depthWrite:!0});return o.onBeforeCompile=o=>{Object.assign(o.uniforms,{tGround:t,uDeep:a(e.ground.deep),uMidG:a(e.ground.mid),uLight:a(e.ground.light),uSoil:a(e.ground.soil),uPoolDim:a(e.ground.pool),uPoolHot:a(e.ground.hot),uPoolAt:n.at,uPoolOn:n.on,uLampOn:n.lamp,uSheen:a(e.ground.sheen),uMist:{value:I(e.ground.mist)},tNoise:Me(),...r.long}),o.vertexShader=o.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vGround;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vGround = (modelMatrix * vec4(transformed, 1.0)).xyz;`),o.fragmentShader=o.fragmentShader.replace(`#include <common>`,`#include <common>\nvarying vec3 vGround;\nuniform sampler2D tGround;\nuniform vec3 uDeep;\nuniform vec3 uMidG;\nuniform vec3 uLight;\nuniform vec3 uSoil;\nuniform vec3 uPoolDim;\nuniform vec3 uPoolHot;\nuniform vec3 uSheen;\nuniform vec3 uMist;\nfloat groundPaint;\nfloat groundSunk;\nfloat groundMist;\n${Ne}${Ie}${Le}`).replace(`#include <color_fragment>`,`{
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
}`),R(o),o.uniforms.uAirColour=r.air,o.uniforms.uAirSun=r.airSun},o.customProgramCacheKey=()=>i?`ground-near`:`ground-far`,o}function Be(e,t,n,r){let i=new g(new te(30,96).rotateX(-Math.PI/2),ze(e,t,n,r,!0));i.receiveShadow=!0,i.renderOrder=-2;let a=new k(520,520,130,130).rotateX(-Math.PI/2),o=a.attributes.position;for(let e=0;e<o.count;e++)o.setY(e,L(o.getX(e),o.getZ(e))-.02);a.computeVertexNormals();let s=new g(a,ze(e,t,n,r,!1));return s.layers.set(B.far),{near:i,far:s}}function Ve(){let e=new A,t=[-.5,0,0,.5,0,0,-.44,.36,0,.44,.36,0,-.3,.7,0,.3,.7,0,0,1,0],n=[];for(let e=0;e<7;e++)n.push(t[e*3]*.9,1,.45);return e.setAttribute(`position`,new y(new Float32Array(t),3)),e.setAttribute(`normal`,new y(new Float32Array(n),3)),e.setIndex([0,1,2,2,1,3,2,3,4,4,3,5,4,5,6]),e}function He(e,t,n){let r=e=>({value:new S(e)}),i=new w({roughness:.84,metalness:0,side:2});return i.onBeforeCompile=i=>{Object.assign(i.uniforms,me,{uBase:r(e.grass.base),uTip:r(e.grass.tip),uWarm:r(e.grass.warm),uSheen:r(e.ground.sheen),uPoolAt:t.at,uPoolOn:t.on,uLampOn:t.lamp,tNoise:Me(),...n.long}),i.vertexShader=i.vertexShader.replace(`#include <common>`,`#include <common>\n${se}${Ie}${Ne}${Le}\nattribute vec4 aBlade;\nattribute vec2 aHue;\nvarying float vUp;\nvarying vec2 vHue;\nvarying float vPool;\nvarying float vSunk;`).replace(`#include <begin_vertex>`,`float t = position.y;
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
totalEmissiveRadiance += uSheen * (1.0 - vSunk) * vUp * vUp * (0.3 + vHue.x) * 0.075;`),R(i),i.uniforms.uAirColour=n.air,i.uniforms.uAirSun=n.airSun},i.customProgramCacheKey=()=>`grass`,i}function Ue(e,t,n){for(let r of[0,-22,22,-42,42]){let i=Math.cos(r*Pe),a=Math.sin(r*Pe),o=e-n.D*a,s=t-n.D*i,c=-o*a-s*i,l=o*i-s*a;if(c>9&&c<62&&l>-n.left*c-.6&&l<n.right*c+.6)return!0}return!1}function We(e,t,n,r,i){let a=new f(Ve(),He(t,n,r),e),o=new Float32Array(e*4),s=new Float32Array(e*2),l=new b,u=i?{D:33.8,left:.19,right:.19}:{D:25.64,left:.6,right:.36},d=0;for(let t=0;d<e&&t<e*3;t++){let n=K(20,t)<.66,r=.55+K(21,t)**(n?.8:1.05)*(n?15:33),i=n?(K(22,t)-.5)*Math.PI*1.5:K(22,t)*W,c=Math.sin(i)*r*1.1,f=Math.cos(i)*r;if(!Ue(c,f,u))continue;let p=K(23,t)<.05?1.45:1,m=K(24,t)**1.6,h=(.75+K(25,t)*.5)*(1+G((r-12)/20)*.45),g=7+Math.floor(K(26,t)*9);for(let n=0;n<g&&d<e;n++,d++){let e=t*17+n,r=.03+K(27,e)*.16,i=K(28,e)*W,u=c+Math.cos(i)*r,g=f+Math.sin(i)*r,_=G((Math.hypot(u,g)-.4)/1.6),v=(.19+K(29,e)**1.5*.24)*h*p*(.35+.65*_)*(Math.hypot(u,g)<4?.7:1);l.position.set(u,-.015,g),l.rotation.set(0,-i+Math.PI/2+(K(30,e)-.5)*1.4,0),l.updateMatrix(),a.setMatrixAt(d,l.matrix),o.set([v,.022+K(31,e)*.022,.2+K(32,e)*.65,K(33,e)*W],d*4),s.set([G(m+(K(34,e)-.5)*.3),.7+K(35,e)*.55],d*2)}}return a.count=d,a.geometry.setAttribute(`aBlade`,new c(o,4)),a.geometry.setAttribute(`aHue`,new c(s,2)),a.receiveShadow=!0,a.frustumCulled=!1,a}function Ge(e=64){let t=new Uint8Array(e*e*4),n=[];for(let e=0;e<26;e++)n.push({x:.5+(K(120,e)-.5)*.5,lean:(K(121,e)-.5)*.55,tall:.45+K(122,e)*.53,wide:.014+K(123,e)*.016,l:.55+K(124,e)*.45});for(let r=0;r<e;r++)for(let i=0;i<e;i++){let a=(i+.5)/e,o=(r+.5)/e,s=0,c=.6;for(let e of n){if(o>e.tall)continue;let t=o/e.tall,n=e.x+e.lean*t*t,r=G((e.wide*(1-t*.85)-Math.abs(a-n))/.012+.5);r>s&&(s=r,c=e.l*(.45+.55*t))}let l=Math.round(G(c)*255);t.set([l,l,l,Math.round(s*255)],(r*e+i)*4)}return Fe(t,e,e,P,P)}function Ke(e,t,n,r,i){let a=i?{D:33.8,left:.19,right:.19}:{D:25.64,left:.6,right:.36},o=new h({map:n,alphaTest:.35,side:2});o.onBeforeCompile=e=>{e.vertexShader=e.vertexShader.replace(`#include <project_vertex>`,`vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
mvPosition.xy += position.xy * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
gl_Position = projectionMatrix * mvPosition;`),R(e),e.uniforms.uAirColour=r.air,e.uniforms.uAirSun=r.airSun},o.customProgramCacheKey=()=>`meadow`;let s=new k(1,1).translate(0,.5,0),c=new f(s,o,e),l=[`#102a30`,`#18373a`,`#224644`,`#2f5750`].map(I),u=I(`#54684f`),d=new b,p=0;for(let t=0;p<e&&t<e*9;t++){let e=9+K(130,t)**.85*35,n=K(131,t)*W,r=Math.sin(n)*e*1.2,i=Math.cos(n)*e-4;if(!Ue(r,i,a))continue;let o=Math.sin(r*.46+Math.sin(i*.31)*2.2)*Math.sin(i*.38+Math.sin(r*.17)*2.6);if(o+(K(137,t)-.5)*.7<-.05)continue;let s=.34+K(132,t)*.46+Math.max(o,0)*.22;d.position.set(r,L(r,i)-.04,i),d.scale.set(s*(1.1+K(133,t)*.6),s*(.55+K(134,t)*.35),1),d.updateMatrix(),c.setMatrixAt(p,d.matrix);let f=l[Math.floor(K(135,t)*l.length)].clone();K(136,t)<.07&&f.lerp(u,.7),c.setColorAt(p,f),p+=1}return c.count=p,c.frustumCulled=!1,c}function qe(){let e=new A;return e.setAttribute(`position`,new y(new Float32Array([0,-.5,0,-.34,-.12,.09,.34,-.12,.09,-.4,.26,.15,0,.14,.02,.4,.26,.15,-.16,.52,.2,0,.42,.12,.16,.52,.2]),3)),e.setIndex([0,2,4,0,4,1,1,4,3,2,5,4,3,4,6,4,7,6,4,5,8,4,8,7]),e.computeVertexNormals(),e}function Je(e,t,n={}){let r=new w({roughness:.7,metalness:0,side:2});return r.onBeforeCompile=e=>{Object.assign(e.uniforms,me,n),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>\n${se}\nattribute vec3 aTint;\nvarying vec3 vTint;\n${t.head??``}`).replace(`#include <beginnormal_vertex>`,t.normal??`#include <beginnormal_vertex>`).replace(`#include <begin_vertex>`,`${t.begin}\nvTint = aTint;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform vec3 uSunView;
uniform vec3 uSunColor;
varying vec3 vTint;`).replace(`#include <color_fragment>`,`diffuseColor.rgb = vTint;`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
totalEmissiveRadiance += vTint * uSunColor * (0.04 + 0.6 * pow(max(dot(normalize(-vViewPosition), uSunView), 0.0), 3.0));`),R(e)},r.customProgramCacheKey=()=>e,r}var Ye=(e,t)=>{let n=new S(e[Math.floor(K(60,t)*e.length)]);return n.lerp(new S(`#fff4ee`),K(61,t)*.22),n.multiplyScalar(.8+K(59,t)*.3)};function Xe(e,t,n,r){let i=new f(qe(),Je(`litter`,{begin:`vec3 transformed = vec3(position);`}),e),a=new Float32Array(e*3),o=new b;for(let s=0;s<e;s++){let e=.3+K(62,s)**.8*n*(K(63,s)<.86?1:2.4),c=K(64,s)*W;o.position.set(r+Math.cos(c)*e*1.15,.014+K(65,s)*.07*Math.min(e,1),Math.sin(c)*e*1.1+.4),o.rotation.set(-Math.PI/2+(K(66,s)-.5)*.8,0,K(67,s)*W,`YXZ`),o.scale.setScalar(.07+K(68,s)*.05),o.updateMatrix(),i.setMatrixAt(s,o.matrix),a.set(Ye(t,s).toArray(),s*3)}return i.geometry.setAttribute(`aTint`,new c(a,3)),i.receiveShadow=!0,i.frustumCulled=!1,i}var Ze={head:`attribute vec4 aDrift;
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
  aDrift.y + cos(uWindTime * 0.63 + aDrift.w * 31.0) * 0.26 + fallT * 0.6);`};function Qe(e,t,n){let r={value:Math.max(n.max[1],1.5)},i=qe(),a=new f(i,Je(`drift`,Ze,{uTop:r}),e),o=new Float32Array(e*4),l=new Float32Array(e*2),u=new Float32Array(e*3),d=Math.max((n.max[0]-n.min[0])/2,1)*.95,p=(n.max[0]+n.min[0])/2,m=new s;for(let n=0;n<e;n++)a.setMatrixAt(n,m),o.set([p+(K(70,n)-.5)*2*d,(K(71,n)-.5)*4.4+.6,.09+K(72,n)*.05,K(73,n)],n*4),l.set([(.35+K(74,n)*.25)/r.value,1.1+K(75,n)*2.4],n*2),u.set(Ye(t,n+5e3).toArray(),n*3);return i.setAttribute(`aDrift`,new c(o,4)),i.setAttribute(`aFall`,new c(l,2)),i.setAttribute(`aTint`,new c(u,3)),a.frustumCulled=!1,a}function $e(e=!1,t=64){let n=new Uint8Array(t*t*4),r=[],i=e?17:13;for(let t=0;t<i;t++){let n=K(80,t)*W,i=Math.sqrt(K(81,t))*.34;r.push({x:.5+Math.cos(n)*i,y:.5+Math.sin(n)*i*.86,r:e?.11+K(82,t)*.06:.1+K(82,t)*.07,turn:K(84,t)*W,l:.62+K(83,t)*.38})}for(let i=0;i<t;i++)for(let a=0;a<t;a++){let o=(a+.5)/t,s=(i+.5)/t,c=.62,l=0;for(let t of r){let n=o-t.x,r=s-t.y,i=Math.atan2(r,n)-t.turn,a;if(e){let e=Math.cos(i),o=Math.sin(i);a=Math.hypot(e*Math.hypot(n,r)/t.r,o*Math.hypot(n,r)/(t.r*.42))}else a=Math.hypot(n,r)/(t.r*(.52+.48*Math.abs(Math.cos(i*2.5))**.5));if(a<1.1){let n=Math.min(1,(1.1-a)/.22);n>l*.5&&(c=t.l*(e?1:.8+.2*Math.min(a,1))*(.92+(.5-s)*.3),!e&&a<.24&&(c*=.72)),l=Math.max(l,n)}}let u=Math.round(G(c)*255);n.set([u,u,u,Math.round(l*255)],(i*t+a)*4)}return Fe(n,t,t,P,P)}function et(e,t){let n=new h({map:e,alphaTest:.4,side:2});return n.onBeforeCompile=e=>{e.vertexShader=e.vertexShader.replace(`#include <project_vertex>`,`vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
mvPosition.xy += position.xy * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
gl_Position = projectionMatrix * mvPosition;`),R(e)},n.customProgramCacheKey=()=>t,n}function tt(e,t,n,r,i){let a=new l,o=new A;o.setAttribute(`position`,new y(i.wood.position,3)),o.setAttribute(`normal`,new y(i.wood.normal,3)),o.setIndex(new y(i.wood.index,1));let s=new h({color:I(`#0c161c`)});s.onBeforeCompile=e=>{R(e),e.uniforms.uAirColour=r.air,e.uniforms.uAirSun=r.airSun},s.customProgramCacheKey=()=>`far-wood`;let c=new g(o,s);a.add(c);let u=ce(e.rim).setY(0).normalize().negate(),d=de(new h({map:n.shade,color:I(`#07151d`),transparent:!0,opacity:.7,depthWrite:!1}),`far-shadow`),p=new k(1,1).rotateX(-Math.PI/2);for(let[e,t]of i.spots)for(let[n,r,i]of[[11,2.4,4.2],[3.4,2.2,0]]){let o=new g(p,d);o.position.set(e+u.x*i,L(e,t)+.05,t+u.z*i),o.scale.set(n,1,r),o.rotation.y=Math.atan2(-u.z,u.x),a.add(o)}let m=new b,_=new S;for(let[e,r]of[[i.leaf,et(n.leaf,`tuft-leaf`)],[i.bloom,et(n.bloom,`tuft-bloom`)]]){let n=e.at.length/4,i=new f(t,r,n);for(let t=0;t<n;t++)m.position.fromArray(e.at,t*4),m.scale.setScalar(e.at[t*4+3]),m.updateMatrix(),i.setMatrixAt(t,m.matrix),i.setColorAt(t,_.fromArray(e.colour,t*3));a.add(i)}return a.traverse(e=>{e.frustumCulled=!1,e.layers.set(B.far)}),a}function nt(e=64){let t=new Uint8Array(e*e*4);for(let n=0;n<e;n++)for(let r=0;r<e;r++){let i=Math.hypot((r+.5)/e-.5,(n+.5)/e-.5)*2;t.set([255,255,255,Math.round((1-G((i-.2)/.8))**1.4*255)],(n*e+r)*4)}return Fe(t,e,e,P,P)}function rt(e=512,t=128){let n=H(61,17,41),r=H(7,5,42),i=new Uint8Array(e*t*4);for(let a=0;a<e;a++){let o=a/e,s=.56+Math.sin(o*W*1.5+.7)*.2+Math.sin(o*W*3.7+2)*.09+(r(o,.3)-.5)*.14,c=.3+Math.sin(o*W*2.2+4)*.13+Math.sin(o*W*5.1)*.05;for(let r=0;r<t;r++){let l=(r+.5)/t,u=.25+G(l<c?1-(c-l)*5:1-(s-l)*4.5)*.55+(n(o,l)-.5)*.22,d=Math.round(G(u)*255);i.set([d,d,d,l<s?255:0],(r*e+a)*4)}}return Fe(i,e,t,N,P)}function it(e,t){let n=new l,r=[{r:232,bottom:-8,height:19,colours:e.hills.far,map:t.hills,repeat:5,shift:-.21,order:-400},{r:190,bottom:-8,height:14,colours:e.hills.near,map:t.hillsNear,repeat:6,shift:-.59,order:-399}];for(let e of r){let t=new T(e.r,e.r,e.height,160,1,!0).translate(0,e.height/2+e.bottom,0),r=new g(t,new F({side:1,uniforms:{tHills:e.map,uLow:{value:I(e.colours[0])},uHigh:{value:I(e.colours[1])},uRepeat:{value:e.repeat},uShift:{value:e.shift}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`uniform sampler2D tHills; uniform vec3 uLow; uniform vec3 uHigh; uniform float uRepeat; uniform float uShift; varying vec2 vUv;
void main() {
  vec4 t = texture2D(tHills, vec2(vUv.x * uRepeat + uShift, vUv.y));
  if (t.a < 0.5) discard;
  gl_FragColor = vec4(mix(uLow, uHigh, smoothstep(0.22, 0.78, t.r)), 1.0);
}`}));r.renderOrder=e.order,r.frustumCulled=!1,r.layers.set(B.far),n.add(r)}return n}function at(e){let{W:t,H:n,axisX:r,horizonPx:i,f:a}=e,o=9.2/a,s=[],c=[],l=[],u=I(`#0b1c21`),d=I(`#1d4143`),f=I(`#56492a`);[{from:-.02,to:.13,warm:!0,n:90},{from:.865,to:1.02,warm:!1,n:90}].forEach((e,a)=>{for(let p=0;p<e.n;p++){let m=K(140+a,p),h=(e.from+(e.to-e.from)*m)*t,g=a===0?1-m:m,_=(36+K(142,a*500+p)*80)*(.35+g*.85),v=n+26+K(143,a*500+p)*30,y=(K(144,a*500+p)-.5)*_*.75,b=3.2+K(145,a*500+p)*4.4,x=-9.2-K(146,a*500+p)*.6,S=s.length/3,C=(e.warm&&K(147,p)<.4?f:d).clone().multiplyScalar(.7+K(148,a*500+p)*.6);[0,.4,.75,1].forEach(e=>{let t=h+y*e*e,n=v-_*e,a=b/2*(1-e*e*.95);for(let l of[-1,1]){s.push((t+l*a-r)*o,(i-n)*o,x);let d=u.clone().lerp(C,e);c.push(d.r,d.g,d.b,e)}});for(let e=0;e<3;e++){let t=S+e*2;l.push(t,t+1,t+2,t+1,t+3,t+2)}}});let p=new A;p.setAttribute(`position`,new y(new Float32Array(s),3)),p.setAttribute(`aShade`,new y(new Float32Array(c),4)),p.setIndex(l);let m=new g(p,new F({side:2,uniforms:{uWindTime:me.uWindTime,uWind:me.uWind},vertexShader:`attribute vec4 aShade; uniform float uWindTime; uniform float uWind; varying vec3 vColour;
void main() {
  vColour = aShade.rgb;
  vec3 p = position;
  p.x += sin(uWindTime * 1.5 + position.x * 4.0 + position.z * 9.0) * 0.016 * aShade.a * aShade.a * uWind;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`,fragmentShader:`varying vec3 vColour; void main() { gl_FragColor = vec4(vColour, 1.0); }`}));return m.frustumCulled=!1,m.layers.set(B.near),m}function ot({quality:t,look:n,phone:i,art:a={},onPlanted:o=null}){let s=new l,u=new l;u.matrixAutoUpdate=!1;let d=a.ground?null:Re(),p=a.hills&&a.hillsNear?null:rt(),m={ground:{value:a.ground??d},hills:{value:a.hills??p},hillsNear:{value:a.hillsNear??p}},h=[d,p].filter(Boolean),g={at:{value:new r(-2.3,2.9)},on:{value:1},lamp:{value:0}},_={long:{uSunDir:{value:ce(n.rim)},uCrownAt:{value:new D(0,3,0)},uCrownSize:{value:new D(2,1.4,1.6)},uTreeOn:{value:0}},air:{value:I(n.ground.air)},airSun:{value:I(n.ground.airSun)}},{near:v,far:y}=Be(n,m.ground,g,_),x=We(t.grass,n,g,_,i),S=x.count;s.add(v,y,x,it(n,m));let C={bloom:$e(!1),leaf:$e(!0),shade:nt()},w=Ge();h.push(C.bloom,C.leaf,C.shade,w);let T=Ke(i?520:1700,n,w,_,i);s.add(T);let ee=new k(1,1),E=null,te=null,O=null,A=null,ne=``,j=e=>{e.traverse(e=>{e.geometry!==ee&&e.geometry?.dispose?.(),e.material?.dispose?.()})};function M(e){if(e.narrow!==te){let t=!!e.narrow;te=e.narrow;let r=fe(t).then(e=>{O===r&&(E&&(s.remove(E),j(E)),E=tt(n,ee,C,_,e),s.add(E),O=null,o?.())});O=r,r.catch(e=>{console.warn(`the far orchard did not grow`,e),O===r&&(O=null)})}let r=t.near&&e.stage?[e.W,e.H,Math.round(e.axisX),Math.round(e.horizonPx),Math.round(e.f)].join():``;r!==ne&&(A&&(u.remove(A),j(A)),A=r?at(e):null,A&&u.add(A),ne=r)}let N=null,P=``;function F(){for(let e of N??[])s.remove(e),j(e);N=null}function re(n,r,i){let a=Math.max(r.max[1],.4);_.long.uCrownAt.value.set((r.min[0]+r.max[0])/2,a*.7,0);let o=Math.max((r.max[0]-r.min[0])/2,.3);_.long.uCrownSize.value.set(o*.92,a*.31,o*.75),_.long.uTreeOn.value=1;let c=n.flowers.map(t=>e[n.woods[t.wood].blossom]);c.length||c.push(e[n.woods[0]?.blossom??0]);let l=`${[...new Set(c)].join()}|${Math.round(r.max[1]*2)}|${Math.round((r.max[0]-r.min[0])*2)}|${Math.round(i*2)}`;if(l===P)return;P=l,F();let u=Math.max((r.max[0]-r.min[0])/2,.8)*.95,d=Math.min(n.flowers.length/120,1);N=[Xe(Math.max(24,Math.round(t.litter*d)),c,u,i),Qe(Math.max(8,Math.round(t.drift*d)),c,r)],s.add(...N)}function ie(){_.long.uTreeOn.value=0,P=``,F()}function ae(e,t,n=null,r=!1){let i=2.9;n?g.at.value.set(n[0],n[1]):g.at.value.set(-2.3*Math.cos(e)+i*Math.sin(e),2.3*Math.sin(e)+i*Math.cos(e)),g.on.value=t,g.lamp.value=+!!r}function oe(e){x.count=Math.round(S*e),T.count=Math.round(T.instanceMatrix.count*e)}function se(){F(),j(s),j(u),h.forEach(e=>e.dispose()),ee.dispose()}function le(e){let t=e.length*11*8,n=new f(Ve(),x.material,t),r=new Float32Array(t*4),i=new Float32Array(t*2),a=new b,o=0;return e.forEach(([e,t,s],c)=>{for(let l=0;l<11;l++){let u=l<8,d=e+(u?(l+K(60,c*20+l))/8-.5:K(60,c*20+l)-.5)*s,f=t+(u?.24+K(61,c*20+l)*.42:-.22-K(61,c*20+l)*.3),p=K(62,c*20+l)**1.4;for(let e=0;e<8;e++,o++){let t=c*200+l*11+e,s=.02+K(63,t)*.12,m=K(64,t)*W,h=d+Math.cos(m)*s,g=f+Math.sin(m)*s*.6;a.position.set(h,L(h,g)-.015,g),a.rotation.set(0,-m+Math.PI/2+(K(65,t)-.5)*1.4,0),a.updateMatrix(),n.setMatrixAt(o,a.matrix),r.set([.09+K(66,t)**1.6*(u?.17:.25),.018+K(67,t)*.018,.2+K(68,t)*.6,K(69,t)*W],o*4),i.set([G(p+(K(70,t)-.5)*.3),.75+K(71,t)*.5],o*2)}}}),n.geometry.setAttribute(`aBlade`,new c(r,4)),n.geometry.setAttribute(`aHue`,new c(i,2)),n.receiveShadow=!0,n.frustumCulled=!1,n}return{group:s,close:u,setTree:re,clearTree:ie,boots:le,setLens:M,setPool:ae,thin:oe,dispose:se,get planted(){return!O}}}var st={far:14.8,x:3.34,width:2.7,depth:1.05,height:1,tilt:.23};function ct(){let e=H(5,3,51),t=H(3,26,52),n=H(40,90,53),r=H(4,4,54),i=[[.23,.31,.035],[.71,.74,.026]];return Te(512,128,2.4,(a,o)=>{let s=(e(a,o)-.5)*.18;for(let[e,t,n]of i){let r=Math.hypot((a-e)*4,o-t)/(n*4);r<3&&(s+=Math.exp(-r*r)*.16*Math.sign(o-t||1))}let c=Math.abs(t(a,o+s)*2-1),l=n(a,o+s*.5),u=.62+Math.min(c*1.6,1)*.28+(l-.5)*.2+(r(a,o)-.5)*.22;for(let[e,t,n]of i){let r=Math.hypot((a-e)*4,o-t)/n;r<1.6&&(u*=.45+.55*Math.min(Math.max(r-.6,0),1))}return[Math.min(c*1.4,1)*.7+l*.3,u]})}function lt(e,t,n=.35,r=1){let i=[],a=[],o=[],s=0,c=new D(0,1,0);e.forEach((l,u)=>{let d=e[Math.max(u-1,0)],f=e[Math.min(u+1,e.length-1)].clone().sub(d).normalize(),p=new D().crossVectors(f,c).normalize(),m=new D().crossVectors(p,f).normalize(),h=Math.sin(u*.23+r*3)*n,g=p.clone().multiplyScalar(Math.cos(h)).addScaledVector(m,Math.sin(h));u&&(s+=l.distanceTo(e[u-1]));let _=t/2*(.8+.35*z(u>>2,r,61));for(let e of[-1,0,1]){let n=l.clone().addScaledVector(g,e*_).addScaledVector(m,e?0:t*.12);i.push(n.x,n.y,n.z),a.push(s/.11,(e+1)/2)}if(u){let e=(u-1)*3;for(let t of[0,1])o.push(e+t,e+3+t,e+t+1,e+t+1,e+3+t,e+4+t)}});let l=new A;return l.setAttribute(`position`,new y(new Float32Array(i),3)),l.setAttribute(`uv`,new y(new Float32Array(a),2)),l.setIndex(o),l.computeVertexNormals(),l}function ut(e){return new F({transparent:!0,depthWrite:!1,uniforms:{uStrength:{value:e},uOn:{value:1}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`uniform float uStrength; uniform float uOn; varying vec2 vUv; void main() { vec2 q = (vUv - 0.5) * 2.0; float a = 1.0 - smoothstep(0.25, 1.0, length(q)); gl_FragColor = vec4(0.012, 0.01, 0.014, a * uStrength * (0.55 + 0.45 * uOn)); }`})}var dt=`
varying vec3 vN;
varying vec3 vV;
varying float vY;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = -mv.xyz;
  vY = position.y;
  gl_Position = projectionMatrix * mv;
}`,ft=`
uniform vec3 uColour;
uniform float uOn;
varying vec3 vN;
varying vec3 vV;
varying float vY;
void main() {
  float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
  float warm = exp(-pow((vY - 0.235) / 0.085, 2.0));
  float streak = smoothstep(0.55, 0.95, dot(normalize(vN), normalize(vec3(-0.6, 0.2, 0.75))));
  vec3 c = uColour * (rim * 0.55 + warm * 0.5 + 0.05) * uOn + vec3(0.16, 0.28, 0.36) * (rim * 0.25 + streak * 0.12);
  gl_FragColor = vec4(c, 1.0);
}`,pt=`
uniform vec3 uColour;
uniform float uOn;
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float a = exp(-d * d * 9.0) * 0.34 + exp(-d * d * 2.6) * 0.07;
  gl_FragColor = vec4(uColour * a * uOn * (1.0 - smoothstep(0.8, 1.0, d)), 1.0);
}`,q=(e,t=28)=>new i(e.map(([e,t])=>new r(e,t)),t);function mt(){let e=new C;return e.moveTo(-.128,-.012),e.bezierCurveTo(-.13,.024,-.1,.033,-.045,.028),e.bezierCurveTo(.03,.02,.085,.032,.118,.022),e.bezierCurveTo(.136,.015,.135,-.014,.116,-.021),e.bezierCurveTo(.064,-.034,.002,-.014,-.062,-.024),e.bezierCurveTo(-.1,-.031,-.126,-.027,-.128,-.012),new a(e,{depth:.026,bevelEnabled:!0,bevelThickness:.009,bevelSize:.007,bevelSegments:3,curveSegments:14}).rotateX(-Math.PI/2)}function ht(e,t=1){let n=new l,r=new w({color:new S(e.table.brass),metalness:.85,roughness:.36,fog:!1}),i={value:1},a=(e,t,r=0)=>{let i=new g(e,t);return i.position.y=r,n.add(i),i};a(q([[0,-.052],[.156,-.052],[.162,.022],[.132,.048],[.138,.074],[.112,.092],[0,.092]]),r),a(q([[.15,.47],[.158,.49],[.094,.552],[.046,.574],[.05,.61],[.022,.632],[0,.638]]),r),a(q([[0,.47],[.15,.47]]),r);for(let e of[.093,.468])a(new v(.134,.011,8,36).rotateX(Math.PI/2),r,e);for(let e=0;e<4;e++){let t=Math.PI/4+e*Math.PI/2,n=a(new T(.0075,.0075,.385,8),r,.28);n.position.x=Math.sin(t)*.134,n.position.z=Math.cos(t)*.134}a(new v(.066,.0085,8,32),r,.69),a(new T(.036,.046,.05,20),r,.115),a(new T(.004,.004,.045,6),new h({color:new S(`#1a0f0a`),fog:!1}),.16);let o=a(q([[0,0],[.019,.012],[.029,.036],[.024,.068],[.012,.1],[0,.132]],16),new h({color:new S(e.table.flame).multiplyScalar(7),fog:!1}),.168),s=a(q([[0,-.006],[.036,.02],[.044,.05],[.03,.095],[0,.16]],16),new h({color:new S(`#ff9a36`).multiplyScalar(1.5),transparent:!0,opacity:.45,blending:2,depthWrite:!1,fog:!1}),.162),c=a(q([[.108,.095],[.126,.18],[.131,.27],[.121,.38],[.106,.462]],40),new F({vertexShader:dt,fragmentShader:ft,uniforms:{uColour:{value:new S(e.lamp.colour)},uOn:i},transparent:!0,depthWrite:!1,blending:2,side:2}));c.renderOrder=4;let u=a(new k(1.15,1.15),new F({vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:pt,uniforms:{uColour:{value:new S(e.key.colour)},uOn:i},transparent:!0,depthTest:!1,depthWrite:!1,blending:2}),.24);u.renderOrder=20;let d=new re(e.lamp.colour,e.lamp.intensity*t,e.lamp.range,2);d.position.set(.05,.29,.12),d.layers.enableAll(),n.add(d);function f(n,r){let a=1+.05*Math.sin(n*11.3)*Math.sin(n*7.1+1)+.022*Math.sin(n*23.7+2);i.value=r*a,d.intensity=e.lamp.intensity*t*r*a,o.visible=s.visible=r>.02,o.scale.set(1-(a-1)*.5,.55+.45*r+(a-1)*1.6,1-(a-1)*.5),o.rotation.z=Math.sin(n*5.3)*.045*(a-.95)*10,s.scale.copy(o.scale),s.rotation.z=o.rotation.z}return{group:n,tick:f}}function gt(e=t){let n=new l,r=ht(e,2.4);r.group.scale.setScalar(2.4),r.group.position.y=.12,n.add(r.group);let i=r.group.children.find(e=>e.isLight);i.distance=8;let a=new g(new k(1.1,.9).rotateX(-Math.PI/2),ut(.66));return a.position.y=.015,a.renderOrder=2,n.add(a),{group:n,tick:r.tick,dispose(){n.traverse(e=>{e.geometry?.dispose?.(),e.material?.dispose?.()})}}}function _t(e=t){let n=new l;n.matrixAutoUpdate=!1;let r=ct(),i=De(128),a={plank:new w({color:new S(e.table.plank).multiplyScalar(1.12),map:r.map,normalMap:r.normalMap,roughness:.58,metalness:0,fog:!1}),under:new w({color:new S(e.table.deep).multiplyScalar(2.6),map:r.map,roughness:.8,fog:!1}),raffia:new w({color:new S(e.table.raffia),map:i.map,normalMap:i.normalMap,roughness:.6,side:2,fog:!1}),haft:new w({color:new S(`#8a4f2c`),map:r.map,roughness:.36,fog:!1}),steel:new w({color:new S(`#c8c4b8`),metalness:.9,roughness:.3,fog:!1}),brass:new w({color:new S(e.table.brass),metalness:.85,roughness:.36,fog:!1})},o=null,s=null,c=[];function u(){n.clear(),o=null;for(let e of c)e.geometry?.dispose?.(),e.material&&!Object.values(a).includes(e.material)&&e.material.dispose();c=[]}function d(t){if(t===s||(s=t,u(),s))return;let r=st,i=(e,t,n,r,i,a)=>{let o=new g(t,n);return o.position.set(r,i,a),e.add(o),c.push(o),o},d=new l;d.position.set(r.x,-2.44,-r.far),n.add(d);let f=new l;f.position.y=r.height,f.rotation.x=r.tilt,d.add(f);let p=r.depth/3;for(let e=0;e<3;e++){let t=new E(r.width+(z(e,3,71)-.5)*.09,.1,p-.014,24,1,2),n=t.attributes.position,o=t.attributes.uv;for(let t=0;t<n.count;t++){let r=n.getX(t),i=n.getY(t),a=n.getZ(t);n.setXYZ(t,r,i+Math.sin(r*7+e*2.1)*.003,a+Math.sin(r*5.3+e)*.004),o.setXY(t,r/1.9+e*.37,(Math.abs(i)>.045?a:i)/.42+e*.21)}t.computeVertexNormals(),i(f,t,a.plank,(z(e,5,71)-.5)*.04,-.05,-r.depth/2+p*(e+.5))}let m=Math.sin(r.tilt);for(let e of[r.depth/2-.13,-r.depth/2+.13]){let t=r.height-e*m-.08;for(let n of[-r.width/2+.17,r.width/2-.17])i(d,new E(.12,t,.12),a.under,n,t/2,e);i(d,new E(r.width-.34,.12,.05),a.under,0,t-.08,e)}i(d,new E(r.width-.34,.06,.07),a.under,0,.26,-r.depth/2+.13);let h=(e,t,n,r,a,o,s,c=0)=>{let l=i(e,new k(a,o).rotateX(-Math.PI/2),ut(s),t,n,r);return l.rotation.y=c,l.renderOrder=2,l};h(d,.18,.012,.05,r.width*1.35,r.depth*2.2,.62);for(let e of[-r.width/2+.17,r.width/2-.17])for(let t of[r.depth/2-.13,-r.depth/2+.13])h(d,e,.02,t,.42,.36,.75);let _={x:-.85,z:.06,r:.2};h(f,_.x+.08,.002,_.z,_.r*3.2,_.r*2.6,.5);for(let e=0;e<6;e++){let t=[],n=_.r*(1-e*.055+(z(e,8,73)-.5)*.08);for(let r=0;r<=44;r++){let i=r/44*Math.PI*2+e*1.3,a=1+.05*Math.sin(i*3+e);t.push(new D(_.x+Math.cos(i)*n*a,.014+e*.016+.006*Math.sin(i*2+e*2),_.z+Math.sin(i)*n*a*.86))}i(f,lt(t,_.r*.22,.55,e+2),a.raffia,0,0,0)}i(f,lt(new x([new D(_.x+_.r*.7,.07,_.z+_.r*.5),new D(_.x+_.r*1.5,.02,_.z+_.r*1.1),new D(_.x+_.r*1.6,.012,_.z+_.r*2.2),new D(_.x+_.r*1.7,-.24,r.depth/2+.02),new D(_.x+_.r*1.55,-.46,r.depth/2+.03)]).getPoints(40),_.r*.2,.8,11),a.raffia,0,0,0);let v=new l;v.position.set(-.14,.004,.16),v.rotation.y=-.35,v.scale.setScalar(2.1),f.add(v),h(f,-.1,.002,.18,.7,.24,.5,-.35),i(v,mt(),a.haft,0,.011,0);for(let[e,t]of[[-.108,.03],[.108,.02]])i(v,new T(.031,.031,t,20).rotateZ(Math.PI/2),a.brass,e,.029,e<0?.002:-.001).scale.set(1,.72,1.02);for(let e of[-.042,.052])i(v,new T(.0066,.0066,.006,12),a.brass,e,.055,.001);i(v,new E(.178,.012,.008),a.steel,.006,.047,-.026).rotation.y=.045,i(v,new E(.03,.012,.007),a.steel,.104,.047,-.026).rotation.y=-.5,o=new re(e.lamp.colour,6.5,6.5,2),o.position.set(r.x-1.8,-.23999999999999977,-r.far+1.3),o.layers.enableAll(),n.add(o)}return d(!1),{group:n,setLayout:d,tick(e,t=1){o&&(o.intensity=6.5*t)},dispose(){u();for(let e of Object.values(a))e.dispose();[r.map,r.normalMap,i.map,i.normalMap].forEach(e=>e.dispose())}}}function vt(e=t,{width:n=2.3,depth:r=.95,height:i=.9,lanternAt:a=.66}={}){let o=new l,s=ct(),c=De(128),u=new w({color:new S(e.table.plank).multiplyScalar(1.05),map:s.map,normalMap:s.normalMap,roughness:.6,fog:!1}),d=new w({color:new S(e.table.deep).multiplyScalar(1.9),map:s.map,roughness:.82,fog:!1}),f=new w({color:new S(e.table.raffia),map:c.map,normalMap:c.normalMap,roughness:.6,side:2,fog:!1}),p=[],m=(e,t,n,r,i)=>{let a=new g(e,t);return a.position.set(n,r,i),a.castShadow=!0,a.receiveShadow=!0,o.add(a),p.push(e),a},h=r/3;for(let e=0;e<3;e++){let t=new E(n+(z(e,3,91)-.5)*.06,.09,h-.012,20,1,2),a=t.attributes.uv,o=t.attributes.position;for(let t=0;t<o.count;t++)a.setXY(t,o.getX(t)/1.9+e*.37,(Math.abs(o.getY(t))>.04?o.getZ(t):o.getY(t))/.42+e*.21);m(t,u,(z(e,5,91)-.5)*.04,i-.045,-r/2+h*(e+.5))}for(let e of[r/2-.12,-r/2+.12])m(new E(n-.34,.11,.05),d,0,i-.15,e);for(let e of[-n/2+.17,n/2-.17])for(let t of[r/2-.13,-r/2+.13])m(new E(.1,i-.09,.1),d,e,(i-.09)/2,t);let _=ht(e);_.group.scale.setScalar(.84),_.group.position.set(a,i+.044,-.08),o.add(_.group),_.group.traverse(e=>e.isMesh&&p.push(e.geometry));let v=_.group.children.find(e=>e.isLight);for(let e=0;e<5;e++){let t=[],r=.15*(1-e*.06);for(let a=0;a<=40;a++){let o=a/40*Math.PI*2+e*1.3;t.push(new D(-n/2+.34+Math.cos(o)*r,i+.012+e*.012,.08+Math.sin(o)*r*.8))}m(lt(t,.03,.55,e+2),f,0,0,0).castShadow=!1}return{group:o,light:v,tick:_.tick,dispose(){p.forEach(e=>e.dispose?.()),[u,d,f].forEach(e=>e.dispose()),[s.map,s.normalMap,c.map,c.normalMap].forEach(e=>e.dispose())}}}var yt=`/budwood/assets/carry-form-Cd-QZweI.webp`,bt=`/budwood/assets/carry-nyYvPTIp.webp`,xt=`/budwood/assets/cut-form-DF1FBQVF.webp`,St=`/budwood/assets/cut-u0FaHOxl.webp`,Ct=`/budwood/assets/lift-form-BOsOeSg3.webp`,wt=`/budwood/assets/lift-Cq_P3ZRv.webp`,Tt=`/budwood/assets/read-form-Df8gpF7j.webp`,Et=`/budwood/assets/read-CsA99h85.webp`,Dt=`/budwood/assets/tie-form-C0_XaECC.webp`,Ot=`/budwood/assets/tie-BE-DM6wo.webp`,kt={upright:580,deepest:130,poses:{read:{w:292,h:524,foot:[143,516],stance:211,lantern:null},cut:{w:312,h:594,foot:[152,586],stance:206,lantern:null},carry:{w:320,h:584,foot:[145,578],stance:232,lantern:[58,439]},tie:{w:344,h:480,foot:[163,473],stance:248,lantern:null},lift:{w:320,h:642,foot:[186,635],stance:208,lantern:[82,122]}}},At=Object.assign({"../assets/keeper/carry-form.webp":yt,"../assets/keeper/carry.webp":bt,"../assets/keeper/cut-form.webp":xt,"../assets/keeper/cut.webp":St,"../assets/keeper/lift-form.webp":Ct,"../assets/keeper/lift.webp":wt,"../assets/keeper/read-form.webp":Tt,"../assets/keeper/read.webp":Et,"../assets/keeper/tie-form.webp":Dt,"../assets/keeper/tie.webp":Ot}),jt=kt.poses,Mt=kt.upright,Nt=kt.deepest,Pt=e=>At[`../assets/keeper/${e}.webp`],Ft=e=>At[`../assets/keeper/${e}-form.webp`],J=2.3/Mt,It=.9,Lt=.2,Rt=.3,zt=`
#include <displacementmap_vertex>
{
  float breath = sin(uTime * 1.55) * uAlive;
  float chest = smoothstep(0.12, 0.45, uv.y) * (1.0 - smoothstep(0.72, 0.98, uv.y));
  transformed.y += breath * 0.008 * smoothstep(0.1, 0.6, uv.y);
  transformed.x *= 1.0 + breath * 0.007 * chest;
  transformed.z += breath * 0.014 * chest;
  // the lantern swings a little under the hand
  vec2 q = (uv - uLamp) * uSize;
  float held = uHeld * (1.0 - smoothstep(28.0, 54.0, length(q * vec2(1.0, 0.82))));
  float a = sin(uTime * 1.9) * 0.075 * uAlive;
  vec2 hung = q - vec2(0.0, 54.0);
  transformed.xy += (vec2(cos(a) * hung.x - sin(a) * hung.y, sin(a) * hung.x + cos(a) * hung.y) - hung) * held * uPx;
}
vTan = normalize(normalMatrix * vec3(1.0, 0.0, 0.0));
vBit = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));
vFace = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));`,Bt=`
vec3 art = diffuseColor.rgb;
vec3 painted = art * mix(vec3(0.46, 0.55, 0.66), vec3(1.0), smoothstep(0.0, 0.22, vMapUv.y));
painted *= mix(vec3(1.0), vec3(0.84, 0.93, 1.07), smoothstep(0.5, 1.0, vMapUv.y) * 0.55);
vec3 more = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * 0.5;
more = more / (1.0 + more / (art * 0.62 + 0.0001));
vec3 colour = painted * 0.8 * uGain + more;
float atLamp = uHeld * (1.0 - smoothstep(0.45, 1.0, length((vMapUv - uLamp) * uSize) / 34.0));
float flame = smoothstep(0.5, 0.85, art.r) * smoothstep(0.24, 0.62, art.g) * (1.0 - smoothstep(0.4, 0.8, art.b));
colour += art * atLamp * flame * 3.4 * uFlicker;
colour += vec3(1.0, 0.56, 0.2) * atLamp * atLamp * art * 0.5 * uFlicker;
float low = min(colour.r, min(colour.g, colour.b));
vec3 outgoingLight = colour + ((low < 0.04 ? sqrt(low / 6.25) : low + 0.04) - low);`;function Vt(e,t,r){let i=new n({map:e,displacementMap:t,displacementScale:Nt*J*It,transparent:!0,alphaTest:.08});return i.shadowSide=2,i.onBeforeCompile=e=>{Object.assign(e.uniforms,r,{uForm:{value:t}}),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
uniform float uTime;
uniform float uAlive;
uniform float uHeld;
uniform float uPx;
uniform vec2 uLamp;
uniform vec2 uSize;
varying vec3 vTan;
varying vec3 vBit;
varying vec3 vFace;`).replace(`#include <displacementmap_vertex>`,zt),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform sampler2D uForm;
uniform float uGain;
uniform float uHeld;
uniform float uFlicker;
uniform vec2 uLamp;
uniform vec2 uSize;
varying vec3 vTan;
varying vec3 vBit;
varying vec3 vFace;`).replace(`#include <normal_fragment_maps>`,`{
  vec2 lean = texture2D(uForm, vMapUv).gb * 2.0 - 1.0;
  normal = normalize(vTan * lean.x + vBit * lean.y + vFace * sqrt(max(1.0 - dot(lean, lean), 0.05)));
}`).replace(`vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;`,Bt),R(e)},i.customProgramCacheKey=()=>`keeper`,i}var Ht=`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,Ut=`
uniform float uOpacity;
varying vec2 vUv;
void main() {
  float d = length((vUv - 0.5) * 2.0);
  gl_FragColor = vec4(0.0015, 0.0045, 0.008, (1.0 - smoothstep(0.1, 1.0, d)) * 0.84 * uOpacity);
}`,Wt=`
uniform float uOpacity;
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float a = (exp(-d * d * 20.0) * 0.34 + exp(-d * d * 3.4) * 0.085) * (1.0 - smoothstep(0.75, 1.0, d));
  gl_FragColor = vec4(vec3(1.0, 0.46, 0.13) * a * uOpacity, 1.0);
}`;function Gt(){let e=new l,t=new ee,n=[],i={},a=[],o=(e,r)=>{let i;return a.push(new Promise(n=>i=t.load(e,n,void 0,n))),i.colorSpace=r,i.anisotropy=4,n.push(i),i};for(let[t,a]of Object.entries(jt)){let s=a.w*J,c=a.h*J,u=o(Pt(t),j),d=o(Ft(t),``),f=a.lantern?[a.lantern[0]/a.w,1-a.lantern[1]/a.h]:[-9,-9],p={uTime:{value:0},uAlive:{value:0},uHeld:{value:+!!a.lantern},uPx:{value:J},uLamp:{value:new r(...f)},uSize:{value:new r(a.w,a.h)},uGain:{value:1},uFlicker:{value:1}},m=Vt(u,d,p),h=new k(s,c,56,104).translate((a.w/2-a.foot[0])*J,(a.foot[1]-a.h/2)*J,0),_=new g(h,m);_.castShadow=!0,_.renderOrder=6,_.frustumCulled=!1;let v=Math.max(a.stance*J,.6),y=new g(new k(1,1).rotateX(-Math.PI/2),new F({vertexShader:Ht,fragmentShader:Ut,transparent:!0,depthWrite:!1,uniforms:{uOpacity:{value:1}}}));y.scale.set(v*1.5,1,.78),y.position.set(0,.035,.1),y.renderOrder=3;let b=new l;b.add(y,_),n.push(h,m,y.geometry,y.material);let x=null,S=null;a.lantern&&(S=new D((a.lantern[0]-a.foot[0])*J,(a.foot[1]-a.lantern[1])*J,78*J*It),x=new g(new k(1.3,1.3),new F({vertexShader:Ht,fragmentShader:Wt,transparent:!0,depthWrite:!1,blending:2,uniforms:{uOpacity:{value:1}}})),x.position.copy(S).z+=.09,x.renderOrder=8,b.add(x),n.push(x.geometry,x.material)),b.visible=!1,e.add(b),i[t]={g:b,mesh:_,body:m,own:p,contact:y,halo:x,flame:S}}return{group:e,ready:Promise.all(a),show(e,{at:t,opacity:n=1,gain:r=1,bob:a=0,eye:o,time:s=0,alive:c=0,flicker:l=1}){let u=i[e];u.g.visible=n>.003,u.g.position.set(t[0],L(t[0],t[1])+.012+a,t[1]);let d=o?Math.atan2(o[0]-t[0],o[2]-t[1]):0,f=Lt+Math.sin(s*.37)*.045*c;u.g.rotation.y=Math.min(Math.max(d+f,d-Rt),d+Rt),u.body.opacity=n,u.mesh.castShadow=n>.6,u.contact.material.uniforms.uOpacity.value=n,u.halo&&(u.halo.material.uniforms.uOpacity.value=n*l),u.own.uGain.value=r,u.own.uTime.value=s,u.own.uAlive.value=c,u.own.uFlicker.value=l},hideAll(){for(let e of Object.values(i))e.g.visible=!1},lantern(e){let t=i[e];return t.flame?t.flame.clone().applyEuler(t.g.rotation).add(t.g.position):null},dispose(){n.forEach(e=>e.dispose())}}}var Kt=`
  vec3 transformed = vec3(position);
  float gk = aGrow.y > aGrow.x ? easeOut((uGrowTime - aGrow.x) / (aGrow.y - aGrow.x)) : 1.0;
  transformed = mix(aCentre, transformed, gk);
  transformed += swayAt(aCentre);
`,Y=e=>`
  float gk = aStart < 0.0 ? 1.0 : easeOut((uGrowTime - aStart) / 380.0);
  vec3 transformed = vec3(position) * (aStart >= 0.0 && uGrowTime < aStart ? 0.0 : mix(0.35, 1.0, gk));
  float fl = sin(uWindTime * 2.6 + aPhase + position.x * 3.0) * ${e} * uWind;
  transformed.z += fl * length(position.xy);
  vec3 origin = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 push = swayAt(origin);
  transformed += transpose(mat3(instanceMatrix)) * push / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz);
`,qt=`vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }`,Jt=`
uniform vec3 uSunView;
uniform vec3 uSunColor;
uniform float uThrough;
vec3 lightThrough(vec3 colour, vec3 n, vec3 view) {
  float back = max(dot(-n, uSunView), 0.0);
  float halo = pow(max(dot(-view, uSunView), 0.0), 3.0);
  return colour * uSunColor * (back * 0.7 + halo * 0.85 + 0.05) * uThrough;
}
`;function X(e,t,{vertexHead:n,begin:r,fragmentHead:i=``,colour:a=``,emissive:o=``,extra:s={}}){return e.onBeforeCompile=e=>{Object.assign(e.uniforms,me,s),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>\n${se}\n${n}`).replace(`#include <begin_vertex>`,r),i&&(e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>\n${i}`)),a&&(e.fragmentShader=e.fragmentShader.replace(`#include <color_fragment>`,a)),o&&(e.fragmentShader=e.fragmentShader.replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>\n${o}`)),R(e)},e.customProgramCacheKey=()=>t,e}function Yt(e,t,n){return X(new _({depthPacking:ie,side:2}),`${e}-depth`,{vertexHead:t,begin:n})}var Xt=`
attribute vec3 aCentre;
attribute vec2 aGrow;
attribute vec3 aWood;
varying vec3 vWood;
varying vec3 vWorldN;
varying vec3 vWorldP;
`;function Zt({map:e,normalMap:t,deep:n=`#1f1a1f`,mid:r=`#4b352c`,pale:i=`#8c6a52`,moss:a=`#6d8f7c`,roughness:o=.82}){let s=new w({map:e,normalMap:t,roughness:o,metalness:0});return s.normalScale.set(2.4,2.4),X(s,`bark`,{vertexHead:Xt,begin:`${Kt}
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
  diffuseColor.rgb = bark;`,emissive:`totalEmissiveRadiance += vec3(0.012, 0.07, 0.13) * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.5) * (0.35 + 0.65 * smoothstep(0.0, 0.7, dot(vWorldN, uLichenDir)));`,extra:{uDeep:{value:new S(n)},uMidBark:{value:new S(r)},uPale:{value:new S(i)},uMoss:{value:new S(a)},uLichenDir:{value:new D(.7,.45,-.55).normalize()}}}),{material:s,depth:Yt(`bark`,Xt,Kt)}}function Qt({map:e,normalMap:t,roughness:n=.62}){let r=`
attribute vec3 aCentre;
attribute vec2 aGrow;
attribute vec3 aTone;
varying vec3 vTone;
`,i=new w({map:e,normalMap:t,roughness:n,metalness:0,side:2});return X(i,`fibre`,{vertexHead:r,begin:`${Kt}\n  vTone = aTone;`,fragmentHead:`varying vec3 vTone;\n${qt}`,colour:`diffuseColor.rgb = (0.45 + diffuseColor.rgb * 1.15) * lin(vTone);`,emissive:`totalEmissiveRadiance += lin(vTone) * 0.03;`}),{material:i,depth:Yt(`fibre`,r,Kt)}}var Z=()=>`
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
  vPart = aPart; vBase = aBase; vHeart = aHeart; vPhase = aPhase; vShade = aShade;`,$t=`varying vec3 vPart;\nvarying vec3 vBase;\nvarying vec3 vHeart;\nvarying float vPhase;\nvarying float vShade;\n${qt}\n${Jt}`;function en(){let e=new ae(new Uint8Array([218,218,218,255]),1,1,oe);return e.needsUpdate=!0,e}function tn({roughness:e=.62,transmit:t=.55,pale:n=.2,stamen:r=`#f0b443`}={}){let i=new w({roughness:e,metalness:0,side:2}),a={value:en()};return X(i,`petal`,{vertexHead:Z(),begin:Y(`0.04`)+Q,fragmentHead:$t+`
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
  diffuseColor.rgb = petalColour;`,emissive:`totalEmissiveRadiance += lightThrough(petalColour, normal, normalize(vViewPosition)) * (0.7 + 0.5 * petalThin) + petalColour * vec3(0.022, 0.062, 0.13) * (0.45 + 0.55 * vShade);`,extra:{uThrough:{value:t},uPale:{value:n},tPetal:a,uStamen:{value:new S(r)}}}),{material:i,depth:Yt(`petal`,Z(),Y(`0.04`)+Q),painted:a}}function nn({roughness:e=.58,transmit:t=.35,calyx:n=`#6a3b2c`}={}){let r=new w({roughness:e,metalness:0});return X(r,`bud`,{vertexHead:Z(),begin:Y(`0.0`)+Q,fragmentHead:$t+`
uniform vec3 uCalyx;
vec3 budColour;`,colour:`budColour = (vPart.y > 1.5 ? uCalyx : mix(lin(vBase) * 0.82, lin(vBase) * 1.06, smoothstep(0.3, 0.9, vPart.x))) * mix(1.0, vShade, 0.6); diffuseColor.rgb = budColour;`,emissive:`totalEmissiveRadiance += lightThrough(budColour, normal, normalize(vViewPosition)) * 0.9 + budColour * vec3(0.04, 0.09, 0.17);`,extra:{uThrough:{value:t},uCalyx:{value:new S(n)}}}),{material:r,depth:Yt(`bud`,Z(),Y(`0.0`)+Q)}}function rn({roughness:e=.52,transmit:t=.35,lit:n=`#b4c650`,shade:r=`#2a5249`}={}){let i=new w({roughness:e,metalness:0,side:2});return X(i,`leaf`,{vertexHead:Z(),begin:Y(`0.08`)+Q,fragmentHead:$t+`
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
  diffuseColor.rgb = leafColour;`,emissive:`totalEmissiveRadiance += lightThrough(leafColour * vec3(1.2, 1.35, 0.55), normal, normalize(vViewPosition));`,extra:{uThrough:{value:t},uLit:{value:new S(n)},uShadeLeaf:{value:new S(r)}}}),{material:i,depth:Yt(`leaf`,Z(),Y(`0.08`)+Q)}}var $=(e,t)=>new y(e,t),an=e=>e?{per:5,fine:.72,counts:{open:3,buds:1,leaves:3,scale:1.12}}:{per:7.5,fine:1,counts:{open:7,buds:1,leaves:5,scale:1}};function on(e,t){let n=new A;return n.setAttribute(`position`,$(e.position,3)),n.setAttribute(`normal`,$(e.normal,3)),n.setAttribute(`uv`,$(e.uv,2)),n.setAttribute(t,$(e.color,3)),n.setAttribute(`aCentre`,$(e.centre,3)),n.setAttribute(`aGrow`,$(e.grow,2)),n.setIndex($(e.index,1)),n}function sn(e,t,{material:n,depth:r}){if(!t.count)return null;let i=new A;i.setAttribute(`position`,$(e.position,3)),i.setAttribute(`normal`,$(e.normal,3)),i.setAttribute(`aPart`,$(e.part,3)),i.setIndex($(e.index,1)),i.setAttribute(`aBase`,new c(t.base,3)),i.setAttribute(`aHeart`,new c(t.heart,3)),i.setAttribute(`aStart`,new c(t.start,1)),i.setAttribute(`aPhase`,new c(t.phase,1)),i.setAttribute(`aShade`,new c(t.shade??new Float32Array(t.count).fill(1),1));let a=new f(i,n,t.count);return a.instanceMatrix.array.set(t.matrix),a.customDepthMaterial=r,a.frustumCulled=!1,a}function cn(e=t,n={}){let r=n.bark&&n.barkNormal?null:Ee(256);r&&(r.map.colorSpace=j);let i=De(128),a={bark:Zt({map:n.bark??r.map,normalMap:n.barkNormal??r.normalMap,...e.bark}),fibre:Qt({map:i.map,normalMap:i.normalMap}),petal:tn({stamen:e.stamen}),bud:nn(),leaf:rn(e.leaf),meshes:{flower:le(),bud:pe(),leaf:ue()},fibreMaps:i};return n.petal&&(a.petal.painted.value=n.petal),a.dispose=()=>{for(let e of[`bark`,`fibre`,`petal`,`bud`,`leaf`])a[e].material.dispose(),a[e].depth.dispose();[r?.map,r?.normalMap,i.map,i.normalMap].forEach(e=>e?.dispose())},a}function ln(e,t){let n=new l,r=[],i=e=>{e&&(e.castShadow=!0,e.receiveShadow=!0,e.frustumCulled=!1,r.push(e.geometry),n.add(e))},a=new g(on(e.wood,`aWood`),t.bark.material);a.customDepthMaterial=t.bark.depth,i(a);for(let n of[e.cord,e.face]){if(!n.index.length)continue;let e=new g(on(n,`aTone`),t.fibre.material);e.customDepthMaterial=t.fibre.depth,i(e)}return i(sn(t.meshes.flower,e.flora.flowers,t.petal)),i(sn(t.meshes.bud,e.flora.buds,t.bud)),i(sn(t.meshes.leaf,e.flora.leaves,t.leaf)),{group:n,dispose(){r.forEach(e=>e.dispose())}}}export{Mt as a,vt as c,Ce as d,Gt as i,ot as l,ln as n,_t as o,an as r,gt as s,cn as t,B as u};