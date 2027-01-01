/* DreamShift — light full-game dream mode.
   Lazy-loaded by main.js only when the visitor enters the dream.
   Phase 1: hold to crack the ice block (custom shader).
   Phase 2: warp inside — collect the 3 project memories, avoid shards. */
import * as THREE from "../assets/vendor/three.module.js";

(function () {
  "use strict";
  var S = window.SITE;
  var overlay = document.getElementById("dreamOverlay");
  var canvas = document.getElementById("dreamCanvas");
  var hint = document.getElementById("dsHint");
  var timerEl = document.getElementById("dsTimer");
  var livesEl = document.getElementById("dsLives");
  var heldEl = document.getElementById("dsHeld");
  var rulesEl = document.getElementById("dsRules");
  var endEl = document.getElementById("dsEnd");
  var endTitle = document.getElementById("dsEndTitle");
  var endSub = document.getElementById("dsEndSub");
  var endNav = document.getElementById("dsEndNav");

  var renderer = null, scene = null, camera = null, clock = null;
  var block = null, blockMat = null;
  var memories = [], shards = [], stars = null;
  var state = "idle"; /* idle | cracking | diving | playing | ended */
  var crack = 0, holding = false, holdPoint = new THREE.Vector3(0, 0, 0);
  var keys = {}, dragging = false, lastPX = 0, lastPY = 0;
  var yaw = 0, pitch = 0;
  var lives = 3, timeLeft = 60, heldCount = 0, lastTick = 0;
  var rafId = null, startedAt = 0;
  var palettePhase = 0; /* 0 night -> 1 dusk -> 2 dawn across the dive */
  var playerPos = new THREE.Vector3(0, 1.6, 14);
  var vel = new THREE.Vector3();

  var crackVert = [
    "varying vec2 vUv; varying vec3 vPos;",
    "void main(){ vUv = uv; vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }"
  ].join("\n");
  var crackFrag = [
    "uniform float uCrack; uniform float uTime; uniform vec3 uHit;",
    "varying vec2 vUv; varying vec3 vPos;",
    "float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }",
    "void main(){",
    "  vec3 base = mix(vec3(0.55,0.65,0.85), vec3(0.85,0.78,1.0), vUv.y);",
    "  float glow = uCrack * 0.6;",
    "  vec3 col = base + glow * vec3(0.3,0.15,0.5);",
    "  float d = length(vPos - uHit);",
    "  float rings = sin(d * 26.0 - uTime * 2.0) * 0.5 + 0.5;",
    "  float front = smoothstep(uCrack * 2.2, uCrack * 2.2 - 0.4, d);",
    "  float cell = hash(floor(vUv * 24.0));",
    "  float edge = smoothstep(0.46, 0.5, abs(fract(vUv.x * 12.0) - 0.5)) * smoothstep(0.46, 0.5, abs(fract(vUv.y * 12.0) - 0.5));",
    "  col *= 1.0 - (1.0 - edge) * front * 0.35;",
    "  col = mix(col, vec3(1.0), front * rings * 0.12 + front * (1.0 - edge) * 0.25);",
    "  col += vec3(0.49, 0.95, 1.0) * front * uCrack * 0.35;",
    "  float fres = pow(1.0 - abs(normalize(vPos).z), 2.0) * 0.25;",
    "  col += fres;",
    "  gl_FragColor = vec4(col, 0.92);",
    "}"
  ].join("\n");

  function setHint(t) { hint.textContent = t; }
  function fmtTime(s) {
    s = Math.max(0, Math.ceil(s));
    var m = Math.floor(s / 60), ss = s % 60;
    return (m < 10 ? "0" : "") + m + ":" + (ss < 10 ? "0" : "") + ss;
  }
  function reflectHUD() {
    timerEl.textContent = fmtTime(timeLeft);
    livesEl.textContent = "●".repeat(Math.max(0, lives)) + "○".repeat(Math.max(0, 3 - lives));
    livesEl.classList.toggle("ds-life-low", lives === 1 && state === "playing");
    heldEl.textContent = "Memories " + heldCount + " / " + S.projects.length;
  }

  function init() {
    if (renderer) return;
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05061a);
    scene.fog = new THREE.FogExp2(0x05061a, 0.028);
    camera = new THREE.PerspectiveCamera(62, 1, 0.1, 200);
    camera.position.copy(playerPos);
    clock = new THREE.Clock();

    /* stars */
    var starGeo = new THREE.BufferGeometry();
    var pts = [];
    for (var i = 0; i < 900; i++) {
      pts.push((Math.random() - 0.5) * 160, (Math.random() - 0.3) * 90, -Math.random() * 140 + 10);
    }
    starGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xcfd8ff, size: 0.16, transparent: true, opacity: 0.75 }));
    scene.add(stars);

    /* ice block */
    blockMat = new THREE.ShaderMaterial({
      uniforms: {
        uCrack: { value: 0 }, uTime: { value: 0 },
        uHit: { value: new THREE.Vector3(0, 0, 0.6) }
      },
      vertexShader: crackVert, fragmentShader: crackFrag,
      transparent: true
    });
    block = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, 3.2), blockMat);
    block.position.set(0, 1.6, 0);
    scene.add(block);
    var wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(3.2, 3.2, 3.2)),
      new THREE.LineBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.5 })
    );
    wire.position.copy(block.position);
    block.userData.wire = wire;
    scene.add(wire);

    /* memories: project cards floating in the dream */
    var loader = new THREE.TextureLoader();
    var slots = [
      new THREE.Vector3(-9, 3.2, -14),
      new THREE.Vector3(7, 4.2, -24),
      new THREE.Vector3(-3, 2.4, -36)
    ];
    S.projects.forEach(function (p, i) {
      var tex = loader.load(p.image);
      tex.colorSpace = THREE.SRGBColorSpace;
      var mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.96, side: THREE.DoubleSide });
      var card = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.94), mat);
      card.position.copy(slots[i]);
      card.userData = { index: i, baseY: slots[i].y, taken: false, spin: Math.random() * 6.28 };
      scene.add(card);
      memories.push(card);
    });

    /* hazard shards */
    for (var s = 0; s < 10; s++) {
      var sm = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55),
        new THREE.MeshBasicMaterial({ color: 0xff4fa3, wireframe: true })
      );
      sm.position.set((Math.random() - 0.5) * 22, 1 + Math.random() * 4, -8 - Math.random() * 34);
      sm.userData = { baseY: sm.position.y, ph: Math.random() * 6.28, hitCooldown: 0 };
      scene.add(sm);
      shards.push(sm);
    }

    /* ground mist plane */
    var ground = new THREE.Mesh(
      new THREE.PlaneGeometry(220, 220),
      new THREE.MeshBasicMaterial({ color: 0x0e0a26, transparent: true, opacity: 0.85 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.4, -40);
    scene.add(ground);

    onResize();
  }

  function onResize() {
    if (!renderer) return;
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", onResize);

  /* palette shifts night -> dusk -> dawn with dive depth */
  var palettes = [
    new THREE.Color(0x05061a), new THREE.Color(0x2a2140), new THREE.Color(0x776b9b), new THREE.Color(0xe7a07a)
  ];
  function paletteAt(z) {
    var t = Math.min(1, Math.max(0, (-z - 4) / 34));
    var seg = t * (palettes.length - 1);
    var i = Math.floor(seg), f = seg - i;
    var c = palettes[i].clone().lerp(palettes[Math.min(i + 1, palettes.length - 1)], f);
    scene.background.copy(c);
    if (scene.fog) scene.fog.color.copy(c);
    return t;
  }

  function resetDream() {
    crack = 0; holding = false;
    lives = 3; timeLeft = 60; heldCount = 0;
    palettePhase = 0;
    playerPos.set(0, 1.6, 14); vel.set(0, 0, 0);
    yaw = 0; pitch = 0;
    if (block) { block.visible = true; block.scale.set(1, 1, 1); block.rotation.set(0, 0, 0); }
    if (block && block.userData.wire) block.userData.wire.visible = true;
    if (blockMat) blockMat.uniforms.uCrack.value = 0;
    memories.forEach(function (m) { m.visible = true; m.userData.taken = false; m.material.opacity = 0.96; });
    shards.forEach(function (s) { s.visible = true; s.userData.hitCooldown = 0; });
    endEl.hidden = true;
    rulesEl.style.display = "grid";
    state = "idle";
    setHint("Hold anywhere to crack the ice…");
    reflectHUD();
  }

  function beginPlay() {
    rulesEl.style.display = "none";
    state = "playing";
    startedAt = performance.now();
    setHint("Fly — WASD / arrows / drag · collect the 3 memories");
    reflectHUD();
  }

  function endDream(won) {
    state = "ended";
    endEl.hidden = false;
    endTitle.textContent = won ? "You woke with all three." : (lives <= 0 ? "The shards scattered you." : "Time ran out in the dream.");
    endSub.textContent = won
      ? "Every memory recovered. Open them while they are still warm."
      : "Memories recovered: " + heldCount + " / " + S.projects.length + ". The dream keeps the rest — for now.";
    endNav.innerHTML = "";
    memories.forEach(function (m) {
      if (!m.userData.taken) return;
      var p = S.projects[m.userData.index];
      var a = document.createElement("a");
      a.className = "ds-pill";
      a.href = p.link; a.target = "_blank"; a.rel = "noopener";
      a.textContent = p.number + " " + p.title + " ↗";
      endNav.appendChild(a);
    });
    setHint("");
  }

  /* ---------- input ---------- */
  function pointerNorm(e) {
    var r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -(((e.clientY - r.top) / r.height) * 2 - 1) };
  }
  canvas.addEventListener("pointerdown", function (e) {
    canvas.setPointerCapture(e.pointerId);
    dragging = true; lastPX = e.clientX; lastPY = e.clientY;
    if (state === "idle" || state === "cracking") {
      holding = true;
      var n = pointerNorm(e);
      if (blockMat) blockMat.uniforms.uHit.value.set(n.x * 1.2, n.y * 1.2, 1.6);
      state = "cracking";
    }
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    var dx = e.clientX - lastPX, dy = e.clientY - lastPY;
    lastPX = e.clientX; lastPY = e.clientY;
    if (state === "playing") {
      yaw -= dx * 0.0032;
      pitch = Math.max(-0.7, Math.min(0.7, pitch - dy * 0.0032));
    }
  });
  function releasePointer() {
    dragging = false;
    if (state === "cracking" && crack < 1) { holding = false; state = "idle"; }
    else holding = false;
  }
  canvas.addEventListener("pointerup", releasePointer);
  canvas.addEventListener("pointercancel", releasePointer);
  window.addEventListener("keydown", function (e) {
    keys[e.code] = true;
    if (e.code === "Escape") closeDream();
  });
  window.addEventListener("keyup", function (e) { keys[e.code] = false; });

  /* ---------- loop ---------- */
  function loop() {
    if (!renderer || overlay.hidden) return;
    rafId = requestAnimationFrame(loop);
    var dt = Math.min(clock.getDelta(), 0.05);
    var t = clock.elapsedTime;
    if (blockMat) blockMat.uniforms.uTime.value = t;

    if (state === "idle" || state === "cracking") {
      if (holding) {
        crack = Math.min(1, crack + dt / 1.4);
        if (blockMat) blockMat.uniforms.uCrack.value = crack;
        setHint("Cracking… " + Math.round(crack * 100) + "% — keep holding");
        if (block) {
          var shake = crack * 0.05;
          block.position.x = (Math.random() - 0.5) * shake;
          block.position.y = 1.6 + (Math.random() - 0.5) * shake;
          if (block.userData.wire) { block.userData.wire.position.copy(block.position); }
        }
        if (crack >= 1) {
          state = "diving";
          setHint("You are falling into the dream…");
        }
      } else if (crack > 0) {
        crack = Math.max(0, crack - dt / 2.5);
        if (blockMat) blockMat.uniforms.uCrack.value = crack;
        if (crack === 0) state = "idle";
      }
      if (block && state !== "diving") block.rotation.y += dt * 0.25;
    }

    if (state === "diving") {
      var s = block.scale.x;
      s = Math.max(0.001, s - dt * 3.2);
      if (block) {
        block.scale.set(s, s, s);
        block.rotation.y += dt * 6;
        if (block.userData.wire) { block.userData.wire.scale.copy(block.scale); block.userData.wire.rotation.copy(block.rotation); }
      }
      camera.position.z -= dt * 9;
      playerPos.copy(camera.position);
      palettePhase = paletteAt(camera.position.z);
      if (s <= 0.02) {
        if (block) block.visible = false;
        if (block.userData.wire) block.userData.wire.visible = false;
        camera.position.set(0, 1.8, -6);
        playerPos.copy(camera.position);
        beginPlay();
      }
    }

    if (state === "playing") {
      /* movement */
      var speed = 9;
      var fwd = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
      var right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      vel.set(0, 0, 0);
      if (keys.KeyW || keys.ArrowUp) vel.add(fwd);
      if (keys.KeyS || keys.ArrowDown) vel.sub(fwd);
      if (keys.KeyA || keys.ArrowLeft) vel.sub(right);
      if (keys.KeyD || keys.ArrowRight) vel.add(right);
      if (vel.lengthSq() > 0) vel.normalize().multiplyScalar(speed * dt);
      camera.position.add(vel);
      camera.position.x = Math.max(-20, Math.min(20, camera.position.x));
      camera.position.y = Math.max(0.4, Math.min(10, camera.position.y));
      camera.position.z = Math.max(-52, Math.min(4, camera.position.z));
      playerPos.copy(camera.position);
      camera.lookAt(camera.position.clone().add(fwd));

      palettePhase = paletteAt(camera.position.z);

      /* timer */
      timeLeft -= dt;
      if (Math.floor(timeLeft) !== Math.floor(lastTick)) { lastTick = timeLeft; reflectHUD(); }
      if (timeLeft <= 0) { timeLeft = 0; reflectHUD(); endDream(heldCount >= S.projects.length); }

      /* memories */
      memories.forEach(function (m) {
        if (m.userData.taken) return;
        m.position.y = m.userData.baseY + Math.sin(t * 0.9 + m.userData.spin) * 0.35;
        m.rotation.y = Math.sin(t * 0.5 + m.userData.spin) * 0.35;
        if (camera.position.distanceTo(m.position) < 3.1) {
          m.userData.taken = true; m.visible = false; heldCount++;
          setHint("Memory recovered — " + heldCount + " / " + S.projects.length);
          reflectHUD();
          if (heldCount >= S.projects.length) endDream(true);
        }
      });

      /* shards */
      shards.forEach(function (sh) {
        sh.position.y = sh.userData.baseY + Math.sin(t * 1.3 + sh.userData.ph) * 0.4;
        sh.rotation.x += dt * 1.4; sh.rotation.y += dt * 0.9;
        if (sh.userData.hitCooldown > 0) sh.userData.hitCooldown -= dt;
        if (sh.userData.hitCooldown <= 0 && camera.position.distanceTo(sh.position) < 1.5) {
          sh.userData.hitCooldown = 2.2;
          lives--; reflectHUD();
          setHint("A shard found you — " + lives + (lives === 1 ? " life" : " lives") + " left");
          /* knock the camera back */
          camera.position.z += 4;
          if (lives <= 0) endDream(false);
        }
      });
    }

    if (state === "playing" || state === "diving") {
      memories.forEach(function (m) {
        if (m.userData.taken) return;
        m.position.y = m.userData.baseY + Math.sin(t * 0.9 + m.userData.spin) * 0.35;
        m.rotation.y = Math.sin(t * 0.5 + m.userData.spin) * 0.35;
      });
      shards.forEach(function (sh) {
        sh.position.y = sh.userData.baseY + Math.sin(t * 1.3 + sh.userData.ph) * 0.4;
        sh.rotation.x += dt * 1.2; sh.rotation.y += dt * 0.8;
      });
    }

    if (stars) stars.rotation.y = t * 0.005;
    renderer.render(scene, camera);
  }

  function openDream() {
    init();
    overlay.hidden = false;
    document.body.classList.add("dream-open");
    resetDream();
    onResize();
    if (clock) clock.getDelta();
    if (rafId) cancelAnimationFrame(rafId);
    renderer.setAnimationLoop(null);
    loop();
    /* crack phase camera faces the block */
    camera.position.copy(playerPos);
    camera.lookAt(0, 1.6, 0);
  }
  function closeDream() {
    overlay.hidden = true;
    document.body.classList.remove("dream-open");
    holding = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    state = "idle";
  }
  window.__openDream = openDream;
  window.__closeDream = closeDream;

  document.getElementById("dsExit").addEventListener("click", closeDream);
  document.getElementById("dsWakeBtn").addEventListener("click", closeDream);
  document.getElementById("dsStartBtn").addEventListener("click", function () {
    /* skip crack phase if already diving/playing; otherwise prompt hold */
    if (state === "idle" || state === "cracking") {
      crack = 1;
      if (blockMat) blockMat.uniforms.uCrack.value = 1;
      state = "diving";
      rulesEl.style.display = "none";
    }
  });
  document.getElementById("dsAgainBtn").addEventListener("click", function () {
    resetDream();
    crack = 1; state = "diving";
    if (block) block.visible = true;
    if (block && block.userData.wire) block.userData.wire.visible = true;
    if (block) block.scale.set(1, 1, 1);
    endEl.hidden = true;
    rulesEl.style.display = "none";
    camera.position.copy(playerPos);
    camera.lookAt(0, 1.6, 0);
  });
})();
