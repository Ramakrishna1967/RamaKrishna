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
   Uses vendored local Three.js 0.169 — zero CDN dependency. */
/* THREE is provided globally by assets/vendor/three.global.js (classic script, works on file://) */

(function () {
  "use strict";

  var THREE = window.THREE;
  if (!THREE) { console.error("[ice-block] window.THREE missing - three.global.js failed to load"); return; }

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
      premultipliedAlpha: true
    });
  } catch (err) {
    console.error("[ice-block] WebGL init failed:", err);
    return;
  }

  var maxDpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 760 ? 1.5 : 2.0);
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

  /* ---------- Sculpted 18-Plane Asymmetric Glacial Ice Crystal (Exact Reference Silhouette) ---------- */
  function createHeroCleavagePlanes() {
    var raw = [
      /* Broad optical front viewing window (slightly tilted for natural carved crystal look) */
      { n: [-0.08,  0.14,  0.99], d: 0.94, k: 0.022 },
      /* Diagonal right prism face & lower-right bevel */
      { n: [ 0.62,  0.10,  0.78], d: 0.96, k: 0.015 },
      { n: [ 0.34, -0.48,  0.81], d: 0.98, k: 0.014 },
      /* Broad left-angled upper shoulder pane & lower-left steep flank */
      { n: [-0.56,  0.22,  0.80], d: 0.96, k: 0.016 },
      { n: [-0.44, -0.38,  0.81], d: 1.02, k: 0.015 },

      /* Sharp organic asymmetric crown peak (leaning subtly up-right/forward like glacier chunk) */
      { n: [-0.62,  0.76,  0.18], d: 1.00, k: 0.014 },
      { n: [ 0.56,  0.80,  0.22], d: 0.94, k: 0.014 },
      { n: [ 0.08,  0.95, -0.28], d: 1.12, k: 0.015 },
      { n: [-0.82,  0.54, -0.18], d: 1.02, k: 0.015 },

      /* Asymmetric tapered side slab walls (eliminates flat boxy house shape!) */
      { n: [-0.94, -0.16,  0.30], d: 0.90, k: 0.015 },
      { n: [ 0.95, -0.18,  0.24], d: 0.94, k: 0.015 },
      { n: [-0.86, -0.36, -0.36], d: 0.96, k: 0.016 },
      { n: [ 0.86,  0.26, -0.42], d: 0.98, k: 0.016 },

      /* Angled back facets (drives realistic wedge prism angle for dispersion & TIR!) */
      { n: [-0.28,  0.18, -0.94], d: 0.88, k: 0.020 },
      { n: [ 0.52, -0.24, -0.82], d: 0.92, k: 0.018 },
      { n: [-0.42, -0.44, -0.79], d: 1.00, k: 0.016 },

      /* Tapered chiseled bottom glacial tip */
      { n: [ 0.36, -0.90,  0.24], d: 0.98, k: 0.014 },
      { n: [-0.40, -0.88, -0.24], d: 1.02, k: 0.014 }
    ];
    return raw.map(function (p) {
      var len = Math.hypot(p.n[0], p.n[1], p.n[2]);
      return { nx: p.n[0] / len, ny: p.n[1] / len, nz: p.n[2] / len, d: p.d, k: p.k };
    });
  }

  function createShardCleavagePlanes(seed) {
    var rng = mulberry32(seed);
    /* Start with 6 guaranteed bounding faces so NO random shard can ever develop open spiky cones! */
    var planes = [
      { nx:  1, ny:  0, nz:  0, d: 0.88 + rng() * 0.14, k: 0.020 },
      { nx: -1, ny:  0, nz:  0, d: 0.88 + rng() * 0.14, k: 0.020 },
      { nx:  0, ny:  1, nz:  0, d: 0.88 + rng() * 0.14, k: 0.020 },
      { nx:  0, ny: -1, nz:  0, d: 0.88 + rng() * 0.14, k: 0.020 },
      { nx:  0, ny:  0, nz:  1, d: 0.84 + rng() * 0.16, k: 0.020 },
      { nx:  0, ny:  0, nz: -1, d: 0.84 + rng() * 0.16, k: 0.020 }
    ];
    for (var i = 0; i < 6; i++) {
      var th = rng() * Math.PI * 2, cz = rng() * 2 - 1, sz = Math.sqrt(1 - cz * cz);
      planes.push({ nx: sz * Math.cos(th), ny: cz, nz: sz * Math.sin(th), d: 0.72 + rng() * 0.24, k: 0.018 });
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
          /* Clean optical viewing center; crisp diagonal fracture step & localized outer chipping */
          var centerMask = Math.exp(-((px * px) * 1.9 + (py * py) * 1.5)) * clamp(pz + 0.15, 0.0, 1.0);
          var outerMask = 1.0 - clamp(centerMask * 0.85, 0.0, 0.85);
          var diag = Math.sin(px * 2.15 - py * 1.45 + pz * 0.65 + seed);
          var step = Math.tanh(diag * 4.8) * 0.026;
          /* Gentle conchoidal glass lens scoops on front viewing panes */
          var scoop1 = -0.042 * Math.exp(-((px + 0.12) * (px + 0.12) * 3.8 + (py - 0.10) * (py - 0.10) * 2.8)) * clamp(pz, 0.0, 1.0);
          var scoop2 = -0.028 * Math.exp(-((px - 0.34) * (px - 0.34) * 5.2 + (py + 0.22) * (py + 0.22) * 4.2)) * clamp(pz, 0.0, 1.0);
          /* Restrict macro wobble strictly to outer shoulders so optical center stays glass-true */
          var macroWave = fbm3(px * 1.65 + seed, py * 1.65 - 0.7, pz * 1.65 + 1.2, 3) * 0.024 * outerMask;
          /* Localized chiseled crystalline chip displacement on shoulder rims & bottom tip */
          var leftStrap = Math.exp(-Math.pow((px + 0.80) * 5.2 + (py + 0.08) * 1.5, 2.0));
          var crownRim = clamp((py - 0.74) / 0.32, 0.0, 1.0) * (0.4 + 0.6 * outerMask);
          var botBase = clamp((-py - 0.76) / 0.34, 0.0, 1.0);
          var chip = fbm3(px * 8.4 + 3.1, py * 8.4 - 1.7, pz * 8.4 + 2.3, 3) * 0.044;
          d += step + scoop1 + scoop2 + macroWave + (leftStrap * 0.85 + crownRim * 0.45 + botBase * 0.95) * chip;
        } else {
          d += fbm3(px * 2.0 + seed, py * 2.0, pz * 2.0, 2) * 0.020;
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
      /* Ultra-fine 1-2px hairline crystalline cleavage seam (NOT thick white stripes!) */
      var edge = Math.exp(-gap * 115.0);
      var frost = 0.0;
      if (isMain) {
        var bot = clamp((-py - 0.80) / 0.30, 0.0, 1.0);
        var crownTip = clamp((py - 0.78) / 0.28, 0.0, 1.0) * clamp(-px * 0.9 + 0.55, 0.0, 1.0);
        var leftStrap = Math.exp(-Math.pow((px + 0.78) * 5.6 + (py + 0.06) * 1.5, 2.0)) * clamp(pz + 0.55, 0.0, 1.0);
        var rightEdge = Math.exp(-Math.pow((px - 0.82) * 6.2 - (py - 0.14) * 1.7, 2.0)) * clamp(pz + 0.45, 0.0, 1.0);
        var n = fbm3(px * 8.2 + 4.2, py * 8.2 - 2.1, pz * 8.2 + 1.5, 3) * 0.5 + 0.5;
        frost = bot * (0.46 + n * 0.54)
              + crownTip * (0.38 + n * 0.44)
              + leftStrap * (0.52 + n * 0.46)
              + rightEdge * (0.28 + n * 0.40)
              + edge * (0.06 + n * 0.10);
      } else {
        frost = edge * 0.16;
      }
      return { edge: clamp(edge, 0, 1), frost: clamp(frost, 0, 1), facet: bestIdx / planes.length };
    }

    var positions = new Float32Array(count * 3);
    var normals = new Float32Array(count * 3);
    var edges = new Float32Array(count);
    var frosts = new Float32Array(count);
    var facets = new Float32Array(count);
    var eps = isMain ? 0.008 : Math.min(sx, Math.min(sy, sz)) * 0.03;
    var maxBound = Math.max(sx, Math.max(sy, sz)) * (isMain ? 1.58 : 1.45);
    var vertCache = new Map();

    for (var i = 0; i < count; i++) {
      var dx = posAttr.getX(i), dy = posAttr.getY(i), dz = posAttr.getZ(i);
      var dLen = Math.hypot(dx, dy, dz) || 1;
      dx /= dLen; dy /= dLen; dz /= dLen;

      var key = Math.round(dx * 4096) + "," + Math.round(dy * 4096) + "," + Math.round(dz * 4096);
      var cached = vertCache.get(key);
      if (cached) {
        positions[i * 3] = cached.vx; positions[i * 3 + 1] = cached.vy; positions[i * 3 + 2] = cached.vz;
        normals[i * 3] = cached.nx; normals[i * 3 + 1] = cached.ny; normals[i * 3 + 2] = cached.nz;
        edges[i] = cached.edge; frosts[i] = cached.frost; facets[i] = cached.facet;
        continue;
      }

      var lo = isMain ? 0.05 : 0.01, hi = maxBound;
      for (var it = 0; it < 20; it++) {
        var mid = 0.5 * (lo + hi);
        if (evalSDF(dx * mid, dy * mid, dz * mid, true) < 0.0) lo = mid;
        else hi = mid;
      }
      var r = 0.5 * (lo + hi);
      var vx = dx * r, vy = dy * r, vz = dz * r;

      var gx = evalSDF(vx + eps, vy, vz, true) - evalSDF(vx - eps, vy, vz, true);
      var gy = evalSDF(vx, vy + eps, vz, true) - evalSDF(vx, vy - eps, vz, true);
      var gz = evalSDF(vx, vy, vz + eps, true) - evalSDF(vx, vy, vz - eps, true);
      var gLen = Math.hypot(gx, gy, gz) || 1;
      var nx = gx / gLen, ny = gy / gLen, nz = gz / gLen;

      var ef = evalEdgeAndFrost(vx, vy, vz);
      vertCache.set(key, { vx: vx, vy: vy, vz: vz, nx: nx, ny: ny, nz: nz, edge: ef.edge, frost: ef.frost, facet: ef.facet });
      positions[i * 3] = vx; positions[i * 3 + 1] = vy; positions[i * 3 + 2] = vz;
      normals[i * 3] = nx; normals[i * 3 + 1] = ny; normals[i * 3 + 2] = nz;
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

  /* ---------- Build Crystal & Internal Fracture Planes (Pure Ice — Zero Inner Text/Object) ---------- */
  var detailTex = buildIceDetailTexture();
  var heroPlanes = createHeroCleavagePlanes();
  /* High-density welded SDF crystal (detail=20 -> 8,820 crisp smooth tris, zero polygon stair-stepping!) */
  var heroGeo = buildIceCrystalGeometry(20, heroPlanes, [1.34, 1.56, 1.18], 2.1, true);

  var internalGroup = new THREE.Group();
  var crackSheetMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uOpacity: { value: 0.042 }, uDark: { value: 0.0 }, uCrackBoost: { value: 0.0 } },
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
      "  float edge = 1.0 - smoothstep(0.28, 0.90, length(vUv*2.0-1.0));",
      "  float vein = pow(1.0 - abs(vn(vUv*7.5)*2.0-1.0), 22.0) * 0.90;",
      "  float vein2 = pow(1.0 - abs(vn(vUv*17.0+2.7)*2.0-1.0), 26.0) * 0.55;",
      "  float rim = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewPos))), 4.5);",
      "  float a = (vein + vein2 + rim * 0.14) * edge * (uOpacity + uCrackBoost * 0.72);",
      "  if (a < 0.015) discard;",
      "  gl_FragColor = vec4(mix(vec3(0.96,0.99,1.0), vec3(0.62,0.88,1.0), uDark), a);",
      "}"
    ].join("\n")
  });
  [
    { pos: [ 0.04,  0.14, -0.04], rot: [ 0.42,  0.22,  0.74], scale: [1.50, 1.92, 1] },
    { pos: [-0.20, -0.32,  0.06], rot: [-0.60,  0.54, -0.40], scale: [1.40, 1.46, 1] },
    { pos: [ 0.22,  0.40,  0.02], rot: [ 0.85, -0.36,  0.22], scale: [1.16, 1.32, 1] }
  ].forEach(function (sp) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), crackSheetMat);
    m.position.set(sp.pos[0], sp.pos[1], sp.pos[2]);
    m.rotation.set(sp.rot[0], sp.rot[1], sp.rot[2]);
    m.scale.set(sp.scale[0], sp.scale[1], sp.scale[2]);
    internalGroup.add(m);
  });
  bgScene.add(internalGroup);

  var bubbleGeo = new THREE.SphereGeometry(0.013, 6, 6);
  var bubbleMat = new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.12, depthWrite: false });
  var BUBBLE_COUNT = 26;
  var bubbles = new THREE.InstancedMesh(bubbleGeo, bubbleMat, BUBBLE_COUNT);
  var bRng = mulberry32(99103), dummy = new THREE.Object3D();
  for (var bi = 0; bi < BUBBLE_COUNT; bi++) {
    /* Cluster delicate micro-bubbles near the lower shell & outer rim so the viewing core stays crystal clear */
    var ang = bRng() * Math.PI * 2, rad = 0.28 + Math.pow(bRng(), 0.65) * 0.44;
    var bs = 0.35 + Math.pow(bRng(), 2.4) * 0.95;
    dummy.position.set(Math.cos(ang) * rad, -0.92 + bRng() * 1.15, Math.sin(ang) * rad * 0.65);
    dummy.scale.set(bs, bs * (1.0 + bRng() * 1.25), bs);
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

  /* ---------- Pass 3: V6 Hyperreal Crystal-Clear Optical Ice Shader ---------- */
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
      uVel: { value: 0 },
      uScroll: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uDispersion: { value: 0.0042 },
      uRefractionStrength: { value: 0.064 },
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
      "uniform float uVel; uniform float uScroll; uniform vec2 uMouse;",
      "uniform float uDispersion; uniform float uRefractionStrength; uniform float uHeroMode;",
      "varying vec3 vNormalW; varying vec3 vNormalV; varying vec3 vWorldPos; varying vec3 vLocalPos; varying vec3 vViewPos;",
      "varying float vEdge; varying float vFrost; varying float vFacet; varying float vFrontDepth;",
      "",
      "/* Fast procedural cellular fracture-edge network for realistic glacial lightning fissures */",
      "float fHash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }",
      "float voronoiEdge(vec3 x){",
      "  vec3 n = floor(x), f = fract(x);",
      "  float md1 = 8.0, md2 = 8.0;",
      "  for(int k=-1;k<=1;k++) for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){",
      "    vec3 g = vec3(float(i), float(j), float(k));",
      "    vec3 o = vec3(fHash(n+g), fHash(n+g+vec3(11.3,7.1,3.7)), fHash(n+g+vec3(5.2,19.1,9.3)));",
      "    vec3 r = g + o - f;",
      "    float d = dot(r, r);",
      "    if(d < md1){ md2 = md1; md1 = d; } else if(d < md2){ md2 = d; }",
      "  }",
      "  return sqrt(md2) - sqrt(md1);",
      "}",
      "",
      "vec3 linearToSRGB(vec3 c){",
      "  vec3 lo = c * 12.92;",
      "  vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;",
      "  return mix(lo, hi, step(vec3(0.0031308), c));",
      "}",
      "",
      "vec3 triDetail(vec3 p, vec3 n, float scale){",
      "  vec3 w = abs(n); w = pow(w, vec3(4.0)); w /= (w.x + w.y + w.z + 1e-5);",
      "  return texture2D(uDetailTex, p.yz*scale).rgb*w.x + texture2D(uDetailTex, p.zx*scale).rgb*w.y + texture2D(uDetailTex, p.xy*scale).rgb*w.z;",
      "}",
      "",
      "/* 4-Point Commercial Macro-Glass Studio Environment (linear HDR) with moving softbox sweep */",
      "vec3 studioEnv(vec3 R, float rough, float dark, float sweep, vec2 mOff){",
      "  vec3 dir = normalize(R); float y = dir.y;",
      "  vec3 topCol = mix(vec3(0.80, 0.87, 0.94), vec3(0.07, 0.15, 0.30), dark);",
      "  vec3 horCol = mix(vec3(0.22, 0.29, 0.37), vec3(0.012, 0.024, 0.058), dark);",
      "  vec3 botCol = mix(vec3(0.60, 0.60, 0.57), vec3(0.006, 0.012, 0.030), dark);",
      "  vec3 env = y > 0.0 ? mix(horCol, topCol, pow(y, 0.58)) : mix(horCol, botCol, pow(-y, 0.68));",
      "  /* Dynamic overhead strip-box sweeping subtly with cursor + scroll! */",
      "  vec3 keyDir = normalize(vec3(0.32 + mOff.x * 0.22 + sin(sweep) * 0.16, 0.80, 0.48));",
      "  float stripBand = exp(-pow(dot(dir, normalize(vec3(keyDir.z, 0.0, -keyDir.x))) * 7.5, 2.0)) * smoothstep(0.66, 0.96, dot(dir, keyDir));",
      "  float s1 = smoothstep(0.90 - rough*0.14, 0.975, dot(dir, keyDir));",
      "  /* Cool arctic left rim strip */",
      "  float s2 = smoothstep(0.91 - rough*0.14, 0.985, dot(dir, normalize(vec3(-0.80, 0.28 + mOff.y * 0.14, 0.52))));",
      "  /* Warm champagne lower bounce reflector */",
      "  float s3 = smoothstep(0.92 - rough*0.12, 0.99, dot(dir, normalize(vec3(0.10, -0.70, 0.70))));",
      "  /* Deep dark negative-fill flags -> authentic obsidian glass contrast! */",
      "  float neg1 = smoothstep(0.44, 0.74, dot(dir, normalize(vec3(0.68, -0.14, 0.72))));",
      "  float neg2 = smoothstep(0.54, 0.80, dot(dir, normalize(vec3(-0.62, -0.38, 0.68))));",
      "  float neg3 = smoothstep(0.66, 0.88, dot(dir, normalize(vec3(0.18, 0.22, 0.96))));",
      "  env *= (1.0 - max(max(neg1 * 0.96, neg2 * 0.92), neg3 * 0.52) * mix(1.0, 0.64, dark));",
      "  env += mix(vec3(1.80, 1.88, 1.98), vec3(0.62, 0.92, 1.42), dark) * (s1 * 0.95 + stripBand * 0.36);",
      "  env += mix(vec3(1.25, 1.50, 1.82), vec3(0.40, 0.86, 1.48), dark) * (s2 * 0.72);",
      "  env += mix(vec3(1.55, 1.32, 1.00), vec3(0.56, 0.44, 1.05), dark) * (s3 * 0.34);",
      "  return env;",
      "}",
      "",
      "void main(){",
      "  vec2 screenUV = gl_FragCoord.xy / uResolution;",
      "  vec3 V = normalize(vViewPos);",
      "  vec3 N0 = normalize(vNormalV); vec3 Nw0 = normalize(vNormalW);",
      "  vec3 dMacro = triDetail(vLocalPos, Nw0, 0.70);",
      "  vec3 dMicro = triDetail(vLocalPos + vec3(1.7,2.3,0.9), Nw0, 2.80);",
      "  vec3 dFrost = triDetail(vLocalPos - vec3(0.8,1.1,2.7), Nw0, 8.60);",
      "",
      "  /* Keep optical faces mirror-clear; confine crystalline frost roughness strictly to chipped rims */",
      "  float frostRaw = smoothstep(0.42, 0.96, vFrost);",
      "  float frost = clamp(frostRaw * (0.30 + dFrost.b * 0.70), 0.0, 0.74);",
      "  vec3 bump = vec3(",
      "    (dMicro.r - 0.5) * 0.005 + (dFrost.g - 0.5) * frost * 0.14,",
      "    (dMicro.g - 0.5) * 0.005 + (dFrost.b - 0.5) * frost * 0.14,",
      "    (dMacro.r - 0.5) * 0.004",
      "  );",
      "  vec3 N = normalize(N0 + bump); vec3 Nw = normalize(Nw0 + bump);",
      "",
      "  /* Back-face exit normal & physical optical thickness */",
      "  vec4 backData = texture2D(uBackTex, screenUV);",
      "  vec3 backN = normalize(backData.rgb * 2.0 - 1.0);",
      "  float thickness = max(0.06, (backData.a - vFrontDepth) * (uFarZ - uNearZ));",
      "  float thickNorm = clamp(thickness / 2.6, 0.0, 1.0);",
      "",
      "  float ndotv = clamp(dot(N, V), 0.0, 1.0);",
      "  /* TRUE 3D wedge prism angle: near 0 on flat viewing panes, HIGH on angled ridges/bevels! */",
      "  float prismAngle = length(N.xy + backN.xy);",
      "  float steepness = pow(1.0 - ndotv, 1.85);",
      "  float edgeGate = clamp(prismAngle * 0.92 + steepness * 1.60 + vEdge * 1.15, 0.0, 1.85);",
      "  /* Razor-sharp ink-black text in clear panes; tight amber/cobalt prism ONLY on steep bevels/ridges! */",
      "  float coreClarity = smoothstep(0.68, 1.32, edgeGate);",
      "",
      "  float aspect = uResolution.x / max(uResolution.y, 1.0);",
      "  vec2 aspectFix = vec2(1.0 / aspect, 1.0);",
      "  float amp = uRefractionStrength * (0.34 + 0.72 * thickNorm);",
      "  vec2 frostJit = (dFrost.rg - 0.5) * frost * 0.009 * aspectFix;",
      "",
      "  /* Scroll-velocity dispersion surge + dynamic cellular fracture fissures */",
      "  float velAbs = abs(uVel);",
      "  float fracVal = 0.0;",
      "  float fracEdge = 0.0;",
      "  if (uCrack > 0.02 || velAbs > 0.30) {",
      "    vec3 fp = vLocalPos * 2.55 + vec3(0.7, -0.4, 1.2) + (dMacro.rgb - 0.5) * 0.42;",
      "    float vDist = voronoiEdge(fp);",
      "    fracVal = 1.0 - smoothstep(0.0, mix(0.022, 0.055, uCrack), vDist);",
      "    float rMask = smoothstep(0.18, 0.95, 1.0 - abs(vLocalPos.y * 0.42));",
      "    fracEdge = fracVal * rMask * clamp(uCrack * 1.35 + velAbs * 0.52, 0.0, 1.25);",
      "  }",
      "  /* Subtle permanent outer bevel micro-fractures (never muddies viewing core!) */",
      "  float rimCrack = (1.0 - smoothstep(0.0, 0.028, abs(dMicro.r - 0.5) * 2.0)) * smoothstep(0.45, 0.92, 1.0 - ndotv) * 0.22;",
      "  vec2 baseBend = (N.xy * 0.68 - backN.xy * 0.28 + (dMacro.rg - 0.5) * 0.014 + vec2(fracEdge * 0.18, -fracEdge * 0.12)) * amp * aspectFix;",
      "  float dispMag = uDispersion * coreClarity * (0.60 + thickNorm * 0.85 + vEdge * 1.30) * mix(0.95, 0.78, uHeroMode) * (1.0 + uCrack * 1.55 + velAbs * 0.62);",
      "  vec2 dispAxis = length(N.xy + backN.xy) > 0.01 ? normalize(N.xy + backN.xy) : (length(N.xy) > 0.01 ? normalize(N.xy) : vec2(0.83, -0.55));",
      "  vec2 dispStep = dispAxis * dispMag * aspectFix;",
      "",
      "  /* 7-tap continuous spectral dispersion (fiery amber/gold <-> electric cobalt/cyan!) */",
      "  vec3 c0 = texture2D(uBgTex, clamp(screenUV + baseBend - dispStep * 1.80 + frostJit, 0.001, 0.999)).rgb;",
      "  vec3 c1 = texture2D(uBgTex, clamp(screenUV + baseBend - dispStep * 1.20 + frostJit, 0.001, 0.999)).rgb;",
      "  vec3 c2 = texture2D(uBgTex, clamp(screenUV + baseBend - dispStep * 0.60 + frostJit, 0.001, 0.999)).rgb;",
      "  vec3 c3 = texture2D(uBgTex, clamp(screenUV + baseBend + frostJit, 0.001, 0.999)).rgb;",
      "  vec3 c4 = texture2D(uBgTex, clamp(screenUV + baseBend + dispStep * 0.60 + frostJit, 0.001, 0.999)).rgb;",
      "  vec3 c5 = texture2D(uBgTex, clamp(screenUV + baseBend + dispStep * 1.20 + frostJit, 0.001, 0.999)).rgb;",
      "  vec3 c6 = texture2D(uBgTex, clamp(screenUV + baseBend + dispStep * 1.80 + frostJit, 0.001, 0.999)).rgb;",
      "",
      "  vec3 refrCol = vec3(0.0);",
      "  refrCol += c0 * vec3(0.36, 0.02, 0.00);",
      "  refrCol += c1 * vec3(0.38, 0.16, 0.00);",
      "  refrCol += c2 * vec3(0.20, 0.34, 0.02);",
      "  refrCol += c3 * vec3(0.06, 0.32, 0.08);",
      "  refrCol += c4 * vec3(0.00, 0.14, 0.30);",
      "  refrCol += c5 * vec3(0.00, 0.02, 0.38);",
      "  refrCol += c6 * vec3(0.00, 0.00, 0.22);",
      "",
      "  /* Keep crisp ink-black cores & boost tight amber/cobalt edges cleanly */",
      "  float luma = dot(refrCol, vec3(0.2126, 0.7152, 0.0722));",
      "  vec3 chroma = refrCol - vec3(luma);",
      "  refrCol = clamp(vec3(luma) + chroma * (1.05 + coreClarity * 0.65), vec3(0.0), vec3(1.12));",
      "",
      "  /* Physical Beer-Lambert glacial absorption (dense, crystal-clear glacier ice tone!) */",
      "  vec3 absLight = exp(-vec3(0.084, 0.038, 0.018) * thickness * 1.05);",
      "  vec3 absDark  = exp(-vec3(1.05, 0.62, 0.30) * thickness * 0.85);",
      "  refrCol *= mix(absLight, absDark, uDark);",
      "",
      "  /* Water-ice Schlick Fresnel (IOR 1.309 -> F0 = 0.018) */",
      "  float fresnel = 0.018 + 0.982 * pow(1.0 - ndotv, 4.2);",
      "  vec3 Vw = normalize(vec3(0.0, 0.0, 12.0) - vWorldPos);",
      "  vec3 Rw = reflect(-Vw, Nw);",
      "  float studioSweep = uScroll * 6.28318 * 1.2 + uTime * 0.22;",
      "  vec3 reflCol = studioEnv(Rw, frost * 0.50, uDark, studioSweep, uMouse);",
      "",
      "  /* Authentic Total-Internal-Reflection (TIR) deep obsidian pockets at steep oblique facets! */",
      "  float tirFactor = smoothstep(0.24, 0.70, steepness) * smoothstep(0.22, 0.76, prismAngle + abs(backN.x) * 0.42);",
      "  float tirDark = tirFactor * (1.0 - frost * 0.68) * (1.0 - uDark) * 0.92;",
      "  float rbEdge = (refrCol.r - refrCol.b);",
      "  vec3 fireRim = vec3(0.88, 0.34, 0.02) * max(rbEdge, 0.0) * coreClarity * 0.65;",
      "  vec3 iceBlueRim = vec3(0.02, 0.38, 0.96) * max(-rbEdge, 0.0) * coreClarity * 0.72;",
      "",
      "  /* 4-Point Studio Specular Rig (moving key strip, cool arctic rim, warm bounce, rear kicker!) */",
      "  vec3 L1 = normalize(vec3(0.38 + uMouse.x * 0.24, 0.82 - uMouse.y * 0.14, 0.52));",
      "  vec3 L2 = normalize(vec3(-0.78, 0.28 + uMouse.y * 0.10, 0.56));",
      "  vec3 L3 = normalize(vec3(0.18, -0.78, 0.56));",
      "  vec3 L4 = normalize(vec3(0.82, 0.36, -0.44));",
      "  float shin = mix(560.0, 32.0, frost);",
      "  float spec1 = pow(max(dot(Nw, normalize(L1 + Vw)), 0.0), shin) * mix(1.22, 0.30, frost);",
      "  float spec2 = pow(max(dot(Nw, normalize(L2 + Vw)), 0.0), shin * 0.58) * mix(0.76, 0.22, frost);",
      "  float spec3 = pow(max(dot(Nw, normalize(L3 + Vw)), 0.0), 110.0) * 0.34;",
      "  float spec4 = pow(max(dot(Nw, normalize(L4 + Vw)), 0.0), 92.0) * mix(0.45, 0.18, frost) * smoothstep(0.35, 0.92, 1.0 - ndotv);",
      "",
      "  /* Chiseled silver sugar-frost strictly on outer shoulder straps & bottom broken tip */",
      "  float grain = 0.46 + 0.54 * dFrost.g;",
      "  vec3 frostAlbedo = mix(vec3(0.70, 0.75, 0.79), vec3(0.14, 0.22, 0.36), uDark);",
      "  float fDiff = 0.32 + 0.68 * max(dot(Nw, L1), 0.0);",
      "  vec3 interior = mix(refrCol, frostAlbedo * fDiff * grain, frost * mix(0.64, 0.65, uDark));",
      "  interior = mix(interior, vec3(0.010, 0.014, 0.022), tirDark);",
      "  interior += (fireRim + iceBlueRim) * (1.0 - frost * 0.55);",
      "",
      "  /* Ultra-fine internal hairline cleavage cracks (zero milky clouds!) */",
      "  float hairline1 = pow(1.0 - abs(dMacro.r * 2.0 - 1.0), 32.0) * 0.048;",
      "  float hairline2 = pow(1.0 - abs(dMicro.r * 2.0 - 1.0), 38.0) * 0.032;",
      "  interior += mix(vec3(0.92, 0.96, 1.00), vec3(0.42, 0.78, 1.00), uDark) * (hairline1 + hairline2) * (1.0 - frost * 0.5);",
      "",
      "  /* Razor-thin 1-2px crisp bevel seam catchlight (authentic cut glass edges!) */",
      "  float seam = smoothstep(0.32, 0.95, vEdge);",
      "  float seamSpec = seam * (0.14 + 0.22 * max(dot(Nw, L1), 0.0) + 0.10 * dMicro.b);",
      "  interior += mix(vec3(0.94, 0.97, 1.00), vec3(0.48, 0.84, 1.00), uDark) * seamSpec;",
      "",
      "  /* Subtle crisp Fresnel mix (keeps flat faces crystal-clear #ECEAE4!) */",
      "  float reflMix = clamp(fresnel * mix(0.68, 0.92, uDark) + mix(0.004, 0.04, uDark), 0.0, 0.86);",
      "  vec3 col = mix(interior, reflCol, reflMix);",
      "",
      "  /* Specular glints + rear studio cyan rim kicker (linear HDR) */",
      "  col += vec3(1.16, 1.20, 1.26) * spec1;",
      "  col += mix(vec3(0.82, 0.94, 1.08), vec3(0.46, 0.86, 1.05), uDark) * spec2;",
      "  col += mix(vec3(1.00, 0.88, 0.66), vec3(0.44, 0.56, 1.02), uDark) * spec3;",
      "  col += mix(vec3(0.76, 0.93, 1.08), vec3(0.42, 0.82, 1.18), uDark) * spec4;",
      "  /* Razor-crisp cellular Voronoi fracture fissures + subtle permanent outer micro-fractures */",
      "  col += mix(vec3(0.95, 0.99, 1.04), vec3(0.54, 0.90, 1.18), uDark) * (fracEdge * 1.18 + rimCrack);",
      "",
      "  /* Dark-section prism edge shimmer */",
      "  if (uDark > 0.01) {",
      "    float sp = dot(Nw, vec3(0.7, 0.5, 0.4)) * 2.5 + vLocalPos.y * 1.1;",
      "    vec3 prism = 0.5 + 0.5 * cos(6.28318 * (sp + vec3(0.0, 0.33, 0.67)));",
      "    col += prism * (seam * 0.22 + pow(1.0 - ndotv, 3.2) * 0.16) * uDark;",
      "  }",
      "  if (uCrack > 0.005) {",
      "    float cp = pow(1.0 - abs(dMacro.r * 2.0 - 1.0), 10.0) + pow(1.0 - abs(dMicro.r * 2.0 - 1.0), 12.0) * 0.6;",
      "    col += mix(vec3(0.95, 0.98, 1.0), vec3(0.50, 0.86, 1.0), uCrack) * (cp + seam * 0.7) * uCrack * 1.4;",
      "  }",
      "",
      "  /* Gentle highlight-only shoulder rolloff (keeps blacks pure ink-black & paper exact #ECEAE4!) */",
      "  col = mix(col, col / (1.0 + max(col - vec3(1.0), vec3(0.0)) * 0.75), step(vec3(1.0), col));",
      "  gl_FragColor = vec4(linearToSRGB(clamp(col, vec3(0.0), vec3(1.0))), 1.0);",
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

  /* ---------- Seamless Cast Caustic Beam (soft luminous warm-gold + subtle icy cyan rim!) ---------- */
  var causticMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: { uTime: { value: 0 }, uIntensity: { value: 0.95 }, uDark: { value: 0.0 }, uRot: { value: 0.0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: [
      "varying vec2 vUv; uniform float uTime; uniform float uIntensity; uniform float uDark; uniform float uRot;",
      "void main(){",
      "  vec2 p = vUv * 2.0 - 1.0;",
      "  float mask = smoothstep(0.98, 0.28, length(p));",
      "  float ang = 0.50 + sin(uRot * 0.65) * 0.08;",
      "  float ca = cos(ang), sa = sin(ang);",
      "  vec2 cp = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);",
      "  float coreBeam = exp(-cp.x * cp.x * 32.0) * exp(-(cp.y + 0.08) * (cp.y + 0.08) * 3.6);",
      "  float warmHalo = exp(-cp.x * cp.x * 9.5) * exp(-(cp.y + 0.06) * (cp.y + 0.06) * 2.5);",
      "  float pulse = 0.95 + 0.05 * sin(uTime * 1.15 + cp.y * 2.2);",
      "  vec3 gold = mix(vec3(1.00, 0.87, 0.54), vec3(0.35, 0.72, 1.00), uDark);",
      "  vec3 edgeCyan = mix(vec3(0.76, 0.93, 1.00), vec3(0.55, 0.68, 1.00), uDark);",
      "  vec3 rimTint = mix(gold, edgeCyan, smoothstep(0.09, 0.30, abs(cp.x)));",
      "  vec3 whiteHot = mix(vec3(1.00, 0.99, 0.96), vec3(0.84, 0.96, 1.00), uDark);",
      "  float gw = (warmHalo * 0.62 + coreBeam * 1.25) * pulse;",
      "  vec3 col = mix(rimTint, whiteHot, clamp(coreBeam * 1.20, 0.0, 1.0));",
      "  float alpha = clamp(gw * 0.58 * mask * uIntensity, 0.0, 0.85);",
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
  ribbonBack.visible = false;
  ribbonFront.visible = false;
  /* Round orbiting strap removed — pure crystal-clear ice block floats solo! */

  /* ---------- V6: 16 Sculpted Refractive Ice Shards — True Continuous Shatter & Re-Assembly ---------- */
  var shardMat = iceMaterial.clone();
  shardMat.uniforms = THREE.UniformsUtils.clone(iceMaterial.uniforms);
  shardMat.uniforms.uDetailTex.value = detailTex;
  shardMat.uniforms.uHeroMode.value = 0.85;
  shardMat.uniforms.uDispersion.value = 0.0085;

  var shards = [], sRng = mulberry32(55211);
  /* 16 balanced outer-margin rest positions — keeps every project card 100% readable while framing Works! */
  var shardDefs = [
    /* Left column cluster — pushed gently outward so Works titles/cards breathe cleanly! */
    { nx: -0.92, ny:  0.66, nz: -0.6, sx: 0.36, sy: 0.46, sz: 0.28, arc:  0.55 },
    { nx: -0.90, ny:  0.22, nz: -0.3, sx: 0.26, sy: 0.38, sz: 0.22, arc:  0.35 },
    { nx: -0.82, ny:  0.52, nz: -0.8, sx: 0.22, sy: 0.18, sz: 0.16, arc:  0.45 },
    { nx: -0.88, ny:  0.00, nz: -0.7, sx: 0.18, sy: 0.15, sz: 0.14, arc: -0.20 },
    /* Top & bottom delicate splinter chips */
    { nx: -0.54, ny:  0.84, nz: -1.1, sx: 0.20, sy: 0.15, sz: 0.15, arc:  0.75 },
    { nx: -0.10, ny:  0.88, nz: -1.2, sx: 0.16, sy: 0.20, sz: 0.13, arc:  0.82 },
    { nx:  0.40, ny:  0.85, nz: -1.1, sx: 0.22, sy: 0.14, sz: 0.15, arc:  0.70 },
    { nx:  0.14, ny: -0.86, nz: -1.0, sx: 0.18, sy: 0.13, sz: 0.13, arc: -0.55 },
    /* Right edge dramatic crystal pieces */
    { nx:  0.92, ny:  0.70, nz: -0.6, sx: 0.40, sy: 0.50, sz: 0.28, arc:  0.60 },
    { nx:  0.95, ny:  0.04, nz: -0.4, sx: 0.28, sy: 0.42, sz: 0.22, arc:  0.22 },
    { nx:  0.90, ny: -0.64, nz: -0.5, sx: 0.38, sy: 0.32, sz: 0.26, arc: -0.35 },
    { nx:  0.74, ny: -0.84, nz: -0.9, sx: 0.20, sy: 0.16, sz: 0.14, arc: -0.50 },
    /* Fine tumbling glass micro-shards framing outer margins */
    { nx: -0.86, ny:  0.42, nz:  0.2, sx: 0.13, sy: 0.20, sz: 0.11, arc:  0.92 },
    { nx: -0.82, ny: -0.38, nz:  0.3, sx: 0.12, sy: 0.16, sz: 0.10, arc:  0.48 },
    { nx:  0.86, ny:  0.42, nz:  0.1, sx: 0.14, sy: 0.20, sz: 0.11, arc:  0.85 },
    { nx:  0.86, ny: -0.34, nz:  0.2, sx: 0.13, sy: 0.16, sz: 0.10, arc: -0.30 }
  ];
  for (var si = 0; si < shardDefs.length; si++) {
    var df = shardDefs[si];
    var sg = buildIceCrystalGeometry(6, createShardCleavagePlanes(100 + si * 37), [df.sx, df.sy, df.sz], si * 1.9, false);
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

  /* ---------- 24 Ultra-Tiny Ambient Floating Crystal Ice Pieces (Entire Landing Page) ---------- */
  var tinyPieces = [], tpRng = mulberry32(314159);
  for (var tpi = 0; tpi < 24; tpi++) {
    /* Spread delicately across outer margins & open air so text always stays 100% readable */
    var nx, ny;
    var zone = tpi % 4;
    if (zone === 0) { nx = -0.94 + tpRng() * 0.42; ny = -0.88 + tpRng() * 1.76; }
    else if (zone === 1) { nx = 0.52 + tpRng() * 0.42; ny = -0.88 + tpRng() * 1.76; }
    else if (zone === 2) { nx = -0.58 + tpRng() * 1.16; ny = 0.58 + tpRng() * 0.34; }
    else { nx = -0.58 + tpRng() * 1.16; ny = -0.90 + tpRng() * 0.32; }
    var baseR = 0.032 + Math.pow(tpRng(), 1.8) * 0.068;
    var tpGeo = buildIceCrystalGeometry(
      3,
      createShardCleavagePlanes(400 + tpi * 53),
      [baseR * (0.8 + tpRng() * 0.55), baseR * (0.75 + tpRng() * 0.65), baseR * (0.65 + tpRng() * 0.45)],
      tpi * 2.3,
      false
    );
    var tpMesh = new THREE.Mesh(tpGeo, shardMat);
    tpMesh.userData = {
      nx: nx,
      ny: ny,
      nz: -2.1 + tpRng() * 3.1,
      ph: tpRng() * 6.283,
      driftSpd: 0.22 + tpRng() * 0.34,
      scrollRate: 0.00025 + tpRng() * 0.00055,
      rx0: tpRng() * 6.283, ry0: tpRng() * 6.283, rz0: tpRng() * 6.283,
      spinX: (tpRng() > 0.5 ? 1 : -1) * (0.12 + tpRng() * 0.28),
      spinY: (tpRng() > 0.5 ? 1 : -1) * (0.16 + tpRng() * 0.32),
      spinZ: (tpRng() > 0.5 ? 1 : -1) * (0.08 + tpRng() * 0.20),
      parX: 0.08 + tpRng() * 0.22,
      parY: 0.06 + tpRng() * 0.16,
      wx: 0, wy: 0, vx: 0, vy: 0, spinBoost: 0
    };
    mainScene.add(tpMesh);
    tinyPieces.push(tpMesh);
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

    var r = Math.round(lerp(236, 7, darkMix)), g = Math.round(lerp(234, 8, darkMix)), b = Math.round(lerp(228, 26, darkMix));
    bCtx.fillStyle = "rgb(" + r + "," + g + "," + b + ")";
    bCtx.fillRect(0, 0, w, h);

    var dreamEl = document.getElementById("dream-mode"), awardsEl = document.getElementById("awards");
    if (dreamEl && awardsEl) {
      var dr = dreamEl.getBoundingClientRect(), ar = awardsEl.getBoundingClientRect();
      var topY = Math.min(dr.top, ar.top), botY = Math.max(dr.bottom, ar.bottom);
      if (botY > 0 && topY < h) {
        bCtx.fillStyle = "#07081a";
        bCtx.fillRect(0, Math.max(0, topY), w, Math.min(h, botY) - Math.max(0, topY));
      }
    }

    var padM = Math.min(48, Math.max(20, w * 0.028)), colW = (w - padM * 2) / 12;
    bCtx.lineWidth = 1;
    for (var i = 0; i <= 12; i++) {
      var gx = padM + i * colW;
      bCtx.strokeStyle = darkMix > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(18,18,18,0.055)";
      bCtx.beginPath(); bCtx.moveTo(gx, 0); bCtx.lineTo(gx, h); bCtx.stroke();
    }

    /* Composite live purple fluid cursor trail into backdrop so it refracts right through the ice block! */
    if (window.__paintCanvas && window.__paintHasDye) {
      try { bCtx.drawImage(window.__paintCanvas, 0, 0, w, h); } catch (e) {}
    }

    var heroEl = document.getElementById("heroName"), heroTrack = document.getElementById("heroTrack");
    if (heroEl && heroTrack) {
      var hRect = heroEl.getBoundingClientRect();
      if (hRect.bottom > -40 && hRect.top < h + 40) {
        var hCS = window.getComputedStyle(heroEl);
        var fSize = parseFloat(hCS.fontSize) || (w * 0.09);
        var fWeight = hCS.fontWeight || "600";
        var fFamily = hCS.fontFamily || "'Inter Tight', 'Helvetica Neue', Arial, sans-serif";
        var words = heroTrack.querySelectorAll(".fx-w");
        bCtx.textBaseline = "middle";
        for (var wi = 0; wi < words.length; wi++) {
          var we = words[wi], wr = we.getBoundingClientRect();
          if (wr.right < -60 || wr.left > w + 60) continue;
          var txt = we.textContent; if (!txt || !txt.trim()) continue;
          var isIt = we.classList.contains("a12-it");
          if (isIt) {
            var itSize = fSize * 1.1;
            bCtx.font = "italic 400 " + itSize + "px 'Instrument Serif', Georgia, serif";
            var tg = bCtx.createLinearGradient(wr.left, wr.top, wr.right, wr.bottom);
            tg.addColorStop(0, "#75A8DF"); tg.addColorStop(0.5, "#B7D3F0"); tg.addColorStop(1, "#5C8EC9");
            bCtx.fillStyle = tg;
          } else {
            bCtx.font = fWeight + " " + fSize + "px " + fFamily;
            bCtx.fillStyle = "#08090b";
          }
          var chars = we.querySelectorAll(".fx-c");
          for (var ci = 0; ci < chars.length; ci++) {
            var cr = chars[ci].getBoundingClientRect();
            if (cr.right < -20 || cr.left > w + 20) continue;
            var ch = chars[ci].textContent;
            if (!ch || ch === "\u00A0") continue;
            /* Use exact CSS box center minus padding bias so refracted glyphs join DOM edges pixel-for-pixel */
            var padTop = (isIt ? fSize * 1.1 : fSize) * 0.32;
            var padBot = (isIt ? fSize * 1.1 : fSize) * 0.42;
            var midY = cr.top + padTop + (cr.height - padTop - padBot) * 0.50;
            var padL = (isIt ? fSize * 1.1 : fSize) * 0.22;
            bCtx.fillText(ch, cr.left + padL, midY + (isIt ? fSize * 0.03 : fSize * 0.02));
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
    hero:        { nx:  0.00, ny:  0.04, s: 0.92, form: [1.06, 1.00, 1.02], rz:  0.04, rx:  0.05, ryBase: -0.20, spin: 0.20, dark: 0, ribbon: 1, caustic: 0.48, ring: "RAMA KRISHNA · AI ENGINEER ✦ SHADOW · 2026 ✦ " },
    about:       { nx:  0.76, ny:  0.00, s: 0.54, form: [0.98, 1.06, 0.96], rz:  0.14, rx:  0.16, ryBase:  0.90, spin: 0.14, dark: 0, ribbon: 0, caustic: 1.00, ring: "MULTI-AGENT · GRAPH RAG · OBSERVABILITY · DEV TOOLS ✦ " },
    disciplines: { nx:  0.68, ny: -0.04, s: 0.54, form: [1.14, 0.84, 1.00], rz:  0.95, rx:  0.34, ryBase:  1.75, spin: 0.12, dark: 0, ribbon: 0, caustic: 1.00, ring: "AGENT SYSTEMS ✦ GRAPH RAG ✦ OBSERVABILITY ✦ REAL-TIME ✦ DEV TOOLS ✦ " },
    works:       { nx: -1.45, ny:  0.06, s: 0.40, form: [1.00, 1.00, 1.00], rz:  0.40, rx:  0.22, ryBase:  2.80, spin: 0.22, dark: 0, ribbon: 0, caustic: 0.00, ring: "SHADOW ✦ OXLY ✦ SWARM ✦ CONSTRUCT ✦ CODEVIZ ✦ CROWDFLOW ✦ " },
    dream:       { nx:  0.60, ny:  0.04, s: 0.62, form: [1.00, 1.06, 0.98], rz:  0.18, rx:  0.12, ryBase:  3.60, spin: 0.18, dark: 1, ribbon: 1, caustic: 0.45, ring: "MULTI-AGENT SYSTEMS · BUILT IN THE OPEN ✦ " },
    awards:      { nx:  0.64, ny: -0.02, s: 0.58, form: [0.96, 1.08, 0.96], rz:  0.12, rx:  0.10, ryBase:  4.45, spin: 0.12, dark: 1, ribbon: 0, caustic: 0.42, ring: "MICROSOFT STORE ✦ SHADOW ✦ OXLY ✦ SWARM ✦ CROWDFLOW ✦ " },
    contact:     { nx:  0.64, ny:  0.20, s: 0.58, form: [1.02, 1.04, 0.98], rz:  0.24, rx:  0.18, ryBase:  5.25, spin: 0.14, dark: 0, ribbon: 1, caustic: 0.90, ring: "GOT A PROJECT IN MIND? ✦ KRISH@SHADOWAGENTS.ONLINE ✦ " }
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
    var y = typeof window.__lenisScrollY === "number" ? window.__lenisScrollY : window.scrollY, vh = window.innerHeight, ai = 0;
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
    maxDpr = Math.min(window.devicePixelRatio || 1, viewW < 760 ? 1.5 : 2.0);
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
  /* Press-and-hold shatter/reform easter egg state */
  var holdActive = false, holdDownAt = 0, holdCharge = 0, manualShatter = 0, manualBurstT = 0, manualOriginX = 0, manualOriginY = 0;
  /* Instantaneous pointer velocity for fluid wake on the 24 tiny ambient ice pieces */
  var prevPtrX = 0, prevPtrY = 0, ptrVX = 0, ptrVY = 0;
  var ribPhase = 0;
  var projBlock = new THREE.Vector3();

  function pointerNearBlock(clientX, clientY) {
    if (!heroBlock.visible) return false;
    projBlock.copy(heroBlock.position).project(camera);
    var sx = (projBlock.x * 0.5 + 0.5) * viewW;
    var sy = (-projBlock.y * 0.5 + 0.5) * viewH;
    var radiusPx = Math.max(95, Math.min(280, heroBlock.scale.x * (viewH * 0.25)));
    return Math.hypot(clientX - sx, clientY - sy) < radiusPx;
  }

  window.addEventListener("pointermove", function (e) {
    var nx = (e.clientX / viewW) * 2 - 1;
    var ny = (e.clientY / viewH) * 2 - 1;
    ptrVX = clamp((nx - prevPtrX) * 28.0, -3.5, 3.5);
    ptrVY = clamp((prevPtrY - ny) * 28.0, -3.5, 3.5);
    prevPtrX = nx; prevPtrY = ny;
    mouseNX = nx; mouseNY = ny;
    if (dragActive) {
      var dx = e.clientX - dragLastX, dy = e.clientY - dragLastY;
      dragLastX = e.clientX; dragLastY = e.clientY;
      if (Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) > 6) { dragMoved = true; holdActive = false; }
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
      holdActive = true; holdDownAt = performance.now();
      dragStartX = dragLastX = e.clientX;
      dragStartY = dragLastY = e.clientY;
    }
  }, { passive: true });

  window.addEventListener("pointerup", function () {
    if (dragActive && !dragMoved) {
      var heldMs = performance.now() - holdDownAt;
      if (heldMs >= 260 && smoothShatter < 0.15) {
        /* Press-and-hold release -> explosive shatter burst & magnetic reform! */
        manualShatter = 1.0;
        manualBurstT = 0.0;
        manualOriginX = heroBlock.position.x / Math.max(0.1, halfW);
        manualOriginY = heroBlock.position.y / Math.max(0.1, halfH);
        clickCrack = 1.0;
        if (window.__playIceShatter) window.__playIceShatter();
      } else {
        /* Quick click on crystal -> elastic shockwave crack flash + subtle ice clink! */
        clickCrack = 1.0;
        dragVelY += (Math.random() > 0.5 ? 1 : -1) * 0.085;
        if (window.__playIceClink) window.__playIceClink(1.15);
      }
    }
    dragActive = false;
    holdActive = false;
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
    /* Press-and-hold fracture charge (wall-clock synced so it works at any FPS!) */
    if (holdActive && !dragMoved) {
      holdCharge = Math.min(1.0, (performance.now() - holdDownAt) / 720);
    } else {
      holdCharge *= Math.exp(-dt * 5.2);
      if (holdCharge < 0.005) holdCharge = 0;
    }
    if (manualShatter > 0.001) {
      manualShatter = Math.max(0, manualShatter - dt * 0.62);
      manualBurstT = Math.min(1.0, manualBurstT + dt * 1.65);
    }
    ptrVX *= Math.exp(-dt * 7.5);
    ptrVY *= Math.exp(-dt * 7.5);

    clickCrack *= Math.exp(-dt * 3.2);
    if (clickCrack < 0.005) clickCrack = 0;

    var totalCrack = Math.max(crackAmt, Math.max(smoothCrack * 0.95, Math.max(clickCrack * 0.88, holdCharge * 0.92)));
    /* Subtle fracture audio trigger when crossing into shatter breakup */
    var isShattering = sh.enterT > 0.20 && sh.enterT < 0.45 && sh.exitT < 0.1;
    if (isShattering && !lastShatterState && window.__playIceShatter) window.__playIceShatter();
    lastShatterState = isShattering;

    var sy = typeof window.__lenisScrollY === "number" ? window.__lenisScrollY : window.scrollY;
    var rawVel = clamp((sy - lastScrollY) / Math.max(dt, 0.016), -2200, 2200);
    lastScrollY = sy;
    scrollVel += (rawVel - scrollVel) * (1 - Math.exp(-dt * 5.5));
    var velTilt = reduced ? 0 : clamp(scrollVel * 0.00018, -0.24, 0.24);

    var isMobile = viewW < 760;
    /* On mobile: keep Hero untouched; smoothly travel down to the bottom & grow slightly larger as you scroll to the end! */
    var mobMaxSY = Math.max(1, document.documentElement.scrollHeight - viewH);
    var mobEndProg = clamp(sy / mobMaxSY, 0, 1);
    var mobTravel = smoothstep(clamp((mobEndProg - 0.10) / 0.90, 0, 1));
    var mobTargetX = pose.heroMode > 0.45 ? 0.0 : 0.64 * halfW;
    var mobTargetY = pose.heroMode > 0.45 ? 0.02 * halfH : lerp(0.56 * halfH, -0.58 * halfH, mobTravel);
    var mobTargetS = pose.heroMode > 0.45 ? pose.s : lerp(0.32, 0.44, mobTravel);
    smoothX += ((isMobile ? mobTargetX : pose.nx * halfW) - smoothX) * k;
    smoothY += ((isMobile ? mobTargetY : pose.ny * halfH) - smoothY) * k;
    smoothS += ((isMobile ? mobTargetS : pose.s) - smoothS) * k;
    smoothDark += (pose.dark - smoothDark) * (1 - Math.exp(-dt * 6.0));
    smoothRib += (pose.ribbon - smoothRib) * (1 - Math.exp(-dt * 10.0));
    smoothCaust += (pose.caustic - smoothCaust) * (1 - Math.exp(-dt * 5.5));

    var responsiveBase = isMobile ? 0.64 : clamp(Math.min(viewW / 1280, viewH / 760) * 1.35, 1.02, 1.46);
    var combinedShatter = Math.max(smoothShatter, manualShatter);
    var heroShrink = 1.0 - smoothstep(clamp((combinedShatter - 0.02) / 0.14, 0, 1));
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

    /* Round orbiting strap intentionally removed */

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

    /* --- Physical 16-Piece Continuous Shatter & Re-Assembly Animation (Scroll OR Hold-to-Shatter!) --- */
    var useManual = manualShatter > smoothShatter;
    var activeShatter = combinedShatter;
    var originWX = useManual ? manualOriginX * halfW : (isMobile ? sh.originX * 0.25 : sh.originX) * halfW;
    var originWY = useManual ? manualOriginY * halfH : sh.originY * halfH;
    var shardsActive = activeShatter > 0.015;
    var eSpread = 1.0 - Math.pow(1.0 - activeShatter, 3.0); /* snappy burst → silky weightless float */
    var arcEnv = Math.sin(activeShatter * Math.PI);         /* parabolic ballistic arc mid-flight */
    var shardScaleFade = smoothstep(clamp(activeShatter / 0.12, 0, 1));

    for (var si = 0; si < shards.length; si++) {
      var sm = shards[si], ud = sm.userData;
      sm.visible = shardsActive;
      if (!shardsActive) continue;
      var targetWX = (isMobile ? ud.nx * 0.72 : ud.nx) * halfW;
      var targetWY = ud.ny * halfH;
      var px = lerp(originWX + ud.cx * 0.85, targetWX, eSpread) + Math.sin(t * ud.drift * 0.7 + ud.ph) * 0.12 * eSpread;
      var py = lerp(originWY + ud.cy * 0.85, targetWY, eSpread) + ud.arc * arcEnv * 0.85 + Math.sin(t * ud.drift + ud.ph) * 0.18 * eSpread;
      var pz = lerp(ud.cz * 0.7, ud.nz, eSpread) + arcEnv * 0.65;
      sm.position.set(px, py, pz);
      var sc = (isMobile ? 0.38 : 1.0) * (0.42 + 0.44 * shardScaleFade) * (1.0 + arcEnv * 0.24);
      sm.scale.setScalar(sc);
      sm.rotation.set(
        ud.rx0 + ud.spinX * eSpread + t * ud.idleSpd * 0.6 + velTilt * 1.4,
        ud.ry0 + ud.spinY * eSpread + t * ud.idleSpd,
        ud.rz0 + ud.spinZ * eSpread + Math.sin(t * 0.4 + ud.ph) * 0.12
      );
    }

    /* Frost-dust burst plume right at the shatter breakup moment (scroll OR hold-release!) */
    var activeBurst = Math.max(sh.burst, manualShatter > 0.05 ? Math.sin(manualBurstT * Math.PI) : 0);
    var activeBurstT = sh.burst > 0.02 ? sh.burstT : manualBurstT;
    if (activeBurst > 0.02) {
      burstPoints.visible = true;
      var bPos = burstGeo.attributes.position.array;
      var bExp = 0.2 + activeBurstT * 2.2;
      for (var bi = 0; bi < burstCount; bi++) {
        bPos[bi * 3]     = originWX + burstDirs[bi * 3] * bExp;
        bPos[bi * 3 + 1] = originWY + burstDirs[bi * 3 + 1] * bExp - activeBurstT * activeBurstT * 0.65;
        bPos[bi * 3 + 2] = burstDirs[bi * 3 + 2] * bExp;
      }
      burstGeo.attributes.position.needsUpdate = true;
      burstMat.opacity = activeBurst * 0.65 * (1.0 - smoothDark * 0.4);
    } else {
      burstPoints.visible = false;
    }

    /* Ambient drift + live FLUID WAKE reaction on 24 ultra-tiny crystal ice pieces across entire page */
    var ptrWX = mouseNX * halfW, ptrWY = -mouseNY * halfH;
    var ptrSpeed = Math.hypot(ptrVX, ptrVY);
    for (var tpi = 0; tpi < tinyPieces.length; tpi++) {
      var tp = tinyPieces[tpi], tu = tp.userData;
      var wrapY = (((tu.ny + sy * tu.scrollRate + 1.08) % 2.16) + 2.16) % 2.16 - 1.08;
      var homeX = tu.nx * halfW + Math.cos(t * tu.driftSpd * 0.72 + tu.ph) * 0.14 + smoothMX * tu.parX;
      var homeY = wrapY * halfH + Math.sin(t * tu.driftSpd + tu.ph) * 0.16 - smoothMY * tu.parY;
      var dpx = (homeX + tu.wx) - ptrWX, dpy = (homeY + tu.wy) - ptrWY;
      var distP = Math.hypot(dpx, dpy);
      if (ptrSpeed > 0.04 && distP < 1.85 && distP > 0.01) {
        var inf = Math.pow(1.0 - distP / 1.85, 2.0);
        /* Swirling push + tangential fluid eddy wake */
        tu.vx += (ptrVX * 0.42 + (dpx / distP) * ptrSpeed * 0.22 - (dpy / distP) * ptrSpeed * 0.14) * inf * dt * 16.0;
        tu.vy += (ptrVY * 0.42 + (dpy / distP) * ptrSpeed * 0.22 + (dpx / distP) * ptrSpeed * 0.14) * inf * dt * 16.0;
        tu.spinBoost = Math.min(5.0, tu.spinBoost + inf * ptrSpeed * dt * 5.0);
      }
      tu.vx *= Math.exp(-dt * 2.8);
      tu.vy *= Math.exp(-dt * 2.8);
      tu.wx = clamp((tu.wx + tu.vx * dt) * Math.exp(-dt * 1.4), -1.4, 1.4);
      tu.wy = clamp((tu.wy + tu.vy * dt) * Math.exp(-dt * 1.4), -1.4, 1.4);
      tu.spinBoost *= Math.exp(-dt * 1.9);
      tp.position.set(homeX + tu.wx, homeY + tu.wy, tu.nz);
      tp.rotation.set(
        tu.rx0 + t * tu.spinX + tu.spinBoost * 0.65 + velTilt * 0.45,
        tu.ry0 + t * tu.spinY + tu.spinBoost * 0.85,
        tu.rz0 + t * tu.spinZ
      );
      tp.visible = !isMobile || tpi < 10;
      tp.scale.setScalar(isMobile ? 0.48 : 1.0);
    }

    /* Scroll-velocity fracture shockwave impulse (flick hard -> glass fissures flash & heal!) */
    var velNorm = clamp(scrollVel / 1400, -1.0, 1.0);
    var scrollFracture = smoothstep(0.32, 0.95, Math.abs(velNorm)) * 0.42;
    var maxScrollY = Math.max(1, document.documentElement.scrollHeight - viewH);
    var scrollProg = clamp(sy / maxScrollY, 0, 1);

    iceMaterial.uniforms.uTime.value = t; iceMaterial.uniforms.uDark.value = smoothDark;
    iceMaterial.uniforms.uCrack.value = Math.max(totalCrack, scrollFracture);
    iceMaterial.uniforms.uVel.value = velNorm;
    iceMaterial.uniforms.uScroll.value = scrollProg;
    iceMaterial.uniforms.uMouse.value.set(smoothMX, smoothMY);
    iceMaterial.uniforms.uHeroMode.value = pose.heroMode;
    crackLines.material.opacity = Math.max(totalCrack * 0.82, scrollFracture * 0.45); crackSheetMat.uniforms.uDark.value = smoothDark;
    crackSheetMat.uniforms.uCrackBoost.value = Math.max(totalCrack, scrollFracture * 0.7);
    bubbleMat.opacity = mix(0.16, 0.12, smoothDark) + totalCrack * 0.22;
    moteMat.uniforms.uTime.value = t; moteMat.uniforms.uDark.value = smoothDark; moteMat.uniforms.uCrack.value = Math.max(totalCrack, scrollFracture);
    shardMat.uniforms.uTime.value = t; shardMat.uniforms.uDark.value = smoothDark; shardMat.uniforms.uCrack.value = Math.max(totalCrack * 0.4, scrollFracture * 0.35);
    shardMat.uniforms.uVel.value = velNorm; shardMat.uniforms.uScroll.value = scrollProg; shardMat.uniforms.uMouse.value.set(smoothMX, smoothMY);
    shardMat.uniforms.uBackTex.value = backTarget.texture; shardMat.uniforms.uBgTex.value = bgTarget.texture;

    paintBackdrop(viewW, viewH, bScale, smoothDark);
    renderer.setRenderTarget(backTarget); renderer.setClearColor(0x808080, 1.0); renderer.clear(true, true, false); renderer.render(backScene, camera);
    renderer.setRenderTarget(bgTarget); renderer.setClearColor(0xeceae4, 1.0); renderer.clear(true, true, false); renderer.render(bgScene, camera);
    iceMaterial.uniforms.uBackTex.value = backTarget.texture; iceMaterial.uniforms.uBgTex.value = bgTarget.texture;
    renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 0.0); renderer.clear(true, true, false); renderer.render(mainScene, camera);
  }
  requestAnimationFrame(frame);
})();
