function e(){let e=document.querySelector(`[data-hero]`);if(!e||e.dataset.initialized)return;e.dataset.initialized=`true`;let n=e.querySelector(`.fs-hero__stage`),r=e.querySelector(`.fs-hero__art`),i=e.querySelector(`img`),a=e.querySelector(`canvas`),o=e.querySelector(`[data-hero-toggle]`),s=e.querySelector(`[data-hero-toggle-label]`),c=matchMedia(`(prefers-reduced-motion: reduce)`),l=new AbortController,u=!1,d=!1,f=!1,p=!1,m=0,h=0,g=0,_=0,v=null,y=!1,b=e=>Math.max(0,Math.min(1,e)),x=()=>!c.matches||f;function S(){if(h=0,c.matches){for(let t of[`--hero-title-y`,`--hero-title-opacity`,`--hero-veil`,`--hero-filter`,`--hero-scale`])e.style.removeProperty(t);return}if(d)return;let t=Math.max(1,e.offsetHeight-n.offsetHeight),r=b(-e.getBoundingClientRect().top/t),i=b((r-.08)/.77),a=i*i*(3-2*i);e.style.setProperty(`--hero-title-y`,`${-r*52}px`),e.style.setProperty(`--hero-title-opacity`,`${1-a}`),e.style.setProperty(`--hero-veil`,`${1-r*.87}`),e.style.setProperty(`--hero-filter`,`${1-r*.75}`),e.style.setProperty(`--hero-scale`,`${1+r*.025}`)}function C(){h||=requestAnimationFrame(S)}function w(){v?.resize(r.clientWidth),v?.draw(_,c.matches),C()}function T(e){m=0,!u||d||!x()||document.hidden||p||((!g||e-g>=1e3/24)&&(_+=g?Math.min((e-g)/1e3,.1):0,g=e,v?.draw(_,c.matches)),v&&(m=requestAnimationFrame(T)))}async function E(){let n=d||!x(),l=u&&!n&&!document.hidden&&!p;e.dataset.ambient=l?`running`:`still`,e.dataset.motionOptIn=String(f),o.hidden=!1,o.setAttribute(`aria-pressed`,String(n));let h=o.dataset;if(o.setAttribute(`aria-label`,n?h.motActiver??`Activer l’animation`:h.motEnPause??`Mettre l’animation en pause`),s.textContent=n?h.motAnimer??`Animer`:h.motPause??`Pause`,!l)cancelAnimationFrame(m),m=0,g=0;else{if(!y){y=!0;try{if(await i.decode(),p)return;v=t(a,i),v&&(v.resize(r.clientWidth),v.draw(_,c.matches),e.dataset.renderer=`webgl`)}catch{e.dataset.renderer=`image`}return E()}v&&!m&&(m=requestAnimationFrame(T))}}o.addEventListener(`click`,()=>{c.matches&&!f?(f=!0,d=!1):d=!d,E(),C()},{signal:l.signal}),document.addEventListener(`visibilitychange`,E,{signal:l.signal}),window.addEventListener(`scroll`,C,{passive:!0,signal:l.signal}),c.addEventListener(`change`,()=>{f=!1,E(),w()},{signal:l.signal});let D=new IntersectionObserver(([e])=>{u=e.isIntersecting,E()},{threshold:0});D.observe(n);let O=new ResizeObserver(w);O.observe(r),O.observe(n),a.addEventListener(`webglcontextlost`,()=>{v=null,e.dataset.renderer=`image`,cancelAnimationFrame(m),m=0},{signal:l.signal}),window.addEventListener(`pagehide`,e=>{cancelAnimationFrame(m),cancelAnimationFrame(h),m=h=0,e.persisted||(p=!0,D.disconnect(),O.disconnect(),v?.destroy(),l.abort())},{signal:l.signal}),window.addEventListener(`pageshow`,()=>{E(),C()},{signal:l.signal}),S()}function t(e,t){let n=e.getContext(`webgl`,{alpha:!1,antialias:!1,depth:!1,stencil:!1,powerPreference:`low-power`});if(!n)return null;let r=[];function i(e,t){let i=n.createShader(e);return n.shaderSource(i,t),n.compileShader(i),n.getShaderParameter(i,n.COMPILE_STATUS)?(r.push(i),i):(n.deleteShader(i),null)}let a=i(n.VERTEX_SHADER,`
    attribute vec2 position;
    varying vec2 uv;
    void main() { uv = position * .5 + .5; gl_Position = vec4(position, 0., 1.); }
  `),o=i(n.FRAGMENT_SHADER,`
    precision mediump float;
    varying vec2 uv;
    uniform sampler2D painting;
    uniform float time;
    uniform float landscapeMotion;
    vec3 paint(vec2 p) { return texture2D(painting, vec2(clamp(p.x, 0., 1.), 1. - clamp(p.y, 0., 1.))).rgb; }
    float band(float v, float a, float b, float edge) { return smoothstep(a, a+edge, v) * (1.-smoothstep(b-edge,b,v)); }
    void main() {
      vec2 p = vec2(uv.x, 1. - uv.y);
      vec3 original = paint(p);
      float blue = smoothstep(.015,.12,original.b-original.r);
      float mainPond = band(p.x,.556,.876,.018)*band(p.y,.503,.624,.012);
      float mirrorPond = band(p.y,.414,.49,.009)*(1.-smoothstep(.018+(p.y-.414)*.62,.026+(p.y-.414)*.62,abs(p.x-.222)));
      float stream = band(p.x,.035,.175,.02)*band(p.y,.839,.995,.02)*blue;
      float water = max(max(mainPond, mirrorPond),stream);
      // Un peu de lumière réfléchie reste mobile avec la surface bleue de l'eau.
      water *= max(blue, smoothstep(.30,.60,original.r)*.7);
      float foliage = smoothstep(.012,.085,original.g-original.r) * (1.-smoothstep(.35,.47,p.y));
      float sky = (1.-smoothstep(.17,.24,p.y))*smoothstep(.24,.48,original.b)*smoothstep(.42,.85,original.r+original.g+original.b);
      sky *= 1.-foliage;
      vec2 drift = vec2(0.);
      drift.x += water * (.0011*sin(p.y*540.-time*1.1) + .00055*sin(p.y*290.+time*.8));
      drift.y += water * .0003*sin(p.x*145.+time*.65);
      drift.x += landscapeMotion * foliage * .00030*sin(time*.45+p.y*17.)*sin(p.x*21.+time*.14);
      drift.y += landscapeMotion * foliage * .00012*sin(time*.37+p.x*24.);
      drift.x += landscapeMotion * sky * .0009*sin(time*.075);
      vec3 color = paint(p+drift);
      color += water*.022*sin(p.y*460.+time*.8)*vec3(.8,.9,1.);
      gl_FragColor = vec4(color,1.);
    }
  `);if(!a||!o)return r.forEach(e=>n.deleteShader(e)),null;let s=n.createProgram();if(n.attachShader(s,a),n.attachShader(s,o),n.linkProgram(s),!n.getProgramParameter(s,n.LINK_STATUS))return r.forEach(e=>n.deleteShader(e)),n.deleteProgram(s),null;n.useProgram(s);let c=n.createBuffer();n.bindBuffer(n.ARRAY_BUFFER,c),n.bufferData(n.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),n.STATIC_DRAW);let l=n.getAttribLocation(s,`position`);n.enableVertexAttribArray(l),n.vertexAttribPointer(l,2,n.FLOAT,!1,0,0);let u=n.createTexture();n.bindTexture(n.TEXTURE_2D,u),n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,!0),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.LINEAR),n.texImage2D(n.TEXTURE_2D,0,n.RGB,n.RGB,n.UNSIGNED_BYTE,t),n.uniform1i(n.getUniformLocation(s,`painting`),0);let d=n.getUniformLocation(s,`time`),f=n.getUniformLocation(s,`landscapeMotion`);return{resize(t){let r=Math.min(window.devicePixelRatio||1,1.5);e.width=Math.min(2172,Math.round(t*r)),e.height=Math.round(e.width/3),n.viewport(0,0,e.width,e.height)},draw(e,t){n.uniform1f(d,e),n.uniform1f(f,+!t),n.drawArrays(n.TRIANGLES,0,6)},destroy(){n.deleteTexture(u),n.deleteBuffer(c),r.forEach(e=>n.deleteShader(e)),n.deleteProgram(s)}}}e();