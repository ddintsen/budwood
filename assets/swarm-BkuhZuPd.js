import{Dn as e,J as t,a as n,ct as r,j as i,lt as a,mn as o,o as s,q as c,sn as l,u}from"./three.core-DbRQvsvZ.js";var d=40,f=16,p=new u(`#ffb35a`).multiplyScalar(5.5),m=new u(`#ffdca0`).multiplyScalar(4.2),h=`
attribute float aSize;
attribute float aAlpha;
attribute vec3 aColour;
uniform float uScale;
varying float vAlpha;
varying vec3 vColour;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(aSize * uScale / max(-mv.z, 0.1), 1.0, 200.0);
  vAlpha = aAlpha;
  vColour = aColour;
}`,g=`
uniform float uOpacity;
varying float vAlpha;
varying vec3 vColour;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float a = (exp(-d * d * 18.0) + exp(-d * d * 4.0) * 0.12) * (1.0 - smoothstep(0.8, 1.0, d));
  gl_FragColor = vec4(vColour * a * vAlpha * uOpacity, 1.0);
}`;function _(_){let v=new s,y=new n(new Float32Array(1920),3),b=new n(new Float32Array(640),1),x=new n(new Float32Array(640),1),S=new n(new Float32Array(1920),3);v.setAttribute(`position`,y),v.setAttribute(`aSize`,b),v.setAttribute(`aAlpha`,x),v.setAttribute(`aColour`,S);let C=new l({vertexShader:h,fragmentShader:g,transparent:!0,depthWrite:!1,blending:2,uniforms:{uScale:{value:1e3},uOpacity:{value:1}}}),w=new r(v,C);w.frustumCulled=!1,w.renderOrder=12;let T=new i,E=new t({color:new u(`#ffbe6e`).multiplyScalar(1.7),transparent:!0,opacity:.8,blending:2,depthWrite:!1,fog:!1}),D=new i;D.add(w,T);let O=[],k=t=>new e(...t);function A(){for(let e of T.children)e.geometry.dispose();T.clear()}function j(e){if(A(),O=e.slice(0,d).map((e,t)=>{let n=k(e.from),r=k(e.to),i=n.clone().lerp(r,.5);return i.y=Math.max(n.y,r.y)+(e.kind===`graft`?2.2+n.distanceTo(r)*.13:0),{kind:e.kind,curve:new a(n,i,r),phase:t*.618%1,period:e.kind===`graft`?5.4+t%3*.7:4.6}}),_)for(let e of O)T.add(new c(new o(e.curve,40,e.kind===`graft`?.045:.03,5),E));v.setDrawRange(0,O.length*f)}let M=new e;function N(e,t,n){D.visible=t>.002&&O.length>0,D.visible&&(C.uniforms.uOpacity.value=t,C.uniforms.uScale.value=n,E.opacity=.8*t,O.forEach((t,n)=>{let r=t.kind===`graft`,i=r?p:m,a=_?1:(e/t.period+t.phase)%1,o=_?1:Math.min(a/.08,1)*Math.min((1-a)/.08,1);for(let s=0;s<f;s++){let c=n*f+s,l=a-s*(r?.014:.018),u=o*(1-s/f)**1.7,d=(r?.95:.8)*(1-s/f*.7);_?(l=+(s===0),u=s<2?.85:0,d=s===0?.9:.55):s===0&&(d*=1.25),t.curve.getPoint(Math.min(Math.max(l,0),1),M),_||(M.x+=Math.sin(e*3.1+n*2+s*.35)*.1,M.y+=Math.cos(e*2.3+n+s*.3)*.08,l<0&&(u=0)),y.setXYZ(c,M.x,M.y,M.z),b.setX(c,d),x.setX(c,u),S.setXYZ(c,i.r,i.g,i.b)}}),y.needsUpdate=b.needsUpdate=x.needsUpdate=S.needsUpdate=!0)}return{group:D,set:j,update:N,dispose(){A(),v.dispose(),C.dispose(),E.dispose()}}}export{_ as t};