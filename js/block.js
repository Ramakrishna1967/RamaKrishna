/* Hyperrealistic 3D Optical Ice Block — V5 (Gallery-Grade daikifujita.com Physical Optics).
   - High-density sculpted SDF crystal (18 asymmetric cleavage planes, crisp k=0.022-0.036
     ridges, stepped fracture ledges, concave conchoidal lens scoops, pure analytical
     central-difference normals — zero triangle faceting!).
   - Real optical water-ice physics (IOR 1.309, F0=0.018 Schlick Fresnel, Beer-Lambert
     cool glacier-blue absorption, back-face exit refraction via thickness pass).
   - Live high-res offscreen refraction backdrop synced pixel-for-pixel to the DOM paper/
     night surface, 12 architectural grid lines, scrolling hero marquee typography &
     nearby section headings.
   - 5-tap spectral chromatic dispersion: deep ink-black distorted letter cores hugged
     tightly by vivid electric cobalt/cyan & fiery amber/orange/gold fringes (zero neon
     magenta tears, zero white marble foam!).
   - Macro-photographic rough silver sugar-frost strictly localized to the bottom shelf
     & narrow chiseled side strap + sharp wet-ice studio specular highlights.
   - Seamless warm golden-white caustic light beam (with subtle amber/cyan dispersion edge)
     & soft ambient contact shadow cast beneath the ice block.
   - Delicate 3D tilted orbiting text ribbon split into refracted back & crisp front arcs.
   - Scroll-velocity inertia tilt + discipline-row hover magnetic tilt.
   Uses vendored local Three.js 0.160.1 (works offline on BOTH http:// AND double-click file://!). */
