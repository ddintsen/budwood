import{En as e,J as t,R as n,Z as r,h as i,j as a,ot as o,pn as s,q as c,sn as l,st as u,u as d}from"./three.core-DbRQvsvZ.js";import{t as f}from"./look-r_HkYuKo.js";function p(e){return new l({transparent:!0,depthWrite:!1,uniforms:{uStrength:{value:e},uOn:{value:1}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`uniform float uStrength; uniform float uOn; varying vec2 vUv; void main() { vec2 q = (vUv - 0.5) * 2.0; float a = 1.0 - smoothstep(0.25, 1.0, length(q)); gl_FragColor = vec4(0.012, 0.01, 0.014, a * uStrength * (0.55 + 0.45 * uOn)); }`})}var m=`
varying vec3 vN;
varying vec3 vV;
varying float vY;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = -mv.xyz;
  vY = position.y;
  gl_Position = projectionMatrix * mv;
}`,h=`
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
}`,g=`
uniform vec3 uColour;
uniform float uOn;
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float a = exp(-d * d * 9.0) * 0.34 + exp(-d * d * 2.6) * 0.07;
  gl_FragColor = vec4(uColour * a * uOn * (1.0 - smoothstep(0.8, 1.0, d)), 1.0);
}`,_=(t,r=28)=>new n(t.map(([t,n])=>new e(t,n)),r);function v(e,n=1){let f=new a,p=new r({color:new d(e.table.brass),metalness:.85,roughness:.36,fog:!1}),v={value:1},y=(e,t,n=0)=>{let r=new c(e,t);return r.position.y=n,f.add(r),r};y(_([[0,-.052],[.156,-.052],[.162,.022],[.132,.048],[.138,.074],[.112,.092],[0,.092]]),p),y(_([[.15,.47],[.158,.49],[.094,.552],[.046,.574],[.05,.61],[.022,.632],[0,.638]]),p),y(_([[0,.47],[.15,.47]]),p);for(let e of[.093,.468])y(new s(.134,.011,8,36).rotateX(Math.PI/2),p,e);for(let e=0;e<4;e++){let t=Math.PI/4+e*Math.PI/2,n=y(new i(.0075,.0075,.385,8),p,.28);n.position.x=Math.sin(t)*.134,n.position.z=Math.cos(t)*.134}y(new s(.066,.0085,8,32),p,.69),y(new i(.036,.046,.05,20),p,.115),y(new i(.004,.004,.045,6),new t({color:new d(`#1a0f0a`),fog:!1}),.16);let b=y(_([[0,0],[.019,.012],[.029,.036],[.024,.068],[.012,.1],[0,.132]],16),new t({color:new d(e.table.flame).multiplyScalar(7),fog:!1}),.168),x=y(_([[0,-.006],[.036,.02],[.044,.05],[.03,.095],[0,.16]],16),new t({color:new d(`#ff9a36`).multiplyScalar(1.5),transparent:!0,opacity:.45,blending:2,depthWrite:!1,fog:!1}),.162),S=y(_([[.108,.095],[.126,.18],[.131,.27],[.121,.38],[.106,.462]],40),new l({vertexShader:m,fragmentShader:h,uniforms:{uColour:{value:new d(e.lamp.colour)},uOn:v},transparent:!0,depthWrite:!1,blending:2,side:2}));S.renderOrder=4;let C=y(new o(1.15,1.15),new l({vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:g,uniforms:{uColour:{value:new d(e.key.colour)},uOn:v},transparent:!0,depthTest:!1,depthWrite:!1,blending:2}),.24);C.renderOrder=20;let w=new u(e.lamp.colour,e.lamp.intensity*n,e.lamp.range,2);w.position.set(.05,.29,.12),w.layers.enableAll(),f.add(w);function T(t,r){let i=1+.05*Math.sin(t*11.3)*Math.sin(t*7.1+1)+.022*Math.sin(t*23.7+2);v.value=r*i,w.intensity=e.lamp.intensity*n*r*i,b.visible=x.visible=r>.02,b.scale.set(1-(i-1)*.5,.55+.45*r+(i-1)*1.6,1-(i-1)*.5),b.rotation.z=Math.sin(t*5.3)*.045*(i-.95)*10,x.scale.copy(b.scale),x.rotation.z=b.rotation.z}return{group:f,tick:T}}function y(e=f){let t=new a,n=v(e,2.4);n.group.scale.setScalar(2.4),n.group.position.y=.12,t.add(n.group);let r=n.group.children.find(e=>e.isLight);r.distance=8;let i=new c(new o(1.1,.9).rotateX(-Math.PI/2),p(.66));return i.position.y=.015,i.renderOrder=2,t.add(i),{group:t,tick:n.tick,dispose(){t.traverse(e=>{e.geometry?.dispose?.(),e.material?.dispose?.()})}}}export{y as t};