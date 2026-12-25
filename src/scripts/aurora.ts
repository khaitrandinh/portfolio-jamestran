// WebGL aurora background: one full-screen fragment shader (domain-warped noise), no libraries.
// Decorative only. Falls back to the CSS page background when WebGL is unavailable, and renders a
// single still frame under prefers-reduced-motion. Pauses when the tab or canvas is off screen.

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

const FRAG = `precision mediump float;
uniform vec2 r;uniform float t;uniform vec2 m;uniform float s;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,v=0.;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+7.1;a*=.5;}return v;}
void main(){
vec2 uv=gl_FragCoord.xy/r;vec2 q=uv;q.x*=r.x/r.y;
q+=(m-.5)*.18;q.y+=s*.35;
float k=t*.05;
vec2 w=vec2(fbm(q*1.6+k),fbm(q*1.6-k+4.));
float f=fbm(q*1.4+w*1.8+k);
float band=smoothstep(.35,.8,f)*smoothstep(.0,.6,1.-abs(uv.y-.62-w.x*.25)*1.6);
vec3 bg=vec3(.043,.051,.063);
vec3 teal=vec3(.247,.847,.816);vec3 blue=vec3(.353,.635,1.);vec3 vio=vec3(.55,.42,1.);
vec3 c=mix(teal,blue,smoothstep(.2,.8,uv.x+w.y*.4));
c=mix(c,vio,smoothstep(.55,1.,f+uv.y*.3)*.45);
float d=distance(uv,m);float spot=exp(-d*d*9.)*.35;
vec3 col=bg+c*(band*.34+spot*.12);
col+=(h(gl_FragCoord.xy+t)-.5)*.018;
gl_FragColor=vec4(col,1.);}`;

export function initAurora(canvas: HTMLCanvasElement): void {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;

  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uR = gl.getUniformLocation(prog, 'r');
  const uT = gl.getUniformLocation(prog, 't');
  const uM = gl.getUniformLocation(prog, 'm');
  const uS = gl.getUniformLocation(prog, 's');

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Half resolution: the effect is soft, so this costs nothing visually and quarters the GPU work.
  const scale = 0.5;
  const mouse = { x: 0.7, y: 0.6, tx: 0.7, ty: 0.6 };
  let scroll = 0;
  let raf = 0;
  let running = false;

  const resize = () => {
    canvas.width = Math.max(1, Math.round(innerWidth * scale));
    canvas.height = Math.max(1, Math.round(innerHeight * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (!running) draw(performance.now());
  };

  const draw = (now: number) => {
    mouse.x += (mouse.tx - mouse.x) * 0.06;
    mouse.y += (mouse.ty - mouse.y) * 0.06;
    gl.uniform2f(uR, canvas.width, canvas.height);
    gl.uniform1f(uT, reduced.matches ? 12 : now / 1000);
    gl.uniform2f(uM, mouse.x, mouse.y);
    gl.uniform1f(uS, scroll);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const loop = (now: number) => {
    draw(now);
    raf = requestAnimationFrame(loop);
  };
  const start = () => {
    if (running || reduced.matches || document.hidden) return;
    running = true;
    raf = requestAnimationFrame(loop);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };

  addEventListener('resize', resize, { passive: true });
  addEventListener(
    'pointermove',
    (e) => {
      mouse.tx = e.clientX / innerWidth;
      mouse.ty = 1 - e.clientY / innerHeight;
    },
    { passive: true },
  );
  addEventListener(
    'scroll',
    () => {
      scroll = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
    },
    { passive: true },
  );
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  reduced.addEventListener('change', () => (reduced.matches ? (stop(), draw(0)) : start()));
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    stop();
  });

  resize();
  draw(performance.now());
  canvas.classList.add('is-on');
  document.documentElement.classList.add('gl');
  start();
}
