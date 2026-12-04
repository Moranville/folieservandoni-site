function e(){let e=document.querySelector(`[data-hero]`);if(!e||e.dataset.initialized)return;e.dataset.initialized=`true`;let n=e.querySelector(`.fs-hero__stage`),r=e.querySelector(`.fs-hero__art`),i=e.querySelector(`.fs-hero__image--lit`),a=e.querySelector(`.fs-hero__image--night`),o=e.querySelector(`canvas`),s=matchMedia(`(prefers-reduced-motion: reduce)`),c=new AbortController,l=!1,u=!1,d=0,f=0,p=0,m=0,h=null,g=!1,_=0,v=0,y=e=>Math.max(0,Math.min(1,e)),b=e=>{let t=y(e);return t*t*(3-2*t)},x=()=>l&&!s.matches&&!document.hidden&&!u;function S(){if(f=0,!s.matches){let t=Math.max(1,e.offsetHeight-n.offsetHeight);_=y(-e.getBoundingClientRect().top/t)}v=s.matches?1:b((_-.06)/.78),e.style.setProperty(`--hero-light-progress`,String(v)),d||h?.draw(m,s.matches,v)}function C(){f||=requestAnimationFrame(S)}function w(){h?.resize(r.clientWidth),h?.draw(m,s.matches,v),C()}function T(e){d=0,x()&&((!p||e-p>=1e3/24)&&(m+=p?Math.min((e-p)/1e3,.1):0,p=e,h?.draw(m,s.matches,v)),h&&(d=requestAnimationFrame(T)))}async function E(){let n=x();if(e.dataset.ambient=n?`running`:`still`,!n)cancelAnimationFrame(d),d=0,p=0;else{if(!g){g=!0;try{let n=new Image;if(n.src=`/images/hero-water-mask-v2.png`,await Promise.all([i.decode(),a.decode(),n.decode()]),u)return;if(!x()){g=!1;return}h=t(o,i,a,n),h&&(h.resize(r.clientWidth),h.draw(m,s.matches,v)),e.dataset.renderer=h?`webgl`:`image`}catch{e.dataset.renderer=`image`}}x()&&h&&!d&&(d=requestAnimationFrame(T))}}document.addEventListener(`visibilitychange`,E,{signal:c.signal}),window.addEventListener(`scroll`,C,{passive:!0,signal:c.signal}),s.addEventListener(`change`,()=>{S(),E(),w()},{signal:c.signal});let D=new IntersectionObserver(([e])=>{l=e.isIntersecting,E()},{threshold:0});D.observe(n);let O=new ResizeObserver(w);O.observe(r),O.observe(n),o.addEventListener(`webglcontextlost`,()=>{h=null,e.dataset.renderer=`image`,cancelAnimationFrame(d),d=0},{signal:c.signal}),window.addEventListener(`pagehide`,e=>{cancelAnimationFrame(d),cancelAnimationFrame(f),d=f=0,e.persisted||(u=!0,D.disconnect(),O.disconnect(),h?.destroy(),c.abort())},{signal:c.signal}),window.addEventListener(`pageshow`,()=>{E(),C()},{signal:c.signal}),S()}function t(e,t,n,r){let i=e.getContext(`webgl`,{alpha:!1,antialias:!1,depth:!1,stencil:!1,powerPreference:`low-power`});if(!i)return null;let a=[];function o(e,t){let n=i.createShader(e);return i.shaderSource(n,t),i.compileShader(n),i.getShaderParameter(n,i.COMPILE_STATUS)?(a.push(n),n):(i.deleteShader(n),null)}let s=o(i.VERTEX_SHADER,`
    attribute vec2 position;
    varying vec2 uv;
    void main() { uv = position * .5 + .5; gl_Position = vec4(position, 0., 1.); }
  `),c=o(i.FRAGMENT_SHADER,`
    precision mediump float;
    varying vec2 uv;
    uniform sampler2D painting;
    uniform sampler2D nightPainting;
    uniform sampler2D waterRegions;
    uniform float time;
    uniform float landscapeMotion;
    uniform float illumination;
    vec3 paint(vec2 p) {
      vec2 sampleAt = vec2(clamp(p.x, 0., 1.), 1. - clamp(p.y, 0., 1.));
      return mix(texture2D(nightPainting, sampleAt).rgb, texture2D(painting, sampleAt).rgb, illumination);
    }
    float waterAt(vec2 p) { return texture2D(waterRegions, vec2(p.x, 1. - p.y)).r; }
    void main() {
      vec2 p = vec2(uv.x, 1. - uv.y);
      vec3 original = paint(p);
      float water = waterAt(p);
      float foliage = smoothstep(.012,.085,original.g-original.r) * (1.-smoothstep(.35,.47,p.y));
      float sky = (1.-smoothstep(.17,.24,p.y))*smoothstep(.24,.48,original.b)*smoothstep(.42,.85,original.r+original.g+original.b);
      sky *= 1.-foliage;
      vec2 drift = vec2(0.);
      drift.x += water * (.0038*sin(p.y*380.-time*1.15) + .0016*sin(p.y*210.+time*.75));
      drift.y += water * .0014*sin(p.x*105.+p.y*80.+time*.7);
      // Ne pas prélever la couleur d'un vase ou d'une berge même au bord du masque.
      drift *= min(waterAt(p + drift), waterAt(p - drift));
      drift.x += landscapeMotion * foliage * .00030*sin(time*.45+p.y*17.)*sin(p.x*21.+time*.14);
      drift.y += landscapeMotion * foliage * .00012*sin(time*.37+p.x*24.);
      drift.x += landscapeMotion * sky * .0009*sin(time*.075);
      vec3 color = paint(p+drift);
      // Reflets froids de ciel, présents même sans lampes, sans éclairer les berges.
      float ripple = .65*sin(p.y*330.+p.x*16.-time*1.05) + .35*sin(p.y*190.-p.x*22.+time*.72);
      color += water*.07*ripple*vec3(.65,.85,1.);
      gl_FragColor = vec4(color,1.);
    }
  `);if(!s||!c)return a.forEach(e=>i.deleteShader(e)),null;let l=i.createProgram();if(i.attachShader(l,s),i.attachShader(l,c),i.linkProgram(l),!i.getProgramParameter(l,i.LINK_STATUS))return a.forEach(e=>i.deleteShader(e)),i.deleteProgram(l),null;i.useProgram(l);let u=i.createBuffer();i.bindBuffer(i.ARRAY_BUFFER,u),i.bufferData(i.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),i.STATIC_DRAW);let d=i.getAttribLocation(l,`position`);i.enableVertexAttribArray(d),i.vertexAttribPointer(d,2,i.FLOAT,!1,0,0);let f=i.createTexture();i.bindTexture(i.TEXTURE_2D,f),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!0),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texImage2D(i.TEXTURE_2D,0,i.RGB,i.RGB,i.UNSIGNED_BYTE,t),i.uniform1i(i.getUniformLocation(l,`painting`),0);let p=i.createTexture();i.activeTexture(i.TEXTURE1),i.bindTexture(i.TEXTURE_2D,p),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texImage2D(i.TEXTURE_2D,0,i.RGB,i.RGB,i.UNSIGNED_BYTE,r),i.uniform1i(i.getUniformLocation(l,`waterRegions`),1);let m=i.createTexture();i.activeTexture(i.TEXTURE2),i.bindTexture(i.TEXTURE_2D,m),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texImage2D(i.TEXTURE_2D,0,i.RGB,i.RGB,i.UNSIGNED_BYTE,n),i.uniform1i(i.getUniformLocation(l,`nightPainting`),2);let h=i.getUniformLocation(l,`time`),g=i.getUniformLocation(l,`landscapeMotion`),_=i.getUniformLocation(l,`illumination`);return{resize(t){let n=Math.min(window.devicePixelRatio||1,1.5);e.width=Math.min(2172,Math.round(t*n)),e.height=Math.round(e.width/3),i.viewport(0,0,e.width,e.height)},draw(e,t,n){i.uniform1f(h,e),i.uniform1f(g,+!t),i.uniform1f(_,n),i.drawArrays(i.TRIANGLES,0,6)},destroy(){i.deleteTexture(f),i.deleteTexture(m),i.deleteTexture(p),i.deleteBuffer(u),a.forEach(e=>i.deleteShader(e)),i.deleteProgram(l)}}}e();