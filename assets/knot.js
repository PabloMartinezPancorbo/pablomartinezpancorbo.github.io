'use strict';

// Interactive trefoil knot for the hero figure.
// Draws the same ringed tube as trefoil.webp with WebGL2, turns slowly on its own
// and can be dragged in any direction. The static image stays as the fallback.
(() => {
  const figure = document.querySelector('.figure');
  if (!figure) return;
  const canvas = document.createElement('canvas');
  // Sizing lives here, not only in the stylesheet, so a cached older stylesheet
  // can never leave the canvas free to grow with its own pixel size.
  Object.assign(canvas.style, {position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block'});
  const gl = canvas.getContext('webgl2', {antialias: true, alpha: true, premultipliedAlpha: true});
  if (!gl) { figure.dataset.knotStatus = 'webgl-unavailable'; return; }

  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // ---- Geometry: a tube around the trefoil curve -------------------------------
  const SEG = 720, SIDES = 56, RADIUS = 0.66, RINGS = 165;
  const curve = t => [
    Math.sin(t) + 2 * Math.sin(2 * t),
    Math.cos(t) - 2 * Math.cos(2 * t),
    -Math.sin(3 * t),
  ];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };

  const data = new Float32Array((SEG + 1) * (SIDES + 1) * 7);
  let k = 0;
  for (let i = 0; i <= SEG; i++) {
    const u = i / SEG, t = u * Math.PI * 2, h = 1e-3;
    const p = curve(t);
    const T = norm(sub(curve(t + h), curve(t - h)));
    const A = sub(sub(curve(t + h), p), sub(p, curve(t - h)));
    const B = norm(cross(T, A));
    const N = cross(B, T);
    for (let j = 0; j <= SIDES; j++) {
      const a = j / SIDES * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const n = [N[0] * c + B[0] * s, N[1] * c + B[1] * s, N[2] * c + B[2] * s];
      data.set([p[0] + n[0] * RADIUS, p[1] + n[1] * RADIUS, p[2] + n[2] * RADIUS, n[0], n[1], n[2], u], k);
      k += 7;
    }
  }
  const index = new Uint32Array(SEG * SIDES * 6);
  k = 0;
  for (let i = 0; i < SEG; i++) for (let j = 0; j < SIDES; j++) {
    const a = i * (SIDES + 1) + j, b = a + SIDES + 1;
    index.set([a, b, a + 1, a + 1, b, b + 1], k);
    k += 6;
  }

  // ---- Shaders ----------------------------------------------------------------
  const vs = `#version 300 es
  in vec3 pos; in vec3 nrm; in float u;
  uniform mat3 rot; uniform float scale, aspect;
  out vec3 vN; out vec3 vP; out float vU;
  void main() {
    vec3 p = rot * pos;
    vN = rot * nrm; vP = p; vU = u;
    float w = 1.0 - p.z * 0.045;               // gentle perspective
    gl_Position = vec4(p.x * scale / aspect, p.y * scale, -p.z * 0.1, w);
  }`;
  const fs = `#version 300 es
  precision highp float;
  in vec3 vN; in vec3 vP; in float vU;
  uniform vec3 front, edge, line, warmFront, warmEdge, warmLine;
  uniform float band, rings, dpr;
  out vec4 color;
  void main() {
    vec3 n = normalize(vN);
    float facing = clamp(n.z, 0.0, 1.0);
    float light = clamp(dot(n, normalize(vec3(-0.45, -0.35, 0.82))), 0.0, 1.0);
    float shade = clamp(0.04 + 0.72 * pow(facing, 0.6) + 0.22 * light, 0.0, 1.0);

    float d = abs(fract(vU - band + 0.5) - 0.5);       // distance along the knot to the band
    float warm = 1.0 - smoothstep(0.045, 0.05, d);

    vec3 fill = mix(mix(edge, front, shade), mix(warmEdge, warmFront, shade), warm);
    vec3 ink = mix(line, warmLine, warm);

    float x = vU * rings;
    float aa = max(fwidth(x), 1e-4);
    float dist = abs(fract(x) - 0.5) * 2.0 * 0.5 / aa;  // pixels to the nearest ring
    float px = 0.5 * dpr;
    float stroke = 1.0 - smoothstep(px - 0.5, px + 0.5, dist);
    stroke = mix(stroke, 0.85, smoothstep(0.3, 0.7, aa)); // rings packed tighter than a pixel read as solid
    color = vec4(mix(fill, ink, stroke), 1.0);
  }`;
  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  const prog = gl.createProgram();
  try {
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (error) {
    figure.dataset.knotStatus = 'shader-error';
    console.warn('Knot figure falls back to the image:', error);
    return;
  }
  gl.useProgram(prog);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  [['pos', 3, 0], ['nrm', 3, 12], ['u', 1, 24]].forEach(([name, size, offset]) => {
    const loc = gl.getAttribLocation(prog, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 28, offset);
  });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
  const U = {};
  ['rot', 'scale', 'aspect', 'front', 'edge', 'line', 'warmFront', 'warmEdge', 'warmLine', 'band', 'rings', 'dpr']
    .forEach(name => { U[name] = gl.getUniformLocation(prog, name); });
  gl.uniform1f(U.rings, RINGS);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  // ---- Colours follow the site theme -----------------------------------------
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const palettes = {
    light: {front: '#f7fcfa', edge: '#9ccfc6', line: '#0b5d58', warmFront: '#fff1e6', warmEdge: '#f6c9ab', warmLine: '#c55228'},
    dark: {front: '#2d5d60', edge: '#0f2c31', line: '#86e2cf', warmFront: '#6a3a26', warmEdge: '#2e1d18', warmLine: '#ff9864'},
  };
  function applyTheme() {
    const p = palettes[document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'];
    Object.entries(p).forEach(([name, value]) => gl.uniform3fv(U[name], hex(value)));
    dirty = true;
  }

  // ---- Rotation state ----------------------------------------------------------
  const mul = (a, b) => {
    const r = new Array(9);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)
      r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
    return r;
  };
  const axisAngle = (x, y, angle) => {               // rotation about (x, y, 0), unit length
    const c = Math.cos(angle), s = Math.sin(angle), t = 1 - c;
    return [t * x * x + c, t * x * y, y * s,
            t * x * y, t * y * y + c, -x * s,
            -y * s, x * s, c];
  };
  const orthonormal = m => {                          // keep floating-point drift out
    let a = norm([m[0], m[3], m[6]]), b = [m[1], m[4], m[7]];
    const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    b = norm([b[0] - d * a[0], b[1] - d * a[1], b[2] - d * a[2]]);
    const c = cross(a, b);
    return [a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]];
  };
  let rot = mul(axisAngle(1, 0, 0.32), axisAngle(0, 1, -0.28));
  let vx = 0, vy = 0;                                 // spin velocity, radians per second
  const IDLE = 0.16;
  let band = 0.62, dirty = true;

  function spin(dx, dy) {
    const angle = Math.hypot(dx, dy);
    if (angle < 1e-6) return;
    rot = orthonormal(mul(axisAngle(dy / angle, dx / angle, angle), rot));
    dirty = true;
  }

  // ---- Dragging ----------------------------------------------------------------
  let drag = null;
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY, t: event.timeStamp};
    vx = vy = 0;
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('grabbing');
    figure.classList.add('touched');
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const speed = 3.2 / (figure.clientWidth || 1);           // a full-width drag is about half a turn
    const dx = (event.clientX - drag.x) * speed, dy = (event.clientY - drag.y) * speed;
    const dt = Math.max((event.timeStamp - drag.t) / 1000, 1 / 240);
    spin(dx, dy);
    vx = vx * 0.3 + dx / dt * 0.7;
    vy = vy * 0.3 + dy / dt * 0.7;
    Object.assign(drag, {x: event.clientX, y: event.clientY, t: event.timeStamp});
    wake();
  });
  const release = event => {
    if (!drag || event.pointerId !== drag.id) return;
    if (event.timeStamp - drag.t > 80) vx = vy = 0;   // held still before letting go
    drag = null;
    canvas.classList.remove('grabbing');
    wake();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  // ---- Render loop -------------------------------------------------------------
  let visible = true, frame = 0, last = 0, ready = false;
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const box = figure.getBoundingClientRect();
    const w = Math.min(Math.round(box.width * dpr), 2048), h = Math.min(Math.round(box.height * dpr), 2048);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      gl.uniform1f(U.dpr, dpr);
      dirty = true;
    }
  }
  function draw() {
    resize();
    if (gl.isContextLost() || !canvas.width || !canvas.height) return;
    // Upload column-major data explicitly; avoid transpose driver differences.
    gl.uniformMatrix3fv(U.rot, false, [rot[0], rot[3], rot[6], rot[1], rot[4], rot[7], rot[2], rot[5], rot[8]]);
    gl.uniform1f(U.scale, 1 / 3.75);
    gl.uniform1f(U.aspect, canvas.width / canvas.height || 1);
    gl.uniform1f(U.band, band);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_INT, 0);
    dirty = false;
    if (!ready) {
      if (gl.getError() !== gl.NO_ERROR) { figure.dataset.knotStatus = 'draw-error'; return; }
      figure.dataset.knotStatus = 'live';
      canvas.style.touchAction = 'pan-y';
      ready = true;
      figure.classList.add('live');
      const img = figure.querySelector('img');
      if (img) img.style.opacity = '0';
    }
  }
  function tick(now) {
    frame = 0;
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    const calm = still.matches;
    if (!drag) {
      const friction = Math.exp(-dt * 2.2);
      vx *= friction;
      vy *= friction;
      const idle = calm ? 0 : IDLE;
      // ease back towards the slow idle turn once a flick has died down
      if (Math.hypot(vx, vy) < idle) vx += (idle - vx) * Math.min(dt * 1.5, 1);
      spin(vx * dt, vy * dt);
      if (!calm) { band = (band + dt * 0.012) % 1; dirty = true; }
    }
    if (dirty) draw();
    const moving = drag || Math.hypot(vx, vy) > 1e-3 || !calm;
    if (visible && !document.hidden && moving) frame = requestAnimationFrame(tick);
    else last = 0;
  }
  function wake() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }

  if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible) wake();
  }).observe(figure);
  document.addEventListener('visibilitychange', wake);
  new MutationObserver(() => { applyTheme(); draw(); }).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  if ('ResizeObserver' in window) new ResizeObserver(() => { dirty = true; if (ready) draw(); }).observe(figure);
  else window.addEventListener('resize', () => { dirty = true; wake(); });
  if (still.addEventListener) still.addEventListener('change', wake);
  else if (still.addListener) still.addListener(wake);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    figure.classList.remove('live');
    figure.dataset.knotStatus = 'context-lost';
    canvas.style.opacity = '0';
    canvas.style.pointerEvents = 'none';
    const img = figure.querySelector('img');
    if (img) img.style.opacity = '';
  });

  figure.append(canvas);
  const hint = document.createElement('span');
  hint.className = 'hint';
  hint.textContent = 'Drag to turn';
  figure.append(hint);
  applyTheme();
  draw();
  wake();
})();