(function () {
  "use strict";
  var THREE = window.THREE;
  if (!THREE) { console.error("[ice-block] THREE global missing"); return; }

  var canvas = document.getElementById("heroCanvas");
  if (!canvas || !canvas.getContext) return;

  var legacyRing = document.getElementById("orbitRing");
  if (legacyRing) legacyRing.style.display = "none";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
      premultipliedAlpha: false
    });
  } catch (err) {
    console.error("[ice-block] WebGL init failed:", err);
    return;
  }

  var maxDpr = Math.min(window.devicePixelRatio || 1, 2.5);
  renderer.setPixelRatio(maxDpr);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.autoClear = false;

  var FOV_DEG = 34;
  var CAM_Z = 12.0;
  var camera = new THREE.PerspectiveCamera(FOV_DEG, 1, 0.2, 80);
  camera.position.set(0, 0, CAM_Z);
  camera.lookAt(0, 0, 0);

  var bgScene = new THREE.Scene();
  var mainScene = new THREE.Scene();
  var backScene = new THREE.Scene();

  /* ---------- Deterministic Noise ---------- */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash3(ix, iy, iz) {
    var s = Math.sin(ix * 127.1 + iy * 311.7 + iz * 74.7) * 43758.5453123;
    return s - Math.floor(s);
  }
  function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function noise3(x, y, z) {
    var ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    var fx = fade(x - ix), fy = fade(y - iy), fz = fade(z - iz);
    var x00 = lerp(hash3(ix, iy, iz), hash3(ix + 1, iy, iz), fx);
    var x10 = lerp(hash3(ix, iy + 1, iz), hash3(ix + 1, iy + 1, iz), fx);
    var x01 = lerp(hash3(ix, iy, iz + 1), hash3(ix + 1, iy, iz + 1), fx);
    var x11 = lerp(hash3(ix, iy + 1, iz + 1), hash3(ix + 1, iy + 1, iz + 1), fx);
    return lerp(lerp(x00, x10, fy), lerp(x01, x11, fy), fz);
  }

  function fbm3(x, y, z, octaves) {
    var val = 0, amp = 0.5, freq = 1.0, sum = 0;
    for (var i = 0; i < octaves; i++) {
      val += amp * (noise3(x * freq, y * freq, z * freq) * 2.0 - 1.0);
      sum += amp; freq *= 2.08; amp *= 0.48;
    }
    return val / sum;
  }

  function smax(a, b, k) {
    var h = Math.max(k - Math.abs(a - b), 0.0) / k;
    return Math.max(a, b) + h * h * k * 0.25;
  }

  /* ---------- Sculpted 18-Plane Broken Glacier Crystal ---------- */
  function createHeroCleavagePlanes() {
    var raw = [
      /* Broad front glass lens windows + crisp diagonal prism split */
      { n: [-0.14,  0.12,  0.98], d: 0.96, k: 0.036 },
      { n: [ 0.58,  0.04,  0.81], d: 1.02, k: 0.026 },
      { n: [-0.60,  0.18,  0.78], d: 1.04, k: 0.028 },
      { n: [ 0.20, -0.44,  0.87], d: 1.04, k: 0.026 },
      { n: [-0.36, -0.34,  0.87], d: 1.12, k: 0.024 },

      /* Sharp jagged asymmetric crown peak (leaning slightly left-up like screenshots 1-4!) */
      { n: [-0.46,  0.85,  0.26], d: 1.14, k: 0.024 },
      { n: [ 0.58,  0.78,  0.24], d: 1.06, k: 0.022 },
      { n: [ 0.04,  0.95, -0.30], d: 1.22, k: 0.026 },
      { n: [-0.74,  0.64, -0.18], d: 1.16, k: 0.024 },

      /* Chiseled asymmetric left & right side slab walls */
      { n: [-0.96,  0.04,  0.26], d: 0.96, k: 0.024 },
      { n: [ 0.96, -0.06,  0.26], d: 1.02, k: 0.024 },
      { n: [-0.88, -0.28, -0.38], d: 1.04, k: 0.026 },
      { n: [ 0.88,  0.16, -0.44], d: 1.06, k: 0.026 },

      /* Angled back facets (creates dramatic internal lens thickness!) */
      { n: [-0.24,  0.16, -0.96], d: 0.92, k: 0.032 },
      { n: [ 0.50, -0.22, -0.84], d: 0.96, k: 0.028 },
      { n: [-0.44, -0.40, -0.80], d: 1.08, k: 0.026 },

      /* Chunky broken bottom shelf tilted subtly */
      { n: [ 0.08, -0.97,  0.22], d: 1.06, k: 0.022 },
      { n: [-0.26, -0.94, -0.22], d: 1.14, k: 0.020 }
    ];
    return raw.map(function (p) {
      var len = Math.hypot(p.n[0], p.n[1], p.n[2]);
      return { nx: p.n[0] / len, ny: p.n[1] / len, nz: p.n[2] / len, d: p.d, k: p.k };
    });
  }

  function createShardCleavagePlanes(seed) {
    var rng = mulberry32(seed);
    var planes = [];
    for (var i = 0; i < 10; i++) {
      var th = rng() * Math.PI * 2, cz = rng() * 2 - 1, sz = Math.sqrt(1 - cz * cz);
      planes.push({ nx: sz * Math.cos(th), ny: cz, nz: sz * Math.sin(th), d: 0.72 + rng() * 0.28, k: 0.024 });
    }
    return planes;
  }

  function buildIceCrystalGeometry(detail, planes, scaleVec, seed, isMain) {
    var base = new THREE.IcosahedronGeometry(1.0, detail);
    var posAttr = base.attributes.position;
    var count = posAttr.count;
    var sx = scaleVec[0], sy = scaleVec[1], sz = scaleVec[2];

    function evalSDF(x, y, z, includeMicro) {
      var px = x / sx, py = y / sy, pz = z / sz;
      var p0 = planes[0];
      var d = px * p0.nx + py * p0.ny + pz * p0.nz - p0.d;
      for (var i = 1; i < planes.length; i++) {
        var pl = planes[i];
        var pd = px * pl.nx + py * pl.ny + pz * pl.nz - pl.d;
        d = smax(d, pd, pl.k);
      }

      if (includeMicro) {
        if (isMain) {
          /* Dramatic stepped fracture diagonal across the prism */
          var diag = Math.sin(px * 2.2 - py * 1.5 + pz * 0.75 + seed);
          var step = Math.tanh(diag * 3.8) * 0.036;
          /* Subtle concave conchoidal lens scoops on front panes */
          var scoop1 = -0.058 * Math.exp(-((px + 0.14) * (px + 0.14) * 3.6 + (py - 0.12) * (py - 0.12) * 2.6)) * clamp(pz, 0.0, 1.0);
          var scoop2 = -0.036 * Math.exp(-((px - 0.36) * (px - 0.36) * 5.0 + (py + 0.22) * (py + 0.22) * 4.0)) * clamp(pz, 0.0, 1.0);
          var macroWave = fbm3(px * 1.45 + seed, py * 1.45 - 0.7, pz * 1.45 + 1.2, 3) * 0.036;
          /* Localized chiseled chip displacement on left vertical strap & bottom base */
          var leftStrap = Math.exp(-Math.pow((px + 0.80) * 5.4 + (py + 0.05) * 1.6, 2.0));
          var botBase = clamp((-py - 0.76) / 0.34, 0.0, 1.0);
          var chip = fbm3(px * 7.2 + 3.1, py * 7.2 - 1.7, pz * 7.2 + 2.3, 3) * 0.048;
          d += step + scoop1 + scoop2 + macroWave + (leftStrap * 0.90 + botBase * 1.0) * chip;
        } else {
          d += fbm3(px * 1.9 + seed, py * 1.9, pz * 1.9, 2) * 0.025;
        }
      }
      return d * Math.min(sx, Math.min(sy, sz));
    }

    function evalEdgeAndFrost(x, y, z) {
      var px = x / sx, py = y / sy, pz = z / sz;
      var min1 = -1e9, min2 = -1e9, bestIdx = 0;
      for (var i = 0; i < planes.length; i++) {
        var pl = planes[i];
        var pd = px * pl.nx + py * pl.ny + pz * pl.nz - pl.d;
        if (pd > min1) { min2 = min1; min1 = pd; bestIdx = i; }
        else if (pd > min2) { min2 = pd; }
      }
      var gap = Math.max(0.0, min1 - min2);
      var edge = Math.exp(-gap * 16.5);
      var frost = 0.0;
      if (isMain) {
        var bot = clamp((-py - 0.82) / 0.30, 0.0, 1.0);
        var leftStrap = Math.exp(-Math.pow((px + 0.80) * 5.4 + (py + 0.05) * 1.6, 2.0)) * clamp(pz + 0.55, 0.0, 1.0);
        var rightEdge = Math.exp(-Math.pow((px - 0.84) * 6.0 - (py - 0.16) * 1.8, 2.0)) * clamp(pz + 0.45, 0.0, 1.0);
        var n = fbm3(px * 6.8 + 4.2, py * 6.8 - 2.1, pz * 6.8 + 1.5, 3) * 0.5 + 0.5;
        frost = bot * (0.50 + n * 0.50)
              + leftStrap * (0.60 + n * 0.45)
              + rightEdge * (0.28 + n * 0.42)
              + edge * (0.12 + n * 0.15);
      } else {
        frost = edge * 0.24;
      }
      return { edge: clamp(edge, 0, 1), frost: clamp(frost, 0, 1), facet: bestIdx / planes.length };
    }

    var positions = new Float32Array(count * 3);
    var normals = new Float32Array(count * 3);
    var edges = new Float32Array(count);
    var frosts = new Float32Array(count);
    var facets = new Float32Array(count);
    var eps = 0.012;

    for (var i = 0; i < count; i++) {
      var dx = posAttr.getX(i), dy = posAttr.getY(i), dz = posAttr.getZ(i);
      var dLen = Math.hypot(dx, dy, dz) || 1;
      dx /= dLen; dy /= dLen; dz /= dLen;

      var lo = 0.05, hi = 2.6;
      for (var it = 0; it < 18; it++) {
        var mid = 0.5 * (lo + hi);
        if (evalSDF(dx * mid, dy * mid, dz * mid, true) < 0.0) lo = mid;
        else hi = mid;
      }
      var r = 0.5 * (lo + hi);
      var vx = dx * r, vy = dy * r, vz = dz * r;
      positions[i * 3] = vx; positions[i * 3 + 1] = vy; positions[i * 3 + 2] = vz;

      var gx = evalSDF(vx + eps, vy, vz, true) - evalSDF(vx - eps, vy, vz, true);
      var gy = evalSDF(vx, vy + eps, vz, true) - evalSDF(vx, vy - eps, vz, true);
      var gz = evalSDF(vx, vy, vz + eps, true) - evalSDF(vx, vy, vz - eps, true);
      var gLen = Math.hypot(gx, gy, gz) || 1;
      normals[i * 3] = gx / gLen; normals[i * 3 + 1] = gy / gLen; normals[i * 3 + 2] = gz / gLen;

      var ef = evalEdgeAndFrost(vx, vy, vz);
      edges[i] = ef.edge; frosts[i] = ef.frost; facets[i] = ef.facet;
    }

    base.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    base.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
    base.setAttribute("aEdge", new THREE.BufferAttribute(edges, 1));
    base.setAttribute("aFrost", new THREE.BufferAttribute(frosts, 1));
    base.setAttribute("aFacet", new THREE.BufferAttribute(facets, 1));
    base.computeBoundingSphere();
    return base;
  }

  /* ---------- Tileable Procedural Ice Detail Texture ---------- */
  function buildIceDetailTexture() {
    var size = 512;
    var c = document.createElement("canvas");
    c.width = c.height = size;
    var ctx = c.getContext("2d");
    var img = ctx.createImageData(size, size);
    var d = img.data;

    function tHash(ix, iy, p) {
      var x = ((ix % p) + p) % p, y = ((iy % p) + p) % p;
      var s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
      return s - Math.floor(s);
    }
    function tNoise(u, v, p) {
      var x = u * p, y = v * p, ix = Math.floor(x), iy = Math.floor(y);
      var fx = fade(x - ix), fy = fade(y - iy);
      return lerp(lerp(tHash(ix, iy, p), tHash(ix + 1, iy, p), fx),
                  lerp(tHash(ix, iy + 1, p), tHash(ix + 1, iy + 1, p), fx), fy);
    }
    function tWorley(u, v, p) {
      var x = u * p, y = v * p, ix = Math.floor(x), iy = Math.floor(y), minD = 9;
      for (var oy = -1; oy <= 1; oy++) {
        for (var ox = -1; ox <= 1; ox++) {
          var cx = ix + ox, cy = iy + oy;
          var dx = (cx + tHash(cx, cy, p)) - x;
          var dy = (cy + tHash(cx + 19, cy + 47, p)) - y;
          var dist = dx * dx + dy * dy;
          if (dist < minD) minD = dist;
        }
      }
      return Math.sqrt(minD);
    }

    for (var y = 0; y < size; y++) {
      var v = y / size;
      for (var x = 0; x < size; x++) {
        var u = x / size;
        var n1 = tNoise(u, v, 8) * 0.5 + tNoise(u, v, 16) * 0.28 + tNoise(u, v, 32) * 0.14 + tNoise(u, v, 64) * 0.08;
        var pit = clamp(tWorley(u, v, 26) * 0.92, 0.0, 1.0);
        var fine = tNoise(u, v, 48) * 0.55 + tNoise(u, v, 96) * 0.45;
        var idx = (y * size + x) * 4;
        d[idx] = Math.floor(clamp(n1, 0, 1) * 255);
        d[idx + 1] = Math.floor(clamp(pit, 0, 1) * 255);
        d[idx + 2] = Math.floor(clamp(fine, 0, 1) * 255);
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    var rng = mulberry32(42077);
    ctx.globalCompositeOperation = "lighter";
    for (var s = 0; s < 120; s++) {
      var sx = rng() * size, sy = rng() * size, ang = rng() * Math.PI * 2, len = 26 + rng() * 120;
      ctx.strokeStyle = "rgba(235,248,255," + (0.05 + rng() * 0.11).toFixed(3) + ")";
      ctx.lineWidth = 0.5 + rng() * 0.9;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len); ctx.stroke();
    }

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    tex.needsUpdate = true;
    return tex;
  }

  /* ---------- Build Crystal & Internal Fracture Planes ---------- */
  var detailTex = buildIceDetailTexture();
  var heroPlanes = createHeroCleavagePlanes();
  var heroGeo = buildIceCrystalGeometry(5, heroPlanes, [1.34, 1.56, 1.18], 2.1, true);

  var internalGroup = new THREE.Group();
  var crackSheetMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uOpacity: { value: 0.24 }, uDark: { value: 0.0 }, uCrackBoost: { value: 0.0 } },
    vertexShader: [
      "varying vec2 vUv; varying vec3 vNormalV; varying vec3 vViewPos;",
      "void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vViewPos=-mv.xyz; vNormalV=normalize(normalMatrix*normal); gl_Position=projectionMatrix*mv; }"
    ].join("\n"),
    fragmentShader: [
      "uniform float uOpacity; uniform float uDark; uniform float uCrackBoost;",
      "varying vec2 vUv; varying vec3 vNormalV; varying vec3 vViewPos;",
      "float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }",
      "float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }",
      "void main(){",
      "  float edge = 1.0 - smoothstep(0.30, 0.94, length(vUv*2.0-1.0));",
      "  float vein = pow(1.0 - abs(vn(vUv*8.5)*2.0-1.0), 10.0) * 0.85;",
      "  float vein2 = pow(1.0 - abs(vn(vUv*19.0+2.7)*2.0-1.0), 12.0) * 0.50;",
      "  float rim = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewPos))), 2.8);",
      "  float a = (vein + vein2 + rim * 0.22) * edge * (uOpacity + uCrackBoost * 0.72);",
      "  if (a < 0.01) discard;",
      "  gl_FragColor = vec4(mix(vec3(0.95,0.98,1.0), vec3(0.60,0.88,1.0), uDark), a);",
      "}"
    ].join("\n")
  });
  [
    { pos: [ 0.04,  0.14, -0.04], rot: [ 0.42,  0.22,  0.74], scale: [1.55, 2.00, 1] },
    { pos: [-0.20, -0.32,  0.06], rot: [-0.60,  0.54, -0.40], scale: [1.48, 1.52, 1] },
    { pos: [ 0.22,  0.40,  0.02], rot: [ 0.85, -0.36,  0.22], scale: [1.22, 1.40, 1] }
  ].forEach(function (sp) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), crackSheetMat);
    m.position.set(sp.pos[0], sp.pos[1], sp.pos[2]);
    m.rotation.set(sp.rot[0], sp.rot[1], sp.rot[2]);
    m.scale.set(sp.scale[0], sp.scale[1], sp.scale[2]);
    internalGroup.add(m);
  });
  bgScene.add(internalGroup);

  var bubbleGeo = new THREE.SphereGeometry(0.022, 6, 6);
  var bubbleMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.36, depthWrite: false });
  var BUBBLE_COUNT = 34;
  var bubbles = new THREE.InstancedMesh(bubbleGeo, bubbleMat, BUBBLE_COUNT);
  var bRng = mulberry32(99103), dummy = new THREE.Object3D();
  for (var bi = 0; bi < BUBBLE_COUNT; bi++) {
    var ang = bRng() * Math.PI * 2, rad = Math.pow(bRng(), 0.7) * 0.64;
    var bs = 0.45 + Math.pow(bRng(), 2.2) * 1.1;
    dummy.position.set(Math.cos(ang) * rad, -0.88 + bRng() * 1.35, Math.sin(ang) * rad * 0.7);
    dummy.scale.set(bs, bs * (1.0 + bRng() * 1.4), bs);
    dummy.updateMatrix(); bubbles.setMatrixAt(bi, dummy.matrix);
  }
  bubbles.instanceMatrix.needsUpdate = true;
  internalGroup.add(bubbles);

  /* ---------- Pass 1: Back-Face Normal + Thickness ---------- */
  var backFaceMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: true, depthTest: true,
    uniforms: { uNearZ: { value: 6.0 }, uFarZ: { value: 18.0 } },
    vertexShader: "varying vec3 vNormalV; varying float vDepth; uniform float uNearZ; uniform float uFarZ; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vNormalV=normalize(normalMatrix*normal); vDepth=clamp((-mv.z-uNearZ)/(uFarZ-uNearZ),0.0,1.0); gl_Position=projectionMatrix*mv; }",
    fragmentShader: "varying vec3 vNormalV; varying float vDepth; void main(){ gl_FragColor=vec4(normalize(vNormalV)*0.5+0.5, vDepth); }"
  });
  var backBlock = new THREE.Mesh(heroGeo, backFaceMat);
  backScene.add(backBlock);

  /* ---------- Pass 3: V5 Hyperreal Optical Ice Shader ---------- */
  var iceMaterial = new THREE.ShaderMaterial({
    transparent: false, depthWrite: true, depthTest: true, side: THREE.FrontSide,
    uniforms: {
      uBackTex: { value: null },
      uBgTex: { value: null },
      uDetailTex: { value: detailTex },
      uResolution: { value: new THREE.Vector2(1280, 720) },
      uNearZ: { value: 6.0 },
      uFarZ: { value: 18.0 },
      uTime: { value: 0 },
      uDark: { value: 0 },
      uCrack: { value: 0 },
      uDispersion: { value: 0.0092 },
      uRefractionStrength: { value: 0.098 },
      uHeroMode: { value: 1.0 }
    },
    vertexShader: [
      "attribute float aEdge; attribute float aFrost; attribute float aFacet;",
      "varying vec3 vNormalW; varying vec3 vNormalV; varying vec3 vWorldPos; varying vec3 vLocalPos; varying vec3 vViewPos;",
      "varying float vEdge; varying float vFrost; varying float vFacet; varying float vFrontDepth;",
      "uniform float uNearZ; uniform float uFarZ;",
      "void main(){",
      "  vEdge=aEdge; vFrost=aFrost; vFacet=aFacet; vLocalPos=position;",
      "  vec4 wp=modelMatrix*vec4(position,1.0); vWorldPos=wp.xyz;",
      "  vec4 mv=viewMatrix*wp; vViewPos=-mv.xyz;",
      "  vFrontDepth=clamp((-mv.z-uNearZ)/(uFarZ-uNearZ),0.0,1.0);",
      "  vNormalW=normalize(mat3(modelMatrix)*normal);",
      "  vNormalV=normalize(normalMatrix*normal);",
      "  gl_Position=projectionMatrix*mv;",
      "}"
    ].join("\n"),
    fragmentShader: [
      "precision highp float;",
      "uniform sampler2D uBackTex; uniform sampler2D uBgTex; uniform sampler2D uDetailTex;",
      "uniform vec2 uResolution; uniform float uNearZ; uniform float uFarZ;",
      "uniform float uTime; uniform float uDark; uniform float uCrack;",
      "uniform float uDispersion; uniform float uRefractionStrength; uniform float uHeroMode;",
      "varying vec3 vNormalW; varying vec3 vNormalV; varying vec3 vWorldPos; varying vec3 vLocalPos; varying vec3 vViewPos;",
      "varying float vEdge; varying float vFrost; varying float vFacet; varying float vFrontDepth;",
      "",
      "vec3 triDetail(vec3 p, vec3 n, float scale){",
      "  vec3 w = abs(n); w = pow(w, vec3(4.0)); w /= (w.x + w.y + w.z + 1e-5);",
      "  return texture2D(uDetailTex, p.yz*scale).rgb*w.x + texture2D(uDetailTex, p.zx*scale).rgb*w.y + texture2D(uDetailTex, p.xy*scale).rgb*w.z;",
      "}",
      "",
      "vec3 studioEnv(vec3 R, float rough, float dark){",
      "  vec3 dir = normalize(R); float y = dir.y;",
      "  vec3 topCol = mix(vec3(0.95,0.98,1.00), vec3(0.18,0.28,0.46), dark);",
      "  vec3 horCol = mix(vec3(0.62,0.70,0.78), vec3(0.05,0.08,0.16), dark);",
      "  vec3 botCol = mix(vec3(0.82,0.84,0.84), vec3(0.02,0.04,0.09), dark);",
      "  vec3 env = y > 0.0 ? mix(horCol, topCol, pow(y,0.6)) : mix(horCol, botCol, pow(-y,0.7));",
      "  float s1 = smoothstep(0.75-rough*0.2, 0.87, dot(dir, normalize(vec3(0.35,0.78,0.50))));",
      "  float s2 = smoothstep(0.81-rough*0.2, 0.92, dot(dir, normalize(vec3(-0.74,0.32,0.56))));",
      "  float neg = smoothstep(0.72, 0.89, dot(dir, normalize(vec3(0.64,-0.22,0.73))));",
      "  env *= (1.0 - neg * mix(0.70, 0.52, dark));",
      "  env += mix(vec3(1.18,1.20,1.22), vec3(0.68,0.90,1.25), dark) * (s1*0.88 + s2*0.58);",
      "  return env;",
      "}",
      "",
      "void main(){",
      "  vec2 screenUV = gl_FragCoord.xy / uResolution;",
      "  vec3 V = normalize(vViewPos);",
      "  vec3 N0 = normalize(vNormalV); vec3 Nw0 = normalize(vNormalW);",
      "  vec3 dMacro = triDetail(vLocalPos, Nw0, 0.65);",
      "  vec3 dMicro = triDetail(vLocalPos + vec3(1.7,2.3,0.9), Nw0, 2.45);",
      "  vec3 dFrost = triDetail(vLocalPos - vec3(0.8,1.1,2.7), Nw0, 7.20);",
      "",
      "  float frost = clamp(vFrost * (0.45 + dFrost.b * 0.65), 0.0, 0.92);",
      "  vec3 bump = vec3((dMicro.r-0.5)*0.022+(dFrost.g-0.5)*frost*0.30, (dMicro.g-0.5)*0.022+(dFrost.b-0.5)*frost*0.30, (dMacro.r-0.5)*0.018);",
      "  vec3 N = normalize(N0 + bump); vec3 Nw = normalize(Nw0 + bump);",
      "",
      "  vec4 backData = texture2D(uBackTex, screenUV);",
      "  vec3 backN = normalize(backData.rgb * 2.0 - 1.0);",
      "  float thickness = max(0.08, (backData.a - vFrontDepth) * (uFarZ - uNearZ));",
      "  float thickNorm = clamp(thickness / 2.8, 0.0, 1.0);",
      "",
      "  float aspect = uResolution.x / max(uResolution.y, 1.0);",
      "  vec2 aspectFix = vec2(1.0 / aspect, 1.0);",
      "  float dispBoost = (1.0 + thickNorm * 1.1 + vEdge * 1.35) * mix(0.42, 1.28, uHeroMode) * (1.0 + uCrack * 1.5);",
      "  float amp = uRefractionStrength * (0.50 + 0.60 * thickNorm);",
      "  vec2 frostJit = (dFrost.rg - 0.5) * frost * 0.014 * aspectFix;",
      "",
      "  vec2 baseBend = (N.xy * 0.88 - backN.xy * 0.24 + (dMacro.rg - 0.5) * 0.14) * amp * aspectFix;",
      "  vec2 dispDir = normalize(N.xy + vec2(0.28, -0.18)) * uDispersion * dispBoost * aspectFix;",
      "",
      "  vec3 s0 = texture2D(uBgTex, clamp(screenUV + baseBend - dispDir * 1.45 + frostJit, 0.002, 0.998)).rgb;",
      "  vec3 s1 = texture2D(uBgTex, clamp(screenUV + baseBend - dispDir * 0.72 + frostJit, 0.002, 0.998)).rgb;",
      "  vec3 s2 = texture2D(uBgTex, clamp(screenUV + baseBend + frostJit, 0.002, 0.998)).rgb;",
      "  vec3 s3 = texture2D(uBgTex, clamp(screenUV + baseBend + dispDir * 0.72 + frostJit, 0.002, 0.998)).rgb;",
      "  vec3 s4 = texture2D(uBgTex, clamp(screenUV + baseBend + dispDir * 1.45 + frostJit, 0.002, 0.998)).rgb;",
      "",
      "  float redCh   = s0.r * 0.44 + s1.r * 0.36 + s2.r * 0.20;",
      "  float greenCh = s1.g * 0.22 + s2.g * 0.56 + s3.g * 0.22;",
      "  float blueCh  = s2.b * 0.20 + s3.b * 0.36 + s4.b * 0.44;",
      "  vec3 refrCol = vec3(redCh, greenCh, blueCh);",
      "",
      "  /* Crisp ink-black letter cores + tight vivid cobalt-blue/cyan & amber-orange prism rims */",
      "  float luma = dot(refrCol, vec3(0.2126, 0.7152, 0.0722));",
      "  vec3 chroma = refrCol - vec3(luma);",
      "  float coreDarken = mix(1.0, smoothstep(0.06, 0.68, luma) * 0.94 + 0.06, (1.0 - uDark) * 0.88);",
      "  vec3 boosted = vec3(luma) + chroma * 1.78;",
      "  float rbDiff = redCh - blueCh;",
      "  boosted += vec3(0.15, 0.04, -0.10) * max(rbDiff, 0.0) * 1.35 * uHeroMode;",
      "  boosted += vec3(-0.12, 0.03, 0.22) * max(-rbDiff, 0.0) * 1.55 * uHeroMode;",
      "  refrCol = clamp(boosted * coreDarken, vec3(0.0), vec3(1.12));",
      "",
      "  vec3 lightGlass = mix(vec3(0.88, 0.94, 0.98), vec3(0.62, 0.73, 0.82), thickNorm * 0.68);",
      "  vec3 darkGlass  = mix(vec3(0.30, 0.44, 0.62), vec3(0.03, 0.07, 0.16), thickNorm * 0.84);",
      "  refrCol *= mix(lightGlass, darkGlass, uDark);",
      "",
      "  float ndotv = clamp(dot(N, V), 0.0, 1.0);",
      "  float fresnel = 0.018 + 0.982 * pow(1.0 - ndotv, 4.8);",
      "  vec3 Vw = normalize(vec3(0.0,0.0,12.0) - vWorldPos);",
      "  vec3 Rw = reflect(-Vw, Nw);",
      "  vec3 reflCol = studioEnv(Rw, frost * 0.52, uDark);",
      "",
      "  /* V8 Final: Ultra-real 4K wet-ice pinpoint specular + cool architectural sky sheen */",
      "  vec3 L1 = normalize(vec3(0.44, 0.78, 0.56));",
      "  vec3 L2 = normalize(vec3(-0.76, 0.28, 0.60));",
      "  vec3 L3 = normalize(vec3(0.16, -0.78, 0.58));",
      "  float shinSharp = mix(520.0, 30.0, frost);",
      "  float shinSoft  = mix(44.0, 14.0, frost);",
      "  float spec1 = pow(max(dot(Nw, normalize(L1+Vw)), 0.0), shinSharp) * mix(2.65, 0.44, frost);",
      "  float specSoft = pow(max(dot(Nw, normalize(L1+Vw)), 0.0), shinSoft) * mix(0.32, 0.11, frost);",
      "  float spec2 = pow(max(dot(Nw, normalize(L2+Vw)), 0.0), shinSharp*0.40) * mix(1.36, 0.32, frost);",
      "  float spec3 = pow(max(dot(Nw, normalize(L3+Vw)), 0.0), 82.0) * 0.54;",
      "",
      "  /* Crisp granular sugar-frost ONLY on bottom ledge & left fractured strap */",
      "  float grain = 0.42 + 0.58 * dFrost.g;",
      "  vec3 frostAlbedo = mix(vec3(0.66, 0.72, 0.76), vec3(0.28, 0.38, 0.52), uDark);",
      "  float fDiff = 0.54 + 0.54 * max(dot(Nw, L1), 0.0);",
      "  vec3 interior = mix(refrCol, frostAlbedo * fDiff * grain, frost * mix(0.80, 0.58, uDark));",
      "",
      "  /* Delicate hairline cleavage cracks (NOT white marble foam!) */",
      "  float crackStreak = pow(1.0 - abs(dMacro.r * 2.0 - 1.0), 15.0) * 0.09 + pow(1.0 - abs(dMicro.r * 2.0 - 1.0), 18.0) * 0.06;",
      "  interior += mix(vec3(0.92, 0.97, 1.00), vec3(0.55, 0.84, 1.00), uDark) * crackStreak * (1.0 - frost * 0.4);",
      "",
      "  /* Razor-crisp dark slate edge bevel contrast + sub-zero cyan subsurface edge glow */",
      "  float rimDark = pow(1.0 - ndotv, 1.95) * (1.0 - uDark) * (1.0 - frost * 0.28);",
      "  interior = mix(interior, vec3(0.11, 0.16, 0.22), rimDark * 0.70);",
      "  float seam = smoothstep(0.46, 0.94, vEdge);",
      "  interior += mix(vec3(0.74, 0.86, 0.94), vec3(0.44, 0.78, 1.00), uDark) * seam * (0.30 + 0.22 * dMicro.b);",
      "  float sss = pow(1.0 - ndotv, 3.2) * (0.45 + 0.55 * thickNorm);",
      "  interior += mix(vec3(0.72, 0.89, 0.98), vec3(0.28, 0.60, 0.92), uDark) * sss * mix(0.16, 0.28, uDark);",
      "",
      "  /* Clean noise-free glass specular finish */",
      "  float reflMix = clamp(fresnel * mix(0.76, 0.94, uDark) + mix(0.012, 0.075, uDark), 0.0, 0.92);",
      "  vec3 col = mix(interior, reflCol, reflMix);",
      "  col += vec3(1.00, 1.00, 1.02) * (spec1 + specSoft);",
      "  col += mix(vec3(0.80, 0.94, 1.00), vec3(0.54, 0.88, 1.00), uDark) * spec2;",
      "  col += mix(vec3(1.00, 0.92, 0.78), vec3(0.58, 0.52, 0.96), uDark) * spec3;",
      "",
      "  /* Delicate real-ice thin-film bevel iridescence (ultra-subtle on light, crisp on dark obsidian) */",
      "  float sp = dot(Nw, vec3(0.7,0.5,0.4)) * 2.6 + vLocalPos.y * 1.15;",
      "  vec3 prism = 0.5 + 0.5 * cos(6.28318 * (sp + vec3(0.0, 0.33, 0.67)));",
      "  float iridEdge = seam * 0.26 + pow(1.0 - ndotv, 3.2) * 0.18;",
      "  col += prism * iridEdge * mix(0.07, 0.98, uDark);",,
      "  if (uCrack > 0.005) {",
      "    float cp = pow(1.0 - abs(dMacro.r*2.0-1.0), 8.0) + pow(1.0 - abs(dMicro.r*2.0-1.0), 9.0) * 0.6;",
      "    col += mix(vec3(0.95,0.98,1.0), vec3(0.55,0.88,1.0), uCrack) * (cp + seam * 0.6) * uCrack * 1.4;",
      "  }",
      "",
      "  col = col / (1.0 + max(col - vec3(0.92), vec3(0.0)) * 0.52);",
      "  col = pow(clamp(col, vec3(0.0), vec3(1.0)), vec3(1.0 / 2.2));",
      "  gl_FragColor = vec4(col, 1.0);",
      "}"
    ].join("\n")
  });

  var heroBlock = new THREE.Mesh(heroGeo, iceMaterial);
  mainScene.add(heroBlock);

  var crackLines = new THREE.LineSegments(
    new THREE.EdgesGeometry(heroGeo, 20),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })
  );
  heroBlock.add(crackLines);

  /* ---------- Seamless Cast Caustic Beam (warm gold + subtle prismatic rim!) ---------- */
  var causticMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uIntensity: { value: 0.95 }, uDark: { value: 0.0 }, uRot: { value: 0.0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: [
      "varying vec2 vUv; uniform float uTime; uniform float uIntensity; uniform float uDark; uniform float uRot;",
      "void main(){",
      "  vec2 p = vUv * 2.0 - 1.0;",
      "  float mask = smoothstep(0.98, 0.34, length(p));",
      "  float shadowD = length(vec2(p.x * 1.45 + 0.05, p.y * 1.85 - 0.16));",
      "  float shadow = exp(-shadowD * shadowD * 5.6) * 0.18 * (1.0 - uDark);",
      "  float ang = 0.52 + sin(uRot * 0.65) * 0.08;",
      "  float ca = cos(ang), sa = sin(ang);",
      "  vec2 cp = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);",
      "  float coreBeam = exp(-cp.x * cp.x * 48.0) * exp(-(cp.y + 0.12) * (cp.y + 0.12) * 4.2);",
      "  float warmHalo = exp(-cp.x * cp.x * 12.0) * exp(-(cp.y + 0.10) * (cp.y + 0.10) * 3.0);",
      "  float pulse = 0.94 + 0.06 * sin(uTime * 1.2 + cp.y * 2.5);",
      "  vec3 gold = mix(vec3(1.00, 0.87, 0.54), vec3(0.35, 0.72, 1.00), uDark);",
      "  vec3 edgeCyan = mix(vec3(0.75, 0.92, 1.00), vec3(0.55, 0.68, 1.00), uDark);",
      "  vec3 rimTint = mix(gold, edgeCyan, smoothstep(0.06, 0.24, abs(cp.x)));",
      "  vec3 whiteHot = mix(vec3(1.00, 0.99, 0.96), vec3(0.82, 0.96, 1.00), uDark);",
      "  float gw = (warmHalo * 0.72 + coreBeam * 1.38) * pulse;",
      "  vec3 col = mix(vec3(0.06, 0.08, 0.12), rimTint, clamp(gw / (shadow + gw + 0.001), 0.0, 1.0));",
      "  col = mix(col, whiteHot, clamp(coreBeam * 1.28, 0.0, 1.0));",
      "  float alpha = clamp((shadow + gw * 0.78) * mask * uIntensity, 0.0, 0.94);",
      "  gl_FragColor = vec4(col, alpha);",
      "}"
    ].join("\n")
  });
  var causticQuad = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 5.8), causticMat);
  causticQuad.renderOrder = -2;
  mainScene.add(causticQuad);

  /* ---------- Delicate Thin 3D Depth-Split Orbiting Text Ribbon ---------- */
  var ribbonCanvas = document.createElement("canvas");
  ribbonCanvas.width = 2048; ribbonCanvas.height = 96;
  var rCtx = ribbonCanvas.getContext("2d");
  var ribbonTex = new THREE.CanvasTexture(ribbonCanvas);
  ribbonTex.wrapS = THREE.RepeatWrapping; ribbonTex.wrapT = THREE.ClampToEdgeWrapping;
  ribbonTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  var currentRibbonText = "", currentRibbonDark = -1;
  function updateRibbonTexture(text, isDark) {
    if (text === currentRibbonText && isDark === currentRibbonDark) return;
    currentRibbonText = text; currentRibbonDark = isDark;
    rCtx.clearRect(0, 0, ribbonCanvas.width, ribbonCanvas.height);
    rCtx.fillStyle = isDark ? "rgba(236, 234, 228, 0.90)" : "rgba(18, 18, 18, 0.92)";
    rCtx.font = "500 32px 'Inter Tight', 'Helvetica Neue', Arial, sans-serif";
    rCtx.textBaseline = "middle";
    var unit = text.toUpperCase(), targetW = ribbonCanvas.width, spacing = 7.5, singleW = 0;
    for (var i = 0; i < unit.length; i++) singleW += rCtx.measureText(unit[i]).width + spacing;
    if (singleW < 10) return;
    var reps = Math.max(1, Math.round(targetW / singleW)), scaleX = targetW / (reps * singleW);
    rCtx.save(); rCtx.scale(scaleX, 1);
    var x = 0;
    for (var r = 0; r < reps; r++) {
      for (var c = 0; c < unit.length; c++) {
        rCtx.fillText(unit[c], x, ribbonCanvas.height / 2 + 1);
        x += rCtx.measureText(unit[c]).width + spacing;
      }
    }
    rCtx.restore();
    ribbonTex.needsUpdate = true;
  }

  var ribbonGeo = new THREE.CylinderGeometry(2.75, 2.75, 0.135, 160, 1, true);
  function makeRibbonMat(isBack) {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uMap: { value: ribbonTex }, uOpacity: { value: isBack ? 0.36 : 0.88 }, uBlockZ: { value: 0.0 } },
      vertexShader: "varying vec2 vUv; varying float vWorldZ; void main(){ vUv=uv; vec4 wp=modelMatrix*vec4(position,1.0); vWorldZ=wp.z; gl_Position=projectionMatrix*viewMatrix*wp; }",
      fragmentShader: [
        "uniform sampler2D uMap; uniform float uOpacity; uniform float uBlockZ; varying vec2 vUv; varying float vWorldZ;",
        "void main(){",
        isBack ? "  if (vWorldZ >= uBlockZ) discard;" : "  if (vWorldZ < uBlockZ) discard;",
        "  vec4 tex = texture2D(uMap, vUv); if (tex.a < 0.04) discard;",
        "  gl_FragColor = vec4(tex.rgb, tex.a * uOpacity);",
        "}"
      ].join("\n")
    });
  }
  var ribbonBackMat = makeRibbonMat(true), ribbonFrontMat = makeRibbonMat(false);
  var ribbonBack = new THREE.Mesh(ribbonGeo, ribbonBackMat);
  var ribbonFront = new THREE.Mesh(ribbonGeo, ribbonFrontMat);
  ribbonFront.renderOrder = 2;
  bgScene.add(ribbonBack);
  mainScene.add(ribbonFront);

  /* ---------- V6: 16 Sculpted Refractive Ice Shards — True Continuous Shatter & Re-Assembly ---------- */
  var shardMat = iceMaterial.clone();
  shardMat.uniforms = THREE.UniformsUtils.clone(iceMaterial.uniforms);
  shardMat.uniforms.uDetailTex.value = detailTex;
  shardMat.uniforms.uHeroMode.value = 0.85;
  shardMat.uniforms.uDispersion.value = 0.0085;

  var shards = [], sRng = mulberry32(55211);
  /* 16 balanced outer-margin rest positions — keeps every project card 100% readable while framing Works! */
  var shardDefs = [
    /* Left column cluster — positioned cleanly ABOVE the bottom-left project title block! */
    { nx: -0.89, ny:  0.64, nz: -0.6, sx: 0.38, sy: 0.48, sz: 0.30, arc:  0.55 },
    { nx: -0.84, ny:  0.22, nz: -0.3, sx: 0.28, sy: 0.40, sz: 0.24, arc:  0.35 },
    { nx: -0.64, ny:  0.46, nz: -0.8, sx: 0.24, sy: 0.20, sz: 0.18, arc:  0.45 },
    { nx: -0.72, ny:  0.02, nz: -0.7, sx: 0.20, sy: 0.16, sz: 0.16, arc: -0.20 },
    /* Top & bottom delicate splinter chips */
    { nx: -0.48, ny:  0.80, nz: -1.1, sx: 0.22, sy: 0.16, sz: 0.16, arc:  0.75 },
    { nx: -0.10, ny:  0.85, nz: -1.2, sx: 0.18, sy: 0.22, sz: 0.14, arc:  0.82 },
    { nx:  0.36, ny:  0.82, nz: -1.1, sx: 0.24, sy: 0.15, sz: 0.16, arc:  0.70 },
    { nx:  0.14, ny: -0.84, nz: -1.0, sx: 0.20, sy: 0.14, sz: 0.14, arc: -0.55 },
    /* Right edge dramatic crystal pieces */
    { nx:  0.90, ny:  0.68, nz: -0.6, sx: 0.42, sy: 0.52, sz: 0.30, arc:  0.60 },
    { nx:  0.94, ny:  0.04, nz: -0.4, sx: 0.30, sy: 0.44, sz: 0.24, arc:  0.22 },
    { nx:  0.88, ny: -0.62, nz: -0.5, sx: 0.40, sy: 0.34, sz: 0.28, arc: -0.35 },
    { nx:  0.60, ny: -0.80, nz: -0.9, sx: 0.22, sy: 0.18, sz: 0.16, arc: -0.50 },
    /* Fine tumbling glass micro-shards adding depth parallax */
    { nx: -0.74, ny:  0.42, nz:  0.2, sx: 0.14, sy: 0.22, sz: 0.12, arc:  0.92 },
    { nx: -0.58, ny: -0.32, nz:  0.3, sx: 0.13, sy: 0.18, sz: 0.11, arc:  0.48 },
    { nx:  0.74, ny:  0.40, nz:  0.1, sx: 0.15, sy: 0.21, sz: 0.12, arc:  0.85 },
    { nx:  0.72, ny: -0.28, nz:  0.2, sx: 0.14, sy: 0.17, sz: 0.11, arc: -0.30 }
  ];
  for (var si = 0; si < shardDefs.length; si++) {
    var df = shardDefs[si];
    var sg = buildIceCrystalGeometry(3, createShardCleavagePlanes(100 + si * 37), [df.sx, df.sy, df.sz], si * 1.9, false);
    var sm = new THREE.Mesh(sg, shardMat);
    sm.userData = {
      nx: df.nx, ny: df.ny, nz: df.nz, arc: df.arc,
      /* Tight packed offset inside the parent crystal silhouette right before breakup! */
      cx: (sRng() * 2 - 1) * 0.52,
      cy: (sRng() * 2 - 1) * 0.72,
      cz: (sRng() * 2 - 1) * 0.42,
      ph: sRng() * 6.28,
      drift: 0.40 + sRng() * 0.55,
      rx0: sRng() * 6.28, ry0: sRng() * 6.28, rz0: sRng() * 6.28,
      spinX: (sRng() > 0.5 ? 1 : -1) * (1.8 + sRng() * 2.4),
      spinY: (sRng() > 0.5 ? 1 : -1) * (2.2 + sRng() * 2.8),
      spinZ: (sRng() > 0.5 ? 1 : -1) * (1.4 + sRng() * 2.0),
      idleSpd: (sRng() > 0.5 ? 1 : -1) * (0.20 + sRng() * 0.32)
    };
    sm.visible = false;
    mainScene.add(sm); shards.push(sm);
  }

  /* Frost dust burst ring spawned at exact breakup point */
  var burstCount = 64;
  var burstDirs = new Float32Array(burstCount * 3);
  var burstPos = new Float32Array(burstCount * 3);
  var brRng = mulberry32(77319);
  for (var bdi = 0; bdi < burstCount; bdi++) {
    var bt = brRng() * Math.PI * 2, bz = brRng() * 2 - 1, bs2 = Math.sqrt(1 - bz * bz);
    var spd = 0.8 + brRng() * 2.8;
    burstDirs[bdi * 3] = bs2 * Math.cos(bt) * spd;
    burstDirs[bdi * 3 + 1] = bz * spd * 0.85;
    burstDirs[bdi * 3 + 2] = bs2 * Math.sin(bt) * spd * 0.5;
  }
  var burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute("position", new THREE.BufferAttribute(burstPos, 3));
  var burstTexCanvas = document.createElement("canvas");
  burstTexCanvas.width = burstTexCanvas.height = 32;
  var btCtx = burstTexCanvas.getContext("2d");
  var brg = btCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
  brg.addColorStop(0, "rgba(255,255,255,1)"); brg.addColorStop(0.4, "rgba(218,238,248,0.65)"); brg.addColorStop(1, "rgba(218,238,248,0)");
  btCtx.fillStyle = brg; btCtx.fillRect(0, 0, 32, 32);
  var burstTex = new THREE.CanvasTexture(burstTexCanvas);
  var burstMat = new THREE.PointsMaterial({
    map: burstTex, color: 0xe6f2f9, size: 0.16, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true
  });
  var burstPoints = new THREE.Points(burstGeo, burstMat);
  burstPoints.visible = false;
  mainScene.add(burstPoints);

  /* ---------- Tiny Playful Ambient 3D Ice Micro-Blocks (small, outer margins, pointer-repel!) ---------- */
  var microDefs = [
    { nx: -0.78, ny:  0.54, nz:  0.4, sx: 0.14, sy: 0.16, sz: 0.12, ph: 0.2 },
    { nx:  0.76, ny:  0.60, nz:  0.2, sx: 0.12, sy: 0.13, sz: 0.11, ph: 1.4 },
    { nx: -0.84, ny: -0.34, nz:  0.5, sx: 0.10, sy: 0.14, sz: 0.10, ph: 2.7 },
    { nx:  0.46, ny: -0.58, nz:  0.3, sx: 0.11, sy: 0.12, sz: 0.10, ph: 3.9 },
    { nx: -0.44, ny:  0.66, nz: -0.4, sx: 0.09, sy: 0.11, sz: 0.09, ph: 5.1 },
    { nx:  0.86, ny: -0.18, nz:  0.4, sx: 0.10, sy: 0.10, sz: 0.09, ph: 0.8 },
    { nx:  0.28, ny:  0.70, nz: -0.5, sx: 0.08, sy: 0.10, sz: 0.08, ph: 4.3 }
  ];
  var microCubes = [];
  for (var mci = 0; mci < microDefs.length; mci++) {
    var md = microDefs[mci];
    var mg = buildIceCrystalGeometry(2, createShardCleavagePlanes(400 + mci * 29), [md.sx, md.sy, md.sz], mci * 2.1, false);
    var mm = new THREE.Mesh(mg, shardMat);
    mm.userData = {
      nx: md.nx, ny: md.ny, nz: md.nz, ph: md.ph,
      offX: 0, offY: 0, vx: 0, vy: 0,
      rx: md.ph, ry: md.ph * 1.4, rz: md.ph * 0.7,
      spinY: (mci % 2 ? 1 : -1) * (0.35 + (mci % 3) * 0.16),
      spinX: (mci % 2 ? -1 : 1) * (0.22 + (mci % 4) * 0.10),
      boost: 0
    };
    mainScene.add(mm);
    microCubes.push(mm);
  }

  /* ---------- Mobile-Only Extra Tiny Ambient 3D Ice Micro-Blocks (NEVER shown on desktop!) ---------- */
  var mobileMicroDefs = [
    { nx: -0.82, ny:  0.68, nz:  0.4, sx: 0.10, sy: 0.11, sz: 0.09, ph: 0.3, seed: 400 },
    { nx:  0.86, ny:  0.42, nz:  0.2, sx: 0.09, sy: 0.10, sz: 0.08, ph: 1.5, seed: 429 },
    { nx: -0.90, ny:  0.22, nz: -0.3, sx: 0.08, sy: 0.09, sz: 0.08, ph: 2.8, seed: 458 },
    { nx:  0.90, ny: -0.14, nz:  0.4, sx: 0.08, sy: 0.10, sz: 0.08, ph: 4.1, seed: 487 },
    { nx: -0.88, ny: -0.44, nz:  0.3, sx: 0.09, sy: 0.10, sz: 0.08, ph: 5.2, seed: 516 },
    { nx: -0.58, ny: -0.74, nz: -0.4, sx: 0.08, sy: 0.09, sz: 0.07, ph: 1.1, seed: 458 },
    { nx:  0.74, ny: -0.66, nz:  0.2, sx: 0.09, sy: 0.10, sz: 0.08, ph: 3.4, seed: 574 },
    { nx:  0.26, ny:  0.74, nz: -0.5, sx: 0.08, sy: 0.09, sz: 0.08, ph: 2.2, seed: 429 }
  ];
  var mobileMicroCubes = [];
  for (var mmci = 0; mmci < mobileMicroDefs.length; mmci++) {
    var mmd = mobileMicroDefs[mmci];
    var mmg = buildIceCrystalGeometry(2, createShardCleavagePlanes(mmd.seed), [mmd.sx, mmd.sy, mmd.sz], mmci * 1.7 + 0.5, false);
    var mmm = new THREE.Mesh(mmg, shardMat);
    mmm.visible = false;
    mmm.userData = {
      nx: mmd.nx, ny: mmd.ny, nz: mmd.nz, ph: mmd.ph,
      rx: mmd.ph, ry: mmd.ph * 1.3, rz: mmd.ph * 0.6,
      spinY: (mmci % 2 ? 1 : -1) * (0.32 + (mmci % 3) * 0.14),
      spinX: (mmci % 2 ? -1 : 1) * (0.20 + (mmci % 4) * 0.09)
    };
    mainScene.add(mmm);
    mobileMicroCubes.push(mmm);
  }

  /* ---------- Subtle Floating Frost Motes ---------- */
  var moteCount = 48, motePos = new Float32Array(moteCount * 3), motePhase = new Float32Array(moteCount), mRng = mulberry32(8123);
  for (var mi = 0; mi < moteCount; mi++) {
    motePos[mi * 3] = (mRng() * 2 - 1) * 8.0; motePos[mi * 3 + 1] = (mRng() * 2 - 1) * 4.5; motePos[mi * 3 + 2] = -2.0 + mRng() * 3.2; motePhase[mi] = mRng() * 6.28;
  }
  var moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
  moteGeo.setAttribute("aPhase", new THREE.BufferAttribute(motePhase, 1));
  var moteMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uDark: { value: 0 }, uCrack: { value: 0 }, uPixelRatio: { value: maxDpr } },
    vertexShader: "attribute float aPhase; varying float vAlpha; uniform float uTime; uniform float uCrack; uniform float uPixelRatio; void main(){ vec3 p=position; p.y+=sin(uTime*0.35+aPhase)*0.24; p.x+=cos(uTime*0.28+aPhase*1.3)*0.20; vec4 mv=modelViewMatrix*vec4(p,1.0); vAlpha=(0.14+0.12*sin(uTime*0.9+aPhase*2.0))*(1.0+uCrack*1.6); gl_PointSize=(1.6+1.8*fract(aPhase*3.17))*uPixelRatio*(10.0/-mv.z); gl_Position=projectionMatrix*mv; }",
    fragmentShader: "varying float vAlpha; uniform float uDark; void main(){ float d=length(gl_PointCoord-0.5); if(d>0.5) discard; gl_FragColor=vec4(mix(vec3(0.62,0.72,0.80),vec3(0.75,0.90,1.0),uDark), smoothstep(0.5,0.1,d)*vAlpha); }"
  });
  mainScene.add(new THREE.Points(moteGeo, moteMat));

  /* ---------- Render Targets & Live Refraction Backdrop Canvas ---------- */
  var backTarget = new THREE.WebGLRenderTarget(1024, 1024, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: THREE.UnsignedByteType, depthBuffer: true });
  var bgTarget = new THREE.WebGLRenderTarget(1024, 1024, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: THREE.UnsignedByteType, depthBuffer: true });

  var backdropCanvas = document.createElement("canvas");
  var bCtx = backdropCanvas.getContext("2d", { alpha: false });
  var backdropTex = new THREE.CanvasTexture(backdropCanvas);
  backdropTex.minFilter = THREE.LinearFilter; backdropTex.magFilter = THREE.LinearFilter;
  backdropTex.colorSpace = THREE.SRGBColorSpace;

  var bgQuad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: backdropTex, depthWrite: false, depthTest: false }));
  bgQuad.renderOrder = -10;
  bgScene.add(bgQuad);

  var cachedTextEls = null;
  function refreshTextEls() {
    cachedTextEls = Array.prototype.slice.call(document.querySelectorAll(".a12-say, .a12-dl li .t, .a12-rnum, .a12-hello, .a7-dl1, .a7-dl2"));
  }
  refreshTextEls(); window.addEventListener("load", refreshTextEls); setTimeout(refreshTextEls, 600);

  function paintBackdrop(w, h, scale, darkMix) {
    bCtx.save();
    bCtx.setTransform(scale, 0, 0, scale, 0, 0);

    var r = Math.round(lerp(230, 9, darkMix)), g = Math.round(lerp(236, 12, darkMix)), b = Math.round(lerp(239, 16, darkMix));
    bCtx.fillStyle = "rgb(" + r + "," + g + "," + b + ")";
    bCtx.fillRect(0, 0, w, h);

    /* Clean hairline grid (no dot speckle noise!) */
    bCtx.strokeStyle = darkMix > 0.5 ? "rgba(230,236,239,0.045)" : "rgba(11,17,23,0.036)";
    bCtx.lineWidth = 1;
    for (var gx = 80; gx < w; gx += 160) {
      bCtx.beginPath(); bCtx.moveTo(gx, 0); bCtx.lineTo(gx, h); bCtx.stroke();
    }

    var heroEl = document.getElementById("heroName"), heroTrack = document.getElementById("heroTrack");
    if (heroEl && heroTrack) {
      var hRect = heroEl.getBoundingClientRect();
      if (hRect.bottom > -40 && hRect.top < h + 40) {
        var fSize = parseFloat(window.getComputedStyle(heroEl).fontSize) || (w * 0.092);
        var words = heroTrack.querySelectorAll(".fx-w");
        bCtx.textBaseline = "alphabetic";
        for (var wi = 0; wi < words.length; wi++) {
          var we = words[wi], wr = we.getBoundingClientRect();
          if (wr.right < -60 || wr.left > w + 60) continue;
          var txt = we.textContent; if (!txt || !txt.trim()) continue;
          var isItalic = we.classList.contains("a12-it");
          if (isItalic) {
            bCtx.font = "italic 400 " + (fSize * 1.12) + "px 'Instrument Serif', Georgia, serif";
            bCtx.fillStyle = "#D94326";
          } else {
            bCtx.font = "500 " + fSize + "px 'General Sans', 'Helvetica Neue', Arial, sans-serif";
            bCtx.fillStyle = "#0B1117";
          }
          var chars = we.querySelectorAll(".fx-c");
          for (var ci = 0; ci < chars.length; ci++) {
            var cr = chars[ci].getBoundingClientRect();
            if (cr.right < -20 || cr.left > w + 20) continue;
            var ch = chars[ci].textContent;
            if (!ch || ch === "\u00A0") continue;
            bCtx.fillText(ch, cr.left, cr.top + cr.height * 0.78);
          }
        }
      }
    }

    if (cachedTextEls && cachedTextEls.length) {
      bCtx.textBaseline = "top";
      for (var ti = 0; ti < cachedTextEls.length; ti++) {
        var el = cachedTextEls[ti], er = el.getBoundingClientRect();
        if (er.bottom < 0 || er.top > h || er.right < w * 0.52) continue;
        var cs = window.getComputedStyle(el), fs = parseFloat(cs.fontSize);
        if (fs < 24) continue;
        bCtx.font = cs.fontWeight + " " + fs + "px " + cs.fontFamily;
        bCtx.fillStyle = darkMix > 0.5 ? "rgba(236,234,228,0.88)" : "rgba(18,18,18,0.85)";
        var text = (el.textContent || "").trim();
        if (text && text.length < 28) {
          if (cs.textTransform === "uppercase") text = text.toUpperCase();
          bCtx.fillText(text, er.left, er.top);
        }
      }
    }
    bCtx.restore();
    backdropTex.needsUpdate = true;
  }

  /* ---------- Scroll Choreography ---------- */
  var KEYS = {
    hero:        { nx:  0.00, ny:  0.04, s: 1.00, form: [1.00, 1.00, 1.00], rz:  0.04, rx:  0.05, ryBase: -0.20, spin: 0.20, dark: 0, ribbon: 1, caustic: 0.00, ring: "RAMA KRISHNA · AI ENGINEER ✦ SHADOW · 2026 ✦ " },
    about:       { nx:  0.76, ny:  0.00, s: 0.78, form: [0.98, 1.06, 0.96], rz:  0.14, rx:  0.16, ryBase:  0.90, spin: 0.14, dark: 0, ribbon: 0, caustic: 0.95, ring: "MULTI-AGENT · GRAPH RAG · OBSERVABILITY · DEV TOOLS ✦ " },
    disciplines: { nx:  0.72, ny: -0.04, s: 0.76, form: [1.14, 0.84, 1.00], rz:  0.95, rx:  0.34, ryBase:  1.75, spin: 0.12, dark: 0, ribbon: 0, caustic: 0.95, ring: "AGENT SYSTEMS ✦ GRAPH RAG ✦ OBSERVABILITY ✦ REAL-TIME ✦ DEV TOOLS ✦ " },
    works:       { nx: -1.45, ny:  0.06, s: 0.55, form: [1.00, 1.00, 1.00], rz:  0.40, rx:  0.22, ryBase:  2.80, spin: 0.22, dark: 0, ribbon: 0, caustic: 0.00, ring: "SHADOW ✦ OXLY ✦ SWARM ✦ CONSTRUCT ✦ CODEVIZ ✦ CROWDFLOW ✦ " },
    dream:       { nx:  0.70, ny:  0.04, s: 0.82, form: [1.00, 1.06, 0.98], rz:  0.18, rx:  0.12, ryBase:  3.60, spin: 0.18, dark: 1, ribbon: 1, caustic: 0.42, ring: "MULTI-AGENT SYSTEMS · BUILT IN THE OPEN ✦ " },
    awards:      { nx:  0.76, ny: -0.02, s: 0.78, form: [0.96, 1.08, 0.96], rz:  0.12, rx:  0.10, ryBase:  4.45, spin: 0.12, dark: 1, ribbon: 0, caustic: 0.40, ring: "MICROSOFT STORE ✦ SHADOW ✦ OXLY ✦ SWARM ✦ CROWDFLOW ✦ " },
    contact:     { nx:  0.72, ny:  0.14, s: 0.82, form: [1.02, 1.04, 0.98], rz:  0.24, rx:  0.18, ryBase:  5.25, spin: 0.14, dark: 0, ribbon: 1, caustic: 0.85, ring: "GOT A PROJECT IN MIND? ✦ KRISH@SHADOWAGENTS.ONLINE ✦ " }
  };
  var ORDER = ["hero", "about", "disciplines", "works", "dream", "awards", "contact"];
  var IDS = { hero: null, about: "about", disciplines: "disciplines", works: "work", dream: "dream-mode", awards: "awards", contact: "contact" };
  var els = {}; ORDER.forEach(function (k) { els[k] = IDS[k] ? document.getElementById(IDS[k]) : document.querySelector("[data-hero]"); });

  function mix(a, b, t) { return a + (b - a) * t; }
  function smoothstep(t) { return t * t * (3 - 2 * t); }
  var anchors = null;
  function computeAnchors() {
    anchors = ORDER.map(function (k) {
      var el = els[k]; if (!el) return 0;
      return Math.max(0, el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.25);
    });
    anchors[0] = 0;
  }
  computeAnchors(); window.addEventListener("resize", computeAnchors); window.addEventListener("load", computeAnchors); setTimeout(computeAnchors, 1200);

  function currentPose() {
    if (!anchors) computeAnchors();
    var y = window.scrollY, vh = window.innerHeight, ai = 0;
    for (var i = 0; i < anchors.length; i++) if (y >= anchors[i] - vh * 0.35) ai = i;
    var A = KEYS[ORDER[ai]], B = KEYS[ORDER[Math.min(ai + 1, ORDER.length - 1)]], t = 0;
    if (ai < ORDER.length - 1) {
      t = smoothstep(clamp((y - (anchors[ai + 1] - vh * 0.55)) / Math.max(180, vh * 0.72), 0, 1));
    }
    return {
      nx: mix(A.nx, B.nx, t), ny: mix(A.ny, B.ny, t), s: mix(A.s, B.s, t),
      rz: mix(A.rz, B.rz, t), rx: mix(A.rx, B.rx, t), ryBase: mix(A.ryBase, B.ryBase, t),
      spin: mix(A.spin, B.spin, t), dark: mix(A.dark, B.dark, t),
      ribbon: mix(A.ribbon, B.ribbon, t), caustic: mix(A.caustic, B.caustic, t),
      form: [mix(A.form[0], B.form[0], t), mix(A.form[1], B.form[1], t), mix(A.form[2], B.form[2], t)],
      ring: t > 0.5 ? B.ring : A.ring,
      heroMode: ORDER[ai] === "hero" ? (1.0 - t) : (ORDER[ai + 1] === "hero" ? t : 0.0),
      worksMix: ORDER[ai] === "works" ? (1.0 - Math.max(0, t - 0.5) * 2.0) : (ORDER[ai] === "disciplines" && t > 0.35 ? (t - 0.35) / 0.65 : 0.0)
    };
  }

  /* ---------- Sizing ---------- */
  var viewW = 1280, viewH = 720, halfH = 3.67, halfW = 6.52, bScale = 1.0;
  function resize() {
    viewW = Math.max(1, window.innerWidth); viewH = Math.max(1, window.innerHeight);
    maxDpr = Math.min(window.devicePixelRatio || 1, 2.5);
    renderer.setPixelRatio(maxDpr); renderer.setSize(viewW, viewH, false);
    camera.aspect = viewW / viewH; camera.updateProjectionMatrix();
    halfH = Math.tan(THREE.MathUtils.degToRad(FOV_DEG * 0.5)) * CAM_Z; halfW = halfH * camera.aspect;
    var rtW = Math.min(2560, Math.round(viewW * maxDpr)), rtH = Math.min(1600, Math.round(viewH * maxDpr));
    backTarget.setSize(rtW, rtH); bgTarget.setSize(rtW, rtH);
    bScale = Math.min(1.5, 2048 / viewW);
    backdropCanvas.width = Math.max(2, Math.round(viewW * bScale));
    backdropCanvas.height = Math.max(2, Math.round(viewH * bScale));
    var bgDist = CAM_Z + 3.8, bgH = 2.0 * Math.tan(THREE.MathUtils.degToRad(FOV_DEG * 0.5)) * bgDist;
    bgQuad.position.set(0, 0, -3.8); bgQuad.scale.set(bgH * camera.aspect, bgH, 1);
    iceMaterial.uniforms.uResolution.value.set(rtW, rtH);
    shardMat.uniforms.uResolution.value.set(rtW, rtH);
    moteMat.uniforms.uPixelRatio.value = maxDpr;
  }
  resize(); window.addEventListener("resize", resize);

  /* ---------- 3D Orchestrator 4-Node Signal Morph (appears only while shards fuse into SHADOW!) ---------- */
  var morphGroup = new THREE.Group();
  morphGroup.renderOrder = -1;
  var nodeCoords = [
    new THREE.Vector3(-1.35,  0.55, -0.8),
    new THREE.Vector3(-0.45,  0.55, -0.8),
    new THREE.Vector3( 0.45,  0.55, -0.8),
    new THREE.Vector3( 1.35,  0.55, -0.8)
  ];
  var morphLinePts = [nodeCoords[0], nodeCoords[3]];
  var morphLineMat = new THREE.LineBasicMaterial({ color: 0xd8eef8, transparent: true, opacity: 0, depthWrite: false });
  morphGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(morphLinePts), morphLineMat));
  var morphRingGeo = new THREE.RingGeometry(0.11, 0.135, 32);
  var morphNodeMats = [];
  nodeCoords.forEach(function (nc) {
    var nm = new THREE.MeshBasicMaterial({ color: 0xeef6fa, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false });
    var ring = new THREE.Mesh(morphRingGeo, nm);
    ring.position.copy(nc);
    morphGroup.add(ring);
    morphNodeMats.push(nm);
  });
  var morphPulseMat = new THREE.MeshBasicMaterial({ color: 0x9fe6d9, transparent: true, opacity: 0, depthWrite: false });
  var morphPulse = new THREE.Mesh(new THREE.CircleGeometry(0.055, 16), morphPulseMat);
  morphPulse.position.copy(nodeCoords[0]);
  morphGroup.add(morphPulse);
  morphGroup.visible = false;
  mainScene.add(morphGroup);

  /* ---------- Pointer, Drag-Spin, Click-Crack, Scroll Velocity & Discipline Hover Tilt ---------- */
  var mouseNX = 0, mouseNY = 0, smoothMX = 0, smoothMY = 0, crackAmt = window.__blockCrackVal || 0;
  var hoverTilt = 0, smoothHoverTilt = 0;
  var lastScrollY = window.scrollY, scrollVel = 0;
  var dragActive = false, dragMoved = false, dragStartX = 0, dragStartY = 0;
  var dragLastX = 0, dragLastY = 0, dragOffY = 0, dragOffX = 0, dragVelY = 0, dragVelX = 0;
  var clickCrack = 0, lastShatterState = false;
  var projBlock = new THREE.Vector3();

  function pointerNearBlock(clientX, clientY) {
    if (!heroBlock.visible) return false;
    projBlock.copy(heroBlock.position).project(camera);
    var sx = (projBlock.x * 0.5 + 0.5) * viewW;
    var sy = (-projBlock.y * 0.5 + 0.5) * viewH;
    var radiusPx = Math.max(95, Math.min(260, heroBlock.scale.x * (viewH * 0.24)));
    return Math.hypot(clientX - sx, clientY - sy) < radiusPx;
  }

  window.addEventListener("pointermove", function (e) {
    mouseNX = (e.clientX / viewW) * 2 - 1;
    mouseNY = (e.clientY / viewH) * 2 - 1;
    if (dragActive) {
      var dx = e.clientX - dragLastX, dy = e.clientY - dragLastY;
      dragLastX = e.clientX; dragLastY = e.clientY;
      if (Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) > 6) dragMoved = true;
      dragVelY = clamp(dx * 0.011, -0.35, 0.35);
      dragVelX = clamp(dy * 0.009, -0.25, 0.25);
      dragOffY += dragVelY;
      dragOffX = clamp(dragOffX + dragVelX, -0.65, 0.65);
    }
  }, { passive: true });

  window.addEventListener("pointerdown", function (e) {
    if (e.button !== 0 || (e.target.closest && e.target.closest("a,button,input,textarea,.aw-case"))) return;
    if (pointerNearBlock(e.clientX, e.clientY)) {
      dragActive = true; dragMoved = false;
      dragStartX = dragLastX = e.clientX;
      dragStartY = dragLastY = e.clientY;
    }
  }, { passive: true });

  window.addEventListener("pointerup", function () {
    if (dragActive && !dragMoved) {
      /* Quick click on crystal -> elastic shockwave crack flash + subtle ice clink! */
      clickCrack = 1.0;
      dragVelY += (Math.random() > 0.5 ? 1 : -1) * 0.085;
      if (window.__playIceClink) window.__playIceClink(1.15);
    }
    dragActive = false;
  }, { passive: true });

  window.__setHeroCrack = function (v) { crackAmt = v; };

  var manualRotY = null;
  window.__iceBlock = {
    setRotationY: function (rad) { manualRotY = rad; },
    getRotationY: function () { return heroBlock.rotation.y; },
    setHoverTilt: function (v) { hoverTilt = v; },
    setDispersion: function (v) { iceMaterial.uniforms.uDispersion.value = v; },
    setRefraction: function (v) { iceMaterial.uniforms.uRefractionStrength.value = v; },
    getPose: currentPose
  };

  /* Compute continuous shatter & re-assembly progress directly from scroll position! */
  function computeShatterState() {
    var workEl = document.getElementById("work");
    if (!workEl) return { shatter: 0, crack: 0, originX: 0.68, originY: -0.04, burst: 0 };
    var rect = workEl.getBoundingClientRect();
    var vh = window.innerHeight;
    /* Enter range: starts fracturing as #work top reaches 95% vh, fully exploded when #work top hits 12% vh */
    var enterT = clamp((vh * 0.95 - rect.top) / (vh * 0.83), 0, 1);
    /* Exit range: shards swirl & fuse back into the SHADOW monolith as #work bottom passes 105% vh -> 15% vh */
    var exitT = clamp((vh * 1.05 - rect.bottom) / (vh * 0.88), 0, 1);
    var shatterRaw = enterT * (1.0 - exitT);
    /* Smooth cubic-ease crack build before explosion */
    var enterCrack = enterT < 0.42 ? smoothstep(clamp(enterT / 0.30, 0, 1)) * (1.0 - smoothstep(clamp((enterT - 0.30) / 0.14, 0, 1))) : 0;
    var exitCrack  = exitT > 0.52 ? smoothstep(clamp((exitT - 0.52) / 0.25, 0, 1)) * (1.0 - smoothstep(clamp((exitT - 0.78) / 0.22, 0, 1))) : 0;
    /* Ballistic spread: 0 (tight packed inside crystal) -> 1 (exploded across outer gallery frame) */
    var enterSpread = smoothstep(clamp((enterT - 0.22) / 0.78, 0, 1));
    var exitGather  = 1.0 - smoothstep(clamp(exitT / 0.82, 0, 1));
    var spread = Math.min(enterSpread, exitGather);
    /* Dust plume bursts outward right at breakup (0.20 -> 0.72) */
    var burstEnter = clamp((enterT - 0.20) / 0.55, 0, 1);
    var burst = (enterT > 0.20 && enterT < 0.78) ? Math.sin(burstEnter * Math.PI) : 0;
    /* Origin smoothly follows right-column Disciplines (0.68) entering and SHADOW (0.60) exiting */
    var originX = lerp(0.68, 0.60, exitT);
    var originY = lerp(-0.04, 0.04, exitT);
    return {
      shatter: spread,
      raw: shatterRaw,
      crack: Math.max(enterCrack, exitCrack),
      enterT: enterT,
      exitT: exitT,
      burst: burst,
      burstT: burstEnter,
      originX: originX,
      originY: originY
    };
  }

  /* ---------- Loop ---------- */
  var clock = new THREE.Clock();
  var smoothX = 0, smoothY = 0, smoothS = 0.92, smoothDark = 0, smoothRib = 1, smoothCaust = 0, spinAngle = -0.20;
  var smoothShatter = 0, smoothCrack = 0;
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { paintBackdrop(viewW, viewH, bScale, smoothDark); });
  }

  function frame() {
    requestAnimationFrame(frame);
    if (document.hidden || document.body.classList.contains("dream-open")) return;

    var dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime, pose = currentPose();
    var sh = computeShatterState();
    var k = reduced ? 1 : (1 - Math.exp(-dt * 5.2)), km = 1 - Math.exp(-dt * 5.5);
    smoothMX += (mouseNX - smoothMX) * km; smoothMY += (mouseNY - smoothMY) * km;
    smoothHoverTilt += (hoverTilt - smoothHoverTilt) * (1 - Math.exp(-dt * 4.0));
    /* Buttery spring smoothing on shatter transition driven by Lenis scroll! */
    var ks = reduced ? 1 : (1 - Math.exp(-dt * 8.5));
    smoothShatter += (sh.shatter - smoothShatter) * ks;
    smoothCrack += (sh.crack - smoothCrack) * (1 - Math.exp(-dt * 9.0));

    /* Elastic decay on drag inertia & click-crack shockwave */
    if (!dragActive) {
      dragOffY += dragVelY;
      dragOffX = clamp(dragOffX + dragVelX, -0.65, 0.65);
      dragVelY *= Math.exp(-dt * 3.8);
      dragVelX *= Math.exp(-dt * 4.5);
      dragOffX *= Math.exp(-dt * 1.4);
    }
    clickCrack *= Math.exp(-dt * 3.2);
    if (clickCrack < 0.005) clickCrack = 0;

    var totalCrack = Math.max(crackAmt, Math.max(smoothCrack * 0.95, clickCrack * 0.88));
    /* Subtle fracture audio trigger when crossing into shatter breakup */
    var isShattering = sh.enterT > 0.20 && sh.enterT < 0.45 && sh.exitT < 0.1;
    if (isShattering && !lastShatterState && window.__playIceShatter) window.__playIceShatter();
    lastShatterState = isShattering;

    var sy = window.scrollY;
    var rawVel = clamp((sy - lastScrollY) / Math.max(dt, 0.016), -2200, 2200);
    lastScrollY = sy;
    scrollVel += (rawVel - scrollVel) * (1 - Math.exp(-dt * 5.5));
    var velTilt = reduced ? 0 : clamp(scrollVel * 0.00018, -0.24, 0.24);

    var isMobile = viewW < 760;
    var isMobAwards = isMobile && pose.dark > 0.5 && pose.nx > 0.72;
    var isMobDream  = isMobile && pose.dark > 0.5 && pose.nx <= 0.72;
    var targetNX = isMobile ? mix(isMobDream ? 0.0 : pose.nx * 0.78, 0.0, pose.heroMode) : pose.nx;
    var targetNY = isMobile ? mix(isMobDream ? 0.06 : (isMobAwards ? 0.55 : 0.76), 0.04, pose.heroMode) : pose.ny;
    var targetS  = isMobile ? pose.s * mix(isMobDream ? 0.72 : (isMobAwards ? 0.44 : 0.52), 0.96, pose.heroMode) : pose.s;
    smoothX += ((targetNX * halfW) - smoothX) * k;
    smoothY += ((targetNY * halfH) - smoothY) * k;
    smoothS += (targetS - smoothS) * k;
    smoothDark += (pose.dark - smoothDark) * (1 - Math.exp(-dt * 6.0));
    smoothRib += ((isMobile ? pose.ribbon * pose.heroMode : pose.ribbon) - smoothRib) * (1 - Math.exp(-dt * 10.0));
    smoothCaust += ((isMobile ? 0.0 : pose.caustic) - smoothCaust) * (1 - Math.exp(-dt * 5.5));

    var responsiveBase = isMobile ? clamp(halfW * 0.27, 0.36, 0.48) : clamp(Math.min(viewW / 1280, viewH / 760) * 1.18, 0.86, 1.24);
    var heroShrink = 1.0 - smoothstep(clamp((smoothShatter - 0.02) / 0.14, 0, 1));
    var effS = smoothS * responsiveBase * (1 + totalCrack * 0.045) * (0.28 + 0.72 * heroShrink);
    var shake = totalCrack * totalCrack * 0.095;
    var bx = smoothX + smoothMX * 0.14 + (totalCrack > 0.01 ? (Math.random() - 0.5) * shake : 0);
    var by = smoothY - smoothMY * 0.11 + (reduced ? 0 : Math.sin(t * 0.55) * 0.065) + (totalCrack > 0.01 ? (Math.random() - 0.5) * shake : 0);

    if (!reduced) spinAngle += dt * (pose.spin + Math.abs(velTilt) * 0.9);
    var targetRotY = manualRotY !== null ? manualRotY : (spinAngle + smoothMX * 0.28 + pose.ryBase * 0.28 + smoothHoverTilt * 0.35 + dragOffY);
    var targetRotX = pose.rx + smoothMY * 0.15 + velTilt + smoothHoverTilt * 0.18 + dragOffX;
    var targetRotZ = pose.rz + (reduced ? 0 : Math.sin(t * 0.38) * 0.024) - velTilt * 0.35;

    heroBlock.position.set(bx, by, 0);
    heroBlock.scale.set(effS * pose.form[0], effS * pose.form[1], effS * pose.form[2]);
    heroBlock.rotation.set(targetRotX, targetRotY, targetRotZ);
    heroBlock.visible = heroShrink > 0.02;
    backBlock.position.copy(heroBlock.position); backBlock.scale.copy(heroBlock.scale); backBlock.rotation.copy(heroBlock.rotation);
    internalGroup.position.copy(heroBlock.position); internalGroup.scale.copy(heroBlock.scale); internalGroup.rotation.copy(heroBlock.rotation);

    updateRibbonTexture(pose.ring, smoothDark > 0.5);
    var ribScale = effS * (isMobile ? 0.80 : 1.04), ribSpin = reduced ? 0.0 : -t * 0.18;
    [ribbonBack, ribbonFront].forEach(function (rm) {
      rm.position.set(bx, by - 0.06 * effS, 0); rm.scale.setScalar(ribScale);
      rm.rotation.set(0.38 + smoothMY * 0.07 + velTilt * 0.4, ribSpin, 0.48); rm.visible = smoothRib > 0.05 && heroBlock.visible;
    });
    ribbonBackMat.uniforms.uOpacity.value = 0.38 * smoothRib;
    ribbonFrontMat.uniforms.uOpacity.value = 0.88 * smoothRib;

    /* Cursor-tracking warm caustic spotlight beam & shadow */
    causticQuad.position.set(bx - 0.16 * effS + smoothMX * 0.42, by - 1.48 * effS - smoothMY * 0.22, -1.6);
    causticQuad.scale.setScalar(effS * 1.15);
    causticMat.uniforms.uTime.value = t; causticMat.uniforms.uIntensity.value = smoothCaust * heroShrink;
    causticMat.uniforms.uDark.value = smoothDark; causticMat.uniforms.uRot.value = targetRotY + smoothMX * 1.45;
    causticQuad.visible = smoothCaust * heroShrink > 0.02;

    /* 3D Orchestrator 4-Node Signal Morph fades subtly behind SHADOW monolith during shard re-assembly */
    var morphAlpha = (sh.exitT > 0.15 && sh.exitT < 0.98) ? Math.sin(clamp((sh.exitT - 0.15) / 0.83, 0, 1) * Math.PI) * 0.58 : 0;
    morphGroup.visible = morphAlpha > 0.02;
    if (morphGroup.visible) {
      morphGroup.position.set(bx * 0.95, by + 0.1, -0.4);
      morphGroup.scale.setScalar(0.88 + morphAlpha * 0.22);
      morphLineMat.opacity = morphAlpha * 0.48;
      for (var mi2 = 0; mi2 < morphNodeMats.length; mi2++) morphNodeMats[mi2].opacity = morphAlpha * 0.85;
      var pT = (t * 0.45) % 1.0;
      morphPulse.position.x = lerp(-1.35, 1.35, pT);
      morphPulseMat.opacity = morphAlpha * Math.sin(pT * Math.PI);
    }

    /* --- Physical 16-Piece Continuous Shatter & Re-Assembly Animation --- */
    var originWX = (isMobile ? sh.originX * 0.55 : sh.originX) * halfW;
    var originWY = (isMobile ? 0.52 : sh.originY) * halfH;
    var shardsActive = smoothShatter > 0.015;
    var eSpread = 1.0 - Math.pow(1.0 - smoothShatter, 3.0); /* snappy burst → silky weightless float */
    var arcEnv = Math.sin(smoothShatter * Math.PI);        /* parabolic ballistic arc mid-flight */
    var shardScaleFade = smoothstep(clamp(smoothShatter / 0.12, 0, 1));

    for (var si = 0; si < shards.length; si++) {
      var sm = shards[si], ud = sm.userData;
      sm.visible = shardsActive;
      if (!shardsActive) continue;
      var targetWX = (isMobile ? Math.sign(ud.nx || 1) * Math.max(0.86, Math.abs(ud.nx)) : ud.nx) * halfW;
      var targetWY = ud.ny * halfH;
      var px = lerp(originWX + ud.cx * 0.85, targetWX, eSpread) + Math.sin(t * ud.drift * 0.7 + ud.ph) * 0.12 * eSpread;
      var py = lerp(originWY + ud.cy * 0.85, targetWY, eSpread) + ud.arc * arcEnv * 0.85 + Math.sin(t * ud.drift + ud.ph) * 0.18 * eSpread;
      var pz = lerp(ud.cz * 0.7, ud.nz, eSpread) + arcEnv * 0.65;
      sm.position.set(px, py, pz);
      var sc = (isMobile ? 0.22 : 1.0) * (0.26 + 0.28 * shardScaleFade) * (1.0 + arcEnv * 0.20);
      sm.scale.setScalar(sc);
      sm.rotation.set(
        ud.rx0 + ud.spinX * eSpread + t * ud.idleSpd * 0.6 + velTilt * 1.4,
        ud.ry0 + ud.spinY * eSpread + t * ud.idleSpd,
        ud.rz0 + ud.spinZ * eSpread + Math.sin(t * 0.4 + ud.ph) * 0.12
      );
    }

    /* Frost-dust burst plume right at the shatter breakup moment */
    if (sh.burst > 0.02) {
      burstPoints.visible = true;
      var bPos = burstGeo.attributes.position.array;
      var bExp = 0.2 + sh.burstT * 2.2;
      for (var bi = 0; bi < burstCount; bi++) {
        bPos[bi * 3]     = originWX + burstDirs[bi * 3] * bExp;
        bPos[bi * 3 + 1] = originWY + burstDirs[bi * 3 + 1] * bExp - sh.burstT * sh.burstT * 0.65;
        bPos[bi * 3 + 2] = burstDirs[bi * 3 + 2] * bExp;
      }
      burstGeo.attributes.position.needsUpdate = true;
      burstMat.opacity = sh.burst * 0.65 * (1.0 - smoothDark * 0.4);
    } else {
      burstPoints.visible = false;
    }

    /* Update tiny ambient 3D ice micro-blocks (softly repel cursor for playful micro-entertainment!) */
    var microVis = (1.0 - smoothShatter) > 0.12 && !isMobile;
    var microScale = (1.0 - smoothShatter);
    var mWX = smoothMX * halfW, mWY = -smoothMY * halfH;
    for (var mi3 = 0; mi3 < microCubes.length; mi3++) {
      var mc = microCubes[mi3], mu = mc.userData;
      mc.visible = microVis;
      if (!microVis) continue;
      var baseX = mu.nx * halfW + Math.sin(t * 0.42 + mu.ph) * 0.14;
      var baseY = mu.ny * halfH + Math.cos(t * 0.55 + mu.ph * 1.2) * 0.16;
      var cx = baseX + mu.offX, cy = baseY + mu.offY;
      var ddx = cx - mWX, ddy = cy - mWY;
      var dist = Math.hypot(ddx, ddy);
      if (dist < 1.25 && dist > 0.001) {
        var push = (1.25 - dist) * 0.18;
        mu.vx += (ddx / dist) * push * dt * 12;
        mu.vy += (ddy / dist) * push * dt * 12;
        mu.boost = Math.min(4.0, mu.boost + dt * 6.0);
      }
      /* Gentle spring back to home float slot */
      mu.vx += (-mu.offX * 2.8) * dt;
      mu.vy += (-mu.offY * 2.8) * dt;
      mu.vx *= Math.exp(-dt * 4.2);
      mu.vy *= Math.exp(-dt * 4.2);
      mu.offX += mu.vx;
      mu.offY += mu.vy;
      mu.boost *= Math.exp(-dt * 2.5);
      mc.position.set(baseX + mu.offX, baseY + mu.offY, mu.nz);
      mc.scale.setScalar(microScale * 0.72 * (0.9 + Math.sin(t * 0.8 + mu.ph) * 0.1));
      mu.ry += dt * (mu.spinY + mu.boost);
      mu.rx += dt * (mu.spinX + mu.boost * 0.6);
      mc.rotation.set(mu.rx, mu.ry, mu.rz);
    }

    /* Mobile-only scattered tiny 3D ice blocks AFTER Hero section only (desktop untouched!) */
    var mobAfterHero = clamp((0.88 - pose.heroMode) / 0.55, 0, 1);
    var mobMicroScale = microScale * mobAfterHero;
    var mobMicroVis = isMobile && mobMicroScale > 0.04;
    for (var mmi = 0; mmi < mobileMicroCubes.length; mmi++) {
      var mmc = mobileMicroCubes[mmi], mmu = mmc.userData;
      mmc.visible = mobMicroVis;
      if (!mobMicroVis) continue;
      mmc.position.set(
        mmu.nx * halfW + Math.sin(t * 0.45 + mmu.ph) * 0.09,
        mmu.ny * halfH + Math.cos(t * 0.52 + mmu.ph * 1.1) * 0.12,
        mmu.nz
      );
      mmc.scale.setScalar(mobMicroScale * 0.60 * (0.9 + Math.sin(t * 0.8 + mmu.ph) * 0.1));
      mmu.ry += dt * (mmu.spinY + Math.abs(velTilt) * 1.2);
      mmu.rx += dt * (mmu.spinX + Math.abs(velTilt) * 0.8);
      mmc.rotation.set(mmu.rx, mmu.ry, mmu.rz);
    }

    iceMaterial.uniforms.uTime.value = t; iceMaterial.uniforms.uDark.value = smoothDark;
    iceMaterial.uniforms.uCrack.value = totalCrack; iceMaterial.uniforms.uHeroMode.value = pose.heroMode;
    crackLines.material.opacity = totalCrack * 0.82; crackSheetMat.uniforms.uDark.value = smoothDark;
    crackSheetMat.uniforms.uCrackBoost.value = totalCrack;
    bubbleMat.opacity = mix(0.36, 0.22, smoothDark) + totalCrack * 0.25;
    moteMat.uniforms.uTime.value = t; moteMat.uniforms.uDark.value = smoothDark; moteMat.uniforms.uCrack.value = totalCrack;
    shardMat.uniforms.uTime.value = t; shardMat.uniforms.uDark.value = smoothDark; shardMat.uniforms.uCrack.value = totalCrack * 0.4;
    shardMat.uniforms.uBackTex.value = backTarget.texture; shardMat.uniforms.uBgTex.value = bgTarget.texture;

    paintBackdrop(viewW, viewH, bScale, smoothDark);
    renderer.setRenderTarget(backTarget); renderer.setClearColor(0x808080, 1.0); renderer.clear(true, true, false); renderer.render(backScene, camera);
    renderer.setRenderTarget(bgTarget); renderer.setClearColor(0xe6ecef, 1.0); renderer.clear(true, true, false); renderer.render(bgScene, camera);
    iceMaterial.uniforms.uBackTex.value = backTarget.texture; iceMaterial.uniforms.uBgTex.value = bgTarget.texture;
    renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 0.0); renderer.clear(true, true, false); renderer.render(mainScene, camera);
  }
  requestAnimationFrame(frame);
})();
