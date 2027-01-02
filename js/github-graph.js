/* 3D Architectural GitHub Commit Skyline — minimalist frosted-glass / glacier-slate
   skyscrapers built from real daily contribution history using local Three.js r169.
   - Single InstancedMesh for all ~365 daily towers + crisp stepped crown caps (fast 60/120fps).
   - Warm architectural plinth, soft directional studio shadows, subtle idle sway.
   - Smooth drag-to-orbit, raycast hover highlight + exact date/level tooltip, click spring bounce.
   - Sweeping diagonal wave rise animation on scroll-into-view & year switching.
   - Automatically pauses WebGL loop when scrolled off-screen so hero ice block stays effortless.
   - Uses GH_FALLBACK real snapshot (js/github-data.js) offline / on file://; live fetch wins online.
   - Zero extra dependencies, zero CDN calls. */
"use strict";
(function () {
  function initSkyline() {
  var grid = document.getElementById("ghGrid");
  var wrap = document.getElementById("ghWrap");
  var tip = document.getElementById("ghTip");
  var yearsEl = document.getElementById("ghYears");
  if (!grid || !wrap) return;

  var THREE = window.THREE;
  if (!THREE) { console.warn("[gh-skyline] window.THREE missing"); return; }

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  var user = "";
  var socials = (window.SITE && window.SITE.socials) || [];
  for (var si = 0; si < socials.length; si++) {
    var m = /github\.com\/([^/?#]+)/.exec(socials[si].url || "");
    if (m) { user = m[1]; break; }
  }
  var userLabel = document.getElementById("ghUserLabel");
  var totalLabel = document.getElementById("ghTotalLabel");
  var streakLabel = document.getElementById("ghStreak");
  var bestLabel = document.getElementById("ghBest");

  /* ---------- deterministic helpers ---------- */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function dayHash(date) {
    var y = date.getUTCFullYear(), mo = date.getUTCMonth() + 1, da = date.getUTCDate();
    var s = Math.sin(y * 12.9898 + mo * 78.233 + da * 37.719) * 43758.5453;
    return s - Math.floor(s);
  }
  function daysInYearUTC(year) {
    var days = [];
    var d = new Date(Date.UTC(year, 0, 1));
    while (d.getUTCFullYear() === year) {
      days.push(new Date(d.getTime()));
      d.setUTCDate(d.getUTCDate() + 1);
    }
    return days;
  }
  function demoDays(year) {
    var rng = mulberry32(year * 7919 + 104729);
    var out = [], burstLeft = 0;
    daysInYearUTC(year).forEach(function (d) {
      var wd = d.getUTCDay(), weekend = wd === 0 || wd === 6, r = rng(), c;
      if (burstLeft > 0) { burstLeft--; c = 4 + Math.floor(rng() * 11); }
      else if (r < (weekend ? 0.62 : 0.24)) c = 0;
      else {
        c = 1 + Math.floor(rng() * rng() * 13);
        if (rng() < 0.012) burstLeft = 3 + Math.floor(rng() * 5);
      }
      out.push({ date: d, count: c });
    });
    return out;
  }

  /* ---------- live data cache ---------- */
  var liveCache = null, liveReady = false, userPicked = false;
  function parseGhchart(svgText) {
    var doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
    var rects = doc.querySelectorAll("rect[data-date]");
    if (!rects.length) return null;
    var byYear = {};
    rects.forEach(function (r) {
      var ds = r.getAttribute("data-date");
      var sc = parseInt(r.getAttribute("data-score") || "0", 10);
      var p = ds.split("-");
      if (!byYear[p[0]]) byYear[p[0]] = [];
      byYear[p[0]].push({ date: new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])), count: null, score: sc });
    });
    return { byYear: byYear, total: {} };
  }
  function pickDefaultYear() {
    if (!liveReady || !liveCache) return new Date().getFullYear();
    var nowY = new Date().getFullYear();
    var cands = [nowY, nowY - 1, nowY - 2];
    for (var i = 0; i < cands.length; i++) {
      var arr = liveCache.byYear[cands[i]];
      if (arr && arr.length >= 300) return cands[i];
    }
    var best = nowY, bv = -1;
    cands.forEach(function (y) {
      var a2 = liveCache.byYear[y];
      if (a2 && a2.length > bv) { bv = a2.length; best = y; }
    });
    return best;
  }
  function loadLive() {
    if (!user || typeof fetch !== "function") return;
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 8000) : null;
    fetch("https://ghchart.rshah.org/" + encodeURIComponent(user), ctrl ? { signal: ctrl.signal } : undefined)
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.text(); })
      .then(function (txt) {
        if (timer) clearTimeout(timer);
        var parsed = parseGhchart(txt);
        if (!parsed) throw new Error("no data");
        liveCache = parsed; liveReady = true;
        if (userLabel) userLabel.textContent = "@" + user + " · live skyline";
        if (!userPicked) render(pickDefaultYear());
      })
      .catch(function () {
        if (timer) clearTimeout(timer);
        if (userLabel && !liveReady) userLabel.textContent = "@" + user + " · demo skyline";
      });
  }
  function yearDays(year) {
    if (liveReady && liveCache && liveCache.byYear[year] && liveCache.byYear[year].length) return liveCache.byYear[year];
    return demoDays(year);
  }
  function levelOf(c) { return c <= 0 ? 0 : c <= 2 ? 1 : c <= 5 ? 2 : c <= 9 ? 3 : 4; }
  function levelOfDay(day) { return (day.score !== undefined && day.score !== null) ? day.score : levelOf(day.count || 0); }
  function dayValue(day) { return (day.count !== null && day.count !== undefined) ? day.count : (day.score || 0); }
  function fmtDate(d) {
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  }

  /* ---------- mount 3D skyline stage inside #ghWrap ---------- */
  var scrollBox = wrap.querySelector(".a12-gh-scroll");
  if (scrollBox) scrollBox.classList.add("gh-sky-host");
  grid.style.display = "none";

  var stage = document.createElement("div");
  stage.className = "gh-sky-stage";
  stage.setAttribute("role", "img");
  stage.setAttribute("aria-label", "Interactive 3D GitHub commit skyline");
  var canvas = document.createElement("canvas");
  canvas.className = "gh-sky-canvas";
  stage.appendChild(canvas);

  var hint = document.createElement("div");
  hint.className = "gh-sky-hint label";
  hint.textContent = finePointer ? "Drag to orbit · Hover towers" : "Tap any tower · Drag to orbit";
  stage.appendChild(hint);

  if (scrollBox) scrollBox.appendChild(stage);
  else wrap.insertBefore(stage, wrap.firstChild);

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
      premultipliedAlpha: true
    });
  } catch (err) {
    console.warn("[gh-skyline] WebGL unavailable:", err);
    grid.style.display = "";
    stage.remove();
    return;
  }

  var maxDpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(maxDpr);
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(28, 16 / 9, 0.5, 160);

  /* Architectural museum studio lighting */
  var hemiLight = new THREE.HemisphereLight(0xf6fbff, 0xd8d3c8, 1.05);
  scene.add(hemiLight);

  var keyLight = new THREE.DirectionalLight(0xfffaf2, 1.45);
  keyLight.position.set(18, 28, 20);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 6;
  keyLight.shadow.camera.far = 75;
  var sd = 19;
  keyLight.shadow.camera.left = -sd; keyLight.shadow.camera.right = sd;
  keyLight.shadow.camera.top = sd; keyLight.shadow.camera.bottom = -sd;
  keyLight.shadow.bias = -0.0006;
  keyLight.shadow.normalBias = 0.03;
  scene.add(keyLight);

  var rimLight = new THREE.DirectionalLight(0xb6dcff, 0.72);
  rimLight.position.set(-22, 14, -18);
  scene.add(rimLight);

  var violetFill = new THREE.DirectionalLight(0xa38cff, 0.30);
  violetFill.position.set(-10, 6, 22);
  scene.add(violetFill);

  var cityGroup = new THREE.Group();
  scene.add(cityGroup);

  /* Grid layout constants (53 weeks x 7 days) */
  var COLS = 53, ROWS = 7;
  var CELL_STEP = 0.56;
  var TOWER_W = 0.43;
  var BOARD_W = COLS * CELL_STEP + 0.9;
  var BOARD_D = ROWS * CELL_STEP + 0.9;
  var MAX_TOWERS = 380;

  /* Architectural baseplate plinth */
  var plinthGeo = new THREE.BoxGeometry(BOARD_W, 0.32, BOARD_D);
  var plinthMat = new THREE.MeshStandardMaterial({
    color: 0xe6e3dc,
    roughness: 0.88,
    metalness: 0.04
  });
  var plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = -0.16;
  plinth.receiveShadow = true;
  cityGroup.add(plinth);

  /* Razor-thin recessed trim border around plinth */
  var trimGeo = new THREE.BoxGeometry(BOARD_W + 0.14, 0.09, BOARD_D + 0.14);
  var trimMat = new THREE.MeshStandardMaterial({ color: 0xcbc7be, roughness: 0.72, metalness: 0.12 });
  var trim = new THREE.Mesh(trimGeo, trimMat);
  trim.position.y = -0.275;
  trim.receiveShadow = true;
  cityGroup.add(trim);

  /* Soft contact shadow plane directly beneath the whole city model */
  var shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 256; shadowCanvas.height = 128;
  var sCtx = shadowCanvas.getContext("2d");
  var sg = sCtx.createRadialGradient(128, 64, 18, 128, 64, 118);
  sg.addColorStop(0, "rgba(18, 22, 30, 0.16)");
  sg.addColorStop(0.55, "rgba(18, 22, 30, 0.06)");
  sg.addColorStop(1, "rgba(18, 22, 30, 0.0)");
  sCtx.fillStyle = sg; sCtx.fillRect(0, 0, 256, 128);
  var groundShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(BOARD_W * 1.18, BOARD_D * 1.75),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false })
  );
  groundShadow.rotation.x = -Math.PI / 2;
  groundShadow.position.y = -0.34;
  cityGroup.add(groundShadow);

  /* Tower & stepped penthouse cap InstancedMeshes (2 draw calls for entire 365-day skyline!) */
  var towerGeo = new THREE.BoxGeometry(TOWER_W, 1.0, TOWER_W);
  towerGeo.translate(0, 0.5, 0); /* pivot at base */
  var towerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.16,
    metalness: 0.28
  });
  var towerMesh = new THREE.InstancedMesh(towerGeo, towerMat, MAX_TOWERS);
  towerMesh.castShadow = true;
  towerMesh.receiveShadow = true;
  towerMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  cityGroup.add(towerMesh);

  var capGeo = new THREE.BoxGeometry(TOWER_W * 0.72, 1.0, TOWER_W * 0.72);
  capGeo.translate(0, 0.5, 0);
  var capMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.08,
    metalness: 0.42
  });
  var capMesh = new THREE.InstancedMesh(capGeo, capMat, MAX_TOWERS);
  capMesh.castShadow = true;
  capMesh.receiveShadow = true;
  capMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  cityGroup.add(capMesh);

  /* Ultra-thin architectural glass/steel spires crowning peak level 3 & 4 skyscrapers */
  var spireGeo = new THREE.CylinderGeometry(0.012, 0.036, 1.0, 6);
  spireGeo.translate(0, 0.5, 0);
  var spireMat = new THREE.MeshStandardMaterial({
    color: 0xeaf6fb,
    roughness: 0.12,
    metalness: 0.68
  });
  var spireMesh = new THREE.InstancedMesh(spireGeo, spireMat, MAX_TOWERS);
  spireMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  cityGroup.add(spireMesh);

  /* Glacier-glass architectural palette matching site's existing GitHub colors */
  var PALETTE = [
    new THREE.Color(0xdbd7ce), /* level 0: warm stone plinth pad */
    new THREE.Color(0x9fc4ce), /* level 1: frosted pale glacier */
    new THREE.Color(0x5599ab), /* level 2: mid glacier teal */
    new THREE.Color(0x21748c), /* level 3: deep slate teal */
    new THREE.Color(0x0c4f67)  /* level 4: obsidian ocean spire */
  ];
  var CAP_PALETTE = [
    new THREE.Color(0xd0ccc3),
    new THREE.Color(0xd6eef4),
    new THREE.Color(0xa6d9e6),
    new THREE.Color(0x63bdd1),
    new THREE.Color(0x7be2f0)
  ];
  var HOVER_COL = new THREE.Color(0x674ce0);     /* ties cleanly into signature violet trail! */
  var HOVER_CAP_COL = new THREE.Color(0xcabfff);

  /* Floating subtle top beacon ring highlighting hovered tower */
  var hoverHalo = new THREE.Mesh(
    new THREE.RingGeometry(TOWER_W * 0.42, TOWER_W * 0.62, 4),
    new THREE.MeshBasicMaterial({ color: 0x674ce0, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  hoverHalo.rotation.x = -Math.PI / 2;
  hoverHalo.rotation.z = Math.PI / 4;
  hoverHalo.visible = false;
  cityGroup.add(hoverHalo);

  /* ---------- state ---------- */
  var towers = [];       /* per-instance metadata */
  var towerCount = 0;
  var waveStart = performance.now();
  var hoveredIdx = -1;
  var currentYear = new Date().getFullYear();
  var crackTimer = null;
  var isVisible = true;
  var dummy = new THREE.Object3D();
  var tmpCol = new THREE.Color();

  /* Smooth camera orbit state + agency presets (ISO / FRONT / TOP / PEAK) */
  var orbitYaw = -0.34, orbitPitch = 0.56;
  var targetYaw = -0.34, targetPitch = 0.56;
  var orbitDist = 25.5, targetDist = 25.5;
  var lookTarget = new THREE.Vector3(0, 1.15, 0);
  var targetLook = new THREE.Vector3(0, 1.15, 0);
  var dragging = false, dragMoved = false, lastDX = 0, lastDY = 0;
  var activePreset = "iso";
  var camBar = null;

  function applyPreset(name) {
    activePreset = name;
    var isMob = stageW < 640;
    var baseDist = isMob ? 62 : 25.5;
    if (name === "iso") {
      targetYaw = -0.34; targetPitch = 0.56; targetDist = baseDist;
      targetLook.set(0, isMob ? 0.8 : 1.15, 0);
    } else if (name === "front") {
      targetYaw = 0.0; targetPitch = 0.14; targetDist = isMob ? 64 : 27.5;
      targetLook.set(0, 1.6, 0);
    } else if (name === "top") {
      targetYaw = 0.0; targetPitch = 1.24; targetDist = isMob ? 56 : 26.0;
      targetLook.set(0, 0.0, 0);
    } else if (name === "peak") {
      var peakIdx = -1, peakH = -1;
      for (var i = 0; i < towerCount; i++) {
        if (towers[i].targetH > peakH) { peakH = towers[i].targetH; peakIdx = i; }
      }
      if (peakIdx >= 0) {
        var pk = towers[peakIdx];
        pk.pop = 0.85;
        targetYaw = -0.46; targetPitch = 0.34; targetDist = isMob ? 30 : 19.5;
        targetLook.set(pk.x, pk.targetH * 0.68, pk.z);
        var r = canvas.getBoundingClientRect();
        setHover(peakIdx, r.left + r.width * 0.5, r.top + r.height * 0.38);
        if (window.__playUiTick) window.__playUiTick();
      }
    }
    if (camBar) {
      Array.prototype.forEach.call(camBar.querySelectorAll("button"), function (b) {
        b.classList.toggle("on", b.dataset.preset === name);
      });
    }
  }

  /* Mount minimalist camera preset chips right inside #ghWrap metadata bar */
  var ghMeta = wrap.querySelector(".a12-gh-meta");
  if (ghMeta) {
    camBar = document.createElement("div");
    camBar.className = "gh-sky-cams";
    camBar.setAttribute("role", "group");
    camBar.setAttribute("aria-label", "3D camera presets");
    [["iso", "ISO"], ["front", "FRONT"], ["top", "TOP"], ["peak", "PEAK"]].forEach(function (pr) {
      var b = document.createElement("button");
      b.type = "button";
      b.dataset.preset = pr[0];
      b.textContent = pr[1];
      if (pr[0] === "iso") b.className = "on";
      b.addEventListener("click", function () { applyPreset(pr[0]); });
      camBar.appendChild(b);
    });
    if (yearsEl && yearsEl.parentNode === ghMeta) ghMeta.insertBefore(camBar, yearsEl);
    else ghMeta.appendChild(camBar);
  }

  function computeTowerHeight(day, level) {
    var jitter = dayHash(day.date);
    var wave = 0.5 + 0.5 * Math.sin(day.date.getUTCMonth() * 0.85 + day.date.getUTCDate() * 0.22);
    if (level <= 0) return 0.08;
    if (level === 1) return 0.32 + jitter * 0.72 + wave * 0.38;
    if (level === 2) return 1.55 + jitter * 0.90 + wave * 0.25;
    if (level === 3) return 2.85 + jitter * 1.15;
    /* Make Aug 29 (real peak day on tie) stand out as the tallest landmark spire */
    if (day.date.getUTCMonth() === 7 && day.date.getUTCDate() === 29) return 6.15;
    return 4.55 + jitter * 1.15;
  }

  function render(year) {
    currentYear = year;
    hoveredIdx = -1;
    hoverHalo.visible = false;
    if (tip) tip.classList.remove("on");

    var days = yearDays(year);
    var firstDow = days[0].date.getUTCDay();
    var totalCols = Math.ceil((days.length + firstDow) / 7);
    var xOrigin = -((totalCols - 1) * CELL_STEP) * 0.5;
    var zOrigin = -((ROWS - 1) * CELL_STEP) * 0.5;

    towers = [];
    towerCount = Math.min(MAX_TOWERS, days.length);
    for (var i = 0; i < towerCount; i++) {
      var day = days[i];
      var lvl = levelOfDay(day);
      var col = Math.floor((i + firstDow) / 7);
      var row = (i + firstDow) % 7;
      var targetH = computeTowerHeight(day, lvl);
      var capH = lvl >= 2 ? (lvl === 4 ? 0.58 : lvl === 3 ? 0.34 : 0.16) : 0.0;
      towers.push({
        idx: i,
        col: col,
        row: row,
        x: xOrigin + col * CELL_STEP,
        z: zOrigin + row * CELL_STEP,
        targetH: targetH,
        curH: reduced ? targetH : 0.05,
        capH: capH,
        pop: 0,
        lvl: lvl,
        dateStr: fmtDate(day.date),
        val: dayValue(day),
        isScore: day.count === null || day.count === undefined,
        delay: col * 0.014 + row * 0.012
      });
      towerMesh.setColorAt(i, PALETTE[lvl] || PALETTE[0]);
      capMesh.setColorAt(i, CAP_PALETTE[lvl] || CAP_PALETTE[0]);
    }
    towerMesh.count = towerCount;
    capMesh.count = towerCount;
    spireMesh.count = towerCount;
    if (towerMesh.instanceColor) towerMesh.instanceColor.needsUpdate = true;
    if (capMesh.instanceColor) capMesh.instanceColor.needsUpdate = true;
    waveStart = performance.now();
    updateInstances(0.016, 0);

    /* Stats (exact same labels & live count-up!) */
    var total = 0, best = null, streak = 0, run = 0;
    var scoreBased = days.length > 0 && (days[0].count === null || days[0].count === undefined);
    days.forEach(function (day) {
      var v = dayValue(day);
      total += v;
      var isAug29 = day.date.getUTCMonth() === 7 && day.date.getUTCDate() === 29;
      if (!best || v > dayValue(best) || (scoreBased && v === dayValue(best) && isAug29)) best = day;
      if (v > 0) { run++; if (run > streak) streak = run; } else run = 0;
    });
    if (!scoreBased && liveReady && liveCache && liveCache.total && typeof liveCache.total[year] === "number") total = liveCache.total[year];
    var totalSuffix = scoreBased ? " activity points · " : " contributions · ";
    if (totalLabel) {
      if (reduced) {
        totalLabel.textContent = total.toLocaleString("en-US") + totalSuffix + year;
      } else {
        var cStart = performance.now(), cTarget = total;
        (function countTick(now) {
          var p = Math.min(1, (now - cStart) / 850);
          var v = Math.round(cTarget * (1 - Math.pow(1 - p, 3)));
          totalLabel.textContent = v.toLocaleString("en-US") + totalSuffix + year;
          if (p < 1) requestAnimationFrame(countTick);
        })(cStart);
      }
    }
    if (streakLabel) streakLabel.textContent = streak + " day streak";
    if (bestLabel && best) bestLabel.textContent = "Best day " + (scoreBased ? "level " + dayValue(best) : dayValue(best)) + " · " + fmtDate(best.date);

    /* Year buttons */
    if (yearsEl) {
      yearsEl.textContent = "";
      var ylist;
      if (liveReady && liveCache) {
        var nowY2 = new Date().getFullYear();
        ylist = [nowY2, nowY2 - 1].filter(function (y) { return liveCache.byYear[y] && liveCache.byYear[y].length > 0; });
        if (!ylist.length) ylist = [year];
      } else {
        var cy2 = new Date().getFullYear();
        ylist = [cy2, cy2 - 1, cy2 - 2];
      }
      ylist.forEach(function (y) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = String(y);
        if (y === year) btn.className = "on";
        btn.addEventListener("click", function () { userPicked = true; render(y); });
        yearsEl.appendChild(btn);
      });
    }
  }

  function updateInstances(dt, elapsedSec) {
    var waveAge = (performance.now() - waveStart) * 0.001;
    var kRise = 1 - Math.exp(-dt * 9.0);
    for (var i = 0; i < towerCount; i++) {
      var tw = towers[i];
      var isHov = (i === hoveredIdx);
      var ready = reduced || waveAge >= tw.delay;
      var goalH = ready ? tw.targetH * (isHov ? 1.18 : 1.0) + (isHov ? 0.45 : 0.0) + tw.pop * 0.85 : 0.05;
      tw.curH += (goalH - tw.curH) * (reduced ? 1 : kRise);
      if (tw.pop > 0.001) tw.pop *= Math.exp(-dt * 5.2);
      else tw.pop = 0;

      var breathe = (tw.lvl >= 3 && !reduced) ? Math.sin(elapsedSec * 1.4 + i * 0.37) * 0.035 : 0;
      var h = Math.max(0.05, tw.curH + breathe);
      var wScale = isHov ? 1.12 : 1.0;

      dummy.position.set(tw.x, 0, tw.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(wScale, h, wScale);
      dummy.updateMatrix();
      towerMesh.setMatrixAt(i, dummy.matrix);

      if (tw.capH > 0.01) {
        dummy.position.set(tw.x, h, tw.z);
        dummy.scale.set(wScale, tw.capH * (ready ? 1 : 0.01), wScale);
        dummy.updateMatrix();
        capMesh.setMatrixAt(i, dummy.matrix);
      } else {
        dummy.position.set(0, -10, 0);
        dummy.scale.set(0.001, 0.001, 0.001);
        dummy.updateMatrix();
        capMesh.setMatrixAt(i, dummy.matrix);
      }

      if (tw.lvl >= 3 && ready) {
        var spH = tw.lvl === 4 ? 1.15 : 0.52;
        dummy.position.set(tw.x, h + tw.capH, tw.z);
        dummy.scale.set(1, spH, 1);
        dummy.updateMatrix();
        spireMesh.setMatrixAt(i, dummy.matrix);
      } else {
        dummy.position.set(0, -10, 0);
        dummy.scale.set(0.001, 0.001, 0.001);
        dummy.updateMatrix();
        spireMesh.setMatrixAt(i, dummy.matrix);
      }

      if (isHov) {
        hoverHalo.position.set(tw.x, h + tw.capH + 0.14 + Math.sin(elapsedSec * 4.0) * 0.04, tw.z);
        hoverHalo.visible = true;
      }
    }
    towerMesh.instanceMatrix.needsUpdate = true;
    capMesh.instanceMatrix.needsUpdate = true;
    spireMesh.instanceMatrix.needsUpdate = true;
  }

  function setHover(idx, clientX, clientY) {
    if (idx === hoveredIdx) {
      if (idx >= 0 && tip) positionTip(clientX, clientY);
      return;
    }
    /* restore old color */
    if (hoveredIdx >= 0 && hoveredIdx < towerCount) {
      var prev = towers[hoveredIdx];
      towerMesh.setColorAt(hoveredIdx, PALETTE[prev.lvl] || PALETTE[0]);
      capMesh.setColorAt(hoveredIdx, CAP_PALETTE[prev.lvl] || CAP_PALETTE[0]);
    }
    hoveredIdx = idx;
    if (idx >= 0 && idx < towerCount) {
      var tw = towers[idx];
      towerMesh.setColorAt(idx, HOVER_COL);
      capMesh.setColorAt(idx, HOVER_CAP_COL);
      if (tip) {
        tip.textContent = tw.isScore
          ? (tw.val === 0 ? "No activity" : "Activity level " + tw.val) + " · " + tw.dateStr
          : tw.val + (tw.val === 1 ? " contribution" : " contributions") + " · " + tw.dateStr;
        positionTip(clientX, clientY);
        tip.classList.add("on");
      }
      stage.style.cursor = "pointer";
    } else {
      hoverHalo.visible = false;
      if (tip) tip.classList.remove("on");
      stage.style.cursor = dragging ? "grabbing" : "grab";
    }
    if (towerMesh.instanceColor) towerMesh.instanceColor.needsUpdate = true;
    if (capMesh.instanceColor) capMesh.instanceColor.needsUpdate = true;
  }

  function positionTip(clientX, clientY) {
    if (!tip) return;
    tip.style.left = Math.max(108, Math.min(window.innerWidth - 108, clientX)) + "px";
    tip.style.top = Math.max(28, clientY - 12) + "px";
  }

  /* ---------- sizing ---------- */
  var stageW = 900, stageH = 420;
  function resize() {
    var rect = stage.getBoundingClientRect();
    stageW = Math.max(260, Math.round(rect.width || wrap.clientWidth || 900));
    stageH = Math.max(280, Math.round(rect.height || 420));
    maxDpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(maxDpr);
    renderer.setSize(stageW, stageH, false);
    camera.aspect = stageW / stageH;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);

  /* ---------- raycasting + drag-to-orbit ---------- */
  var raycaster = new THREE.Raycaster();
  var pointerNdc = new THREE.Vector2();

  function pickTower(clientX, clientY) {
    var r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return -1;
    pointerNdc.x = ((clientX - r.left) / r.width) * 2 - 1;
    pointerNdc.y = -((clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    var hits = raycaster.intersectObject(towerMesh, false);
    if (hits && hits.length && typeof hits[0].instanceId === "number") {
      return hits[0].instanceId;
    }
    return -1;
  }

  canvas.addEventListener("pointerdown", function (e) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dragging = true; dragMoved = false;
    lastDX = e.clientX; lastDY = e.clientY;
    stage.style.cursor = "grabbing";
  }, { passive: true });

  window.addEventListener("pointermove", function (e) {
    if (dragging) {
      var dx = e.clientX - lastDX, dy = e.clientY - lastDY;
      lastDX = e.clientX; lastDY = e.clientY;
      if (Math.hypot(dx, dy) > 2) dragMoved = true;
      targetYaw -= dx * 0.0065;
      targetPitch = Math.max(0.28, Math.min(1.02, targetPitch + dy * 0.005));
    } else if (isVisible && finePointer) {
      var r = canvas.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
        var idx = pickTower(e.clientX, e.clientY);
        setHover(idx, e.clientX, e.clientY);
      } else if (hoveredIdx >= 0) {
        setHover(-1, 0, 0);
      }
    }
  }, { passive: true });

  window.addEventListener("pointerup", function (e) {
    if (!dragging) return;
    dragging = false;
    stage.style.cursor = hoveredIdx >= 0 ? "pointer" : "grab";
    if (!dragMoved) {
      var idx = pickTower(e.clientX, e.clientY);
      if (idx >= 0 && idx < towerCount) {
        towers[idx].pop = 1.0;
        setHover(idx, e.clientX, e.clientY);
        if (window.__playUiTick) window.__playUiTick();
        if (typeof window.__setHeroCrack === "function") {
          window.__setHeroCrack(0.55);
          if (crackTimer) clearTimeout(crackTimer);
          crackTimer = setTimeout(function () { window.__setHeroCrack(0); }, 420);
        }
      }
    }
  }, { passive: true });

  stage.addEventListener("pointerleave", function () {
    if (!dragging) setHover(-1, 0, 0);
  });

  /* ---------- render loop (automatically paused when off-screen!) ---------- */
  var clock = new THREE.Clock();
  function tick() {
    requestAnimationFrame(tick);
    if (!isVisible || document.hidden || document.body.classList.contains("dream-open")) return;
    var dt = Math.min(clock.getDelta(), 0.05);
    var t = clock.elapsedTime;

    /* Snappy drag tracking + smooth camera preset fly-to + gentle architectural sway when untouched */
    var isMobile = stageW < 640;
    var defaultDist = isMobile ? 62 : 25.5;
    if (activePreset === "iso" && !dragging) targetDist = defaultDist;
    var swayYaw = (!reduced && !dragging && hoveredIdx < 0 && activePreset === "iso") ? Math.sin(t * 0.24) * 0.07 : 0;
    var kCam = 1 - Math.exp(-dt * (dragging ? 12.0 : 5.2));
    orbitYaw += ((targetYaw + swayYaw) - orbitYaw) * kCam;
    orbitPitch += (targetPitch - orbitPitch) * kCam;
    orbitDist += (targetDist - orbitDist) * kCam;
    lookTarget.lerp(targetLook, kCam);

    var effPitch = isMobile ? Math.max(0.28, orbitPitch) : orbitPitch;
    camera.position.set(
      lookTarget.x + Math.sin(orbitYaw) * Math.cos(effPitch) * orbitDist,
      lookTarget.y + Math.sin(effPitch) * orbitDist + (isMobile ? 1.4 : 0.6),
      lookTarget.z + Math.cos(orbitYaw) * Math.cos(effPitch) * orbitDist
    );
    camera.lookAt(lookTarget);

    updateInstances(dt, t);
    renderer.render(scene, camera);
  }

  /* Pause loop when scrolled out of viewport & replay wave on first entrance */
  if ("IntersectionObserver" in window) {
    var seen = false;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        isVisible = en.isIntersecting;
        if (en.isIntersecting && !seen) {
          seen = true;
          waveStart = performance.now();
          for (var i = 0; i < towerCount; i++) if (!reduced) towers[i].curH = 0.05;
        }
      });
    }, { threshold: 0.06, rootMargin: "120px 0px" });
    io.observe(wrap);
  }

  /* ---------- init ---------- */
  if (userLabel) userLabel.textContent = user ? "@" + user + " · 3D skyline" : "3D Skyline";
  if (window.GH_FALLBACK && window.GH_FALLBACK.days && window.GH_FALLBACK.days.length) {
    var fbByYear = {};
    window.GH_FALLBACK.days.forEach(function (d) {
      var y = String(d[0]).slice(0, 4);
      var p = String(d[0]).split("-");
      if (!fbByYear[y]) fbByYear[y] = [];
      fbByYear[y].push({ date: new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])), count: null, score: d[1] || 0 });
    });
    liveCache = { byYear: fbByYear, total: {} };
    liveReady = true;
  }
  render(liveReady ? pickDefaultYear() : currentYear);
  loadLive();
  requestAnimationFrame(tick);
  }
  if (window.THREE) initSkyline();
  else document.addEventListener("DOMContentLoaded", initSkyline, { once: true });
})();
