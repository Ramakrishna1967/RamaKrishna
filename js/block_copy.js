/* Persistent ice-block layer â€” mirrors the original: ONE ice chunk floating
   over the awake page on a fixed WebGL canvas. It sits center-frame over the
   hero title, travels to the right side as you scroll, shrinks/shatters into
   shards at Works, re-forms dark at Awards, and settles top-right at Contact.
   Lazy-loaded after the preloader is entered (awake page stays light). */
import * as THREE from "../assets/vendor/three.module.js";

(function () {
  "use strict";
  var canvas = document.getElementById("heroCanvas");
  var ringEl = document.getElementById("orbitRing");
  var ringTextEl = document.getElementById("orbitTextPath");
  if (!canvas || !canvas.getContext) return;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(58, 1, 0.1, 120);
  camera.position.set(0, 0, 15);
  camera.lookAt(0, 0, 0);

  /* environment reflections from generated gradient cubes (rainbow flecks) */
  function envCanvas(hueA, hueB, spots) {
    var c = document.createElement("canvas"); c.width = c.height = 256;
    var g = c.getContext("2d");
    var grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, hueA); grad.addColorStop(1, hueB);
    g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
    g.fillStyle = "rgba(255,255,255,.95)";
    g.beginPath(); g.arc(128, 60, 42, 0, 6.29); g.fill();
    spots.forEach(function (s) {
      var rg = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      rg.addColorStop(0, s.col); rg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = rg; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 6.29); g.fill();
    });
    return c;
  }
  var spotCols = ["rgba(125,249,255,.9)", "rgba(255,79,163,.9)", "rgba(255,227,143,.9)", "rgba(120,140,255,.9)"];
  var faces = [];
  for (var f = 0; f < 6; f++) {
    faces.push(envCanvas(f % 2 ? "#24304f" : "#5a6d8f", f % 2 ? "#0d1226" : "#202c47",
      spotCols.map(function (col, i) { return { x: 40 + ((f * 53 + i * 71) % 180), y: 50 + ((f * 37 + i * 59) % 160), r: 44, col: col }; })));
  }
  var envTex = new THREE.CubeTexture(faces);
  envTex.needsUpdate = true;
  var pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromCubemap(envTex).texture;

  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  var key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(6, 10, 8); scene.add(key);
  var rim = new THREE.DirectionalLight(0x7df9ff, 1.4); rim.position.set(-8, 3, 6); scene.add(rim);
  var warm = new THREE.PointLight(0xff9a6a, 18, 40); warm.position.set(-5, -6, 6); scene.add(warm);

  /* irregular ice chunk: displaced icosahedron, flat facets */
  function makeChunkGeo(radius, seed) {
    var geo = new THREE.IcosahedronGeometry(radius, 2);
    var pos = geo.attributes.position;
    var v = new THREE.Vector3();
    function noise(x, y, z) {
      return Math.sin(x * 2.1 + seed) * 0.5 + Math.sin(y * 3.3 + seed * 1.7) * 0.3 +
        Math.sin(z * 4.1 + seed * 0.6) * 0.35 + Math.sin((x + y) * 5.2 + seed) * 0.18;
    }
    for (var i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      var d = 1 + noise(v.x, v.y, v.z) * 0.34;
      v.multiplyScalar(d);
      v.y *= 1.18; /* taller than wide, like the reference chunk */
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  var iceMat = new THREE.MeshPhysicalMaterial({
    color: 0xc4dcee, metalness: 0, roughness: 0.05,
    transmission: 0.78, thickness: 3.4, ior: 1.31,
    attenuationColor: new THREE.Color(0x7fa8cf), attenuationDistance: 1.3,
    clearcoat: 0.9, clearcoatRoughness: 0.18,
    iridescence: 0.85, iridescenceIOR: 1.32, iridescenceThicknessRange: [120, 620],
    flatShading: true, transparent: true, opacity: 0.97,
    envMapIntensity: 2.2, specularIntensity: 1.35
  });
  var block = new THREE.Mesh(makeChunkGeo(2.55, 3.1), iceMat);
  scene.add(block);
  /* dark crystal core inside â€” gives the chunk its smoky depth + contrast */
  var coreMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a2738, metalness: 0.15, roughness: 0.22,
    clearcoat: 1, clearcoatRoughness: 0.3, flatShading: true,
    envMapIntensity: 1.2, transparent: true, opacity: 0.92
  });
  var core = new THREE.Mesh(makeChunkGeo(1.35, 7.7), coreMat);
  core.rotation.set(0.7, 1.3, 0.4);
  block.add(core);

  /* crack lines overlay, revealed while hold-to-dream charges */
  var crackLines = new THREE.LineSegments(
    new THREE.EdgesGeometry(makeChunkGeo(2.58, 3.1), 18),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 })
  );
  block.add(crackLines);

  /* soft light pool under the block */
  function glowTexture() {
    var c = document.createElement("canvas"); c.width = c.height = 256;
    var g = c.getContext("2d");
    var rg = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    rg.addColorStop(0, "rgba(255,255,255,.85)");
    rg.addColorStop(0.35, "rgba(210,230,255,.35)");
    rg.addColorStop(1, "rgba(210,230,255,0)");
    g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
    var t = new THREE.CanvasTexture(c);
    return t;
  }
  var glow = new THREE.Mesh(
    new THREE.PlaneGeometry(7.5, 3.4),
    new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0xa9c4de, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  scene.add(glow);

  /* mini shards that appear around the Works slides */
  var shards = [];
  for (var si = 0; si < 7; si++) {
    var sm = new THREE.Mesh(makeChunkGeo(0.32 + Math.random() * 0.3, si * 1.7 + 1), iceMat);
    sm.userData = {
      x: -11 + Math.random() * 22, y: -4.5 + Math.random() * 9,
      ph: Math.random() * 6.28, drift: 0.3 + Math.random() * 0.7
    };
    sm.scale.setScalar(0.001);
    scene.add(sm);
    shards.push(sm);
  }

  /* ---------- scroll choreography ---------- */
  /* anchors: pos (x,y), scale, form (non-uniform), rotZ, rotY target offset */
  var KEYS = {
    hero:       { x: 0.4,  y: 0.2,  s: 1.15, form: [1, 1.08, 0.92], rz: 0.12,  ry: 0.0,  dark: 0, ring: "A DAY Â· INTERACTIVE EXPERIENCE âœ¦ PORTFOLIO V2 Â· 2026 âœ¦ D-LAB Â· EXPERIMENTAL âœ¦ " },
    about:      { x: 9.2,  y: -0.6, s: 0.62, form: [1, 1.12, 0.9],  rz: 0.55,  ry: 0.7,  dark: 0, ring: "ABOUT Â· WEB Â· MOTION Â· 3D Â· UI/UX âœ¦ " },
    disciplines:{ x: 9.6,  y: -1.2, s: 0.58, form: [1.25, 0.82, 0.95], rz: 1.35, ry: 1.5, dark: 0, ring: "WEB DESIGN âœ¦ UI/UX âœ¦ 3D âœ¦ INTERACTION âœ¦ MOTION âœ¦ LOGO & GRAPHIC âœ¦ " },
    works:      { x: -14,  y: 0.5,  s: 0.5,  form: [1, 1, 1],      rz: 0.4,   ry: 2.6,  dark: 0, ring: "SELECTED WORKS âœ¦ OPEN THE MEMORY âœ¦ " },
    dream:      { x: 8.5,  y: 0.4,  s: 0.66, form: [1, 1.1, 0.92], rz: 0.2,   ry: 3.4,  dark: 1, ring: "THERE IS ANOTHER WAY TO SEE THIS ARCHIVE âœ¦ ENTER THE DREAM âœ¦ " },
    awards:     { x: 9.4,  y: -0.4, s: 0.64, form: [0.95, 1.15, 0.9], rz: 0.3, ry: 4.2, dark: 1, ring: "CSS WINNER Â· CSS DESIGN AWARDS Â· THE FWA Â· MUZLI âœ¦ " },
    contact:    { x: 8.6,  y: 3.4,  s: 0.66, form: [1, 1.15, 0.9], rz: 0.45,  ry: 5.0,  dark: 0, ring: "THE NEXT MEMORY âœ¦ SAY HELLO âœ¦ YOUR PROJECT âœ¦ " }
  };
  var ORDER = ["hero", "about", "disciplines", "works", "dream", "awards", "contact"];
  var IDS = { hero: null, about: "about", disciplines: "disciplines", works: "work", dream: "dream-mode", awards: "awards", contact: "contact" };
  var els = {};
  ORDER.forEach(function (k) { els[k] = IDS[k] ? document.getElementById(IDS[k]) : document.querySelector("[data-hero]"); });

  function mix(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  /* Scroll anchors: each key takes over when its section top reaches
     ~65% of the viewport. Pose blends over half a viewport of scroll
     BEFORE the anchor, so the hero pose holds still at load. */
  var anchors = null;
  function computeAnchors() {
    anchors = ORDER.map(function (k) {
      var el = els[k];
      if (!el) return 0;
      var top = el.getBoundingClientRect().top + window.scrollY;
      return Math.max(0, top - window.innerHeight * 0.35);
    });
    anchors[0] = 0;
  }
  computeAnchors();
  window.addEventListener("resize", computeAnchors);
  window.addEventListener("load", computeAnchors);
  setTimeout(computeAnchors, 1200);
  function currentPose() {
    if (!anchors) computeAnchors();
    var y = window.scrollY;
    var vh = window.innerHeight;
    var ai = 0;
    for (var i = 0; i < anchors.length; i++) { if (y >= anchors[i] - vh * 0.5) ai = i; }
    var A = KEYS[ORDER[ai]];
    var B = KEYS[ORDER[Math.min(ai + 1, ORDER.length - 1)]];
    var start = Math.max(0, anchors[ai + 1] !== undefined ? anchors[ai + 1] - vh * 0.5 : 0);
    var t = 0;
    if (ai < ORDER.length - 1 && anchors[ai + 1] !== undefined) {
      t = smooth(Math.max(0, Math.min(1, (y - start) / (vh * 0.5))));
    }
    return {
      x: mix(A.x, B.x, t), y: mix(A.y, B.y, t), s: mix(A.s, B.s, t),
      rz: mix(A.rz, B.rz, t), ry: mix(A.ry, B.ry, t), dark: mix(A.dark, B.dark, t),
      form: [mix(A.form[0], B.form[0], t), mix(A.form[1], B.form[1], t), mix(A.form[2], B.form[2], t)],
      ring: t > 0.55 ? B.ring : A.ring,
      worksMix: ORDER[ai] === "works" || (ORDER[ai] === "disciplines" && t > 0.4) ? 1 : 0
    };
  }

  var mouseNX = 0, mouseNY = 0, crackAmt = 0;
  window.addEventListener("pointermove", function (e) {
    mouseNX = (e.clientX / window.innerWidth) * 2 - 1;
    mouseNY = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
  window.__setHeroCrack = function (v) { crackAmt = v; };

  var lightColor = new THREE.Color(0xeaf4ff), darkColor = new THREE.Color(0x5a6a86);
  var projV = new THREE.Vector3();
  var clock = new THREE.Clock();
  var shownRing = "";
  var smoothPos = { x: 0, y: 0 };

  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);

  function frame() {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    var dt = Math.min(clock.getDelta(), 0.05);
    var t = clock.elapsedTime;
    var pose = currentPose();

    /* exponential smoothing toward the choreography target */
    var kPos = reduced ? 1 : 1 - Math.exp(-dt * 3.2);
    smoothPos.x += (pose.x - smoothPos.x) * kPos;
    smoothPos.y += (pose.y - smoothPos.y) * kPos;

    var shake = crackAmt * crackAmt * 0.14;
    var xFactor = Math.max(0.25, Math.min(1, camera.aspect / 1.6));
    block.position.set(
      smoothPos.x * xFactor + mouseNX * 0.35 + (crackAmt > 0 ? (Math.random() - 0.5) * shake : 0),
      smoothPos.y - mouseNY * 0.3 + (reduced ? 0 : Math.sin(t * 0.7) * 0.14) + (crackAmt > 0 ? (Math.random() - 0.5) * shake : 0),
      0
    );
    /* shrink the chunk on narrow/portrait screens so it never fills the phone */
    var aspectFactor = Math.sqrt(Math.min(camera.aspect, 1.6) / 1.6);
    var effS = pose.s * aspectFactor;
    var targetScale = effS * (1 + crackAmt * 0.06);
    block.scale.set(targetScale * pose.form[0], targetScale * pose.form[1], targetScale * pose.form[2]);
    if (!reduced) block.rotation.y += dt * 0.22;
    block.rotation.z += (pose.rz - block.rotation.z) * (1 - Math.exp(-dt * 2.5));
    block.rotation.x = mouseNY * 0.18 + pose.rz * 0.3;
    crackLines.material.opacity = crackAmt * 0.9;
    iceMat.color.copy(lightColor).lerp(darkColor, pose.dark);
    iceMat.roughness = 0.12 + pose.dark * 0.22;

    /* glow pool follows beneath the block */
    glow.position.set(block.position.x, block.position.y - 3.1 * pose.s, -1.2);
    glow.scale.setScalar(effS);
    glow.material.opacity = 0.3 + Math.sin(t * 1.3) * 0.05;

    /* shards appear during Works */
    shards.forEach(function (sm) {
      var target = pose.worksMix * (0.7 + Math.sin(t * sm.userData.drift + sm.userData.ph) * 0.3);
      var cur = sm.scale.x;
      sm.scale.setScalar(Math.max(0.001, cur + (target - cur) * (1 - Math.exp(-dt * 3))));
      sm.position.set(sm.userData.x, sm.userData.y + Math.sin(t * 0.6 + sm.userData.ph) * 0.4, -1);
      sm.rotation.y += dt * 0.8; sm.rotation.x += dt * 0.4;
    });

    /* orbit ring follows the block in screen space */
    if (ringEl) {
      projV.copy(block.position).project(camera);
      var sx = (projV.x * 0.5 + 0.5) * window.innerWidth;
      var sy = (-projV.y * 0.5 + 0.5) * window.innerHeight;
      var blockPx = (2.55 * effS * 2) / (2 * Math.tan(THREE.MathUtils.degToRad(29)) * 15) * window.innerHeight;
      var ringPx = Math.max(150, blockPx * 1.55);
      ringEl.style.transform = "translate3d(" + sx + "px," + sy + "px,0) translate(-50%,-50%)";
      ringEl.style.width = ringPx + "px"; ringEl.style.height = ringPx + "px";
      ringEl.style.opacity = pose.worksMix > 0.5 ? 0 : 0.75;
      if (ringTextEl && pose.ring !== shownRing) {
        shownRing = pose.ring;
        ringTextEl.textContent = pose.ring + pose.ring;
      }
    }

    renderer.render(scene, camera);
  }
  frame();
})();


