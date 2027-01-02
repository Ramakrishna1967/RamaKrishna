/* Purple watercolor fluid cursor trail — exact daikifujita.com style (raw WebGL1, no deps).
   - Semi-Lagrangian advection of dye + velocity in ping-pong framebuffers.
   - Deep royal indigo-violet -> electric violet -> soft lavender marbled core
     surrounded by a crisp, luminous pure-white glowing outer halo.
   - Subtle organic edge turbulence & pigment blotches (zero sterile blur blob).
   - Premultiplied alpha output for zero dark/gray edge halos on light paper.
   - Sits behind text/cards on light sections (z-index: 1), refracts LIVE through
     the 3D optical ice block (via window.__paintCanvas), AND mirrors cleanly via
     a clipped screen-blended 2D layer across dark sections (SHADOW & Awards) so
     the purple cursor flow works seamlessly across the entire landing page.
   - Mouse/pen only (touch drag won't fight scrolling). Pauses when idle/hidden.
   - Disabled automatically under prefers-reduced-motion. */
"use strict";
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var canvas = document.createElement("canvas");
  canvas.className = "a12-paint";
  canvas.setAttribute("aria-hidden", "true");
  var sky = document.querySelector(".a7-sky");
  if (sky && sky.parentNode) sky.parentNode.insertBefore(canvas, sky.nextSibling);
  else document.body.insertBefore(canvas, document.body.firstChild);

  /* Dark-section mirror canvas (SHADOW & Awards: adaptive electric glacial-violet/cyan aurora!) */
  var darkCanvas = document.createElement("canvas");
  darkCanvas.setAttribute("aria-hidden", "true");
  darkCanvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:3;pointer-events:none;mix-blend-mode:screen;opacity:0.44;filter:hue-rotate(-26deg) saturate(1.22) brightness(1.06);clip-path:inset(100% 0 0 0);will-change:clip-path;";
  document.body.appendChild(darkCanvas);
  var dCtx = darkCanvas.getContext("2d");

  var gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true,
    depth: false,
    stencil: false,
    antialias: false
  });
  if (!gl) { console.warn("[paint] WebGL unavailable, trail disabled"); return; }

  window.__paintCanvas = canvas;
  window.__paintHasDye = false;

  /* ---------- shaders ---------- */
  var VERT = "attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }";

  var ADV_FRAG = [
    "precision highp float;",
    "uniform sampler2D uTex; uniform sampler2D uVel;",
    "uniform float uDecay; uniform float uDt;",
    "varying vec2 vUv;",
    "void main(){",
    "  vec2 vel = texture2D(uVel, vUv).rg * 2.0 - 1.0;",
    "  vec2 uv = clamp(vUv - vel * uDt, vec2(0.001), vec2(0.999));",
    "  vec4 c = texture2D(uTex, uv);",
    "  gl_FragColor = vec4(c.rgb * uDecay, c.a);",
    "}"
  ].join("\n");

  var DYE_SPLAT_FRAG = [
    "precision highp float;",
    "uniform sampler2D uTex; uniform vec3 uColor; uniform vec2 uPoint;",
    "uniform float uRadius; uniform float uAspect; uniform float uSeed;",
    "varying vec2 vUv;",
    "float hash21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }",
    "float vn(vec2 p){",
    "  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);",
    "  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),",
    "             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);",
    "}",
    "void main(){",
    "  vec2 d = vUv - uPoint; d.x *= uAspect;",
    "  /* Slightly organic irregular splash so the brush feels liquid, not rigid circles */",
    "  float n = vn(d * 22.0 + vec2(uSeed, uSeed * 0.73)) * 0.34 + vn(d * 48.0 - uSeed * 1.3) * 0.16;",
    "  float dist2 = dot(d, d) * (0.86 + n * 0.42);",
    "  float fall = exp(-dist2 / uRadius);",
    "  vec4 base = texture2D(uTex, vUv);",
    "  vec3 next = min(vec3(1.85), base.rgb + uColor * fall);",
    "  gl_FragColor = vec4(next, 1.0);",
    "}"
  ].join("\n");

  var VEL_SPLAT_FRAG = [
    "precision highp float;",
    "uniform sampler2D uTex; uniform vec2 uForce; uniform vec2 uPoint;",
    "uniform float uRadius; uniform float uAspect;",
    "varying vec2 vUv;",
    "void main(){",
    "  vec2 d = vUv - uPoint; d.x *= uAspect;",
    "  float fall = exp(-dot(d, d) / uRadius);",
    "  vec2 base = texture2D(uTex, vUv).rg * 2.0 - 1.0;",
    "  vec2 v = clamp(base + uForce * fall, vec2(-1.0), vec2(1.0));",
    "  gl_FragColor = vec4(v * 0.5 + 0.5, 0.0, 1.0);",
    "}"
  ].join("\n");

  /* Display pass: organic marbled violet watercolor core + crisp pure-white glowing halo! */
  var DISPLAY_FRAG = [
    "precision highp float;",
    "uniform sampler2D uTex; uniform vec2 uTexel; uniform float uTime; uniform float uAspect;",
    "varying vec2 vUv;",
    "float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }",
    "float vn(vec2 p){",
    "  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);",
    "  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),",
    "             mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);",
    "}",
    "float fbm(vec2 p){",
    "  return vn(p) * 0.55 + vn(p * 2.13 + 3.7) * 0.30 + vn(p * 4.27 - 1.9) * 0.15;",
    "}",
    "void main(){",
    "  vec2 aspUv = vec2(vUv.x * uAspect, vUv.y);",
    "  float edgeN = fbm(aspUv * 18.0 + vec2(uTime * 0.08, -uTime * 0.05));",
    "  float edgeN2 = fbm(aspUv * 40.0 - vec2(uTime * 0.06, uTime * 0.09));",
    "  vec2 warp = (vec2(edgeN, edgeN2) - 0.5) * uTexel * 6.0;",
    "  vec2 wuv = clamp(vUv + warp, vec2(0.001), vec2(0.999));",
    "",
    "  float d0 = texture2D(uTex, wuv).b;",
    "  float d1 = (texture2D(uTex, wuv + vec2(uTexel.x * 3.0, 0.0)).b",
    "            + texture2D(uTex, wuv - vec2(uTexel.x * 3.0, 0.0)).b",
    "            + texture2D(uTex, wuv + vec2(0.0, uTexel.y * 3.0)).b",
    "            + texture2D(uTex, wuv - vec2(0.0, uTexel.y * 3.0)).b) * 0.25;",
    "  float d2 = (texture2D(uTex, wuv + vec2(uTexel.x * 6.5, uTexel.y * 4.2)).b",
    "            + texture2D(uTex, wuv - vec2(uTexel.x * 6.5, uTexel.y * 4.2)).b",
    "            + texture2D(uTex, wuv + vec2(-uTexel.x * 6.5, uTexel.y * 4.2)).b",
    "            + texture2D(uTex, wuv + vec2(uTexel.x * 6.5, -uTexel.y * 4.2)).b) * 0.25;",
    "",
    "  float field = max(d0, d1 * 0.85);",
    "  float haloField = max(d1, d2 * 0.92);",
    "  float nField = field + (edgeN - 0.5) * 0.09 + (edgeN2 - 0.5) * 0.045;",
    "",
    "  /* Early exit for clean empty background */",
    "  if (haloField < 0.012 && nField < 0.012) { gl_FragColor = vec4(0.0); return; }",
    "",
    "  /* Crisp luminous white halo hugging the outer border of the purple stroke (no wide chalky fog!) */",
    "  float outerGlow = smoothstep(0.032, 0.22, haloField + (edgeN2 - 0.5) * 0.03);",
    "  /* Solid organic purple ink body with feathered painterly rim */",
    "  float bodyMask = smoothstep(0.11, 0.27, nField);",
    "  float rimBand = clamp(smoothstep(0.06, 0.20, haloField) - bodyMask * 0.85, 0.0, 1.0);",
    "",
    "  /* Watercolor pigment marbling inside the violet stroke (deep indigo -> electric violet -> glowing lavender) */",
    "  float blotch = fbm(aspUv * 12.0 + vec2(1.4, -2.3) + uTime * 0.04);",
    "  float speck = vn(aspUv * 54.0 + vec2(uTime * 0.02, 0.0));",
    "  vec3 deepIndigo = vec3(0.28, 0.19, 0.72);",
    "  vec3 royalViolet = vec3(0.42, 0.31, 0.88);",
    "  vec3 glowLav = vec3(0.66, 0.54, 1.00);",
    "  float coreSwirl = smoothstep(0.30, 0.82, blotch) * 0.75 + smoothstep(0.48, 0.95, nField) * 0.35;",
    "  vec3 pigment = mix(deepIndigo, royalViolet, smoothstep(0.20, 0.65, blotch));",
    "  pigment = mix(pigment, glowLav, clamp(coreSwirl * 0.62 + smoothstep(0.76, 0.96, speck) * 0.14, 0.0, 0.78));",
    "",
    "  /* Slight white bleed right at the purple rim edge */",
    "  vec3 pureWhite = vec3(1.00, 1.00, 1.00);",
    "  vec3 col = mix(pureWhite, pigment, bodyMask);",
    "  col = mix(col, pureWhite, clamp(rimBand * 0.75, 0.0, 1.0) * (1.0 - bodyMask * 0.82));",
    "  float alpha = clamp(max(outerGlow * 0.92, bodyMask * 0.94), 0.0, 0.95);",
    "",
    "  /* Premultiplied alpha output -> ZERO dark halos on light paper or dark sections! */",
    "  gl_FragColor = vec4(col * alpha, alpha);",
    "}"
  ].join("\n");

  function compile(type, src, tag) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn("[paint:" + tag + "]", gl.getShaderInfoLog(s)); }
    return s;
  }
  function makeProg(frag, tag) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT, tag + "-vert"));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, frag, tag));
    gl.linkProgram(p);
    return p;
  }
  var advProg = makeProg(ADV_FRAG, "advect");
  var dyeProg = makeProg(DYE_SPLAT_FRAG, "dye");
  var velProg = makeProg(VEL_SPLAT_FRAG, "vel");
  var dispProg = makeProg(DISPLAY_FRAG, "display");

  var quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  function bindQuad(prog) {
    gl.useProgram(prog);
    var loc = gl.getAttribLocation(prog, "aPos");
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  }

  gl.disable(gl.BLEND);

  /* ---------- simulation buffers ---------- */
  var SIM = 0.5;
  var simW = 2, simH = 2;
  function makeFBO(w, h) {
    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    var fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { tex: tex, fbo: fbo };
  }
  var dyeA = null, dyeB = null, velA = null, velB = null;
  function allocSim() {
    [dyeA, dyeB, velA, velB].forEach(function (f) {
      if (f) { gl.deleteTexture(f.tex); gl.deleteFramebuffer(f.fbo); }
    });
    simW = Math.max(96, Math.floor(window.innerWidth * SIM));
    simH = Math.max(96, Math.floor(window.innerHeight * SIM));
    dyeA = makeFBO(simW, simH); dyeB = makeFBO(simW, simH);
    velA = makeFBO(simW, simH); velB = makeFBO(simW, simH);
    [velA, velB].forEach(function (v) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, v.fbo);
      gl.clearColor(0.5, 0.5, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clearColor(0, 0, 0, 0);
  }
  function resize() {
    var w = Math.max(2, window.innerWidth), h = Math.max(2, window.innerHeight);
    canvas.width = w; canvas.height = h;
    darkCanvas.width = w; darkCanvas.height = h;
    allocSim();
    lastSplatT = 0;
    window.__paintHasDye = false;
  }

  function advect(src, vel, dst, decay, dt) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
    gl.viewport(0, 0, simW, simH);
    bindQuad(advProg);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(gl.getUniformLocation(advProg, "uTex"), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, vel.tex);
    gl.uniform1i(gl.getUniformLocation(advProg, "uVel"), 1);
    gl.uniform1f(gl.getUniformLocation(advProg, "uDecay"), decay);
    gl.uniform1f(gl.getUniformLocation(advProg, "uDt"), dt);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.activeTexture(gl.TEXTURE0);
  }

  var aspect = 1, splatSeed = 0;
  function splatDye(uv, radiusPx, amt) {
    aspect = simW / simH;
    var sigma = radiusPx / simH;
    splatSeed = (splatSeed + 1.37) % 100.0;
    gl.bindFramebuffer(gl.FRAMEBUFFER, dyeB.fbo);
    gl.viewport(0, 0, simW, simH);
    bindQuad(dyeProg);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dyeA.tex);
    gl.uniform1i(gl.getUniformLocation(dyeProg, "uTex"), 0);
    gl.uniform3f(gl.getUniformLocation(dyeProg, "uColor"), 0.42 * amt, 0.30 * amt, 1.00 * amt);
    gl.uniform2f(gl.getUniformLocation(dyeProg, "uPoint"), uv[0], uv[1]);
    gl.uniform1f(gl.getUniformLocation(dyeProg, "uRadius"), sigma * sigma);
    gl.uniform1f(gl.getUniformLocation(dyeProg, "uAspect"), aspect);
    gl.uniform1f(gl.getUniformLocation(dyeProg, "uSeed"), splatSeed);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    var t = dyeA; dyeA = dyeB; dyeB = t;
  }
  function splatVel(uv, force, radiusPx) {
    aspect = simW / simH;
    var sigma = radiusPx / simH;
    gl.bindFramebuffer(gl.FRAMEBUFFER, velB.fbo);
    gl.viewport(0, 0, simW, simH);
    bindQuad(velProg);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, velA.tex);
    gl.uniform1i(gl.getUniformLocation(velProg, "uTex"), 0);
    gl.uniform2f(gl.getUniformLocation(velProg, "uForce"), force[0], force[1]);
    gl.uniform2f(gl.getUniformLocation(velProg, "uPoint"), uv[0], uv[1]);
    gl.uniform1f(gl.getUniformLocation(velProg, "uRadius"), sigma * sigma);
    gl.uniform1f(gl.getUniformLocation(velProg, "uAspect"), aspect);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    var t = velA; velA = velB; velB = t;
  }

  function syncDarkLayer(hasDye) {
    if (!dCtx) return;
    var dreamEl = document.getElementById("dream-mode");
    var awardsEl = document.getElementById("awards");
    if (!dreamEl && !awardsEl) return;
    var vh = window.innerHeight;
    var topY = vh, botY = 0;
    if (dreamEl) { var dr = dreamEl.getBoundingClientRect(); topY = Math.min(topY, dr.top); botY = Math.max(botY, dr.bottom); }
    if (awardsEl) { var ar = awardsEl.getBoundingClientRect(); topY = Math.min(topY, ar.top); botY = Math.max(botY, ar.bottom); }
    var visTop = Math.max(0, topY), visBot = Math.min(vh, botY);
    if (visBot <= visTop || !hasDye) {
      darkCanvas.style.clipPath = "inset(100% 0 0 0)";
      return;
    }
    darkCanvas.style.clipPath = "inset(" + visTop.toFixed(1) + "px 0 " + Math.max(0, vh - visBot).toFixed(1) + "px 0)";
    dCtx.clearRect(0, 0, darkCanvas.width, darkCanvas.height);
    dCtx.drawImage(canvas, 0, 0, darkCanvas.width, darkCanvas.height);
  }

  var simStart = performance.now();
  function display(now) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    bindQuad(dispProg);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dyeA.tex);
    gl.uniform1i(gl.getUniformLocation(dispProg, "uTex"), 0);
    gl.uniform2f(gl.getUniformLocation(dispProg, "uTexel"), 1 / simW, 1 / simH);
    gl.uniform1f(gl.getUniformLocation(dispProg, "uTime"), ((now || performance.now()) - simStart) * 0.001);
    gl.uniform1f(gl.getUniformLocation(dispProg, "uAspect"), canvas.width / Math.max(1, canvas.height));
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    syncDarkLayer(window.__paintHasDye);
  }

  /* ---------- pointer painting ---------- */
  var lastX = null, lastY = null, lastMoveT = 0, lastUV = [0, 0], lastDir = [0, 0], lastSplatT = 0;
  var userMoved = false, introStarted = false, introStart = 0, introDone = false, introLastUV = null;
  function toUV(cx, cy) { return [cx / window.innerWidth, 1 - cy / window.innerHeight]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  var introProg = 0, introLastFrame = 0;
  function stepIntroSwirl(now) {
    if (introDone || userMoved || window.scrollY > 120) { introDone = true; return; }
    if (!introStarted) {
      var mainEl = document.getElementById("main");
      if (!mainEl || !mainEl.classList.contains("a7-in")) return;
      introStarted = true;
      introStart = now + 80;
      introLastFrame = introStart;
    }
    if (now < introStart) return;
    var dt = Math.min(0.08, Math.max(0.016, (now - introLastFrame) * 0.001));
    introLastFrame = now;
    introProg = Math.min(1.0, introProg + dt / 0.85);
    var p = introProg;
    var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    /* Graceful diagonal signature S-curve sweeping directly behind the hero ice block */
    var ux = 0.80 - 0.56 * e + Math.sin(e * Math.PI * 2.0) * 0.045;
    var uy = 0.84 - 0.66 * e - Math.sin(e * Math.PI) * 0.04;
    var uv = [ux, uy];
    var fromUV = introLastUV || uv;
    var dx = uv[0] - fromUV[0], dy = uv[1] - fromUV[1];
    var len = Math.hypot(dx, dy);
    var steps = Math.max(1, Math.min(18, Math.ceil(len * 110)));
    var dirX = len > 0.0001 ? dx / len : -0.7;
    var dirY = len > 0.0001 ? dy / len : -0.7;
    for (var s = 1; s <= steps; s++) {
      var t = s / steps;
      var puv = [fromUV[0] + dx * t, fromUV[1] + dy * t];
      var mScale = window.innerWidth < 760 ? 0.58 : 1.0;
      splatDye(puv, (21 - 5 * Math.sin(e * Math.PI)) * mScale, 0.22);
      splatVel(puv, [dirX * 0.26, dirY * 0.26], 30 * mScale);
    }
    lastDir = [dirX, dirY];
    introLastUV = uv;
    lastSplatT = now;
    window.__paintHasDye = true;
    display(now);
    if (introProg >= 1.0) introDone = true;
  }

  window.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    userMoved = true;
    var cx = e.clientX, cy = e.clientY;
    if (lastX === null) { lastX = cx; lastY = cy; lastMoveT = performance.now(); return; }
    var dx = cx - lastX, dy = cy - lastY;
    var dist = Math.hypot(dx, dy);
    lastMoveT = performance.now();
    if (dist < 1) return;
    var steps = Math.min(28, Math.ceil(dist / 6));
    var dirUVx = dx / window.innerWidth, dirUVy = -dy / window.innerHeight;
    var len = Math.hypot(dirUVx, dirUVy) || 1;
    dirUVx /= len; dirUVy /= len;
    var speedF = clamp(dist / 95, 0, 1);
    var forceMag = 0.14 + 0.42 * speedF;
    /* Bold lush stroke matching daikifujita.com screenshots */
    var dyeAmt = 0.25 - 0.07 * speedF;
    var radiusPx = 21 - 8 * speedF;
    for (var s = 1; s <= steps; s++) {
      var t = s / steps;
      var uv = toUV(lastX + dx * t, lastY + dy * t);
      splatDye(uv, radiusPx, dyeAmt);
      splatVel(uv, [dirUVx * forceMag, dirUVy * forceMag], radiusPx * 1.45);
    }
    lastDir = [dirUVx, dirUVy];
    lastUV = toUV(cx, cy);
    lastX = cx; lastY = cy;
    lastSplatT = performance.now();
    window.__paintHasDye = true;
    display(lastSplatT);
  }, { passive: true });

  window.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "touch") return;
    var uv = toUV(e.clientX, e.clientY);
    splatDye(uv, 30, 0.50);
    splatDye(uv, 18, 0.42);
    splatVel(uv, [lastDir[0] * 1.0, lastDir[1] * 1.0], 40);
    lastUV = uv; lastSplatT = performance.now();
    window.__paintHasDye = true;
    display(lastSplatT);
  }, { passive: true });

  window.addEventListener("pointerleave", function () { lastX = null; lastY = null; });
  window.addEventListener("scroll", function () { syncDarkLayer(window.__paintHasDye); }, { passive: true });

  /* ---------- frame loop ---------- */
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || !dyeA) return;
    stepIntroSwirl(now);
    if (now - lastMoveT < 180 && lastX !== null) {
      splatDye(lastUV, 20, 0.065);
      splatVel(lastUV, [lastDir[0] * 0.18, lastDir[1] * 0.18], 30);
      lastSplatT = now;
      window.__paintHasDye = true;
    }
    if (!window.__paintHasDye) return;
    if (now - lastSplatT > 5500) {
      /* Cleanly clear residue once completely faded out */
      gl.bindFramebuffer(gl.FRAMEBUFFER, dyeA.fbo); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (dCtx) { dCtx.clearRect(0, 0, darkCanvas.width, darkCanvas.height); darkCanvas.style.clipPath = "inset(100% 0 0 0)"; }
      window.__paintHasDye = false;
      return;
    }
    advect(velA, velA, velB, 0.955, 0.011);
    var tv = velA; velA = velB; velB = tv;
    advect(dyeA, velA, dyeB, 0.980, 0.011);
    var td = dyeA; dyeA = dyeB; dyeB = td;
    display(now);
  }

  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(frame);
})();
