/* ------------------------------------------------------------------
   Sinister Client — void.js
   Real-time black hole: gravitational lensing, accretion disk with
   relativistic beaming, photon ring and a lensed starfield.
   Pure WebGL1, grayscale, no dependencies.
------------------------------------------------------------------- */
(() => {
  const canvas = document.getElementById('void');
  if (!canvas) return;

  const root = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSmall = Math.min(innerWidth, innerHeight) < 600 || /Android|iPhone|iPad/i.test(navigator.userAgent);

  const gl = canvas.getContext('webgl', {
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  });

  if (!gl) {
    root.classList.add('no-webgl');
    return;
  }

  const STEPS = isSmall ? 96 : 132;

  const vertSrc = `
    attribute vec2 p;
    void main(){ gl_Position = vec4(p, 0.0, 1.0); }
  `;

  const fragSrc = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
    #else
      precision mediump float;
    #endif

    uniform vec2  uRes;
    uniform float uTime;
    uniform vec2  uMouse;
    uniform float uScroll;
    uniform vec2  uOffset;
    uniform float uZoom;

    const int   STEPS = ${STEPS};
    const float RIN   = 2.3;   // inner edge of the accretion disk
    const float ROUT  = 9.0;   // outer edge

    float hash(vec3 p){
      p = fract(p * 0.3183099 + 0.1);
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }

    float noise(vec3 x){
      vec3 i = floor(x);
      vec3 f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
            mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
        mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
            mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
        f.z);
    }

    mat3 rotX(float a){ float c = cos(a), s = sin(a); return mat3(1.,0.,0., 0.,c,-s, 0.,s,c); }
    mat3 rotY(float a){ float c = cos(a), s = sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }

    // Lensed starfield + a faint galactic haze
    vec3 stars(vec3 d){
      vec3 c = vec3(0.0);
      for (int i = 0; i < 3; i++){
        float sc = i == 0 ? 55.0 : (i == 1 ? 105.0 : 190.0);
        vec3 q  = d * sc;
        vec3 id = floor(q);
        vec3 f  = fract(q) - 0.5;
        float h = hash(id + float(i) * 11.0);
        vec3 off = vec3(hash(id + 1.3), hash(id + 2.7), hash(id + 4.1)) - 0.5;
        float dd = length(f - off * 0.55);
        float tw = 0.75 + 0.25 * sin(uTime * (1.0 + h * 3.0) + h * 40.0);
        float s  = smoothstep(0.10, 0.0, dd) * step(0.955, h);
        c += vec3(s * tw) * (0.35 + 0.65 * hash(id + 9.0));
      }
      float band = exp(-pow(d.y * 2.6 + 0.35 * sin(d.x * 2.2 + 1.0), 2.0));
      float n = noise(d * 3.2) * 0.6 + noise(d * 8.0) * 0.4;
      c += vec3(0.055) * band * n;
      return c;
    }

    void main(){
      vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y - uOffset;

      // ---- camera ------------------------------------------------
      float pitch = 0.17 + uMouse.y * 0.05 + uScroll * 0.10;
      float yaw   = uMouse.x * 0.12 - uScroll * 0.05;
      float dist  = 17.0 + uScroll * 4.0;

      vec3 ro = vec3(0.0, 0.0, -dist);
      vec3 rd = normalize(vec3(uv, 1.6 * uZoom));
      mat3 R  = rotY(yaw) * rotX(-pitch);
      ro = R * ro;
      rd = R * rd;

      // ---- geodesic integration (Schwarzschild, r_s = 1) ---------
      vec3 pos = ro;
      vec3 dir = rd;
      vec3 hv  = cross(pos, dir);
      float h2 = dot(hv, hv);

      vec3  col = vec3(0.0);
      float T   = 1.0;   // transmittance

      for (int i = 0; i < STEPS; i++){
        float r  = length(pos);
        if (r < 1.0){ T = 0.0; break; }              // fell in

        float dt = clamp(0.03 + 0.09 * (r - 1.0), 0.03, 1.0);
        vec3 acc = -1.5 * h2 * pos / (r * r * r * r * r);
        vec3 np  = pos + dir * dt;

        // photon ring / near-horizon glow
        float g = exp(-pow((r - 1.5) * 3.5, 2.0));
        col += T * vec3(0.12) * g * dt;

        // accretion disk lies in the y = 0 plane
        if (pos.y * np.y < 0.0){
          float t  = pos.y / (pos.y - np.y);
          vec3  p  = mix(pos, np, t);
          float rr = length(p.xz);

          if (rr > RIN && rr < ROUT){
            float a     = atan(p.z, p.x);
            float omega = 2.2 * pow(rr, -1.5);       // Keplerian-ish
            float ang   = a - uTime * omega * 0.55;

            vec3 q = vec3(cos(ang) * 2.0, sin(ang) * 2.0, rr * 6.5);
            float n = noise(q) * 0.55 + noise(q * 2.1 + 5.0) * 0.30 + noise(q * 4.3 + 9.0) * 0.15;
            float streak = smoothstep(0.22, 0.86, n);

            float inner = smoothstep(RIN, RIN + 0.45, rr);
            float outer = 1.0 - smoothstep(ROUT - 3.5, ROUT, rr);
            float heat  = pow(RIN / rr, 1.65);

            // relativistic beaming: the side moving toward us is brighter
            vec3  vel  = normalize(vec3(-p.z, 0.0, p.x));
            float beam = dot(vel, -dir);
            float dop  = clamp(1.0 + 1.7 * sqrt(0.5 / rr) * beam, 0.2, 2.2);
            float boost = pow(dop, 3.0);

            float emit  = heat * (0.30 + 1.45 * streak) * inner * outer * boost;
            float alpha = clamp((0.50 + 0.40 * streak) * inner * outer, 0.0, 0.92);

            col += T * vec3(emit) * 1.25;
            T   *= (1.0 - alpha);
          }
        }

        dir = normalize(dir + acc * dt);
        pos = np;

        if (T < 0.003) break;
        if (r > 48.0 && dot(pos, dir) > 0.0) break;   // escaped
      }

      if (T > 0.003) col += T * stars(dir);

      // ---- grade -------------------------------------------------
      col = 1.0 - exp(-col * 1.30);                    // filmic-ish roll-off
      col = pow(col, vec3(0.95));
      col *= vec3(0.97, 0.985, 1.0);                   // barely-cool neutral

      vec2 sp = gl_FragCoord.xy / uRes - 0.5;
      float vg = smoothstep(0.95, 0.15, length(sp * vec2(1.0, 1.15)));
      col *= mix(0.45, 1.0, vg);

      col += (hash(vec3(gl_FragCoord.xy, floor(uTime * 24.0))) - 0.5) * 0.028;

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compile(type, src){
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)){
      console.warn('[void] shader error:', gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  }

  const vs = compile(gl.VERTEX_SHADER, vertSrc);
  const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
  if (!vs || !fs){ root.classList.add('no-webgl'); return; }

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)){
    console.warn('[void] link error:', gl.getProgramInfoLog(prog));
    root.classList.add('no-webgl');
    return;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const U = {};
  ['uRes','uTime','uMouse','uScroll','uOffset','uZoom'].forEach(n => U[n] = gl.getUniformLocation(prog, n));

  // ---- sizing / adaptive quality ---------------------------------
  let scale = isSmall ? 0.5 : 0.75;      // fraction of CSS pixels we render at
  const MIN_SCALE = 0.34, MAX_SCALE = 1.0;
  let w = 0, h = 0;

  function resize(){
    const cw = Math.max(1, Math.floor(innerWidth  * scale));
    const ch = Math.max(1, Math.floor(innerHeight * scale));
    if (cw !== w || ch !== h){
      w = canvas.width = cw;
      h = canvas.height = ch;
      gl.viewport(0, 0, w, h);
    }
  }

  // Where the hole sits in the frame: right of the copy on wide screens,
  // above it on portrait screens.
  function layout(){
    const aspect = innerWidth / innerHeight;
    if (aspect > 1.15) return { ox: 0.20, oy: 0.0, zoom: 1.0 };
    return { ox: 0.0, oy: 0.20, zoom: 0.78 };
  }

  // ---- input -----------------------------------------------------
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => {
    mouse.tx = (e.clientX / innerWidth)  * 2 - 1;
    mouse.ty = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  addEventListener('resize', () => { resize(); if (reduceMotion) draw(3.0); }, { passive: true });

  // ---- render ----------------------------------------------------
  function draw(time){
    resize();
    const L = layout();
    const sc = Math.min(scrollY / innerHeight, 2.0);
    gl.uniform2f(U.uRes, w, h);
    gl.uniform1f(U.uTime, time);
    gl.uniform2f(U.uMouse, mouse.x, mouse.y);
    gl.uniform1f(U.uScroll, sc);
    gl.uniform2f(U.uOffset, L.ox, L.oy);
    gl.uniform1f(U.uZoom, L.zoom);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  if (reduceMotion){
    draw(3.0);
    return;
  }

  let last = performance.now();
  let ema = 16;
  let slow = 0, fast = 0, frame = 0;
  const t0 = last;

  function loop(now){
    requestAnimationFrame(loop);
    if (document.hidden) { last = now; return; }

    frame++;
    // once the backdrop is dimmed by the page, render at half rate
    const far = scrollY > innerHeight * 1.3;
    if (far && (frame & 1)) return;

    const dt = now - last;
    last = now;
    ema = ema * 0.92 + dt * 0.08;

    // adaptive resolution
    if (!far){
      if (ema > 23){ slow++; fast = 0; } else if (ema < 12.5){ fast++; slow = 0; } else { slow = fast = 0; }
      if (slow > 25 && scale > MIN_SCALE){ scale = Math.max(MIN_SCALE, scale * 0.86); slow = 0; }
      if (fast > 160 && scale < MAX_SCALE){ scale = Math.min(MAX_SCALE, scale * 1.08); fast = 0; }
    }

    mouse.x += (mouse.tx - mouse.x) * 0.04;
    mouse.y += (mouse.ty - mouse.y) * 0.04;

    draw((now - t0) / 1000);
  }
  requestAnimationFrame(loop);
})();
